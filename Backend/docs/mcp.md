# Servidor MCP propio de MITIS

MITIS expone capacidades empresariales mediante MCP en el mismo proceso Express.

## Endpoint

- Endpoint: `POST /mcp`
- Transporte: Streamable HTTP, compatible con MCP 2026-07-28
- Autenticación: sesión HTTP `__Host-mitis-session` o JWT HS256 emitido por MITIS
- Header recomendado: `Authorization: Bearer <jwt>`

## Herramientas iniciales

| Herramienta | Permisos | Servicio reutilizado |
|---|---|---|
| `get_sales_summary` | admin, analista, vendedor | `analistaReportes` |
| `get_profit_margins` | admin, analista | `analistaMargenes` |
| `get_compliance_status` | admin, auditor | `asistenteCumplimiento` |

Todas las herramientas son de solo lectura. La organización se obtiene exclusivamente de la sesión o JWT verificado; no se acepta `organizacion_id` como argumento.

## Ejemplo

```bash
curl -X POST http://localhost:3000/mcp \
  -H "Authorization: Bearer <JWT>" \
  -H "Accept: application/json, text/event-stream" \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'
```

Cada llamada y rechazo autorizado genera una entrada en `bitacora_agente` cuando el agente registrado existe.

## Límites

- Cuerpo máximo: 1 MB.
- Resultados paginados o limitados según el servicio.
- Sin SQL generado por el modelo.
- Sin herramientas administrativas o de escritura en esta fase.
- La conexión OAuth del Supabase MCP oficial es exclusiva del agente de desarrollo y no debe exponerse ni usarse por usuarios finales.
