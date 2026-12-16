const path = require('path');
const fs = require('fs');
const XLSX = require('xlsx');

const ALLOWED_EXTENSIONS = new Set(['.xlsx', '.xls', '.csv']);
const DEFAULT_MAX_BYTES = 10 * 1024 * 1024; // 10 MB

function sanitizeFilename(name) {
  const base = path.basename(String(name || 'archivo'));
  return base.replace(/[^a-zA-Z0-9._-]/g, '_');
}

function validateAttachment(filename, sizeBytes, maxBytes = DEFAULT_MAX_BYTES) {
  const safeName = sanitizeFilename(filename);
  const ext = path.extname(safeName).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new Error(`Extensión no permitida: ${ext || '(sin extensión)'}`);
  }
  if (sizeBytes > maxBytes) {
    throw new Error(`El archivo ${safeName} excede el límite de ${maxBytes} bytes.`);
  }
  return { safeName, ext };
}

function inferType(values) {
  const nonEmpty = values.filter((v) => v !== null && v !== undefined && String(v).trim() !== '');
  if (nonEmpty.length === 0) return 'empty';
  if (nonEmpty.every((v) => typeof v === 'number' || (!Number.isNaN(Number(v)) && String(v).trim() !== ''))) {
    return 'number';
  }
  if (nonEmpty.every((v) => typeof v === 'boolean' || /^(true|false)$/i.test(String(v).trim()))) {
    return 'boolean';
  }
  if (nonEmpty.every((v) => v instanceof Date || !Number.isNaN(Date.parse(String(v))))) {
    return 'date';
  }
  return 'string';
}

function detectOutliers(numbers) {
  if (numbers.length < 4) return [];
  const sorted = [...numbers].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length * 0.25)];
  const q3 = sorted[Math.floor(sorted.length * 0.75)];
  const iqr = q3 - q1;
  const low = q1 - 1.5 * iqr;
  const high = q3 + 1.5 * iqr;
  return numbers.filter((n) => n < low || n > high);
}

function analyzeWorkbook(filePath, maxBytes = DEFAULT_MAX_BYTES) {
  const stat = fs.statSync(filePath);
  validateAttachment(filePath, stat.size, maxBytes);

  // bookVBA: false evita procesar macros
  const workbook = XLSX.readFile(filePath, { cellDates: true, bookVBA: false });
  const sheets = workbook.SheetNames.map((sheetName) => {
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: null });
    const headers = rows.length > 0 ? Object.keys(rows[0]) : [];

    const seen = new Set();
    let duplicateRows = 0;
    for (const row of rows) {
      const sig = JSON.stringify(row);
      if (seen.has(sig)) duplicateRows += 1;
      else seen.add(sig);
    }

    const columns = headers.map((header) => {
      const values = rows.map((r) => r[header]);
      const nullCount = values.filter((v) => v === null || v === undefined || String(v).trim() === '').length;
      const type = inferType(values);
      const result = { name: header, type, nullCount };
      if (type === 'number') {
        const nums = values.map((v) => Number(v)).filter((n) => !Number.isNaN(n));
        const outliers = detectOutliers(nums);
        if (outliers.length > 0) {
          result.outlierCount = outliers.length;
          result.outlierSample = outliers.slice(0, 5);
        }
      }
      return result;
    });

    return {
      sheetName,
      rowCount: rows.length,
      duplicateRows,
      headers,
      columns,
      sampleRows: rows.slice(0, 5),
    };
  });

  return {
    fileName: path.basename(filePath),
    sheetCount: sheets.length,
    sheets,
  };
}

module.exports = {
  ALLOWED_EXTENSIONS,
  DEFAULT_MAX_BYTES,
  sanitizeFilename,
  validateAttachment,
  analyzeWorkbook,
};
