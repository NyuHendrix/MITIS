import catalog from './esCatalog.js';
import slides from './esSlides.js';

export default {
  meta: { title: 'MITIS — 外观沉稳，效果卓越', description: 'MITIS — 为您的中小企业数据提供清晰、沉稳的洞察' },
  language: { select: '选择语言', current: '当前语言：{language}' },
  nav: { home: '首页', explore: '探索', catalog: '目录', plans: '方案', login: '登录', support: '支持', terms: '条款', privacy: '隐私', subscribe: '订阅', search: '搜索', main: '主导航', open: '打开菜单', close: '关闭菜单', light: '切换到浅色主题', dark: '切换到深色主题', logo: 'MITIS，首页', skip: '跳转到主要内容' },
  accessibility: { open: '打开无障碍选项', close: '关闭无障碍选项', title: '无障碍', description: '根据您的需求调整页面显示。更改会保存在此设备上。', textSize: '文本大小', decrease: '减小文本', increase: '增大文本', currentSize: '当前大小：{size}%', highContrast: '高对比度', highContrastHelp: '增强文本和控件的对比度。', grayscale: '灰度', grayscaleHelp: '降低颜色饱和度。', underlineLinks: '为链接添加下划线', underlineLinksHelp: '让链接更容易识别。', readableFont: '易读字体', readableFontHelp: '使用简单字体并增加间距。', reduceMotion: '减少动画', reduceMotionHelp: '停止动画和自动播放。', reset: '重置偏好', enabled: '已启用', disabled: '已关闭' },
  landing: {
    hero: { aria: 'MITIS 精选', eyebrow: '探索 MITIS', title: '从全新视角看待您的企业', description: '浏览工具，发现更从容的工作方式。' },
    gallery: { title: '让运营更从容的工具', description: '探索整合数据、自动化和分析的功能。', aria: 'MITIS 工具视觉图库', items: [
      { label: 'Breidy · AI 助手', alt: 'MITIS Breidy 助手' }, { label: '发票读取器', alt: '电子发票读取模块' }, { label: '利润分析', alt: '利润分析模块' }, { label: '报告讲述器', alt: '报告讲述模块' }, { label: '数据保护', alt: '合规与数据保护模块' }
    ] },
    promo: { title: '从容试用 MITIS', description: '完整功能使用 14 天。无需信用卡。无任何承诺。', cta: '开始试用' },
    trust: { title: '为平稳运营而设计', automationTitle: '深思熟虑的自动化', automationText: '智能体处理重复工作，让您清楚地做出决策。', securityTitle: '符合第8968号法律的安全', securityText: '您的数据会被加密，绝不会用于训练模型。', intelligenceTitle: '可解释的智能', intelligenceText: 'Breidy 的每个回答都会在需要时显示来源和证据模式。' },
    support: { eyebrow: '我们随时为您提供帮助', title: '需要支持？', description: '与支持助手交流，解决疑问并安心继续。', cta: '联系支持', imageAlt: 'MITIS 团队已准备好为您提供帮助' },
    footer: { tagline: '沉稳的 AI 智能体，助您组织、分析并合规。', aria: '页脚', cookies: 'Cookie 偏好' },
    shelf: { seeAll: '查看全部', previous: '{title}中的上一个', next: '{title}中的下一个', cards: '{title}卡片' },
    card: { view: '查看详情', more: '关于 {title} 的更多信息' },
    dialog: { close: '关闭', full: '查看完整详情' },
    categories: { agentes: 'AI 智能体', analisis: '分析', cumplimiento: '合规', integraciones: '集成', plantillas: '模板' },
    collections: { 'para-empezar': { title: '开始使用', description: '如果您刚接触 MITIS，这些智能体最容易上手。' }, 'para-contadores': { title: '会计师收藏', description: '辅助结账和申报的工具。' }, crecimiento: { title: '平稳成长', description: '用于做出更好决策的分析和建议。' }, seguridad: { title: '安全与治理', description: '保护您和客户的数据。' } },
    cookies: { title: 'Cookie 偏好', lead: '您可以选择此设备允许的 Cookie。必要 Cookie 无法关闭。', necessary: '必要', necessaryHelp: '确保网站正常运行。', analytics: '分析', analyticsHelp: '帮助我们了解网站使用情况以进行改进。', marketing: '营销', marketingHelp: '用于展示相关内容（当前未启用）。', cancel: '取消', save: '保存偏好' },
    slides, catalog
  }
};
