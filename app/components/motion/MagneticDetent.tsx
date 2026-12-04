// app/components/motion/MagneticDetent.tsx
"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { gsap, registerGsap } from "@/app/lib/gsap";
import { useReducedMotion } from "@/app/hooks/use-reduced-motion";

export interface MagneticDetentProps {
  children: ReactNode;
  strength?: number;
  className?: string;
}

const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";

export function MagneticDetent({
  children,
  strength = 8,
  className,
}: MagneticDetentProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();
  const maxPull = Math.min(8, Math.max(0, strength));

  useEffect(() => {
    registerGsap();
    const el = rootRef.current;
    if (!el) return;

    if (reducedMotion || maxPull <= 0) {
      gsap.set(el, { x: 0, y: 0 });
      return;
    }

    const mql =
      typeof window.matchMedia === "function"
        ? window.matchMedia(FINE_POINTER_QUERY)
        : null;

    let xTo: ((value: number) => gsap.core.Tween) | null = null;
    let yTo: ((value: number) => gsap.core.Tween) | null = null;
    let active = false;
    let cachedRect: DOMRect | null = null;
    let rafId = 0;
    let pendingX = 0;
    let pendingY = 0;

    const handlePointerEnter = () => {
      cachedRect = el.getBoundingClientRect();
    };

    const invalidateRect = () => {
      if (cachedRect) cachedRect = null;
    };

    const flushMove = () => {
      rafId = 0;
      if (!active || !xTo || !yTo) return;
      xTo(pendingX);
      yTo(pendingY);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!active || e.pointerType === "touch" || !xTo || !yTo) return;
      const rect = cachedRect ?? el.getBoundingClientRect();
      cachedRect = rect;
      if (rect.width <= 0 || rect.height <= 0) return;

      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;

      pendingX = Math.max(-1, Math.min(1, nx)) * maxPull;
      pendingY = Math.max(-1, Math.min(1, ny)) * maxPull;
      if (!rafId) {
        rafId = window.requestAnimationFrame(flushMove);
      }
    };

    const handleReset = () => {
      cachedRect = null;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (!xTo || !yTo) return;
      xTo(0);
      yTo(0);
    };

    const enable = () => {
      if (active) return;
      active = true;
      gsap.set(el, { willChange: "transform", force3D: true });
      xTo = gsap.quickTo(el, "x", { duration: 0.18, ease: "power3.out" });
      yTo = gsap.quickTo(el, "y", { duration: 0.18, ease: "power3.out" });
      el.addEventListener("pointerenter", handlePointerEnter, { passive: true });
      el.addEventListener("pointermove", handlePointerMove, { passive: true });
      el.addEventListener("pointerleave", handleReset, { passive: true });
      el.addEventListener("pointercancel", handleReset, { passive: true });
      window.addEventListener("scroll", invalidateRect, { passive: true });
      window.addEventListener("resize", invalidateRect, { passive: true });
    };

    const disable = () => {
      if (!active) return;
      active = false;
      cachedRect = null;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      el.removeEventListener("pointerenter", handlePointerEnter);
      el.removeEventListener("pointermove", handlePointerMove);
      el.removeEventListener("pointerleave", handleReset);
      el.removeEventListener("pointercancel", handleReset);
      window.removeEventListener("scroll", invalidateRect);
      window.removeEventListener("resize", invalidateRect);
      gsap.killTweensOf(el);
      gsap.set(el, { x: 0, y: 0, clearProps: "willChange" });
      xTo = null;
      yTo = null;
    };

    const syncPointerCapability = () => {
      if (mql ? mql.matches : false) {
        enable();
      } else {
        disable();
      }
    };

    syncPointerCapability();
    mql?.addEventListener("change", syncPointerCapability);

    return () => {
      mql?.removeEventListener("change", syncPointerCapability);
      disable();
      gsap.set(el, { clearProps: "x,y,willChange" });
    };
  }, [maxPull, reducedMotion]);

  return (
    <div
      ref={rootRef}
      className={className ? `inline-block ${className}` : "inline-block"}
    >
      {children}
    </div>
  );
}
