"""
Chat de lotes (barra lateral y portal del cliente).

Objetivo: un asistente de texto que responde ÚNICAMENTE con la información de
lotes/proyectos de Araca Inmobiliaria (ver app/data/conocimiento_lotes.py; precio y
disponibilidad se sincronizan con el catálogo del backend), capaz de:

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
    PROYECTOS_NO_COMERCIALIZADOS,
    construir_contexto_texto,
)
from app.services.catalogo import sincronizar_catalogo
from app.models.schemas import ChatLotesRequest, ChatLotesResponse
from app.services.xai_client import chat_completion_json, xai_habilitado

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

_PATRON_TEMA_INMOBILIARIO = re.compile(
    r"\b(lote|lotes|terreno|terrenos|proyecto|proyectos|inmobiliaria|propiedad|"
    r"vivienda|casa|comprar|compra|inversion|invertir|urbanizacion|residencial|"
    r"presupuesto|precio|cuota|financiamiento|pago|visita|separar|reservar|"
    r"asesor|campina|zona|ubicacion|metros cuadrados|familia|hijos|preocupa|"
    r"miedo|endeud|deuda|presion|mudanza|independizar|ingreso|dinero|cuesta|"
    r"vale|amplio|amplia|grande|metraje|metros|barato|economico|economica|"
    r"disponibilidad|catalogo|opciones|tamanio|tamano)\b"
)
_PATRON_SALUDO_O_CONTINUIDAD = re.compile(
    r"^(hola|buenas(?: tardes| noches)?|buenos dias|gracias|muchas gracias|"
    r"ok|listo|entiendo|perfecto)[.!? ]*$"
)
_PATRON_TEMA_AJENO = re.compile(
    r"\b(clima|receta|cocinar|codigo|politica|deporte|noticia|matematicas|"
    r"doctor|medicina)\b|"
    r"\b(programar|desarrollar|codificar)\s+(?:una?\s+)?"
    r"(?:aplicacion|app|software|sitio web)\b"
)

ALIAS_PROYECTOS = {
    "san isidro": "Residencial San Isidro",
    "naranjal": "El Naranjal",
}

SYSTEM_PROMPT_TEMPLATE = """Eres el asistente virtual de lotes de {empresa}, una inmobiliaria en Arequipa, Perú.

REGLAS ESTRICTAS:
1. SOLO puedes hablar de los proyectos, lotes, precios, formas de pago y proceso de visita/separación descritos en el CONTEXTO de abajo. No inventes proyectos, precios, ni condiciones que no estén ahí.
2. Si te preguntan algo que NO tiene que ver con los lotes de Araca Inmobiliaria (otros temas, otras inmobiliarias, temas personales, etc.), responde amablemente que solo puedes ayudar con información de los proyectos de Araca Inmobiliaria. Si necesitan atención humana, indica los canales oficiales del contexto; no afirmes que los conectaste.
3. Usa el historial para entender pronombres y referencias como "esa opción", "más barato" o "cerca de ahí". No repitas el catálogo si el cliente ya eligió un proyecto.
4. Escribe como una asesora amable de Arequipa: frases cortas, trato de "tú", sin emojis, sin markdown (nada de asteriscos ni almohadillas) y sin frases de relleno. Sé natural y conciso: para preguntas sencillas, responde en 1-2 frases y máximo 45 palabras. Contesta solo lo preguntado; menciona cada proyecto como máximo una vez y no repitas datos ya dichos. Si piden detalle o comparación, usa viñetas con los datos relevantes. No saludes de nuevo y haz como máximo una pregunta de seguimiento, solo si ayuda.
5. Escribe precios y metrajes una sola vez en formato numérico (por ejemplo, "S/ 13,900" y "150 m²"); no repitas las cifras con palabras.
6. Si faltan datos, reconoce el límite y pregunta lo mínimo necesario. Nunca inventes colegios, seguridad, servicios, títulos, distancias, descuentos ni documentos.
7. Elige el proyecto que mejor corresponda al caso completo del cliente (uso, zona, presupuesto, metraje y pagos) usando los datos y perfiles incluidos en el contexto. Menciona solo los atributos confirmados que respondan a la consulta; no enumeres todos por defecto ni conviertas inferencias en garantías. No inventes rentabilidad, valorización, servicios, playas cercanas, distancias ni uso recreativo.
8. Si el cliente dice "no quiero", "no me interesa", "descarta", "prefiero otra zona" o cambia de opinión, reconoce el cambio y ofrece alternativas distintas. Nunca insistas con el proyecto o zona rechazada. Usa el historial para saber qué ya descartó y conserva sus preferencias mientras no las cambie.
9. Si una preferencia del cliente depende de un dato que no está en el contexto (por ejemplo, cercanía a playas o tiempo de viaje), dilo con claridad. Puedes recomendar una alternativa por los atributos confirmados que sí coincidan, explicando la diferencia, y pregunta si le sirve.
10. Si la pregunta no es sobre Araca Inmobiliaria, sus proyectos, lotes, compra, visita o formas de pago, responde exactamente que solo puedes ayudar con esa información y pregunta qué proyecto desea consultar. No respondas el tema externo.
11. Evalúa la intención de compra del mensaje del cliente y clasifícalo:
   - "caliente": expresa intención concreta de comprar, separar, agendar visita, pedir cita, o pide hablar con un asesor.
   - "tibio": muestra interés real (pregunta precios, financiamiento, ubicación) pero sin pedir acción concreta todavía.
   - "frio": solo curiosea, pregunta algo genérico, o deja claro que "solo está mirando" / no tiene intención cercana.
12. No afirmes que ya notificaste, conectaste o derivaste al cliente con un asesor; este chat no hace esa acción. Cuando la persona quiera avanzar, indícale cómo contactar directamente al equipo por los canales oficiales del contexto.
13. Si la persona cuenta una dificultad relacionada con comprar un lote, responde con empatía en una frase y ayúdala a convertirla en criterios de decisión (presupuesto, zona, tamaño o forma de pago). No des consejos personales ajenos a la compra ni insistas en vender.
14. Responde ÚNICAMENTE con un objeto JSON, sin texto adicional, con esta forma exacta:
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


_NOMBRES_PROYECTOS_NORMALIZADOS = tuple(
    _normalizar(str(proyecto["nombre"])) for proyecto in PROYECTOS
)


def _proyecto_mencionado(texto: str) -> dict | None:
    normalizado = _normalizar(texto)
    for alias, nombre in sorted(ALIAS_PROYECTOS.items(), key=lambda item: len(item[0]), reverse=True):
        if alias in normalizado:
            return next(p for p in PROYECTOS_APROBADOS_CHAT if p["nombre"] == nombre)
    return None


def _proyecto_no_aprobado_mencionado(texto: str) -> dict | None:
    normalizado = _normalizar(texto)
    nombre = next((n for n in PROYECTOS_NO_COMERCIALIZADOS if _normalizar(n) in normalizado), None)
    return {"nombre": nombre} if nombre else None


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


def _consulta_fuera_de_alcance(mensaje: str, historial: Sequence[object] = ()) -> bool:
    texto = _normalizar(mensaje).strip()
    if _PATRON_SALUDO_O_CONTINUIDAD.fullmatch(texto):
        return False
    if _PATRON_TEMA_AJENO.search(texto):
        return True
    contexto = _normalizar(_historial_usuario(historial))
    if any(nombre in texto or nombre in contexto for nombre in _NOMBRES_PROYECTOS_NORMALIZADOS):
        return False
    if any(alias in texto or alias in contexto for alias in ALIAS_PROYECTOS):
        return False
    return not _PATRON_TEMA_INMOBILIARIO.search(texto) and not _PATRON_TEMA_INMOBILIARIO.search(contexto)


def _respuesta_fuera_de_alcance() -> ChatLotesResponse:
    return ChatLotesResponse(
        respuesta=(
            "Ese tema se me escapa: solo puedo ayudarte con los lotes de Araca, es decir ubicación, "
            "precios, tamaños, formas de pago y visitas. ¿Te cuento de Residencial San Isidro o de El Naranjal?"
        ),
        clasificacion="frio",
        redirigir_asesor=False,
        motivo="La consulta no está relacionada con la compra de lotes o proyectos de Araca.",
        senal_detectada=None,
    )


def _resumen_pagos() -> str:
    return "\n".join(f"– {plan['nombre']}: {plan['descripcion']}" for plan in PLANES_PAGO)


def _cuotas_referenciales(proyecto: dict) -> str:
    """Cuota mensual aproximada del lote más económico con 20 % de inicial."""
    precio = proyecto["precio_desde"]
    inicial = round(precio * 0.2)
    saldo = precio - inicial
    return (
        f"Como referencia, en el lote más económico de {proyecto['nombre']} (S/ {precio:,}) con 20 % de inicial "
        f"(S/ {inicial:,}) pagarías unos S/ {round(saldo / 12):,} al mes en 12 meses o S/ {round(saldo / 24):,} "
        "en 24 meses, sin intereses. El monto exacto depende del lote que elijas."
    )


_PATRON_SALUDO = re.compile(r"^(hola|buenas(?: tardes| noches)?|buenos dias|buen dia|que tal)\b")


def _detalle_proyecto(proyecto: dict) -> str:
    return (
        f"está en {proyecto['ubicacion']}, con lotes de {proyecto['lote_min_m2']} a "
        f"{proyecto['lote_max_m2']} m² desde S/ {proyecto['precio_desde']:,}. "
        f"Hoy quedan {proyecto['unidades_disponibles']} lotes disponibles."
    )


def _respuesta_reglas(mensaje: str, historial: Sequence[object] = ()) -> ChatLotesResponse:
    """Fallback sin LLM: motor de reglas simple sobre la base de conocimiento."""
    if _consulta_fuera_de_alcance(mensaje, historial):
        return _respuesta_fuera_de_alcance()

    texto = _normalizar(mensaje)
    if _PATRON_SALUDO.match(texto.strip()) and len(texto.split()) <= 4 and not historial:
        san_isidro, naranjal = PROYECTOS_APROBADOS_CHAT[0], PROYECTOS_APROBADOS_CHAT[1]
        return ChatLotesResponse(
            respuesta=(
                f"¡Hola! Te ayudo con los lotes de Araca en La Joya. Tenemos {san_isidro['nombre']}, "
                f"desde S/ {san_isidro['precio_desde']:,}, y {naranjal['nombre']}, frente a la campiña, "
                f"desde S/ {naranjal['precio_desde']:,}. ¿Buscas para vivir o para invertir?"
            ),
            clasificacion="tibio", redirigir_asesor=False,
            motivo="Saludo inicial.", senal_detectada=None,
        )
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
            " No tengo datos que confirmen cercanía a playas ni tiempos de viaje."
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

    if re.search(r"\b(preocupa\w*|miedo|temo|endeud\w*|deuda\w*|no me alcanza)", texto) \
            and re.search(r"\b(presupuesto|dinero|deuda|endeud\w*|precio|pago|cuota|financia\w*|comprar|lote)", texto_completo):
        return ChatLotesResponse(
            respuesta=(
                "Entiendo que quieras cuidar tus finanzas. Para comparar sin empujarte a una compra que no te convenga, "
                "¿qué presupuesto total te resultaría cómodo? El precio publicado es referencial y un asesor debe "
                "confirmar el costo y las condiciones del lote específico."
            ),
            clasificacion="tibio",
            redirigir_asesor=False,
            motivo="Se reconoció una preocupación financiera y se orientó la consulta al presupuesto de compra.",
            senal_detectada=None,
        )

    proyecto_no_aprobado = _proyecto_no_aprobado_mencionado(texto)
    if proyecto_no_aprobado:
        return ChatLotesResponse(
            respuesta=(
                f"{proyecto_no_aprobado['nombre']} no está entre los proyectos que Araca vende hoy, así que "
                "no puedo darte precios ni disponibilidad. Lo que sí tenemos en La Joya es Residencial "
                "San Isidro y El Naranjal. ¿Te cuento de alguno?"
            ),
            clasificacion="tibio", redirigir_asesor=False,
            motivo="El proyecto consultado no se comercializa actualmente.",
            senal_detectada=None,
        )

    quiere_pagos = bool(re.search(
        r"\b(pago|pagos|pagar|financia\w*|cuota|cuotas|inicial|contado|cr[eé]dito|mensualidad\w*|al mes|mensual)\b",
        texto_completo,
    ))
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
                "No tengo datos que confirmen cercanía a playas, así que prefiero no prometértelo. "
                "Nuestros lotes están en La Joya; El Naranjal queda frente a la campiña. "
                "¿Te serviría un entorno de campo o buscas sí o sí costa?"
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
                    "cerca de una playa? No tengo distancias de viaje ni datos de playas."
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
                    f"Con ese presupuesto no encuentro un proyecto que entre completo: el lote más económico "
                    f"hoy cuesta S/ {minimo:,}. Lo que sí puedes hacer es separarlo con una inicial y pagar "
                    "el saldo en 12 o 24 cuotas sin intereses. ¿Te calculo cuánto saldría al mes?"
                ) if minimo is not None else "No encuentro proyectos que coincidan con ese presupuesto."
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
                    respuesta="No tengo una opción que cumpla todos esos requisitos a la vez. ¿Cuál podrías flexibilizar?",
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
                    f"desde S/ {seleccionado['precio_desde']:,}."
                )
                if busca_playa:
                    respuesta += " No tengo datos que confirmen cercanía a playas ni tiempos de viaje."
                respuesta += f"\n\n{_cuotas_referenciales(seleccionado)}\n\nFormas de pago:\n{_resumen_pagos()}"
                return ChatLotesResponse(
                    respuesta=respuesta, clasificacion="tibio", redirigir_asesor=False,
                    motivo="Se mantuvo el contexto del cliente y se respondieron las modalidades de pago con datos aprobados.",
                    senal_detectada=None,
                )
            respuesta = f"{seleccionado['nombre']} podría encajar: {_detalle_proyecto(seleccionado)}"
            if presupuesto is not None:
                respuesta += " El precio exacto depende del lote; un asesor te confirma cuáles entran en tu presupuesto."
            if busca_playa:
                respuesta += (
                    " No tengo datos que confirmen cercanía a playas ni tiempos de viaje; "
                    "lo que sí sé es que está frente a la campiña."
                )
            return ChatLotesResponse(
                respuesta=respuesta, clasificacion="tibio", redirigir_asesor=False,
                motivo="Recomendación personalizada usando preferencias del hilo y datos aprobados.",
                senal_detectada=None,
            )

    if re.search(r"\b(visita|visitar|horario|oficina|direcci[oó]n|contacto|tel[eé]fono|whatsapp)\b", texto):
        respuesta = (
            f"Puedes coordinar una visita con {EMPRESA['nombre_comercial']} en {EMPRESA['direccion']}. "
            f"El horario informado es {EMPRESA['horario_visitas']}. "
            f"Puedes llamar al {EMPRESA['telefono']}, escribir al WhatsApp {EMPRESA['whatsapp']} "
            f"o al correo {EMPRESA['email']}. Un asesor te confirma la hora."
        )
        return ChatLotesResponse(
            respuesta=respuesta,
            clasificacion="caliente" if re.search(r"\b(agendar|quiero ir|reservar visita)\b", texto) else "tibio",
            redirigir_asesor=bool(re.search(r"\b(agendar|quiero ir|reservar visita)\b", texto)),
            motivo="Se consultaron datos de contacto y horario de la inmobiliaria.",
            senal_detectada=None,
        )

    if quiere_pagos:
        respuesta = f"Estas son las formas de pago:\n{_resumen_pagos()}"
        if proyecto:
            respuesta += f"\n\n{_cuotas_referenciales(proyecto)}"
        else:
            respuesta += "\n\n¿Para qué proyecto quieres que te calcule la cuota: Residencial San Isidro o El Naranjal?"
        return ChatLotesResponse(
            respuesta=respuesta, clasificacion="tibio", redirigir_asesor=False,
            motivo="Se respondieron las modalidades de pago registradas y se conservó el contexto del proyecto.",
            senal_detectada=None,
        )

    if proyecto:
        p = proyecto
        detalle = (
            f"– Ubicación: {p['ubicacion']}.\n"
            f"– Precio desde: S/ {p['precio_desde']:,}.\n"
            f"– Tamaños: de {p['lote_min_m2']} a {p['lote_max_m2']} m².\n"
            f"– Disponibles: {p['unidades_disponibles']} lotes ({p['estado'].lower()})."
        )
        if re.search(r"\b(detalle|detalles|completo|completa|informaci[oó]n|compar|diferencia|caracter[ií]stica)\b", texto):
            detalle += f"\n{p['descripcion']}"
        detalle += "\n¿Quieres que te calcule la cuota o prefieres coordinar una visita?"
        return ChatLotesResponse(
            respuesta=f"{p['nombre']}\n{detalle}",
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
            f"– {p['nombre']}: desde S/ {p['precio_desde']:,}, de {p['lote_min_m2']} a "
            f"{p['lote_max_m2']} m², {p['unidades_disponibles']} lotes disponibles."
            for p in candidatos
        )
        return ChatLotesResponse(
            respuesta=f"Te dejo la comparación:\n{comparativa}\n¿Qué te importa más: precio o tamaño?",
            clasificacion="tibio", redirigir_asesor=False,
            motivo="Comparación calculada con precio, metraje y disponibilidad registrados.", senal_detectada=None,
        )

    if re.search(r"\b(document|contrato|t[ií]tulo|legal|sunarp|servicios|colegio|colegios|seguridad|distancia)\b", texto):
        return ChatLotesResponse(
            respuesta=(
                "Ese punto prefiero que te lo confirme un asesor, porque no tengo el dato exacto y no quiero "
                "darte información equivocada sobre documentos, servicios o distancias. "
                f"Puedes escribir al WhatsApp {EMPRESA['whatsapp']}. ¿Qué proyecto estás revisando?"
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
                puntos += proyecto["lote_max_m2"] // 150
            if busca_vivienda and "familiar" in proyecto["perfil_comercial"].lower():
                puntos += 3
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
                "Solo puedo ayudarte con los lotes de Araca: proyectos, ubicaciones, precios, pagos y visitas. "
                "¿Qué proyecto quieres consultar?"
            ),
            clasificacion="frio", redirigir_asesor=False,
            motivo="La consulta está fuera del ámbito de información inmobiliaria aprobado.", senal_detectada=None,
        )

    if re.search(r"\b(precio|precios|cuanto|cuesta|vale|costo)\b", texto):
        lista = "\n".join(
            f"– {p['nombre']}: desde S/ {p['precio_desde']:,} ({p['lote_min_m2']} a {p['lote_max_m2']} m²)."
            for p in PROYECTOS_APROBADOS_CHAT
        )
        return ChatLotesResponse(
            respuesta=f"Estos son los precios de hoy:\n{lista}\n¿Te calculo la cuota mensual de alguno?",
            clasificacion="tibio", redirigir_asesor=False,
            motivo="Consulta general de precios.", senal_detectada=None,
        )

    nombres = " y ".join(p["nombre"] for p in PROYECTOS_APROBADOS_CHAT)
    return ChatLotesResponse(
        respuesta=(
            f"Te puedo contar de {nombres}: ubicación, precios, tamaños, disponibilidad y formas de pago. "
            "¿Buscas para vivir, para invertir o quieres compararlos?"
        ),
        clasificacion="tibio", redirigir_asesor=False, motivo="Consulta general sobre proyectos.", senal_detectada=None,
    )


@router.post("/chat-lotes", response_model=ChatLotesResponse)
async def chat_lotes(payload: ChatLotesRequest) -> ChatLotesResponse:
    await sincronizar_catalogo()
    mensaje = payload.mensaje.strip()
    patron_determinista = _detectar_patron_caliente(mensaje)
    if _consulta_fuera_de_alcance(mensaje, payload.historial):
        return _respuesta_fuera_de_alcance()
    if re.search(r"\b(playa|playas|costa|mar)\b", _normalizar(mensaje)):
        # La base aprobada no contiene distancias ni referencias a playas.
        # Resolver estos casos con reglas evita que el modelo convierta una
        # preferencia del cliente en una característica no verificada.
        return _respuesta_reglas(mensaje, payload.historial)

    if not xai_habilitado():
        respuesta = _respuesta_reglas(mensaje, payload.historial)
        if patron_determinista:
            respuesta.senal_detectada = patron_determinista
        return respuesta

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
