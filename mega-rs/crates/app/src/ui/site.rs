//! Builder site page — port of `app/site/[slug]/[[...page]]/page.tsx` and
//! `app/components/CanvasStage.tsx` / `CanvasElementView.tsx`.
//!
//! Elements are absolutely positioned in a 1080px design space (DESIGN_WIDTH)
//! and the stage scales to the viewport.
//!
//! XSS NOTE. Element props are an untyped JSON map written by the builder, so
//! every URL (`href`, `src`) and every value interpolated into a `style`
//! attribute is attacker-controllable by the site's owner, and the page is
//! public. URLs go through `safe_url`/`safe_image_url`; colour/gradient props
//! go through `css_color`; and `fontFamily` is resolved against the known font
//! library so an unknown stack contributes nothing to the stylesheet URL.

use crate::data::get_site_pages;
use dioxus::prelude::*;
use mega_core::builder::{Border, CanvasElement, ElementType, Page, DESIGN_WIDTH};
use mega_core::fonts::google_fonts_url;
use mega_core::sanitize::{safe_bg_url, safe_image_url, safe_url};

/// `/site/:slug` and `/site/:slug/:page`. The original used an optional
/// catch-all (`[[...page]]`) and 404'd on more than one segment; the two
/// explicit routes here express the same reachable set.
#[component]
pub fn SiteView(slug: String, page: Option<String>) -> Element {
    let lookup_slug = slug.clone();
    let data = use_server_future(move || get_site_pages(lookup_slug.clone()))?;

    match &*data.read_unchecked() {
        Some(Ok(Some(pages))) if !pages.is_empty() => rsx! {
            SiteStage {
                slug: slug.to_lowercase(),
                pages: pages.clone(),
                segment: page.clone().unwrap_or_default(),
            }
        },
        // No such document — a genuine 404, matching `notFound()`.
        Some(Ok(_)) => rsx! { SiteMissing {} },
        // A backend failure is NOT "no such site". Returning 404 here would
        // tell crawlers every site was gone during a transient Firestore
        // outage, and they deindex on that. 503 says "try later" instead.
        Some(Err(_)) => rsx! { SiteUnavailable {} },
        None => rsx! { div { class: "site-loading", "Loading…" } },
    }
}

#[component]
fn SiteStage(slug: String, pages: Vec<Page>, segment: String) -> Element {
    // `seg ? pages.find(p => p.path === seg) : pages[0]`, 404 when unmatched.
    let current = if segment.is_empty() {
        pages.first().cloned()
    } else {
        pages.iter().find(|p| p.path == segment).cloned()
    };
    let Some(current) = current else {
        return rsx! { SiteMissing {} };
    };

    let bg_style = if current.bg_style.is_empty() {
        "none".to_string()
    } else {
        current.bg_style.clone()
    };
    let custom_bg = safe_bg_url(&current.bg_image_url);

    // Only the fonts this page actually uses, like the original.
    let used: Vec<String> = current
        .elements
        .iter()
        .filter_map(|el| el.prop_str("fontFamily").map(str::to_string))
        .collect();
    let fonts_url = google_fonts_url(&used);

    let base = format!("/site/{slug}");
    let show_nav = pages.len() > 1;

    // Root styles are inline in the original, not classes.
    let root_style = format!(
        "position:relative;min-height:100vh;overflow-x:hidden;background:{}",
        css_color(if current.bg_color.is_empty() { "#050507" } else { &current.bg_color })
    );

    rsx! {
        div { style: "{root_style}", "data-theme": "dark",

            if !fonts_url.is_empty() {
                document::Link { rel: "stylesheet", href: "{fonts_url}" }
            }

            // Background layers. Unlike the profile page, "custom" here has no
            // fixed attachment and no opacity reduction.
            if bg_style != "none" && bg_style != "custom" {
                div { class: "{bg_overlay(&bg_style)}" }
            }
            if bg_style == "bg-grid" {
                div { class: "bg-glow" }
            }
            if bg_style == "custom" && !custom_bg.is_empty() {
                div {
                    style: "position:absolute;inset:0;z-index:0;pointer-events:none;background-image:url({custom_bg});background-size:cover;background-position:center",
                }
            }

            div { style: "position:relative;z-index:1;padding:0 12px",
                CanvasStage {
                    elements: current.elements.clone(),
                    canvas_height: if current.canvas_height == 0.0 { 900.0 } else { current.canvas_height },
                }
            }

            if show_nav {
                nav { style: "position:relative;z-index:2;display:flex;flex-wrap:wrap;gap:10px;justify-content:center;padding:18px 12px 6px",
                    for (i, p) in pages.iter().enumerate() {
                        PageLink {
                            href: if i == 0 { base.clone() } else { format!("{base}/{}", p.path) },
                            label: p.name.clone(),
                            active: p.path == current.path,
                        }
                    }
                }
            }
        }
    }
}

#[component]
fn PageLink(href: String, label: String, active: bool) -> Element {
    // Matches the original's inline pill styling and active inversion.
    let style = format!(
        "padding:10px 20px;border-radius:999px;font-size:0.9rem;font-weight:700;text-decoration:none;color:{};background:{};border:1px solid rgba(255,255,255,0.14)",
        if active { "#0a0714" } else { "#fff" },
        if active { "#fff" } else { "rgba(255,255,255,0.06)" },
    );
    rsx! { a { href: "{href}", style: "{style}", "{label}" } }
}

/// Only a known background-style name may reach a class attribute.
fn bg_overlay(style: &str) -> &'static str {
    mega_core::theme::bg_overlay_classes(style)
        .first()
        .copied()
        .unwrap_or("")
}

#[component]
fn CanvasStage(elements: Vec<CanvasElement>, canvas_height: f64) -> Element {
    // Design-space box; the original scales it to the viewport in CSS.
    let style = format!(
        "position:relative;width:{DESIGN_WIDTH}px;height:{canvas_height}px;margin:0 auto"
    );
    rsx! {
        div { class: "site-stage", style: "{style}",
            for el in elements.iter() {
                ElementNode { element: el.clone() }
            }
        }
    }
}

#[component]
fn ElementNode(element: CanvasElement) -> Element {
    let base = format!(
        "position:absolute;left:{}px;top:{}px;width:{}px;height:{}px;transform:rotate({}deg);z-index:{}",
        element.x, element.y, element.w, element.h, element.rotation, element.z
    );
    // Resolve the stored stack against the known library; an unknown value
    // contributes nothing rather than being injected into the style.
    let font = element
        .prop_str("fontFamily")
        .and_then(|s| mega_core::fonts::by_stack(s).map(|d| d.stack()))
        .unwrap_or_default();
    let font_decl = if font.is_empty() {
        String::new()
    } else {
        format!(";font-family:{font}")
    };

    match element.element_type {
        ElementType::Text => {
            let content = element.prop_str("content").unwrap_or_default().to_string();
            let style = format!(
                "{base};display:flex;align-items:center;justify-content:{};color:{};font-size:{}px;font-weight:{};line-height:{};letter-spacing:{}px;text-align:{}{font_decl}",
                justify(element.prop_str("align")),
                css_color(element.prop_str("color").unwrap_or("#ffffff")),
                element.prop_num("fontSize").unwrap_or(56.0),
                element.prop_num("fontWeight").unwrap_or(800.0),
                element.prop_num("lineHeight").unwrap_or(1.1),
                element.prop_num("letterSpacing").unwrap_or(0.0),
                text_align(element.prop_str("align")),
            );
            rsx! { div { style: "{style}", "{content}" } }
        }

        ElementType::Button => {
            let label = element.prop_str("label").unwrap_or_default().to_string();
            let raw_href = element.prop_str("href").unwrap_or_default();
            let border = match element.border() {
                Border::Css(css) => css,
                _ => "none".to_string(),
            };
            let anim = element.prop_str("animClass").unwrap_or_default();
            let class = if anim.is_empty() {
                "cbtn".to_string()
            } else {
                format!("cbtn {}", button_anim(anim))
            };
            let style = format!(
                "{base};display:flex;align-items:center;justify-content:center;background:{};color:{};border-radius:{}px;font-size:{}px;font-weight:{};border:{};text-transform:{};box-shadow:{};text-shadow:{}{font_decl}",
                css_color(element.prop_str("bg").unwrap_or("#6366f1")),
                css_color(element.prop_str("color").unwrap_or("#ffffff")),
                element.prop_num("radius").unwrap_or(14.0),
                element.prop_num("fontSize").unwrap_or(18.0),
                element.prop_num("fontWeight").unwrap_or(700.0),
                border,
                text_transform(element.prop_str("textTransform")),
                css_color(element.prop_str("boxShadow").unwrap_or("none")),
                css_color(element.prop_str("textShadow").unwrap_or("none")),
            );

            // The original only linked when href was set and not the literal
            // placeholder "https://" the builder seeds new buttons with.
            if raw_href.is_empty() || raw_href == "https://" {
                rsx! { div { class: "{class}", style: "{style}", "{label}" } }
            } else {
                let href = safe_url(raw_href, "#");
                rsx! {
                    a {
                        class: "{class}",
                        style: "{style}",
                        href: "{href}",
                        target: "_blank",
                        rel: "noopener noreferrer",
                        "{label}"
                    }
                }
            }
        }

        ElementType::Image => {
            let src = safe_image_url(element.prop_str("src").unwrap_or_default());
            if src.is_empty() {
                // Sanitisation rejected it (or it was never set): render the
                // frame, not a broken or hostile request.
                return rsx! { div { style: "{base};opacity:0.25" } };
            }
            let style = format!(
                "{base};object-fit:{};border-radius:{}px;{}",
                object_fit(element.prop_str("fit")),
                element.prop_num("radius").unwrap_or(24.0),
                match element.border() {
                    Border::Width(w) => format!(
                        "border:{}px solid {}",
                        w,
                        css_color(element.prop_str("borderColor").unwrap_or("#ffffff"))
                    ),
                    _ => "border:none".to_string(),
                }
            );
            rsx! { img { style: "{style}", src: "{src}", alt: "", referrerpolicy: "no-referrer" } }
        }

        ElementType::Box => {
            let style = format!(
                "{base};background:{};border-radius:{}px;opacity:{};{}",
                css_color(element.prop_str("bg").unwrap_or("#6366f1")),
                element.prop_num("radius").unwrap_or(24.0),
                element.prop_num("opacity").unwrap_or(1.0),
                match element.border() {
                    Border::Width(w) => format!(
                        "border:{}px solid {}",
                        w,
                        css_color(element.prop_str("borderColor").unwrap_or("#ffffff"))
                    ),
                    _ => "border:none".to_string(),
                }
            );
            rsx! { div { style: "{style}" } }
        }
    }
}

/// Gate a stored colour/gradient/shadow before it enters a CSS declaration.
///
/// Legitimate input is hex, rgb()/rgba(), a gradient function, a shadow list,
/// or a keyword. A `;` or `}` would terminate the declaration and inject
/// arbitrary CSS, and `url(` could trigger a request — so anything containing
/// them is replaced rather than escaped.
fn css_color(raw: &str) -> String {
    let v = raw.trim();
    let hostile = v.is_empty()
        || v.contains(';')
        || v.contains('}')
        || v.contains('{')
        || v.contains('<')
        || v.contains('>')
        || v.contains('\\')
        || v.contains("/*")
        || v.to_ascii_lowercase().contains("url(");
    if hostile {
        "transparent".to_string()
    } else {
        v.to_string()
    }
}

/// Re-export for other views that interpolate authored colours into a style.
pub fn css_color_public(raw: &str) -> String {
    css_color(raw)
}

fn justify(align: Option<&str>) -> &'static str {
    match align {
        Some("left") => "flex-start",
        Some("right") => "flex-end",
        _ => "center",
    }
}

/// `text-align` takes the raw value in the original, so it is constrained to
/// the three the picker offers rather than passed through.
fn text_align(align: Option<&str>) -> &'static str {
    match align {
        Some("left") => "left",
        Some("right") => "right",
        _ => "center",
    }
}

fn object_fit(fit: Option<&str>) -> &'static str {
    match fit {
        Some("contain") => "contain",
        Some("fill") => "fill",
        _ => "cover",
    }
}

fn text_transform(v: Option<&str>) -> &'static str {
    match v {
        Some("uppercase") => "uppercase",
        Some("lowercase") => "lowercase",
        Some("capitalize") => "capitalize",
        _ => "none",
    }
}

/// Animation classes come from the button presets, so only known names may
/// reach the class attribute.
fn button_anim(name: &str) -> &'static str {
    match name {
        "btn-gradient-move" => "btn-gradient-move",
        "btn-pulse" => "btn-pulse",
        "btn-shine" => "btn-shine",
        "btn-bounce" => "btn-bounce",
        "btn-glow" => "btn-glow",
        _ => "",
    }
}

#[component]
fn SiteUnavailable() -> Element {
    crate::ui::profile::set_status(StatusCode::SERVICE_UNAVAILABLE);
    rsx! {
        document::Title { "Unavailable · Mega" }
        main { class: "site-empty",
            h1 { "Temporarily unavailable" }
            p { "Please try again shortly." }
        }
    }
}

#[component]
fn SiteMissing() -> Element {
    crate::ui::profile::set_status(StatusCode::NOT_FOUND);
    rsx! {
        document::Title { "Not found · Mega" }
        main { class: "site-empty",
            h1 { "No such site" }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn css_color_rejects_declaration_breakouts() {
        assert_eq!(css_color("red;}body{display:none"), "transparent");
        assert_eq!(css_color("#fff; background:url(http://evil)"), "transparent");
        assert_eq!(css_color("url(javascript:alert(1))"), "transparent");
        assert_eq!(css_color("URL(http://evil)"), "transparent");
        assert_eq!(css_color("a/*x*/b"), "transparent");
        assert_eq!(css_color("<script>"), "transparent");
        assert_eq!(css_color(""), "transparent");
    }

    #[test]
    fn css_color_passes_legitimate_values() {
        assert_eq!(css_color("#050507"), "#050507");
        assert_eq!(css_color("rgba(255,255,255,0.5)"), "rgba(255,255,255,0.5)");
        assert_eq!(
            css_color("linear-gradient(135deg,#6366f1,#a855f7)"),
            "linear-gradient(135deg,#6366f1,#a855f7)"
        );
        assert_eq!(css_color("0 10px 26px rgba(139,92,246,0.45)"), "0 10px 26px rgba(139,92,246,0.45)");
        assert_eq!(css_color("none"), "none");
    }

    #[test]
    fn alignment_helpers_match_the_original() {
        assert_eq!(justify(Some("left")), "flex-start");
        assert_eq!(justify(Some("right")), "flex-end");
        assert_eq!(justify(None), "center");
        assert_eq!(text_align(Some("left")), "left");
        assert_eq!(text_align(None), "center");
    }

    /// Enumerated props are constrained, so a hand-edited value cannot land in
    /// the style attribute verbatim.
    #[test]
    fn enumerated_props_are_constrained() {
        assert_eq!(object_fit(Some("cover")), "cover");
        assert_eq!(object_fit(Some("nonsense;color:red")), "cover");
        assert_eq!(text_transform(Some("uppercase")), "uppercase");
        assert_eq!(text_transform(Some("x;}")), "none");
        assert_eq!(text_align(Some("left;}body{}")), "center");
    }

    #[test]
    fn only_known_button_animations_reach_the_class() {
        assert_eq!(button_anim("btn-pulse"), "btn-pulse");
        assert_eq!(button_anim("evil injected"), "");
        assert_eq!(button_anim(""), "");
    }

    #[test]
    fn only_known_background_styles_reach_the_class() {
        assert_eq!(bg_overlay("bg-aurora"), "bg-aurora");
        assert_eq!(bg_overlay("bg-grid"), "bg-grid");
        assert_eq!(bg_overlay("evil injected"), "");
    }
}
