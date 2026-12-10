CREATE TABLE IF NOT EXISTS usuarios (
    id BIGSERIAL PRIMARY KEY,
    nombre VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    rol VARCHAR(30) NOT NULL CHECK (rol IN ('ADMINISTRADOR','GERENTE','ASESOR','CLIENTE'))
);

CREATE TABLE IF NOT EXISTS proyectos (
    id BIGSERIAL PRIMARY KEY,
    nombre VARCHAR(255) NOT NULL,
    ubicacion VARCHAR(255),
    zona VARCHAR(120),
    distrito VARCHAR(120),
    tipo VARCHAR(30) CHECK (tipo IN ('CASAS','LOTES','DEPARTAMENTOS')),
    unidades_total INTEGER,
    unidades_disponibles INTEGER,
    precio_desde NUMERIC(14,2)
);

CREATE TABLE IF NOT EXISTS clientes (
    id BIGSERIAL PRIMARY KEY,
    nombre VARCHAR(255) NOT NULL,
    telefono VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    origen VARCHAR(40) CHECK (origen IN ('WHATSAPP','FORMULARIO_WEB','REFERIDO','LLAMADA','ASESOR_VIRTUAL')),
    asesor_id BIGINT REFERENCES usuarios(id),
    proyecto_id BIGINT REFERENCES proyectos(id),
    presupuesto NUMERIC(14,2),
    etapa VARCHAR(30) CHECK (etapa IN ('PROSPECTO','CONTACTADO','VISITA_AGENDADA','RESERVA','CLIENTE')),
    score_ia INTEGER CHECK (score_ia BETWEEN 0 AND 100),
    nivel_score VARCHAR(20) CHECK (nivel_score IN ('ALTA','MEDIA','BAJA')),
    explicacion_score VARCHAR(1000),
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ultima_interaccion TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS zonas (
    id BIGSERIAL PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL,
    distrito VARCHAR(120) NOT NULL,
    provincia VARCHAR(120) NOT NULL DEFAULT 'Arequipa',
    departamento VARCHAR(120) NOT NULL DEFAULT 'Arequipa',
    activa BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (nombre, distrito)
);

CREATE TABLE IF NOT EXISTS lotes (
    id BIGSERIAL PRIMARY KEY,
    proyecto_id BIGINT NOT NULL REFERENCES proyectos(id),
    codigo VARCHAR(40) NOT NULL,
    manzana VARCHAR(20),
    area_m2 NUMERIC(10,2) NOT NULL CHECK (area_m2 > 0),
    precio_lista NUMERIC(14,2) NOT NULL CHECK (precio_lista >= 0),
    estado VARCHAR(30) NOT NULL DEFAULT 'DISPONIBLE'
        CHECK (estado IN ('DISPONIBLE','RESERVADO','VENDIDO','BLOQUEADO')),
    coordenadas JSONB,
    caracteristicas JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (proyecto_id, codigo)
);

CREATE TABLE IF NOT EXISTS oportunidades (
    id BIGSERIAL PRIMARY KEY,
    cliente_id BIGINT NOT NULL REFERENCES clientes(id),
    asesor_id BIGINT REFERENCES usuarios(id),
    lote_id BIGINT REFERENCES lotes(id),
    etapa VARCHAR(30) NOT NULL DEFAULT 'CALIFICACION'
        CHECK (etapa IN ('NUEVA','CALIFICACION','VISITA','PROPUESTA','NEGOCIACION','RESERVA','GANADA','PERDIDA')),
    valor_estimado NUMERIC(14,2) CHECK (valor_estimado >= 0),
    probabilidad SMALLINT NOT NULL DEFAULT 10 CHECK (probabilidad BETWEEN 0 AND 100),
    motivo_perdida VARCHAR(250),
    fecha_cierre_estimada DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS interacciones (
    id BIGSERIAL PRIMARY KEY,
    cliente_id BIGINT NOT NULL REFERENCES clientes(id),
    usuario_id BIGINT REFERENCES usuarios(id),
    oportunidad_id BIGINT REFERENCES oportunidades(id),
    tipo VARCHAR(30) NOT NULL CHECK (tipo IN ('LLAMADA','WHATSAPP','EMAIL','REUNION','NOTA','CHAT_IA','VISITA')),
    resumen TEXT NOT NULL,
    resultado VARCHAR(120),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    ocurrido_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS visitas (
    id BIGSERIAL PRIMARY KEY,
    cliente_id BIGINT NOT NULL REFERENCES clientes(id),
    proyecto_id BIGINT REFERENCES proyectos(id),
    lote_id BIGINT REFERENCES lotes(id),
    asesor_id BIGINT REFERENCES usuarios(id),
    fecha_inicio TIMESTAMPTZ NOT NULL,
    fecha_fin TIMESTAMPTZ,
    modalidad VARCHAR(20) NOT NULL DEFAULT 'PRESENCIAL'
        CHECK (modalidad IN ('PRESENCIAL','VIRTUAL','TELEFONICA')),
    estado VARCHAR(20) NOT NULL DEFAULT 'PROGRAMADA'
        CHECK (estado IN ('PROGRAMADA','CONFIRMADA','COMPLETADA','CANCELADA','NO_ASISTIO')),
    notas TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS documentos_cliente (
    id BIGSERIAL PRIMARY KEY,
    cliente_id BIGINT NOT NULL REFERENCES clientes(id),
    oportunidad_id BIGINT REFERENCES oportunidades(id),
    nombre VARCHAR(180) NOT NULL,
    tipo VARCHAR(50) NOT NULL,
    almacenamiento_key VARCHAR(500) NOT NULL,
    mime_type VARCHAR(120) NOT NULL,
    tamanio_bytes BIGINT NOT NULL DEFAULT 0 CHECK (tamanio_bytes >= 0),
    estado VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE'
        CHECK (estado IN ('PENDIENTE','VERIFICADO','RECHAZADO','VENCIDO')),
    visible_para_cliente BOOLEAN NOT NULL DEFAULT FALSE,
    vence_el DATE,
    subido_por BIGINT REFERENCES usuarios(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS planes_pago (
    id BIGSERIAL PRIMARY KEY,
    cliente_id BIGINT NOT NULL REFERENCES clientes(id),
    oportunidad_id BIGINT REFERENCES oportunidades(id),
    monto_total NUMERIC(14,2) NOT NULL CHECK (monto_total >= 0),
    cuota_inicial NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (cuota_inicial >= 0),
    numero_cuotas INTEGER NOT NULL CHECK (numero_cuotas > 0),
    tasa_anual NUMERIC(6,3) NOT NULL DEFAULT 0 CHECK (tasa_anual >= 0),
    moneda CHAR(3) NOT NULL DEFAULT 'PEN',
    estado VARCHAR(20) NOT NULL DEFAULT 'ACTIVO'
        CHECK (estado IN ('BORRADOR','ACTIVO','COMPLETADO','CANCELADO')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cuotas (
    id BIGSERIAL PRIMARY KEY,
    plan_pago_id BIGINT NOT NULL REFERENCES planes_pago(id) ON DELETE CASCADE,
    numero INTEGER NOT NULL CHECK (numero > 0),
    vence_el DATE NOT NULL,
    monto NUMERIC(14,2) NOT NULL CHECK (monto >= 0),
    pagado NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (pagado >= 0),
    estado VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE'
        CHECK (estado IN ('PENDIENTE','PARCIAL','PAGADA','VENCIDA','ANULADA')),
    paid_at TIMESTAMPTZ,
    UNIQUE (plan_pago_id, numero)
);

CREATE TABLE IF NOT EXISTS pagos (
    id BIGSERIAL PRIMARY KEY,
    cuota_id BIGINT NOT NULL REFERENCES cuotas(id),
    cliente_id BIGINT NOT NULL REFERENCES clientes(id),
    monto NUMERIC(14,2) NOT NULL CHECK (monto > 0),
    metodo VARCHAR(30) NOT NULL CHECK (metodo IN ('TRANSFERENCIA','TARJETA','YAPE','PLIN','EFECTIVO','OTRO')),
    referencia VARCHAR(120),
    comprobante_key VARCHAR(500),
    estado VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE'
        CHECK (estado IN ('PENDIENTE','CONFIRMADO','RECHAZADO','REVERSADO')),
    pagado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    confirmado_por BIGINT REFERENCES usuarios(id)
);
