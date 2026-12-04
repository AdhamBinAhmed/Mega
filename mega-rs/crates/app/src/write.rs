//! Authenticated Firestore writes — port of `app/lib/rateLimit.ts` plus the
//! save paths in `app/dashboard/page.tsx` and `app/builder/page.tsx`.
//!
//! SECURITY MODEL — unchanged from the original. Every write carries the
//! signed-in user's Firebase **ID token**, so `firestore.rules` evaluates it
//! with the real `request.auth.uid`: `isOwner()`, `claimsSelf()`,
//! `quotaBumpedThisWrite()` and the field/shape checks all apply exactly as
//! they do today. The client supplies its own `uid` just as the client SDK did
//! — the rules are the authority on whether it matches the token, so a lying
//! client is rejected by Firestore, not trusted here.
//!
//! The quota counter and the content write go in ONE `:commit`. That is
//! required, not an optimisation: the rules check via
//! `getAfter(rateLimits/{uid})` that the counter was bumped in the same
//! transaction, which is what makes the 10-per-5h cap enforceable server-side.
//! Splitting them would be rejected, exactly as splitting the SDK's
//! `writeBatch` would be.

use dioxus::prelude::*;
use serde_json::Value;

/// Per-account write quota — the constants from `rateLimit.ts:7-8`.
///
/// Server-gated because the quota is computed and enforced server-side; the
/// client build never reads them.
#[cfg(feature = "server")]
pub const MAX_ACCOUNT_WRITES: i64 = 10;
#[cfg(feature = "server")]
pub const ACCOUNT_WINDOW_MS: i64 = 5 * 60 * 60 * 1000;

/// Save a profile document, paired with its quota bump, in one atomic commit.
///
/// `fields` is the plain-JSON profile payload the form produces; it is written
/// with merge semantics, matching `batch.set(..., { merge: true })`.
#[server]
pub async fn save_profile(
    id_token: String,
    uid: String,
    subdomain: String,
    fields: Value,
) -> ServerFnResult<()> {
    #[cfg(feature = "server")]
    {
        backend::save_with_quota("profiles", &subdomain, true, id_token, uid, fields).await
    }
    #[cfg(not(feature = "server"))]
    {
        unreachable!("server function body is not compiled for the client")
    }
}

/// Save a builder site document, paired with its quota bump.
///
/// The builder writes without merge (`batch.set(doc, {...})`), replacing the
/// document, so that is preserved.
#[server]
pub async fn save_site(
    id_token: String,
    uid: String,
    slug: String,
    fields: Value,
) -> ServerFnResult<()> {
    #[cfg(feature = "server")]
    {
        backend::save_with_quota("sites", &slug.to_lowercase(), false, id_token, uid, fields).await
    }
    #[cfg(not(feature = "server"))]
    {
        unreachable!("server function body is not compiled for the client")
    }
}

/// Find the signed-in user's existing profile — the dashboard's
/// `query(collection(db,"profiles"), where("uid","==",uid))`.
///
/// Returns the document id (the subdomain) and its data.
#[server]
pub async fn find_own_profile(
    id_token: String,
    uid: String,
) -> ServerFnResult<Option<(String, Value)>> {
    #[cfg(feature = "server")]
    {
        backend::query_own("profiles", id_token, uid).await
    }
    #[cfg(not(feature = "server"))]
    {
        unreachable!("server function body is not compiled for the client")
    }
}

#[cfg(feature = "server")]
mod backend {
    use super::*;
    use mega_core::firestore_rest::{decode_fields, document_url};
    use mega_core::firestore_write::{
        commit_body, commit_url, query_by_uid_body, run_query_url, DocWrite,
    };
    use serde_json::{json, Map};

    fn config() -> ServerFnResult<(String, String)> {
        let project_id = std::env::var("NEXT_PUBLIC_FIREBASE_PROJECT_ID")
            .map_err(|_| ServerFnError::new("NEXT_PUBLIC_FIREBASE_PROJECT_ID is not set."))?;
        let api_key = std::env::var("NEXT_PUBLIC_FIREBASE_API_KEY")
            .map_err(|_| ServerFnError::new("NEXT_PUBLIC_FIREBASE_API_KEY is not set."))?;
        Ok((project_id, api_key))
    }

    fn now_ms() -> i64 {
        use std::time::{SystemTime, UNIX_EPOCH};
        SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_millis() as i64)
            .unwrap_or(0)
    }

    /// Read the caller's quota counter and compute the next value.
    ///
    /// Port of `addQuotaWrite`: reuse the window while it is still inside 5h,
    /// otherwise roll over to a fresh one; refuse once the cap is spent, with
    /// the same "about N hours" message the original produced.
    async fn next_quota(
        project_id: &str,
        api_key: &str,
        id_token: &str,
        uid: &str,
    ) -> ServerFnResult<Map<String, Value>> {
        let url = document_url(project_id, "rateLimits", uid, api_key);
        let res = reqwest::Client::new()
            .get(&url)
            .bearer_auth(id_token)
            .send()
            .await
            .map_err(|e| ServerFnError::new(format!("quota read failed: {e}")))?;

        let now = now_ms();
        let mut window_start = now;
        let mut count: i64 = 0;

        if res.status().is_success() {
            let body: Value = res
                .json()
                .await
                .map_err(|e| ServerFnError::new(format!("quota response invalid: {e}")))?;
            let data = decode_fields(body.get("fields"));
            let stored_start = data.get("windowStart").and_then(Value::as_i64);
            let stored_count = data.get("count").and_then(Value::as_i64);
            if let Some(start) = stored_start {
                if now - start < ACCOUNT_WINDOW_MS {
                    window_start = start;
                    count = stored_count.unwrap_or(0);
                }
            }
        }
        // A 404 (no counter yet) and any other read failure both fall through
        // to a fresh window, matching `if (snap.exists())` in the original.

        if count >= MAX_ACCOUNT_WRITES {
            let remaining = ACCOUNT_WINDOW_MS - (now - window_start);
            let hrs = ((remaining as f64) / 3_600_000.0).ceil().max(1.0) as i64;
            return Err(ServerFnError::new(format!(
                "Save limit reached ({MAX_ACCOUNT_WRITES} saves per 5 hours). \
                 Please try again in about {hrs} hour{}.",
                if hrs > 1 { "s" } else { "" }
            )));
        }

        let mut out = Map::new();
        out.insert("uid".into(), json!(uid));
        out.insert("windowStart".into(), json!(window_start));
        out.insert("count".into(), json!(count + 1));
        out.insert("updatedAt".into(), json!(now));
        Ok(out)
    }

    pub async fn save_with_quota(
        collection: &str,
        doc_id: &str,
        merge: bool,
        id_token: String,
        uid: String,
        fields: Value,
    ) -> ServerFnResult<()> {
        if id_token.is_empty() {
            return Err(ServerFnError::new("Not signed in."));
        }
        let Some(data) = fields.as_object().cloned() else {
            return Err(ServerFnError::new("Payload must be an object."));
        };

        let (project_id, api_key) = config()?;
        let quota = next_quota(&project_id, &api_key, &id_token, &uid).await?;

        // Both writes in one commit — required by the rules' getAfter check.
        let body = commit_body(
            &project_id,
            &[
                DocWrite {
                    collection: "rateLimits".into(),
                    doc_id: uid.clone(),
                    data: quota,
                    merge: false,
                },
                DocWrite {
                    collection: collection.into(),
                    doc_id: doc_id.into(),
                    data,
                    merge,
                },
            ],
        );

        let res = reqwest::Client::new()
            .post(commit_url(&project_id, &api_key))
            .bearer_auth(&id_token)
            .json(&body)
            .send()
            .await
            .map_err(|e| ServerFnError::new(format!("save failed: {e}")))?;

        if res.status() == reqwest::StatusCode::FORBIDDEN
            || res.status() == reqwest::StatusCode::UNAUTHORIZED
        {
            // This is the rules rejecting the write. Report it as such rather
            // than as a generic failure — it is the expected outcome for a
            // non-owner, a spent quota or a payload the shape checks refuse.
            return Err(ServerFnError::new(
                "Save rejected. You may not own this name, or the save limit is spent.",
            ));
        }
        if !res.status().is_success() {
            return Err(ServerFnError::new(format!(
                "save returned HTTP {}",
                res.status()
            )));
        }
        Ok(())
    }

    pub async fn query_own(
        collection: &str,
        id_token: String,
        uid: String,
    ) -> ServerFnResult<Option<(String, Value)>> {
        if id_token.is_empty() {
            return Err(ServerFnError::new("Not signed in."));
        }
        let (project_id, api_key) = config()?;

        let res = reqwest::Client::new()
            .post(run_query_url(&project_id, &api_key))
            .bearer_auth(&id_token)
            .json(&query_by_uid_body(collection, &uid))
            .send()
            .await
            .map_err(|e| ServerFnError::new(format!("profile lookup failed: {e}")))?;

        if !res.status().is_success() {
            return Err(ServerFnError::new(format!(
                "profile lookup returned HTTP {}",
                res.status()
            )));
        }

        let rows: Value = res
            .json()
            .await
            .map_err(|e| ServerFnError::new(format!("lookup response invalid: {e}")))?;

        // runQuery streams an array; rows without `document` are metadata.
        let Some(arr) = rows.as_array() else { return Ok(None) };
        for row in arr {
            if let Some(doc) = row.get("document") {
                let name = doc.get("name").and_then(Value::as_str).unwrap_or_default();
                let id = name.rsplit('/').next().unwrap_or_default().to_string();
                if id.is_empty() {
                    continue;
                }
                return Ok(Some((id, decode_fields(doc.get("fields")))));
            }
        }
        Ok(None)
    }
}
