// app/hooks/use-capability-tier.ts
"use client";

import { useSyncExternalStore } from "react";

export type CapabilityTier = 0 | 1 | 2;

const TIER_STORAGE_KEY = "kiln-gl-tier";
const FRAME_BUDGET_MS = 24;

interface NetworkInformationHint {
  readonly saveData?: boolean;
  addEventListener?: (type: string, listener: EventListener) => void;
  removeEventListener?: (type: string, listener: EventListener) => void;
}

interface NavigatorWithHints extends Navigator {
  readonly deviceMemory?: number;
  readonly connection?: NetworkInformationHint;
}

const listeners = new Set<() => void>();
let cachedHasWebgl: boolean | null = null;
let memoryDowngradeTier: CapabilityTier | null = null;

function notifyListeners(): void {
  listeners.forEach((listener) => listener());
}

function probeWebgl1Support(): boolean {
  if (cachedHasWebgl !== null) return cachedHasWebgl;
  if (
    typeof window === "undefined" ||
    typeof document === "undefined" ||
    typeof window.WebGLRenderingContext === "undefined"
  ) {
    return false;
  }

  try {
    const canvas = document.createElement("canvas");
    canvas.addEventListener(
      "webglcontextlost",
      (event) => {
        event.preventDefault();
      },
      { once: true }
    );
    const gl =
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("experimental-webgl", { failIfMajorPerformanceCaveat: false });
    const supported = Boolean(
      gl &&
        typeof (gl as WebGLRenderingContext).getParameter === "function" &&
        !(gl as WebGLRenderingContext).isContextLost()
    );
    if (gl && typeof (gl as WebGLRenderingContext).getExtension === "function") {
      (gl as WebGLRenderingContext).getExtension("WEBGL_lose_context")?.loseContext();
    }
    cachedHasWebgl = supported;
    return supported;
  } catch {
    cachedHasWebgl = false;
    return false;
  }
}

function readDevQueryTier(): CapabilityTier | null {
  if (process.env.NODE_ENV !== "production" && typeof window !== "undefined") {
    try {
      const raw = new URLSearchParams(window.location.search).get("tier");
      if (raw === "0") return 0;
      if (raw === "1") return 1;
      if (raw === "2") return 2;
    } catch {
      return null;
    }
  }
  return null;
}

function readPersistedTier(): CapabilityTier | null {
  if (typeof window === "undefined") return memoryDowngradeTier;
  let stored: CapabilityTier | null = null;
  try {
    const raw = window.sessionStorage.getItem(TIER_STORAGE_KEY);
    if (raw === "0") stored = 0;
    else if (raw === "1") stored = 1;
    else if (raw === "2") stored = 2;
  } catch {
    stored = null;
  }

  if (stored !== null && memoryDowngradeTier !== null) {
    return stored < memoryDowngradeTier ? stored : memoryDowngradeTier;
  }
  return stored ?? memoryDowngradeTier;
}

function computeHardwareTier(): CapabilityTier {
  if (typeof window === "undefined") return 0;

  const nav = window.navigator as NavigatorWithHints;
  const reducedMotion =
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const saveData = nav.connection?.saveData === true;
  const deviceMemory = nav.deviceMemory;

  if (
    !probeWebgl1Support() ||
    reducedMotion ||
    saveData ||
    (typeof deviceMemory === "number" && deviceMemory <= 2)
  ) {
    return 0;
  }

  const coarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  const cores = nav.hardwareConcurrency;

  if (
    coarsePointer ||
    (typeof cores === "number" && cores > 0 && cores <= 6) ||
    (typeof deviceMemory === "number" && deviceMemory <= 4)
  ) {
    return 1;
  }

  return 2;
}

function getSnapshot(): CapabilityTier {
  const devOverride = readDevQueryTier();
  if (devOverride !== null) return devOverride;

  const hardwareTier = computeHardwareTier();
  const persistedTier = readPersistedTier();
  if (persistedTier !== null) {
    return persistedTier < hardwareTier ? persistedTier : hardwareTier;
  }
  return hardwareTier;
}

function getServerSnapshot(): CapabilityTier {
  return 0;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window === "undefined") {
    return () => {
      listeners.delete(listener);
    };
  }

  const onExternalChange = () => listener();
  const mqMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const mqPointer = window.matchMedia?.("(pointer: coarse)");
  const conn = (window.navigator as NavigatorWithHints).connection;

  mqMotion?.addEventListener?.("change", onExternalChange);
  mqPointer?.addEventListener?.("change", onExternalChange);
  conn?.addEventListener?.("change", onExternalChange);
  window.addEventListener("storage", onExternalChange);
  if (process.env.NODE_ENV !== "production") {
    window.addEventListener("popstate", onExternalChange);
  }

  return () => {
    listeners.delete(listener);
    mqMotion?.removeEventListener?.("change", onExternalChange);
    mqPointer?.removeEventListener?.("change", onExternalChange);
    conn?.removeEventListener?.("change", onExternalChange);
    window.removeEventListener("storage", onExternalChange);
    if (process.env.NODE_ENV !== "production") {
      window.removeEventListener("popstate", onExternalChange);
    }
  };
}

/**
 * Downgrade WebGL capability tier by one step when the 10-frame GPU budget
 * exceeds 24ms, persisting the result in sessionStorage (`kiln-gl-tier`).
 */
export function reportWebglFrameBudget(avgMs: number): void {
  if (typeof window === "undefined" || !Number.isFinite(avgMs) || avgMs <= FRAME_BUDGET_MS) {
    return;
  }
  if (readDevQueryTier() !== null) return;

  const current = getSnapshot();
  if (current === 0) return;

  const nextTier: CapabilityTier = current === 2 ? 1 : 0;
  memoryDowngradeTier = nextTier;
  try {
    window.sessionStorage.setItem(TIER_STORAGE_KEY, String(nextTier));
  } catch {
    // Ignore storage write errors in restricted browsing contexts.
  }
  notifyListeners();
}

/**
 * Mark WebGL as unavailable if runtime context creation unexpectedly fails.
 */
export function reportWebglContextUnavailable(): void {
  if (cachedHasWebgl === false) return;
  cachedHasWebgl = false;
  notifyListeners();
}

export function useCapabilityTier(): 0 | 1 | 2 {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
