import { useCallback, useEffect, useState } from 'react';
import { Building2, Pencil, Plus, Trash2 } from 'lucide-react';
import httpClient from '../../api/httpClient.js';

export default function OrganizationsPage() {
  const [orgs, setOrgs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [nombre, setNombre] = useState('');
  const [plan, setPlan] = useState('basico');
  const [editingId, setEditingId] = useState(null);
  const [editNombre, setEditNombre] = useState('');
  const [editPlan, setEditPlan] = useState('basico');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await httpClient.get('/admin/organizaciones');
      setOrgs(Array.isArray(data) ? data : (data?.data || []));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleCreate(e) {
    e.preventDefault();
    if (!nombre.trim()) return;
    setBusy(true);
    setError('');
    try {
      await httpClient.post('/admin/organizaciones', { nombre: nombre.trim(), plan });
      setNombre('');
      setPlan('basico');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveEdit(id) {
    setBusy(true);
    setError('');
    try {
      await httpClient.patch(`/admin/organizaciones/${id}`, { nombre: editNombre.trim(), plan: editPlan });
      setEditingId(null);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id) {
    setBusy(true);
    setError('');
    try {
      await httpClient.delete(`/admin/organizaciones/${id}`);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="agent-page">
      <div className="mitis-page-head">
        <div>
          <p>Administración · Multi-tenant</p>
          <h1>Organizaciones</h1>
        </div>
      </div>

      {error && <p className="mitis-dashboard-message" role="alert">{error}</p>}

      <section className="mitis-card" style={{ marginBottom: '1.25rem' }}>
        <h2>Nueva organización</h2>
        <form onSubmit={handleCreate} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <label style={{ flex: '1 1 220px' }}>
            Nombre
            <input
              className="mitis-input"
              type="text"
              placeholder="Ej. Café del Valle"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
            />
          </label>
          <label style={{ flex: '0 1 180px' }}>
            Plan
            <select className="mitis-input" value={plan} onChange={(e) => setPlan(e.target.value)}>
              <option value="basico">Básico</option>
              <option value="pro">Pro</option>
              <option value="empresarial">Empresarial</option>
            </select>
          </label>
          <button className="mitis-button primary" type="submit" disabled={busy}>
            <Plus size={15} /> Crear organización
          </button>
        </form>
      </section>

      <section className="mitis-card">
        <h2>Listado ({orgs.length})</h2>
        {loading ? (
          <p>Cargando organizaciones…</p>
        ) : orgs.length === 0 ? (
          <p>No hay organizaciones registradas.</p>
        ) : (
          <table className="mitis-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Plan</th>
                <th>Creada</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {orgs.map((org) => (
                <tr key={org.id}>
                  <td>
                    {editingId === org.id ? (
                      <input
                        className="mitis-input"
                        value={editNombre}
                        onChange={(e) => setEditNombre(e.target.value)}
                      />
                    ) : (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Building2 size={15} /> <strong>{org.nombre}</strong>
                      </span>
                    )}
                  </td>
                  <td>
                    {editingId === org.id ? (
                      <select className="mitis-input" value={editPlan} onChange={(e) => setEditPlan(e.target.value)}>
                        <option value="basico">Básico</option>
                        <option value="pro">Pro</option>
                        <option value="empresarial">Empresarial</option>
                      </select>
                    ) : (
                      org.plan || 'basico'
                    )}
                  </td>
                  <td>{org.created_at ? String(org.created_at).slice(0, 10) : '—'}</td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    {editingId === org.id ? (
                      <>
                        <button className="mitis-button primary" type="button" disabled={busy} onClick={() => handleSaveEdit(org.id)} style={{ marginRight: '0.4rem' }}>
                          Guardar
                        </button>
                        <button className="mitis-button" type="button" onClick={() => setEditingId(null)}>
                          Cancelar
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          className="mitis-button"
                          type="button"
                          onClick={() => { setEditingId(org.id); setEditNombre(org.nombre); setEditPlan(org.plan || 'basico'); }}
                          style={{ marginRight: '0.4rem' }}
                          aria-label={`Editar ${org.nombre}`}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          className="mitis-button"
                          type="button"
                          disabled={busy}
                          onClick={() => handleDelete(org.id)}
                          aria-label={`Eliminar ${org.nombre}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
