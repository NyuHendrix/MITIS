/**
 * @module src/config/env
 * @responsibility Variables de entorno del frontend con valor por defecto seguro.
 * @requirements RNF-08
 */
const env = {
  apiUrl: import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1',
  paymentsApiUrl: import.meta.env.VITE_PAYMENTS_API_URL || 'http://localhost:3000/api',
  paypalClientId: import.meta.env.VITE_PAYPAL_CLIENT_ID || '',
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL || '',
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
  turnstileSiteKey: import.meta.env.VITE_TURNSTILE_SITE_KEY || '',
  useMocks: import.meta.env.VITE_USE_MOCKS === 'true'
};

export default env;