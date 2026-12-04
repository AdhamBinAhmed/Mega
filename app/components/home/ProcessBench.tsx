// app/components/home/ProcessBench.tsx
"use client";

import { useRef } from "react";
import { DataToken, MachinedSeam } from "@/app/components/kiln";
import {
  gsap,
  ScrollTrigger,
  useGSAP,
  registerGsap,
} from "@/app/components/motion";
import { useLang } from "@/app/lib/i18n";

registerGsap();

interface ProcessStation {
  num: string;
  title: string;
  desc: string;
}

const PROCESS_STATIONS: readonly ProcessStation[] = [
  {
    num: "01",
    title: "Discover",
    desc: "A technical audit that maps your requirements, constraints, and existing systems before we write a line of code.",
  },
  {
    num: "02",
    title: "Build",
    desc: "Tight sprints, daily commits, and a shared staging environment so you watch the product take shape in real time.",
  },
  {
    num: "03",
    title: "Ship",
    desc: "Zero-downtime deploys, automated rollbacks, and a launch checklist covering performance, security, and monitoring.",
  },
  {
    num: "04",
    title: "Support",
    desc: "Post-launch we stay on-call for bug fixes, scaling advice, and whatever's next on your roadmap.",
  },
];

export interface ProcessBenchProps {
  className?: string;
}

export function ProcessBench({ className }: ProcessBenchProps = {}) {
  const { t } = useLang();
  const rootRef = useRef<HTMLElement | null>(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const mm = gsap.matchMedia();

      mm.add(
        {
          desktop:
            "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
          mobile:
            "(max-width: 1023.98px) and (prefers-reduced-motion: no-preference)",
        },
        (ctx) => {
          const desktop = Boolean(ctx.conditions?.desktop);
          const stations = gsap.utils.toArray<HTMLElement>(
            "[data-station]",
            root
          );
          const caliper = root.querySelector<HTMLElement>("[data-caliper]");
          const railTicks = gsap.utils.toArray<HTMLElement>(
            "[data-rail-tick]",
            root
          );

          if (desktop && stations.length > 0) {
            const tl = gsap.timeline({
              scrollTrigger: {
                trigger: root,
                start: "top 86%",
                end: "max",
                once: true,
              },
            });

            if (caliper) {
              tl.fromTo(
                caliper,
                { scaleX: 0 },
                {
                  scaleX: 1,
                  ease: "power2.out",
                  duration: 0.52,
                  force3D: true,
                  clearProps: "willChange",
                },
                0
              );
            }

            stations.forEach((el, i) => {
              const slotStart = i * 0.07;
              const stationTick = el.querySelector<HTMLElement>(
                "[data-station-tick]"
              );
              const railTick = railTicks[i];

              tl.fromTo(
                el,
                { y: 16, scale: 0.99, willChange: "transform" },
                {
                  y: 0,
                  scale: 1,
                  ease: "power3.out",
                  duration: 0.42,
                  force3D: true,
                  clearProps: "transform,willChange",
                },
                slotStart
              );

              if (stationTick) {
                tl.fromTo(
                  stationTick,
                  { scaleX: 0 },
                  { scaleX: 1, ease: "power2.out", duration: 0.35, force3D: true },
                  slotStart + 0.05
                );
              }

              if (railTick) {
                tl.fromTo(
                  railTick,
                  { opacity: 0.25, scale: 0.85 },
                  { opacity: 1, scale: 1, ease: "power2.out", duration: 0.3, force3D: true },
                  slotStart + 0.04
                );
              }
            });
          } else if (stations.length > 0) {
            gsap.set(stations, { y: 16, scale: 0.99, willChange: "transform", force3D: true });
            ScrollTrigger.batch(stations, {
              start: "top 92%",
              end: "max",
              once: true,
              interval: 0.04,
              batchMax: 2,
              onEnter: (batch) => {
                gsap.to(batch, {
                  y: 0,
                  scale: 1,
                  duration: 0.42,
                  stagger: 0.05,
                  ease: "power3.out",
                  force3D: true,
                  overwrite: true,
                  clearProps: "transform,willChange",
                });
              },
            });
          }
        }
      );
    },
    { scope: rootRef }
  );

  return (
    <section
      ref={rootRef}
      id="process"
      data-bench="03"
      aria-labelledby="process-heading"
      className={[
        "relative z-10 bg-recess border-t border-seam/60 py-14 sm:py-20 lg:py-24",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="mx-auto w-full max-w-[1360px] px-[clamp(16px,4vw,52px)]">
        <MachinedSeam bench="03" label={t("Process")} accentTick />

        <header className="mt-6 flex flex-col items-start gap-3 text-start sm:mt-8">
          <div className="inline-flex items-center gap-2.5 font-sans text-sm font-semibold text-volt-ink">
            <span aria-hidden="true" className="h-1.5 w-5 shrink-0 bg-volt" />
            <span>{t("How We Work")}</span>
          </div>
          <h2
            id="process-heading"
            className="text-kiln-xl font-display font-bold text-ink text-start max-w-[20ch]"
          >
            {t("Four benches from audit to launch.")}
          </h2>
        </header>

        {/* Desktop (>= 1024px) horizontal calibrated mechanical detent rail */}
        <div
          aria-hidden="true"
          className="relative mt-10 hidden lg:block"
        >
          <div className="relative h-8 flex items-center">
            <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[3px] bg-seam/65" />
            <div
              data-caliper=""
              className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[3px] bg-volt ltr:origin-left rtl:origin-right"
            />
            <div className="relative z-10 grid w-full grid-cols-4 gap-5">
              {PROCESS_STATIONS.map((station) => (
                <div key={station.num} className="flex items-center gap-2.5">
                  <span className="relative flex h-4 w-4 items-center justify-center border border-seam-strong bg-recess [contain:layout_style]">
                    <span
                      data-rail-tick=""
                      className="h-2.5 w-2.5 bg-volt"
                    />
                  </span>
                  <span className="kiln-data bg-recess px-1.5 text-xs text-ink-dim">
                    {station.num}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Station plates: horizontal 4-col rail on desktop, vertical notched assembly rail on mobile */}
        <div className="relative mt-8 ps-6 sm:ps-8 lg:mt-4 lg:ps-0">
          {/* Mobile (< 1024px) vertical assembly spine */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-4 start-[7px] w-px bg-seam/75 sm:start-[9px] lg:hidden"
          />

          <ol className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-4 lg:gap-5">
            {PROCESS_STATIONS.map((station) => (
              <li
                key={station.num}
                data-station=""
                tabIndex={0}
                className="group relative [contain:layout_style] focus-visible:opacity-100! focus-visible:outline-2 focus-visible:outline-volt-ink focus-visible:outline-offset-[3px]"
              >
                {/* Mobile notched connector tick */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-7 -start-6 flex items-center sm:-start-8 lg:hidden"
                >
                  <span className="ms-[2px] h-[11px] w-[11px] shrink-0 bg-volt sm:ms-[4px]" />
                  <span className="h-px w-3.5 bg-seam-strong sm:w-5" />
                </span>

                {/* Unclipped focus outline sits on <li>; chamfered surface lives inside */}
                <span
                  aria-hidden="true"
                  className="plate chamfer-md pointer-events-none absolute inset-0 overflow-hidden"
                >
                  <span className="absolute inset-x-0 top-0 h-[3px] bg-seam/40" />
                  <span
                    data-station-tick=""
                    className="absolute inset-x-0 top-0 h-[3px] bg-volt ltr:origin-left rtl:origin-right group-focus-visible:[transform:scaleX(1)]!"
                  />
                </span>

                <article className="relative z-10 flex h-full flex-col gap-4 p-6 pt-7 sm:p-7 sm:pt-8">
                  <div className="flex items-center justify-between gap-3 border-b border-seam/60 pb-3.5">
                    <DataToken>{station.num}</DataToken>
                    <span
                      aria-hidden="true"
                      className="engraved-numeral text-[1.75rem] leading-none"
                    >
                      {station.num}
                    </span>
                  </div>

                  <h3 className="font-display text-xl font-bold text-ink text-start sm:text-[1.35rem]">
                    {t(station.title)}
                  </h3>

                  <p className="font-sans text-[14.5px] leading-relaxed text-ink-dim text-start sm:text-[15px]">
                    {t(station.desc)}
                  </p>
                </article>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

export default ProcessBench;
