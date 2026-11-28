-- Trigger para actualizar 'actualizado_en'
CREATE OR REPLACE FUNCTION set_actualizado_en()
RETURNS TRIGGER AS $$
BEGIN
    NEW.actualizado_en = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_organizaciones_actualizado
    BEFORE UPDATE ON organizaciones
    FOR EACH ROW EXECUTE FUNCTION set_actualizado_en();

CREATE TRIGGER trg_usuarios_actualizado
    BEFORE UPDATE ON usuarios
    FOR EACH ROW EXECUTE FUNCTION set_actualizado_en();

CREATE TRIGGER trg_productos_actualizado
    BEFORE UPDATE ON productos
    FOR EACH ROW EXECUTE FUNCTION set_actualizado_en();

-- Trigger de auditoría automática para ventas (ejemplo)
CREATE OR REPLACE FUNCTION auditar_venta()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO auditoria (organizacion_id, usuario_id, accion, entidad, entidad_id, detalle)
    VALUES (
        NEW.organizacion_id,
        NEW.usuario_id,
        TG_OP,
        'venta',
        NEW.id,
        jsonb_build_object('fecha', NEW.fecha, 'precio_total', NEW.precio_total)
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_auditar_venta
    AFTER INSERT OR UPDATE OR DELETE ON ventas
    FOR EACH ROW EXECUTE FUNCTION auditar_venta();