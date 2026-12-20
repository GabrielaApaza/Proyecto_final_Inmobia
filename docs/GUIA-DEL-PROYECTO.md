# Guía de estudio del proyecto InmobIA

Esta guía sirve para orientarte por el código, entender qué hace cada capa y saber
dónde cambiar una pantalla, una respuesta del chatbot o una integración. Los enlaces
son relativos a esta guía y abren los archivos del proyecto.

## 1. Mapa general

El proyecto está dividido en tres aplicaciones que se comunican por HTTP:

| Carpeta | Lenguaje y framework | Responsabilidad |
|---|---|---|
| [`../inmobiai-frontend/`](../inmobiai-frontend/) | TypeScript, React, Vite, Tailwind CSS | Pantallas del CRM, navegación, formularios y los dos asistentes del navegador. |
| [`../inmobiai-backend/`](../inmobiai-backend/) | Java 21, Spring Boot 3.3, Spring Web, Spring Security, JPA | API del CRM, autenticación, persistencia y webhooks/envío de WhatsApp. |
| [`../inmobiai-ai-service/`](../inmobiai-ai-service/) | Python, FastAPI, Pydantic, HTTPX | Chat de lotes, reglas de conversación, scoring, recomendación y conexión opcional a Grok. |
| [`../docker-compose.yml`](../docker-compose.yml) | YAML / Docker Compose | Configura PostgreSQL, el microservicio de IA, el backend Java y el frontend. |
| [`../.env.example`](../.env.example) | Variables de entorno | Ejemplo de configuración local; no contiene credenciales reales. |

Flujo simplificado:

```text
Chrome
  ├─ React/TypeScript (5173)
  │    ├─ chat escrito ───────────────┐
  │    └─ asistente de voz/texto ─────┤
  │                                   v
  ├─ Spring Boot (8080)          FastAPI (8000) ── opcional ──> xAI/Grok
  │    ├─ login/CRM                   └─ datos permitidos del chat
  │    └─ WhatsApp
  v
PostgreSQL (5432)
```

La interfaz y la IA no necesitan que el navegador se conecte directamente a xAI.
La clave de xAI, si se configura, se queda en el proceso Python del servicio de IA.

## 2. Cómo recorrer el frontend

El punto de entrada es [`../inmobiai-frontend/src/main.tsx`](../inmobiai-frontend/src/main.tsx):
monta React, carga los estilos y presenta [`../inmobiai-frontend/src/App.tsx`](../inmobiai-frontend/src/App.tsx).
`App.tsx` declara las rutas y los proveedores de sesión, estado y tema.

| Carpeta/archivo | Qué contiene | Cuándo editarlo |
|---|---|---|
| [`../inmobiai-frontend/src/pages/`](../inmobiai-frontend/src/pages/) | Una página por área: Dashboard, Clientes, Proyectos, Conversaciones, Recomendador, Estadísticas y más. | Para cambiar el contenido o comportamiento de una página. |
| [`../inmobiai-frontend/src/components/Layout.tsx`](../inmobiai-frontend/src/components/Layout.tsx) | Marco compartido: menú, encabezado, acceso a chat y navegación lateral. | Para agregar o renombrar un elemento del menú. |
| [`../inmobiai-frontend/src/components/ui.tsx`](../inmobiai-frontend/src/components/ui.tsx) | Componentes visuales compartidos, como paneles. | Para cambiar un patrón visual reutilizado. |
| [`../inmobiai-frontend/src/lib/catalogo.ts`](../inmobiai-frontend/src/lib/catalogo.ts) | Datos de contacto, formas de pago y catálogo de proyectos (se actualiza desde el backend). | Para cambiar el teléfono, la dirección o las formas de pago. |
| [`../inmobiai-frontend/src/lib/hooks/useApi.ts`](../inmobiai-frontend/src/lib/hooks/useApi.ts) | Consultas autenticadas al backend con caché (React Query). | Para conectar una pantalla nueva a la API. |
| [`../inmobiai-frontend/src/lib/state/AppStateContext.tsx`](../inmobiai-frontend/src/lib/state/AppStateContext.tsx) | Estado en memoria compartido para prospectos/visitas de la interfaz. | Para cambiar cómo se comparte estado entre páginas. |
| [`../inmobiai-frontend/src/lib/auth/AuthContext.tsx`](../inmobiai-frontend/src/lib/auth/AuthContext.tsx) | Estado y operaciones de sesión del usuario. | Para revisar el inicio/cierre de sesión del frontend. |
| [`../inmobiai-frontend/src/lib/theme/ThemeContext.tsx`](../inmobiai-frontend/src/lib/theme/ThemeContext.tsx) y [`../inmobiai-frontend/src/index.css`](../inmobiai-frontend/src/index.css) | Tema y tokens/estilos globales. | Para cambiar colores o estilos globales. |
| [`../inmobiai-frontend/src/lib/hooks/`](../inmobiai-frontend/src/lib/hooks/) | Lógica reutilizable de chat y APIs del navegador. | Para modificar una integración utilizada por varios componentes. |

### Rutas principales del frontend

Las rutas se declaran en `App.tsx`:

- `/` — Dashboard.
- `/clientes` y `/clientes/:id` — lista y detalle de cliente.
- `/proyectos`, `/recomendador`, `/conversaciones`, `/oportunidades`.
- `/simulador-cuotas`, `/ia`, `/gerente`.
- `/asesor-virtual` — página completa para texto y voz.
- `/mi-portal` — portal de cliente protegido.
- `/login` — inicio de sesión.

El botón flotante del asistente se monta en `Layout.tsx`; el enlace permanente a
la página completa está dentro de “Más herramientas”.

## 3. Los dos chatbots: qué hace cada uno

Los dos asistentes comparten el endpoint de IA y la base de conocimiento aprobada,
pero su interfaz y su lógica de interacción son diferentes.

### A. Chat escrito de lotes (panel lateral)

**Interfaz:** [`../inmobiai-frontend/src/components/assistant/LotesChatSidebar.tsx`](../inmobiai-frontend/src/components/assistant/LotesChatSidebar.tsx).

**Secuencia de una consulta:**

1. La persona escribe una pregunta, usa una sugerencia o pulsa enviar.
2. `LotesChatSidebar.tsx` llama a `enviarMensaje` del hook.
3. [`../inmobiai-frontend/src/lib/hooks/useChatLotes.ts`](../inmobiai-frontend/src/lib/hooks/useChatLotes.ts)
   agrega el mensaje, prepara el historial breve y hace `POST /api/v1/chat-lotes`.
4. [`../inmobiai-frontend/src/lib/assistant/aiService.ts`](../inmobiai-frontend/src/lib/assistant/aiService.ts)
   decide la dirección del servicio: respeta `VITE_AI_SERVICE_URL` si existe; si no,
   usa el mismo host de la página en el puerto `8000`.
5. FastAPI procesa la solicitud en `chat_lotes.py` y devuelve texto, clasificación
   del interés y si recomienda derivar a un asesor.
6. El hook muestra la respuesta y el panel presenta el estado, el historial y las
   sugerencias.

El panel no inicia una llamada telefónica ni envía mensajes de WhatsApp por sí solo.
Cuando la persona envía el formulario de seguimiento y acepta el uso de sus datos, el
backend registra el cliente, el consentimiento y el historial como una conversación
`CHAT_IA` en el CRM. Esto requiere que el backend esté disponible; no genera una
notificación externa automática. Si no hay asesor asignado, la interfaz permite continuar
por WhatsApp con el contexto de la consulta.

### B. Asistente virtual de voz y texto

**Página completa:** [`../inmobiai-frontend/src/pages/AsesorVirtual.tsx`](../inmobiai-frontend/src/pages/AsesorVirtual.tsx).

**Widget flotante:** [`../inmobiai-frontend/src/components/assistant/FloatingAssistant.tsx`](../inmobiai-frontend/src/components/assistant/FloatingAssistant.tsx).

**Panel compartido:** [`../inmobiai-frontend/src/components/assistant/VoiceAssistantPanel.tsx`](../inmobiai-frontend/src/components/assistant/VoiceAssistantPanel.tsx).

El panel procesa cada intervención de esta manera:

1. `voiceEngine.ts` comprueba si el mensaje inicia o continúa una acción local,
   por ejemplo pedir proyecto, nombre, teléfono y día para una visita.
2. Para preguntas informativas, el panel envía el mensaje y el historial al mismo
   `POST /api/v1/chat-lotes` que utiliza el chat escrito.
3. Si la persona propone una visita, el flujo local recoge el proyecto, nombre, teléfono
   y día preferido. El día queda pendiente de confirmación y no se considera una visita
   agendada.
4. La respuesta se muestra como texto. Si la voz está habilitada, `useSpeechSynthesis.ts`
   le pide al navegador leerla.
5. Al iniciar voz, `useSpeechRecognition.ts` usa Web Speech API para transcribir
   lo que se dice y envía el texto al panel.
6. Al enviar el formulario de seguimiento con consentimiento, se registra el historial
   completo en el CRM para que el equipo pueda continuar la atención.

Archivos de apoyo:

- [`../inmobiai-frontend/src/lib/assistant/voiceEngine.ts`](../inmobiai-frontend/src/lib/assistant/voiceEngine.ts):
  intenciones, respuestas locales y captura de datos para solicitar seguimiento de una visita.
- [`../inmobiai-frontend/src/lib/hooks/useSpeechRecognition.ts`](../inmobiai-frontend/src/lib/hooks/useSpeechRecognition.ts):
  escucha/transcripción mediante el navegador. El navegador puede requerir permiso
  de micrófono y soporte de Web Speech API.
- [`../inmobiai-frontend/src/lib/hooks/useSpeechSynthesis.ts`](../inmobiai-frontend/src/lib/hooks/useSpeechSynthesis.ts):
  lectura de la respuesta en voz alta.

**Límite importante:** “llamada” aquí describe una conversación de voz en la página
del navegador. No crea una llamada telefónica celular/VoIP ni enlaza automáticamente
con el WhatsApp del asesor. Para una llamada telefónica real se necesita una integración
de telefonía adicional.

## 4. Dónde se edita el conocimiento y las respuestas

### Datos comerciales autorizados

Editar [`../inmobiai-ai-service/app/data/conocimiento_lotes.py`](../inmobiai-ai-service/app/data/conocimiento_lotes.py):

- `EMPRESA`: datos de contacto y horario.
- `PROYECTOS`: registros de proyectos disponibles en el módulo de IA.
- `PROYECTOS_APROBADOS_CHAT`: lista de proyectos que el chat está autorizado a presentar.
- `PLANES_PAGO`: modalidades y descripciones de pago.
- `construir_contexto_texto()`: texto de contexto que se pasa al modelo externo.

Antes de cambiar precio, disponibilidad, proyecto o forma de pago, el equipo comercial
debe confirmar el dato. El chat no se reentrena con conversaciones de clientes; su
conocimiento se cambia explícitamente en esta fuente.

El frontend toma el catálogo de [`../inmobiai-frontend/src/lib/catalogo.ts`](../inmobiai-frontend/src/lib/catalogo.ts),
que se actualiza con `GET /api/v1/public/proyectos`; el servicio de chat hace lo mismo
cada 5 minutos. Las descripciones y perfiles comerciales siguen escritos a mano en
`conocimiento_lotes.py` y en [`../inmobiai-frontend/src/lib/assistant/voiceEngine.ts`](../inmobiai-frontend/src/lib/assistant/voiceEngine.ts).
Si se necesita una sola fuente dinámica para toda la aplicación, falta implementar esa
integración de catálogo; editar una copia no actualiza las otras.

### Prompt, reglas y respuestas

Editar [`../inmobiai-ai-service/app/routers/chat_lotes.py`](../inmobiai-ai-service/app/routers/chat_lotes.py):

- `SYSTEM_PROMPT_TEMPLATE`: instrucciones para Grok, límites temáticos y formato deseado.
- `_detectar_patron_caliente()` y `_detectar_patron_frio()`: reglas de clasificación.
- `_respuesta_reglas()`: respuestas deterministas/fallback que no dependen de xAI.
- `chat_lotes()`: endpoint HTTP, llamada opcional al modelo, validación de resultado y fallback.

La conexión a xAI está en [`../inmobiai-ai-service/app/services/xai_client.py`](../inmobiai-ai-service/app/services/xai_client.py).
Este módulo lee `XAI_API_KEY` y `XAI_MODEL` en el servidor Python. Si falta la clave o Grok
falla, el endpoint usa `_respuesta_reglas`; por ello puede seguir contestando datos
conocidos, pero no es una conversación generativa completa.

La petición/respuesta se valida con `ChatLotesRequest`, `MensajeHistorial` y
`ChatLotesResponse` en [`../inmobiai-ai-service/app/models/schemas.py`](../inmobiai-ai-service/app/models/schemas.py).

## 5. Backend Java, base de datos y WhatsApp

El backend está en `inmobiai-backend/src/main/java/pe/inmobiai/`:

| Paquete | Responsabilidad |
|---|---|
| `controller/` | Endpoints HTTP: login, clientes y WhatsApp. |
| `service/` | Operaciones de negocio e integración con el servicio de IA/WhatsApp. |
| `model/` | Entidades persistidas, como Usuario, Cliente, Proyecto y Conversacion. |
| `repository/` | Consultas JPA a la base de datos. |
| `config/` | Seguridad, JWT, filtros e inicialización de catálogo. |
| `dto/` | Objetos de datos de entrada/salida de la API. |

Archivos para ubicar:

- [`../inmobiai-backend/src/main/java/pe/inmobiai/controller/AuthController.java`](../inmobiai-backend/src/main/java/pe/inmobiai/controller/AuthController.java):
  registro e inicio de sesión.
- `config/JwtService.java`, `config/JwtAuthFilter.java` y `config/SecurityConfig.java`:
  emisión/validación del token y reglas de acceso.
- [`../inmobiai-backend/src/main/java/pe/inmobiai/controller/ClienteController.java`](../inmobiai-backend/src/main/java/pe/inmobiai/controller/ClienteController.java):
  API de clientes.
- [`../inmobiai-backend/src/main/java/pe/inmobiai/controller/WhatsAppController.java`](../inmobiai-backend/src/main/java/pe/inmobiai/controller/WhatsAppController.java)
  y [`../inmobiai-backend/src/main/java/pe/inmobiai/service/WhatsAppService.java`](../inmobiai-backend/src/main/java/pe/inmobiai/service/WhatsAppService.java):
  webhooks entrantes, asociación a cliente/conversación y envío por Meta/Twilio.
- [`../inmobiai-backend/src/main/java/pe/inmobiai/service/IAClientService.java`](../inmobiai-backend/src/main/java/pe/inmobiai/service/IAClientService.java):
  comunicación Java → servicio de IA para las funciones integradas al backend.

Las migraciones PostgreSQL/Flyway están en
[`../inmobiai-backend/src/main/resources/db/migration/`](../inmobiai-backend/src/main/resources/db/migration/):
`V1`, `V2`, `V3` y `V4` describen cambios de esquema versionados. No edites una migración
ya aplicada en un entorno compartido; agrega una nueva migración `V5__...sql`.

Configuración Java:

- [`../inmobiai-backend/src/main/resources/application.yml`](../inmobiai-backend/src/main/resources/application.yml):
  configuración base y variables de entorno.
- [`../inmobiai-backend/src/main/resources/application-local.yml`](../inmobiai-backend/src/main/resources/application-local.yml):
  perfil local: PostgreSQL en `localhost` con las variables `DB_*` y carga de datos iniciales.
- `inmobiai-backend/pom.xml`: Java 21, Spring Boot 3.3.4 y dependencias Maven.

**WhatsApp real requiere configuración del proveedor:** token, identificador del número,
URL pública HTTPS para el webhook y validación de Meta; alternativamente, SID/token y
número habilitado de Twilio. Tener los endpoints en el código no significa que el número
ya esté conectado.

## 6. Servicio Python de IA

En [`../inmobiai-ai-service/app/`](../inmobiai-ai-service/app/):

- `main.py`: crea FastAPI, configura CORS y registra los routers.
- `routers/chat_lotes.py`: chatbot orientado a proyectos y leads.
- `routers/lead_scoring.py`: score comercial.
- `routers/recomendador.py`: recomendación.
- `routers/conversaciones.py`: análisis de conversación.
- `routers/copiloto.py`: endpoints del copiloto comercial.
- `models/schemas.py`: contratos de entrada/salida Pydantic.
- `data/conocimiento_lotes.py`: información comercial consumida por el chat.
- `services/xai_client.py`: cliente externo xAI/Grok.
- `requirements.txt`: dependencias Python del servicio.

Endpoints relevantes:

| Método | Ruta | Uso |
|---|---|---|
| GET | `/health` | Comprueba que FastAPI está vivo. |
| POST | `/api/v1/chat-lotes` | Conversación de ambos asistentes. |
| POST | `/api/v1/score-cliente` | Scoring de prospecto. |
| POST | `/api/v1/recomendar-propiedades` | Recomendaciones. |
| POST | `/api/v1/analizar-conversacion` | Análisis de conversación. |
| POST | `/api/v1/copiloto` | Copiloto de asesor. |

La documentación interactiva de FastAPI queda en `http://localhost:8000/docs` mientras
el servicio esté levantado.

## 7. Lenguajes, framework y herramientas

- **TypeScript**: lógica de interfaz tipada; **React**: componentes y estado de UI.
- **Vite**: servidor de desarrollo y compilación del frontend.
- **Tailwind CSS**: utilidades de estilos; **Lucide React**: iconos.
- **Java 21 + Spring Boot 3.3**: API REST, seguridad y persistencia JPA.
- **Python + FastAPI + Pydantic**: API de IA y validación de contratos.
- **xAI/Grok (opcional)**: generación de respuestas cuando hay una clave válida.
- **PostgreSQL 16**: base de datos en Compose y en el perfil local del backend.
- **Flyway**: migraciones de esquema SQL.
- **Docker Compose**: ejecución conjunta de los servicios.

Manifiestos a consultar:

- [`../inmobiai-frontend/package.json`](../inmobiai-frontend/package.json)
- [`../inmobiai-backend/pom.xml`](../inmobiai-backend/pom.xml)
- [`../inmobiai-ai-service/requirements.txt`](../inmobiai-ai-service/requirements.txt)

## 8. Configurar y ejecutar en Windows

Abre PowerShell en la carpeta raíz `inmobiai`.

### Frontend

```powershell
Set-Location .\inmobiai-frontend
npm install
npm run dev -- --host 0.0.0.0
```

Abre `http://localhost:5173`. Para compilar y comprobar TypeScript:

```powershell
npm run build
npm run lint
```

### Servicio IA

```powershell
Set-Location ..\inmobiai-ai-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Prueba `http://localhost:8000/health`. Para correr las pruebas de chatbot:

```powershell
python -m unittest discover -s tests -v
```

### Backend Java

Requiere JDK 21, Maven y PostgreSQL con una base `inmobiai`. Para iniciar con el perfil local:

```powershell
Set-Location ..\inmobiai-backend
$env:DB_PASSWORD = "<contraseña del usuario inmobiai>"
$env:SEED_STAFF_PASSWORD = "<contraseña de 12+ caracteres para el equipo>"
mvn spring-boot:run "-Dspring-boot.run.profiles=local"
```

Flyway crea las tablas y, con el perfil `local`, se cargan los datos iniciales si la
cartera está vacía. `DB_HOST`, `DB_PORT`, `DB_NAME` y `DB_USER` tienen valores por
defecto (`localhost`, `5432`, `inmobiai`, `inmobiai`).

### Todos los servicios mediante Docker Compose

En la raíz:

```powershell
docker compose up --build
```

Luego revisa la salud de cada servicio. Compose usa nombres internos (`ai-service`,
`db`) entre contenedores y puertos publicados para acceder desde el equipo.

## 9. Variables importantes y secretos

Las variables de muestra están en [`.env.example`](../.env.example). Copiar ese archivo
a `.env` crea una configuración local; el `.env` real no debe enviarse al repositorio.

- `XAI_API_KEY`: clave privada del servicio Python. Sin ella, el chat usa reglas locales.
- `XAI_MODEL`: modelo de xAI elegido.
- `VITE_AI_SERVICE_URL`: dirección de IA que el navegador puede alcanzar. Si se deja
  vacía, el frontend usa el host actual con puerto `8000`.
- `VITE_BACKEND_URL`: dirección del backend para el frontend.
- `WHATSAPP_META_*` y `TWILIO_*`: datos privados/configuración del proveedor WhatsApp.
- `DB_*`: conexión Java con PostgreSQL.

No escribas claves en TypeScript, Java, Python, capturas ni mensajes. Si una clave se
expone, revócala y genera otra.

## 10. Cómo depurar una pregunta que no responde

1. En el navegador, confirma que la página carga desde el host esperado: `localhost`
   o la IP actual del equipo.
2. Comprueba `http://localhost:8000/health` desde el mismo equipo.
3. Abre `http://localhost:8000/docs` y prueba `POST /api/v1/chat-lotes`.
4. Si el endpoint funciona pero la pantalla no, revisa `aiService.ts`, la consola del
   navegador y los errores de red/CORS.
5. Si el endpoint devuelve respuesta básica pero no generativa, confirma `XAI_API_KEY`
   en el proceso Python y reinícialo después de cambiar variables.
6. Para el asistente de voz, primero prueba por texto en `/asesor-virtual`; después
   revisa permiso de micrófono y soporte de Web Speech API en Chrome.
7. Para probar WhatsApp, comprueba por separado credenciales, número, HTTPS público
   y configuración del webhook del proveedor.

## 11. Qué es real y qué depende de configuración

- El endpoint de IA tiene un fallback local; no requiere Grok para responder sobre
  datos conocidos, pero Grok sí requiere `XAI_API_KEY`.
- El asistente de voz del navegador no es telefonía real.
- Los prospectos y visitas que crea el asistente de voz se guardan solo en la sesión
  del navegador hasta que el asesor envía la solicitud de seguimiento.
- WhatsApp requiere credenciales de Meta/Twilio y webhook HTTPS público.
- La dirección `localhost` solo funciona desde el mismo equipo. Para otros equipos,
  usa la IP vigente de la red y permite el puerto correspondiente; una IP privada
  no publica el sistema en Internet.

## 12. Ruta sugerida para aprender el código

1. Empieza por `App.tsx` y `Layout.tsx` para comprender rutas y navegación.
2. Lee una página sencilla, como `Dashboard.tsx`, y sigue sus imports.
3. Sigue el chat escrito: `LotesChatSidebar.tsx` → `useChatLotes.ts` → `aiService.ts`.
4. Sigue la API: `app/main.py` → `routers/chat_lotes.py` → `data/conocimiento_lotes.py`.
5. Sigue el asistente de voz: `VoiceAssistantPanel.tsx` → `voiceEngine.ts` y los hooks
   de reconocimiento/síntesis.
6. Revisa `schemas.py` para entender qué datos cruzan el navegador y FastAPI.
7. Finalmente mira Java: `controller/` → `service/` → `repository/` → `model/`.
8. Revisa las migraciones Flyway para enlazar entidades Java y tablas SQL.

La regla práctica para editar es: **interfaz en React; comportamiento del diálogo en
el hook/engine; hechos comerciales aprobados en la base de conocimiento; endpoints y
reglas de respuesta en FastAPI; persistencia, login y WhatsApp en Spring Boot**.
