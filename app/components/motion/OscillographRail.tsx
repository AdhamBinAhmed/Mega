// app/components/motion/OscillographRail.tsx
"use client";

import { useEffect, useMemo, useRef } from "react";
import { usePathname } from "next/navigation";
import { gsap, registerGsap, scheduleScrollTriggerRefresh } from "@/app/lib/gsap";
import {
  getBench,
  getScrollProgress,
  setBench,
  setScrollProgress,
  subscribeBench,
  subscribeScroll,
  type BenchState,
} from "@/app/lib/bench-store";
import { useLang } from "@/app/lib/i18n";
import { useReducedMotion } from "@/app/hooks/use-reduced-motion";

const BENCHES = [
  { id: "01", labelKey: "01 Intake" },
  { id: "02", labelKey: "02 Capabilities" },
  { id: "03", labelKey: "03 Process" },
  { id: "04", labelKey: "04 Works" },
  { id: "05", labelKey: "05 Stack & FAQ" },
  { id: "06", labelKey: "06 Dispatch" },
] as const;

function resolveBenchIndex(bench: BenchState): number {
  const byId = BENCHES.findIndex((item) => item.id === bench.id);
  if (byId >= 0) return byId;
  return Math.max(0, Math.min(BENCHES.length - 1, bench.index));
}

export function OscillographRail() {
  const pathname = usePathname();
  const { t, dir } = useLang();
  const reducedMotion = useReducedMotion();

  const mobileBarRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const needleRef = useRef<HTMLDivElement | null>(null);
  const waveWrapRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);
  const tickRefs = useRef<(HTMLDivElement | null)[]>([]);

  const labels = useMemo(
    () => BENCHES.map((bench) => t(bench.labelKey)),
    [t]
  );
  const labelsRef = useRef(labels);

  useEffect(() => {
    labelsRef.current = labels;
    const activeIndex = resolveBenchIndex(getBench());
    if (labelRef.current) {
      labelRef.current.textContent = labels[activeIndex] ?? labels[0];
    }
  }, [labels]);

  useEffect(() => {
    registerGsap();
    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (!cancelled) {
        scheduleScrollTriggerRefresh();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [dir, pathname]);

  useEffect(() => {
    registerGsap();

    const mobileBar = mobileBarRef.current;
    const track = trackRef.current;
    const needle = needleRef.current;
    const waveWrap = waveWrapRef.current;

    let trackTravel = 0;
    let isRailVisible = false;
    let cachedMaxScroll = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight
    );
    const measureScrollBounds = () => {
      cachedMaxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
    };
    const measureTrack = () => {
      if (!track) return;
      const trackHeight = track.clientHeight;
      isRailVisible = trackHeight > 0;
      if (!isRailVisible) {
        trackTravel = 0;
        return;
      }
      const needleHeight = needle ? needle.offsetHeight : 12;
      trackTravel = Math.max(0, trackHeight - needleHeight);
    };
    measureTrack();

    const trackObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver((entries) => {
            for (const entry of entries) {
              if (entry.target === document.documentElement) {
                measureScrollBounds();
              } else if (entry.target === track) {
                measureTrack();
                const progress = getScrollProgress();
                if (needle && isRailVisible) {
                  gsap.set(needle, { y: progress * trackTravel, force3D: true });
                }
              }
            }
          })
        : null;
    if (track) trackObserver?.observe(track);
    trackObserver?.observe(document.documentElement);

    const needleYTo =
      needle && !reducedMotion
        ? gsap.quickTo(needle, "y", { duration: 0.16, ease: "power3.out" })
        : null;

    const waveScaleTo =
      waveWrap && !reducedMotion
        ? gsap.quickTo(waveWrap, "scaleX", { duration: 0.14, ease: "power3.out" })
        : null;

    if (waveWrap) {
      gsap.set(waveWrap, {
        transformOrigin: "50% 50%",
        scaleX: reducedMotion ? 0.45 : 0.35,
        force3D: true,
      });
    }
    if (needle) {
      gsap.set(needle, { force3D: true });
    }

    let lastProgress = getScrollProgress();
    let lastTime = performance.now();
    let decayTimer: number | null = null;
    let decayDeadline = 0;
    let isSelfDispatch = false;
    let lastExternalScrollAt = 0;
    let lastActiveIndex = -1;

    const scheduleDecay = () => {
      decayDeadline = performance.now() + 140;
      if (decayTimer !== null || !waveScaleTo) return;
      const checkDecay = () => {
        const remaining = decayDeadline - performance.now();
        if (remaining > 8) {
          decayTimer = window.setTimeout(checkDecay, remaining);
        } else {
          decayTimer = null;
          if (isRailVisible) {
            waveScaleTo(0.35);
          }
        }
      };
      decayTimer = window.setTimeout(checkDecay, 140);
    };

    const applyProgress = (progress: number) => {
      if (mobileBar && !isRailVisible) {
        mobileBar.style.transform = `scale3d(${progress.toFixed(4)}, 1, 1)`;
      }
      if (!isRailVisible || document.hidden) return;

      if (needle) {
        const y = progress * trackTravel;
        if (needleYTo) {
          needleYTo(y);
        } else {
          gsap.set(needle, { y, force3D: true });
        }
      }

      if (waveScaleTo && !reducedMotion) {
        const now = performance.now();
        const delta = Math.abs(progress - lastProgress);
        const dt = Math.max(8, now - lastTime);
        lastProgress = progress;
        lastTime = now;

        const velocity = Math.min(1, (delta / dt) * 1800);
        waveScaleTo(0.35 + velocity * 0.65);
        scheduleDecay();
      }
    };

    const applyBench = (bench: BenchState) => {
      const activeIndex = resolveBenchIndex(bench);
      if (activeIndex === lastActiveIndex) return;
      lastActiveIndex = activeIndex;
      if (labelRef.current) {
        labelRef.current.textContent =
          labelsRef.current[activeIndex] ?? labelsRef.current[0];
      }
      tickRefs.current.forEach((tickEl, idx) => {
        if (!tickEl) return;
        const nextActive = idx === activeIndex ? "true" : "false";
        if (tickEl.dataset.active !== nextActive) {
          tickEl.dataset.active = nextActive;
        }
      });
    };

    // Reset stale bench state if this route has no Fabrication Line benches.
    if (document.querySelectorAll("[data-bench]").length === 0) {
      setBench("01", 0);
    }

    const unsubScroll = subscribeScroll((progress) => {
      if (!isSelfDispatch) {
        lastExternalScrollAt = performance.now();
      }
      applyProgress(progress);
    });

    const unsubBench = subscribeBench((bench) => {
      applyBench(bench);
    });

    const syncWindowScroll = () => {
      const ratio = cachedMaxScroll > 0 ? window.scrollY / cachedMaxScroll : 0;
      isSelfDispatch = true;
      setScrollProgress(ratio);
      isSelfDispatch = false;
    };

    // Initial sync for current page position and active bench.
    syncWindowScroll();
    applyProgress(getScrollProgress());
    applyBench(getBench());

    let scrollRaf = 0;
    const onWindowScroll = () => {
      // Defer to external GSAP ScrollTrigger updates when actively driving the store.
      if (performance.now() - lastExternalScrollAt < 120) return;
      if (scrollRaf) return;
      scrollRaf = window.requestAnimationFrame(() => {
        scrollRaf = 0;
        if (performance.now() - lastExternalScrollAt < 120) return;
        syncWindowScroll();
      });
    };

    const onWindowResize = () => {
      measureScrollBounds();
      onWindowScroll();
    };

    window.addEventListener("scroll", onWindowScroll, { passive: true });
    window.addEventListener("resize", onWindowResize, { passive: true });

    return () => {
      unsubScroll();
      unsubBench();
      trackObserver?.disconnect();
      window.removeEventListener("scroll", onWindowScroll);
      window.removeEventListener("resize", onWindowResize);
      if (scrollRaf) window.cancelAnimationFrame(scrollRaf);
      if (decayTimer !== null) window.clearTimeout(decayTimer);
      if (needle) gsap.killTweensOf(needle);
      if (waveWrap) gsap.killTweensOf(waveWrap);
    };
  }, [pathname, reducedMotion]);

  return (
    <>
      {/* Progress bar (< 1560px viewports where side gutter is narrower than readout plate) */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-50 h-[2px] pointer-events-none min-[1560px]:hidden"
      >
        <div
          ref={mobileBarRef}
          className="h-full w-full bg-volt origin-left rtl:origin-right will-change-transform"
          style={{ transform: "scaleX(0)" }}
        />
      </div>

      {/* Wide desktop (>= 1560px) trailing-edge Oscillograph Bench Rail in outer gutter */}
      <aside
        aria-hidden="true"
        style={{ contain: "layout style" }}
        className="fixed end-[18px] top-1/2 -translate-y-1/2 z-40 hidden min-[1560px]:flex flex-col items-end gap-3 pointer-events-none select-none"
      >
        {/* Active bench readout plate */}
        <div className="plate chamfer-sm border border-seam px-2.5 py-1 flex min-w-[144px] items-center justify-end gap-2">
          <span className="h-1.5 w-1.5 shrink-0 bg-volt" />
          <span
            ref={labelRef}
            className="font-sans text-[12px] font-medium leading-none text-ink whitespace-nowrap tabular-nums"
          >
            {labels[0]}
          </span>
        </div>

        {/* Caliper track + live micro-oscillograph */}
        <div className="flex items-center gap-2">
          <div className="relative h-14 w-5 flex items-center justify-center">
            <span className="absolute inset-y-0.5 left-1/2 -translate-x-1/2 w-px bg-seam-strong/45" />
            <div
              ref={waveWrapRef}
              className="h-full w-full origin-center will-change-transform"
            >
              <svg
                viewBox="0 0 24 64"
                width="20"
                height="56"
                fill="none"
                className="text-volt-ink overflow-visible"
              >
                <path
                  d="M12 4 L12 14 L18 19 L6 26 L19 32 L5 38 L17 44 L12 49 L12 60"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                />
              </svg>
            </div>
          </div>

          <div
            ref={trackRef}
            className="relative h-[36vh] min-h-[200px] max-h-[320px] w-10 flex flex-col justify-between items-end py-0.5"
          >
            {/* Vertical calibration spine */}
            <span className="absolute inset-y-0 end-[3px] w-px bg-seam" />

            {/* 6 Bench detent ticks (01..06) */}
            {BENCHES.map((bench, index) => (
              <div
                key={bench.id}
                ref={(el) => {
                  tickRefs.current[index] = el;
                }}
                data-bench-tick={bench.id}
                data-active={index === 0 ? "true" : "false"}
                className="group relative flex items-center gap-2 text-ink-mute transition-colors duration-150 data-[active=true]:text-volt-ink"
              >
                <span className="kiln-data text-[12px] leading-none tracking-normal">
                  {bench.id}
                </span>
                <span className="h-[1.5px] w-2.5 bg-seam-strong transition-transform duration-150 origin-center group-data-[active=true]:scale-x-125 group-data-[active=true]:bg-volt" />
              </div>
            ))}

            {/* Sliding Kiln Volt caliper indicator */}
            <div
              ref={needleRef}
              className="absolute top-0 end-0 flex items-center gap-1"
            >
              <span className="h-[2px] w-3 bg-volt" />
              <span className="h-2 w-2 rotate-45 bg-volt ring-1 ring-canvas" />
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

export default OscillographRail;
