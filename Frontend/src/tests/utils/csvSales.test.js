import { describe, expect, test } from 'vitest';
import { guessSalesMapping, parseCsvText, previewSalesRows } from '../../utils/csvSales.js';

describe('CSV sales import helpers', () => {
  test('parses semicolon-delimited rows with quoted delimiters and escaped quotes', () => {
    const parsed = parseCsvText('Producto;Cantidad;Total\r\n"Café; molido";2;1.250,00\r\n"Bolsa ""premium""";1;500');

    expect(parsed.headers).toEqual(['Producto', 'Cantidad', 'Total']);
    expect(parsed.rows).toEqual([
      ['Café; molido', '2', '1.250,00'],
      ['Bolsa "premium"', '1', '500']
    ]);
  });

  test('maps Spanish headers and validates totals, quantities, and dates', () => {
    const parsed = parseCsvText('Producto;Cantidad;Precio unitario;Fecha venta\nCafé;2;1.250,00;31/12/2026');
    const mapping = guessSalesMapping(parsed.headers);
    const preview = previewSalesRows(parsed, mapping);

    expect(mapping).toEqual({ producto: 0, cantidad: 1, fecha: 3, total: -1, precioUnitario: 2 });
    expect(preview[0]).toMatchObject({
      fila: 2,
      venta: { producto: 'Café', fecha: '2026-12-31', cantidad: 2, precio_total: 2500 },
      errores: []
    });
  });

  test('rejects malformed quoted files and reports invalid data rows', () => {
    expect(() => parseCsvText('producto,cantidad\n"Café,2')).toThrow(/sin comillas de cierre/);

    const parsed = parseCsvText('producto,cantidad,total\n,0,-1');
    const preview = previewSalesRows(parsed, { producto: 0, cantidad: 1, total: 2, precioUnitario: -1, fecha: -1 });
    expect(preview[0].errores).toHaveLength(3);
  });

  test('prefers descriptive product names and grand totals over ids, subtotals, and status flags', () => {
    expect(guessSalesMapping([
      'id_ticket', 'fecha', 'id_producto', 'producto', 'cantidad', 'precio_unitario_usd', 'total_venta_usd', 'metodo_pago'
    ])).toEqual({ producto: 3, cantidad: 4, fecha: 1, total: 6, precioUnitario: 5 });

    expect(guessSalesMapping([
      'orden_compra', 'fecha_emision', 'cliente', 'sku', 'producto', 'cantidad_unidades', 'precio_unit_usd', 'total_venta_usd'
    ])).toEqual({ producto: 4, cantidad: 5, fecha: 1, total: 7, precioUnitario: 6 });

    expect(guessSalesMapping([
      'id_ticket', 'fecha', 'dia_semana', 'id_producto', 'producto', 'cantidad', 'precio_unitario_crc',
      'subtotal_crc', 'iva_crc', 'total_crc'
    ])).toEqual({ producto: 4, cantidad: 5, fecha: 1, total: 9, precioUnitario: 6 });
  });

  test('maps welding work orders without using the operational status as quantity', () => {
    const headers = [
      'ID_Orden', 'Fecha_Ingreso', 'Fecha_Entrega', 'Cliente', 'Contacto_Cliente', 'RFC_Cliente',
      'Ubicacion_Trabajo', 'Tipo_Servicio', 'Descripcion_Trabajo', 'Proceso_Soldadura', 'Material_Base',
      'Consumibles_Principales', 'Soldador_Asignado', 'Ayudante_Asignado', 'Horas_Hombre',
      'Costo_Materiales_MXN', 'Mano_Obra_MXN', 'Subtotal_MXN', 'IVA_MXN', 'Total_MXN',
      'Estatus_Operativo', 'Estatus_Pago', 'Metodo_Pago'
    ];

    expect(guessSalesMapping(headers)).toEqual({ producto: 8, cantidad: -1, fecha: 1, total: 19, precioUnitario: -1 });
  });

  test('maps service projects to the service name and the billed total', () => {
    const headers = [
      'id_proyecto', 'fecha_inicio', 'fecha_entrega_estimada', 'nombre_entidad', 'categoria_servicio',
      'nombre_servicio', 'estado_proyecto', 'horas_estimadas', 'horas_reales', 'subtotal_usd',
      'iva_13_usd', 'total_facturado_usd', 'total_facturado_crc', 'estado_pago', 'metodo_pago', 'calificacion_nps'
    ];

    expect(guessSalesMapping(headers)).toEqual({ producto: 5, cantidad: -1, fecha: 1, total: 11, precioUnitario: -1 });
  });

  test('imports rows without a quantity column as one unit per row', () => {
    const parsed = parseCsvText('ID_Orden,Fecha_Ingreso,Descripcion_Trabajo,Total_MXN,Estatus_Operativo\nSS-2026-0801,2026-10-15,"Fabricación y montaje de 6 armaduras de acero A36",63684.0,Entregado');
    const mapping = guessSalesMapping(parsed.headers);

    expect(mapping).toEqual({ producto: 2, cantidad: -1, fecha: 1, total: 3, precioUnitario: -1 });
    expect(previewSalesRows(parsed, mapping)[0]).toEqual({
      fila: 2,
      venta: {
        producto: 'Fabricación y montaje de 6 armaduras de acero A36',
        fecha: '2026-10-15',
        cantidad: 1,
        precio_total: 63684
      },
      errores: []
    });
  });
});
