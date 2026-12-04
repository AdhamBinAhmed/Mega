// app/components/home/StackFaqBench.tsx
"use client";

import { useId, useMemo, useRef } from "react";
import {
  KilnAccordion,
  MachinedSeam,
  type KilnAccordionItem,
} from "@/app/components/kiln";
import {
  gsap,
  useGSAP,
  registerGsap,
} from "@/app/components/motion";
import { useLang } from "@/app/lib/i18n";

registerGsap();

interface SpecRow {
  readonly k: string;
  readonly v: string;
}

interface TechCell {
  readonly name: string;
  readonly cat: string;
}

interface FaqEntry {
  readonly id: string;
  readonly q: string;
  readonly a: string;
  readonly confirm?: boolean;
}

const STACK_SPECS: readonly SpecRow[] = [
  { k: "Languages", v: "JavaScript, Python, C++" },
  { k: "Runtime", v: "Linux, Android, Edge" },
  { k: "Frameworks", v: "Next.js, React, FastAPI" },
  { k: "Databases", v: "PostgreSQL, Redis, SQLite" },
];

const TECH_STACK: readonly TechCell[] = [
  { name: "Next.js", cat: "Framework" },
  { name: "React", cat: "UI" },
  { name: "Python", cat: "Lang" },
  { name: "C++", cat: "System" },
  { name: "Arch Linux", cat: "OS" },
  { name: "Android ROMs", cat: "Platform" },
  { name: "TailwindCSS", cat: "Styling" },
  { name: "PostgreSQL", cat: "DB" },
  { name: "Docker", cat: "Infra" },
  { name: "PyTorch", cat: "ML" },
  { name: "Node.js", cat: "Runtime" },
  { name: "Nginx", cat: "Server" },
];

const FAQS: readonly FaqEntry[] = [
  {
    id: "faq-0",
    q: "How fast can you start a new project?",
    a: "Most engagements kick off within 48 hours of a signed scope — we keep our roster small on purpose so there's no queue.",
    confirm: true,
  },
  {
    id: "faq-1",
    q: "Do you work with existing codebases?",
    a: "Yes. We regularly inherit legacy stacks, audit them first, then plan incremental refactors instead of risky rewrites.",
  },
  {
    id: "faq-2",
    q: "What's your typical engagement length?",
    a: "Anywhere from a two-week sprint to an open-ended retainer. We scope in phases so you're never locked into more than you need.",
  },
  {
    id: "faq-3",
    q: "Can you handle both the app and the infrastructure?",
    a: "Yes — frontend, backend, deployment, CI/CD, and monitoring. One team, one point of contact.",
  },
];

export function StackFaqBench() {
  const { t } = useLang();
  const rootRef = useRef<HTMLElement | null>(null);
  const stackHeadingId = useId();
  const faqHeadingId = useId();

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const intro = root.querySelector<HTMLElement>("[data-stack-intro]");
        if (intro) {
          gsap.from(intro, {
            y: 16,
            scale: 0.99,
            duration: 0.42,
            ease: "power3.out",
            force3D: true,
            clearProps: "transform",
            scrollTrigger: {
              trigger: intro,
              start: "top 90%",
              end: "max",
              once: true,
            },
          });
        }

        const alloyGrid = root.querySelector<HTMLElement>("[data-alloy-grid]");
        const cells = alloyGrid
          ? gsap.utils.toArray<HTMLElement>("[data-reveal]", alloyGrid)
          : [];
        if (alloyGrid && cells.length > 0) {
          gsap.from(cells, {
            y: 14,
            scale: 0.988,
            duration: 0.36,
            stagger: 0.025,
            ease: "power3.out",
            force3D: true,
            clearProps: "transform",
            scrollTrigger: {
              trigger: alloyGrid,
              start: "top 90%",
              end: "max",
              once: true,
            },
          });
        }
      });
    },
    { scope: rootRef }
  );

  const faqItems: KilnAccordionItem[] = useMemo(
    () =>
      FAQS.map((faq) => ({
        id: faq.id,
        title: t(faq.q),
        content: faq.confirm ? (
          <>
            {/* [CONFIRM] Verify "48 hours" project kickoff turnaround claim in FAQ #1 */}
            {t(faq.a)}
          </>
        ) : (
          t(faq.a)
        ),
      })),
    [t]
  );

  return (
    <section
      ref={rootRef}
      data-bench="05"
      aria-labelledby={stackHeadingId}
      className="relative z-10 border-t border-seam/60 bg-canvas py-20 text-ink sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,52px)]">
        {/* Part A — Alloy Stack Matrix */}
        <div id="stack" className="scroll-mt-24">
          <MachinedSeam bench="05" label={t("Stack")} accentTick />

          <div className="grid grid-cols-1 gap-10 pt-8 sm:pt-10 lg:grid-cols-12 lg:items-start lg:gap-12">
            <div
              data-stack-intro=""
              data-reveal=""
              className="flex flex-col gap-6 text-start [contain:layout_style] lg:col-span-5"
            >
              <div className="inline-flex items-center gap-2.5 font-sans text-sm font-semibold text-ink-dim">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-5 shrink-0 bg-volt-ink"
                />
                <span>{t("Tech Stack")}</span>
              </div>

              <h2
                id={stackHeadingId}
                className="text-kiln-l font-display font-bold text-ink text-start"
              >
                {t("Built for modern stacks")}
              </h2>

              <dl className="divide-y divide-seam/60 border-y border-seam/60">
                {STACK_SPECS.map((row) => (
                  <div
                    key={row.k}
                    className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3.5 text-start"
                  >
                    <dt className="font-sans text-sm font-semibold text-volt-ink">
                      {t(row.k)}
                    </dt>
                    <dd className="font-sans text-sm font-medium text-ink-dim">
                      <bdi dir="ltr">{row.v}</bdi>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div
              data-alloy-grid=""
              className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-3.5 lg:col-span-7"
            >
              {TECH_STACK.map((tech) => (
                <div
                  key={tech.name}
                  data-reveal=""
                  className="group plate-recess chamfer-sm flex min-h-[96px] flex-col justify-between gap-3 p-4 text-start transition-colors duration-200 motion-reduce:transition-none sm:p-5 [@media(hover:hover)]:hover:bg-plate"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-sans text-[15px] font-semibold leading-snug text-ink sm:text-base">
                      <bdi dir="ltr">{tech.name}</bdi>
                    </span>
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-1.5 w-3.5 shrink-0 bg-seam-strong transition-colors duration-200 motion-reduce:transition-none [@media(hover:hover)]:group-hover:bg-volt-ink"
                    />
                  </div>
                  <span className="text-xs font-medium text-ink-mute">
                    {t(tech.cat)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <MachinedSeam className="my-16 sm:my-20" />

        {/* Part B — FAQ */}
        <div id="faq" aria-labelledby={faqHeadingId} className="scroll-mt-24">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-12">
            <div className="flex flex-col gap-4 text-start lg:col-span-4">
              <div className="inline-flex items-center gap-2.5 font-sans text-sm font-semibold text-ink-dim">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-5 shrink-0 bg-volt-ink"
                />
                <span>{t("Questions")}</span>
              </div>

              <h2
                id={faqHeadingId}
                className="text-kiln-l font-display font-bold text-ink text-start"
              >
                {t("Frequently ")}
                <span className="font-light text-ink-dim">{t("asked")}</span>
              </h2>
            </div>

            <div className="lg:col-span-8">
              {/* [CONFIRM] Verify "48 hours" project kickoff turnaround claim in FAQ #1 */}
              <KilnAccordion items={faqItems} defaultOpenId="faq-0" single />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default StackFaqBench;
