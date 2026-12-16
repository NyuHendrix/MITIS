# Base de datos MITIS

PostgreSQL es el modelo persistente del sistema. La migración versionada se
encuentra en [`supabase/migrations`](../supabase/migrations) y los datos de
prueba reproducibles en [`supabase/seed.sql`](../supabase/seed.sql).

## Diagrama entidad-relacion

```mermaid
erDiagram
    ORGANIZACIONES ||--o{ USUARIOS : contiene
    ROLES ||--o{ USUARIOS : asigna
    AUTH_USERS o|--o| USUARIOS : vincula
    ORGANIZACIONES ||--o{ PRODUCTOS : cataloga
    ORGANIZACIONES ||--o{ CARGAS_CSV : recibe
    USUARIOS o|--o{ CARGAS_CSV : carga
    ORGANIZACIONES ||--o{ VENTAS : registra
    CARGAS_CSV o|--o{ VENTAS : importa
    PRODUCTOS o|--o{ VENTAS : clasifica
    CANALES o|--o{ VENTAS : identifica
    USUARIOS o|--o{ VENTAS : registra
    AGENTES ||--o{ BITACORA_AGENTE : ejecuta
    USUARIOS o|--o{ BITACORA_AGENTE : solicita
    ORGANIZACIONES ||--o{ BITACORA_AGENTE : aísla
    ORGANIZACIONES ||--o{ BITACORA_INTEGRACION : aísla
    USUARIOS ||--o{ CONSENTIMIENTOS : otorga
    ORGANIZACIONES ||--o{ CONSENTIMIENTOS : aísla
    USUARIOS ||--o{ SOLICITUDES_ELIMINACION : solicita
    USUARIOS ||--o{ REPORTES_GENERADOS : genera
    ORGANIZACIONES ||--o{ REPORTES_GENERADOS : aísla
    ORGANIZACIONES ||--o{ AUDITORIA : conserva
    USUARIOS o|--o{ AUDITORIA : origina

    ORGANIZACIONES {
        uuid id PK
        text nombre
        text identificacion_legal UK
        varchar auth0_org_id UK
        timestamptz creado_en
        timestamptz actualizado_en
    }
    ROLES {
        smallint id_rol PK
        text codigo UK
        text nombre UK
        text descripcion
    }
    USUARIOS {
        uuid id PK
        uuid organizacion_id FK
        smallint id_rol FK
        uuid auth_user_id FK_UK
        text email UK
        text password_hash
        boolean activo
        timestamptz creado_en
        timestamptz actualizado_en
    }
    PRODUCTOS {
        uuid id PK
        uuid organizacion_id FK
        text nombre
        text categoria
        numeric precio_unitario
        numeric costo_unitario
        timestamptz creado_en
        timestamptz actualizado_en
    }
    CARGAS_CSV {
        uuid id PK
        uuid organizacion_id FK
        uuid usuario_id FK
        varchar archivo
        integer filas_validas
        varchar estado
        jsonb errores
        timestamptz creado_en
        timestamptz actualizado_en
    }
    VENTAS {
        uuid id PK
        uuid organizacion_id FK
        uuid carga_id FK
        uuid producto_id FK
        smallint canal_id FK
        uuid usuario_id FK
        date fecha
        integer cantidad
        numeric precio_unitario
        numeric costo_unitario
        numeric precio_total
        text origen
        timestamptz creado_en
    }
    CANALES {
        smallint id_canal PK
        text codigo UK
        text nombre UK
    }
    AGENTES {
        smallint id_agente PK
        text codigo UK
        text nombre UK
        text proposito
        text proveedor_ia
        boolean activo
    }
    BITACORA_AGENTE {
        uuid id PK
        uuid organizacion_id FK
        smallint id_agente FK
        uuid usuario_id FK
        text entrada_resumen
        text salida_resumen
        text resultado
        integer duracion_ms
        timestamptz fecha
    }
    BITACORA_INTEGRACION {
        uuid id PK
        uuid organizacion_id FK
        varchar fuente
        text resultado
        integer duracion_ms
        jsonb detalle
        timestamptz fecha
    }
    CONSENTIMIENTOS {
        uuid id PK
        uuid organizacion_id FK
        uuid usuario_id FK
        text finalidad
        text tipo
        boolean otorgado
        timestamptz fecha_otorgamiento
        timestamptz fecha_revocacion
        varchar version_terminos
        boolean anonimizado
        timestamptz creado_en
    }
    SOLICITUDES_ELIMINACION {
        uuid id PK
        uuid organizacion_id FK
        uuid usuario_id FK
        varchar estado
        timestamptz fecha_solicitud
        timestamptz fecha_resuelta
        uuid resuelta_por FK
        text notas_resolucion
    }
    REPORTES_GENERADOS {
        uuid id PK
        uuid organizacion_id FK
        uuid usuario_id FK
        text consulta
        text url_almacenamiento
        timestamptz creado_en
        timestamptz fecha_expiracion
    }
    AUDITORIA {
        uuid id PK
        uuid organizacion_id FK
        uuid usuario_id FK
        text accion
        text entidad
        uuid entidad_id
        jsonb detalle
        timestamptz creado_en
    }
    AUTH_USERS {
        uuid id PK
    }
```

`BITACORA_AGENTE` resuelve la relacion N:M entre usuarios y agentes: cada usuario
puede solicitar ejecuciones de varios agentes y cada agente puede atender a
varios usuarios. La relacion usuario-organizacion es N:1; rol-usuario tambien
es N:1. `auth_user_id` es opcional y unico para vincular una cuenta de Supabase
Auth sin duplicar identidades. El trigger de alta requiere `organizacion_id` y
`rol` en `raw_app_meta_data`, que solo debe establecer un proceso de servidor
confiable; reutiliza el hash de contrasena de Supabase Auth para el login MITIS.

## Esquema contable

La migracion
[`20261203200142_add_accounting_core_tables.sql`](../supabase/migrations/20261203200142_add_accounting_core_tables.sql)
agrega un modelo multi-tenant para el libro mayor y los documentos que respaldan
un cierre. Todas las tablas llevan `organizacion_id`; las relaciones usan claves
compuestas para impedir referencias entre organizaciones.

| Tabla | Columnas principales |
|---|---|
| `contabilidad_configuracion` | `pais`, `moneda_funcional`, `base_contable`, `mes_inicio_fiscal`, `zona_horaria`, `creado_por`. |
| `contabilidad_periodos` | `anio_fiscal`, `numero_periodo`, `fecha_inicio`, `fecha_fin`, `estado`, `cerrado_por`, `cerrado_en`. |
| `contabilidad_cuentas` | `codigo`, `nombre`, `tipo`, `naturaleza`, `cuenta_padre_id`, `permite_movimientos`, `activa`. |
| `contabilidad_terceros` | `tipo`, `nombre_legal`, `tipo_identificacion`, `identificacion`, `correo`, `telefono`, `codigo_pais`, `activo`. |
| `contabilidad_impuestos` | `codigo`, `nombre`, `jurisdiccion`, `tipo`, `tasa_porcentual`, `vigente_desde`, `vigente_hasta`, `activo`. Las tasas se configuran; la migracion no presume tasas legales vigentes. |
| `contabilidad_documentos` | `tercero_id`, `periodo_id`, `tipo`, `numero`, `clave_fiscal`, fechas de documento/vencimiento, `moneda`, `tipo_cambio`, subtotal, descuento, impuesto, total, `estado`, hash SHA-256, `creado_por`, `revisado_por`. |
| `contabilidad_lineas_documento` | `documento_id`, `cuenta_id`, `impuesto_id`, `descripcion`, `cantidad`, `precio_unitario`, `descuento`, `base_imponible`, `monto_impuesto`, `total_linea` generado. |
| `contabilidad_asientos` | `periodo_id`, `documento_id`, `numero`, `fecha_asiento`, `tipo`, `descripcion`, `estado`, `reversa_de_id`, `creado_por`, `contabilizado_por`, `contabilizado_en`. |
| `contabilidad_lineas_asiento` | `asiento_id`, `numero_linea`, `cuenta_id`, `tercero_id`, `debe`, `haber`, `moneda`, `tipo_cambio`, `monto_moneda_extranjera`. |
| `contabilidad_cuentas_bancarias` | `cuenta_contable_id`, `institucion`, `alias`, `referencia_enmascarada`, `moneda`, `activa`. No almacena credenciales bancarias. |
| `contabilidad_movimientos_bancarios` | `cuenta_bancaria_id`, `fecha_movimiento`, `referencia_externa`, `descripcion`, `monto`, `moneda`, `estado_conciliacion`, `asiento_id`. |
| `contabilidad_pagos` | `documento_id`, cuenta/movimiento bancario opcionales, `fecha_pago`, `monto`, `moneda`, `tipo_cambio`, `metodo`, `referencia`, `creado_por`. |
| `contabilidad_activos_fijos` | cuentas de activo/depreciacion/gasto, tercero, `codigo`, fechas de adquisicion/disposicion, costo, valor residual, vida util, metodo y moneda. |
| `contabilidad_depreciaciones` | `activo_id`, `periodo_id`, `asiento_id`, fechas, monto y monto acumulado. |
| `contabilidad_nomina_periodos` | `periodo_id`, `fecha_pago`, `estado`, `moneda`, `creado_por`, `aprobado_por`. |
| `contabilidad_nomina_detalle` | `nomina_periodo_id`, `empleado_id`, monto bruto, deducciones, aportes patronales, neto y componentes JSON. Su acceso queda limitado al rol admin. |
| `contabilidad_declaraciones_fiscales` | periodo e impuesto, version, base, impuesto, creditos, saldo, fecha limite, estado y referencias de presentacion/aprobacion. No presenta declaraciones. |

Todas las tablas contables tienen RLS habilitado, revocan acceso a `anon` y
exigen rol de la misma organizacion para usuarios autenticados. Admin puede
escribir; admin, analista y auditor pueden leer los registros contables
generales. Identificaciones de terceros y referencias de cuentas bancarias solo
son visibles a admin/auditor; el detalle de nomina queda limitado a admin.
Asientos contabilizados son inmutables y deben balancear en un periodo abierto;
no se puede cerrar un periodo con asientos en borrador. Los documentos
contabilizados deben cuadrar con sus lineas y quedan inmutables. Las pruebas
pgTAP de esquema, aislamiento y balance estan en
[`supabase/tests/accounting_core_schema_test.sql`](../supabase/tests/accounting_core_schema_test.sql).

El esquema es una base para captura e integracion, no agrega procesos de
ingestion ni reglas de impuestos, nomina o presentacion. El asistente contable
lee el balance de comprobacion contabilizado y lo muestra separado de las
ventas operativas hasta que exista una conciliacion explicita.

## Documentos de conocimiento

La migracion
[`20261214193000_add_documentos_conocimiento.sql`](../supabase/migrations/20261214193000_add_documentos_conocimiento.sql)
crea `documentos_conocimiento`, el repositorio de texto interno que alimenta al
agente `chat_documentos`.

| Tabla | Columnas principales |
|---|---|
| `documentos_conocimiento` | `organizacion_id`, `titulo` (max. 200), `contenido` (max. 50000), `activo`, `creado_por`, `creado_en`, `actualizado_en`. |

La tabla exige `UNIQUE (id, organizacion_id)` para las referencias compuestas y
enlaza `(creado_por, organizacion_id)` con `usuarios`, por lo que un documento
no puede apuntar a un usuario de otra organizacion. El indice parcial
`documentos_conocimiento_org_activo_idx` cubre la lectura de documentos activos
por organizacion ordenados por `actualizado_en`, y el trigger
`documentos_conocimiento_actualizado` usa `mitis_private.set_actualizado_en()`.
RLS esta habilitado: admin, analista y auditor pueden leer; admin puede crear,
actualizar y desactivar. El contenido no se expone a proveedores externos de IA;
la recuperacion y las citas se generan en el backend con embeddings locales.

## Diccionario de datos

| Tabla | Campo | Tipo / clave | Proposito |
|---|---|---|---|
| `organizaciones` | `id` | `uuid PK` | Identificador del tenant. |
|  | `nombre` | `text NOT NULL` | Nombre visible de la organizacion. |
|  | `identificacion_legal` | `text UNIQUE NULL` | Identificacion legal heredada, se conserva durante la migracion. |
|  | `auth0_org_id` | `varchar(80) UNIQUE NULL` | Identificador externo opcional conservado para compatibilidad. |
|  | `estado_suscripcion` | `text NOT NULL` | `trial`, `active` o `expired`; las organizaciones existentes se conservan activas. |
|  | `prueba_hasta` | `timestamptz NULL` | Fin del periodo de prueba de siete dias para nuevas cuentas PYME. |
|  | `creado_en`, `actualizado_en` | `timestamptz NOT NULL` | Alta y ultima modificacion. |
| `roles` | `id_rol` | `smallint PK IDENTITY` | Clave del catalogo. |
|  | `codigo` | `text UNIQUE NOT NULL` | RBAC: `admin_maestro`, `admin`, `pyme`, `analista`, `vendedor`, `auditor`. |
|  | `nombre` | `text UNIQUE NOT NULL` | Etiqueta visible; `analista` y `vendedor` son alias heredados de colaborador y PYME. |
|  | `descripcion` | `text NOT NULL` | Proposito del rol. |
| `usuarios` | `id` | `uuid PK` | Identificador interno. |
|  | `organizacion_id` | `uuid FK NOT NULL` | Tenant propietario; parte de las FK compuestas. |
|  | `id_rol` | `smallint FK NOT NULL` | Rol normalizado. |
|  | `auth_user_id` | `uuid FK UNIQUE NULL` | Vinculo 1:1 opcional con `auth.users`. |
|  | `email` | `text NOT NULL`, unico sin distinguir mayusculas | Credencial de inicio de sesion. |
|  | `password_hash` | `text NOT NULL` | Hash bcrypt para la API privada; nunca se expone por Data API. |
|  | `activo` | `boolean NOT NULL` | Bloquea cuentas desactivadas. |
|  | `creado_en`, `actualizado_en` | `timestamptz NOT NULL` | Alta y ultima modificacion. |
| `productos` | `id` | `uuid PK` | Identificador del producto. |
|  | `organizacion_id` | `uuid FK NOT NULL` | Tenant propietario. |
|  | `nombre` | `text NOT NULL` | Nombre indexado por tenant; no es unico porque el legado contiene productos con nombres repetidos. |
|  | `categoria` | `text NULL` | Clasificacion comercial opcional. |
|  | `precio_unitario` | `numeric(12,2) NOT NULL` | Precio vigente del catalogo. |
|  | `costo_unitario` | `numeric(12,2) NULL` | Costo conocido; NULL significa que no se informo. |
|  | `creado_en`, `actualizado_en` | `timestamptz NOT NULL` | Alta y ultima modificacion. |
| `canales` | `id_canal` | `smallint PK IDENTITY` | Clave del catalogo global. |
|  | `codigo` | `text UNIQUE NOT NULL` | Clave estable: presencial/transferencia/tarjeta. |
|  | `nombre` | `text UNIQUE NOT NULL` | Etiqueta del canal. |
| `cargas_csv` | `id` | `uuid PK` | Identificador de la carga. |
|  | `organizacion_id` | `uuid FK NOT NULL` | Tenant propietario. |
|  | `usuario_id` | `uuid FK NULL` | Usuario que inicio la carga, si se conoce. |
|  | `archivo` | `varchar(255) NOT NULL` | Nombre del archivo; no contiene sus bytes ni una URL publica. |
|  | `filas_validas` | `integer NOT NULL DEFAULT 0` | Cantidad de filas aceptadas. |
|  | `estado` | `varchar(20) NOT NULL` | Flujo: pendiente/procesada/con_errores. |
|  | `errores` | `jsonb NOT NULL DEFAULT []` | Lista validada de errores de filas, sin secretos. |
|  | `creado_en`, `actualizado_en` | `timestamptz NOT NULL` | Alta y ultima modificacion. |
| `ventas` | `id` | `uuid PK` | Identificador de la venta. |
|  | `organizacion_id` | `uuid FK NOT NULL` | Tenant propietario. |
|  | `carga_id` | `uuid FK NULL` | Carga CSV de origen, si aplica. |
|  | `producto_id` | `uuid FK NULL` | Producto; se conserva la venta si se elimina el catalogo. |
|  | `canal_id` | `smallint FK NULL` | Canal de pago/venta. |
|  | `usuario_id` | `uuid FK NULL` | Usuario vendedor; puede quedar NULL al desvincularse. |
|  | `fecha` | `date NOT NULL` | Fecha comercial. |
|  | `cantidad` | `integer NOT NULL` | Unidades, debe ser mayor que cero. |
|  | `precio_unitario` | `numeric(12,2) NOT NULL` | Precio unitario historico; se deriva del total si se omite. |
|  | `costo_unitario` | `numeric(12,2) NULL` | Costo historico conocido; no se inventa. |
|  | `precio_total` | `numeric(14,2) NOT NULL` | Total registrado de la venta. |
|  | `origen` | `text NOT NULL` | Origen restringido a csv/manual/api. |
|  | `creado_en` | `timestamptz NOT NULL` | Momento de insercion. |
| `agentes` | `id_agente` | `smallint PK IDENTITY` | Clave del catalogo. |
|  | `codigo`, `nombre` | `text UNIQUE NOT NULL` | Identidad estable y etiqueta del agente. |
|  | `proposito` | `text NOT NULL` | Dominio de trabajo documentado. |
|  | `proveedor_ia` | `text NOT NULL` | Proveedor configurable para la ejecucion. |
|  | `activo` | `boolean NOT NULL` | Disponibilidad del agente. |
| `bitacora_agente` | `id` | `uuid PK` | Identificador de ejecucion. |
|  | `organizacion_id` | `uuid FK NOT NULL` | Tenant propietario. |
|  | `id_agente` | `smallint FK NOT NULL` | Agente ejecutado. |
|  | `usuario_id` | `uuid FK NULL` | Solicitante, si se conoce. |
|  | `entrada_resumen` | `text NOT NULL` | Resumen redactado de entrada, no prompt crudo. |
|  | `salida_resumen` | `text NULL` | Resumen redactado de salida. |
|  | `resultado` | `text NOT NULL` | Estado: correcto/error/rechazado. |
|  | `duracion_ms` | `integer NULL` | Duracion no negativa. |
|  | `fecha` | `timestamptz NOT NULL` | Momento de ejecucion. |
| `bitacora_integracion` | `id` | `uuid PK` | Identificador del evento. |
|  | `organizacion_id` | `uuid FK NOT NULL` | Tenant propietario. |
|  | `fuente` | `varchar(60) NOT NULL` | API o workflow que produjo el evento. |
|  | `resultado` | `text NOT NULL` | Estado: correcto/error/parcial. |
|  | `duracion_ms` | `integer NULL` | Duracion no negativa. |
|  | `detalle` | `jsonb NOT NULL DEFAULT {}` | Metadatos de diagnostico sin tokens ni secretos. |
|  | `fecha` | `timestamptz NOT NULL` | Momento de integracion. |
| `consentimientos` | `id` | `uuid PK` | Identificador del consentimiento. |
|  | `organizacion_id`, `usuario_id` | `uuid FK NOT NULL` | Tenant y titular del consentimiento. |
|  | `finalidad` | `text NOT NULL` | Uso autorizado de los datos. |
|  | `tipo` | `text NOT NULL DEFAULT 'terminos'` | Categoria de consentimiento. |
|  | `otorgado` | `boolean NOT NULL` | Aceptacion vigente o revocada. |
|  | `fecha_otorgamiento` | `timestamptz NOT NULL` | Fecha de aceptacion. |
|  | `fecha_revocacion` | `timestamptz NULL` | Se establece al revocar; no se puede reactivar el mismo registro. |
|  | `version_terminos` | `varchar(10) NOT NULL` | Version aceptada para trazabilidad. |
|  | `anonimizado` | `boolean NOT NULL DEFAULT false` | Marca de tratamiento de anonimizado. |
|  | `creado_en` | `timestamptz NOT NULL` | Fecha de registro en el sistema. |
| `solicitudes_eliminacion` | `id` | `uuid PK` | Identificador de solicitud. |
|  | `organizacion_id`, `usuario_id` | `uuid FK NOT NULL` | Tenant y titular solicitante. |
|  | `estado` | `varchar(20) NOT NULL` | pendiente/verificada/completada/rechazada. |
|  | `fecha_solicitud` | `timestamptz NOT NULL` | Fecha de recepcion. |
|  | `fecha_resuelta` | `timestamptz NULL` | Requerida al completar o rechazar. |
|  | `resuelta_por` | `uuid FK NULL` | Usuario que atendio la solicitud. |
|  | `notas_resolucion` | `text NULL` | Justificacion operativa de la resolucion. |
| `reportes_generados` | `id` | `uuid PK` | Identificador del reporte. |
|  | `organizacion_id`, `usuario_id` | `uuid FK NOT NULL` | Tenant y propietario. |
|  | `consulta` | `text NOT NULL` | Consulta que genero el reporte. |
|  | `url_almacenamiento` | `text NOT NULL` | Ruta `<organizacion>/<usuario>/<archivo>.pdf` en bucket privado, nunca URL publica. |
|  | `creado_en` | `timestamptz NOT NULL` | Fecha de generacion. |
|  | `fecha_expiracion` | `timestamptz NOT NULL` | Expira en 24 horas como maximo. |
| `auditoria` | `id` | `uuid PK` | Identificador del evento inmutable. |
|  | `organizacion_id` | `uuid FK NOT NULL` | Tenant propietario; no se elimina en cascada. |
|  | `usuario_id` | `uuid FK NULL` | Actor conocido, si esta disponible. |
|  | `accion` | `text NOT NULL` | Operacion INSERT/UPDATE/DELETE. |
|  | `entidad` | `text NOT NULL` | Tabla afectada. |
|  | `entidad_id` | `uuid NULL` | Identificador de la fila afectada. |
|  | `detalle` | `jsonb NOT NULL DEFAULT {}` | Metadatos minimos, sin contenido de negocio crudo. |
|  | `creado_en` | `timestamptz NOT NULL` | Fecha del evento. |

`NOT NULL` se indica salvo donde se marca `NULL`; los defaults del esquema
generan UUID y fechas cuando aplica. Cada tabla tiene claves primarias y las
relaciones se refuerzan con claves foraneas. Las referencias tenant-scoped usan
claves compuestas `(id, organizacion_id)` para impedir cruces entre empresas.

## Normalizacion

El esquema evita repetir atributos descriptivos de roles, canales, productos y
agentes en las transacciones: se guardan referencias a sus catalogos. Cada campo
no clave depende de la clave de su propia entidad; los atributos de usuario no
dependen del rol, ni los de venta del nombre de producto. Los importes unitarios
en ventas son una instantanea historica intencional, no una copia del precio
vigente del catalogo. Las claves compuestas garantizan el aislamiento por tenant;
el indice de nombres de productos no es unico para conservar los duplicados que
ya existen.

## Seguridad y acceso

- RLS esta habilitado en las 14 tablas de `public`; las politicas se limitan a
  `authenticated` y exigen pertenencia activa al tenant y, para escritura, el rol
  permitido. No se conceden privilegios de tabla a `anon` ni a `authenticated`:
  el Data API permanece cerrado mientras la aplicacion use su JWT propio.
- Las funciones auxiliares `SECURITY DEFINER` viven en `mitis_private`, fuera de
  los esquemas expuestos, fijan `search_path`, validan `auth.uid()` y no permiten
  leer los hashes de contrasena.
- `usuarios.auth_user_id` debe vincularse desde un proceso de servidor confiable
  con el UUID de Supabase Auth antes de habilitar privilegios del Data API. El
  trigger de alta valida organizacion y rol desde `raw_app_meta_data`, nunca desde
  metadata editable por el usuario. El backend actual usa JWT propios y PostgreSQL
  directo; sus consultas siguen obligadas a filtrar por organizacion y no deben
  exponerse al cliente.
- Los reportes usan un bucket privado. El servidor genera signed URLs breves
  solo tras comprobar la pertenencia y el vencimiento; la llave `service_role`
  nunca se expone al frontend. Los objetos vencidos deben retirarse mediante un
  proceso de limpieza programado.
- Los datos de prueba son sinteticos y no crean usuarios ni contrasenas de demo.

## Roles, bootstrap y periodo de prueba

- `admin_maestro` es global y puede asignar cualquier rol. `admin` administra
  usuarios colaboradores dentro de su organizacion; `pyme` es el titular del
  negocio; `colaborador` (alias backend heredado `analista`) y `auditor` son
  roles de la organizacion. El auditor tiene acceso de lectura, no opera agentes
  ni puede modificar datos de negocio.
- El registro publico crea exclusivamente cuentas `pyme`. Las organizaciones
  nuevas reciben siete dias de prueba desde su registro; al vencer, se bloquean
  las operaciones de negocio por API y RLS, pero permanecen disponibles la
  autenticacion, la gestion de cuenta y las rutas de pago. No hay cobro
  automatico ni suscripciones recurrentes Stripe/PayPal implementadas aun.
  Las organizaciones preexistentes se mantienen activas al aplicar la migracion.
- Para este despliegue, la migracion
  [`20261214182331_promote_master_admin_account.sql`](../supabase/migrations/20261214182331_promote_master_admin_account.sql)
  promueve la cuenta supervisora ya registrada, actualiza sus sesiones activas
  y crea o sincroniza `profiles` cuando existe un vinculo con Supabase Auth. La
  migracion falla si no encuentra exactamente una cuenta activa, por lo que
  debe aplicarse despues de registrar esa cuenta y solo en entornos que la
  contengan. El correo se usa unicamente para resolver la cuenta durante la
  migracion; no se agrega como una cuenta hardcodeada en la aplicacion.
- Para otros despliegues, un operador confiable puede habilitar al primer
  `admin_maestro` despues de registrar la cuenta. Sustituye el UUID de ejemplo
  por el UUID interno de `public.usuarios.id`; no guardes ese UUID en el codigo
  de la aplicacion:

  ```sql
  UPDATE public.usuarios
  SET id_rol = (SELECT id_rol FROM public.roles WHERE codigo = 'admin_maestro')
  WHERE id = '<UUID_INTERNO_DE_USUARIO>'::uuid;

  UPDATE public.profiles
  SET role = 'admin_maestro'
  WHERE id = (
      SELECT auth_user_id
      FROM public.usuarios
      WHERE id = '<UUID_INTERNO_DE_USUARIO>'::uuid
        AND auth_user_id IS NOT NULL
  );
  ```

  Conserva su `organizacion_id`: el esquema backend requiere un tenant para
  cada usuario. Para el acceso directo a Supabase, el usuario debe estar
  vinculado a `auth.users`; las operaciones backend usan `public.usuarios` y
  aplican el rol global sin depender de un UUID fijo.

## Aplicacion local

Con Docker Desktop instalado y ejecutandose:

```powershell
Push-Location Backend
npx supabase@latest start
npx supabase@latest db reset
npm test
Pop-Location
```

`db reset` aplica la migracion y despues carga `supabase/seed.sql`, que contiene
datos sinteticos solo para desarrollo. La migracion crea el esquema si esta vacio
y tambien actualiza el esquema legado sin reemplazar sus filas: conserva
`identificacion_legal`, productos repetidos, ventas y auditoria. Deriva
`precio_unitario` de ventas del total y la cantidad; no inventa costos historicos.
Si encuentra usuarios existentes sin hash de contrasena o roles desconocidos,
falla explicitamente para evitar bloquear cuentas o asignar permisos por defecto.

Para un proyecto remoto, autentica el CLI con un token de alcance limitado y
revisa siempre el destino:

```powershell
Push-Location Backend
npx supabase@latest link --project-ref <actual-project-ref>
npx supabase@latest db push --dry-run --remote
npx supabase@latest db push --remote
Pop-Location
```

Sustituye `<actual-project-ref>` por la referencia real de 20 letras minúsculas
que aparece en la URL del proyecto en Supabase Dashboard; no escribas los signos
`<` y `>`. `link` solo configura el proyecto asociado a esta carpeta local.

En CLI v3, `--remote` es necesario para un destino alojado. La confirmacion
remota aplica solo las migraciones; no ejecuta `supabase/seed.sql`.

## Pruebas de base de datos (pgTAP)

Las pruebas de aislamiento y esquema viven en `supabase/tests/` y usan la
extension `pgtap`. Con Docker y la base local levantada:

```powershell
Push-Location Backend
# 1) Aplicar migraciones pendientes (por ejemplo 20261216120000_harden_anonymous_user_isolation.sql)
npx supabase@latest db reset

# 2) Instalar pgTAP en la base local y ejecutar la prueba de aislamiento
docker exec -i supabase_db_Backend psql -U postgres -d postgres -c "CREATE EXTENSION IF NOT EXISTS pgtap;"
Get-Content supabase/tests/role_rls_test.sql -Raw |
  docker exec -i supabase_db_Backend psql -U postgres -d postgres -v ON_ERROR_STOP=1
# Alternativa con pg_prove (si esta instalado localmente):
#   $env:PGPASSWORD = "postgres"
#   pg_prove -h 127.0.0.1 -p 54322 -U postgres -d postgres supabase/tests/role_rls_test.sql
Pop-Location
```

`role_rls_test.sql` declara `plan(31)` y cubre el aislamiento de sesiones anonimas
de Supabase (`deny_anonymous_sessions`, helpers de `mitis_private` y catalogos).
El nombre del contenedor (`supabase_db_<carpeta>`) lo imprime `npx supabase status`;
si tu proyecto usa otro nombre, sustitúyelo. Las pruebas que empiezan con `BEGIN;`
dejan la base como estaba al terminar.

Para aplicar solo una migracion nueva sobre una base ya existente (sin resetear
ni perder datos), ejecuta el archivo directamente con `psql`:

```powershell
psql "$env:DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/20261216120000_harden_anonymous_user_isolation.sql
```

Nunca apliques una migracion con `psql` sobre un proyecto remoto que ya fue
actualizado con `supabase db push`: el CLI registra las migraciones aplicadas en
`supabase_migrations.schema_migrations` y un `db push` posterior intentaria
repetirla.

El registro web con correo y contrasena lo gestiona `POST /api/v1/auth/register`
en el backend: crea el usuario MITIS y su organizacion en una transaccion,
almacena el hash de la contrasena y emite la sesion HttpOnly usada por el login.
No requiere una cuenta de Google ni una sesion de Supabase Auth. El trigger de
`20261211103000_add_role_profiles_rbac.sql` y su correccion
`20261214161506_fix_auth_user_conflict_target.sql` se mantienen para cuentas
creadas directamente en Supabase Auth; no son el flujo de registro de la web.
