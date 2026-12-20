"""Sincroniza precio y disponibilidad de los proyectos con el catálogo del backend.

El backend publica GET /api/v1/public/proyectos con los lotes reales de PostgreSQL.
El chat consulta ese catálogo como máximo una vez cada CATALOGO_TTL_S segundos y
actualiza en sitio los diccionarios de PROYECTOS. Si el backend no responde, el chat
sigue funcionando con los últimos valores conocidos.
"""

import logging
import os
import time

import httpx

from app.data.conocimiento_lotes import PROYECTOS

log = logging.getLogger(__name__)

BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:8080").rstrip("/")
CATALOGO_TTL_S = float(os.getenv("CATALOGO_TTL_S", "300"))
_TIMEOUT_S = 2.0

_ultima_consulta = 0.0


def _entero(valor: object, respaldo: int) -> int:
    try:
        return int(round(float(valor)))  # type: ignore[arg-type]
    except (TypeError, ValueError):
        return respaldo


def aplicar_catalogo(filas: list[dict]) -> int:
    """Copia los datos del backend sobre PROYECTOS. Devuelve cuántos proyectos se actualizaron."""
    por_nombre = {str(fila.get("nombre", "")).strip().lower(): fila for fila in filas}
    actualizados = 0
    for proyecto in PROYECTOS:
        fila = por_nombre.get(proyecto["nombre"].lower())
        if not fila:
            continue
        proyecto["precio_desde"] = _entero(fila.get("precioDesde"), proyecto["precio_desde"])
        proyecto["unidades_disponibles"] = _entero(fila.get("unidadesDisponibles"), proyecto["unidades_disponibles"])
        proyecto["lote_min_m2"] = _entero(fila.get("loteMinM2"), proyecto["lote_min_m2"])
        proyecto["lote_max_m2"] = _entero(fila.get("loteMaxM2"), proyecto["lote_max_m2"])
        estado = fila.get("estado")
        if estado == "ULTIMOS_LOTES":
            proyecto["estado"] = "Últimos lotes"
        elif estado == "PREVENTA":
            proyecto["estado"] = "Preventa"
        actualizados += 1
    return actualizados


async def sincronizar_catalogo(forzar: bool = False) -> None:
    global _ultima_consulta
    ahora = time.monotonic()
    if not forzar and ahora - _ultima_consulta < CATALOGO_TTL_S:
        return
    _ultima_consulta = ahora
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT_S) as cliente:
            respuesta = await cliente.get(f"{BACKEND_URL}/api/v1/public/proyectos")
            respuesta.raise_for_status()
            aplicar_catalogo(respuesta.json())
    except (httpx.HTTPError, ValueError) as error:
        log.info("Catálogo del backend no disponible (%s); se usan los últimos datos conocidos.", error)
