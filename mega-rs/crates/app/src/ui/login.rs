//! Sign-in page — port of `app/login/page.tsx`, including the login gate.
//!
//! Behaviour preserved exactly:
//!   * GET the gate on mount; a closed gate disables the button;
//!   * POST the gate immediately before opening the popup, and treat a non-OK
//!     response or `allowed === false` as a 20-minute lockout;
//!   * `signInWithPopup(auth, googleProvider)`, then navigate to /dashboard;
//!   * already-signed-in visitors are redirected to /dashboard.

use crate::ui::auth::{current_user, get_firebase_config, sign_in, AuthState, FirebaseConfig};
use crate::Route;
use dioxus::prelude::*;

/// Port of `app/api/login-gate/route.ts`.
///
/// Same thresholds (50 sign-in starts per 60s, then a 20-minute lockout) and
/// the same process-local state, with the same caveat the original documents:
/// on a scaled host each instance keeps its own counter, so this is a backstop
/// rather than a global limit.
pub mod gate {
    use dioxus::prelude::*;
    use serde::{Deserialize, Serialize};

    #[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
    pub struct GateStatus {
        pub allowed: bool,
        #[serde(rename = "retryAfterSeconds")]
        pub retry_after_seconds: u64,
    }

    #[cfg(feature = "server")]
    mod state {
        use std::sync::Mutex;
        use std::time::{Duration, Instant};

        pub const WINDOW: Duration = Duration::from_secs(60);
        pub const MAX_LOGIN_STARTS: usize = 50;
        pub const LOCKOUT: Duration = Duration::from_secs(20 * 60);

        pub struct Gate {
            pub starts: Vec<Instant>,
            pub locked_until: Option<Instant>,
        }

        pub static GATE: Mutex<Option<Gate>> = Mutex::new(None);

        /// Current status, pruning expired starts — the original's `status()`.
        pub fn status() -> (bool, u64) {
            let mut guard = GATE.lock().unwrap_or_else(|e| e.into_inner());
            let g = guard.get_or_insert(Gate { starts: Vec::new(), locked_until: None });
            let now = Instant::now();

            if let Some(until) = g.locked_until {
                if until > now {
                    return (false, (until - now).as_secs().max(1));
                }
                g.locked_until = None;
            }
            g.starts.retain(|t| now.duration_since(*t) < WINDOW);
            (true, 0)
        }

        /// Record a sign-in start; returns the status after recording.
        pub fn start() -> (bool, u64) {
            let (allowed, retry) = status();
            if !allowed {
                return (false, retry);
            }
            let mut guard = GATE.lock().unwrap_or_else(|e| e.into_inner());
            let g = guard.get_or_insert(Gate { starts: Vec::new(), locked_until: None });
            g.starts.push(Instant::now());
            if g.starts.len() > MAX_LOGIN_STARTS {
                g.starts.clear();
                g.locked_until = Some(Instant::now() + LOCKOUT);
                // Structured so platform log search can alert on it; a silent
                // lockout leaves the burst invisible after the fact.
                eprintln!(
                    r#"{{"event":"login_gate_lockout","attempts":{},"windowMs":{},"lockoutMs":{}}}"#,
                    MAX_LOGIN_STARTS,
                    WINDOW.as_millis(),
                    LOCKOUT.as_millis()
                );
                return (false, LOCKOUT.as_secs());
            }
            (true, 0)
        }
    }

    /// Equivalent of `GET /api/login-gate`.
    #[server]
    pub async fn gate_status() -> ServerFnResult<GateStatus> {
        #[cfg(feature = "server")]
        {
            let (allowed, retry) = state::status();
            Ok(GateStatus { allowed, retry_after_seconds: retry })
        }
        #[cfg(not(feature = "server"))]
        {
            unreachable!("server function body is not compiled for the client")
        }
    }

    /// Equivalent of `POST /api/login-gate`.
    #[server]
    pub async fn gate_start() -> ServerFnResult<GateStatus> {
        #[cfg(feature = "server")]
        {
            let (allowed, retry) = state::start();
            Ok(GateStatus { allowed, retry_after_seconds: retry })
        }
        #[cfg(not(feature = "server"))]
        {
            unreachable!("server function body is not compiled for the client")
        }
    }
}

const LOCKED_MESSAGE: &str = "Login terminated for 20 minutes for security reasons.";

#[component]
pub fn LoginPage() -> Element {
    let nav = navigator();
    let mut error = use_signal(String::new);
    let mut locked = use_signal(|| false);
    let mut signing_in = use_signal(|| false);

    let config = use_resource(get_firebase_config);

    // Already signed in -> straight to the dashboard, as the original's
    // onAuthStateChanged effect did.
    use_effect(move || {
        if let Some(Ok(cfg)) = config.read().clone() {
            spawn(async move {
                if let AuthState::SignedIn(_) = current_user(&cfg).await {
                    nav.replace(Route::Dashboard {});
                }
            });
        }
    });

    // Check the gate on mount.
    use_effect(move || {
        spawn(async move {
            match gate::gate_status().await {
                Ok(s) => locked.set(!s.allowed),
                Err(_) => error.set(
                    "Unable to verify login availability. Please try again shortly.".into(),
                ),
            }
        });
    });

    let on_sign_in = move |_| {
        if locked() || signing_in() {
            return;
        }
        let cfg: FirebaseConfig = match config.read().clone() {
            Some(Ok(c)) => c,
            _ => return,
        };
        spawn(async move {
            error.set(String::new());
            signing_in.set(true);

            // Gate first, exactly as the original POSTs before opening the popup.
            match gate::gate_start().await {
                Ok(s) if !s.allowed => {
                    locked.set(true);
                    error.set(LOCKED_MESSAGE.into());
                    signing_in.set(false);
                    return;
                }
                Err(_) => {
                    locked.set(true);
                    error.set(LOCKED_MESSAGE.into());
                    signing_in.set(false);
                    return;
                }
                Ok(_) => {}
            }

            let result = sign_in(&cfg).await;
            if result.ok {
                nav.replace(Route::Dashboard {});
            } else {
                error.set(
                    result.error.unwrap_or_else(|| {
                        "Failed to sign in. Make sure Google Auth is enabled in Firebase.".into()
                    }),
                );
            }
            signing_in.set(false);
        });
    };

    let disabled = locked() || signing_in();

    rsx! {
        document::Title { "Sign In · Mega" }
        div { class: "login-root",
            div { class: "bg-glow" }
            div { class: "card",
                h1 { class: "title", "Sign In" }
                p { class: "sub",
                    "Authenticate to manage your developer profile and secure your subdomain."
                }

                button { class: "google-btn", disabled, onclick: on_sign_in,
                    // The original used a gstatic image; an inline SVG keeps
                    // `img-src` unchanged and avoids a third-party request.
                    svg {
                        class: "google-icon",
                        width: "24",
                        height: "24",
                        view_box: "0 0 24 24",
                        "aria-hidden": "true",
                        path { fill: "#4285F4", d: "M23 12.2c0-.8-.1-1.6-.2-2.3H12v4.4h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.5z" }
                        path { fill: "#34A853", d: "M12 24c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.3 1.1-3.9 1.1-3 0-5.6-2-6.5-4.8H1.7v3A12 12 0 0 0 12 24z" }
                        path { fill: "#FBBC05", d: "M5.5 14.6a7.2 7.2 0 0 1 0-4.6v-3H1.7a12 12 0 0 0 0 10.6l3.8-3z" }
                        path { fill: "#EA4335", d: "M12 4.7c1.7 0 3.2.6 4.4 1.7l3.3-3.3A11.6 11.6 0 0 0 12 0 12 12 0 0 0 1.7 6l3.8 3C6.4 6.7 9 4.7 12 4.7z" }
                    }
                    if signing_in() { "Signing in..." } else { "Sign in with Google" }
                }

                if locked() {
                    div { class: "error", "{LOCKED_MESSAGE}" }
                }
                if !error().is_empty() {
                    div { class: "error", "{error}" }
                }
            }
        }
    }
}
