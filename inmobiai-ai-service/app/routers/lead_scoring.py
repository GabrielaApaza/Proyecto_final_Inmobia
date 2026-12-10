"""
Lead Scoring

En producción, `calcular_score` cargaría un modelo entrenado (scikit-learn,
ej. GradientBoostingClassifier) serializado con joblib, usando features como
presupuesto normalizado, canal de origen, recencia y frecuencia de interacción.
Aquí se implementa una versión determinística y explicable con las mismas
señales, para que la API sea funcional de punta a punta sin depender de datos
de entrenamiento reales.
"""

from fastapi import APIRouter
from app.models.schemas import ScoreClienteRequest, ScoreClienteResponse

router = APIRouter()

PESO_ORIGEN = {
    "REFERIDO": 20,
    "ASESOR_VIRTUAL": 8,
    "LLAMADA": 15,
    "WHATSAPP": 12,
    "FORMULARIO_WEB": 5,
}

PESO_ETAPA = {
    "PROSPECTO": 0,
    "CONTACTADO": 10,
    "VISITA_AGENDADA": 25,
    "RESERVA": 40,
    "CLIENTE": 45,
}


def _nivel(score: int) -> str:
    if score >= 75:
        return "ALTA"
    if score >= 45:
        return "MEDIA"
    return "BAJA"


@router.post("/score-cliente", response_model=ScoreClienteResponse)
def calcular_score(payload: ScoreClienteRequest) -> ScoreClienteResponse:
    score = 30  # base
    score += PESO_ORIGEN.get(payload.origen, 5)
    score += PESO_ETAPA.get(payload.etapa, 0)
    score += min(payload.numero_interacciones or 0, 10) * 2

    penalizacion_recencia = min((payload.dias_desde_ultima_interaccion or 0) // 2, 25)
    score -= penalizacion_recencia

    score = max(0, min(100, score))
    nivel = _nivel(score)

    razones = []
    if payload.origen in ("REFERIDO", "LLAMADA"):
        razones.append(f"origen de alta calidad ({payload.origen.lower()})")
    if payload.etapa in ("VISITA_AGENDADA", "RESERVA"):
        razones.append("avanzó a una etapa comercial concreta")
    if penalizacion_recencia > 10:
        razones.append("sin interacción reciente, lo que reduce la urgencia estimada")
    if not razones:
        razones.append("actividad e información aún limitadas para un diagnóstico más preciso")

    explicacion = f"Score de {score}/100 — " + "; ".join(razones) + "."

    objeciones = []
    if penalizacion_recencia > 10:
        objeciones.append("Sin seguimiento reciente")

    return ScoreClienteResponse(
        cliente_id=payload.cliente_id,
        score=score,
        nivel=nivel,
        explicacion=explicacion,
        objeciones_detectadas=objeciones,
    )
