//! Public profile page — the `<name>.megadevs.site` view.
//!
//! Port of `app/[subdomain]/page.tsx` + `app/components/PremiumProfileCard.tsx`,
//! including the 10-theme system and all 15 cosmetic toggles. The extracted
//! `profile-card.css` drives the visuals, so the class names and the
//! `--theme-a/b/glow` custom properties must match the original exactly.
//!
//! XSS NOTE. Dioxus escapes interpolated text, as React did, so `{profile.name}`
//! is safe. What is not automatically safe is a URL in `href`/`src` or a value
//! interpolated into `style`/`class` — so:
//!   * every URL goes through the `safe_*` accessors, never the raw field;
//!   * `themeColor` resolves through `theme_for`, which can only return our own
//!     literals, so a hostile value never reaches the style attribute;
//!   * `backgroundStyle` passes `bg_style_class`, an allow-list, so it cannot
//!     inject extra classes.
//!
//! The original rendered `<img src={profile.photoUrl}>` raw
//! (PremiumProfileCard.tsx:734). That is not executable XSS, but it makes the
//! visitor's browser fetch an attacker-chosen host. Here it goes through
//! `safe_image_url`, which restricts it to http(s).
//!
//! Interactivity deferred to the animation pass: the tilt transform, cursor
//! spotlight tracking, the QR modal and the framer-motion stagger. The DOM those
//! features need is emitted so the CSS keyframes already run.

use crate::data::get_profile;
use dioxus::prelude::*;
use mega_core::profile::Profile;
use mega_core::sanitize::safe_url;
use mega_core::theme::{bg_overlay_classes, bg_style_or_default, theme_for};

#[component]
pub fn ProfileView(subdomain: String) -> Element {
    let data = use_server_future(move || get_profile(subdomain.clone()))?;

    match &*data.read_unchecked() {
        Some(Ok(Some(profile))) => {
            // page.tsx:26-28 — proDesign replaces the whole page, it is not a
            // styling option on the standard card.
            if profile.pro_design {
                rsx! { crate::ui::pro::ProProfile { profile: profile.clone() } }
            } else {
                rsx! { ProfileCard { profile: profile.clone() } }
            }
        }
        Some(Ok(None)) => rsx! { NotFound {} },
        // Never surface the error text: it can carry backend detail.
        Some(Err(_)) => rsx! { LoadFailed {} },
        None => rsx! { div { class: "ppc-loading", "Loading…" } },
    }
}

/// One floating particle. Reproduces the deterministic formula from
/// PremiumProfileCard.tsx:93-99 so the layout is identical, with no RNG.
struct Particle {
    left: u32,
    top: u32,
    size: u32,
    delay: f32,
    duration: f32,
}

fn particles() -> Vec<Particle> {
    (0u32..14)
        .map(|i| Particle {
            left: (i * 37) % 100,
            top: (i * 53) % 100,
            size: 2 + (i % 3),
            delay: (i % 7) as f32 * 0.8,
            duration: 6.0 + (i % 5) as f32 * 1.4,
        })
        .collect()
}

/// A rendered action button: gradient, label, optional sub-line, safe href.
struct Social {
    label: &'static str,
    grad: &'static str,
    href: String,
    sub: String,
}

/// Build the social buttons in the original's order
/// (PremiumProfileCard.tsx:112-119), then gmail, then custom links.
fn socials_of(p: &Profile) -> Vec<Social> {
    let mut out = Vec::new();

    let mut push = |label: &'static str, grad: &'static str, raw: &str, sub: &str| {
        if !raw.is_empty() {
            out.push(Social {
                label,
                grad,
                href: safe_url(raw, "#"),
                sub: sub.to_string(),
            });
        }
    };

    push("Telegram", "linear-gradient(145deg,#2aabee,#1e88c7)", &p.telegram, "");
    push("WhatsApp", "linear-gradient(145deg,#25d366,#128c7e)", &p.whatsapp, "");
    push("Instagram", "linear-gradient(145deg,#e1306c,#c13584)", &p.instagram, "");
    push("Facebook", "linear-gradient(145deg,#1877f2,#0d5dbf)", &p.facebook, "");
    push("GitHub", "linear-gradient(145deg,#333,#111)", &p.github, "");

    // Phone: the original strips to digits and `+` before building tel:.
    if !p.phone.is_empty() {
        let digits: String = p
            .phone
            .chars()
            .filter(|c| c.is_ascii_digit() || *c == '+')
            .collect();
        if !digits.is_empty() {
            out.push(Social {
                label: "Call",
                grad: "linear-gradient(145deg,#64748b,#334155)",
                href: safe_url(&format!("tel:{digits}"), "#"),
                sub: p.phone.clone(),
            });
        }
    }

    if !p.gmail.is_empty() {
        // Subject carries the display name; percent-encode it so a name
        // containing `&` or `#` cannot add query parameters of its own.
        let subject = percent_encode(p.display_name());
        out.push(Social {
            label: "Email Me",
            grad: "linear-gradient(145deg,#ea4335,#c62828)",
            href: safe_url(
                &format!("mailto:{}?subject=Contact%20{}", p.gmail, subject),
                "#",
            ),
            sub: p.gmail.clone(),
        });
    }

    out
}

/// Minimal percent-encoding for a mailto query value: keep unreserved
/// characters, escape everything else. Avoids a dependency for one use.
fn percent_encode(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for b in s.as_bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                out.push(*b as char)
            }
            _ => out.push_str(&format!("%{b:02X}")),
        }
    }
    out
}

#[component]
fn ProfileCard(profile: Profile) -> Element {
    let theme = theme_for(&profile.theme_color);
    // `profile.backgroundStyle || "bg-grid"` (page.tsx:31), then the overlay
    // divs that value selects (page.tsx:37-53).
    let bg_style = bg_style_or_default(&profile.background_style);
    let overlays = bg_overlay_classes(bg_style);
    let photo = profile.safe_photo_url();
    let background = profile.safe_custom_bg_url();
    let socials = socials_of(&profile);
    let links = profile.safe_custom_links();

    // Theme values are our own literals (see theme_for), so this interpolation
    // cannot carry stored input.
    let shell_style = format!(
        "--theme-a:{};--theme-b:{};--theme-glow:{}",
        theme.a, theme.b, theme.glow
    );


    let card_class = format!(
        "ppc-card{}{}{}",
        if profile.levitation_float { " ppc-levitate" } else { "" },
        if profile.neon_pulse { " ppc-neon-pulse" } else { "" },
        if profile.glassy_effect { " ppc-glassy" } else { "" },
    );

    let initial = profile
        .display_name()
        .chars()
        .next()
        .map(|c| c.to_uppercase().to_string())
        .unwrap_or_else(|| "?".to_string());

    rsx! {
        document::Title { "{profile.display_name()} · Mega" }

        // Root classes and data-theme copied from page.tsx:35.
        div {
            class: "min-h-screen relative overflow-x-hidden pt-12 pb-24 px-4 sm:px-6",
            "data-theme": "dark",

            // Background overlays are siblings of the card, not a class on the
            // root — the original renders one div per selected style.
            for cls in overlays.iter() {
                div { class: "{cls}" }
            }

            // "custom" draws the sanitised background image inline, with the
            // exact properties from page.tsx:55-65 (including opacity 0.3 and
            // a fixed attachment).
            if bg_style == "custom" && !background.is_empty() {
                div {
                    style: "position:absolute;inset:0;z-index:0;pointer-events:none;background-image:url({background});background-size:cover;background-position:center;background-attachment:fixed;opacity:0.3",
                }
            }

            div { class: "ppc-shell", style: "{shell_style}",

                // gradientBorder wraps the card in an animated gradient frame.
                div { class: if profile.gradient_border { "ppc-gb-wrap" } else { "" },

                    article { class: "{card_class}",

                        div { class: "ppc-card-glow" }

                        if profile.starfield { div { class: "ppc-starfield" } }
                        if profile.holographic_foil { div { class: "ppc-holo-foil" } }
                        if profile.scanline_effect { div { class: "ppc-scanlines" } }
                        if profile.shine_sweep { div { class: "ppc-shine-sweep" } }
                        if profile.border_beam { div { class: "ppc-beam" } }
                        // Tracking needs a pointer listener (animation pass);
                        // the element is emitted so the CSS is already in place.
                        if profile.cursor_spotlight { div { class: "ppc-spotlight" } }

                        if profile.particles_effect {
                            div { class: "ppc-particles",
                                for p in particles() {
                                    span {
                                        class: "ppc-particle",
                                        style: "left:{p.left}%;top:{p.top}%;width:{p.size}px;height:{p.size}px;animation-delay:{p.delay}s;animation-duration:{p.duration}s",
                                    }
                                }
                            }
                        }

                        // ── Avatar ──
                        div { class: "ppc-av-wrap",
                            if profile.sonar_pulse {
                                div { class: "ppc-av-sonar",
                                    div { class: "ppc-av-sonar-ring" }
                                    div { class: "ppc-av-sonar-ring" }
                                    div { class: "ppc-av-sonar-ring" }
                                }
                            }
                            div { class: "ppc-av-ring-blur" }
                            div { class: "ppc-av-ring" }
                            div { class: "ppc-av-bg" }
                            div { class: "ppc-av-inner",
                                if photo.is_empty() {
                                    div { class: "ppc-av-init", "{initial}" }
                                } else {
                                    img {
                                        class: "ppc-av-img",
                                        src: "{photo}",
                                        alt: "{profile.display_name()}",
                                        referrerpolicy: "no-referrer",
                                    }
                                }
                            }
                        }

                        // ── Name / role ──
                        h1 {
                            class: if profile.cyber_glitch { "ppc-name ppc-glitch" } else { "ppc-name" },
                            "data-text": "{profile.display_name()}",
                            "{profile.display_name()}"
                        }
                        if !profile.role.is_empty() {
                            p {
                                class: if profile.cyber_glitch { "ppc-role ppc-glitch" } else { "ppc-role" },
                                "data-text": "{profile.role}",
                                "{profile.role}"
                            }
                        }

                        div { class: "ppc-badge",
                            span { class: "ppc-badge-dot" }
                            "available for work"
                        }

                        // ── Actions ──
                        if !socials.is_empty() || !links.is_empty() {
                            div { class: "ppc-btn-wrap",

                                for s in socials.iter() {
                                    a {
                                        class: "ppc-btn",
                                        href: "{s.href}",
                                        target: "_blank",
                                        rel: "noopener noreferrer",
                                        style: "background:{s.grad}",
                                        span { class: "ppc-btn-label", "{s.label}" }
                                        if !s.sub.is_empty() {
                                            span { class: "ppc-btn-sub", "{s.sub}" }
                                        }
                                        span { class: "ppc-arrow", "→" }
                                    }
                                }

                                if !links.is_empty() {
                                    div { class: "ppc-divider",
                                        span { class: "ppc-div-line" }
                                        span { class: "ppc-div-text", "links" }
                                        span { class: "ppc-div-line" }
                                    }
                                    for (title, url) in links.iter() {
                                        a {
                                            class: "ppc-btn",
                                            href: "{url}",
                                            target: "_blank",
                                            rel: "noopener noreferrer",
                                            span { class: "ppc-btn-label", "{title}" }
                                            span { class: "ppc-arrow", "→" }
                                        }
                                    }
                                }
                            }
                        }

                    }
                }
            }

            // page.tsx:72-74 — fixed, outside the card.
            div {
                class: "fixed bottom-8 left-0 right-0 text-center font-mono text-[0.65rem] text-gray-500 tracking-[0.1em] z-10",
                "POWERED BY "
                a {
                    class: "text-gray-300 hover:text-white transition-colors duration-300",
                    href: "https://megadevs.site",
                    "MEGA DEVS"
                }
            }
        }
    }
}

/// Set the SSR response status without replacing the rendered page.
///
/// Returning `HttpError` from a component would also set the status, but the
/// renderer then emits its own error response and our styled page is lost.
/// `commit_http_status` sets the status on the streaming context while the
/// component tree still renders — which is what `notFound()` did in Next.
///
/// Server-only: during hydration on the client there is no response to stamp.
pub(crate) fn set_status(code: StatusCode) {
    #[cfg(feature = "server")]
    dioxus_fullstack::FullstackContext::commit_http_status(code, None);
    #[cfg(not(feature = "server"))]
    let _ = code;
}

#[component]
fn NotFound() -> Element {
    // Without this the page renders correctly but returns 200, so search
    // engines would index every unclaimed subdomain.
    set_status(StatusCode::NOT_FOUND);
    rsx! {
        document::Title { "Not found · Mega" }
        main { class: "ppc-empty",
            h1 { "No such profile" }
            p { "This subdomain has not been claimed." }
        }
    }
}

#[component]
fn LoadFailed() -> Element {
    // A fetch failure is a server problem, not a missing page: 503 keeps the
    // subdomain out of the index without asserting it does not exist.
    set_status(StatusCode::SERVICE_UNAVAILABLE);
    rsx! {
        document::Title { "Unavailable · Mega" }
        main { class: "ppc-empty",
            h1 { "Temporarily unavailable" }
            p { "Please try again shortly." }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn p(v: serde_json::Value) -> Profile {
        serde_json::from_value(v).unwrap()
    }

    #[test]
    fn particle_layout_is_deterministic_and_matches_the_original() {
        let ps = particles();
        assert_eq!(ps.len(), 14);
        assert_eq!(ps[0].left, 0);
        assert_eq!(ps[1].left, 37);
        assert_eq!(ps[3].left, 11); // (3*37)%100
        assert_eq!(ps[1].top, 53);
        assert_eq!(ps[2].size, 4); // 2 + (2%3)
        assert_eq!(ps[3].size, 2); // 2 + (3%3)
    }

    #[test]
    fn socials_follow_the_original_order() {
        let prof = p(json!({
            "telegram": "https://t.me/a", "whatsapp": "https://wa.me/1",
            "instagram": "https://ig.com/a", "facebook": "https://fb.com/a",
            "github": "https://github.com/a", "phone": "+20 100 123 4567",
            "gmail": "a@b.com"
        }));
        let labels: Vec<&str> = socials_of(&prof).iter().map(|s| s.label).collect();
        assert_eq!(
            labels,
            vec!["Telegram", "WhatsApp", "Instagram", "Facebook", "GitHub", "Call", "Email Me"]
        );
    }

    #[test]
    fn absent_handles_are_omitted() {
        assert!(socials_of(&p(json!({}))).is_empty());
        assert_eq!(socials_of(&p(json!({ "github": "https://x" }))).len(), 1);
    }

    /// The original stripped the phone to digits and `+` before building tel:.
    #[test]
    fn phone_is_reduced_to_dialable_characters() {
        let s = socials_of(&p(json!({ "phone": "+20 (100) 123-4567" })));
        assert_eq!(s[0].href, "tel:+201001234567");
        // The human-readable form is preserved as the sub-line.
        assert_eq!(s[0].sub, "+20 (100) 123-4567");
    }

    #[test]
    fn phone_with_no_digits_is_dropped() {
        assert!(socials_of(&p(json!({ "phone": "n/a" }))).is_empty());
    }

    /// A name containing `&` or `#` must not be able to add mailto parameters.
    #[test]
    fn mailto_subject_is_percent_encoded() {
        let s = socials_of(&p(json!({ "gmail": "a@b.com", "name": "A&B #1" })));
        assert_eq!(s[0].href, "mailto:a@b.com?subject=Contact%20A%26B%20%231");
        assert!(!s[0].href.contains("&subject"));
    }

    /// Hostile handles must still produce an inert href.
    #[test]
    fn hostile_handles_are_neutralised() {
        let s = socials_of(&p(json!({
            "telegram": "javascript:alert(1)",
            "github": "java\nscript:alert(1)"
        })));
        assert_eq!(s.len(), 2);
        for entry in s {
            assert_eq!(entry.href, "#", "{} survived sanitisation", entry.label);
        }
    }

    #[test]
    fn percent_encode_keeps_unreserved_characters() {
        assert_eq!(percent_encode("AZaz09-_.~"), "AZaz09-_.~");
        assert_eq!(percent_encode(" "), "%20");
        assert_eq!(percent_encode("&"), "%26");
        assert_eq!(percent_encode("#"), "%23");
    }
}
