const express = require('express');
const db = require('../config/db');
const verifyJWT = require('../middlewares/verifyJWT');
const rbac = require('../middlewares/rbac');

const router = express.Router();

router.get('/summary', verifyJWT, rbac('admin'), async (req, res) => {
  const { rows } = await db.query(
    `SELECT
       (SELECT count(DISTINCT o.id)::integer
        FROM public.organizaciones AS o
        JOIN public.usuarios AS u
         ON u.organizacion_id = o.id
        JOIN public.roles AS r
          ON r.id_rol = u.id_rol AND r.codigo = 'admin') AS registered_companies,
       (SELECT count(*)::integer
        FROM public.bitacora_agente AS b
        JOIN public.agentes AS a ON a.id_agente = b.id_agente
        WHERE b.organizacion_id = $1 AND a.codigo = 'breidy') AS breidy_calls,
       (SELECT count(*)::integer
        FROM public.cargas_csv
        WHERE organizacion_id = $1) AS csv_loads,
       (SELECT count(*)::integer
        FROM public.erp_cron_configuracion
        WHERE organizacion_id = $1 AND activo = true) AS active_automations,
       (SELECT count(*)::integer
        FROM public.erp_cron_configuracion
        WHERE organizacion_id = $1) AS total_automations`,
    [req.usuario.organizacion_id]
  );
  const summary = rows[0];

  return res.json({
    registeredCompanies: summary.registered_companies,
    breidyCalls: summary.breidy_calls,
    csvLoads: summary.csv_loads,
    activeAutomations: summary.active_automations,
    totalAutomations: summary.total_automations,
  });
});

module.exports = router;
