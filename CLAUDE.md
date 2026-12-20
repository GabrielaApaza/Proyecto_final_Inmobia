# CLAUDE.md — InmobIA (Araca Inmobiliaria)

Reglas para Claude a nivel de este repositorio. Responde y documenta en **español**.

## Qué es

CRM comercial con IA para Araca Inmobiliaria (Arequipa), proyectos Residencial San Isidro y
El Naranjal. Tres aplicaciones que se comunican por HTTP más PostgreSQL:

| Carpeta | Stack | Puerto |
|---|---|---|
| `inmobiai-frontend/` | React 19 + Vite + TypeScript + Tailwind 4, React Query, Recharts | 5173 |
| `inmobiai-backend/` | Java 21, Spring Boot 3.3, JPA, Spring Security + JWT, Flyway | 8080 |
| `inmobiai-ai-service/` | Python, FastAPI, Pydantic, HTTPX (xAI/Grok opcional) | 8000 |
| PostgreSQL 16 | vía `docker-compose.yml` | 5432 |

Guía detallada del código: `docs/GUIA-DEL-PROYECTO.md`. Chatbots: `docs/MEJORAS-CHAT-IA.md`.
WhatsApp/Meta Ads: `docs/PILOTO-META-ADS-WHATSAPP.md`.

## Ejecución de comandos

- **No** levantes servicios (`docker compose up`, `npm run dev`, `mvn spring-boot:run`,
  `uvicorn`, etc.), ni ejecutes builds, instalaciones de dependencias o pruebas, salvo que
  el usuario lo pida explícitamente.
- Limítate a leer y editar código; si un cambio necesitaría verificarse, indícalo al usuario
  en vez de ejecutarlo.

## Reglas de seguridad (obligatorias)

- **Nunca** escribas claves, tokens o contraseñas en el código, el frontend ni en commits.
  Los secretos van solo en `.env` (ignorado por git); documenta variables nuevas en
  `.env.example` con valores vacíos.
- No leas ni muestres el contenido de `.env`.
- xAI/Grok es de pago: `XAI_ENABLED` debe seguir en `0` por defecto. El proyecto debe
  funcionar siempre sin claves externas (motor local de reglas + Web Speech API).
- La clave de xAI solo vive en el proceso Python; el navegador nunca llama a xAI directamente.
- Los webhooks de WhatsApp (`/api/v1/whatsapp/webhook`, `/api/v1/whatsapp/twilio`) deben
  validar firmas/tokens; no debilites esa validación.

## Convenciones del código

- Nombres de dominio, textos de UI y documentación en español (clientes, lotes, visitas,
  cuotas, asesor…).
- **Backend:** paquete `pe.inmobiai` por capas (`controller`, `service`, `repository`,
  `model`, `dto`, `security`, `config`). El esquema de BD cambia **solo** con una nueva
  migración Flyway `V<n>__descripcion.sql` en `src/main/resources/db/migration`;
  nunca edites una migración ya existente.
- **Frontend:** una página por área en `src/pages`, componentes compartidos en
  `src/components/ui.tsx`, llamadas al backend vía `src/lib/hooks/useApi.ts` / `src/lib/http.ts`,
  tema y tokens en `src/lib/theme` e `src/index.css`. URLs de API desde `VITE_BACKEND_URL` /
  `VITE_AI_SERVICE_URL` (vacías = autodetección del hostname).
- **Scoring:** `inmobiai-ai-service/app/routers/lead_scoring.py` y
  `inmobiai-frontend/src/lib/assistant/scoring.ts` deben mantenerse alineados; si cambias uno,
  cambia el otro.

## Datos comerciales y conocimiento de los chatbots

- La base de conocimiento aprobada está en `inmobiai-ai-service/app/data/conocimiento_lotes.py`
  (`PROYECTOS`, `PLANES_PAGO`). No inventes ni cambies precios, metrajes, disponibilidad o
  condiciones de pago sin que el usuario confirme los datos.
- Los chatbots deben reconocer cuando un dato no está aprobado, en vez de inventarlo.
- Las visitas solo se agendan sábados y domingos.
- Los datos de seed usan nombres ficticios; no uses datos personales reales en seeds ni tests.

## Git

- Rama principal: `main`. No hagas commit ni push sin que el usuario lo pida.
- Formato de commit usado en el repo: `TIPO(Ámbito): descripción` (p. ej. `DOC(Save): ...`).
- No subas `node_modules/`, `dist/`, `target/`, `.venv/`, `__pycache__/` ni `.env`.
