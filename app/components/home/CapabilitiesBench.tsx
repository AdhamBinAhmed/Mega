// app/components/home/CapabilitiesBench.tsx
"use client";

import { useRef } from "react";
import { FiArrowRight } from "react-icons/fi";
import NewEraSpotlight from "@/app/components/home/NewEraSpotlight";
import { DataToken, MachinedSeam, SpecChip } from "@/app/components/kiln";
import {
  gsap,
  ScrollTrigger,
  useGSAP,
  registerGsap,
} from "@/app/components/motion";
import { useLang } from "@/app/lib/i18n";

registerGsap();

interface CapabilityItem {
  num: string;
  title: string;
  sub: string;
  desc: string;
  scope: string;
  confirmClaim?: boolean;
}

const CAPABILITIES: readonly CapabilityItem[] = [
  {
    num: "01",
    title: "Web Engineering",
    sub: "Frontend · Backend · Edge",
    desc: "Pixel-perfect frontends backed by bulletproof APIs. We obsess over load times, core web vitals, and the details that separate good from great.",
    scope: "Next.js · Edge · APIs",
  },
  {
    num: "02",
    title: "Android ROMs",
    sub: "Kernel · AOSP · OEM",
    desc: "Custom kernels with hand-tuned governors, debloated system images, and minimal UI overlays. Real performance, not benchmarks.",
    scope: "AOSP · Custom Kernels",
  },
  {
    num: "03",
    title: "Backend Architecture",
    sub: "APIs · Infra · Databases",
    desc: "Systems engineered to grow. From 10 users to 10 million — horizontal scaling, zero-downtime deploys, and 99.9% uptime SLAs.",
    scope: "Distributed APIs · Infra",
    confirmClaim: true,
  },
  {
    num: "04",
    title: "AI & ML Systems",
    sub: "Training · Inference · Pipelines",
    desc: "Models that ship to production, not stay in notebooks. Fast inference, clean pipelines, and accuracy numbers that mean something.",
    scope: "Training · Production Inference",
  },
];

export interface CapabilitiesBenchProps {
  className?: string;
}

export function CapabilitiesBench({ className }: CapabilitiesBenchProps = {}) {
  const { t } = useLang();
  const rootRef = useRef<HTMLElement | null>(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const foundry = root.querySelector<HTMLElement>("[data-foundry-deck]");
        if (foundry) {
          gsap.from(foundry, {
            y: 16,
            scale: 0.99,
            duration: 0.45,
            ease: "power3.out",
            force3D: true,
            willChange: "transform",
            clearProps: "transform,willChange",
            scrollTrigger: {
              trigger: foundry,
              start: "top 90%",
              end: "max",
              once: true,
            },
          });
        }

        const spineWrap = root.querySelector<HTMLElement>("[data-spine-wrap]");
        const spineBeam = root.querySelector<HTMLElement>("[data-spine-beam]");
        if (spineWrap && spineBeam) {
          gsap.set(spineBeam, { willChange: "transform", force3D: true });
          gsap.fromTo(
            spineBeam,
            { scaleY: 0 },
            {
              scaleY: 1,
              ease: "none",
              force3D: true,
              scrollTrigger: {
                trigger: spineWrap,
                start: "top 76%",
                end: "bottom 72%",
                scrub: 0.15,
                invalidateOnRefresh: true,
              },
            }
          );
        }

        const plates = gsap.utils.toArray<HTMLElement>(
          "[data-reveal]",
          root
        );
        if (plates.length > 0) {
          gsap.set(plates, { y: 16, scale: 0.99, willChange: "transform", force3D: true });
          ScrollTrigger.batch(plates, {
            start: "top 92%",
            end: "max",
            once: true,
            interval: 0.04,
            batchMax: 4,
            onEnter: (batch) => {
              gsap.to(batch, {
                y: 0,
                scale: 1,
                duration: 0.42,
                stagger: 0.045,
                ease: "power3.out",
                force3D: true,
                overwrite: true,
                clearProps: "transform,willChange",
              });
            },
          });
        }
      });
    },
    { scope: rootRef }
  );

  return (
    <section
      ref={rootRef}
      id="services"
      data-bench="02"
      aria-labelledby="capabilities-heading"
      className={[
        "relative z-10 bg-plate border-t border-seam/60 pt-10 pb-16 sm:pt-14 sm:pb-24",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,52px)]">
        <MachinedSeam bench="02" label={t("Capabilities")} accentTick />
      </div>

      {/* New Era spotlight (carries id="new-era") */}
      <div data-foundry-deck="" className="mt-2 [contain:layout_style]">
        <NewEraSpotlight />
      </div>

      {/* 4 Calibrated Spec Plates */}
      <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,52px)] pt-6 sm:pt-10">
        <header className="flex flex-col items-start gap-3 text-start">
          <div className="inline-flex items-center gap-2.5 font-sans text-sm font-semibold text-volt-ink">
            <span aria-hidden="true" className="h-1.5 w-5 shrink-0 bg-volt" />
            <span>{t("What We Do")}</span>
          </div>
          <h2
            id="capabilities-heading"
            className="text-kiln-xl font-display font-bold text-ink text-start max-w-[18ch]"
          >
            {t("Systems built to hold up.")}
          </h2>
        </header>

        <div
          data-spine-wrap=""
          className="relative mt-10 ps-6 sm:mt-14 sm:ps-10"
        >
          {/* Engraved vertical calibration spine + Volt scrub beam */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-3 start-[7px] sm:start-[11px] w-px bg-seam/70"
          />
          <div
            data-spine-beam=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-3 start-[6px] sm:start-[10px] w-[3px] origin-top bg-volt"
          />

          <ol className="flex flex-col gap-4 sm:gap-5">
            {CAPABILITIES.map((s) => (
              <li key={s.num} className="group relative [contain:layout_style]">
                {/* Spine alignment notch */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-7 -start-6 flex items-center sm:-start-10"
                >
                  <span className="ms-[2px] h-[11px] w-[11px] shrink-0 border border-seam-strong bg-plate transition-colors duration-200 motion-reduce:transition-none sm:ms-[6px] [@media(hover:hover)]:group-hover:border-volt-ink [@media(hover:hover)]:group-hover:bg-volt group-focus-within:border-volt-ink group-focus-within:bg-volt" />
                  <span className="h-px w-3 bg-seam/80 transition-colors duration-200 motion-reduce:transition-none sm:w-6 [@media(hover:hover)]:group-hover:bg-volt-ink group-focus-within:bg-volt-ink" />
                </span>

                <a
                  href="#contact"
                  data-capability-plate=""
                  data-reveal=""
                  data-cursor="inspect"
                  className="relative block [contain:layout_style] focus-visible:outline-2 focus-visible:outline-volt-ink focus-visible:outline-offset-[3px]"
                >
                  {/* Unclipped focus outline sits on <a>; chamfered recess plate lives inside */}
                  <span
                    aria-hidden="true"
                    className="plate-recess chamfer-md pointer-events-none absolute inset-0 overflow-hidden transition-colors duration-200 motion-reduce:transition-none [@media(hover:hover)]:group-hover:bg-recess/85"
                  >
                    <span className="absolute inset-x-0 top-0 h-[2px] bg-volt ltr:origin-left rtl:origin-right scale-x-0 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none [@media(hover:hover)]:group-hover:scale-x-100 group-focus-within:scale-x-100" />
                  </span>

                  <div className="relative z-10 grid grid-cols-1 gap-4 p-5 sm:p-7 lg:grid-cols-12 lg:items-center lg:gap-6 lg:p-8">
                    <div className="flex min-w-0 flex-col items-start gap-2.5 lg:col-span-4">
                      <DataToken>{s.num}</DataToken>
                      <h3 className="font-display text-xl font-bold text-ink text-start sm:text-2xl">
                        {t(s.title)}
                      </h3>
                      <p className="font-sans text-[13.5px] font-semibold text-volt-ink text-start">
                        {t(s.sub)}
                      </p>
                    </div>

                    <div className="min-w-0 lg:col-span-5">
                      {s.confirmClaim && (
                        <>
                          {/* [CONFIRM] Backend Architecture copy claims "10 million" scale and "99.9% uptime SLAs" — owner to confirm or reword */}
                        </>
                      )}
                      <p
                        data-confirm={s.confirmClaim ? "true" : undefined}
                        className="font-sans text-[15px] leading-relaxed text-ink-dim text-start"
                      >
                        {t(s.desc)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 lg:col-span-3 lg:justify-end">
                      <div className="[--recess:var(--plate)]">
                        <SpecChip>{t(s.scope)}</SpecChip>
                      </div>
                      <span
                        aria-hidden="true"
                        className="chamfer-sm inline-flex h-10 w-10 shrink-0 items-center justify-center bg-plate text-ink-dim transition-colors duration-200 motion-reduce:transition-none [@media(hover:hover)]:group-hover:bg-volt [@media(hover:hover)]:group-hover:text-on-volt group-focus-within:bg-volt group-focus-within:text-on-volt"
                      >
                        <FiArrowRight className="size-[18px] transition-transform duration-200 motion-reduce:transition-none rtl:rotate-180 ltr:[@media(hover:hover)]:group-hover:translate-x-0.5 rtl:[@media(hover:hover)]:group-hover:-translate-x-0.5" />
                      </span>
                    </div>
                  </div>
                </a>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

export default CapabilitiesBench;
