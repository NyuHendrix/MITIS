import catalog from './esCatalog.js';
import slides from './esSlides.js';

export default {
  meta: { title: 'MITIS — Sereno na aparência, eficaz nos resultados', description: 'MITIS — clareza serena sobre os dados da sua PME' },
  language: { select: 'Selecionar idioma', current: 'Idioma atual: {language}' },
  nav: { home: 'Início', explore: 'Explorar', catalog: 'Catálogo', plans: 'Planos', login: 'Acesso', support: 'Suporte', terms: 'Termos', privacy: 'Privacidade', subscribe: 'Assinar', search: 'Buscar', main: 'Navegação principal', open: 'Abrir menu', close: 'Fechar menu', light: 'Mudar para tema claro', dark: 'Mudar para tema escuro', logo: 'MITIS, início', skip: 'Ir para o conteúdo principal' },
  accessibility: { open: 'Abrir opções de acessibilidade', close: 'Fechar opções de acessibilidade', title: 'Acessibilidade', description: 'Adapte a apresentação às suas necessidades. As alterações são salvas neste dispositivo.', textSize: 'Tamanho do texto', decrease: 'Diminuir texto', increase: 'Aumentar texto', currentSize: 'Tamanho atual: {size}%', highContrast: 'Alto contraste', highContrastHelp: 'Aumenta o contraste de textos e controles.', grayscale: 'Escala de cinza', grayscaleHelp: 'Reduz a saturação das cores.', underlineLinks: 'Sublinhar links', underlineLinksHelp: 'Facilita identificar os links.', readableFont: 'Fonte legível', readableFontHelp: 'Usa uma tipografia simples e maior espaçamento.', reduceMotion: 'Reduzir movimento', reduceMotionHelp: 'Para animações e reprodução automática.', reset: 'Redefinir preferências', enabled: 'Ativado', disabled: 'Desativado' },
  landing: {
    hero: { aria: 'Destaques MITIS', eyebrow: 'Explorar MITIS', title: 'Seu negócio, de uma nova perspectiva', description: 'Explore as ferramentas e descubra uma forma mais serena de trabalhar.' },
    gallery: { title: 'Ferramentas para operar com mais calma', description: 'Explore recursos que reunem dados, automação e análise.', aria: 'Galeria visual das ferramentas MITIS', items: [
      { label: 'Breidy · Assistente IA', alt: 'Assistente Breidy da MITIS' }, { label: 'Leitor de faturas', alt: 'Módulo leitor de faturas eletrônicas' }, { label: 'Análise de margem', alt: 'Módulo de análise de margem' }, { label: 'Narrador de relatórios', alt: 'Módulo narrador de relatórios' }, { label: 'Proteção de dados', alt: 'Módulo de conformidade e proteção de dados' }
    ] },
    promo: { title: 'Experimente a MITIS sem pressa', description: '14 dias de acesso completo. Sem cartão. Sem compromisso.', cta: 'Começar teste' },
    trust: { title: 'Projetado para a calma operacional', automationTitle: 'Automação consciente', automationText: 'Os agentes fazem o trabalho repetitivo para você decidir com clareza.', securityTitle: 'Segurança conforme à Lei 8968', securityText: 'Seus dados são criptografados e nunca usados para treinar modelos.', intelligenceTitle: 'Inteligência explicável', intelligenceText: 'Toda resposta da Breidy mostra suas fontes e o modo de evidência quando necessário.' },
    support: { eyebrow: 'Estamos aqui para ajudar', title: 'Precisa de suporte?', description: 'Converse com nosso assistente de suporte para resolver suas dúvidas e continuar com tranquilidade.', cta: 'Entrar em contato', imageAlt: 'Equipe da MITIS pronta para ajudar' },
    footer: { tagline: 'Agentes de IA serenos para organizar, analisar e cumprir.', aria: 'Rodapé', cookies: 'Preferências de cookies' },
    shelf: { seeAll: 'Ver tudo', previous: 'Anterior em {title}', next: 'Próximo em {title}', cards: 'Cartões de {title}' },
    card: { view: 'Ver detalhes', more: 'Mais informações sobre {title}' },
    dialog: { close: 'Fechar', full: 'Ver detalhes completos' },
    categories: { agentes: 'Agentes de IA', analisis: 'Análise', cumplimiento: 'Conformidade', integraciones: 'Integrações', plantillas: 'Modelos' },
    collections: { 'para-empezar': { title: 'Para começar', description: 'Os agentes mais acessíveis para quem ainda não usa a MITIS.' }, 'para-contadores': { title: 'Favoritos dos contadores', description: 'Ferramentas para auxiliar no fechamento e na declaração.' }, crecimiento: { title: 'Crescer com calma', description: 'Análises e ideias para tomar melhores decisões.' }, seguridad: { title: 'Segurança e governança', description: 'Proteja seus dados e os dados dos seus clientes.' } },
    cookies: { title: 'Preferências de cookies', lead: 'Você pode escolher quais cookies permitir neste dispositivo. Os necessários não podem ser desativados.', necessary: 'Necessários', necessaryHelp: 'Permitem que o site funcione corretamente.', analytics: 'Análises', analyticsHelp: 'Ajudam-nos a entender como o site é usado para melhorá-lo.', marketing: 'Marketing', marketingHelp: 'Usados para mostrar conteúdo relevante (não ativos no momento).', cancel: 'Cancelar', save: 'Salvar preferências' },
    slides, catalog
  }
};
