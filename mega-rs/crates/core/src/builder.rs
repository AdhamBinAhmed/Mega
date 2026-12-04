//! Builder data model — a port of `app/lib/builderTypes.ts`.
//!
//! WIRE-COMPATIBILITY NOTE. The TypeScript model typed element props as
//! `Record<string, any>` and Firestore enforced no schema on them, so documents
//! already in production contain whatever the builder happened to write. Two
//! consequences shape this port:
//!
//!   1. `props` stays an untyped JSON map rather than becoming a per-variant
//!      struct. A strict struct would fail to deserialize real user documents.
//!   2. `border` is genuinely polymorphic in the original renderer: a CSS
//!      string for buttons (`p.border !== "none" ? p.border : "none"`) but a
//!      numeric pixel width for images and boxes (`${p.border}px solid ...`).
//!      The accessors below reproduce that per-type reading instead of
//!      pretending one type is correct.
//!
//! JS falsiness is preserved deliberately where the original relied on it —
//! e.g. `p.canvasHeight || 1200` turns a stored `0` into `1200`, so `0` must
//! NOT be treated as "present" here either.

use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};

/// Design-space width in px; the live view scales to the viewport.
pub const DESIGN_WIDTH: f64 = 1080.0;
/// Below this width the canvas reflows into a vertical stack.
pub const MOBILE_BREAKPOINT: f64 = 640.0;
/// Default canvas height for a new or legacy page.
pub const DEFAULT_CANVAS_HEIGHT: f64 = 1200.0;
pub const DEFAULT_BG_COLOR: &str = "#050507";
pub const DEFAULT_BG_STYLE: &str = "bg-grid";

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ElementType {
    Text,
    Button,
    Image,
    Box,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CanvasElement {
    pub id: String,
    #[serde(rename = "type")]
    pub element_type: ElementType,
    /// Design-space px.
    pub x: f64,
    pub y: f64,
    pub w: f64,
    pub h: f64,
    /// Degrees.
    pub rotation: f64,
    pub z: f64,
    #[serde(default)]
    pub props: Map<String, Value>,
}

impl CanvasElement {
    /// String prop, or `None` when absent or not a string.
    pub fn prop_str(&self, key: &str) -> Option<&str> {
        self.props.get(key)?.as_str()
    }

    /// Numeric prop. Accepts a JSON number or a numeric string, because the
    /// builder wrote both shapes over its lifetime.
    pub fn prop_num(&self, key: &str) -> Option<f64> {
        match self.props.get(key)? {
            Value::Number(n) => n.as_f64(),
            Value::String(s) => s.parse::<f64>().ok(),
            _ => None,
        }
    }

    /// Boolean prop, treating a missing key as `false` like the original did.
    pub fn prop_bool(&self, key: &str) -> bool {
        self.props.get(key).and_then(Value::as_bool).unwrap_or(false)
    }

    /// The `border` prop read the way the original renderer reads it for THIS
    /// element type: a CSS shorthand string for buttons, a pixel width for
    /// images and boxes.
    pub fn border(&self) -> Border {
        match self.element_type {
            ElementType::Button => match self.prop_str("border") {
                Some("none") | None => Border::None,
                Some(css) => Border::Css(css.to_string()),
            },
            _ => match self.prop_num("border") {
                // `p.border ? ... : "none"` — zero is falsy, so no border.
                Some(w) if w != 0.0 => Border::Width(w),
                _ => Border::None,
            },
        }
    }
}

/// Resolved border, discriminated the way the renderer actually uses it.
#[derive(Debug, Clone, PartialEq)]
pub enum Border {
    None,
    /// Button: a full CSS `border` shorthand.
    Css(String),
    /// Image / box: a pixel width, paired with `borderColor`.
    Width(f64),
}

/// A single page within a site. Each page has its own background + canvas.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Page {
    pub id: String,
    /// Shown in nav.
    pub name: String,
    /// URL segment; "" for the home page.
    pub path: String,
    pub bg_color: String,
    /// Reuses subdomain-bg.css class names, or "none".
    pub bg_style: String,
    pub bg_image_url: String,
    /// Design-space px.
    pub canvas_height: f64,
    pub elements: Vec<CanvasElement>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct SiteDoc {
    pub uid: String,
    pub slug: String,
    pub title: String,
    pub pages: Vec<Page>,
    pub updated_at: String,
}

/// Lowercase, strip to alphanumerics, hyphen-separate. Mirrors `slugify()` in
/// builderTypes.ts, which is DIFFERENT from `cleanSlug()` in reserved.ts: this
/// one collapses any run of non-alphanumerics into a single hyphen (so "My
/// Page!" -> "my-page"), rather than deleting them.
pub fn slugify(s: &str) -> String {
    let lowered = s.to_lowercase();
    let trimmed = lowered.trim();
    let mut out = String::with_capacity(trimmed.len());
    let mut pending_hyphen = false;
    for c in trimmed.chars() {
        if c.is_ascii_alphanumeric() {
            if pending_hyphen && !out.is_empty() {
                out.push('-');
            }
            pending_hyphen = false;
            out.push(c);
        } else {
            pending_hyphen = true;
        }
    }
    out.trim_matches('-').to_string()
}

/// Read a `&str` field, treating "" as absent to match JS `||` falsiness.
fn str_or<'a>(data: &'a Value, key: &str, fallback: &'a str) -> &'a str {
    match data.get(key).and_then(Value::as_str) {
        Some(s) if !s.is_empty() => s,
        _ => fallback,
    }
}

/// Read a numeric field, treating 0 as absent to match JS `||` falsiness.
fn num_or(data: &Value, key: &str, fallback: f64) -> f64 {
    match data.get(key).and_then(Value::as_f64) {
        Some(n) if n != 0.0 => n,
        _ => fallback,
    }
}

fn elements_of(data: &Value) -> Vec<CanvasElement> {
    data.get("elements")
        .and_then(Value::as_array)
        .map(|arr| {
            arr.iter()
                .filter_map(|v| serde_json::from_value::<CanvasElement>(v.clone()).ok())
                .collect()
        })
        .unwrap_or_default()
}

/// Normalize any stored site doc into a pages array, handling legacy
/// single-page documents. Port of `pagesFromDoc()`.
///
/// The first page is always forced to an empty path, because it is the home
/// page and the router reaches it at the site root.
pub fn pages_from_doc(data: &Value) -> Vec<Page> {
    let pages = data.get("pages").and_then(Value::as_array);

    if let Some(arr) = pages.filter(|a| !a.is_empty()) {
        return arr
            .iter()
            .enumerate()
            .map(|(i, p)| {
                let default_name = if i == 0 {
                    "Home".to_string()
                } else {
                    format!("Page {}", i + 1)
                };
                let name = str_or(p, "name", &default_name).to_string();
                let path = if i == 0 {
                    String::new()
                } else {
                    let explicit = str_or(p, "path", "");
                    if explicit.is_empty() {
                        slugify(&name)
                    } else {
                        explicit.to_string()
                    }
                };
                Page {
                    id: str_or(p, "id", &format!("pg_{i}")).to_string(),
                    name,
                    path,
                    bg_color: str_or(p, "bgColor", DEFAULT_BG_COLOR).to_string(),
                    bg_style: str_or(p, "bgStyle", DEFAULT_BG_STYLE).to_string(),
                    bg_image_url: str_or(p, "bgImageUrl", "").to_string(),
                    canvas_height: num_or(p, "canvasHeight", DEFAULT_CANVAS_HEIGHT),
                    elements: elements_of(p),
                }
            })
            .collect();
    }

    // Legacy: wrap the old top-level canvas into a single Home page.
    vec![Page {
        id: "pg_0".to_string(),
        name: "Home".to_string(),
        path: String::new(),
        bg_color: str_or(data, "bgColor", DEFAULT_BG_COLOR).to_string(),
        bg_style: str_or(data, "bgStyle", DEFAULT_BG_STYLE).to_string(),
        bg_image_url: str_or(data, "bgImageUrl", "").to_string(),
        canvas_height: num_or(data, "canvasHeight", DEFAULT_CANVAS_HEIGHT),
        elements: elements_of(data),
    }]
}

/// Background styles reused from the existing profile system (subdomain-bg.css).
pub static BG_STYLES: &[(&str, &str)] = &[
    ("none", "Solid Color Only"),
    ("bg-grid", "Grid & Glow"),
    ("bg-aurora", "Aurora Borealis"),
    ("bg-cyber", "Cyberpunk Grid"),
    ("bg-stars", "Starlight Space"),
    ("bg-holo", "Holographic Scanlines"),
    ("bg-glass-orbs", "Frosted Glass Orbs"),
    ("bg-mesh", "Gradient Mesh"),
    ("bg-matrix", "Digital Rain"),
    ("bg-vapor", "Vaporwave Sunset"),
    ("bg-topo", "Topographic Lines"),
    ("bg-bokeh", "Floating Bokeh"),
    ("bg-liquid", "Liquid Chrome"),
    ("bg-nebula", "Cosmic Nebula"),
    ("bg-plasma", "Plasma Field"),
    ("bg-circuit", "Circuit Board"),
    ("custom", "Custom Image"),
];

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn bg_styles_match_the_typescript_list() {
        assert_eq!(BG_STYLES.len(), 17);
        assert_eq!(BG_STYLES[0].0, "none");
        assert_eq!(BG_STYLES[BG_STYLES.len() - 1].0, "custom");
    }

    #[test]
    fn slugify_collapses_non_alphanumerics() {
        assert_eq!(slugify("My Page"), "my-page");
        assert_eq!(slugify("  Hello,  World!  "), "hello-world");
        assert_eq!(slugify("About"), "about");
        assert_eq!(slugify("a//b"), "a-b");
        assert_eq!(slugify("!!!"), "");
        assert_eq!(slugify(""), "");
    }

    /// `slugify` (builderTypes) and `clean_slug` (reserved) are NOT the same
    /// function: one hyphen-separates, the other deletes.
    #[test]
    fn slugify_differs_from_clean_slug() {
        assert_eq!(slugify("My Page"), "my-page");
        assert_eq!(crate::reserved::clean_slug("My Page"), "mypage");
    }

    #[test]
    fn legacy_doc_wraps_into_a_single_home_page() {
        let doc = json!({
            "bgColor": "#111111",
            "bgStyle": "bg-aurora",
            "bgImageUrl": "https://x/a.png",
            "canvasHeight": 900,
            "elements": []
        });
        let pages = pages_from_doc(&doc);
        assert_eq!(pages.len(), 1);
        assert_eq!(pages[0].name, "Home");
        assert_eq!(pages[0].path, "");
        assert_eq!(pages[0].bg_color, "#111111");
        assert_eq!(pages[0].bg_style, "bg-aurora");
        assert_eq!(pages[0].canvas_height, 900.0);
    }

    #[test]
    fn empty_doc_gets_defaults() {
        let pages = pages_from_doc(&json!({}));
        assert_eq!(pages.len(), 1);
        assert_eq!(pages[0].bg_color, DEFAULT_BG_COLOR);
        assert_eq!(pages[0].bg_style, DEFAULT_BG_STYLE);
        assert_eq!(pages[0].canvas_height, DEFAULT_CANVAS_HEIGHT);
        assert!(pages[0].elements.is_empty());
    }

    /// An empty `pages` array must fall through to the legacy path, matching
    /// `Array.isArray(data?.pages) && data.pages.length > 0`.
    #[test]
    fn empty_pages_array_falls_back_to_legacy() {
        let doc = json!({ "pages": [], "bgColor": "#222222" });
        let pages = pages_from_doc(&doc);
        assert_eq!(pages.len(), 1);
        assert_eq!(pages[0].bg_color, "#222222");
    }

    #[test]
    fn home_page_path_is_always_forced_empty() {
        let doc = json!({ "pages": [{ "name": "Landing", "path": "landing" }] });
        let pages = pages_from_doc(&doc);
        assert_eq!(pages[0].path, "", "first page must be reachable at the root");
        assert_eq!(pages[0].name, "Landing");
    }

    #[test]
    fn missing_page_names_and_paths_are_derived() {
        let doc = json!({ "pages": [{}, {}, { "name": "Contact Us" }] });
        let pages = pages_from_doc(&doc);
        assert_eq!(pages[0].name, "Home");
        assert_eq!(pages[1].name, "Page 2");
        assert_eq!(pages[1].path, "page-2");
        assert_eq!(pages[2].name, "Contact Us");
        assert_eq!(pages[2].path, "contact-us");
    }

    /// JS `p.canvasHeight || 1200` turns a stored 0 into 1200. Preserved.
    #[test]
    fn zero_canvas_height_is_falsy_like_the_original() {
        let doc = json!({ "pages": [{ "canvasHeight": 0 }] });
        assert_eq!(pages_from_doc(&doc)[0].canvas_height, DEFAULT_CANVAS_HEIGHT);
    }

    #[test]
    fn elements_round_trip_through_serde() {
        let doc = json!({
            "pages": [{
                "elements": [{
                    "id": "el_1", "type": "text",
                    "x": 1.0, "y": 2.0, "w": 3.0, "h": 4.0,
                    "rotation": 0.0, "z": 5.0,
                    "props": { "content": "hi", "fontSize": 56 }
                }]
            }]
        });
        let pages = pages_from_doc(&doc);
        let el = &pages[0].elements[0];
        assert_eq!(el.element_type, ElementType::Text);
        assert_eq!(el.prop_str("content"), Some("hi"));
        assert_eq!(el.prop_num("fontSize"), Some(56.0));
        assert_eq!(el.prop_num("missing"), None);
    }

    /// A malformed element must be skipped, not abort the whole page — the TS
    /// version would have rendered it as undefined rather than throwing.
    #[test]
    fn malformed_elements_are_skipped_not_fatal() {
        let doc = json!({
            "pages": [{ "elements": [ { "id": "bad" }, {
                "id": "ok", "type": "box",
                "x": 0.0, "y": 0.0, "w": 1.0, "h": 1.0, "rotation": 0.0, "z": 1.0,
                "props": {}
            } ] }]
        });
        let els = &pages_from_doc(&doc)[0].elements;
        assert_eq!(els.len(), 1);
        assert_eq!(els[0].id, "ok");
    }

    #[test]
    fn numeric_props_accept_strings_too() {
        let el: CanvasElement = serde_json::from_value(json!({
            "id": "e", "type": "image",
            "x": 0.0, "y": 0.0, "w": 1.0, "h": 1.0, "rotation": 0.0, "z": 1.0,
            "props": { "border": "3" }
        }))
        .unwrap();
        assert_eq!(el.prop_num("border"), Some(3.0));
    }

    /// The polymorphic `border` prop: CSS string for buttons, px width for
    /// images and boxes.
    #[test]
    fn border_is_read_per_element_type() {
        let mk = |ty: &str, border: Value| -> CanvasElement {
            serde_json::from_value(json!({
                "id": "e", "type": ty,
                "x": 0.0, "y": 0.0, "w": 1.0, "h": 1.0, "rotation": 0.0, "z": 1.0,
                "props": { "border": border }
            }))
            .unwrap()
        };

        assert_eq!(
            mk("button", json!("1px solid red")).border(),
            Border::Css("1px solid red".to_string())
        );
        assert_eq!(mk("button", json!("none")).border(), Border::None);
        assert_eq!(mk("image", json!(4)).border(), Border::Width(4.0));
        assert_eq!(mk("box", json!(2)).border(), Border::Width(2.0));
        // Zero is falsy in the original's `p.border ? ... : "none"`.
        assert_eq!(mk("box", json!(0)).border(), Border::None);
    }
}

// ── Factories ───────────────────────────────────────────────────────────────
// Ports of `createPage` / `createElement` in builderTypes.ts. The originals
// derive ids from `Date.now()` plus a module-level counter; these take an
// explicit `seq` instead so the same inputs always produce the same document —
// which keeps the builder's output diffable and the tests deterministic.

/// Port of `createPage`. `is_home` forces an empty path, because the home page
/// is served at the site root.
pub fn create_page(name: &str, is_home: bool, seq: usize) -> Page {
    Page {
        id: format!("pg_{seq}"),
        name: name.to_string(),
        path: if is_home {
            String::new()
        } else {
            let s = slugify(name);
            if s.is_empty() {
                format!("page-{seq}")
            } else {
                s
            }
        },
        bg_color: DEFAULT_BG_COLOR.to_string(),
        bg_style: DEFAULT_BG_STYLE.to_string(),
        bg_image_url: String::new(),
        canvas_height: DEFAULT_CANVAS_HEIGHT,
        elements: Vec::new(),
    }
}

/// Port of `createElement`: per-type defaults so a freshly added block looks
/// right. `top_z` is the current highest z; the new element goes above it.
pub fn create_element(element_type: ElementType, top_z: f64, seq: usize) -> CanvasElement {
    let mut props = Map::new();
    let (x, y, w, h) = match element_type {
        ElementType::Text => {
            props.insert("content".into(), Value::from("Your heading here"));
            props.insert("fontSize".into(), Value::from(56));
            props.insert("color".into(), Value::from("#ffffff"));
            props.insert("fontWeight".into(), Value::from(800));
            props.insert("align".into(), Value::from("center"));
            props.insert("fontFamily".into(), Value::from(default_font_stack()));
            props.insert("lineHeight".into(), Value::from(1.1));
            props.insert("letterSpacing".into(), Value::from(0));
            (240.0, 120.0, 600.0, 90.0)
        }
        ElementType::Button => {
            props.insert("label".into(), Value::from("Click me"));
            // The builder seeds this placeholder and the renderer treats it as
            // "no link", so it must match exactly.
            props.insert("href".into(), Value::from("https://"));
            props.insert("bg".into(), Value::from("linear-gradient(135deg,#6366f1,#a855f7)"));
            props.insert("color".into(), Value::from("#ffffff"));
            props.insert("radius".into(), Value::from(14));
            props.insert("fontSize".into(), Value::from(18));
            props.insert("fontWeight".into(), Value::from(700));
            props.insert("fontFamily".into(), Value::from(default_font_stack()));
            props.insert("border".into(), Value::from("none"));
            props.insert("boxShadow".into(), Value::from("0 10px 26px rgba(139,92,246,0.45)"));
            props.insert("textShadow".into(), Value::from("none"));
            props.insert("letterSpacing".into(), Value::from(0));
            props.insert("textTransform".into(), Value::from("none"));
            props.insert("backdropBlur".into(), Value::from(0));
            props.insert("animClass".into(), Value::from(""));
            (420.0, 260.0, 240.0, 64.0)
        }
        ElementType::Image => {
            props.insert("src".into(), Value::from(""));
            props.insert("fit".into(), Value::from("cover"));
            props.insert("radius".into(), Value::from(24));
            props.insert("border".into(), Value::from(0));
            props.insert("borderColor".into(), Value::from("#ffffff"));
            (390.0, 360.0, 300.0, 300.0)
        }
        ElementType::Box => {
            props.insert("bg".into(), Value::from("linear-gradient(135deg,#6366f1,#a855f7)"));
            props.insert("radius".into(), Value::from(24));
            props.insert("border".into(), Value::from(0));
            props.insert("borderColor".into(), Value::from("#ffffff"));
            props.insert("opacity".into(), Value::from(1));
            (340.0, 340.0, 400.0, 240.0)
        }
    };

    CanvasElement {
        id: format!("el_{seq}"),
        element_type,
        x,
        y,
        w,
        h,
        rotation: 0.0,
        z: top_z + 1.0,
        props,
    }
}

/// `FONT_FAMILIES[0].value` — the first family in the shared library.
fn default_font_stack() -> String {
    crate::fonts::FONTS
        .first()
        .map(|d| d.stack())
        .unwrap_or_else(|| String::from("sans-serif"))
}

#[cfg(test)]
mod factory_tests {
    use super::*;

    #[test]
    fn home_page_has_an_empty_path() {
        let p = create_page("Home", true, 0);
        assert_eq!(p.path, "", "home must be served at the site root");
        assert_eq!(p.name, "Home");
        assert_eq!(p.bg_color, DEFAULT_BG_COLOR);
        assert_eq!(p.bg_style, DEFAULT_BG_STYLE);
        assert_eq!(p.canvas_height, DEFAULT_CANVAS_HEIGHT);
        assert!(p.elements.is_empty());
    }

    #[test]
    fn non_home_page_path_is_slugified_from_the_name() {
        assert_eq!(create_page("About Us", false, 2).path, "about-us");
        // A name that slugifies to nothing falls back to page-<seq>.
        assert_eq!(create_page("!!!", false, 3).path, "page-3");
    }

    #[test]
    fn new_element_sits_above_the_current_top() {
        let el = create_element(ElementType::Text, 7.0, 1);
        assert_eq!(el.z, 8.0);
        assert_eq!(el.rotation, 0.0);
    }

    #[test]
    fn text_defaults_match_the_original() {
        let el = create_element(ElementType::Text, 0.0, 1);
        assert_eq!(el.prop_str("content"), Some("Your heading here"));
        assert_eq!(el.prop_num("fontSize"), Some(56.0));
        assert_eq!(el.prop_str("align"), Some("center"));
        assert_eq!((el.x, el.y, el.w, el.h), (240.0, 120.0, 600.0, 90.0));
    }

    /// The seeded href must be exactly "https://", because the renderer uses
    /// that literal to decide a button is not yet linked.
    #[test]
    fn button_href_placeholder_matches_the_renderer_check() {
        let el = create_element(ElementType::Button, 0.0, 1);
        assert_eq!(el.prop_str("href"), Some("https://"));
        assert_eq!(el.prop_str("label"), Some("Click me"));
    }

    /// `border` is a CSS string for buttons but a numeric width for image and
    /// box, and the factories must seed each accordingly.
    #[test]
    fn border_defaults_follow_the_per_type_meaning() {
        let btn = create_element(ElementType::Button, 0.0, 1);
        assert_eq!(btn.border(), Border::None);
        assert_eq!(btn.prop_str("border"), Some("none"));
        // Zero is falsy in the original, so no border is drawn.
        let img = create_element(ElementType::Image, 0.0, 1);
        assert_eq!(img.border(), Border::None);
        assert_eq!(img.prop_num("border"), Some(0.0));
        assert_eq!(create_element(ElementType::Box, 0.0, 1).border(), Border::None);
    }

    #[test]
    fn every_type_seeds_a_known_font_or_none() {
        for ty in [ElementType::Text, ElementType::Button] {
            let el = create_element(ty, 0.0, 1);
            let stack = el.prop_str("fontFamily").unwrap_or_default();
            assert!(
                crate::fonts::by_stack(stack).is_some(),
                "seeded font {stack:?} is not in the library"
            );
        }
    }

    #[test]
    fn factories_are_deterministic_for_the_same_seq() {
        assert_eq!(create_page("About", false, 4), create_page("About", false, 4));
        assert_eq!(
            create_element(ElementType::Box, 2.0, 9),
            create_element(ElementType::Box, 2.0, 9)
        );
    }
}
