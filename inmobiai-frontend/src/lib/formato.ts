export function fmtSoles(n: number | null | undefined, decimales = 0) {
  return new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency: "PEN",
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  }).format(Number(n ?? 0));
}

export function fmtNumero(n: number | null | undefined) {
  return new Intl.NumberFormat("es-PE").format(Number(n ?? 0));
}

const fechaCorta = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "short" });
const fechaLarga = new Intl.DateTimeFormat("es-PE", { weekday: "long", day: "numeric", month: "long" });
const hora = new Intl.DateTimeFormat("es-PE", { hour: "numeric", minute: "2-digit" });
const mesAnio = new Intl.DateTimeFormat("es-PE", { month: "short" });

function aFecha(valor: string | Date | null | undefined): Date | null {
  if (!valor) return null;
  const fecha = valor instanceof Date ? valor : new Date(valor);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

/** "12 ago" */
export function fmtFecha(valor: string | Date | null | undefined) {
  const fecha = aFecha(valor);
  return fecha ? fechaCorta.format(fecha).replace(".", "") : "Sin fecha";
}

/** "Sábado 14 de diciembre, 10:30 a. m." */
export function fmtFechaHora(valor: string | Date | null | undefined) {
  const fecha = aFecha(valor);
  if (!fecha) return "Sin fecha";
  const dia = fechaLarga.format(fecha);
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)}, ${hora.format(fecha)}`;
}

/** "2026-11" → "nov" */
export function fmtMes(clave: string) {
  const [anio, mes] = clave.split("-").map(Number);
  if (!anio || !mes) return clave;
  return mesAnio.format(new Date(anio, mes - 1, 1)).replace(".", "");
}

/** "Hace 18 min", "Hace 3 h", "Ayer", "12 ago" */
export function fmtHace(valor: string | Date | null | undefined) {
  const fecha = aFecha(valor);
  if (!fecha) return "";
  const minutos = Math.round((Date.now() - fecha.getTime()) / 60_000);
  if (minutos < 1) return "Ahora";
  if (minutos < 60) return `Hace ${minutos} min`;
  const horas = Math.round(minutos / 60);
  if (horas < 24) return `Hace ${horas} h`;
  const dias = Math.round(horas / 24);
  if (dias === 1) return "Ayer";
  if (dias < 7) return `Hace ${dias} días`;
  return fmtFecha(fecha);
}

export function fmtDiasSinContacto(dias: number) {
  if (dias <= 0) return "Contactado hoy";
  if (dias === 1) return "Hace 1 día";
  return `Hace ${dias} días`;
}

export const ETAPA_TEXTO: Record<string, string> = {
  PROSPECTO: "Prospecto",
  CONTACTADO: "Contactado",
  VISITA_AGENDADA: "Visita agendada",
  RESERVA: "Reserva",
  CLIENTE: "Cliente",
};

export const ORIGEN_TEXTO: Record<string, string> = {
  WHATSAPP: "WhatsApp",
  FORMULARIO_WEB: "Formulario web",
  REFERIDO: "Referido",
  LLAMADA: "Llamada",
  ASESOR_VIRTUAL: "Chat web",
};

export function nivelDesdeApi(nivel: string | null | undefined): "Alta" | "Media" | "Baja" {
  return nivel === "ALTA" ? "Alta" : nivel === "MEDIA" ? "Media" : "Baja";
}
