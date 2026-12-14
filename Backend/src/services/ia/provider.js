const env = require('../../config/env');
const { PROVEEDORES, normalizarProveedor } = require('../../config/proveedoresIa');

const TIMEOUT_MS = 30000;

function crearErrorProveedor(mensaje, status) {
  const error = new Error(mensaje);
  if (status) error.status = status;
  return error;
}

function resolverProveedor(opciones = {}) {
  const solicitado = normalizarProveedor(opciones.proveedor || env.aiProvider);
  if (!solicitado || !PROVEEDORES[solicitado]) {
    throw new Error('Proveedor de IA no soportado');
  }
  return solicitado;
}

function claveProveedor(nombre) {
  if (env.aiKeys && env.aiKeys[nombre]) return env.aiKeys[nombre];
  if (normalizarProveedor(env.aiProvider) === nombre && env.aiApiKey) return env.aiApiKey;
  return env.aiApiKey || '';
}

function modeloChat(nombre, opciones = {}) {
  return opciones.modelo || env.aiModel || PROVEEDORES[nombre].modeloDefault;
}

function modeloCapacidad(nombre, tipo, opciones = {}) {
  const variable = tipo === 'vision' ? env.aiVisionModel : env.aiImageModel;
  const predeterminado = tipo === 'vision'
    ? PROVEEDORES[nombre].modeloVision
    : PROVEEDORES[nombre].modeloImagen;
  return opciones.modelo || variable || predeterminado || null;
}

async function solicitar(nombre, ruta, body, opciones = {}) {
  const proveedor = PROVEEDORES[nombre];
  const apiKey = opciones.apiKey || claveProveedor(nombre);
  if (!apiKey) {
    throw crearErrorProveedor(`Falta la clave de API para el proveedor ${nombre}.`, 503);
  }

  const response = await fetch(`${proveedor.baseUrl}${ruta}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    throw crearErrorProveedor(`Error en proveedor de IA (${response.status}).`, 502);
  }

  return response.json();
}

function extraerTexto(content) {
  if (typeof content === 'string') return content.trim();
  if (Array.isArray(content)) {
    return content
      .map((parte) => (typeof parte === 'string' ? parte : parte?.text || ''))
      .join('')
      .trim();
  }
  return '';
}

async function chatCompletion(messages, opciones = {}) {
  const nombre = resolverProveedor(opciones);
  const body = {
    model: modeloChat(nombre, opciones),
    messages,
    temperature: opciones.temperature ?? 0.2,
    max_tokens: opciones.maxTokens ?? 512,
  };

  const data = await solicitar(nombre, '/chat/completions', body, { apiKey: opciones.apiKey });
  const content = extraerTexto(data.choices?.[0]?.message?.content);
  if (!content) {
    throw new Error('El proveedor de IA devolvió una respuesta vacía o inválida.');
  }
  return content;
}

function construirMensajeVision(prompt, imagenes = []) {
  return [
    {
      role: 'user',
      content: [
        { type: 'text', text: prompt },
        ...imagenes.map((imagen) => ({
          type: 'image_url',
          image_url: { url: `data:${imagen.tipo || 'image/jpeg'};base64,${imagen.base64}` },
        })),
      ],
    },
  ];
}

function disponibleVision(opciones = {}) {
  try {
    const nombre = resolverProveedor(opciones);
    return Boolean(modeloCapacidad(nombre, 'vision', opciones) && claveProveedor(nombre));
  } catch {
    return false;
  }
}

async function visionCompletion({ prompt, imagenes = [], ...opciones } = {}) {
  const nombre = resolverProveedor(opciones);
  const modelo = modeloCapacidad(nombre, 'vision', opciones);
  if (!modelo) {
    throw crearErrorProveedor(
      'No hay modelo de visión configurado para el proveedor de IA. Defina AI_VISION_MODEL.',
      503
    );
  }

  const data = await solicitar(nombre, '/chat/completions', {
    model: modelo,
    messages: construirMensajeVision(prompt, imagenes),
    temperature: opciones.temperature ?? 0.1,
    max_tokens: opciones.maxTokens ?? 1200,
  }, { apiKey: opciones.apiKey });

  const content = extraerTexto(data.choices?.[0]?.message?.content);
  if (!content) {
    throw new Error('El proveedor de IA devolvió una respuesta vacía o inválida.');
  }
  return content;
}

function disponibleImagen(opciones = {}) {
  try {
    const nombre = resolverProveedor(opciones);
    return Boolean(modeloCapacidad(nombre, 'imagen', opciones) && claveProveedor(nombre));
  } catch {
    return false;
  }
}

async function generarImagen(prompt, opciones = {}) {
  const nombre = resolverProveedor(opciones);
  const modelo = modeloCapacidad(nombre, 'imagen', opciones);
  if (!modelo) {
    throw crearErrorProveedor(
      'No hay modelo de imagen configurado para el proveedor de IA. Defina AI_IMAGE_MODEL.',
      503
    );
  }

  const data = await solicitar(nombre, '/images/generations', {
    model: modelo,
    prompt,
    n: 1,
    size: opciones.size || '1024x1024',
    response_format: 'b64_json',
  }, { apiKey: opciones.apiKey });

  const primera = data.data?.[0];
  if (!primera || (!primera.b64_json && !primera.url)) {
    throw new Error('El proveedor de IA no devolvió una imagen válida.');
  }

  return {
    proveedor: nombre,
    modelo,
    b64_json: primera.b64_json || null,
    url: primera.url || null,
  };
}

function extraerJson(texto, mensajeError = 'El modelo no devolvió un objeto JSON válido.') {
  let limpio = String(texto || '').trim();
  const bloque = limpio.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (bloque) limpio = bloque[1].trim();
  const inicio = limpio.indexOf('{');
  const fin = limpio.lastIndexOf('}');
  if (inicio === -1 || fin <= inicio) {
    throw crearErrorProveedor(mensajeError, 502);
  }
  try {
    return JSON.parse(limpio.slice(inicio, fin + 1));
  } catch {
    throw crearErrorProveedor(mensajeError, 502);
  }
}

function estadoCapacidades() {
  let nombre;
  try {
    nombre = resolverProveedor();
  } catch {
    nombre = normalizarProveedor(env.aiProvider) || env.aiProvider || 'ninguno';
  }
  const proveedor = PROVEEDORES[nombre];
  return {
    proveedor: nombre,
    configurado: Boolean(proveedor && claveProveedor(nombre)),
    modeloChat: proveedor ? modeloChat(nombre) : null,
    modeloVision: proveedor ? modeloCapacidad(nombre, 'vision') : null,
    modeloImagen: proveedor ? modeloCapacidad(nombre, 'imagen') : null,
  };
}

module.exports = {
  chatCompletion,
  visionCompletion,
  generarImagen,
  disponibleVision,
  disponibleImagen,
  extraerJson,
  estadoCapacidades,
};