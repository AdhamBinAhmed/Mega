//! The "pro design" alternate profile layout — port of
//! `app/components/pro/proData.ts`.
//!
//! Reached when a profile sets `proDesign: true`. Builds the identity block and
//! the "Connect" link grid from the stored fields, applying the same
//! per-platform href construction the original did.
//!
//! Every href here is produced then passed through [`crate::sanitize::safe_url`]
//! at the render site, so a hostile stored value cannot reach an `href`.

use crate::profile::Profile;

/// Identity block that fills the pro Hero / Nav / footer.
#[derive(Debug, Clone, PartialEq)]
pub struct Identity {
    pub name: String,
    pub role: String,
    pub photo_url: String,
}

/// One entry in the Connect grid.
#[derive(Debug, Clone, PartialEq)]
pub struct LinkNode {
    pub key: String,
    pub label: String,
    /// Sub-line under the label.
    pub detail: String,
    pub href: String,
    /// CSS custom-property NAME (e.g. "--green"), not a colour value. Only ever
    /// one of our own literals, so it is safe to interpolate into a style.
    pub accent: &'static str,
}

/// Mirrors `buildIdentity`: name falls back to "Your Name", the rest to empty.
pub fn build_identity(p: &Profile) -> Identity {
    Identity {
        name: if p.name.is_empty() { "Your Name".to_string() } else { p.name.clone() },
        role: p.role.clone(),
        photo_url: p.photo_url.clone(),
    }
}

/// Mirrors `buildLinks`, including per-platform href construction:
///   * whatsapp — an http(s) value is kept, otherwise digits become wa.me
///   * gmail    — prefixed with `mailto:` unless already present
///   * phone    — prefixed with `tel:` unless already present, whitespace dropped
///   * others   — used as stored
///
/// Order is load-bearing: it is the order the grid renders in.
pub fn build_links(p: &Profile) -> Vec<LinkNode> {
    let mut nodes: Vec<LinkNode> = Vec::new();

    let mut push = |key: &str, label: &str, detail: String, raw: &str, accent: &'static str, href: String| {
        if raw.trim().is_empty() {
            return;
        }
        nodes.push(LinkNode {
            key: key.to_string(),
            label: label.to_string(),
            detail,
            href,
            accent,
        });
    };

    let github = p.github.trim().to_string();
    push("github", "GitHub", "open-source & code".into(), &p.github, "--text", github);

    let whatsapp = {
        let v = p.whatsapp.trim();
        if v.starts_with("http") {
            v.to_string()
        } else {
            let digits: String = v.chars().filter(char::is_ascii_digit).collect();
            format!("https://wa.me/{digits}")
        }
    };
    push("whatsapp", "WhatsApp", "let's talk".into(), &p.whatsapp, "--green", whatsapp);

    let instagram = p.instagram.trim().to_string();
    push("instagram", "Instagram", "photos & moments".into(), &p.instagram, "--magenta", instagram);

    let telegram = p.telegram.trim().to_string();
    push("telegram", "Telegram", "message me".into(), &p.telegram, "--indigo", telegram);

    let facebook = p.facebook.trim().to_string();
    push("facebook", "Facebook", "on the socials".into(), &p.facebook, "--indigo", facebook);

    let gmail = {
        let v = p.gmail.trim();
        if v.starts_with("mailto:") { v.to_string() } else { format!("mailto:{v}") }
    };
    let gmail_detail = if p.gmail.trim().is_empty() {
        "get in touch".to_string()
    } else {
        p.gmail.clone()
    };
    push("gmail", "Email", gmail_detail, &p.gmail, "--cyan", gmail);

    let phone = {
        let v = p.phone.trim();
        if v.starts_with("tel:") {
            v.to_string()
        } else {
            let compact: String = v.chars().filter(|c| !c.is_whitespace()).collect();
            format!("tel:{compact}")
        }
    };
    let phone_detail = if p.phone.trim().is_empty() {
        "give me a ring".to_string()
    } else {
        p.phone.clone()
    };
    push("phone", "Call", phone_detail, &p.phone, "--amber", phone);

    // Custom links keep their stored order; rows with a blank url are skipped,
    // matching `if (!l || !l.url?.trim()) return;`.
    for (i, l) in p.custom_links.iter().enumerate() {
        let url = l.url.trim();
        if url.is_empty() {
            continue;
        }
        let id = if l.id.is_empty() { i.to_string() } else { l.id.clone() };
        let title = l.title.trim();
        nodes.push(LinkNode {
            key: format!("custom-{id}"),
            label: if title.is_empty() { "Link".to_string() } else { title.to_string() },
            detail: "custom link".to_string(),
            href: url.to_string(),
            accent: "--violet",
        });
    }

    nodes
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn p(v: serde_json::Value) -> Profile {
        serde_json::from_value(v).unwrap()
    }

    #[test]
    fn identity_falls_back_like_the_original() {
        let id = build_identity(&p(json!({})));
        assert_eq!(id.name, "Your Name");
        assert_eq!(id.role, "");
        assert_eq!(id.photo_url, "");

        let id = build_identity(&p(json!({ "name": "Adham", "role": "Dev" })));
        assert_eq!(id.name, "Adham");
        assert_eq!(id.role, "Dev");
    }

    #[test]
    fn empty_profile_yields_no_links() {
        assert!(build_links(&p(json!({}))).is_empty());
    }

    #[test]
    fn link_order_matches_the_original_grid() {
        let prof = p(json!({
            "github": "https://github.com/a", "whatsapp": "201001234567",
            "instagram": "https://ig/a", "telegram": "https://t.me/a",
            "facebook": "https://fb/a", "gmail": "a@b.com", "phone": "+20 100 123"
        }));
        let keys: Vec<String> = build_links(&prof).iter().map(|n| n.key.clone()).collect();
        assert_eq!(
            keys,
            vec!["github", "whatsapp", "instagram", "telegram", "facebook", "gmail", "phone"]
        );
    }

    #[test]
    fn whatsapp_digits_become_a_wa_me_url() {
        let n = build_links(&p(json!({ "whatsapp": "+20 (100) 123-4567" })));
        assert_eq!(n[0].href, "https://wa.me/201001234567");
    }

    #[test]
    fn whatsapp_http_value_is_kept_as_is() {
        let n = build_links(&p(json!({ "whatsapp": "https://wa.me/999" })));
        assert_eq!(n[0].href, "https://wa.me/999");
    }

    #[test]
    fn gmail_and_phone_are_prefixed_only_once() {
        let n = build_links(&p(json!({ "gmail": "a@b.com", "phone": "+20 100" })));
        assert_eq!(n[0].href, "mailto:a@b.com");
        assert_eq!(n[1].href, "tel:+20100");

        let n = build_links(&p(json!({ "gmail": "mailto:a@b.com", "phone": "tel:+20100" })));
        assert_eq!(n[0].href, "mailto:a@b.com");
        assert_eq!(n[1].href, "tel:+20100");
    }

    #[test]
    fn detail_line_shows_the_contact_when_present() {
        let n = build_links(&p(json!({ "gmail": "a@b.com" })));
        assert_eq!(n[0].detail, "a@b.com");
        // and the placeholder when the field is blank — which also means the
        // node is skipped entirely, so the placeholder is unreachable in
        // practice. Asserted to document the original's behaviour.
        assert!(build_links(&p(json!({ "gmail": "   " }))).is_empty());
    }

    #[test]
    fn custom_links_append_with_stable_keys() {
        let n = build_links(&p(json!({
            "customLinks": [
                { "id": "abc", "title": "Blog", "url": "https://blog" },
                { "id": "", "title": "", "url": "https://x" },
                { "id": "skip", "title": "Blank", "url": "   " }
            ]
        })));
        assert_eq!(n.len(), 2, "the blank-url row must be skipped");
        assert_eq!(n[0].key, "custom-abc");
        assert_eq!(n[0].label, "Blog");
        // Missing id falls back to the index; missing title to "Link".
        assert_eq!(n[1].key, "custom-1");
        assert_eq!(n[1].label, "Link");
    }

    /// Accent is a CSS custom-property NAME, never a colour value, so it can
    /// only ever be one of our literals.
    #[test]
    fn accents_are_property_names_from_a_fixed_set() {
        let prof = p(json!({
            "github": "x", "whatsapp": "1", "instagram": "x", "telegram": "x",
            "facebook": "x", "gmail": "a@b", "phone": "1",
            "customLinks": [{ "id": "1", "title": "t", "url": "https://x" }]
        }));
        for n in build_links(&prof) {
            assert!(n.accent.starts_with("--"), "{} accent not a var name", n.key);
            assert!(
                ["--text", "--green", "--magenta", "--indigo", "--cyan", "--amber", "--violet"]
                    .contains(&n.accent),
                "unexpected accent {}", n.accent
            );
        }
    }
}
