"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { scheduleScrollTriggerRefresh } from "@/app/lib/gsap";
import AnimatedContent from "./reactbits/AnimatedContent";

/**
 * House scroll-reveal (5B.2.8). Wraps AnimatedContent with the brand motion
 * settings so every section on /, /history, /works, /palestine reveals the
 * same way — calmer than the component's demo defaults.
 */
export default function Reveal({
  children,
  stagger,
  calm = false,
  className,
}: {
  children: ReactNode;
  /** Set for grids/lists so children cascade (0.08 house value). */
  stagger?: number;
  /** /palestine: shorter travel, slower. */
  calm?: boolean;
  className?: string;
}) {
  return (
    <AnimatedContent
      distance={calm ? 18 : 22}
      direction="vertical"
      duration={calm ? 0.65 : 0.48}
      ease="power3.out"
      blur={0}
      threshold={0.08}
      once
      stagger={stagger}
      className={className}
    >
      {children}
    </AnimatedContent>
  );
}

/**
 * ScrollTrigger measures layout once; webfont swaps and client-side route
 * changes move everything, so positions must be recomputed afterwards.
 */
export function RevealRefresher() {
  const pathname = usePathname();

  useEffect(() => {
    let cancelled = false;
    const refresh = () => {
      if (!cancelled) scheduleScrollTriggerRefresh();
    };
    // After route change (next paint) and after fonts settle.
    const id = window.setTimeout(refresh, 120);
    document.fonts?.ready.then(refresh).catch(() => {});
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, [pathname]);

  return null;
}
