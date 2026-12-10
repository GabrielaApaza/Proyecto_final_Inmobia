"""
Recomendador de Propiedades

Calcula compatibilidad entre el perfil de búsqueda de un cliente y el catálogo
de proyectos. La versión de producción reemplazaría `CATALOGO_DEMO` por una
consulta al backend Java (o a una réplica de solo lectura de la base de datos)
y podría incorporar un modelo de similitud (ej. nearest neighbors sobre
features normalizadas) en lugar de la heurística de distancia de precio usada aquí.
"""

from fastapi import APIRouter
from app.models.schemas import RecomendacionRequest, RecomendacionResponse, ProyectoRecomendado

router = APIRouter()

CATALOGO_DEMO = [
    {"id": 1, "nombre": "Altos de Monterrico", "ubicacion": "Cieneguilla", "tipo": "CASAS", "precio_desde": 128000},
    {"id": 2, "nombre": "Vista del Sol - Lotes", "ubicacion": "Chaclacayo", "tipo": "LOTES", "precio_desde": 38000},
    {"id": 3, "nombre": "Residencial Las Palmas", "ubicacion": "La Molina", "tipo": "DEPARTAMENTOS", "precio_desde": 175000},
    {"id": 4, "nombre": "Parques del Norte", "ubicacion": "Huaral", "tipo": "LOTES", "precio_desde": 22000},
]


@router.post("/recomendar-propiedades", response_model=RecomendacionResponse)
def recomendar(payload: RecomendacionRequest) -> RecomendacionResponse:
    resultados = []

    for proyecto in CATALOGO_DEMO:
        diferencia_precio = abs(proyecto["precio_desde"] - payload.presupuesto) / max(payload.presupuesto, 1)
        compatibilidad = max(5, round(100 - diferencia_precio * 100))

        razones = []
        if diferencia_precio < 0.15:
            razones.append("presupuesto compatible con el precio de entrada del proyecto")
        if payload.tipo_propiedad and proyecto["tipo"] == payload.tipo_propiedad.upper():
            compatibilidad = min(98, compatibilidad + 15)
            razones.append("coincide con el tipo de propiedad buscado")
        if payload.ubicacion_preferida and payload.ubicacion_preferida.lower() in proyecto["ubicacion"].lower():
            compatibilidad = min(98, compatibilidad + 10)
            razones.append("ubicación dentro de la zona preferida")
        if not razones:
            razones.append("alternativa dentro de un rango de precio cercano")

        resultados.append(
            ProyectoRecomendado(
                proyecto_id=proyecto["id"],
                nombre=proyecto["nombre"],
                compatibilidad=compatibilidad,
                razones=razones,
            )
        )

    resultados.sort(key=lambda r: r.compatibilidad, reverse=True)
    return RecomendacionResponse(recomendaciones=resultados)
