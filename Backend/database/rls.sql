-- Habilitar RLS en todas las tablas de negocio
ALTER TABLE organizaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE productos ENABLE ROW LEVEL SECURITY;
ALTER TABLE ventas ENABLE ROW LEVEL SECURITY;
ALTER TABLE consentimientos ENABLE ROW LEVEL SECURITY;
ALTER TABLE auditoria ENABLE ROW LEVEL SECURITY;

-- Política multi-tenant: cada fila solo es visible para su organización.
-- Se asume que el JWT incluye el claim 'organizacion_id'.
CREATE POLICY tenant_isolation_organizaciones ON organizaciones
    USING (id = current_setting('request.jwt.claims', true)::json->>'organizacion_id');

CREATE POLICY tenant_isolation_usuarios ON usuarios
    USING (organizacion_id = current_setting('request.jwt.claims', true)::json->>'organizacion_id');

CREATE POLICY tenant_isolation_productos ON productos
    USING (organizacion_id = current_setting('request.jwt.claims', true)::json->>'organizacion_id');

CREATE POLICY tenant_isolation_ventas ON ventas
    USING (organizacion_id = current_setting('request.jwt.claims', true)::json->>'organizacion_id');

CREATE POLICY tenant_isolation_consentimientos ON consentimientos
    USING (organizacion_id = current_setting('request.jwt.claims', true)::json->>'organizacion_id');

CREATE POLICY tenant_isolation_auditoria ON auditoria
    USING (organizacion_id = current_setting('request.jwt.claims', true)::json->>'organizacion_id');

-- Políticas de escritura (WITH CHECK) para evitar inserciones cruzadas
CREATE POLICY tenant_insert_ventas ON ventas
    FOR INSERT WITH CHECK (organizacion_id = current_setting('request.jwt.claims', true)::json->>'organizacion_id');

-- TODO(RF-03): replicar para UPDATE/DELETE según operaciones permitidas.