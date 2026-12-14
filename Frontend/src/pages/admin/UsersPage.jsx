import { useEffect, useMemo, useState } from 'react';
import { Save, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { usersApi } from '../../api/users.api.js';

const ROLE_ORDER = ['admin_maestro', 'admin', 'auditor', 'pyme', 'vendedor', 'analista'];
const ROLE_LABELS = {
  admin_maestro: 'Administrador maestro',
  admin: 'Administrador',
  auditor: 'Auditor',
  pyme: 'Cliente (PYME)',
  vendedor: 'Cliente (legado)',
  analista: 'Colaborador'
};
const ROLE_OPTIONS = [
  { value: 'admin_maestro', label: ROLE_LABELS.admin_maestro },
  { value: 'admin', label: ROLE_LABELS.admin },
  { value: 'auditor', label: ROLE_LABELS.auditor },
  { value: 'pyme', label: ROLE_LABELS.pyme },
  { value: 'analista', label: ROLE_LABELS.analista }
];

export default function UsersPage() {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [roleChanges, setRoleChanges] = useState({});
  const [savingId, setSavingId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const isMaster = user?.role === 'admin_maestro';

  useEffect(() => {
    let active = true;
    usersApi.list()
      .then((items) => { if (active) setAccounts(items); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const orderedAccounts = useMemo(() => [...accounts].sort((first, second) => {
    const firstRole = ROLE_ORDER.indexOf(first.role);
    const secondRole = ROLE_ORDER.indexOf(second.role);
    const roleDifference = (firstRole === -1 ? ROLE_ORDER.length : firstRole)
      - (secondRole === -1 ? ROLE_ORDER.length : secondRole);
    return roleDifference || first.accountNumber - second.accountNumber;
  }), [accounts]);

  const roleCount = (role) => accounts.filter((account) => account.role === role).length;
  const availableRoles = isMaster ? ROLE_OPTIONS : ROLE_OPTIONS.filter((role) => role.value === 'analista');

  async function saveRole(account) {
    const role = roleChanges[account.id];
    if (!role || role === account.role || savingId) return;
    setSavingId(account.id);
    setError('');
    setNotice('');
    try {
      await usersApi.updateRole(account.id, role);
      setAccounts((current) => current.map((item) => item.id === account.id ? { ...item, role } : item));
      setRoleChanges((current) => {
        const next = { ...current };
        delete next[account.id];
        return next;
      });
      setNotice(`Se actualizó el rol de la cuenta ${String(account.accountNumber).padStart(2, '0')}.`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingId('');
    }
  }

  return (
    <div>
      <div className="mitis-page-head">
        <div><p>Administración de acceso</p><h1>Usuarios y roles</h1></div>
        <span className="mitis-button secondary"><Users size={15} />Orden por rol</span>
      </div>
      <p className="mitis-card__sub">
        {isMaster
          ? 'El administrador maestro gestiona roles privilegiados en todas las organizaciones.'
          : 'El administrador de empresa solo puede asignar colaboradores de su organización.'}
        {' '}No se muestran nombres ni correos.
      </p>
      {error && <div className="mitis-card" role="alert">{error}</div>}
      {notice && <p role="status">{notice}</p>}
      <section className="mitis-kpi-grid">
        {[
          ['Cuentas registradas', loading ? '—' : String(accounts.length), isMaster ? 'Todas las organizaciones' : 'Tu organización'],
          ['Administradores maestros', loading ? '—' : String(roleCount('admin_maestro')), 'Acceso global'],
          ['Auditores', loading ? '—' : String(roleCount('auditor')), 'Solo lectura'],
          ['Clientes PYME', loading ? '—' : String(roleCount('pyme')), 'Prueba de 7 días al registrarse']
        ].map(([label, value, detail]) => (
          <article className="mitis-kpi" key={label}>
            <div className="mitis-kpi__head"><span>{label}</span></div>
            <strong>{value}</strong><small>{detail}</small>
          </article>
        ))}
      </section>
      {!loading && orderedAccounts.length > 0 && (
        <section className="mitis-card" aria-label="Cuentas registradas">
          <h2>Orden de cuentas registradas</h2>
          <p className="mitis-card__sub">Ordenadas por nivel de rol; los registros se consultan en tiempo real.</p>
          {orderedAccounts.map((account) => {
            const changedRole = roleChanges[account.id] || account.role;
            const canEdit = isMaster
              ? account.id !== user?.id
              : user?.role === 'admin' && account.role !== 'admin' && account.role !== 'admin_maestro';
            const options = isMaster
              ? ROLE_OPTIONS
              : availableRoles.filter((option) => option.value === account.role || option.value === 'analista');
            return (
              <div className="mitis-user-role-row" key={account.id}>
                <strong>Cuenta {String(account.accountNumber).padStart(2, '0')}</strong>
                <span>{ROLE_LABELS[account.role] || account.role}</span>
                {canEdit && (
                  <div className="mitis-user-role-row__edit">
                    <label className="sr-only" htmlFor={`role-${account.id}`}>Rol para cuenta {account.accountNumber}</label>
                    <select
                      id={`role-${account.id}`}
                      value={changedRole}
                      onChange={(event) => setRoleChanges((current) => ({ ...current, [account.id]: event.target.value }))}
                    >
                      {!options.some((option) => option.value === changedRole) && (
                        <option value={changedRole}>{ROLE_LABELS[changedRole] || changedRole}</option>
                      )}
                      {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                    <button
                      className="mitis-button secondary"
                      type="button"
                      disabled={changedRole === account.role || Boolean(savingId)}
                      onClick={() => saveRole(account)}
                      aria-label={`Guardar rol de cuenta ${account.accountNumber}`}
                    >
                      <Save size={15} />{savingId === account.id ? 'Guardando…' : 'Guardar'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}
      {!loading && !error && !accounts.length && (
        <section className="mitis-card" role="status">No hay cuentas registradas para mostrar.</section>
      )}
      {loading && <p role="status">Cargando cuentas registradas…</p>}
    </div>
  );
}
