const fs = require('fs');
const { Pool } = require('pg');
const env = require('./env');

function resolveSslCa() {
  const value = process.env.DB_SSL_CA;
  if (!value) return undefined;
  if (value.includes('-----BEGIN CERTIFICATE-----')) return value;
  try {
    return fs.readFileSync(value, 'utf8');
  } catch (error) {
    console.error('[db] No se pudo leer DB_SSL_CA; se usará la CA del sistema.', error.message);
    return undefined;
  }
}

const sslCa = env.dbSsl ? resolveSslCa() : undefined;

const pool = new Pool({
  connectionString: env.databaseUrl,
  ssl: env.dbSsl
    ? {
        rejectUnauthorized: Boolean(sslCa),
        ...(sslCa ? { ca: sslCa } : {}),
      }
    : false,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
  keepAlive: true,
});

pool.on('error', (err) => {
  console.error('Error inesperado en el pool de PostgreSQL', err);
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  getClient: () => pool.connect(),
};