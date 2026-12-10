"""
Análisis de Conversaciones

Detecta intención de compra, presupuesto mencionado, objeciones y necesidades
a partir del texto de una conversación (WhatsApp, formulario o chat web).
La versión de producción usaría un modelo de NLP (embeddings + clasificador,
o un LLM con prompt estructurado) sobre el texto completo del hilo. Esta
implementación usa reglas de palabras clave para mantener el servicio
autocontenido y determinístico en la demo.
"""

import re
from fastapi import APIRouter
from app.models.schemas import AnalisisConversacionRequest, AnalisisConversacionResponse

router = APIRouter()

OBJECIONES_KEYWORDS = {
    "cuota inicial alta": ["cuota inicial", "inicial alta", "mucho inicial"],
    "ubicación lejana": ["muy lejos", "lejana", "lejos de", "distancia"],
    "plazo de entrega": ["cuándo entregan", "tiempo de entrega", "demora la entrega"],
    "disponibilidad de tiempo": ["no tengo tiempo", "estoy de viaje", "ocupado esta semana"],
}

NECESIDADES_KEYWORDS = {
    "financiamiento": ["financiamiento", "cuotas", "crédito hipotecario"],
    "más información del proyecto": ["más información", "brochure", "planos"],
    "visita presencial": ["visitar", "ver el terreno", "ir al showroom"],
}


@router.post("/analizar-conversacion", response_model=AnalisisConversacionResponse)
def analizar(payload: AnalisisConversacionRequest) -> AnalisisConversacionResponse:
    texto = payload.texto.lower()

    objeciones = [
        etiqueta for etiqueta, kws in OBJECIONES_KEYWORDS.items() if any(kw in texto for kw in kws)
    ]
    necesidades = [
        etiqueta for etiqueta, kws in NECESIDADES_KEYWORDS.items() if any(kw in texto for kw in kws)
    ]

    match_presupuesto = re.search(r"(s/\.?\s?|\$\s?)?([\d]{2,3}[.,]?[\d]{3})", texto)
    presupuesto_detectado = match_presupuesto.group(0).strip() if match_presupuesto else None

    señales_alta_intencion = ["quiero reservar", "cuándo firmo", "separar", "aparto"]
    señales_media_intencion = ["me interesa", "quisiera saber", "cuánto cuesta"]

    if any(s in texto for s in señales_alta_intencion):
        intencion = "Alta"
    elif any(s in texto for s in señales_media_intencion):
        intencion = "Media"
    else:
        intencion = "Baja"

    resumen = (
        f"Conversación por {payload.canal.lower()} con intención de compra {intencion.lower()}."
        + (f" Objeciones detectadas: {', '.join(objeciones)}." if objeciones else "")
    )

    return AnalisisConversacionResponse(
        intencion_compra=intencion,
        presupuesto_detectado=presupuesto_detectado,
        objeciones_detectadas=objeciones,
        necesidades_detectadas=necesidades,
        resumen=resumen,
    )
