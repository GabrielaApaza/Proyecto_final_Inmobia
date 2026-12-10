"""Base comercial mantenida para los asistentes de Araca Inmobiliaria.

Solo los proyectos incluidos en PROYECTOS_APROBADOS_CHAT se exponen al chat.
Actualiza esta lista únicamente con datos confirmados por el equipo comercial;
no uses conversaciones de clientes como fuente de entrenamiento.
"""

EMPRESA = {
    "razon_social": "Araca Inmobiliaria y Desarrollo S.A.C.",
    "nombre_comercial": "Araca Inmobiliaria",
    "ciudad": "Arequipa",
    "direccion": "Calle San José 211, 2° piso, Of. 2, Arequipa",
    "telefono": "+51 929 695 926",
    "whatsapp": "+51 922 023 642",
    "email": "contacto@aracainmobiliaria.com",
    "horario_visitas": "Sábados y domingos, de 9:00 a. m. a 5:00 p. m.",
}

PROYECTOS = [
    {
        "nombre": "Residencial San Isidro",
        "ubicacion": "San Isidro, La Joya, Arequipa — pista a San Isidro",
        "zona": "La Joya",
        "distrito": "La Joya",
        "estado": "Preventa",
        "lote_min_m2": 150,
        "lote_max_m2": 270,
        "unidades_disponibles": 124,
        "precio_desde": 13900,
        "descripcion": (
            "Habilitación urbana en preventa con lotes desde 150 m² hasta 270 m², "
            "a pista y con acceso directo desde San Isidro."
        ),
        "perfil_comercial": "Enfoque familiar y de vivienda futura. Conviene a quien busca una opción práctica en La Joya y lotes manejables. Si pregunta por colegios, no prometas cercanía: confirma la distancia exacta con un asesor.",
    },
    {
        "nombre": "El Naranjal",
        "ubicacion": "San Isidro, La Joya, Arequipa — al frente de la campiña",
        "zona": "La Joya",
        "distrito": "La Joya",
        "estado": "Últimos lotes",
        "lote_min_m2": 200,
        "lote_max_m2": 525,
        "unidades_disponibles": 11,
        "precio_desde": 13500,
        "descripcion": (
            "Últimos lotes disponibles frente a la campiña de La Joya, con tamaños "
            "desde 200 m² hasta 525 m² para quienes buscan más terreno."
        ),
        "perfil_comercial": "Alternativa para quien busca precio competitivo, campiña y más espacio. Tiene solo 11 unidades disponibles. Si pregunta por colegios, confirma la ruta exacta antes de asegurar cualquier distancia.",
    },
    {
        "nombre": "Alto La Joya",
        "ubicacion": "Sector El Triunfo, La Joya, Arequipa",
        "zona": "La Joya",
        "distrito": "La Joya",
        "estado": "Preventa",
        "lote_min_m2": 120,
        "lote_max_m2": 240,
        "unidades_disponibles": 176,
        "precio_desde": 11900,
        "descripcion": "Catálogo demo de lotes en preventa para vivienda futura o inversión. Es la entrada más accesible dentro de La Joya, desde 120 m².",
        "perfil_comercial": "Opción de entrada para presupuesto cuidado e inversión. No inventes colegios o servicios; la cercanía se valida con un asesor.",
    },
    {
        "nombre": "Valle Colorado",
        "ubicacion": "Sector semi-rural de Cerro Colorado, Arequipa",
        "zona": "Cerro Colorado",
        "distrito": "Cerro Colorado",
        "estado": "Preventa",
        "lote_min_m2": 150,
        "lote_max_m2": 300,
        "unidades_disponibles": 132,
        "precio_desde": 18900,
        "descripcion": "Catálogo demo de terrenos urbanizables en el eje norte, para quien evalúa Cerro Colorado y busca conectividad.",
        "perfil_comercial": "Alternativa para evaluar crecimiento y conectividad en Cerro Colorado, con metraje intermedio. Confirma colegios y tiempos de traslado.",
    },
    {
        "nombre": "Pampa de Yura",
        "ubicacion": "Pampa de Arrieros, Yura, Arequipa",
        "zona": "Yura",
        "distrito": "Yura",
        "estado": "Preventa",
        "lote_min_m2": 200,
        "lote_max_m2": 500,
        "unidades_disponibles": 258,
        "precio_desde": 9900,
        "descripcion": "Catálogo demo de lotes amplios para inversión de mediano plazo, con precio desde S/ 9,900.",
        "perfil_comercial": "Una de las opciones más económicas y amplias para inversión. No la presentes como cercana a colegios sin confirmación.",
    },
    {
        "nombre": "Uchumayo Campiña",
        "ubicacion": "Valle de Uchumayo, Arequipa",
        "zona": "Uchumayo",
        "distrito": "Uchumayo",
        "estado": "Preventa",
        "lote_min_m2": 180,
        "lote_max_m2": 360,
        "unidades_disponibles": 87,
        "precio_desde": 22900,
        "descripcion": "Catálogo demo de lotes con entorno de campiña y cercanía al eje metropolitano.",
        "perfil_comercial": "Para quien quiere campiña y amplitud sin alejarse tanto del entorno urbano. Confirma colegios según la ruta.",
    },
    {
        "nombre": "Sachaca Horizonte",
        "ubicacion": "Sector de Sachaca, Arequipa",
        "zona": "Sachaca",
        "distrito": "Sachaca",
        "estado": "Últimos lotes",
        "lote_min_m2": 140,
        "lote_max_m2": 260,
        "unidades_disponibles": 18,
        "precio_desde": 31900,
        "descripcion": "Catálogo demo de últimos lotes en una zona consolidada. Quedan 18 unidades.",
        "perfil_comercial": "Para quien prioriza Sachaca y una zona consolidada, con disponibilidad limitada. Confirma servicios y colegios.",
    },
    {
        "nombre": "Terrazas de Tiabaya",
        "ubicacion": "Valle de Tiabaya, Arequipa",
        "zona": "Tiabaya",
        "distrito": "Tiabaya",
        "estado": "Preventa",
        "lote_min_m2": 160,
        "lote_max_m2": 320,
        "unidades_disponibles": 119,
        "precio_desde": 20500,
        "descripcion": "Catálogo demo de terrenos para inversión y vivienda futura, con lotes de metraje intermedio.",
        "perfil_comercial": "Alternativa equilibrada para evaluar Tiabaya, vivienda futura o inversión. Confirma rutas y servicios.",
    },
    {
        "nombre": "Mirador de Chiguata",
        "ubicacion": "Acceso a Chiguata, Arequipa",
        "zona": "Chiguata",
        "distrito": "Chiguata",
        "estado": "Preventa",
        "lote_min_m2": 250,
        "lote_max_m2": 600,
        "unidades_disponibles": 191,
        "precio_desde": 8700,
        "descripcion": "Catálogo demo de lotes de mayor metraje para inversión de largo plazo, descanso o proyecto de campo.",
        "perfil_comercial": "La opción para quien prioriza terreno grande y horizonte de largo plazo. No prometas colegios cercanos sin validar la ubicación.",
    },
]

PLANES_PAGO = [
    {"nombre": "Al contado", "descripcion": "Descuento aplicable por pago único al momento de la separación."},
    {"nombre": "12 meses sin intereses", "descripcion": "Cuotas mensuales fijas, sin intereses, directamente con la inmobiliaria."},
    {"nombre": "24 meses sin intereses", "descripcion": "Plazo extendido sin intereses. Sujeto a evaluación y cuota inicial mínima."},
    {"nombre": "Financiamiento bancario", "descripcion": "Crédito a más largo plazo (hasta 60 meses) mediante una entidad financiera asociada, tasa referencial 14% anual."},
]

# Los demás elementos de PROYECTOS son datos de demostración o pendientes de
# validación; no deben aparecer en respuestas destinadas a clientes.
PROYECTOS_APROBADOS_CHAT = [
    p for p in PROYECTOS if p["nombre"] in {"Residencial San Isidro", "El Naranjal"}
]


def construir_contexto_texto() -> str:
    """Arma el bloque de contexto en texto plano que se inyecta en el system prompt."""
    lineas = [f"Empresa: {EMPRESA['nombre_comercial']} ({EMPRESA['razon_social']}), con sede en {EMPRESA['ciudad']}.",
              f"Contacto para agendar visita: WhatsApp {EMPRESA['whatsapp']}, horario de visitas {EMPRESA['horario_visitas']}.",
              "", "Proyectos disponibles:"]
    for p in PROYECTOS_APROBADOS_CHAT:
        lineas.append(
            f"- {p['nombre']} ({p['estado']}), zona {p['zona']} / distrito {p['distrito']}, en {p['ubicacion']}. "
            f"Lotes de {p['lote_min_m2']} a {p['lote_max_m2']} m², desde S/ {p['precio_desde']:,}. "
            f"Quedan {p['unidades_disponibles']} unidades disponibles. {p['descripcion']} Perfil comercial: {p['perfil_comercial']}"
        )
    lineas.append("")
    lineas.append("Formas de pago:")
    for plan in PLANES_PAGO:
        lineas.append(f"- {plan['nombre']}: {plan['descripcion']}")
    return "\n".join(lineas)
