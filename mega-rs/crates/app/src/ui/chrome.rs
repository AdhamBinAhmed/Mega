//! Site chrome — ports of `LoadingScreen.tsx`, `MouseTracker.tsx`,
//! `DevMegaAd.tsx` and `MagneticButton.tsx`.
//!
//! The framer-motion behaviour these relied on now lives in
//! `assets/js/mega-effects.js`: the loader's progress curve, the cursor spring,
//! the magnetic pull and the reveal-on-scroll trigger. These components emit
//! the same markup and class names and let CSS plus that module animate it, so
//! no animation library is pulled into the Rust side.
//!
//! The effects module writes CSS custom properties (`--load-progress`,
//! `--cursor-x/y`, `--cursor-tx/ty`, `--scroll-progress`) and toggles classes
//! (`loaded`, `cursor-visible`, `in-view`), which is the whole contract between
//! the two halves.

use crate::ui::lang::{t, use_lang};
use dioxus::prelude::*;

/// Full-screen loader — port of `LoadingScreen.tsx`.
///
/// The original held a React `isLoading` flag and unmounted on `window.load`
/// plus a 1200ms tail. Here the element is always rendered and
/// `html.loaded` (set by the effects module) hides it via CSS, which avoids a
/// hydration flash: the server-rendered markup and the first client render
/// agree, where a mounted/unmounted flag would not.
#[component]
pub fn LoadingScreen() -> Element {
    // "MEGA", one span per letter, each with its stagger index for CSS to pick
    // up — the original delayed each letter by i * 0.1s + 0.2s.
    rsx! {
        div { class: "mega-loader", "aria-hidden": "true",
            div { class: "mega-loader-word",
                for (i, letter) in "MEGA".chars().enumerate() {
                    span {
                        class: "mega-loader-letter",
                        style: "animation-delay:{0.2 + i as f64 * 0.1}s",
                        "{letter}"
                    }
                }
            }
            div { class: "mega-loader-track",
                div { class: "mega-loader-bar" }
            }
        }
    }
}

/// Custom cursor — port of `MouseTracker.tsx`.
///
/// Two layers: a dot at the pointer and a ring that trails it. The effects
/// module publishes both positions as CSS vars and skips installing itself
/// entirely on coarse pointers, so on touch devices these elements simply never
/// become visible.
#[component]
pub fn MouseTracker() -> Element {
    rsx! {
        div { class: "mega-cursor-dot", "aria-hidden": "true" }
        div { class: "mega-cursor-ring", "aria-hidden": "true" }
    }
}

/// The eight DevMega tools, in the original's order.
const TOOLS: &[&str] = &[
    "DevLens",
    "StackTrace",
    "DevProof",
    "RegexLab",
    "APIForge",
    "EnvVault",
    "Color Picker",
    "Base64 Codec",
];

const DEVMEGA_HREF: &str = "https://dev.megadevs.site";

/// Promo panel — port of `DevMegaAd.tsx`. Rendered inside the home page, where
/// the original placed it between the stats and the services section.
#[component]
pub fn DevMegaAd() -> Element {
    let lang = use_lang();
    let l = lang();

    rsx! {
        section {
            id: "tools",
            class: "devmega-ad",
            "aria-label": "{t(l, \"DevMega developer tools\")}",

            div { class: "wrap",
                a {
                    class: "devmega-card",
                    href: "{DEVMEGA_HREF}",
                    target: "_blank",
                    rel: "noopener noreferrer",
                    // Reveal-on-scroll, replacing whileInView.
                    "data-reveal": "true",

                    div { class: "devmega-copy",
                        div { class: "devmega-kicker-row",
                            span { class: "devmega-kicker", {t(l, "Now Live")} }
                            span { class: "devmega-pill", {t(l, "Free Forever")} }
                        }
                        h2 { class: "devmega-title",
                            {t(l, "DevMega — ")}
                            em { {t(l, "8 free tools")} }
                            {t(l, " for developers")}
                        }
                        p { class: "devmega-dek",
                            {t(l, "A privacy-first toolkit that stays in your browser: repo analysis, error debugging, a real regex IDE, API workspace, and more. Fast, local, and completely free.")}
                        }
                        ul { class: "devmega-tools",
                            for name in TOOLS {
                                li { class: "devmega-tool", "{name}" }
                            }
                        }
                        span { class: "devmega-cta", {t(l, "Launch the toolkit →")} }
                    }

                    aside { class: "devmega-stats", "aria-hidden": "true",
                        for (number, label) in [("8", "Tools"), ("0ms", "Client latency"), ("100%", "Private")] {
                            div { class: "devmega-stat",
                                span { class: "devmega-stat-n", "{number}" }
                                span { class: "devmega-stat-l", {t(l, label)} }
                            }
                        }
                    }
                }
            }
        }
    }
}

/// Pointer-following button — port of `MagneticButton.tsx`.
///
/// `data-magnetic` is what the effects module hooks; the original's
/// framer-motion spring is replaced by a transform written on pointermove.
#[component]
pub fn MagneticButton(
    href: String,
    label: String,
    #[props(default = String::new())] class: String,
) -> Element {
    let safe = mega_core::sanitize::safe_url(&href, "#");
    let external = safe.starts_with("http");

    rsx! {
        span { class: "inline-block",
            a {
                class: "magnetic font-bold transition-all duration-300 inline-flex items-center justify-center gap-2 {class}",
                href: "{safe}",
                target: if external { "_blank" } else { "" },
                rel: if external { "noopener noreferrer" } else { "" },
                "data-magnetic": "true",
                "{label}"
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tool_list_matches_the_original() {
        assert_eq!(TOOLS.len(), 8, "the promo claims 8 tools");
        assert_eq!(TOOLS[0], "DevLens");
        assert_eq!(TOOLS[7], "Base64 Codec");
    }

    /// The promo headline says "8 free tools", so the list length and the copy
    /// must not drift apart.
    #[test]
    fn tool_count_matches_the_advertised_number() {
        assert_eq!(TOOLS.len().to_string(), "8");
    }

    #[test]
    fn devmega_href_is_absolute_https() {
        assert!(DEVMEGA_HREF.starts_with("https://"));
    }
}
