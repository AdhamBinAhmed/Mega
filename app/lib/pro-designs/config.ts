// Config plumbing for the portfolio "Card design" feature.
//
// A profile stores `cardDesign: { slug, config }` where `config` holds only
// the props the owner changed (overrides). At render time the card is
// resolved as: component defaults ← the owner's profile (name, role, photo…)
// ← overrides. Everything read from Firestore is untrusted (any signed-in user
// can write their own profile), so it always goes through sanitizeOverrides.

import {
  DESIGN_BY_SLUG,
  defaultsFor,
  isDesignSlug,
  type Config,
  type ConfigValue,
  type Control,
  type DesignDef,
  type DesignSlug,
} from "./schemas";

const MAX_TEXT = 120;
const MAX_URL = 2048;
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const SAFE_PATH = /^\/(?!\/)[A-Za-z0-9._~\-/%]+$/;
// Characters that could break out of a CSS url("…") or an attribute.
const UNSAFE_URL_CHARS = /["'\\<>\s()]/;

export function isBlobUrl(value: unknown): value is string {
  return typeof value === "string" && value.startsWith("blob:");
}

/**
 * Accepts http(s) URLs, same-origin `blob:` URLs (in-tab previews) and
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
    case "number":
      if (typeof raw !== "number" || !Number.isFinite(raw)) return { ok: false };
      return { ok: true, value: Math.min(control.max, Math.max(control.min, raw)) };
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

/** Keeps only known, valid props. Unknown keys and bad values are dropped. */
export function sanitizeOverrides(design: DesignDef, input: unknown): Config {
  const out: Config = {};
  if (!input || typeof input !== "object" || Array.isArray(input)) return out;
  const source = input as Record<string, unknown>;
  for (const control of design.controls) {
    if (!Object.prototype.hasOwnProperty.call(source, control.key)) continue;
    const result = sanitizeValue(control, source[control.key]);
    if (result.ok) out[control.key] = result.value;
  }
  return out;
}

export interface ProfileIdentity {
  name?: string;
  role?: string;
  subdomain?: string;
  photoUrl?: string;
}

/** defaults ← the owner's profile ← overrides, all validated. */
export function resolveConfig(design: DesignDef, overrides: Config, profile: ProfileIdentity): Config {
  const fromProfile: Record<string, unknown> = {};
  for (const [prop, field] of Object.entries(design.identity)) {
    const value = field ? profile[field] : undefined;
    if (typeof value === "string" && value.trim()) fromProfile[prop] = value.trim();
  }
  return {
    ...defaultsFor(design),
    ...sanitizeOverrides(design, fromProfile),
    ...sanitizeOverrides(design, overrides),
  };
}

export interface StoredCardDesign {
  slug: DesignSlug;
  config: Record<string, string | number | boolean | null>;
}

/**
 * What goes into Firestore. Session-only props (the webcam) and in-tab blob:
 * URLs are never saved; undefined is written as null (Firestore rejects
 * undefined) and read back as "unset".
 */
export function toStored(design: DesignDef, overrides: Config): StoredCardDesign {
  const config: StoredCardDesign["config"] = {};
  for (const control of design.controls) {
    if (control.sessionOnly || !(control.key in overrides)) continue;
    const value = overrides[control.key];
    if (isBlobUrl(value)) continue;
    config[control.key] = value === undefined ? null : value;
  }
  return { slug: design.slug, config };
}

/** Longest `cardDesign` JSON string accepted (mirrors firestore.rules). */
export const MAX_STORED_CHARS = 8000;

/**
 * Parses an untrusted `cardDesign` field from a profile document. It is stored
 * as a JSON string (so the security rules only need one cheap size check);
 * older documents may hold the object form, which is accepted too.
 */
export function readStored(raw: unknown): { design: DesignDef; overrides: Config } | null {
  if (typeof raw === "string") {
    if (raw.length > MAX_STORED_CHARS) return null;
    try {
      raw = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!raw || typeof raw !== "object") return null;
  const { slug, config } = raw as { slug?: unknown; config?: unknown };
  if (typeof slug !== "string" || !isDesignSlug(slug)) return null;
  const design = DESIGN_BY_SLUG[slug];
  return { design, overrides: sanitizeOverrides(design, config) };
}

/** Key that changes whenever a mount-only prop changes. */
export function mountKey(design: DesignDef, config: Config): string {
  return design.controls
    .filter((c) => c.mountOnly)
    .map((c) => `${c.key}=${String(config[c.key])}`)
    .join("|");
}

/** Untrusted Firestore value → clean stored shape (or null for "no design"). */
export function normalizeStored(raw: unknown): StoredCardDesign | null {
  const parsed = readStored(raw);
  return parsed ? toStored(parsed.design, parsed.overrides) : null;
}

/** The ProfileCard contact button: email the owner when possible, else jump to their links. */
export function contactHrefFor(gmail: unknown, fallbackAnchor: string): string {
  const email = typeof gmail === "string" ? gmail.trim() : "";
  return /^[^\s@<>"'()]+@[^\s@<>"'()]+\.[a-z]{2,}$/i.test(email) ? `mailto:${email}` : fallbackAnchor;
}

/** What the dashboard writes to Firestore: the validated design as JSON. */
export function serializeStored(stored: StoredCardDesign | null): string | null {
  const clean = normalizeStored(stored);
  if (!clean) return null;
  const json = JSON.stringify(clean);
  return json.length <= MAX_STORED_CHARS ? json : null;
}
