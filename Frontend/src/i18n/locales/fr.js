import catalog from './frCatalog.js';
import slides from './frSlides.js';

export default {
  meta: { title: 'MITIS — Serein en apparence, efficace en résultats', description: 'MITIS — une vision claire et sereine des données de votre PME' },
  language: { select: 'Choisir la langue', current: 'Langue actuelle : {language}' },
  nav: {
    home: 'Accueil', explore: 'Explorer', catalog: 'Catalogue', plans: 'Offres', login: 'Connexion', support: 'Assistance', terms: 'Conditions', privacy: 'Confidentialité',
    subscribe: 'S’abonner', search: 'Rechercher', main: 'Navigation principale', open: 'Ouvrir le menu', close: 'Fermer le menu', light: 'Passer au thème clair',
    dark: 'Passer au thème sombre', logo: 'MITIS, accueil', skip: 'Aller au contenu principal'
  },
  accessibility: {
    open: 'Ouvrir les options d’accessibilité', close: 'Fermer les options d’accessibilité', title: 'Accessibilité',
    description: 'Adaptez la présentation à vos besoins. Les changements sont enregistrés sur cet appareil.', textSize: 'Taille du texte',
    decrease: 'Réduire le texte', increase: 'Agrandir le texte', currentSize: 'Taille actuelle : {size} %', highContrast: 'Contraste élevé',
    highContrastHelp: 'Renforce le contraste des textes et des commandes.', grayscale: 'Niveaux de gris', grayscaleHelp: 'Réduit la saturation des couleurs.',
    underlineLinks: 'Souligner les liens', underlineLinksHelp: 'Rend les liens plus faciles à repérer.', readableFont: 'Police lisible',
    readableFontHelp: 'Utilise une police simple et un espacement plus large.', reduceMotion: 'Réduire les animations', reduceMotionHelp: 'Arrête les animations et la lecture automatique.',
    reset: 'Réinitialiser les préférences', enabled: 'Activé', disabled: 'Désactivé'
  },
  landing: {
    hero: { aria: 'À la une sur MITIS', eyebrow: 'Explorer MITIS', title: 'Votre entreprise, sous un nouvel angle', description: 'Parcourez nos outils et découvrez une façon plus sereine de travailler.' },
    gallery: {
      title: 'Des outils pour travailler plus sereinement', description: 'Découvrez des fonctionnalités qui réunissent vos données, l’automatisation et l’analyse.', aria: 'Galerie visuelle des outils MITIS',
      items: [
        { label: 'Breidy · Assistant IA', alt: 'Assistant Breidy de MITIS' }, { label: 'Lecteur de factures', alt: 'Module de lecture des factures électroniques' },
        { label: 'Analyse des marges', alt: 'Module d’analyse des marges' }, { label: 'Narrateur de rapports', alt: 'Module de narration de rapports' },
        { label: 'Protection des données', alt: 'Module de conformité et de protection des données' }
      ]
    },
    promo: { title: 'Essayez MITIS à votre rythme', description: '14 jours d’accès complet. Sans carte. Sans engagement.', cta: 'Commencer l’essai' },
    trust: {
      title: 'Conçu pour la sérénité opérationnelle', automationTitle: 'Une automatisation réfléchie', automationText: 'Les agents effectuent les tâches répétitives pour vous laisser décider avec clarté.',
      securityTitle: 'Sécurité conforme à la loi 8968', securityText: 'Vos données sont chiffrées et ne servent jamais à entraîner des modèles.',
      intelligenceTitle: 'Une intelligence explicable', intelligenceText: 'Chaque réponse de Breidy montre ses sources et le mode preuve lorsque vous en avez besoin.'
    },
    support: { eyebrow: 'Nous sommes là pour vous accompagner', title: 'Besoin d’aide ?', description: 'Échangez avec notre assistant support pour répondre à vos questions et avancer en toute tranquillité.', cta: 'Contacter l’assistance', imageAlt: 'L’équipe MITIS prête à vous aider' },
    footer: { tagline: 'Des agents IA sereins pour organiser, analyser et se conformer.', aria: 'Pied de page', cookies: 'Préférences de cookies' },
    shelf: { seeAll: 'Tout voir', previous: 'Précédent dans {title}', next: 'Suivant dans {title}', cards: 'Cartes de {title}' },
    card: { view: 'Voir la fiche', more: 'Plus d’informations sur {title}' }, dialog: { close: 'Fermer', full: 'Voir la fiche complète' },
    categories: { agentes: 'Agents IA', analisis: 'Analyse', cumplimiento: 'Conformité', integraciones: 'Intégrations', plantillas: 'Modèles' },
    collections: {
      'para-empezar': { title: 'Pour commencer', description: 'Les agents les plus accessibles si vous découvrez MITIS.' },
      'para-contadores': { title: 'Les favoris des comptables', description: 'Des outils pour accompagner la clôture et la déclaration.' },
      crecimiento: { title: 'Grandir en toute sérénité', description: 'Des analyses et des idées pour prendre de meilleures décisions.' },
      seguridad: { title: 'Sécurité et gouvernance', description: 'Protégez vos données et celles de vos clients.' }
    },
    slides, catalog,
    cookies: {
      title: 'Préférences de cookies', lead: 'Vous pouvez choisir les cookies autorisés sur cet appareil. Les cookies nécessaires ne peuvent pas être désactivés.', necessary: 'Nécessaires',
      necessaryHelp: 'Ils permettent au site de fonctionner correctement.', analytics: 'Mesure d’audience', analyticsHelp: 'Ils nous aident à comprendre l’utilisation du site pour l’améliorer.',
      marketing: 'Marketing', marketingHelp: 'Utilisés pour afficher du contenu pertinent (actuellement inactifs).', cancel: 'Annuler', save: 'Enregistrer les préférences'
    }
  }
};
