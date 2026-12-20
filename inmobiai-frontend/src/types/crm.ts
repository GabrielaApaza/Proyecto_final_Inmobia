export type ScoreLevel = "Alta" | "Media" | "Baja";

export type EtapaApi = "PROSPECTO" | "CONTACTADO" | "VISITA_AGENDADA" | "RESERVA" | "CLIENTE";
export type NivelApi = "ALTA" | "MEDIA" | "BAJA";
export type OrigenApi = "WHATSAPP" | "FORMULARIO_WEB" | "REFERIDO" | "LLAMADA" | "ASESOR_VIRTUAL";

/** Cliente con etiquetas en español, como lo usan las pantallas y el copiloto. */
export interface Cliente {
  id: string;
  nombre: string;
  telefono: string;
  email: string;
  origen: "WhatsApp" | "Formulario web" | "Referido" | "Llamada" | "Chat web";
  asesor: string;
  proyectoInteres: string;
  presupuesto: number;
  score: number;
  scoreLevel: ScoreLevel;
  scoreRazon: string;
  etapa: "Prospecto" | "Contactado" | "Visita agendada" | "Reserva" | "Cliente";
  ultimaInteraccion: string;
  diasSinContacto: number;
  objeciones: string[];
}

/** Cliente tal como lo devuelve GET /api/v1/clientes. */
export interface ClienteApi {
  id: number;
  nombre: string;
  telefono: string;
  email: string | null;
  origen: OrigenApi | null;
  presupuesto: number | null;
  etapa: EtapaApi;
  scoreIA: number | null;
  nivelScore: NivelApi | null;
  explicacionScore: string | null;
  ultimaInteraccion: string | null;
  asesor: { nombre: string; email: string } | null;
  proyectoInteres: { nombre: string } | null;
}

export const ETAPA_LABEL: Record<EtapaApi, Cliente["etapa"]> = {
  PROSPECTO: "Prospecto",
  CONTACTADO: "Contactado",
  VISITA_AGENDADA: "Visita agendada",
  RESERVA: "Reserva",
  CLIENTE: "Cliente",
};

export const NIVEL_LABEL: Record<NivelApi, ScoreLevel> = { ALTA: "Alta", MEDIA: "Media", BAJA: "Baja" };

export const ORIGEN_LABEL: Record<OrigenApi, Cliente["origen"]> = {
  WHATSAPP: "WhatsApp",
  FORMULARIO_WEB: "Formulario web",
  REFERIDO: "Referido",
  LLAMADA: "Llamada",
  ASESOR_VIRTUAL: "Chat web",
};

export function diasDesde(fechaIso: string | null): number {
  if (!fechaIso) return 0;
  const fecha = new Date(fechaIso).getTime();
  if (Number.isNaN(fecha)) return 0;
  return Math.max(0, Math.floor((Date.now() - fecha) / 86_400_000));
}

export function convertirCliente(c: ClienteApi): Cliente {
  return {
    id: String(c.id),
    nombre: c.nombre,
    telefono: c.telefono,
    email: c.email ?? "",
    origen: c.origen ? ORIGEN_LABEL[c.origen] : "Formulario web",
    asesor: c.asesor?.nombre ?? "Sin asignar",
    proyectoInteres: c.proyectoInteres?.nombre ?? "Sin proyecto",
    presupuesto: c.presupuesto ?? 0,
    score: c.scoreIA ?? 0,
    scoreLevel: c.nivelScore ? NIVEL_LABEL[c.nivelScore] : "Baja",
    scoreRazon: c.explicacionScore ?? "",
    etapa: ETAPA_LABEL[c.etapa],
    ultimaInteraccion: c.ultimaInteraccion ?? "",
    diasSinContacto: diasDesde(c.ultimaInteraccion),
    objeciones: [],
  };
}
