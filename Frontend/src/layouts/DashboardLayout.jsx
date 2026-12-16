/**
 * @module src/layouts/DashboardLayout
 * @responsibility Sidebar de vidrio con menú dinámico por rol + barra superior.
 * @requirements RF-04, RNF-06
 */
import { Link } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar.jsx';
import Topbar from '../components/layout/Topbar.jsx';
import MobileNav from '../components/layout/MobileNav.jsx';
import SessionExpiryModal from '../components/feedback/SessionExpiryModal.jsx';
import useSessionTimeout from '../hooks/useSessionTimeout.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLES } from '../utils/roles.js';
import VoiceAssistant from '../components/VoiceAssistant.jsx';

export default function DashboardLayout({ children }) {
  const sessionTimeout = useSessionTimeout();
  const { user } = useAuth();
  const trialExpired = user?.subscriptionStatus === 'expired'
    || (user?.subscriptionStatus === 'trial' && user?.trialEndsAt && new Date(user.trialEndsAt) <= new Date());

  const isPymeOrMaster = user?.role === ROLES.PYME || user?.role === ROLES.ADMIN_MASTER;

  return (
    <div className={`mitis-dash${isPymeOrMaster ? ' mitis-dash--pyme' : ''}`}>
      <Sidebar />
      <div className="mitis-dash__workspace">
        <Topbar />
        <main className="mitis-dash__main">
          {user?.subscriptionStatus === 'trial' && (
            <aside className="mitis-trial-banner" role="status">
              Prueba gratuita: finaliza el {new Date(user.trialEndsAt).toLocaleDateString('es-CR')}.
            </aside>
          )}
          {trialExpired && (
            <aside className="mitis-trial-banner expired" role="alert">
              Tu periodo de prueba de 7 días terminó. Las operaciones de negocio están pausadas.
              {' '}<Link to="/planes">Ver planes</Link>
            </aside>
          )}
          {children}
        </main>
        <MobileNav />
      </div>
      <SessionExpiryModal open={sessionTimeout.warning} onDismiss={sessionTimeout.dismissWarning} onLogout={sessionTimeout.logout} />
      {(user?.role === ROLES.PYME || user?.role === ROLES.ADMIN_MASTER) && <VoiceAssistant />}
    </div>
  );
}
