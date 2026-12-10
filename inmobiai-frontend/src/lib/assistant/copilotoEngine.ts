import type { Cliente } from "@/data/mockData";
import { proyectos } from "@/data/mockData";
import { priorizarClientes } from "@/lib/assistant/scoring";

function fmtSoles(n: number) {
  return new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN", maximumFractionDigits: 0 }).format(n);
}

function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function buscarClientePorNombre(clientes: Cliente[], texto: string): Cliente | undefined {
  const t = normalizar(texto);
  return clientes.find((c) => {
    const nombre = normalizar(c.nombre);
    return t.includes(nombre) || nombre.split(" ").some((parte) => parte.length > 3 && t.includes(parte));
  });
}

function sugerenciaPorObjecion(objecion: string): string {
  const o = objecion.toLowerCase();
  if (o.includes("cuota inicial") || o.includes("inicial")) {
    return "resalta el plan a 12 o 24 meses sin intereses: reduce la barrera de entrada sin tocar el precio del lote";
  }
  if (o.includes("distancia") || o.includes("lejan") || o.includes("lejos")) {
    return "comparte el tiempo real de traslado desde su distrito, no solo los kilómetros, y ofrece coordinar el traslado el día de la visita";
  }
  if (o.includes("plazo") || o.includes("firma") || o.includes("contrato")) {
    return "propone una fecha concreta de firma esta semana y explica que el lote queda reservado con la cuota de separación";
  }
  if (o.includes("tiempo") || o.includes("disponibilidad")) {
    return "ofrece una visita fuera del horario habitual o una videollamada breve como alternativa";
  }
  return "profundiza en la objeción concreta antes de insistir con el cierre, para no perder confianza";
}

export function responderCopiloto(preguntaOriginal: string, clientes: Cliente[]): string {
  const pregunta = normalizar(preguntaOriginal);
  const etapaSolicitada: Cliente["etapa"] | undefined =
    /\bvisitas? agendadas?\b/.test(pregunta) ? "Visita agendada" :
      /\breservas?\b|\bseparaciones?\b/.test(pregunta) ? "Reserva" :
        /\bcontactados?\b/.test(pregunta) ? "Contactado" :
          /\bprospectos?\b/.test(pregunta) ? "Prospecto" :
            /\ben etapa(?: de)? clientes?\b|\ben clientes\b|\bclientes activos\b|\bya son clientes?\b/.test(pregunta) ? "Cliente" : undefined;
  const nivelSolicitado: Cliente["scoreLevel"] | undefined =
    /caliente|alta intencion|score alto|prioridad alta/.test(pregunta) ? "Alta" :
      /tibio|interes medio|score medio/.test(pregunta) ? "Media" :
        /frio|solo consulta|score bajo|baja intencion/.test(pregunta) ? "Baja" : undefined;
  const proyectoSolicitado = proyectos.find((proyecto) => pregunta.includes(normalizar(proyecto.nombre)));
  const asesorSolicitado = [...new Set(clientes.map((cliente) => cliente.asesor))]
    .find((asesor) => asesor !== "Sin asignar" && pregunta.includes(normalizar(asesor)));

  if (/lista|listado|listar|muestr|enumer|quienes|nombres|clientes de|leads de|clientes en|leads en|clientes (con|sin)|leads (con|sin)/.test(pregunta)) {
    let coincidencias = clientes;
    if (etapaSolicitada) coincidencias = coincidencias.filter((cliente) => cliente.etapa === etapaSolicitada);
    if (nivelSolicitado) coincidencias = coincidencias.filter((cliente) => cliente.scoreLevel === nivelSolicitado);
    if (proyectoSolicitado) coincidencias = coincidencias.filter((cliente) => cliente.proyectoInteres === proyectoSolicitado.nombre);
    if (asesorSolicitado) coincidencias = coincidencias.filter((cliente) => normalizar(cliente.asesor) === normalizar(asesorSolicitado));
    if (/sin asignar|no asignad/.test(pregunta)) {
      coincidencias = coincidencias.filter((cliente) => normalizar(cliente.asesor) === "sin asignar");
    }
    if (/sin contacto|atrasad|pendiente|urgente/.test(pregunta)) {
      coincidencias = coincidencias.filter((cliente) => cliente.diasSinContacto >= 3);
    }

    if (coincidencias.length === 0) return "No encontré clientes que coincidan con esos filtros en la cartera cargada.";
    const ordenados = [...coincidencias].sort((a, b) => b.score - a.score || b.diasSinContacto - a.diasSinContacto);
    const filas = ordenados.slice(0, 12).map((cliente) =>
      `• ${cliente.nombre} (${cliente.id}) — ${cliente.etapa}; ${cliente.proyectoInteres}; asesor: ${cliente.asesor}; score ${cliente.score}/100; ${cliente.diasSinContacto} día(s) sin contacto`
    );
    const titulo = [
      etapaSolicitada,
      nivelSolicitado ? `interés ${nivelSolicitado.toLowerCase()}` : "",
      proyectoSolicitado?.nombre ?? "",
      asesorSolicitado ? `asesor ${asesorSolicitado}` : "",
      /sin contacto|atrasad|pendiente|urgente/.test(pregunta) ? "seguimiento pendiente" : "",
    ].filter(Boolean).join(" · ");
    return `Listado ${titulo ? `(${titulo})` : "de clientes"}: ${coincidencias.length} resultado(s).${coincidencias.length > 12 ? " Muestro los primeros 12, priorizados por score." : ""}\n${filas.join("\n")}`;
  }

  if (/rendimiento|ranking|reporte|informe|resumen|por asesor/.test(pregunta) && /asesor|equipo|comercial/.test(pregunta)) {
    const asesores = [...new Set(clientes.map((cliente) => cliente.asesor))];
    const filas = asesores.map((asesor) => {
      const cartera = clientes.filter((cliente) => cliente.asesor === asesor);
      const reservas = cartera.filter((cliente) => cliente.etapa === "Reserva").length;
      const visitas = cartera.filter((cliente) => cliente.etapa === "Visita agendada").length;
      const seguimiento = cartera.filter((cliente) => cliente.diasSinContacto >= 3).length;
      const scoreAlto = cartera.filter((cliente) => cliente.scoreLevel === "Alta").length;
      return { asesor, cartera, reservas, visitas, seguimiento, scoreAlto };
    }).sort((a, b) => b.cartera.length - a.cartera.length);
    return `Rendimiento de cartera por asesor (datos cargados):\n${filas.map((fila) =>
      `• ${fila.asesor}: ${fila.cartera.length} cliente(s), ${fila.scoreAlto} con score alto, ${fila.visitas} visita(s), ${fila.reservas} reserva(s), ${fila.seguimiento} seguimiento(s) pendiente(s)`
    ).join("\n")}`;
  }

  if (/origen|canal de entrada|fuente de leads/.test(pregunta)) {
    const origenes = [...new Set(clientes.map((cliente) => cliente.origen))];
    return `Leads por origen (cartera cargada):\n${origenes.map((origen) =>
      `• ${origen}: ${clientes.filter((cliente) => cliente.origen === origen).length}`
    ).join("\n")}`;
  }

  if (/mejor proyecto|mas interes|clientes por proyecto|demanda/.test(pregunta)) {
    const ranking = proyectos
      .map((p) => ({
        nombre: p.nombre,
        interesados: clientes.filter((c) => c.proyectoInteres === p.nombre).length,
      }))
      .sort((a, b) => b.interesados - a.interesados);
    return `Proyectos con más clientes en la cartera cargada:\n${ranking.slice(0, 5).map((p, index) =>
      `${index + 1}. ${p.nombre}: ${p.interesados} cliente(s)`
    ).join("\n")}`;
  }

  if (/proyecto|lote|inventario|stock|disponib|agot|quedan/.test(pregunta)) {
    const detalle = proyectos
      .map((p) => {
        const interesados = clientes.filter((c) => c.proyectoInteres === p.nombre).length;
        const ocupacion = Math.round(((p.unidadesTotal - p.unidadesDisponibles) / p.unidadesTotal) * 100);
        return `• ${p.nombre}: ${p.unidadesDisponibles} disponibles de ${p.unidadesTotal}, ${ocupacion}% colocado, ${interesados} cliente(s) de la cartera`;
      })
      .join("\n");
    return `Estado del catálogo de proyectos cargado (confirma disponibilidad antes de ofrecer):\n${detalle}`;
  }

  if (/alerta|riesgo|urgente|atencion|seguimiento/.test(pregunta)) {
    const sinContacto = clientes.filter((c) => c.diasSinContacto >= 3).sort((a, b) => b.diasSinContacto - a.diasSinContacto);
    if (sinContacto.length === 0) return "No detecto clientes con tres o más días sin contacto en la cartera cargada.";
    return `Seguimiento prioritario (${sinContacto.length} cliente(s) con 3+ días sin contacto):\n${sinContacto.slice(0, 12).map((c) =>
      `• ${c.nombre} (${c.id}) — ${c.diasSinContacto} días; ${c.proyectoInteres}; asesor: ${c.asesor}; score ${c.score}/100`
    ).join("\n")}`;
  }

  if (/primero|prioridad|hoy|contact/.test(pregunta)) {
    const [top] = priorizarClientes(clientes);
    if (!top) return "No tengo clientes registrados todavía.";
    return `Contacta primero a ${top.nombre} (${top.id}). Está en etapa "${top.etapa}" con score ${top.score}/100 y ${
      top.diasSinContacto === 0 ? "interacción hoy mismo" : `${top.diasSinContacto} día(s) sin contacto`
    }. ${top.objeciones.length > 0 ? `Objeción detectada: ${top.objeciones[0]}.` : "Sin objeciones detectadas por ahora."}`;
  }

  if (/ofre[cz]|qu[eé] le digo|c[oó]mo (lo )?convenzo/.test(pregunta)) {
    const cliente = buscarClientePorNombre(clientes, pregunta);
    if (cliente) {
      if (cliente.objeciones.length === 0) {
        return `${cliente.nombre} no tiene objeciones registradas. Refuerza los puntos que ya le interesaron de ${cliente.proyectoInteres} y propone una fecha de visita o de firma.`;
      }
      const objecion = cliente.objeciones[0];
      return `Para ${cliente.nombre}, la objeción detectada es "${objecion}". Te sugiero ${sugerenciaPorObjecion(objecion)}.`;
    }
    return "Dime el nombre del cliente y te digo qué objeción tiene registrada y cómo abordarla.";
  }

  if (/objeci/.test(pregunta)) {
    const conteo = new Map<string, number>();
    clientes.forEach((c) => c.objeciones.forEach((o) => conteo.set(o, (conteo.get(o) ?? 0) + 1)));
    if (conteo.size === 0) return "No hay objeciones registradas en la cartera activa.";
    const top = [...conteo.entries()].sort((a, b) => b[1] - a[1])[0];
    return `La objeción más frecuente ahora es "${top[0]}" (${top[1]} cliente(s)). ${sugerenciaPorObjecion(top[0])
      .charAt(0)
      .toUpperCase()}${sugerenciaPorObjecion(top[0]).slice(1)}.`;
  }

  if (/disponib|stock|lotes quedan/.test(pregunta)) {
    const detalle = proyectos
      .map((p) => `${p.nombre}: ${p.unidadesDisponibles} de ${p.unidadesTotal} lotes disponibles (${p.estado.toLowerCase()})`)
      .join(". ");
    return detalle + ".";
  }

  if (/presupuesto (promedio|medio)|ticket/.test(pregunta)) {
    const promedio = clientes.reduce((acc, c) => acc + c.presupuesto, 0) / (clientes.length || 1);
    return `El presupuesto promedio de la cartera activa es ${fmtSoles(Math.round(promedio))}.`;
  }

  if (/reserva|separ/.test(pregunta)) {
    const enReserva = clientes.filter((c) => c.etapa === "Reserva");
    if (enReserva.length === 0) return "No hay clientes en etapa de reserva en este momento.";
    return `Reservas registradas (${enReserva.length}):\n${enReserva.map((c) =>
      `• ${c.nombre} (${c.id}) — ${c.proyectoInteres}; asesor: ${c.asesor}; score ${c.score}/100`
    ).join("\n")}`;
  }

  if (/resumen|informe|gerencial|ejecutiv|como vamos/.test(pregunta)) {
    const reservas = clientes.filter((c) => c.etapa === "Reserva").length;
    const visitas = clientes.filter((c) => c.etapa === "Visita agendada").length;
    const calientes = clientes.filter((c) => c.scoreLevel === "Alta").length;
    const seguimiento = clientes.filter((c) => c.diasSinContacto >= 3).length;
    const conPresupuesto = clientes.filter((c) => c.presupuesto > 0);
    const presupuestoPromedio = conPresupuesto.reduce((acc, c) => acc + c.presupuesto, 0) / (conPresupuesto.length || 1);
    return `Resumen de la cartera cargada: ${clientes.length} cliente(s), ${calientes} con score alto, ${visitas} visita(s) agendada(s), ${reservas} reserva(s) y ${seguimiento} seguimiento(s) pendiente(s). El presupuesto declarado promedio es ${fmtSoles(Math.round(presupuestoPromedio))}; no representa ventas ni ingresos.`;
  }

  return "Puedo generar resúmenes ejecutivos, listar clientes por etapa, asesor, proyecto, score u origen, revisar seguimientos pendientes, reservas, objeciones e inventario cargado. Los datos no equivalen a ventas confirmadas ni a disponibilidad en tiempo real.";
}
