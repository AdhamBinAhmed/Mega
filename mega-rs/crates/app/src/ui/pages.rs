//! Marketing pages — ports of `app/page.tsx`, `app/works/page.tsx`,
//! `app/history/page.tsx` and `app/palestine/page.tsx`.
//!
//! Content comes from `mega_core::content`, extracted verbatim from those
//! files, so the copy is identical to what the old site served. Every string
//! goes through `t(...)` exactly as the originals did.
//!
//! Scope of this pass: structure, content and i18n. The scroll-linked spring
//! animations (`useScroll` + `useSpring`), the parallax hero and the tilt cards
//! are the animation pass — they have no Rust equivalent and need Motion One
//! via JS interop.

use crate::ui::lang::{t, use_lang};
use dioxus::prelude::*;
use mega_core::content::*;
use mega_core::sanitize::safe_url;

// ── Home ────────────────────────────────────────────────────────────────────

/// The stack sidebar rows were an inline literal in page.tsx rather than a
/// named array, so they could not be machine-extracted with the rest.
static STACK_META: &[(&str, &str)] = &[
    ("Languages", "JavaScript, Python, C++"),
    ("Runtime", "Linux, Android, Edge"),
    ("Frameworks", "Next.js, React, FastAPI"),
    ("Databases", "PostgreSQL, Redis, SQLite"),
];

#[component]
pub fn HomePage() -> Element {
    let lang = use_lang();
    let l = lang();
    // The FAQ accordion: index of the open item, or none.
    let mut open_faq = use_signal(|| None::<usize>);

    rsx! {
        document::Title { "Mega Devs" }
        div { class: "root",
            div { class: "noise" }
            div { class: "paper-glow" }
            div { class: "scroll-bar" }

            // Marquee doubles the list so the CSS track loops seamlessly.
            div { class: "ticker",
                div { class: "ticker-track",
                    for _ in 0..2 {
                        for tech in TECH_STACK {
                            span { class: "ticker-item", "{tech.name}" }
                        }
                    }
                }
            }

            div { class: "stats",
                for st in HOME_STATS {
                    div { class: "stat",
                        div { class: "stat-num", "{st.value}" }
                        div { class: "stat-label", {t(l, st.label)} }
                    }
                }
            }

            // page.tsx places the promo between the stats and services.
            crate::ui::chrome::DevMegaAd {}

            section { id: "services", class: "section",
                div { class: "wrap",
                    SecHead { kicker: "What We Do", title: "Services that ", em: "scale" }
                    div { class: "svc-list",
                        for sv in SERVICES {
                            a { class: "svc", href: "#contact",
                                span { class: "svc-num", "{sv.num}" }
                                div {
                                    div { class: "svc-name", {t(l, sv.title)} }
                                    div { class: "svc-sub", {t(l, sv.sub)} }
                                }
                                div { class: "svc-desc", {t(l, sv.desc)} }
                                div { class: "svc-metric",
                                    span { class: "svc-metric-val", "{sv.metric}" }
                                    span { class: "svc-metric-lab", {t(l, sv.metric_label)} }
                                    span { class: "svc-arrow", "↗" }
                                }
                            }
                        }
                    }
                }
            }

            section { id: "process", class: "section alt",
                div { class: "wrap",
                    SecHead { kicker: "How We Work", title: "Built for ", em: "momentum" }
                    div { class: "proc-grid",
                        for st in PROCESS {
                            div { class: "proc",
                                span { class: "proc-num", "{st.num}" }
                                div { class: "proc-title", {t(l, st.title)} }
                                div { class: "proc-desc", {t(l, st.desc)} }
                            }
                        }
                    }
                }
            }

            section { id: "works", class: "section",
                div { class: "wrap",
                    SecHead { kicker: "Portfolio", title: "Things we have ", em: "shipped" }
                    div {
                        for w in HOME_WORKS {
                            HomeWorkRow { work: *w }
                        }
                    }
                }
            }

            section { id: "stack", class: "section alt",
                div { class: "wrap",
                    SecHead { kicker: "Tech Stack", title: "Our ", em: "tools" }
                    div { class: "stack",
                        div {
                            h3 { class: "stack-title", {t(l, "Built for modern stacks")} }
                            div { class: "stack-meta",
                                for (k, v) in STACK_META {
                                    div { class: "stack-meta-row",
                                        span { class: "stack-meta-k", {t(l, k)} }
                                        span { class: "stack-meta-v", {t(l, v)} }
                                    }
                                }
                            }
                        }
                        div { class: "stack-grid",
                            for tech in TECH_STACK {
                                div { class: "stack-cell",
                                    span { class: "stack-cell-name", "{tech.name}" }
                                    span { class: "stack-cell-cat", {t(l, tech.cat)} }
                                }
                            }
                        }
                    }
                }
            }

            section { id: "faq", class: "section",
                div { class: "wrap",
                    SecHead { kicker: "Questions", title: "Frequently ", em: "asked" }
                    div { class: "faq",
                        for (i, f) in FAQS.iter().enumerate() {
                            div { class: "faq-item",
                                button {
                                    class: "faq-q",
                                    "aria-expanded": "{open_faq() == Some(i)}",
                                    onclick: move |_| {
                                        let next = if open_faq() == Some(i) { None } else { Some(i) };
                                        open_faq.set(next);
                                    },
                                    span { {t(l, f.q)} }
                                    span {
                                        class: if open_faq() == Some(i) { "faq-icon open" } else { "faq-icon" },
                                        "+"
                                    }
                                }
                                if open_faq() == Some(i) {
                                    div { class: "faq-a",
                                        div { class: "faq-a-inner", {t(l, f.a)} }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            section { id: "developers", class: "section alt",
                div { class: "wrap",
                    SecHead { kicker: "The Team", title: "The people ", em: "behind it" }
                    div { class: "team-grid",
                        for d in DEVELOPERS {
                            DeveloperCard { dev: *d }
                        }
                    }
                }
            }

            section { id: "contact", class: "section",
                div { class: "wrap",
                    SecHead { kicker: "Contact", title: "Let us ", em: "talk" }
                    div { class: "contact-card",
                        p { class: "contact-lead", {t(l, "Start a Project →")} }
                        div { class: "contact-links",
                            a { class: "contact-link", href: "mailto:megatrondevs@gmail.com",
                                span { "megatrondevs@gmail.com" }
                                span { class: "contact-link-arrow", "→" }
                            }
                        }
                    }
                }
            }

            footer { class: "colophon",
                div { class: "colophon-top",
                    span { class: "colophon-word", "Mega Devs" }
                }
                div { class: "colophon-bottom",
                    span { class: "colophon-copy", "© 2026 " {t(l, "Mega Devs. All rights reserved.")} }
                }
            }
        }
    }
}

/// The repeated section header: kicker, rule, then a title with an emphasised
/// tail. Factored out because page.tsx repeats this block for all seven
/// sections.
#[component]
fn SecHead(kicker: &'static str, title: &'static str, em: &'static str) -> Element {
    let lang = use_lang();
    let l = lang();
    rsx! {
        div { class: "sec-head",
            div { class: "sec-head-r",
                div { class: "sec-head-top",
                    span { class: "kicker", {t(l, kicker)} }
                    div { class: "rule" }
                }
                h2 { class: "sec-title",
                    {t(l, title)}
                    em { {t(l, em)} }
                }
            }
        }
    }
}

#[component]
fn HomeWorkRow(work: HomeWork) -> Element {
    let lang = use_lang();
    let l = lang();
    let external = work.link.starts_with("http");
    let href = safe_url(work.link, "#");
    let status_class = work.status.to_lowercase();

    rsx! {
        a {
            class: "work",
            href: "{href}",
            target: if external { "_blank" } else { "" },
            rel: if external { "noopener noreferrer" } else { "" },
            div {
                div { class: "work-cat", {t(l, work.category)} }
                div { class: "work-title", "{work.title}" }
                div { class: "work-tags",
                    for tag in work.tags { span { class: "work-tag", "{tag}" } }
                }
            }
            span { class: "work-year", "{work.year}" }
            span { class: "work-status {status_class}", {t(l, work.status)} }
        }
    }
}

#[component]
fn DeveloperCard(dev: Developer) -> Element {
    let lang = use_lang();
    let l = lang();
    let github = safe_url(dev.github, "#");
    let telegram = safe_url(dev.telegram, "#");

    rsx! {
        div { class: "dev",
            div { class: "dev-top",
                img { class: "dev-avatar", src: "{dev.image}", alt: "{dev.name}" }
                span { class: "dev-avail" }
            }
            div { class: "dev-name", "{dev.name}" }
            div { class: "dev-role", {t(l, dev.role)} }
            span { class: "dev-tag", {t(l, dev.tag)} }
            div { class: "dev-links",
                a { class: "dev-link", href: "{github}", target: "_blank", rel: "noopener noreferrer", "GitHub" }
                a { class: "dev-link", href: "{telegram}", target: "_blank", rel: "noopener noreferrer", "Telegram" }
            }
        }
    }
}

// ── Works ───────────────────────────────────────────────────────────────────

#[component]
pub fn WorksPage() -> Element {
    let lang = use_lang();
    let l = lang();

    rsx! {
        document::Title { "Works · Mega Devs" }
        div { class: "works-root",
            div { class: "w-bg-glow" }
            // Scroll-linked scaleX comes with the animation pass.
            div { class: "w-scroll-bar" }

            div { class: "w-content",

                section { class: "w-hero",
                    div {
                        div { class: "w-eyebrow", {t(l, "Selected Work")} }
                        h1 { class: "w-headline",
                            {t(l, "Work we're")}
                            br {}
                            em { {t(l, "proud of")} }
                        }
                        p { class: "w-subhead",
                            {t(l, "A selection of projects spanning high-performance web applications, custom Android platforms, and production-grade AI systems — each engineered to a standard we stand behind.")}
                        }
                    }
                    div { class: "w-stats",
                        for st in WORKS_STATS {
                            div { class: "w-stat",
                                div { class: "w-stat-k", "{st.k}" }
                                div { class: "w-stat-v", {t(l, st.v)} }
                            }
                        }
                    }
                }

                div { class: "w-sec-head",
                    div { class: "w-sec-label", {t(l, "The Portfolio")} }
                    div { class: "w-sec-count", "{WORKS.len()} " {t(l, "Projects")} }
                }

                div { class: "w-projects",
                    for (i, w) in WORKS.iter().enumerate() {
                        WorkProject { work: *w, reversed: i % 2 == 1 }
                    }
                }

                div { class: "w-cta",
                    h2 { class: "w-cta-title",
                        {t(l, "Have something")}
                        br {}
                        {t(l, "worth building?")}
                    }
                    p { class: "w-cta-sub",
                        {t(l, "We partner with teams to design and ship software that performs in production.")}
                    }
                    a { class: "w-cta-btn", href: "/#contact", {t(l, "Start a Project →")} }
                }
            }

            footer { class: "w-footer",
                span { class: "w-footer-copy", "© 2026 " {t(l, "Mega Devs. All rights reserved.")} }
                div { class: "w-footer-links",
                    a { class: "w-footer-link", href: "/", {t(l, "Home")} }
                    a { class: "w-footer-link", href: "/history", {t(l, "Our Story")} }
                    a { class: "w-footer-link", href: "/#contact", {t(l, "Contact")} }
                }
            }
        }
    }
}

#[component]
fn WorkProject(work: Work, reversed: bool) -> Element {
    let lang = use_lang();
    let l = lang();
    let is_live = work.status == "Live";
    let href = safe_url(work.link, "#");
    // `--pa` drives the per-project accent. Guarded because it lands in a style
    // attribute, even though these values are authored rather than user input.
    let accent = crate::ui::site::css_color_public(work.accent);
    let class = if reversed { "w-project rev" } else { "w-project" };
    // The original lowercased the status for the modifier class.
    let status_class = work.status.to_lowercase();

    rsx! {
        article { class: "{class}", style: "--pa:{accent}",

            // The animated window visual (WindowVisual) is markup-heavy and
            // purely decorative; it lands with the animation pass. A static
            // screenshot is used whenever the project has one.
            div { class: "w-visual",
                div { class: "w-visual-glow" }
                if let Some(shot) = work.shot {
                    img { class: "w-shot", src: "{shot}", alt: "{work.title}", loading: "lazy" }
                } else {
                    div { class: "w-window",
                        div { class: "w-window-bar",
                            span { class: "w-dot" }
                            span { class: "w-dot" }
                            span { class: "w-dot" }
                            span { class: "w-window-label", "{work.title}" }
                        }
                    }
                }
            }

            div { class: "w-info",
                div { class: "w-info-top",
                    span { class: "w-num", "{work.num}" }
                    span { class: "w-cat", {t(l, work.category)} }
                    span { class: "w-year", "{work.year}" }
                }
                h2 { class: "w-ptitle", "{work.title}" }
                p { class: "w-pdesc", {t(l, work.desc)} }

                div { class: "w-pmetrics",
                    for m in work.metrics {
                        div {
                            div { class: "w-pmetric-k", style: "color:{accent}", "{m.k}" }
                            div { class: "w-pmetric-v", {t(l, m.v)} }
                        }
                    }
                }

                div { class: "w-ptags",
                    for tag in work.tags { span { class: "w-ptag", "{tag}" } }
                }

                div { class: "w-pfoot",
                    if is_live {
                        a {
                            class: "w-plink",
                            href: "{href}",
                            target: "_blank",
                            rel: "noopener noreferrer",
                            {t(l, "Visit Project")}
                            " "
                            span { class: "arw", "→" }
                        }
                    } else {
                        span { class: "w-plink disabled",
                            {t(l, "Confidential")}
                            " "
                            span { class: "arw", "•" }
                        }
                    }
                    span { class: "w-status {status_class}", {t(l, work.status)} }
                }
            }
        }
    }
}

// ── History ─────────────────────────────────────────────────────────────────

#[component]
pub fn HistoryPage() -> Element {
    let lang = use_lang();
    let l = lang();

    rsx! {
        document::Title { "Our Story · Mega Devs" }
        div { class: "history-root",
            div { class: "h-bg-glow" }
            div { class: "h-grid-overlay" }
            div { class: "h-scroll-bar" }

            // The rail tracked the in-view year via onViewportEnter; the
            // scroll-spy and smooth-scroll handlers land with the animation
            // pass, so these are anchor links for now — which also means they
            // work without JavaScript.
            div { class: "h-rail",
                for e in TIMELINE {
                    a { class: "h-rail-item", href: "#year-{e.year}",
                        span { class: "h-rail-dot" }
                        span { class: "h-rail-label", "{e.year}" }
                    }
                }
            }

            div { class: "h-content",

                section { class: "h-hero",
                    div {
                        div { class: "h-eyebrow", {t(l, "Our Story")} }
                        h1 { class: "h-headline",
                            {t(l, "The Evolution")}
                            br {}
                            {t(l, "of ")}
                            em { "Mega Devs" }
                        }
                        p { class: "h-subhead",
                            {t(l, "From a specialized software studio to a multi-team technology organization — a four-year journey defined by disciplined engineering, strategic growth, and a commitment to building at scale.")}
                        }
                    }
                    div { class: "h-stats",
                        for st in HISTORY_STATS {
                            div { class: "h-stat",
                                div { class: "h-stat-k", "{st.k}" }
                                div { class: "h-stat-v", {t(l, st.v)} }
                            }
                        }
                    }
                }

                div { class: "h-sec-head",
                    div { class: "h-sec-label", {t(l, "Company Timeline")} }
                    h2 { class: "h-sec-title", {t(l, "Five defining milestones.")} }
                }

                div { class: "h-timeline",
                    for e in TIMELINE {
                        // `accent` is a CSS var reference like `var(--accent2)`,
                        // not a colour literal, so it is checked the same way
                        // every other style interpolation is.
                        div {
                            class: "h-titem",
                            id: "year-{e.year}",
                            style: "--card-accent:{crate::ui::site::css_color_public(e.accent)}",
                            div { class: "h-titem-left",
                                div {
                                    class: "h-titem-year",
                                    style: "color:{crate::ui::site::css_color_public(e.accent)}",
                                    "{e.year}"
                                }
                                div { class: "h-titem-tag", {t(l, e.tag)} }
                            }
                            div { class: "h-titem-card",
                                span { class: "h-ghost-year", "{e.year}" }
                                h3 { class: "h-ttitle", {t(l, e.title)} }
                                p { class: "h-tbody", {t(l, e.body)} }
                                span { class: "h-tchip", {t(l, e.stat)} }
                            }
                        }
                    }
                }

                div { class: "h-cta",
                    h2 { class: "h-cta-title", {t(l, "Build with us.")} }
                    p { class: "h-cta-sub", {t(l, "We partner with teams to design and ship software that performs in production.")} }
                    a { class: "h-cta-btn", href: "/#contact", {t(l, "Start a Project →")} }
                }
            }

            footer { class: "h-footer",
                span { class: "h-footer-copy", "© 2026 " {t(l, "Mega Devs. All rights reserved.")} }
                div { class: "h-footer-links",
                    a { class: "h-footer-link", href: "/", {t(l, "Home")} }
                    a { class: "h-footer-link", href: "/works", {t(l, "Works")} }
                    a { class: "h-footer-link", href: "/#contact", {t(l, "Contact")} }
                }
            }
        }
    }
}

// ── Palestine ───────────────────────────────────────────────────────────────

#[component]
pub fn PalestinePage() -> Element {
    let lang = use_lang();
    let l = lang();

    rsx! {
        document::Title { "Palestine · Mega Devs" }
        div { class: "pal-root",
            div { class: "pal-lines" }
            div { class: "pal-glow" }
            div { class: "pal-vignette" }
            div { class: "pal-scroll-bar" }

            // Marquee: the original duplicated the strap twice so the CSS
            // track can loop seamlessly. Both copies are emitted here too.
            div { class: "pal-strap",
                div { class: "pal-strap-track",
                    for _ in 0..2 {
                        span { class: "pal-strap-item",
                            {t(l, "Free Palestine")} span { " " }
                            {t(l, "Stand for Humanity")} span { " " }
                            {t(l, "Justice · Dignity · Hope")} span { " " }
                            {t(l, "Technology in Service of People")} span { " " }
                            {t(l, "We Will Not Look Away")}
                        }
                    }
                }
            }

            div { class: "pal-content",

                section { class: "pal-hero",
                    div { class: "pal-hero-top",
                        div { class: "pal-hero-issue",
                            span { class: "pal-kicker", {t(l, "Free Palestine")} }
                            span { class: "pal-meta", {t(l, "In Solidarity")} }
                            span { class: "pal-meta", {t(l, "Cairo · Egypt")} }
                        }
                        span { class: "pal-meta", {t(l, "Est. Always")} }
                    }

                    div { class: "pal-hero-grid",
                        div {
                            h1 { class: "pal-headline",
                                span { {t(l, "Resilience")} }
                                span { class: "accent", "&" }
                                span { class: "outline", {t(l, "Solidarity")} }
                            }
                            p { class: "pal-manifesto",
                                {t(l, "We stand with the people of Palestine. Beyond the code we write, we believe technology should serve ")}
                                strong { {t(l, "humanity")} }
                                {t(l, " — that every voice deserves to be heard, every story remembered, and every future built on justice and peace.")}
                            }
                        }

                        // Flag. The stripe reveal and the periodic sweep are
                        // framer-motion animations; the structure and colours
                        // are static so the flag renders correctly without them.
                        div { class: "pal-flag-wrap",
                            div { class: "pal-flag",
                                div { class: "pal-flag-stripes",
                                    span { style: "background:#000" }
                                    span { style: "background:#fff" }
                                    span { style: "background:#007A3D" }
                                }
                                div {
                                    style: "position:absolute;inset:0;width:40%;background:#CE1126;clip-path:polygon(0 0, 100% 50%, 0 100%);transform-origin:left",
                                }
                                div { class: "pal-shine" }
                                div { class: "pal-sweep" }
                                div { class: "pal-flag-caption",
                                    span { {t(l, "State of Palestine")} }
                                    span { "فلسطين" }
                                }
                            }
                        }
                    }
                }

                div { class: "pal-sec-head",
                    div { class: "pal-sec-head-top",
                        span { class: "pal-sec-index", "01" }
                        span { class: "pal-sec-title", {t(l, "What We Stand For")} }
                    }
                }

                div { class: "pal-values",
                    for v in PALESTINE_VALUES {
                        article {
                            class: "pal-card",
                            style: "--accent:{crate::ui::site::css_color_public(v.color)}",
                            div { class: "pal-card-bar" }
                            span { class: "pal-card-idx", "{v.index}" }
                            h2 { class: "pal-card-title", {t(l, v.title)} }
                            p { class: "pal-card-body", {t(l, v.body)} }
                        }
                    }
                }

                div { class: "pal-cta",
                    h2 { class: "pal-cta-title", {t(l, "Stand with Palestine")} }
                    p { class: "pal-cta-sub", {t(l, "Justice · Dignity · Hope")} }
                    span { class: "pal-cta-flagline" }
                    span { class: "pal-hashtag", "#FreePalestine" }
                }
            }

            footer { class: "pal-colophon",
                div { class: "pal-colophon-top",
                    span { class: "pal-colophon-word", "Mega Devs" }
                }
                div { class: "pal-colophon-bottom",
                    span { class: "pal-colophon-copy", "© 2026 " {t(l, "Mega Devs. All rights reserved.")} }
                }
            }
        }
    }
}

// The shared nav now lives in `ui::navbar`, a full port of Navbar.tsx
// including the command palette and the visibility rules.
