import catalog from './esCatalog.js';
import slides from './esSlides.js';

export default {
  meta: { title: 'MITIS — Sereno en apariencia, eficaz en resultado', description: 'MITIS — claridad serena sobre los datos de tu PYME' },
  language: { select: 'Seleccionar idioma', current: 'Idioma actual: {language}' },
  nav: {
    home: 'Inicio', explore: 'Explorar', catalog: 'Catálogo', plans: 'Planes', login: 'Acceso', support: 'Soporte', terms: 'Términos', privacy: 'Privacidad',
    subscribe: 'Suscribirse', search: 'Buscar', main: 'Navegación principal', open: 'Abrir menú', close: 'Cerrar menú', light: 'Cambiar a tema claro',
    dark: 'Cambiar a tema oscuro', logo: 'MITIS, inicio', skip: 'Saltar al contenido principal'
  },
  accessibility: {
    open: 'Abrir opciones de accesibilidad', close: 'Cerrar opciones de accesibilidad', title: 'Accesibilidad',
    description: 'Adapta la presentación a tus necesidades. Los cambios se guardan en este dispositivo.', textSize: 'Tamaño del texto',
    decrease: 'Reducir texto', increase: 'Aumentar texto', currentSize: 'Tamaño actual: {size} %', highContrast: 'Alto contraste',
    highContrastHelp: 'Refuerza el contraste de textos y controles.', grayscale: 'Escala de grises', grayscaleHelp: 'Reduce la saturación de los colores.',
    underlineLinks: 'Subrayar enlaces', underlineLinksHelp: 'Hace que los enlaces sean más fáciles de identificar.', readableFont: 'Fuente legible',
    readableFontHelp: 'Usa una tipografía simple y mayor espaciado.', reduceMotion: 'Reducir movimiento', reduceMotionHelp: 'Detiene animaciones y reproducción automática.',
    reset: 'Restablecer preferencias', enabled: 'Activado', disabled: 'Desactivado'
  },
  landing: {
    hero: { aria: 'Destacados MITIS', eyebrow: 'Explora MITIS', title: 'Tu negocio, desde una nueva perspectiva', description: 'Desliza entre herramientas y descubre una forma más serena de trabajar.' },
    gallery: {
      title: 'Herramientas para operar con más calma', description: 'Explora algunas de las capacidades que reúnen tus datos, automatización y análisis.', aria: 'Galería visual de herramientas MITIS',
      items: [
        { label: 'Breidy · Asistente IA', alt: 'Asistente Breidy de MITIS' }, { label: 'Lector de facturas', alt: 'Módulo lector de facturas electrónicas' },
        { label: 'Análisis de margen', alt: 'Módulo de análisis de margen' }, { label: 'Narrador de reportes', alt: 'Módulo narrador de reportes' },
        { label: 'Protección de datos', alt: 'Módulo de cumplimiento y protección de datos' }
      ]
    },
    promo: { title: 'Prueba MITIS sin prisa', description: '14 días de acceso completo. Sin tarjeta. Sin compromiso.', cta: 'Comenzar prueba' },
    trust: {
      title: 'Diseñado para la calma operativa', automationTitle: 'Automatización consciente', automationText: 'Los agentes hacen el trabajo repetitivo para que tú decidas con claridad.',
      securityTitle: 'Seguridad conforme a la Ley 8968', securityText: 'Tus datos están cifrados y nunca se usan para entrenar modelos.',
      intelligenceTitle: 'Inteligencia explicable', intelligenceText: 'Cada respuesta de Breidy muestra sus fuentes y el modo evidencia cuando lo necesitas.'
    },
    support: { eyebrow: 'Estamos para acompañarte', title: '¿Necesitas soporte?', description: 'Conversa con nuestro asistente de soporte para resolver tus dudas y continuar con tranquilidad.', cta: 'Contactar con soporte', imageAlt: 'Equipo MITIS listo para ayudarte' },
    footer: { tagline: 'Agentes de IA serenos para organizar, analizar y cumplir.', aria: 'Pie de página', cookies: 'Preferencias de cookies' },
    shelf: { seeAll: 'Ver todo', previous: 'Anterior en {title}', next: 'Siguiente en {title}', cards: 'Tarjetas de {title}' },
    card: { view: 'Ver ficha', more: 'Más información sobre {title}' }, dialog: { close: 'Cerrar', full: 'Ver ficha completa' },
    categories: { agentes: 'Agentes de IA', analisis: 'Análisis', cumplimiento: 'Cumplimiento', integraciones: 'Integraciones', plantillas: 'Plantillas' },
    collections: {
      'para-empezar': { title: 'Para empezar', description: 'Los agentes más accesibles si aún no usas MITIS.' },
      'para-contadores': { title: 'Favoritos de contadores', description: 'Herramientas que acompañan el cierre y la declaración.' },
      crecimiento: { title: 'Para crecer con calma', description: 'Análisis e ideas para tomar mejores decisiones.' },
      seguridad: { title: 'Seguridad y gobernanza', description: 'Protege tus datos y los de tus clientes.' }
    },
    slides, catalog,
    cookies: {
      title: 'Preferencias de cookies', lead: 'Puedes ajustar qué cookies permites en este dispositivo. Las necesarias no se pueden desactivar.', necessary: 'Necesarias',
      necessaryHelp: 'Permiten que el sitio funcione correctamente.', analytics: 'Analíticas', analyticsHelp: 'Nos ayudan a entender cómo se usa el sitio para mejorarlo.',
      marketing: 'Marketing', marketingHelp: 'Usadas para mostrar contenido relevante (no activas actualmente).', cancel: 'Cancelar', save: 'Guardar preferencias'
    }
  }
};
