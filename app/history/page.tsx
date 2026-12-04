// app/history/page.tsx
"use client";

import { useRef, useState } from "react";
import { FiArrowRight } from "react-icons/fi";
import { gsap, ScrollTrigger, useGSAP, registerGsap } from "../lib/gsap";
import { useLang } from "../lib/i18n";
import { KilnButton } from "../components/kiln";
import { SiteFooter } from "../components/kiln";

registerGsap();

const TIMELINE = [
  {
    year: "2023",
    tag: "Inception",
    title: "Establishing the Foundation",
    body: "Mega ROM was founded under the leadership of Adham Ahmed, beginning as a specialized software development studio. Supported by a dedicated core engineering team, the company established the technical standards and disciplined delivery model that continue to define its work today.",
    stat: "Founding Team",
  },
  {
    year: "2024",
    tag: "Rebrand & Growth",
    title: "Strategic Rebranding & Expansion",
    body: "To broaden its technical scope, the company rebranded as MegaOS and strengthened its leadership with the appointment of Seif as Co-Founder. As demand grew, operations expanded into multiple specialized teams, each structured to deliver against increasingly complex project requirements.",
    stat: "Co-Founder Appointed",
  },
  {
    year: "2025",
    tag: "Scaling Operations",
    title: "Building a Scalable Structure",
    body: "A pivotal year marked the transition toward a comprehensive corporate structure. New teams were established across engineering, innovation, and systems optimization — laying the operational foundation required to scale reliably and sustain long-term growth.",
    stat: "Multi-Team Operations",
  },
  {
    year: "2026",
    tag: "Maturity",
    title: "The Formation of Mega Devs",
    body: "The company's evolution culminated in the launch of Mega Devs as the parent organization. Today, Mega Devs serves as the governing body overseeing MegaOS and coordinating a network of specialized professional teams across a growing technology ecosystem.",
    stat: "Parent Organization",
  },
  {
    year: "2027",
    tag: "Strategic Pause",
    title: "Temporary Suspension of MegaOS",
    body: "The MegaDevs management has decided to temporarily suspend MegaOS until 2028 due to its high resource consumption without a sufficient return.",
    stat: "MegaOS Paused",
  },
];

const STATS = [
  { k: "2023", v: "Year Established" },
  { k: "4", v: "Years of Growth" },
  { k: "3×", v: "Strategic Rebrands" },
  { k: "Multi", v: "Specialized Teams" },
];

const PILLARS = [
  {
    title: "Global Technology Leadership",
    body: "We aim to establish Mega Devs as a recognized benchmark in the technology sector — extending our capabilities beyond regional markets to deliver enterprise-grade solutions to clients worldwide.",
  },
  {
    title: "Innovation & AI Integration",
    body: "We are committed to advancing the next generation of software by embedding artificial intelligence and machine learning into the core of the MegaOS platform.",
  },
  {
    title: "Ecosystem Expansion",
    body: "We are building Mega Devs into a multi-disciplinary technology group, developing a portfolio of products designed to redefine how people interact with technology.",
  },
  {
    title: "Developing Future Talent",
    body: "Beyond delivery, we invest in people — cultivating talent and sustaining an environment where engineering excellence and innovation can thrive.",
  },
];

export default function HistoryPage() {
  const { t } = useLang();
  const scope = useRef<HTMLDivElement>(null);
  const [activeYear, setActiveYear] = useState<string | null>("2023");

  useGSAP(
    () => {
      const root = scope.current;
      if (!root) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const reveals = gsap.utils.toArray<HTMLElement>("[data-reveal]", root);
        if (reveals.length === 0) return;
        gsap.set(reveals, { y: 16, scale: 0.99, force3D: true });
        ScrollTrigger.batch(reveals, {
          start: "top 92%",
          end: "max",
          once: true,
          interval: 0.06,
          batchMax: 2,
          onEnter: (batch) => {
            gsap.to(batch, {
              y: 0,
              scale: 1,
              duration: 0.45,
              stagger: 0.05,
              ease: "power3.out",
              force3D: true,
              overwrite: true,
              clearProps: "transform",
            });
          },
        });
      });
    },
    { scope }
  );

  const scrollToYear = (year: string) => {
    setActiveYear(year);
    const el = document.getElementById(`year-${year}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <div
      ref={scope}
      className="surface-canvas min-h-[100vh] flex flex-col text-ink overflow-x-clip"
    >
      <main className="flex-1">
      {/* Intro + stats */}
      <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,52px)] pt-28 pb-16 sm:pt-32 sm:pb-24">
        <div className="flex flex-col gap-2 text-start">
          <span className="inline-flex items-center gap-2 font-sans text-sm font-semibold text-ink-dim">
            <span aria-hidden="true" className="h-1.5 w-5 bg-volt-ink shrink-0" />
            {t("Our Story")}
          </span>
          <h1 className="text-kiln-xxl font-display font-bold leading-[0.92] text-ink">
            {t("The Evolution")}<br />
            {t("of ")}<em className="font-light text-ink-dim not-italic">Mega Devs</em>
          </h1>
          <p className="mt-6 max-w-[62ch] font-sans text-base leading-relaxed text-ink-dim">
            {t("From a specialized software studio to a multi-team technology organization — a four-year journey defined by disciplined engineering, strategic growth, and a commitment to building at scale.")}
          </p>
        </div>

        {/* Stats strip */}
        <div
          className="mt-14 grid grid-cols-2 lg:grid-cols-4 border border-seam plate-recess chamfer-md text-start"
        >
          {STATS.map((s) => (
            <div
              key={s.v}
              className="border-b lg:border-b-0 odd:border-e lg:border-e lg:last:border-e-0 border-seam/50 p-6 flex flex-col items-start gap-1"
            >
              {/* [CONFIRM] History stats: founding year 2022 (home hero "Est. 2022") vs 2023 here; team size and works-count metrics unverified. */}
              <div className="text-kiln-l font-display font-bold text-ink leading-none">
                <bdi dir="ltr">{t(s.k)}</bdi>
              </div>
              <div className="mt-1 font-sans text-xs font-medium text-ink-mute">
                {t(s.v)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Timeline */}
      <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,52px)] py-12 sm:py-16">
        <div className="flex flex-col gap-4 mb-12 sm:mb-16 text-start">
          <span className="inline-flex items-center gap-2 font-sans text-sm font-semibold text-ink-dim">
            <span aria-hidden="true" className="h-1.5 w-5 bg-volt-ink shrink-0" />
            {t("Company Timeline")}
          </span>
          <h2 className="text-kiln-xl font-display font-bold leading-[1.02] text-ink">
            {t("Five defining milestones.")}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[120px_1fr] lg:items-start">
          {/* Sticky year index rail (desktop) */}
          <nav
            aria-label={t("Company Timeline")}
            className="hidden lg:flex lg:flex-col lg:items-start lg:sticky lg:top-28 start-0"
          >
            <ul className="flex flex-col gap-2.5">
              {TIMELINE.map((y) => (
                <li key={y.year}>
                  <button
                    type="button"
                    onClick={() => scrollToYear(y.year)}
                    className={[
                      "min-h-[44px] min-w-[76px] inline-flex items-center justify-center chamfer-sm border px-3 py-1.5 text-sm font-medium transition-colors",
                      activeYear === y.year
                        ? "bg-volt text-on-volt border-volt"
                        : "border-seam bg-recess text-ink-dim hover:text-ink hover:border-seam-strong focus-visible:outline-2 focus-visible:outline-volt-ink focus-visible:outline-offset-2",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    <span className="kiln-data">{y.year}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <div className="space-y-12 sm:space-y-14">
            {TIMELINE.map((item) => (
              <div
                key={item.year}
                id={`year-${item.year}`}
                className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(190px,auto)_1fr] md:gap-x-10 items-start"
              >
                <div className="md:sticky md:top-28 flex shrink-0 flex-col items-start gap-1.5">
                  <span
                    dir="ltr"
                    className="text-kiln-xl font-display font-bold text-ink-dim leading-none whitespace-nowrap"
                  >
                    {item.year}
                  </span>
                  <span className="font-sans text-xs font-semibold text-volt-ink whitespace-nowrap">
                    {t(item.tag)}
                  </span>
                </div>
                <div
                  data-reveal=""
                  className="min-w-0 relative plate border border-seam chamfer-md p-6 sm:p-8 group"
                >
                  <h3 className="text-kiln-l font-display font-bold text-ink">
                    {t(item.title)}
                  </h3>
                  <p className="mt-3 font-sans text-base leading-relaxed text-ink-dim">
                    {t(item.body)}
                  </p>
                  <span className="mt-5 inline-flex min-h-[36px] items-center gap-2 chamfer-sm border border-seam bg-recess px-3.5 py-1.5 font-sans text-xs font-semibold text-ink">
                    {t(item.stat)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Vision */}
      <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,52px)] py-16 sm:py-20">
        <div className="flex flex-col gap-4 mb-12 sm:mb-16 text-start">
          <span className="inline-flex items-center gap-2 font-sans text-sm font-semibold text-ink-dim">
            <span aria-hidden="true" className="h-1.5 w-5 bg-volt-ink shrink-0" />
            {t("Looking Ahead · 2026 – 2036")}
          </span>
          <h2 className="text-kiln-xl font-display font-bold leading-[1.02] text-ink">
            {t("Our vision for")}<br />
            {t("the decade ahead.")}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
          {PILLARS.map((p, i) => (
            <div
              key={p.title}
              data-reveal=""
              className="plate border border-seam chamfer-md p-6 sm:p-8 flex flex-col text-start"
            >
              <span className="kiln-data text-xs font-semibold text-volt-ink">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-3 text-kiln-m font-display font-bold text-ink leading-snug">
                {t(p.title)}
              </h3>
              <p className="mt-4 font-sans text-base leading-relaxed text-ink-dim">
                {t(p.body)}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,52px)] py-20 sm:py-28">
        <div className="plate border border-seam chamfer-lg p-10 sm:p-14 lg:p-16 text-start lg:text-center">
          <h2 className="text-kiln-l font-display font-bold leading-[1.05] text-ink">
            {t("The next chapter")}<br />
            {t("is already underway.")}
          </h2>
          <p className="mt-4 max-w-[46ch] lg:mx-auto font-sans text-base leading-relaxed text-ink-dim">
            {t("Interested in building with us? We'd welcome the opportunity to discuss your project.")}
          </p>
          <div className="mt-8 flex items-center gap-4 lg:justify-center">
            <KilnButton variant="primary" size="lg" href="/#contact" cursor="build">
              <span>{t("Start a project")}</span>
              <FiArrowRight aria-hidden="true" className="rtl:rotate-180" />
            </KilnButton>
          </div>
        </div>
      </div>
      </main>

      <SiteFooter />
    </div>
  );
}
