import { useEffect, useState } from "react";
import { BACKEND_URL } from "@/lib/api";

/** Datos de contacto de la empresa. */
export const empresa = {
  razonSocial: "Araca Inmobiliaria y Desarrollo S.A.C.",
  nombreComercial: "Araca Inmobiliaria",
  ciudad: "Arequipa",
  direccion: "Calle San José 211, 2° piso, Of. 2, Arequipa",
  telefono: "+51 929 695 926",
  whatsapp: "+51 922 023 642",
  email: "contacto@aracainmobiliaria.com",
  horarioVisitas: "Sábados y domingos, de 9:00 a. m. a 5:00 p. m.",
  diasVisita: [0, 6] as const, // 0 = domingo, 6 = sábado (Date.getDay())
};

export interface PlanPago {
  id: string;
  nombre: string;
  descripcion: string;
  meses: number; // 0 = pago único
  tasaInteresAnual: number; // porcentaje anual, 0 = sin intereses
}

export const planesPago: PlanPago[] = [
  { id: "contado", nombre: "Al contado", descripcion: "Descuento aplicable por pago único al momento de la separación.", meses: 0, tasaInteresAnual: 0 },
  { id: "doce", nombre: "12 meses sin intereses", descripcion: "Cuotas mensuales fijas, sin intereses, directamente con la inmobiliaria.", meses: 12, tasaInteresAnual: 0 },
  { id: "veinticuatro", nombre: "24 meses sin intereses", descripcion: "Plazo extendido sin intereses. Sujeto a evaluación y cuota inicial mínima.", meses: 24, tasaInteresAnual: 0 },
  { id: "financiado", nombre: "Financiamiento bancario", descripcion: "Crédito a más largo plazo a través de una entidad financiera asociada.", meses: 60, tasaInteresAnual: 14 },
];

export interface Proyecto {
  id: string;
  nombre: string;
  ubicacion: string;
  zona: string;
  estado: "Preventa" | "Últimos lotes";
  loteMinM2: number;
  loteMaxM2: number;
  unidadesTotal: number;
  unidadesDisponibles: number;
  precioDesde: number;
  consultasMes: number;
  descripcion: string;
}

interface ProyectoApi {
  id: number;
  nombre: string;
  ubicacion: string | null;
  zona: string | null;
  descripcion: string | null;
  estado: "PREVENTA" | "ULTIMOS_LOTES" | "AGOTADO";
  unidadesTotal: number | null;
  unidadesDisponibles: number | null;
  precioDesde: number | null;
  loteMinM2: number | null;
  loteMaxM2: number | null;
  consultasMes: number | null;
}

/**
 * Catálogo vigente. Arranca con los valores publicados de los dos proyectos y se
 * reemplaza en sitio con los de PostgreSQL al llamar a cargarCatalogo(), para que
 * los motores de conversación (que importan este arreglo) vean siempre lo último.
 */
export const proyectos: Proyecto[] = [
  {
    id: "residencial-san-isidro",
    nombre: "Residencial San Isidro",
    ubicacion: "San Isidro, La Joya, Arequipa (pista a San Isidro)",
    zona: "La Joya",
    estado: "Preventa",
    loteMinM2: 150,
    loteMaxM2: 270,
    unidadesTotal: 186,
    unidadesDisponibles: 124,
    precioDesde: 13900,
    consultasMes: 0,
    descripcion: "Habilitación urbana en preventa con lotes desde 150 m² hasta 270 m², a pista y con acceso directo desde San Isidro.",
  },
  {
    id: "el-naranjal",
    nombre: "El Naranjal",
    ubicacion: "San Isidro, La Joya, Arequipa (frente a la campiña)",
    zona: "La Joya",
    estado: "Últimos lotes",
    loteMinM2: 200,
    loteMaxM2: 525,
    unidadesTotal: 98,
    unidadesDisponibles: 11,
    precioDesde: 13500,
    consultasMes: 0,
    descripcion: "Últimos lotes frente a la campiña de La Joya, con tamaños desde 200 m² hasta 525 m² para quienes buscan más terreno.",
  },
];

function convertir(p: ProyectoApi, respaldo?: Proyecto): Proyecto {
  return {
    id: String(p.id),
    nombre: p.nombre,
    ubicacion: p.ubicacion ?? respaldo?.ubicacion ?? "",
    zona: p.zona ?? respaldo?.zona ?? "",
    estado: p.estado === "ULTIMOS_LOTES" ? "Últimos lotes" : "Preventa",
    loteMinM2: Math.round(Number(p.loteMinM2 ?? respaldo?.loteMinM2 ?? 0)),
    loteMaxM2: Math.round(Number(p.loteMaxM2 ?? respaldo?.loteMaxM2 ?? 0)),
    unidadesTotal: Number(p.unidadesTotal ?? respaldo?.unidadesTotal ?? 0),
    unidadesDisponibles: Number(p.unidadesDisponibles ?? respaldo?.unidadesDisponibles ?? 0),
    precioDesde: Math.round(Number(p.precioDesde ?? respaldo?.precioDesde ?? 0)),
    consultasMes: Number(p.consultasMes ?? 0),
    descripcion: p.descripcion ?? respaldo?.descripcion ?? "",
  };
}

type Oyente = () => void;
const oyentes = new Set<Oyente>();
let cargaEnCurso: Promise<void> | null = null;
let cargado = false;

export function cargarCatalogo(): Promise<void> {
  if (cargaEnCurso) return cargaEnCurso;
  cargaEnCurso = fetch(`${BACKEND_URL}/api/v1/public/proyectos`)
    .then((r) => (r.ok ? (r.json() as Promise<ProyectoApi[]>) : Promise.reject(new Error(String(r.status)))))
    .then((filas) => {
      if (!filas.length) return;
      const nuevos = filas.map((fila) => convertir(fila, proyectos.find((p) => p.nombre === fila.nombre)));
      proyectos.splice(0, proyectos.length, ...nuevos);
      cargado = true;
      oyentes.forEach((oyente) => oyente());
    })
    .catch(() => {
      // Sin backend se mantienen los valores publicados; se reintenta en la siguiente carga.
      cargaEnCurso = null;
    });
  return cargaEnCurso;
}

/** Catálogo para componentes: se vuelve a renderizar cuando llegan los datos del backend. */
export function useCatalogo(): { proyectos: Proyecto[]; cargado: boolean } {
  const [, forzar] = useState(0);
  useEffect(() => {
    const oyente = () => forzar((n) => n + 1);
    oyentes.add(oyente);
    void cargarCatalogo();
    return () => {
      oyentes.delete(oyente);
    };
  }, []);
  return { proyectos: [...proyectos], cargado };
}

export function fmtMoney(n: number) {
  return new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN", maximumFractionDigits: 0 }).format(n);
}
