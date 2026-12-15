const express = require('express');
const Joi = require('joi');
const db = require('../config/db');
const ventaModel = require('../models/venta.model');
const verifyJWT = require('../middlewares/verifyJWT');
const rbac = require('../middlewares/rbac');
const validate = require('../middlewares/validate');

const router = express.Router();
const readRoles = ['admin', 'analista', 'vendedor', 'auditor'];
const uuidSchema = Joi.string().guid().required();
const dateSchema = Joi.date().iso();

const saleSchema = Joi.object({
  producto_id: Joi.string().guid().required(),
  fecha: dateSchema,
  cantidad: Joi.number().integer().min(1).required(),
  precio_total: Joi.number().min(0).precision(2).required(),
  origen: Joi.string().valid('csv', 'manual', 'api').required(),
});
const csvImportSchema = Joi.object({
  archivo: Joi.string().trim().min(1).max(255).required(),
  ventas: Joi.array().items(Joi.object({
    producto: Joi.string().trim().min(1).max(200).required(),
    fecha: Joi.date().iso().allow(null).default(null),
    cantidad: Joi.number().integer().min(1).max(1000000).required(),
    precio_total: Joi.number().min(0).precision(2).required(),
  }).unknown(false)).min(1).max(1000).required(),
}).unknown(false);

function normalizeProductName(name) {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
}

async function importCsvSales(req, res) {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const cargaResult = await client.query(
      `INSERT INTO cargas_csv (organizacion_id, usuario_id, archivo, filas_validas, estado)
       VALUES ($1, $2, $3, $4, 'procesada')
       RETURNING id`,
      [req.usuario.organizacion_id, req.usuario.id, req.body.archivo, req.body.ventas.length]
    );
    const cargaId = cargaResult.rows[0].id;
    const productResult = await client.query(
      `SELECT id, nombre, precio_unitario, costo_unitario
       FROM productos
       WHERE organizacion_id = $1`,
      [req.usuario.organizacion_id]
    );
    const productsByName = new Map(
      productResult.rows.map((product) => [normalizeProductName(product.nombre), product])
    );
    const sales = [];
    let productsCreated = 0;

    for (const sale of req.body.ventas) {
      const productName = sale.producto.trim();
      const key = normalizeProductName(productName);
      let product = productsByName.get(key);
      if (!product) {
        const unitPrice = sale.precio_total / sale.cantidad;
        const created = await client.query(
          `INSERT INTO productos (organizacion_id, nombre, precio_unitario, costo_unitario)
           VALUES ($1, $2, $3, NULL)
           RETURNING id, nombre, precio_unitario, costo_unitario`,
          [req.usuario.organizacion_id, productName, unitPrice]
        );
        product = created.rows[0];
        productsByName.set(key, product);
        productsCreated += 1;
      }
      sales.push({ ...sale, producto_id: product.id, costo_unitario: product.costo_unitario });
    }

    for (let offset = 0; offset < sales.length; offset += 200) {
      const batch = sales.slice(offset, offset + 200);
      const values = [];
      const tuples = batch.map((sale, index) => {
        const parameter = index * 9;
        values.push(
          req.usuario.organizacion_id,
          cargaId,
          sale.producto_id,
          req.usuario.id,
          sale.fecha,
          sale.cantidad,
          sale.precio_total / sale.cantidad,
          sale.costo_unitario,
          sale.precio_total
        );
        return `($${parameter + 1}, $${parameter + 2}, $${parameter + 3}, $${parameter + 4},
                 COALESCE($${parameter + 5}::date, CURRENT_DATE), $${parameter + 6}, $${parameter + 7},
                 $${parameter + 8}, $${parameter + 9}, 'csv')`;
      });
      await client.query(
        `INSERT INTO ventas
          (organizacion_id, carga_id, producto_id, usuario_id, fecha, cantidad,
           precio_unitario, costo_unitario, precio_total, origen)
         VALUES ${tuples.join(', ')}`,
        values
      );
    }

    await client.query('COMMIT');
    return res.status(201).json({
      cargaId,
      filasImportadas: sales.length,
      productosCreados: productsCreated,
    });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

function validateId(req, res, next) {
  const { error } = uuidSchema.validate(req.params.id);
  if (error) {
    return res.status(400).json({ mensaje: 'El identificador de la venta no es válido.' });
  }
  return next();
}

router.get('/', verifyJWT, rbac(...readRoles), async (req, res) => {
  const filtersSchema = Joi.object({
    desde: dateSchema,
    hasta: dateSchema,
    producto_id: Joi.string().guid(),
  }).unknown(false);
  const { error, value } = filtersSchema.validate(req.query);
  if (error) {
    return res.status(400).json({ mensaje: 'Los filtros de búsqueda no son válidos.' });
  }

  const desde = value.desde?.toISOString().slice(0, 10);
  const hasta = value.hasta?.toISOString().slice(0, 10);
  if (desde && hasta && desde > hasta) {
    return res.status(400).json({ mensaje: 'El rango de fechas no es válido.' });
  }

  const rows = await ventaModel.listarPorOrganizacion(req.usuario.organizacion_id, {
    desde,
    hasta,
    productoId: value.producto_id,
  });
  return res.json(rows);
});

router.post(
  '/importar-csv',
  verifyJWT,
  rbac('admin', 'vendedor'),
  validate(csvImportSchema),
  importCsvSales
);

router.get('/:id', verifyJWT, rbac(...readRoles), validateId, async (req, res) => {
  const { rows } = await db.query(
    `SELECT v.*, p.nombre AS producto_nombre
     FROM ventas v
     LEFT JOIN productos p
       ON p.id = v.producto_id AND p.organizacion_id = v.organizacion_id
     WHERE v.organizacion_id = $1 AND v.id = $2`,
    [req.usuario.organizacion_id, req.params.id]
  );
  if (!rows[0]) {
    return res.status(404).json({ mensaje: 'Venta no encontrada.' });
  }
  return res.json(rows[0]);
});

router.post(
  '/',
  verifyJWT,
  rbac('admin', 'vendedor'),
  validate(saleSchema),
  async (req, res) => {
    const { producto_id, fecha = null, cantidad, precio_total, origen } = req.body;
    const { rows } = await db.query(
      `INSERT INTO ventas (
         organizacion_id, producto_id, usuario_id, fecha, cantidad,
         precio_unitario, costo_unitario, precio_total, origen
       )
       SELECT $1, p.id, $3, COALESCE($4::date, CURRENT_DATE), $5,
              round($6::numeric / $5, 2), p.costo_unitario, $6, $7
       FROM productos p
       WHERE p.id = $2 AND p.organizacion_id = $1
       RETURNING *`,
      [
        req.usuario.organizacion_id,
        producto_id,
        req.usuario.id,
        fecha,
        cantidad,
        precio_total,
        origen,
      ]
    );

    if (!rows[0]) {
      return res.status(404).json({ mensaje: 'Producto no encontrado.' });
    }
    return res.status(201).json(rows[0]);
  }
);

module.exports = router;
