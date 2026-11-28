const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const env = require('./config/env');
const routes = require('./routes');
const errorHandler = require('./middlewares/errorHandler');

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Rate limiting global
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { mensaje: 'Demasiadas solicitudes. Por favor, espere un momento.' },
});
app.use(limiter);

app.use('/api/v1', routes);
app.use('/api', routes);
app.use(errorHandler);

app.listen(env.port, () => {
  console.log(`Servidor MITIS escuchando en el puerto ${env.port}`);
});