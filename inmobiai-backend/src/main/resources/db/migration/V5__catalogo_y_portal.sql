-- Datos comerciales de cada proyecto que antes solo existían en el frontend.
ALTER TABLE proyectos
    ADD COLUMN IF NOT EXISTS descripcion TEXT,
    ADD COLUMN IF NOT EXISTS estado_comercial VARCHAR(20) NOT NULL DEFAULT 'PREVENTA',
    ADD COLUMN IF NOT EXISTS lote_min_m2 NUMERIC(10,2),
    ADD COLUMN IF NOT EXISTS lote_max_m2 NUMERIC(10,2);

ALTER TABLE proyectos DROP CONSTRAINT IF EXISTS proyectos_estado_comercial_check;
ALTER TABLE proyectos
    ADD CONSTRAINT proyectos_estado_comercial_check
    CHECK (estado_comercial IN ('PREVENTA', 'ULTIMOS_LOTES', 'AGOTADO'));

CREATE UNIQUE INDEX IF NOT EXISTS idx_proyectos_nombre ON proyectos (nombre);

-- Vínculo explícito entre la cuenta del portal y la ficha del cliente.
-- No se usa el correo para enlazarlas: sin verificación de correo, cualquiera
-- podría registrarse con el correo de otra persona y ver sus pagos.
ALTER TABLE clientes
    ADD COLUMN IF NOT EXISTS usuario_id BIGINT REFERENCES usuarios(id);

CREATE UNIQUE INDEX IF NOT EXISTS idx_clientes_usuario
    ON clientes (usuario_id)
    WHERE usuario_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_oportunidades_cliente ON oportunidades (cliente_id);
CREATE INDEX IF NOT EXISTS idx_visitas_cliente ON visitas (cliente_id);
CREATE INDEX IF NOT EXISTS idx_planes_pago_cliente ON planes_pago (cliente_id);
CREATE INDEX IF NOT EXISTS idx_documentos_cliente ON documentos_cliente (cliente_id);
CREATE INDEX IF NOT EXISTS idx_pagos_fecha_estado ON pagos (pagado_en, estado);
