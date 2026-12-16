function deaccent(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export const DEFAULT_QUANTITY = 1;

function tokenizeHeader(value) {
  return deaccent(String(value || '').replace(/([a-z0-9])([A-Z])/g, '$1 $2'))
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function hasAny(tokens, candidates) {
  return candidates.some((candidate) => tokens.includes(candidate));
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

const PRODUCT_EXCLUDED = [
  'id', 'codigo', 'cod', 'clave', 'folio', 'numero', 'num', 'nro', 'uuid', 'sku',
  'precio', 'precios', 'costo', 'costos', 'total', 'subtotal', 'iva', 'impuesto', 'impuestos',
  'descuento', 'margen', 'propina', 'cantidad', 'cant', 'unidades', 'unidad', 'piezas', 'pzs', 'pzas',
  'qty', 'quantity', 'fecha', 'hora', 'horas', 'dia', 'estatus', 'estado', 'status', 'etapa',
  'metodo', 'metodos', 'pago', 'pagos', 'cliente', 'contacto', 'telefono', 'correo', 'rfc',
  'ubicacion', 'notas', 'calificacion', 'proceso', 'material', 'materiales', 'consumibles',
  'soldador', 'ayudante', 'tipo', 'categoria', 'linea', 'sector', 'canal', 'provincia', 'canton',
  'porcentaje', 'pct', 'tasa', 'semana', 'mes', 'anio', 'year'
];

const QUANTITY_EXCLUDED = [
  'precio', 'precios', 'costo', 'costos', 'total', 'subtotal', 'iva', 'impuesto', 'impuestos',
  'descuento', 'margen', 'propina', 'porcentaje', 'pct', 'tasa', 'fecha', 'hora', 'horas',
  'estatus', 'estado', 'status', 'etapa', 'pago', 'metodo', 'telefono', 'dia', 'semana', 'mes', 'anio', 'year'
];
const QUANTITY_UNIT_TOKENS = ['unidades', 'unidad', 'piezas', 'pzs', 'pzas'];

const DATE_EXCLUDED = ['hora', 'horas', 'dia', 'semana', 'mes', 'anio', 'year', 'estatus', 'estado', 'status'];
const DATE_LOW_PRIORITY = ['entrega', 'estimada', 'estimado', 'fin', 'final', 'vencimiento', 'pago', 'baja', 'limite', 'cancelacion', 'cierre'];
const DATE_PREFERRED = ['venta', 'ventas', 'ingreso', 'emision', 'transaccion', 'factura', 'inicio', 'registro', 'creacion', 'compra', 'orden'];

const TOTAL_EXCLUDED = [
  'costo', 'costos', 'margen', 'propina', 'descuento', 'iva', 'impuesto', 'impuestos',
  'calificacion', 'tipo', 'horas', 'hora', 'cantidad', 'cant', 'unidades', 'unidad', 'piezas',
  'qty', 'quantity', 'telefono', 'fecha', 'dia', 'porcentaje', 'pct', 'canal'
];

const PRICE_EXCLUDED = [
  'total', 'subtotal', 'iva', 'impuesto', 'impuestos', 'descuento', 'costo', 'costos', 'margen',
  'propina', 'estatus', 'estado', 'status', 'etapa', 'cantidad', 'cant', 'unidades', 'unidad',
  'piezas', 'qty', 'quantity', 'fecha', 'hora', 'horas', 'pago', 'metodo', 'tipo', 'porcentaje', 'pct', 'tasa'
];

function scoreProducto(tokens) {
  if (hasAny(tokens, PRODUCT_EXCLUDED)) return 0;
  if (hasAny(tokens, ['producto', 'productos', 'articulo', 'articulos'])) return 100;
  if (tokens.includes('nombre') && hasAny(tokens, ['servicio', 'servicios', 'item'])) return 95;
  if (tokens.includes('descripcion')) return 90;
  if (tokens.includes('concepto')) return 85;
  if (hasAny(tokens, ['servicio', 'servicios'])) return 80;
  if (tokens.includes('item')) return 70;
  if (tokens.includes('nombre')) return 40;
  return 0;
}

function scoreCantidad(tokens) {
  if (hasAny(tokens, QUANTITY_EXCLUDED)) return 0;
  if (hasAny(tokens, ['cantidad', 'cant', 'qty', 'quantity'])) {
    return hasAny(tokens, QUANTITY_UNIT_TOKENS) ? 110 : 100;
  }
  if (hasAny(tokens, QUANTITY_UNIT_TOKENS)) return 90;
  if (tokens.includes('volumen')) return 60;
  return 0;
}

function scoreFecha(tokens) {
  if (!tokens.includes('fecha') && !tokens.includes('date')) return 0;
  if (hasAny(tokens, DATE_EXCLUDED)) return 0;
  if (hasAny(tokens, DATE_LOW_PRIORITY)) return 50;
  if (hasAny(tokens, DATE_PREFERRED)) return 100;
  return 90;
}

function scoreTotal(tokens) {
  if (hasAny(tokens, TOTAL_EXCLUDED)) return 0;
  if (tokens.includes('total')) return 110;
  if (hasAny(tokens, ['importe', 'monto'])) return 85;
  if (tokens.includes('subtotal')) return 60;
  if (tokens.length === 1 && hasAny(tokens, ['venta', 'ventas', 'ingreso', 'ingresos'])) return 40;
  return 0;
}

function scorePrecioUnitario(tokens) {
  if (hasAny(tokens, PRICE_EXCLUDED)) return 0;
  const hasPrice = hasAny(tokens, ['precio', 'precios', 'tarifa', 'valor']);
  const hasUnit = hasAny(tokens, ['unitario', 'unitaria', 'unit', 'unidad']);
  if (hasPrice && hasUnit) return 110;
  if (hasPrice) return 70;
  if (hasUnit) return 40;
  return 0;
}

const FIELD_SCORERS = [
  ['producto', scoreProducto],
  ['cantidad', scoreCantidad],
  ['total', scoreTotal],
  ['precioUnitario', scorePrecioUnitario],
  ['fecha', scoreFecha]
];

export function guessSalesMapping(headers = []) {
  const mapping = { producto: -1, cantidad: -1, fecha: -1, total: -1, precioUnitario: -1 };
  const candidates = [];
  headers.forEach((header, index) => {
    const tokens = tokenizeHeader(header);
    if (!tokens.length) return;
    FIELD_SCORERS.forEach(([field, scorer], priority) => {
      const score = scorer(tokens);
      if (score > 0) candidates.push({ field, index, score, priority });
    });
  });
  candidates.sort((left, right) => (
    right.score - left.score || left.priority - right.priority || left.index - right.index
  ));
  const assignedFields = new Set();
  const usedColumns = new Set();
  for (const candidate of candidates) {
    if (assignedFields.has(candidate.field) || usedColumns.has(candidate.index)) continue;
    assignedFields.add(candidate.field);
    usedColumns.add(candidate.index);
    mapping[candidate.field] = candidate.index;
  }
  return mapping;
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
    const producto = mapping.producto >= 0 ? values[mapping.producto]?.trim() || '' : '';
    const cantidad = mapping.cantidad >= 0 ? parseNumber(values[mapping.cantidad]) : DEFAULT_QUANTITY;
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
