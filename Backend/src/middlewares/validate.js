const Joi = require('joi');
const { TONO_SERENO } = require('../config/constants');

const validate = (schema) => (req, res, next) => {
  const { error } = schema.validate(req.body, { abortEarly: false });
  if (error) {
    return res.status(400).json({
      mensaje: TONO_SERENO.ERROR_GENERICO,
      detalles: error.details.map((d) => d.message),
    });
  }
  next();
};

module.exports = validate;