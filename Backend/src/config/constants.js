module.exports = {
  ROLES: {
    ADMIN_MASTER: 'admin_maestro',
    ADMIN: 'admin',
    PYME: 'pyme',
    ANALISTA: 'analista',
    VENDEDOR: 'vendedor',
    COLABORADOR: 'colaborador',
    AUDITOR: 'auditor',
  },
  TONO_SERENO: {
    ERROR_GENERICO: 'No fue posible completar la solicitud. Por favor, intente nuevamente.',
    SIN_DATOS: 'No se encontraron datos para los criterios indicados.',
    MODO_DETERMINISTA: 'El proveedor de IA no está disponible. Se utilizará el modo determinista con las consultas base.',
  },
  LIMITES_IA: {
    GROQ: { rpm: 30, rpd: 1000 },
    OPENROUTER: { rpm: 20, rpd: 50 },
    GEMINI: { rpm: 15, rpd: 1500 }, // TODO(RF-05): verificar límites vigentes de Gemini Flash
  },
};