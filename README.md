# InmobIA — Plataforma Inteligente de Gestión Comercial para Araca Inmobiliaria

> 📚 Guía para estudiar el código, entender la arquitectura y ubicar los dos chatbots:
> [`docs/GUIA-DEL-PROYECTO.md`](docs/GUIA-DEL-PROYECTO.md).

> 📄 Ver también [`docs/MEJORAS-CHAT-IA.md`](docs/MEJORAS-CHAT-IA.md) — memoria técnica detallada
> de esta iteración (rediseño del asistente de voz, nuevo chat de lotes con detección de
> cliente caliente/frío, e integración segura con un LLM), útil como anexo de sustentación.

## Modo gratuito por defecto; API externa opcional

El proyecto funciona sin claves externas: el chat de lotes usa su motor local de reglas y
la voz usa las funciones disponibles en el navegador. xAI/Grok es opcional y puede generar
cargos; la clave **nunca va en el código ni en el frontend**, solo en un archivo `.env`
local, que ya está en `.gitignore`.

```bash
cp .env.example .env
# XAI_ENABLED permanece en 0 para no llamar a un proveedor de pago.
# Para habilitar xAI explícitamente, define XAI_API_KEY y cambia XAI_ENABLED=1.
```

Para un despliegue con Docker Compose, completa como mínimo `DB_PASSWORD` y `JWT_SECRET`
con valores aleatorios y únicos; sin ellos el backend no arrancará. Para la primera cuenta
administradora configura también `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_NAME` y
`BOOTSTRAP_ADMIN_PASSWORD` (12 caracteres o más); elimina la contraseña bootstrap del
entorno después de crear la cuenta. `ARACA_ADVISOR_INVITE_CODE` habilita el alta individual
de asesores.

Para cargar los datos iniciales en PostgreSQL (los dos proyectos con sus lotes, el equipo
comercial y una cartera de 36 clientes con nombres ficticios, visitas, planes de pago,
documentos y conversaciones) define `SEED_DATA=true` y `SEED_STAFF_PASSWORD` (12+ caracteres).
Con `SEED_CLIENT_PASSWORD` se crea además una cuenta de cliente vinculada al portal
(`lucia.paredes@example.com`). La cartera solo se carga si la tabla de clientes está vacía;
vuelve a `SEED_DATA=false` cuando empieces a registrar clientes reales.

Sin claves, o con `XAI_ENABLED=0`, el chat funciona con el motor local de reglas y la voz del
navegador; la detección de intención de compra sigue activa sin llamadas externas. El estado
se puede comprobar en `/health` (`ai_mode: reglas_locales`).

> 🔒 Si alguna vez pegaste una API key en un chat, un repositorio público o cualquier lugar
> fuera de tu `.env`, considérala comprometida y **revócala** desde el panel del proveedor
> antes de generar una nueva.

Plataforma comercial con IA hecha a la medida de **Araca Inmobiliaria y Desarrollo S.A.C.**
(Arequipa), para sus proyectos **Residencial San Isidro** y **El Naranjal**, en La Joya.
Arquitectura completa: **frontend React**, **backend Spring Boot** y **microservicio de IA
en FastAPI**.

```
inmobiai/
├── inmobiai-frontend/     React + Vite + TypeScript + Tailwind — la UI completa y funcional
├── inmobiai-backend/      Spring Boot 3 + Java 21 — API REST, JPA, seguridad (esqueleto funcional)
├── inmobiai-ai-service/   FastAPI + Python — lead scoring, recomendador, NLP, copiloto (funcional)
└── docker-compose.yml     Levanta los 3 servicios + PostgreSQL juntos
```

## Frontend en modo desarrollo

El frontend lee todos los datos comerciales (clientes, proyectos, visitas, cuotas,
conversaciones y estadísticas) del backend y PostgreSQL, así que necesita el backend
levantado (ver más abajo). Los datos de contacto de la empresa y las formas de pago están en
`src/lib/catalogo.ts`.

```bash
cd inmobiai-frontend
npm install
npm run dev
```

Abre `http://localhost:5173`.

## Qué incluye

- **Dashboard ejecutivo** — KPIs, ventas e ingresos por mes, rendimiento por asesor,
  proyectos más consultados, y actividad en vivo generada por el asesor virtual.
- **Clientes y prospectos** — tabla ordenada por Score IA, con detalle, timeline y
  recomendaciones por cliente.
- **Proyectos y lotes** — inventario real de Residencial San Isidro y El Naranjal, con
  disponibilidad, metraje y accesos directos a agendar visita o simular cuotas.
- **Recomendador de lotes + Copiloto comercial** — el recomendador calcula compatibilidad
  según presupuesto y tamaño de lote; el copiloto es un chat de IA *funcional* que responde
  sobre la cartera de clientes en tiempo real (prioridad de contacto, objeciones, disponibilidad).
- **Análisis de conversaciones** — intención de compra, presupuesto y objeciones detectadas.
- **Detector de oportunidades** — leads abandonados u olvidados, con motivo.
- **Asesor virtual de voz** — un asistente de voz **real**, con reconocimiento y síntesis de
  voz del navegador (Web Speech API), que entiende preguntas sobre proyectos, precios,
  ubicación, disponibilidad y formas de pago. Pronuncia precios y metrajes de forma natural
  y adapta el ritmo si el cliente pide que hable más lento o más rápido, sin servicios de voz
  de pago. También agenda visitas (solo sábados y domingos, como
  opera Araca) y crea prospectos automáticamente. Disponible en **Más herramientas → Asesor virtual**
  (con entrada de texto) y como widget flotante
  en cualquier página, con un diseño propio (degradé azul-noche/oro, animación de entrada,
  anillo de pulso) inspirado en patrones de chat flotante modernos pero con identidad propia
  de Araca. Si el navegador no permite el micrófono, la vista completa permite continuar por texto.
  Las consultas informativas se resuelven desde el mismo
  servicio de IA y conocimiento aprobado que usa el chat de texto; la captura de datos y agenda
  siguen siendo acciones controladas por el flujo local.
- **Chat de lotes IA (barra lateral)** — un asistente de texto **anclado a la barra lateral izquierda**
  que comparte el servicio de IA y la base de conocimiento aprobada con el asistente de voz
  (`inmobiai-ai-service/app/data/conocimiento_lotes.py`). Responde con detalle y compara los datos
  disponibles; si un dato no está aprobado, lo reconoce en vez de inventarlo. Detecta
  automáticamente si el cliente está **caliente** (p. ej. "quiero una cita para adquirir el
  lote", "cómo separo", "necesito hablar con un asesor") mediante una capa determinista de
  patrones que actúa como red de seguridad además de la clasificación del LLM, o si está
  **frío**/solo consultando. Para pedir seguimiento, el cliente puede consentir el registro de
  su nombre, celular y conversación; la solicitud queda asignada en la bandeja del CRM cuando
  existe un asesor disponible.
- **Simulador de cuotas** — calculadora real de amortización (cuota inicial, plazo,
  financiamiento con o sin intereses) con comparación visual entre planes de pago.
- **Estadísticas** — prioridad de la cartera, prospectos y reservas por mes y temas por aclarar.

### Actualización segura del conocimiento de los asistentes

El conocimiento compartido es curado por el equipo de Araca en
`inmobiai-ai-service/app/data/conocimiento_lotes.py`; no se entrena ni actualiza con conversaciones
de clientes. Antes de añadir o cambiar precios, disponibilidad, proyectos o condiciones, una persona
responsable debe confirmar los datos comerciales. Luego se actualiza `PROYECTOS`
o `PLANES_PAGO`, se valida con las pruebas del servicio y se despliega/reinicia `inmobiai-ai-service`.
El precio desde, los metrajes y los lotes disponibles se toman cada 5 minutos del backend
(`GET /api/v1/public/proyectos`, configurable con `BACKEND_URL` y `CATALOGO_TTL_S`); si el backend
no responde, el chat usa los últimos valores conocidos.

Los prospectos y visitas que crea el asesor virtual aparecen de inmediato en el Dashboard y
en la bandeja del CRM cuando envía una solicitud de seguimiento; las conversaciones y el
consentimiento quedan guardados en PostgreSQL.

## Integración híbrida de WhatsApp

El backend admite **Meta WhatsApp Cloud API** y **Twilio WhatsApp**. Los mensajes entrantes
se convierten en clientes o se asocian al cliente existente por número, se asignan a un asesor
activo y se guardan en `conversaciones` y `mensajes_conversacion`. Meta puede usar un número
compartido o varios números oficiales: cada conversación conserva el Phone Number ID que la
recibió para responder desde ese mismo número.

Configura en `.env` las credenciales que correspondan:

- Meta: `WHATSAPP_META_TOKEN`, `WHATSAPP_META_APP_SECRET` y
  `WHATSAPP_META_VERIFY_TOKEN`. `WHATSAPP_META_PHONE_NUMBER_ID` es el respaldo para una línea
  única o conversaciones antiguas. Con varios asesores, mapea los Phone Number IDs con
  `WHATSAPP_ADVISOR_BY_PHONE_NUMBER_ID` y los anuncios con `WHATSAPP_ADVISOR_BY_AD_ID`.
- Twilio: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` y `TWILIO_WHATSAPP_FROM`.

Las URLs públicas deben configurarse en cada proveedor:

- Meta webhook: `/api/v1/whatsapp/webhook`
- Twilio webhook: `/api/v1/whatsapp/twilio`

Endpoints útiles:

- `POST /api/v1/whatsapp/send/{clienteId}` con `{ "message": "Texto" }`.
- `GET /api/v1/whatsapp/webhook` lo utiliza Meta para validar el webhook.

El webhook debe quedar protegido con HTTPS y las credenciales reales nunca deben subir a git.
Para el flujo Click-to-WhatsApp, atribución por ID de anuncio, asignación a cada asesor y
prueba operativa, sigue [`docs/PILOTO-META-ADS-WHATSAPP.md`](docs/PILOTO-META-ADS-WHATSAPP.md).

## Arquitectura de la IA en el frontend (`src/lib/assistant`)

- `voiceEngine.ts` — motor conversacional del asesor virtual: detección de intención,
  slot-filling para capturar nombre/teléfono/día de visita, y generación de acciones
  (`crear_prospecto`, `agendar_visita`, `sugerir_simulador`).
- `copilotoEngine.ts` — responde preguntas de un asesor humano sobre su cartera de clientes,
  calculando la respuesta en vivo (no son textos guionados).
- `scoring.ts` — heurística de score de lead, alineada con la lógica del microservicio
  FastAPI (`lead_scoring.py`), para que el comportamiento sea consistente en toda la plataforma.
- `knowledge.ts` — base de conocimiento de proyectos, precios y planes de pago.
- `src/lib/hooks/useSpeechRecognition.ts` y `useSpeechSynthesis.ts` — envuelven la Web
  Speech API del navegador con manejo de errores y fallback quando no está disponible.
- `src/lib/state/AppStateContext.tsx` — estado compartido de sesión (prospectos/visitas
  creados desde el asistente) visible en todo el CRM.

## Levantar los tres servicios reales (backend + IA + frontend)

Requiere Docker.

```bash
docker compose up --build
```

Con `SEED_DATA=true` en `.env` el primer arranque carga los datos iniciales; con `false`
(valor por defecto) la base empieza vacía, salvo los proyectos que registre el equipo.

Sin Docker, con PostgreSQL instalado localmente: crea la base `inmobiai`, define `DB_PASSWORD`
y arranca el backend con el perfil `local` (`SPRING_PROFILES_ACTIVE=local`).

La integración Meta necesita además los valores WhatsApp descritos en
[`docs/PILOTO-META-ADS-WHATSAPP.md`](docs/PILOTO-META-ADS-WHATSAPP.md), así como un backend
público con HTTPS. En una prueba local o de red, el frontend detecta automáticamente el
hostname del navegador y llama a los puertos `8080` y `8000`; deja vacías las variables
`VITE_BACKEND_URL` y `VITE_AI_SERVICE_URL` para usar ese comportamiento. Para un despliegue
público, configura las URLs HTTPS antes de construir el frontend.

- Frontend: `http://localhost:5173`
- Backend (Spring Boot): `http://localhost:8080/api/v1/...`
- Microservicio de IA (FastAPI): `http://localhost:8000/docs` (Swagger interactivo)
- PostgreSQL: `localhost:5432` (usuario/clave `inmobiai`)

## Desarrollo local sin Docker

**Microservicio de IA** (lead scoring, recomendador, análisis de conversación y copiloto
responden con lógica real, no solo mocks):
```bash
cd inmobiai-ai-service
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

El microservicio carga `XAI_API_KEY` y `XAI_MODEL` desde el `.env` de la raíz
cuando se ejecuta localmente; en Docker Compose se siguen usando las variables
de entorno del contenedor.

**Backend Spring Boot** (requiere PostgreSQL corriendo localmente o vía Docker):
```bash
cd inmobiai-backend
mvn spring-boot:run
```

## Estado de cada capa

| Capa | Estado |
|---|---|
| **Frontend** | UI completa y navegable, 10 módulos, datos y lógica de Araca Inmobiliaria, asesor virtual de voz funcional, simulador de cuotas con amortización real. Verificado con `tsc -b`, `npm run build` y `oxlint` sin errores. |
| **Microservicio de IA** | Endpoints reales y probados: `/score-cliente`, `/recomendar-propiedades`, `/analizar-conversacion`, `/copiloto`. La lógica es una heurística explicable — el punto de reemplazo por un modelo scikit-learn entrenado está señalado en el código. |
| **Backend Spring Boot** | Esqueleto de arquitectura por capas (entidades, repositorios JPA, DTOs, controller de clientes, seguridad base). Aún falta: autenticación JWT completa, resto de entidades (Proyecto, Lote, Visita, Reserva), y conectar el resto de los endpoints de IA. |

## Próximos pasos sugeridos

1. Completar el `JwtAuthFilter` y el flujo de login/registro en el backend.
2. Agregar entidades `Lote`, `Visita`, `Reserva` y sus controladores.
3. Persistir los prospectos/visitas que hoy crea el asistente de voz solo en memoria de sesión.
4. Entrenar un modelo real para lead scoring con datos históricos, y reemplazar la heurística
   compartida (`lead_scoring.py` en el backend de IA y `scoring.ts` en el frontend).
5. Reemplazar la base de conocimiento estática del asesor virtual (`knowledge.ts`) por un
   pipeline RAG conectado al inventario real de lotes, para que precios y disponibilidad
   se actualicen automáticamente.
