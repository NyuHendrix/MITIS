import { useEffect, useState } from 'react';
import { Boxes, BriefcaseBusiness, Building2, ContactRound, PackagePlus, UsersRound } from 'lucide-react';
import { erpApi } from '../../api/erp.api.js';

const icons = { contabilidad: Building2, inventario: PackagePlus, crm: ContactRound, rrhh: UsersRound, proyectos: BriefcaseBusiness, compras: Boxes };

export default function ErpPage() {
  const [modules, setModules] = useState([]);
  const [summary, setSummary] = useState([]);
  const [tab, setTab] = useState('crm');
  const [rows, setRows] = useState([]);
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  async function load(tabName = tab) {
    setError('');
    try {
      const [moduleRows, summaryRows] = await Promise.all([erpApi.modulos.list(), erpApi.resumen()]);
      setModules(moduleRows);
      setSummary(summaryRows);
      if (tabName === 'crm') setRows(await erpApi.crm.list());
      if (tabName === 'compras') setRows(await erpApi.proveedores.list());
      if (tabName === 'rrhh') setRows(await erpApi.empleados.list());
      if (tabName === 'proyectos') setRows(await erpApi.proyectos.list());
      if (tabName === 'inventario') setRows(await erpApi.inventario.list());
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => { load(); }, []);

  async function changeTab(next) {
    setTab(next);
    setName('');
    await load(next);
  }

  async function toggleModule(modulo) {
    const current = modules.find((item) => item.modulo === modulo);
    await erpApi.modulos.update(modulo, { activo: !current?.activo, configuracion: current?.configuracion || {} });
    await load();
  }

  async function createRow(event) {
    event.preventDefault();
    if (!name.trim()) return;
    try {
      if (tab === 'crm') await erpApi.crm.create({ nombre: name, etapa: 'prospecto', valor_estimado: 0 });
      if (tab === 'compras') await erpApi.proveedores.create({ nombre: name, activo: true });
      if (tab === 'rrhh') await erpApi.empleados.create({ nombre: name, estado: 'activo' });
      if (tab === 'proyectos') await erpApi.proyectos.create({ nombre: name, estado: 'planificacion' });
      setName('');
      await load(tab);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="mitis-page-head">
        <div><p>ERP adaptable</p><h1>Operaciones de negocio</h1></div>
      </div>
      {error && <div className="mitis-card" role="alert">{error}</div>}
      <section className="mitis-kpi-grid">
        {summary.map((item) => (
          <article className="mitis-kpi" key={item.modulo}>
            <div className="mitis-kpi__head"><span>{item.modulo}</span></div>
            <strong>{item.registros}</strong><small>Registros</small>
          </article>
        ))}
      </section>
      <section className="mitis-card" style={{ marginBottom: 14 }}>
        <h2>Módulos habilitados</h2>
        <div className="mitis-flow">
          {modules.map((item) => {
            const Icon = icons[item.modulo] || Boxes;
            return (
              <div className="mitis-flow" key={item.modulo} style={{ flex: 1 }}>
                <span className="mitis-flow__icon"><Icon size={17} /></span>
                <div><strong>{item.modulo}</strong><small>{item.activo ? 'Activo' : 'Inactivo'}</small></div>
                <button className="mitis-button secondary" type="button" onClick={() => toggleModule(item.modulo)}>
                  {item.activo ? 'Desactivar' : 'Activar'}
                </button>
              </div>
            );
          })}
        </div>
      </section>
      <section className="mitis-card">
        <div className="mitis-actions" style={{ marginBottom: 12 }}>
          {['crm', 'compras', 'rrhh', 'proyectos', 'inventario'].map((item) => (
            <button key={item} type="button" className={`mitis-button ${tab === item ? 'primary' : 'secondary'}`} onClick={() => changeTab(item)}>{item}</button>
          ))}
        </div>
        {tab !== 'inventario' && (
          <form onSubmit={createRow} style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <input className="mitis-input" value={name} onChange={(event) => setName(event.target.value)} placeholder="Nombre del registro" />
            <button className="mitis-button primary" type="submit">Agregar</button>
          </form>
        )}
        <table className="mitis-table">
          <thead><tr><th>Registro</th><th>Estado / detalle</th><th>Creado</th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td><strong>{row.nombre || row.producto_nombre || row.titulo}</strong></td>
                <td>{row.etapa || row.estado || row.tipo || row.descripcion || '—'}</td>
                <td>{row.creado_en ? new Date(row.creado_en).toLocaleDateString() : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
