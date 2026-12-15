const db = require('../../config/db');
const env = require('../../config/env');
const { getContext } = require('./requestContext');

const SUPPORTED_PROVIDERS = ['anthropic', 'openai', 'gemini'];

function createError(code, status, message, details = {}) {
  const error = new Error(message);
  error.code = code;
  error.status = status;
  error.details = details;
  error.publicMessage = message;
  return error;
}

function currentPeriodSql() {
  return "date_trunc('month', now() AT TIME ZONE 'UTC')::date";
}

function assertSupported(provider) {
  if (!SUPPORTED_PROVIDERS.includes(provider)) {
    throw createError(
      'AI_PROVIDER_QUOTA_UNCONFIGURED',
      403,
      'Este proveedor no está habilitado para el plan de la organización.'
    );
  }
}

async function overview(organizationId) {
  const period = currentPeriodSql();
  const { rows } = await db.query(
    `WITH providers(proveedor) AS (
       SELECT unnest(ARRAY['anthropic', 'openai', 'gemini']::text[])
     )
     SELECT o.plan_codigo,
            p.nombre AS plan_nombre,
            providers.proveedor,
            l.tokens_mensuales,
            COALESCE(c.tokens_utilizados, 0)::bigint AS tokens_utilizados,
            COALESCE(c.tokens_reservados, 0)::bigint AS tokens_reservados,
            COALESCE(c.tokens_extra, 0)::bigint AS tokens_extra,
            COALESCE(m.activo, true) AS activo,
            COALESCE(m.seleccionado, false) AS seleccionado
     FROM public.organizaciones AS o
     LEFT JOIN public.planes AS p ON p.codigo = o.plan_codigo
     CROSS JOIN providers
     LEFT JOIN public.limites_modelos_ia AS l
       ON l.plan_codigo = o.plan_codigo AND l.proveedor = providers.proveedor
     LEFT JOIN public.consumo_ia AS c
       ON c.organizacion_id = o.id
      AND c.proveedor = providers.proveedor
      AND c.periodo_inicio = ${period}
     LEFT JOIN public.modelos_ia_organizacion AS m
       ON m.organizacion_id = o.id AND m.proveedor = providers.proveedor
     WHERE o.id = $1
     ORDER BY providers.proveedor`,
    [organizationId]
  );
  if (!rows.length) {
    throw createError('ORGANIZATION_NOT_FOUND', 404, 'No se encontró la organización.');
  }
  const first = rows[0];
  return {
    plan: first.plan_codigo ? { codigo: first.plan_codigo, nombre: first.plan_nombre } : null,
    periodoInicio: first.tokens_mensuales === null ? null : new Date().toISOString().slice(0, 7) + '-01',
    proveedores: rows.map((row) => {
      const limite = row.tokens_mensuales === null ? null : Number(row.tokens_mensuales);
      const utilizado = Number(row.tokens_utilizados);
      const reservado = Number(row.tokens_reservados);
      const extra = Number(row.tokens_extra);
      const total = limite === null ? null : limite + extra;
      return {
        proveedor: row.proveedor,
        incluido: limite !== null,
        configurado: Boolean(env.aiKeys?.[row.proveedor]),
        activo: row.activo,
        seleccionado: row.seleccionado,
        limiteMensual: limite,
        tokensExtra: extra,
        limiteTotal: total,
        tokensUtilizados: utilizado,
        tokensReservados: reservado,
        tokensDisponibles: total === null ? 0 : Math.max(0, total - utilizado - reservado),
        porcentajeConsumido: total ? Math.min(100, Math.round(((utilizado + reservado) / total) * 100)) : 0,
      };
    }),
  };
}

async function resolveProvider(organizationId, preferredProvider, configuredKeys = {}) {
  const organization = await db.query(
    'SELECT plan_codigo FROM public.organizaciones WHERE id = $1',
    [organizationId]
  );
  const planCode = organization.rows[0]?.plan_codigo;
  if (!planCode) {
    throw createError('PLAN_NOT_ASSIGNED', 403, 'La organización todavía no tiene un plan asignado.');
  }
  const { rows } = await db.query(
    `SELECT l.proveedor, COALESCE(m.activo, true) AS activo,
            COALESCE(m.seleccionado, false) AS seleccionado
     FROM public.limites_modelos_ia AS l
     LEFT JOIN public.modelos_ia_organizacion AS m
       ON m.organizacion_id = $1 AND m.proveedor = l.proveedor
     WHERE l.plan_codigo = $2
     ORDER BY COALESCE(m.seleccionado, false) DESC, l.proveedor`,
    [organizationId, planCode]
  );
  if (!rows.length) {
    throw createError('MODEL_NOT_INCLUDED', 403, 'El plan no incluye proveedores de IA.');
  }
  const selected = rows.find((row) => row.seleccionado && row.activo);
  if (selected) return selected.proveedor;
  const preferred = rows.find((row) => row.proveedor === preferredProvider && row.activo);
  if (preferred) return preferred.proveedor;
  const available = rows.find((row) => row.activo && configuredKeys[row.proveedor]);
  if (available) return available.proveedor;
  if (rows.some((row) => row.activo)) return rows.find((row) => row.activo).proveedor;
  throw createError('MODEL_DISABLED', 403, 'No hay proveedores de IA activos para esta organización.');
}

async function updateModel(organizationId, userId, provider, { active, selected }) {
  assertSupported(provider);
  if (selected === true && !env.aiKeys?.[provider]) {
    throw createError('AI_PROVIDER_NOT_CONFIGURED', 503, 'El proveedor no tiene una clave configurada en el servidor.');
  }
  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const orgResult = await client.query(
      'SELECT plan_codigo FROM public.organizaciones WHERE id = $1 FOR UPDATE',
      [organizationId]
    );
    const planCode = orgResult.rows[0]?.plan_codigo;
    if (!planCode) {
      throw createError('PLAN_NOT_ASSIGNED', 403, 'La organización todavía no tiene un plan asignado.');
    }
    const quotaResult = await client.query(
      'SELECT 1 FROM public.limites_modelos_ia WHERE plan_codigo = $1 AND proveedor = $2',
      [planCode, provider]
    );
    if (!quotaResult.rows[0]) {
      throw createError('MODEL_NOT_INCLUDED', 403, 'Este proveedor no está incluido en el plan actual.');
    }
    if (selected === true) {
      await client.query(
        'UPDATE public.modelos_ia_organizacion SET seleccionado = false WHERE organizacion_id = $1',
        [organizationId]
      );
    }
    const selectedValue = selected === undefined && active === false ? false : selected;
    const isActive = selected === true ? true : active;
    await client.query(
      `INSERT INTO public.modelos_ia_organizacion
         (organizacion_id, proveedor, activo, seleccionado, actualizado_por, actualizado_en)
       VALUES ($1, $2, COALESCE($3, true), COALESCE($4, false), $5, now())
       ON CONFLICT (organizacion_id, proveedor) DO UPDATE
       SET activo = COALESCE($3, public.modelos_ia_organizacion.activo),
           seleccionado = COALESCE($4, public.modelos_ia_organizacion.seleccionado),
           actualizado_por = $5,
           actualizado_en = now()`,
      [organizationId, provider, isActive, selectedValue, userId]
    );
    await client.query('COMMIT');
    return overview(organizationId);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function reserveTokens(provider, requestedTokens) {
  const context = getContext();
  if (!context) {
    throw createError(
      'AI_USAGE_CONTEXT_REQUIRED',
      500,
      'No fue posible verificar la organización para registrar el consumo de IA.'
    );
  }
  if (context.rol === 'admin_maestro') return null;
  assertSupported(provider);

  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const orgResult = await client.query(
      'SELECT plan_codigo FROM public.organizaciones WHERE id = $1 FOR UPDATE',
      [context.organizacionId]
    );
    const planCode = orgResult.rows[0]?.plan_codigo;
    if (!planCode) {
      throw createError('PLAN_NOT_ASSIGNED', 403, 'La organización todavía no tiene un plan asignado.');
    }
    const quotaResult = await client.query(
      `SELECT l.tokens_mensuales, COALESCE(m.activo, true) AS activo
       FROM public.limites_modelos_ia AS l
       LEFT JOIN public.modelos_ia_organizacion AS m
         ON m.organizacion_id = $1 AND m.proveedor = l.proveedor
       WHERE l.plan_codigo = $2 AND l.proveedor = $3`,
      [context.organizacionId, planCode, provider]
    );
    const quota = quotaResult.rows[0];
    if (!quota) {
      throw createError('MODEL_NOT_INCLUDED', 403, 'Este proveedor no está incluido en el plan actual.');
    }
    if (!quota.activo) {
      throw createError('MODEL_DISABLED', 403, 'El administrador de la organización desactivó este proveedor.');
    }

    await client.query(
      `INSERT INTO public.consumo_ia
         (organizacion_id, proveedor, periodo_inicio, tokens_utilizados, tokens_reservados, tokens_extra)
       VALUES ($1, $2, ${currentPeriodSql()}, 0, 0, 0)
       ON CONFLICT (organizacion_id, proveedor, periodo_inicio) DO NOTHING`,
      [context.organizacionId, provider]
    );
    const usage = await client.query(
      `SELECT periodo_inicio, tokens_utilizados, tokens_reservados, tokens_extra
       FROM public.consumo_ia
       WHERE organizacion_id = $1 AND proveedor = $2 AND periodo_inicio = ${currentPeriodSql()}
       FOR UPDATE`,
      [context.organizacionId, provider]
    );
    const current = usage.rows[0];
    const limit = Number(quota.tokens_mensuales) + Number(current.tokens_extra);
    const available = limit - Number(current.tokens_utilizados) - Number(current.tokens_reservados);
    if (available < requestedTokens) {
      throw createError('AI_QUOTA_EXCEEDED', 429, 'Se alcanzó el límite mensual de tokens para este proveedor.', {
        proveedor: provider,
        limiteMensual: limit,
        tokensUtilizados: Number(current.tokens_utilizados),
        tokensReservados: Number(current.tokens_reservados),
        tokensSolicitados: requestedTokens,
        tokensDisponibles: Math.max(0, available),
        periodoInicio: current.periodo_inicio,
      });
    }
    await client.query(
      `UPDATE public.consumo_ia
       SET tokens_reservados = tokens_reservados + $4,
           solicitudes = solicitudes + 1,
           actualizado_en = now()
       WHERE organizacion_id = $1 AND proveedor = $2 AND periodo_inicio = $3`,
      [context.organizacionId, provider, current.periodo_inicio, requestedTokens]
    );
    await client.query('COMMIT');
    return {
      organizationId: context.organizacionId,
      provider,
      period: current.periodo_inicio,
      reservedTokens: requestedTokens,
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function settleTokens(reservation, actualTokens) {
  if (!reservation) return;
  await db.query(
    `UPDATE public.consumo_ia
     SET tokens_reservados = GREATEST(0, tokens_reservados - $4),
         tokens_utilizados = tokens_utilizados + $5,
         actualizado_en = now()
     WHERE organizacion_id = $1 AND proveedor = $2 AND periodo_inicio = $3`,
    [
      reservation.organizationId,
      reservation.provider,
      reservation.period,
      reservation.reservedTokens,
      actualTokens,
    ]
  );
}

async function releaseTokens(reservation) {
  if (!reservation) return;
  await db.query(
    `UPDATE public.consumo_ia
     SET tokens_reservados = GREATEST(0, tokens_reservados - $4),
         solicitudes = GREATEST(0, solicitudes - 1),
         actualizado_en = now()
     WHERE organizacion_id = $1 AND proveedor = $2 AND periodo_inicio = $3`,
    [
      reservation.organizationId,
      reservation.provider,
      reservation.period,
      reservation.reservedTokens,
    ]
  );
}

async function createTokenRequest({ organizationId, userId, provider, tokens, reason }) {
  assertSupported(provider);
  const { rows } = await db.query(
    `INSERT INTO public.solicitudes_tokens_ia
       (organizacion_id, usuario_id, proveedor, tokens_solicitados, motivo)
     SELECT $1, $2, $3, $4, $5
     WHERE EXISTS (
       SELECT 1 FROM public.limites_modelos_ia AS l
       JOIN public.organizaciones AS o ON o.plan_codigo = l.plan_codigo
       WHERE o.id = $1 AND l.proveedor = $3
     )
     RETURNING id, proveedor, tokens_solicitados, motivo, estado, creado_en`,
    [organizationId, userId, provider, tokens, reason]
  );
  if (!rows[0]) {
    throw createError('MODEL_NOT_INCLUDED', 403, 'Este proveedor no está incluido en el plan actual.');
  }
  return rows[0];
}

async function listTokenRequests({ organizationId, isMaster }) {
  const { rows } = await db.query(
    `SELECT s.id, s.organizacion_id, o.nombre AS organizacion, s.usuario_id,
            u.email, s.proveedor, s.tokens_solicitados, s.motivo, s.estado,
            s.tokens_aprobados, s.creado_en, s.revisado_en
     FROM public.solicitudes_tokens_ia AS s
     JOIN public.organizaciones AS o ON o.id = s.organizacion_id
     JOIN public.usuarios AS u ON u.id = s.usuario_id
     WHERE ($1::boolean OR s.organizacion_id = $2)
     ORDER BY s.creado_en DESC
     LIMIT 200`,
    [isMaster, organizationId]
  );
  return rows;
}

async function reviewTokenRequest({ id, reviewerId, isMaster, approved, approvedTokens }) {
  if (!isMaster) {
    throw createError('MASTER_ADMIN_REQUIRED', 403, 'Solo el administrador maestro puede revisar solicitudes de tokens.');
  }
  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const result = await client.query(
      `SELECT organizacion_id, proveedor, tokens_solicitados
       FROM public.solicitudes_tokens_ia
       WHERE id = $1 AND estado = 'pendiente'
       FOR UPDATE`,
      [id]
    );
    const request = result.rows[0];
    if (!request) {
      throw createError('TOKEN_REQUEST_NOT_FOUND', 404, 'La solicitud no existe o ya fue revisada.');
    }
    if (approved && approvedTokens > Number(request.tokens_solicitados)) {
      throw createError('INVALID_APPROVED_TOKENS', 400, 'No se puede aprobar una cantidad mayor a la solicitada.');
    }
    await client.query(
      `UPDATE public.solicitudes_tokens_ia
       SET estado = $2, tokens_aprobados = $3, revisado_por = $4, revisado_en = now()
       WHERE id = $1`,
      [id, approved ? 'aprobada' : 'rechazada', approved ? approvedTokens : null, reviewerId]
    );
    if (approved) {
      await client.query(
        `INSERT INTO public.consumo_ia
           (organizacion_id, proveedor, periodo_inicio, tokens_extra)
         VALUES ($1, $2, ${currentPeriodSql()}, $3)
         ON CONFLICT (organizacion_id, proveedor, periodo_inicio)
         DO UPDATE SET tokens_extra = public.consumo_ia.tokens_extra + EXCLUDED.tokens_extra,
                       actualizado_en = now()`,
        [request.organizacion_id, request.proveedor, approvedTokens]
      );
    }
    await client.query('COMMIT');
    return { id, estado: approved ? 'aprobada' : 'rechazada', tokensAprobados: approved ? approvedTokens : null };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

module.exports = {
  SUPPORTED_PROVIDERS,
  overview,
  resolveProvider,
  updateModel,
  reserveTokens,
  settleTokens,
  releaseTokens,
  createTokenRequest,
  listTokenRequests,
  reviewTokenRequest,
  createError,
};
