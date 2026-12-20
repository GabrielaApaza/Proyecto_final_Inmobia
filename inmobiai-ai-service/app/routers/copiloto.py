"""
Copiloto Comercial

Responde preguntas de los asesores ("¿a quién contacto primero?", "¿qué le
ofrezco a X?") combinando datos del CRM con la base de conocimiento de la
inmobiliaria. El CRM responde estas preguntas con la cartera real desde el frontend
(copilotoEngine.ts); este endpoint queda como respaldo con orientaciones generales
y no menciona clientes concretos.
"""

from fastapi import APIRouter
from app.models.schemas import CopilotoRequest, CopilotoResponse

router = APIRouter()


@router.post("/copiloto", response_model=CopilotoResponse)
def preguntar_copiloto(payload: CopilotoRequest) -> CopilotoResponse:
    pregunta = payload.pregunta.lower()

    if "primero" in pregunta or "prioridad" in pregunta:
        return CopilotoResponse(
            respuesta=(
                "Empieza por quienes tienen una reserva activa y luego por los interesados con prioridad "
                "alta que llevan más de tres días sin contacto: un retraso ahí puede enfriar la compra."
            ),
            clientes_referenciados=[],
        )

    if "ofrec" in pregunta:
        return CopilotoResponse(
            respuesta=(
                "Para clientes con la objeción 'ubicación lejana', ofrece proyectos más cercanos a su "
                "distrito y menciona el tiempo real de traslado en lugar de solo la distancia en km."
            ),
            clientes_referenciados=[],
        )

    return CopilotoResponse(
        respuesta=(
            "Puedo ayudarte a priorizar clientes, sugerir el próximo proyecto a ofrecer o resumir "
            "objeciones detectadas. Prueba preguntando: '¿a qué cliente debo contactar primero hoy?'"
        ),
        clientes_referenciados=[],
    )
