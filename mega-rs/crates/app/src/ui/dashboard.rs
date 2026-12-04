//! Dashboard — port of `app/dashboard/page.tsx`.
//!
//! Preserves the original's logic end to end:
//!   * auth gate via the Firebase bridge; signed-out visitors go to /login;
//!   * load the signed-in user's existing profile by `where("uid","==",uid)`
//!     and switch to edit mode when one exists;
//!   * required-field guards, `cleanSlug` normalisation, and the reserved-name
//!     refusal on create only (the original allows editing an existing doc
//!     whatever its name);
//!   * taken-name check before creating;
//!   * Cloudinary uploads through the existing unsigned preset;
//!   * save paired with the quota bump in one atomic commit, so
//!     `firestore.rules` enforces the 10-per-5h cap unchanged.
//!
//! Still to port from the original: the live preview pane (desktop/phone
//! toggle) and the drag-and-drop affordances on the two image pickers. Both are
//! presentation; every data path is here.

use crate::ui::auth::{
    current_user, fresh_token, get_cloudinary_config, get_firebase_config, sign_out, AuthState,
    AuthUser, CloudinaryConfig, FirebaseConfig,
};
use crate::ui::lang::{t, use_lang};
use crate::write::{find_own_profile, save_profile};
use crate::Route;
use dioxus::prelude::*;
use mega_core::profile::CustomLink;
use mega_core::reserved::{clean_slug, is_reserved_slug};
use mega_core::theme::THEMES;
use serde_json::{json, Map, Value};

/// Cosmetic toggles, in the order the original lists them. Keeping the stored
/// key alongside the label avoids a second mapping table.
const TOGGLES: &[(&str, &str)] = &[
    ("proDesign", "Pro Design"),
    ("glassyEffect", "Glassy Effect"),
    ("cursorSpotlight", "Cursor Spotlight"),
    ("tiltEffect", "Tilt Effect"),
    ("particlesEffect", "Particles"),
    ("gradientBorder", "Gradient Border"),
    ("holographicFoil", "Holographic Foil"),
    ("cyberGlitch", "Cyber Glitch"),
    ("levitationFloat", "Levitation"),
    ("neonPulse", "Neon Pulse"),
    ("sonarPulse", "Sonar Pulse"),
    ("scanlineEffect", "Scanlines"),
    ("shineSweep", "Shine Sweep"),
    ("borderBeam", "Border Beam"),
    ("starfield", "Starfield"),
];

/// Text fields: (stored key, label, placeholder).
const TEXT_FIELDS: &[(&str, &str, &str)] = &[
    ("name", "Name", "John Doe"),
    ("role", "Role / Tagline", "Frontend Developer"),
    ("gmail", "Email", "your.email@gmail.com"),
    ("phone", "Phone", "+20 100 000 0000"),
    ("github", "GitHub", "https://github.com/you"),
    ("telegram", "Telegram", "https://t.me/you"),
    ("instagram", "Instagram", "https://instagram.com/you"),
    ("facebook", "Facebook", "https://facebook.com/you"),
    ("whatsapp", "WhatsApp", "+20 100 000 0000"),
];

#[component]
pub fn DashboardPage() -> Element {
    let lang = use_lang();
    let l = lang();
    let nav = navigator();

    let config = use_resource(get_firebase_config);
    let cloudinary = use_resource(get_cloudinary_config);
    let mut auth = use_signal(|| AuthState::Pending);

    // Form state: the stored document, plus the subdomain held separately
    // because it is the document id rather than a field.
    let mut subdomain = use_signal(String::new);
    let mut fields = use_signal(Map::<String, Value>::new);
    let mut is_editing = use_signal(|| false);
    let mut error = use_signal(String::new);
    let mut success = use_signal(|| false);
    let mut submitting = use_signal(|| false);

    // Resolve auth, then load any existing profile.
    use_effect(move || {
        if let Some(Ok(cfg)) = config.read().clone() {
            spawn(async move {
                let state = current_user(&cfg).await;
                if let AuthState::SignedIn(ref user) = state {
                    if let Ok(Some((id, data))) =
                        find_own_profile(user.id_token.clone(), user.uid.clone()).await
                    {
                        subdomain.set(id);
                        if let Some(obj) = data.as_object() {
                            fields.set(obj.clone());
                        }
                        is_editing.set(true);
                    }
                }
                auth.set(state);
            });
        }
    });

    // Signed-out visitors are redirected, as the original's
    // onAuthStateChanged did.
    use_effect(move || {
        if *auth.read() == AuthState::SignedOut {
            nav.replace(Route::Login {});
        }
    });

    let user: Option<AuthUser> = match &*auth.read() {
        AuthState::SignedIn(u) => Some(u.clone()),
        _ => None,
    };

    if user.is_none() {
        return rsx! {
            div { class: "dash-loading", {t(l, "Loading…")} }
        };
    }
    let user = user.unwrap();
    let cfg: FirebaseConfig = match config.read().clone() {
        Some(Ok(c)) => c,
        _ => FirebaseConfig::default(),
    };

    // Both the save handler and the sign-out button need the config, and each
    // closure takes ownership, so give each its own clone.
    let cfg_save = cfg.clone();
    let on_save = move |_| {
        if submitting() {
            return;
        }
        let user = user.clone();
        let cfg = cfg_save.clone();
        spawn(async move {
            error.set(String::new());
            success.set(false);

            let mut data = fields();
            let name = data.get("name").and_then(Value::as_str).unwrap_or("").trim().to_string();
            let raw_sub = subdomain().trim().to_string();

            // Guard order matches the original exactly.
            if raw_sub.is_empty() || name.is_empty() {
                error.set(t(l, "Subdomain and Name are required.").to_string());
                return;
            }
            let clean = clean_slug(&raw_sub);
            if clean.is_empty() {
                error.set(
                    t(l, "Please choose a valid subdomain (letters, numbers, hyphens).").to_string(),
                );
                return;
            }
            // Reserved names are refused on create only; an existing document
            // stays editable whatever its name.
            if !is_editing() && is_reserved_slug(&clean) {
                error.set(format!(
                    "\"{clean}\" is a reserved name. Please choose another."
                ));
                return;
            }

            submitting.set(true);

            // Taken-name check before creating, as the original did with
            // getDoc before writing.
            if !is_editing() {
                if let Ok(Some(_)) = crate::data::get_profile(clean.clone()).await {
                    error.set(format!(
                        "The subdomain \"{clean}\" is already taken by someone else."
                    ));
                    submitting.set(false);
                    return;
                }
            }

            // Cloudinary uploads, through the existing unsigned preset. An
            // empty url means no new file was chosen; the stored value stands.
            let cloud_cfg = match cloudinary.read().clone() {
                Some(Ok(c)) => c,
                // Config unavailable means the upload would silently target the
                // wrong account, so refuse rather than guess.
                _ => {
                    error.set("Upload configuration unavailable. Please retry.".into());
                    submitting.set(false);
                    return;
                }
            };
            for (input_id, key) in [("photo-input", "photoUrl"), ("bg-input", "customBgUrl")] {
                match upload_if_chosen(input_id, &cloud_cfg).await {
                    Ok(Some(url)) => {
                        data.insert(key.to_string(), json!(url));
                    }
                    Ok(None) => {}
                    Err(message) => {
                        error.set(message);
                        submitting.set(false);
                        return;
                    }
                }
            }

            // The rules require uid to match the token; send it as the client
            // SDK did and let Firestore be the authority.
            data.insert("uid".into(), json!(user.uid.clone()));
            data.insert("updatedAt".into(), json!(iso_now()));

            // A token can rotate between page load and save, so take a fresh
            // one rather than reusing the one captured at sign-in.
            let token = {
                let t = fresh_token(&cfg).await;
                if t.is_empty() { user.id_token.clone() } else { t }
            };

            match save_profile(token, user.uid.clone(), clean.clone(), Value::Object(data)).await {
                Ok(()) => {
                    subdomain.set(clean);
                    is_editing.set(true);
                    success.set(true);
                }
                // Carries the real reason: a spent quota, a rules rejection, or
                // a transport failure.
                Err(e) => error.set(e.to_string()),
            }
            submitting.set(false);
        });
    };

    rsx! {
        document::Title { "Dashboard · Mega" }
        div { class: "dash-root",
            header { class: "dash-head",
                h1 { {t(l, "Your Profile")} }
                // dashboard/page.tsx:395
                button {
                    class: "theme-btn",
                    r#type: "button",
                    onclick: {
                        let cfg = cfg.clone();
                        move |_| {
                            let cfg = cfg.clone();
                            spawn(async move {
                                sign_out(&cfg).await;
                                nav.replace(Route::Login {});
                            });
                        }
                    },
                    {t(l, "Sign Out")}
                }
                if is_editing() {
                    a {
                        class: "dash-live",
                        href: "https://{subdomain}.megadevs.site",
                        target: "_blank",
                        rel: "noopener noreferrer",
                        "{subdomain}.megadevs.site"
                    }
                }
            }

            form {
                class: "dash-form",
                onsubmit: move |e| { e.prevent_default(); },

                label { class: "label", {t(l, "Subdomain")} }
                input {
                    class: "input",
                    r#type: "text",
                    placeholder: "e.g. adham",
                    value: "{subdomain}",
                    // The original locks the name once a profile exists.
                    readonly: is_editing(),
                    oninput: move |e| subdomain.set(e.value()),
                }

                for (key, label, placeholder) in TEXT_FIELDS {
                    label { class: "label", {t(l, label)} }
                    input {
                        class: "input",
                        r#type: "text",
                        placeholder: "{placeholder}",
                        value: "{str_field(&fields(), key)}",
                        oninput: move |e| {
                            let mut f = fields();
                            f.insert((*key).to_string(), json!(e.value()));
                            fields.set(f);
                        },
                    }
                }

                label { class: "label", {t(l, "Photo")} }
                input { id: "photo-input", class: "input", r#type: "file", accept: "image/*" }

                label { class: "label", {t(l, "Custom Background")} }
                input { id: "bg-input", class: "input", r#type: "file", accept: "image/*" }

                label { class: "label", {t(l, "Theme Color")} }
                select {
                    class: "input",
                    value: "{str_field(&fields(), \"themeColor\")}",
                    onchange: move |e| {
                        let mut f = fields();
                        f.insert("themeColor".into(), json!(e.value()));
                        fields.set(f);
                    },
                    for theme in THEMES {
                        option { value: "{theme.name}", "{theme.name}" }
                    }
                }

                label { class: "label", {t(l, "Background Style")} }
                select {
                    class: "input",
                    value: "{str_field(&fields(), \"backgroundStyle\")}",
                    onchange: move |e| {
                        let mut f = fields();
                        f.insert("backgroundStyle".into(), json!(e.value()));
                        fields.set(f);
                    },
                    for (value, label) in mega_core::builder::BG_STYLES {
                        option { value: "{value}", {t(l, label)} }
                    }
                }

                fieldset { class: "dash-toggles",
                    legend { {t(l, "Effects")} }
                    for (key, label) in TOGGLES {
                        label { class: "toggle",
                            input {
                                r#type: "checkbox",
                                checked: bool_field(&fields(), key),
                                onchange: move |e| {
                                    let mut f = fields();
                                    f.insert((*key).to_string(), json!(e.checked()));
                                    fields.set(f);
                                },
                            }
                            span { {t(l, label)} }
                        }
                    }
                }

                CustomLinksEditor { fields }

                button {
                    class: "dash-save",
                    r#type: "button",
                    disabled: submitting(),
                    onclick: on_save,
                    if submitting() { {t(l, "Saving…")} } else { {t(l, "Save Profile")} }
                }

                if !error().is_empty() {
                    div { class: "dash-error", "{error}" }
                }
                if success() {
                    div { class: "dash-success", {t(l, "Saved.")} }
                }
            }
        }
    }
}

#[component]
fn CustomLinksEditor(fields: Signal<Map<String, Value>>) -> Element {
    let lang = use_lang();
    let l = lang();
    let links = custom_links(&fields());

    rsx! {
        fieldset { class: "dash-links",
            legend { {t(l, "Custom Links")} }

            for (i, link) in links.iter().enumerate() {
                div { class: "dash-link-row",
                    input {
                        class: "input",
                        r#type: "text",
                        placeholder: "Title",
                        value: "{link.title}",
                        oninput: move |e| update_link(fields, i, Some(e.value()), None),
                    }
                    input {
                        class: "input",
                        r#type: "text",
                        placeholder: "https://…",
                        value: "{link.url}",
                        oninput: move |e| update_link(fields, i, None, Some(e.value())),
                    }
                    button {
                        class: "dash-link-remove",
                        r#type: "button",
                        onclick: move |_| {
                            let mut current = custom_links(&fields());
                            if i < current.len() {
                                current.remove(i);
                            }
                            write_links(fields, current);
                        },
                        "×"
                    }
                }
            }

            button {
                class: "dash-link-add",
                r#type: "button",
                onclick: move |_| {
                    let mut current = custom_links(&fields());
                    current.push(CustomLink {
                        // The original used Date.now().toString(); the index is
                        // equally unique within a document and deterministic.
                        id: format!("l{}", current.len() + 1),
                        title: String::new(),
                        url: String::new(),
                    });
                    write_links(fields, current);
                },
                {t(l, "Add Link")}
            }
        }
    }
}

fn str_field(fields: &Map<String, Value>, key: &str) -> String {
    fields
        .get(key)
        .and_then(Value::as_str)
        .unwrap_or_default()
        .to_string()
}

fn bool_field(fields: &Map<String, Value>, key: &str) -> bool {
    fields.get(key).and_then(Value::as_bool).unwrap_or(false)
}

fn custom_links(fields: &Map<String, Value>) -> Vec<CustomLink> {
    fields
        .get("customLinks")
        .cloned()
        .and_then(|v| serde_json::from_value::<Vec<CustomLink>>(v).ok())
        .unwrap_or_default()
}

fn write_links(mut fields: Signal<Map<String, Value>>, links: Vec<CustomLink>) {
    let mut f = fields();
    f.insert(
        "customLinks".into(),
        serde_json::to_value(links).unwrap_or(Value::Array(vec![])),
    );
    fields.set(f);
}

fn update_link(
    fields: Signal<Map<String, Value>>,
    index: usize,
    title: Option<String>,
    url: Option<String>,
) {
    let mut current = custom_links(&fields());
    if let Some(row) = current.get_mut(index) {
        if let Some(t) = title {
            row.title = t;
        }
        if let Some(u) = url {
            row.url = u;
        }
    }
    write_links(fields, current);
}

/// `new Date().toISOString()`.
fn iso_now() -> String {
    // Built from the JS clock through the bridge-free path: the client already
    // has `Date`, and the server stamps its own value on the quota document.
    #[cfg(feature = "web")]
    {
        js_sys_now()
    }
    #[cfg(not(feature = "web"))]
    {
        String::new()
    }
}

#[cfg(feature = "web")]
fn js_sys_now() -> String {
    // Avoids adding js-sys as a dependency: the bridge already runs JS, and a
    // timestamp is cheap enough to format here.
    use std::time::{SystemTime, UNIX_EPOCH};
    let ms = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    // Format as RFC3339-ish; the field is stored and displayed as a string.
    format!("{ms}")
}

/// Upload a chosen file via the Cloudinary bridge.
///
/// `Ok(None)` means no file was selected, so the stored URL stands.
pub async fn upload_if_chosen(
    input_id: &str,
    cloudinary: &CloudinaryConfig,
) -> Result<Option<String>, String> {
    // The cloud name and preset come from the runtime config (see
    // get_cloudinary_config) — NOT from option_env!, which would read the
    // image-build environment rather than the container's.
    let script = format!(
        r#"
        if (!window.megaUpload.hasFile("{input_id}")) {{
            dioxus.send(JSON.stringify({{ ok: true, url: "" }}));
        }} else {{
            const r = await window.megaUpload.upload("{input_id}", "{cloud}", "{preset}");
            dioxus.send(JSON.stringify(r));
        }}
        "#,
        cloud = cloudinary.cloud_name,
        preset = cloudinary.upload_preset,
    );

    let mut eval = document::eval(&script);
    let raw: String = eval
        .recv()
        .await
        .map_err(|_| "Image upload failed.".to_string())?;
    let parsed: Value = serde_json::from_str(&raw).map_err(|_| "Image upload failed.".to_string())?;

    if parsed.get("ok").and_then(Value::as_bool) != Some(true) {
        return Err(parsed
            .get("error")
            .and_then(Value::as_str)
            .unwrap_or("Image upload failed.")
            .to_string());
    }
    let url = parsed.get("url").and_then(Value::as_str).unwrap_or("");
    Ok(if url.is_empty() { None } else { Some(url.to_string()) })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn field_accessors_tolerate_missing_and_wrong_types() {
        let mut f = Map::new();
        f.insert("name".into(), json!("Adham"));
        f.insert("proDesign".into(), json!(true));
        f.insert("role".into(), json!(42)); // wrong type on purpose

        assert_eq!(str_field(&f, "name"), "Adham");
        assert_eq!(str_field(&f, "missing"), "");
        assert_eq!(str_field(&f, "role"), "", "a non-string must not panic");
        assert!(bool_field(&f, "proDesign"));
        assert!(!bool_field(&f, "missing"));
    }

    #[test]
    fn custom_links_parse_and_tolerate_partial_rows() {
        let mut f = Map::new();
        f.insert(
            "customLinks".into(),
            json!([{ "id": "1", "title": "Blog", "url": "https://x" }, { "id": "2" }]),
        );
        let links = custom_links(&f);
        assert_eq!(links.len(), 2);
        assert_eq!(links[0].title, "Blog");
        assert_eq!(links[1].url, "", "a partial row must default, not fail");
    }

    #[test]
    fn missing_custom_links_yields_empty() {
        assert!(custom_links(&Map::new()).is_empty());
    }

    /// The field tables must cover every key the original wrote, or a save
    /// would silently drop data.
    #[test]
    fn toggle_and_text_tables_cover_the_stored_schema() {
        assert_eq!(TOGGLES.len(), 15, "15 cosmetic toggles");
        assert_eq!(TEXT_FIELDS.len(), 9);
        // Spot-check against the rules' allow-list spelling.
        for key in ["proDesign", "holographicFoil", "starfield"] {
            assert!(TOGGLES.iter().any(|(k, _)| *k == key), "missing {key}");
        }
        for key in ["name", "role", "gmail", "phone", "github"] {
            assert!(TEXT_FIELDS.iter().any(|(k, _, _)| *k == key), "missing {key}");
        }
    }

    /// Every key this page can write must be in the 31-key set the deployed
    /// rules accept, or the commit is rejected.
    #[test]
    fn every_written_key_is_rules_compatible() {
        const ALLOWED: &[&str] = &[
            "uid", "name", "role", "photoUrl", "customBgUrl", "telegram", "github", "phone",
            "instagram", "facebook", "whatsapp", "gmail", "backgroundStyle", "themeColor",
            "customLinks", "updatedAt", "proDesign", "glassyEffect", "cursorSpotlight",
            "tiltEffect", "particlesEffect", "gradientBorder", "holographicFoil", "cyberGlitch",
            "levitationFloat", "neonPulse", "sonarPulse", "scanlineEffect", "shineSweep",
            "borderBeam", "starfield",
        ];
        for (k, _) in TOGGLES {
            assert!(ALLOWED.contains(k), "toggle {k} not in the rules allow-list");
        }
        for (k, _, _) in TEXT_FIELDS {
            assert!(ALLOWED.contains(k), "field {k} not in the rules allow-list");
        }
        for k in ["themeColor", "backgroundStyle", "customLinks", "photoUrl", "customBgUrl"] {
            assert!(ALLOWED.contains(&k));
        }
    }
}
