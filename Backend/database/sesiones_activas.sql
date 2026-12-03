-- Tabla de sesiones activas para autenticación con cookies opacas HttpOnly
-- Requisito: RNF-06; referencia: ../docs/security-authentication.md

CREATE TABLE IF NOT EXISTS sesiones_activas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  organizacion_id UUID NOT NULL,
  rol VARCHAR(50) NOT NULL,
  creada_en TIMESTAMPTZ DEFAULT now(),
  expira_en TIMESTAMPTZ NOT NULL,
  ultima_uso TIMESTAMPTZ DEFAULT now(),
  ip_hash TEXT,
  ua_hash TEXT,
  activa BOOLEAN DEFAULT true
);

CREATE INDEX IF NOT EXISTS idx_sesiones_activas_usuario ON sesiones_activas(usuario_id, activa);
CREATE INDEX IF NOT EXISTS idx_sesiones_activas_expira ON sesiones_activas(expira_en) WHERE activa = true;

-- Función para limpiar sesiones expiradas (puede llamarse periódicamente o desde un cron)
CREATE OR REPLACE FUNCTION limpiar_sesiones_expiradas()
RETURNS integer AS $$
DECLARE
  eliminadas integer;
BEGIN
  DELETE FROM sesiones_activas WHERE expira_en < now() AND activa = true;
  GET DIAGNOSTICS eliminadas = ROW_COUNT;
  RETURN eliminadas;
END;
$$ LANGUAGE plpgsql;
