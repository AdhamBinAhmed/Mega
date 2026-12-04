//! The builder's Google Fonts library — port of `app/lib/fonts.ts`.
//!
//! GENERATED from that file's `f(...)` calls (67 families). The editor
//! offers all of them; a public page requests only the families it actually
//! uses, which is what `google_fonts_url` builds.
//!
//! Regenerate rather than hand-editing (scratchpad/gen_fonts_rs.js).

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum FontCategory {
    Sans,
    Serif,
    Display,
    Handwriting,
    Mono,
}

impl FontCategory {
    /// The generic family appended to the CSS stack.
    pub fn generic(self) -> &'static str {
        match self {
            FontCategory::Sans => "sans-serif",
            FontCategory::Serif => "serif",
            FontCategory::Display => "sans-serif",
            FontCategory::Handwriting => "cursive",
            FontCategory::Mono => "monospace",
        }
    }
}

/// Weights requested for multi-weight families. 400 + 700 ship reliably on all
/// of them; single-weight display/script faces omit weights entirely.
pub const WEIGHTS: [u16; 2] = [400, 700];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct FontDef {
    /// Shown in the picker.
    pub label: &'static str,
    /// Google Fonts family name.
    pub family: &'static str,
    pub category: FontCategory,
    pub multi_weight: bool,
}

impl FontDef {
    /// The CSS `font-family` value stored on an element —
    /// `'<family>', <generic>`, matching the `stack` field the original built.
    pub fn stack(&self) -> String {
        format!("'{}', {}", self.family, self.category.generic())
    }
}

pub static FONTS: &[FontDef] = &[
    FontDef { label: "Inter", family: "Inter", category: FontCategory::Sans, multi_weight: true },
    FontDef { label: "Poppins", family: "Poppins", category: FontCategory::Sans, multi_weight: true },
    FontDef { label: "Montserrat", family: "Montserrat", category: FontCategory::Sans, multi_weight: true },
    FontDef { label: "Roboto", family: "Roboto", category: FontCategory::Sans, multi_weight: true },
    FontDef { label: "Open Sans", family: "Open Sans", category: FontCategory::Sans, multi_weight: true },
    FontDef { label: "Lato", family: "Lato", category: FontCategory::Sans, multi_weight: true },
    FontDef { label: "Nunito", family: "Nunito", category: FontCategory::Sans, multi_weight: true },
    FontDef { label: "Raleway", family: "Raleway", category: FontCategory::Sans, multi_weight: true },
    FontDef { label: "Work Sans", family: "Work Sans", category: FontCategory::Sans, multi_weight: true },
    FontDef { label: "Manrope", family: "Manrope", category: FontCategory::Sans, multi_weight: true },
    FontDef { label: "DM Sans", family: "DM Sans", category: FontCategory::Sans, multi_weight: true },
    FontDef { label: "Rubik", family: "Rubik", category: FontCategory::Sans, multi_weight: true },
    FontDef { label: "Mulish", family: "Mulish", category: FontCategory::Sans, multi_weight: true },
    FontDef { label: "Quicksand", family: "Quicksand", category: FontCategory::Sans, multi_weight: true },
    FontDef { label: "Josefin Sans", family: "Josefin Sans", category: FontCategory::Sans, multi_weight: true },
    FontDef { label: "Kanit", family: "Kanit", category: FontCategory::Sans, multi_weight: true },
    FontDef { label: "Barlow", family: "Barlow", category: FontCategory::Sans, multi_weight: true },
    FontDef { label: "Sora", family: "Sora", category: FontCategory::Sans, multi_weight: true },
    FontDef { label: "Space Grotesk", family: "Space Grotesk", category: FontCategory::Sans, multi_weight: true },
    FontDef { label: "Archivo", family: "Archivo", category: FontCategory::Sans, multi_weight: true },
    FontDef { label: "Figtree", family: "Figtree", category: FontCategory::Sans, multi_weight: true },
    FontDef { label: "Plus Jakarta Sans", family: "Plus Jakarta Sans", category: FontCategory::Sans, multi_weight: true },
    FontDef { label: "Playfair Display", family: "Playfair Display", category: FontCategory::Serif, multi_weight: true },
    FontDef { label: "Merriweather", family: "Merriweather", category: FontCategory::Serif, multi_weight: true },
    FontDef { label: "Lora", family: "Lora", category: FontCategory::Serif, multi_weight: true },
    FontDef { label: "PT Serif", family: "PT Serif", category: FontCategory::Serif, multi_weight: true },
    FontDef { label: "Cormorant Garamond", family: "Cormorant Garamond", category: FontCategory::Serif, multi_weight: true },
    FontDef { label: "EB Garamond", family: "EB Garamond", category: FontCategory::Serif, multi_weight: true },
    FontDef { label: "Libre Baskerville", family: "Libre Baskerville", category: FontCategory::Serif, multi_weight: true },
    FontDef { label: "Bitter", family: "Bitter", category: FontCategory::Serif, multi_weight: true },
    FontDef { label: "Crimson Text", family: "Crimson Text", category: FontCategory::Serif, multi_weight: true },
    FontDef { label: "Zilla Slab", family: "Zilla Slab", category: FontCategory::Serif, multi_weight: true },
    FontDef { label: "Noto Serif", family: "Noto Serif", category: FontCategory::Serif, multi_weight: true },
    FontDef { label: "DM Serif Display", family: "DM Serif Display", category: FontCategory::Serif, multi_weight: false },
    FontDef { label: "Bebas Neue", family: "Bebas Neue", category: FontCategory::Display, multi_weight: false },
    FontDef { label: "Anton", family: "Anton", category: FontCategory::Display, multi_weight: false },
    FontDef { label: "Oswald", family: "Oswald", category: FontCategory::Display, multi_weight: true },
    FontDef { label: "Righteous", family: "Righteous", category: FontCategory::Display, multi_weight: false },
    FontDef { label: "Archivo Black", family: "Archivo Black", category: FontCategory::Display, multi_weight: false },
    FontDef { label: "Alfa Slab One", family: "Alfa Slab One", category: FontCategory::Display, multi_weight: false },
    FontDef { label: "Fjalla One", family: "Fjalla One", category: FontCategory::Display, multi_weight: false },
    FontDef { label: "Titan One", family: "Titan One", category: FontCategory::Display, multi_weight: false },
    FontDef { label: "Passion One", family: "Passion One", category: FontCategory::Display, multi_weight: true },
    FontDef { label: "Bungee", family: "Bungee", category: FontCategory::Display, multi_weight: false },
    FontDef { label: "Monoton", family: "Monoton", category: FontCategory::Display, multi_weight: false },
    FontDef { label: "Abril Fatface", family: "Abril Fatface", category: FontCategory::Display, multi_weight: false },
    FontDef { label: "Staatliches", family: "Staatliches", category: FontCategory::Display, multi_weight: false },
    FontDef { label: "Teko", family: "Teko", category: FontCategory::Display, multi_weight: true },
    FontDef { label: "Pacifico", family: "Pacifico", category: FontCategory::Handwriting, multi_weight: false },
    FontDef { label: "Dancing Script", family: "Dancing Script", category: FontCategory::Handwriting, multi_weight: true },
    FontDef { label: "Caveat", family: "Caveat", category: FontCategory::Handwriting, multi_weight: true },
    FontDef { label: "Lobster", family: "Lobster", category: FontCategory::Handwriting, multi_weight: false },
    FontDef { label: "Great Vibes", family: "Great Vibes", category: FontCategory::Handwriting, multi_weight: false },
    FontDef { label: "Satisfy", family: "Satisfy", category: FontCategory::Handwriting, multi_weight: false },
    FontDef { label: "Sacramento", family: "Sacramento", category: FontCategory::Handwriting, multi_weight: false },
    FontDef { label: "Shadows Into Light", family: "Shadows Into Light", category: FontCategory::Handwriting, multi_weight: false },
    FontDef { label: "Permanent Marker", family: "Permanent Marker", category: FontCategory::Handwriting, multi_weight: false },
    FontDef { label: "Kaushan Script", family: "Kaushan Script", category: FontCategory::Handwriting, multi_weight: false },
    FontDef { label: "Cookie", family: "Cookie", category: FontCategory::Handwriting, multi_weight: false },
    FontDef { label: "Courgette", family: "Courgette", category: FontCategory::Handwriting, multi_weight: false },
    FontDef { label: "Roboto Mono", family: "Roboto Mono", category: FontCategory::Mono, multi_weight: true },
    FontDef { label: "JetBrains Mono", family: "JetBrains Mono", category: FontCategory::Mono, multi_weight: true },
    FontDef { label: "Space Mono", family: "Space Mono", category: FontCategory::Mono, multi_weight: true },
    FontDef { label: "Fira Code", family: "Fira Code", category: FontCategory::Mono, multi_weight: true },
    FontDef { label: "IBM Plex Mono", family: "IBM Plex Mono", category: FontCategory::Mono, multi_weight: true },
    FontDef { label: "Source Code Pro", family: "Source Code Pro", category: FontCategory::Mono, multi_weight: true },
    FontDef { label: "Inconsolata", family: "Inconsolata", category: FontCategory::Mono, multi_weight: true },
];

/// Look up a font by the CSS stack stored on an element.
pub fn by_stack(stack: &str) -> Option<&'static FontDef> {
    FONTS.iter().find(|d| d.stack() == stack)
}

/// Build the Google Fonts stylesheet URL for the stacks a page uses.
///
/// Port of `googleFontsUrl`: de-duplicates, drops stacks that match no known
/// family, and returns "" when nothing is left — so an element carrying a
/// hand-edited or hostile `fontFamily` contributes nothing to the URL rather
/// than being interpolated into it.
pub fn google_fonts_url(stacks: &[String]) -> String {
    let mut seen: Vec<&'static FontDef> = Vec::new();
    for s in stacks {
        if let Some(def) = by_stack(s) {
            if !seen.iter().any(|d| d.family == def.family) {
                seen.push(def);
            }
        }
    }
    if seen.is_empty() {
        return String::new();
    }

    let params: Vec<String> = seen
        .iter()
        .map(|d| {
            let name = d.family.replace(' ', "+");
            if d.multi_weight {
                let w: Vec<String> = WEIGHTS.iter().map(|n| n.to_string()).collect();
                format!("family={name}:wght@{}", w.join(";"))
            } else {
                format!("family={name}")
            }
        })
        .collect();

    format!(
        "https://fonts.googleapis.com/css2?{}&display=swap",
        params.join("&")
    )
}

/// Every family, used by the editor.
pub fn all_fonts_url() -> String {
    let stacks: Vec<String> = FONTS.iter().map(|d| d.stack()).collect();
    google_fonts_url(&stacks)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn font_count_matches_the_source() {
        assert_eq!(FONTS.len(), 67);
    }

    #[test]
    fn stack_format_matches_the_original() {
        let inter = FONTS.iter().find(|d| d.family == "Inter").unwrap();
        assert_eq!(inter.stack(), "'Inter', sans-serif");
        assert_eq!(inter.category, FontCategory::Sans);
    }

    #[test]
    fn generic_families_match_the_original_map() {
        assert_eq!(FontCategory::Sans.generic(), "sans-serif");
        assert_eq!(FontCategory::Serif.generic(), "serif");
        // Display deliberately falls back to sans-serif, not a display generic.
        assert_eq!(FontCategory::Display.generic(), "sans-serif");
        assert_eq!(FontCategory::Handwriting.generic(), "cursive");
        assert_eq!(FontCategory::Mono.generic(), "monospace");
    }

    #[test]
    fn lookup_by_stack_round_trips_for_every_font() {
        for d in FONTS {
            let found = by_stack(&d.stack()).expect("every stack must resolve");
            assert_eq!(found.family, d.family);
        }
    }

    #[test]
    fn url_requests_weights_for_multi_weight_families() {
        let inter = FONTS.iter().find(|d| d.family == "Inter").unwrap();
        let url = google_fonts_url(&[inter.stack()]);
        assert_eq!(
            url,
            "https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap"
        );
    }

    #[test]
    fn spaces_in_family_names_become_plus() {
        let open = FONTS.iter().find(|d| d.family == "Open Sans").unwrap();
        assert!(google_fonts_url(&[open.stack()]).contains("family=Open+Sans"));
    }

    #[test]
    fn duplicate_stacks_are_requested_once() {
        let inter = FONTS.iter().find(|d| d.family == "Inter").unwrap().stack();
        let url = google_fonts_url(&[inter.clone(), inter.clone(), inter]);
        assert_eq!(url.matches("family=Inter").count(), 1);
    }

    /// An unknown or hand-edited stack must contribute nothing — it must never
    /// be interpolated into the stylesheet URL.
    #[test]
    fn unknown_stacks_are_dropped_entirely() {
        assert_eq!(google_fonts_url(&["'Nope', sans-serif".to_string()]), "");
        assert_eq!(google_fonts_url(&[]), "");
        assert_eq!(
            google_fonts_url(&["https://evil/x.css".to_string()]),
            "",
            "a hostile fontFamily must not reach the URL"
        );
    }

    #[test]
    fn mixed_known_and_unknown_keeps_only_the_known() {
        let inter = FONTS.iter().find(|d| d.family == "Inter").unwrap().stack();
        let url = google_fonts_url(&[inter, "'Nope', serif".to_string()]);
        assert!(url.contains("family=Inter"));
        assert!(!url.contains("Nope"));
    }

    #[test]
    fn all_fonts_url_covers_every_family() {
        let url = all_fonts_url();
        assert_eq!(url.matches("family=").count(), FONTS.len());
        assert!(url.ends_with("&display=swap"));
    }
}
