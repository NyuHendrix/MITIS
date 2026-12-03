const breidy = require('../services/agentes/breidy');

async function consultar(req, res, next) {
  try {
    const { pregunta } = req.body;
    const organizacionId = req.usuario.organizacion_id;
    const resultado = await breidy.procesarConsulta(organizacionId, pregunta);
    res.json(resultado);
  } catch (err) {
    next(err);
  }
}

module.exports = { consultar };