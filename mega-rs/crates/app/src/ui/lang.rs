//! Language context — the Dioxus equivalent of `LanguageProvider` in
//! `app/lib/i18n.tsx`.
//!
//! The original persisted the choice in `localStorage` under "lang" and
//! mirrored it onto `<html lang>` / `<html dir>`. Persistence and the
//! full-screen wipe transition are client-side concerns and land with the
//! animation pass; this provides the part every page needs now: a current
//! language and a translate helper.

use dioxus::prelude::*;
use mega_core::i18n::Lang;

/// Wrap the app once so every component can read the language.
pub fn provide_lang() {
    use_context_provider(|| Signal::new(Lang::En));
}

pub fn use_lang() -> Signal<Lang> {
    use_context::<Signal<Lang>>()
}

/// Translate an English source string. Mirrors `t(...)`: the English text IS
/// the key, and an untranslated string falls back to itself rather than
/// rendering blank.
pub fn t(lang: Lang, key: &'static str) -> &'static str {
    match lang {
        Lang::En => key,
        Lang::Ar => mega_core::i18n::lookup_ar(key).unwrap_or(key),
    }
}

// No runtime-string translator here on purpose: the dictionary is keyed by the
// marketing copy's English source strings, and user-supplied values (a profile
// name or role read from Firestore) must never be run through it — a user whose
// role happened to match a dictionary key would see it silently rewritten.
