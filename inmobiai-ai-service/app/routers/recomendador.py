"""
Recomendador de Propiedades

Calcula la compatibilidad entre el perfil de búsqueda de un cliente y los proyectos
de Araca. Usa el mismo catálogo que el chat de lotes, cuyo precio y disponibilidad se
sincronizan con el backend (app/services/catalogo.py).
"""

from fastapi import APIRouter
from app.data.conocimiento_lotes import PROYECTOS
from app.models.schemas import RecomendacionRequest, RecomendacionResponse, ProyectoRecomendado
from app.services.catalogo import sincronizar_catalogo

router = APIRouter()


@router.post("/recomendar-propiedades", response_model=RecomendacionResponse)
async def recomendar(payload: RecomendacionRequest) -> RecomendacionResponse:
    await sincronizar_catalogo()
    resultados = []

    for indice, proyecto in enumerate(PROYECTOS, start=1):
        diferencia_precio = abs(proyecto["precio_desde"] - payload.presupuesto) / max(payload.presupuesto, 1)
        compatibilidad = max(5, round(100 - diferencia_precio * 100))

        razones = []
        if diferencia_precio < 0.15:
            razones.append("presupuesto compatible con el precio de entrada del proyecto")
        if payload.tipo_propiedad and payload.tipo_propiedad.upper() == "LOTES":
            compatibilidad = min(98, compatibilidad + 15)
            razones.append("coincide con el tipo de propiedad buscado")
        if payload.ubicacion_preferida and payload.ubicacion_preferida.lower() in proyecto["ubicacion"].lower():
            compatibilidad = min(98, compatibilidad + 10)
            razones.append("ubicación dentro de la zona preferida")
        if not razones:
            razones.append("alternativa dentro de un rango de precio cercano")

        resultados.append(
            ProyectoRecomendado(
                proyecto_id=indice,
                nombre=proyecto["nombre"],
                compatibilidad=compatibilidad,
                razones=razones,
            )
        )

    resultados.sort(key=lambda r: r.compatibilidad, reverse=True)
    return RecomendacionResponse(recomendaciones=resultados)
