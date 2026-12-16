const env = require('../../config/env');
const { PROVEEDORES, normalizarProveedor } = require('../../config/proveedoresIa');
const entitlements = require('./entitlements');
const { getContext } = require('./requestContext');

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
  if (nombre === 'deepseek' && env.deepseek?.apiKey) return env.deepseek.apiKey;
  if (nombre === 'cloudflare' && env.cloudflare?.apiToken) return env.cloudflare.apiToken;
  if (normalizarProveedor(env.aiProvider) === nombre && env.aiApiKey) return env.aiApiKey;
  return '';
}

function modeloChat(nombre, opciones = {}) {
  return opciones.modelo
    || env.aiModels?.[nombre]
    || (nombre === env.aiProvider ? env.aiModel : '')
    || PROVEEDORES[nombre].modeloDefault;
}

function modeloCapacidad(nombre, tipo, opciones = {}) {
  const variable = tipo === 'vision'
    ? (env.aiVisionModels?.[nombre] || (nombre === env.aiProvider ? env.aiVisionModel : ''))
    : (nombre === 'cloudflare' ? env.cloudflare?.imageModel : env.aiImageModel);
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

  const headers = {
    'Content-Type': 'application/json',
  };
  if (nombre === 'anthropic') {
    headers['x-api-key'] = apiKey;
    headers['anthropic-version'] = '2023-06-01';
  } else {
    headers.Authorization = `Bearer ${apiKey}`;
  }
  const response = await fetch(`${proveedor.baseUrl}${ruta}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    throw crearErrorProveedor(`Error en proveedor de IA (${response.status}).`, 502);
  }

  return response.json();
}

async function proveedorParaSolicitud(opciones = {}) {
  if (opciones.proveedor) return resolverProveedor(opciones);
  const context = getContext();
  if (!context || context.rol === 'admin_maestro') return resolverProveedor(opciones);
  return entitlements.resolveProvider(context.organizacionId, env.aiProvider, env.aiKeys);
}

function estimarTokensEntrada(messages) {
  let caracteres = 0;
  let imagenes = 0;
  const leer = (contenido) => {
    if (typeof contenido === 'string') {
      caracteres += contenido.length;
      return;
    }
    if (!Array.isArray(contenido)) return;
    contenido.forEach((parte) => {
      if (typeof parte === 'string') {
        caracteres += parte.length;
      } else if (parte?.type === 'image_url' || parte?.type === 'image') {
        imagenes += 1;
      } else if (parte?.text) {
        caracteres += String(parte.text).length;
      }
    });
  };
  messages.forEach((message) => leer(message.content));
  return Math.max(1, Math.ceil(caracteres / 2) + (imagenes * 1024));
}

function usageTokens(data) {
  const usage = data?.usage;
  if (!usage) return null;
  const input = Number(usage.input_tokens ?? usage.prompt_tokens ?? 0);
  const output = Number(usage.output_tokens ?? usage.completion_tokens ?? 0);
  const total = Number(usage.total_tokens ?? input + output);
  return Number.isFinite(total) && total > 0 ? total : null;
}

async function solicitudConCuota(provider, messages, maxTokens, request) {
  const reservation = await entitlements.reserveTokens(
    provider,
    estimarTokensEntrada(messages) + maxTokens
  );
  let data;
  try {
    data = await request();
  } catch (error) {
    await entitlements.releaseTokens(reservation);
    throw error;
  }
  if (reservation) {
    await entitlements.settleTokens(reservation, usageTokens(data) || reservation.reservedTokens);
  }
  return data;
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

function anthropicMessages(messages) {
  const system = messages
    .filter((message) => message.role === 'system')
    .map((message) => String(message.content || ''))
    .join('\n');
  return {
    ...(system ? { system } : {}),
    messages: messages
      .filter((message) => message.role !== 'system')
      .map((message) => ({
        role: message.role === 'assistant' ? 'assistant' : 'user',
        content: message.content,
      })),
  };
}

async function chatCompletion(messages, opciones = {}) {
  const nombre = await proveedorParaSolicitud(opciones);
  const maxTokens = opciones.maxTokens ?? 512;
  const body = nombre === 'anthropic'
    ? { model: modeloChat(nombre, opciones), ...anthropicMessages(messages), max_tokens: maxTokens, temperature: opciones.temperature ?? 0.2 }
    : { model: modeloChat(nombre, opciones), messages, temperature: opciones.temperature ?? 0.2, max_tokens: maxTokens };
  const data = await solicitudConCuota(nombre, messages, maxTokens, () => solicitar(
    nombre,
    nombre === 'anthropic' ? '/messages' : '/chat/completions',
    body,
    { apiKey: opciones.apiKey }
  ));
  const content = nombre === 'anthropic'
    ? extraerTexto(data.content)
    : extraerTexto(data.choices?.[0]?.message?.content);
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

async function disponibleVision(opciones = {}) {
  try {
    const nombre = await proveedorParaSolicitud(opciones);
    return Boolean(modeloCapacidad(nombre, 'vision', opciones) && claveProveedor(nombre));
  } catch {
    return false;
  }
}

async function visionCompletion({ prompt, imagenes = [], ...opciones } = {}) {
  const nombre = await proveedorParaSolicitud(opciones);
  const modelo = modeloCapacidad(nombre, 'vision', opciones);
  if (!modelo) {
    throw crearErrorProveedor(
      'No hay modelo de visión configurado para el proveedor de IA. Defina AI_VISION_MODEL.',
      503
    );
  }

  const messages = construirMensajeVision(prompt, imagenes);
  const maxTokens = opciones.maxTokens ?? 1200;
  const anthropicContent = [
    { type: 'text', text: prompt },
    ...imagenes.map((imagen) => ({
      type: 'image',
      source: {
        type: 'base64',
        media_type: imagen.tipo || 'image/jpeg',
        data: imagen.base64,
      },
    })),
  ];
  const data = await solicitudConCuota(nombre, messages, maxTokens, () => solicitar(
    nombre,
    nombre === 'anthropic' ? '/messages' : '/chat/completions',
    nombre === 'anthropic'
      ? {
        model: modelo,
        messages: [{ role: 'user', content: anthropicContent }],
        max_tokens: maxTokens,
        temperature: opciones.temperature ?? 0.1,
      }
      : {
        model: modelo,
        messages,
        temperature: opciones.temperature ?? 0.1,
        max_tokens: maxTokens,
      },
    { apiKey: opciones.apiKey }
  ));

  const content = nombre === 'anthropic'
    ? extraerTexto(data.content)
    : extraerTexto(data.choices?.[0]?.message?.content);
  if (!content) {
    throw new Error('El proveedor de IA devolvió una respuesta vacía o inválida.');
  }
  return content;
}

async function resolverProveedorImagen(opciones = {}) {
  const nombre = await proveedorParaSolicitud(opciones);
  if (modeloCapacidad(nombre, 'imagen', opciones) && claveProveedor(nombre)) {
    if (nombre !== 'cloudflare' || env.cloudflare?.accountId) {
      return nombre;
    }
  }
  if (!opciones.proveedor && env.cloudflare?.accountId && claveProveedor('cloudflare')) {
    return 'cloudflare';
  }
  return nombre;
}

async function disponibleImagen(opciones = {}) {
  try {
    const nombre = await resolverProveedorImagen(opciones);
    if (nombre === 'cloudflare' && !env.cloudflare?.accountId) return false;
    return Boolean(modeloCapacidad(nombre, 'imagen', opciones) && claveProveedor(nombre));
  } catch {
    return false;
  }
}

async function generarImagenCloudflare(prompt, modelo, opciones = {}) {
  const accountId = env.cloudflare?.accountId;
  const apiKey = opciones.apiKey || claveProveedor('cloudflare');
  if (!accountId || !apiKey) {
    throw crearErrorProveedor('Faltan CLOUDFLARE_ACCOUNT_ID o CLOUDFLARE_API_TOKEN para generar imágenes.', 503);
  }
  const url = `${PROVEEDORES.cloudflare.baseUrl}/accounts/${accountId}/ai/run/${modelo}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      prompt,
      steps: opciones.steps || 4,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    throw crearErrorProveedor(`Error en Cloudflare Workers AI (${response.status}).`, 502);
  }

  const contentType = response.headers.get('content-type') || '';
  let b64Json;
  if (contentType.includes('application/json')) {
    const data = await response.json();
    b64Json = data?.result?.image || data?.data?.[0]?.b64_json || null;
  } else {
    const buffer = Buffer.from(await response.arrayBuffer());
    b64Json = buffer.toString('base64');
  }

  if (!b64Json) {
    throw new Error('Cloudflare Workers AI no devolvió una imagen válida.');
  }

  return {
    proveedor: 'cloudflare',
    modelo,
    b64_json: b64Json,
    url: null,
  };
}

async function generarImagen(prompt, opciones = {}) {
  const nombre = await resolverProveedorImagen(opciones);
  const modelo = modeloCapacidad(nombre, 'imagen', opciones);
  if (!modelo) {
    throw crearErrorProveedor(
      'No hay modelo de imagen configurado para el proveedor de IA. Defina AI_IMAGE_MODEL.',
      503
    );
  }

  if (nombre === 'cloudflare') {
    return solicitudConCuota(nombre, [{ role: 'user', content: prompt }], 1000, () =>
      generarImagenCloudflare(prompt, modelo, opciones)
    );
  }

  const body = {
    model: modelo,
    prompt,
    n: 1,
    size: opciones.size || '1024x1024',
    response_format: 'b64_json',
  };
  const data = await solicitudConCuota(nombre, [{ role: 'user', content: prompt }], 1000, () => solicitar(
    nombre,
    '/images/generations',
    body,
    { apiKey: opciones.apiKey }
  ));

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