const express = require('express');
const Joi = require('joi');
const Stripe = require('stripe');
const db = require('../config/db');
const env = require('../config/env');
const verifyJWT = require('../middlewares/verifyJWT');

const router = express.Router();
const paypalBaseUrl = 'https://api-m.sandbox.paypal.com';

async function paypalRequest(path, options = {}) {
  const token = Buffer.from(`${env.paypalClientId}:${env.paypalClientSecret}`).toString('base64');
  const tokenResponse = await fetch(`${paypalBaseUrl}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${token}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  if (!tokenResponse.ok) throw new Error('No fue posible autenticar con PayPal.');
  const { access_token: accessToken } = await tokenResponse.json();

  const response = await fetch(`${paypalBaseUrl}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw Object.assign(new Error(body.message || 'Error en la API de PayPal.'), { status: 502, details: body });
  }
  return body;
}

async function findProduct(req, productId) {
  const { rows } = await db.query(
    `SELECT id, nombre, precio_unitario
     FROM productos
     WHERE organizacion_id = $1 AND id = $2`,
    [req.usuario.organizacion_id, productId]
  );
  return rows[0];
}

async function createOrder(provider, req, product) {
  const amount = Number(product.precio_unitario).toFixed(2);
  const { rows } = await db.query(
    `INSERT INTO orders (provider, organizacion_id, usuario_id, amount, currency, status)
     VALUES ($1, $2, $3, $4, 'USD', 'pending')
     RETURNING id, provider, provider_ref, amount, currency, status, created_at`,
    [provider, req.usuario.organizacion_id, req.usuario.id, amount]
  );
  return rows[0];
}

router.post('/payments/stripe/create-checkout-session', verifyJWT, async (req, res) => {
  const schema = Joi.object({ productId: Joi.string().guid().required() });
  const { error, value } = schema.validate(req.body);
  if (error) return res.status(400).json({ mensaje: 'El producto no es válido.' });
  if (!env.stripeSecretKey) return res.status(503).json({ mensaje: 'Stripe sandbox no está configurado.' });

  const product = await findProduct(req, value.productId);
  if (!product) return res.status(404).json({ mensaje: 'Producto no encontrado.' });

  const order = await createOrder('stripe', req, product);
  const stripe = new Stripe(env.stripeSecretKey);
  const amountCents = Math.round(Number(order.amount) * 100);
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: [{ quantity: 1, price_data: {
      currency: order.currency.toLowerCase(),
      unit_amount: amountCents,
      product_data: { name: product.nombre },
    } }],
    metadata: { orderId: order.id },
    success_url: `${env.frontendUrl}/payment/success?orderId=${order.id}`,
    cancel_url: `${env.frontendUrl}/payment/cancel?orderId=${order.id}`,
  });

  await db.query('UPDATE orders SET provider_ref = $1 WHERE id = $2', [session.id, order.id]);
  return res.status(201).json({ orderId: order.id, url: session.url });
});

async function stripeWebhook(req, res) {
  if (!env.stripeSecretKey || !env.stripeWebhookSecret) {
    return res.status(503).json({ mensaje: 'Stripe sandbox no está configurado.' });
  }
  const stripe = new Stripe(env.stripeSecretKey);
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], env.stripeWebhookSecret);
  } catch {
    return res.status(400).json({ mensaje: 'Firma de Stripe inválida.' });
  }

  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const inserted = await client.query(
      `INSERT INTO payment_events (provider, event_id, event_type)
       VALUES ('stripe', $1, $2)
       ON CONFLICT (provider, event_id) DO NOTHING`,
      [event.id, event.type]
    );
    if (inserted.rowCount > 0 && event.type === 'checkout.session.completed') {
      const orderId = event.data.object.metadata?.orderId;
      if (orderId) {
        await client.query(
          `UPDATE orders SET status = 'paid', provider_ref = COALESCE(provider_ref, $1)
           WHERE id = $2 AND status <> 'paid'`,
          [event.data.object.id, orderId]
        );
      }
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
  return res.json({ received: true });
}

router.post('/payments/paypal/create-order', verifyJWT, async (req, res) => {
  const schema = Joi.object({ productId: Joi.string().guid().required() });
  const { error, value } = schema.validate(req.body);
  if (error) return res.status(400).json({ mensaje: 'El producto no es válido.' });
  if (!env.paypalClientId || !env.paypalClientSecret) {
    return res.status(503).json({ mensaje: 'PayPal sandbox no está configurado.' });
  }

  const product = await findProduct(req, value.productId);
  if (!product) return res.status(404).json({ mensaje: 'Producto no encontrado.' });
  const order = await createOrder('paypal', req, product);
  const paypalOrder = await paypalRequest('/v2/checkout/orders', {
    method: 'POST',
    body: JSON.stringify({
      intent: 'CAPTURE',
      purchase_units: [{
        custom_id: order.id,
        description: product.nombre,
        amount: { currency_code: order.currency, value: order.amount },
      }],
      application_context: {
        brand_name: 'MITIS',
        return_url: `${env.frontendUrl}/payment/success?orderId=${order.id}`,
        cancel_url: `${env.frontendUrl}/payment/cancel?orderId=${order.id}`,
      },
    }),
  });
  await db.query('UPDATE orders SET provider_ref = $1 WHERE id = $2', [paypalOrder.id, order.id]);
  return res.status(201).json({ orderId: order.id, paypalOrderId: paypalOrder.id });
});

router.post('/payments/paypal/capture-order', verifyJWT, async (req, res) => {
  const schema = Joi.object({ paypalOrderId: Joi.string().required(), orderId: Joi.string().guid().required() });
  const { error, value } = schema.validate(req.body);
  if (error) return res.status(400).json({ mensaje: 'La orden no es válida.' });

  const { rows } = await db.query(
    'SELECT * FROM orders WHERE id = $1 AND provider = $2 AND organizacion_id = $3',
    [value.orderId, 'paypal', req.usuario.organizacion_id]
  );
  if (!rows[0]) return res.status(404).json({ mensaje: 'Orden no encontrada.' });
  if (rows[0].provider_ref !== value.paypalOrderId) {
    return res.status(400).json({ mensaje: 'La orden de PayPal no coincide.' });
  }
  if (rows[0].status === 'paid') return res.json(rows[0]);

  const capture = await paypalRequest(`/v2/checkout/orders/${value.paypalOrderId}/capture`, { method: 'POST', body: '{}' });
  if (capture.status !== 'COMPLETED') {
    await db.query("UPDATE orders SET status = 'failed' WHERE id = $1", [value.orderId]);
    return res.status(422).json({ mensaje: 'PayPal no pudo completar el pago.', status: capture.status });
  }

  const captureAmount = capture.purchase_units?.[0]?.payments?.captures?.[0]?.amount;
  if (captureAmount && (captureAmount.value !== rows[0].amount || captureAmount.currency_code !== rows[0].currency)) {
    return res.status(422).json({ mensaje: 'El monto capturado no coincide con la orden.' });
  }
  await db.query("UPDATE orders SET status = 'paid' WHERE id = $1", [value.orderId]);
  const { rows: updated } = await db.query('SELECT * FROM orders WHERE id = $1', [value.orderId]);
  return res.json(updated[0]);
});

router.post('/payments/paypal/webhook', async (req, res) => {
  if (!env.paypalWebhookId) return res.status(503).json({ mensaje: 'PayPal webhook no está configurado.' });
  const verification = await paypalRequest('/v1/notifications/verify-webhook-signature', {
    method: 'POST',
    body: JSON.stringify({
      auth_algo: req.headers['paypal-auth-algo'],
      cert_url: req.headers['paypal-cert-url'],
      transmission_id: req.headers['paypal-transmission-id'],
      transmission_sig: req.headers['paypal-transmission-sig'],
      transmission_time: req.headers['paypal-transmission-time'],
      webhook_id: env.paypalWebhookId,
      webhook_event: req.body,
    }),
  });
  if (verification.verification_status !== 'SUCCESS') {
    return res.status(400).json({ mensaje: 'Firma de PayPal inválida.' });
  }

  const event = req.body;
  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const inserted = await client.query(
      `INSERT INTO payment_events (provider, event_id, event_type)
       VALUES ('paypal', $1, $2)
       ON CONFLICT (provider, event_id) DO NOTHING`,
      [event.id, event.event_type]
    );
    if (inserted.rowCount > 0 && event.event_type === 'PAYMENT.CAPTURE.COMPLETED') {
      const resource = event.resource || {};
      const paypalOrderId = resource.supplementary_data?.related_ids?.order_id;
      const orderId = resource.custom_id;
      if (paypalOrderId || orderId) {
        await client.query(
          `UPDATE orders SET status = 'paid'
           WHERE provider = 'paypal'
             AND ($1::uuid IS NULL OR id = $1)
             AND ($2::text IS NULL OR provider_ref = $2)
             AND status <> 'paid'`,
          [orderId || null, paypalOrderId || null]
        );
      }
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
  return res.json({ received: true });
});

// Requiere sesión y filtra por organización: una orden solo es visible para el
// tenant que la creó (antes se consultaba por id sin autenticación).
router.get('/orders/:id', verifyJWT, async (req, res) => {
  const schema = Joi.object({ id: Joi.string().guid().required() });
  const { error, value } = schema.validate(req.params);
  if (error) return res.status(400).json({ mensaje: 'La orden no es válida.' });
  const { rows } = await db.query(
    `SELECT id, provider, provider_ref, amount, currency, status, created_at
     FROM orders
     WHERE id = $1 AND organizacion_id = $2`,
    [value.id, req.usuario.organizacion_id]
  );
  if (!rows[0]) return res.status(404).json({ mensaje: 'Orden no encontrada.' });
  return res.json(rows[0]);
});

module.exports = { router, stripeWebhook };
