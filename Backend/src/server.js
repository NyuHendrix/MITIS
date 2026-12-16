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
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "blob:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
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
    callback(new Error('Origen no permitido'));
  },
  credentials: true,
}));

// Rate limiting: auth más restrictivo
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { mensaje: 'Demasiados intentos. Intente más tarde.' },
});
const recoveryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { mensaje: 'Demasiadas solicitudes de recuperación. Intente más tarde.' },
});
app.use('/api/v1/auth/login', authLimiter);
app.use([
  '/api/v1/auth/forgot-password',
  '/api/v1/auth/reset-password',
  '/api/auth/forgot-password',
  '/api/auth/reset-password',
], recoveryLimiter);
app.use('/api/v1/auth/register', authLimiter);
app.use('/api/v1/auth/oauth/google', authLimiter);

// Rate limiting global
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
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
