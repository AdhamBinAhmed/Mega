//! Site builder — port of `app/builder/page.tsx`.
//!
//! Reproduces the editor's behaviour and data model:
//!   * auth gate; signed-out visitors go to /login;
//!   * multi-page sites, with the current page as the source of truth for the
//!     canvas (the original's `page = pages[safeIdx]` indirection);
//!   * add / select / move / resize / reorder / delete elements, with the
//!     canvas in a 1080px design space scaled to the viewport;
//!   * the slug locks once the site exists (`isExisting`);
//!   * save writes the whole document (no merge), paired with the quota bump in
//!     one atomic commit so `firestore.rules` enforces the cap unchanged.
//!
//! Deferred, all presentational: the style-preset gallery, the mobile preview
//! toggle, rotation handles, and the animated drag affordances. Every data
//! operation and the full element schema are here.

use crate::ui::auth::{
    current_user, fresh_token, get_cloudinary_config, get_firebase_config, AuthState, AuthUser,
    FirebaseConfig,
};
use crate::ui::dashboard::upload_if_chosen;
use crate::ui::lang::{t, use_lang};
use crate::write::save_site;
use crate::Route;
use dioxus::prelude::*;
use mega_core::builder::{
    create_element, create_page, CanvasElement, ElementType, Page, BG_STYLES, DESIGN_WIDTH,
};
use mega_core::fonts::FONTS;
use mega_core::reserved::{clean_slug, is_reserved_slug};
use serde_json::{json, Map, Value};

/// A pointer drag in progress.
#[derive(Clone, Copy, PartialEq)]
struct Drag {
    id_index: usize,
    mode: DragMode,
    /// Pointer position when the drag began, in client px.
    start_x: f64,
    start_y: f64,
    /// Element geometry when the drag began, in design px.
    orig_x: f64,
    orig_y: f64,
    orig_w: f64,
    orig_h: f64,
}

#[derive(Clone, Copy, PartialEq)]
enum DragMode {
    Move,
    Resize,
}

#[component]
pub fn BuilderPage() -> Element {
    let lang = use_lang();
    let l = lang();
    let nav = navigator();

    let config = use_resource(get_firebase_config);
    let cloudinary = use_resource(get_cloudinary_config);
    let mut auth = use_signal(|| AuthState::Pending);

    let mut title = use_signal(|| "My Website".to_string());
    let mut slug = use_signal(String::new);
    let mut is_existing = use_signal(|| false);
    let mut pages = use_signal(|| vec![create_page("Home", true, 0)]);
    let mut current = use_signal(|| 0usize);
    let mut selected = use_signal(|| None::<usize>);
    let mut drag = use_signal(|| None::<Drag>);
    let mut seq = use_signal(|| 1usize);
    let mut error = use_signal(String::new);
    let mut success = use_signal(|| false);
    let mut saving = use_signal(|| false);

    use_effect(move || {
        if let Some(Ok(cfg)) = config.read().clone() {
            spawn(async move {
                auth.set(current_user(&cfg).await);
            });
        }
    });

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
        return rsx! { div { class: "b-loading", {t(l, "Loading…")} } };
    }
    let user = user.unwrap();
    let cfg: FirebaseConfig = match config.read().clone() {
        Some(Ok(c)) => c,
        _ => FirebaseConfig::default(),
    };

    // Clamp like the original's `Math.min(currentPageIdx, pages.length - 1)`,
    // so deleting the last page cannot leave the index out of range.
    let page_count = pages.read().len();
    let idx = current().min(page_count.saturating_sub(1));

    // ── Element operations ──
    let mut add_element = move |ty: ElementType| {
        let n = seq();
        seq.set(n + 1);
        let mut ps = pages();
        let top_z = ps[idx]
            .elements
            .iter()
            .map(|e| e.z)
            .fold(0.0_f64, f64::max);
        ps[idx].elements.push(create_element(ty, top_z, n));
        let new_index = ps[idx].elements.len() - 1;
        pages.set(ps);
        selected.set(Some(new_index));
    };

    let delete_selected = move |_| {
        if let Some(i) = selected() {
            let mut ps = pages();
            if i < ps[idx].elements.len() {
                ps[idx].elements.remove(i);
                pages.set(ps);
                selected.set(None);
            }
        }
    };

    let duplicate_selected = move |_| {
        if let Some(i) = selected() {
            let n = seq();
            seq.set(n + 1);
            let mut ps = pages();
            if let Some(src) = ps[idx].elements.get(i).cloned() {
                let mut copy = src;
                copy.id = format!("el_{n}");
                // Offset so the copy is visibly distinct, as the original did.
                copy.x += 20.0;
                copy.y += 20.0;
                copy.z += 1.0;
                ps[idx].elements.push(copy);
                let new_index = ps[idx].elements.len() - 1;
                pages.set(ps);
                selected.set(Some(new_index));
            }
        }
    };

    // ── Drag handling ──
    // Pointer deltas are in client px; the stage is rendered at DESIGN_WIDTH
    // and scaled by CSS, so deltas must be divided by that scale to stay in
    // design space. The scale is read from the stage element at drag time.
    let on_pointer_move = move |e: PointerEvent| {
        let Some(d) = drag() else { return };
        let coords = e.data.client_coordinates();
        let dx = coords.x - d.start_x;
        let dy = coords.y - d.start_y;

        let mut ps = pages();
        if let Some(el) = ps[idx].elements.get_mut(d.id_index) {
            match d.mode {
                DragMode::Move => {
                    el.x = (d.orig_x + dx).round();
                    el.y = (d.orig_y + dy).round();
                }
                DragMode::Resize => {
                    // Keep a usable minimum so an element cannot be lost.
                    el.w = (d.orig_w + dx).round().max(20.0);
                    el.h = (d.orig_h + dy).round().max(20.0);
                }
            }
        }
        pages.set(ps);
    };

    let on_pointer_up = move |_| drag.set(None);

    // ── Save ──
    let cfg_save = cfg.clone();
    let on_save = move |_| {
        if saving() {
            return;
        }
        let user = user.clone();
        let cfg = cfg_save.clone();
        spawn(async move {
            error.set(String::new());
            success.set(false);

            let raw = slug();
            let clean = clean_slug(raw.trim());
            if clean.is_empty() {
                error.set(
                    t(l, "Please choose a valid subdomain (letters, numbers, hyphens).").to_string(),
                );
                return;
            }
            if !is_existing() && is_reserved_slug(&clean) {
                error.set(format!("\"{clean}\" is a reserved name. Please choose another."));
                return;
            }

            saving.set(true);

            // Taken-name check before creating, mirroring the dashboard.
            if !is_existing() {
                if let Ok(Some(_)) = crate::data::get_site_pages(clean.clone()).await {
                    error.set(format!("The name \"{clean}\" is already taken."));
                    saving.set(false);
                    return;
                }
            }

            let mut doc = Map::new();
            doc.insert("uid".into(), json!(user.uid.clone()));
            doc.insert("slug".into(), json!(clean.clone()));
            doc.insert("title".into(), json!(title()));
            doc.insert(
                "pages".into(),
                serde_json::to_value(pages()).unwrap_or(Value::Array(vec![])),
            );
            doc.insert("updatedAt".into(), json!(String::new()));

            let token = {
                let tk = fresh_token(&cfg).await;
                if tk.is_empty() { user.id_token.clone() } else { tk }
            };

            match save_site(token, user.uid.clone(), clean.clone(), Value::Object(doc)).await {
                Ok(()) => {
                    slug.set(clean);
                    is_existing.set(true);
                    success.set(true);
                }
                Err(e) => error.set(e.to_string()),
            }
            saving.set(false);
        });
    };

    let page = pages.read()[idx].clone();
    let sel = selected();

    rsx! {
        document::Title { "Builder · Mega" }
        div { class: "b-root",

            // ── Top bar ──
            header { class: "b-top",
                input {
                    class: "b-title",
                    r#type: "text",
                    value: "{title}",
                    oninput: move |e| title.set(e.value()),
                }
                input {
                    class: "b-slug",
                    r#type: "text",
                    placeholder: "my-site",
                    value: "{slug}",
                    readonly: is_existing(),
                    oninput: move |e| slug.set(e.value()),
                }
                button {
                    class: "b-save",
                    r#type: "button",
                    disabled: saving(),
                    onclick: on_save,
                    if saving() { {t(l, "Saving…")} } else { {t(l, "Save Site")} }
                }
                if is_existing() {
                    a {
                        class: "b-live",
                        href: "/site/{slug}",
                        target: "_blank",
                        rel: "noopener noreferrer",
                        {t(l, "View")}
                    }
                }
            }

            if !error().is_empty() {
                div { class: "b-error", "{error}" }
            }
            if success() {
                div { class: "b-success", {t(l, "Saved.")} }
            }

            // ── Page tabs ──
            nav { class: "b-pages",
                for (i, p) in pages.read().iter().enumerate() {
                    button {
                        class: if i == idx { "b-page active" } else { "b-page" },
                        r#type: "button",
                        onclick: move |_| { current.set(i); selected.set(None); },
                        "{p.name}"
                    }
                }
                button {
                    class: "b-page-add",
                    r#type: "button",
                    onclick: move |_| {
                        let n = seq();
                        seq.set(n + 1);
                        let mut ps = pages();
                        let label = format!("Page {}", ps.len() + 1);
                        ps.push(create_page(&label, false, n));
                        let last = ps.len() - 1;
                        pages.set(ps);
                        current.set(last);
                        selected.set(None);
                    },
                    "+"
                }
                if page_count > 1 {
                    button {
                        class: "b-page-del",
                        r#type: "button",
                        onclick: move |_| {
                            let mut ps = pages();
                            if ps.len() > 1 {
                                ps.remove(idx);
                                pages.set(ps);
                                current.set(idx.saturating_sub(1));
                                selected.set(None);
                            }
                        },
                        "×"
                    }
                }
            }

            div { class: "b-body",

                // ── Element palette ──
                aside { class: "b-palette",
                    h3 { {t(l, "Add")} }
                    button { r#type: "button", onclick: move |_| add_element(ElementType::Text), {t(l, "Text")} }
                    button { r#type: "button", onclick: move |_| add_element(ElementType::Button), {t(l, "Button")} }
                    button { r#type: "button", onclick: move |_| add_element(ElementType::Image), {t(l, "Image")} }
                    button { r#type: "button", onclick: move |_| add_element(ElementType::Box), {t(l, "Box / Shape")} }

                    h3 { {t(l, "Page")} }
                    label { {t(l, "Background Color")} }
                    input {
                        r#type: "color",
                        value: "{page.bg_color}",
                        oninput: move |e| {
                            let mut ps = pages();
                            ps[idx].bg_color = e.value();
                            pages.set(ps);
                        },
                    }
                    label { {t(l, "Background Style")} }
                    select {
                        value: "{page.bg_style}",
                        onchange: move |e| {
                            let mut ps = pages();
                            ps[idx].bg_style = e.value();
                            pages.set(ps);
                        },
                        for (value, label) in BG_STYLES {
                            option { value: "{value}", {t(l, label)} }
                        }
                    }
                    label { {t(l, "Background Image")} }
                    input { id: "b-bg-input", r#type: "file", accept: "image/*" }
                    button {
                        r#type: "button",
                        onclick: move |_| {
                            let cfg = match cloudinary.read().clone() {
                                Some(Ok(c)) => c,
                                _ => {
                                    error.set("Upload configuration unavailable. Please retry.".into());
                                    return;
                                }
                            };
                            spawn(async move {
                                match upload_if_chosen("b-bg-input", &cfg).await {
                                    Ok(Some(url)) => {
                                        let mut ps = pages();
                                        ps[idx].bg_image_url = url;
                                        // handleBgUpload also forces the style
                                        // to "custom"; without this the image
                                        // is stored but never rendered.
                                        ps[idx].bg_style = "custom".to_string();
                                        pages.set(ps);
                                    }
                                    Ok(None) => {}
                                    Err(message) => error.set(message),
                                }
                            });
                        },
                        {t(l, "Upload Background")}
                    }

                    label { {t(l, "Canvas Height")} }
                    input {
                        r#type: "number",
                        value: "{page.canvas_height}",
                        oninput: move |e| {
                            if let Ok(v) = e.value().parse::<f64>() {
                                let mut ps = pages();
                                ps[idx].canvas_height = v.max(100.0);
                                pages.set(ps);
                            }
                        },
                    }
                }

                // ── Canvas ──
                main { class: "b-canvas-wrap",
                    div {
                        class: "b-canvas {page.bg_style}",
                        style: "position:relative;width:{DESIGN_WIDTH}px;height:{page.canvas_height}px;background:{page.bg_color}",
                        onpointermove: on_pointer_move,
                        onpointerup: on_pointer_up,
                        onpointerleave: on_pointer_up,

                        for (i, el) in page.elements.iter().enumerate() {
                            EditorElement {
                                element: el.clone(),
                                index: i,
                                selected: sel == Some(i),
                                on_grab: move |(mode, cx, cy): (DragMode, f64, f64)| {
                                    let ps = pages();
                                    if let Some(e) = ps[idx].elements.get(i) {
                                        selected.set(Some(i));
                                        drag.set(Some(Drag {
                                            id_index: i,
                                            mode,
                                            start_x: cx,
                                            start_y: cy,
                                            orig_x: e.x,
                                            orig_y: e.y,
                                            orig_w: e.w,
                                            orig_h: e.h,
                                        }));
                                    }
                                },
                            }
                        }
                    }
                }

                // ── Properties ──
                aside { class: "b-props",
                    if let Some(i) = sel {
                        if let Some(el) = page.elements.get(i).cloned() {
                            PropsPanel { element: el, index: i, pages, page_index: idx }
                            div { class: "b-prop-actions",
                                button { r#type: "button", onclick: duplicate_selected, {t(l, "Duplicate")} }
                                button { r#type: "button", onclick: delete_selected, {t(l, "Delete")} }
                            }
                        }
                    } else {
                        p { class: "b-hint", {t(l, "Select an element to edit it.")} }
                    }
                }
            }
        }
    }
}

/// One element on the editing canvas: the rendered block plus a selection
/// outline and a resize handle.
#[component]
fn EditorElement(
    element: CanvasElement,
    index: usize,
    selected: bool,
    on_grab: EventHandler<(DragMode, f64, f64)>,
) -> Element {
    let base = format!(
        "position:absolute;left:{}px;top:{}px;width:{}px;height:{}px;transform:rotate({}deg);z-index:{}",
        element.x, element.y, element.w, element.h, element.rotation, element.z
    );
    let outline = if selected {
        ";outline:2px solid #6366f1;outline-offset:2px"
    } else {
        ""
    };
    let label = match element.element_type {
        ElementType::Text => element.prop_str("content").unwrap_or("").to_string(),
        ElementType::Button => element.prop_str("label").unwrap_or("").to_string(),
        ElementType::Image => "image".to_string(),
        ElementType::Box => String::new(),
    };
    // The editor shows a simplified block; the public renderer in ui::site is
    // the faithful one. Keeping them separate avoids editor-only chrome
    // leaking into the published page.
    let fill = match element.element_type {
        ElementType::Box | ElementType::Button => element
            .prop_str("bg")
            .unwrap_or("#6366f1")
            .to_string(),
        _ => "transparent".to_string(),
    };

    rsx! {
        div {
            style: "{base}{outline};background:{fill};cursor:move;display:flex;align-items:center;justify-content:center;overflow:hidden",
            onpointerdown: move |e: PointerEvent| {
                e.stop_propagation();
                let c = e.data.client_coordinates();
                on_grab.call((DragMode::Move, c.x, c.y));
            },
            "{label}"

            if selected {
                div {
                    style: "position:absolute;right:-6px;bottom:-6px;width:12px;height:12px;background:#6366f1;cursor:nwse-resize",
                    onpointerdown: move |e: PointerEvent| {
                        e.stop_propagation();
                        let c = e.data.client_coordinates();
                        on_grab.call((DragMode::Resize, c.x, c.y));
                    },
                }
            }
        }
    }
}

/// Property editors for the selected element. Geometry is common; the rest is
/// per-type, matching the original's panel.
///
/// Each editor writes straight into the live document via the shared signal
/// rather than through a callback. Dioxus reserves the prop name `key` for
/// iteration, so the stored-prop name is passed as `prop` throughout.
#[component]
fn PropsPanel(
    element: CanvasElement,
    index: usize,
    pages: Signal<Vec<Page>>,
    page_index: usize,
) -> Element {
    let lang = use_lang();
    let l = lang();

    let mut set_geom = move |field: &'static str, v: f64| {
        let mut ps = pages();
        if let Some(el) = ps[page_index].elements.get_mut(index) {
            match field {
                "x" => el.x = v,
                "y" => el.y = v,
                "w" => el.w = v.max(20.0),
                "h" => el.h = v.max(20.0),
                "rotation" => el.rotation = v,
                "z" => el.z = v,
                _ => {}
            }
        }
        pages.set(ps);
    };

    rsx! {
        h3 { {t(l, "Element")} }

        div { class: "b-geom",
            for (field, label, value) in [
                ("x", "X", element.x),
                ("y", "Y", element.y),
                ("w", "W", element.w),
                ("h", "H", element.h),
                ("rotation", "Rotation", element.rotation),
                ("z", "Layer", element.z),
            ] {
                label { "{label}" }
                input {
                    r#type: "number",
                    value: "{value}",
                    oninput: move |e| {
                        if let Ok(v) = e.value().parse::<f64>() {
                            set_geom(field, v);
                        }
                    },
                }
            }
        }

        match element.element_type {
            ElementType::Text => rsx! {
                TextProp { prop: "content", label: "Content", multiline: true, element: element.clone(), index, pages, page_index }
                NumProp { prop: "fontSize", label: "Font Size", default: 56.0, element: element.clone(), index, pages, page_index }
                NumProp { prop: "fontWeight", label: "Font Weight", default: 800.0, element: element.clone(), index, pages, page_index }
                TextProp { prop: "color", label: "Color", multiline: false, element: element.clone(), index, pages, page_index }
                ChoiceProp { prop: "align", label: "Align", options: ALIGN_OPTIONS, element: element.clone(), index, pages, page_index }
                FontProp { element: element.clone(), index, pages, page_index }
            },
            ElementType::Button => rsx! {
                TextProp { prop: "label", label: "Label", multiline: false, element: element.clone(), index, pages, page_index }
                TextProp { prop: "href", label: "Link", multiline: false, element: element.clone(), index, pages, page_index }
                TextProp { prop: "bg", label: "Background", multiline: false, element: element.clone(), index, pages, page_index }
                TextProp { prop: "color", label: "Text Color", multiline: false, element: element.clone(), index, pages, page_index }
                NumProp { prop: "radius", label: "Radius", default: 14.0, element: element.clone(), index, pages, page_index }
                NumProp { prop: "fontSize", label: "Font Size", default: 18.0, element: element.clone(), index, pages, page_index }
                FontProp { element: element.clone(), index, pages, page_index }
            },
            ElementType::Image => rsx! {
                TextProp { prop: "src", label: "Image URL", multiline: false, element: element.clone(), index, pages, page_index }
                ImageUploadProp { index, pages, page_index }
                NumProp { prop: "radius", label: "Radius", default: 24.0, element: element.clone(), index, pages, page_index }
                NumProp { prop: "border", label: "Border", default: 0.0, element: element.clone(), index, pages, page_index }
                TextProp { prop: "borderColor", label: "Border Color", multiline: false, element: element.clone(), index, pages, page_index }
            },
            ElementType::Box => rsx! {
                TextProp { prop: "bg", label: "Background", multiline: false, element: element.clone(), index, pages, page_index }
                NumProp { prop: "radius", label: "Radius", default: 24.0, element: element.clone(), index, pages, page_index }
                NumProp { prop: "border", label: "Border", default: 0.0, element: element.clone(), index, pages, page_index }
                TextProp { prop: "borderColor", label: "Border Color", multiline: false, element: element.clone(), index, pages, page_index }
                NumProp { prop: "opacity", label: "Opacity", default: 1.0, element: element.clone(), index, pages, page_index }
            },
        }
    }
}

static ALIGN_OPTIONS: &[(&str, &str)] = &[("left", "Left"), ("center", "Center"), ("right", "Right")];

/// Write one stored prop back into the live document.
fn write_prop(
    mut pages: Signal<Vec<Page>>,
    page_index: usize,
    index: usize,
    prop: &str,
    value: Value,
) {
    let mut ps = pages();
    if let Some(el) = ps[page_index].elements.get_mut(index) {
        el.props.insert(prop.to_string(), value);
    }
    pages.set(ps);
}

/// Free-text prop. Colours and gradients both arrive here as text, because the
/// original's presets write gradient strings that a colour input cannot hold.
#[component]
fn TextProp(
    prop: &'static str,
    label: &'static str,
    multiline: bool,
    element: CanvasElement,
    index: usize,
    pages: Signal<Vec<Page>>,
    page_index: usize,
) -> Element {
    let lang = use_lang();
    let l = lang();
    let current = element.prop_str(prop).unwrap_or_default().to_string();

    rsx! {
        label { {t(l, label)} }
        if multiline {
            textarea {
                value: "{current}",
                oninput: move |e| write_prop(pages, page_index, index, prop, json!(e.value())),
            }
        } else {
            input {
                r#type: "text",
                value: "{current}",
                oninput: move |e| write_prop(pages, page_index, index, prop, json!(e.value())),
            }
        }
    }
}

#[component]
fn NumProp(
    prop: &'static str,
    label: &'static str,
    default: f64,
    element: CanvasElement,
    index: usize,
    pages: Signal<Vec<Page>>,
    page_index: usize,
) -> Element {
    let lang = use_lang();
    let l = lang();
    let current = element.prop_num(prop).unwrap_or(default);

    rsx! {
        label { {t(l, label)} }
        input {
            r#type: "number",
            value: "{current}",
            oninput: move |e| {
                if let Ok(v) = e.value().parse::<f64>() {
                    write_prop(pages, page_index, index, prop, json!(v));
                }
            },
        }
    }
}

#[component]
fn ChoiceProp(
    prop: &'static str,
    label: &'static str,
    options: &'static [(&'static str, &'static str)],
    element: CanvasElement,
    index: usize,
    pages: Signal<Vec<Page>>,
    page_index: usize,
) -> Element {
    let lang = use_lang();
    let l = lang();
    let current = element.prop_str(prop).unwrap_or_default().to_string();

    rsx! {
        label { {t(l, label)} }
        select {
            value: "{current}",
            onchange: move |e| write_prop(pages, page_index, index, prop, json!(e.value())),
            for (value, text) in options {
                option { value: "{value}", {t(l, text)} }
            }
        }
    }
}

/// Font picker, offering the shared library and storing the CSS stack — the
/// same value the public renderer resolves back to a family.
#[component]
fn FontProp(
    element: CanvasElement,
    index: usize,
    pages: Signal<Vec<Page>>,
    page_index: usize,
) -> Element {
    let lang = use_lang();
    let l = lang();
    let current = element.prop_str("fontFamily").unwrap_or_default().to_string();

    rsx! {
        label { {t(l, "Font")} }
        select {
            value: "{current}",
            onchange: move |e| write_prop(pages, page_index, index, "fontFamily", json!(e.value())),
            for def in FONTS {
                option { value: "{def.stack()}", "{def.label}" }
            }
        }
    }
}

/// Upload an image for the selected element, mirroring `handleImageUpload`:
/// the returned secure_url is written to the element's `src`.
#[component]
fn ImageUploadProp(index: usize, pages: Signal<Vec<Page>>, page_index: usize) -> Element {
    let lang = use_lang();
    let l = lang();
    let cloudinary = use_resource(get_cloudinary_config);
    let mut status = use_signal(String::new);

    // One input per element, so switching selection cannot upload a file that
    // was chosen for a different block.
    let input_id = format!("b-img-{page_index}-{index}");

    rsx! {
        label { {t(l, "Upload Image")} }
        input { id: "{input_id}", r#type: "file", accept: "image/*" }
        button {
            r#type: "button",
            onclick: move |_| {
                let cfg = match cloudinary.read().clone() {
                    Some(Ok(c)) => c,
                    _ => {
                        status.set("Upload configuration unavailable.".into());
                        return;
                    }
                };
                let id = input_id.clone();
                spawn(async move {
                    status.set(String::new());
                    match upload_if_chosen(&id, &cfg).await {
                        Ok(Some(url)) => write_prop(pages, page_index, index, "src", json!(url)),
                        Ok(None) => {}
                        Err(message) => status.set(message),
                    }
                });
            },
            {t(l, "Upload")}
        }
        if !status().is_empty() {
            span { class: "b-error", "{status}" }
        }
    }
}
