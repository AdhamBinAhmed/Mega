// app/page.tsx
"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, useGSAP, registerGsap, scheduleScrollTriggerRefresh } from "./lib/gsap";
import { setBench, setScrollProgress } from "./lib/bench-store";
import { useLang } from "./lib/i18n";
import { SiteFooter } from "./components/kiln";
import HeroBench from "./components/home/HeroBench";
import CapabilitiesBench from "./components/home/CapabilitiesBench";
import ProcessBench from "./components/home/ProcessBench";
import WorksBench from "./components/home/WorksBench";
import ProDesignsSection from "./components/home/ProDesignsSection";
import StackFaqBench from "./components/home/StackFaqBench";
import DispatchBench from "./components/home/DispatchBench";

export default function Home() {
  const { dir } = useLang();
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      registerGsap();
      const root = rootRef.current;
      if (!root) return;

      if (window.scrollY <= 1) {
        setBench("01", 0);
      }

      // Drive global scroll progress into bench-store (zero React state per frame)
      ScrollTrigger.create({
        trigger: root,
        start: "top top",
        end: "bottom bottom",
        refreshPriority: -1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          setScrollProgress(self.progress);
        },
        onRefresh: (self) => {
          setScrollProgress(self.progress);
        },
      });

      // Track active Fabrication Line bench (01..06) for OscillographRail + MercuryCanvas uZone
      const benches = gsap.utils.toArray<HTMLElement>("[data-bench]", root);
      benches.forEach((el, idx) => {
        const id = el.dataset.bench || String(idx + 1).padStart(2, "0");
        const nextEl = benches[idx + 1];
        ScrollTrigger.create({
          trigger: el,
          start: "top 45%",
          endTrigger: nextEl ?? root,
          end: nextEl ? "top 45%" : "bottom top",
          refreshPriority: -1,
          invalidateOnRefresh: true,
          onEnter: () => setBench(id, idx),
          onEnterBack: () => setBench(id, idx),
          onToggle: (self) => {
            if (self.isActive) setBench(id, idx);
          },
          onRefresh: (self) => {
            if (self.isActive) setBench(id, idx);
          },
        });
      });

      ScrollTrigger.sort();
    },
    { scope: rootRef, dependencies: [dir], revertOnUpdate: true }
  );

  // One-time ScrollTrigger refresh after fonts load. No per-frame rAF loop:
  // calling ScrollTrigger.sort()/refresh() every frame forced full layout
  // measurement (layout thrash) on every frame. ScrollTriggers are created
  // and driven by onUpdate/onEnter callbacks inside useGSAP above.
  useEffect(() => {
    const fontsReady = document.fonts?.ready;
    if (fontsReady) {
      fontsReady.then(() => {
        scheduleScrollTriggerRefresh();
      });
    }
  }, [dir]);

  useEffect(() => {
    return () => {
      setBench("01", 0);
      setScrollProgress(0);
    };
  }, []);

  return (
    <div ref={rootRef} className="relative overflow-x-clip">
      <main>
        <HeroBench />
        <CapabilitiesBench />
        <ProcessBench />
        <WorksBench />
        <ProDesignsSection />
        <StackFaqBench />
        <DispatchBench />
      </main>
      <SiteFooter />
    </div>
  );
}
