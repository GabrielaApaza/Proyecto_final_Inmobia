ALTER TABLE usuarios
    ADD COLUMN IF NOT EXISTS whatsapp_numero VARCHAR(32),
    ADD COLUMN IF NOT EXISTS whatsapp_activo BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE clientes
    ADD COLUMN IF NOT EXISTS whatsapp_id VARCHAR(32),
    ADD COLUMN IF NOT EXISTS ultimo_mensaje_externo_id VARCHAR(255);

CREATE UNIQUE INDEX IF NOT EXISTS idx_clientes_whatsapp_id
    ON clientes (whatsapp_id)
    WHERE whatsapp_id IS NOT NULL;

