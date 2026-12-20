import { empresa, proyectos } from "@/lib/catalogo";
import { describirProyecto, fmtSoles, listarProyectos, proximasFechasVisita } from "@/lib/assistant/knowledge";

/** Nombres de material antiguo que Araca no comercializa: se aclara en lugar de inventar datos. */
const PROYECTOS_NO_COMERCIALIZADOS = [
  "Alto La Joya", "Valle Colorado", "Pampa de Yura", "Uchumayo Campiña",
  "Sachaca Horizonte", "Terrazas de Tiabaya", "Mirador de Chiguata",
];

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
  | { tipo: "solicitar_contacto"; nombre: string; telefono: string; proyecto: string; dia: string }
  | { tipo: "sugerir_simulador" };

export interface TurnoResultado {
  respuesta: string;
  estado: EstadoConversacion;
  accion?: AccionAsistente;
  /** Indica que la consulta no coincidió con una respuesta local. */
  esFallback?: boolean;
}

export const estadoInicial: EstadoConversacion = { etapa: "inicio", turnos: 0 };

export function saludoInicial(): string {
  const hora = new Date().getHours();
  const saludo = hora < 12 ? "Buenos días" : hora < 19 ? "Buenas tardes" : "Buenas noches";
  return `${saludo}, soy la asistente de ${empresa.nombreComercial}. ¿Buscas un lote para vivir, para invertir o para descansar?`;
}

/** Cuota mensual de referencia del lote más económico, con 20 % de inicial y sin intereses. */
function cuotasReferenciales(nombre: string): string {
  const p = proyectos.find((x) => x.nombre === nombre);
  if (!p) return "";
  const inicial = Math.round(p.precioDesde * 0.2);
  const saldo = p.precioDesde - inicial;
  return `Por ejemplo, el lote más económico de ${p.nombre} cuesta ${fmtSoles(p.precioDesde)}. Con una inicial de ${fmtSoles(inicial)}, pagarías unos ${fmtSoles(Math.round(saldo / 12))} al mes en 12 meses, o ${fmtSoles(Math.round(saldo / 24))} en 24 meses, sin intereses.`;
}

const FORMAS_DE_PAGO = "Puedes pagar al contado, en 12 o 24 cuotas sin intereses directamente con la inmobiliaria, o con un crédito bancario.";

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
  return PROYECTOS_NO_COMERCIALIZADOS.find((nombre) => consulta.includes(normalizarTexto(nombre)));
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
  return `${nombre} tiene lotes de ${proyecto.loteMinM2} a ${proyecto.loteMaxM2} metros cuadrados desde ${fmtSoles(proyecto.precioDesde)}, y hoy quedan ${proyecto.unidadesDisponibles} disponibles. Es ideal para ${perfil.idealPara}: ${perfil.diferencia}.`;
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
    return "No tengo datos sobre playas ni tiempos de viaje. ¿La playa es indispensable o también considerarías campo?";
  }
  if (preferencias.descanso && !preferencias.campina && !preferencias.playa
    && !preferencias.economico && !preferencias.amplitud && presupuestoMaximo === undefined) {
    return "¿Prefieres campo o necesitas estar cerca de una playa? No tengo tiempos de viaje confirmados.";
  }
  if (!preferencias.campina && !preferencias.economico && !preferencias.amplitud
    && !preferencias.descanso && !preferencias.playa && presupuestoMaximo === undefined
    && (preferencias.inversion || preferencias.seguridad || preferencias.colegios)) {
    return "No puedo confirmar rentabilidad, seguridad ni distancia a colegios. Un asesor puede revisar esos datos. ¿Qué presupuesto tienes en mente?";
  }
  const proyectosDisponibles = proyectos.filter((proyecto) =>
    !rechazados.some((rechazo) => proyecto.zona === rechazo || proyecto.nombre === rechazo)
  );
  if (!proyectosDisponibles.length) {
    return "Con esos requisitos no encuentro otra opción. ¿Cuál podrías flexibilizar?";
  }
  const dentroDelPresupuesto = presupuestoMaximo === undefined
    ? proyectosDisponibles
    : proyectosDisponibles.filter((proyecto) => proyecto.precioDesde <= presupuestoMaximo);
  if (presupuestoMaximo !== undefined && !dentroDelPresupuesto.length) {
    const precioMinimo = Math.min(...proyectosDisponibles.map((proyecto) => proyecto.precioDesde));
    return `Con ese monto no alcanza para un lote completo: el más económico cuesta ${fmtSoles(precioMinimo)}. Pero puedes separarlo con una inicial y pagar el resto en cuotas sin intereses. ¿Te calculo cuánto saldría al mes?`;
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
    return `${proyecto.nombre}, con lotes de ${proyecto.loteMinM2} a ${proyecto.loteMaxM2} metros cuadrados desde ${fmtSoles(proyecto.precioDesde)}, pensado para ${perfil?.enfoque ?? proyecto.descripcion}`;
  });
  const notaValidacion = preferencias.seguridad || preferencias.colegios || preferencias.inversion
    ? " Sobre seguridad, colegios o rentabilidad, un asesor te puede dar el dato exacto."
    : "";
  const notaPlaya = preferencias.playa
    ? " No tengo datos de playas, pero El Naranjal está frente a la campiña."
    : "";
  const pago = incluirPagos ? `\n\n${cuotasReferenciales(coincidencias[0].proyecto.nombre)}` : "";
  const cierre = incluirPagos ? "¿Quieres que coordinemos una visita?" : "¿Te calculo las cuotas o prefieres coordinar una visita?";
  return `Por lo que me cuentas${preferencias.descanso ? " para descanso o escapadas" : ""}, te recomendaría ${principales.join(" y ")}.${notaValidacion}${notaPlaya}${pago} ${cierre}`;
}

function menuAyuda(): string {
  return "¿Buscas para vivir, invertir o descansar? También puedo comparar precios, tamaños y formas de pago.";
}

function responderContextualmente(texto: string, estado: EstadoConversacion): string | null {
  if (/no s[eé]|no estoy segur|no tengo claro|ay[uú]dame a elegir|qu[eé] me recomiendas/.test(texto)) {
    return "¿Lo buscas para vivir, invertir o descansar? Si tienes un presupuesto aproximado, puedo filtrar las opciones.";
  }
  if (/es muy caro|caro|no me alcanza|presupuesto.*bajo|cu[aá]nto es lo m[ií]nimo/.test(texto)) {
    const precioMinimo = Math.min(...proyectos.map((proyecto) => proyecto.precioDesde));
    return `El lote más económico está en ${fmtSoles(precioMinimo)}, y lo puedes pagar en cuotas sin intereses. ¿Con cuánto te gustaría empezar?`;
  }
  if (/d[oó]nde queda|lejos|cerca|acceso|carretera|transporte|movilidad/.test(texto) && !estado.proyectoInteres) {
    return "Los proyectos están en La Joya, Arequipa. Dime cuál te interesa y te comparto su ubicación.";
  }
  if (/document|contrato|t[ií]tulo|legal|sunarp|independiz|habilitaci[oó]n/.test(texto)) {
    return "Los documentos de cada lote los revisa contigo un asesor antes de separar, para que firmes con todo claro. ¿Qué proyecto te interesa?";
  }
  if (/requisito|requisitos|qu[eé] necesito|c[oó]mo compro|pasos para/.test(texto)) {
    return "Es sencillo: eliges el proyecto, visitas el lote un fin de semana y lo separas con una inicial; el asesor te acompaña en todo. ¿Empezamos por la visita o por las formas de pago?";
  }
  if (/gracias|perfecto|entiendo|ya veo|okey|ok\b/.test(texto) && estado.turnos > 1) {
    return "Puedo comparar dos opciones, revisar las cuotas o coordinar una visita. ¿Qué prefieres?";
  }
  return null;
}

export function responder(textoUsuario: string, estado: EstadoConversacion): TurnoResultado {
  const texto = textoUsuario.toLowerCase().trim();
  const base: EstadoConversacion = { ...estado, turnos: estado.turnos + 1 };
  const rechazo = detectarRechazo(texto);
  if (rechazo) {
    const zonasRechazadas = !perfilesProyecto[rechazo]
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
    const opciones = disponibles.map((proyecto) => proyecto.nombre).join(" y ");
    return {
      respuesta: opciones
        ? `Entendido, dejamos de lado ${rechazo}. Nos queda ${opciones}. ¿Te cuento más?`
        : `Entendido. Por ahora nuestros lotes están todos en La Joya, así que no tengo otra zona que ofrecerte. Si cambias de idea, aquí estoy.`,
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
      respuesta: `${proyectoNoAprobado} no es un proyecto que Araca venda hoy. Lo que tenemos son Residencial San Isidro y El Naranjal, en La Joya. ¿Te cuento de alguno?`,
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
      const pagos = base.buscaPagos ? ` ${cuotasReferenciales(mencionProyecto)}` : "";
      const notaPlaya = base.preferencias.playa ? " No tengo datos de playas cercanas." : "";
      return {
        respuesta: `${detalleProyecto(mencionProyecto)}${notaPlaya}${pagos}`,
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
        respuesta: "Sobre seguridad y colegios cercanos, un asesor te puede dar el dato exacto en la visita. ¿Qué proyecto te interesa: Residencial San Isidro o El Naranjal?",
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

  // Recopila los datos necesarios para una visita.
  if (estado.etapa === "pidiendo_proyecto") {
    const proyecto = mencionProyecto ?? proyectos[0].nombre;
    return {
      respuesta: `¿A nombre de quién coordinamos la visita a ${proyecto}?`,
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
      respuesta: `Las visitas son sábados y domingos, de 9 a. m. a 5 p. m. ¿Qué día te queda mejor: el ${opciones}?`,
      estado: { ...base, etapa: "pidiendo_dia", telefono, proyectoInteres: proyecto },
    };
  }

  if (estado.etapa === "pidiendo_dia") {
    const dia = textoUsuario.trim().replace(/^(el|la|este|esta)\s+/i, "");
    const proyecto = estado.proyectoInteres ?? proyectos[0].nombre;
    return {
      respuesta: `Listo, anoto la visita a ${proyecto} para el ${dia}. Un asesor te llamará para confirmar la hora; revisa que tus datos estén bien y envía la solicitud.`,
      estado: { ...base, etapa: "conversando", diaVisita: dia },
      accion: {
        tipo: "solicitar_contacto",
        nombre: estado.nombre ?? "Prospecto sin nombre",
        telefono: estado.telefono ?? "",
        proyecto,
        dia,
      },
    };
  }

  if (/^(gracias|muchas gracias|ok gracias|listo|nada más|eso es todo|adi[oó]s|chau|hasta luego)\b/.test(texto)) {
    return {
      respuesta: `Gracias a ti. Si te surge otra duda, escríbenos al WhatsApp ${empresa.whatsapp}. Que tengas un buen día.`,
      estado: { ...base, etapa: "cierre" },
    };
  }

  if (/visita|agendar|cita|conocer el (lote|terreno)|ir a ver|recorrer/.test(texto)) {
    const proyecto = base.proyectoInteres;
    if (!proyecto) {
      return {
        respuesta: "¿Qué proyecto quieres visitar: Residencial San Isidro o El Naranjal?",
        estado: { ...base, etapa: "pidiendo_proyecto" },
      };
    }
    return {
      respuesta: `¿A nombre de quién coordinamos la visita a ${proyecto}?`,
      estado: { ...base, etapa: "pidiendo_nombre", proyectoInteres: proyecto },
    };
  }

  if (/precio|cu[aá]nto (cuesta|vale)|costo/.test(texto)) {
    if (base.proyectoInteres) {
      return { respuesta: describirProyecto(base.proyectoInteres), estado: base };
    }
    return {
      respuesta: `Los precios empiezan en: ${listarProyectos()}. ¿Qué proyecto te interesa?`,
      estado: base,
    };
  }

  if (/metros|m2|m²|tama[nñ]o/.test(texto)) {
    if (base.proyectoInteres) {
      return { respuesta: describirProyecto(base.proyectoInteres), estado: base };
    }
    const detalle = proyectos.map((p) => `${p.nombre}: de ${p.loteMinM2} a ${p.loteMaxM2} m²`).join("; ");
    return { respuesta: `Los lotes van de ${detalle}.`, estado: base };
  }

  if (/disponib|quedan|stock|[uú]ltimos lotes|cu[aá]ntos lotes/.test(texto)) {
    if (base.proyectoInteres) {
      const p = proyectos.find((x) => x.nombre === base.proyectoInteres);
      if (p) {
        return {
          respuesta:
            p.estado === "Últimos lotes"
              ? `En ${p.nombre} solo quedan ${p.unidadesDisponibles} lotes, así que conviene separar pronto si te interesa.`
              : `${p.nombre} tiene ${p.unidadesDisponibles} de ${p.unidadesTotal} lotes disponibles.`,
          estado: base,
        };
      }
    }
    const detalle = proyectos.map((p) => `${p.nombre} tiene ${p.unidadesDisponibles} lotes disponibles`).join(" y ");
    return { respuesta: `${detalle}. ¿Cuál te interesa?`, estado: base };
  }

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
        respuesta: `${FORMAS_DE_PAGO} ${proyecto ? cuotasReferenciales(proyecto.nombre) : ""}`.trim(),
        estado: base,
        accion: { tipo: "sugerir_simulador" },
      };
    }
    return {
      respuesta: `${FORMAS_DE_PAGO} ¿Para qué proyecto te calculo la cuota: Residencial San Isidro o El Naranjal?`,
      estado: base,
      accion: { tipo: "sugerir_simulador" },
    };
  }

  if (/asesor humano|hablar con (alguien|una persona)|persona real|n[uú]mero de whatsapp|llamar/.test(texto)) {
    return {
      respuesta: `Claro. Escríbenos al WhatsApp ${empresa.whatsapp} o llámanos al ${empresa.telefono} y un asesor te atiende.`,
      estado: base,
    };
  }

  if (/proyecto|qu[eé] tienen|qu[eé] venden|cat[aá]logo|opciones|lotes tienen/.test(texto)) {
    return {
      respuesta: `Tenemos dos proyectos en La Joya: ${listarProyectos()}. ¿Cuál te interesa?`,
      estado: base,
    };
  }

  if (/^(hola|buenas|buenos d[ií]as|buenas tardes|buenas noches)\b/.test(texto)) {
    return { respuesta: menuAyuda(), estado: base };
  }

  // El panel puede consultar el servicio antes de mostrar esta respuesta general.
  return {
    respuesta: "Perdona, no te entendí bien. ¿Quieres saber de precios, tamaños, formas de pago o coordinar una visita?",
    estado: base,
    esFallback: true,
  };
}

export function resumenPrecio(proyecto: string): string {
  const p = proyectos.find((x) => x.nombre === proyecto);
  return p ? fmtSoles(p.precioDesde) : "";
}
