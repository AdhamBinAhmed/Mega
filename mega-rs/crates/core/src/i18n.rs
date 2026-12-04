//! Arabic translations + language/direction handling.
//!
//! Ported from `app/lib/i18n.tsx`. Semantics preserved exactly:
//!   * the dictionary is keyed by the **English source string**;
//!   * English is identity (no table lookup);
//!   * a missing Arabic key falls back to the English key itself, so an
//!     untranslated string renders in English rather than blank.
//!
//! GENERATED from app/lib/i18n.tsx — 356 entries. Regenerate rather
//! than hand-editing (see scratchpad/gen_i18n_rs.js).

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum Lang {
    En,
    Ar,
}

impl Lang {
    /// Writing direction, mirrored onto `<html dir>` by the original provider.
    pub fn dir(self) -> &'static str {
        match self {
            Lang::En => "ltr",
            Lang::Ar => "rtl",
        }
    }

    /// The `<html lang>` / localStorage value. Matches the TS `Lang` union.
    pub fn code(self) -> &'static str {
        match self {
            Lang::En => "en",
            Lang::Ar => "ar",
        }
    }

    /// Parse a persisted preference. Anything unrecognised falls back to En,
    /// matching the original's `saved === "ar" || saved === "en"` guard.
    pub fn from_code(code: &str) -> Lang {
        match code {
            "ar" => Lang::Ar,
            _ => Lang::En,
        }
    }

    pub fn toggled(self) -> Lang {
        match self {
            Lang::En => Lang::Ar,
            Lang::Ar => Lang::En,
        }
    }
}

/// Equivalent of `t(en)` from the TS context: returns the translation for
/// `key`, or `key` itself when absent or when the language is English.
pub fn translate(lang: Lang, key: &str) -> &str {
    match lang {
        Lang::En => key,
        Lang::Ar => lookup_ar(key).unwrap_or(key),
    }
}

/// Exact-match lookup in the Arabic table. `AR` is sorted by UTF-8 byte order,
/// which is what `str`'s `Ord` uses, so binary search is valid.
pub fn lookup_ar(key: &str) -> Option<&'static str> {
    AR.binary_search_by(|(k, _)| (*k).cmp(key))
        .ok()
        .map(|i| AR[i].1)
}

/// Arabic translations, keyed by English source string. Sorted by UTF-8 bytes.
pub static AR: &[(&str, &str)] = &[
    (" for developers", " للمطوّرين"),
    (" started?", "؟"),
    (" — that every voice deserves to be heard, every story remembered, and every future built on justice and peace.", " — وأنّ كلّ صوت يستحقّ أن يُسمَع، وكلّ قصّة أن تُذكَر، وكلّ مستقبل أن يُبنى على العدل والسلام."),
    ("# Project inquiry template", "# نموذج استفسار مشروع"),
    ("+ Add Custom Link", "+ إضافة رابط مخصّص"),
    (", custom Android ROMs, and production-grade AI systems for clients across the Middle East and beyond.", "، وأنظمة أندرويد مخصّصة، وأنظمة ذكاء اصطناعي جاهزة للإنتاج لعملاء في الشرق الأوسط وخارجه."),
    ("8 free tools", "8 أدوات مجانية"),
    ("A curated suite of eight privacy-first developer utilities — live GitHub analysis, error debugging, a real regex IDE, API workspace, secret scanning, and more. Client-side, blazing fast, and free forever.", "مجموعة مختارة من ثماني أدوات للمطوّرين تحترم الخصوصية — تحليل GitHub مباشر، تصحيح الأخطاء، بيئة تعبيرات نمطية حقيقية، مساحة عمل للـ API، وفحص الأسرار، والمزيد. تعمل محلياً، سريعة جداً، ومجانية للأبد."),
    ("A custom Android distribution built on AOSP, featuring targeted performance optimizations, a streamlined system image, and a refined minimal interface. Deployed across Xiaomi and Samsung devices.", "توزيعة أندرويد مخصّصة مبنيّة على AOSP، بتحسينات أداء موجّهة، وصورة نظام مبسّطة، وواجهة أنيقة بسيطة. منشورة على أجهزة شاومي وسامسونج."),
    ("A full-stack e-commerce platform featuring real-time inventory management, bilingual Arabic and English support, integrated payment processing, and a purpose-built administrative dashboard.", "منصّة تجارة إلكترونية متكاملة بإدارة مخزون لحظية، ودعم لغتين عربية وإنجليزية، ومعالجة مدفوعات مدمجة، ولوحة تحكّم إدارية مخصّصة."),
    ("A machine learning threat-detection system trained on live network traffic, delivering sub-10ms inference at over 94% accuracy. Currently operating in production for two enterprise clients.", "نظام كشف تهديدات بالتعلّم الآلي مدرَّب على حركة شبكة حيّة، يقدّم استدلالاً بأقل من 10 مللي ثانية بدقّة تفوق 94%. يعمل حالياً في الإنتاج لعميلين من المؤسسات."),
    ("A pivotal year marked the transition toward a comprehensive corporate structure. New teams were established across engineering, innovation, and systems optimization — laying the operational foundation required to scale reliably and sustain long-term growth.", "عامٌ محوري شهد الانتقال نحو هيكل مؤسّسي شامل. أُنشئت فرق جديدة في الهندسة والابتكار وتحسين الأنظمة — لتُرسي الأساس التشغيلي اللازم للتوسّع بموثوقية واستدامة النموّ طويل الأمد."),
    ("A privacy-first toolkit that stays in your browser: repo analysis, error debugging, a real regex IDE, API workspace, and more. Fast, local, and completely free.", "مجموعة أدوات تحترم الخصوصية وتعمل داخل متصفّحك: تحليل المستودعات، تصحيح الأخطاء، بيئة تعبيرات نمطية حقيقية، مساحة عمل للـ API، والمزيد. سريعة، محلية، ومجانية بالكامل."),
    ("A selection of projects spanning high-performance web applications, custom Android platforms, and production-grade AI systems — each engineered to a standard we stand behind.", "مجموعة مختارة من المشاريع تشمل تطبيقات ويب عالية الأداء، ومنصّات أندرويد مخصّصة، وأنظمة ذكاء اصطناعي جاهزة للإنتاج — كلٌّ منها مصمّم وفق معيار نعتزّ به."),
    ("A technical audit that maps your requirements, constraints, and existing systems before we write a line of code.", "تدقيق تقنيّ يرسم متطلّباتك وقيودك وأنظمتك الحالية قبل أن نكتب سطراً واحداً من الشيفرة."),
    ("A warm, refined storefront and brand experience for Asseli — an artisan honey producer. Crafted with smooth motion and a clean product presentation to showcase small-batch, natural honey and turn visitors into loyal customers.", "متجر وتجربة علامة تجارية دافئة وأنيقة لعسلي — منتِج عسل حرفيّ. صُمّم بحركة سلسة وعرض منتجات نظيف لإبراز العسل الطبيعي بكميّات صغيرة وتحويل الزوّار إلى عملاء أوفياء."),
    ("AI & ML Systems", "أنظمة الذكاء الاصطناعي"),
    ("AI System", "نظام ذكاء اصطناعي"),
    ("AI Systems", "أنظمة الذكاء الاصطناعي"),
    ("APIs · Infra · Databases", "واجهات برمجة · بنية تحتية · قواعد بيانات"),
    ("Accent Color Theme", "سمة لون التمييز"),
    ("Accuracy", "الدقة"),
    ("Actions", "إجراءات"),
    ("Add anything — LinkedIn, portfolio, anything else", "أضف أي شيء — لينكدإن، بورتفوليو، أو غير ذلك"),
    ("Alerting", "التنبيهات"),
    ("Always.", "دائماً."),
    ("An internal server-management platform providing live performance metrics, secure SSH tunneling, real-time log streaming, and intelligent alerting — maintaining over 847 days of continuous uptime.", "منصّة داخلية لإدارة الخوادم توفّر مقاييس أداء لحظية، وأنفاق SSH آمنة، وبثّ سجلّات فوري، وتنبيهات ذكية — مع أكثر من 847 يوماً من التشغيل المتواصل."),
    ("Android Platform", "منصّة أندرويد"),
    ("Android ROM", "نظام أندرويد"),
    ("Android ROMs", "أنظمة أندرويد"),
    ("Anywhere from a two-week sprint to an open-ended retainer. We scope in phases so you're never locked into more than you need.", "من دورة أسبوعين إلى تعاقد مفتوح. نحدّد النطاق على مراحل كي لا تلتزم بأكثر مما تحتاج."),
    ("Appearance", "المظهر"),
    ("Arabic · English", "العربية · الإنجليزية"),
    ("Authenticate to manage your developer profile and secure your subdomain.", "سجّل الدخول لإدارة ملفّك التعريفي وتأمين نطاقك الفرعي."),
    ("Availability", "التوفّر"),
    ("Available", "متاح"),
    ("Available for Work ", "متاحون للعمل "),
    ("Backend", "خادم خلفي"),
    ("Backend Architecture", "معمارية الخوادم"),
    ("Backends", "الخوادم الخلفية"),
    ("Background Style", "نمط الخلفية"),
    ("Background, accent color & effects", "الخلفية ولون التمييز والتأثيرات"),
    ("Basics", "الأساسيات"),
    ("Beyond delivery, we invest in people — cultivating talent and sustaining an environment where engineering excellence and innovation can thrive.", "إلى جانب التسليم، نستثمر في البشر — نرعى المواهب ونحافظ على بيئة يزدهر فيها التميّز الهندسي والابتكار."),
    ("Boot Time", "زمن الإقلاع"),
    ("Brand & E-Commerce", "علامة تجارية ومتجر إلكتروني"),
    ("Brand & Portfolio", "علامة تجارية ومعرض أعمال"),
    ("Build", "البناء"),
    ("Building Since", "نبني منذ"),
    ("Building a Scalable Structure", "بناء هيكل قابل للتوسّع"),
    ("Built From Source", "مبني من المصدر"),
    ("Built for ", "مبنية على "),
    ("Built for modern stacks", "مبنية لتقنيات حديثة"),
    ("CTO", "المدير التقني"),
    ("Cairo · Egypt", "القاهرة · مصر"),
    ("Can you handle both the app and the infrastructure?", "هل يمكنكم إدارة التطبيق والبنية التحتية معاً؟"),
    ("Click or drop to change", "انقر أو أسقط للتغيير"),
    ("Click or drop to change background", "انقر أو أسقط لتغيير الخلفية"),
    ("Client Latency", "زمن الاستجابة"),
    ("Client latency", "زمن الاستجابة"),
    ("Co-Founder Appointed", "تعيين شريك مؤسّس"),
    ("Company Timeline", "الخطّ الزمني للشركة"),
    ("Confidential", "سرّي"),
    ("Connect", "تواصل"),
    ("Contact", "تواصل معنا"),
    ("Copied ✓", "تم النسخ ✓"),
    ("Copy Email", "نسخ البريد"),
    ("Copy Link", "نسخ الرابط"),
    ("Create Your", "أنشئ"),
    ("Curious how ", "هل تتساءل كيف بدأت "),
    ("Custom Background Image", "صورة خلفية مخصّصة"),
    ("Custom Links", "روابط مخصّصة"),
    ("Custom Subdomain", "النطاق الفرعي المخصّص"),
    ("Custom kernels with hand-tuned governors, debloated system images, and minimal UI overlays. Real performance, not benchmarks.", "أنوية مخصّصة بضبط يدويّ، وصور نظام خفيفة، وواجهات بسيطة. أداء حقيقي، لا مجرّد أرقام قياسية."),
    ("DB", "قاعدة بيانات"),
    ("Databases", "قواعد البيانات"),
    ("Days Max Uptime", "أيام أقصى تشغيل"),
    ("Days Uptime", "أيام تشغيل"),
    ("Designed & built in-house — press / for commands", "صُمّم وبُني داخلياً — اضغط / للأوامر"),
    ("Dev Team", "فريق التطوير"),
    ("DevMega", "DevMega"),
    ("DevMega developer tools", "أدوات DevMega للمطوّرين"),
    ("DevMega — ", "DevMega — "),
    ("Developer Tools", "أدوات المطوّرين"),
    ("Developing Future Talent", "تطوير مواهب المستقبل"),
    ("Discover", "الاكتشاف"),
    ("Do you work with existing codebases?", "هل تعملون على مشاريع برمجية قائمة؟"),
    ("Draft", "مسودّة"),
    ("Drag & drop a background image, or click to browse", "اسحب وأفلت صورة خلفية، أو انقر للتصفّح"),
    ("Drag & drop an image, or click to browse", "اسحب وأفلت صورة، أو انقر للتصفّح"),
    ("ESC", "خروج"),
    ("Ecosystem Expansion", "توسيع المنظومة"),
    ("Edge", "الحوسبة الطرفية"),
    ("Edit Your", "عدّل"),
    ("Editing Profile", "تعديل الملف"),
    ("Editing existing profile", "تعديل ملف موجود"),
    ("Email", "البريد"),
    ("Email copied to clipboard", "تم نسخ البريد الإلكتروني"),
    ("Enable Pro Design", "تفعيل التصميم الاحترافي"),
    ("Enterprise Clients", "عملاء مؤسسات"),
    ("Est. 2022", "تأسّست 2022"),
    ("Est. Always", "إلى الأبد"),
    ("Established", "تأسّست"),
    ("Establishing the Foundation", "إرساء الأساس"),
    ("Every life carries dignity. We build with empathy and stand with those who endure hardship.", "كلّ حياة تحمل كرامة. نبني بتعاطف ونقف مع من يعانون الشدائد."),
    ("Every voice counts", "كلّ صوت يهمّ"),
    ("FAQ", "الأسئلة الشائعة"),
    ("Facebook Link", "رابط فيسبوك"),
    ("Failed to sign in. Make sure Google Auth is enabled in Firebase.", "فشل تسجيل الدخول. تأكّد من تفعيل مصادقة Google في Firebase."),
    ("Fast.", "بسرعة."),
    ("Fill in your name to see a live preview", "أدخل اسمك لرؤية معاينة مباشرة"),
    ("Five defining milestones.", "خمس محطّات فاصلة."),
    ("Flagship Projects", "مشاريع رئيسية"),
    ("Founder", "المؤسّس"),
    ("Founding Team", "الفريق المؤسّس"),
    ("Four defining milestones.", "أربع محطّات فاصلة."),
    ("Framework", "إطار عمل"),
    ("Frameworks", "أطر العمل"),
    ("Free Forever", "مجاني للأبد"),
    ("Free Palestine", "فلسطين حرّة"),
    ("Free Tools", "أدوات مجانية"),
    ("Frequently ", "الأسئلة "),
    ("From a specialized software studio to a multi-team technology organization — a four-year journey defined by disciplined engineering, strategic growth, and a commitment to building at scale.", "من استوديو برمجيات متخصّص إلى مؤسّسة تقنية متعدّدة الفرق — رحلة أربع سنوات صاغتها هندسة منضبطة، ونموّ استراتيجي، والتزام بالبناء على نطاق واسع."),
    ("Frontend · Backend · Edge", "واجهة · خادم · طرفية"),
    ("Frontend, ROM & Web Developer", "مطوّر واجهات وأنظمة ROM وويب"),
    ("Full Name", "الاسم الكامل"),
    ("Full Stack & Root Developer", "مطوّر متكامل وجذري"),
    ("Get in Touch", "تواصل معنا"),
    ("GitHub Link", "رابط GitHub"),
    ("Global Technology Leadership", "ريادة تقنية عالمية"),
    ("Gmail Address", "عنوان Gmail"),
    ("Have a project? We're two engineers ready to turn your idea into production-grade software — from first commit to live deploy.", "لديك مشروع؟ نحن مهندسان جاهزان لتحويل فكرتك إلى برمجيات جاهزة للإنتاج — من أول سطر حتى الإطلاق المباشر."),
    ("Have something", "هل لديك شيء"),
    ("Home", "الرئيسية"),
    ("Hope", "الأمل"),
    ("How We Work", "كيف نعمل"),
    ("How fast can you start a new project?", "ما مدى سرعة بدئكم لمشروع جديد؟"),
    ("Humanity", "الإنسانية"),
    ("In Production", "في الإنتاج"),
    ("In Solidarity", "تضامناً"),
    ("Inception", "البداية"),
    ("Index", "الفهرس"),
    ("Inference", "الاستدلال"),
    ("Infra", "بنية تحتية"),
    ("Infrastructure", "بنية تحتية"),
    ("Innovation & AI Integration", "الابتكار ودمج الذكاء الاصطناعي"),
    ("Instagram Link", "رابط إنستغرام"),
    ("Interested in building with us? We'd welcome the opportunity to discuss your project.", "مهتمّ بالبناء معنا؟ يسعدنا أن نناقش مشروعك."),
    ("Inventory", "المخزون"),
    ("Issue №01", "العدد №01"),
    ("Join the movement and share your solidarity. Amplify the stories that must not be forgotten.", "انضمّ إلى الحراك وشارك تضامنك، واجعل صوت القصص التي يجب ألّا تُنسى أعلى."),
    ("Justice", "العدالة"),
    ("Justice · Dignity · Hope", "عدالة · كرامة · أمل"),
    ("Kernel · AOSP · OEM", "نواة · AOSP · OEM"),
    ("Lang", "لغة"),
    ("Languages", "اللغات"),
    ("Launch Profile 🚀", "إطلاق الملف 🚀"),
    ("Launch the toolkit →", "افتح الأدوات →"),
    ("Launch your own personalized developer page on the Mega Devs network. Pick your custom subdomain and start shining.", "أطلق صفحتك الشخصية كمطوّر على شبكة Mega Devs. اختر نطاقك الفرعي المخصّص وابدأ التألّق."),
    ("Let's Build Something Great ", "لِنبنِ شيئاً عظيماً "),
    ("Let's build something ", "لِنبنِ شيئاً "),
    ("Live", "مباشر"),
    ("Live Preview", "معاينة مباشرة"),
    ("Live Products", "منتجات مباشرة"),
    ("Loading Secure Dashboard...", "جارٍ تحميل لوحة التحكّم الآمنة..."),
    ("Log Streaming", "بثّ السجلّات"),
    ("Looking Ahead · 2026 – 2036", "نظرة للأمام · 2026 – 2036"),
    ("MEGA Devs · Cairo, Egypt · All rights reserved", "MEGA Devs · القاهرة، مصر · جميع الحقوق محفوظة"),
    ("MEGA Devs · Standing for humanity", "MEGA Devs · نقف مع الإنسانية"),
    ("ML", "تعلّم آلي"),
    ("Make your first free portfolio website online", "أنشئ أول موقع بورتفوليو مجاني لك على الإنترنت"),
    ("Maturity", "النضج"),
    ("Max Uptime", "أقصى مدة تشغيل"),
    ("Meet the ", "تعرّف على "),
    ("Mega Devs. All rights reserved.", "Mega Devs. جميع الحقوق محفوظة."),
    ("Mega ROM was founded under the leadership of Adham Ahmed, beginning as a specialized software development studio. Supported by a dedicated core engineering team, the company established the technical standards and disciplined delivery model that continue to define its work today.", "تأسّست Mega ROM بقيادة أدهم أحمد، بادئةً كاستوديو متخصّص لتطوير البرمجيات. وبدعم من فريق هندسي أساسي متفانٍ، أرست الشركة المعايير التقنية ونموذج التسليم المنضبط الذي ما زال يميّز عملها حتى اليوم."),
    ("MegaOS Paused", "إيقاف MegaOS"),
    ("Models that ship to production, not stay in notebooks. Fast inference, clean pipelines, and accuracy numbers that mean something.", "نماذج تصل إلى الإنتاج، لا تبقى في الدفاتر. استدلال سريع، ومسارات نظيفة، وأرقام دقّة ذات معنى."),
    ("Modern ", "ترسانة "),
    ("Most engagements kick off within 48 hours of a signed scope — we keep our roster small on purpose so there's no queue.", "تبدأ معظم المشاريع خلال 48 ساعة من الاتفاق — نُبقي فريقنا صغيراً عمداً كي لا يكون هناك انتظار."),
    ("Multi-Team Operations", "عمليات متعدّدة الفرق"),
    ("Natural Product", "منتج طبيعي"),
    ("Navigate", "تصفّح"),
    ("Navigate or run a command...", "تنقّل أو نفّذ أمراً..."),
    ("New Profile", "ملف جديد"),
    ("Now Live", "متاح الآن"),
    ("OEM Families", "عائلات OEM"),
    ("OS", "نظام تشغيل"),
    ("Open GitHub", "فتح GitHub"),
    ("Our Story", "قصتنا"),
    ("Our Works", "أعمالنا"),
    ("Our vision for", "رؤيتنا"),
    ("Palestine", "فلسطين"),
    ("Parent Organization", "الشركة الأمّ"),
    ("Payments", "المدفوعات"),
    ("Phone Number", "رقم الهاتف"),
    ("Pixel-perfect frontends backed by bulletproof APIs. We obsess over load times, core web vitals, and the details that separate good from great.", "واجهات مثاليّة بدقّة البكسل مدعومة بواجهات برمجة صلبة. نهتمّ بأزمنة التحميل ومؤشرات الأداء والتفاصيل التي تفصل الجيّد عن العظيم."),
    ("Platform", "منصّة"),
    ("Portfolio", "معرض الأعمال"),
    ("Post-launch we stay on-call for bug fixes, scaling advice, and whatever's next on your roadmap.", "بعد الإطلاق نبقى جاهزين لإصلاح الأخطاء، ونصائح التوسّع، وأي خطوة قادمة في خطّتك."),
    ("Private", "خاص"),
    ("Pro Design", "التصميم الاحترافي"),
    ("Process", "آلية العمل"),
    ("Profile", "ملفّك"),
    ("Profile Photo", "صورة الملف"),
    ("Profile Saved!", "تم حفظ الملف!"),
    ("Projects", "مشاريع"),
    ("Projects Delivered", "مشاريع مُنجزة"),
    ("Questions", "أسئلة"),
    ("Raise your voice. Build with ", "ارفع صوتك. ابنِ من أجل "),
    ("Read Our Story →", "اقرأ قصّتنا →"),
    ("Ready to launch", "جاهز للإطلاق"),
    ("Rebrand & Growth", "إعادة التسمية والنموّ"),
    ("Remove", "إزالة"),
    ("Replace your whole page with the cinematic portfolio layout — aurora background, parallax hero & tilt link grid. Uses your name, role, photo & links.", "استبدل صفحتك بالكامل بتصميم البورتفوليو السينمائي — خلفية شفقية، وواجهة بطبقات متحرّكة، وشبكة روابط بميلان ثلاثي الأبعاد. يستخدم اسمك ودورك وصورتك وروابطك."),
    ("Resilience", "صمود"),
    ("Response Time", "زمن الاستجابة"),
    ("Role / Tagline", "الدور / الشعار"),
    ("Runtime", "بيئة التشغيل"),
    ("Save Changes", "حفظ التغييرات"),
    ("Saving changes...", "جارٍ حفظ التغييرات..."),
    ("Saving...", "جارٍ الحفظ..."),
    ("Scaling Operations", "توسيع العمليات"),
    ("Scroll to Top", "إلى الأعلى"),
    ("Scroll ↓", "مرّر ↓"),
    ("Sections", "الأقسام"),
    ("Selected Work", "أعمال مختارة"),
    ("Server", "خادم"),
    ("Services", "الخدمات"),
    ("Services that ", "خدمات "),
    ("Ship", "الإطلاق"),
    ("Shipped to Production", "وصلت للإنتاج"),
    ("Shown on your avatar ring", "تظهر على إطار صورتك"),
    ("Sign In", "تسجيل الدخول"),
    ("Sign Out", "تسجيل الخروج"),
    ("Sign in with Google", "تسجيل الدخول عبر Google"),
    ("Small-Batch", "كميّات صغيرة"),
    ("Social Channels", "قنوات تواصل"),
    ("Social Links", "روابط التواصل"),
    ("Solidarity", "تضامن"),
    ("Specialized Teams", "فرق متخصّصة"),
    ("Stack", "التقنيات"),
    ("Stand With", "قِف مع"),
    ("Stand for Humanity", "قِف مع الإنسانية"),
    ("Stand with Palestine", "ادعم فلسطين"),
    ("Standing for humanity", "نقف مع الإنسانية"),
    ("Start Now →", "ابدأ الآن →"),
    ("Start a Project →", "ابدأ مشروعاً →"),
    ("State of Palestine", "دولة فلسطين"),
    ("Status", "الحالة"),
    ("Strategic Pause", "توقّف استراتيجي"),
    ("Strategic Rebranding & Expansion", "إعادة تسمية استراتيجية وتوسّع"),
    ("Strategic Rebrands", "إعادة تسمية استراتيجية"),
    ("Studio Time", "توقيت الاستوديو"),
    ("Styling", "تنسيق"),
    ("Subdomain and Name are required.", "النطاق الفرعي والاسم مطلوبان."),
    ("Support", "الدعم"),
    ("System", "نظام"),
    ("Systems Nominal", "الأنظمة تعمل بكفاءة"),
    ("Systems engineered to grow. From 10 users to 10 million — horizontal scaling, zero-downtime deploys, and 99.9% uptime SLAs.", "أنظمة مصمّمة لتنمو. من 10 مستخدمين إلى 10 ملايين — توسّع أفقي، ونشر بلا توقّف، وضمان تشغيل 99.9%."),
    ("Take Action", "اتّخذ موقفاً"),
    ("Team", "الفريق"),
    ("Tech Stack", "التقنيات"),
    ("Technology in Service of People", "التقنية في خدمة الناس"),
    ("Telegram Link", "رابط تيليجرام"),
    ("Temporary Suspension of MegaOS", "تعليق مؤقّت لـ MegaOS"),
    ("The Evolution", "مسيرة"),
    ("The Formation of Mega Devs", "تأسيس Mega Devs"),
    ("The MegaDevs management has decided to temporarily suspend MegaOS until 2028 due to its high resource consumption without a sufficient return.", "قرّرت إدارة MegaDevs تعليق MegaOS مؤقّتاً حتى عام 2028 نظراً لاستهلاكه العالي للموارد دون عائد كافٍ."),
    ("The Origin Story", "قصة البداية"),
    ("The Portfolio", "معرض الأعمال"),
    ("The Team", "الفريق"),
    ("The brand and portfolio site for Kira Decoration — a Cairo-based interior design and event studio. A polished digital storefront that showcases delivered projects and connects clients directly across Instagram, WhatsApp, and more.", "موقع العلامة التجارية ومعرض أعمال Kira Decoration — استوديو تصميم داخلي وتنظيم فعاليات في القاهرة. واجهة رقمية أنيقة تعرض المشاريع المُنجزة وتربط العملاء مباشرةً عبر إنستغرام وواتساب وغيرها."),
    ("The company's evolution culminated in the launch of Mega Devs as the parent organization. Today, Mega Devs serves as the governing body overseeing MegaOS and coordinating a network of specialized professional teams across a growing technology ecosystem.", "تُوّج تطوّر الشركة بإطلاق Mega Devs كشركة أمّ. واليوم، تعمل Mega Devs كجهة حاكمة تشرف على MegaOS وتنسّق شبكة من الفرق المهنية المتخصّصة عبر منظومة تقنية متنامية."),
    ("The next chapter", "الفصل التالي"),
    ("Things we've ", "أشياء قد "),
    ("Three things we will never ", "ثلاثة أشياء لن "),
    ("Through resilience, community, and creation, a future rooted in peace remains within reach.", "بالصمود والتكاتف والإبداع، يبقى مستقبلٌ متجذّر في السلام في متناول اليد."),
    ("Tight sprints, daily commits, and a shared staging environment so you watch the product take shape in real time.", "دورات عمل مركّزة، وتحديثات يومية، وبيئة تجريبية مشتركة لتشاهد المنتج يتشكّل لحظة بلحظة."),
    ("Timezone", "المنطقة الزمنية"),
    ("To broaden its technical scope, the company rebranded as MegaOS and strengthened its leadership with the appointment of Seif as Co-Founder. As demand grew, operations expanded into multiple specialized teams, each structured to deliver against increasingly complex project requirements.", "لتوسيع نطاقها التقني، أعادت الشركة تسمية نفسها إلى MegaOS وعزّزت قيادتها بتعيين سيف شريكاً مؤسّساً. ومع نموّ الطلب، توسّعت العمليات إلى فرق متخصّصة متعدّدة، صُمّم كلٌّ منها لتلبية متطلّبات مشاريع متزايدة التعقيد."),
    ("To exist is to resist. We build so that every ", "أن توجد هو أن تقاوم. نبني كي تبقى كلّ "),
    ("Toggle Theme", "تبديل المظهر"),
    ("Tools", "الأدوات"),
    ("Training · Inference · Pipelines", "تدريب · استدلال · مسارات"),
    ("Two engineers from Cairo building ", "مهندسان من القاهرة يبنيان "),
    ("UI", "واجهة"),
    ("UTC+3", "توقيت +3"),
    ("UTC+3 (Cairo)", "توقيت +3 (القاهرة)"),
    ("UTC+3 · Available", "توقيت +3 · متاح"),
    ("Update your details below to keep your developer presence fresh.", "حدّث بياناتك أدناه لإبقاء حضورك كمطوّر متجدّداً."),
    ("Visit Project", "زيارة المشروع"),
    ("We Ship.", "نُطلق."),
    ("We Will Not Look Away", "لن نغضّ الطرف"),
    ("We aim to establish Mega Devs as a recognized benchmark in the technology sector — extending our capabilities beyond regional markets to deliver enterprise-grade solutions to clients worldwide.", "نطمح إلى ترسيخ Mega Devs كمعيار معترف به في قطاع التقنية — بتوسيع قدراتنا إلى ما وراء الأسواق الإقليمية لتقديم حلول بمستوى المؤسسات لعملاء حول العالم."),
    ("We are building Mega Devs into a multi-disciplinary technology group, developing a portfolio of products designed to redefine how people interact with technology.", "نبني Mega Devs لتكون مجموعة تقنية متعدّدة التخصّصات، ونطوّر حزمة منتجات مصمّمة لإعادة تعريف طريقة تفاعل الناس مع التقنية."),
    ("We are committed to advancing the next generation of software by embedding artificial intelligence and machine learning into the core of the MegaOS platform.", "نلتزم بالارتقاء بالجيل القادم من البرمجيات عبر دمج الذكاء الاصطناعي والتعلّم الآلي في صميم منصّة MegaOS."),
    ("We believe in equity and truth — that freedom and human rights belong to every single person.", "نؤمن بالإنصاف والحقيقة — بأنّ الحريّة وحقوق الإنسان حقٌّ لكلّ إنسان."),
    ("We partner with teams to design and ship software that performs in production.", "نتعاون مع الفرق لتصميم وإطلاق برمجيات تعمل بكفاءة في الإنتاج."),
    ("We stand with the people of Palestine. Beyond the code we write, we believe technology should serve ", "نقف مع شعب فلسطين. فوراء ما نكتبه من شيفرة، نؤمن أنّ التقنية يجب أن تخدم "),
    ("Web App", "تطبيق ويب"),
    ("Web Application", "تطبيق ويب"),
    ("Web Apps", "تطبيقات الويب"),
    ("Web Engineering", "هندسة الويب"),
    ("What We Do", "ما نقوم به"),
    ("What We Stand For", "ما ندافع عنه"),
    ("What's your typical engagement length?", "ما هي المدّة المعتادة للتعاون؟"),
    ("WhatsApp Link / Number", "رابط / رقم واتساب"),
    ("Where people can reach you", "حيث يمكن للناس الوصول إليك"),
    ("Work", "الأعمال"),
    ("Work we're", "أعمال نحن"),
    ("Works", "أعمالنا"),
    ("Year Established", "سنة التأسيس"),
    ("Years of Growth", "سنوات من النموّ"),
    ("Yes — frontend, backend, deployment, CI/CD, and monitoring. One team, one point of contact.", "نعم — الواجهة والخادم والنشر وأنظمة CI/CD والمراقبة. فريق واحد، ونقطة تواصل واحدة."),
    ("Yes. We regularly inherit legacy stacks, audit them first, then plan incremental refactors instead of risky rewrites.", "نعم. نتعامل كثيراً مع أنظمة قديمة، ندقّقها أولاً، ثم نخطّط لتحسينات تدريجية بدل إعادة الكتابة المحفوفة بالمخاطر."),
    ("Your identity on the network", "هويّتك على الشبكة"),
    ("Zero-downtime deploys, automated rollbacks, and a launch checklist covering performance, security, and monitoring.", "نشر بلا توقّف، وتراجع تلقائي، وقائمة إطلاق تغطّي الأداء والأمان والمراقبة."),
    ("arsenal", "حديثة"),
    ("asked", "الشائعة"),
    ("avg. deploy time", "متوسط زمن النشر"),
    ("cold boot time", "زمن الإقلاع البارد"),
    ("compromise", "نساوم عليها"),
    ("engineers", "المهندسين"),
    ("great", "عظيماً"),
    ("high-performance web apps", "تطبيقات ويب عالية الأداء"),
    ("humanity", "الإنسانية"),
    ("is already underway.", "قد بدأ بالفعل."),
    ("longest uptime", "أطول مدة تشغيل"),
    ("momentum", "الزخم"),
    ("of ", "تطوّر "),
    ("production accuracy", "دقة الإنتاج"),
    ("proud of", "فخورون بها"),
    ("purpose", "هدف"),
    ("scale", "تتوسّع"),
    ("shipped", "أطلقناها"),
    ("story is remembered", "قصّة محفوظة"),
    ("the decade ahead.", "للعقد القادم."),
    ("worth building?", "يستحقّ البناء؟"),
    ("§01 · Services", "§01 · الخدمات"),
    ("§02 · Process", "§02 · آلية العمل"),
    ("§03 · Works", "§03 · الأعمال"),
    ("§04 · Stack", "§04 · التقنيات"),
    ("§05 · FAQ", "§05 · الأسئلة"),
    ("§06 · Team", "§06 · الفريق"),
    ("§07 · Contact", "§07 · التواصل"),
    ("© 2026 Mega Devs. All rights reserved.", "© 2026 Mega Devs. جميع الحقوق محفوظة."),
    ("· ON", "· مُفعّل"),
    ("— MEGA Devs · In Solidarity", "— MEGA Devs · تضامناً"),
    ("↑ Back to Top", "↑ العودة للأعلى"),
    ("↗ View Live Site", "↗ عرض الموقع المباشر"),
    ("● All systems nominal", "● جميع الأنظمة تعمل"),
    ("● Open to Work", "● متاح للعمل"),
    ("✈ Telegram", "✈ تيليجرام"),
    ("✓ Enabled — Turn Off", "✓ مُفعّل — إيقاف"),
    ("🇵🇸 Palestine", "🇵🇸 فلسطين"),
];

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn dictionary_is_sorted_for_binary_search() {
        for pair in AR.windows(2) {
            assert!(
                pair[0].0 < pair[1].0,
                "AR is not sorted: {:?} should come after {:?}",
                pair[0].0,
                pair[1].0
            );
        }
    }

    #[test]
    fn entry_count_matches_the_typescript_source() {
        assert_eq!(AR.len(), 356);
    }

    #[test]
    fn no_duplicate_keys() {
        for pair in AR.windows(2) {
            assert_ne!(pair[0].0, pair[1].0);
        }
    }

    #[test]
    fn every_key_is_retrievable() {
        for (k, v) in AR {
            assert_eq!(lookup_ar(k), Some(*v), "lookup failed for {k:?}");
        }
    }

    #[test]
    fn english_is_identity_and_never_consults_the_table() {
        assert_eq!(translate(Lang::En, "Works"), "Works");
        // A key absent from the table still round-trips in English.
        assert_eq!(translate(Lang::En, "not-a-key"), "not-a-key");
    }

    #[test]
    fn missing_arabic_key_falls_back_to_english() {
        assert_eq!(translate(Lang::Ar, "definitely-not-in-the-dictionary"), "definitely-not-in-the-dictionary");
    }

    #[test]
    fn direction_and_codes_match_the_original() {
        assert_eq!(Lang::En.dir(), "ltr");
        assert_eq!(Lang::Ar.dir(), "rtl");
        assert_eq!(Lang::En.code(), "en");
        assert_eq!(Lang::Ar.code(), "ar");
        assert_eq!(Lang::from_code("ar"), Lang::Ar);
        assert_eq!(Lang::from_code("en"), Lang::En);
        assert_eq!(Lang::from_code("fr"), Lang::En);
        assert_eq!(Lang::from_code(""), Lang::En);
        assert_eq!(Lang::En.toggled(), Lang::Ar);
        assert_eq!(Lang::Ar.toggled(), Lang::En);
    }
}
