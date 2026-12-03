import { useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import env from '../../config/env.js';
import LandingHeader from '../../components/landing/LandingHeader.jsx';
import LandingFooter from '../../components/landing/LandingFooter.jsx';

export default function PaymentResultPage() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const orderId = searchParams.get('orderId');

  useEffect(() => {
    if (!orderId) {
      setLoading(false);
      setError(location.pathname.endsWith('/cancel') ? 'El pago fue cancelado.' : 'Falta el identificador de la orden.');
      return;
    }
    fetch(`${env.paymentsApiUrl}/orders/${orderId}`)
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.mensaje || 'No fue posible consultar la orden.');
        setOrder(body);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [orderId, location.pathname]);

  const success = location.pathname.endsWith('/success') && order?.status === 'paid';
  return (
    <div className="land-page">
      <LandingHeader />
      <main className="land-container payment-page">
        {loading && <p role="status">Consultando el estado real del pago...</p>}
        {!loading && success && <h1>Pago exitoso</h1>}
        {!loading && !success && <h1>{location.pathname.endsWith('/cancel') ? 'Pago cancelado' : 'Pago pendiente o fallido'}</h1>}
        {order && <p>Estado: <strong>{order.status}</strong> — {order.amount} {order.currency}</p>}
        {error && <p role="alert">{error}</p>}
      </main>
      <LandingFooter />
    </div>
  );
}
