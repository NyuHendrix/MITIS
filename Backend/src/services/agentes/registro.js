const breidy = require('./breidy');
const analistaMargenes = require('./analistaMargenes');
const analistaReportes = require('./analistaReportes');
const lectorFacturas = require('./lectorFacturas');
const chatDocumentos = require('./chatDocumentos');
const generadorMultimedia = require('./generadorMultimedia');
const soporteCliente = require('./soporteCliente');
const asistenteCumplimiento = require('./asistenteCumplimiento');
const asistenteContable = require('./asistenteContable');
const mapeoCsv = require('./mapeoCsv');

module.exports = {
  breidy: { nombre: 'Breidy', proposito: 'Interpreta preguntas y las delega a agentes especializados.', roles: ['admin', 'analista', 'vendedor', 'auditor', 'collaborator', 'client'], servicio: breidy },
  analista_margenes: { codigoDb: 'analista_margen', nombre: 'Analista de márgenes', proposito: 'Calcula margen bruto con costos almacenados en ventas.', roles: ['admin', 'client', 'vendedor'], servicio: analistaMargenes },
  analista_reportes: { codigoDb: 'narrador_reportes', nombre: 'Analista de reportes', proposito: 'Resume ventas por periodo, producto y canal.', roles: ['admin', 'vendedor', 'client'], servicio: analistaReportes },
  lector_facturas: { nombre: 'Lector de facturas', proposito: 'Valida consistencia de facturas estructuradas y extrae datos desde imágenes con modelo de visión.', roles: ['admin', 'analista', 'collaborator'], servicio: lectorFacturas },
  chat_documentos: { nombre: 'Chat RAG de documentos propios', proposito: 'Responde con citas de los documentos internos indexados de la organización.', roles: ['admin', 'analista', 'vendedor', 'auditor', 'collaborator', 'client'], servicio: chatDocumentos },
  generador_multimedia: { codigoDb: 'pulso_sereno', nombre: 'Pulso sereno', proposito: 'Prepara un resumen visual con datos verificados y pronóstico lineal del periodo.', roles: ['admin'], servicio: generadorMultimedia },
  asistente_soporte: { nombre: 'Soporte al cliente', proposito: 'Resuelve preguntas frecuentes con búsqueda semántica o escala a una persona.', roles: ['admin', 'analista', 'vendedor', 'auditor', 'collaborator', 'client'], servicio: soporteCliente },
  cumplimiento: { nombre: 'Asistente de cumplimiento', proposito: 'Consulta estados de consentimiento dentro de la organización.', roles: ['admin', 'auditor'], servicio: asistenteCumplimiento },
  asistente_contable: { nombre: 'Asistente contable', proposito: 'Prepara un borrador de cierre con datos registrados y límites explícitos.', roles: ['admin'], servicio: asistenteContable },
  mapeo_csv: { nombre: 'Mapeo de CSV', proposito: 'Sugiere la correspondencia entre encabezados de un CSV y los campos de ventas.', roles: ['admin', 'vendedor'], servicio: mapeoCsv },
};
