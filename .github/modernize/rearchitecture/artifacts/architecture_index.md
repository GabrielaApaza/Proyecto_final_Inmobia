# Architecture index

This index is a navigation aid for implementation. **This index is not the full contract. Do not implement from this file alone; follow the artifact paths below.**

## Global artifacts

- `unit_graph.yaml`: all entrypoints, dependencies, public signatures and shared references. Filter by assigned `name`.
- `migration_boundary.yaml`: implementation scope. Read `must_rewrite`; `source_anchors` are evidence, not rewrite targets.
- `wire_contracts.yaml`: REST request/response/error contracts. Filter by `unit`.
- `shared_modules.yaml`: shared data and knowledge modules. Filter by `used_by_units`.
- `cross_unit_state.yaml`: implicit state flows. Filter by writer or reader unit; runtime-confirm any `must_confirm: runtime`.
- `seams.yaml`: inferred Java-to-FastAPI boundary. Do not change the frozen AI contract without an explicit versioned change.
- `project-structure.md`, `tech-stack.md`, `data-model.md`: global evidence views; these record current facts, not redesign decisions.

## Implementation Guide

### Unit: backend-clientes-api

- External trigger: `GET/POST /api/v1/clientes` and `POST /api/v1/clientes/{id}/recalcular-score`.
- Must read: `units/backend-clientes-api/behavior.yaml`, `bindings.yaml`, `unit_decomposition.yaml`.
- Global filters: `wire_contracts.yaml` rows with `unit: backend-clientes-api`; `shared_modules.yaml` rows containing the unit; `cross_unit_state.yaml` rows touching the unit; `seams.yaml` cuts containing the unit.
- Completion evidence: list artifacts read, lead/client persistence and role rules implemented, score bridge preserved, unresolved contracts, build and runtime verification.

### Unit: ai-score-api

- External trigger: `POST /api/v1/score-cliente`.
- Must read its three per-unit artifacts and the `wire_contracts.yaml` score row.
- Preserve bounded score behavior and response fields; verify Java bridge compatibility.

### Unit: ai-recommendations-api

- External trigger: `POST /api/v1/recomendaciones`.
- Must read its three per-unit artifacts and filter `wire_contracts.yaml` by unit.
- Preserve recommendation request/response shape.

### Unit: ai-conversation-analysis-api

- External trigger: `POST /api/v1/analizar-conversacion`.
- Must read its three per-unit artifacts and filter wire contracts by unit.
- Preserve detected intention, objections, needs and summary fields.

### Unit: ai-copilot-api

- External trigger: `POST /api/v1/copiloto`.
- Must read its three per-unit artifacts and filter wire contracts by unit.
- Keep the copiloto internal to authenticated CRM users; do not expose it as a public general-purpose assistant.

### Unit: ai-lot-chat-api

- External trigger: `POST /api/v1/chat-lotes`.
- Must read its three per-unit artifacts, the frozen lot-chat contract, knowledge-base shared module and session flow.
- Every response path must stay within the Araca real-estate domain and retain deterministic hot-lead escalation.

### Unit: frontend-auth

- External trigger: `/login`.
- Must read its three per-unit artifacts and role/session state notes.
- Completion evidence must show authenticated navigation behavior rather than the current demo-only redirect.

### Unit: frontend-crm-workspace

- External triggers: dashboard, clients, client detail, projects and opportunities routes.
- Must read its three per-unit artifacts, CRM shared module and in-memory lead flow.
- Completion evidence must show lead capture survives refresh and role-appropriate CRM visibility.

### Unit: frontend-assistant-workspace

- External triggers: conversations, recommender, AI panel and assistant panels.
- Must read its three per-unit artifacts, AI contract rows, knowledge-base module and session flow.
- Completion evidence must show domain refusal, lead capture and assistant-to-CRM handoff.

## Required implementation reporting

Before marking a unit done, report `artifacts_read`, `implemented_must_preserve`, `unresolved_or_deferred`, and build/test/runtime evidence. Candidate splits are advisory only and remain `commit: false`.
