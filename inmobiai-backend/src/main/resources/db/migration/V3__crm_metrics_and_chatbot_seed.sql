CREATE OR REPLACE VIEW crm_resumen_estadisticas AS
SELECT
    (SELECT COUNT(*) FROM clientes) AS clientes_total,
    (SELECT COUNT(*) FROM clientes WHERE etapa IN ('PROSPECTO', 'CONTACTADO', 'VISITA_AGENDADA')) AS prospectos_activos,
    (SELECT COUNT(*) FROM oportunidades WHERE etapa NOT IN ('GANADA', 'PERDIDA')) AS oportunidades_abiertas,
    (SELECT COUNT(*) FROM oportunidades WHERE etapa = 'GANADA') AS oportunidades_ganadas,
    COALESCE((SELECT SUM(valor_estimado) FROM oportunidades WHERE etapa NOT IN ('GANADA', 'PERDIDA')), 0) AS valor_pipeline,
    (SELECT COUNT(*) FROM lotes WHERE estado = 'DISPONIBLE') AS lotes_disponibles,
    (SELECT COUNT(*) FROM visitas WHERE fecha_inicio >= CURRENT_DATE AND estado IN ('PROGRAMADA', 'CONFIRMADA')) AS visitas_proximas,
    (SELECT COUNT(*) FROM cuotas WHERE estado IN ('VENCIDA', 'PENDIENTE') AND vence_el < CURRENT_DATE) AS cuotas_atrasadas;

INSERT INTO chatbot_conocimiento (titulo, contenido, categoria)
VALUES
    ('Alcance del asistente', 'Solo respondemos consultas sobre lotes, terrenos, proyectos, precios referenciales, visitas y formas de pago de Araca Inmobiliaria en Arequipa. No ofrecemos asesoría sobre otros negocios o temas ajenos.', 'POLITICA'),
    ('La Joya', 'Araca ofrece lotes en La Joya, Arequipa. La disponibilidad, precio y condiciones deben confirmarse con un asesor antes de comprometer una reserva.', 'PROYECTO'),
    ('Proceso de visita', 'El asesor registra la visita, confirma fecha y modalidad, y luego guarda el resultado como interacción del cliente.', 'PROCESO'),
    ('Pagos y documentos', 'Los pagos y documentos se registran en el portal del cliente. El equipo debe verificar comprobantes antes de marcar una cuota como confirmada.', 'PORTAL')
ON CONFLICT DO NOTHING;
