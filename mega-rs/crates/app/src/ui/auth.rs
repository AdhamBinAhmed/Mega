//! Firebase Auth, bridged to the vendored JS SDK.
//!
//! Reproduces `lib/firebase.ts` + `app/login/page.tsx`: the same
//! `signInWithPopup(auth, googleProvider)` flow, the same SDK version
//! (12.19.0, vendored by `vendor-firebase.mjs`). Auth is bridged rather than
//! reimplemented because the popup flow cannot be driven from WASM, and because
//! reimplementing it would be exactly the kind of redesign to avoid.
//!
//! The ID token obtained here is what authorises Firestore writes
//! (`Authorization: Bearer …`), which is what keeps `firestore.rules`
//! enforcing: the rules see the real `request.auth.uid`, so `isOwner()`,
//! `claimsSelf()` and the quota pairing all apply unchanged. A service account
//! would bypass them.

use dioxus::prelude::*;
use serde::{Deserialize, Serialize};

/// The public web config, the same seven values `lib/firebase.ts` reads.
///
/// Not secrets: `NEXT_PUBLIC_*` values are compiled into the client bundle by
/// design and the Firebase web apiKey is a project identifier. This server
/// function is the equivalent of Next inlining them at build time.
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
pub struct FirebaseConfig {
    #[serde(rename = "apiKey")]
    pub api_key: String,
    #[serde(rename = "authDomain")]
    pub auth_domain: String,
    #[serde(rename = "projectId")]
    pub project_id: String,
    #[serde(rename = "storageBucket")]
    pub storage_bucket: String,
    #[serde(rename = "messagingSenderId")]
    pub messaging_sender_id: String,
    #[serde(rename = "appId")]
    pub app_id: String,
    #[serde(rename = "measurementId")]
    pub measurement_id: String,
}

impl FirebaseConfig {
    pub fn is_configured(&self) -> bool {
        !self.api_key.is_empty() && !self.project_id.is_empty()
    }
}

#[server]
pub async fn get_firebase_config() -> ServerFnResult<FirebaseConfig> {
    #[cfg(feature = "server")]
    {
        // Same variable names as lib/firebase.ts, read with the same
        // "missing means empty" tolerance the original had.
        let v = |k: &str| std::env::var(k).unwrap_or_default();
        Ok(FirebaseConfig {
            api_key: v("NEXT_PUBLIC_FIREBASE_API_KEY"),
            auth_domain: v("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN"),
            project_id: v("NEXT_PUBLIC_FIREBASE_PROJECT_ID"),
            storage_bucket: v("NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET"),
            messaging_sender_id: v("NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID"),
            app_id: v("NEXT_PUBLIC_FIREBASE_APP_ID"),
            measurement_id: v("NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID"),
        })
    }
    #[cfg(not(feature = "server"))]
    {
        unreachable!("server function body is not compiled for the client")
    }
}

/// Cloudinary's public upload settings, read at RUNTIME.
///
/// These MUST be read at runtime, not with `option_env!`: on Vercel the
/// environment is injected into the running container, not into the image
/// build, so a compile-time read would bake in the fallback and every upload
/// would post to a nonexistent account.
///
/// The fallbacks match the originals in `dashboard/page.tsx:230-232` and
/// `builder/page.tsx:51-52`, so behaviour with the variables unset is unchanged.
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
pub struct CloudinaryConfig {
    pub cloud_name: String,
    pub upload_preset: String,
}

#[server]
pub async fn get_cloudinary_config() -> ServerFnResult<CloudinaryConfig> {
    #[cfg(feature = "server")]
    {
        Ok(CloudinaryConfig {
            cloud_name: std::env::var("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME")
                .unwrap_or_else(|_| "my_cloud_name".to_string()),
            upload_preset: std::env::var("NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET")
                .unwrap_or_else(|_| "my_preset".to_string()),
        })
    }
    #[cfg(not(feature = "server"))]
    {
        unreachable!("server function body is not compiled for the client")
    }
}

/// A signed-in user, as the JS bridge reports it.
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
pub struct AuthUser {
    pub uid: String,
    pub email: String,
    #[serde(rename = "displayName")]
    pub display_name: String,
    /// Short-lived Firebase ID token. Re-fetch before a write rather than
    /// holding it: the SDK rotates it roughly hourly.
    #[serde(rename = "idToken")]
    pub id_token: String,
}

#[derive(Debug, Clone, PartialEq)]
pub enum AuthState {
    /// Initial auth state not yet resolved — the original rendered a loading
    /// screen here rather than bouncing to /login.
    Pending,
    SignedOut,
    SignedIn(AuthUser),
}

/// Result of a sign-in attempt, mirroring the original's error display.
#[derive(Debug, Clone, Deserialize)]
pub struct SignInResult {
    pub ok: bool,
    /// Part of the bridge's JSON contract and asserted by the tests. The login
    /// page navigates on success and lets the dashboard resolve the user for
    /// itself, so nothing reads this today — kept so the shape stays honest
    /// rather than silently diverging from what the bridge returns.
    #[serde(default)]
    #[allow(dead_code)]
    pub user: Option<AuthUser>,
    #[serde(default)]
    pub error: Option<String>,
}

/// The vendored SDK bundles. `dx` content-hashes asset filenames, so the
/// bridge cannot import them by a static relative path — these resolved URLs
/// are handed to it instead and it loads them with a dynamic import.
const FIREBASE_APP_JS: Asset = asset!("/assets/js/firebase-app.js");
const FIREBASE_AUTH_JS: Asset = asset!("/assets/js/firebase-auth.js");

/// Call into the JS bridge. Returns raw JSON so each caller can deserialize
/// the shape it expects.
async fn call_bridge(method: &str, config: &FirebaseConfig, extra: &str) -> Option<serde_json::Value> {
    let cfg = serde_json::to_string(config).ok()?;
    let urls = serde_json::json!({
        "app": FIREBASE_APP_JS.to_string(),
        "auth": FIREBASE_AUTH_JS.to_string(),
    })
    .to_string();
    let args = if extra.is_empty() {
        format!("{cfg}, {urls}")
    } else {
        format!("{cfg}, {urls}, {extra}")
    };
    let script = format!(
        r#"
        const r = await window.megaAuth.{method}({args});
        dioxus.send(JSON.stringify(r === undefined ? null : r));
        "#
    );
    let mut eval = document::eval(&script);
    let raw: String = eval.recv().await.ok()?;
    serde_json::from_str(&raw).ok()
}

/// Resolve the current user once, after the SDK's initial auth state settles.
pub async fn current_user(config: &FirebaseConfig) -> AuthState {
    if !config.is_configured() {
        return AuthState::SignedOut;
    }
    match call_bridge("current", config, "").await {
        Some(serde_json::Value::Null) | None => AuthState::SignedOut,
        Some(v) => match serde_json::from_value::<AuthUser>(v) {
            Ok(u) => AuthState::SignedIn(u),
            Err(_) => AuthState::SignedOut,
        },
    }
}

/// `signInWithPopup(auth, googleProvider)`.
pub async fn sign_in(config: &FirebaseConfig) -> SignInResult {
    match call_bridge("signIn", config, "").await {
        Some(v) => serde_json::from_value(v).unwrap_or(SignInResult {
            ok: false,
            user: None,
            error: Some("sign-in failed".into()),
        }),
        None => SignInResult {
            ok: false,
            user: None,
            error: Some("sign-in unavailable".into()),
        },
    }
}

pub async fn sign_out(config: &FirebaseConfig) {
    let _ = call_bridge("signOut", config, "").await;
}

/// A fresh ID token immediately before a write, so a rotated token never
/// causes a spurious permission error.
pub async fn fresh_token(config: &FirebaseConfig) -> String {
    match call_bridge("token", config, "true").await {
        Some(serde_json::Value::String(s)) => s,
        _ => String::new(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    /// The config must serialize with the camelCase keys the Firebase JS SDK
    /// expects, not Rust's snake_case.
    #[test]
    fn config_serializes_with_sdk_key_names() {
        let c = FirebaseConfig {
            api_key: "k".into(),
            auth_domain: "d".into(),
            project_id: "p".into(),
            storage_bucket: "b".into(),
            messaging_sender_id: "s".into(),
            app_id: "a".into(),
            measurement_id: "m".into(),
        };
        let v = serde_json::to_value(&c).unwrap();
        for key in [
            "apiKey", "authDomain", "projectId", "storageBucket",
            "messagingSenderId", "appId", "measurementId",
        ] {
            assert!(v.get(key).is_some(), "missing SDK key {key}");
        }
        assert!(v.get("api_key").is_none(), "must not emit snake_case");
    }

    #[test]
    fn is_configured_requires_key_and_project() {
        assert!(!FirebaseConfig::default().is_configured());
        let mut c = FirebaseConfig::default();
        c.api_key = "k".into();
        assert!(!c.is_configured(), "project id is also required");
        c.project_id = "p".into();
        assert!(c.is_configured());
    }

    /// The Cloudinary values MUST come from the running process environment,
    /// not from compile-time `option_env!`. On Vercel the environment is
    /// injected into the container at run time, so a compile-time read would
    /// bake in the fallback and every upload would hit the wrong account.
    ///
    /// Both cases live in ONE test on purpose: env vars are process-global and
    /// cargo runs tests in parallel, so splitting them lets one clear the vars
    /// while the other is reading — a flaky test is worse than no test.
    #[cfg(feature = "server")]
    #[tokio::test]
    async fn cloudinary_config_is_read_at_runtime() {
        // Unset -> the fallbacks from dashboard/page.tsx:230-232, so behaviour
        // with no configuration is unchanged.
        std::env::remove_var("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME");
        std::env::remove_var("NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET");
        let cfg = get_cloudinary_config().await.expect("config should resolve");
        assert_eq!(cfg.cloud_name, "my_cloud_name");
        assert_eq!(cfg.upload_preset, "my_preset");

        // Set AFTER this binary was compiled; seeing the values come back is
        // what proves the read happens at runtime.
        std::env::set_var("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME", "runtime-cloud-probe");
        std::env::set_var("NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET", "runtime-preset-probe");
        let cfg = get_cloudinary_config().await.expect("config should resolve");
        assert_eq!(cfg.cloud_name, "runtime-cloud-probe");
        assert_eq!(cfg.upload_preset, "runtime-preset-probe");

        std::env::remove_var("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME");
        std::env::remove_var("NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET");
    }

    #[test]
    fn auth_user_parses_the_bridge_shape() {
        let u: AuthUser = serde_json::from_value(json!({
            "uid": "u1", "email": "a@b.com", "displayName": "A", "idToken": "tok"
        }))
        .unwrap();
        assert_eq!(u.uid, "u1");
        assert_eq!(u.id_token, "tok");
    }

    #[test]
    fn sign_in_result_parses_both_outcomes() {
        let ok: SignInResult = serde_json::from_value(json!({
            "ok": true,
            "user": { "uid": "u1", "email": "", "displayName": "", "idToken": "t" }
        }))
        .unwrap();
        assert!(ok.ok);
        assert_eq!(ok.user.unwrap().uid, "u1");

        let err: SignInResult =
            serde_json::from_value(json!({ "ok": false, "error": "auth/popup-closed-by-user" }))
                .unwrap();
        assert!(!err.ok);
        assert_eq!(err.error.as_deref(), Some("auth/popup-closed-by-user"));
    }
}
