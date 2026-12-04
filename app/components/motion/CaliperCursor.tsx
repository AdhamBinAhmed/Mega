// app/components/motion/CaliperCursor.tsx
"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { gsap, registerGsap } from "@/app/lib/gsap";
import { useLang } from "@/app/lib/i18n";
import { useReducedMotion } from "@/app/hooks/use-reduced-motion";

type CursorState = "" | "action" | "inspect" | "launch" | "build" | "copy" | "drag" | "text";

const ELIGIBLE_ROUTES = new Set([
  "/",
  "/works",
  "/history",
  "/palestine",
  "/login",
  "/new-era",
  "/dashboard",
  "/builder",
  "/dev/components",
]);

type CursorLabelState = Exclude<CursorState, "" | "action" | "text">;

const LABEL_STATES: readonly CursorLabelState[] = [
  "inspect",
  "launch",
  "build",
  "copy",
  "drag",
];

const STATE_LABEL_KEY: Record<CursorLabelState, string> = {
  inspect: "Inspect",
  launch: "Launch",
  build: "Build",
  copy: "Copy",
  drag: "Drag",
};

const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";
const TEXT_CONTROL_SELECTOR =
  'input:not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="color"]):not([type="range"]):not([type="button"]):not([type="submit"]):not([type="reset"]), textarea, select, [contenteditable="true"], [contenteditable=""]';
const CURSOR_HIT_SELECTOR = `${TEXT_CONTROL_SELECTOR}, [data-cursor], button, a[href], [role="button"], summary, label[for]`;

function isEligibleRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  const normalized =
    pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return ELIGIBLE_ROUTES.has(normalized);
}

function subscribeFinePointer(callback: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mql = window.matchMedia(FINE_POINTER_QUERY);
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getFinePointerSnapshot(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia(FINE_POINTER_QUERY).matches;
}

function getFinePointerServerSnapshot(): boolean {
  return false;
}

function normalizeCursorState(raw: string | undefined): CursorState {
  switch (raw) {
    case "inspect":
    case "launch":
    case "build":
    case "copy":
    case "drag":
    case "text":
      return raw;
    default:
      return "";
  }
}

export function CaliperCursor() {
  const pathname = usePathname();
  const { t } = useLang();
  const reducedMotion = useReducedMotion();
  const isFinePointer = useSyncExternalStore(
    subscribeFinePointer,
    getFinePointerSnapshot,
    getFinePointerServerSnapshot
  );

  const pipRef = useRef<HTMLDivElement | null>(null);
  const pipMarkRef = useRef<HTMLSpanElement | null>(null);
  const reticleRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLDivElement | null>(null);
  const pillRefs = useRef<Partial<Record<CursorLabelState, HTMLSpanElement | null>>>({});
  const lastPointerRef = useRef<{ x: number; y: number; visible: boolean }>({
    x: 0,
    y: 0,
    visible: false,
  });

  const active = isEligibleRoute(pathname) && isFinePointer && !reducedMotion;

  useEffect(() => {
    const html = document.documentElement;
    if (!active) {
      delete html.dataset.kilnCursor;
      if (reticleRef.current) {
        reticleRef.current.dataset.state = "";
      }
      return;
    }

    registerGsap();

    const pip = pipRef.current;
    const pipMark = pipMarkRef.current;
    const reticle = reticleRef.current;
    const frame = frameRef.current;
    const label = labelRef.current;
    if (!pip || !pipMark || !reticle || !frame || !label) return;

    html.dataset.kilnCursor = "active";

    // Reset state cleanly on every route transition.
    let currentState: CursorState = "";
    let lastOverTarget: EventTarget | null = null;
    let reticleRafId = 0;
    let pendingReticleX = 0;
    let pendingReticleY = 0;
    reticle.dataset.state = "";
    frame.style.color = "var(--seam-strong)";
    for (const key of LABEL_STATES) {
      const pill = pillRefs.current[key];
      if (pill) {
        pill.style.opacity = "0";
        pill.style.visibility = "hidden";
      }
    }

    const setPipPosition = (x: number, y: number) => {
      pip.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };

    // Never touch pip's transform with GSAP x/y/scale — pip has static -3px offset, pipMark handles rotation/click scale.
    gsap.set(reticle, { xPercent: -50, yPercent: -50, force3D: true });
    gsap.set(pipMark, { rotation: 45, scale: 1, force3D: true });
    gsap.set(frame, { scaleX: 1, scaleY: 1, rotation: 0, opacity: 0.78, force3D: true });
    gsap.set(label, { opacity: 0, scale: 0.92, force3D: true });

    if (lastPointerRef.current.visible) {
      setPipPosition(lastPointerRef.current.x, lastPointerRef.current.y);
      gsap.set(reticle, {
        x: lastPointerRef.current.x,
        y: lastPointerRef.current.y,
      });
      gsap.set([pip, reticle], { opacity: 1 });
    } else {
      gsap.set([pip, reticle], { opacity: 0 });
    }

    const reticleXTo = gsap.quickTo(reticle, "x", {
      duration: 0.09,
      ease: "power2.out",
    });
    const reticleYTo = gsap.quickTo(reticle, "y", {
      duration: 0.09,
      ease: "power2.out",
    });

    const applyCursorState = (nextState: CursorState) => {
      if (nextState === currentState) return;
      currentState = nextState;
      reticle.dataset.state = nextState;

      if (nextState === "text") {
        frame.style.color = "var(--seam-strong)";
        gsap.to([pip, reticle], {
          opacity: 0,
          duration: 0.12,
          ease: "power2.out",
          overwrite: "auto",
        });
        gsap.to(label, {
          opacity: 0,
          scale: 0.92,
          duration: 0.1,
          ease: "power2.out",
          overwrite: "auto",
        });
        return;
      }

      if (lastPointerRef.current.visible) {
        gsap.to([pip, reticle], {
          opacity: 1,
          duration: 0.14,
          ease: "power2.out",
          overwrite: "auto",
        });
      }

      switch (nextState) {
        case "inspect":
          frame.style.color = "var(--volt-ink)";
          gsap.to(frame, {
            scaleX: 2,
            scaleY: 2,
            rotation: 0,
            opacity: 1,
            duration: 0.22,
            ease: "power3.out",
            force3D: true,
            overwrite: "auto",
          });
          break;
        case "launch":
          frame.style.color = "var(--volt-ink)";
          gsap.to(frame, {
            scaleX: 1.65,
            scaleY: 1.65,
            rotation: 45,
            opacity: 1,
            duration: 0.22,
            ease: "power3.out",
            force3D: true,
            overwrite: "auto",
          });
          break;
        case "build":
          frame.style.color = "var(--volt-ink)";
          gsap.to(frame, {
            scaleX: 1.75,
            scaleY: 1.75,
            rotation: 0,
            opacity: 1,
            duration: 0.22,
            ease: "power3.out",
            force3D: true,
            overwrite: "auto",
          });
          break;
        case "copy":
          frame.style.color = "var(--volt-ink)";
          gsap.to(frame, {
            scaleX: 1.55,
            scaleY: 1.55,
            rotation: 0,
            opacity: 1,
            duration: 0.2,
            ease: "power3.out",
            force3D: true,
            overwrite: "auto",
          });
          break;
        case "drag":
          frame.style.color = "var(--volt-ink)";
          gsap.to(frame, {
            scaleX: 2.1,
            scaleY: 1.15,
            rotation: 0,
            opacity: 1,
            duration: 0.22,
            ease: "power3.out",
            force3D: true,
            overwrite: "auto",
          });
          break;
        case "action":
          frame.style.color = "var(--volt-ink)";
          gsap.to(frame, {
            scaleX: 1.5,
            scaleY: 1.5,
            rotation: 0,
            opacity: 1,
            duration: 0.2,
            ease: "power3.out",
            force3D: true,
            overwrite: "auto",
          });
          break;
        default:
          frame.style.color = "var(--seam-strong)";
          gsap.to(frame, {
            scaleX: 1,
            scaleY: 1,
            rotation: 0,
            opacity: 0.78,
            duration: 0.22,
            ease: "power3.out",
            force3D: true,
            overwrite: "auto",
          });
          break;
      }

      if (nextState !== "" && nextState !== "action") {
        for (const key of LABEL_STATES) {
          const pill = pillRefs.current[key];
          if (!pill) continue;
          const match = key === nextState;
          pill.style.opacity = match ? "1" : "0";
          pill.style.visibility = match ? "visible" : "hidden";
        }
        gsap.to(label, {
          opacity: 1,
          scale: 1,
          duration: 0.14,
          ease: "power3.out",
          force3D: true,
          overwrite: "auto",
        });
      } else {
        gsap.to(label, {
          opacity: 0,
          scale: 0.92,
          duration: 0.1,
          ease: "power2.out",
          force3D: true,
          overwrite: "auto",
        });
      }
    };

    const flushReticle = () => {
      reticleRafId = 0;
      setPipPosition(pendingReticleX, pendingReticleY);
      reticleXTo(pendingReticleX);
      reticleYTo(pendingReticleY);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const firstShow = !lastPointerRef.current.visible;
      lastPointerRef.current.x = e.clientX;
      lastPointerRef.current.y = e.clientY;
      lastPointerRef.current.visible = true;

      if (firstShow) {
        setPipPosition(e.clientX, e.clientY);
        gsap.set(reticle, { x: e.clientX, y: e.clientY, force3D: true });
        if (currentState !== "text") {
          gsap.to([pip, reticle], {
            opacity: 1,
            duration: 0.14,
            ease: "power2.out",
            overwrite: "auto",
          });
        }
      } else {
        pendingReticleX = e.clientX;
        pendingReticleY = e.clientY;
        if (!reticleRafId) {
          reticleRafId = window.requestAnimationFrame(flushReticle);
        }
      }
    };

    const onPointerOver = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const target = e.target;
      if (target === lastOverTarget) return;
      lastOverTarget = target;
      if (!(target instanceof Element)) {
        applyCursorState("");
        return;
      }
      const match = target.closest<HTMLElement>(CURSOR_HIT_SELECTOR);
      if (!match) {
        applyCursorState("");
        return;
      }
      if (match.dataset.cursor) {
        applyCursorState(normalizeCursorState(match.dataset.cursor));
        return;
      }
      if (match.matches(TEXT_CONTROL_SELECTOR)) {
        applyCursorState("text");
        return;
      }
      applyCursorState("action");
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "touch" || currentState === "text") return;
      gsap.to(pipMark, {
        scale: 0.76,
        duration: 0.11,
        ease: "power2.out",
        overwrite: "auto",
      });
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === "touch" || currentState === "text") return;
      gsap.to(pipMark, {
        scale: 1,
        duration: 0.16,
        ease: "power3.out",
        overwrite: "auto",
      });
    };

    const hideCursor = () => {
      lastPointerRef.current.visible = false;
      gsap.to([pip, reticle], {
        opacity: 0,
        duration: 0.16,
        ease: "power2.out",
        overwrite: "auto",
      });
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerover", onPointerOver, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    document.addEventListener("mouseleave", hideCursor, { passive: true });
    window.addEventListener("blur", hideCursor);

    return () => {
      if (reticleRafId) {
        window.cancelAnimationFrame(reticleRafId);
        reticleRafId = 0;
      }
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerover", onPointerOver);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      document.removeEventListener("mouseleave", hideCursor);
      window.removeEventListener("blur", hideCursor);
      delete html.dataset.kilnCursor;
      reticle.dataset.state = "";
      gsap.killTweensOf([pip, pipMark, reticle, frame, label]);
    };
  }, [active, pathname]);

  if (!active) return null;

  return (
    <>
      {/* 6px rotated center diamond pip (offset -3px,-3px so pip box center === pointer x,y) */}
      <div
        ref={pipRef}
        aria-hidden="true"
        className="fixed z-[9999] pointer-events-none select-none opacity-0 will-change-transform"
        style={{ left: -3, top: -3 }}
      >
        <span
          ref={pipMarkRef}
          className="block h-1.5 w-1.5 bg-volt [[data-theme=light]_&]:bg-ink ring-1 ring-canvas"
        />
      </div>

      {/* 34px corner-bracketed aperture reticle + pre-measured localized micro-label */}
      <div
        ref={reticleRef}
        data-state=""
        aria-hidden="true"
        className="fixed z-[9998] pointer-events-none select-none opacity-0 will-change-transform"
        style={{ left: 0, top: 0 }}
      >
        <div
          ref={frameRef}
          className="relative h-[34px] w-[34px]"
        >
          <span className="absolute top-0 start-0 h-2 w-2 border-t-[1.5px] border-s-[1.5px] border-current" />
          <span className="absolute top-0 end-0 h-2 w-2 border-t-[1.5px] border-e-[1.5px] border-current" />
          <span className="absolute bottom-0 start-0 h-2 w-2 border-b-[1.5px] border-s-[1.5px] border-current" />
          <span className="absolute bottom-0 end-0 h-2 w-2 border-b-[1.5px] border-e-[1.5px] border-current" />
        </div>

        <div
          className="absolute inset-x-0 top-full mt-2.5 flex justify-center pointer-events-none"
          style={{ contain: "layout style" }}
        >
          <div
            ref={labelRef}
            className="grid place-items-center opacity-0"
          >
            {LABEL_STATES.map((key) => (
              <span
                key={key}
                ref={(el) => {
                  pillRefs.current[key] = el;
                }}
                style={{ opacity: 0, visibility: "hidden" }}
                className="col-start-1 row-start-1 plate chamfer-sm border border-seam px-2 py-0.5 font-sans text-[12px] font-semibold leading-tight text-ink whitespace-nowrap"
              >
                {t(STATE_LABEL_KEY[key])}
              </span>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

export default CaliperCursor;
