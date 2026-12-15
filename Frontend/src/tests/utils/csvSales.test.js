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
});
