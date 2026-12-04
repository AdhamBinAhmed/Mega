// app/lib/gsap.ts
"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

let registered = false;
let pendingRefreshRaf = 0;

/**
 * Registers GSAP ScrollTrigger and useGSAP once on the client.
 * Safe to invoke multiple times or at top level of client modules.
 */
export function registerGsap(): void {
  if (registered || typeof window === "undefined") return;
  gsap.registerPlugin(ScrollTrigger, useGSAP);
  gsap.config({ force3D: true });
  ScrollTrigger.config({ ignoreMobileResize: true });
  registered = true;
}

/**
 * Coalesces multiple ScrollTrigger.refresh() requests (route swap, font load,
 * observer setup) into a single animation frame to prevent redundant full-page
 * layout measurements.
 */
export function scheduleScrollTriggerRefresh(): void {
  if (typeof window === "undefined") return;
  registerGsap();
  if (pendingRefreshRaf) return;
  pendingRefreshRaf = window.requestAnimationFrame(() => {
    pendingRefreshRaf = 0;
    ScrollTrigger.refresh();
  });
}

if (typeof window !== "undefined") {
  registerGsap();
}

export { gsap, ScrollTrigger, useGSAP };
