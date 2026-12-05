// Control schemas for the Pro Designs editor.
//
// One entry per prop in each React Bits props table, with the upstream
// defaults. The editor, share links, localStorage, JSON import/export and the
// "Copy code" generator are all driven from these, so a prop that is listed
// here is editable, validated and exported everywhere at once.
//
// Deliberately NOT editable (documented here so the omission is intentional):
// - className / style: escape hatches for the host page's own layout. Letting
//   visitors inject arbitrary classes or inline CSS would let them break the
//   editor chrome and is not part of the design itself.
// - children (ReflectiveCard): arbitrary React content, which cannot be
//   serialised into a share link or JSON config safely.
// - onContactClick / onWebcamError: callbacks; the editor wires them to toasts.

export type DesignSlug = "profile-card" | "lanyard" | "reflective-card";

export type GroupId = "content" | "appearance" | "effects" | "motion" | "media" | "advanced";

export const GROUPS: { id: GroupId; label: string }[] = [
  { id: "content", label: "Content" },
  { id: "appearance", label: "Appearance" },
  { id: "effects", label: "Effects & Light" },
  { id: "motion", label: "Motion & Physics" },
  { id: "media", label: "Media" },
  { id: "advanced", label: "Advanced" },
];

interface BaseControl {
  key: string;
  label: string;
  group: GroupId;
  /** Shown under the control. Goes through i18n. */
  hint?: string;
  /** Only read on mount: a change remounts the component. */
  mountOnly?: boolean;
  /** Never written to share links, localStorage or exported JSON. */
  sessionOnly?: boolean;
}

export interface TextControl extends BaseControl {
  kind: "text";
  default: string;
  maxLength?: number;
}
export interface NumberControl extends BaseControl {
  kind: "number";
  default: number;
  min: number;
  max: number;
  step: number;
}
export interface BooleanControl extends BaseControl {
  kind: "boolean";
  default: boolean;
}
export interface SelectControl extends BaseControl {
  kind: "select";
  default: string;
  options: string[];
}
export interface ColorControl extends BaseControl {
  kind: "color";
  /** undefined = the prop is optional and unset by default. */
  default: string | undefined;
  optional?: boolean;
  /** Swatch to start from when an optional colour is switched on. */
  seed?: string;
}
export interface MediaControl extends BaseControl {
  kind: "image" | "video";
  default: string | undefined;
  /** The component loads it with crossOrigin="anonymous" (needs CORS). */
  cors?: boolean;
}
export interface SizeControl extends BaseControl {
  kind: "size";
  /** number = px, "50%" style string = percent of the preview stage. */
  default: number | string;
  maxPx: number;
}

export type Control =
  | TextControl
  | NumberControl
  | BooleanControl
  | SelectControl
  | ColorControl
  | MediaControl
  | SizeControl;

export type ConfigValue = string | number | boolean | undefined;
export type Config = Record<string, ConfigValue>;

export interface Preset {
  id: string;
  label: string;
  /** Only the props that differ from the defaults. */
  values: Config;
}

export interface DesignDef {
  slug: DesignSlug;
  component: "ProfileCard" | "Lanyard" | "ReflectiveCard";
  title: string;
  tagline: string;
  description: string;
  /** "webgl" | "webgl2" | null — what the preview needs to render. */
  needs: "webgl" | "webgl2" | null;
  controls: Control[];
  presets: Preset[];
}

const FOUNDER_PHOTO = "/developers/ahmed.jpg";
const CTO_PHOTO = "/developers/seif.jpg";
const PATTERN = "/pro-designs/mega-pattern.svg";
const BADGE_FRONT = "/pro-designs/badge-front.svg";
const BADGE_BACK = "/pro-designs/badge-back.svg";
const STRAP = "/pro-designs/strap.svg";
/** The site's brand red (app/styles/tokens.css --accent, dark theme). */
const BRAND_RED = "#ef4444";

const PROFILE_CARD: DesignDef = {
  slug: "profile-card",
  component: "ProfileCard",
  title: "Profile Card",
  tagline: "Holographic tilt card",
  description: "A glass profile card with a holographic foil that catches the light as it tilts toward the cursor.",
  needs: null,
  controls: [
    { kind: "text", key: "name", label: "Name", group: "content", default: "Javi A. Torres" },
    { kind: "text", key: "title", label: "Title", group: "content", default: "Software Engineer" },
    { kind: "text", key: "handle", label: "Handle (without @)", group: "content", default: "javicodes" },
    { kind: "text", key: "status", label: "Status", group: "content", default: "Online" },
    { kind: "text", key: "contactText", label: "Contact button", group: "content", default: "Contact" },
    { kind: "boolean", key: "showUserInfo", label: "Show footer", group: "content", default: true },

    { kind: "select", key: "theme", label: "Theme", group: "appearance", default: "dark", options: ["dark", "light"] },
    {
      kind: "color",
      key: "backdropColor",
      label: "Backdrop color",
      group: "appearance",
      default: undefined,
      optional: true,
      seed: "#1a0b0b",
      hint: "Off uses the theme color.",
    },
    { kind: "color", key: "statusColor", label: "Status dot", group: "appearance", default: "#22c55e" },
    { kind: "number", key: "radius", label: "Corner radius (px)", group: "appearance", default: 16, min: 0, max: 40, step: 1 },

    { kind: "number", key: "holo", label: "Holo foil", group: "effects", default: 0.8, min: 0, max: 1, step: 0.01 },
    { kind: "number", key: "glare", label: "Glare", group: "effects", default: 0.5, min: 0, max: 1, step: 0.01 },

    { kind: "boolean", key: "enableTilt", label: "Tilt toward cursor", group: "motion", default: true },
    { kind: "number", key: "tiltStrength", label: "Tilt strength (deg)", group: "motion", default: 12, min: 0, max: 30, step: 1 },
    { kind: "number", key: "parallax", label: "Parallax (px)", group: "motion", default: 8, min: 0, max: 24, step: 1 },
    {
      kind: "boolean",
      key: "intro",
      label: "Intro light sweep",
      group: "motion",
      default: true,
      mountOnly: true,
    },

    { kind: "image", key: "avatarUrl", label: "Portrait", group: "media", default: "" },
    { kind: "image", key: "iconUrl", label: "Foil pattern", group: "media", default: undefined, hint: "A tileable logo pattern; the foil shows through it." },
    { kind: "image", key: "miniAvatarUrl", label: "Mini avatar", group: "media", default: undefined },

    {
      kind: "boolean",
      key: "enableMobileTilt",
      label: "Phone motion tilt",
      group: "advanced",
      default: false,
      hint: "Tap the card on your phone to enable motion tilt (HTTPS required).",
    },
    {
      kind: "number",
      key: "mobileTiltSensitivity",
      label: "Phone tilt sensitivity",
      group: "advanced",
      default: 5,
      min: 1,
      max: 10,
      step: 0.5,
    },
  ],
  presets: [
    {
      id: "founder",
      label: "Adham — Founder",
      values: {
        name: "Adham Ahmed",
        title: "Founder · Frontend & ROM",
        handle: "AdhamBinAhmed",
        status: "Building",
        statusColor: BRAND_RED,
        avatarUrl: FOUNDER_PHOTO,
        miniAvatarUrl: FOUNDER_PHOTO,
        iconUrl: PATTERN,
        backdropColor: "#1a0b0b",
        holo: 0.9,
      },
    },
    {
      id: "cto",
      label: "Seif — CTO",
      values: {
        name: "Seif El-Din Ismail",
        title: "CTO · Full Stack & Root",
        handle: "QOS3",
        status: "Shipping",
        statusColor: BRAND_RED,
        avatarUrl: CTO_PHOTO,
        miniAvatarUrl: CTO_PHOTO,
        iconUrl: PATTERN,
        backdropColor: "#0b0b0d",
        glare: 0.65,
      },
    },
    {
      id: "studio",
      label: "MEGA Devs Studio",
      values: {
        name: "MEGA Devs",
        title: "Engineering Studio · Cairo",
        handle: "megadevs.site",
        status: "Taking projects",
        statusColor: BRAND_RED,
        contactText: "Hire us",
        iconUrl: PATTERN,
        backdropColor: BRAND_RED,
        radius: 8,
      },
    },
    {
      id: "silver",
      label: "Light Silver",
      values: {
        name: "Adham Ahmed",
        title: "Founder, MEGA Devs",
        handle: "AdhamBinAhmed",
        theme: "light",
        avatarUrl: FOUNDER_PHOTO,
        backdropColor: "#d4d4d8",
        holo: 0.5,
        glare: 0.35,
      },
    },
  ],
};

const LANYARD: DesignDef = {
  slug: "lanyard",
  component: "Lanyard",
  title: "Lanyard",
  tagline: "3D physics badge",
  description: "A badge on a fabric strap, simulated in real time. Drag it, throw it, click it to flip it.",
  needs: "webgl",
  controls: [
    { kind: "color", key: "cardColor", label: "Card color", group: "appearance", default: "#ffffff" },
    { kind: "select", key: "orientation", label: "Orientation", group: "appearance", default: "portrait", options: ["portrait", "landscape"] },
    {
      kind: "select",
      key: "finish",
      label: "Finish",
      group: "appearance",
      default: "glossy",
      options: ["glossy", "matte", "holographic", "metallic"],
    },
    { kind: "number", key: "cornerRadius", label: "Corner roundness", group: "appearance", default: 0.3, min: 0, max: 1, step: 0.01 },
    { kind: "number", key: "size", label: "Card size", group: "appearance", default: 0.6, min: 0.15, max: 0.9, step: 0.01 },
    { kind: "select", key: "anchor", label: "Anchor", group: "appearance", default: "center", options: ["left", "center", "right"] },
    { kind: "number", key: "strapLength", label: "Strap length", group: "appearance", default: 0.5, min: 0, max: 1, step: 0.01 },
    { kind: "color", key: "strapColor", label: "Strap color", group: "appearance", default: "#111111" },
    { kind: "number", key: "strapWidth", label: "Strap width", group: "appearance", default: 0.65, min: 0.4, max: 2, step: 0.05 },
    { kind: "select", key: "metal", label: "Clip metal", group: "appearance", default: "silver", options: ["graphite", "silver", "gold"] },

    { kind: "number", key: "gravity", label: "Gravity", group: "motion", default: 1, min: 0, max: 3, step: 0.05 },
    { kind: "number", key: "damping", label: "Damping", group: "motion", default: 0.5, min: 0, max: 1, step: 0.01 },
    { kind: "number", key: "elasticity", label: "Elasticity", group: "motion", default: 0.5, min: 0, max: 1, step: 0.01 },
    { kind: "number", key: "breeze", label: "Breeze", group: "motion", default: 0.5, min: 0, max: 1, step: 0.01 },
    {
      kind: "boolean",
      key: "interactive",
      label: "Interactive",
      group: "motion",
      default: true,
      hint: "Drag to swing, click to flip.",
    },
    { kind: "boolean", key: "intro", label: "Drop-in intro", group: "motion", default: true, mountOnly: true },

    { kind: "image", key: "frontImage", label: "Front image", group: "media", default: undefined, cors: true },
    {
      kind: "image",
      key: "backImage",
      label: "Back image",
      group: "media",
      default: undefined,
      cors: true,
      hint: "Falls back to the front image.",
    },
    { kind: "select", key: "imageFit", label: "Image fit", group: "media", default: "cover", options: ["cover", "contain"] },
    {
      kind: "image",
      key: "strapImage",
      label: "Strap image",
      group: "media",
      default: undefined,
      cors: true,
      hint: "A wide image repeats along the strap.",
    },
  ],
  presets: [
    {
      id: "badge",
      label: "MEGA Devs Badge",
      values: {
        frontImage: BADGE_FRONT,
        backImage: BADGE_BACK,
        cardColor: "#0b0b0d",
        strapImage: STRAP,
        strapColor: "#0b0b0d",
        metal: "graphite",
        cornerRadius: 0.2,
      },
    },
    {
      id: "founder",
      label: "Adham — Founder",
      values: {
        frontImage: FOUNDER_PHOTO,
        backImage: BADGE_BACK,
        cardColor: "#0b0b0d",
        finish: "holographic",
        strapColor: BRAND_RED,
        metal: "gold",
      },
    },
    {
      id: "cto",
      label: "Seif — CTO",
      values: {
        frontImage: CTO_PHOTO,
        backImage: BADGE_BACK,
        cardColor: "#0b0b0d",
        finish: "matte",
        strapColor: BRAND_RED,
        metal: "graphite",
      },
    },
    {
      id: "silver",
      label: "Light Silver",
      values: {
        frontImage: BADGE_FRONT,
        imageFit: "contain",
        cardColor: "#e7e7ea",
        finish: "metallic",
        strapColor: "#d4d4d8",
        metal: "silver",
        orientation: "landscape",
      },
    },
  ],
};

const REFLECTIVE_CARD: DesignDef = {
  slug: "reflective-card",
  component: "ReflectiveCard",
  title: "Reflective Card",
  tagline: "Brushed-metal ID card",
  description: "A WebGL2 metal ID card that reflects a video, or your camera, with a light band that sweeps as it tilts.",
  needs: "webgl2",
  controls: [
    { kind: "text", key: "name", label: "Name", group: "content", default: "Alexander Doe" },
    { kind: "text", key: "role", label: "Role", group: "content", default: "Senior Developer" },
    { kind: "text", key: "badge", label: "Badge", group: "content", default: "Verified" },
    { kind: "text", key: "status", label: "Status", group: "content", default: "Active" },
    { kind: "text", key: "idLabel", label: "ID label", group: "content", default: "ID number" },
    { kind: "text", key: "idValue", label: "ID value", group: "content", default: "8901 2345 6789" },

    { kind: "select", key: "theme", label: "Theme", group: "appearance", default: "dark", options: ["dark", "light"] },
    { kind: "color", key: "tint", label: "Metal tint", group: "appearance", default: "#ffffff" },
    { kind: "color", key: "statusColor", label: "Status dot", group: "appearance", default: "#22c55e" },
    { kind: "size", key: "width", label: "Width", group: "appearance", default: 320, maxPx: 640 },
    { kind: "size", key: "height", label: "Height", group: "appearance", default: 500, maxPx: 900 },
    { kind: "number", key: "radius", label: "Corner radius (px)", group: "appearance", default: 24, min: 0, max: 60, step: 1 },

    { kind: "number", key: "metalness", label: "Metalness", group: "effects", default: 1, min: 0, max: 1, step: 0.01 },
    { kind: "number", key: "roughness", label: "Roughness", group: "effects", default: 0.3, min: 0, max: 1, step: 0.01 },
    { kind: "number", key: "blurStrength", label: "Reflection blur (px)", group: "effects", default: 6, min: 0, max: 40, step: 0.5 },
    { kind: "number", key: "grayscale", label: "Grayscale", group: "effects", default: 1, min: 0, max: 1, step: 0.01 },
    { kind: "number", key: "warp", label: "Warp", group: "effects", default: 0.6, min: 0, max: 2, step: 0.01 },
    { kind: "number", key: "warpScale", label: "Warp scale", group: "effects", default: 1, min: 0.2, max: 4, step: 0.05 },
    { kind: "number", key: "shine", label: "Shine", group: "effects", default: 1, min: 0, max: 3, step: 0.05 },
    { kind: "number", key: "bevel", label: "Bevel (px)", group: "effects", default: 3, min: 0, max: 16, step: 0.5 },
    { kind: "number", key: "glare", label: "Glare", group: "effects", default: 0.5, min: 0, max: 1, step: 0.01 },

    { kind: "boolean", key: "enableTilt", label: "Tilt toward cursor", group: "motion", default: true },
    { kind: "number", key: "tiltStrength", label: "Tilt strength (deg)", group: "motion", default: 12, min: 0, max: 30, step: 1 },
    { kind: "boolean", key: "intro", label: "Intro fade & sweep", group: "motion", default: true, mountOnly: true },

    {
      kind: "video",
      key: "videoSrc",
      label: "Reflection video",
      group: "media",
      default: undefined,
      cors: true,
      hint: "Without one the card reflects a soft studio.",
    },
    {
      kind: "boolean",
      key: "webcam",
      label: "Reflect my camera",
      group: "media",
      default: false,
      sessionOnly: true,
      hint: "Asks for camera access. Nothing leaves your browser.",
    },
  ],
  presets: [
    {
      id: "founder",
      label: "Adham — Founder",
      values: {
        name: "Adham Ahmed",
        role: "Founder · Frontend & ROM",
        badge: "MEGA Devs",
        status: "Building",
        statusColor: BRAND_RED,
        idLabel: "Member",
        idValue: "MD-0001",
        tint: "#ffe1e1",
      },
    },
    {
      id: "cto",
      label: "Seif — CTO",
      values: {
        name: "Seif El-Din Ismail",
        role: "CTO · Full Stack & Root",
        badge: "MEGA Devs",
        status: "Shipping",
        statusColor: BRAND_RED,
        idLabel: "Member",
        idValue: "MD-0002",
        roughness: 0.45,
      },
    },
    {
      id: "badge",
      label: "MEGA Devs Badge",
      values: {
        name: "MEGA Devs",
        role: "Engineering Studio · Cairo",
        badge: "Studio pass",
        status: "All areas",
        statusColor: BRAND_RED,
        idLabel: "megadevs.site",
        idValue: "MEGA-2026",
        tint: BRAND_RED,
        shine: 1.4,
      },
    },
    {
      id: "silver",
      label: "Light Silver",
      values: {
        theme: "light",
        name: "Adham Ahmed",
        role: "Founder, MEGA Devs",
        badge: "MEGA Devs",
        idLabel: "Member",
        idValue: "MD-0001",
        roughness: 0.2,
        grayscale: 0.6,
      },
    },
  ],
};

export const DESIGNS: DesignDef[] = [PROFILE_CARD, LANYARD, REFLECTIVE_CARD];

export const DESIGN_BY_SLUG: Record<DesignSlug, DesignDef> = {
  "profile-card": PROFILE_CARD,
  lanyard: LANYARD,
  "reflective-card": REFLECTIVE_CARD,
};

export function isDesignSlug(value: string): value is DesignSlug {
  return value in DESIGN_BY_SLUG;
}

export function defaultsFor(design: DesignDef): Config {
  const out: Config = {};
  for (const c of design.controls) out[c.key] = c.default;
  return out;
}
