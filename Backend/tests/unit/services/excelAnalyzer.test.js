const fs = require('fs');
const os = require('os');
const path = require('path');
const XLSX = require('xlsx');
const { sanitizeFilename, validateAttachment, analyzeWorkbook } = require('../../../src/services/excelAnalyzer');

describe('excelAnalyzer', () => {
  test('sanitizeFilename removes unsafe characters', () => {
    expect(sanitizeFilename('../../reporte ventas (1).xlsx')).toBe('reporte_ventas__1_.xlsx');
  });

  test('validateAttachment rejects disallowed extensions', () => {
    expect(() => validateAttachment('script.exe', 100)).toThrow('Extensión no permitida');
  });

  test('analyzeWorkbook extracts sheets, types, nulls, duplicates, and outliers', () => {
    const tmpFile = path.join(os.tmpdir(), `test-excel-${Date.now()}.xlsx`);
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet([
      { producto: 'A', monto: 10 },
      { producto: 'A', monto: 10 },
      { producto: 'B', monto: 12 },
      { producto: 'C', monto: 11 },
      { producto: 'D', monto: 500 },
      { producto: null, monto: 13 },
    ]);
    XLSX.utils.book_append_sheet(wb, ws, 'Ventas');
    XLSX.writeFile(wb, tmpFile);

    try {
      const result = analyzeWorkbook(tmpFile);
      expect(result.sheetCount).toBe(1);
      expect(result.sheets[0].rowCount).toBe(6);
      expect(result.sheets[0].duplicateRows).toBe(1);
      const montoCol = result.sheets[0].columns.find((c) => c.name === 'monto');
      expect(montoCol.type).toBe('number');
      expect(montoCol.outlierSample).toContain(500);
    } finally {
      fs.unlinkSync(tmpFile);
    }
  });
});
