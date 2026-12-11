import { useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { getSupabaseClient } from '../../services/supabaseAuth.js';

export default function UsersPage() {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    let channel;

    async function loadProfiles() {
      try {
        const supabase = getSupabaseClient();
        let query = supabase
          .from('profiles')
          .select('id, full_name, email, role, company_id')
          .order('created_at', { ascending: false });

        if (user?.role !== 'admin') {
          query = query.eq('company_id', user?.organizacion_id);
        }

        const { data, error: loadError } = await query;
        if (loadError) throw loadError;
        if (active) setProfiles(data || []);

        channel = supabase
          .channel('profiles-admin-users')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
            loadProfiles().catch(() => {});
          })
          .subscribe();
      } catch (caught) {
        if (active) setError(caught.message || 'No pudimos cargar los usuarios.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfiles();
    return () => {
      active = false;
      if (channel) getSupabaseClient().removeChannel(channel);
    };
  }, [user?.role, user?.organizacion_id]);

  const roleCount = (role) => profiles.filter((profile) => profile.role === role).length;

  return (
    <div>
      <div className="mitis-page-head">
        <div><p>Administración de acceso</p><h1>Usuarios y roles</h1></div>
        <button className="mitis-button primary" type="button" disabled><UserPlus size={15}/>Invitar</button>
      </div>
      {error && <div className="mitis-card" role="alert">{error}</div>}
      <section className="mitis-kpi-grid">
        {[
          ['Usuarios activos', loading ? '—' : String(profiles.length), 'Supabase'],
          ['Administradores', loading ? '—' : String(roleCount('admin')), 'Acceso total'],
          ['PYME', loading ? '—' : String(roleCount('pyme')), 'Empresa'],
          ['Colaboradores', loading ? '—' : String(roleCount('colaborador')), 'Acceso limitado']
        ].map(([label, value, detail]) => (
          <article className="mitis-kpi" key={label}>
            <div className="mitis-kpi__head"><span>{label}</span></div>
            <strong>{value}</strong><small>{detail}</small>
          </article>
        ))}
      </section>
      {!loading && profiles.length > 0 && (
        <section className="mitis-card">
          {profiles.map((profile) => (
            <div key={profile.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
              <div><strong>{profile.full_name || profile.email}</strong><br /><small>{profile.email}</small></div>
              <small>{profile.role}</small>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
