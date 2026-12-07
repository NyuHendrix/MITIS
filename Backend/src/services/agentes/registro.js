const breidy = require('./breidy');
const analistaMargenes = require('./analistaMargenes');
const analistaReportes = require('./analistaReportes');
const lectorFacturas = require('./lectorFacturas');
const chatDocumentos = require('./chatDocumentos');
const generadorMultimedia = require('./generadorMultimedia');
const soporteCliente = require('./soporteCliente');
const asistenteCumplimiento = require('./asistenteCumplimiento');
const asistenteContable = require('./asistenteContable');

module.exports = {
  breidy: { nombre: 'Breidy', proposito: 'Interpreta preguntas y las delega a agentes especializados.', roles: ['admin', 'analista', 'vendedor', 'auditor'], servicio: breidy },
  analista_margenes: { nombre: 'Analista de márgenes', proposito: 'Calcula margen bruto con costos almacenados en ventas.', roles: ['admin'], servicio: analistaMargenes },
  analista_reportes: { nombre: 'Analista de reportes', proposito: 'Resume ventas por periodo, producto y canal.', roles: ['admin', 'vendedor'], servicio: analistaReportes },
  lector_facturas: { nombre: 'Lector de facturas', proposito: 'Valida consistencia de facturas estructuradas.', roles: ['analista'], servicio: lectorFacturas },
  chat_documentos: { nombre: 'Chat RAG de documentos propios', proposito: 'Responde solo cuando existan documentos internos indexados.', roles: ['admin', 'analista', 'vendedor', 'auditor'], servicio: chatDocumentos },
  generador_multimedia: { nombre: 'Generador multimedia', proposito: 'Prepara datos de un resumen visual compartible.', roles: ['admin'], servicio: generadorMultimedia },
  asistente_soporte: { nombre: 'Soporte al cliente', proposito: 'Resuelve preguntas frecuentes o escala a una persona.', roles: ['admin', 'analista', 'vendedor', 'auditor', 'collaborator', 'client'], servicio: soporteCliente },
  cumplimiento: { nombre: 'Asistente de cumplimiento', proposito: 'Consulta estados de consentimiento dentro de la organización.', roles: ['auditor'], servicio: asistenteCumplimiento },
  asistente_contable: { nombre: 'Asistente contable', proposito: 'Prepara un borrador de cierre con datos registrados y límites explícitos.', roles: ['admin'], servicio: asistenteContable },
};
