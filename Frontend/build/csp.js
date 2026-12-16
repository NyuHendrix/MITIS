/**
 * @module build/csp
 * @responsibility Construye la politica CSP del build de produccion y la inyecta
 *   como meta etiqueta en el HTML generado por Vite.
 * @requirements RNF-08, OWASP A05
 */

// Origenes de terceros que el SPA necesita por funcionalidad real:
// Turnstile (script + iframe + fetch), PayPal JS SDK (script + iframe),
// Google Fonts (hoja de estilos + archivos de fuente) e imagenes de ejemplo.
const TURNSTILE_ORIGIN = 'https://challenges.cloudflare.com';
const PAYPAL_ORIGIN = 'https://*.paypal.com';
const FONT_STYLE_ORIGIN = 'https://fonts.googleapis.com';
const FONT_FILE_ORIGIN = 'https://fonts.gstatic.com';
const IMAGE_ORIGINS = ['https://images.unsplash.com', 'https://picsum.photos'];

// Valores por defecto equivalentes a src/config/env.js.
const DEFAULT_API_URL = 'http://localhost:3000/api/v1';
const DEFAULT_PAYMENTS_API_URL = 'http://localhost:3000/api';

function originFromUrl(value) {
  if (!value) return null;
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

function websocketOrigin(value) {
  const origin = originFromUrl(value);
  return origin ? origin.replace(/^http/, 'ws') : null;
}

/**
 * Devuelve las directivas CSP del SPA en funcion de los origenes configurados.
 * No incluye `frame-ancestors` ni `sandbox`: el navegador ignora esas directivas
 * cuando la politica llega por meta y deben viajar como cabecera HTTP del hosting.
 */
export function buildCspDirectives({ apiUrl, paymentsApiUrl, supabaseUrl } = {}) {
  const apiOrigins = [
    originFromUrl(apiUrl || DEFAULT_API_URL),
    originFromUrl(paymentsApiUrl || DEFAULT_PAYMENTS_API_URL),
  ].filter(Boolean);

  const connectSrc = new Set(["'self'", ...apiOrigins, TURNSTILE_ORIGIN, PAYPAL_ORIGIN]);
  const imgSrc = new Set(["'self'", 'data:', 'blob:', ...IMAGE_ORIGINS]);
  const supabaseOrigin = originFromUrl(supabaseUrl);
  if (supabaseOrigin) {
    connectSrc.add(supabaseOrigin);
    connectSrc.add(websocketOrigin(supabaseUrl));
    // Las fotos de perfil se sirven desde Supabase Storage.
    imgSrc.add(supabaseOrigin);
  } else {
    // Reserva: permite el dominio de Supabase aunque la variable no exista en el build.
    connectSrc.add('https://*.supabase.co');
    connectSrc.add('wss://*.supabase.co');
    imgSrc.add('https://*.supabase.co');
  }

  return {
    'default-src': ["'self'"],
    'script-src': ["'self'", TURNSTILE_ORIGIN, PAYPAL_ORIGIN],
    'style-src': ["'self'", "'unsafe-inline'", FONT_STYLE_ORIGIN],
    'font-src': ["'self'", FONT_FILE_ORIGIN, 'data:'],
    'img-src': [...imgSrc],
    // El TTS de ElevenLabs se reproduce desde un data URL y las grabaciones usan blob.
    'media-src': ["'self'", 'data:', 'blob:'],
    'connect-src': [...connectSrc],
    'frame-src': [TURNSTILE_ORIGIN, PAYPAL_ORIGIN],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
  };
}

export function serializeCsp(directives) {
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(' ')}`)
    .join('; ');
}

/**
 * Plugin Vite que solo actua en `vite build`: en desarrollo Vite necesita
 * scripts inline para el HMR, por lo que la politica no se inyecta ahi.
 */
export function createCspPlugin(env = {}) {
  return {
    name: 'mitis-csp-meta',
    apply: 'build',
    transformIndexHtml(html) {
      const content = serializeCsp(buildCspDirectives({
        apiUrl: env.VITE_API_URL,
        paymentsApiUrl: env.VITE_PAYMENTS_API_URL,
        supabaseUrl: env.VITE_SUPABASE_URL,
      }));
      const meta = `<meta http-equiv="Content-Security-Policy" content="${content}" />`;
      return html.replace('</head>', `    ${meta}\n  </head>`);
    },
  };
}
