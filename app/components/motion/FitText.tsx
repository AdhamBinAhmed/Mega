// app/components/motion/FitText.tsx
"use client";

import { useEffect, useRef, type ReactNode } from "react";

export interface FitTextProps {
  children: ReactNode;
  className?: string;
  minSize?: number;
  maxSize?: number;
}

export function FitText({
  children,
  className,
  minSize = 28,
  maxSize = 152,
}: FitTextProps) {
  const containerRef = useRef<HTMLSpanElement | null>(null);
  const textRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const text = textRef.current;
    if (!container || !text) return;

    let rafId = 0;
    let cancelled = false;

    const measureAndFit = () => {
      if (cancelled) return;
      const availableWidth = container.clientWidth;
      if (availableWidth <= 0) return;

      // Keep letter-spacing untouched so Arabic cursive shaping remains intact.
      if (text.style.whiteSpace !== "nowrap") {
        text.style.whiteSpace = "nowrap";
      }

      const computedSize = parseFloat(window.getComputedStyle(text).fontSize) || maxSize;
      const measured = text.getBoundingClientRect().width;
      if (measured <= 0 || computedSize <= 0) return;

      const floor = Math.min(minSize, maxSize);
      const ceiling = Math.max(minSize, maxSize);
      const ratioTarget = computedSize * (availableWidth / measured);
      let nextSize = Math.max(floor, Math.min(ceiling, ratioTarget));

      if (Math.abs(nextSize - computedSize) >= 0.25) {
        text.style.fontSize = `${nextSize.toFixed(2)}px`;
      }

      let verifiedWidth = text.getBoundingClientRect().width;
      if (verifiedWidth > availableWidth && nextSize > floor) {
        nextSize = Math.max(
          floor,
          Math.min(ceiling, nextSize * (availableWidth / verifiedWidth) * 0.992)
        );
        text.style.fontSize = `${nextSize.toFixed(2)}px`;
        verifiedWidth = text.getBoundingClientRect().width;
      }

      const nextWrap = verifiedWidth > availableWidth + 1 ? "normal" : "nowrap";
      if (text.style.whiteSpace !== nextWrap) {
        text.style.whiteSpace = nextWrap;
      }
    };

    const scheduleFit = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        measureAndFit();
      });
    };

    scheduleFit();

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            scheduleFit();
          })
        : null;
    resizeObserver?.observe(container);

    const langObserver =
      typeof MutationObserver !== "undefined"
        ? new MutationObserver(() => {
            scheduleFit();
          })
        : null;
    langObserver?.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["lang", "dir"],
    });

    document.fonts?.ready.then(() => {
      if (!cancelled) scheduleFit();
    });

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      langObserver?.disconnect();
    };
  }, [children, minSize, maxSize]);

  return (
    <span
      ref={containerRef}
      className={className ? `block w-full min-w-0 ${className}` : "block w-full min-w-0"}
      style={{ contain: "layout" }}
    >
      <span
        ref={textRef}
        className="inline-block max-w-full align-baseline"
        style={{
          fontSize: `clamp(${minSize}px, 8.5vw, ${maxSize}px)`,
          lineHeight: "inherit",
        }}
      >
        {children}
      </span>
    </span>
  );
}
