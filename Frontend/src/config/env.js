/**
 * @module src/config/env
 * @responsibility Variables de entorno del frontend con valor por defecto seguro.
 * @requirements RNF-08
 */
const env = {
  apiUrl: import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1',
  useMocks: import.meta.env.VITE_USE_MOCKS === 'true'
};

export default env;