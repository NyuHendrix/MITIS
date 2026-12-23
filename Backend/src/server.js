const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');
const env = require('./config/env');
const routes = require('./routes');
const errorHandler = require('./middlewares/errorHandler');
const { router: paymentRoutes, stripeWebhook } = require('./routes/payment.routes');
const googleIntegrationRoutes = require('./routes/googleIntegration.routes');
const googleAutomationRoutes = require('./routes/googleAutomation.routes');
const mitisMcp = require('./mcp/mitisMcp');

const app = express();
// Confiar en X-Forwarded-For solo cuando hay un proxy delante (ver config/env.js).
// Sin proxy, confiar en esa cabecera permite falsificar la IP y eludir el rate limiting.
app.set('trust proxy', env.trustProxy);

if (env.nodeEnv === 'production') {
  app.use((req, res, next) => {
    if (req.secure || req.headers['x-forwarded-proto'] === 'https') return next();
    return res.redirect(301, `https://${req.headers.host}${req.originalUrl}`);
  });
}

// Helmet con CSP explícita y cabeceras de seguridad
app.use(helmet({
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: env.nodeEnv === 'production',
  },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "https://challenges.cloudflare.com"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "blob:"],
      connectSrc: ["'self'", "https://challenges.cloudflare.com"],
      fontSrc: ["'self'"],
      frameSrc: ["https://challenges.cloudflare.com"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
      upgradeInsecureRequests: env.nodeEnv === 'production' ? [] : null,
    },
  },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  permissionsPolicy: {
    features: {
      camera: ["'none'"],
      // El reconocimiento de voz se ejecuta en el navegador para el asistente.
      microphone: ["'self'"],
      geolocation: ["'none'"],
      payment: ["'none'"],
    },
  },
}));
app.use(helmet.xContentTypeOptions());

// CORS con whitelist explícita y credentials controlados
const allowedOrigins = env.frontendOrigin
  ? env.frontendOrigin.split(',').map((o) => o.trim())
  : ['http://localhost:5173'];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    const error = new Error('Origen no permitido');
    error.status = 403;
    error.code = 'CORS_ORIGIN_NOT_ALLOWED';
    return callback(error);
  },
  credentials: true,
  maxAge: 600,
}));

// Rate limiting: auth más restrictivo
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { mensaje: 'Demasiados intentos. Intente más tarde.' },
});
const recoveryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { mensaje: 'Demasiadas solicitudes de recuperación. Intente más tarde.' },
});
// Cambios de credenciales y carga de archivos de perfil: acciones poco frecuentes.
const sensitiveActionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { mensaje: 'Demasiadas solicitudes sobre tu cuenta. Intente más tarde.' },
});

// Los routers se montan en /api/v1 y en /api (alias heredado), por lo que cada
// límite debe declarar ambas rutas o el alias queda sin protección.
app.use([
  '/api/v1/auth/login',
  '/api/auth/login',
  '/api/v1/auth/register',
  '/api/auth/register',
  '/api/v1/auth/refresh',
  '/api/auth/refresh',
  '/api/v1/auth/oauth/google',
  '/api/auth/oauth/google',
], authLimiter);
app.use([
  '/api/v1/auth/forgot-password',
  '/api/auth/forgot-password',
  '/api/v1/auth/reset-password',
  '/api/auth/reset-password',
], recoveryLimiter);
app.use([
  '/api/v1/auth/profile/password',
  '/api/auth/profile/password',
  '/api/v1/auth/profile/email',
  '/api/auth/profile/email',
  '/api/v1/auth/profile/avatar-upload-url',
  '/api/auth/profile/avatar-upload-url',
], sensitiveActionLimiter);

// Rate limiting global
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { mensaje: 'Demasiadas solicitudes. Por favor, espere un momento.' },
});
app.use(limiter);

// Stripe requiere el cuerpo sin procesar para verificar la firma.
app.post('/api/payments/stripe/webhook', express.raw({ type: 'application/json' }), stripeWebhook);

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// Cache-Control para APIs autenticadas
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});

app.get('/', (req, res) => {
  res.json({ ok: true, service: 'MITIS Backend' });
});

app.use('/api/v1', routes);
app.use('/api', routes);
app.use('/api/v1/google/oauth', googleIntegrationRoutes);
app.use('/api/v1/google/automation', googleAutomationRoutes);
app.use('/api', paymentRoutes);
app.all('/mcp', mitisMcp.verifyJWT, mitisMcp.attachMcpAuth, mitisMcp.handleMcpRequest);
app.use(errorHandler);

if (require.main === module) {
  app.listen(env.port, () => {
    console.log(`Servidor MITIS escuchando en el puerto ${env.port}`);
  });
}

module.exports = app;
