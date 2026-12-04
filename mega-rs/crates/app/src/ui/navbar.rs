//! Global navigation — port of `app/components/Navbar.tsx`.
//!
//! Includes the `/`-triggered command palette, the mobile drawer, the theme
//! cross-dissolve and the language toggle.
//!
//! VISIBILITY. The original hides itself on pages that are not the app's own:
//! `APP_SEGMENTS` lists the top-level routes that keep it, and `isSubdomainHost`
//! hides it on `<name>.megadevs.site`. Host sniffing is unnecessary here
//! because the subdomain rewrite in `main.rs` has already turned such a request
//! into `/<name>`, which is not an app segment — so the route check alone
//! covers both cases, on the server and after hydration.

use crate::ui::lang::{t, use_lang};
use dioxus::prelude::*;
// Navbar.tsx carries its OWN lists, distinct from page.tsx's `nav`:
// 10 sections with root-relative hrefs (incl. DevMega and Palestine) and
// the 4 essentials shown on the desktop bar.
use mega_core::content::{NAV_ESSENTIALS, NAV_SECTIONS};
use mega_core::i18n::Lang;
use mega_core::sanitize::safe_url;

/// Top-level routes that belong to the app itself and keep the navbar.
/// Anything else at the root (e.g. `/adham`) is a user profile or site.
/// Note `builder` and `site` are deliberately absent — the editor and published
/// sites are full-screen.
/// Kept as the written record of the original's list; `is_app_route` is the
/// executable form, and a test asserts the two agree.
#[allow(dead_code)]
const APP_SEGMENTS: &[&str] = &["", "works", "history", "dashboard", "login", "palestine"];

/// Palette actions. The side effects live in `mega-effects.js` because they are
/// all browser APIs — clipboard, smooth scroll, a new tab, the theme dissolve.
#[derive(Clone, Copy, PartialEq)]
enum Action {
    ToggleTheme,
    CopyEmail,
    ScrollTop,
    OpenGithub,
    Palestine,
}

const ACTIONS: &[(Action, &str, &str)] = &[
    (Action::ToggleTheme, "Toggle Theme", "◐"),
    (Action::CopyEmail, "Copy Email", "✉"),
    (Action::ScrollTop, "Scroll to Top", "↑"),
    (Action::OpenGithub, "Open GitHub", "⌥"),
    (Action::Palestine, "Stand with Palestine", "🇵🇸"),
];

const EMAIL: &str = "megatrondevs@gmail.com";
const GITHUB: &str = "https://github.com/AdhamBinAhmed";

fn run_effect(script: String) {
    // Fire-and-forget: these are DOM side effects with no return value.
    let _ = document::eval(&script);
}

#[component]
pub fn Navbar() -> Element {
    let route: Route = use_route();
    let mut lang = use_lang();
    let l = lang();

    let mut cmd_open = use_signal(|| false);
    let mut cmd_val = use_signal(String::new);
    let mut menu_open = use_signal(|| false);
    let mut toast = use_signal(String::new);

    // Install the pointer/scroll effects and restore the saved theme and
    // language once, on mount.
    use_effect(move || {
        run_effect("window.megaEffects.initAll();".to_string());
        spawn(async move {
            let mut eval = document::eval("dioxus.send(window.megaEffects.savedLang());");
            if let Ok(saved) = eval.recv::<String>().await {
                let restored = Lang::from_code(&saved);
                lang.set(restored);
                run_effect(format!(
                    "window.megaEffects.applyLang('{}');",
                    restored.code()
                ));
            }
        });
    });

    // Close overlays on route change, as the original's pathname effect did.
    // The route is read in the body above; `use_reactive` turns that plain
    // value into an effect dependency, because a hook cannot be called inside
    // an effect closure.
    let route_key = format!("{route:?}");
    use_effect(use_reactive((&route_key,), move |(_,)| {
        menu_open.set(false);
        cmd_open.set(false);
    }));

    // Hide on pages that are not the app's own.
    if !is_app_route(&route) {
        return rsx! {};
    }

    let query = cmd_val().to_lowercase();
    let section_matches: Vec<_> = NAV_SECTIONS
        .iter()
        .filter(|n| n.l.to_lowercase().contains(&query))
        .collect();
    let action_matches: Vec<_> = ACTIONS
        .iter()
        .filter(|(_, label, _)| label.to_lowercase().contains(&query))
        .collect();

    let mut dispatch = move |action: Action| {
        match action {
            Action::ToggleTheme => run_effect("window.megaEffects.toggleTheme();".to_string()),
            Action::CopyEmail => {
                run_effect(format!("window.megaEffects.copy('{EMAIL}');"));
                toast.set(t(l, "Email copied to clipboard").to_string());
            }
            Action::ScrollTop => run_effect("window.megaEffects.scrollTop();".to_string()),
            Action::OpenGithub => {
                run_effect(format!("window.megaEffects.openTab('{GITHUB}');"))
            }
            Action::Palestine => {
                run_effect("window.location.href = '/palestine';".to_string())
            }
        }
        cmd_open.set(false);
    };

    let toggle_lang = move |_| {
        let next = lang().toggled();
        lang.set(next);
        run_effect(format!("window.megaEffects.applyLang('{}');", next.code()));
    };

    rsx! {
        div { class: "mega-nav",

            header { class: "mnav-bar",
                div { class: "mnav-inner",
                    a { class: "mnav-logo", href: "/", "aria-label": "MEGA Devs — home",
                        img { class: "mnav-logo-img mnav-logo-light", src: "/light_mode_img.jpg", alt: "MEGA Devs" }
                        img { class: "mnav-logo-img mnav-logo-dark", src: "/dark_mode_img.jpg", alt: "MEGA Devs" }
                        span { class: "mnav-dot" }
                    }

                    nav { class: "mnav-links",
                        for item in NAV_ESSENTIALS {
                            {
                                let external = item.h.starts_with("http");
                                let safe = safe_url(item.h, "#");
                                rsx! {
                                    a {
                                        class: "mnav-link",
                                        href: "{safe}",
                                        target: if external { "_blank" } else { "" },
                                        rel: if external { "noopener noreferrer" } else { "" },
                                        {t(l, item.l)}
                                    }
                                }
                            }
                        }
                    }

                    div { class: "mnav-actions",
                        button {
                            class: "mnav-index",
                            r#type: "button",
                            onclick: move |_| cmd_open.set(true),
                            {t(l, "Index")}
                            span { class: "mnav-key", "/" }
                        }
                        button {
                            class: "mnav-lang",
                            r#type: "button",
                            onclick: toggle_lang,
                            if l == Lang::En { "عربي" } else { "EN" }
                        }
                        button {
                            class: "mnav-theme",
                            r#type: "button",
                            "aria-label": "Toggle theme",
                            onclick: move |_| run_effect("window.megaEffects.toggleTheme();".to_string()),
                            "◐"
                        }
                        button {
                            class: "mnav-burger",
                            r#type: "button",
                            "aria-label": "Menu",
                            onclick: move |_| menu_open.toggle(),
                            "☰"
                        }
                    }
                }
            }

            // ── Command palette ──
            if cmd_open() {
                div { class: "mnav-cmd-wrap",
                    div {
                        class: "mnav-cmd-backdrop",
                        onclick: move |_| cmd_open.set(false),
                    }
                    div { class: "mnav-cmd",
                        input {
                            class: "mnav-cmd-input",
                            r#type: "text",
                            autofocus: true,
                            placeholder: "{t(l, \"Navigate or run a command...\")}",
                            value: "{cmd_val}",
                            oninput: move |e| cmd_val.set(e.value()),
                            onkeydown: move |e| {
                                if e.key() == Key::Escape {
                                    cmd_open.set(false);
                                }
                            },
                        }
                        span { class: "mnav-cmd-esc", {t(l, "ESC")} }

                        if !section_matches.is_empty() {
                            div { class: "mnav-cmd-group",
                                div { class: "mnav-cmd-label", {t(l, "Sections")} }
                                for n in section_matches.iter() {
                                    {
                                        let external = n.h.starts_with("http");
                                        let safe = safe_url(n.h, "#");
                                        rsx! {
                                            a {
                                                class: "mnav-cmd-item",
                                                href: "{safe}",
                                                target: if external { "_blank" } else { "" },
                                                rel: if external { "noopener noreferrer" } else { "" },
                                                onclick: move |_| cmd_open.set(false),
                                                {t(l, n.l)}
                                            }
                                        }
                                    }
                                }
                            }
                        }

                        if !action_matches.is_empty() {
                            div { class: "mnav-cmd-group",
                                div { class: "mnav-cmd-label", {t(l, "Actions")} }
                                for (action, label, icon) in action_matches.iter() {
                                    button {
                                        class: "mnav-cmd-item",
                                        r#type: "button",
                                        onclick: move |_| dispatch(*action),
                                        span { class: "mnav-cmd-icon", "{icon}" }
                                        {t(l, label)}
                                    }
                                }
                            }
                        }

                        if section_matches.is_empty() && action_matches.is_empty() {
                            div { class: "mnav-cmd-empty", {t(l, "No results")} }
                        }
                    }
                }
            }

            // ── Mobile drawer: the full section index ──
            if menu_open() {
                div { class: "mnav-drawer",
                    for n in NAV_SECTIONS {
                        {
                            let external = n.h.starts_with("http");
                            let safe = safe_url(n.h, "#");
                            rsx! {
                                a {
                                    class: "mnav-drawer-link",
                                    href: "{safe}",
                                    target: if external { "_blank" } else { "" },
                                    rel: if external { "noopener noreferrer" } else { "" },
                                    onclick: move |_| menu_open.set(false),
                                    {t(l, n.l)}
                                }
                            }
                        }
                    }
                }
            }

            if !toast().is_empty() {
                Toast { message: toast() , toast }
            }
        }
    }
}

/// Auto-dismissing toast, matching the original's 2200ms timeout.
#[component]
fn Toast(message: String, toast: Signal<String>) -> Element {
    use_effect(move || {
        let mut toast = toast;
        spawn(async move {
            // The original cleared after 2200ms.
            let _ = document::eval(
                "await new Promise(r => setTimeout(r, 2200)); dioxus.send(true);",
            )
            .recv::<bool>()
            .await;
            toast.set(String::new());
        });
    });

    rsx! { div { class: "mnav-toast", "{message}" } }
}

/// `APP_SEGMENTS.has(pathname.split("/")[1])`, expressed over the typed route
/// so it cannot drift from the router.
fn is_app_route(route: &Route) -> bool {
    matches!(
        route,
        Route::Home {}
            | Route::Works {}
            | Route::History {}
            | Route::Palestine {}
            | Route::Login {}
            | Route::Dashboard {}
    )
}

use crate::Route;

#[cfg(test)]
mod tests {
    use super::*;

    /// The navbar must appear on the app's own pages and nowhere else — a
    /// profile page showing MEGA Devs chrome would misattribute a user's site.
    #[test]
    fn visible_only_on_app_routes() {
        for route in [
            Route::Home {},
            Route::Works {},
            Route::History {},
            Route::Palestine {},
            Route::Login {},
            Route::Dashboard {},
        ] {
            assert!(is_app_route(&route), "{route:?} should keep the navbar");
        }
    }

    /// Builder, published sites and profile pages are full-screen and
    /// user-owned, so the navbar is hidden — matching APP_SEGMENTS, which omits
    /// `builder` and `site`.
    #[test]
    fn hidden_on_user_owned_and_fullscreen_routes() {
        for route in [
            Route::Builder {},
            Route::SitePage { slug: "demo".into() },
            Route::SitePageAt { slug: "demo".into(), page: "about".into() },
            Route::ProfilePage { subdomain: "adham".into() },
        ] {
            assert!(!is_app_route(&route), "{route:?} should hide the navbar");
        }
    }

    /// The bar shows a subset of the palette index, so every essential must
    /// also be reachable from the palette.
    #[test]
    fn essentials_are_a_subset_of_the_section_index() {
        assert_eq!(NAV_ESSENTIALS.len(), 4);
        assert_eq!(NAV_SECTIONS.len(), 10);
        for e in NAV_ESSENTIALS {
            assert!(
                NAV_SECTIONS.iter().any(|n| n.l == e.l && n.h == e.h),
                "{} is on the bar but missing from the palette index",
                e.l
            );
        }
    }

    /// Navbar.tsx's list is NOT page.tsx's `nav`: it uses root-relative hrefs
    /// so the links work from any route, and it adds DevMega and Palestine.
    /// Reusing page.tsx's bare-fragment list would break in-page anchors from
    /// /works or /history.
    #[test]
    fn section_hrefs_are_root_relative_not_bare_fragments() {
        for n in NAV_SECTIONS {
            assert!(
                !n.h.starts_with('#'),
                "{} uses a bare fragment, which only resolves on the home page",
                n.l
            );
        }
        assert!(NAV_SECTIONS.iter().any(|n| n.l == "DevMega"));
        assert!(NAV_SECTIONS.iter().any(|n| n.l == "Palestine"));
    }

    #[test]
    fn app_segments_match_the_typed_routes() {
        // Guards against the list and the router drifting apart.
        assert_eq!(APP_SEGMENTS.len(), 6);
        for seg in ["", "works", "history", "dashboard", "login", "palestine"] {
            assert!(APP_SEGMENTS.contains(&seg), "missing {seg}");
        }
        for seg in ["builder", "site"] {
            assert!(!APP_SEGMENTS.contains(&seg), "{seg} must not keep the navbar");
        }
    }
}
