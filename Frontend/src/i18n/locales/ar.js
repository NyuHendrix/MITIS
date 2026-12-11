import catalog from './esCatalog.js';
import slides from './esSlides.js';

export default {
  meta: { title: 'MITIS — هادئ في المظهر، فعال في النتائج', description: 'MITIS — وضوح هادئ لبيانات شركتك الصغيرة والمتوسطة' },
  language: { select: 'اختيار اللغة', current: 'اللغة الحالية: {language}' },
  nav: { home: 'الرئيسية', explore: 'استكشاف', catalog: 'الكتالوج', plans: 'الخطط', login: 'تسجيل الدخول', support: 'الدعم', terms: 'الشروط', privacy: 'الخصوصية', subscribe: 'اشتراك', search: 'بحث', main: 'التنقل الرئيسي', open: 'فتح القائمة', close: 'إغلاق القائمة', light: 'التبديل إلى السمة الفاتحة', dark: 'التبديل إلى السمة الداكنة', logo: 'MITIS، الرئيسية', skip: 'التخطي إلى المحتوى الرئيسي' },
  accessibility: { open: 'فتح خيارات إمكانية الوصول', close: 'إغلاق خيارات إمكانية الوصول', title: 'إمكانية الوصول', description: 'اضبط العرض وفق احتياجاتك. تُحفظ التغييرات على هذا الجهاز.', textSize: 'حجم النص', decrease: 'تصغير النص', increase: 'تكبير النص', currentSize: 'الحجم الحالي: {size}%', highContrast: 'تباين عالي', highContrastHelp: 'يزيد تباين النصوص وعناصر التحكم.', grayscale: 'تدرج رمادي', grayscaleHelp: 'يقلل تشبع الألوان.', underlineLinks: 'تسطير الروابط', underlineLinksHelp: 'يسهل تمييز الروابط.', readableFont: 'خط مقروء', readableFontHelp: 'يستخدم خطًا بسيطًا ومسافات أكبر.', reduceMotion: 'تقليل الحركة', reduceMotionHelp: 'إيقاف الرسوم المتحركة والتشغيل التلقائي.', reset: 'إعادة تعيين التفضيلات', enabled: 'مفعّل', disabled: 'معطّل' },
  landing: {
    hero: { aria: 'أبرز عروض MITIS', eyebrow: 'استكشف MITIS', title: 'منظور جديد لأعمالك', description: 'تصفح أدواتنا واكتشف طريقة عمل أكثر هدوءًا.' },
    gallery: { title: 'أدوات لعمل أكثر هدوءًا', description: 'استكشف إمكانيات تجمع بياناتك والأتمتة والتحليل.', aria: 'معرض صور أدوات MITIS', items: [
      { label: 'Breidy · مساعد ذكاء اصطناعي', alt: 'مساعد MITIS Breidy' }, { label: 'قارئ الفواتير', alt: 'وحدة قراءة الفواتير الإلكترونية' }, { label: 'تحليل الهامش', alt: 'وحدة تحليل الهامش' }, { label: 'راوي التقارير', alt: 'وحدة سرد التقارير' }, { label: 'حماية البيانات', alt: 'وحدة الامتثال وحماية البيانات' }
    ] },
    promo: { title: 'جرّب MITIS دون عَجلة', description: 'وصول كامل لمدة 14 يومًا. بلا بطاقة. بلا التزام.', cta: 'ابدأ التجربة' },
    trust: { title: 'مصمم للهدوء التشغيلي', automationTitle: 'أتمتة مدروسة', automationText: 'يتولى الوكلاء العمل المتكرر لتتخذ قراراتك بوضوح.', securityTitle: 'أمان متوافق مع القانون 8968', securityText: 'بياناتك مشفرة ولا تُستخدم مطلقًا لتدريب النماذج.', intelligenceTitle: 'ذكاء قابل للتفسير', intelligenceText: 'يعرض كل رد من Breidy مصادره ووضع الأدلة عند الحاجة.' },
    support: { eyebrow: 'نحن هنا لمساعدتك', title: 'هل تحتاج إلى دعم؟', description: 'تحدث مع مساعد الدعم لحل أسئلتك ومواصلة العمل بطمأنينة.', cta: 'التواصل مع الدعم', imageAlt: 'فريق MITIS جاهز لمساعدتك' },
    footer: { tagline: 'وكلاء ذكاء اصطناعي هادئون للتنظيم والتحليل والامتثال.', aria: 'تذييل الصفحة', cookies: 'تفضيلات ملفات الارتباط' },
    shelf: { seeAll: 'عرض الكل', previous: 'السابق في {title}', next: 'التالي في {title}', cards: 'بطاقات {title}' },
    card: { view: 'عرض التفاصيل', more: 'مزيد من المعلومات حول {title}' },
    dialog: { close: 'إغلاق', full: 'عرض التفاصيل كاملة' },
    categories: { agentes: 'وكلاء ذكاء اصطناعي', analisis: 'تحليل', cumplimiento: 'امتثال', integraciones: 'تكاملات', plantillas: 'قوالب' },
    collections: { 'para-empezar': { title: 'للبدء', description: 'الوكلاء الأسهل استخدامًا إذا كنت جديدًا في MITIS.' }, 'para-contadores': { title: 'مفضلات المحاسبين', description: 'أدوات تساعد في الإغلاق والإقرار الضريبي.' }, crecimiento: { title: 'النمو بهدوء', description: 'تحليلات وأفكار لاتخاذ قرارات أفضل.' }, seguridad: { title: 'الأمن والحوكمة', description: 'احم بياناتك وبيانات عملائك.' } },
    cookies: { title: 'تفضيلات ملفات الارتباط', lead: 'يمكنك اختيار ملفات الارتباط المسموح بها على هذا الجهاز. لا يمكن تعطيل الملفات الضرورية.', necessary: 'ضرورية', necessaryHelp: 'تسمح للموقع بالعمل بشكل صحيح.', analytics: 'تحليلات', analyticsHelp: 'تساعدنا على فهم استخدام الموقع لتحسينه.', marketing: 'تسويق', marketingHelp: 'تُستخدم لعرض محتوى مناسب (غير مفعلة حاليًا).', cancel: 'إلغاء', save: 'حفظ التفضيلات' },
    slides, catalog
  }
};
