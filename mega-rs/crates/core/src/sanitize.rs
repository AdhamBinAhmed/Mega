//! URL sanitization — a direct port of `app/lib/sanitizeUrl.ts`.
//!
//! User link/background URLs come from Firestore (profiles, sites) and are
//! rendered on PUBLIC pages, so an attacker-stored `javascript:` / `data:` URI
//! would be stored XSS. Dioxus does NOT sanitize href any more than React did,
//! so the scheme is gated here before it ever reaches an `<a href>` or a CSS
//! `url(...)`.
//!
//! Behaviour is intentionally identical to the TypeScript original; the tests
//! below encode that contract so a future refactor cannot silently widen it.

/// Schemes we are willing to put in an href.
const SAFE_SCHEMES: [&str; 4] = ["http", "https", "mailto", "tel"];

/// Browsers strip tab/newline/other C0 control chars out of URLs before acting
/// on them (so `java\nscript:` becomes `javascript:`). We strip the same set
/// first, so the scheme we test is the scheme the browser will actually run.
fn strip(raw: &str) -> String {
    raw.chars()
        .filter(|c| (*c as u32) >= 0x20)
        .collect::<String>()
        .trim()
        .to_string()
}

/// Site-relative or in-page link. A leading `//` is deliberately NOT treated as
/// relative: it is protocol-relative and would load from a foreign origin.
fn is_relative(url: &str) -> bool {
    if let Some(rest) = url.strip_prefix('/') {
        return !rest.starts_with('/');
    }
    url.starts_with('#') || url.starts_with("./") || url.starts_with("../")
}

/// Mirrors `/^[a-zA-Z][a-zA-Z0-9+.-]*:/` — does this URL carry an explicit
/// scheme? Hand-rolled rather than regex so the character class stays exact.
fn has_scheme(url: &str) -> bool {
    let mut chars = url.chars();
    match chars.next() {
        Some(c) if c.is_ascii_alphabetic() => {}
        _ => return false,
    }
    for c in chars {
        if c == ':' {
            return true;
        }
        if !(c.is_ascii_alphanumeric() || c == '+' || c == '.' || c == '-') {
            return false;
        }
    }
    false
}

/// Returns a safe href. Allows http(s), mailto, tel and site-relative/anchor
/// links; everything else (javascript:, data:, vbscript:, …) collapses to the
/// fallback so it is inert when clicked.
pub fn safe_url(raw: &str, fallback: &str) -> String {
    let url = strip(raw);
    if url.is_empty() {
        return fallback.to_string();
    }

    if is_relative(&url) {
        return url;
    }

    if has_scheme(&url) {
        return match url::Url::parse(&url) {
            // `Url::scheme()` is already lowercased and excludes the ':'.
            Ok(parsed) if SAFE_SCHEMES.contains(&parsed.scheme()) => url,
            _ => fallback.to_string(),
        };
    }

    // No scheme and not clearly relative (e.g. "example.com/path"): treat as
    // https so it is a normal outbound link rather than something exotic.
    format!("https://{url}")
}

/// `safe_url` with the default `#` fallback, matching the TS default parameter.
pub fn safe_url_default(raw: &str) -> String {
    safe_url(raw, "#")
}

/// Returns a URL safe to interpolate into a CSS `url(...)` background, or ""
/// when it is not a plain http(s) URL. Also rejects characters that could
/// break out of the url() wrapper and inject extra CSS.
pub fn safe_bg_url(raw: &str) -> String {
    let url = strip(raw);
    let lower = url.to_ascii_lowercase();
    if !(lower.starts_with("http://") || lower.starts_with("https://")) {
        return String::new();
    }
    if url.contains(['"', '\'', '(', ')', '\\', '<', '>']) {
        return String::new();
    }
    url
}

/// Returns a safe HTTP(S) image URL, or an empty string.
pub fn safe_image_url(raw: &str) -> String {
    let url = strip(raw);
    match url::Url::parse(&url) {
        Ok(parsed) if parsed.scheme() == "http" || parsed.scheme() == "https" => url,
        _ => String::new(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn allows_plain_http_and_https() {
        assert_eq!(safe_url_default("https://example.com"), "https://example.com");
        assert_eq!(safe_url_default("http://example.com"), "http://example.com");
    }

    #[test]
    fn allows_mailto_and_tel() {
        assert_eq!(safe_url_default("mailto:a@b.com"), "mailto:a@b.com");
        assert_eq!(safe_url_default("tel:+123456"), "tel:+123456");
    }

    #[test]
    fn blocks_javascript_and_data_and_vbscript() {
        assert_eq!(safe_url_default("javascript:alert(1)"), "#");
        assert_eq!(safe_url_default("data:text/html,<script>"), "#");
        assert_eq!(safe_url_default("vbscript:msgbox"), "#");
    }

    /// The reason `strip` exists: browsers remove C0 control chars before
    /// acting on a URL, so this must be seen as `javascript:`, not an
    /// unknown-scheme string that falls through to the https:// branch.
    #[test]
    fn blocks_control_char_obfuscated_javascript() {
        assert_eq!(safe_url_default("java\nscript:alert(1)"), "#");
        assert_eq!(safe_url_default("java\tscript:alert(1)"), "#");
        assert_eq!(safe_url_default("\u{0001}javascript:alert(1)"), "#");
    }

    #[test]
    fn keeps_relative_and_anchor_links() {
        assert_eq!(safe_url_default("/about"), "/about");
        assert_eq!(safe_url_default("#section"), "#section");
        assert_eq!(safe_url_default("./x"), "./x");
        assert_eq!(safe_url_default("../x"), "../x");
    }

    /// `//evil.com` is protocol-relative, not site-relative: it must not be
    /// mistaken for a local path.
    #[test]
    fn rejects_protocol_relative_as_relative() {
        let out = safe_url_default("//evil.com");
        assert_ne!(out, "//evil.com");
        assert_eq!(out, "https:////evil.com");
    }

    #[test]
    fn schemeless_host_becomes_https() {
        assert_eq!(safe_url_default("example.com/path"), "https://example.com/path");
    }

    #[test]
    fn empty_and_whitespace_use_fallback() {
        assert_eq!(safe_url_default(""), "#");
        assert_eq!(safe_url_default("   "), "#");
        assert_eq!(safe_url("", "/home"), "/home");
    }

    #[test]
    fn bg_url_requires_http_scheme() {
        assert_eq!(safe_bg_url("https://cdn.example/a.png"), "https://cdn.example/a.png");
        assert_eq!(safe_bg_url("data:image/png;base64,AAAA"), "");
        assert_eq!(safe_bg_url("/local.png"), "");
    }

    /// These characters would terminate the `url(...)` wrapper and let the
    /// stored value inject arbitrary extra CSS declarations.
    #[test]
    fn bg_url_rejects_css_breakout_chars() {
        assert_eq!(safe_bg_url("https://x/a.png\")test{color:red}"), "");
        assert_eq!(safe_bg_url("https://x/a'.png"), "");
        assert_eq!(safe_bg_url("https://x/a(.png"), "");
        assert_eq!(safe_bg_url("https://x/a\\.png"), "");
        assert_eq!(safe_bg_url("https://x/a<.png"), "");
    }

    #[test]
    fn image_url_requires_absolute_http() {
        assert_eq!(safe_image_url("https://x/a.png"), "https://x/a.png");
        assert_eq!(safe_image_url("javascript:alert(1)"), "");
        assert_eq!(safe_image_url("/rel.png"), "");
        assert_eq!(safe_image_url(""), "");
    }
}
