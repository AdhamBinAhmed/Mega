// Config plumbing for the Pro Designs editor: validation (every external input
// — share links, localStorage, imported JSON — goes through sanitizeConfig),
// share-link encoding, persistence and "Copy code" generation.

import {
  defaultsFor,
  type Config,
  type ConfigValue,
  type Control,
  type DesignDef,
  type DesignSlug,
} from "./schemas";

export const STORAGE_VERSION = 1;
export const storageKey = (slug: DesignSlug) => `pro-designs:v${STORAGE_VERSION}:${slug}`;

const MAX_TEXT = 120;
const MAX_URL = 2048;
const MAX_SHARE_CHARS = 8192;
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const SAFE_PATH = /^\/(?!\/)[A-Za-z0-9._~\-/%]+$/;
// Characters that could break out of a CSS url("…") or an attribute.
const UNSAFE_URL_CHARS = /["'\\<>\s()]/;

export function isBlobUrl(value: unknown): value is string {
  return typeof value === "string" && value.startsWith("blob:");
}

/**
 * Accepts http(s) URLs, same-origin `blob:` URLs (uploads in this tab) and
 * root-relative paths to this site's own assets. Returns the normalised URL,
 * or null when the value must be rejected.
 */
export function safeMediaUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!value || value.length > MAX_URL) return null;
  if (value.startsWith("/")) return SAFE_PATH.test(value) ? value : null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol === "blob:") {
    // Only object URLs minted by this origin (i.e. this tab's uploads).
    if (typeof window === "undefined") return null;
    if (!value.startsWith(`blob:${window.location.origin}/`)) return null;
    return UNSAFE_URL_CHARS.test(value) ? null : value;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password) return null;
  const href = url.href;
  return UNSAFE_URL_CHARS.test(href) ? null : href;
}

function sanitizeValue(control: Control, raw: unknown): { ok: true; value: ConfigValue } | { ok: false } {
  switch (control.kind) {
    case "text":
      if (typeof raw !== "string") return { ok: false };
      return { ok: true, value: raw.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, control.maxLength ?? MAX_TEXT) };
    case "number": {
      if (typeof raw !== "number" || !Number.isFinite(raw)) return { ok: false };
      return { ok: true, value: Math.min(control.max, Math.max(control.min, raw)) };
    }
    case "boolean":
      return typeof raw === "boolean" ? { ok: true, value: raw } : { ok: false };
    case "select":
      return typeof raw === "string" && control.options.includes(raw) ? { ok: true, value: raw } : { ok: false };
    case "color":
      if ((raw === null || raw === undefined) && control.optional) return { ok: true, value: undefined };
      return typeof raw === "string" && HEX.test(raw) ? { ok: true, value: raw.toLowerCase() } : { ok: false };
    case "image":
    case "video": {
      if (raw === null || raw === undefined || raw === "") {
        return { ok: true, value: control.default === "" ? "" : undefined };
      }
      const url = safeMediaUrl(raw);
      return url ? { ok: true, value: url } : { ok: false };
    }
    case "size": {
      if (typeof raw === "number" && Number.isFinite(raw)) {
        return { ok: true, value: Math.min(control.maxPx, Math.max(40, Math.round(raw))) };
      }
      if (typeof raw === "string") {
        const match = /^(\d{1,3}(?:\.\d+)?)%$/.exec(raw.trim());
        if (match) return { ok: true, value: `${Math.min(100, Math.max(5, Number(match[1])))}%` };
      }
      return { ok: false };
    }
  }
}

/** Builds a full, valid config from untrusted input. Unknown keys are dropped. */
export function sanitizeConfig(design: DesignDef, input: unknown): Config {
  const out = defaultsFor(design);
  if (!input || typeof input !== "object" || Array.isArray(input)) return out;
  const source = input as Record<string, unknown>;
  for (const control of design.controls) {
    if (!Object.prototype.hasOwnProperty.call(source, control.key)) continue;
    const result = sanitizeValue(control, source[control.key]);
    if (result.ok) out[control.key] = result.value;
  }
  return out;
}

export function valuesEqual(a: ConfigValue, b: ConfigValue): boolean {
  if (typeof a === "number" && typeof b === "number") return Math.abs(a - b) < 1e-9;
  return a === b;
}

/**
 * The props that differ from the defaults, ready for JSON. Optional props that
 * were switched off but default to on are written as null. Session-only props
 * (the webcam) and this tab's blob: uploads are never written out.
 */
export function portableDiff(design: DesignDef, config: Config): Record<string, string | number | boolean | null> {
  const out: Record<string, string | number | boolean | null> = {};
  for (const control of design.controls) {
    if (control.sessionOnly) continue;
    const value = config[control.key];
    if (isBlobUrl(value)) continue;
    if (valuesEqual(value, control.default)) continue;
    out[control.key] = value === undefined ? null : value;
  }
  return out;
}

export function hasBlobValues(config: Config): boolean {
  return Object.values(config).some(isBlobUrl);
}

/** Key that changes whenever a mount-only prop changes. */
export function mountKey(design: DesignDef, config: Config): string {
  return design.controls
    .filter((c) => c.mountOnly)
    .map((c) => `${c.key}=${String(config[c.key])}`)
    .join("|");
}

// ── Share links ────────────────────────────────────────────────────────────

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(encoded: string): string | null {
  if (encoded.length > MAX_SHARE_CHARS || !/^[A-Za-z0-9_-]*$/.test(encoded)) return null;
  try {
    const padded = encoded.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((encoded.length + 3) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

export function encodeShare(design: DesignDef, config: Config): string {
  return toBase64Url(JSON.stringify(portableDiff(design, config)));
}

/** Returns null when the param is missing or invalid (never throws). */
export function decodeShare(design: DesignDef, encoded: string | null): Config | null {
  if (!encoded) return null;
  const json = fromBase64Url(encoded);
  if (!json) return null;
  try {
    return sanitizeConfig(design, JSON.parse(json));
  } catch {
    return null;
  }
}

// ── localStorage ───────────────────────────────────────────────────────────

export function loadStored(design: DesignDef): Config | null {
  try {
    const raw = window.localStorage.getItem(storageKey(design.slug));
    if (!raw || raw.length > MAX_SHARE_CHARS * 2) return null;
    return sanitizeConfig(design, JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveStored(design: DesignDef, config: Config): void {
  try {
    window.localStorage.setItem(storageKey(design.slug), JSON.stringify(portableDiff(design, config)));
  } catch {
    // Private mode / quota: autosave is best effort.
  }
}

export function clearStored(design: DesignDef): void {
  try {
    window.localStorage.removeItem(storageKey(design.slug));
  } catch {
    // ignore
  }
}

// ── JSON import / export ───────────────────────────────────────────────────

export function exportJson(design: DesignDef, config: Config): string {
  return JSON.stringify(
    { design: design.slug, version: STORAGE_VERSION, config: portableDiff(design, config) },
    null,
    2
  );
}

export type ImportResult = { ok: true; config: Config } | { ok: false; error: string };

export function importJson(design: DesignDef, text: string): ImportResult {
  if (text.length > 64 * 1024) return { ok: false, error: "That file is too large." };
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: "That file is not valid JSON." };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, error: "That file is not a Pro Designs config." };
  }
  const record = parsed as Record<string, unknown>;
  if ("design" in record) {
    if (record.design !== design.slug) return { ok: false, error: "That config is for a different design." };
    return { ok: true, config: sanitizeConfig(design, record.config) };
  }
  return { ok: true, config: sanitizeConfig(design, record) };
}

// ── Copy code ──────────────────────────────────────────────────────────────

const PLACEHOLDER = { image: "/path/to/your-image.png", video: "/path/to/your-video.mp4" } as const;

function formatNumber(n: number): string {
  return String(Number(n.toFixed(4)));
}

function jsxAttr(key: string, value: string | number | boolean): string {
  if (typeof value === "number") return `${key}={${formatNumber(value)}}`;
  if (typeof value === "boolean") return `${key}={${value}}`;
  return /^[^"\\{}\n\r]*$/.test(value) ? `${key}="${value}"` : `${key}={${JSON.stringify(value)}}`;
}

/** JSX for the current config. Props equal to the defaults are omitted. */
export function generateCode(design: DesignDef, config: Config): string {
  const attrs: string[] = [];
  let usedPlaceholder = false;
  for (const control of design.controls) {
    const value = config[control.key];
    if (value === undefined || valuesEqual(value, control.default)) continue;
    if (isBlobUrl(value) && (control.kind === "image" || control.kind === "video")) {
      usedPlaceholder = true;
      attrs.push(jsxAttr(control.key, PLACEHOLDER[control.kind]));
      continue;
    }
    attrs.push(jsxAttr(control.key, value));
  }
  if (design.component === "ProfileCard") attrs.push("onContactClick={() => console.log('Contact clicked')}");
  if (design.component === "ReflectiveCard" && config.webcam) {
    attrs.push("onWebcamError={error => console.warn(error.message)}");
  }

  const lines: string[] = [`import ${design.component} from './${design.component}';`, ""];
  if (usedPlaceholder) {
    lines.push("// Uploaded files only live in your browser tab: replace the placeholder paths with your own assets.");
  }
  const indent = design.component === "Lanyard" ? "    " : "  ";
  const open = design.component === "Lanyard" ? "  " : "";
  if (design.component === "Lanyard") lines.push("<div style={{ width: '100%', height: '600px' }}>");
  if (attrs.length === 0) {
    lines.push(`${open}<${design.component} />`);
  } else {
    lines.push(`${open}<${design.component}`);
    for (const attr of attrs) lines.push(`${indent}${attr}`);
    lines.push(`${open}/>`);
  }
  if (design.component === "Lanyard") lines.push("</div>");
  return lines.join("\n");
}
