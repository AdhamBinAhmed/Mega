//! The profile document — the shape stored at `profiles/{subdomain}` and
//! rendered on public pages.
//!
//! Ported from the write payload in `app/dashboard/page.tsx` and the `Profile`
//! interface in `app/components/PremiumProfileCard.tsx`.
//!
//! TOLERANCE IS DELIBERATE. These documents live in Firestore and were written
//! over time by a TypeScript app whose interface declared every field optional
//! (`[key: string]: any`). Real documents are therefore missing fields, and a
//! public profile page must still render. So:
//!   * every field is `#[serde(default)]` — a missing key is "" / false / empty
//!     rather than a deserialization failure that would blank the page;
//!   * field names keep their stored camelCase via `rename`;
//!   * `#[serde(deny_unknown_fields)]` is deliberately NOT used — unknown keys
//!     in older documents must be ignored, not fatal.
//!
//! NOTE: the 31-key allow-list in `firestore.rules` constrains what can be
//! *written*; this struct is about what can be *read back*, which must stay
//! strictly more permissive.

use serde::{Deserialize, Serialize};

/// One user-added link row. `url` is NOT trusted — pass it through
/// [`crate::sanitize::safe_url`] before putting it in an href.
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
pub struct CustomLink {
    #[serde(default)]
    pub id: String,
    #[serde(default)]
    pub title: String,
    #[serde(default)]
    pub url: String,
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
pub struct Profile {
    #[serde(default)]
    pub uid: String,
    #[serde(default)]
    pub name: String,
    /// Job title / tagline shown under the name. NOT a permission role —
    /// this app has no privilege system.
    #[serde(default)]
    pub role: String,

    #[serde(default, rename = "photoUrl")]
    pub photo_url: String,
    #[serde(default, rename = "customBgUrl")]
    pub custom_bg_url: String,

    // ── Social handles / contact ──
    #[serde(default)]
    pub telegram: String,
    #[serde(default)]
    pub github: String,
    #[serde(default)]
    pub phone: String,
    #[serde(default)]
    pub instagram: String,
    #[serde(default)]
    pub facebook: String,
    #[serde(default)]
    pub whatsapp: String,
    #[serde(default)]
    pub gmail: String,

    // ── Presentation ──
    #[serde(default, rename = "backgroundStyle")]
    pub background_style: String,
    #[serde(default, rename = "themeColor")]
    pub theme_color: String,

    // ── Cosmetic toggles ──
    #[serde(default, rename = "proDesign")]
    pub pro_design: bool,
    #[serde(default, rename = "glassyEffect")]
    pub glassy_effect: bool,
    #[serde(default, rename = "cursorSpotlight")]
    pub cursor_spotlight: bool,
    #[serde(default, rename = "tiltEffect")]
    pub tilt_effect: bool,
    #[serde(default, rename = "particlesEffect")]
    pub particles_effect: bool,
    #[serde(default, rename = "gradientBorder")]
    pub gradient_border: bool,
    #[serde(default, rename = "holographicFoil")]
    pub holographic_foil: bool,
    #[serde(default, rename = "cyberGlitch")]
    pub cyber_glitch: bool,
    #[serde(default, rename = "levitationFloat")]
    pub levitation_float: bool,
    #[serde(default, rename = "neonPulse")]
    pub neon_pulse: bool,
    #[serde(default, rename = "sonarPulse")]
    pub sonar_pulse: bool,
    #[serde(default, rename = "scanlineEffect")]
    pub scanline_effect: bool,
    #[serde(default, rename = "shineSweep")]
    pub shine_sweep: bool,
    #[serde(default, rename = "borderBeam")]
    pub border_beam: bool,
    #[serde(default)]
    pub starfield: bool,

    #[serde(default, rename = "customLinks")]
    pub custom_links: Vec<CustomLink>,

    #[serde(default, rename = "updatedAt")]
    pub updated_at: String,
}

impl Profile {
    /// Display name with the same fallback `buildIdentity()` used.
    pub fn display_name(&self) -> &str {
        if self.name.is_empty() {
            "Your Name"
        } else {
            &self.name
        }
    }

    /// Avatar URL, scheme-checked. Empty string when absent or unsafe.
    pub fn safe_photo_url(&self) -> String {
        crate::sanitize::safe_image_url(&self.photo_url)
    }

    /// Background image URL safe to interpolate into a CSS `url(...)`.
    pub fn safe_custom_bg_url(&self) -> String {
        crate::sanitize::safe_bg_url(&self.custom_bg_url)
    }

    /// Custom links with every href scheme-checked. Links whose URL collapses
    /// to the inert fallback are still returned (the original rendered them as
    /// `#`), so the row count on the page is unchanged.
    pub fn safe_custom_links(&self) -> Vec<(String, String)> {
        self.custom_links
            .iter()
            .map(|l| (l.title.clone(), crate::sanitize::safe_url(&l.url, "#")))
            .collect()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    /// The critical tolerance property: a nearly-empty document must still
    /// deserialize, because public pages render whatever is stored.
    #[test]
    fn empty_document_deserializes_with_defaults() {
        let p: Profile = serde_json::from_value(json!({})).unwrap();
        assert_eq!(p.name, "");
        assert_eq!(p.display_name(), "Your Name");
        assert!(!p.pro_design);
        assert!(p.custom_links.is_empty());
    }

    /// Documents written by older versions carry keys this struct does not
    /// know. Those must be ignored, never fatal.
    #[test]
    fn unknown_fields_are_ignored_not_fatal() {
        let p: Profile = serde_json::from_value(json!({
            "name": "Adham",
            "someRetiredField": 123,
            "anotherOldKey": { "nested": true }
        }))
        .unwrap();
        assert_eq!(p.name, "Adham");
    }

    #[test]
    fn camel_case_keys_map_to_snake_case_fields() {
        let p: Profile = serde_json::from_value(json!({
            "photoUrl": "https://x/a.png",
            "customBgUrl": "https://x/bg.png",
            "backgroundStyle": "bg-aurora",
            "themeColor": "purple",
            "proDesign": true,
            "holographicFoil": true,
            "updatedAt": "2026-11-02T00:00:00.000Z"
        }))
        .unwrap();
        assert_eq!(p.photo_url, "https://x/a.png");
        assert_eq!(p.custom_bg_url, "https://x/bg.png");
        assert_eq!(p.background_style, "bg-aurora");
        assert_eq!(p.theme_color, "purple");
        assert!(p.pro_design);
        assert!(p.holographic_foil);
        assert_eq!(p.updated_at, "2026-11-02T00:00:00.000Z");
    }

    #[test]
    fn custom_links_round_trip() {
        let p: Profile = serde_json::from_value(json!({
            "customLinks": [
                { "id": "1", "title": "Blog", "url": "https://blog.example" },
                { "id": "2", "title": "Partial" }
            ]
        }))
        .unwrap();
        assert_eq!(p.custom_links.len(), 2);
        assert_eq!(p.custom_links[0].title, "Blog");
        // A row missing `url` must not fail the whole document.
        assert_eq!(p.custom_links[1].url, "");
    }

    /// Stored XSS is the live threat for these documents: they are public and
    /// attacker-writable by their owner. Every URL accessor must neutralise a
    /// `javascript:` payload.
    #[test]
    fn stored_javascript_urls_are_neutralised() {
        let p: Profile = serde_json::from_value(json!({
            "photoUrl": "javascript:alert(1)",
            "customBgUrl": "javascript:alert(1)",
            "customLinks": [{ "id": "1", "title": "x", "url": "javascript:alert(1)" }]
        }))
        .unwrap();
        assert_eq!(p.safe_photo_url(), "");
        assert_eq!(p.safe_custom_bg_url(), "");
        assert_eq!(p.safe_custom_links(), vec![("x".to_string(), "#".to_string())]);
    }

    /// The control-character evasion must be caught through the accessors too,
    /// not just when calling sanitize directly.
    #[test]
    fn control_char_evasion_is_caught_through_accessors() {
        let p: Profile = serde_json::from_value(json!({
            "customLinks": [{ "id": "1", "title": "t", "url": "java\nscript:alert(1)" }]
        }))
        .unwrap();
        assert_eq!(p.safe_custom_links()[0].1, "#");
    }

    #[test]
    fn css_breakout_in_background_is_rejected() {
        let p: Profile = serde_json::from_value(json!({
            "customBgUrl": "https://x/a.png\")} body{display:none}"
        }))
        .unwrap();
        assert_eq!(p.safe_custom_bg_url(), "");
    }

    #[test]
    fn legitimate_values_survive_sanitisation() {
        let p: Profile = serde_json::from_value(json!({
            "photoUrl": "https://res.cloudinary.com/x/image/upload/a.png",
            "customBgUrl": "https://res.cloudinary.com/x/image/upload/bg.png",
            "customLinks": [{ "id": "1", "title": "Site", "url": "example.com" }]
        }))
        .unwrap();
        assert_eq!(p.safe_photo_url(), "https://res.cloudinary.com/x/image/upload/a.png");
        assert_eq!(p.safe_custom_bg_url(), "https://res.cloudinary.com/x/image/upload/bg.png");
        // Schemeless input is promoted to https, matching the TS behaviour.
        assert_eq!(p.safe_custom_links()[0].1, "https://example.com");
    }
}
