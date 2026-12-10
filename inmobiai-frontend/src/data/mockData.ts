// Datos comerciales de Araca Inmobiliaria y Desarrollo S.A.C.
// En producción provienen de Spring Boot (CRM) y del microservicio de IA en FastAPI.
// Los dos proyectos, ubicaciones y condiciones reflejan la operación real de la empresa en Arequipa.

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
  {
    id: "contado",
    nombre: "Al contado",
    descripcion: "Descuento aplicable por pago único al momento de la separación.",
    meses: 0,
    tasaInteresAnual: 0,
  },
  {
    id: "doce",
    nombre: "12 meses sin intereses",
    descripcion: "Cuotas mensuales fijas, sin intereses, directamente con la inmobiliaria.",
    meses: 12,
    tasaInteresAnual: 0,
  },
  {
    id: "veinticuatro",
    nombre: "24 meses sin intereses",
    descripcion: "Plazo extendido sin intereses. Sujeto a evaluación y cuota inicial mínima.",
    meses: 24,
    tasaInteresAnual: 0,
  },
  {
    id: "financiado",
    nombre: "Financiamiento bancario",
    descripcion: "Crédito a más largo plazo a través de una entidad financiera asociada.",
    meses: 60,
    tasaInteresAnual: 14,
  },
];

export type ScoreLevel = "Alta" | "Media" | "Baja";

export interface Cliente {
  id: string;
  nombre: string;
  telefono: string;
  email: string;
  origen: "WhatsApp" | "Formulario web" | "Referido" | "Llamada" | "Asesor virtual";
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

export const clientes: Cliente[] = [
  {
    id: "CL-2201",
    nombre: "Cliente Demo 01",
    telefono: "+51 000 000 001",
    email: "cliente01@example.invalid",
    origen: "WhatsApp",
    asesor: "Gerencia Demo",
    proyectoInteres: "Residencial San Isidro",
    presupuesto: 32000,
    score: 88,
    scoreLevel: "Alta",
    scoreRazon: "Preguntó dos veces por el plan a 12 meses sin intereses y confirmó fecha de visita para este sábado.",
    etapa: "Visita agendada",
    ultimaInteraccion: "hace 2 horas",
    diasSinContacto: 0,
    objeciones: ["Cuota inicial"],
  },
  {
    id: "CL-2198",
    nombre: "Cliente Demo 02",
    telefono: "+51 000 000 002",
    email: "cliente02@example.invalid",
    origen: "Formulario web",
    asesor: "Asesora Demo A",
    proyectoInteres: "El Naranjal",
    presupuesto: 27000,
    score: 74,
    scoreLevel: "Alta",
    scoreRazon: "Comparó un lote de 200 m² y uno de esquina de 260 m², y pidió el plano de ubicación dos veces.",
    etapa: "Contactado",
    ultimaInteraccion: "hace 5 horas",
    diasSinContacto: 0,
    objeciones: [],
  },
  {
    id: "CL-2190",
    nombre: "Cliente Demo 03",
    telefono: "+51 000 000 003",
    email: "cliente03@example.invalid",
    origen: "Referido",
    asesor: "Gerencia Demo",
    proyectoInteres: "Residencial San Isidro",
    presupuesto: 55000,
    score: 91,
    scoreLevel: "Alta",
    scoreRazon: "Visitó el proyecto en La Joya, separó dos lotes contiguos y dejó cuota de separación pendiente de confirmar.",
    etapa: "Reserva",
    ultimaInteraccion: "hace 1 día",
    diasSinContacto: 1,
    objeciones: ["Plazo de firma de contrato"],
  },
  {
    id: "CL-2185",
    nombre: "Cliente Demo 04",
    telefono: "+51 000 000 004",
    email: "cliente04@example.invalid",
    origen: "Asesor virtual",
    asesor: "Sin asignar",
    proyectoInteres: "Residencial San Isidro",
    presupuesto: 21000,
    score: 52,
    scoreLevel: "Media",
    scoreRazon: "Consultó precios con el asesor virtual hace 6 días, sin seguimiento posterior de un asesor humano.",
    etapa: "Prospecto",
    ultimaInteraccion: "hace 6 días",
    diasSinContacto: 6,
    objeciones: ["Distancia hasta La Joya"],
  },
  {
    id: "CL-2179",
    nombre: "Cliente Demo 05",
    telefono: "+51 000 000 005",
    email: "cliente05@example.invalid",
    origen: "WhatsApp",
    asesor: "Asesora Demo A",
    proyectoInteres: "El Naranjal",
    presupuesto: 18000,
    score: 34,
    scoreLevel: "Baja",
    scoreRazon: "Solo pidió la lista de precios general, sin datos de presupuesto ni fecha de decisión.",
    etapa: "Prospecto",
    ultimaInteraccion: "hace 9 días",
    diasSinContacto: 9,
    objeciones: [],
  },
  {
    id: "CL-2170",
    nombre: "Cliente Demo 06",
    telefono: "+51 000 000 006",
    email: "cliente06@example.invalid",
    origen: "Llamada",
    asesor: "Gerencia Demo",
    proyectoInteres: "El Naranjal",
    presupuesto: 40000,
    score: 65,
    scoreLevel: "Media",
    scoreRazon: "Interés confirmado, pero postergó la visita dos veces por motivos de viaje.",
    etapa: "Contactado",
    ultimaInteraccion: "hace 3 días",
    diasSinContacto: 3,
    objeciones: ["Disponibilidad de tiempo"],
  },
  {
    id: "CL-2210",
    nombre: "Cliente Demo 07",
    telefono: "+51 000 000 007",
    email: "cliente07@example.invalid",
    origen: "Formulario web",
    asesor: "Asesora Demo A",
    proyectoInteres: "Valle Colorado",
    presupuesto: 36500,
    score: 82,
    scoreLevel: "Alta",
    scoreRazon: "Pidió plano de manzanas y confirmó reunión para revisar opciones de 220 m² cerca a vía principal.",
    etapa: "Visita agendada",
    ultimaInteraccion: "hace 1 hora",
    diasSinContacto: 0,
    objeciones: ["Fecha de entrega de servicios"],
  },
  {
    id: "CL-2213",
    nombre: "Cliente Demo 08",
    telefono: "+51 000 000 008",
    email: "cliente08@example.invalid",
    origen: "WhatsApp",
    asesor: "Gerencia Demo",
    proyectoInteres: "Pampa de Yura",
    presupuesto: 52000,
    score: 93,
    scoreLevel: "Alta",
    scoreRazon: "Ya definió lote de 300 m², validó cronograma de pagos y solicitó minuta para separación.",
    etapa: "Reserva",
    ultimaInteraccion: "hace 35 min",
    diasSinContacto: 0,
    objeciones: ["Tiempo de firma notarial"],
  },
  {
    id: "CL-2216",
    nombre: "Cliente Demo 09",
    telefono: "+51 000 000 009",
    email: "cliente09@example.invalid",
    origen: "Referido",
    asesor: "Asesora Demo A",
    proyectoInteres: "Uchumayo Campiña",
    presupuesto: 28500,
    score: 69,
    scoreLevel: "Media",
    scoreRazon: "Interés activo, pero aún compara entre lote de esquina y lote interior con diferente cuota inicial.",
    etapa: "Contactado",
    ultimaInteraccion: "hace 2 días",
    diasSinContacto: 2,
    objeciones: ["Cuota inicial", "Acceso a transporte público"],
  },
  {
    id: "CL-2220",
    nombre: "Cliente Demo 10",
    telefono: "+51 000 000 010",
    email: "cliente10@example.invalid",
    origen: "Llamada",
    asesor: "Gerencia Demo",
    proyectoInteres: "Terrazas de Tiabaya",
    presupuesto: 47000,
    score: 86,
    scoreLevel: "Alta",
    scoreRazon: "Cliente de retorno; pidió consolidar documentación porque ya pasó a etapa de compra definitiva.",
    etapa: "Cliente",
    ultimaInteraccion: "hace 4 horas",
    diasSinContacto: 0,
    objeciones: [],
  },
];

export interface Proyecto {
  id: string;
  nombre: string;
  ubicacion: string;
  zona: string;
  distrito: string;
  tipo: "Lotes";
  estado: "Preventa" | "Últimos lotes";
  loteMinM2: number;
  loteMaxM2: number;
  unidadesTotal: number;
  unidadesDisponibles: number;
  precioDesde: number;
  consultasMes: number;
  descripcion: string;
}

export const proyectos: Proyecto[] = [
  {
    id: "PR-SI",
    nombre: "Residencial San Isidro",
    ubicacion: "San Isidro, La Joya, Arequipa — pista a San Isidro",
    zona: "La Joya",
    distrito: "La Joya",
    tipo: "Lotes",
    estado: "Preventa",
    loteMinM2: 150,
    loteMaxM2: 270,
    unidadesTotal: 186,
    unidadesDisponibles: 124,
    precioDesde: 13900,
    consultasMes: 212,
    descripcion:
      "Habilitación urbana en preventa con lotes desde 150 m² hasta 270 m², a pista y con acceso directo desde San Isidro.",
  },
  {
    id: "PR-EN",
    nombre: "El Naranjal",
    ubicacion: "San Isidro, La Joya, Arequipa — al frente de la campiña",
    zona: "La Joya",
    distrito: "La Joya",
    tipo: "Lotes",
    estado: "Últimos lotes",
    loteMinM2: 200,
    loteMaxM2: 525,
    unidadesTotal: 98,
    unidadesDisponibles: 11,
    precioDesde: 13500,
    consultasMes: 167,
    descripcion:
      "Últimos lotes disponibles frente a la campiña de La Joya, con tamaños desde 200 m² hasta 525 m² para quienes buscan más terreno.",
  },
  {
    id: "PR-AL",
    nombre: "Alto La Joya",
    ubicacion: "Sector El Triunfo, La Joya, Arequipa",
    zona: "La Joya",
    distrito: "La Joya",
    tipo: "Lotes",
    estado: "Preventa",
    loteMinM2: 120,
    loteMaxM2: 240,
    unidadesTotal: 240,
    unidadesDisponibles: 176,
    precioDesde: 11900,
    consultasMes: 143,
    descripcion: "Catálogo demo de lotes en preventa para vivienda futura o inversión, con acceso por la vía principal del sector.",
  },
  {
    id: "PR-VC",
    nombre: "Valle Colorado",
    ubicacion: "Sector semi-rural de Cerro Colorado, Arequipa",
    zona: "Cerro Colorado",
    distrito: "Cerro Colorado",
    tipo: "Lotes",
    estado: "Preventa",
    loteMinM2: 150,
    loteMaxM2: 300,
    unidadesTotal: 180,
    unidadesDisponibles: 132,
    precioDesde: 18900,
    consultasMes: 128,
    descripcion: "Catálogo demo de terrenos urbanizables para clientes que buscan conectividad y mayor metraje en el eje norte.",
  },
  {
    id: "PR-YP",
    nombre: "Pampa de Yura",
    ubicacion: "Pampa de Arrieros, Yura, Arequipa",
    zona: "Yura",
    distrito: "Yura",
    tipo: "Lotes",
    estado: "Preventa",
    loteMinM2: 200,
    loteMaxM2: 500,
    unidadesTotal: 320,
    unidadesDisponibles: 258,
    precioDesde: 9900,
    consultasMes: 96,
    descripcion: "Catálogo demo de lotes amplios para inversión de mediano plazo y proyectos de descanso fuera del centro urbano.",
  },
  {
    id: "PR-UH",
    nombre: "Uchumayo Campiña",
    ubicacion: "Valle de Uchumayo, Arequipa",
    zona: "Uchumayo",
    distrito: "Uchumayo",
    tipo: "Lotes",
    estado: "Preventa",
    loteMinM2: 180,
    loteMaxM2: 360,
    unidadesTotal: 144,
    unidadesDisponibles: 87,
    precioDesde: 22900,
    consultasMes: 112,
    descripcion: "Catálogo demo de lotes con entorno de campiña para clientes que priorizan amplitud y cercanía al eje metropolitano.",
  },
  {
    id: "PR-SC",
    nombre: "Sachaca Horizonte",
    ubicacion: "Sector de Sachaca, Arequipa",
    zona: "Sachaca",
    distrito: "Sachaca",
    tipo: "Lotes",
    estado: "Últimos lotes",
    loteMinM2: 140,
    loteMaxM2: 260,
    unidadesTotal: 96,
    unidadesDisponibles: 18,
    precioDesde: 31900,
    consultasMes: 154,
    descripcion: "Catálogo demo de últimos lotes para clientes que buscan una zona consolidada y disponibilidad limitada.",
  },
  {
    id: "PR-TB",
    nombre: "Terrazas de Tiabaya",
    ubicacion: "Valle de Tiabaya, Arequipa",
    zona: "Tiabaya",
    distrito: "Tiabaya",
    tipo: "Lotes",
    estado: "Preventa",
    loteMinM2: 160,
    loteMaxM2: 320,
    unidadesTotal: 168,
    unidadesDisponibles: 119,
    precioDesde: 20500,
    consultasMes: 84,
    descripcion: "Catálogo demo de terrenos para inversión y vivienda futura, con lotes de metraje intermedio.",
  },
  {
    id: "PR-CH",
    nombre: "Mirador de Chiguata",
    ubicacion: "Acceso a Chiguata, Arequipa",
    zona: "Chiguata",
    distrito: "Chiguata",
    tipo: "Lotes",
    estado: "Preventa",
    loteMinM2: 250,
    loteMaxM2: 600,
    unidadesTotal: 210,
    unidadesDisponibles: 191,
    precioDesde: 8700,
    consultasMes: 61,
    descripcion: "Catálogo demo de lotes de mayor metraje para inversión de largo plazo y proyectos de campo.",
  },
];

export const kpis = {
  totalClientes: 642,
  totalLeads: 58,
  ventasMes: 9,
  ingresosMes: 216400,
  tasaConversion: 15.5,
  ticketPromedio: 24044,
};

export const tendenciaVentas = [
  { mes: "Mar", ventas: 6, ingresos: 142000 },
  { mes: "Abr", ventas: 7, ingresos: 165000 },
  { mes: "May", ventas: 5, ingresos: 118000 },
  { mes: "Jun", ventas: 8, ingresos: 189000 },
  { mes: "Jul", ventas: 8, ingresos: 193000 },
  { mes: "Ago", ventas: 9, ingresos: 216400 },
];

export const rendimientoAsesores = [
  { asesor: "Gerencia Demo", ventas: 4, leads: 22, conversion: 18.2 },
  { asesor: "Asesora Demo A", ventas: 3, leads: 19, conversion: 15.8 },
  { asesor: "Asesor Demo B", ventas: 1, leads: 11, conversion: 9.1 },
  { asesor: "Asesora Demo C", ventas: 1, leads: 6, conversion: 16.7 },
];

export const proyectosConsultados = [
  { nombre: "Residencial San Isidro", consultas: 212 },
  { nombre: "El Naranjal", consultas: 167 },
];

export interface TimelineEvento {
  fecha: string;
  tipo: "ingreso" | "consulta" | "visita" | "reserva" | "compra" | "llamada" | "mensaje";
  detalle: string;
}

export const timelineCliente: Record<string, TimelineEvento[]> = {
  "CL-2201": [
    { fecha: "12 ago", tipo: "ingreso", detalle: "Ingresó por campaña de Facebook Ads sobre Residencial San Isidro." },
    { fecha: "13 ago", tipo: "mensaje", detalle: "Preguntó por el precio del lote de 180 m² vía WhatsApp." },
    { fecha: "18 ago", tipo: "consulta", detalle: "Solicitó el detalle del plan a 12 meses sin intereses." },
    { fecha: "25 ago", tipo: "llamada", detalle: "Llamada de 12 minutos con Gerencia Demo, resolvió dudas sobre la cuota inicial." },
    { fecha: "1 sep", tipo: "visita", detalle: "Agendó visita al terreno en La Joya para el sábado, 10:00 a. m." },
  ],
  "CL-2190": [
    { fecha: "02 jul", tipo: "ingreso", detalle: "Referida por un cliente actual del proyecto." },
    { fecha: "09 jul", tipo: "consulta", detalle: "Pidió comparar dos lotes contiguos en Residencial San Isidro." },
    { fecha: "22 jul", tipo: "visita", detalle: "Visitó el terreno en La Joya junto a su familia, con evaluación muy positiva." },
    { fecha: "14 ago", tipo: "reserva", detalle: "Dejó cuota de separación de S/ 2,500, pendiente de firma de contrato." },
  ],
};

export interface Recomendacion {
  proyecto: string;
  compatibilidad: number;
  razones: string[];
}

export const recomendacionesPorCliente: Record<string, Recomendacion[]> = {
  "CL-2201": [
    {
      proyecto: "Residencial San Isidro",
      compatibilidad: 94,
      razones: [
        "Presupuesto compatible con lotes de 200 a 240 m²",
        "Ya mostró interés directo en este proyecto en 3 conversaciones",
        "Consultó específicamente por el plan a 12 meses sin intereses",
      ],
    },
    {
      proyecto: "El Naranjal",
      compatibilidad: 58,
      razones: ["Presupuesto alcanza solo para lotes de tamaño menor en este proyecto"],
    },
  ],
  "CL-2185": [
    {
      proyecto: "Residencial San Isidro",
      compatibilidad: 79,
      razones: ["Presupuesto compatible con lotes de entrada", "Consultó precios de este proyecto directamente"],
    },
    {
      proyecto: "El Naranjal",
      compatibilidad: 47,
      razones: ["Alternativa si prioriza un lote más grande y ajusta el presupuesto"],
    },
  ],
};

export interface Oportunidad {
  cliente: string;
  clienteId: string;
  tipo: "Lead abandonado" | "Lead olvidado" | "Alta probabilidad de recuperación";
  diasSinContacto: number;
  motivo: string;
}

export const oportunidades: Oportunidad[] = [
  {
    cliente: "Cliente Demo 05",
    clienteId: "CL-2179",
    tipo: "Lead olvidado",
    diasSinContacto: 9,
    motivo: "Pidió la lista de precios pero nunca recibió seguimiento del asesor.",
  },
  {
    cliente: "Cliente Demo 04",
    clienteId: "CL-2185",
    tipo: "Alta probabilidad de recuperación",
    diasSinContacto: 6,
    motivo: "Score de 52 con presupuesto compatible con Residencial San Isidro; sin asesor asignado.",
  },
  {
    cliente: "Cliente Demo 06",
    clienteId: "CL-2170",
    tipo: "Lead abandonado",
    diasSinContacto: 3,
    motivo: "Postergó la visita al terreno dos veces; sin nueva fecha propuesta.",
  },
];

export interface ConversacionAnalizada {
  clienteId: string;
  cliente: string;
  canal: "WhatsApp" | "Formulario" | "Chat web";
  fecha: string;
  intencionCompra: "Alta" | "Media" | "Baja";
  presupuestoDetectado: string;
  objecionesDetectadas: string[];
  resumen: string;
}

export const conversacionesAnalizadas: ConversacionAnalizada[] = [
  {
    clienteId: "CL-2164",
    cliente: "Cliente Demo 01",
    canal: "WhatsApp",
    fecha: "25 ago, 10:14 a. m.",
    intencionCompra: "Alta",
    presupuestoDetectado: "S/ 30,000 – 35,000",
    objecionesDetectadas: ["Cuota inicial"],
    resumen: "Preguntó por el plan a 12 meses sin intereses y pidió reducir el monto de la cuota inicial mencionada.",
  },
  {
    clienteId: "CL-2168",
    cliente: "Cliente Demo 02",
    canal: "Formulario",
    fecha: "24 ago, 6:40 p. m.",
    intencionCompra: "Media",
    presupuestoDetectado: "S/ 25,000 – 30,000",
    objecionesDetectadas: [],
    resumen: "Solicitó comparación entre dos lotes de El Naranjal, sin mencionar un plazo de decisión.",
  },
  {
    clienteId: "CL-2185",
    cliente: "Cliente Demo 04",
    canal: "Chat web",
    fecha: "20 ago, 8:02 p. m.",
    intencionCompra: "Baja",
    presupuestoDetectado: "No especificado",
    objecionesDetectadas: ["Distancia hasta La Joya"],
    resumen: "Consulta general de precios; mencionó que la distancia hasta el proyecto era una preocupación.",
  },
];

export interface MensajeCopiloto {
  autor: "usuario" | "ia";
  texto: string;
}

export const copilotoSeed: MensajeCopiloto[] = [
  {
    autor: "ia",
    texto:
      "Puedo ayudarte a priorizar tus clientes, sugerir qué ofrecer y resolver objeciones frecuentes. Prueba preguntando: «¿a quién debo contactar primero hoy?» o «¿qué le ofrezco al Cliente Demo 04?».",
  },
];

export interface LlamadaAsesorVirtual {
  id: string;
  cliente: string;
  duracion: string;
  resultado: string;
  proyecto: string;
  fecha: string;
}

export const llamadasAsesorVirtual: LlamadaAsesorVirtual[] = [
  { id: "LL-341", cliente: "Número no registrado", duracion: "3:42", resultado: "Prospecto creado", proyecto: "Residencial San Isidro", fecha: "hace 40 min" },
  { id: "LL-340", cliente: "Cliente Demo 11", duracion: "5:10", resultado: "Visita agendada", proyecto: "El Naranjal", fecha: "hace 2 horas" },
  { id: "LL-339", cliente: "Número no registrado", duracion: "1:58", resultado: "Consulta resuelta", proyecto: "Residencial San Isidro", fecha: "hace 3 horas" },
];

export const aiDashboardStats = {
  clientesConScore: 642,
  scoreAltoPct: 24,
  scoreMedioPct: 44,
  scoreBajoPct: 32,
  objecionesTop: [
    { objecion: "Cuota inicial", frecuencia: 34 },
    { objecion: "Distancia hasta La Joya", frecuencia: 27 },
    { objecion: "Plazo de firma de contrato", frecuencia: 18 },
    { objecion: "Disponibilidad de tiempo", frecuencia: 13 },
  ],
  oportunidadesRecuperables: oportunidades.length,
};
