//! Static page content — extracted verbatim from the Next.js pages.
//!
//! GENERATED from app/page.tsx, app/works/page.tsx, app/history/page.tsx and
//! app/palestine/page.tsx by evaluating their array literals, so the copy here
//! is byte-identical to what the old site rendered. Regenerate rather than
//! hand-editing (scratchpad/gen_content_rs.js).
//!
//! All `&'static str`: no allocation, and the same data serves the server
//! render and the wasm client.
//!
//! The English strings double as i18n keys — pass each through
//! `i18n::translate` at the render site, exactly as the originals wrapped them
//! in `t(...)`.

/// A `{ k, v }` pair, used for metrics and stat rows.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Kv {
    pub k: &'static str,
    pub v: &'static str,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Developer {
    pub name: &'static str,
    pub role: &'static str,
    pub telegram: &'static str,
    pub github: &'static str,
    pub image: &'static str,
    pub tag: &'static str,
}

pub static DEVELOPERS: &[Developer] = &[
    Developer { name: "Adham Ahmed", role: "Frontend, ROM & Web Developer", telegram: "https://t.me/llxcd_EG", github: "https://github.com/AdhamBinAhmed", image: "/developers/ahmed.jpg", tag: "Founder" },
    Developer { name: "Seif El-Din Ismail", role: "Full Stack & Root Developer", telegram: "https://t.me/X_oEG", github: "https://github.com/QOS3", image: "/developers/seif.jpg", tag: "CTO" },
];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Service {
    pub num: &'static str,
    pub title: &'static str,
    pub sub: &'static str,
    pub desc: &'static str,
    pub metric: &'static str,
    /// Stored as `metricLabel` in the original.
    pub metric_label: &'static str,
}

pub static SERVICES: &[Service] = &[
    Service { num: "01", title: "Web Engineering", sub: "Frontend · Backend · Edge", desc: "Pixel-perfect frontends backed by bulletproof APIs. We obsess over load times, core web vitals, and the details that separate good from great.", metric: "47ms", metric_label: "avg. deploy time" },
    Service { num: "02", title: "Android ROMs", sub: "Kernel · AOSP · OEM", desc: "Custom kernels with hand-tuned governors, debloated system images, and minimal UI overlays. Real performance, not benchmarks.", metric: "12s", metric_label: "cold boot time" },
    Service { num: "03", title: "Backend Architecture", sub: "APIs · Infra · Databases", desc: "Systems engineered to grow. From 10 users to 10 million — horizontal scaling, zero-downtime deploys, and 99.9% uptime SLAs.", metric: "847d", metric_label: "longest uptime" },
    Service { num: "04", title: "AI & ML Systems", sub: "Training · Inference · Pipelines", desc: "Models that ship to production, not stay in notebooks. Fast inference, clean pipelines, and accuracy numbers that mean something.", metric: "94.2%", metric_label: "production accuracy" },
];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct HomeWork {
    pub num: &'static str,
    pub title: &'static str,
    pub category: &'static str,
    pub year: &'static str,
    pub tags: &'static [&'static str],
    pub status: &'static str,
    pub link: &'static str,
}

pub static HOME_WORKS: &[HomeWork] = &[
    HomeWork { num: "01", title: "DevMega", category: "Developer Tools", year: "2026", tags: &["Next.js", "Privacy-first", "Client-side", "Free"], status: "Live", link: "https://dev.megadevs.site" },
    HomeWork { num: "02", title: "MEGA ROM", category: "Android ROM", year: "2023", tags: &["Android", "C++", "Kernel", "AOSP"], status: "Live", link: "https://roms.megadevs.site/" },
    HomeWork { num: "03", title: "Asseli", category: "Brand & E-Commerce", year: "2025", tags: &["Next.js", "Tailwind", "Framer Motion", "Vercel"], status: "Live", link: "https://asseli.vercel.app" },
    HomeWork { num: "04", title: "SentinelAI", category: "AI System", year: "2024", tags: &["Python", "PyTorch", "FastAPI", "Docker"], status: "Private", link: "#works" },
    HomeWork { num: "05", title: "DevPanel", category: "Backend", year: "2024", tags: &["Node.js", "WebSockets", "Linux", "Nginx"], status: "Private", link: "#works" },
];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct HomeStat {
    pub value: &'static str,
    pub label: &'static str,
}

pub static HOME_STATS: &[HomeStat] = &[
    HomeStat { value: "847d", label: "Max Uptime" },
    HomeStat { value: "4+", label: "Live Products" },
    HomeStat { value: "<24h", label: "Response Time" },
    HomeStat { value: "2x", label: "Dev Team" },
];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Tech {
    pub name: &'static str,
    pub cat: &'static str,
}

pub static TECH_STACK: &[Tech] = &[
    Tech { name: "Next.js", cat: "Framework" },
    Tech { name: "React", cat: "UI" },
    Tech { name: "Python", cat: "Lang" },
    Tech { name: "C++", cat: "System" },
    Tech { name: "Arch Linux", cat: "OS" },
    Tech { name: "Android ROMs", cat: "Platform" },
    Tech { name: "TailwindCSS", cat: "Styling" },
    Tech { name: "PostgreSQL", cat: "DB" },
    Tech { name: "Docker", cat: "Infra" },
    Tech { name: "PyTorch", cat: "ML" },
    Tech { name: "Node.js", cat: "Runtime" },
    Tech { name: "Nginx", cat: "Server" },
];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ProcessStep {
    pub num: &'static str,
    pub title: &'static str,
    pub desc: &'static str,
}

pub static PROCESS: &[ProcessStep] = &[
    ProcessStep { num: "01", title: "Discover", desc: "A technical audit that maps your requirements, constraints, and existing systems before we write a line of code." },
    ProcessStep { num: "02", title: "Build", desc: "Tight sprints, daily commits, and a shared staging environment so you watch the product take shape in real time." },
    ProcessStep { num: "03", title: "Ship", desc: "Zero-downtime deploys, automated rollbacks, and a launch checklist covering performance, security, and monitoring." },
    ProcessStep { num: "04", title: "Support", desc: "Post-launch we stay on-call for bug fixes, scaling advice, and whatever's next on your roadmap." },
];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Faq {
    pub q: &'static str,
    pub a: &'static str,
}

pub static FAQS: &[Faq] = &[
    Faq { q: "How fast can you start a new project?", a: "Most engagements kick off within 48 hours of a signed scope — we keep our roster small on purpose so there's no queue." },
    Faq { q: "Do you work with existing codebases?", a: "Yes. We regularly inherit legacy stacks, audit them first, then plan incremental refactors instead of risky rewrites." },
    Faq { q: "What's your typical engagement length?", a: "Anywhere from a two-week sprint to an open-ended retainer. We scope in phases so you're never locked into more than you need." },
    Faq { q: "Can you handle both the app and the infrastructure?", a: "Yes — frontend, backend, deployment, CI/CD, and monitoring. One team, one point of contact." },
];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct NavItem {
    pub l: &'static str,
    pub h: &'static str,
}

pub static NAV: &[NavItem] = &[
    NavItem { l: "Services", h: "#services" },
    NavItem { l: "Process", h: "#process" },
    NavItem { l: "Tools", h: "#tools" },
    NavItem { l: "Works", h: "/works" },
    NavItem { l: "Our Story", h: "/history" },
    NavItem { l: "Stack", h: "#stack" },
    NavItem { l: "FAQ", h: "#faq" },
    NavItem { l: "Team", h: "#developers" },
    NavItem { l: "Contact", h: "#contact" },
];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct NavSection {
    pub l: &'static str,
    pub h: &'static str,
}

pub static NAV_SECTIONS: &[NavSection] = &[
    NavSection { l: "Services", h: "/#services" },
    NavSection { l: "Process", h: "/#process" },
    NavSection { l: "DevMega", h: "https://dev.megadevs.site" },
    NavSection { l: "Works", h: "/works" },
    NavSection { l: "Our Story", h: "/history" },
    NavSection { l: "Stack", h: "/#stack" },
    NavSection { l: "FAQ", h: "/#faq" },
    NavSection { l: "Team", h: "/#developers" },
    NavSection { l: "Contact", h: "/#contact" },
    NavSection { l: "Palestine", h: "/palestine" },
];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct NavEssential {
    pub l: &'static str,
    pub h: &'static str,
}

pub static NAV_ESSENTIALS: &[NavEssential] = &[
    NavEssential { l: "DevMega", h: "https://dev.megadevs.site" },
    NavEssential { l: "Works", h: "/works" },
    NavEssential { l: "Our Story", h: "/history" },
    NavEssential { l: "Contact", h: "/#contact" },
];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Work {
    pub num: &'static str,
    pub title: &'static str,
    pub category: &'static str,
    pub year: &'static str,
    pub desc: &'static str,
    pub tags: &'static [&'static str],
    pub status: &'static str,
    pub link: &'static str,
    pub accent: &'static str,
    pub accent2: &'static str,
    pub metrics: &'static [Kv],
    pub window: &'static str,
    pub shot: Option<&'static str>,
}

pub static WORKS: &[Work] = &[
    Work { num: "01", title: "DevMega", category: "Developer Tools", year: "2026", desc: "A curated suite of eight privacy-first developer utilities — live GitHub analysis, error debugging, a real regex IDE, API workspace, secret scanning, and more. Client-side, blazing fast, and free forever.", tags: &["Next.js", "TypeScript", "Privacy-first", "Client-side"], status: "Live", link: "https://dev.megadevs.site", accent: "#38bdf8", accent2: "#818cf8", metrics: &[Kv { k: "8", v: "Free Tools" }, Kv { k: "0ms", v: "Client Latency" }, Kv { k: "100%", v: "Private" }], window: "dashboard", shot: None },
    Work { num: "02", title: "MEGA ROM", category: "Android Platform", year: "2023", desc: "A custom Android distribution built on AOSP, featuring targeted performance optimizations, a streamlined system image, and a refined minimal interface. Deployed across Xiaomi and Samsung devices.", tags: &["Android", "C++", "Kernel", "AOSP"], status: "Live", link: "https://megaroms.ggff.net/", accent: "#22c55e", accent2: "#4ade80", metrics: &[Kv { k: "2", v: "OEM Families" }, Kv { k: "AOSP", v: "Built From Source" }, Kv { k: "< 60s", v: "Boot Time" }], window: "mobile", shot: None },
    Work { num: "03", title: "Kira Store", category: "Web Application", year: "2024", desc: "A full-stack e-commerce platform featuring real-time inventory management, bilingual Arabic and English support, integrated payment processing, and a purpose-built administrative dashboard.", tags: &["Next.js", "PostgreSQL", "Redis", "Stripe"], status: "Live", link: "https://kira.megadevs.site", accent: "#e84545", accent2: "#ff7043", metrics: &[Kv { k: "2", v: "Languages" }, Kv { k: "Realtime", v: "Inventory" }, Kv { k: "Stripe", v: "Payments" }], window: "browser", shot: Some("/works/kira-store-v2.png") },
    Work { num: "04", title: "Asseli", category: "Brand & E-Commerce", year: "2025", desc: "A warm, refined storefront and brand experience for Asseli — an artisan honey producer. Crafted with smooth motion and a clean product presentation to showcase small-batch, natural honey and turn visitors into loyal customers.", tags: &["Next.js", "Tailwind", "Framer Motion", "Vercel"], status: "Live", link: "https://asseli.vercel.app", accent: "#f4a01c", accent2: "#ffcf5c", metrics: &[Kv { k: "Craft", v: "Small-Batch" }, Kv { k: "100%", v: "Natural Product" }, Kv { k: "Live", v: "In Production" }], window: "browser", shot: None },
    Work { num: "05", title: "SentinelAI", category: "AI System", year: "2024", desc: "A machine learning threat-detection system trained on live network traffic, delivering sub-10ms inference at over 94% accuracy. Currently operating in production for two enterprise clients.", tags: &["Python", "PyTorch", "FastAPI", "Docker"], status: "Private", link: "#", accent: "#a855f7", accent2: "#c084fc", metrics: &[Kv { k: "94%+", v: "Accuracy" }, Kv { k: "< 10ms", v: "Inference" }, Kv { k: "2", v: "Enterprise Clients" }], window: "terminal", shot: None },
    Work { num: "06", title: "DevPanel", category: "Infrastructure", year: "2024", desc: "An internal server-management platform providing live performance metrics, secure SSH tunneling, real-time log streaming, and intelligent alerting — maintaining over 847 days of continuous uptime.", tags: &["Node.js", "WebSockets", "Linux", "Nginx"], status: "Private", link: "#", accent: "#ffd166", accent2: "#ff7043", metrics: &[Kv { k: "847+", v: "Days Uptime" }, Kv { k: "Live", v: "Log Streaming" }, Kv { k: "24/7", v: "Alerting" }], window: "dashboard", shot: None },
    Work { num: "07", title: "Kira Decoration", category: "Brand & Portfolio", year: "2024", desc: "The brand and portfolio site for Kira Decoration — a Cairo-based interior design and event studio. A polished digital storefront that showcases delivered projects and connects clients directly across Instagram, WhatsApp, and more.", tags: &["Next.js", "Tailwind", "Framer Motion", "Vercel"], status: "Live", link: "https://infokira.megadevs.site", accent: "#d98a6a", accent2: "#f0b9a0", metrics: &[Kv { k: "77+", v: "Projects Delivered" }, Kv { k: "2024", v: "Established" }, Kv { k: "Multi", v: "Social Channels" }], window: "browser", shot: None },
    Work { num: "08", title: "DevFolio", category: "Developer Tool", year: "2025", desc: "A developer portfolio generator that turns any GitHub account into a polished, shareable CV instantly. It detects skills from repo topics and language mix, aggregates real byte-count language analytics, ranks projects by recency-weighted activity, and scores repo health — no manual data entry required.", tags: &["Next.js", "GitHub API", "TypeScript", "Vercel"], status: "Live", link: "https://gitcv.megadevs.site/", accent: "#38bdf8", accent2: "#818cf8", metrics: &[Kv { k: "Auto", v: "Skill Detection" }, Kv { k: "1yr", v: "Contribution Graph" }, Kv { k: "PDF", v: "Exportable CV" }], window: "browser", shot: Some("/works/devfolio-v2.png") },
];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct WorksStat {
    pub k: &'static str,
    pub v: &'static str,
}

pub static WORKS_STATS: &[WorksStat] = &[
    WorksStat { k: "04", v: "Flagship Projects" },
    WorksStat { k: "2023", v: "Building Since" },
    WorksStat { k: "100%", v: "Shipped to Production" },
    WorksStat { k: "847+", v: "Days Max Uptime" },
];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct TimelineEntry {
    pub year: &'static str,
    pub tag: &'static str,
    pub title: &'static str,
    pub body: &'static str,
    pub accent: &'static str,
    pub stat: &'static str,
}

pub static TIMELINE: &[TimelineEntry] = &[
    TimelineEntry { year: "2023", tag: "Inception", title: "Establishing the Foundation", body: "Mega ROM was founded under the leadership of Adham Ahmed, beginning as a specialized software development studio. Supported by a dedicated core engineering team, the company established the technical standards and disciplined delivery model that continue to define its work today.", accent: "var(--accent)", stat: "Founding Team" },
    TimelineEntry { year: "2024", tag: "Rebrand & Growth", title: "Strategic Rebranding & Expansion", body: "To broaden its technical scope, the company rebranded as MegaOS and strengthened its leadership with the appointment of Seif as Co-Founder. As demand grew, operations expanded into multiple specialized teams, each structured to deliver against increasingly complex project requirements.", accent: "var(--accent2)", stat: "Co-Founder Appointed" },
    TimelineEntry { year: "2025", tag: "Scaling Operations", title: "Building a Scalable Structure", body: "A pivotal year marked the transition toward a comprehensive corporate structure. New teams were established across engineering, innovation, and systems optimization — laying the operational foundation required to scale reliably and sustain long-term growth.", accent: "var(--accent3)", stat: "Multi-Team Operations" },
    TimelineEntry { year: "2026", tag: "Maturity", title: "The Formation of Mega Devs", body: "The company's evolution culminated in the launch of Mega Devs as the parent organization. Today, Mega Devs serves as the governing body overseeing MegaOS and coordinating a network of specialized professional teams across a growing technology ecosystem.", accent: "var(--accent)", stat: "Parent Organization" },
    TimelineEntry { year: "2027", tag: "Strategic Pause", title: "Temporary Suspension of MegaOS", body: "The MegaDevs management has decided to temporarily suspend MegaOS until 2028 due to its high resource consumption without a sufficient return.", accent: "var(--accent2)", stat: "MegaOS Paused" },
];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct HistoryStat {
    pub k: &'static str,
    pub v: &'static str,
}

pub static HISTORY_STATS: &[HistoryStat] = &[
    HistoryStat { k: "2023", v: "Year Established" },
    HistoryStat { k: "4", v: "Years of Growth" },
    HistoryStat { k: "3×", v: "Strategic Rebrands" },
    HistoryStat { k: "Multi", v: "Specialized Teams" },
];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct PalestineValue {
    pub index: &'static str,
    pub title: &'static str,
    pub body: &'static str,
    pub color: &'static str,
}

pub static PALESTINE_VALUES: &[PalestineValue] = &[
    PalestineValue { index: "01", title: "Humanity", body: "Every life carries dignity. We build with empathy and stand with those who endure hardship.", color: "var(--red)" },
    PalestineValue { index: "02", title: "Justice", body: "We believe in equity and truth — that freedom and human rights belong to every single person.", color: "var(--ink)" },
    PalestineValue { index: "03", title: "Hope", body: "Through resilience, community, and creation, a future rooted in peace remains within reach.", color: "var(--pgreen)" },
];

#[cfg(test)]
mod tests {
    use super::*;

    /// Item counts match the TypeScript sources; a short array here means the
    /// generator or the extraction silently dropped content.
    #[test]
    fn content_counts_match_the_sources() {
        assert_eq!(DEVELOPERS.len(), 2, "DEVELOPERS");
        assert_eq!(SERVICES.len(), 4, "SERVICES");
        assert_eq!(HOME_WORKS.len(), 5, "HOME_WORKS");
        assert_eq!(HOME_STATS.len(), 4, "HOME_STATS");
        assert_eq!(TECH_STACK.len(), 12, "TECH_STACK");
        assert_eq!(PROCESS.len(), 4, "PROCESS");
        assert_eq!(FAQS.len(), 4, "FAQS");
        assert_eq!(NAV.len(), 9, "NAV");
        assert_eq!(NAV_SECTIONS.len(), 10, "NAV_SECTIONS");
        assert_eq!(NAV_ESSENTIALS.len(), 4, "NAV_ESSENTIALS");
        assert_eq!(WORKS.len(), 8, "WORKS");
        assert_eq!(WORKS_STATS.len(), 4, "WORKS_STATS");
        assert_eq!(TIMELINE.len(), 5, "TIMELINE");
        assert_eq!(HISTORY_STATS.len(), 4, "HISTORY_STATS");
        assert_eq!(PALESTINE_VALUES.len(), 3, "PALESTINE_VALUES");
    }

    #[test]
    fn no_content_string_is_empty() {
        for w in WORKS { assert!(!w.title.is_empty()); assert!(!w.desc.is_empty()); }
        for f in FAQS { assert!(!f.q.is_empty()); assert!(!f.a.is_empty()); }
        for t in TIMELINE { assert!(!t.body.is_empty()); }
        for v in PALESTINE_VALUES { assert!(!v.body.is_empty()); }
    }

    /// Link shape tracks status: a Live project links out with an absolute
    /// http(s) URL, a Private one carries the inert "#" placeholder. Asserted
    /// because a Private project gaining a real link would publish something
    /// deliberately unlisted.
    #[test]
    fn work_link_shape_matches_status() {
        for w in WORKS {
            match w.status {
                "Live" => assert!(
                    w.link.starts_with("https://") || w.link.starts_with("http://"),
                    "Live project {} must link out, got {:?}", w.title, w.link
                ),
                "Private" => assert_eq!(
                    w.link, "#",
                    "Private project {} must stay unlinked", w.title
                ),
                other => panic!("unexpected status {other:?} on {}", w.title),
            }
        }
    }
}
