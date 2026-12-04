//! Decoder for Firestore REST document JSON.
//!
//! WHY REST RATHER THAN A SERVICE ACCOUNT. The Next app reads these documents
//! with the *client* SDK and no auth context (`lib/firebase.ts` is built purely
//! from `NEXT_PUBLIC_*` values), which is why `firestore.rules` can say
//! `allow read: if true`. The Firestore REST endpoint called with the same
//! public `apiKey` is subject to exactly those rules, so this reproduces the
//! existing behaviour with the existing configuration:
//!
//!   * no service account, no IAM role, no new credential;
//!   * security rules remain the real enforcement instead of being bypassed,
//!     so `firestore.rules` stays deployed and unchanged;
//!   * no new dependency — `reqwest` is already in the tree via dioxus.
//!
//! REST represents values as tagged singleton objects
//! (`{"stringValue": "x"}`), whereas the client SDK's `.data()` hands back
//! plain JSON. This module converts the former into the latter so the existing
//! `Profile` struct and `pages_from_doc` work unchanged.

use serde_json::{Map, Value};

/// Convert one REST-tagged value into the plain JSON the client SDK would give.
///
/// Unknown tags decode to `Null` rather than erroring: a document containing a
/// type this app never writes (a geo point, say) must not fail the whole page.
pub fn decode_value(v: &Value) -> Value {
    let obj = match v.as_object() {
        Some(o) => o,
        None => return Value::Null,
    };

    if let Some(s) = obj.get("stringValue") {
        return s.clone();
    }
    if let Some(b) = obj.get("booleanValue") {
        return b.clone();
    }
    // REST encodes integers as STRINGS to avoid precision loss in JSON. The
    // client SDK surfaces them as numbers, so parse them back.
    if let Some(i) = obj.get("integerValue") {
        if let Some(s) = i.as_str() {
            if let Ok(n) = s.parse::<i64>() {
                return Value::from(n);
            }
        }
        if i.is_number() {
            return i.clone();
        }
        return Value::Null;
    }
    if let Some(d) = obj.get("doubleValue") {
        return d.clone();
    }
    if obj.contains_key("nullValue") {
        return Value::Null;
    }
    // Timestamps arrive as RFC3339 strings; the app stores `updatedAt` as a
    // string anyway, so keeping the string shape matches what it reads.
    if let Some(ts) = obj.get("timestampValue") {
        return ts.clone();
    }
    if let Some(arr) = obj.get("arrayValue") {
        let values = arr
            .get("values")
            .and_then(Value::as_array)
            .map(|items| items.iter().map(decode_value).collect::<Vec<_>>())
            .unwrap_or_default();
        return Value::Array(values);
    }
    if let Some(map) = obj.get("mapValue") {
        return decode_fields(map.get("fields"));
    }

    Value::Null
}

/// Convert a REST `fields` object into a plain JSON object.
pub fn decode_fields(fields: Option<&Value>) -> Value {
    let mut out = Map::new();
    if let Some(obj) = fields.and_then(Value::as_object) {
        for (k, v) in obj {
            out.insert(k.clone(), decode_value(v));
        }
    }
    Value::Object(out)
}

/// Decode a whole REST document response into the shape `.data()` returns.
///
/// Returns `None` when the payload is not a document — which is how a missing
/// document arrives, since the endpoint answers 404 with an `error` object.
/// That maps onto `!docSnap.exists()` in the original.
pub fn decode_document(body: &Value) -> Option<Value> {
    if body.get("error").is_some() {
        return None;
    }
    // A real document always carries `name`; `fields` is absent when every
    // field is empty, which is still an existing document.
    body.get("name")?;
    Some(decode_fields(body.get("fields")))
}

/// Build the REST URL for a single document, mirroring
/// `getDoc(doc(db, collection, id))`.
///
/// `api_key` is the public `NEXT_PUBLIC_FIREBASE_API_KEY` — an identifier, not
/// a secret, and the same value already shipped in the client bundle.
pub fn document_url(project_id: &str, collection: &str, doc_id: &str, api_key: &str) -> String {
    format!(
        "https://firestore.googleapis.com/v1/projects/{project_id}/databases/(default)/documents/{collection}/{doc_id}?key={api_key}"
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn decodes_scalars_like_the_client_sdk() {
        assert_eq!(decode_value(&json!({"stringValue": "hi"})), json!("hi"));
        assert_eq!(decode_value(&json!({"booleanValue": true})), json!(true));
        assert_eq!(decode_value(&json!({"doubleValue": 1.5})), json!(1.5));
        assert_eq!(decode_value(&json!({"nullValue": null})), Value::Null);
    }

    /// REST sends integers as strings; the SDK surfaces numbers. Getting this
    /// wrong would make every `canvasHeight` / `fontSize` fail to deserialize.
    #[test]
    fn integer_strings_become_numbers() {
        let v = decode_value(&json!({"integerValue": "1200"}));
        assert_eq!(v, json!(1200));
        assert!(v.is_number(), "must be a number, not a string");
    }

    #[test]
    fn negative_and_large_integers_round_trip() {
        assert_eq!(decode_value(&json!({"integerValue": "-42"})), json!(-42));
        assert_eq!(
            decode_value(&json!({"integerValue": "9007199254740993"})),
            json!(9007199254740993i64)
        );
    }

    #[test]
    fn timestamps_stay_strings() {
        assert_eq!(
            decode_value(&json!({"timestampValue": "2026-11-03T00:00:00Z"})),
            json!("2026-11-03T00:00:00Z")
        );
    }

    #[test]
    fn decodes_arrays_and_nested_maps() {
        let v = decode_value(&json!({
            "arrayValue": { "values": [
                { "mapValue": { "fields": {
                    "id": { "stringValue": "1" },
                    "title": { "stringValue": "Blog" },
                    "url": { "stringValue": "https://x" }
                }}},
                { "stringValue": "plain" }
            ]}
        }));
        assert_eq!(
            v,
            json!([{ "id": "1", "title": "Blog", "url": "https://x" }, "plain"])
        );
    }

    #[test]
    fn empty_array_decodes_to_empty_not_null() {
        assert_eq!(decode_value(&json!({"arrayValue": {}})), json!([]));
    }

    /// A value type this app never writes must not poison the document.
    #[test]
    fn unknown_value_types_decode_to_null() {
        assert_eq!(
            decode_value(&json!({"geoPointValue": {"latitude": 1, "longitude": 2}})),
            Value::Null
        );
        assert_eq!(decode_value(&json!("not an object")), Value::Null);
    }

    #[test]
    fn decodes_a_whole_profile_document() {
        let body = json!({
            "name": "projects/p/databases/(default)/documents/profiles/adham",
            "fields": {
                "uid": { "stringValue": "u1" },
                "name": { "stringValue": "Adham" },
                "proDesign": { "booleanValue": true },
                "customLinks": { "arrayValue": { "values": [
                    { "mapValue": { "fields": {
                        "id": { "stringValue": "1" },
                        "title": { "stringValue": "Site" },
                        "url": { "stringValue": "https://x" }
                    }}}
                ]}}
            }
        });
        let data = decode_document(&body).expect("document should decode");
        assert_eq!(data["uid"], json!("u1"));
        assert_eq!(data["proDesign"], json!(true));
        assert_eq!(data["customLinks"][0]["title"], json!("Site"));

        // And the decoded shape must feed the existing struct unchanged.
        let p: crate::profile::Profile = serde_json::from_value(data).unwrap();
        assert_eq!(p.name, "Adham");
        assert!(p.pro_design);
        assert_eq!(p.custom_links.len(), 1);
    }

    /// The 404 body carries `error`; that is how "no such document" arrives,
    /// matching `!docSnap.exists()`.
    #[test]
    fn error_body_means_the_document_is_absent() {
        let body = json!({ "error": { "code": 404, "message": "Document not found" } });
        assert!(decode_document(&body).is_none());
    }

    /// A document with no fields still exists.
    #[test]
    fn document_without_fields_still_exists() {
        let body = json!({ "name": "projects/p/databases/(default)/documents/profiles/x" });
        assert_eq!(decode_document(&body), Some(json!({})));
    }

    #[test]
    fn decoded_site_document_feeds_pages_from_doc() {
        let body = json!({
            "name": "projects/p/databases/(default)/documents/sites/demo",
            "fields": {
                "slug": { "stringValue": "demo" },
                "pages": { "arrayValue": { "values": [
                    { "mapValue": { "fields": {
                        "name": { "stringValue": "Home" },
                        "canvasHeight": { "integerValue": "900" },
                        "elements": { "arrayValue": { "values": [] } }
                    }}}
                ]}}
            }
        });
        let data = decode_document(&body).unwrap();
        let pages = crate::builder::pages_from_doc(&data);
        assert_eq!(pages.len(), 1);
        assert_eq!(pages[0].name, "Home");
        // Proves the integerValue→number conversion reaches the real consumer.
        assert_eq!(pages[0].canvas_height, 900.0);
    }

    #[test]
    fn document_url_matches_the_rest_shape() {
        assert_eq!(
            document_url("my-proj", "profiles", "adham", "AIzaKEY"),
            "https://firestore.googleapis.com/v1/projects/my-proj/databases/(default)/documents/profiles/adham?key=AIzaKEY"
        );
    }
}
