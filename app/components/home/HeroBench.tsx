// app/components/home/HeroBench.tsx
"use client";

import { useRef } from "react";
import { DataToken, KilnButton, StudioTelemetryPlate } from "@/app/components/kiln";
import {
  MagneticDetent,
  gsap,
  registerGsap,
  useGSAP,
} from "@/app/components/motion";
import { registerTranslations, useLang } from "@/app/lib/i18n";

registerGsap();

registerTranslations("ar", {
  "Studio highlights": "ملخص الاستوديو",
});

const PROOF_ITEMS = [
  "2 Engineers · Cairo",
  "8 Shipped Projects",
  "8 Free Tools on DevMega",
  "EN · AR Native",
] as const;

export interface HeroBenchProps {
  className?: string;
}

export function HeroBench({ className }: HeroBenchProps = {}) {
  const rootRef = useRef<HTMLElement | null>(null);
  const { t } = useLang();

  const lineTwoFull = t("to ship.");
  const hasTrailingDot = lineTwoFull.endsWith(".");
  const lineTwoStem = hasTrailingDot ? lineTwoFull.slice(0, -1) : lineTwoFull;

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const mm = gsap.matchMedia();

      mm.add(
        {
          desktop:
            "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
        },
        (ctx) => {
          const { desktop } = ctx.conditions as { desktop: boolean };
          if (!desktop) return;

          const heavyLine = root.querySelector<HTMLElement>(
            '[data-scrub-wght="heavy"]'
          );
          const lightLine = root.querySelector<HTMLElement>(
            '[data-scrub-wght="light"]'
          );
          const beam = root.querySelector<HTMLElement>(
            "[data-calibration-beam]"
          );

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: root,
              start: "top top",
              end: "bottom top",
              scrub: 0.15,
              invalidateOnRefresh: true,
            },
          });

          if (heavyLine) {
            gsap.set(heavyLine, { willChange: "transform, opacity", force3D: true });
            tl.fromTo(
              heavyLine,
              { y: 0, opacity: 1 },
              { y: -24, opacity: 0.72, ease: "none", force3D: true },
              0
            );
          }

          if (lightLine) {
            gsap.set(lightLine, { willChange: "transform, opacity", force3D: true });
            tl.fromTo(
              lightLine,
              { y: 0, opacity: 1 },
              { y: -12, opacity: 0.85, ease: "none", force3D: true },
              0
            );
          }

          if (beam) {
            gsap.set(beam, { willChange: "transform", force3D: true });
            tl.fromTo(
              beam,
              { scaleX: 0 },
              { scaleX: 1, ease: "none", force3D: true },
              0
            );
          }
        }
      );
    },
    { scope: rootRef }
  );

  return (
    <section
      ref={rootRef}
      data-bench="01"
      aria-labelledby="hero-bench-heading"
      className={["relative z-10 bg-transparent", className]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,52px)] pt-28 sm:pt-32 lg:pt-36 pb-16 lg:pb-24">
        {/* Top calibration row */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-seam/60 pb-4 sm:mb-10">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <DataToken>01</DataToken>
            <span className="font-sans text-[14px] font-semibold text-ink">
              MEGA Devs
            </span>
            <span aria-hidden="true" className="h-3.5 w-px bg-seam" />
            <span className="font-sans text-[13.5px] font-medium text-ink-dim">
              {t("Cairo · Egypt")}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="h-2 w-2 bg-volt" />
            <span className="font-sans text-[13.5px] font-medium text-ink-dim">
              {t("Intake")}
            </span>
          </div>
        </div>

        {/* Asymmetric 12-column chassis */}
        <div className="grid grid-cols-1 items-start gap-[clamp(12px,2vw,28px)] lg:grid-cols-12">
          {/* Start quiet-zone column: Display H1, calibration beam, deck & primary CTAs */}
          <div className="min-w-0 lg:col-span-8">
            <h1
              id="hero-bench-heading"
              className="m-0 font-display"
              style={{ contain: "layout style" }}
            >
              <span
                data-scrub-wght="heavy"
                className="block font-display text-kiln-xxl text-[clamp(2.65rem,8vw,7rem)] font-bold text-ink"
              >
                {t("Engineered")}
              </span>{" "}
              <span
                data-scrub-wght="light"
                className="block font-display text-kiln-xxl text-[clamp(2.65rem,8vw,7rem)] font-light rtl:font-medium text-ink-dim"
              >
                {lineTwoStem}
                {hasTrailingDot ? (
                  <span className="text-volt-ink">.</span>
                ) : (
                  <span
                    aria-hidden="true"
                    className="ms-[0.06em] inline-block h-[0.14em] w-[0.14em] bg-volt-ink align-baseline"
                  />
                )}
              </span>
            </h1>

            {/* Machined calibration beam */}
            <div
              aria-hidden="true"
              className="my-6 h-[2px] w-full overflow-hidden bg-seam/45 sm:my-7"
            >
              <div
                data-calibration-beam=""
                className="h-full w-full bg-volt-ink origin-left rtl:origin-right"
              />
            </div>

            <p className="max-w-[54ch] font-sans text-base leading-relaxed text-ink-dim text-start sm:text-lg">
              {t(
                "Two engineers in Cairo building fast web apps, custom Android systems, AI pipelines — and free developer portfolios."
              )}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3.5 sm:mt-8 sm:gap-4">
              <MagneticDetent>
                <KilnButton
                  variant="primary"
                  size="lg"
                  href="#contact"
                  cursor="build"
                >
                  {t("Start a project")}
                </KilnButton>
              </MagneticDetent>
              <KilnButton
                variant="outline"
                size="lg"
                href="/works"
                cursor="inspect"
              >
                {t("Selected works")}
              </KilnButton>
            </div>
          </div>

          {/* Trailing column: StudioTelemetryPlate bridging downward toward Bench 02 */}
          <div className="mt-4 min-w-0 lg:col-span-4 lg:mt-0 lg:translate-y-10">
            <StudioTelemetryPlate />
          </div>
        </div>

        {/* Honest Studio Proof Strip */}
        <ul
          aria-label={t("Studio highlights")}
          className="mt-12 grid grid-cols-1 gap-4 border-t border-seam/60 pt-6 sm:mt-14 sm:grid-cols-2 sm:pt-7 lg:mt-16 lg:grid-cols-4 lg:gap-6"
        >
          {PROOF_ITEMS.map((item, index) => (
            <li
              key={item}
              className="flex items-center gap-3 border-s-2 border-seam-strong ps-3.5 py-1"
            >
              <span
                aria-hidden="true"
                className={
                  index === 0
                    ? "h-1.5 w-1.5 shrink-0 bg-volt"
                    : "h-1.5 w-1.5 shrink-0 bg-seam-strong"
                }
              />
              <span className="font-sans text-[14px] font-semibold leading-snug text-ink text-start sm:text-[14.5px]">
                {t(item)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default HeroBench;
