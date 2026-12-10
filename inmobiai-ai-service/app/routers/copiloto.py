"""
Copiloto Comercial

Responde preguntas de los asesores ("¿a quién contacto primero?", "¿qué le
ofrezco a X?") combinando datos del CRM con la base de conocimiento de la
inmobiliaria. En producción esto sería un pipeline RAG real: recuperar
contexto relevante (clientes, proyectos, políticas) desde la base de datos /
almacén vectorial y pasarlo a un LLM con un prompt que le prohíba inventar
información fuera de ese contexto. Aquí se simula la salida con reglas fijas
para que el endpoint sea funcional sin depender de credenciales de un LLM externo.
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
                "Contacta primero al Cliente Demo 03 (CL-1039). Tiene una reserva activa con "
                "cuota de separación pendiente de confirmar y su score es 91/100. Un retraso aquí "
                "puede enfriar la decisión de compra."
            ),
            clientes_referenciados=[1039],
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
