import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import env from '../../config/env.js';
import LandingHeader from '../../components/landing/LandingHeader.jsx';
import LandingFooter from '../../components/landing/LandingFooter.jsx';

async function postPayment(path, body) {
  const response = await fetch(`${env.paymentsApiUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.mensaje || 'No fue posible iniciar el pago.');
  return data;
}

export default function CheckoutPage() {
  const [searchParams] = useSearchParams();
  const [productId, setProductId] = useState(searchParams.get('productId') || '');
  const [provider, setProvider] = useState('stripe');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [paypalReady, setPaypalReady] = useState(false);

  useEffect(() => {
    if (!env.paypalClientId) return undefined;
    const existing = document.querySelector('script[data-mitis-paypal]');
    if (existing) return undefined;
    const script = document.createElement('script');
    script.src = `https://www.sandbox.paypal.com/sdk/js?client-id=${encodeURIComponent(env.paypalClientId)}&currency=USD&intent=capture`;
    script.async = true;
    script.dataset.mitisPaypal = 'true';
    script.onload = () => setPaypalReady(true);
    script.onerror = () => setError('No fue posible cargar PayPal Sandbox.');
    document.body.appendChild(script);
    return undefined;
  }, []);

  useEffect(() => {
    if (provider !== 'paypal' || !paypalReady || !window.paypal || !document.querySelector('#paypal-button-container')) return undefined;
    document.querySelector('#paypal-button-container').innerHTML = '';
    window.paypal.Buttons({
      createOrder: async () => {
        setError('');
        const result = await postPayment('/payments/paypal/create-order', { productId });
        sessionStorage.setItem('mitis-paypal-order', JSON.stringify({
          orderId: result.orderId,
          paypalOrderId: result.paypalOrderId,
        }));
        return result.paypalOrderId;
      },
      onApprove: async (data) => {
        setLoading(true);
        const saved = JSON.parse(sessionStorage.getItem('mitis-paypal-order') || '{}');
        try {
          await postPayment('/payments/paypal/capture-order', {
            paypalOrderId: data.orderID,
            orderId: saved.orderId,
          });
          window.location.href = `/payment/success?orderId=${saved.orderId}`;
        } catch (err) {
          setError(err.message);
        } finally {
          setLoading(false);
        }
      },
      onCancel: (data) => {
        const saved = JSON.parse(sessionStorage.getItem('mitis-paypal-order') || '{}');
        window.location.href = saved.orderId
          ? `/payment/cancel?orderId=${saved.orderId}`
          : `/payment/cancel?paypalOrderId=${data.orderID}`;
      },
      onError: () => setError('PayPal no pudo iniciar o completar el pago.'),
    }).render('#paypal-button-container');
  }, [provider, productId, paypalReady]);

  const startStripe = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await postPayment('/payments/stripe/create-checkout-session', { productId });
      window.location.assign(result.url);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="land-page">
      <LandingHeader />
      <main className="land-container payment-page">
        <h1>Checkout seguro</h1>
        <div role="radiogroup" aria-label="Método de pago">
          <button type="button" aria-pressed={provider === 'stripe'} onClick={() => setProvider('stripe')}>Stripe</button>
          <button type="button" aria-pressed={provider === 'paypal'} onClick={() => setProvider('paypal')}>PayPal</button>
        </div>
        <label>
          ID del producto
          <input value={productId} onChange={(event) => setProductId(event.target.value)} placeholder="UUID del producto" />
        </label>
        {error && <p role="alert">{error}</p>}
        {provider === 'stripe' ? (
          <button type="button" disabled={!productId || loading} onClick={startStripe}>
            {loading ? 'Redirigiendo...' : 'Pagar con Stripe'}
          </button>
        ) : (
          <div id="paypal-button-container" />
        )}
      </main>
      <LandingFooter />
    </div>
  );
}
