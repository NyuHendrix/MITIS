# ERP adaptable MITIS

Esta implementación aporta módulos ERP sobre el backend existente sin modificar el núcleo contable.

## Módulos

- Contabilidad: utiliza las tablas `contabilidad_*` existentes.
- Inventario: movimientos de entrada, salida y ajuste.
- CRM: contactos, etapa comercial y valor estimado.
- Recursos Humanos: empleados, puestos, departamentos y estado.
- Proyectos: proyectos y tareas operativas.
- Compras: proveedores y órdenes de compra.

## Configuración

Los administradores pueden activar o desactivar módulos desde `/erp`. La configuración se persiste por organización en `erp_modulos_configuracion`.

Los campos específicos de cada negocio se representan en `erp_campos_personalizados`. Las entidades CRM, compras y RRHH conservan datos adicionales en `datos_personalizados` sin modificar su estructura.

## API

- `GET /api/v1/erp/resumen`
- `GET /api/v1/erp/modulos`
- `PUT /api/v1/erp/modulos/:modulo`
- `GET|POST /api/v1/erp/crm`
- `GET|POST /api/v1/erp/proveedores`
- `GET|POST /api/v1/erp/empleados`
- `GET|POST /api/v1/erp/proyectos`
- `GET|POST /api/v1/erp/inventario`

Todas las rutas exigen JWT y aplican el rol RBAC correspondiente. Todas las consultas comerciales están limitadas por `organizacion_id`.

## Seguridad y mantenimiento

- Las tablas ERP tienen RLS y privilegios explícitos para `authenticated`.
- Las operaciones de administración están limitadas a administradores.
- Los índices cubren las consultas principales por organización y estado.
- Las migraciones son acumulativas y compatibles con el esquema actual.
- Antes de actualizar ERPNext/Frappe o ejecutar una migración futura, exportar datos, ejecutar las pruebas de base y verificar políticas RLS.
