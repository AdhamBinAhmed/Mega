// app/works/page.tsx
"use client";

import { useRef, useState } from "react";
import { FiArrowRight } from "react-icons/fi";
import { useReducedMotion } from "@/app/hooks/use-reduced-motion";
import { gsap, ScrollTrigger, useGSAP } from "@/app/lib/gsap";
import { useLang } from "@/app/lib/i18n";
import {
  DetentSwitch,
  KilnButton,
  MachinedSeam,
  PageHeader,
  SiteFooter,
  WorkSpecimenPlate,
  type WorkItem,
} from "@/app/components/kiln/index";

type FilterValue = "all" | "web" | "systems-ai" | "client-side";

const works: WorkItem[] = [
  {
    num: "01",
    title: "DevMega",
    category: "Developer Tools",
    year: "2026",
    desc: "A curated suite of eight privacy-first developer utilities — live GitHub analysis, error debugging, a real regex IDE, API workspace, secret scanning, and more. Client-side, blazing fast, and free forever.",
    tags: ["Next.js", "TypeScript", "Privacy-first", "Client-side"],
    status: "Live",
    link: "https://dev.megadevs.site",
    schematic: "toolkit",
    // [CONFIRM] "0ms Client Latency" / "100% Private" unverifiable — owner to verify.
    confirmMetrics: true,
    metrics: [
      { k: "8", v: "Free Tools" },
      { k: "0ms", v: "Client Latency" },
      { k: "100%", v: "Private" },
    ],
  },
  {
    num: "02",
    title: "MEGA ROM",
    category: "Android Platform",
    year: "2023",
    desc: "A custom Android distribution built on AOSP, featuring targeted performance optimizations, a streamlined system image, and a refined minimal interface. Deployed across Xiaomi and Samsung devices.",
    tags: ["Android", "C++", "Kernel", "AOSP"],
    status: "Live",
    link: "https://megaroms.ggff.net/",
    schematic: "mobile",
    // [CONFIRM] "< 60s Boot Time" and ROM URL unverifiable — owner to verify.
    confirmMetrics: true,
    metrics: [
      { k: "2", v: "OEM Families" },
      { k: "AOSP", v: "Built From Source" },
      { k: "< 60s", v: "Boot Time" },
    ],
  },
  {
    num: "03",
    title: "Kira Store",
    category: "Web Application",
    year: "2024",
    desc: "A full-stack e-commerce platform featuring real-time inventory management, bilingual Arabic and English support, integrated payment processing, and a purpose-built administrative dashboard.",
    tags: ["Next.js", "PostgreSQL", "Redis", "Stripe"],
    status: "Live",
    link: "https://kira.megadevs.site",
    schematic: "storefront",
    metrics: [
      { k: "2", v: "Languages" },
      { k: "Realtime", v: "Inventory" },
      { k: "Stripe", v: "Payments" },
    ],
  },
  {
    num: "04",
    title: "Asseli",
    category: "Brand & E-Commerce",
    year: "2025",
    desc: "A warm, refined storefront and brand experience for Asseli — an artisan honey producer. Crafted with smooth motion and a clean product presentation to showcase small-batch, natural honey and turn visitors into loyal customers.",
    tags: ["Next.js", "Tailwind", "Framer Motion", "Vercel"],
    status: "Live",
    link: "https://asseli.vercel.app",
    schematic: "storefront",
    // [CONFIRM] "100% Natural Product" / "Live In Production" unverifiable — owner to verify.
    confirmMetrics: true,
    metrics: [
      { k: "Craft", v: "Small-Batch" },
      { k: "100%", v: "Natural Product" },
      { k: "Live", v: "In Production" },
    ],
  },
  {
    num: "05",
    title: "SentinelAI",
    category: "AI System",
    year: "2024",
    desc: "A machine learning threat-detection system trained on live network traffic, delivering sub-10ms inference at over 94% accuracy. Currently operating in production for two enterprise clients.",
    tags: ["Python", "PyTorch", "FastAPI", "Docker"],
    status: "Private",
    link: "#",
    schematic: "ai",
    // [CONFIRM] "94%+ Accuracy" / "< 10ms Inference" / "2 Enterprise Clients" unverifiable — owner to verify.
    confirmMetrics: true,
    metrics: [
      { k: "94%+", v: "Accuracy" },
      { k: "< 10ms", v: "Inference" },
      { k: "2", v: "Enterprise Clients" },
    ],
  },
  {
    num: "06",
    title: "DevPanel",
    category: "Infrastructure",
    year: "2024",
    desc: "An internal server-management platform providing live performance metrics, secure SSH tunneling, real-time log streaming, and intelligent alerting — maintaining over 847 days of continuous uptime.",
    tags: ["Node.js", "WebSockets", "Linux", "Nginx"],
    status: "Private",
    link: "#",
    schematic: "infra",
    // [CONFIRM] "847+ Days Uptime" unverifiable — owner to verify.
    confirmMetrics: true,
    metrics: [
      { k: "847+", v: "Days Uptime" },
      { k: "Live", v: "Log Streaming" },
      { k: "24/7", v: "Alerting" },
    ],
  },
  {
    num: "07",
    title: "Kira Decoration",
    category: "Brand & Portfolio",
    year: "2024",
    desc: "The brand and portfolio site for Kira Decoration — a Cairo-based interior design and event studio. A polished digital storefront that showcases delivered projects and connects clients directly across Instagram, WhatsApp, and more.",
    tags: ["Next.js", "Tailwind", "Framer Motion", "Vercel"],
    status: "Live",
    link: "https://infokira.megadevs.site",
    schematic: "portfolio",
    metrics: [
      { k: "77+", v: "Projects Delivered" },
      { k: "2024", v: "Established" },
      { k: "Multi", v: "Social Channels" },
    ],
  },
  {
    num: "08",
    title: "DevFolio",
    category: "Developer Tool",
    year: "2025",
    desc: "A developer portfolio generator that turns any GitHub account into a polished, shareable CV instantly. It detects skills from repo topics and language mix, aggregates real byte-count language analytics, ranks projects by recency-weighted activity, and scores repo health — no manual data entry required.",
    tags: ["Next.js", "GitHub API", "TypeScript", "Vercel"],
    status: "Live",
    link: "https://gitcv.megadevs.site/",
    schematic: "toolkit",
    metrics: [
      { k: "Auto", v: "Skill Detection" },
      { k: "1yr", v: "Contribution Graph" },
      { k: "PDF", v: "Exportable CV" },
    ],
  },
];

const stats = [
  { k: "04", v: "Flagship Projects" },
  { k: "2023", v: "Building Since" },
  { k: "100%", v: "Shipped to Production" },
  { k: "847+", v: "Days Max Uptime" },
];

// [CONFIRM] "04 Flagship Projects" conflicts with the 8 works below — owner to verify.
function categoryToFilter(category: string): FilterValue {
  if (
    category === "Web Application" ||
    category === "Brand & E-Commerce" ||
    category === "Brand & Portfolio"
  ) {
    return "web";
  }
  if (category === "AI System" || category === "Infrastructure") {
    return "systems-ai";
  }
  // [CONFIRM] "Developer Tools", "Android Platform" and "Developer Tool" grouped under
  // "Client-side"; owner to verify category → filter mapping.
  return "client-side";
}

export default function WorksPage() {
  const { t } = useLang();
  const reduce = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<FilterValue>("all");

  const options = [
    { value: "all", label: t("All") },
    { value: "web", label: t("Web") },
    { value: "systems-ai", label: t("Systems & AI") },
    { value: "client-side", label: t("Client-side") },
  ];

  const filtered = works.filter(
    (work) => filter === "all" || categoryToFilter(work.category) === filter
  );

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root || reduce) return;
      const targets = gsap.utils.toArray<HTMLElement>("[data-reveal]", root);
      if (targets.length === 0) return;
      gsap.set(targets, { y: 16, scale: 0.99, force3D: true });
      ScrollTrigger.batch(targets, {
        start: "top 92%",
        end: "max",
        once: true,
        interval: 0.06,
        batchMax: 2,
        onEnter: (batch) => {
          gsap.to(batch, {
            y: 0,
            scale: 1,
            duration: 0.44,
            ease: "power3.out",
            stagger: 0.05,
            force3D: true,
            overwrite: true,
            clearProps: "transform",
          });
        },
      });
    },
    { scope: rootRef, dependencies: [filter, reduce], revertOnUpdate: true }
  );

  return (
    <div ref={rootRef} className="surface-canvas min-h-[100dvh] flex flex-col">
      <main className="flex-1 mx-auto max-w-[1360px] w-full px-[clamp(16px,4vw,52px)]">
        <section className="py-12 sm:py-20 lg:py-28">
          <PageHeader
            kicker={t("Selected Work")}
            title={
              <>
                {t("Work we're")}<br />
                <span className="font-semibold italic rtl:not-italic">{t("proud of")}</span>
              </>
            }
            description={
              <p className="max-w-[62ch] font-sans text-base leading-relaxed text-ink-dim text-start">
                {t("A selection of projects spanning high-performance web applications, custom Android platforms, and production-grade AI systems — each engineered to a standard we stand behind.")}
              </p>
            }
            action={
              <DetentSwitch
                options={options}
                value={filter}
                onChange={(value) => setFilter(value as FilterValue)}
                ariaLabel={t("Filter works by category")}
              />
            }
          />

          <MachinedSeam
            bench="04"
            label={t("The Portfolio")}
            accentTick
            className="mt-16 sm:mt-20"
          />

          <div className="mt-12 sm:mt-16 border-y border-seam/60 py-8 sm:py-10">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 text-start">
              {stats.map((s) => (
                <div key={s.v} className="flex flex-col items-start gap-1.5">
                  <span className="text-kiln-m font-display font-bold text-ink tabular-nums">
                    <bdi dir="ltr">{t(s.k)}</bdi>
                  </span>
                  <span className="kiln-data text-xs text-ink-mute">{t(s.v)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-20 sm:mt-24 lg:mt-32 flex flex-col gap-10 lg:gap-16">
            {filtered.map((work, i) => (
              <div key={work.num} data-reveal className="overflow-hidden [contain:layout_style]">
                <WorkSpecimenPlate
                  work={work}
                  reversed={i % 2 === 1}
                  variant="full"
                />
              </div>
            ))}
          </div>

          <MachinedSeam accentTick className="mt-24 sm:mt-28 lg:mt-36 py-2" />

          <section
            className="mt-16 sm:mt-20 border-t border-seam/60 pt-16 sm:pt-20 text-start"
          >
            <h2 className="text-kiln-l font-display font-bold text-ink">
              {t("Have something")}<br />{t("worth building?")}
            </h2>
            <p className="mt-6 sm:mt-8 max-w-[48ch] font-sans text-base leading-relaxed text-ink-dim">
              {t("We partner with teams to design and ship software that performs in production.")}
            </p>
            <div className="mt-8 sm:mt-10">
              <KilnButton variant="primary" size="lg" href="/#contact" cursor="build">
                <span>{t("Start a project")}</span>
                <FiArrowRight aria-hidden="true" className="rtl:rotate-180" />
              </KilnButton>
            </div>
          </section>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
