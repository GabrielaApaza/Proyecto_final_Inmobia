# Technology stack

## Runtime and build

- Frontend: TypeScript 6, React 19, React Router 7, Vite 8, Tailwind CSS 4, Node.js runtime implied by Vite.
- Backend: Java 21, Spring Boot 3.3.4, Maven, Spring Web, Spring Data JPA, Bean Validation, Spring Security.
- AI service: Python, FastAPI 0.115, Uvicorn, Pydantic 2.9, scikit-learn, pandas, NumPy, httpx.
- Database: PostgreSQL 16 via Docker Compose.

## Backend dependencies

- `spring-boot-starter-web`
- `spring-boot-starter-data-jpa`
- `spring-boot-starter-validation`
- `spring-boot-starter-security`
- PostgreSQL JDBC driver
- JJWT 0.12.6 (`api`, `impl`, `jackson`)
- Lombok

## Existing wiring

- Backend REST prefix: `/api/v1`.
- Backend port: `8080`.
- AI service port: `8000`.
- Frontend development port: Vite default, exposed as `5173` in Compose.
- Database configuration is externalized through `DB_*` environment variables.
- AI service URL is externalized through `AI_SERVICE_URL`.
- JWT secret and expiration properties exist, but a JWT filter/authentication flow is not implemented.
- xAI credentials are read from `XAI_API_KEY` and `XAI_MODEL`; they are not embedded in source.

## Current constraints

- Spring JPA uses `ddl-auto: update`; schema evolution is not versioned.
- Frontend uses in-memory mock/application state for newly captured leads and visits.
- Frontend and AI service maintain separate copies of project/company data.
- AI fallback behavior is deterministic and allows operation without an external LLM key.
