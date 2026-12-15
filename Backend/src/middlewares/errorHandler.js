const { TONO_SERENO } = require('../config/constants');

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  const safeError = status < 500 && err.code;
  res.status(status).json({
    mensaje: err.publicMessage || (safeError ? err.message : TONO_SERENO.ERROR_GENERICO),
    ...(safeError && {
      code: err.code,
      ...(err.details && Object.keys(err.details).length > 0 && { details: err.details }),
    }),
    ...(process.env.NODE_ENV === 'development' && { error: err.message }),
  });
};

module.exports = errorHandler;