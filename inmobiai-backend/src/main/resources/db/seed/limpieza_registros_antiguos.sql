-- Elimina los registros de prueba que creaba el antiguo perfil "demo-postgres":
-- cuentas *.demo@example.invalid, clientes con teléfono enmascarado (+51 9XX XXX ...)
-- y los proyectos de catálogo inventados que nunca se comercializaron.
-- Solo borra lo que coincide con esos patrones exactos; los datos reales no se tocan.

CREATE TEMP TABLE limpieza_clientes ON COMMIT DROP AS
SELECT id FROM clientes WHERE telefono LIKE '+51 9XX XXX %';

DELETE FROM mensajes_conversacion WHERE conversacion_id IN
    (SELECT id FROM conversaciones WHERE cliente_id IN (SELECT id FROM limpieza_clientes));
DELETE FROM conversaciones WHERE cliente_id IN (SELECT id FROM limpieza_clientes);
DELETE FROM interacciones WHERE cliente_id IN (SELECT id FROM limpieza_clientes);
DELETE FROM visitas WHERE cliente_id IN (SELECT id FROM limpieza_clientes);
DELETE FROM consentimientos WHERE cliente_id IN (SELECT id FROM limpieza_clientes);
DELETE FROM documentos_cliente WHERE cliente_id IN (SELECT id FROM limpieza_clientes);
DELETE FROM pagos WHERE cliente_id IN (SELECT id FROM limpieza_clientes);
DELETE FROM planes_pago WHERE cliente_id IN (SELECT id FROM limpieza_clientes);
DELETE FROM oportunidades WHERE cliente_id IN (SELECT id FROM limpieza_clientes);
DELETE FROM clientes WHERE id IN (SELECT id FROM limpieza_clientes);

CREATE TEMP TABLE limpieza_usuarios ON COMMIT DROP AS
SELECT id FROM usuarios WHERE email LIKE '%.demo@example.invalid';

UPDATE clientes SET asesor_id = NULL WHERE asesor_id IN (SELECT id FROM limpieza_usuarios);
UPDATE conversaciones SET usuario_id = NULL WHERE usuario_id IN (SELECT id FROM limpieza_usuarios);
UPDATE mensajes_conversacion SET autor_usuario_id = NULL WHERE autor_usuario_id IN (SELECT id FROM limpieza_usuarios);
UPDATE interacciones SET usuario_id = NULL WHERE usuario_id IN (SELECT id FROM limpieza_usuarios);
DELETE FROM notificaciones WHERE usuario_id IN (SELECT id FROM limpieza_usuarios);
DELETE FROM usuarios WHERE id IN (SELECT id FROM limpieza_usuarios);

DELETE FROM proyectos p
WHERE p.nombre IN ('Alto La Joya', 'Valle Colorado', 'Pampa de Yura', 'Uchumayo Campiña',
                   'Sachaca Horizonte', 'Terrazas de Tiabaya', 'Mirador de Chiguata')
  AND NOT EXISTS (SELECT 1 FROM clientes c WHERE c.proyecto_id = p.id)
  AND NOT EXISTS (SELECT 1 FROM lotes l WHERE l.proyecto_id = p.id)
  AND NOT EXISTS (SELECT 1 FROM visitas v WHERE v.proyecto_id = p.id)
  AND NOT EXISTS (SELECT 1 FROM chatbot_conocimiento k WHERE k.proyecto_id = p.id);
