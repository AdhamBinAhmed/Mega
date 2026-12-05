"use client";

import { useCallback, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { useLang } from "@/app/lib/i18n";

function subscribeResize(onChange: () => void) {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}

/** Snap heights, as fractions of the viewport height; the first is a peek. */
const SNAPS = [0, 0.5, 0.88] as const;
const PEEK_PX = 112;

function snapHeight(index: number, vh: number) {
  return index === 0 ? PEEK_PX : Math.round(SNAPS[index] * vh);
}

/**
 * Below `lg` the control panel is a bottom sheet with three snap points
 * (peek / half / full). From `lg` up the same element is a plain sticky
 * sidebar: the sheet styles only apply under the `max-lg:` variant.
 */
export default function BottomSheet({ title, children }: { title: ReactNode; children: ReactNode }) {
  const { t } = useLang();
  const [snap, setSnap] = useState(0);
  const [dragHeight, setDragHeight] = useState<number | null>(null);
  const vh = useSyncExternalStore(subscribeResize, () => window.innerHeight, () => 800);
  const drag = useRef<{ startY: number; startH: number; moved: boolean } | null>(null);

  const height = dragHeight ?? snapHeight(snap, vh);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      drag.current = { startY: e.clientY, startH: snapHeight(snap, vh), moved: false };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [snap, vh]
  );
  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      const d = drag.current;
      if (!d) return;
      const dy = d.startY - e.clientY;
      if (Math.abs(dy) > 4) d.moved = true;
      setDragHeight(Math.min(vh * 0.92, Math.max(PEEK_PX, d.startH + dy)));
    },
    [vh]
  );
  const onPointerUp = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      const d = drag.current;
      drag.current = null;
      if (!d) return;
      e.currentTarget.releasePointerCapture?.(e.pointerId);
      if (!d.moved) {
        // A tap cycles peek → half → full → peek.
        setSnap((s) => (s + 1) % SNAPS.length);
        setDragHeight(null);
        return;
      }
      const h = dragHeight ?? d.startH;
      let best = 0;
      SNAPS.forEach((_, i) => {
        if (Math.abs(snapHeight(i, vh) - h) < Math.abs(snapHeight(best, vh) - h)) best = i;
      });
      setSnap(best);
      setDragHeight(null);
    },
    [dragHeight, vh]
  );

  return (
    <aside
      aria-label={t("Design controls")}
      style={{ "--sheet-h": `${height}px` } as CSSProperties}
      className={[
        "z-[70] flex flex-col bg-plate/95 backdrop-blur-xl",
        "max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:h-[var(--sheet-h)] max-lg:border-t max-lg:border-seam-strong max-lg:shadow-[0_-18px_40px_rgba(0,0,0,0.45)]",
        dragHeight === null ? "max-lg:transition-[height] max-lg:duration-300 max-lg:ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none" : "",
        "lg:sticky lg:top-24 lg:h-[calc(100dvh-7rem)] lg:w-[380px] lg:shrink-0 lg:border lg:border-seam",
      ].join(" ")}
    >
      <button
        type="button"
        aria-label={t("Resize controls panel")}
        aria-expanded={snap > 0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="flex min-h-11 w-full shrink-0 cursor-grab touch-none items-center justify-center lg:hidden"
      >
        <span aria-hidden="true" className="h-1.5 w-12 rounded-full bg-seam-strong" />
      </button>
      <div className="shrink-0 border-b border-seam px-4 pb-3 lg:pt-4">{title}</div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-8">{children}</div>
    </aside>
  );
}
