// app/hooks/use-theme-colors.ts
"use client";

import { useSyncExternalStore } from "react";

export type RgbTuple = [number, number, number];

export interface ThemeColors {
  base: RgbTuple;
  plate: RgbTuple;
  alloy: RgbTuple;
  specular: RgbTuple;
  volt: RgbTuple;
  isDark: boolean;
  isRtl: boolean;
}

const DARK_DEFAULTS = {
  base: [9 / 255, 10 / 255, 13 / 255] as RgbTuple,
  plate: [18 / 255, 20 / 255, 26 / 255] as RgbTuple,
  alloy: [59 / 255, 64 / 255, 77 / 255] as RgbTuple,
  specular: [232 / 255, 234 / 255, 238 / 255] as RgbTuple,
  volt: [184 / 255, 242 / 255, 0] as RgbTuple,
};

const LIGHT_DEFAULTS = {
  base: [241 / 255, 242 / 255, 244 / 255] as RgbTuple,
  plate: [230 / 255, 232 / 255, 236 / 255] as RgbTuple,
  alloy: [138 / 255, 144 / 255, 158 / 255] as RgbTuple,
  specular: [17 / 255, 19 / 255, 24 / 255] as RgbTuple,
  volt: [184 / 255, 242 / 255, 0] as RgbTuple,
};

const SERVER_THEME_COLORS: ThemeColors = {
  ...DARK_DEFAULTS,
  isDark: true,
  isRtl: false,
};

let cachedSnapshot: ThemeColors = SERVER_THEME_COLORS;
let cachedSignature = "";

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function parseCssColor(raw: string, fallback: RgbTuple): RgbTuple {
  const input = raw.trim().toLowerCase();
  if (!input) return fallback;

  if (input.startsWith("#")) {
    const hex = input.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      const r = Number.parseInt(hex[0] + hex[0], 16);
      const g = Number.parseInt(hex[1] + hex[1], 16);
      const b = Number.parseInt(hex[2] + hex[2], 16);
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
        return [r / 255, g / 255, b / 255];
      }
      return fallback;
    }
    if (hex.length === 6 || hex.length === 8) {
      const r = Number.parseInt(hex.slice(0, 2), 16);
      const g = Number.parseInt(hex.slice(2, 4), 16);
      const b = Number.parseInt(hex.slice(4, 6), 16);
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
        return [r / 255, g / 255, b / 255];
      }
      return fallback;
    }
    return fallback;
  }

  const rgbMatch = /^rgba?\(([^)]+)\)$/.exec(input);
  if (rgbMatch) {
    const channelsPart = rgbMatch[1].split("/")[0] ?? "";
    const parts = channelsPart
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean);
    if (parts.length >= 3) {
      const parsed = parts.slice(0, 3).map((token) => {
        if (token.endsWith("%")) {
          return Number.parseFloat(token) / 100;
        }
        return Number.parseFloat(token) / 255;
      });
      if (parsed.every((ch) => Number.isFinite(ch))) {
        return [clamp01(parsed[0]), clamp01(parsed[1]), clamp01(parsed[2])];
      }
    }
  }

  return fallback;
}

/**
 * Pure imperative DOM reader for WebGL uniform updates inside MutationObserver
 * without triggering React re-renders.
 */
export function readThemeColorsFromDom(): ThemeColors {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return SERVER_THEME_COLORS;
  }

  const root = document.documentElement;
  const isDark = root.getAttribute("data-theme") !== "light";
  const isRtl = root.getAttribute("dir") === "rtl";
  const defaults = isDark ? DARK_DEFAULTS : LIGHT_DEFAULTS;
  const styles = window.getComputedStyle(root);

  return {
    base: parseCssColor(styles.getPropertyValue("--canvas"), defaults.base),
    plate: parseCssColor(styles.getPropertyValue("--plate"), defaults.plate),
    alloy: parseCssColor(styles.getPropertyValue("--seam"), defaults.alloy),
    specular: parseCssColor(styles.getPropertyValue("--ink"), defaults.specular),
    volt: parseCssColor(styles.getPropertyValue("--volt"), defaults.volt),
    isDark,
    isRtl,
  };
}

function getSnapshot(): ThemeColors {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return SERVER_THEME_COLORS;
  }

  const root = document.documentElement;
  const themeAttr = root.getAttribute("data-theme") ?? "dark";
  const dirAttr = root.getAttribute("dir") ?? "ltr";
  const styles = window.getComputedStyle(root);
  const signature = [
    themeAttr,
    dirAttr,
    styles.getPropertyValue("--canvas").trim(),
    styles.getPropertyValue("--plate").trim(),
    styles.getPropertyValue("--seam").trim(),
    styles.getPropertyValue("--ink").trim(),
    styles.getPropertyValue("--volt").trim(),
  ].join("|");

  if (signature !== cachedSignature) {
    cachedSignature = signature;
    cachedSnapshot = readThemeColorsFromDom();
  }

  return cachedSnapshot;
}

function getServerSnapshot(): ThemeColors {
  return SERVER_THEME_COLORS;
}

function subscribe(onStoreChange: () => void): () => void {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return () => {};
  }

  const handleChange = () => onStoreChange();
  const observer = new MutationObserver(handleChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme", "dir", "lang"],
  });

  const mqContrast = window.matchMedia?.("(prefers-contrast: more)");
  mqContrast?.addEventListener?.("change", handleChange);

  return () => {
    observer.disconnect();
    mqContrast?.removeEventListener?.("change", handleChange);
  };
}

export function useThemeColors(): ThemeColors {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
