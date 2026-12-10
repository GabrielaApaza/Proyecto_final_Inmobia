CREATE TABLE IF NOT EXISTS conversaciones (
    id BIGSERIAL PRIMARY KEY,
    cliente_id BIGINT REFERENCES clientes(id),
    usuario_id BIGINT REFERENCES usuarios(id),
    canal VARCHAR(25) NOT NULL CHECK (canal IN ('WEB','WHATSAPP','TELEFONO','EMAIL','CHAT_IA')),
    estado VARCHAR(20) NOT NULL DEFAULT 'ABIERTA'
        CHECK (estado IN ('ABIERTA','PENDIENTE','RESUELTA','ARCHIVADA')),
    asunto VARCHAR(180),
    ultima_actividad TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mensajes_conversacion (
    id BIGSERIAL PRIMARY KEY,
    conversacion_id BIGINT NOT NULL REFERENCES conversaciones(id) ON DELETE CASCADE,
    autor_usuario_id BIGINT REFERENCES usuarios(id),
    autor_tipo VARCHAR(15) NOT NULL CHECK (autor_tipo IN ('CLIENTE','USUARIO','IA','SISTEMA')),
    contenido TEXT NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chatbot_conocimiento (
    id BIGSERIAL PRIMARY KEY,
    titulo VARCHAR(180) NOT NULL,
    contenido TEXT NOT NULL,
    categoria VARCHAR(40) NOT NULL,
    proyecto_id BIGINT REFERENCES proyectos(id),
    activa BOOLEAN NOT NULL DEFAULT TRUE,
    version INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notificaciones (
    id BIGSERIAL PRIMARY KEY,
    usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    tipo VARCHAR(40) NOT NULL,
    titulo VARCHAR(180) NOT NULL,
    mensaje TEXT NOT NULL,
    entidad_tipo VARCHAR(40),
    entidad_id BIGINT,
    leida BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS consentimientos (
    id BIGSERIAL PRIMARY KEY,
    cliente_id BIGINT NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
    tipo VARCHAR(40) NOT NULL CHECK (tipo IN ('DATOS_PERSONALES','MARKETING','WHATSAPP','COOKIES')),
    otorgado BOOLEAN NOT NULL,
    ip_hash VARCHAR(128),
    version_politica VARCHAR(30) NOT NULL,
    otorgado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS auditoria (
    id BIGSERIAL PRIMARY KEY,
    usuario_id BIGINT REFERENCES usuarios(id),
    accion VARCHAR(80) NOT NULL,
    entidad VARCHAR(80) NOT NULL,
    entidad_id BIGINT,
    cambios JSONB NOT NULL DEFAULT '{}'::jsonb,
    ip_hash VARCHAR(128),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO zonas (nombre, distrito)
VALUES
    ('La Joya', 'La Joya'),
    ('Cerro Colorado', 'Cerro Colorado'),
    ('Yura', 'Yura'),
    ('Uchumayo', 'Uchumayo'),
    ('Sachaca', 'Sachaca'),
    ('Tiabaya', 'Tiabaya'),
    ('Chiguata', 'Chiguata'),
    ('Characato', 'Characato'),
    ('Sabandía', 'Sabandía'),
    ('Hunter', 'Jacobo Hunter')
ON CONFLICT (nombre, distrito) DO NOTHING;

CREATE INDEX IF NOT EXISTS idx_clientes_etapa ON clientes (etapa);
CREATE INDEX IF NOT EXISTS idx_clientes_asesor ON clientes (asesor_id);
CREATE INDEX IF NOT EXISTS idx_clientes_ultima_interaccion ON clientes (ultima_interaccion DESC);
CREATE INDEX IF NOT EXISTS idx_lotes_proyecto_estado ON lotes (proyecto_id, estado);
CREATE INDEX IF NOT EXISTS idx_oportunidades_etapa ON oportunidades (etapa);
CREATE INDEX IF NOT EXISTS idx_interacciones_cliente_fecha ON interacciones (cliente_id, ocurrido_en DESC);
CREATE INDEX IF NOT EXISTS idx_visitas_fecha_estado ON visitas (fecha_inicio, estado);
CREATE INDEX IF NOT EXISTS idx_cuotas_vencimiento_estado ON cuotas (vence_el, estado);
CREATE INDEX IF NOT EXISTS idx_mensajes_conversacion_fecha ON mensajes_conversacion (conversacion_id, created_at);
CREATE INDEX IF NOT EXISTS idx_notificaciones_usuario_no_leida ON notificaciones (usuario_id, leida, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_auditoria_entidad ON auditoria (entidad, entidad_id, created_at DESC);
