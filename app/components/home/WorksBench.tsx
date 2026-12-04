// app/components/home/WorksBench.tsx
"use client";

import { useId, useRef } from "react";
import { FiArrowRight } from "react-icons/fi";
import {
  KilnButton,
  MachinedSeam,
  WorkSpecimenPlate,
  type WorkItem,
} from "@/app/components/kiln";
import {
  gsap,
  ScrollTrigger,
  useGSAP,
  registerGsap,
} from "@/app/components/motion";
import { useLang } from "@/app/lib/i18n";

registerGsap();

const FEATURED_WORKS: readonly WorkItem[] = [
  {
    num: "01",
    title: "DevMega",
    category: "Developer Tools",
    year: "2026",
    desc: "A curated suite of eight privacy-first developer utilities — live GitHub analysis, error debugging, a real regex IDE, API workspace, secret scanning, and more. Client-side, blazing fast, and free forever.",
    tags: ["Next.js", "Privacy-first", "Client-side", "Free"],
    status: "Live",
    link: "https://dev.megadevs.site",
    schematic: "toolkit",
  },
  {
    num: "02",
    title: "MEGA ROM",
    category: "Android ROM",
    year: "2023",
    desc: "A custom Android distribution built on AOSP, featuring targeted performance optimizations, a streamlined system image, and a refined minimal interface. Deployed across Xiaomi and Samsung devices.",
    tags: ["Android", "C++", "Kernel", "AOSP"],
    status: "Live",
    // [CONFIRM] Home links to https://roms.megadevs.site/ while /works links to https://megaroms.ggff.net/
    link: "https://roms.megadevs.site/",
    schematic: "mobile",
  },
  {
    num: "03",
    title: "Asseli",
    category: "Brand & E-Commerce",
    year: "2025",
    desc: "A warm, refined storefront and brand experience for Asseli — an artisan honey producer. Crafted with smooth motion and a clean product presentation to showcase small-batch, natural honey and turn visitors into loyal customers.",
    tags: ["Next.js", "Tailwind", "Framer Motion", "Vercel"],
    status: "Live",
    link: "https://asseli.vercel.app",
    schematic: "storefront",
  },
  {
    num: "04",
    title: "SentinelAI",
    category: "AI System",
    year: "2024",
    desc: "A machine learning threat-detection system trained on live network traffic, delivering sub-10ms inference at over 94% accuracy. Currently operating in production for two enterprise clients.",
    tags: ["Python", "PyTorch", "FastAPI", "Docker"],
    status: "Private",
    link: "#",
    schematic: "ai",
  },
  {
    num: "05",
    title: "DevPanel",
    category: "Backend",
    year: "2024",
    desc: "An internal server-management platform providing live performance metrics, secure SSH tunneling, real-time log streaming, and intelligent alerting — maintaining over 847 days of continuous uptime.",
    tags: ["Node.js", "WebSockets", "Linux", "Nginx"],
    status: "Private",
    link: "#",
    schematic: "infra",
  },
];

export function WorksBench() {
  const { t } = useLang();
  const rootRef = useRef<HTMLElement | null>(null);
  const headingId = useId();

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const reveals = gsap.utils.toArray<HTMLElement>("[data-reveal]", root);
        if (reveals.length === 0) return;
        gsap.set(reveals, { y: 16, scale: 0.99, willChange: "transform", force3D: true });
        ScrollTrigger.batch(reveals, {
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
      });
    },
    { scope: rootRef }
  );

  return (
    <section
      ref={rootRef}
      id="works"
      data-bench="04"
      aria-labelledby={headingId}
      className="relative z-10 scroll-mt-24 border-t border-seam/60 bg-plate py-20 text-ink sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,52px)]">
        <MachinedSeam bench="04" label={t("Works")} accentTick />

        <div
          data-reveal=""
          className="flex flex-col gap-6 pb-10 pt-8 [contain:layout_style] sm:pb-12 sm:pt-10 lg:flex-row lg:items-end lg:justify-between"
        >
          <div className="flex min-w-0 flex-col items-start gap-4">
            <div className="inline-flex items-center gap-2.5 font-sans text-sm font-semibold text-ink-dim">
              <span
                aria-hidden="true"
                className="h-1.5 w-5 shrink-0 bg-volt-ink"
              />
              <span>{t("Portfolio")}</span>
            </div>

            <h2
              id={headingId}
              className="text-kiln-xl font-display font-bold text-ink text-start"
            >
              {t("Shipped to production.")}
            </h2>
          </div>

          <div className="flex shrink-0 items-center self-start lg:self-end">
            <KilnButton variant="outline" href="/works" cursor="inspect">
              <span>{t("View all 8 works")}</span>
              <FiArrowRight aria-hidden="true" className="rtl:rotate-180" />
            </KilnButton>
          </div>
        </div>

        {/* [CONFIRM] MEGA ROM URL conflict: https://roms.megadevs.site/ (home) vs https://megaroms.ggff.net/ (/works) */}
        <div className="plate-recess chamfer-lg flex flex-col gap-3.5 p-3 sm:gap-4 sm:p-5 lg:p-6">
          {FEATURED_WORKS.map((work, index) => (
            <div
              key={work.num}
              data-reveal=""
              className={[
                "w-full [contain:layout_style] lg:w-[93%]",
                index % 2 === 1 ? "lg:ms-auto" : "lg:me-auto",
              ].join(" ")}
            >
              <WorkSpecimenPlate work={work} variant="compact" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default WorksBench;
