const { TONO_SERENO } = require('../config/constants');

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({
    mensaje: err.publicMessage || TONO_SERENO.ERROR_GENERICO,
    ...(process.env.NODE_ENV === 'development' && { error: err.message }),
  });
};

module.exports = errorHandler;