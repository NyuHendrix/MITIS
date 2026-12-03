BEGIN;

CREATE INDEX contabilidad_configuracion_creado_por_org_idx
    ON public.contabilidad_configuracion (creado_por, organizacion_id)
    WHERE creado_por IS NOT NULL;
CREATE INDEX contabilidad_cuentas_bancarias_cuenta_contable_org_idx
    ON public.contabilidad_cuentas_bancarias (cuenta_contable_id, organizacion_id)
    WHERE cuenta_contable_id IS NOT NULL;
CREATE INDEX contabilidad_declaraciones_periodo_org_idx
    ON public.contabilidad_declaraciones_fiscales (periodo_id, organizacion_id);
CREATE INDEX contabilidad_depreciaciones_org_idx
    ON public.contabilidad_depreciaciones (organizacion_id);
CREATE INDEX contabilidad_documentos_revisado_por_org_idx
    ON public.contabilidad_documentos (revisado_por, organizacion_id)
    WHERE revisado_por IS NOT NULL;
CREATE INDEX contabilidad_nomina_detalle_periodo_org_idx
    ON public.contabilidad_nomina_detalle (nomina_periodo_id, organizacion_id);
CREATE INDEX contabilidad_nomina_periodos_org_idx
    ON public.contabilidad_nomina_periodos (organizacion_id);
CREATE INDEX contabilidad_pagos_creado_por_org_idx
    ON public.contabilidad_pagos (creado_por, organizacion_id)
    WHERE creado_por IS NOT NULL;

COMMIT;
