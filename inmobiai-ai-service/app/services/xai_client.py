"""
Cliente para la API de xAI (Grok).

IMPORTANTE — SEGURIDAD:
La API key SIEMPRE se lee desde la variable de entorno XAI_API_KEY.
Nunca debe escribirse en el código fuente, en el frontend, ni en control de
versiones. Configúrala en un archivo `.env` (fuera de git, ver .env.example)
o como secreto de tu plataforma de despliegue.

La API de xAI es compatible con el formato de OpenAI Chat Completions:
POST https://api.x.ai/v1/chat/completions
Header: Authorization: Bearer <XAI_API_KEY>
"""

import json
import os
from typing import Optional

from dotenv import load_dotenv
import httpx

load_dotenv()

XAI_API_URL = "https://api.x.ai/v1/chat/completions"
XAI_MODEL = os.getenv("XAI_MODEL", "grok-4-fast-non-reasoning")
XAI_API_KEY = os.getenv("XAI_API_KEY", "")
XAI_ENABLED = os.getenv("XAI_ENABLED", "0").strip().lower() in {"1", "true", "yes", "si", "sí"}


def xai_habilitado() -> bool:
    return XAI_ENABLED and bool(XAI_API_KEY)


class XaiNoConfiguradoError(Exception):
    """Se lanza cuando no hay XAI_API_KEY configurada en el entorno del servidor."""


async def chat_completion_json(system_prompt: str, mensajes_usuario: list[dict], *, temperature: float = 0.3) -> dict:
    """
    Llama a Grok pidiendo una respuesta en JSON estricto y la parsea.
    `mensajes_usuario` es una lista de {"role": "user"|"assistant", "content": str}.
    """
    if not XAI_ENABLED:
        raise XaiNoConfiguradoError(
            "El proveedor xAI está deshabilitado. Activa XAI_ENABLED solo si aceptas posibles cargos."
        )
    if not XAI_API_KEY:
        raise XaiNoConfiguradoError(
            "XAI_API_KEY no está configurada en el entorno del ai-service. "
            "Define la variable de entorno antes de iniciar el servicio."
        )

    payload = {
        "model": XAI_MODEL,
        "messages": [{"role": "system", "content": system_prompt}, *mensajes_usuario],
        "temperature": temperature,
        "response_format": {"type": "json_object"},
    }
    headers = {
        "Authorization": "Bearer " + XAI_API_KEY,
        "Content-Type": "application/json",
    }

    async with httpx.AsyncClient(timeout=20.0) as client:
        resp = await client.post(XAI_API_URL, json=payload, headers=headers)
        resp.raise_for_status()
        data = resp.json()

    contenido: Optional[str] = data.get("choices", [{}])[0].get("message", {}).get("content")
    if not contenido:
        raise ValueError("Respuesta vacía de la API de xAI")

    try:
        return json.loads(contenido)
    except json.JSONDecodeError as exc:
        raise ValueError(f"La API de xAI no devolvió un JSON válido: {contenido[:200]}") from exc
