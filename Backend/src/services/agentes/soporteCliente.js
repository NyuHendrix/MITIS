const Joi = require('joi');
const { validar, exigirAccion } = require('./compartido');

const esquema = Joi.object({
  pregunta: Joi.string().trim().min(3).max(1000).required(),
});

const respuestas = [
  {
    temas: ['consentimiento', 'privacidad', 'datos personales'],
    respuesta: 'El administrador puede gestionar consentimientos en la sección de consentimiento. Para una solicitud de derechos, contacte al administrador de su organización.',
  },
  {
    temas: ['venta', 'registrar', 'producto'],
    respuesta: 'Registre primero el producto en el catálogo y luego cree la venta desde el módulo de ventas. El sistema conserva la organización del usuario autenticado.',
  },
  {
    temas: ['contraseña', 'clave', 'acceso'],
    respuesta: 'Use el flujo de recuperación de acceso de la aplicación. Soporte no debe solicitar ni recibir su contraseña.',
  },
];

async function ejecutar({ accion, parametros }) {
  exigirAccion(accion, 'responder');
  const { pregunta } = validar(esquema, parametros);
  const normalizada = pregunta.toLocaleLowerCase('es');
  const coincidencia = respuestas.find((item) => item.temas.some((tema) => normalizada.includes(tema)));

  return coincidencia
    ? { respuesta: coincidencia.respuesta, escalar_a_humano: false }
    : {
      respuesta: 'No puedo resolver esta consulta con la guía disponible.',
      escalar_a_humano: true,
      motivo: 'La consulta requiere revisión de soporte humano.',
    };
}

module.exports = { ejecutar };
