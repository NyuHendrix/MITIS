function normalizeHeader(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function findHeader(headers, patterns) {
  return headers.findIndex((header) => patterns.some((pattern) => pattern.test(normalizeHeader(header))));
}

export function parseCsvText(text) {
  const source = String(text || '').replace(/^\uFEFF/, '');
  const firstLine = source.split(/\r?\n/, 1)[0] || '';
  const delimiters = [',', ';', '\t'];
  const delimiter = delimiters
    .map((candidate) => {
      let quoted = false;
      let count = 0;
      for (let index = 0; index < firstLine.length; index += 1) {
        if (firstLine[index] === '"') {
          if (quoted && firstLine[index + 1] === '"') index += 1;
          else quoted = !quoted;
        } else if (!quoted && firstLine[index] === candidate) count += 1;
      }
      return { candidate, count };
    })
    .sort((left, right) => right.count - left.count)[0];

  if (!delimiter || delimiter.count === 0) {
    throw new Error('El archivo no contiene encabezados separados por coma, punto y coma o tabulador.');
  }

  const records = [];
  let record = [];
  let field = '';
  let quoted = false;

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    if (quoted) {
      if (character === '"' && source[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        field += character;
      }
    } else if (character === '"' && field.length === 0) {
      quoted = true;
    } else if (character === delimiter.candidate) {
      record.push(field.trim());
      field = '';
    } else if (character === '\n' || character === '\r') {
      if (character === '\r' && source[index + 1] === '\n') index += 1;
      record.push(field.trim());
      if (record.some((value) => value !== '')) records.push(record);
      record = [];
      field = '';
    } else {
      field += character;
    }
  }
  if (quoted) throw new Error('El archivo tiene un campo de texto sin comillas de cierre.');
  record.push(field.trim());
  if (record.some((value) => value !== '')) records.push(record);

  if (records.length < 2) throw new Error('El archivo debe tener encabezados y al menos una fila de ventas.');
  const headers = records[0].map((header) => header.replace(/^\uFEFF/, ''));
  if (headers.some((header) => !header)) throw new Error('Todos los encabezados del CSV deben tener un nombre.');

  return {
    headers,
    rows: records.slice(1).map((values) => headers.map((_, index) => values[index] || '')),
    delimiter: delimiter.candidate
  };
}

export function guessSalesMapping(headers) {
  return {
    producto: findHeader(headers, [/producto/, /articulo/, /item/, /descripcion/]),
    cantidad: findHeader(headers, [/cantidad/, /unidades/, /qty/, /quantity/]),
    fecha: findHeader(headers, [/fecha/, /date/]),
    total: findHeader(headers, [/total/, /importe/, /monto/, /subtotal/]),
    precioUnitario: findHeader(headers, [/preciounitario/, /preciounit/, /unitprice/, /precio/])
  };
}

function parseNumber(value) {
  let normalized = String(value || '').trim().replace(/[^\d,.-]/g, '');
  if (!normalized) return NaN;
  const comma = normalized.lastIndexOf(',');
  const dot = normalized.lastIndexOf('.');
  if (comma >= 0 && dot >= 0) {
    normalized = comma > dot
      ? normalized.replace(/\./g, '').replace(',', '.')
      : normalized.replace(/,/g, '');
  } else if (comma >= 0) {
    const decimals = normalized.length - comma - 1;
    normalized = decimals > 0 && decimals <= 2
      ? normalized.replace(',', '.')
      : normalized.replace(/,/g, '');
  }
  return Number(normalized);
}

function parseDate(value) {
  const text = String(value || '').trim();
  if (!text) return null;
  let year;
  let month;
  let day;
  const iso = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const local = text.match(/^(\d{1,2})[/. -](\d{1,2})[/. -](\d{4})$/);
  if (iso) [, year, month, day] = iso;
  else if (local) [, day, month, year] = local;
  else return null;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (
    date.getUTCFullYear() !== Number(year)
    || date.getUTCMonth() !== Number(month) - 1
    || date.getUTCDate() !== Number(day)
  ) return null;
  return date.toISOString().slice(0, 10);
}

export function previewSalesRows({ rows }, mapping) {
  return rows.map((values, index) => {
    const producto = values[mapping.producto]?.trim() || '';
    const cantidad = parseNumber(values[mapping.cantidad]);
    const total = mapping.total >= 0 ? parseNumber(values[mapping.total]) : NaN;
    const precioUnitario = mapping.precioUnitario >= 0 ? parseNumber(values[mapping.precioUnitario]) : NaN;
    const fechaOriginal = mapping.fecha >= 0 ? values[mapping.fecha] : '';
    const fecha = fechaOriginal ? parseDate(fechaOriginal) : null;
    const errores = [];

    if (!producto) errores.push('Falta el nombre del producto.');
    if (!Number.isInteger(cantidad) || cantidad < 1) errores.push('La cantidad debe ser un entero mayor que cero.');
    if (fechaOriginal && !fecha) errores.push('La fecha no es válida.');
    const precioTotal = Number.isFinite(total)
      ? total
      : Number.isFinite(precioUnitario) && Number.isInteger(cantidad)
        ? Math.round(precioUnitario * cantidad * 100) / 100
        : NaN;
    if (!Number.isFinite(precioTotal) || precioTotal < 0) errores.push('Indica un total o un precio unitario válido.');

    return {
      fila: index + 2,
      venta: { producto, fecha, cantidad, precio_total: precioTotal },
      errores
    };
  });
}

export function toCsvCell(value) {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function getSalesColumnOptions(headers) {
  return headers.map((header, index) => ({ label: header, value: index }));
}
