const Joi = require('joi');
const { TONO_SERENO } = require('../config/constants');

/**
 * Valida body, query y/o params según los esquemas proporcionados.
 * Uso: validate({ body: schemaBody, query: schemaQuery, params: schemaParams })
 */
const validate = (schema) => (req, res, next) => {
  const schemas = typeof schema === 'object' && !Joi.isSchema(schema)
    ? schema
    : { body: schema };

  const parts = ['body', 'query', 'params'];
  const errors = [];

  for (const part of parts) {
    if (!schemas[part]) continue;
    const { error, value } = schemas[part].validate(req[part], {
      abortEarly: false,
      stripUnknown: true,
    });
    if (error) {
      errors.push(...error.details.map((d) => `${part}.${d.message}`));
    } else {
      req[part] = value;
    }
  }

  if (errors.length) {
    return res.status(400).json({
      mensaje: TONO_SERENO.ERROR_GENERICO,
      detalles: errors,
    });
  }

  next();
};

module.exports = validate;