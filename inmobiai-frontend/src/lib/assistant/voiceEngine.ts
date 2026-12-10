import { empresa, planesPago, proyectos as catalogoProyectos } from "@/data/mockData";
import { describirProyecto, fmtSoles, listarProyectos, proximasFechasVisita } from "@/lib/assistant/knowledge";

const PROYECTOS_APROBADOS_CHAT = new Set(["Residencial San Isidro", "El Naranjal"]);
const proyectos = catalogoProyectos.filter((proyecto) => PROYECTOS_APROBADOS_CHAT.has(proyecto.nombre));

function normalizarTexto(texto: string): string {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export type EtapaConversacion =
  | "inicio"
  | "conversando"
  | "pidiendo_proyecto"
  | "pidiendo_nombre"
  | "pidiendo_telefono"
  | "pidiendo_dia"
  | "cierre";

export interface EstadoConversacion {
  etapa: EtapaConversacion;
  nombre?: string;
  telefono?: string;
  proyectoInteres?: string;
  diaVisita?: string;
  intencionPendiente?: "visita";
  preferencias?: {
    seguridad?: boolean;
    colegios?: boolean;
    economico?: boolean;
    amplitud?: boolean;
    inversion?: boolean;
    campina?: boolean;
    descanso?: boolean;
    playa?: boolean;
  };
  presupuestoMaximo?: number;
  buscaPagos?: boolean;
  zonasRechazadas?: string[];
  proyectosRechazados?: string[];
  turnos: number;
}

export type AccionAsistente =
  | { tipo: "crear_prospecto"; nombre: string; telefono: string; proyecto: string }
  | { tipo: "agendar_visita"; nombre: string; telefono: string; proyecto: string; dia: string }
  | { tipo: "sugerir_simulador" };

export interface TurnoResultado {
  respuesta: string;
  estado: EstadoConversacion;
  accion?: AccionAsistente;
  /** true cuando ningún intent local coincidió: el panel puede intentar responder con el LLM (chat-lotes). */
  esFallback?: boolean;
}

export const estadoInicial: EstadoConversacion = { etapa: "inicio", turnos: 0 };

export function saludoInicial(): string {
  return "¡Hola! Soy tu asesora de Araca. ¿Buscas un lote para vivir, invertir o descansar? Cuéntame tu caso y lo que necesitas.";
}

function capitalizar(s: string): string {
  return s
    .trim()
    .split(/\s+/)
    .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w))
    .join(" ");
}

function extraerTelefono(texto: string): string | null {
  const match = texto.match(/(\+?51[\s-]?)?9\d{2}[\s-]?\d{3}[\s-]?\d{3}/);
  if (!match) return null;
  return match[0].replace(/\s+/g, " ").trim();
}

function detectarProyecto(texto: string): string | undefined {
  const t = normalizarTexto(texto);
  const alias: Array<[string, string]> = [
    ["san isidro", "Residencial San Isidro"],
    ["naranjal", "El Naranjal"],
  ];
  return alias.find(([nombre]) => t.includes(nombre))?.[1];
}

function detectarProyectoNoAprobado(texto: string): string | undefined {
  const consulta = normalizarTexto(texto);
  return catalogoProyectos
    .filter((proyecto) => !PROYECTOS_APROBADOS_CHAT.has(proyecto.nombre))
    .sort((a, b) => b.nombre.length - a.nombre.length)
    .find((proyecto) => {
      const nombre = normalizarTexto(proyecto.nombre);
      return consulta.includes(nombre) || nombre.split(" ").some((parte) => parte.length > 3 && consulta.includes(parte));
    })?.nombre;
}

function detectarZona(texto: string): string | undefined {
  const alias: Array<[string, string]> = [
    ["la joya", "La Joya"],
    ["cerro colorado", "Cerro Colorado"],
    ["yura", "Yura"],
    ["uchumayo", "Uchumayo"],
    ["sachaca", "Sachaca"],
    ["tiabaya", "Tiabaya"],
    ["chiguata", "Chiguata"],
  ];
  return alias.find(([nombre]) => texto.includes(nombre))?.[1];
}

function detectarRechazo(texto: string): string | undefined {
  if (!/(no quiero|no me interesa|descarta|descartemos|no busco|prefiero no|cambia|cambié|mejor otra|otra zona)/.test(texto)) return undefined;
  return detectarZona(texto) ?? detectarProyecto(texto);
}

const perfilesProyecto: Record<string, {
  enfoque: string;
  idealPara: string;
  diferencia: string;
  colegio: string;
  prioridad: string[];
}> = {
  "Residencial San Isidro": {
    enfoque: "vivienda familiar y acceso directo",
    idealPara: "quien quiere planificar su vivienda y prioriza una opción práctica",
    diferencia: "está a pista y tiene lotes manejables de 150 a 270 metros cuadrados",
    colegio: "la distancia a colegios debe confirmarse con un asesor",
    prioridad: ["vivienda"],
  },
  "El Naranjal": {
    enfoque: "precio competitivo y más espacio",
    idealPara: "quien quiere un lote amplio o busca una alternativa económica en La Joya",
    diferencia: "tiene lotes desde 200 hasta 525 metros cuadrados y está frente a la campiña",
    colegio: "la distancia a colegios debe confirmarse con un asesor",
    prioridad: ["amplitud", "campina", "economico"],
  },
};

function detalleProyecto(nombre: string): string {
  const proyecto = proyectos.find((item) => item.nombre === nombre);
  const perfil = perfilesProyecto[nombre];
  if (!proyecto || !perfil) return "";
  return `${nombre}: desde ${fmtSoles(proyecto.precioDesde)}, lotes de ${proyecto.loteMinM2} a ${proyecto.loteMaxM2} metros cuadrados. Es una opción de ${perfil.enfoque}, ideal para ${perfil.idealPara}. Su diferencia es que ${perfil.diferencia}. Sobre colegios, ${perfil.colegio}.`;
}

function detectarPreferencias(texto: string): EstadoConversacion["preferencias"] {
  const preferencias: NonNullable<EstadoConversacion["preferencias"]> = {};
  if (/segur|tranquil|familiar|cerrad|vigil/.test(texto)) preferencias.seguridad = true;
  if (/colegio|colegios|escuela|familia|niñ/.test(texto)) preferencias.colegios = true;
  if (/econ[oó]mic|barato|bajo presupuesto|menos dinero|accesible|ahorrar/.test(texto)) preferencias.economico = true;
  if (/amplio|grande|metraje|metros|espacio|hect/.test(texto)) preferencias.amplitud = true;
  if (/inversi[oó]n|invertir|rentab|valoriz/.test(texto)) preferencias.inversion = true;
  if (/campi[nñ]a|campo|naturaleza|verde|aire libre/.test(texto)) preferencias.campina = true;
  if (/descans|escapad|vacacion|viaj|fines? de semana|recreaci[oó]n/.test(texto)) preferencias.descanso = true;
  if (/playa|costa|mar\b/.test(texto)) preferencias.playa = true;
  return Object.keys(preferencias).length ? preferencias : undefined;
}

function detectarPresupuesto(texto: string): number | undefined {
  const match = texto.match(/(?:presupuesto|hasta|menos de|m[aá]ximo|cuento con|dispongo de|tengo)\s*(?:de\s*)?(?:s\/\.?\s*)?([\d.,]+)\s*(mil|k)?/i);
  if (!match) return undefined;
  const raw = match[1];
  const normalized = raw.includes(",") && raw.includes(".")
    ? raw.replace(/[.,]/g, "")
    : /[.,]\d{3}$/.test(raw)
      ? raw.replace(/[.,]/g, "")
      : raw.replace(",", ".");
  const amount = Number(normalized) * (match[2] ? 1000 : 1);
  return Number.isFinite(amount) ? amount : undefined;
}

function recomendarPorPreferencias(
  preferencias: NonNullable<EstadoConversacion["preferencias"]>,
  rechazados: string[] = [],
  presupuestoMaximo?: number,
  incluirPagos = false
): string {
  if (preferencias.playa && !preferencias.campina && !preferencias.economico && !preferencias.amplitud) {
    return "No tengo información aprobada que confirme cercanía a playas ni tiempos de viaje. ¿La playa es indispensable o también considerarías un entorno de campo/campiña?";
  }
  if (preferencias.descanso && !preferencias.campina && !preferencias.playa
    && !preferencias.economico && !preferencias.amplitud && presupuestoMaximo === undefined) {
    return "Entiendo que buscas un lugar para escapadas o descanso. Para recomendarte sin asumir, ¿prefieres campo/campiña o necesitas estar cerca de una playa? No tengo distancias de viaje aprobadas.";
  }
  if (!preferencias.campina && !preferencias.economico && !preferencias.amplitud
    && !preferencias.descanso && !preferencias.playa && presupuestoMaximo === undefined
    && (preferencias.inversion || preferencias.seguridad || preferencias.colegios)) {
    return "No tengo datos aprobados para garantizar rentabilidad, seguridad ni distancia a colegios. Un asesor puede verificar esos detalles para el lote específico. ¿Qué presupuesto aproximado tienes para comparar las opciones disponibles?";
  }
  const proyectosDisponibles = proyectos.filter((proyecto) =>
    !rechazados.some((rechazo) => proyecto.zona === rechazo || proyecto.nombre === rechazo)
  );
  if (!proyectosDisponibles.length) {
    return "No me quedan alternativas aprobadas que coincidan con lo que descartaste. ¿Qué requisito podríamos flexibilizar para buscar otra opción?";
  }
  const dentroDelPresupuesto = presupuestoMaximo === undefined
    ? proyectosDisponibles
    : proyectosDisponibles.filter((proyecto) => proyecto.precioDesde <= presupuestoMaximo);
  if (presupuestoMaximo !== undefined && !dentroDelPresupuesto.length) {
    const precioMinimo = Math.min(...proyectosDisponibles.map((proyecto) => proyecto.precioDesde));
    return `Con ese tope no encuentro un proyecto aprobado cuyo precio desde esté dentro del presupuesto. La opción de entrada publicada comienza en ${fmtSoles(precioMinimo)}; el precio final y las condiciones deben confirmarse para el lote específico.`;
  }
  const coincidencias = dentroDelPresupuesto.map((proyecto) => {
    let puntos = 0;
    const perfil = perfilesProyecto[proyecto.nombre];
    if (preferencias.campina && perfil?.prioridad.includes("campina")) puntos += 10;
    if (preferencias.economico && perfil?.prioridad.includes("economico")) puntos += 5;
    if (preferencias.amplitud && perfil?.prioridad.includes("amplitud")) puntos += 5;
    if (presupuestoMaximo !== undefined) puntos += Math.max(0, 5 - Math.floor((presupuestoMaximo - proyecto.precioDesde) / 10000));
    return { proyecto, puntos };
  }).sort((a, b) => b.puntos - a.puntos);

  const principales = coincidencias.slice(0, 1).map(({ proyecto }) => {
    const perfil = perfilesProyecto[proyecto.nombre];
    return `${proyecto.nombre}, en ${proyecto.ubicacion}, desde ${fmtSoles(proyecto.precioDesde)}, lotes de ${proyecto.loteMinM2} a ${proyecto.loteMaxM2} m²: ${perfil?.enfoque ?? proyecto.descripcion}`;
  });
  const notaValidacion = preferencias.seguridad || preferencias.colegios || preferencias.inversion
    ? " No tengo datos aprobados para confirmar seguridad, distancia a colegios ni rentabilidad; un asesor puede validar esos puntos."
    : "";
  const notaDescanso = preferencias.descanso
    ? " La información disponible no confirma que el lote tenga uso turístico o recreativo ni tiempos de viaje."
    : "";
  const notaPresupuesto = presupuestoMaximo !== undefined
    ? " El precio publicado 'desde' no garantiza que haya un lote disponible dentro de tu presupuesto; hay que confirmar el lote exacto."
    : "";
  const notaPlaya = preferencias.playa
    ? " No tengo información aprobada que confirme cercanía a playas ni tiempos de viaje. Si también te sirve campo/campiña, El Naranjal figura frente a la campiña."
    : "";
  const pago = incluirPagos
    ? `\n\nModalidades informadas: ${planesPago.map((plan) => `${plan.nombre}: ${plan.descripcion}`).join(" ")} No puedo calcular una cuota ni una inicial sin el lote y las condiciones vigentes.`
    : "";
  return `Por lo que me cuentas${preferencias.descanso ? " para descanso o escapadas" : ""}, revisaría ${principales.join(" y ")}.${notaValidacion}${notaDescanso}${notaPlaya}${notaPresupuesto}${pago} ¿Quieres que comparemos precio, metraje o pagos?`;
}

function menuAyuda(): string {
  return "Cuéntame tu caso y lo tomo en cuenta: ¿buscas un lote para vivir, invertir o descansar? También puedo comparar presupuesto, tamaño, campo/campiña y formas de pago.";
}

function responderContextualmente(texto: string, estado: EstadoConversacion): string | null {
  if (/no s[eé]|no estoy segur|no tengo claro|ay[uú]dame a elegir|qu[eé] me recomiendas/.test(texto)) {
    return "No te preocupes, lo vemos juntos. Para recomendarte bien: ¿lo buscas para vivir, invertir o tener un terreno de descanso? Y, si ya tienes un presupuesto aproximado, también puedo filtrar las opciones.";
  }
  if (/es muy caro|caro|no me alcanza|presupuesto.*bajo|cu[aá]nto es lo m[ií]nimo/.test(texto)) {
    const precioMinimo = Math.min(...proyectos.map((proyecto) => proyecto.precioDesde));
    return `Entiendo, cuidemos tu presupuesto. Entre los proyectos con información validada, el precio publicado comienza en ${fmtSoles(precioMinimo)}; puedo comparar precio, metraje y formas de pago. ¿Cuál sería tu presupuesto máximo aproximado?`;
  }
  if (/d[oó]nde queda|lejos|cerca|acceso|carretera|transporte|movilidad/.test(texto) && !estado.proyectoInteres) {
    return "Los proyectos con información validada en este asistente están en La Joya, Arequipa. Si me indicas cuál te interesa, te comparto la ubicación disponible.";
  }
  if (/document|contrato|t[ií]tulo|legal|sunarp|independiz|habilitaci[oó]n/.test(texto)) {
    return "Puedo orientarte sobre el proyecto y coordinar una revisión con un asesor. La documentación y las condiciones exactas deben confirmarse para el lote específico antes de separar. ¿Qué proyecto te interesa revisar?";
  }
  if (/requisito|requisitos|qu[eé] necesito|c[oó]mo compro|pasos para/.test(texto)) {
    return "El proceso normalmente empieza eligiendo proyecto y lote, revisando disponibilidad y condiciones, y luego coordinando la separación con un asesor. ¿Quieres que te explique primero la visita o las formas de pago?";
  }
  if (/gracias|perfecto|entiendo|ya veo|okey|ok\b/.test(texto) && estado.turnos > 1) {
    return "Perfecto. Para ayudarte mejor, puedo comparar dos opciones, calcular una cuota referencial o coordinar una visita. ¿Qué te sería más útil ahora?";
  }
  return null;
}

export function responder(textoUsuario: string, estado: EstadoConversacion): TurnoResultado {
  const texto = textoUsuario.toLowerCase().trim();
  const base: EstadoConversacion = { ...estado, turnos: estado.turnos + 1 };
  const rechazo = detectarRechazo(texto);
  if (rechazo) {
    const zonasRechazadas = rechazo === "La Joya" || rechazo === "Cerro Colorado" || rechazo === "Yura" || rechazo === "Uchumayo" || rechazo === "Sachaca" || rechazo === "Tiabaya" || rechazo === "Chiguata"
      ? [...(estado.zonasRechazadas ?? []), rechazo]
      : estado.zonasRechazadas;
    const proyectosRechazados = perfilesProyecto[rechazo]
      ? [...(estado.proyectosRechazados ?? []), rechazo]
      : estado.proyectosRechazados;
    base.zonasRechazadas = [...new Set(zonasRechazadas ?? [])];
    base.proyectosRechazados = [...new Set(proyectosRechazados ?? [])];
    const disponibles = proyectos.filter((proyecto) =>
      !base.zonasRechazadas?.includes(proyecto.zona) && !base.proyectosRechazados?.includes(proyecto.nombre)
    );
    const opciones = disponibles.slice(0, 3).map((proyecto) => proyecto.nombre).join(", ");
    return {
      respuesta: `Entendido, descartamos ${rechazo}. Podemos revisar ${opciones}. ¿Prefieres una opción económica, amplia o cerca de otra zona?`,
      estado: base,
    };
  }
  if (/cambi[eé] de opini[oó]n|mejor para vivir|mejor para invertir|ahora quiero|en realidad/.test(texto)) {
    const nuevasPreferencias = detectarPreferencias(texto);
    base.preferencias = nuevasPreferencias ?? {};
    base.proyectoInteres = detectarProyecto(texto);
    return {
      respuesta: "Perfecto, cambiamos de enfoque. ¿Qué es más importante ahora: precio, tamaño, zona o vivir allí?",
      estado: base,
    };
  }
  const mencionProyecto = detectarProyecto(texto);
  if (mencionProyecto) base.proyectoInteres = mencionProyecto;
  const proyectoNoAprobado = detectarProyectoNoAprobado(texto);
  if (proyectoNoAprobado) {
    return {
      respuesta: `No tengo información comercial aprobada sobre ${proyectoNoAprobado}, así que no puedo confirmar su precio ni disponibilidad. Solo puedo orientarte sobre Residencial San Isidro y El Naranjal. ¿Cuál te interesa comparar?`,
      estado: base,
    };
  }
  if (mencionProyecto && /informaci[oó]n|detalle|cu[eé]ntame|diferencia|caracter[ií]stica|colegio|precio|tamañ|lote/.test(texto)) {
    return { respuesta: detalleProyecto(mencionProyecto), estado: base };
  }
  const preferenciasDetectadas = detectarPreferencias(texto);
  const presupuestoDetectado = detectarPresupuesto(texto);
  const consultaPagos = /pago|cuota|financia|inicial|contado|cr[eé]dito/.test(texto);
  if (preferenciasDetectadas || presupuestoDetectado !== undefined) {
    base.preferencias = { ...estado.preferencias, ...preferenciasDetectadas };
    base.presupuestoMaximo = presupuestoDetectado ?? estado.presupuestoMaximo;
    base.buscaPagos = estado.buscaPagos || consultaPagos;
    if (mencionProyecto) {
      const pagos = base.buscaPagos
        ? ` Modalidades informadas: ${planesPago.map((plan) => `${plan.nombre}: ${plan.descripcion}`).join(" ")} La cuota y la inicial deben confirmarse para el lote específico.`
        : "";
      const notaPlaya = base.preferencias.playa
        ? " No tengo información aprobada que confirme cercanía a playas ni tiempos de viaje."
        : "";
      const notaDescanso = base.preferencias.descanso
        ? " La información disponible no confirma uso turístico o recreativo ni tiempos de viaje."
        : "";
      return {
        respuesta: `${detalleProyecto(mencionProyecto)} Por lo que buscas, es una opción que vale la pena comparar.${notaPlaya}${notaDescanso}${pagos}`,
        estado: base,
        accion: base.buscaPagos ? { tipo: "sugerir_simulador" } : undefined,
      };
    }
    const preferenciasActuales = base.preferencias ?? {};
    if ((preferenciasActuales.colegios || preferenciasActuales.seguridad)
      && !preferenciasActuales.economico
      && !preferenciasActuales.amplitud
      && !preferenciasActuales.campina
      && !preferenciasActuales.descanso
      && !preferenciasActuales.playa
      && !preferenciasActuales.inversion
      && presupuestoDetectado === undefined) {
      return {
        respuesta: "No tengo datos aprobados para confirmar seguridad o distancia a colegios. Un asesor puede verificarlo para el lote específico. ¿Qué proyecto te interesa revisar: Residencial San Isidro o El Naranjal?",
        estado: base,
      };
    }
    return {
      respuesta: recomendarPorPreferencias(
        preferenciasActuales,
        [...(base.zonasRechazadas ?? []), ...(base.proyectosRechazados ?? [])],
        base.presupuestoMaximo,
        base.buscaPagos
      ),
      estado: base,
    };
  }
  const respuestaContextual = responderContextualmente(texto, estado);
  if (respuestaContextual) return { respuesta: respuestaContextual, estado: base };

  // --- Recolección de datos en curso (slot filling) ---
  if (estado.etapa === "pidiendo_proyecto") {
    const proyecto = mencionProyecto ?? proyectos[0].nombre;
    return {
      respuesta: `Con gusto. ¿Cuál es tu nombre completo para reservarte el cupo de la visita a ${proyecto}?`,
      estado: { ...base, etapa: "pidiendo_nombre", proyectoInteres: proyecto },
    };
  }

  if (estado.etapa === "pidiendo_nombre") {
    const nombre = capitalizar(textoUsuario);
    return {
      respuesta: `Gracias, ${nombre}. ¿Me confirmas tu número de celular para coordinar la visita?`,
      estado: { ...base, etapa: "pidiendo_telefono", nombre },
    };
  }

  if (estado.etapa === "pidiendo_telefono") {
    const telefono = extraerTelefono(textoUsuario) ?? textoUsuario.trim();
    const proyecto = estado.proyectoInteres ?? proyectos[0].nombre;
    const fechas = proximasFechasVisita(2);
    const opciones = fechas.map((f) => f.etiqueta).join(" o el ");
    return {
      respuesta: `Las visitas son sábados y domingos, de 9 a. m. a 5 p. m. ¿Te queda mejor el ${opciones}?`,
      estado: { ...base, etapa: "pidiendo_dia", telefono, proyectoInteres: proyecto },
      accion: { tipo: "crear_prospecto", nombre: estado.nombre ?? "Prospecto del asesor virtual", telefono, proyecto },
    };
  }

  if (estado.etapa === "pidiendo_dia") {
    const dia = textoUsuario.trim().replace(/^(el|la|este|esta)\s+/i, "");
    const proyecto = estado.proyectoInteres ?? proyectos[0].nombre;
    return {
      respuesta: `Listo, te anoté para ${proyecto} el ${dia}. Un asesor confirmará la hora. ¿Te ayudo con algo más?`,
      estado: { ...base, etapa: "conversando", diaVisita: dia },
      accion: {
        tipo: "agendar_visita",
        nombre: estado.nombre ?? "Prospecto del asesor virtual",
        telefono: estado.telefono ?? "",
        proyecto,
        dia,
      },
    };
  }

  // --- Despedida ---
  if (/^(gracias|muchas gracias|ok gracias|listo|nada más|eso es todo|adi[oó]s|chau|hasta luego)\b/.test(texto)) {
    return {
      respuesta: `Con gusto. Cualquier otra consulta puedes escribirnos al WhatsApp ${empresa.whatsapp} o volver a hablar conmigo cuando quieras. ¡Que tengas un excelente día!`,
      estado: { ...base, etapa: "cierre" },
    };
  }

  // --- Intención de agendar visita ---
  if (/visita|agendar|cita|conocer el (lote|terreno)|ir a ver|recorrer/.test(texto)) {
    const proyecto = base.proyectoInteres;
    if (!proyecto) {
      return {
        respuesta: "Con gusto te agendo una visita. ¿Te interesa Residencial San Isidro o El Naranjal?",
        estado: { ...base, etapa: "pidiendo_proyecto" },
      };
    }
    return {
      respuesta: `Perfecto, te agendo una visita a ${proyecto}. ¿Cuál es tu nombre completo?`,
      estado: { ...base, etapa: "pidiendo_nombre", proyectoInteres: proyecto },
    };
  }

  // --- Precio ---
  if (/precio|cu[aá]nto (cuesta|vale)|costo/.test(texto)) {
    if (base.proyectoInteres) {
      return { respuesta: describirProyecto(base.proyectoInteres), estado: base };
    }
    return {
      respuesta: `Nuestros precios desde: ${listarProyectos()}. ¿Sobre cuál te gustaría más detalle?`,
      estado: base,
    };
  }

  // --- Tamaño de lote ---
  if (/metros|m2|m²|tama[nñ]o/.test(texto)) {
    if (base.proyectoInteres) {
      return { respuesta: describirProyecto(base.proyectoInteres), estado: base };
    }
    const detalle = proyectos.map((p) => `${p.nombre}: de ${p.loteMinM2} a ${p.loteMaxM2} m²`).join("; ");
    return { respuesta: `Los tamaños disponibles son — ${detalle}.`, estado: base };
  }

  // --- Disponibilidad ---
  if (/disponib|quedan|stock|[uú]ltimos lotes|cu[aá]ntos lotes/.test(texto)) {
    if (base.proyectoInteres) {
      const p = proyectos.find((x) => x.nombre === base.proyectoInteres);
      if (p) {
        return {
          respuesta:
            p.estado === "Últimos lotes"
              ? `En ${p.nombre} quedan solo ${p.unidadesDisponibles} lotes disponibles — es la etapa final del proyecto.`
              : `${p.nombre} está en preventa, con ${p.unidadesDisponibles} lotes disponibles de un total de ${p.unidadesTotal}.`,
          estado: base,
        };
      }
    }
    const detalle = proyectos.map((p) => `${p.nombre}: ${p.unidadesDisponibles} lotes disponibles (${p.estado.toLowerCase()})`).join("; ");
    return { respuesta: detalle, estado: base };
  }

  // --- Ubicación ---
  if (/ubicaci[oó]n|d[oó]nde queda|direcci[oó]n|c[oó]mo llegar|zona/.test(texto)) {
    if (base.proyectoInteres) {
      const p = proyectos.find((x) => x.nombre === base.proyectoInteres);
      return { respuesta: `${p?.nombre} está en ${p?.ubicacion}.`, estado: base };
    }
    return {
      respuesta: `Ambos proyectos están en el sector de San Isidro, distrito de La Joya, Arequipa. Nuestra oficina está en ${empresa.direccion}.`,
      estado: base,
    };
  }

  // --- Financiamiento / cuotas ---
  if (/financia|cuota|pagar|inicial|cr[eé]dito|mensualidad|contado/.test(texto)) {
    if ((estado.preferencias && Object.keys(estado.preferencias).length) || estado.presupuestoMaximo !== undefined) {
      base.buscaPagos = true;
      return {
        respuesta: recomendarPorPreferencias(
          estado.preferencias ?? {},
          [...(estado.zonasRechazadas ?? []), ...(estado.proyectosRechazados ?? [])],
          estado.presupuestoMaximo,
          true
        ),
        estado: base,
      };
    }
    if (base.proyectoInteres) {
      const proyecto = proyectos.find((item) => item.nombre === base.proyectoInteres);
      return {
        respuesta: `${proyecto ? detalleProyecto(proyecto.nombre) : ""} Modalidades disponibles: ${planesPago.map((plan) => `${plan.nombre}: ${plan.descripcion}`).join(" ")} La cuota y la inicial deben confirmarse para el lote específico.`,
        estado: base,
        accion: { tipo: "sugerir_simulador" },
      };
    }
    return {
      respuesta: `Puedes pagar al contado o en cuotas de 12 o 24 meses. También hay financiamiento bancario. ¿Quieres que calculemos una cuota?`,
      estado: base,
      accion: { tipo: "sugerir_simulador" },
    };
  }

  // --- Hablar con un asesor humano ---
  if (/asesor humano|hablar con (alguien|una persona)|persona real|n[uú]mero de whatsapp|llamar/.test(texto)) {
    return {
      respuesta: `Claro, puedes escribirnos directo al WhatsApp ${empresa.whatsapp} o llamarnos al ${empresa.telefono}. Un asesor de ${empresa.nombreComercial} te atenderá.`,
      estado: base,
    };
  }

  // --- Catálogo general de proyectos ---
  if (/proyecto|qu[eé] tienen|qu[eé] venden|cat[aá]logo|opciones|lotes tienen/.test(texto)) {
    return {
      respuesta: `Puedo orientarte sobre Residencial San Isidro y El Naranjal, los proyectos con información comercial validada en este asistente. ¿Prefieres comparar precios, zonas o tamaños?`,
      estado: base,
    };
  }

  // --- Saludo simple en medio de la conversación ---
  if (/^(hola|buenas|buenos d[ií]as|buenas tardes|buenas noches)\b/.test(texto)) {
    return { respuesta: menuAyuda(), estado: base };
  }

  // --- Fallback: ningún intent local coincidió. El panel puede reintentar con el LLM (chat-lotes)
  // antes de mostrar este mensaje genérico, para dar una respuesta más útil sin salirse del guion. ---
  return {
    respuesta: `No estoy segura de haber entendido bien. ${menuAyuda()}`,
    estado: base,
    esFallback: true,
  };
}

export function resumenPrecio(proyecto: string): string {
  const p = proyectos.find((x) => x.nombre === proyecto);
  return p ? fmtSoles(p.precioDesde) : "";
}
