//! Data access for public pages.
//!
//! Reproduces the two reads the Next app performs, with the same configuration:
//!
//!   `app/[subdomain]/page.tsx:16`  getDoc(doc(db, "profiles", subdomain))
//!   `app/site/[slug]/.../page.tsx:22`  getDoc(doc(db, "sites", slug.toLowerCase()))
//!
//! Those run through the *client* SDK with no auth context, which is why
//! `firestore.rules` can say `allow read: if true`. Calling the Firestore REST
//! endpoint with the same public `apiKey` is subject to exactly those rules, so
//! this needs no service account, no IAM role and no new credential — only the
//! `NEXT_PUBLIC_FIREBASE_*` values the app already uses. Security rules stay the
//! real enforcement rather than being bypassed, so `firestore.rules` remains
//! deployed and unchanged.
//!
//! `reqwest` is already in the dependency tree via dioxus, so no dependency is
//! added either.
//!
//! SECURITY — document-id validation. `subdomain` and `slug` arrive from the URL
//! and are interpolated into a Firestore document path. A value containing `/`
//! would address a different path than intended, so both are rejected unless
//! they match `is_valid_slug`. (The original was shielded from this by the SDK
//! building the path for it; a REST URL must check explicitly.)

use dioxus::prelude::*;
use mega_core::builder::Page;
use mega_core::profile::Profile;
use mega_core::reserved::{is_reserved_slug, is_valid_slug};

/// Shared gate for anything addressed by a user-supplied slug.
#[allow(dead_code)] // server-fn bodies + tests only; stripped on the client build
fn slug_is_servable(slug: &str) -> bool {
    is_valid_slug(slug) && !is_reserved_slug(slug)
}

/// Fetch a public profile by subdomain. `Ok(None)` means "no such document",
/// which the view turns into a 404 — the equivalent of `notFound()`.
///
/// Note the original does NOT lowercase the subdomain for this collection
/// (`doc(db, "profiles", subdomain)`), unlike the sites route.
#[server]
pub async fn get_profile(subdomain: String) -> ServerFnResult<Option<Profile>> {
    if !slug_is_servable(&subdomain) {
        return Ok(None);
    }

    #[cfg(feature = "server")]
    {
        let Some(data) = backend::fetch_document("profiles", &subdomain).await? else {
            return Ok(None);
        };
        // Tolerant by design: a legacy document missing fields must still
        // render, so a decode failure is reported rather than silently empty.
        serde_json::from_value(data)
            .map(Some)
            .map_err(|e| ServerFnError::new(format!("profile decode failed: {e}")))
    }
    #[cfg(not(feature = "server"))]
    {
        unreachable!("server function body is not compiled for the client")
    }
}

/// Fetch a builder site by slug and normalise it into pages.
///
/// The original lowercases the slug here (`slug.toLowerCase()`), and runs the
/// result through `pagesFromDoc` so legacy single-page documents still work.
#[server]
pub async fn get_site_pages(slug: String) -> ServerFnResult<Option<Vec<Page>>> {
    let slug = slug.to_lowercase();
    if !slug_is_servable(&slug) {
        return Ok(None);
    }

    #[cfg(feature = "server")]
    {
        let Some(data) = backend::fetch_document("sites", &slug).await? else {
            return Ok(None);
        };
        Ok(Some(mega_core::builder::pages_from_doc(&data)))
    }
    #[cfg(not(feature = "server"))]
    {
        unreachable!("server function body is not compiled for the client")
    }
}

#[cfg(feature = "server")]
mod backend {
    use dioxus::prelude::*;
    use mega_core::firestore_rest::{decode_document, document_url};
    use serde_json::Value;

    /// Read the same public config the Next app uses. These are not secrets:
    /// `NEXT_PUBLIC_*` values are compiled into the client bundle by design, and
    /// the Firebase web apiKey is a project identifier rather than a credential.
    fn config() -> ServerFnResult<(String, String)> {
        let project_id = std::env::var("NEXT_PUBLIC_FIREBASE_PROJECT_ID").map_err(|_| {
            ServerFnError::new(
                "NEXT_PUBLIC_FIREBASE_PROJECT_ID is not set — the same variable lib/firebase.ts reads.",
            )
        })?;
        let api_key = std::env::var("NEXT_PUBLIC_FIREBASE_API_KEY").map_err(|_| {
            ServerFnError::new(
                "NEXT_PUBLIC_FIREBASE_API_KEY is not set — the same variable lib/firebase.ts reads.",
            )
        })?;
        Ok((project_id, api_key))
    }

    /// `getDoc(doc(db, collection, doc_id))` over REST.
    ///
    /// A 404 (or any body carrying `error`) decodes to `None`, matching
    /// `!docSnap.exists()`.
    pub async fn fetch_document(collection: &str, doc_id: &str) -> ServerFnResult<Option<Value>> {
        let (project_id, api_key) = config()?;
        let url = document_url(&project_id, collection, doc_id, &api_key);

        let res = reqwest::get(&url)
            .await
            .map_err(|e| ServerFnError::new(format!("{collection} fetch failed: {e}")))?;

        let status = res.status();
        let body: Value = res
            .json()
            .await
            .map_err(|e| ServerFnError::new(format!("{collection} response was not JSON: {e}")))?;

        if status == reqwest::StatusCode::NOT_FOUND {
            return Ok(None);
        }
        if !status.is_success() {
            // Surface the status but not Google's message verbatim — it can
            // echo the requested path back to the caller.
            return Err(ServerFnError::new(format!(
                "{collection} fetch returned HTTP {status}"
            )));
        }

        Ok(decode_document(&body))
    }
}

#[cfg(test)]
mod tests {
    use super::slug_is_servable;

    /// A slug containing `/` would change which Firestore path is addressed.
    /// The SDK built this path for the original; a REST URL must check.
    #[test]
    fn rejects_slugs_that_could_escape_the_document_path() {
        assert!(!slug_is_servable("a/b"));
        assert!(!slug_is_servable("../sites/other"));
        assert!(!slug_is_servable("profiles/x"));
    }

    #[test]
    fn rejects_malformed_and_reserved_slugs() {
        assert!(!slug_is_servable(""));
        assert!(!slug_is_servable("-leading"));
        assert!(!slug_is_servable("trailing-"));
        assert!(!slug_is_servable("Upper"));
        assert!(!slug_is_servable("dashboard"));
        assert!(!slug_is_servable("admin"));
    }

    #[test]
    fn accepts_ordinary_slugs() {
        assert!(slug_is_servable("adham"));
        assert!(slug_is_servable("my-portfolio"));
        assert!(slug_is_servable("a"));
        assert!(slug_is_servable("9lives"));
    }
}
