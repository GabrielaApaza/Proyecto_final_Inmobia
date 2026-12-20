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
        "ubicacion": "San Isidro, La Joya, Arequipa (pista a San Isidro)",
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
        "ubicacion": "San Isidro, La Joya, Arequipa (frente a la campiña)",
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
        "perfil_comercial": "Alternativa para quien busca precio competitivo, campiña y más espacio. Quedan pocas unidades. Si pregunta por colegios, confirma la ruta exacta antes de asegurar cualquier distancia.",
    },
]

PLANES_PAGO = [
    {"nombre": "Al contado", "descripcion": "Descuento aplicable por pago único al momento de la separación."},
    {"nombre": "12 meses sin intereses", "descripcion": "Cuotas mensuales fijas, sin intereses, directamente con la inmobiliaria."},
    {"nombre": "24 meses sin intereses", "descripcion": "Plazo extendido sin intereses. Sujeto a evaluación y cuota inicial mínima."},
    {"nombre": "Financiamiento bancario", "descripcion": "Crédito a más largo plazo (hasta 60 meses) mediante una entidad financiera asociada, tasa referencial 14% anual."},
]

# Proyectos que Araca comercializa hoy. Precio y disponibilidad se actualizan desde
# el catálogo del backend (ver app/services/catalogo.py); estos valores son el respaldo.
PROYECTOS_APROBADOS_CHAT = PROYECTOS

# Nombres que circularon en material antiguo y que Araca no comercializa.
# Si alguien los pregunta, el chat aclara que no tiene información y ofrece los vigentes.
PROYECTOS_NO_COMERCIALIZADOS = [
    "Alto La Joya", "Valle Colorado", "Pampa de Yura", "Uchumayo Campiña",
    "Sachaca Horizonte", "Terrazas de Tiabaya", "Mirador de Chiguata",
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
