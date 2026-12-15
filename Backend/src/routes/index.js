const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const ventasRoutes = require('./ventas.routes');
const productosRoutes = require('./productos.routes');
const consultasRoutes = require('./consultas.routes');
const consentimientosRoutes = require('./consentimientos.routes');
const auditoriaRoutes = require('./auditoria.routes');
const agentesRoutes = require('./agentes.routes');
const documentosRoutes = require('./documentos.routes');
const erpRoutes = require('./erp.routes');
const haciendaRoutes = require('./hacienda.routes');
const adminRoutes = require('./admin.routes');
const metricsRoutes = require('./metrics.routes');
const asistenteVozRoutes = require('./asistenteVoz.routes');

router.use('/auth', authRoutes);
router.use('/ventas', ventasRoutes);
router.use('/productos', productosRoutes);
router.use('/products', productosRoutes);
router.use('/consultas', consultasRoutes);
router.use('/consentimientos', consentimientosRoutes);
router.use('/auditoria', auditoriaRoutes);
router.use('/agentes', agentesRoutes);
router.use('/documentos', documentosRoutes);
router.use('/erp', erpRoutes);
router.use('/hacienda', haciendaRoutes);
router.use('/admin', adminRoutes);
router.use('/metrics', metricsRoutes);
router.use('/asistente-voz', asistenteVozRoutes);

module.exports = router;
