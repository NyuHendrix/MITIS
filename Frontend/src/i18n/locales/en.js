import catalog from './enCatalog.js';
import slides from './enSlides.js';

export default {
  meta: { title: 'MITIS — Calm in appearance, effective in results', description: 'MITIS — clear, calm insight into your SME’s data' },
  language: { select: 'Select language', current: 'Current language: {language}' },
  nav: {
    home: 'Home', explore: 'Explore', catalog: 'Catalog', plans: 'Plans', login: 'Sign in', support: 'Support', terms: 'Terms', privacy: 'Privacy',
    subscribe: 'Subscribe', search: 'Search', main: 'Main navigation', open: 'Open menu', close: 'Close menu', light: 'Switch to light theme',
    dark: 'Switch to dark theme', logo: 'MITIS, home', skip: 'Skip to main content'
  },
  accessibility: {
    open: 'Open accessibility options', close: 'Close accessibility options', title: 'Accessibility',
    description: 'Adapt the presentation to your needs. Changes are saved on this device.', textSize: 'Text size',
    decrease: 'Decrease text', increase: 'Increase text', currentSize: 'Current size: {size}%', highContrast: 'High contrast',
    highContrastHelp: 'Strengthens the contrast of text and controls.', grayscale: 'Grayscale', grayscaleHelp: 'Reduces color saturation.',
    underlineLinks: 'Underline links', underlineLinksHelp: 'Makes links easier to identify.', readableFont: 'Readable font',
    readableFontHelp: 'Uses a simple typeface and wider spacing.', reduceMotion: 'Reduce motion', reduceMotionHelp: 'Stops animations and autoplay.',
    reset: 'Reset preferences', enabled: 'On', disabled: 'Off'
  },
  landing: {
    hero: { aria: 'MITIS highlights', eyebrow: 'Explore MITIS', title: 'Your business, from a new perspective', description: 'Browse our tools and discover a calmer way to work.' },
    gallery: {
      title: 'Tools for calmer operations', description: 'Explore capabilities that bring together your data, automation and analysis.', aria: 'Visual gallery of MITIS tools',
      items: [
        { label: 'Breidy · AI assistant', alt: 'MITIS Breidy assistant' }, { label: 'Invoice reader', alt: 'Electronic invoice reader module' },
        { label: 'Margin analysis', alt: 'Margin analysis module' }, { label: 'Report narrator', alt: 'Report narrator module' },
        { label: 'Data protection', alt: 'Compliance and data protection module' }
      ]
    },
    promo: { title: 'Try MITIS at your own pace', description: '14 days of full access. No card. No commitment.', cta: 'Start trial' },
    trust: {
      title: 'Designed for operational calm', automationTitle: 'Thoughtful automation', automationText: 'Agents handle repetitive work so you can decide with clarity.',
      securityTitle: 'Security compliant with Law 8968', securityText: 'Your data is encrypted and never used to train models.',
      intelligenceTitle: 'Explainable intelligence', intelligenceText: 'Every Breidy response shows its sources and evidence mode when you need it.'
    },
    support: { eyebrow: 'We are here to help', title: 'Need support?', description: 'Chat with our support assistant to resolve your questions and move forward with confidence.', cta: 'Contact support', imageAlt: 'MITIS team ready to help' },
    footer: { tagline: 'Calm AI agents to organize, analyze and comply.', aria: 'Footer', cookies: 'Cookie preferences' },
    shelf: { seeAll: 'View all', previous: 'Previous in {title}', next: 'Next in {title}', cards: '{title} cards' },
    card: { view: 'View details', more: 'More information about {title}' }, dialog: { close: 'Close', full: 'View full details' },
    categories: { agentes: 'AI agents', analisis: 'Analysis', cumplimiento: 'Compliance', integraciones: 'Integrations', plantillas: 'Templates' },
    collections: {
      'para-empezar': { title: 'Getting started', description: 'The most accessible agents if you are new to MITIS.' },
      'para-contadores': { title: 'Accountants’ favorites', description: 'Tools that support closing and tax filing.' },
      crecimiento: { title: 'Grow with calm', description: 'Analysis and ideas to make better decisions.' },
      seguridad: { title: 'Security and governance', description: 'Protect your data and your customers’ data.' }
    },
    slides, catalog,
    cookies: {
      title: 'Cookie preferences', lead: 'You can choose which cookies to allow on this device. Necessary cookies cannot be disabled.', necessary: 'Necessary',
      necessaryHelp: 'They allow the site to work correctly.', analytics: 'Analytics', analyticsHelp: 'They help us understand how the site is used so we can improve it.',
      marketing: 'Marketing', marketingHelp: 'Used to show relevant content (not currently active).', cancel: 'Cancel', save: 'Save preferences'
    }
  }
};
