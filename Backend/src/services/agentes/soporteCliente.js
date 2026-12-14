const Joi = require('joi');
const { validar, exigirAccion } = require('./compartido');
const { crearIndice } = require('../ia/modelosLocal/embeddings');
const { tokenizar } = require('../ia/modelosLocal/texto');

const MODELO = 'local:embeddings-faq-v1';
const UMBRAL_FAQ = 0.2;

const esquema = Joi.object({
  pregunta: Joi.string().trim().min(3).max(1000).required(),
});

const preguntasFrecuentes = [
  {
    tema: 'consentimiento',
    pregunta: '¿Cómo gestiono los consentimientos y la privacidad de datos personales?',
    temas: [
      'consentimiento',
      'privacidad',
      'datos personales',
      'protege mis datos',
      'protección de datos',
    ],
    respuesta: 'El administrador puede gestionar consentimientos en la sección de consentimiento. Para una solicitud de derechos, contacte al administrador de su organización.',
  },
  {
    tema: 'ventas',
    pregunta: '¿Cómo registro una venta y un producto en el catálogo?',
    temas: ['venta', 'registrar venta', 'producto', 'catálogo', 'registro de venta'],
    respuesta: 'Registre primero el producto en el catálogo y luego cree la venta desde el módulo de ventas. El sistema conserva la organización del usuario autenticado.',
  },
  {
    tema: 'acceso',
    pregunta: 'No puedo acceder a mi cuenta u olvidé mi contraseña',
    temas: ['contraseña', 'clave', 'acceso', 'iniciar sesión', 'no puedo entrar', 'mi cuenta'],
    respuesta: 'Use el flujo de recuperación de acceso de la aplicación. Soporte no debe solicitar ni recibir su contraseña.',
  },
  {
    tema: 'carga_csv',
    pregunta: '¿Cómo cargo un CSV de ventas?',
    temas: ['carga masiva', 'subir csv', 'importar csv', 'archivo csv', 'columnas', 'mapeo'],
    respuesta: 'La carga masiva de ventas usa un archivo CSV con columnas de fecha, producto, cantidad, precio unitario y método de pago. El agente de mapeo de CSV sugiere la correspondencia de columnas; revise el mapeo antes de confirmar la importación.',
  },
  {
    tema: 'facturas',
    pregunta: '¿Cómo valido o extraigo los datos de una factura?',
    temas: ['factura', 'comprobante', 'extraer factura', 'leer factura'],
    respuesta: 'El lector de facturas valida la consistencia aritmética de facturas estructuradas y, si hay un modelo de visión configurado, extrae los datos desde una imagen. Toda extracción requiere revisión humana y no se registra automáticamente.',
  },
  {
    tema: 'reportes',
    pregunta: '¿Cómo obtengo reportes, resúmenes o indicadores de ventas?',
    temas: ['reporte', 'resumen', 'indicadores', 'pulso sereno', 'visualización'],
    respuesta: 'El analista de reportes y Pulso sereno generan resúmenes con datos verificados del periodo. Pulso sereno devuelve JSON para que la interfaz construya la tarjeta visual y un pronóstico lineal del periodo.',
  },
];

const indice = crearIndice();
indice.indexar(preguntasFrecuentes.map((item) => ({
  id: item.tema,
  titulo: item.pregunta,
  contenido: `${item.pregunta} ${item.temas.join(' ')}`,
})));

function comparteTokens(pregunta, faq) {
  const tokensConsulta = new Set(tokenizar(pregunta));
  const tokensFaq = new Set(tokenizar(`${faq.pregunta} ${faq.temas.join(' ')}`));
  for (const token of tokensConsulta) {
    if (tokensFaq.has(token)) return true;
  }
  return false;
}

async function ejecutar({ accion, parametros }) {
  exigirAccion(accion, 'responder');
  const { pregunta } = validar(esquema, parametros);
  const [coincidencia] = indice.buscar(pregunta, { limite: 1, umbral: UMBRAL_FAQ });
  const faq = coincidencia
    ? preguntasFrecuentes.find((item) => item.tema === coincidencia.documento_id)
    : null;

  if (!faq || !comparteTokens(pregunta, faq)) {
    return {
      respuesta: 'No puedo resolver esta consulta con la guía disponible.',
      escalar_a_humano: true,
      motivo: 'La consulta requiere revisión de soporte humano.',
      modelo: MODELO,
    };
  }

  return {
    respuesta: faq.respuesta,
    tema: faq.tema,
    confianza: coincidencia.puntaje,
    escalar_a_humano: false,
    modelo: MODELO,
  };
}

module.exports = { ejecutar, MODELO, UMBRAL_FAQ };
