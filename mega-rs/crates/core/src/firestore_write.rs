//! Request builders for Firestore writes over REST.
//!
//! WHY THIS PRESERVES THE EXISTING SECURITY MODEL. The Next dashboard and
//! builder write with the client SDK as the signed-in user, so every write is
//! evaluated against `firestore.rules` — `isOwner()`, `claimsSelf()` and the
//! `quotaBumpedThisWrite()` pairing. Sending the same writes to the REST
//! `:commit` endpoint with the user's **ID token** keeps all of that: the rules
//! see the same `request.auth.uid`, and `:commit` is atomic, so the
//! `getAfter(rateLimits/{uid})` check still sees the counter bumped in the same
//! transaction.
//!
//! That is the whole reason a service account must NOT be used here: it would
//! bypass the rules and move enforcement into application code.
//!
//! This module is pure request construction — no network, no credentials — so
//! the payload shape is unit-testable.

use serde_json::{json, Map, Value};

/// Encode plain JSON into Firestore's REST tagged representation. Inverse of
/// [`crate::firestore_rest::decode_value`].
///
/// Integers are emitted as `integerValue` with a STRING payload, which is what
/// the REST API requires; non-integral numbers become `doubleValue`.
pub fn encode_value(v: &Value) -> Value {
    match v {
        Value::Null => json!({ "nullValue": null }),
        Value::Bool(b) => json!({ "booleanValue": b }),
        Value::String(s) => json!({ "stringValue": s }),
        Value::Number(n) => {
            if let Some(i) = n.as_i64() {
                // REST wants integers as strings.
                json!({ "integerValue": i.to_string() })
            } else {
                json!({ "doubleValue": n.as_f64().unwrap_or(0.0) })
            }
        }
        Value::Array(items) => {
            let values: Vec<Value> = items.iter().map(encode_value).collect();
            json!({ "arrayValue": { "values": values } })
        }
        Value::Object(map) => {
            json!({ "mapValue": { "fields": encode_fields(map) } })
        }
    }
}

/// Encode a plain JSON object into a REST `fields` map.
pub fn encode_fields(map: &Map<String, Value>) -> Value {
    let mut out = Map::new();
    for (k, v) in map {
        out.insert(k.clone(), encode_value(v));
    }
    Value::Object(out)
}

/// Fully-qualified document name, as `:commit` requires.
pub fn document_name(project_id: &str, collection: &str, doc_id: &str) -> String {
    format!("projects/{project_id}/databases/(default)/documents/{collection}/{doc_id}")
}

pub fn commit_url(project_id: &str, api_key: &str) -> String {
    format!(
        "https://firestore.googleapis.com/v1/projects/{project_id}/databases/(default)/documents:commit?key={api_key}"
    )
}

pub fn run_query_url(project_id: &str, api_key: &str) -> String {
    format!(
        "https://firestore.googleapis.com/v1/projects/{project_id}/databases/(default)/documents:runQuery?key={api_key}"
    )
}

/// One write in a commit.
pub struct DocWrite {
    pub collection: String,
    pub doc_id: String,
    pub data: Map<String, Value>,
    /// `true` reproduces `{ merge: true }` — only the supplied keys are
    /// touched. `false` replaces the document.
    pub merge: bool,
}

/// Build an atomic `:commit` body.
///
/// Atomicity is load-bearing, not an optimisation: `firestore.rules` requires
/// via `getAfter` that a content write is accompanied by a `rateLimits/{uid}`
/// bump **in the same commit**. Splitting these into two requests would be
/// rejected by the deployed rules, exactly as splitting the client SDK's
/// `writeBatch` would be.
pub fn commit_body(project_id: &str, writes: &[DocWrite]) -> Value {
    let encoded: Vec<Value> = writes
        .iter()
        .map(|w| {
            let mut entry = Map::new();
            entry.insert(
                "update".to_string(),
                json!({
                    "name": document_name(project_id, &w.collection, &w.doc_id),
                    "fields": encode_fields(&w.data),
                }),
            );
            if w.merge {
                // updateMask limits the write to the supplied keys, which is
                // what `{ merge: true }` does.
                let paths: Vec<String> = w.data.keys().cloned().collect();
                entry.insert(
                    "updateMask".to_string(),
                    json!({ "fieldPaths": paths }),
                );
            }
            Value::Object(entry)
        })
        .collect();

    json!({ "writes": encoded })
}

/// Build a `:runQuery` body for `where("uid", "==", uid)` on a collection —
/// the dashboard's lookup of the signed-in user's own profile.
pub fn query_by_uid_body(collection: &str, uid: &str) -> Value {
    json!({
        "structuredQuery": {
            "from": [{ "collectionId": collection }],
            "where": {
                "fieldFilter": {
                    "field": { "fieldPath": "uid" },
                    "op": "EQUAL",
                    "value": { "stringValue": uid }
                }
            },
            "limit": 1
        }
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::firestore_rest::decode_value;

    #[test]
    fn encodes_scalars() {
        assert_eq!(encode_value(&json!("hi")), json!({ "stringValue": "hi" }));
        assert_eq!(encode_value(&json!(true)), json!({ "booleanValue": true }));
        assert_eq!(encode_value(&Value::Null), json!({ "nullValue": null }));
    }

    /// REST requires integers as strings; sending a bare number is rejected.
    #[test]
    fn integers_are_encoded_as_strings() {
        assert_eq!(encode_value(&json!(1200)), json!({ "integerValue": "1200" }));
        assert_eq!(encode_value(&json!(-5)), json!({ "integerValue": "-5" }));
    }

    #[test]
    fn non_integral_numbers_become_doubles() {
        assert_eq!(encode_value(&json!(1.5)), json!({ "doubleValue": 1.5 }));
    }

    /// Encode then decode must be the identity for every shape the app stores.
    #[test]
    fn round_trips_through_the_decoder() {
        for original in [
            json!("text"),
            json!(true),
            json!(false),
            json!(1200),
            json!(-42),
            json!(1.5),
            json!([]),
            json!(["a", "b"]),
            json!({ "id": "1", "title": "Blog", "url": "https://x" }),
            json!({ "nested": { "deep": [1, 2, 3] } }),
        ] {
            let round_tripped = decode_value(&encode_value(&original));
            assert_eq!(round_tripped, original, "round trip failed for {original:?}");
        }
    }

    #[test]
    fn document_name_is_fully_qualified() {
        assert_eq!(
            document_name("p", "profiles", "adham"),
            "projects/p/databases/(default)/documents/profiles/adham"
        );
    }

    /// `{ merge: true }` must become an updateMask listing exactly the written
    /// keys, or the commit would replace the whole document.
    #[test]
    fn merge_write_sets_an_update_mask() {
        let mut data = Map::new();
        data.insert("name".to_string(), json!("Adham"));
        data.insert("uid".to_string(), json!("u1"));

        let body = commit_body(
            "p",
            &[DocWrite {
                collection: "profiles".into(),
                doc_id: "adham".into(),
                data,
                merge: true,
            }],
        );

        let w = &body["writes"][0];
        assert_eq!(
            w["update"]["name"],
            json!("projects/p/databases/(default)/documents/profiles/adham")
        );
        assert_eq!(w["update"]["fields"]["name"], json!({ "stringValue": "Adham" }));
        let mut paths: Vec<&str> = w["updateMask"]["fieldPaths"]
            .as_array()
            .unwrap()
            .iter()
            .map(|v| v.as_str().unwrap())
            .collect();
        paths.sort();
        assert_eq!(paths, vec!["name", "uid"]);
    }

    #[test]
    fn non_merge_write_has_no_update_mask() {
        let body = commit_body(
            "p",
            &[DocWrite {
                collection: "sites".into(),
                doc_id: "demo".into(),
                data: Map::new(),
                merge: false,
            }],
        );
        assert!(body["writes"][0].get("updateMask").is_none());
    }

    /// The deployed rules require the content write and the rateLimits bump in
    /// ONE commit (`getAfter`). Both must land in the same `writes` array.
    #[test]
    fn quota_bump_and_content_write_share_one_commit() {
        let mut profile = Map::new();
        profile.insert("uid".to_string(), json!("u1"));
        let mut quota = Map::new();
        quota.insert("uid".to_string(), json!("u1"));
        quota.insert("count".to_string(), json!(1));

        let body = commit_body(
            "p",
            &[
                DocWrite { collection: "rateLimits".into(), doc_id: "u1".into(), data: quota, merge: false },
                DocWrite { collection: "profiles".into(), doc_id: "adham".into(), data: profile, merge: true },
            ],
        );

        let writes = body["writes"].as_array().unwrap();
        assert_eq!(writes.len(), 2, "both writes must be in one atomic commit");
        assert!(writes[0]["update"]["name"].as_str().unwrap().ends_with("/rateLimits/u1"));
        assert!(writes[1]["update"]["name"].as_str().unwrap().ends_with("/profiles/adham"));
        // The counter is an integer and must be string-encoded for REST.
        assert_eq!(writes[0]["update"]["fields"]["count"], json!({ "integerValue": "1" }));
    }

    #[test]
    fn query_by_uid_matches_the_dashboard_lookup() {
        let body = query_by_uid_body("profiles", "u1");
        let q = &body["structuredQuery"];
        assert_eq!(q["from"][0]["collectionId"], json!("profiles"));
        assert_eq!(q["where"]["fieldFilter"]["field"]["fieldPath"], json!("uid"));
        assert_eq!(q["where"]["fieldFilter"]["op"], json!("EQUAL"));
        assert_eq!(q["where"]["fieldFilter"]["value"], json!({ "stringValue": "u1" }));
    }

    #[test]
    fn urls_target_the_right_endpoints() {
        assert!(commit_url("p", "k").ends_with("/documents:commit?key=k"));
        assert!(run_query_url("p", "k").ends_with("/documents:runQuery?key=k"));
    }
}
