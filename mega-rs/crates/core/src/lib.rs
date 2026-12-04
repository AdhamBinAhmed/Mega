//! Shared pure logic for Mega — wasm-safe, no server or UI dependencies.
//!
//! Ports of the TypeScript modules that carried security-relevant behaviour in
//! the Next.js app. These are kept in their own crate so they compile for
//! wasm32 unchanged and can be tested without building the Dioxus tree.

pub mod builder;
pub mod content;
pub mod firestore_rest;
pub mod firestore_write;
pub mod fonts;
pub mod i18n;
pub mod pro;
pub mod profile;
pub mod reserved;
pub mod sanitize;
pub mod theme;
