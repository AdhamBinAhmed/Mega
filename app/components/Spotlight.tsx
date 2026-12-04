"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Interactive spotlight (mandatory enhancement #2): a soft radial highlight
 * that follows the cursor across the wrapped region's cards.
 *
 * Implementation notes
 *  - one delegated pointermove per region (not per card), rAF-throttled;
 *  - writes CSS custom properties only — no React state, no re-renders;
 *  - listeners are never attached on coarse pointers or under reduced motion;
 *  - alpha is capped low (see --spot-strength in page CSS) so text contrast
 *    over the highlight is unchanged.
 */
export default function Spotlight({
  children,
  selector = ":scope > *",
  className,
}: {
  children: ReactNode;
  /** Which descendants receive the --mx/--my vars. */
  selector?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || still) return;

    let frame = 0;
    let activeCard: HTMLElement | null = null;
    let cachedRect: DOMRect | null = null;
    let pending: { el: HTMLElement; x: number; y: number } | null = null;

    const findCard = (targetNode: EventTarget | null): HTMLElement | null => {
      if (!(targetNode instanceof Element)) return null;
      if (selector === ":scope > *") {
        let node: HTMLElement | null = targetNode as HTMLElement;
        while (node && node.parentElement !== root) {
          node = node.parentElement;
        }
        return node && node.parentElement === root ? node : null;
      }
      const match = targetNode.closest<HTMLElement>(selector);
      return match && root.contains(match) ? match : null;
    };

    const invalidateRect = () => {
      if (cachedRect) cachedRect = null;
    };

    const flush = () => {
      frame = 0;
      if (!pending) return;
      const { el, x, y } = pending;
      if (el !== activeCard) {
        activeCard?.removeAttribute("data-spot");
        activeCard = el;
        el.setAttribute("data-spot", "");
      } else if (!el.hasAttribute("data-spot")) {
        el.setAttribute("data-spot", "");
      }
      el.style.setProperty("--mx", `${x.toFixed(1)}px`);
      el.style.setProperty("--my", `${y.toFixed(1)}px`);
      pending = null;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const card = findCard(e.target);
      if (!card) {
        if (activeCard) {
          activeCard.removeAttribute("data-spot");
          activeCard = null;
          cachedRect = null;
        }
        return;
      }
      if (card !== activeCard || !cachedRect) {
        cachedRect = card.getBoundingClientRect();
      }
      pending = {
        el: card,
        x: e.clientX - cachedRect.left,
        y: e.clientY - cachedRect.top,
      };
      if (!frame) frame = requestAnimationFrame(flush);
    };

    const onLeave = () => {
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      pending = null;
      cachedRect = null;
      if (activeCard) {
        activeCard.removeAttribute("data-spot");
        activeCard = null;
      }
    };

    root.addEventListener("pointermove", onMove, { passive: true });
    root.addEventListener("pointerleave", onLeave, { passive: true });
    window.addEventListener("scroll", invalidateRect, { passive: true });
    window.addEventListener("resize", invalidateRect, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", invalidateRect);
      window.removeEventListener("resize", invalidateRect);
      activeCard?.removeAttribute("data-spot");
    };
  }, [selector]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
