const express = require('express');
const Joi = require('joi');
const verifyJWT = require('../middlewares/verifyJWT');
const rbac = require('../middlewares/rbac');
const validate = require('../middlewares/validate');
const haciendaApi = require('../services/integraciones/haciendaApi');

const router = express.Router();
const readRoles = ['admin', 'analista', 'vendedor', 'auditor'];
const isoDate = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/);

router.use(verifyJWT, rbac(...readRoles));

router.get('/divisas', validate({
  query: Joi.object({
    base: Joi.string().trim().uppercase().pattern(/^[A-Z]{3}$/).default('USD'),
    refresh: Joi.boolean().default(false),
  }),
}), async (req, res) => {
  const rates = await haciendaApi.consultarDivisas(req.query.base, req.query.refresh);
  return res.json(rates);
});

router.get('/contribuyentes', validate({
  query: Joi.object({
    identificacion: Joi.string().trim().pattern(/^[\d-]{9,14}$/)
      .required(),
  }),
}), async (req, res) => {
  const identificacion = req.query.identificacion.replace(/-/g, '');
  if (!/^\d{9,12}$/.test(identificacion)) {
    return res.status(400).json({ mensaje: 'La identificación debe tener entre 9 y 12 dígitos.' });
  }
  const resultado = await haciendaApi.consultarContribuyente(identificacion);
  return res.json(resultado);
});

router.get('/tipo-cambio/dolar', async (req, res) => {
  const resultado = await haciendaApi.consultarDolar();
  return res.json(resultado);
});

router.get('/tipo-cambio/dolar/historico', validate({
  query: Joi.object({
    d: isoDate.required(),
    h: isoDate.required(),
  }).custom((value, helpers) => {
    const desde = new Date(`${value.d}T00:00:00Z`);
    const hasta = new Date(`${value.h}T00:00:00Z`);
    if (
      Number.isNaN(desde.getTime())
      || Number.isNaN(hasta.getTime())
      || desde.toISOString().slice(0, 10) !== value.d
      || hasta.toISOString().slice(0, 10) !== value.h
      || desde > hasta
    ) {
      return helpers.error('date.range');
    }
    return value;
  }, 'date range validation'),
}), async (req, res) => {
  const resultado = await haciendaApi.consultarHistoricoDolar(req.query.d, req.query.h);
  return res.json(resultado);
});

router.get('/tipo-cambio/euro', async (req, res) => {
  const resultado = await haciendaApi.consultarEuro();
  return res.json(resultado);
});

router.get('/exoneraciones', validate({
  query: Joi.object({
    autorizacion: Joi.string().trim().pattern(/^AL-\d{8}-\d{2}$/i).required(),
  }),
}), async (req, res) => {
  const resultado = await haciendaApi.consultarExoneracion(req.query.autorizacion);
  return res.json(resultado);
});

router.get('/cabys', validate({
  query: Joi.object({
    q: Joi.string().trim().min(2).max(150),
    codigo: Joi.string().pattern(/^\d{13}$/),
    top: Joi.number().integer().min(1).max(20).default(5),
  }).xor('q', 'codigo'),
}), async (req, res) => {
  const { q, codigo, top } = req.query;
  const parametros = q ? { q, top } : { codigo };
  const resultado = await haciendaApi.consultarCabys(parametros);
  return res.json(resultado);
});

module.exports = router;
