import { empresa, planesPago, proyectos } from "@/data/mockData";

const PROYECTOS_APROBADOS_CHAT = new Set(["Residencial San Isidro", "El Naranjal"]);
const proyectosAprobados = proyectos.filter((proyecto) => PROYECTOS_APROBADOS_CHAT.has(proyecto.nombre));

export function fmtSoles(n: number) {
  return new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN", maximumFractionDigits: 0 }).format(n);
}

export function describirProyecto(nombre: string): string {
  const p = proyectosAprobados.find((x) => x.nombre.toLowerCase() === nombre.toLowerCase());
  if (!p) return "";
  const disponibilidad =
    p.estado === "Últimos lotes"
      ? `quedan solo ${p.unidadesDisponibles} lotes disponibles`
      : `hay ${p.unidadesDisponibles} lotes disponibles en preventa`;
  return `${p.nombre} está en ${p.ubicacion}. Los lotes van de ${p.loteMinM2} a ${p.loteMaxM2} metros cuadrados, desde ${fmtSoles(
    p.precioDesde
  )}, y ${disponibilidad}.`;
}

export function listarProyectos(): string {
  return proyectosAprobados
    .map(
      (p) =>
        `${p.nombre}: desde ${fmtSoles(p.precioDesde)}, lotes desde ${p.loteMinM2} metros cuadrados`
    )
    .join("; y ");
}

export function listarPlanesPago(): string {
  return planesPago
    .map((plan) => (plan.meses === 0 ? plan.nombre : `${plan.nombre.toLowerCase()}`))
    .join(", ");
}

export function datosContacto() {
  return empresa;
}

/** Próximos días válidos de visita (solo sábados y domingos), en formato legible. */
export function proximasFechasVisita(cantidad = 3): { fecha: Date; etiqueta: string }[] {
  const resultado: { fecha: Date; etiqueta: string }[] = [];
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  cursor.setDate(cursor.getDate() + 1);

  const formateador = new Intl.DateTimeFormat("es-PE", { weekday: "long", day: "numeric", month: "long" });

  while (resultado.length < cantidad) {
    const dia = cursor.getDay();
    if (dia === 0 || dia === 6) {
      const etiqueta = formateador.format(cursor);
      resultado.push({ fecha: new Date(cursor), etiqueta: etiqueta.charAt(0).toUpperCase() + etiqueta.slice(1) });
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return resultado;
}
