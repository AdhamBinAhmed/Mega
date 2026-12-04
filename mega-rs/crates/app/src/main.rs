//! Mega — Dioxus fullstack entrypoint.
//!
//! Target shape (decided 2026-11-02): full-stack Dioxus, deployed to Vercel via
//! the container runtime. `dioxus-vercel` is NOT usable here — it only uploads a
//! client-side static bundle and explicitly does not support fullstack apps with
//! server functions, which this app needs for request-time Firestore reads and
//! wildcard subdomain routing. See Dockerfile.vercel.
//!
//! API verified against dioxus 0.7.10 by compiling, not from memory.

mod data;
mod write;
mod ui;

use dioxus::prelude::*;

/// Application routes.
///
/// `/:subdomain` is reached two ways: directly, and via the host rewrite in
/// [`server::subdomain_rewrite`] which maps `<name>.megadevs.site/` onto
/// `/<name>`. That mirrors the Next middleware this replaces.
#[derive(Routable, Clone, PartialEq, Debug)]
pub enum Route {
    // `Shell` wraps every route with the global chrome. It MUST be a layout
    // rather than a sibling of `Router`: the navbar reads the current route to
    // decide whether to show itself, and `use_route` panics outside a Router
    // descendant.
    #[layout(Shell)]
    // Concrete paths must precede the `/:subdomain` catch-all, or they would be
    // swallowed by it and resolved as profile lookups.
    #[route("/")]
    Home {},
    #[route("/works")]
    Works {},
    #[route("/history")]
    History {},
    #[route("/palestine")]
    Palestine {},
    #[route("/login")]
    Login {},
    #[route("/dashboard")]
    Dashboard {},
    #[route("/builder")]
    Builder {},
    #[route("/site/:slug")]
    SitePage { slug: String },
    // The original used an optional catch-all `[[...page]]` and 404'd on more
    // than one segment, so a single extra segment is the whole reachable set.
    #[route("/site/:slug/:page")]
    SitePageAt { slug: String, page: String },
    #[route("/:subdomain")]
    ProfilePage { subdomain: String },
}

fn main() {
    #[cfg(feature = "server")]
    server::main();

    #[cfg(not(feature = "server"))]
    dioxus::launch(App);
}

// Stylesheets carried over from the Next app. `profile-card.css` was extracted
// verbatim out of the inline <style> block in PremiumProfileCard.tsx — that
// block had zero template interpolations, so moving it to a real stylesheet is
// lossless and lets the browser cache it.
// Compiled by `node mega-rs/build-tailwind.mjs`, which runs the project's
// EXISTING Tailwind 4.2.4 over app/globals.css plus the Rust sources. It
// therefore already contains globals.css (tokens + base layer), so that file is
// not linked separately.
const TAILWIND_CSS: Asset = asset!("/assets/css/tailwind.css");
const BG_CSS: Asset = asset!("/assets/css/subdomain-bg.css");
const PROFILE_CARD_CSS: Asset = asset!("/assets/css/profile-card.css");
const PRO_DESIGN_CSS: Asset = asset!("/assets/css/pro-design.css");
const CANVAS_BUTTONS_CSS: Asset = asset!("/assets/css/canvas-buttons.css");
// Page-level sheets. Each was an inline <style> block in its page component
// (works 227 lines, history 336, palestine 198), all free of template
// interpolation, so extracting them is lossless and makes them cacheable.
const PAGE_CSS: Asset = asset!("/assets/css/page.css");
const WORKS_CSS: Asset = asset!("/assets/css/works.css");
const HISTORY_CSS: Asset = asset!("/assets/css/history.css");
const PALESTINE_CSS: Asset = asset!("/assets/css/palestine.css");
const NAVBAR_CSS: Asset = asset!("/assets/css/navbar.css");
const LOGIN_CSS: Asset = asset!("/assets/css/login.css");
const DASHBOARD_CSS: Asset = asset!("/assets/css/dashboard.css");
const BUILDER_CSS: Asset = asset!("/assets/css/builder.css");

// Firebase Auth bridge. The SDK bundles themselves are declared in ui::auth,
// which passes their hashed URLs to the bridge for dynamic import.
const MEGA_AUTH_JS: Asset = asset!("/assets/js/mega-auth.js");
// Cloudinary bridge — same unsigned preset and endpoint as the original.
const MEGA_UPLOAD_JS: Asset = asset!("/assets/js/mega-upload.js");
// Pointer/scroll effects replacing the framer-motion behaviours.
const MEGA_EFFECTS_JS: Asset = asset!("/assets/js/mega-effects.js");
const DEVMEGA_CSS: Asset = asset!("/assets/css/DevMegaAd.css");
// Styles for the chrome whose originals used inline styles + framer-motion;
// animated by the CSS custom properties mega-effects.js publishes.
const CHROME_CSS: Asset = asset!("/assets/css/chrome.css");

#[component]
fn App() -> Element {
    ui::lang::provide_lang();
    rsx! {
        document::Title { "Mega" }
        document::Stylesheet { href: TAILWIND_CSS }
        // Background style classes (bg-grid, bg-aurora, …) are applied by name
        // from the stored `backgroundStyle` / `bgStyle` field, so this sheet is
        // needed by both the profile and site views.
        document::Stylesheet { href: BG_CSS }
        document::Stylesheet { href: PROFILE_CARD_CSS }
        document::Stylesheet { href: PRO_DESIGN_CSS }
        document::Stylesheet { href: CANVAS_BUTTONS_CSS }
        document::Stylesheet { href: PAGE_CSS }
        document::Stylesheet { href: WORKS_CSS }
        document::Stylesheet { href: HISTORY_CSS }
        document::Stylesheet { href: PALESTINE_CSS }
        document::Stylesheet { href: NAVBAR_CSS }
        document::Stylesheet { href: LOGIN_CSS }
        document::Stylesheet { href: DASHBOARD_CSS }
        document::Stylesheet { href: BUILDER_CSS }
        document::Stylesheet { href: DEVMEGA_CSS }
        document::Stylesheet { href: CHROME_CSS }
        // Bridges to the vendored Firebase SDK, Cloudinary, and the
        // pointer/scroll effects. Served from our own origin, so
        // `script-src 'self'` needs no relaxing.
        document::Script { r#type: "module", src: MEGA_AUTH_JS }
        document::Script { r#type: "module", src: MEGA_UPLOAD_JS }
        document::Script { r#type: "module", src: MEGA_EFFECTS_JS }
        // Global chrome lives in the `Shell` layout route below, not here: the
        // navbar reads the current route, and `use_route` panics outside a
        // Router descendant.
        Router::<Route> {}
    }
}

/// Layout wrapping every route, matching `layout.tsx` which mounted
/// LoadingScreen, MouseTracker and Navbar around `children`.
#[component]
fn Shell() -> Element {
    rsx! {
        ui::chrome::LoadingScreen {}
        ui::chrome::MouseTracker {}
        ui::navbar::Navbar {}
        Outlet::<Route> {}
    }
}

#[component]
fn Home() -> Element {
    rsx! { ui::pages::HomePage {} }
}

#[component]
fn Works() -> Element {
    rsx! { ui::pages::WorksPage {} }
}

#[component]
fn History() -> Element {
    rsx! { ui::pages::HistoryPage {} }
}

#[component]
fn Palestine() -> Element {
    rsx! { ui::pages::PalestinePage {} }
}

#[component]
fn Login() -> Element {
    rsx! { ui::login::LoginPage {} }
}

#[component]
fn Dashboard() -> Element {
    rsx! { ui::dashboard::DashboardPage {} }
}

#[component]
fn Builder() -> Element {
    rsx! { ui::builder::BuilderPage {} }
}

#[component]
fn ProfilePage(subdomain: String) -> Element {
    rsx! { ui::profile::ProfileView { subdomain } }
}

#[component]
fn SitePage(slug: String) -> Element {
    rsx! { ui::site::SiteView { slug, page: None } }
}

#[component]
fn SitePageAt(slug: String, page: String) -> Element {
    rsx! { ui::site::SiteView { slug, page: Some(page) } }
}

#[cfg(feature = "server")]
mod server {
    use super::App;
    use axum::{
        body::Body,
        extract::Request,
        http::{header, HeaderValue, StatusCode, Uri},
        middleware::{self, Next},
        response::Response,
    };
    use std::collections::HashMap;
    use std::sync::Mutex;
    use std::time::{Duration, Instant};

    const ROOT_DOMAIN: &str = "megadevs.site";

    // ── Rate limiting (port of proxy.ts) ────────────────────────────────────
    // Same bounded, process-local design as the original, with the same caveat:
    // on a serverless host each instance keeps its own counters, so the cap is
    // per-instance rather than global. Vercel's container runtime scales to
    // zero and reuses warm instances, so this is a backstop, not a guarantee.
    // A shared store (Redis/Upstash) is required for a strict global limit.
    const RATE_WINDOW: Duration = Duration::from_secs(60);
    const RATE_MAX: usize = 50;
    const RATE_MAX_KEYS: usize = 10_000;

    static IP_HITS: Mutex<Option<HashMap<String, Vec<Instant>>>> = Mutex::new(None);

    fn client_ip(req: &Request<Body>) -> String {
        let h = req.headers();
        // Platform-set headers first: these are set by the edge and cannot be
        // spoofed by the client.
        for key in ["x-nf-client-connection-ip", "x-vercel-forwarded-for"] {
            if let Some(v) = h.get(key).and_then(|v| v.to_str().ok()) {
                let v = v.trim();
                if !v.is_empty() {
                    return v.to_string();
                }
            }
        }
        // Fall back to the LAST x-forwarded-for entry: proxies append their
        // verified peer address, so leading values may be client-supplied.
        h.get("x-forwarded-for")
            .and_then(|v| v.to_str().ok())
            .and_then(|v| v.rsplit(',').next())
            .map(|v| v.trim().to_string())
            .filter(|v| !v.is_empty())
            .unwrap_or_else(|| "unknown".to_string())
    }

    fn is_rate_limited(ip: &str) -> bool {
        let mut guard = IP_HITS.lock().unwrap_or_else(|e| e.into_inner());
        let map = guard.get_or_insert_with(HashMap::new);
        let now = Instant::now();

        let existed = map.contains_key(ip);
        let hits = map.entry(ip.to_string()).or_default();
        hits.retain(|t| now.duration_since(*t) < RATE_WINDOW);

        // Do not append past the cap: one abusive key must not grow forever.
        if hits.len() >= RATE_MAX {
            return true;
        }
        hits.push(now);

        // Bound total keys. Evicting an arbitrary entry is acceptable for a
        // backstop; it only ever loses history, never blocks a new client.
        if !existed && map.len() > RATE_MAX_KEYS {
            if let Some(victim) = map.keys().find(|k| k.as_str() != ip).cloned() {
                map.remove(&victim);
            }
        }
        false
    }

    async fn rate_limit(req: Request<Body>, next: Next) -> Response {
        let ip = client_ip(&req);
        if is_rate_limited(&ip) {
            // Structured so platform log search can alert on it; a silent
            // throttle leaves abuse invisible after the fact.
            eprintln!(
                r#"{{"event":"rate_limit_block","ip":"{}","path":"{}"}}"#,
                ip,
                req.uri().path()
            );
            return Response::builder()
                .status(StatusCode::TOO_MANY_REQUESTS)
                .header(header::RETRY_AFTER, "60")
                .header(header::CACHE_CONTROL, "no-store")
                .body(Body::from("Too Many Requests"))
                .expect("static response must build");
        }
        next.run(req).await
    }

    // ── Subdomain rewrite (port of proxy.ts) ────────────────────────────────

    /// Extract a claimable subdomain from a Host header value.
    fn subdomain_of(host: &str) -> Option<String> {
        // Strip any port, lowercase, drop a trailing root dot.
        let host = host.split(':').next().unwrap_or("").to_ascii_lowercase();
        let host = host.trim_end_matches('.');

        let sub = host
            .strip_suffix(&format!(".{ROOT_DOMAIN}"))
            .or_else(|| host.strip_suffix(".localhost"))?;

        if sub.is_empty() || mega_core::reserved::is_reserved_slug(sub) {
            return None;
        }
        // Only well-formed labels route; anything else falls through to the
        // normal router rather than becoming a path segment.
        mega_core::reserved::is_valid_slug(sub).then(|| sub.to_string())
    }

    async fn subdomain_rewrite(mut req: Request<Body>, next: Next) -> Response {
        let host = req
            .headers()
            .get(header::HOST)
            .and_then(|v| v.to_str().ok())
            .unwrap_or("")
            .to_string();

        if let Some(sub) = subdomain_of(&host) {
            let path = req.uri().path();
            // Never rewrite framework or asset paths out from under the server.
            let passthrough = path.starts_with("/api")
                || path.starts_with("/assets")
                || path.starts_with("/wasm")
                || path == "/favicon.ico"
                || path == "/robots.txt"
                || path == "/sitemap.xml";

            if !passthrough {
                let suffix = if path == "/" { "" } else { path };
                let query = req
                    .uri()
                    .query()
                    .map(|q| format!("?{q}"))
                    .unwrap_or_default();
                if let Ok(uri) = format!("/{sub}{suffix}{query}").parse::<Uri>() {
                    *req.uri_mut() = uri;
                }
            }
        }
        next.run(req).await
    }

    // ── Security headers (port of netlify.toml) ─────────────────────────────
    // netlify.toml's [[headers]] block does NOT survive the move off Netlify,
    // so every header it set is reapplied here. `unsafe-eval` stays absent (the
    // bundle contains no global eval / new Function), and
    // upgrade-insecure-requests pairs with HSTS.
    const CSP: &str = "default-src 'self'; \
script-src 'self' 'unsafe-inline'; \
style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; \
font-src 'self' https://fonts.gstatic.com data:; \
img-src 'self' data: blob: https:; \
connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://api.cloudinary.com https://res.cloudinary.com; \
frame-src 'self' https://*.firebaseapp.com; \
object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'; \
upgrade-insecure-requests";

    async fn security_headers(req: Request<Body>, next: Next) -> Response {
        let mut res = next.run(req).await;
        let h = res.headers_mut();
        let mut set = |name: header::HeaderName, value: &'static str| {
            h.insert(name, HeaderValue::from_static(value));
        };
        set(
            header::STRICT_TRANSPORT_SECURITY,
            "max-age=63072000; includeSubDomains; preload",
        );
        set(header::X_FRAME_OPTIONS, "SAMEORIGIN");
        set(header::X_CONTENT_TYPE_OPTIONS, "nosniff");
        set(header::REFERRER_POLICY, "origin-when-cross-origin");
        set(
            header::CONTENT_SECURITY_POLICY,
            CSP,
        );
        h.insert(
            header::HeaderName::from_static("permissions-policy"),
            HeaderValue::from_static(
                "camera=(), microphone=(), geolocation=(), browsing-topics=()",
            ),
        );
        h.insert(
            header::HeaderName::from_static("x-dns-prefetch-control"),
            HeaderValue::from_static("on"),
        );
        res
    }

    #[tokio::main]
    pub async fn main() {
        use dioxus_server::DioxusRouterExt;

        // Vercel's container runtime requires binding 0.0.0.0 and honouring the
        // PORT env var (it defaults to 80). Locally, `dx serve` supplies its own
        // address, so fall back to that when PORT is unset.
        let addr = match std::env::var("PORT").ok().and_then(|p| p.parse::<u16>().ok()) {
            Some(port) => std::net::SocketAddr::from(([0, 0, 0, 0], port)),
            None => dioxus::cli_config::fullstack_address_or_localhost(),
        };

        let router = axum::Router::new()
            .serve_dioxus_application(dioxus_server::ServeConfig::new(), App)
            // Layers run outermost-first on the way in. Throttle before doing
            // any routing work; rewrite the host before the router matches;
            // headers wrap everything so even a 429 carries them.
            .layer(middleware::from_fn(subdomain_rewrite))
            .layer(middleware::from_fn(rate_limit))
            .layer(middleware::from_fn(security_headers));

        let listener = tokio::net::TcpListener::bind(addr).await.unwrap();
        println!("mega-rs listening on {addr}");
        axum::serve(listener, router).await.unwrap();
    }

    #[cfg(test)]
    mod tests {
        use super::*;

        #[test]
        fn extracts_claimable_subdomains() {
            assert_eq!(subdomain_of("adham.megadevs.site").as_deref(), Some("adham"));
            assert_eq!(subdomain_of("ADHAM.MegaDevs.Site").as_deref(), Some("adham"));
            assert_eq!(subdomain_of("adham.megadevs.site:443").as_deref(), Some("adham"));
            assert_eq!(subdomain_of("adham.megadevs.site.").as_deref(), Some("adham"));
            assert_eq!(subdomain_of("adham.localhost").as_deref(), Some("adham"));
        }

        #[test]
        fn ignores_apex_and_foreign_hosts() {
            assert_eq!(subdomain_of("megadevs.site"), None);
            assert_eq!(subdomain_of("example.com"), None);
            assert_eq!(subdomain_of(""), None);
            assert_eq!(subdomain_of("localhost"), None);
        }

        /// Reserved names must never route to a profile: a claimed `dashboard`
        /// subdomain shadowing the real one is the phishing vector the reserved
        /// list exists to stop.
        #[test]
        fn refuses_reserved_subdomains() {
            assert_eq!(subdomain_of("dashboard.megadevs.site"), None);
            assert_eq!(subdomain_of("admin.megadevs.site"), None);
            assert_eq!(subdomain_of("www.megadevs.site"), None);
            assert_eq!(subdomain_of("api.megadevs.site"), None);
        }

        #[test]
        fn refuses_malformed_labels() {
            assert_eq!(subdomain_of("-bad.megadevs.site"), None);
            assert_eq!(subdomain_of("bad-.megadevs.site"), None);
            assert_eq!(subdomain_of("a_b.megadevs.site"), None);
        }

        /// Nested labels are not valid DNS labels for our purposes, so they
        /// must not be spliced into a path.
        #[test]
        fn refuses_nested_subdomains() {
            assert_eq!(subdomain_of("a.b.megadevs.site"), None);
        }

        #[test]
        fn forwarded_for_prefers_the_last_entry() {
            let req = Request::builder()
                .header("x-forwarded-for", "1.1.1.1, 2.2.2.2, 3.3.3.3")
                .body(Body::empty())
                .unwrap();
            assert_eq!(client_ip(&req), "3.3.3.3");
        }

        #[test]
        fn platform_header_wins_over_forwarded_for() {
            let req = Request::builder()
                .header("x-vercel-forwarded-for", "9.9.9.9")
                .header("x-forwarded-for", "1.1.1.1")
                .body(Body::empty())
                .unwrap();
            assert_eq!(client_ip(&req), "9.9.9.9");
        }

        #[test]
        fn missing_ip_headers_yield_unknown() {
            let req = Request::builder().body(Body::empty()).unwrap();
            assert_eq!(client_ip(&req), "unknown");
        }
    }
}
