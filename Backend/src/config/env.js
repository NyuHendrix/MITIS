const path = require('path');
const { ORDEN_PREFERENCIA, normalizarProveedor } = require('./proveedoresIa');

const envPath = path.resolve(__dirname, '../../.env');
const dotenvResult = require('dotenv').config({ path: envPath });

// Fail with setup instructions before loading the rest of the application.
if (dotenvResult.error && dotenvResult.error.code !== 'ENOENT') {
  throw dotenvResult.error;
}

const required = ['DATABASE_URL', 'JWT_SECRET', 'JWT_REFRESH_SECRET'];
required.forEach((key) => {
  if (!process.env[key]) {
    throw new Error(
      `Falta la variable de entorno obligatoria: ${key}. `
      + `Crea ${envPath} copiando Backend/.env.example y configúrala.`,
    );
  }
});

if (process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET debe tener al menos 32 caracteres.');
}
if (process.env.JWT_REFRESH_SECRET.length < 32) {
  throw new Error('JWT_REFRESH_SECRET debe tener al menos 32 caracteres.');
}
if (process.env.JWT_SECRET === process.env.JWT_REFRESH_SECRET) {
  throw new Error('JWT_SECRET y JWT_REFRESH_SECRET deben ser distintos.');
}

if (!/^postgres(?:ql)?:\/\//i.test(process.env.DATABASE_URL)) {
  throw new Error('DATABASE_URL debe ser una cadena de conexión PostgreSQL (postgresql://...), no la URL HTTP de Supabase.');
}

/**
 * Número de proxies inversos de confianza para `req.ip` (usado por el rate limiting).
 * - Sin TRUST_PROXY: 1 salto en producción (TLS/proxy) y ninguno en desarrollo/test.
 * - TRUST_PROXY=false|0 desactiva la confianza; un entero positivo indica los saltos.
 * Si se confía en X-Forwarded-For sin un proxy delante, cualquiera puede falsificar su IP
 * y eludir los límites de tasa.
 */
function parseTrustProxy(raw, nodeEnv) {
  if (raw === undefined || String(raw).trim() === '') return nodeEnv === 'production' ? 1 : false;
  const normalized = String(raw).trim().toLowerCase();
  if (normalized === 'false' || normalized === '0') return false;
  if (normalized === 'true') return true;
  const hops = Number(normalized);
  return Number.isInteger(hops) && hops > 0 ? hops : 1;
}

const nodeEnv = process.env.NODE_ENV || 'development';
const trustProxy = parseTrustProxy(process.env.TRUST_PROXY, nodeEnv);

if (nodeEnv === 'production') {
  const warnings = [];
  if (!process.env.TURNSTILE_SECRET_KEY) {
    warnings.push('TURNSTILE_SECRET_KEY no está configurado: el registro responderá 503 hasta configurarlo.');
  }
  if (process.env.DB_SSL !== 'true') {
    warnings.push('DB_SSL no está activo: la conexión a PostgreSQL viajará sin TLS.');
  }
  if (trustProxy === false) {
    warnings.push('TRUST_PROXY está desactivado en producción: los límites de tasa se aplicarán a la IP del proxy.');
  }
  warnings.forEach((message) => console.warn(`[env] ${message}`));
}

const aiKeys = {
  anthropic: process.env.ANTHROPIC_API_KEY,
  openai: process.env.OPENAI_API_KEY,
  kimi: process.env.KIMI_API_KEY,
  groq: process.env.GROQ_API_KEY,
  openrouter: process.env.OPENROUTER_API_KEY,
  gemini: process.env.GEMINI_API_KEY,
};

const proveedorDeclarado = normalizarProveedor(process.env.AI_PROVIDER);
const proveedorConClave = ORDEN_PREFERENCIA.find((nombre) => Boolean(aiKeys[nombre]));
const aiProvider = (process.env.KIMI_API_KEY && 'kimi')
  || proveedorDeclarado
  || proveedorConClave
  || 'groq';
const aiApiKey = aiKeys[aiProvider] || process.env.AI_API_KEY || '';
const aiModel = (aiProvider === 'kimi' && process.env.KIMI_MODEL)
  || process.env.AI_MODEL
  || (aiProvider === 'kimi' ? 'kimi-k3.1-pro' : '');
const aiModels = {
  anthropic: process.env.ANTHROPIC_MODEL,
  openai: process.env.OPENAI_MODEL,
  kimi: process.env.KIMI_MODEL,
  groq: process.env.GROQ_MODEL,
  openrouter: process.env.OPENROUTER_MODEL,
  gemini: process.env.GEMINI_MODEL,
};
const aiVisionModels = {
  anthropic: process.env.ANTHROPIC_VISION_MODEL,
  openai: process.env.OPENAI_VISION_MODEL,
  gemini: process.env.GEMINI_VISION_MODEL,
};

module.exports = {
  port: process.env.PORT || 3000,
  nodeEnv,
  trustProxy,
  frontendOrigin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  frontendUrl: process.env.FRONTEND_URL || process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL,
  dbSsl: process.env.DB_SSL === 'true',
  jwtSecret: process.env.JWT_SECRET,
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY,
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  stripeSecretKey: process.env.STRIPE_SECRET_KEY,
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
  paypalClientId: process.env.PAYPAL_CLIENT_ID,
  paypalClientSecret: process.env.PAYPAL_CLIENT_SECRET,
  paypalWebhookId: process.env.PAYPAL_WEBHOOK_ID,
  paypalEnv: process.env.PAYPAL_ENV || 'sandbox',
  turnstileSecretKey: process.env.TURNSTILE_SECRET_KEY || '',
  aiProvider,
  aiApiKey,
  aiKeys,
  aiModel,
  aiModels,
  aiVisionModels,
  aiVisionModel: process.env.AI_VISION_MODEL || '',
  aiImageModel: process.env.AI_IMAGE_MODEL || '',
  bccrEmail: process.env.BCCR_EMAIL,
  bccrToken: process.env.BCCR_TOKEN,
  haciendaClientId: process.env.HACIENDA_CLIENT_ID,
  haciendaClientSecret: process.env.HACIENDA_CLIENT_SECRET,
  haciendaUsuario: process.env.HACIENDA_USUARIO,
  haciendaClave: process.env.HACIENDA_CLAVE,
  haciendaEnv: process.env.HACIENDA_ENV || 'sandbox',
  googleGmailClientId: process.env.GOOGLE_GMAIL_CLIENT_ID,
  googleGmailClientSecret: process.env.GOOGLE_GMAIL_CLIENT_SECRET,
  googleGmailRefreshToken: process.env.GOOGLE_GMAIL_REFRESH_TOKEN,
  googleGmailSender: process.env.GOOGLE_GMAIL_SENDER,
  googleClientId: process.env.GOOGLE_CLIENT_ID,
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET,
  googleWorkspaceRedirectUri: process.env.GOOGLE_WORKSPACE_REDIRECT_URI,
  tokenEncryptionKey: process.env.TOKEN_ENCRYPTION_KEY,
  deepseek: {
    apiKey: process.env.DEEPSEEK_API_KEY || '',
    baseUrl: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com',
    model: process.env.DEEPSEEK_MODEL || 'deepseek-chat',
    temperature: Number(process.env.DEEPSEEK_TEMPERATURE ?? 0.2),
    maxTokens: Number(process.env.DEEPSEEK_MAX_TOKENS ?? 2048),
    timeoutMs: Number(process.env.DEEPSEEK_TIMEOUT_MS ?? 30000),
  },
  cloudflare: {
    accountId: process.env.CLOUDFLARE_ACCOUNT_ID || '',
    apiToken: process.env.CLOUDFLARE_API_TOKEN || '',
    imageModel: process.env.CLOUDFLARE_IMAGE_MODEL || '@cf/black-forest-labs/flux-1-schnell',
  },
  elevenlabs: {
    apiKey: process.env.ELEVENLABS_API_KEY || '',
    // Voz "MITIS-Bot" instalada en la cuenta de ElevenLabs para el asistente de voz.
    voiceId: process.env.ELEVENLABS_VOICE_ID || 'TFkXIkFuVEdFdpuccHfN',
    modelId: process.env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2',
    speechToTextModel: process.env.ELEVENLABS_STT_MODEL || 'scribe_v1',
  },
  imap: {
    host: process.env.IMAP_HOST || '',
    port: Number(process.env.IMAP_PORT ?? 993),
    secure: process.env.IMAP_SECURE !== 'false',
    user: process.env.IMAP_USER || '',
    password: process.env.IMAP_PASSWORD || '',
    mailbox: process.env.IMAP_MAILBOX || 'INBOX',
    subjectFilter: process.env.IMAP_SUBJECT_FILTER || '',
    fromFilter: process.env.IMAP_FROM_FILTER || '',
  },
};
