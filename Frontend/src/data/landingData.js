/**
 * @module src/data/landingData
 * @responsibility Datos de demostración para la experiencia pública de MITIS.
 *   Reemplazar por llamadas a backend cuando existan endpoints reales.
 */

// Tipos conceptuales (documentación; el proyecto no usa TypeScript)
// HeroSlide, Category, CatalogItem, Plan, Collection

export const HERO_SLIDES = [
  {
    id: 1,
    slug: 'breidy-asistente',
    title: 'Breidy, tu asistente sereno',
    subtitle: 'Novedad',
    description: 'Conversa con tus datos de ventas, conciliaciones y reportes sin perder el ritmo.',
    cta: 'Conocer a Breidy',
    ctaLink: '/detalle/breidy-asistente',
    image: '/src/img/chatBot.jpeg',
    objectPosition: 'center'
  },
  {
    id: 2,
    slug: 'lector-facturas',
    title: 'Lector de facturas electrónicas',
    subtitle: 'Más usado',
    description: 'Extrae, clasifica y concilia tus comprobantes electrónicos en segundos.',
    cta: 'Ver capacidades',
    ctaLink: '/detalle/lector-facturas',
    image: '/src/img/screen-1.png',
    objectPosition: 'center'
  },
  {
    id: 3,
    slug: 'analista-margen',
    title: 'Análisis de margen en tiempo real',
    subtitle: 'Para crecer',
    description: 'Descubre qué productos y canales aportan más rentabilidad a tu negocio.',
    cta: 'Explorar análisis',
    ctaLink: '/detalle/analista-margen',
    image: '/src/img/screen-2.png',
    objectPosition: 'center'
  },
  {
    id: 4,
    slug: 'narrador-reportes',
    title: 'Narrador de reportes',
    subtitle: 'Editorial',
    description: 'Convierte tus números en historias claras para tomar mejores decisiones.',
    cta: 'Leer un ejemplo',
    ctaLink: '/detalle/narrador-reportes',
    image: '/src/img/screen-3.png',
    objectPosition: 'center'
  },
  {
    id: 5,
    slug: 'cumplimiento-ley8968',
    title: 'Cumplimiento de datos personales',
    subtitle: 'Seguridad',
    description: 'Gestiona consentimientos, solicitudes y auditorías conforme a la Ley N.º 8968.',
    cta: 'Ver módulo',
    ctaLink: '/detalle/cumplimiento-ley8968',
    image: '/src/img/screen-4.png',
    objectPosition: 'center'
  },
  {
    id: 6,
    slug: 'pulso-sereno',
    title: 'Pulso sereno de tu empresa',
    subtitle: 'Dashboard',
    description: 'Un resumen diario de lo que importa: ventas, gastos, alertas y oportunidades.',
    cta: 'Ver dashboard',
    ctaLink: '/detalle/pulso-sereno',
    image: '/src/img/screen-5.png',
    objectPosition: 'center'
  }
];

export const CATEGORIES = [
  { id: 'agentes', slug: 'agentes', name: 'Agentes de IA', description: 'Asistentes especializados para tareas repetitivas.' },
  { id: 'analisis', slug: 'analisis', name: 'Análisis', description: 'Reportes, métricas y narrativas de negocio.' },
  { id: 'cumplimiento', slug: 'cumplimiento', name: 'Cumplimiento', description: 'Seguridad, privacidad y gobernanza de datos.' },
  { id: 'integraciones', slug: 'integraciones', name: 'Integraciones', description: 'Conexiones con Hacienda, bancos y sistemas.' },
  { id: 'plantillas', slug: 'plantillas', name: 'Plantillas', description: 'Flujos preconfigurados para empezar rápido.' }
];
export const CATALOG_ITEMS = [
  {
    id: 'breidy-asistente',
    slug: 'breidy-asistente',
    title: 'Breidy, asistente conversacional',
    category: 'Agentes de IA',
    categorySlug: 'agentes',
    duration: 'Respuesta inmediata',
    level: 'Todos los niveles',
    tags: ['chat', 'ventas', 'preguntas'],
    image: '/src/img/chatBot.jpeg',
    description: 'Breidy responde preguntas sobre tus ventas, gastos y movimientos usando tus datos históricos. Diseñado para mantener la calma incluso en meses complicados.',
    features: ['Conversación natural', 'Fuentes citadas', 'Modo evidencia con hash'],
    highlights: ['Sin entrenar modelos con tus datos', 'Modo sereno para respuestas tranquilas']
  },
  {
    id: 'lector-facturas',
    slug: 'lector-facturas',
    title: 'Lector de facturas electrónicas',
    category: 'Agentes de IA',
    categorySlug: 'agentes',
    duration: 'Segundos por lote',
    level: 'Contadores y PyMEs',
    tags: ['xml', 'hacienda', 'conciliación'],
    image: '/src/img/screen-1.png',
    description: 'Procesa comprobantes electrónicos de Costa Rica, extrae proveedores, montos e impuestos, y prepara archivos listos para conciliar.',
    features: ['Lectura XML y PDF', 'Validación contra Hacienda', 'Exportación a Excel'],
    highlights: ['Reduce horas de captura manual', 'Detección de duplicados']
  },
  {
    id: 'analista-margen',
    slug: 'analista-margen',
    title: 'Analista de margen',
    category: 'Análisis',
    categorySlug: 'analisis',
    duration: 'Actualización diaria',
    level: 'Dueños de negocio',
    tags: ['rentabilidad', 'kpi', 'canales'],
    image: '/src/img/screen-2.png',
    description: 'Visualiza la rentabilidad real por producto, canal y período. Identifica fugas de margen y oportunidades de crecimiento.',
    features: ['Dashboard interactivo', 'Filtros por canal', 'Alertas automáticas'],
    highlights: ['Margen ajustado por devoluciones', 'Comparación vs. período anterior']
  },
  {
    id: 'narrador-reportes',
    slug: 'narrador-reportes',
    title: 'Narrador de reportes',
    category: 'Análisis',
    categorySlug: 'analisis',
    duration: 'Un clic',
    level: 'Equipos directivos',
    tags: ['narrativa', 'pdf', 'reuniones'],
    image: '/src/img/screen-3.png',
    description: 'Transforma tablas y gráficos en texto claro para compartir con socios, bancos o equipo interno.',
    features: ['Resumen ejecutivo', 'Exportación PDF', 'Tono ajustable'],
    highlights: ['Listo para presentaciones', 'Explicaciones sin tecnicismos']
  },
  {
    id: 'cumplimiento-ley8968',
    slug: 'cumplimiento-ley8968',
    title: 'Cumplimiento Ley N.º 8968',
    category: 'Cumplimiento',
    categorySlug: 'cumplimiento',
    duration: 'Siempre activo',
    level: 'Oficiales de protección',
    tags: ['privacidad', 'derechos', 'auditoría'],
    image: '/src/img/screen-4.png',
    description: 'Gestiona consentimientos, solicitudes ARCO y bitácoras de acceso conforme a la protección de datos personales de Costa Rica.',
    features: ['Registro de consentimientos', 'Trazabilidad de accesos', 'Exportación para auditoría'],
    highlights: ['Cumplimiento verificable', 'Reducción de riesgo legal']
  },
  {
    id: 'pulso-sereno',
    slug: 'pulso-sereno',
    title: 'Pulso sereno',
    category: 'Análisis',
    categorySlug: 'analisis',
    duration: 'Diario',
    level: 'Todos los niveles',
    tags: ['dashboard', 'alertas', 'kpi'],
    image: '/src/img/screen-5.png',
    description: 'Una vista diaria de los indicadores clave de tu negocio, con alertas suaves y contexto para actuar sin estrés.',
    features: ['KPIs personalizables', 'Alertas por correo', 'Comparativas automáticas'],
    highlights: ['Resumen matutino', 'Acceso desde móvil']
  }
];

CATALOG_ITEMS.push(
  {
    id: 'mapa-csv',
    slug: 'mapa-csv',
    title: 'Mapeador de CSV',
    category: 'Integraciones',
    categorySlug: 'integraciones',
    duration: 'Por carga',
    level: 'Operaciones',
    tags: ['csv', 'datos', 'automatización'],
    image: '/src/img/screen-6.png',
    description: 'Carga archivos CSV de cualquier origen y mapea sus columnas a la estructura de MITIS sin escribir código.',
    features: ['Detección automática', 'Vista previa', 'Guardar plantillas'],
    highlights: ['Reduce errores de carga', 'Reutilizable por equipo']
  },
  {
    id: 'asistente-soporte',
    slug: 'asistente-soporte',
    title: 'Asistente de soporte',
    category: 'Agentes de IA',
    categorySlug: 'agentes',
    duration: '24/7',
    level: 'Todos los niveles',
    tags: ['soporte', 'ayuda', 'documentación'],
    image: '/src/img/screen-7.png',
    description: 'Resuelve dudas sobre funciones, documentación y buenas prácticas sin salir de la plataforma.',
    features: ['Respuestas contextuales', 'Enlaces a guías', 'Escalación humana'],
    highlights: ['Disponible en todo momento', 'Aprende de la documentación']
  },
  {
    id: 'consulta-contribuyentes',
    slug: 'consulta-contribuyentes',
    title: 'Consulta de contribuyentes',
    category: 'Integraciones',
    categorySlug: 'integraciones',
    duration: 'Instantánea',
    level: 'Contadores',
    tags: ['hacienda', 'atv', 'verificación'],
    image: '/src/img/screen-9.png',
    description: 'Verifica el estado tributario de contribuyentes ante la Dirección General de Tributación Directa.',
    features: ['Consulta por cédula', 'Historial de consultas', 'Descarga de respaldo'],
    highlights: ['Evita errores de facturación', 'Respaldo para auditorías']
  },
  {
    id: 'tipos-cambio',
    slug: 'tipos-cambio',
    title: 'Tipos de cambio oficiales',
    category: 'Integraciones',
    categorySlug: 'integraciones',
    duration: 'Diaria',
    level: 'Contadores',
    tags: ['dólar', 'banco central', 'divisas'],
    image: '/src/img/screen8.png',
    description: 'Obtiene los tipos de cambio del Banco Central de Costa Rica para tus registros en dólares y colones.',
    features: ['Tipo de cambio compra y venta', 'Histórico', 'API lista para usar'],
    highlights: ['Datos oficiales', 'Automatización de conciliaciones']
  },
  {
    id: 'reporte-iva',
    slug: 'reporte-iva',
    title: 'Reporte de IVA',
    category: 'Plantillas',
    categorySlug: 'plantillas',
    duration: 'Mensual',
    level: 'Contadores',
    tags: ['iva', 'impuestos', 'reporte'],
    image: '/src/img/screen-10.png',
    description: 'Genera el resumen de ventas y compras para tu declaración de IVA con los datos ya clasificados.',
    features: ['Ventas vs. compras', 'Resumen por tasa', 'Exportación para contador'],
    highlights: ['Ahorra tiempo de cierre', 'Menos errores de clasificación']
  },
  {
    id: 'plantilla-cierre-mensual',
    slug: 'plantilla-cierre-mensual',
    title: 'Cierre mensual guiado',
    category: 'Plantillas',
    categorySlug: 'plantillas',
    duration: 'Mensual',
    level: 'PyMEs',
    tags: ['cierre', 'checklist', 'contabilidad'],
    image: '/src/img/screen-11.png',
    description: 'Una lista de pasos para cerrar tu mes con calma: reconciliaciones, reportes y revisiones.',
    features: ['Checklist interactivo', 'Asignación a equipo', 'Evidencia documentada'],
    highlights: ['Estandariza tu cierre', 'No olvides pasos importantes']
  }
);

export const COLLECTIONS = [
  {
    id: 'para-empezar',
    slug: 'para-empezar',
    title: 'Para empezar',
    description: 'Los agentes más accesibles si aún no usas MITIS.',
    itemSlugs: ['breidy-asistente', 'pulso-sereno', 'asistente-soporte']
  },
  {
    id: 'para-contadores',
    slug: 'para-contadores',
    title: 'Favoritos de contadores',
    description: 'Herramientas que acompañan el cierre y la declaración.',
    itemSlugs: ['lector-facturas', 'reporte-iva', 'consulta-contribuyentes', 'tipos-cambio']
  },
  {
    id: 'crecimiento',
    slug: 'crecimiento',
    title: 'Para crecer con calma',
    description: 'Análisis e ideas para tomar mejores decisiones.',
    itemSlugs: ['analista-margen', 'narrador-reportes', 'plantilla-cierre-mensual']
  },
  {
    id: 'seguridad',
    slug: 'seguridad',
    title: 'Seguridad y gobernanza',
    description: 'Protege tus datos y los de tus clientes.',
    itemSlugs: ['cumplimiento-ley8968', 'mapa-csv']
  }
];

export const PLANS = [
  {
    id: 'esencial',
    slug: 'esencial',
    name: 'Esencial',
    priceMonthly: 29,
    priceYearly: 290,
    currency: 'USD',
    description: 'Perfecto para emprendedores y PyMEs que quieren organizar sus datos.',
    features: ['Hasta 1,000 comprobantes mensuales', 'Breidy básico', '2 usuarios', 'Soporte por correo'],
    recommended: false,
    cta: 'Elegir Esencial'
  },
  {
    id: 'profesional',
    slug: 'profesional',
    name: 'Profesional',
    priceMonthly: 79,
    priceYearly: 790,
    currency: 'USD',
    description: 'Para equipos que necesitan análisis, automatizaciones y conciliaciones.',
    features: ['Hasta 10,000 comprobantes mensuales', 'Todos los agentes de IA', '10 usuarios', 'Soporte prioritario', 'Integraciones con Hacienda'],
    recommended: true,
    cta: 'Elegir Profesional'
  },
  {
    id: 'empresa',
    slug: 'empresa',
    name: 'Empresa',
    priceMonthly: 199,
    priceYearly: 1990,
    currency: 'USD',
    description: 'Escala, gobernanza y acompañamiento para organizaciones exigentes.',
    features: ['Comprobantes ilimitados', 'Agentes personalizados', 'Usuarios ilimitados', 'Auditoría y cumplimiento', 'API y soporte dedicado'],
    recommended: false,
    cta: 'Elegir Empresa'
  }
];

export const FAQ_ITEMS = [
  {
    question: '¿Puedo cambiar de plan cuando quiera?',
    answer: 'Sí. Puedes subir o bajar de plan en cualquier momento; el ajuste se refleja en tu siguiente ciclo de facturación.'
  },
  {
    question: '¿Hay prueba gratuita?',
    answer: 'Sí. Todos los planes incluyen 14 días de prueba sin tarjeta para que explores con calma.'
  },
  {
    question: '¿Cómo cancelo mi suscripción?',
    answer: 'Desde tu perfil, en la sección de suscripción, puedes cancelar antes del siguiente ciclo. No hay penalización.'
  },
  {
    question: '¿Mis datos están seguros?',
    answer: 'Usamos cifrado en tránsito y en reposo, cumplimos con la Ley N.º 8968 de protección de datos y no entrenamos modelos con tu información.'
  }
];

export function findItemBySlug(slug) {
  return CATALOG_ITEMS.find((item) => item.slug === slug) || null;
}

export function findPlanBySlug(slug) {
  return PLANS.find((plan) => plan.slug === slug) || null;
}

export function getItemsBySlugs(slugs) {
  return slugs.map((slug) => findItemBySlug(slug)).filter(Boolean);
}

export function searchItems(query, categorySlug = 'todo') {
  const normalized = (query || '').toLowerCase().trim();
  return CATALOG_ITEMS.filter((item) => {
    const matchesQuery = !normalized
      || item.title.toLowerCase().includes(normalized)
      || item.description.toLowerCase().includes(normalized)
      || item.tags.some((tag) => tag.toLowerCase().includes(normalized));
    const matchesCategory = categorySlug === 'todo' || item.categorySlug === categorySlug;
    return matchesQuery && matchesCategory;
  });
}

export function getCategoryCount(categorySlug) {
  if (categorySlug === 'todo') return CATALOG_ITEMS.length;
  return CATALOG_ITEMS.filter((item) => item.categorySlug === categorySlug).length;
}

