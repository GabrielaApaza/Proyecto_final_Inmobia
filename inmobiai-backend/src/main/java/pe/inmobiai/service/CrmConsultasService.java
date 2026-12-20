package pe.inmobiai.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Consultas de solo lectura para las pantallas del CRM y del portal.
 * Todas reciben {@code asesorId}: null significa "toda la cartera" (gerencia y administración);
 * un id limita los resultados a los clientes asignados a ese asesor.
 */
@Service
public class CrmConsultasService {

    private final JdbcTemplate jdbc;

    public CrmConsultasService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Condición SQL sobre la tabla de clientes con alias {@code c}. */
    private static String alcance(Long asesorId) {
        return asesorId == null ? "TRUE" : "c.asesor_id = " + asesorId;
    }

    // ---------------------------------------------------------------- Catálogo público

    public List<Map<String, Object>> proyectos() {
        return jdbc.queryForList("""
                SELECT p.id, p.nombre, p.ubicacion, p.zona, p.descripcion,
                       p.estado_comercial AS "estado",
                       COALESCE(NULLIF((SELECT count(*) FROM lotes l WHERE l.proyecto_id = p.id), 0), p.unidades_total) AS "unidadesTotal",
                       COALESCE((SELECT count(*) FROM lotes l WHERE l.proyecto_id = p.id AND l.estado = 'DISPONIBLE'),
                                p.unidades_disponibles) AS "unidadesDisponibles",
                       COALESCE((SELECT min(l.precio_lista) FROM lotes l WHERE l.proyecto_id = p.id AND l.estado = 'DISPONIBLE'),
                                p.precio_desde) AS "precioDesde",
                       COALESCE((SELECT min(l.area_m2) FROM lotes l WHERE l.proyecto_id = p.id), p.lote_min_m2) AS "loteMinM2",
                       COALESCE((SELECT max(l.area_m2) FROM lotes l WHERE l.proyecto_id = p.id), p.lote_max_m2) AS "loteMaxM2",
                       (SELECT count(*) FROM interacciones i JOIN clientes c ON c.id = i.cliente_id
                         WHERE c.proyecto_id = p.id AND i.ocurrido_en >= NOW() - interval '30 days') AS "consultasMes"
                FROM proyectos p
                WHERE p.estado_comercial <> 'AGOTADO'
                ORDER BY p.estado_comercial DESC, p.nombre
                """);
    }

    // ---------------------------------------------------------------- Resumen (Dashboard)

    public Map<String, Object> resumen(Long asesorId) {
        String a = alcance(asesorId);
        Map<String, Object> r = new LinkedHashMap<>();
        Map<String, Object> kpis = jdbc.queryForMap("""
                SELECT
                  (SELECT count(*) FROM clientes c WHERE %1$s) AS "totalClientes",
                  (SELECT count(*) FROM clientes c WHERE %1$s AND c.etapa IN ('PROSPECTO','CONTACTADO','VISITA_AGENDADA')) AS "leadsActivos",
                  (SELECT count(*) FROM clientes c WHERE %1$s AND c.creado_en >= NOW() - interval '7 days') AS "nuevosSemana",
                  (SELECT count(*) FROM oportunidades o JOIN clientes c ON c.id = o.cliente_id
                    WHERE %1$s AND o.etapa = 'GANADA' AND o.updated_at >= date_trunc('month', NOW())) AS "ventasMes",
                  (SELECT count(*) FROM oportunidades o JOIN clientes c ON c.id = o.cliente_id
                    WHERE %1$s AND o.etapa = 'GANADA' AND o.updated_at >= date_trunc('month', NOW()) - interval '1 month'
                      AND o.updated_at < date_trunc('month', NOW())) AS "ventasMesAnterior",
                  (SELECT COALESCE(sum(pg.monto), 0) FROM pagos pg JOIN clientes c ON c.id = pg.cliente_id
                    WHERE %1$s AND pg.estado = 'CONFIRMADO' AND pg.pagado_en >= date_trunc('month', NOW())) AS "ingresosMes",
                  (SELECT COALESCE(sum(pg.monto), 0) FROM pagos pg JOIN clientes c ON c.id = pg.cliente_id
                    WHERE %1$s AND pg.estado = 'CONFIRMADO' AND pg.pagado_en >= date_trunc('month', NOW()) - interval '1 month'
                      AND pg.pagado_en < date_trunc('month', NOW())) AS "ingresosMesAnterior",
                  (SELECT count(*) FILTER (WHERE o.etapa = 'GANADA') FROM oportunidades o JOIN clientes c ON c.id = o.cliente_id WHERE %1$s) AS "ganadas",
                  (SELECT count(*) FROM oportunidades o JOIN clientes c ON c.id = o.cliente_id WHERE %1$s) AS "oportunidades",
                  (SELECT COALESCE(round(avg(o.valor_estimado)), 0) FROM oportunidades o JOIN clientes c ON c.id = o.cliente_id
                    WHERE %1$s AND o.etapa = 'GANADA') AS "ticketPromedio"
                """.formatted(a));
        long ganadas = ((Number) kpis.remove("ganadas")).longValue();
        long total = ((Number) kpis.remove("oportunidades")).longValue();
        kpis.put("tasaConversion", total == 0 ? 0 : BigDecimal.valueOf(ganadas * 100.0 / total).setScale(1, RoundingMode.HALF_UP));
        r.put("kpis", kpis);

        r.put("tendencia", jdbc.queryForList("""
                SELECT to_char(m.mes, 'YYYY-MM') AS "mes",
                       (SELECT count(*) FROM oportunidades o JOIN clientes c ON c.id = o.cliente_id
                         WHERE %1$s AND o.etapa = 'GANADA' AND date_trunc('month', o.updated_at) = m.mes) AS "ventas",
                       (SELECT COALESCE(sum(pg.monto), 0) FROM pagos pg JOIN clientes c ON c.id = pg.cliente_id
                         WHERE %1$s AND pg.estado = 'CONFIRMADO' AND date_trunc('month', pg.pagado_en) = m.mes) AS "ingresos"
                FROM generate_series(date_trunc('month', NOW()) - interval '5 months', date_trunc('month', NOW()), interval '1 month') AS m(mes)
                ORDER BY m.mes
                """.formatted(a)));

        r.put("proyectosConsultados", jdbc.queryForList("""
                SELECT p.nombre AS "nombre", count(i.id) AS "consultas"
                FROM proyectos p
                JOIN clientes c ON c.proyecto_id = p.id AND %s
                LEFT JOIN interacciones i ON i.cliente_id = c.id AND i.ocurrido_en >= NOW() - interval '30 days'
                GROUP BY p.nombre ORDER BY count(i.id) DESC LIMIT 6
                """.formatted(a)));

        r.put("rendimientoAsesores", jdbc.queryForList("""
                SELECT u.id, u.nombre AS "asesor",
                       count(DISTINCT c.id) AS "leads",
                       count(DISTINCT o.id) FILTER (WHERE o.etapa = 'GANADA') AS "ventas",
                       CASE WHEN count(DISTINCT c.id) = 0 THEN 0
                            ELSE round(count(DISTINCT o.id) FILTER (WHERE o.etapa = 'GANADA') * 100.0 / count(DISTINCT c.id), 1) END AS "conversion"
                FROM usuarios u
                JOIN clientes c ON c.asesor_id = u.id AND %s
                LEFT JOIN oportunidades o ON o.cliente_id = c.id
                WHERE u.rol IN ('ASESOR','GERENTE','ADMINISTRADOR')
                GROUP BY u.id, u.nombre
                ORDER BY "ventas" DESC, "leads" DESC
                """.formatted(a)));

        r.put("proximasVisitas", proximasVisitas(asesorId, 6));
        r.put("seguimientos", seguimientosPendientes(asesorId, 6));
        return r;
    }

    public List<Map<String, Object>> proximasVisitas(Long asesorId, int limite) {
        return jdbc.queryForList("""
                SELECT v.id, v.fecha_inicio AS "fecha", v.estado, v.modalidad, v.notas,
                       c.id AS "clienteId", c.nombre AS "cliente", c.telefono,
                       p.nombre AS "proyecto", u.nombre AS "asesor"
                FROM visitas v
                JOIN clientes c ON c.id = v.cliente_id
                LEFT JOIN proyectos p ON p.id = v.proyecto_id
                LEFT JOIN usuarios u ON u.id = v.asesor_id
                WHERE %s AND v.estado IN ('PROGRAMADA','CONFIRMADA') AND v.fecha_inicio >= date_trunc('day', NOW())
                ORDER BY v.fecha_inicio LIMIT ?
                """.formatted(alcance(asesorId)), limite);
    }

    public List<Map<String, Object>> seguimientosPendientes(Long asesorId, int limite) {
        return jdbc.queryForList("""
                SELECT c.id, c.nombre, p.nombre AS "proyecto", u.nombre AS "asesor", c.score_ia AS "score",
                       c.etapa, GREATEST(0, EXTRACT(DAY FROM NOW() - c.ultima_interaccion))::int AS "diasSinContacto"
                FROM clientes c
                LEFT JOIN proyectos p ON p.id = c.proyecto_id
                LEFT JOIN usuarios u ON u.id = c.asesor_id
                WHERE %s AND c.etapa IN ('CONTACTADO','VISITA_AGENDADA','RESERVA')
                  AND c.ultima_interaccion < NOW() - interval '3 days'
                ORDER BY c.score_ia DESC NULLS LAST, c.ultima_interaccion LIMIT ?
                """.formatted(alcance(asesorId)), limite);
    }

    // ---------------------------------------------------------------- Estadísticas

    public Map<String, Object> estadisticas(Long asesorId) {
        String a = alcance(asesorId);
        Map<String, Object> r = new LinkedHashMap<>(jdbc.queryForMap("""
                SELECT
                  (SELECT count(*) FROM clientes c WHERE %1$s AND c.score_ia IS NOT NULL) AS "clientesConScore",
                  (SELECT count(*) FROM clientes c WHERE %1$s AND c.nivel_score = 'ALTA') AS "alta",
                  (SELECT count(*) FROM clientes c WHERE %1$s AND c.nivel_score = 'MEDIA') AS "media",
                  (SELECT count(*) FROM clientes c WHERE %1$s AND c.nivel_score = 'BAJA') AS "baja",
                  (SELECT count(*) FROM clientes c WHERE %1$s AND c.etapa NOT IN ('CLIENTE','RESERVA')
                     AND c.score_ia >= 40 AND c.ultima_interaccion < NOW() - interval '7 days') AS "oportunidadesRecuperables",
                  (SELECT CASE WHEN count(*) = 0 THEN 0 ELSE round(count(*) FILTER (WHERE EXISTS
                       (SELECT 1 FROM visitas v WHERE v.cliente_id = c.id)) * 100.0 / count(*), 1) END
                     FROM clientes c WHERE %1$s) AS "conversionVisita",
                  (SELECT COALESCE(round(avg(EXTRACT(EPOCH FROM (r.primera - q.primera)) / 60)), 0)
                     FROM (SELECT m.conversacion_id, min(m.created_at) AS primera FROM mensajes_conversacion m
                            WHERE m.autor_tipo = 'CLIENTE' GROUP BY m.conversacion_id) q
                     JOIN (SELECT m.conversacion_id, min(m.created_at) AS primera FROM mensajes_conversacion m
                            WHERE m.autor_tipo = 'USUARIO' GROUP BY m.conversacion_id) r ON r.conversacion_id = q.conversacion_id
                     JOIN conversaciones cv ON cv.id = q.conversacion_id
                     JOIN clientes c ON c.id = cv.cliente_id
                    WHERE %1$s AND r.primera > q.primera) AS "minutosRespuesta",
                  (SELECT CASE WHEN count(*) = 0 THEN 0 ELSE round(count(*) FILTER (WHERE estado = 'DISPONIBLE') * 100.0 / count(*), 1) END
                     FROM lotes) AS "inventarioDisponiblePct",
                  (SELECT count(*) FROM proyectos WHERE estado_comercial <> 'AGOTADO') AS "proyectosActivos",
                  (SELECT COALESCE(sum(o.valor_estimado), 0) FROM oportunidades o JOIN clientes c ON c.id = o.cliente_id
                    WHERE %1$s AND o.etapa NOT IN ('GANADA','PERDIDA')) AS "valorPipeline"
                """.formatted(a)));

        r.put("mensual", jdbc.queryForList("""
                SELECT to_char(m.mes, 'YYYY-MM') AS "mes",
                       (SELECT count(*) FROM clientes c WHERE %1$s AND date_trunc('month', c.creado_en) = m.mes) AS "prospectos",
                       (SELECT count(*) FROM planes_pago pp JOIN clientes c ON c.id = pp.cliente_id
                         WHERE %1$s AND date_trunc('month', pp.created_at) = m.mes) AS "reservas"
                FROM generate_series(date_trunc('month', NOW()) - interval '5 months', date_trunc('month', NOW()), interval '1 month') AS m(mes)
                ORDER BY m.mes
                """.formatted(a)));

        List<Map<String, Object>> temas = jdbc.queryForList("""
                SELECT i.metadata->>'tema' AS "tema", count(DISTINCT i.cliente_id) AS "clientes"
                FROM interacciones i JOIN clientes c ON c.id = i.cliente_id
                WHERE %s AND i.metadata->>'tema' IS NOT NULL
                GROUP BY i.metadata->>'tema' ORDER BY count(DISTINCT i.cliente_id) DESC
                """.formatted(a));
        long totalTemas = temas.stream().mapToLong(t -> ((Number) t.get("clientes")).longValue()).sum();
        for (Map<String, Object> t : temas) {
            long n = ((Number) t.get("clientes")).longValue();
            t.put("porcentaje", totalTemas == 0 ? 0 : Math.round(n * 100.0 / totalTemas));
        }
        r.put("temas", temas);
        return r;
    }

    // ---------------------------------------------------------------- Oportunidades

    public List<Map<String, Object>> oportunidades(Long asesorId) {
        List<Map<String, Object>> filas = jdbc.queryForList("""
                SELECT c.id AS "clienteId", c.nombre AS "cliente", c.telefono, c.score_ia AS "score",
                       c.etapa, c.explicacion_score AS "motivo", p.nombre AS "proyecto", u.nombre AS "asesor",
                       GREATEST(0, EXTRACT(DAY FROM NOW() - c.ultima_interaccion))::int AS "diasSinContacto"
                FROM clientes c
                LEFT JOIN proyectos p ON p.id = c.proyecto_id
                LEFT JOIN usuarios u ON u.id = c.asesor_id
                WHERE %s AND c.etapa NOT IN ('CLIENTE')
                  AND c.ultima_interaccion < NOW() - interval '3 days'
                  AND NOT EXISTS (SELECT 1 FROM oportunidades o WHERE o.cliente_id = c.id AND o.etapa = 'PERDIDA')
                ORDER BY c.score_ia DESC NULLS LAST
                """.formatted(alcance(asesorId)));
        for (Map<String, Object> f : filas) {
            int dias = ((Number) f.get("diasSinContacto")).intValue();
            int score = f.get("score") == null ? 0 : ((Number) f.get("score")).intValue();
            f.put("tipo", score >= 70 ? "RECUPERABLE" : dias > 20 ? "ABANDONADO" : "OLVIDADO");
        }
        return filas;
    }

    // ---------------------------------------------------------------- Ficha del cliente

    public Optional<Map<String, Object>> detalleCliente(long id, Long asesorId) {
        List<Map<String, Object>> filas = jdbc.queryForList("""
                SELECT c.id, c.nombre, c.telefono, c.email, c.origen, c.etapa, c.presupuesto,
                       c.score_ia AS "score", c.nivel_score AS "nivel", c.explicacion_score AS "explicacion",
                       c.creado_en AS "creadoEn", c.ultima_interaccion AS "ultimaInteraccion",
                       GREATEST(0, EXTRACT(DAY FROM NOW() - c.ultima_interaccion))::int AS "diasSinContacto",
                       p.id AS "proyectoId", p.nombre AS "proyecto", u.nombre AS "asesor", u.email AS "asesorEmail"
                FROM clientes c
                LEFT JOIN proyectos p ON p.id = c.proyecto_id
                LEFT JOIN usuarios u ON u.id = c.asesor_id
                WHERE c.id = ? AND %s
                """.formatted(alcance(asesorId)), id);
        if (filas.isEmpty()) return Optional.empty();
        Map<String, Object> cliente = new LinkedHashMap<>(filas.get(0));

        cliente.put("actividad", jdbc.queryForList("""
                SELECT i.id, i.tipo, i.resumen, i.resultado, i.ocurrido_en AS "fecha", u.nombre AS "usuario"
                FROM interacciones i LEFT JOIN usuarios u ON u.id = i.usuario_id
                WHERE i.cliente_id = ? ORDER BY i.ocurrido_en DESC LIMIT 30
                """, id));
        cliente.put("visitas", jdbc.queryForList("""
                SELECT v.id, v.fecha_inicio AS "fecha", v.estado, v.modalidad, p.nombre AS "proyecto"
                FROM visitas v LEFT JOIN proyectos p ON p.id = v.proyecto_id
                WHERE v.cliente_id = ? ORDER BY v.fecha_inicio DESC
                """, id));
        cliente.put("temas", jdbc.queryForList("""
                SELECT DISTINCT metadata->>'tema' FROM interacciones WHERE cliente_id = ? AND metadata->>'tema' IS NOT NULL
                """, String.class, id));

        BigDecimal presupuesto = (BigDecimal) cliente.get("presupuesto");
        List<Map<String, Object>> recomendaciones = new ArrayList<>();
        for (Map<String, Object> p : proyectos()) {
            BigDecimal desde = (BigDecimal) p.get("precioDesde");
            long disponibles = ((Number) p.get("unidadesDisponibles")).longValue();
            if (disponibles == 0 || desde == null) continue;
            List<String> razones = new ArrayList<>();
            int compat = 60;
            if (presupuesto != null && presupuesto.signum() > 0) {
                double ratio = presupuesto.doubleValue() / desde.doubleValue();
                compat = (int) Math.max(10, Math.min(98, ratio >= 1 ? 100 - (ratio - 1) * 15 : ratio * 70));
                razones.add(ratio >= 1
                        ? "Su presupuesto cubre el lote más económico disponible."
                        : "El lote más económico supera su presupuesto actual.");
            }
            if (p.get("id").equals(cliente.get("proyectoId"))) {
                compat = Math.min(98, compat + 10);
                razones.add("Es el proyecto por el que consultó.");
            }
            razones.add(disponibles + " lotes disponibles desde S/ " + String.format("%,.0f", desde.doubleValue()) + ".");
            Map<String, Object> rec = new LinkedHashMap<>();
            rec.put("proyecto", p.get("nombre"));
            rec.put("compatibilidad", compat);
            rec.put("razones", razones);
            recomendaciones.add(rec);
        }
        recomendaciones.sort((x, y) -> Integer.compare((int) y.get("compatibilidad"), (int) x.get("compatibilidad")));
        cliente.put("recomendaciones", recomendaciones);
        return Optional.of(cliente);
    }

    // ---------------------------------------------------------------- Notificaciones

    public List<Map<String, Object>> notificaciones(long usuarioId) {
        return jdbc.queryForList("""
                SELECT id, tipo, titulo, mensaje, entidad_tipo AS "entidadTipo", entidad_id AS "entidadId",
                       leida, created_at AS "fecha"
                FROM notificaciones WHERE usuario_id = ? ORDER BY leida, created_at DESC LIMIT 30
                """, usuarioId);
    }

    public int marcarNotificacion(long usuarioId, Long notificacionId) {
        if (notificacionId == null) {
            return jdbc.update("UPDATE notificaciones SET leida = TRUE WHERE usuario_id = ? AND NOT leida", usuarioId);
        }
        return jdbc.update("UPDATE notificaciones SET leida = TRUE WHERE usuario_id = ? AND id = ?", usuarioId, notificacionId);
    }

    // ---------------------------------------------------------------- Portal del cliente

    public Map<String, Object> portal(long usuarioId) {
        List<Map<String, Object>> filas = jdbc.queryForList("""
                SELECT c.id, c.nombre, c.etapa, p.nombre AS "proyecto", p.ubicacion,
                       u.nombre AS "asesor", u.whatsapp_numero AS "asesorWhatsapp",
                       l.codigo AS "lote", l.manzana, l.area_m2 AS "areaM2", l.precio_lista AS "precioLista"
                FROM clientes c
                LEFT JOIN proyectos p ON p.id = c.proyecto_id
                LEFT JOIN usuarios u ON u.id = c.asesor_id
                LEFT JOIN LATERAL (SELECT o.lote_id FROM oportunidades o WHERE o.cliente_id = c.id AND o.lote_id IS NOT NULL
                                   ORDER BY o.updated_at DESC LIMIT 1) o ON TRUE
                LEFT JOIN lotes l ON l.id = o.lote_id
                WHERE c.usuario_id = ?
                """, usuarioId);
        Map<String, Object> r = new LinkedHashMap<>();
        if (filas.isEmpty()) {
            r.put("vinculado", false);
            return r;
        }
        Map<String, Object> cliente = filas.get(0);
        long clienteId = ((Number) cliente.get("id")).longValue();
        r.put("vinculado", true);
        r.putAll(cliente);

        List<Map<String, Object>> planes = jdbc.queryForList("""
                SELECT pp.id, pp.monto_total AS "montoTotal", pp.cuota_inicial AS "cuotaInicial",
                       pp.numero_cuotas AS "numeroCuotas", pp.tasa_anual AS "tasaAnual", pp.estado,
                       (SELECT COALESCE(sum(pg.monto), 0) FROM pagos pg JOIN cuotas q ON q.id = pg.cuota_id
                         WHERE q.plan_pago_id = pp.id AND pg.estado = 'CONFIRMADO') AS "pagado"
                FROM planes_pago pp WHERE pp.cliente_id = ? AND pp.estado = 'ACTIVO'
                ORDER BY pp.created_at DESC LIMIT 1
                """, clienteId);
        if (!planes.isEmpty()) {
            Map<String, Object> plan = new LinkedHashMap<>(planes.get(0));
            long planId = ((Number) plan.get("id")).longValue();
            plan.put("cuotas", jdbc.queryForList("""
                    SELECT numero, vence_el AS "venceEl", monto, pagado, estado
                    FROM cuotas WHERE plan_pago_id = ? AND numero <= ? ORDER BY numero
                    """, planId, plan.get("numeroCuotas")));
            r.put("plan", plan);
        }
        r.put("documentos", jdbc.queryForList("""
                SELECT id, nombre, tipo, mime_type AS "mimeType", tamanio_bytes AS "bytes", estado, created_at AS "fecha"
                FROM documentos_cliente WHERE cliente_id = ? AND visible_para_cliente ORDER BY created_at DESC
                """, clienteId));
        r.put("movimientos", jdbc.queryForList("""
                SELECT i.tipo, i.resumen, i.ocurrido_en AS "fecha"
                FROM interacciones i WHERE i.cliente_id = ? AND i.tipo IN ('VISITA','LLAMADA','REUNION','WHATSAPP')
                ORDER BY i.ocurrido_en DESC LIMIT 5
                """, clienteId));
        return r;
    }
}
