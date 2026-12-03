BEGIN;

CREATE TABLE public.contabilidad_configuracion (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL UNIQUE
        REFERENCES public.organizaciones(id) ON DELETE RESTRICT,
    pais char(2) NOT NULL DEFAULT 'CR' CHECK (pais ~ '^[A-Z]{2}$'),
    moneda_funcional char(3) NOT NULL DEFAULT 'CRC'
        CHECK (moneda_funcional ~ '^[A-Z]{3}$'),
    base_contable text NOT NULL DEFAULT 'devengado'
        CHECK (base_contable IN ('devengado', 'efectivo')),
    mes_inicio_fiscal smallint NOT NULL DEFAULT 1
        CHECK (mes_inicio_fiscal BETWEEN 1 AND 12),
    zona_horaria text NOT NULL DEFAULT 'America/Costa_Rica',
    creado_por uuid,
    creado_en timestamptz NOT NULL DEFAULT now(),
    actualizado_en timestamptz NOT NULL DEFAULT now(),
    UNIQUE (id, organizacion_id),
    FOREIGN KEY (creado_por, organizacion_id)
        REFERENCES public.usuarios(id, organizacion_id) ON DELETE SET NULL (creado_por)
);

CREATE TABLE public.contabilidad_periodos (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL
        REFERENCES public.organizaciones(id) ON DELETE RESTRICT,
    anio_fiscal smallint NOT NULL CHECK (anio_fiscal BETWEEN 1900 AND 2200),
    numero_periodo smallint NOT NULL CHECK (numero_periodo BETWEEN 1 AND 366),
    nombre text NOT NULL CHECK (btrim(nombre) <> ''),
    fecha_inicio date NOT NULL,
    fecha_fin date NOT NULL,
    estado text NOT NULL DEFAULT 'abierto'
        CHECK (estado IN ('abierto', 'cerrado')),
    cerrado_por uuid,
    cerrado_en timestamptz,
    creado_en timestamptz NOT NULL DEFAULT now(),
    CHECK (fecha_inicio <= fecha_fin),
    CHECK ((estado = 'abierto' AND cerrado_en IS NULL) OR estado = 'cerrado'),
    UNIQUE (organizacion_id, anio_fiscal, numero_periodo),
    UNIQUE (id, organizacion_id),
    FOREIGN KEY (cerrado_por, organizacion_id)
        REFERENCES public.usuarios(id, organizacion_id) ON DELETE SET NULL (cerrado_por)
);

CREATE TABLE public.contabilidad_cuentas (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL
        REFERENCES public.organizaciones(id) ON DELETE RESTRICT,
    codigo text NOT NULL CHECK (btrim(codigo) <> ''),
    nombre text NOT NULL CHECK (btrim(nombre) <> ''),
    tipo text NOT NULL
        CHECK (tipo IN ('activo', 'pasivo', 'patrimonio', 'ingreso', 'gasto', 'costo')),
    naturaleza text NOT NULL CHECK (naturaleza IN ('deudora', 'acreedora')),
    cuenta_padre_id uuid,
    permite_movimientos boolean NOT NULL DEFAULT true,
    activa boolean NOT NULL DEFAULT true,
    creado_en timestamptz NOT NULL DEFAULT now(),
    actualizado_en timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organizacion_id, codigo),
    UNIQUE (id, organizacion_id),
    FOREIGN KEY (cuenta_padre_id, organizacion_id)
        REFERENCES public.contabilidad_cuentas(id, organizacion_id) ON DELETE RESTRICT,
    CHECK (cuenta_padre_id IS NULL OR cuenta_padre_id <> id)
);

CREATE TABLE public.contabilidad_terceros (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL
        REFERENCES public.organizaciones(id) ON DELETE RESTRICT,
    tipo text NOT NULL
        CHECK (tipo IN ('cliente', 'proveedor', 'empleado', 'institucion', 'otro')),
    nombre_legal text NOT NULL CHECK (btrim(nombre_legal) <> ''),
    tipo_identificacion text,
    identificacion text,
    correo text,
    telefono text,
    codigo_pais char(2) CHECK (codigo_pais IS NULL OR codigo_pais ~ '^[A-Z]{2}$'),
    activo boolean NOT NULL DEFAULT true,
    creado_en timestamptz NOT NULL DEFAULT now(),
    actualizado_en timestamptz NOT NULL DEFAULT now(),
    UNIQUE (id, organizacion_id)
);

CREATE UNIQUE INDEX contabilidad_terceros_identificacion_uq
    ON public.contabilidad_terceros (organizacion_id, tipo_identificacion, identificacion)
    WHERE identificacion IS NOT NULL;
CREATE INDEX contabilidad_terceros_org_idx
    ON public.contabilidad_terceros (organizacion_id, nombre_legal);

CREATE TABLE public.contabilidad_impuestos (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL
        REFERENCES public.organizaciones(id) ON DELETE RESTRICT,
    codigo text NOT NULL CHECK (btrim(codigo) <> ''),
    nombre text NOT NULL CHECK (btrim(nombre) <> ''),
    jurisdiccion char(2) NOT NULL DEFAULT 'CR' CHECK (jurisdiccion ~ '^[A-Z]{2}$'),
    tipo text NOT NULL
        CHECK (tipo IN ('iva', 'renta', 'retencion', 'nomina', 'otro')),
    tasa_porcentual numeric(9, 6) NOT NULL
        CHECK (tasa_porcentual BETWEEN 0 AND 100),
    vigente_desde date NOT NULL,
    vigente_hasta date,
    activo boolean NOT NULL DEFAULT true,
    creado_en timestamptz NOT NULL DEFAULT now(),
    actualizado_en timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organizacion_id, codigo, vigente_desde),
    UNIQUE (id, organizacion_id),
    CHECK (vigente_hasta IS NULL OR vigente_hasta >= vigente_desde)
);

CREATE TABLE public.contabilidad_documentos (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL
        REFERENCES public.organizaciones(id) ON DELETE RESTRICT,
    tercero_id uuid,
    periodo_id uuid,
    tipo text NOT NULL CHECK (tipo IN (
        'factura_venta', 'factura_compra', 'recibo_gasto',
        'nota_credito', 'nota_debito', 'comprobante_nomina', 'otro'
    )),
    numero text NOT NULL CHECK (btrim(numero) <> ''),
    clave_fiscal text,
    fecha_documento date NOT NULL,
    fecha_vencimiento date,
    moneda char(3) NOT NULL CHECK (moneda ~ '^[A-Z]{3}$'),
    tipo_cambio numeric(20, 10) NOT NULL DEFAULT 1 CHECK (tipo_cambio > 0),
    subtotal numeric(18, 4) NOT NULL CHECK (subtotal >= 0),
    descuento_total numeric(18, 4) NOT NULL DEFAULT 0 CHECK (descuento_total >= 0),
    impuesto_total numeric(18, 4) NOT NULL DEFAULT 0 CHECK (impuesto_total >= 0),
    total numeric(18, 4) NOT NULL CHECK (total >= 0),
    estado text NOT NULL DEFAULT 'borrador'
        CHECK (estado IN ('borrador', 'revisado', 'contabilizado', 'anulado')),
    huella_archivo_sha256 text
        CHECK (huella_archivo_sha256 IS NULL OR huella_archivo_sha256 ~ '^[0-9a-f]{64}$'),
    notas text,
    creado_por uuid,
    revisado_por uuid,
    creado_en timestamptz NOT NULL DEFAULT now(),
    actualizado_en timestamptz NOT NULL DEFAULT now(),
    CHECK (fecha_vencimiento IS NULL OR fecha_vencimiento >= fecha_documento),
    CHECK (total = round(subtotal - descuento_total + impuesto_total, 4)),
    UNIQUE (id, organizacion_id),
    FOREIGN KEY (tercero_id, organizacion_id)
        REFERENCES public.contabilidad_terceros(id, organizacion_id) ON DELETE RESTRICT,
    FOREIGN KEY (periodo_id, organizacion_id)
        REFERENCES public.contabilidad_periodos(id, organizacion_id) ON DELETE RESTRICT,
    FOREIGN KEY (creado_por, organizacion_id)
        REFERENCES public.usuarios(id, organizacion_id) ON DELETE SET NULL (creado_por),
    FOREIGN KEY (revisado_por, organizacion_id)
        REFERENCES public.usuarios(id, organizacion_id) ON DELETE SET NULL (revisado_por)
);

CREATE UNIQUE INDEX contabilidad_documentos_numero_uq
    ON public.contabilidad_documentos
        (organizacion_id, tipo, tercero_id, numero)
    WHERE tercero_id IS NOT NULL;
CREATE UNIQUE INDEX contabilidad_documentos_huella_uq
    ON public.contabilidad_documentos (organizacion_id, huella_archivo_sha256)
    WHERE huella_archivo_sha256 IS NOT NULL;

CREATE TABLE public.contabilidad_lineas_documento (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL
        REFERENCES public.organizaciones(id) ON DELETE RESTRICT,
    documento_id uuid NOT NULL,
    cuenta_id uuid,
    impuesto_id uuid,
    descripcion text NOT NULL CHECK (btrim(descripcion) <> ''),
    cantidad numeric(18, 4) NOT NULL CHECK (cantidad > 0),
    precio_unitario numeric(18, 4) NOT NULL CHECK (precio_unitario >= 0),
    descuento numeric(18, 4) NOT NULL DEFAULT 0 CHECK (descuento >= 0),
    base_imponible numeric(18, 4) NOT NULL CHECK (base_imponible >= 0),
    monto_impuesto numeric(18, 4) NOT NULL DEFAULT 0 CHECK (monto_impuesto >= 0),
    total_linea numeric(18, 4) GENERATED ALWAYS AS
        (round(base_imponible + monto_impuesto, 4)) STORED,
    creado_en timestamptz NOT NULL DEFAULT now(),
    CHECK (descuento <= cantidad * precio_unitario),
    CHECK (base_imponible = round(cantidad * precio_unitario - descuento, 4)),
    UNIQUE (id, organizacion_id),
    FOREIGN KEY (documento_id, organizacion_id)
        REFERENCES public.contabilidad_documentos(id, organizacion_id) ON DELETE CASCADE,
    FOREIGN KEY (cuenta_id, organizacion_id)
        REFERENCES public.contabilidad_cuentas(id, organizacion_id) ON DELETE RESTRICT,
    FOREIGN KEY (impuesto_id, organizacion_id)
        REFERENCES public.contabilidad_impuestos(id, organizacion_id) ON DELETE RESTRICT
);

CREATE TABLE public.contabilidad_asientos (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL
        REFERENCES public.organizaciones(id) ON DELETE RESTRICT,
    periodo_id uuid NOT NULL,
    documento_id uuid,
    numero text NOT NULL CHECK (btrim(numero) <> ''),
    fecha_asiento date NOT NULL,
    tipo text NOT NULL DEFAULT 'manual'
        CHECK (tipo IN ('manual', 'documento', 'nomina', 'depreciacion', 'banco', 'cierre', 'reversion')),
    descripcion text NOT NULL CHECK (btrim(descripcion) <> ''),
    estado text NOT NULL DEFAULT 'borrador'
        CHECK (estado IN ('borrador', 'contabilizado', 'anulado')),
    reversa_de_id uuid,
    creado_por uuid,
    contabilizado_por uuid,
    contabilizado_en timestamptz,
    creado_en timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organizacion_id, numero),
    UNIQUE (id, organizacion_id),
    FOREIGN KEY (periodo_id, organizacion_id)
        REFERENCES public.contabilidad_periodos(id, organizacion_id) ON DELETE RESTRICT,
    FOREIGN KEY (documento_id, organizacion_id)
        REFERENCES public.contabilidad_documentos(id, organizacion_id) ON DELETE RESTRICT,
    FOREIGN KEY (reversa_de_id, organizacion_id)
        REFERENCES public.contabilidad_asientos(id, organizacion_id) ON DELETE RESTRICT,
    FOREIGN KEY (creado_por, organizacion_id)
        REFERENCES public.usuarios(id, organizacion_id) ON DELETE SET NULL (creado_por),
    FOREIGN KEY (contabilizado_por, organizacion_id)
        REFERENCES public.usuarios(id, organizacion_id) ON DELETE SET NULL (contabilizado_por)
);

CREATE TABLE public.contabilidad_lineas_asiento (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL
        REFERENCES public.organizaciones(id) ON DELETE RESTRICT,
    asiento_id uuid NOT NULL,
    numero_linea smallint NOT NULL CHECK (numero_linea > 0),
    cuenta_id uuid NOT NULL,
    tercero_id uuid,
    descripcion text,
    debe numeric(18, 4) NOT NULL DEFAULT 0 CHECK (debe >= 0),
    haber numeric(18, 4) NOT NULL DEFAULT 0 CHECK (haber >= 0),
    moneda char(3) NOT NULL CHECK (moneda ~ '^[A-Z]{3}$'),
    tipo_cambio numeric(20, 10) NOT NULL DEFAULT 1 CHECK (tipo_cambio > 0),
    monto_moneda_extranjera numeric(18, 4)
        CHECK (monto_moneda_extranjera IS NULL OR monto_moneda_extranjera >= 0),
    creado_en timestamptz NOT NULL DEFAULT now(),
    CHECK ((debe > 0 AND haber = 0) OR (haber > 0 AND debe = 0)),
    UNIQUE (asiento_id, numero_linea),
    FOREIGN KEY (asiento_id, organizacion_id)
        REFERENCES public.contabilidad_asientos(id, organizacion_id) ON DELETE RESTRICT,
    FOREIGN KEY (cuenta_id, organizacion_id)
        REFERENCES public.contabilidad_cuentas(id, organizacion_id) ON DELETE RESTRICT,
    FOREIGN KEY (tercero_id, organizacion_id)
        REFERENCES public.contabilidad_terceros(id, organizacion_id) ON DELETE RESTRICT
);

CREATE TABLE public.contabilidad_cuentas_bancarias (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL
        REFERENCES public.organizaciones(id) ON DELETE RESTRICT,
    cuenta_contable_id uuid NOT NULL,
    institucion text NOT NULL CHECK (btrim(institucion) <> ''),
    alias text NOT NULL CHECK (btrim(alias) <> ''),
    referencia_enmascarada text,
    moneda char(3) NOT NULL CHECK (moneda ~ '^[A-Z]{3}$'),
    activa boolean NOT NULL DEFAULT true,
    creado_en timestamptz NOT NULL DEFAULT now(),
    actualizado_en timestamptz NOT NULL DEFAULT now(),
    UNIQUE (id, organizacion_id),
    FOREIGN KEY (cuenta_contable_id, organizacion_id)
        REFERENCES public.contabilidad_cuentas(id, organizacion_id) ON DELETE RESTRICT
);

CREATE TABLE public.contabilidad_movimientos_bancarios (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL
        REFERENCES public.organizaciones(id) ON DELETE RESTRICT,
    cuenta_bancaria_id uuid NOT NULL,
    fecha_movimiento date NOT NULL,
    referencia_externa text,
    descripcion text NOT NULL CHECK (btrim(descripcion) <> ''),
    monto numeric(18, 4) NOT NULL CHECK (monto <> 0),
    moneda char(3) NOT NULL CHECK (moneda ~ '^[A-Z]{3}$'),
    estado_conciliacion text NOT NULL DEFAULT 'pendiente'
        CHECK (estado_conciliacion IN ('pendiente', 'conciliado', 'ignorado')),
    asiento_id uuid,
    importado_en timestamptz NOT NULL DEFAULT now(),
    UNIQUE (id, organizacion_id),
    FOREIGN KEY (cuenta_bancaria_id, organizacion_id)
        REFERENCES public.contabilidad_cuentas_bancarias(id, organizacion_id) ON DELETE RESTRICT,
    FOREIGN KEY (asiento_id, organizacion_id)
        REFERENCES public.contabilidad_asientos(id, organizacion_id) ON DELETE RESTRICT
);

CREATE UNIQUE INDEX contabilidad_movimientos_referencia_uq
    ON public.contabilidad_movimientos_bancarios
        (organizacion_id, cuenta_bancaria_id, referencia_externa)
    WHERE referencia_externa IS NOT NULL;

CREATE TABLE public.contabilidad_pagos (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL
        REFERENCES public.organizaciones(id) ON DELETE RESTRICT,
    documento_id uuid NOT NULL,
    cuenta_bancaria_id uuid,
    movimiento_bancario_id uuid,
    fecha_pago date NOT NULL,
    monto numeric(18, 4) NOT NULL CHECK (monto > 0),
    moneda char(3) NOT NULL CHECK (moneda ~ '^[A-Z]{3}$'),
    tipo_cambio numeric(20, 10) NOT NULL DEFAULT 1 CHECK (tipo_cambio > 0),
    metodo text NOT NULL
        CHECK (metodo IN ('efectivo', 'transferencia', 'tarjeta', 'cheque', 'otro')),
    referencia text,
    creado_por uuid,
    creado_en timestamptz NOT NULL DEFAULT now(),
    UNIQUE (id, organizacion_id),
    FOREIGN KEY (documento_id, organizacion_id)
        REFERENCES public.contabilidad_documentos(id, organizacion_id) ON DELETE RESTRICT,
    FOREIGN KEY (cuenta_bancaria_id, organizacion_id)
        REFERENCES public.contabilidad_cuentas_bancarias(id, organizacion_id) ON DELETE RESTRICT,
    FOREIGN KEY (movimiento_bancario_id, organizacion_id)
        REFERENCES public.contabilidad_movimientos_bancarios(id, organizacion_id) ON DELETE RESTRICT,
    FOREIGN KEY (creado_por, organizacion_id)
        REFERENCES public.usuarios(id, organizacion_id) ON DELETE SET NULL (creado_por)
);

CREATE TABLE public.contabilidad_activos_fijos (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL
        REFERENCES public.organizaciones(id) ON DELETE RESTRICT,
    cuenta_activo_id uuid NOT NULL,
    cuenta_depreciacion_acumulada_id uuid NOT NULL,
    cuenta_gasto_depreciacion_id uuid NOT NULL,
    tercero_id uuid,
    codigo text NOT NULL CHECK (btrim(codigo) <> ''),
    descripcion text NOT NULL CHECK (btrim(descripcion) <> ''),
    fecha_adquisicion date NOT NULL,
    fecha_disposicion date,
    costo_adquisicion numeric(18, 4) NOT NULL CHECK (costo_adquisicion >= 0),
    valor_residual numeric(18, 4) NOT NULL DEFAULT 0 CHECK (valor_residual >= 0),
    vida_util_meses integer NOT NULL CHECK (vida_util_meses > 0),
    metodo_depreciacion text NOT NULL
        CHECK (metodo_depreciacion IN ('lineal', 'unidades_produccion', 'otro')),
    moneda char(3) NOT NULL CHECK (moneda ~ '^[A-Z]{3}$'),
    estado text NOT NULL DEFAULT 'activo'
        CHECK (estado IN ('activo', 'dispuesto', 'totalmente_depreciado')),
    creado_en timestamptz NOT NULL DEFAULT now(),
    actualizado_en timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organizacion_id, codigo),
    UNIQUE (id, organizacion_id),
    CHECK (valor_residual <= costo_adquisicion),
    CHECK (fecha_disposicion IS NULL OR fecha_disposicion >= fecha_adquisicion),
    FOREIGN KEY (cuenta_activo_id, organizacion_id)
        REFERENCES public.contabilidad_cuentas(id, organizacion_id) ON DELETE RESTRICT,
    FOREIGN KEY (cuenta_depreciacion_acumulada_id, organizacion_id)
        REFERENCES public.contabilidad_cuentas(id, organizacion_id) ON DELETE RESTRICT,
    FOREIGN KEY (cuenta_gasto_depreciacion_id, organizacion_id)
        REFERENCES public.contabilidad_cuentas(id, organizacion_id) ON DELETE RESTRICT,
    FOREIGN KEY (tercero_id, organizacion_id)
        REFERENCES public.contabilidad_terceros(id, organizacion_id) ON DELETE RESTRICT
);

CREATE TABLE public.contabilidad_depreciaciones (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL
        REFERENCES public.organizaciones(id) ON DELETE RESTRICT,
    activo_id uuid NOT NULL,
    periodo_id uuid NOT NULL,
    asiento_id uuid,
    fecha_desde date NOT NULL,
    fecha_hasta date NOT NULL,
    monto numeric(18, 4) NOT NULL CHECK (monto > 0),
    acumulado numeric(18, 4) NOT NULL CHECK (acumulado > 0),
    creado_en timestamptz NOT NULL DEFAULT now(),
    UNIQUE (activo_id, periodo_id),
    UNIQUE (id, organizacion_id),
    CHECK (fecha_desde <= fecha_hasta),
    FOREIGN KEY (activo_id, organizacion_id)
        REFERENCES public.contabilidad_activos_fijos(id, organizacion_id) ON DELETE RESTRICT,
    FOREIGN KEY (periodo_id, organizacion_id)
        REFERENCES public.contabilidad_periodos(id, organizacion_id) ON DELETE RESTRICT,
    FOREIGN KEY (asiento_id, organizacion_id)
        REFERENCES public.contabilidad_asientos(id, organizacion_id) ON DELETE RESTRICT
);

CREATE TABLE public.contabilidad_nomina_periodos (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL
        REFERENCES public.organizaciones(id) ON DELETE RESTRICT,
    periodo_id uuid NOT NULL,
    fecha_pago date,
    estado text NOT NULL DEFAULT 'borrador'
        CHECK (estado IN ('borrador', 'revisado', 'contabilizado', 'anulado')),
    moneda char(3) NOT NULL CHECK (moneda ~ '^[A-Z]{3}$'),
    creado_por uuid,
    aprobado_por uuid,
    creado_en timestamptz NOT NULL DEFAULT now(),
    UNIQUE (id, organizacion_id),
    FOREIGN KEY (periodo_id, organizacion_id)
        REFERENCES public.contabilidad_periodos(id, organizacion_id) ON DELETE RESTRICT,
    FOREIGN KEY (creado_por, organizacion_id)
        REFERENCES public.usuarios(id, organizacion_id) ON DELETE SET NULL (creado_por),
    FOREIGN KEY (aprobado_por, organizacion_id)
        REFERENCES public.usuarios(id, organizacion_id) ON DELETE SET NULL (aprobado_por)
);

CREATE TABLE public.contabilidad_nomina_detalle (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL
        REFERENCES public.organizaciones(id) ON DELETE RESTRICT,
    nomina_periodo_id uuid NOT NULL,
    empleado_id uuid NOT NULL,
    monto_bruto numeric(18, 4) NOT NULL CHECK (monto_bruto >= 0),
    deducciones_empleado numeric(18, 4) NOT NULL DEFAULT 0
        CHECK (deducciones_empleado >= 0),
    aportes_empleador numeric(18, 4) NOT NULL DEFAULT 0
        CHECK (aportes_empleador >= 0),
    monto_neto numeric(18, 4) NOT NULL CHECK (monto_neto >= 0),
    componentes jsonb NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(componentes) = 'object'),
    creado_en timestamptz NOT NULL DEFAULT now(),
    UNIQUE (nomina_periodo_id, empleado_id),
    FOREIGN KEY (nomina_periodo_id, organizacion_id)
        REFERENCES public.contabilidad_nomina_periodos(id, organizacion_id) ON DELETE CASCADE,
    FOREIGN KEY (empleado_id, organizacion_id)
        REFERENCES public.contabilidad_terceros(id, organizacion_id) ON DELETE RESTRICT,
    CHECK (monto_neto = monto_bruto - deducciones_empleado)
);

CREATE TABLE public.contabilidad_declaraciones_fiscales (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id uuid NOT NULL
        REFERENCES public.organizaciones(id) ON DELETE RESTRICT,
    periodo_id uuid NOT NULL,
    impuesto_id uuid NOT NULL,
    numero_version smallint NOT NULL DEFAULT 1 CHECK (numero_version > 0),
    base_imponible numeric(18, 4) NOT NULL DEFAULT 0 CHECK (base_imponible >= 0),
    impuesto_calculado numeric(18, 4) NOT NULL DEFAULT 0 CHECK (impuesto_calculado >= 0),
    creditos numeric(18, 4) NOT NULL DEFAULT 0 CHECK (creditos >= 0),
    saldo_pagar numeric(18, 4) NOT NULL DEFAULT 0,
    fecha_vencimiento date,
    estado text NOT NULL DEFAULT 'borrador'
        CHECK (estado IN ('borrador', 'revisada', 'presentada', 'aceptada', 'rechazada')),
    referencia_presentacion text,
    presentada_en timestamptz,
    preparada_por uuid,
    aprobada_por uuid,
    creado_en timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organizacion_id, periodo_id, impuesto_id, numero_version),
    UNIQUE (id, organizacion_id),
    CHECK (saldo_pagar = impuesto_calculado - creditos),
    CHECK (
        (estado IN ('presentada', 'aceptada', 'rechazada') AND presentada_en IS NOT NULL)
        OR estado IN ('borrador', 'revisada')
    ),
    FOREIGN KEY (periodo_id, organizacion_id)
        REFERENCES public.contabilidad_periodos(id, organizacion_id) ON DELETE RESTRICT,
    FOREIGN KEY (impuesto_id, organizacion_id)
        REFERENCES public.contabilidad_impuestos(id, organizacion_id) ON DELETE RESTRICT,
    FOREIGN KEY (preparada_por, organizacion_id)
        REFERENCES public.usuarios(id, organizacion_id) ON DELETE SET NULL (preparada_por),
    FOREIGN KEY (aprobada_por, organizacion_id)
        REFERENCES public.usuarios(id, organizacion_id) ON DELETE SET NULL (aprobada_por)
);

CREATE INDEX contabilidad_periodos_org_fechas_idx
    ON public.contabilidad_periodos (organizacion_id, fecha_inicio, fecha_fin);
CREATE INDEX contabilidad_periodos_cerrado_por_idx
    ON public.contabilidad_periodos (cerrado_por, organizacion_id)
    WHERE cerrado_por IS NOT NULL;
CREATE INDEX contabilidad_cuentas_org_padre_idx
    ON public.contabilidad_cuentas (organizacion_id, cuenta_padre_id);
CREATE INDEX contabilidad_documentos_tercero_idx
    ON public.contabilidad_documentos (tercero_id, organizacion_id)
    WHERE tercero_id IS NOT NULL;
CREATE INDEX contabilidad_documentos_periodo_idx
    ON public.contabilidad_documentos (periodo_id, organizacion_id)
    WHERE periodo_id IS NOT NULL;
CREATE INDEX contabilidad_documentos_org_fecha_idx
    ON public.contabilidad_documentos (organizacion_id, fecha_documento DESC);
CREATE INDEX contabilidad_documentos_org_estado_idx
    ON public.contabilidad_documentos (organizacion_id, estado, fecha_documento DESC);
CREATE INDEX contabilidad_lineas_documento_documento_idx
    ON public.contabilidad_lineas_documento (documento_id, organizacion_id);
CREATE INDEX contabilidad_lineas_documento_org_idx
    ON public.contabilidad_lineas_documento (organizacion_id, documento_id);
CREATE INDEX contabilidad_lineas_documento_cuenta_idx
    ON public.contabilidad_lineas_documento (cuenta_id, organizacion_id)
    WHERE cuenta_id IS NOT NULL;
CREATE INDEX contabilidad_lineas_documento_impuesto_idx
    ON public.contabilidad_lineas_documento (impuesto_id, organizacion_id)
    WHERE impuesto_id IS NOT NULL;
CREATE INDEX contabilidad_asientos_org_fecha_idx
    ON public.contabilidad_asientos (organizacion_id, fecha_asiento DESC);
CREATE INDEX contabilidad_asientos_org_periodo_estado_idx
    ON public.contabilidad_asientos (organizacion_id, periodo_id, estado);
CREATE INDEX contabilidad_asientos_documento_idx
    ON public.contabilidad_asientos (documento_id, organizacion_id)
    WHERE documento_id IS NOT NULL;
CREATE INDEX contabilidad_asientos_reversa_idx
    ON public.contabilidad_asientos (reversa_de_id, organizacion_id)
    WHERE reversa_de_id IS NOT NULL;
CREATE INDEX contabilidad_asientos_creado_por_idx
    ON public.contabilidad_asientos (creado_por, organizacion_id)
    WHERE creado_por IS NOT NULL;
CREATE INDEX contabilidad_asientos_contabilizado_por_idx
    ON public.contabilidad_asientos (contabilizado_por, organizacion_id)
    WHERE contabilizado_por IS NOT NULL;
CREATE INDEX contabilidad_lineas_asiento_asiento_idx
    ON public.contabilidad_lineas_asiento (asiento_id, organizacion_id);
CREATE INDEX contabilidad_lineas_asiento_cuenta_idx
    ON public.contabilidad_lineas_asiento (organizacion_id, cuenta_id);
CREATE INDEX contabilidad_lineas_asiento_tercero_idx
    ON public.contabilidad_lineas_asiento (tercero_id, organizacion_id)
    WHERE tercero_id IS NOT NULL;
CREATE INDEX contabilidad_cuentas_bancarias_org_idx
    ON public.contabilidad_cuentas_bancarias (organizacion_id, alias);
CREATE INDEX contabilidad_movimientos_bancarios_org_fecha_idx
    ON public.contabilidad_movimientos_bancarios
        (organizacion_id, cuenta_bancaria_id, fecha_movimiento DESC);
CREATE INDEX contabilidad_movimientos_asiento_idx
    ON public.contabilidad_movimientos_bancarios (asiento_id, organizacion_id)
    WHERE asiento_id IS NOT NULL;
CREATE INDEX contabilidad_pagos_documento_idx
    ON public.contabilidad_pagos (documento_id, organizacion_id, fecha_pago);
CREATE INDEX contabilidad_pagos_org_fecha_idx
    ON public.contabilidad_pagos (organizacion_id, fecha_pago DESC);
CREATE INDEX contabilidad_pagos_cuenta_bancaria_idx
    ON public.contabilidad_pagos (cuenta_bancaria_id, organizacion_id)
    WHERE cuenta_bancaria_id IS NOT NULL;
CREATE INDEX contabilidad_pagos_movimiento_idx
    ON public.contabilidad_pagos (movimiento_bancario_id, organizacion_id)
    WHERE movimiento_bancario_id IS NOT NULL;
CREATE INDEX contabilidad_activos_cuenta_idx
    ON public.contabilidad_activos_fijos (cuenta_activo_id, organizacion_id);
CREATE INDEX contabilidad_activos_depreciacion_acumulada_idx
    ON public.contabilidad_activos_fijos
        (cuenta_depreciacion_acumulada_id, organizacion_id);
CREATE INDEX contabilidad_activos_gasto_depreciacion_idx
    ON public.contabilidad_activos_fijos (cuenta_gasto_depreciacion_id, organizacion_id);
CREATE INDEX contabilidad_activos_tercero_idx
    ON public.contabilidad_activos_fijos (tercero_id, organizacion_id)
    WHERE tercero_id IS NOT NULL;
CREATE INDEX contabilidad_depreciaciones_activo_idx
    ON public.contabilidad_depreciaciones (activo_id, organizacion_id, fecha_desde);
CREATE INDEX contabilidad_depreciaciones_periodo_idx
    ON public.contabilidad_depreciaciones (periodo_id, organizacion_id);
CREATE INDEX contabilidad_depreciaciones_asiento_idx
    ON public.contabilidad_depreciaciones (asiento_id, organizacion_id)
    WHERE asiento_id IS NOT NULL;
CREATE INDEX contabilidad_nomina_periodos_periodo_idx
    ON public.contabilidad_nomina_periodos (periodo_id, organizacion_id);
CREATE INDEX contabilidad_nomina_periodos_creado_por_idx
    ON public.contabilidad_nomina_periodos (creado_por, organizacion_id)
    WHERE creado_por IS NOT NULL;
CREATE INDEX contabilidad_nomina_periodos_aprobado_por_idx
    ON public.contabilidad_nomina_periodos (aprobado_por, organizacion_id)
    WHERE aprobado_por IS NOT NULL;
CREATE INDEX contabilidad_nomina_detalle_empleado_idx
    ON public.contabilidad_nomina_detalle (organizacion_id, empleado_id);
CREATE INDEX contabilidad_declaraciones_org_estado_idx
    ON public.contabilidad_declaraciones_fiscales (organizacion_id, estado, creado_en DESC);
CREATE INDEX contabilidad_declaraciones_impuesto_idx
    ON public.contabilidad_declaraciones_fiscales (impuesto_id, organizacion_id);
CREATE INDEX contabilidad_declaraciones_preparada_por_idx
    ON public.contabilidad_declaraciones_fiscales (preparada_por, organizacion_id)
    WHERE preparada_por IS NOT NULL;
CREATE INDEX contabilidad_declaraciones_aprobada_por_idx
    ON public.contabilidad_declaraciones_fiscales (aprobada_por, organizacion_id)
    WHERE aprobada_por IS NOT NULL;

CREATE OR REPLACE FUNCTION mitis_private.validar_asiento_contable()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    lineas bigint;
    total_debe numeric(18, 4);
    total_haber numeric(18, 4);
    inicio_periodo date;
    fin_periodo date;
    estado_periodo text;
BEGIN
    IF TG_OP = 'DELETE' THEN
        IF OLD.estado = 'contabilizado' THEN
            RAISE EXCEPTION 'Un documento contabilizado no se puede eliminar.'
                USING ERRCODE = '23514';
        END IF;
        RETURN OLD;
    END IF;

    IF TG_OP = 'INSERT' AND NEW.estado <> 'borrador' THEN
        RAISE EXCEPTION 'Un asiento debe crearse en borrador antes de contabilizarse.'
            USING ERRCODE = '23514';
    END IF;

    IF TG_OP = 'UPDATE' AND OLD.estado = 'contabilizado'
       AND NEW IS DISTINCT FROM OLD THEN
        RAISE EXCEPTION 'Un asiento contabilizado es inmutable; registre una reversión.'
            USING ERRCODE = '23514';
    END IF;

    SELECT fecha_inicio, fecha_fin, estado
    INTO inicio_periodo, fin_periodo, estado_periodo
    FROM public.contabilidad_periodos
    WHERE id = NEW.periodo_id AND organizacion_id = NEW.organizacion_id
    FOR UPDATE;

    IF NOT FOUND OR NEW.fecha_asiento NOT BETWEEN inicio_periodo AND fin_periodo THEN
        RAISE EXCEPTION 'La fecha del asiento debe estar dentro de su periodo contable.'
            USING ERRCODE = '23514';
    END IF;

    IF estado_periodo <> 'abierto' THEN
        RAISE EXCEPTION 'No se permiten asientos en un periodo cerrado.'
            USING ERRCODE = '23514';
    END IF;

    IF NEW.estado = 'contabilizado' THEN
        SELECT COUNT(*), COALESCE(SUM(debe), 0), COALESCE(SUM(haber), 0)
        INTO lineas, total_debe, total_haber
        FROM public.contabilidad_lineas_asiento
        WHERE asiento_id = NEW.id AND organizacion_id = NEW.organizacion_id;

        IF lineas < 2 OR total_debe <> total_haber THEN
            RAISE EXCEPTION 'El asiento requiere al menos dos lineas y debe estar balanceado.'
                USING ERRCODE = '23514';
        END IF;
        IF EXISTS (
            SELECT 1
            FROM public.contabilidad_lineas_asiento AS linea
            JOIN public.contabilidad_cuentas AS cuenta
              ON cuenta.id = linea.cuenta_id
             AND cuenta.organizacion_id = linea.organizacion_id
            WHERE linea.asiento_id = NEW.id
              AND linea.organizacion_id = NEW.organizacion_id
              AND (NOT cuenta.activa OR NOT cuenta.permite_movimientos)
        ) THEN
            RAISE EXCEPTION 'El asiento contiene una cuenta inactiva o de agrupacion.'
                USING ERRCODE = '23514';
        END IF;
        NEW.contabilizado_en := COALESCE(NEW.contabilizado_en, now());
    END IF;

    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION mitis_private.validar_documento_contable()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    lineas bigint;
    base_total numeric(18, 4);
    impuesto_total numeric(18, 4);
    total_documento numeric(18, 4);
BEGIN
    IF TG_OP = 'INSERT' AND NEW.estado <> 'borrador' THEN
        RAISE EXCEPTION 'Un documento debe crearse como borrador antes de revisarse.'
            USING ERRCODE = '23514';
    END IF;

    IF TG_OP = 'UPDATE' AND OLD.estado = 'contabilizado'
       AND NEW IS DISTINCT FROM OLD THEN
        RAISE EXCEPTION 'Un documento contabilizado es inmutable.'
            USING ERRCODE = '23514';
    END IF;

    IF NEW.estado = 'contabilizado' THEN
        SELECT COUNT(*), COALESCE(SUM(base_imponible), 0),
               COALESCE(SUM(monto_impuesto), 0), COALESCE(SUM(total_linea), 0)
        INTO lineas, base_total, impuesto_total, total_documento
        FROM public.contabilidad_lineas_documento
        WHERE documento_id = NEW.id AND organizacion_id = NEW.organizacion_id;

        IF lineas = 0
           OR base_total <> NEW.subtotal - NEW.descuento_total
           OR impuesto_total <> NEW.impuesto_total
           OR total_documento <> NEW.total THEN
            RAISE EXCEPTION 'Los totales del documento deben coincidir con sus lineas.'
                USING ERRCODE = '23514';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION mitis_private.proteger_lineas_documento_contable()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    documento_id_actual uuid;
    organizacion_actual uuid;
    estado_documento text;
BEGIN
    IF TG_OP = 'UPDATE'
       AND (NEW.documento_id <> OLD.documento_id
            OR NEW.organizacion_id <> OLD.organizacion_id) THEN
        RAISE EXCEPTION 'No se puede mover una linea a otro documento.'
            USING ERRCODE = '23514';
    END IF;

    IF TG_OP = 'DELETE' THEN
        documento_id_actual := OLD.documento_id;
        organizacion_actual := OLD.organizacion_id;
    ELSE
        documento_id_actual := NEW.documento_id;
        organizacion_actual := NEW.organizacion_id;
    END IF;

    SELECT estado INTO estado_documento
    FROM public.contabilidad_documentos
    WHERE id = documento_id_actual AND organizacion_id = organizacion_actual
    FOR UPDATE;

    IF NOT FOUND AND TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    IF estado_documento IS DISTINCT FROM 'borrador'
       AND estado_documento IS DISTINCT FROM 'revisado' THEN
        RAISE EXCEPTION 'Solo se pueden modificar lineas de documentos no contabilizados.'
            USING ERRCODE = '23514';
    END IF;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION mitis_private.proteger_lineas_asiento_contable()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    asiento_id_actual uuid;
    organizacion_actual uuid;
    estado_asiento text;
BEGIN
    IF TG_OP = 'UPDATE'
       AND (NEW.asiento_id <> OLD.asiento_id
            OR NEW.organizacion_id <> OLD.organizacion_id) THEN
        RAISE EXCEPTION 'No se puede mover una linea a otro asiento.'
            USING ERRCODE = '23514';
    END IF;

    IF TG_OP = 'DELETE' THEN
        asiento_id_actual := OLD.asiento_id;
        organizacion_actual := OLD.organizacion_id;
    ELSE
        asiento_id_actual := NEW.asiento_id;
        organizacion_actual := NEW.organizacion_id;
    END IF;

    SELECT estado INTO estado_asiento
    FROM public.contabilidad_asientos
    WHERE id = asiento_id_actual AND organizacion_id = organizacion_actual
    FOR UPDATE;

    IF estado_asiento IS DISTINCT FROM 'borrador' THEN
        RAISE EXCEPTION 'Solo se pueden modificar lineas de asientos en borrador.'
            USING ERRCODE = '23514';
    END IF;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION mitis_private.proteger_cierre_periodo_contable()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF OLD.estado = 'cerrado' AND NEW.estado <> OLD.estado THEN
        RAISE EXCEPTION 'Un periodo cerrado no se puede reabrir.'
            USING ERRCODE = '23514';
    END IF;

    IF NEW.estado = 'cerrado' AND OLD.estado <> 'cerrado'
       AND EXISTS (
           SELECT 1
           FROM public.contabilidad_asientos
           WHERE periodo_id = NEW.id
             AND organizacion_id = NEW.organizacion_id
             AND estado = 'borrador'
       ) THEN
        RAISE EXCEPTION 'No se puede cerrar un periodo con asientos en borrador.'
            USING ERRCODE = '23514';
    END IF;

    IF NEW.estado = 'cerrado' THEN
        NEW.cerrado_en := COALESCE(NEW.cerrado_en, now());
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER contabilidad_asientos_validar
    BEFORE INSERT OR UPDATE ON public.contabilidad_asientos
    FOR EACH ROW EXECUTE FUNCTION mitis_private.validar_asiento_contable();

CREATE TRIGGER contabilidad_documentos_validar
    BEFORE INSERT OR UPDATE OR DELETE ON public.contabilidad_documentos
    FOR EACH ROW EXECUTE FUNCTION mitis_private.validar_documento_contable();

CREATE TRIGGER contabilidad_lineas_documento_proteger
    BEFORE INSERT OR UPDATE OR DELETE ON public.contabilidad_lineas_documento
    FOR EACH ROW EXECUTE FUNCTION mitis_private.proteger_lineas_documento_contable();

CREATE TRIGGER contabilidad_lineas_asiento_proteger
    BEFORE INSERT OR UPDATE OR DELETE ON public.contabilidad_lineas_asiento
    FOR EACH ROW EXECUTE FUNCTION mitis_private.proteger_lineas_asiento_contable();

CREATE TRIGGER contabilidad_periodos_proteger_cierre
    BEFORE UPDATE ON public.contabilidad_periodos
    FOR EACH ROW EXECUTE FUNCTION mitis_private.proteger_cierre_periodo_contable();

CREATE TRIGGER contabilidad_configuracion_actualizado
    BEFORE UPDATE ON public.contabilidad_configuracion
    FOR EACH ROW EXECUTE FUNCTION mitis_private.set_actualizado_en();
CREATE TRIGGER contabilidad_cuentas_actualizado
    BEFORE UPDATE ON public.contabilidad_cuentas
    FOR EACH ROW EXECUTE FUNCTION mitis_private.set_actualizado_en();
CREATE TRIGGER contabilidad_terceros_actualizado
    BEFORE UPDATE ON public.contabilidad_terceros
    FOR EACH ROW EXECUTE FUNCTION mitis_private.set_actualizado_en();
CREATE TRIGGER contabilidad_impuestos_actualizado
    BEFORE UPDATE ON public.contabilidad_impuestos
    FOR EACH ROW EXECUTE FUNCTION mitis_private.set_actualizado_en();
CREATE TRIGGER contabilidad_documentos_actualizado
    BEFORE UPDATE ON public.contabilidad_documentos
    FOR EACH ROW EXECUTE FUNCTION mitis_private.set_actualizado_en();
CREATE TRIGGER contabilidad_cuentas_bancarias_actualizado
    BEFORE UPDATE ON public.contabilidad_cuentas_bancarias
    FOR EACH ROW EXECUTE FUNCTION mitis_private.set_actualizado_en();
CREATE TRIGGER contabilidad_activos_actualizado
    BEFORE UPDATE ON public.contabilidad_activos_fijos
    FOR EACH ROW EXECUTE FUNCTION mitis_private.set_actualizado_en();

REVOKE ALL ON FUNCTION mitis_private.validar_asiento_contable()
    FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION mitis_private.validar_documento_contable()
    FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION mitis_private.proteger_lineas_documento_contable()
    FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION mitis_private.proteger_lineas_asiento_contable()
    FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION mitis_private.proteger_cierre_periodo_contable()
    FROM PUBLIC, anon, authenticated;

DO $$
DECLARE
    tabla record;
BEGIN
    FOR tabla IN
        SELECT *
        FROM (VALUES
            ('contabilidad_configuracion', ARRAY['admin', 'analista', 'auditor']::text[]),
            ('contabilidad_periodos', ARRAY['admin', 'analista', 'auditor']::text[]),
            ('contabilidad_cuentas', ARRAY['admin', 'analista', 'auditor']::text[]),
            ('contabilidad_terceros', ARRAY['admin', 'auditor']::text[]),
            ('contabilidad_impuestos', ARRAY['admin', 'analista', 'auditor']::text[]),
            ('contabilidad_documentos', ARRAY['admin', 'analista', 'auditor']::text[]),
            ('contabilidad_lineas_documento', ARRAY['admin', 'analista', 'auditor']::text[]),
            ('contabilidad_asientos', ARRAY['admin', 'analista', 'auditor']::text[]),
            ('contabilidad_lineas_asiento', ARRAY['admin', 'analista', 'auditor']::text[]),
            ('contabilidad_cuentas_bancarias', ARRAY['admin', 'auditor']::text[]),
            ('contabilidad_movimientos_bancarios', ARRAY['admin', 'analista', 'auditor']::text[]),
            ('contabilidad_pagos', ARRAY['admin', 'analista', 'auditor']::text[]),
            ('contabilidad_activos_fijos', ARRAY['admin', 'analista', 'auditor']::text[]),
            ('contabilidad_depreciaciones', ARRAY['admin', 'analista', 'auditor']::text[]),
            ('contabilidad_nomina_periodos', ARRAY['admin']::text[]),
            ('contabilidad_nomina_detalle', ARRAY['admin']::text[]),
            ('contabilidad_declaraciones_fiscales', ARRAY['admin', 'analista', 'auditor']::text[])
        ) AS politicas(nombre_tabla, roles_lectura)
    LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tabla.nombre_tabla);
        EXECUTE format(
            'REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated',
            tabla.nombre_tabla
        );
        EXECUTE format(
            'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO authenticated',
            tabla.nombre_tabla
        );
        EXECUTE format(
            'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated
             USING (mitis_private.has_organization_role(organizacion_id, %L::text[]))',
            tabla.nombre_tabla || '_tenant_select',
            tabla.nombre_tabla,
            tabla.roles_lectura::text
        );
        EXECUTE format(
            'CREATE POLICY %I ON public.%I FOR INSERT TO authenticated
             WITH CHECK (mitis_private.has_organization_role(organizacion_id, ARRAY[''admin'']))',
            tabla.nombre_tabla || '_admin_insert',
            tabla.nombre_tabla
        );
        EXECUTE format(
            'CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated
             USING (mitis_private.has_organization_role(organizacion_id, ARRAY[''admin'']))
             WITH CHECK (mitis_private.has_organization_role(organizacion_id, ARRAY[''admin'']))',
            tabla.nombre_tabla || '_admin_update',
            tabla.nombre_tabla
        );
        EXECUTE format(
            'CREATE POLICY %I ON public.%I FOR DELETE TO authenticated
             USING (mitis_private.has_organization_role(organizacion_id, ARRAY[''admin'']))',
            tabla.nombre_tabla || '_admin_delete',
            tabla.nombre_tabla
        );
    END LOOP;
END;
$$;

COMMIT;