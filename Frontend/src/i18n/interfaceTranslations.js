const phrases = {
  'Inicio': { en: 'Home', fr: 'Accueil', zh: '首页', pt: 'Início', ar: 'الرئيسية' },
  'Panel': { en: 'Dashboard', fr: 'Tableau de bord', zh: '控制台', pt: 'Painel', ar: 'لوحة التحكم' },
  'Cargar CSV': { en: 'Upload CSV', fr: 'Importer CSV', zh: '上传 CSV', pt: 'Carregar CSV', ar: 'رفع CSV' },
  'Historial CSV': { en: 'CSV history', fr: 'Historique CSV', zh: 'CSV 历史记录', pt: 'Histórico CSV', ar: 'سجل CSV' },
  'Catálogo': { en: 'Catalog', fr: 'Catalogue', zh: '目录', pt: 'Catálogo', ar: 'الكتالوج' },
  'ERP adaptable': { en: 'Adaptive ERP', fr: 'ERP adaptable', zh: '自适应 ERP', pt: 'ERP adaptável', ar: 'نظام تخطيط موارد مرن' },
  'Breidy': { en: 'Breidy', fr: 'Breidy', zh: 'Breidy', pt: 'Breidy', ar: 'Breidy' },
  'Agentes': { en: 'Agents', fr: 'Agents', zh: '智能体', pt: 'Agentes', ar: 'الوكلاء' },
  'Divisas': { en: 'Currencies', fr: 'Devises', zh: '货币', pt: 'Moedas', ar: 'العملات' },
  'Reportes': { en: 'Reports', fr: 'Rapports', zh: '报告', pt: 'Relatórios', ar: 'التقارير' },
  'Usuarios': { en: 'Users', fr: 'Utilisateurs', zh: '用户', pt: 'Usuários', ar: 'المستخدمون' },
  'Agentes y accesos': { en: 'Agents and access', fr: 'Agents et accès', zh: '智能体与访问权限', pt: 'Agentes e acessos', ar: 'الوكلاء والصلاحيات' },
  'Solicitudes': { en: 'Requests', fr: 'Demandes', zh: '请求', pt: 'Solicitações', ar: 'الطلبات' },
  'Automatizaciones': { en: 'Automations', fr: 'Automatisations', zh: '自动化', pt: 'Automações', ar: 'الأتمتة' },
  'Bitácoras': { en: 'Logs', fr: 'Journaux', zh: '日志', pt: 'Logs', ar: 'سجلات التدقيق' },
  'Ejecuciones': { en: 'Executions', fr: 'Exécutions', zh: '执行记录', pt: 'Execuções', ar: 'عمليات التنفيذ' },
  'Integraciones': { en: 'Integrations', fr: 'Intégrations', zh: '集成', pt: 'Integrações', ar: 'التكاملات' },
  'Mi perfil': { en: 'My profile', fr: 'Mon profil', zh: '我的资料', pt: 'Meu perfil', ar: 'ملفي الشخصي' },
  'Privacidad': { en: 'Privacy', fr: 'Confidentialité', zh: '隐私', pt: 'Privacidade', ar: 'الخصوصية' },
  'Baja de cuenta': { en: 'Delete account', fr: 'Supprimer le compte', zh: '注销账户', pt: 'Excluir conta', ar: 'حذف الحساب' },
  'Gobernanza & control': { en: 'Governance & control', fr: 'Gouvernance et contrôle', zh: '治理与控制', pt: 'Governança e controle', ar: 'الحوكمة والتحكم' },
  'Cumplimiento Costa Rica': { en: 'Costa Rica compliance', fr: 'Conformité Costa Rica', zh: '哥斯达黎加合规', pt: 'Conformidade Costa Rica', ar: 'امتثال كوستاريكا' },
  'sereno · eficaz': { en: 'calm · effective', fr: 'serein · efficace', zh: '沉稳 · 高效', pt: 'sereno · eficaz', ar: 'هادئ · فعال' },
  'REGIÓN': { en: 'REGION', fr: 'RÉGION', zh: '区域', pt: 'REGIÃO', ar: 'المنطقة' },
  'Nodo San José CR-01': { en: 'San José node CR-01', fr: 'Nœud San José CR-01', zh: '圣何塞节点 CR-01', pt: 'Nodo San José CR-01', ar: 'عقدة سان خوسيه CR-01' },
  'Latencia 42 ms': { en: 'Latency 42 ms', fr: 'Latence 42 ms', zh: '延迟 42 毫秒', pt: 'Latência 42 ms', ar: 'زمن الاستجابة 42 مللي ثانية' },
  'Modo determinista ACTIVO': { en: 'Deterministic mode ACTIVE', fr: 'Mode déterministe ACTIF', zh: '确定性模式：启用', pt: 'Modo determinístico ATIVO', ar: 'الوضع الحتمي نشط' },
  'Pregúntale a Breidy…': { en: 'Ask Breidy…', fr: 'Demandez à Breidy…', zh: '询问 Breidy…', pt: 'Pergunte à Breidy…', ar: 'اسأل Breidy…' },
  'Navegación rápida': { en: 'Quick navigation', fr: 'Navigation rapide', zh: '快速导航', pt: 'Navegação rápida', ar: 'تنقل سريع' },
  'Navegación principal': { en: 'Main navigation', fr: 'Navigation principale', zh: '主导航', pt: 'Navegação principal', ar: 'التنقل الرئيسي' },
  'Rol demo': { en: 'Demo role', fr: 'Rôle de démonstration', zh: '演示角色', pt: 'Perfil demo', ar: 'دور تجريبي' },
  'Rol de demostración': { en: 'Demo role', fr: 'Rôle de démonstration', zh: '演示角色', pt: 'Perfil de demonstração', ar: 'دور تجريبي' },
  'Administrador': { en: 'Administrator', fr: 'Administrateur', zh: '管理员', pt: 'Administrador', ar: 'مسؤول' },
  'Colaborador': { en: 'Collaborator', fr: 'Collaborateur', zh: '协作人员', pt: 'Colaborador', ar: 'متعاون' },
  'Cliente': { en: 'Customer', fr: 'Client', zh: '客户', pt: 'Cliente', ar: 'عميل' },
  'Auditor': { en: 'Auditor', fr: 'Auditeur', zh: '审计员', pt: 'Auditor', ar: 'مدقق' },
  'Sincronizado ATV': { en: 'Synced with ATV', fr: 'Synchronisé avec ATV', zh: '已与 ATV 同步', pt: 'Sincronizado ATV', ar: 'متزامن مع ATV' },
  'Notificaciones': { en: 'Notifications', fr: 'Notifications', zh: '通知', pt: 'Notificações', ar: 'الإشعارات' },
  'Cambiar a tema claro': { en: 'Switch to light theme', fr: 'Passer au thème clair', zh: '切换到浅色主题', pt: 'Mudar para tema claro', ar: 'التبديل إلى السمة الفاتحة' },
  'Cambiar a tema oscuro': { en: 'Switch to dark theme', fr: 'Passer au thème sombre', zh: '切换到深色主题', pt: 'Mudar para tema escuro', ar: 'التبديل إلى السمة الداكنة' },
  'Buscar': { en: 'Search', fr: 'Rechercher', zh: '搜索', pt: 'Buscar', ar: 'بحث' },
  'Guardar': { en: 'Save', fr: 'Enregistrer', zh: '保存', pt: 'Salvar', ar: 'حفظ' },
  'Cancelar': { en: 'Cancel', fr: 'Annuler', zh: '取消', pt: 'Cancelar', ar: 'إلغاء' },
  'Cerrar': { en: 'Close', fr: 'Fermer', zh: '关闭', pt: 'Fechar', ar: 'إغلاق' },
  'Aceptar': { en: 'Accept', fr: 'Accepter', zh: '接受', pt: 'Aceitar', ar: 'قبول' },
  'Confirmar': { en: 'Confirm', fr: 'Confirmer', zh: '确认', pt: 'Confirmar', ar: 'تأكيد' },
  'Eliminar': { en: 'Delete', fr: 'Supprimer', zh: '删除', pt: 'Excluir', ar: 'حذف' },
  'Editar': { en: 'Edit', fr: 'Modifier', zh: '编辑', pt: 'Editar', ar: 'تعديل' },
  'Ver detalles': { en: 'View details', fr: 'Voir les détails', zh: '查看详情', pt: 'Ver detalhes', ar: 'عرض التفاصيل' },
  'Cargando': { en: 'Loading', fr: 'Chargement', zh: '加载中', pt: 'Carregando', ar: 'جارٍ التحميل' },
  'Un momento…': { en: 'One moment…', fr: 'Un instant…', zh: '请稍候…', pt: 'Um momento…', ar: 'لحظة من فضلك…' },
  'Sin datos': { en: 'No data', fr: 'Aucune donnée', zh: '暂无数据', pt: 'Sem dados', ar: 'لا توجد بيانات' },
  'No hay datos': { en: 'No data available', fr: 'Aucune donnée disponible', zh: '暂无可用数据', pt: 'Não há dados', ar: 'لا توجد بيانات' },
  'Error': { en: 'Error', fr: 'Erreur', zh: '错误', pt: 'Erro', ar: 'خطأ' },
  'Reintentar': { en: 'Try again', fr: 'Réessayer', zh: '重试', pt: 'Tentar novamente', ar: 'إعادة المحاولة' },
  'Acceso': { en: 'Sign in', fr: 'Connexion', zh: '登录', pt: 'Acesso', ar: 'تسجيل الدخول' },
  'Iniciar sesión': { en: 'Sign in', fr: 'Se connecter', zh: '登录', pt: 'Entrar', ar: 'تسجيل الدخول' },
  'Cerrar sesión': { en: 'Sign out', fr: 'Se déconnecter', zh: '退出登录', pt: 'Sair', ar: 'تسجيل الخروج' },
  'Registrarse': { en: 'Create account', fr: 'Créer un compte', zh: '注册', pt: 'Cadastrar-se', ar: 'إنشاء حساب' },
  'Correo electrónico': { en: 'Email address', fr: 'Adresse e-mail', zh: '电子邮箱', pt: 'E-mail', ar: 'البريد الإلكتروني' },
  'Contraseña': { en: 'Password', fr: 'Mot de passe', zh: '密码', pt: 'Senha', ar: 'كلمة المرور' },
  'Nombre': { en: 'Name', fr: 'Nom', zh: '姓名', pt: 'Nome', ar: 'الاسم' },
  'Apellidos': { en: 'Last name', fr: 'Nom de famille', zh: '姓氏', pt: 'Sobrenome', ar: 'اسم العائلة' },
  'Teléfono': { en: 'Phone', fr: 'Téléphone', zh: '电话', pt: 'Telefone', ar: 'الهاتف' },
  'País': { en: 'Country', fr: 'Pays', zh: '国家', pt: 'País', ar: 'البلد' },
  'Empresa': { en: 'Company', fr: 'Entreprise', zh: '公司', pt: 'Empresa', ar: 'الشركة' },
  'Configuración': { en: 'Settings', fr: 'Paramètres', zh: '设置', pt: 'Configurações', ar: 'الإعدادات' },
  'Ayuda': { en: 'Help', fr: 'Aide', zh: '帮助', pt: 'Ajuda', ar: 'مساعدة' },
  'Soporte': { en: 'Support', fr: 'Assistance', zh: '支持', pt: 'Suporte', ar: 'الدعم' },
  'Términos': { en: 'Terms', fr: 'Conditions', zh: '条款', pt: 'Termos', ar: 'الشروط' },
  'Continuar': { en: 'Continue', fr: 'Continuer', zh: '继续', pt: 'Continuar', ar: 'متابعة' },
  'Anterior': { en: 'Previous', fr: 'Précédent', zh: '上一页', pt: 'Anterior', ar: 'السابق' },
  'Siguiente': { en: 'Next', fr: 'Suivant', zh: '下一页', pt: 'Próximo', ar: 'التالي' },
  'Activo': { en: 'Active', fr: 'Actif', zh: '启用', pt: 'Ativo', ar: 'نشط' },
  'Inactivo': { en: 'Inactive', fr: 'Inactif', zh: '停用', pt: 'Inativo', ar: 'غير نشط' },
  'Pendiente': { en: 'Pending', fr: 'En attente', zh: '待处理', pt: 'Pendente', ar: 'قيد الانتظار' },
  'Completado': { en: 'Completed', fr: 'Terminé', zh: '已完成', pt: 'Concluído', ar: 'مكتمل' },
  'Procesando': { en: 'Processing', fr: 'Traitement', zh: '处理中', pt: 'Processando', ar: 'قيد المعالجة' },
  'Fecha': { en: 'Date', fr: 'Date', zh: '日期', pt: 'Data', ar: 'التاريخ' },
  'Estado': { en: 'Status', fr: 'Statut', zh: '状态', pt: 'Status', ar: 'الحالة' },
  'Acciones': { en: 'Actions', fr: 'Actions', zh: '操作', pt: 'Ações', ar: 'الإجراءات' },
  'Descripción': { en: 'Description', fr: 'Description', zh: '描述', pt: 'Descrição', ar: 'الوصف' },
  'Monto': { en: 'Amount', fr: 'Montant', zh: '金额', pt: 'Valor', ar: 'المبلغ' },
  'Total': { en: 'Total', fr: 'Total', zh: '总计', pt: 'Total', ar: 'الإجمالي' },
  'Todos': { en: 'All', fr: 'Tous', zh: '全部', pt: 'Todos', ar: 'الكل' },
  'Sí': { en: 'Yes', fr: 'Oui', zh: '是', pt: 'Sim', ar: 'نعم' },
  'No': { en: 'No', fr: 'Non', zh: '否', pt: 'Não', ar: 'لا' },
  'Bienvenido': { en: 'Welcome', fr: 'Bienvenue', zh: '欢迎', pt: 'Bem-vindo', ar: 'مرحبًا' },
  'Buenas tardes': { en: 'Good afternoon', fr: 'Bonjour', zh: '下午好', pt: 'Boa tarde', ar: 'مساء الخير' },
  'Buen día': { en: 'Good day', fr: 'Bonjour', zh: '日安', pt: 'Bom dia', ar: 'يوم جيد' },
  'Resultados': { en: 'Results', fr: 'Résultats', zh: '结果', pt: 'Resultados', ar: 'النتائج' },
  'Perfil': { en: 'Profile', fr: 'Profil', zh: '资料', pt: 'Perfil', ar: 'الملف الشخصي' },
  'Cuenta': { en: 'Account', fr: 'Compte', zh: '账户', pt: 'Conta', ar: 'الحساب' },
  'Dashboard': { en: 'Dashboard', fr: 'Tableau de bord', zh: '控制台', pt: 'Painel', ar: 'لوحة التحكم' },
  'Ingresos': { en: 'Income', fr: 'Revenus', zh: '收入', pt: 'Receitas', ar: 'الإيرادات' },
  'Margen': { en: 'Margin', fr: 'Marge', zh: '利润率', pt: 'Margem', ar: 'الهامش' },
  'Pedidos': { en: 'Orders', fr: 'Commandes', zh: '订单', pt: 'Pedidos', ar: 'الطلبات' },
  'Ticket': { en: 'Ticket', fr: 'Ticket', zh: '客单价', pt: 'Ticket', ar: 'قيمة الشراء' },
  'Evolución de ingresos': { en: 'Revenue evolution', fr: 'Évolution des revenus', zh: '收入趋势', pt: 'Evolução das receitas', ar: 'تطور الإيرادات' },
  'Últimos seis meses': { en: 'Last six months', fr: 'Six derniers mois', zh: '最近六个月', pt: 'Últimos seis meses', ar: 'آخر ستة أشهر' },
  'Métodos de cobro': { en: 'Payment methods', fr: 'Modes de paiement', zh: '支付方式', pt: 'Métodos de pagamento', ar: 'طرق التحصيل' },
  'Participación este mes': { en: 'Share this month', fr: 'Répartition ce mois-ci', zh: '本月占比', pt: 'Participação este mês', ar: 'الحصة هذا الشهر' },
  'Efectivo': { en: 'Cash', fr: 'Espèces', zh: '现金', pt: 'Dinheiro', ar: 'نقدًا' },
  'Tarjeta / Datáfono': { en: 'Card / POS', fr: 'Carte / terminal', zh: '银行卡 / POS机', pt: 'Cartão / maquininha', ar: 'بطاقة / جهاز دفع' },
  'Breidy recomienda': { en: 'Breidy recommends', fr: 'Breidy recommande', zh: 'Breidy 建议', pt: 'Breidy recomenda', ar: 'توصية Breidy' },
  'Pregunta a Breidy': { en: 'Ask Breidy', fr: 'Demander à Breidy', zh: '询问 Breidy', pt: 'Pergunte à Breidy', ar: 'اسأل Breidy' },
  'Paleta de comandos': { en: 'Command palette', fr: 'Palette de commandes', zh: '命令面板', pt: 'Paleta de comandos', ar: 'لوحة الأوامر' },
  'Todas': { en: 'All', fr: 'Toutes', zh: '全部', pt: 'Todas', ar: 'الكل' },
  'Preguntas Breidy': { en: 'Breidy questions', fr: 'Questions Breidy', zh: 'Breidy 问题', pt: 'Perguntas à Breidy', ar: 'أسئلة Breidy' },
  'Pantallas': { en: 'Screens', fr: 'Écrans', zh: '页面', pt: 'Telas', ar: 'الشاشات' },
  'Acciones': { en: 'Actions', fr: 'Actions', zh: '操作', pt: 'Ações', ar: 'الإجراءات' },
  'Preguntas sugeridas a Breidy': { en: 'Suggested questions for Breidy', fr: 'Questions suggérées à Breidy', zh: '向 Breidy 提出的建议问题', pt: 'Perguntas sugeridas à Breidy', ar: 'أسئلة مقترحة لـ Breidy' },
  'Accesos rápidos': { en: 'Quick links', fr: 'Accès rapides', zh: '快捷入口', pt: 'Acessos rápidos', ar: 'روابط سريعة' },
  'Navegar': { en: 'Navigate', fr: 'Naviguer', zh: '导航', pt: 'Navegar', ar: 'تنقل' },
  'Seleccionar': { en: 'Select', fr: 'Sélectionner', zh: '选择', pt: 'Selecionar', ar: 'اختيار' },
  'Agentes activos': { en: 'Active agents', fr: 'Agents actifs', zh: '运行中的智能体', pt: 'Agentes ativos', ar: 'الوكلاء النشطون' },
  'Cargas': { en: 'Uploads', fr: 'Téléversements', zh: '上传', pt: 'Carregamentos', ar: 'عمليات الرفع' },
  'Ajustes': { en: 'Settings', fr: 'Paramètres', zh: '设置', pt: 'Configurações', ar: 'الإعدادات' },
  'Privacidad y baja': { en: 'Privacy and deletion', fr: 'Confidentialité et suppression', zh: '隐私与注销', pt: 'Privacidade e exclusão', ar: 'الخصوصية والحذف' },
  'Solicitud de baja de cuenta': { en: 'Account deletion request', fr: 'Demande de suppression du compte', zh: '账户注销申请', pt: 'Solicitação de exclusão da conta', ar: 'طلب حذف الحساب' },
  'Qué se elimina': { en: 'What will be deleted', fr: 'Ce qui sera supprimé', zh: '将删除的内容', pt: 'O que será excluído', ar: 'ما سيتم حذفه' },
  'Identidad': { en: 'Identity', fr: 'Identité', zh: '身份', pt: 'Identidade', ar: 'الهوية' },
  'Confirmación': { en: 'Confirmation', fr: 'Confirmation', zh: '确认', pt: 'Confirmação', ar: 'تأكيد' },
  'Plazo de gracia': { en: 'Grace period', fr: 'Période de grâce', zh: '宽限期', pt: 'Período de carência', ar: 'فترة السماح' },
  'Atrás': { en: 'Back', fr: 'Retour', zh: '返回', pt: 'Voltar', ar: 'رجوع' },
  'Conservar mi cuenta': { en: 'Keep my account', fr: 'Conserver mon compte', zh: '保留我的账户', pt: 'Manter minha conta', ar: 'الاحتفاظ بحسابي' },
  'Validar credenciales y continuar': { en: 'Validate credentials and continue', fr: 'Valider les identifiants et continuer', zh: '验证凭据并继续', pt: 'Validar credenciais e continuar', ar: 'التحقق من البيانات والمتابعة' },
  'Novedad': { en: 'New', fr: 'Nouvelle fonctionnalité', zh: '新品', pt: 'Novidade', ar: 'جديد' },
  'Más usado': { en: 'Most popular', fr: 'Le plus utilisé', zh: '最受欢迎', pt: 'Mais usado', ar: 'الأكثر استخدامًا' },
  'Para crecer': { en: 'For growth', fr: 'Pour grandir', zh: '助力增长', pt: 'Para crescer', ar: 'للنمو' },
  'Editorial': { en: 'Editorial', fr: 'Éditorial', zh: '编辑式', pt: 'Editorial', ar: 'تحريرية' },
  'Seguridad': { en: 'Security', fr: 'Sécurité', zh: '安全', pt: 'Segurança', ar: 'الأمان' },
  'Conocer a Breidy': { en: 'Meet Breidy', fr: 'Découvrir Breidy', zh: '了解 Breidy', pt: 'Conhecer a Breidy', ar: 'تعرف على Breidy' },
  'Ver capacidades': { en: 'View capabilities', fr: 'Voir les capacités', zh: '查看功能', pt: 'Ver recursos', ar: 'عرض الإمكانيات' },
  'Explorar análisis': { en: 'Explore analysis', fr: 'Explorer les analyses', zh: '探索分析', pt: 'Explorar análises', ar: 'استكشف التحليل' },
  'Leer un ejemplo': { en: 'Read an example', fr: 'Lire un exemple', zh: '阅读示例', pt: 'Ler um exemplo', ar: 'اقرأ مثالًا' },
  'Ver módulo': { en: 'View module', fr: 'Voir le module', zh: '查看模块', pt: 'Ver módulo', ar: 'عرض الوحدة' },
  'Ver dashboard': { en: 'View dashboard', fr: 'Voir le tableau de bord', zh: '查看控制台', pt: 'Ver painel', ar: 'عرض لوحة التحكم' },
};

export function canonicalizeInterfaceText(text) {
  if (typeof text !== 'string') return text;
  const trimmed = text.trim();
  for (const [spanish, translations] of Object.entries(phrases)) {
    if (translations && Object.values(translations).includes(trimmed)) return spanish;
  }
  return text;
}

export function translateInterfaceText(text, locale) {
  if (locale === 'es' || typeof text !== 'string') return text;
  const trimmed = text.trim();
  if (!trimmed) return text;

  const direct = phrases[trimmed]?.[locale];
  if (direct) {
    const leading = text.match(/^\s*/)?.[0] || '';
    const trailing = text.match(/\s*$/)?.[0] || '';
    return `${leading}${direct}${trailing}`;
  }

  let translated = text;
  const phraseEntries = Object.entries(phrases)
    .filter(([source]) => source.length >= 3)
    .sort(([first], [second]) => second.length - first.length);
  phraseEntries.forEach(([source, translations]) => {
    if (!translations?.[locale]) return;
    translated = translated
      .replaceAll(source, translations[locale])
      .replaceAll(translations[locale], translations[locale]);
  });

  const replacements = {
    en: [['Bienvenido', 'Welcome'], ['Bienvenida', 'Welcome'], ['Resultados', 'Results'], ['Perfil', 'Profile'], ['Cuenta', 'Account']],
    fr: [['Bienvenido', 'Bienvenue'], ['Bienvenida', 'Bienvenue'], ['Resultados', 'Résultats'], ['Perfil', 'Profil'], ['Cuenta', 'Compte']],
    zh: [['Bienvenido', '欢迎'], ['Bienvenida', '欢迎'], ['Resultados', '结果'], ['Perfil', '资料'], ['Cuenta', '账户']],
    pt: [['Bienvenido', 'Bem-vindo'], ['Bienvenida', 'Bem-vinda'], ['Resultados', 'Resultados'], ['Perfil', 'Perfil'], ['Cuenta', 'Conta']],
    ar: [['Bienvenido', 'مرحبًا'], ['Bienvenida', 'مرحبًا'], ['Resultados', 'النتائج'], ['Perfil', 'الملف الشخصي'], ['Cuenta', 'الحساب']],
  }[locale] || [];

  replacements.forEach(([source, target]) => {
    translated = translated.replaceAll(source, target);
  });
  return translated;
}
