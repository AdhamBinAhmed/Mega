//! The "pro design" profile layout — port of `app/components/ProProfile.tsx`
//! and `app/components/pro/{Aurora,Nav,Hero,LinkCard,TiltCard}.tsx`.
//!
//! Reached when a profile has `proDesign: true`, where it fully takes over the
//! page (`app/[subdomain]/page.tsx:26-28`).
//!
//! These components lean on Tailwind utilities plus the CSS custom properties
//! defined in `pro-design.css` (`--border`, `--panel`, `--violet`, `--cyan`, …).
//! Both are available: `pro-design.css` is served as-is, and the Tailwind
//! utilities are generated from these Rust sources by `build-tailwind.mjs`
//! using the project's existing Tailwind 4.2.4.
//!
//! `react-icons` has no Rust equivalent, so the eight icons used here are
//! inlined as SVG. They are our own literals — no user data reaches them.
//!
//! Deferred to the animation pass (all framer-motion, no Rust equivalent): the
//! Aurora pointer parallax and `--mx`/`--my` torch tracking, the TiltCard
//! rotate/lift springs, and the staggered card reveals. The DOM and classes
//! those effects attach to are emitted, so the CSS-only parts already work.

use crate::ui::lang::{t, use_lang};
use dioxus::prelude::*;
use mega_core::pro::{build_identity, build_links, Identity, LinkNode};
use mega_core::profile::Profile;
use mega_core::sanitize::safe_url;

#[component]
pub fn ProProfile(profile: Profile) -> Element {
    let identity = build_identity(&profile);
    let links = build_links(&profile);
    let github = profile.github.trim().to_string();

    rsx! {
        // `pro-root` + data-theme="dark" from ProProfile.tsx:23. The original
        // also added `pro-active` to <html> to hide the global navbar; that is
        // a client-side effect and lands with the animation pass.
        div { class: "pro-root", "data-theme": "dark",
            main { class: "relative min-h-screen",
                Aurora {}
                ProNav { identity: identity.clone(), github }
                ProHero { identity: identity.clone(), photo: profile.safe_photo_url() }

                section { class: "relative mx-auto max-w-5xl px-4 sm:px-6 pb-24",
                    div { class: "mb-10 flex items-end justify-between gap-6",
                        div {
                            p { class: "font-mono text-xs tracking-[0.35em] uppercase text-[var(--violet)]",
                                "/ connect"
                            }
                            h2 { class: "mt-3 text-3xl sm:text-4xl font-display font-bold tracking-tight text-[var(--text)]",
                                "Find me around"
                                br { class: "hidden sm:block" }
                                " the web."
                            }
                        }
                        p { class: "hidden sm:block max-w-xs text-sm text-[var(--muted)] text-right",
                            "Building things at "
                            span { class: "text-[var(--cyan)]", "Mega Devs" }
                            ". Always open to a good project or a chat."
                        }
                    }

                    if links.is_empty() {
                        p { class: "text-sm text-[var(--muted)]", "No links yet." }
                    } else {
                        div { class: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5",
                            for (i, node) in links.iter().enumerate() {
                                LinkCard { node: node.clone(), featured: i == 0 }
                            }
                        }
                    }
                }
            }
        }
    }
}

/// Ambient background. All six layers are CSS-driven; only the pointer
/// parallax on the three blobs needs JS.
#[component]
fn Aurora() -> Element {
    rsx! {
        div { class: "ambient",
            div { class: "aurora",
                div { class: "aurora-blob blob-a" }
                div { class: "aurora-blob blob-b" }
                div { class: "aurora-blob blob-c" }
            }
            div { class: "starfield" }
            div { class: "torch" }
            div { class: "spotlight" }
            div { class: "vignette" }
        }
        div { class: "grain" }
    }
}

/// Up to two initials, uppercased; "•" when the name yields none.
/// Port of `initials()` in pro/Nav.tsx:9-18.
fn initials(name: &str) -> String {
    let out: String = name
        .split_whitespace()
        .take(2)
        .filter_map(|w| w.chars().next())
        .map(|c| c.to_uppercase().to_string())
        .collect();
    if out.is_empty() {
        "•".to_string()
    } else {
        out
    }
}

#[component]
fn ProNav(identity: Identity, github: String) -> Element {
    let has_github = !github.is_empty();
    let href = safe_url(&github, "#");

    rsx! {
        nav { class: "fixed top-4 inset-x-0 z-50 flex justify-center px-4",
            div { class: "flex items-center gap-4 sm:gap-6 h-12 pl-3 pr-4 rounded-full border border-[var(--border)] bg-[var(--bg-2)]/60 backdrop-blur-xl shadow-[0_10px_40px_-12px_rgba(0,0,0,0.7)]",
                a { class: "flex items-center gap-2 group", href: "#",
                    span { class: "grid place-items-center w-8 h-8 rounded-full text-xs font-display font-bold bg-gradient-to-br from-[var(--violet)] to-[var(--cyan)] text-[#0a0714]",
                        "{initials(&identity.name)}"
                    }
                    span { class: "hidden sm:block text-sm text-[var(--muted)] group-hover:text-[var(--text)] transition-colors",
                        "{identity.name}"
                    }
                }
                if has_github {
                    span { class: "w-px h-5 bg-[var(--border)]" }
                    a {
                        class: "grid place-items-center w-9 h-9 rounded-full text-[var(--muted)] hover:text-[var(--text)] hover:bg-white/5 transition-colors",
                        href: "{href}",
                        target: "_blank",
                        rel: "noopener noreferrer",
                        "aria-label": "GitHub",
                        Icon { name: "github" }
                    }
                }
            }
        }
    }
}

#[component]
fn ProHero(identity: Identity, photo: String) -> Element {
    let lang = use_lang();
    let l = lang();
    let has_photo = !photo.is_empty();

    rsx! {
        section { class: "relative mx-auto max-w-5xl px-4 sm:px-6 pt-32 pb-24",
            div { class: "flex flex-col items-center text-center",
                if has_photo {
                    img {
                        class: "w-28 h-28 rounded-full object-cover border border-[var(--border)] shadow-[0_18px_60px_-18px_rgba(0,0,0,0.8)]",
                        src: "{photo}",
                        alt: "{identity.name}",
                        referrerpolicy: "no-referrer",
                    }
                } else {
                    div { class: "grid place-items-center w-28 h-28 rounded-full border border-[var(--border)] bg-gradient-to-br from-[var(--violet)] to-[var(--cyan)] text-2xl font-display font-bold text-[#0a0714]",
                        "{initials(&identity.name)}"
                    }
                }

                h1 { class: "mt-8 text-4xl sm:text-6xl font-display font-bold tracking-tight text-[var(--text)] text-gradient",
                    "{identity.name}"
                }

                if !identity.role.is_empty() {
                    p { class: "mt-4 text-base sm:text-lg text-[var(--muted)] max-w-xl",
                        "{identity.role}"
                    }
                }

                div { class: "mt-8 flex items-center gap-2 text-xs font-mono uppercase tracking-[0.3em] text-[var(--dim)]",
                    span { class: "w-2 h-2 rounded-full bg-emerald-400 animate-pulse" }
                    {t(l, "available for work")}
                }
            }
        }
    }
}

#[component]
fn LinkCard(node: LinkNode, featured: bool) -> Element {
    let href = safe_url(&node.href, "#");
    let external = href.starts_with("http");
    // `node.accent` is a CSS custom-property NAME chosen from a fixed set in
    // mega_core::pro, never a stored value, so interpolating it is safe.
    let accent = format!("var({})", node.accent);
    let min_h = if featured { "min-h-[220px]" } else { "min-h-[150px]" };
    let icon = icon_for(&node.key);

    rsx! {
        a {
            class: "block h-full scene",
            href: "{href}",
            target: if external { "_blank" } else { "" },
            rel: "noopener noreferrer",

            div { class: "h-full",
                // TiltCard's wrapper: the rotate/lift springs are JS, the
                // border, blur and hover colour change are CSS.
                div { class: "group/tilt relative h-full rounded-3xl border border-[var(--border)] bg-[var(--panel)] backdrop-blur-xl overflow-hidden transition-colors duration-300 hover:border-[var(--border-strong)] {min_h}",

                    // Accent wash, revealed on hover.
                    div {
                        class: "absolute inset-0 opacity-0 group-hover/tilt:opacity-100 transition-opacity duration-500",
                        style: "background:radial-gradient(120% 120% at 100% 0%, {accent}22, transparent 60%)",
                    }

                    div { class: "relative h-full p-6 sm:p-7 flex flex-col",
                        div { class: "flex items-start justify-between",
                            span {
                                class: "grid place-items-center w-12 h-12 rounded-2xl border border-[var(--border)] bg-white/5 text-xl transition-transform duration-300 group-hover/tilt:scale-110",
                                style: "color:{accent};box-shadow:0 8px 30px -10px {accent}",
                                Icon { name: icon }
                            }
                            span { class: "text-[var(--dim)] group-hover/tilt:text-[var(--text)] transition-colors text-lg",
                                Icon { name: "arrow-up-right" }
                            }
                        }

                        div { class: "mt-auto pt-6",
                            h3 { class: "text-xl font-semibold text-[var(--text)]", "{node.label}" }
                            p { class: "text-sm text-[var(--muted)] mt-1", "{node.detail}" }
                        }
                    }
                }
            }
        }
    }
}

/// Map a link key to its icon. Custom links all share the generic link glyph,
/// matching `FaLink` in the original.
fn icon_for(key: &str) -> &'static str {
    match key {
        "github" => "github",
        "whatsapp" => "whatsapp",
        "instagram" => "instagram",
        "telegram" => "telegram",
        "facebook" => "facebook",
        "gmail" => "envelope",
        "phone" => "phone",
        _ => "link",
    }
}

/// Inline SVG replacements for the `react-icons` glyphs. Paths are literals;
/// no user data is interpolated.
#[component]
fn Icon(name: &'static str) -> Element {
    let path = match name {
        "github" => "M12 .5A11.5 11.5 0 0 0 .5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.54-3.88-1.54-.53-1.34-1.3-1.7-1.3-1.7-1.06-.72.08-.71.08-.71 1.17.08 1.79 1.2 1.79 1.2 1.04 1.79 2.73 1.27 3.4.97.1-.76.4-1.27.73-1.56-2.56-.29-5.25-1.28-5.25-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.12 3.05.74.81 1.19 1.84 1.19 3.1 0 4.43-2.7 5.4-5.27 5.69.42.36.79 1.08.79 2.17v3.22c0 .31.2.67.8.56A11.5 11.5 0 0 0 23.5 12A11.5 11.5 0 0 0 12 .5z",
        "whatsapp" => "M17.5 14.4c-.3-.2-1.8-.9-2-1-.3-.1-.5-.1-.7.1l-.6.8c-.1.2-.3.2-.5.1a7.8 7.8 0 0 1-3.6-3.6c-.1-.2 0-.4.1-.5l.8-.6c.2-.2.2-.4.1-.7l-1-2c-.1-.3-.4-.4-.7-.3-.9.3-1.7 1-1.8 2a9 9 0 0 0 7.8 7.8c1-.1 1.7-.9 2-1.8.1-.3 0-.6-.3-.7zM12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2z",
        "instagram" => "M12 2c2.7 0 3 0 4.1.1 1 0 1.7.2 2.3.4a4.6 4.6 0 0 1 1.7 1.1 4.6 4.6 0 0 1 1.1 1.7c.2.6.4 1.3.4 2.3.1 1.1.1 1.4.1 4.1s0 3-.1 4.1c0 1-.2 1.7-.4 2.3a4.9 4.9 0 0 1-2.8 2.8c-.6.2-1.3.4-2.3.4-1.1.1-1.4.1-4.1.1s-3 0-4.1-.1c-1 0-1.7-.2-2.3-.4a4.9 4.9 0 0 1-2.8-2.8c-.2-.6-.4-1.3-.4-2.3C2 15 2 14.7 2 12s0-3 .1-4.1c0-1 .2-1.7.4-2.3A4.9 4.9 0 0 1 5.3 2.8c.6-.2 1.3-.4 2.3-.4C8.7 2 9 2 12 2zm0 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 1.8a3.2 3.2 0 1 1 0 6.4 3.2 3.2 0 0 1 0-6.4zM18.4 6a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z",
        "telegram" => "M21.9 4.3 18.8 19c-.2 1-.9 1.3-1.7.8l-4.7-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.3-5 9-8.1c.4-.3-.1-.5-.6-.2L6.6 12.4 2.8 11.2c-.9-.3-.9-.9.2-1.3L20.4 3c.7-.3 1.4.2 1.5 1.3z",
        "facebook" => "M14 9h3V5.5h-3c-2.2 0-4 1.8-4 4V12H7.5v3.5H10V22h3.5v-6.5H17l.5-3.5H13.5V9.8c0-.4.3-.8.5-.8z",
        "envelope" => "M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zm18 2-10 7L2 6",
        "phone" => "M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.5.6.6 0 1.1.5 1.1 1.1V20c0 .6-.5 1.1-1.1 1.1A17.9 17.9 0 0 1 2.9 3.1C2.9 2.5 3.4 2 4 2h3.3c.6 0 1.1.5 1.1 1.1 0 1.2.2 2.4.6 3.5.1.4 0 .8-.2 1l-2.2 2.2z",
        "link" => "M10 13a5 5 0 0 0 7.1 0l3-3a5 5 0 0 0-7.1-7.1l-1.7 1.7M14 11a5 5 0 0 0-7.1 0l-3 3a5 5 0 0 0 7.1 7.1l1.7-1.7",
        // arrow-up-right
        _ => "M7 17 17 7M9 7h8v8",
    };
    // `envelope` and `link` are stroked outlines; the brand glyphs are filled.
    let stroked = matches!(name, "envelope" | "link" | "arrow-up-right");

    rsx! {
        svg {
            width: "20",
            height: "20",
            view_box: "0 0 24 24",
            fill: if stroked { "none" } else { "currentColor" },
            stroke: if stroked { "currentColor" } else { "none" },
            "stroke-width": "2",
            "stroke-linecap": "round",
            "stroke-linejoin": "round",
            "aria-hidden": "true",
            path { d: "{path}" }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Port of initials() in pro/Nav.tsx: at most two, uppercased, "•" when
    /// nothing usable remains.
    #[test]
    fn initials_match_the_original() {
        assert_eq!(initials("Adham Ahmad"), "AA");
        assert_eq!(initials("adham"), "A");
        assert_eq!(initials("A B C D"), "AB");
        assert_eq!(initials("  spaced   out  "), "SO");
        assert_eq!(initials(""), "•");
        assert_eq!(initials("   "), "•");
    }

    #[test]
    fn initials_handle_non_ascii_names() {
        assert_eq!(initials("أدهم أحمد"), "أأ");
        assert_eq!(initials("ñoño"), "Ñ");
    }

    #[test]
    fn every_link_key_maps_to_an_icon() {
        for key in ["github", "whatsapp", "instagram", "telegram", "facebook", "gmail", "phone"] {
            assert_ne!(icon_for(key), "link", "{key} should have its own glyph");
        }
        // Custom links fall back to the generic glyph, as FaLink did.
        assert_eq!(icon_for("custom-abc"), "link");
        assert_eq!(icon_for("unknown"), "link");
    }
}
