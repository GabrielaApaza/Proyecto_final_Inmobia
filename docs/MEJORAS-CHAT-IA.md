# Mejoras de esta iteración — Chat de IA de lotes, detección de intención de compra y rediseño del asistente de voz

Este documento explica **qué se construyó, por qué, y cómo está organizado**, con nivel de
detalle suficiente para usarse como anexo técnico (por ejemplo, en la sustentación de un
proyecto de tesis).

## 1. Objetivo

Araca Inmobiliaria pidió tres cosas concretas:

1. Un **segundo asistente de IA**, distinto del asesor de voz, anclado a la **barra lateral
   izquierda**, entrenado **solo** con información de lotes/proyectos — no un chatbot genérico.
2. Que ese chat **detecte automáticamente** si quien escribe es un cliente con intención real
   de compra ("caliente") o solo está averiguando ("frío"), y que en el primer caso lo
   redirija a un asesor humano, para que el equipo comercial no pierda tiempo con curiosos.
3. Un **rediseño visual** del botón/panel flotante del asesor de voz — con una ejecución más
   elegante y pulida, tomando como referencia (no como copia) el patrón de "botón flotante +
   panel de chat" de otro proyecto de la inmobiliaria.

Y, transversalmente: usar una API de LLM (Grok, de xAI) para potenciar ambos chats, **sin**
exponer la API key en el frontend.

## 2. Por qué la API key no puede vivir en el navegador

Cualquier código que corre en el navegador (incluido un bundle de React/Vite ya compilado)
es visible para quien abra las herramientas de desarrollador. Si una API key viaja en ese
código, cualquier visitante puede copiarla y usarla a costa de la cuenta del dueño del
proyecto — es la causa más común de facturas sorpresa y keys revocadas por el proveedor.

Por eso, en esta implementación:

- La key vive **solo** en el servidor (`inmobiai-ai-service`, FastAPI), leída desde la
  variable de entorno `XAI_API_KEY` (ver `app/services/xai_client.py`).
- El frontend **nunca** llama a `api.x.ai` directamente. Llama a nuestro propio backend
  (`/api/v1/chat-lotes`), que es quien conversa con xAI.
- `.env` está en `.gitignore` en la raíz y en `inmobiai-frontend/`. Se entrega un
  `.env.example` sin ningún secreto real, como plantilla.

## 3. Arquitectura del chat de lotes

```
Usuario escribe en la barra lateral (LotesChatSidebar.tsx)
        │
        ▼
useChatLotes.ts  ──POST /api/v1/chat-lotes──▶  inmobiai-ai-service (FastAPI)
                                                       │
                                     app/routers/chat_lotes.py
                                                       │
                              ┌────────────────────────┴────────────────────────┐
                              │                                                   │
                 1. Detección determinista (regex)                 2. Prompt restringido al LLM
                    de frases de compra explícitas                    (solo puede usar el contexto de
                    → si matchea, clasificación = "caliente"           app/data/conocimiento_lotes.py)
                    SIEMPRE, sin depender del LLM                      → responde JSON: {respuesta,
                                                                         clasificacion, motivo}
                              └────────────────────────┬────────────────────────┘
                                                       ▼
                                     Se combinan ambas señales: si el regex
                                     detectó intención de compra, se fuerza
                                     "caliente" aunque el LLM diga otra cosa.
                                                       │
                                                       ▼
                                   Si no hay XAI_API_KEY configurada, o falla
                                   la llamada (red, parseo, etc.), se usa un
                                   motor de reglas local equivalente — el chat
                                   NUNCA se queda sin responder.
```

### 3.1 Por qué una doble capa (regex + LLM) y no solo el LLM

Un LLM puede fallar en detectar una intención de compra si la persona la formula de forma
poco común, o puede "distraerse" con el resto de la conversación. Para un caso de negocio
donde **perder un lead caliente cuesta dinero real**, no es aceptable depender 100% del
criterio del modelo. Por eso:

- Existe una lista de patrones (`PATRONES_CALIENTE` en `chat_lotes.py`) con las frases que
  el negocio consideró señales inequívocas: *"quiero una cita"*, *"quiero comprar/adquirir/
  apartar/separar/reservar"*, *"cómo separo/reservo"*, *"necesito hablar con un asesor"*,
  *"agendar visita"*, etc.
- Si el mensaje matchea alguno de esos patrones, la clasificación se **fuerza** a `"caliente"`
  y `redirigir_asesor = true`, sin importar lo que haya dicho el LLM. Esta capa es barata,
  instantánea, 100% determinista y fácil de auditar/extender por el propio equipo comercial
  (basta con agregar una línea a la lista).
- El LLM aporta el resto: clasificar a los clientes "tibios" (interés real pero sin pedir
  acción todavía) y responder de forma natural y variada, en vez de con textos guionados.

### 3.2 Restricción de dominio (que el chat "solo sepa de lotes")

El *system prompt* que se envía al modelo (`SYSTEM_PROMPT_TEMPLATE` en `chat_lotes.py`)
incluye **todo** el contexto permitido — proyectos, precios, formas de pago, datos de
contacto — generado desde `app/data/conocimiento_lotes.py`, y una instrucción explícita de:
no inventar información fuera de ese contexto, y redirigir amablemente cualquier pregunta
ajena a los lotes de Araca. Además se le pide responder en JSON estricto
(`response_format: {"type": "json_object"}`), para poder extraer de forma confiable el texto
de respuesta y la clasificación en un solo llamado.

> **Nota para producción:** hoy `conocimiento_lotes.py` es un archivo Python con los datos
> "congelados". El paso natural siguiente es que ese contexto se arme dinámicamente desde la
> misma base de datos que alimenta el CRM (Spring Boot), para que el chat nunca responda con
> precios o disponibilidad desactualizados. El punto de reemplazo está señalado en el
> docstring del archivo.

### 3.3 Resiliencia: el chat nunca se cae

Tres niveles de respaldo, de más a menos rico:

1. LLM (Grok) con contexto de lotes — respuesta natural + clasificación.
2. Si no hay `XAI_API_KEY`, o la llamada falla (red, timeout, JSON inválido): motor de reglas
   en Python (`_respuesta_reglas` en `chat_lotes.py`), que cubre los mismos casos con lógica
   simple sobre los mismos datos.
3. Si el propio backend no responde (por ejemplo, en desarrollo solo se levantó el frontend):
   `useChatLotes.ts` detecta algunas solicitudes explícitas de compra y ofrece vías de contacto.
   El registro en el CRM requiere que el backend esté disponible.

## 4. El asesor de voz: rediseño + mejora de funcionalidad

- **Rediseño (`FloatingAssistant.tsx`)**: se tomó del proyecto de referencia (Beit) el patrón
  general — botón circular abajo a la derecha que abre un panel de chat — pero se rehizo por
  completo la ejecución visual: degradé de marca (azul-noche → oro) en vez de un color
  genérico, anillo de pulso sutil en el botón cerrado, cabecera con blur/gradiente propio,
  animación de entrada (`fade + zoom + slide`) en vez de una aparición abrupta, y tipografía
  Fraunces/Inter consistente con el resto de la plataforma. El objetivo era que se sintiera
  parte de la misma marca, no un widget de terceros pegado encima.
- **Funcionalidad (`VoiceAssistantPanel.tsx` + `voiceEngine.ts`)**: se conservó el motor de
  conversación local (`voiceEngine.ts`), que ya hace *slot-filling* real para agendar visitas
  (proyecto → nombre → teléfono → día preferido) — es rápido y no depende de red. La fecha es
  una preferencia pendiente de confirmación por el asesor. Lo que se agregó es
  que, cuando ese motor **no reconoce la pregunta** (rama de fallback), el panel consulta al
  mismo backend de IA del chat de lotes antes de mostrar un mensaje genérico, así el asesor de
  voz también se beneficia del LLM sin perder la velocidad y precisión del flujo guionado para
  las acciones críticas.
- **Seguimiento por asesor**: ambos chats permiten enviar voluntariamente nombre, celular,
  consentimiento y la conversación completa al CRM. La solicitud aparece en la bandeja del
  equipo como `CHAT_IA`; si no se asigna un asesor, se ofrece continuar por WhatsApp. El registro
  no envía una notificación externa ni confirma por sí solo una visita. El asistente de voz
  informa si faltan permisos o si no se detecta audio, permite reintentar/pausar el micrófono y
  conserva el acceso al chat escrito cuando el navegador no soporta reconocimiento de voz.
- **Recomendación basada en el caso completo**: durante la conversación se conservan hasta los
  últimos 24 mensajes para entender preferencias anteriores y conectarlas con presupuesto,
  metraje y modalidades de pago. Si alguien busca una escapada de campo, por ejemplo, el motor
  puede comparar el perfil confirmado de El Naranjal (frente a la campiña) y sus planes de pago;
  no afirma que tenga uso turístico ni cercanía a playas porque esos datos no están aprobados.
  Este aprendizaje es contextual a la conversación: no entrena ni modifica el modelo.

## 5. Archivos nuevos/modificados en esta iteración

**Backend (`inmobiai-ai-service`)**
- `app/data/conocimiento_lotes.py` — base de conocimiento (única fuente para el LLM).
- `app/services/xai_client.py` — cliente HTTP hacia xAI, key solo por variable de entorno.
- `app/routers/chat_lotes.py` — endpoint `/api/v1/chat-lotes`, detección determinista +
  clasificación por LLM + motor de reglas de respaldo.
- `app/models/schemas.py` — nuevos esquemas `ChatLotesRequest` / `ChatLotesResponse`.
- `app/main.py`, `requirements.txt` — registro del router y dependencia `httpx`.

**Frontend (`inmobiai-frontend`)**
- `src/lib/hooks/useChatLotes.ts` — hook que habla con el backend (nunca con xAI directo).
- `src/lib/assistant/contact.ts` — enlace seguro y centralizado al WhatsApp oficial de Araca.
- `src/components/assistant/AdvisorFollowUpForm.tsx` — captura consentimiento y registra
  solicitudes con la conversación completa.
- `src/components/assistant/LotesChatSidebar.tsx` — chat de lotes en la barra lateral.
- `src/components/assistant/FloatingAssistant.tsx` — rediseño del botón/panel flotante.
- `src/components/assistant/VoiceAssistantPanel.tsx` — header compacto sin duplicar, y
  consulta al backend de IA en el camino de fallback, enlace de contacto y estados de voz.
- `src/lib/hooks/useSpeechRecognition.ts` — mensajes de error accionables para permisos y audio.
- `src/lib/assistant/voiceEngine.ts` — campo `esFallback` en `TurnoResultado` y captura del
  día preferido como dato pendiente de confirmación por el asesor.
- `src/components/Layout.tsx` — botón de acceso al chat de lotes en la barra lateral.
- `src/index.css` — utilidades de animación de entrada reutilizables.
- `src/vite-env.d.ts` — tipado de `import.meta.env.VITE_AI_SERVICE_URL`.

**Backend (`inmobiai-backend`)**
- `controller/SeguimientoController.java`, `service/SeguimientoService.java` y
  `dto/SeguimientoDtos.java` — validan y guardan el lead, consentimiento e historial como
  conversación `CHAT_IA` en la bandeja del CRM.
- `service/WhatsAppService.java` — incluye las conversaciones `CHAT_IA` en la bandeja.

**Infraestructura**
- `.env.example`, `.gitignore` (raíz y frontend) — manejo seguro de la API key.
- `docker-compose.yml` — pasa `XAI_API_KEY`/`XAI_MODEL` al backend, y `VITE_AI_SERVICE_URL`
  como build-arg al frontend (Vite "hornea" sus variables en tiempo de build, no de arranque
  del contenedor, así que no puede pasarse como `environment:` en un contenedor nginx estático).
- `inmobiai-frontend/Dockerfile` — acepta `VITE_AI_SERVICE_URL` como `ARG`.
- `SEED_DATA=true` (en `.env`) carga los datos iniciales en una base local o vacía.

## 6. Cómo probarlo end-to-end

```bash
# 1) Backend de IA
cd inmobiai-ai-service
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
export XAI_API_KEY=tu_key_aqui   # opcional — sin esto, usa el motor de reglas
uvicorn app.main:app --reload --port 8000

# 2) Frontend
cd ../inmobiai-frontend
npm install
npm run dev
```

Abre `http://localhost:5173`, haz clic en **"Chat de lotes IA"** en la barra lateral, y
prueba, por ejemplo:

- `"cuánto cuesta un lote en El Naranjal"` → clasificación *tibio*.
- `"quiero una cita para adquirir el lote"` → clasificación *caliente*, aparece el botón de
  WhatsApp para contactar a un asesor de inmediato.
- `"solo estoy mirando"` → clasificación *frío*.

## 7. Próximos pasos sugeridos para seguir elevando el proyecto

1. **Rediseño visual del resto de páginas** (Dashboard, Clientes, Proyectos, etc.) con el
   mismo nivel de detalle que se aplicó al asistente de voz y al chat de lotes — esta
   iteración se enfocó en los dos chats de IA y el flotante por ser lo explícitamente pedido;
   el resto del dashboard ya tiene una base de diseño sólida (paleta "piedra sillar", tipografía
   Fraunces) pero puede pulirse página por página.
2. Conectar `conocimiento_lotes.py` a la base de datos real en vez de datos estáticos.
3. Persistir las conversaciones del chat de lotes (hoy viven solo en memoria del navegador)
   para que un asesor pueda revisar el historial completo de un lead antes de contactarlo.
4. Agregar autenticación al endpoint `/api/v1/chat-lotes` si se expone públicamente, y
   un límite de tasa (*rate limit*) para controlar costos de la API de xAI.
