//! Profile card themes — port of the `THEMES` map in
//! `app/components/PremiumProfileCard.tsx`.
//!
//! Each theme supplies two accent colours and an `r,g,b` triple used for glow
//! shadows. They are injected as the CSS custom properties `--theme-a`,
//! `--theme-b` and `--theme-glow`, exactly as the original did, so the extracted
//! `profile-card.css` works unchanged.

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Theme {
    pub name: &'static str,
    /// Primary accent.
    pub a: &'static str,
    /// Secondary accent.
    pub b: &'static str,
    /// `r,g,b` for `rgba(var(--theme-glow), …)`.
    pub glow: &'static str,
}

pub static THEMES: &[Theme] = &[
    Theme { name: "blue", a: "#3b82f6", b: "#818cf8", glow: "59,130,246" },
    Theme { name: "purple", a: "#a855f7", b: "#ec4899", glow: "168,85,247" },
    Theme { name: "emerald", a: "#10b981", b: "#06b6d4", glow: "16,185,129" },
    Theme { name: "rose", a: "#f43f5e", b: "#fb923c", glow: "244,63,94" },
    Theme { name: "amber", a: "#f59e0b", b: "#ef4444", glow: "245,158,11" },
    Theme { name: "slate", a: "#94a3b8", b: "#cbd5e1", glow: "148,163,184" },
    Theme { name: "neon", a: "#00ff88", b: "#00ccff", glow: "0,255,136" },
    Theme { name: "crimson", a: "#dc143c", b: "#ff6b6b", glow: "220,20,60" },
    Theme { name: "gold", a: "#ffd700", b: "#ff8c00", glow: "255,215,0" },
    Theme { name: "ocean", a: "#0ea5e9", b: "#22d3ee", glow: "14,165,233" },
];

/// Look up a stored `themeColor`. An unknown or empty value falls back to the
/// first theme, matching the original's `THEMES[profile.themeColor] ?? THEMES.blue`.
///
/// This lookup is also the security boundary for the theme field: because only
/// a known name can resolve, a hostile `themeColor` can never reach the CSS
/// custom properties — the values interpolated into `style` are always our own
/// literals, never the stored string.
pub fn theme_for(name: &str) -> &'static Theme {
    THEMES
        .iter()
        .find(|t| t.name == name)
        .unwrap_or(&THEMES[0])
}

/// Background overlay divs to render for a stored `backgroundStyle`.
///
/// Faithful port of the conditional block in `app/[subdomain]/page.tsx:37-53`.
/// Three details there are easy to get wrong and are preserved here:
///
///   * `bg-grid` renders TWO overlays — `bg-grid` and `bg-glow`;
///   * `bg-glow` renders only `bg-glow`;
///   * `bg-glass` renders a div classed `bg-glass-orbs` — the stored value and
///     the CSS class differ.
///
/// The value set also differs from `BG_STYLES` in `builderTypes.ts`: the page
/// additionally handles `bg-glow` and `noise`, and accepts `bg-glass` where the
/// builder offers `bg-glass-orbs`. Both spellings are honoured so documents
/// written by either path render.
///
/// Returning fixed literals is also the security boundary: a hostile stored
/// value yields an empty slice rather than reaching a `class` attribute.
pub fn bg_overlay_classes(style: &str) -> &'static [&'static str] {
    match style {
        "bg-grid" => &["bg-grid", "bg-glow"],
        "bg-glow" => &["bg-glow"],
        "noise" => &["noise"],
        "bg-aurora" => &["bg-aurora"],
        "bg-cyber" => &["bg-cyber"],
        "bg-stars" => &["bg-stars"],
        "bg-holo" => &["bg-holo"],
        // Stored as `bg-glass` by the page's own list, `bg-glass-orbs` by the
        // builder's; both map to the same overlay.
        "bg-glass" | "bg-glass-orbs" => &["bg-glass-orbs"],
        "bg-mesh" => &["bg-mesh"],
        "bg-matrix" => &["bg-matrix"],
        "bg-vapor" => &["bg-vapor"],
        "bg-topo" => &["bg-topo"],
        "bg-bokeh" => &["bg-bokeh"],
        "bg-liquid" => &["bg-liquid"],
        "bg-nebula" => &["bg-nebula"],
        "bg-plasma" => &["bg-plasma"],
        "bg-circuit" => &["bg-circuit"],
        // "custom" is handled separately (an inline-styled div using the
        // sanitised background URL), and anything unknown renders nothing.
        _ => &[],
    }
}

/// `profile.backgroundStyle || "bg-grid"` from `page.tsx:31`.
pub fn bg_style_or_default(stored: &str) -> &str {
    if stored.is_empty() {
        "bg-grid"
    } else {
        stored
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn all_ten_themes_are_present() {
        assert_eq!(THEMES.len(), 10);
        for name in ["blue", "purple", "emerald", "rose", "amber", "slate", "neon", "crimson", "gold", "ocean"] {
            assert_eq!(theme_for(name).name, name);
        }
    }

    #[test]
    fn unknown_theme_falls_back_to_blue() {
        assert_eq!(theme_for("").name, "blue");
        assert_eq!(theme_for("not-a-theme").name, "blue");
    }

    /// A hostile themeColor must not reach the style attribute.
    #[test]
    fn hostile_theme_name_cannot_inject_css() {
        let t = theme_for("x;}body{display:none}");
        assert_eq!(t.name, "blue");
        assert_eq!(t.a, "#3b82f6");
    }

    #[test]
    fn theme_values_are_literals_only() {
        for t in THEMES {
            assert!(t.a.starts_with('#'), "{} accent must be hex", t.name);
            assert!(t.b.starts_with('#'), "{} accent2 must be hex", t.name);
            // glow is an r,g,b triple
            assert_eq!(t.glow.split(',').count(), 3, "{} glow must be r,g,b", t.name);
            for part in t.glow.split(',') {
                assert!(part.parse::<u8>().is_ok(), "{} glow component not 0-255", t.name);
            }
        }
    }

    /// page.tsx:37-38 renders bg-grid AND bg-glow for the bg-grid value.
    #[test]
    fn bg_grid_emits_two_overlays() {
        assert_eq!(bg_overlay_classes("bg-grid"), &["bg-grid", "bg-glow"]);
        assert_eq!(bg_overlay_classes("bg-glow"), &["bg-glow"]);
    }

    /// The stored value and the CSS class differ for the glass style.
    #[test]
    fn bg_glass_maps_to_the_orbs_class() {
        assert_eq!(bg_overlay_classes("bg-glass"), &["bg-glass-orbs"]);
        assert_eq!(bg_overlay_classes("bg-glass-orbs"), &["bg-glass-orbs"]);
    }

    #[test]
    fn every_page_level_style_has_an_overlay() {
        for s in [
            "noise", "bg-aurora", "bg-cyber", "bg-stars", "bg-holo", "bg-mesh",
            "bg-matrix", "bg-vapor", "bg-topo", "bg-bokeh", "bg-liquid",
            "bg-nebula", "bg-plasma", "bg-circuit",
        ] {
            assert_eq!(bg_overlay_classes(s), &[s], "{s} overlay mismatch");
        }
    }

    /// "custom" is drawn by an inline-styled div, and "none"/unknown draw
    /// nothing — a hostile value therefore never reaches a class attribute.
    #[test]
    fn custom_none_and_hostile_values_emit_no_overlay() {
        assert!(bg_overlay_classes("custom").is_empty());
        assert!(bg_overlay_classes("none").is_empty());
        assert!(bg_overlay_classes("").is_empty());
        assert!(bg_overlay_classes("bg-grid evil-injected").is_empty());
        assert!(bg_overlay_classes("\" onmouseover=\"alert(1)").is_empty());
    }

    #[test]
    fn missing_background_style_defaults_to_bg_grid() {
        assert_eq!(bg_style_or_default(""), "bg-grid");
        assert_eq!(bg_style_or_default("bg-aurora"), "bg-aurora");
    }
}
