// app/components/webgl/MercuryCanvas.tsx
"use client";

import { useEffect, useRef } from "react";
import { Mesh, Program, Renderer, Triangle } from "ogl";
import { gsap, registerGsap } from "../../lib/gsap";
import {
  getBench,
  getScrollProgress,
  subscribeBench,
  subscribeScroll,
} from "../../lib/bench-store";
import {
  reportWebglContextUnavailable,
  reportWebglFrameBudget,
  useCapabilityTier,
} from "../../hooks/use-capability-tier";
import { readThemeColorsFromDom } from "../../hooks/use-theme-colors";
import { fragment, vertex } from "./mercury-shader";
import MercuryPoster from "./MercuryPoster";

type UniformValue<T> = { value: T };

interface MercuryUniforms {
  [key: string]: UniformValue<number | [number, number] | [number, number, number]>;
  uTime: UniformValue<number>;
  uScroll: UniformValue<number>;
  uZone: UniformValue<number>;
  uQuality: UniformValue<number>;
  uRtl: UniformValue<number>;
  uTheme: UniformValue<number>;
  uRes: UniformValue<[number, number]>;
  uPointer: UniformValue<[number, number]>;
  uBase: UniformValue<[number, number, number]>;
  uPlate: UniformValue<[number, number, number]>;
  uAlloy: UniformValue<[number, number, number]>;
  uSpecular: UniformValue<[number, number, number]>;
  uVolt: UniformValue<[number, number, number]>;
}

const BENCH_DIVISOR = 5;
const TIER_1_MIN_FRAME_MS = 31; // ~30 fps cap across 60Hz/120Hz displays
const BENCHMARK_FRAMES = 10;
const FRAME_BUDGET_MS = 24;
const POINTER_LERP = 0.06;

function normalizeBenchIndex(index: number): number {
  if (!Number.isFinite(index)) return 0;
  return Math.min(1, Math.max(0, index / BENCH_DIVISOR));
}

export default function MercuryCanvas() {
  const tier = useCapabilityTier();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (tier === 0) return;

    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    registerGsap();

    const isTierOne = tier === 1;
    const renderScale = isTierOne ? 0.36 : 0.42;
    const minFrameMs = isTierOne ? TIER_1_MIN_FRAME_MS : 0;
    const dprCap = 1.0;
    const quality = isTierOne ? 1.0 : 2.0;

    const initialColors = readThemeColorsFromDom();
    const initialPointerX = initialColors.isRtl ? 0.35 : 0.65;
    const initialPointerY = 0.55;

    const uniforms: MercuryUniforms = {
      uTime: { value: 0 },
      uScroll: { value: getScrollProgress() },
      uZone: { value: normalizeBenchIndex(getBench().index) },
      uQuality: { value: quality },
      uRtl: { value: initialColors.isRtl ? 1.0 : 0.0 },
      uTheme: { value: initialColors.isDark ? 1.0 : 0.0 },
      uRes: { value: [1, 1] },
      uPointer: { value: [initialPointerX, initialPointerY] },
      uBase: { value: [...initialColors.base] },
      uPlate: { value: [...initialColors.plate] },
      uAlloy: { value: [...initialColors.alloy] },
      uSpecular: { value: [...initialColors.specular] },
      uVolt: { value: [...initialColors.volt] },
    };

    let renderer: Renderer | null = null;
    let triangle: Triangle | null = null;
    let program: Program | null = null;
    let mesh: Mesh | null = null;

    let isDisposed = false;
    let isContextLost = false;
    let isHidden = document.hidden;
    let isInView = true;
    let isOccluded = false;
    let tickerAttached = false;

    let elapsedSeconds = 0;
    let lastAnimMs = performance.now();
    let lastRenderMs = 0;
    let lastTickMs = 0;
    let hasValidPrevTick = false;

    let benchFrames = 0;
    let benchTotalMs = 0;
    let benchDone = false;

    let targetScroll = uniforms.uScroll.value;
    let targetZone = uniforms.uZone.value;
    let targetPointerX = initialPointerX;
    let targetPointerY = initialPointerY;

    let isFinePointer = window.matchMedia?.("(pointer: fine)").matches ?? false;
    let hasPointerInput = false;
    let viewportWidth = Math.max(window.innerWidth, 1);
    let viewportHeight = Math.max(window.innerHeight, 1);

    const applyThemeColors = () => {
      const colors = readThemeColorsFromDom();
      uniforms.uTheme.value = colors.isDark ? 1.0 : 0.0;
      uniforms.uRtl.value = colors.isRtl ? 1.0 : 0.0;
      uniforms.uBase.value[0] = colors.base[0];
      uniforms.uBase.value[1] = colors.base[1];
      uniforms.uBase.value[2] = colors.base[2];
      uniforms.uPlate.value[0] = colors.plate[0];
      uniforms.uPlate.value[1] = colors.plate[1];
      uniforms.uPlate.value[2] = colors.plate[2];
      uniforms.uAlloy.value[0] = colors.alloy[0];
      uniforms.uAlloy.value[1] = colors.alloy[1];
      uniforms.uAlloy.value[2] = colors.alloy[2];
      uniforms.uSpecular.value[0] = colors.specular[0];
      uniforms.uSpecular.value[1] = colors.specular[1];
      uniforms.uSpecular.value[2] = colors.specular[2];
      uniforms.uVolt.value[0] = colors.volt[0];
      uniforms.uVolt.value[1] = colors.volt[1];
      uniforms.uVolt.value[2] = colors.volt[2];

      if (!hasPointerInput) {
        targetPointerX = colors.isRtl ? 0.35 : 0.65;
      }
    };

    const applySize = (entry?: ResizeObserverEntry) => {
      if (!renderer) return;
      const box = entry?.contentRect;
      const width = Math.max(1, Math.round((box ? box.width : container.clientWidth) || window.innerWidth));
      const height = Math.max(1, Math.round((box ? box.height : container.clientHeight) || window.innerHeight));
      viewportWidth = width;
      viewportHeight = height;
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap) * renderScale;
      renderer.dpr = dpr;
      renderer.setSize(width, height);
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      uniforms.uRes.value[0] = Math.max(1, renderer.gl.drawingBufferWidth);
      uniforms.uRes.value[1] = Math.max(1, renderer.gl.drawingBufferHeight);
    };

    const initWebgl = (): boolean => {
      const contextOptions: WebGLContextAttributes = {
        alpha: false,
        depth: false,
        stencil: false,
        antialias: false,
        premultipliedAlpha: false,
        preserveDrawingBuffer: false,
        powerPreference: "low-power",
      };

      const probed =
        canvas.getContext("webgl2", contextOptions) ||
        canvas.getContext("webgl", contextOptions);
      if (!probed || probed.isContextLost()) {
        reportWebglContextUnavailable();
        return false;
      }

      try {
        renderer = new Renderer({
          canvas,
          dpr: Math.min(window.devicePixelRatio || 1, dprCap) * renderScale,
          alpha: false,
          depth: false,
          stencil: false,
          antialias: false,
          premultipliedAlpha: false,
          preserveDrawingBuffer: false,
          powerPreference: "low-power",
          autoClear: false,
        });
        triangle = new Triangle(renderer.gl);
        program = new Program(renderer.gl, {
          vertex,
          fragment,
          uniforms,
          transparent: false,
          cullFace: false,
          depthTest: false,
          depthWrite: false,
        });
        mesh = new Mesh(renderer.gl, {
          geometry: triangle,
          program,
          frustumCulled: false,
        });
      } catch {
        reportWebglContextUnavailable();
        return false;
      }

      // ogl's Program bails out of its constructor (leaving uniformLocations
      // unset) when the shaders fail to link; rendering would then throw.
      if (!renderer.gl.getProgramParameter(program.program, renderer.gl.LINK_STATUS)) {
        reportWebglContextUnavailable();
        return false;
      }

      applyThemeColors();
      applySize();
      renderer.render({
        scene: mesh,
        update: false,
        sort: false,
        frustumCull: false,
        clear: false,
      });
      return true;
    };

    const tick = () => {
      if (
        isDisposed ||
        isContextLost ||
        isHidden ||
        !isInView ||
        isOccluded ||
        !renderer ||
        !mesh
      ) {
        return;
      }

      const now = performance.now();
      if (minFrameMs > 0 && lastRenderMs > 0 && now - lastRenderMs < minFrameMs) {
        lastTickMs = now;
        return;
      }

      const tickDt = lastTickMs > 0 ? now - lastTickMs : 16.67;
      lastTickMs = now;

      const dtSeconds = Math.min(0.05, Math.max(0, (now - lastAnimMs) * 0.001));
      lastAnimMs = now;
      elapsedSeconds += dtSeconds;

      uniforms.uTime.value = elapsedSeconds;

      const scrollLerp = 1 - Math.pow(1 - 0.12, dtSeconds * 60);
      uniforms.uScroll.value += (targetScroll - uniforms.uScroll.value) * scrollLerp;
      uniforms.uZone.value += (targetZone - uniforms.uZone.value) * scrollLerp;

      if (!isFinePointer) {
        targetPointerX = 0.5 + Math.cos(elapsedSeconds * 0.28) * 0.22;
        targetPointerY = 0.5 + Math.sin(elapsedSeconds * 0.21) * 0.18;
      }

      const ptrLerp = 1 - Math.pow(1 - POINTER_LERP, dtSeconds * 60);
      uniforms.uPointer.value[0] +=
        (targetPointerX - uniforms.uPointer.value[0]) * ptrLerp;
      uniforms.uPointer.value[1] +=
        (targetPointerY - uniforms.uPointer.value[1]) * ptrLerp;

      const renderStart = performance.now();
      renderer.render({
        scene: mesh,
        update: false,
        sort: false,
        frustumCull: false,
        clear: false,
      });
      const renderDuration = performance.now() - renderStart;
      lastRenderMs = renderStart;

      if (!benchDone) {
        if (hasValidPrevTick && tickDt < 250) {
          benchTotalMs += Math.max(tickDt, renderDuration);
          benchFrames += 1;
          if (benchFrames >= BENCHMARK_FRAMES) {
            benchDone = true;
            const avgMs = benchTotalMs / benchFrames;
            if (avgMs > FRAME_BUDGET_MS) {
              reportWebglFrameBudget(avgMs);
            }
          }
        }
        hasValidPrevTick = true;
      }
    };

    const syncTicker = () => {
      const shouldRun =
        !isDisposed && !isContextLost && !isHidden && isInView && !isOccluded;
      container.style.visibility = isOccluded ? "hidden" : "visible";
      if (shouldRun && !tickerAttached) {
        lastAnimMs = performance.now();
        lastRenderMs = 0;
        lastTickMs = 0;
        hasValidPrevTick = false;
        gsap.ticker.add(tick);
        tickerAttached = true;
      } else if (!shouldRun && tickerAttached) {
        gsap.ticker.remove(tick);
        tickerAttached = false;
      }
    };

    let observedHero: HTMLElement | null = null;
    const heroObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isOccluded = !entry.isIntersecting;
        syncTicker();
      },
      { threshold: 0, rootMargin: "180px 0px" }
    );

    const bindHeroObserver = () => {
      const nextHero = document.querySelector<HTMLElement>('[data-bench="01"]');
      if (nextHero === observedHero) return;
      heroObserver.disconnect();
      observedHero = nextHero;
      if (nextHero) {
        heroObserver.observe(nextHero);
      } else {
        isOccluded = false;
        syncTicker();
      }
    };

    if (!initWebgl()) {
      return;
    }

    const unsubScroll = subscribeScroll((progress) => {
      targetScroll = progress;
    });
    const unsubBench = subscribeBench((bench) => {
      targetZone = normalizeBenchIndex(bench.index);
      bindHeroObserver();
    });

    const onPointerMove = (event: PointerEvent) => {
      if (!isFinePointer || event.pointerType === "touch") return;
      hasPointerInput = true;
      targetPointerX = event.clientX / viewportWidth;
      targetPointerY = 1.0 - event.clientY / viewportHeight;
    };

    const mqPointer = window.matchMedia?.("(pointer: fine)");
    const onPointerMediaChange = () => {
      isFinePointer = mqPointer?.matches ?? false;
    };

    const mqContrast = window.matchMedia?.("(prefers-contrast: more)");
    const onContrastChange = () => {
      applyThemeColors();
    };

    const onVisibilityChange = () => {
      isHidden = document.hidden;
      syncTicker();
    };

    const onContextLost = (event: Event) => {
      event.preventDefault();
      isContextLost = true;
      canvas.style.opacity = "0";
      syncTicker();
    };

    const onContextRestored = () => {
      if (isDisposed) return;
      isContextLost = false;
      if (initWebgl()) {
        canvas.style.opacity = "1";
        syncTicker();
      }
    };

    const mutationObserver = new MutationObserver(() => {
      applyThemeColors();
    });
    mutationObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "dir", "lang"],
    });

    const resizeObserver = new ResizeObserver((entries) => {
      applySize(entries[entries.length - 1]);
    });
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isInView = entry.isIntersecting;
        syncTicker();
      },
      { threshold: 0 }
    );
    intersectionObserver.observe(container);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    mqPointer?.addEventListener?.("change", onPointerMediaChange);
    mqContrast?.addEventListener?.("change", onContrastChange);
    document.addEventListener("visibilitychange", onVisibilityChange);
    canvas.addEventListener("webglcontextlost", onContextLost, false);
    canvas.addEventListener("webglcontextrestored", onContextRestored, false);

    bindHeroObserver();
    syncTicker();

    return () => {
      isDisposed = true;
      if (tickerAttached) {
        gsap.ticker.remove(tick);
        tickerAttached = false;
      }

      unsubScroll();
      unsubBench();
      heroObserver.disconnect();
      mutationObserver.disconnect();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();

      window.removeEventListener("pointermove", onPointerMove);
      mqPointer?.removeEventListener?.("change", onPointerMediaChange);
      mqContrast?.removeEventListener?.("change", onContrastChange);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      canvas.removeEventListener("webglcontextlost", onContextLost, false);
      canvas.removeEventListener("webglcontextrestored", onContextRestored, false);

      // Free GPU objects but do NOT force-lose the context: React (StrictMode in
      // dev, and any effect re-run) can re-run this effect on the SAME <canvas>,
      // and getContext() would then hand back the lost context — shaders fail
      // to link and ogl crashes in render(). The browser releases the context
      // when the canvas element is actually removed.
      const gl = renderer?.gl;
      if (gl && !gl.isContextLost()) {
        program?.remove();
        triangle?.remove();
      }
      renderer = null;
      triangle = null;
      program = null;
      mesh = null;
    };
  }, [tier]);

  if (tier === 0) {
    return <MercuryPoster />;
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
    >
      <canvas key={tier} ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
