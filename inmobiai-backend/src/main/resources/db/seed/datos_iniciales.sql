-- Carga inicial de datos comerciales de Araca Inmobiliaria.
-- La ejecuta DatosInicialesInitializer una sola vez, cuando la tabla de clientes está vacía.
-- Los usuarios del equipo ya existen (los crea el inicializador con la contraseña de SEED_STAFF_PASSWORD);
-- aquí se referencian por correo. @@DOMINIO@@ se reemplaza por SEED_EMAIL_DOMAIN.
-- Las fechas son relativas a NOW() para que el historial siempre se vea reciente.

-- 1. Catálogo: los dos proyectos que Araca comercializa en La Joya.
INSERT INTO proyectos (nombre, ubicacion, zona, distrito, tipo, unidades_total, unidades_disponibles,
                       precio_desde, descripcion, estado_comercial, lote_min_m2, lote_max_m2)
VALUES
    ('Residencial San Isidro', 'San Isidro, La Joya, Arequipa (pista a San Isidro)', 'La Joya', 'La Joya', 'LOTES',
     186, 124, 13900,
     'Habilitación urbana en preventa con lotes desde 150 m² hasta 270 m², a pista y con acceso directo desde San Isidro.',
     'PREVENTA', 150, 270),
    ('El Naranjal', 'San Isidro, La Joya, Arequipa (frente a la campiña)', 'La Joya', 'La Joya', 'LOTES',
     98, 11, 13500,
     'Últimos lotes frente a la campiña de La Joya, con tamaños desde 200 m² hasta 525 m² para quienes buscan más terreno.',
     'ULTIMOS_LOTES', 200, 525)
ON CONFLICT (nombre) DO UPDATE SET
    ubicacion = EXCLUDED.ubicacion,
    descripcion = EXCLUDED.descripcion,
    estado_comercial = EXCLUDED.estado_comercial,
    lote_min_m2 = EXCLUDED.lote_min_m2,
    lote_max_m2 = EXCLUDED.lote_max_m2;

-- 2. Lotes. San Isidro: 186 lotes en manzanas A-L de 16 lotes (S/ 92.67 por m²).
INSERT INTO lotes (proyecto_id, codigo, manzana, area_m2, precio_lista, estado, caracteristicas)
SELECT p.id,
       chr(65 + (n - 1) / 16) || '-' || lpad(((n - 1) % 16 + 1)::text, 2, '0'),
       chr(65 + (n - 1) / 16),
       area,
       round(area * 92.67 / 100) * 100,
       'DISPONIBLE',
       jsonb_build_object('frente_m', round(area / 20.0, 1), 'esquina', (n % 16 = 1))
FROM proyectos p,
     LATERAL (SELECT n, (150 + ((n * 37) % 121))::numeric AS area FROM generate_series(1, 186) AS n) l
WHERE p.nombre = 'Residencial San Isidro'
ON CONFLICT (proyecto_id, codigo) DO NOTHING;

-- El Naranjal: 98 lotes en manzanas A-G de 14 lotes (S/ 67.50 por m²).
INSERT INTO lotes (proyecto_id, codigo, manzana, area_m2, precio_lista, estado, caracteristicas)
SELECT p.id,
       chr(65 + (n - 1) / 14) || '-' || lpad(((n - 1) % 14 + 1)::text, 2, '0'),
       chr(65 + (n - 1) / 14),
       area,
       round(area * 67.5 / 100) * 100,
       'DISPONIBLE',
       jsonb_build_object('frente_m', round(area / 25.0, 1), 'vista_campina', (n % 14 < 5))
FROM proyectos p,
     LATERAL (SELECT n, (200 + ((n * 53) % 326))::numeric AS area FROM generate_series(1, 98) AS n) l
WHERE p.nombre = 'El Naranjal'
ON CONFLICT (proyecto_id, codigo) DO NOTHING;

-- Lotes ya vendidos en etapas anteriores, para que la disponibilidad coincida con el catálogo.
UPDATE lotes SET estado = 'VENDIDO', updated_at = NOW() - interval '200 days'
WHERE id IN (
    SELECT l.id FROM lotes l JOIN proyectos p ON p.id = l.proyecto_id
    WHERE p.nombre = 'Residencial San Isidro' ORDER BY l.codigo DESC LIMIT 58
);
UPDATE lotes SET estado = 'VENDIDO', updated_at = NOW() - interval '200 days'
WHERE id IN (
    SELECT l.id FROM lotes l JOIN proyectos p ON p.id = l.proyecto_id
    WHERE p.nombre = 'El Naranjal' ORDER BY l.codigo DESC LIMIT 83
);

-- 3. Clientes y prospectos (datos ficticios; los correos usan el dominio reservado example.com).
CREATE TEMP TABLE semilla_clientes (
    clave INT, nombre TEXT, telefono TEXT, email TEXT, origen TEXT, asesor TEXT, proyecto TEXT,
    presupuesto NUMERIC, etapa TEXT, score INT, nivel TEXT, explicacion TEXT,
    dias_creado INT, dias_contacto INT, tema TEXT
) ON COMMIT DROP;

INSERT INTO semilla_clientes VALUES
 (1,'María Fernanda Ríos Medina','+51 951 284 117','mfernanda.rios@example.com','WHATSAPP','rosa','Residencial San Isidro',32000,'VISITA_AGENDADA',88,'ALTA','Pidió cuota inicial y confirmó visita para el fin de semana.',21,1,'Cuota inicial'),
 (2,'Jorge Luis Salazar Apaza','+51 958 302 664','jorge.salazar@example.com','FORMULARIO_WEB','luis','El Naranjal',27000,'CONTACTADO',74,'ALTA','Respondió rápido y quiere un lote de más de 300 m².',12,2,'Tamaño del lote'),
 (3,'Lucía Paredes Aranibar','+51 974 115 902','lucia.paredes@example.com','REFERIDO','carmen','Residencial San Isidro',55000,'CLIENTE',95,'ALTA','Compró el lote B-08 y paga su plan de 24 meses al día.',150,4,'Documentación'),
 (4,'Renato Cárdenas Villena','+51 959 640 381','renato.cardenas@example.com','ASESOR_VIRTUAL','milagros','Residencial San Isidro',21000,'PROSPECTO',52,'MEDIA','Consultó precios por el chat; aún no define presupuesto.',9,6,'Precio por m²'),
 (5,'Daniela Vargas Ccori','+51 973 228 450',NULL,'WHATSAPP','rosa','El Naranjal',30000,'CONTACTADO',61,'MEDIA','Le interesa la vista a la campiña; pregunta por servicios.',30,9,'Servicios básicos'),
 (6,'Andrés Medina Chirinos','+51 952 771 036','andres.medina@example.com','LLAMADA','luis','El Naranjal',36000,'VISITA_AGENDADA',82,'ALTA','Visitó el proyecto y volverá con su familia.',40,3,'Distancia a la ciudad'),
 (7,'Camila Torres Huanca','+51 984 513 207','camila.torres@example.com','FORMULARIO_WEB','diego','Residencial San Isidro',18000,'PROSPECTO',38,'BAJA','Dejó sus datos en la web sin responder llamadas.',45,30,'Precio por m²'),
 (8,'Diego Huamán Sucasaca','+51 953 846 119',NULL,'WHATSAPP','milagros','Residencial San Isidro',24000,'CONTACTADO',57,'MEDIA','Pregunta si puede pagar en 24 meses sin intereses.',18,5,'Cuota inicial'),
 (9,'Valeria Mendoza Lazo','+51 976 402 835','valeria.mendoza@example.com','REFERIDO','carmen','El Naranjal',42000,'RESERVA',90,'ALTA','Separó el lote C-03; firma de contrato pendiente.',60,2,'Documentación'),
 (10,'Mateo Quispe Condori','+51 951 937 524',NULL,'ASESOR_VIRTUAL','diego','Residencial San Isidro',15000,'PROSPECTO',33,'BAJA','Busca lote para inversión a largo plazo; presupuesto ajustado.',75,40,'Precio por m²'),
 (11,'Gabriela Núñez Rivera','+51 958 116 793','gabriela.nunez@example.com','WHATSAPP','rosa','Residencial San Isidro',28000,'RESERVA',86,'ALTA','Separó el lote D-11 con S/ 3,000.',35,1,'Documentación'),
 (12,'Fernando Ticona Mamani','+51 974 680 241',NULL,'LLAMADA','luis','El Naranjal',33000,'CLIENTE',93,'ALTA','Compró al contado con descuento.',120,20,'Documentación'),
 (13,'Patricia Delgado Rojas','+51 959 305 778','patricia.delgado@example.com','FORMULARIO_WEB','milagros','Residencial San Isidro',26000,'VISITA_AGENDADA',79,'ALTA','Agendó visita y pidió plano de ubicación.',14,2,'Distancia a la ciudad'),
 (14,'Óscar Benavente Zúñiga','+51 952 559 016',NULL,'WHATSAPP','diego','Residencial San Isidro',20000,'CONTACTADO',48,'MEDIA','Interesado, pero compara con otras habilitaciones.',27,11,'Precio por m²'),
 (15,'Rocío Choque Pacheco','+51 984 774 362','rocio.choque@example.com','REFERIDO','rosa','Residencial San Isidro',31000,'CLIENTE',94,'ALTA','Compró el lote A-05 en 12 cuotas.',170,15,'Documentación'),
 (16,'Iván Huarca Tapia','+51 973 940 185',NULL,'ASESOR_VIRTUAL','milagros','El Naranjal',22000,'PROSPECTO',41,'BAJA','Solo pidió información general.',55,33,'Servicios básicos'),
 (17,'Sofía Bustamante Ramos','+51 958 427 631','sofia.bustamante@example.com','FORMULARIO_WEB','luis','Residencial San Isidro',29000,'CONTACTADO',66,'MEDIA','Pidió simulación de cuotas a 24 meses.',16,4,'Cuota inicial'),
 (18,'Héctor Linares Cuba','+51 951 063 849',NULL,'LLAMADA','carmen','El Naranjal',45000,'RESERVA',88,'ALTA','Separó el lote B-02 y pidió revisar la minuta.',50,3,'Documentación'),
 (19,'Alejandra Ponce Valdez','+51 974 218 570','alejandra.ponce@example.com','WHATSAPP','diego','Residencial San Isidro',19000,'PROSPECTO',36,'BAJA','No respondió los últimos dos mensajes.',62,25,'Precio por m²'),
 (20,'Raúl Coaguila Mendoza','+51 959 871 402',NULL,'REFERIDO','rosa','Residencial San Isidro',27000,'VISITA_AGENDADA',77,'ALTA','Referido por un cliente; visita confirmada.',10,1,'Distancia a la ciudad'),
 (21,'Elena Cáceres Pinto','+51 952 694 238','elena.caceres@example.com','FORMULARIO_WEB','milagros','El Naranjal',38000,'CONTACTADO',70,'ALTA','Quiere un lote de esquina; pidió disponibilidad.',8,2,'Tamaño del lote'),
 (22,'Julio Mamani Yucra','+51 984 352 917',NULL,'WHATSAPP','luis','Residencial San Isidro',16000,'PROSPECTO',29,'BAJA','Preguntó por financiamiento sin cuota inicial.',90,50,'Cuota inicial'),
 (23,'Carla Rivera Begazo','+51 973 507 664','carla.rivera@example.com','ASESOR_VIRTUAL','diego','Residencial San Isidro',25000,'CONTACTADO',58,'MEDIA','Pidió que la llamen después de las 6 p. m.',20,7,'Servicios básicos'),
 (24,'Martín Arce Salinas','+51 958 980 123',NULL,'LLAMADA','carmen','Residencial San Isidro',34000,'CLIENTE',92,'ALTA','Compró el lote C-14 en 24 cuotas.',100,12,'Documentación'),
 (25,'Natalia Ojeda Fuentes','+51 951 471 856','natalia.ojeda@example.com','REFERIDO','rosa','El Naranjal',40000,'VISITA_AGENDADA',84,'ALTA','Visita reprogramada para el domingo.',25,2,'Distancia a la ciudad'),
 (26,'Pablo Gutiérrez Neyra','+51 974 836 409',NULL,'WHATSAPP','milagros','Residencial San Isidro',21000,'CONTACTADO',54,'MEDIA','Consulta si el título se entrega independizado.',33,8,'Documentación'),
 (27,'Ximena Zevallos Arias','+51 959 129 573','ximena.zevallos@example.com','FORMULARIO_WEB','luis','Residencial San Isidro',23000,'PROSPECTO',44,'MEDIA','Llegó por la web; primera llamada pendiente.',4,4,'Precio por m²'),
 (28,'Eduardo Pari Quispe','+51 952 308 761',NULL,'ASESOR_VIRTUAL','diego','El Naranjal',17000,'PROSPECTO',31,'BAJA','Busca terreno grande con poco presupuesto.',110,70,'Tamaño del lote'),
 (29,'Silvia Lazarte Muñoz','+51 984 615 284','silvia.lazarte@example.com','LLAMADA','rosa','Residencial San Isidro',30000,'RESERVA',87,'ALTA','Separó el lote E-07; elige plan de 12 meses.',28,1,'Cuota inicial'),
 (30,'Kevin Apaza Torres','+51 973 742 058',NULL,'WHATSAPP','milagros','Residencial San Isidro',22000,'CONTACTADO',62,'MEDIA','Pidió fotos del avance de obras.',11,3,'Servicios básicos'),
 (31,'Teresa Mogrovejo Paz','+51 958 263 940','teresa.mogrovejo@example.com','REFERIDO','carmen','El Naranjal',50000,'CLIENTE',96,'ALTA','Compró dos lotes contiguos en El Naranjal.',140,18,'Documentación'),
 (32,'Gustavo Valencia Rojas','+51 951 590 317',NULL,'FORMULARIO_WEB','luis','Residencial San Isidro',20000,'PROSPECTO',35,'BAJA','Sin respuesta desde el primer contacto.',80,60,'Precio por m²'),
 (33,'Pamela Herrera Llerena','+51 974 027 695','pamela.herrera@example.com','WHATSAPP','diego','Residencial San Isidro',26000,'VISITA_AGENDADA',75,'ALTA','Visita agendada con su pareja.',13,2,'Distancia a la ciudad'),
 (34,'Ricardo Vilca Huamaní','+51 959 418 862',NULL,'LLAMADA','rosa','El Naranjal',35000,'CONTACTADO',68,'MEDIA','Pregunta por acceso de transporte público.',24,6,'Distancia a la ciudad'),
 (35,'Lorena Salas Cornejo','+51 952 846 503','lorena.salas@example.com','ASESOR_VIRTUAL','milagros','Residencial San Isidro',18000,'PROSPECTO',39,'BAJA','Consultó por el chat web; no dejó presupuesto claro.',6,6,'Precio por m²'),
 (36,'Alonso Rivera Chávez','+51 984 193 726',NULL,'REFERIDO','luis','Residencial San Isidro',32000,'CLIENTE',91,'ALTA','Compró el lote F-02 en 12 cuotas.',85,10,'Documentación');

INSERT INTO clientes (nombre, telefono, email, origen, asesor_id, proyecto_id, presupuesto, etapa,
                      score_ia, nivel_score, explicacion_score, creado_en, ultima_interaccion, whatsapp_id)
SELECT s.nombre, s.telefono, s.email, s.origen, u.id, p.id, s.presupuesto, s.etapa, s.score, s.nivel,
       s.explicacion,
       NOW() - make_interval(days => s.dias_creado, hours => (s.clave * 7) % 10),
       NOW() - make_interval(days => s.dias_contacto, hours => (s.clave * 5) % 9),
       CASE WHEN s.origen = 'WHATSAPP' THEN regexp_replace(s.telefono, '[^0-9]', '', 'g') END
FROM semilla_clientes s
JOIN proyectos p ON p.nombre = s.proyecto
LEFT JOIN usuarios u ON u.email = CASE s.asesor
    WHEN 'carmen' THEN 'carmen.valdivia@@@DOMINIO@@'
    WHEN 'rosa' THEN 'rosa.quispe@@@DOMINIO@@'
    WHEN 'luis' THEN 'luis.zegarra@@@DOMINIO@@'
    WHEN 'milagros' THEN 'milagros.chavez@@@DOMINIO@@'
    WHEN 'diego' THEN 'diego.cornejo@@@DOMINIO@@'
END;

-- Tabla auxiliar clave -> id real del cliente.
CREATE TEMP TABLE semilla_map ON COMMIT DROP AS
SELECT s.*, c.id AS cliente_id, c.asesor_id, c.proyecto_id, c.creado_en
FROM semilla_clientes s JOIN clientes c ON c.telefono = s.telefono;

-- 4. Interacciones: primer contacto, seguimiento y el tema que el cliente quiere aclarar.
INSERT INTO interacciones (cliente_id, usuario_id, tipo, resumen, resultado, metadata, ocurrido_en)
SELECT m.cliente_id, m.asesor_id,
       CASE m.origen WHEN 'WHATSAPP' THEN 'WHATSAPP' WHEN 'LLAMADA' THEN 'LLAMADA'
                     WHEN 'ASESOR_VIRTUAL' THEN 'CHAT_IA' ELSE 'NOTA' END,
       CASE m.origen
           WHEN 'WHATSAPP' THEN 'Escribió por WhatsApp preguntando por lotes en ' || m.proyecto || '.'
           WHEN 'LLAMADA' THEN 'Llamó a la oficina para pedir precios de ' || m.proyecto || '.'
           WHEN 'ASESOR_VIRTUAL' THEN 'Consultó por el chat de la web sobre ' || m.proyecto || '.'
           WHEN 'REFERIDO' THEN 'Llegó recomendado por un cliente de ' || m.proyecto || '.'
           ELSE 'Dejó sus datos en el formulario de la web para ' || m.proyecto || '.'
       END,
       'Primer contacto',
       jsonb_build_object('tema', m.tema),
       m.creado_en
FROM semilla_map m;

INSERT INTO interacciones (cliente_id, usuario_id, tipo, resumen, resultado, metadata, ocurrido_en)
SELECT m.cliente_id, m.asesor_id, 'LLAMADA',
       CASE m.tema
           WHEN 'Cuota inicial' THEN 'Llamada para explicar la cuota inicial mínima y los planes de 12 y 24 meses.'
           WHEN 'Tamaño del lote' THEN 'Se revisaron lotes disponibles por metraje y se envió el plano.'
           WHEN 'Distancia a la ciudad' THEN 'Se explicaron rutas de acceso y tiempos desde el centro de Arequipa.'
           WHEN 'Servicios básicos' THEN 'Se informó el estado de agua, luz y desagüe de la habilitación.'
           WHEN 'Documentación' THEN 'Se revisaron requisitos de la minuta y la independización del lote.'
           ELSE 'Se compartió la lista de precios vigente por metro cuadrado.'
       END,
       CASE WHEN m.etapa = 'PROSPECTO' THEN 'Sin respuesta' ELSE 'Interesado' END,
       jsonb_build_object('tema', m.tema, 'duracion_min', 4 + m.clave % 12),
       m.creado_en + (NOW() - m.creado_en) / 3
FROM semilla_map m
WHERE m.etapa <> 'PROSPECTO' OR m.dias_creado > 20;

INSERT INTO interacciones (cliente_id, usuario_id, tipo, resumen, resultado, metadata, ocurrido_en)
SELECT m.cliente_id, m.asesor_id, 'WHATSAPP',
       CASE m.etapa
           WHEN 'PROSPECTO' THEN 'Se le escribió para saber si sigue interesado en ' || m.proyecto || '.'
           WHEN 'CONTACTADO' THEN 'Se le enviaron fotos y la lista de precios de ' || m.proyecto || '.'
           WHEN 'VISITA_AGENDADA' THEN 'Se le recordó la visita y se compartió la ubicación del punto de encuentro.'
           WHEN 'RESERVA' THEN 'Se le envió el borrador de la minuta para revisión.'
           ELSE 'Se le confirmó la recepción de su último pago.'
       END,
       'Seguimiento',
       jsonb_build_object('tema', m.tema),
       NOW() - make_interval(days => m.dias_contacto, hours => (m.clave * 5) % 9)
FROM semilla_map m;

-- 5. Visitas al proyecto.
INSERT INTO visitas (cliente_id, proyecto_id, asesor_id, fecha_inicio, fecha_fin, modalidad, estado, notas)
SELECT m.cliente_id, m.proyecto_id, m.asesor_id,
       date_trunc('day', NOW()) + make_interval(days => 1 + m.clave % 6, hours => 9 + m.clave % 7),
       date_trunc('day', NOW()) + make_interval(days => 1 + m.clave % 6, hours => 10 + m.clave % 7),
       'PRESENCIAL',
       CASE WHEN m.clave % 2 = 0 THEN 'CONFIRMADA' ELSE 'PROGRAMADA' END,
       'Punto de encuentro: oficina de Calle San José 211; traslado al proyecto.'
FROM semilla_map m WHERE m.etapa = 'VISITA_AGENDADA';

INSERT INTO visitas (cliente_id, proyecto_id, asesor_id, fecha_inicio, fecha_fin, modalidad, estado, notas)
SELECT m.cliente_id, m.proyecto_id, m.asesor_id,
       m.creado_en + (NOW() - m.creado_en) / 2,
       m.creado_en + (NOW() - m.creado_en) / 2 + interval '1 hour',
       'PRESENCIAL', 'COMPLETADA', 'Recorrió el proyecto y revisó lotes disponibles.'
FROM semilla_map m WHERE m.etapa IN ('RESERVA', 'CLIENTE');

INSERT INTO interacciones (cliente_id, usuario_id, tipo, resumen, resultado, metadata, ocurrido_en)
SELECT v.cliente_id, v.asesor_id, 'VISITA', 'Visita guiada al proyecto.', 'Completada', '{}'::jsonb, v.fecha_inicio
FROM visitas v WHERE v.estado = 'COMPLETADA';

-- 6. Lote asignado a cada reserva o compra: el n-ésimo lote libre del proyecto, sin repetir.
CREATE TEMP TABLE semilla_lote ON COMMIT DROP AS
WITH compradores AS (
    SELECT m.*, row_number() OVER (PARTITION BY m.proyecto_id ORDER BY m.clave) AS orden
    FROM semilla_map m WHERE m.etapa IN ('RESERVA', 'CLIENTE')
), libres AS (
    SELECT l.id, l.proyecto_id, l.precio_lista,
           row_number() OVER (PARTITION BY l.proyecto_id ORDER BY l.codigo) AS orden
    FROM lotes l WHERE l.estado = 'DISPONIBLE'
)
SELECT c.cliente_id, c.etapa, c.asesor_id, c.creado_en, c.clave, l.id AS lote_id, l.precio_lista
FROM compradores c
JOIN libres l ON l.proyecto_id = c.proyecto_id AND l.orden = c.orden * 3 + 2;

UPDATE lotes l SET estado = CASE s.etapa WHEN 'CLIENTE' THEN 'VENDIDO' ELSE 'RESERVADO' END,
                   updated_at = s.creado_en + (NOW() - s.creado_en) * 0.6
FROM semilla_lote s WHERE l.id = s.lote_id;

-- 7. Oportunidades comerciales (todas las personas en cartera).
INSERT INTO oportunidades (cliente_id, asesor_id, lote_id, etapa, valor_estimado, probabilidad,
                           fecha_cierre_estimada, created_at, updated_at)
SELECT m.cliente_id, m.asesor_id, s.lote_id,
       CASE m.etapa WHEN 'PROSPECTO' THEN 'NUEVA' WHEN 'CONTACTADO' THEN 'CALIFICACION'
                    WHEN 'VISITA_AGENDADA' THEN 'VISITA' WHEN 'RESERVA' THEN 'RESERVA' ELSE 'GANADA' END,
       COALESCE(s.precio_lista, m.presupuesto),
       CASE m.etapa WHEN 'PROSPECTO' THEN 10 WHEN 'CONTACTADO' THEN 30
                    WHEN 'VISITA_AGENDADA' THEN 55 WHEN 'RESERVA' THEN 85 ELSE 100 END,
       (NOW() + make_interval(days => 15 + m.clave % 30))::date,
       m.creado_en,
       CASE WHEN m.etapa IN ('RESERVA', 'CLIENTE') THEN m.creado_en + (NOW() - m.creado_en) * 0.6
            ELSE NOW() - make_interval(days => m.dias_contacto) END
FROM semilla_map m
LEFT JOIN semilla_lote s ON s.cliente_id = m.cliente_id;

-- Prospectos que se perdieron este semestre (para la tasa de conversión).
UPDATE oportunidades o SET etapa = 'PERDIDA', probabilidad = 0,
       motivo_perdida = 'Dejó de responder después de varios seguimientos.'
FROM semilla_map m
WHERE o.cliente_id = m.cliente_id AND m.etapa = 'PROSPECTO' AND m.dias_contacto >= 50;

-- 8. Planes de pago, cuotas y pagos de quienes reservaron o compraron.
INSERT INTO planes_pago (cliente_id, oportunidad_id, monto_total, cuota_inicial, numero_cuotas, tasa_anual, estado, created_at)
SELECT s.cliente_id, o.id, s.precio_lista,
       round(s.precio_lista * 0.2),
       CASE WHEN s.clave % 3 = 0 THEN 12 ELSE 24 END,
       0, 'ACTIVO',
       s.creado_en + (NOW() - s.creado_en) * 0.6
FROM semilla_lote s
JOIN oportunidades o ON o.cliente_id = s.cliente_id;

INSERT INTO cuotas (plan_pago_id, numero, vence_el, monto, pagado, estado, paid_at)
SELECT pp.id, n,
       (date_trunc('month', pp.created_at) + make_interval(months => n, days => 14))::date,
       round((pp.monto_total - pp.cuota_inicial) / pp.numero_cuotas, 2),
       CASE WHEN (date_trunc('month', pp.created_at) + make_interval(months => n, days => 14)) < NOW()
            THEN round((pp.monto_total - pp.cuota_inicial) / pp.numero_cuotas, 2) ELSE 0 END,
       CASE WHEN (date_trunc('month', pp.created_at) + make_interval(months => n, days => 14)) < NOW()
            THEN 'PAGADA' ELSE 'PENDIENTE' END,
       CASE WHEN (date_trunc('month', pp.created_at) + make_interval(months => n, days => 14)) < NOW()
            THEN date_trunc('month', pp.created_at) + make_interval(months => n, days => 12) END
FROM planes_pago pp, generate_series(1, pp.numero_cuotas) AS n;

-- La cuota inicial se registra como una cuota extra ya pagada (pagos necesita una cuota de referencia).
INSERT INTO cuotas (plan_pago_id, numero, vence_el, monto, pagado, estado, paid_at)
SELECT pp.id, pp.numero_cuotas + 1, pp.created_at::date, pp.cuota_inicial, pp.cuota_inicial, 'PAGADA', pp.created_at
FROM planes_pago pp;

INSERT INTO pagos (cuota_id, cliente_id, monto, metodo, referencia, estado, pagado_en)
SELECT c.id, pp.cliente_id, c.pagado,
       (ARRAY['TRANSFERENCIA','YAPE','PLIN','TRANSFERENCIA','EFECTIVO'])[1 + (c.id % 5)::int],
       'OP-' || lpad((100000 + c.id * 37)::text, 7, '0'),
       'CONFIRMADO', c.paid_at
FROM cuotas c JOIN planes_pago pp ON pp.id = c.plan_pago_id
WHERE c.estado = 'PAGADA';

-- La explicación de prioridad de quienes compraron o separaron cita su lote y plan reales.
UPDATE clientes c SET explicacion_score =
    CASE WHEN s.etapa = 'CLIENTE'
         THEN 'Compró el lote ' || l.codigo || ' y paga su plan de ' || pp.numero_cuotas || ' meses al día.'
         ELSE 'Separó el lote ' || l.codigo || ' con S/ ' || to_char(pp.cuota_inicial, 'FM999G999') || '; firma de contrato pendiente.'
    END
FROM semilla_lote s
JOIN lotes l ON l.id = s.lote_id
JOIN planes_pago pp ON pp.cliente_id = s.cliente_id
WHERE c.id = s.cliente_id;

-- 9. Documentos visibles en el portal de cada comprador.
INSERT INTO documentos_cliente (cliente_id, nombre, tipo, almacenamiento_key, mime_type, tamanio_bytes,
                                estado, visible_para_cliente, created_at)
SELECT s.cliente_id, d.nombre, d.tipo, 'clientes/' || s.cliente_id || '/' || d.archivo, 'application/pdf', d.peso,
       CASE WHEN s.etapa = 'RESERVA' AND d.tipo = 'CONTRATO' THEN 'PENDIENTE' ELSE 'VERIFICADO' END,
       TRUE, s.creado_en + (NOW() - s.creado_en) * 0.6
FROM semilla_lote s,
     (VALUES ('Constancia de separación', 'CONSTANCIA', 'constancia-separacion.pdf', 1258291),
             ('Contrato de compraventa', 'CONTRATO', 'contrato-compraventa.pdf', 2936013),
             ('Plano de ubicación del lote', 'PLANO', 'plano-ubicacion.pdf', 860160),
             ('Cronograma de pagos', 'CRONOGRAMA', 'cronograma-pagos.pdf', 430080)) AS d(nombre, tipo, archivo, peso);

-- 10. Conversaciones de WhatsApp de los últimos contactos.
INSERT INTO conversaciones (cliente_id, usuario_id, canal, estado, asunto, ultima_actividad, created_at)
SELECT m.cliente_id, m.asesor_id, 'WHATSAPP', 'ABIERTA', 'Consulta por ' || m.proyecto,
       NOW() - make_interval(days => m.dias_contacto, hours => (m.clave * 5) % 9), m.creado_en
FROM semilla_map m WHERE m.origen = 'WHATSAPP';

INSERT INTO mensajes_conversacion (conversacion_id, autor_usuario_id, autor_tipo, contenido, created_at)
SELECT cv.id, NULL, 'CLIENTE',
       'Hola, quisiera información de los lotes en ' || m.proyecto || '. ¿Qué precio tienen?', m.creado_en
FROM conversaciones cv JOIN semilla_map m ON m.cliente_id = cv.cliente_id;

INSERT INTO mensajes_conversacion (conversacion_id, autor_usuario_id, autor_tipo, contenido, created_at)
SELECT cv.id, m.asesor_id, 'USUARIO',
       'Hola, ' || split_part(m.nombre, ' ', 1) || '. Los lotes en ' || m.proyecto || ' están desde S/ '
           || to_char(p.precio_desde, 'FM999,999') || '. ¿Te gustaría visitarlos este fin de semana?',
       m.creado_en + interval '25 minutes'
FROM conversaciones cv JOIN semilla_map m ON m.cliente_id = cv.cliente_id JOIN proyectos p ON p.id = m.proyecto_id;

INSERT INTO mensajes_conversacion (conversacion_id, autor_usuario_id, autor_tipo, contenido, created_at)
SELECT cv.id, NULL, 'CLIENTE',
       CASE m.tema
           WHEN 'Cuota inicial' THEN '¿Cuánto sería la inicial si lo pago en 24 meses?'
           WHEN 'Servicios básicos' THEN '¿Ya tiene agua y luz?'
           WHEN 'Documentación' THEN '¿Qué documentos necesito para separar?'
           WHEN 'Distancia a la ciudad' THEN '¿Cuánto se demora desde el centro?'
           ELSE 'Gracias, lo voy a conversar con mi familia.'
       END,
       cv.ultima_actividad
FROM conversaciones cv JOIN semilla_map m ON m.cliente_id = cv.cliente_id;

-- 11. Notificaciones recientes para cada asesor.
INSERT INTO notificaciones (usuario_id, tipo, titulo, mensaje, entidad_tipo, entidad_id, leida, created_at)
SELECT m.asesor_id, 'SEGUIMIENTO', 'Seguimiento pendiente',
       split_part(m.nombre, ' ', 1) || ' ' || split_part(m.nombre, ' ', 2) || ' lleva ' || m.dias_contacto
           || ' días sin contacto.',
       'CLIENTE', m.cliente_id, FALSE, NOW() - make_interval(hours => m.clave)
FROM semilla_map m
WHERE m.dias_contacto BETWEEN 5 AND 30 AND m.etapa IN ('CONTACTADO', 'VISITA_AGENDADA') AND m.asesor_id IS NOT NULL;

INSERT INTO notificaciones (usuario_id, tipo, titulo, mensaje, entidad_tipo, entidad_id, leida, created_at)
SELECT v.asesor_id, 'VISITA', 'Visita programada',
       'Visita a ' || p.nombre || ' el ' || to_char(v.fecha_inicio, 'DD/MM') || ' a las ' || to_char(v.fecha_inicio, 'HH24:MI') || '.',
       'CLIENTE', v.cliente_id, FALSE, NOW() - interval '2 hours'
FROM visitas v JOIN proyectos p ON p.id = v.proyecto_id
WHERE v.estado IN ('PROGRAMADA', 'CONFIRMADA') AND v.asesor_id IS NOT NULL;

-- La gerencia recibe las alertas de inventario.
INSERT INTO notificaciones (usuario_id, tipo, titulo, mensaje, entidad_tipo, entidad_id, leida, created_at)
SELECT u.id, 'INVENTARIO', 'Pocas unidades disponibles',
       p.nombre || ' tiene ' || (SELECT count(*) FROM lotes l WHERE l.proyecto_id = p.id AND l.estado = 'DISPONIBLE')
           || ' lotes disponibles.',
       'PROYECTO', p.id, FALSE, NOW() - interval '1 hour'
FROM usuarios u, proyectos p
WHERE u.rol IN ('GERENTE', 'ADMINISTRADOR') AND p.estado_comercial = 'ULTIMOS_LOTES';

-- 12. Disponibilidad del catálogo = lotes realmente disponibles; precio desde = lote más barato libre.
UPDATE proyectos p SET
    unidades_total = (SELECT count(*) FROM lotes l WHERE l.proyecto_id = p.id),
    unidades_disponibles = (SELECT count(*) FROM lotes l WHERE l.proyecto_id = p.id AND l.estado = 'DISPONIBLE'),
    precio_desde = COALESCE((SELECT min(precio_lista) FROM lotes l WHERE l.proyecto_id = p.id AND l.estado = 'DISPONIBLE'), p.precio_desde)
WHERE EXISTS (SELECT 1 FROM lotes l WHERE l.proyecto_id = p.id);
