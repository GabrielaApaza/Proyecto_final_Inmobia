# Existing data model

## Entities

### `Usuario` (`usuarios`)

- `id: Long` primary key.
- `nombre: String` required.
- `email: String` required and unique.
- `passwordHash: String` required.
- `rol: Rol` required, persisted as string: `ADMINISTRADOR`, `GERENTE`, `ASESOR`, `CLIENTE`.

### `Cliente` (`clientes`)

- `id: Long` primary key.
- `nombre`, `telefono` required.
- `email` optional.
- `origen: OrigenLead` persisted as string.
- `asesor: Usuario` many-to-one through `asesor_id`.
- `proyectoInteres: Proyecto` many-to-one through `proyecto_id`.
- `presupuesto: BigDecimal`.
- `etapa: EtapaComercial` persisted as string.
- `scoreIA: Integer`, `nivelScore: NivelScore`, `explicacionScore`.
- `creadoEn: Instant`, `ultimaInteraccion: Instant`.

### `Proyecto` (`proyectos`)

- `id: Long` primary key.
- `nombre` required.
- `ubicacion`, `tipo`, `unidadesTotal`, `unidadesDisponibles`, `precioDesde`.
- `tipo: TipoProyecto` persisted as string: `CASAS`, `LOTES`, `DEPARTAMENTOS`.

## Relationships

- A `Cliente` may reference one `Usuario` as assigned advisor.
- A `Cliente` may reference one `Proyecto` as interested project.
- No inverse collection mappings are currently declared.
- No persisted interaction, visit, conversation, appointment, lot inventory detail or audit entity is currently declared.

## Existing lifecycle and persistence

- `Cliente.creadoEn` is initialized in `@PrePersist`.
- Score recalculation persists the score, level and explanation after a synchronous AI-service call.
- No explicit transaction boundary is declared in the current controller/service code.
