"""
Chat de IA de lotes (barra lateral).

Objetivo: un asistente de texto entrenado ÚNICAMENTE con la información de
lotes/proyectos de Araca Inmobiliaria (ver app/data/conocimiento_lotes.py),
capaz de:

  1. Responder solo sobre esos lotes/proyectos (si preguntan otra cosa,
     redirige amablemente en vez de inventar o divagar).
  2. Clasificar internamente al cliente como "caliente", "tibio" o "frío"
     según su intención de compra, para ayudar al equipo comercial a priorizar.
  3. Aprender las preferencias que el cliente comparte DURANTE el hilo y usarlas
     para recomendar proyectos, sin convertir esa conversación en entrenamiento
     permanente ni afirmar características que no estén confirmadas.
  4. Detectar frases explícitas de intención de compra ("quiero una cita
     para adquirir el lote", "cómo separo", "quiero comprar", etc.) de forma
     DETERMINISTA (regex), como red de seguridad que no depende de que el
     LLM lo detecte bien — así nunca se escapa un lead caliente real.

Si no hay XAI_API_KEY configurada, el endpoint sigue funcionando con un
motor de reglas simple, para que el frontend nunca se quede sin respuesta.
"""

import re
import unicodedata
from collections.abc import Sequence

from fastapi import APIRouter

from app.data.conocimiento_lotes import (
    EMPRESA,
    PLANES_PAGO,
    PROYECTOS,
    PROYECTOS_APROBADOS_CHAT,
    construir_contexto_texto,
)
from app.models.schemas import ChatLotesRequest, ChatLotesResponse
from app.services.xai_client import chat_completion_json

router = APIRouter()

# --- Detección determinista de intención de compra fuerte (cliente caliente) ---
# Estas frases, si aparecen, marcan al cliente como caliente para seguimiento
# de un asesor humano SIN depender del criterio del LLM.
PATRONES_CALIENTE = [
    r"\bquiero (una )?cita\b",
    r"\bquiero (comprar|adquirir|apartar|separar|reservar)\b",
    r"\bc[oó]mo (separo|reservo|aparto|compro)\b",
    r"\bquiero (pagar|dar) (la )?(inicial|cuota|adelanto)\b",
    r"\bestoy listo(a)? para comprar\b",
    r"\bquiero cerrar( el)? (trato|negocio|compra)\b",
    r"\bnecesito hablar con un asesor\b",
    r"\bagendar( una)? visita\b",
    r"\bquiero (que me llamen|una llamada)\b",
    r"\bd[oó]nde firmo\b",
]
_REGEX_CALIENTE = [re.compile(p, re.IGNORECASE) for p in PATRONES_CALIENTE]

# Señales de cliente claramente frío / fuera de contexto (solo curiosea, o pregunta algo ajeno a lotes)
PATRONES_FRIO = [
    r"\bsolo (estoy )?mirando\b",
    r"\bsolo curiose(o|ando)\b",
    r"\bno estoy segur[oa]\b",
    r"\btodav[ií]a no\b",
]
_REGEX_FRIO = [re.compile(p, re.IGNORECASE) for p in PATRONES_FRIO]

ALIAS_PROYECTOS = {
    "san isidro": "Residencial San Isidro",
    "naranjal": "El Naranjal",
}

SYSTEM_PROMPT_TEMPLATE = """Eres el asistente virtual de lotes de {empresa}, una inmobiliaria en Arequipa, Perú.

REGLAS ESTRICTAS:
1. SOLO puedes hablar de los proyectos, lotes, precios, formas de pago y proceso de visita/separación descritos en el CONTEXTO de abajo. No inventes proyectos, precios, ni condiciones que no estén ahí.
2. Si te preguntan algo que NO tiene que ver con los lotes de Araca Inmobiliaria (otros temas, otras inmobiliarias, temas personales, etc.), responde amablemente que solo puedes ayudar con información de los proyectos de Araca Inmobiliaria. Si necesitan atención humana, indica los canales oficiales del contexto; no afirmes que los conectaste.
3. Usa el historial para entender pronombres y referencias como "esa opción", "más barato" o "cerca de ahí". No repitas el catálogo si el cliente ya eligió un proyecto.
4. Responde en español claro y con el detalle que pide el cliente. Para una pregunta sencilla, responde en 2-4 frases. Si pide detalle o comparación, organiza la respuesta con viñetas y cubre ubicación, precio desde, metraje, disponibilidad y diferencias disponibles en el contexto. No saludes de nuevo, no repitas el catálogo sin motivo y termina con una sola pregunta útil.
5. Cuando menciones un precio o metraje, explícalo: "S/ 13,900" significa "trece mil novecientos soles"; "150 m²" significa "ciento cincuenta metros cuadrados". No llenes la respuesta de números.
6. Si faltan datos, reconoce el límite y pregunta lo mínimo necesario. Nunca inventes colegios, seguridad, servicios, títulos, distancias, descuentos ni documentos.
7. Elige el proyecto que mejor corresponda al caso completo del cliente (uso, zona, presupuesto, metraje y pagos) usando los datos y perfiles incluidos en el contexto. Presenta precio, metraje, disponibilidad y ubicación sin convertir inferencias en garantías. No inventes rentabilidad, valorización, servicios, playas cercanas, distancias ni uso recreativo.
8. Si el cliente dice "no quiero", "no me interesa", "descarta", "prefiero otra zona" o cambia de opinión, reconoce el cambio y ofrece alternativas distintas. Nunca insistas con el proyecto o zona rechazada. Usa el historial para saber qué ya descartó y conserva sus preferencias mientras no las cambie.
9. Si una preferencia del cliente depende de un dato que no está en el contexto (por ejemplo, cercanía a playas o tiempo de viaje), dilo con claridad. Puedes recomendar una alternativa por los atributos confirmados que sí coincidan, explicando la diferencia, y pregunta si le sirve.
10. Si la pregunta no es sobre Araca Inmobiliaria, sus proyectos, lotes, compra, visita o formas de pago, responde exactamente que solo puedes ayudar con esa información y pregunta qué proyecto desea consultar. No respondas el tema externo.
11. Evalúa la intención de compra del mensaje del cliente y clasifícalo:
   - "caliente": expresa intención concreta de comprar, separar, agendar visita, pedir cita, o pide hablar con un asesor.
   - "tibio": muestra interés real (pregunta precios, financiamiento, ubicación) pero sin pedir acción concreta todavía.
   - "frio": solo curiosea, pregunta algo genérico, o deja claro que "solo está mirando" / no tiene intención cercana.
12. No afirmes que ya notificaste, conectaste o derivaste al cliente con un asesor; este chat no hace esa acción. Cuando la persona quiera avanzar, indícale cómo contactar directamente al equipo por los canales oficiales del contexto.
13. Responde ÚNICAMENTE con un objeto JSON, sin texto adicional, con esta forma exacta:
{{"respuesta": "...", "clasificacion": "caliente|tibio|frio", "motivo": "..."}}

CONTEXTO (única fuente de información permitida):
{contexto}
"""


def _detectar_patron_caliente(texto: str) -> str | None:
    for regex in _REGEX_CALIENTE:
        m = regex.search(texto)
        if m:
            return m.group(0)
    return None


def _detectar_patron_frio(texto: str) -> bool:
    return any(regex.search(texto) for regex in _REGEX_FRIO)


def _normalizar(texto: str) -> str:
    return "".join(
        caracter for caracter in unicodedata.normalize("NFD", texto.lower())
        if unicodedata.category(caracter) != "Mn"
    )


def _proyecto_mencionado(texto: str) -> dict | None:
    normalizado = _normalizar(texto)
    for alias, nombre in sorted(ALIAS_PROYECTOS.items(), key=lambda item: len(item[0]), reverse=True):
        if alias in normalizado:
            return next(p for p in PROYECTOS_APROBADOS_CHAT if p["nombre"] == nombre)
    return None


def _proyecto_no_aprobado_mencionado(texto: str) -> dict | None:
    normalizado = _normalizar(texto)
    return next(
        (p for p in PROYECTOS if p not in PROYECTOS_APROBADOS_CHAT and _normalizar(p["nombre"]) in normalizado),
        None,
    )


def _numero_mencionado(texto: str, patrones: Sequence[str]) -> float | None:
    for patron in patrones:
        encontrado = re.search(patron, texto)
        if encontrado:
            valor = encontrado.group(1)
            if "," in valor and "." in valor:
                valor = valor.replace(".", "").replace(",", "")
            elif "," in valor or "." in valor:
                separador = "," if "," in valor else "."
                partes = valor.split(separador)
                valor = "".join(partes) if len(partes[-1]) == 3 else f"{partes[0]}.{partes[-1]}"
            cantidad = float(valor)
            sufijo = encontrado.group(2).lower() if encontrado.lastindex and encontrado.lastindex > 1 else ""
            return cantidad * 1000 if sufijo in ("mil", "k") else cantidad
    return None


def _historial_usuario(historial: Sequence[object]) -> str:
    mensajes = []
    for item in historial:
        if isinstance(item, dict):
            rol = item.get("rol", item.get("role"))
            texto = item.get("texto", item.get("content", ""))
        else:
            rol = getattr(item, "rol", getattr(item, "role", None))
            texto = getattr(item, "texto", getattr(item, "content", ""))
        if rol in ("usuario", "user") and isinstance(texto, str):
            mensajes.append(texto)
    return " ".join(mensajes)


def _resumen_pagos() -> str:
    return "\n".join(f"• {plan['nombre']}: {plan['descripcion']}" for plan in PLANES_PAGO)


def _detalle_proyecto(proyecto: dict) -> str:
    return (
        f"{proyecto['nombre']} está en {proyecto['ubicacion']}. "
        f"Los lotes registrados van de {proyecto['lote_min_m2']} a {proyecto['lote_max_m2']} m², "
        f"desde S/ {proyecto['precio_desde']:,}; la disponibilidad registrada es "
        f"{proyecto['unidades_disponibles']} unidades ({proyecto['estado'].lower()}). "
        f"{proyecto['descripcion']} El precio y el stock deben reconfirmarse con un asesor."
    )


def _respuesta_reglas(mensaje: str, historial: Sequence[object] = ()) -> ChatLotesResponse:
    """Fallback sin LLM: motor de reglas simple sobre la base de conocimiento."""
    texto = _normalizar(mensaje)
    contexto_previo = _normalizar(_historial_usuario(historial))
    texto_completo = f"{_normalizar(contexto_previo)} {texto}"
    patron = _detectar_patron_caliente(texto)

    patron_rechazo = r"(?:no quiero|no me interesa|descarta|prefiero otra|otra zona|ahi no|esa zona no)"
    rechazos = {
        nombre for alias, nombre in ALIAS_PROYECTOS.items()
        if alias in texto_completo and re.search(rf"{patron_rechazo}.{{0,35}}{re.escape(alias)}|{re.escape(alias)}.{{0,35}}{patron_rechazo}", texto_completo)
    }
    rechazo_actual = bool(re.search(patron_rechazo, texto))
    if rechazo_actual:
        proyecto_rechazado = _proyecto_mencionado(texto)
        if proyecto_rechazado:
            rechazos.add(proyecto_rechazado["nombre"])
    if rechazo_actual and rechazos:
        alternativas = [p["nombre"] for p in PROYECTOS_APROBADOS_CHAT if p["nombre"] not in rechazos][:3]
        return ChatLotesResponse(
            respuesta=f"Entendido, descartamos esa opción. Podemos revisar {', '.join(alternativas)}. ¿Priorizas precio, tamaño o ubicación?",
            clasificacion="tibio",
            redirigir_asesor=False,
            motivo="El cliente rechazó una zona o proyecto y se ofrecieron alternativas.",
            senal_detectada=None,
        )

    proyecto = _proyecto_mencionado(texto) or _proyecto_mencionado(contexto_previo)

    if patron:
        consulta_playa = bool(re.search(r"\b(playa|playas|costa|mar)\b", texto))
        nota_ubicacion = (
            " No tengo información aprobada que confirme cercanía a playas ni tiempos de viaje."
            if consulta_playa else ""
        )
        respuesta = (
            f"¡Con gusto!{nota_ubicacion} Para confirmar la separación o coordinar tu visita, contacta directamente a un asesor "
            f"por WhatsApp ({EMPRESA['whatsapp']}). El horario de visitas es {EMPRESA['horario_visitas']}."
        )
        return ChatLotesResponse(
            respuesta=respuesta, clasificacion="caliente", redirigir_asesor=True,
            motivo="Frase de intención de compra detectada.", senal_detectada=patron,
        )

    proyecto_no_aprobado = _proyecto_no_aprobado_mencionado(texto)
    if proyecto_no_aprobado:
        return ChatLotesResponse(
            respuesta=(
                f"No tengo información comercial validada para {proyecto_no_aprobado['nombre']}, "
                "así que no puedo confirmar precios ni disponibilidad. Un asesor de Araca puede verificar "
                "si el proyecto está vigente. ¿Quieres consultar Residencial San Isidro o El Naranjal?"
            ),
            clasificacion="tibio", redirigir_asesor=True,
            motivo="El proyecto existe en datos de demostración o pendientes de validación, no en la fuente aprobada del chat.",
            senal_detectada=None,
        )

    quiere_pagos = bool(re.search(r"\b(pago|pagos|financia|financiamiento|cuotas|inicial|contado|cr[eé]dito)\b", texto_completo))
    busca_campo = bool(re.search(r"\b(campo|campi[nñ]a|naturaleza|rural|aire libre)\b", texto_completo))
    busca_descanso = bool(re.search(r"\b(descans|escapad|vacacion|viaj|fin de semana|fines de semana|recreacion)", texto_completo))
    busca_playa = bool(re.search(r"\b(playa|playas|costa|mar)\b", texto_completo))
    presupuesto = _numero_mencionado(
        texto_completo,
        [
            r"(?:presupuesto|hasta|menos de|maximo de?|cuento con|dispongo de|tengo)\s*(?:de\s*)?s?\/?\s*([\d.,]+)\s*(mil|k)?",
        ],
    )
    metraje = _numero_mencionado(
        texto_completo,
        [r"(?:desde|minimo|minimo de)\s*(\d+)\s*m(?:2|²)", r"(\d+)\s*m(?:2|²)"],
    )
    busca_amplio = bool(re.search(r"\b(amplio|grande|mucho espacio|metraje)\b", texto_completo))
    busca_inversion = bool(re.search(r"\b(inversion|invertir|rentabilidad|negocio)\b", texto_completo))
    busca_vivienda = bool(re.search(r"\b(vivir|casa|familia|hogar)\b", texto_completo))
    hay_preferencias = any((busca_campo, busca_descanso, busca_playa, busca_amplio, busca_inversion, busca_vivienda, presupuesto, metraje))

    if hay_preferencias:
        if busca_playa and not busca_campo and not busca_descanso and not proyecto:
            respuesta = (
                "No tengo información comercial aprobada que confirme cercanía a playas, así que no quiero "
                "prometerte esa ubicación. Sí puedo revisar opciones por los datos confirmados de zona y "
                "entorno; ¿buscas específicamente costa o también considerarías campo/campiña?"
            )
            if quiere_pagos:
                respuesta += f"\n\nModalidades registradas:\n{_resumen_pagos()}"
            return ChatLotesResponse(
                respuesta=respuesta, clasificacion="tibio", redirigir_asesor=False,
                motivo="Se reconoció una preferencia de ubicación que no está confirmada en la fuente comercial.",
                senal_detectada=None,
            )

        if busca_descanso and not busca_campo and not busca_playa and not proyecto:
            return ChatLotesResponse(
                respuesta=(
                    "Entiendo que buscas un terreno para escapadas o descanso. Para recomendarte algo sin "
                    "asumir características, ¿prefieres un entorno de campo/campiña o necesitas que esté "
                    "cerca de una playa? En la información aprobada no tengo distancias de viaje ni playas."
                ),
                clasificacion="tibio", redirigir_asesor=False,
                motivo="Se pidió aclaración para una preferencia de descanso sin ubicación especificada.",
                senal_detectada=None,
            )

        if busca_campo or busca_descanso or busca_playa or presupuesto or metraje or busca_amplio or busca_inversion or busca_vivienda:
            candidatos = [p for p in PROYECTOS_APROBADOS_CHAT if p["nombre"] not in rechazos]
            if proyecto:
                recomendados = [proyecto]
            else:
                def puntaje(proyecto_candidato: dict) -> int:
                    puntos = 0
                    if (busca_campo or busca_descanso) and "campiña" in proyecto_candidato["descripcion"].lower():
                        puntos += 8
                    if presupuesto is not None:
                        puntos += 5 if proyecto_candidato["precio_desde"] <= presupuesto else -5
                    if metraje is not None:
                        puntos += 4 if proyecto_candidato["lote_max_m2"] >= metraje else -4
                    if busca_amplio:
                        puntos += proyecto_candidato["lote_max_m2"] // 100
                    if busca_inversion:
                        puntos += 1
                    if busca_vivienda and "familiar" in proyecto_candidato["perfil_comercial"].lower():
                        puntos += 3
                    return puntos
                recomendados = sorted(candidatos, key=puntaje, reverse=True)[:1]

            if presupuesto is not None and not any(p["precio_desde"] <= presupuesto for p in candidatos):
                minimo = min((p["precio_desde"] for p in candidatos), default=None)
                respuesta = (
                    f"Con el presupuesto indicado no encuentro un proyecto aprobado cuyo precio publicado "
                    f"desde esté dentro de ese tope. La opción de entrada registrada comienza en S/ {minimo:,}. "
                    "El precio final, cuota inicial y financiamiento dependen del lote específico."
                ) if minimo is not None else "No encuentro proyectos aprobados que coincidan con ese presupuesto."
                if quiere_pagos:
                    respuesta += f"\n\nModalidades registradas:\n{_resumen_pagos()}"
                return ChatLotesResponse(
                    respuesta=respuesta, clasificacion="tibio", redirigir_asesor=False,
                    motivo="El presupuesto indicado se comparó con precios de entrada aprobados.",
                    senal_detectada=None,
                )

            if not recomendados:
                recomendados = candidatos[:1]
            if not recomendados:
                return ChatLotesResponse(
                    respuesta="No tengo una alternativa aprobada que coincida con todos esos requisitos. ¿Cuál de ellos podrías flexibilizar?",
                    clasificacion="tibio", redirigir_asesor=False,
                    motivo="No quedaron proyectos aprobados después de aplicar preferencias y descartes.",
                    senal_detectada=None,
                )

            seleccionado = recomendados[0]
            if quiere_pagos:
                respuesta = (
                    f"Tomando en cuenta lo que contaste, {seleccionado['nombre']} parece la opción más cercana "
                    f"a tus preferencias: está en {seleccionado['ubicacion']}, con lotes de "
                    f"{seleccionado['lote_min_m2']} a {seleccionado['lote_max_m2']} m² y precio publicado "
                    f"desde S/ {seleccionado['precio_desde']:,}. El precio “desde” no garantiza que haya un lote "
                    "disponible dentro de tu presupuesto; hay que confirmar el lote exacto."
                )
                if busca_playa:
                    respuesta += " No tengo datos aprobados que confirmen cercanía a playas ni tiempos de viaje."
                respuesta += (
                    f"\n\nModalidades de pago:\n{_resumen_pagos()}\n"
                    "La cuota inicial, el precio final y el financiamiento dependen del lote y las condiciones "
                    "vigentes; no puedo calcular una cuota mensual exacta sin esa información."
                )
                return ChatLotesResponse(
                    respuesta=respuesta, clasificacion="tibio", redirigir_asesor=False,
                    motivo="Se mantuvo el contexto del cliente y se respondieron las modalidades de pago con datos aprobados.",
                    senal_detectada=None,
                )
            respuesta = f"Por lo que me cuentas, revisaría {seleccionado['nombre']}: {_detalle_proyecto(seleccionado)}"
            if presupuesto is not None:
                respuesta += (
                    " El precio publicado “desde” no garantiza que haya un lote disponible dentro de tu "
                    "presupuesto; un asesor debe confirmar precio y stock del lote exacto."
                )
            if busca_playa:
                respuesta += (
                    " No tengo datos aprobados que confirmen cercanía a playas ni tiempos de viaje; "
                    "lo que sí está registrado es su entorno frente a la campiña."
                )
            respuesta += " ¿Quieres que comparemos el precio, el metraje o las formas de pago?"
            return ChatLotesResponse(
                respuesta=respuesta, clasificacion="tibio", redirigir_asesor=False,
                motivo="Recomendación personalizada usando preferencias del hilo y datos aprobados.",
                senal_detectada=None,
            )

    if re.search(r"\b(visita|visitar|horario|oficina|direcci[oó]n|contacto|tel[eé]fono|whatsapp)\b", texto):
        respuesta = (
            f"Puedes coordinar una visita con {EMPRESA['nombre_comercial']} en {EMPRESA['direccion']}. "
            f"El horario informado es {EMPRESA['horario_visitas']}. "
            f"Contacto: {EMPRESA['telefono']} · WhatsApp {EMPRESA['whatsapp']} · {EMPRESA['email']}. "
            "La visita se confirma con un asesor."
        )
        return ChatLotesResponse(
            respuesta=respuesta,
            clasificacion="caliente" if re.search(r"\b(agendar|quiero ir|reservar visita)\b", texto) else "tibio",
            redirigir_asesor=bool(re.search(r"\b(agendar|quiero ir|reservar visita)\b", texto)),
            motivo="Se consultaron datos de contacto y horario de la inmobiliaria.",
            senal_detectada=None,
        )

    if quiere_pagos:
        respuesta = ""
        if proyecto:
            respuesta = f"Para {proyecto['nombre']}, el precio publicado comienza en S/ {proyecto['precio_desde']:,}. "
        respuesta += (
            f"Las modalidades de pago informadas son:\n{_resumen_pagos()}\n"
            "La cuota inicial, el precio final y las condiciones deben confirmarse para el lote específico; "
            "no puedo estimar una cuota mensual sin esos datos."
        )
        return ChatLotesResponse(
            respuesta=respuesta, clasificacion="tibio", redirigir_asesor=False,
            motivo="Se respondieron las modalidades de pago registradas y se conservó el contexto del proyecto.",
            senal_detectada=None,
        )

    if proyecto:
        p = proyecto
        detalle = (
            f"• Ubicación: {p['ubicacion']}.\n"
            f"• Precio desde: S/ {p['precio_desde']:,}.\n"
            f"• Metraje: {p['lote_min_m2']}–{p['lote_max_m2']} m².\n"
            f"• Estado y disponibilidad registrados: {p['estado']}, {p['unidades_disponibles']} unidades.\n"
            f"• Descripción: {p['descripcion']}"
        )
        if re.search(r"\b(detalle|detalles|completo|completa|informaci[oó]n|compar|diferencia|caracter[ií]stica)\b", texto):
            detalle += f"\n• Orientación comercial: {p['perfil_comercial']}"
        detalle += "\nPrecio, stock y condiciones deben reconfirmarse con un asesor antes de separar."
        return ChatLotesResponse(
            respuesta=f"{p['nombre']}\n{detalle}\n¿Qué dato quieres que revisemos con más detalle?",
            clasificacion="tibio", redirigir_asesor=False,
            motivo="Se respondieron datos del proyecto desde la base comercial aprobada.", senal_detectada=None,
        )

    if re.search(r"\b(compara|comparar|diferencias|opciones|proyectos|cat[aá]logo)\b", texto):
        candidatos = PROYECTOS_APROBADOS_CHAT
        if re.search(r"\b(econ[oó]mic|barat|menor precio|precio bajo)\b", texto):
            candidatos = sorted(PROYECTOS_APROBADOS_CHAT, key=lambda item: item["precio_desde"])[:3]
        elif re.search(r"\b(amplio|grande|metraje|tamañ)\b", texto):
            candidatos = sorted(PROYECTOS_APROBADOS_CHAT, key=lambda item: item["lote_max_m2"], reverse=True)[:3]
        elif re.search(r"\b(disponibilidad|stock|quedan pocos|urgente)\b", texto):
            candidatos = sorted(PROYECTOS_APROBADOS_CHAT, key=lambda item: item["unidades_disponibles"])[:3]
        comparativa = "\n".join(
            f"• {p['nombre']} ({p['zona']}): desde S/ {p['precio_desde']:,}, "
            f"{p['lote_min_m2']}–{p['lote_max_m2']} m², {p['unidades_disponibles']} unidades registradas."
            for p in candidatos
        )
        return ChatLotesResponse(
            respuesta=(
                f"Estas opciones coinciden con lo que preguntas:\n{comparativa}\n"
                "Los precios y la disponibilidad pueden cambiar; un asesor debe confirmarlos. "
                "¿Qué priorizas: precio, tamaño o zona?"
            ),
            clasificacion="tibio", redirigir_asesor=False,
            motivo="Comparación calculada con precio, metraje y disponibilidad registrados.", senal_detectada=None,
        )

    if re.search(r"\b(document|contrato|t[ií]tulo|legal|sunarp|servicios|colegio|colegios|seguridad|distancia)\b", texto):
        return ChatLotesResponse(
            respuesta=(
                "No tengo un dato aprobado suficiente para confirmar ese punto. No quiero asumir ni prometer "
                "información legal, servicios, seguridad o distancias. Un asesor puede validar el documento "
                "o la ubicación exacta del lote. ¿Qué proyecto y lote estás revisando?"
            ),
            clasificacion="tibio", redirigir_asesor=True,
            motivo="La consulta requiere confirmación humana; el conocimiento aprobado no contiene ese dato específico.",
            senal_detectada=None,
        )

    if presupuesto or metraje or busca_amplio or busca_inversion or busca_vivienda:
        candidatos = [p for p in PROYECTOS_APROBADOS_CHAT if p["nombre"] not in rechazos]
        def puntaje(proyecto: dict) -> int:
            puntos = 0
            if presupuesto:
                puntos += 4 if proyecto["precio_desde"] <= presupuesto else -3
            if metraje:
                puntos += 4 if proyecto["lote_max_m2"] >= metraje else -3
            if busca_amplio:
                puntos += proyecto["lote_max_m2"] // 100
            if busca_inversion:
                puntos += 4 if proyecto["zona"] in ("Yura", "Chiguata") else 1
            if busca_vivienda:
                puntos += 3 if proyecto["zona"] == "La Joya" else 1
            return puntos
        recomendados = sorted(candidatos, key=puntaje, reverse=True)[:2]
        nombres = " y ".join(p["nombre"] for p in recomendados)
        return ChatLotesResponse(
            respuesta=f"Por lo que me dices, revisaría {nombres}. ¿Cuál es tu presupuesto aproximado o el metraje mínimo que necesitas?",
            clasificacion="tibio", redirigir_asesor=False,
            motivo="Recomendación calculada por presupuesto, metraje u objetivo.",
            senal_detectada=None,
        )

    if _detectar_patron_frio(texto):
        return ChatLotesResponse(
            respuesta="Claro. Puedo ayudarte solo con los lotes de Araca: precios, zonas, tamaños y formas de pago. ¿Buscas comprar para vivir o invertir?",
            clasificacion="frio", redirigir_asesor=False, motivo="Sin intención de compra cercana.", senal_detectada=None,
        )

    if re.search(r"\b(otro tema|pol[ií]tica|deporte|clima|receta|tarea|programar|noticia)\b", texto):
        return ChatLotesResponse(
            respuesta=(
                "Puedo ayudarte exclusivamente con información aprobada de Araca Inmobiliaria: "
                "proyectos, lotes, ubicaciones, precios referenciales, pagos y visitas. "
                "¿Qué proyecto deseas consultar?"
            ),
            clasificacion="frio", redirigir_asesor=False,
            motivo="La consulta está fuera del ámbito de información inmobiliaria aprobado.", senal_detectada=None,
        )

    nombres = ", ".join(p["nombre"] for p in PROYECTOS_APROBADOS_CHAT)
    return ChatLotesResponse(
        respuesta=(
            f"Puedo orientarte sobre {nombres} y ayudarte a compararlos por ubicación, precio referencial, "
            "metraje, disponibilidad y modalidades de pago. Los datos se limitan a la información aprobada "
            "por Araca; si algo no está confirmado, te lo diré. ¿Qué buscas: vivir, invertir o comparar opciones?"
        ),
        clasificacion="tibio", redirigir_asesor=False, motivo="Consulta general sobre proyectos.", senal_detectada=None,
    )


@router.post("/chat-lotes", response_model=ChatLotesResponse)
async def chat_lotes(payload: ChatLotesRequest) -> ChatLotesResponse:
    mensaje = payload.mensaje.strip()
    patron_determinista = _detectar_patron_caliente(mensaje)
    if re.search(r"\b(playa|playas|costa|mar)\b", _normalizar(mensaje)):
        # La base aprobada no contiene distancias ni referencias a playas.
        # Resolver estos casos con reglas evita que el modelo convierta una
        # preferencia del cliente en una característica no verificada.
        return _respuesta_reglas(mensaje, payload.historial)

    try:
        contexto = construir_contexto_texto()
        system_prompt = SYSTEM_PROMPT_TEMPLATE.format(empresa=EMPRESA["nombre_comercial"], contexto=contexto)

        historial_llm = [
            {"role": "user" if h.rol == "usuario" else "assistant", "content": h.texto} for h in payload.historial[-24:]
        ]
        historial_llm.append({"role": "user", "content": mensaje})

        resultado = await chat_completion_json(system_prompt, historial_llm)

        clasificacion = str(resultado.get("clasificacion", "tibio")).lower()
        respuesta_texto = str(resultado.get("respuesta", "")).strip()
        motivo = str(resultado.get("motivo", ""))

        if not respuesta_texto:
            raise ValueError("El modelo no devolvió texto de respuesta")

    except Exception:
        # Sin API key configurada, o cualquier fallo de red/parseo: no rompemos la
        # experiencia del cliente, respondemos con el motor de reglas local.
        resultado_reglas = _respuesta_reglas(mensaje, payload.historial)
        if patron_determinista:
            resultado_reglas.senal_detectada = patron_determinista
        return resultado_reglas

    # La detección determinista de frases de compra SIEMPRE puede forzar "caliente",
    # incluso si el LLM lo clasificó distinto: es la red de seguridad que pide el negocio.
    if patron_determinista:
        clasificacion = "caliente"

    redirigir_asesor = clasificacion == "caliente"
    if redirigir_asesor and "asesor" not in respuesta_texto.lower() and "whatsapp" not in respuesta_texto.lower():
        respuesta_texto += f" Para coordinarlo, contacta directamente a un asesor por WhatsApp: {EMPRESA['whatsapp']}."

    return ChatLotesResponse(
        respuesta=respuesta_texto,
        clasificacion=clasificacion if clasificacion in ("caliente", "tibio", "frio") else "tibio",
        redirigir_asesor=redirigir_asesor,
        motivo=motivo or "Clasificación del modelo de lenguaje.",
        senal_detectada=patron_determinista,
    )
