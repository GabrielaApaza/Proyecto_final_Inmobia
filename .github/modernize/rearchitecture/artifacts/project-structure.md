# Project structure

## Project type

Full-stack application with three deployable services:

- `inmobiai-frontend`: React 19 + Vite + TypeScript client application.
- `inmobiai-backend`: Spring Boot 3.3.4 + Java 21 REST API and PostgreSQL persistence.
- `inmobiai-ai-service`: FastAPI service for scoring, recommendations, conversation analysis and restricted real-estate chat.

## Current layers

### Frontend

- `src/pages`: externally reachable screens for dashboard, CRM, projects, conversations, opportunities, simulators and AI.
- `src/components`: layout, navigation, UI primitives and assistant panels.
- `src/lib/state`: in-memory application state for demo leads and visits.
- `src/lib/assistant`: deterministic assistant, knowledge helpers, scoring and voice support.
- `src/data`: duplicated commercial demo data used by the UI and assistant.

### Backend

- `controller`: REST endpoints; currently `ClienteController` is the only controller.
- `service`: HTTP client to the AI service.
- `model`: JPA entities `Usuario`, `Cliente` and `Proyecto`.
- `repository`: Spring Data repositories.
- `config`: security configuration and role declarations.

### AI service

- `routers`: HTTP entry points for scoring, recommendations, conversation analysis, copiloto and lot chat.
- `models`: Pydantic request/response contracts.
- `data`: the real-estate-only knowledge base.
- `services`: external xAI client.

## Functional areas

- Authentication and role-aware access.
- CRM clients and leads.
- Projects, lots and availability.
- Opportunities and lead scoring.
- Visits, conversations and follow-up.
- Commercial copiloto for internal users.
- Public lot assistant restricted to Araca Inmobiliaria.

## Architectural observations

- The service boundaries are a good foundation and should be preserved.
- The next safe seam is CRM ownership: lead capture, assignment, interaction history and visits should be persistent backend concerns rather than only `AppStateContext`.
- The existing `Usuario.Rol` enum already provides the intended separation between internal roles and `CLIENTE`; the missing piece is authenticated identity and endpoint-level enforcement.
- The AI knowledge base is intentionally restricted, but frontend mock data and AI-service data can drift. A canonical backend/project catalog contract should be introduced before adding more chatbot behavior.
