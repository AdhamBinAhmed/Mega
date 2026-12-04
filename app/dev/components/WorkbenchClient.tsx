// app/dev/components/WorkbenchClient.tsx
"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { FiArrowRight, FiCheck, FiSliders } from "react-icons/fi";
import { registerTranslations, useLang } from "@/app/lib/i18n";
import {
  CairoClock,
  DataToken,
  DetentSwitch,
  KilnAccordion,
  KilnButton,
  KilnDropzone,
  KilnInput,
  KilnSelect,
  KilnTextarea,
  KilnToast,
  KilnToggle,
  KilnWordmark,
  MachinedSeam,
  PageHeader,
  SiteFooter,
  SpecChip,
  StatusChip,
  StudioTelemetryPlate,
  WorkSpecimenPlate,
  type KilnButtonVariant,
  type KilnStatus,
  type WorkItem,
} from "@/app/components/kiln";
import { DevMegaFoundryCard } from "@/app/components/DevMegaAd";

registerTranslations("ar", {
  "Hardware Kiln Workbench": "منصّة معاينة مكونات Hardware Kiln",
  "Component matrix across Anode, Porcelain, Titanium, and Volt substrates in EN/AR.":
    "مصفوفة المكونات عبر أسطح Anode وPorcelain وTitanium وVolt بالعربية والإنجليزية.",
  "Anode (Dark)": "داكن (Anode)",
  "Porcelain (Light)": "فاتح (Porcelain)",
  "Theme": "المظهر",
  "Language": "اللغة",
  "Canvas": "Canvas",
  "Plate": "Plate",
  "Anode": "Anode",
  "Volt": "Volt",
  "Surfaces & Geometry": "الأسطح والهندسة",
  "Buttons & Detent Switches": "الأزرار ومبدّلات المواضع",
  "Chips & Data Tokens": "الشارات والرموز البيانية",
  "Form Controls": "عناصر النماذج",
  "Accordions, Chrome & Telemetry": "القوائم والشعار والساعة",
  "Custom Studio Blocks": "المكونات المخصّصة الكبيرة",
  "Trigger Toast": "عرض الإشعار",
  "Saved to workbench state.": "تم الحفظ في حالة المنصّة.",
  "All states verified": "تم التحقّق من كل الحالات",
  "Rest": "عادي",
  "Loading": "تحميل",
  "Disabled": "معطّل",
  "Selected": "محدّد",
  "Interactive": "تفاعلي",
  "Project Handle": "معرّف المشروع",
  "Subdomain slug on megadevs.site": "النطاق الفرعي على megadevs.site",
  "Invalid slug format": "صيغة المعرّف غير صالحة",
  "Technical Brief": "الملخّص التقني",
  "Deployment Target": "بيئة النشر",
  "Enable Hardware Telemetry": "تفعيل قياسات الاستوديو",
  "Isolated client-side time and status indicators":
    "مؤشرات حالة وتوقيت معزولة على المتصفح",
  "Locked Setting": "إعداد مقفل",
  "Dropzone Idle": "منطقة الرفع (جاهز)",
  "Dropzone Dragging": "منطقة الرفع (سحب نشط)",
  "Dropzone Preview": "منطقة الرفع (معاينة)",
  "PNG, JPG or SVG up to 4 MB": "PNG أو JPG أو SVG بحد أقصى 4 ميجابايت",
});

const THEME_CHANGE_EVENT = "kiln-workbench-theme-change";

function subscribeTheme(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const observer = new MutationObserver(() => callback());
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  window.addEventListener(THEME_CHANGE_EVENT, callback);
  return () => {
    observer.disconnect();
    window.removeEventListener(THEME_CHANGE_EVENT, callback);
  };
}

function getThemeSnapshot(): "dark" | "light" {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.getAttribute("data-theme") === "light"
    ? "light"
    : "dark";
}

function getThemeServerSnapshot(): "dark" | "light" {
  return "dark";
}

const SURFACES = [
  { id: "canvas", label: "Canvas", cls: "surface-canvas" },
  { id: "plate", label: "Plate", cls: "plate" },
  { id: "anode", label: "Anode", cls: "surface-anode" },
  { id: "volt", label: "Volt", cls: "surface-volt" },
] as const;

const BUTTON_VARIANTS: readonly KilnButtonVariant[] = [
  "primary",
  "outline",
  "recess",
  "ghost",
  "link",
  "danger",
];

const STATUS_KINDS: readonly KilnStatus[] = [
  "live",
  "private",
  "draft",
  "paused",
];

const SAMPLE_PREVIEW_URI =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%2312141a'/%3E%3Cpolygon points='12,18 22,12 32,30 42,12 52,18 52,50 42,50 42,28 32,44 22,28 22,50 12,50' fill='%23e8eaee'/%3E%3Crect x='28' y='50' width='8' height='6' fill='%23b8f200'/%3E%3C/svg%3E";

const SAMPLE_WORKS: readonly WorkItem[] = [
  {
    num: "01",
    title: "DevMega",
    category: "Developer Tools",
    year: "2026",
    desc: "A curated suite of eight privacy-first developer utilities — live GitHub analysis, error debugging, a real regex IDE, API workspace, secret scanning, and more. Client-side, blazing fast, and free forever.",
    tags: ["Next.js", "TypeScript", "Client-side"],
    status: "Live",
    link: "https://dev.megadevs.site",
    schematic: "toolkit",
    metrics: [
      { k: "8", v: "Free Tools" },
      { k: "Client-side", v: "Private" },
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
    metrics: [
      { k: "2", v: "OEM Families" },
      { k: "AOSP", v: "Built From Source" },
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
    num: "05",
    title: "SentinelAI",
    category: "AI System",
    year: "2024",
    desc: "A machine learning threat-detection system trained on live network traffic, delivering sub-10ms inference at over 94% accuracy. Currently operating in production for two enterprise clients.",
    tags: ["Python", "PyTorch", "FastAPI", "Docker"],
    status: "Private",
    link: "#",
    schematic: "ai",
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
    confirmMetrics: true,
    metrics: [
      { k: "847+", v: "Days Uptime" },
      { k: "Live", v: "Log Streaming" },
      { k: "24/7", v: "Alerting" },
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
    schematic: "portfolio",
    metrics: [
      { k: "Auto", v: "Skill Detection" },
      { k: "1yr", v: "Contribution Graph" },
      { k: "PDF", v: "Exportable CV" },
    ],
  },
];

export function WorkbenchClient() {
  const { lang, setLang, t } = useLang();
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot
  );

  const [detentVal, setDetentVal] = useState("build");
  const [chipSelected, setChipSelected] = useState("Next.js");
  const [toggleOn, setToggleOn] = useState(true);
  const [toggleOff, setToggleOff] = useState(false);
  const [inputVal, setInputVal] = useState("adham");
  const [selectVal, setSelectVal] = useState("edge");
  const [dropFileName, setDropFileName] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const handleThemeChange = (next: string) => {
    const resolved = next === "light" ? "light" : "dark";
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", resolved);
    }
    try {
      window.localStorage.setItem("theme", resolved);
    } catch {}
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
    }
  };

  const handleTriggerToast = () => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMsg(t("Saved to workbench state."));
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
      toastTimerRef.current = null;
    }, 2400);
  };

  return (
    <div id="top" className="surface-canvas min-h-screen text-ink">
      {/* Sticky calibration bar */}
      <div className="surface-glass sticky top-0 z-50 border-b border-seam/70">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-[clamp(16px,4vw,52px)] py-3">
          <div className="flex flex-wrap items-center gap-3">
            <KilnWordmark size="md" />
            <DataToken>DEV / COMPONENTS</DataToken>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <DetentSwitch
              ariaLabel={t("Theme")}
              value={theme}
              onChange={handleThemeChange}
              options={[
                { value: "dark", label: t("Anode (Dark)") },
                { value: "light", label: t("Porcelain (Light)") },
              ]}
            />
            <DetentSwitch
              ariaLabel={t("Language")}
              value={lang}
              onChange={(v) => setLang(v === "ar" ? "ar" : "en")}
              options={[
                { value: "en", label: "EN · LTR" },
                { value: "ar", label: "AR · RTL" },
              ]}
            />
          </div>
        </div>
      </div>

      <main className="mx-auto flex max-w-[1360px] flex-col gap-16 px-[clamp(16px,4vw,52px)] pb-20 pt-6">
        {/* Header block */}
        <PageHeader
          breadcrumb={[
            { label: t("Home"), href: "/" },
            { label: "Dev", href: "/dev/components" },
            { label: "Components" },
          ]}
          kicker={t("All states verified")}
          title={t("Hardware Kiln Workbench")}
          description={t(
            "Component matrix across Anode, Porcelain, Titanium, and Volt substrates in EN/AR."
          )}
          action={
            <KilnButton
              variant="outline"
              size="md"
              onClick={handleTriggerToast}
            >
              <FiSliders aria-hidden="true" />
              <span>{t("Trigger Toast")}</span>
            </KilnButton>
          }
        />

        {/* 01 · Surfaces & Geometry */}
        <section className="flex flex-col gap-6">
          <MachinedSeam
            bench="01"
            label={t("Surfaces & Geometry")}
            accentTick
          />

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
            {SURFACES.map((surface) => (
              <div
                key={surface.id}
                className={[
                  surface.cls,
                  "chamfer-md flex flex-col gap-4 border border-seam/60 p-5",
                ].join(" ")}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-base font-bold text-ink">
                    {t(surface.label)}
                  </span>
                  <DataToken>.{surface.cls}</DataToken>
                </div>

                <div className="plate-recess chamfer-sm p-3 text-sm text-ink-dim">
                  .plate-recess · .chamfer-sm
                </div>

                <div className="plate-raised chamfer-lg p-3 text-sm text-ink">
                  .plate-raised · .chamfer-lg
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="engraved-numeral text-3xl">01</span>
                  <a href="#top" className="kiln-link text-sm font-semibold">
                    .kiln-link
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 02 · Buttons & Detent Switches across all 4 surfaces */}
        <section className="flex flex-col gap-6">
          <MachinedSeam
            bench="02"
            label={t("Buttons & Detent Switches")}
            accentTick
          />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {SURFACES.map((surface) => (
              <div
                key={surface.id}
                className={[
                  surface.cls,
                  "chamfer-md flex flex-col gap-5 border border-seam/60 p-6",
                ].join(" ")}
              >
                <div className="flex items-center justify-between gap-3 border-b border-seam/50 pb-3">
                  <h2 className="font-display text-lg font-bold text-ink">
                    {t(surface.label)}
                  </h2>
                  <DetentSwitch
                    ariaLabel={`${surface.label} detent`}
                    value={detentVal}
                    onChange={setDetentVal}
                    options={[
                      { value: "audit", label: t("Discover") },
                      { value: "build", label: t("Build") },
                      { value: "ship", label: t("Ship") },
                    ]}
                  />
                </div>

                {/* All 6 variants */}
                <div className="flex flex-wrap items-center gap-3">
                  {BUTTON_VARIANTS.map((variant) => (
                    <KilnButton key={variant} variant={variant} size="md">
                      <span>{variant}</span>
                      <FiArrowRight
                        aria-hidden="true"
                        className="rtl:rotate-180"
                      />
                    </KilnButton>
                  ))}
                </div>

                {/* Sizes & States */}
                <div className="flex flex-wrap items-center gap-3 border-t border-seam/40 pt-4">
                  <KilnButton variant="primary" size="sm">
                    sm
                  </KilnButton>
                  <KilnButton variant="primary" size="md">
                    md
                  </KilnButton>
                  <KilnButton variant="primary" size="lg">
                    lg
                  </KilnButton>
                  <KilnButton
                    variant="outline"
                    size="icon"
                    aria-label="Icon button"
                  >
                    <FiCheck aria-hidden="true" />
                  </KilnButton>
                  <KilnButton variant="primary" size="md" loading>
                    {t("Loading")}
                  </KilnButton>
                  <KilnButton variant="outline" size="md" disabled>
                    {t("Disabled")}
                  </KilnButton>
                  <KilnButton variant="recess" size="md" href="/works">
                    /works
                  </KilnButton>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 03 · Chips & Data Tokens */}
        <section className="flex flex-col gap-6">
          <MachinedSeam
            bench="03"
            label={t("Chips & Data Tokens")}
            accentTick
          />

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {SURFACES.map((surface) => (
              <div
                key={surface.id}
                className={[
                  surface.cls,
                  "chamfer-md flex flex-col gap-4 border border-seam/60 p-5",
                ].join(" ")}
              >
                <span className="font-display text-base font-bold text-ink">
                  {t(surface.label)}
                </span>

                <div className="flex flex-wrap gap-2">
                  {STATUS_KINDS.map((st) => (
                    <StatusChip key={st} status={st} />
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  <SpecChip>Static</SpecChip>
                  <SpecChip selected>{t("Selected")}</SpecChip>
                  {["Next.js", "TypeScript", "AOSP", "PyTorch"].map((tech) => (
                    <SpecChip
                      key={tech}
                      selected={chipSelected === tech}
                      onClick={() => setChipSelected(tech)}
                    >
                      {tech}
                    </SpecChip>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  <DataToken>adham.megadevs.site</DataToken>
                  <DataToken>UTC+3</DataToken>
                  <DataToken>v2.4.0</DataToken>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 04 · Form Controls */}
        <section className="flex flex-col gap-6">
          <MachinedSeam bench="04" label={t("Form Controls")} accentTick />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {[SURFACES[1], SURFACES[2], SURFACES[3]].map((surface) => (
              <div
                key={surface.id}
                className={[
                  surface.cls,
                  "chamfer-md flex flex-col gap-5 border border-seam/60 p-6",
                ].join(" ")}
              >
                <h2 className="font-display text-lg font-bold text-ink">
                  {t(surface.label)}
                </h2>

                <KilnInput
                  label={t("Project Handle")}
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value)}
                  hint={t("Subdomain slug on megadevs.site")}
                />

                <KilnInput
                  label={`${t("Project Handle")} (Error)`}
                  defaultValue="invalid slug!"
                  error={t("Invalid slug format")}
                />

                <KilnInput
                  label={`${t("Project Handle")} (${t("Disabled")})`}
                  defaultValue="locked-node"
                  disabled
                />

                <KilnSelect
                  label={t("Deployment Target")}
                  value={selectVal}
                  onChange={(e) => setSelectVal(e.target.value)}
                >
                  <option value="edge">Vercel Edge</option>
                  <option value="node">Node.js Cluster</option>
                  <option value="aosp">AOSP Target</option>
                </KilnSelect>

                <KilnTextarea
                  label={t("Technical Brief")}
                  placeholder="Scope, constraints, target launch..."
                />

                <KilnToggle
                  checked={toggleOn}
                  onChange={setToggleOn}
                  label={t("Enable Hardware Telemetry")}
                  description={t(
                    "Isolated client-side time and status indicators"
                  )}
                />

                <KilnToggle
                  checked={toggleOff}
                  onChange={setToggleOff}
                  label={t("Locked Setting")}
                  disabled
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <div className="plate chamfer-md p-5">
              <KilnDropzone
                label={t("Dropzone Idle")}
                hint={
                  dropFileName
                    ? dropFileName
                    : t("PNG, JPG or SVG up to 4 MB")
                }
                accept="image/*"
                maxMb={4}
                onFile={(file) => setDropFileName(file.name)}
              />
            </div>

            <div className="plate chamfer-md p-5">
              <KilnDropzone
                label={t("Dropzone Dragging")}
                hint={t("PNG, JPG or SVG up to 4 MB")}
                dragging
                maxMb={4}
                onFile={(file) => setDropFileName(file.name)}
              />
            </div>

            <div className="plate chamfer-md p-5">
              <KilnDropzone
                label={t("Dropzone Preview")}
                hint={t("PNG, JPG or SVG up to 4 MB")}
                previewUrl={SAMPLE_PREVIEW_URI}
                maxMb={4}
                onFile={(file) => setDropFileName(file.name)}
              />
            </div>
          </div>
        </section>

        {/* 05 · Accordions, Wordmark, Seam & Clock */}
        <section className="flex flex-col gap-6">
          <MachinedSeam
            bench="05"
            label={t("Accordions, Chrome & Telemetry")}
            accentTick
          />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="plate chamfer-md p-6 lg:col-span-6">
              <KilnAccordion
                defaultOpenId="q1"
                items={[
                  {
                    id: "q1",
                    title: t("How fast can you start a new project?"),
                    content: t(
                      "Most engagements kick off within 48 hours of a signed scope — we keep our roster small on purpose so there's no queue."
                    ),
                  },
                  {
                    id: "q2",
                    title: t("Do you work with existing codebases?"),
                    content: t(
                      "Yes. We regularly inherit legacy stacks, audit them first, then plan incremental refactors instead of risky rewrites."
                    ),
                  },
                  {
                    id: "q3",
                    title: t(
                      "Can you handle both the app and the infrastructure?"
                    ),
                    content: t(
                      "Yes — frontend, backend, deployment, CI/CD, and monitoring. One team, one point of contact."
                    ),
                  },
                ]}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-6">
              {SURFACES.map((surface) => (
                <div
                  key={surface.id}
                  className={[
                    surface.cls,
                    "chamfer-md flex flex-col justify-between gap-4 border border-seam/60 p-5",
                  ].join(" ")}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <KilnWordmark size="md" />
                    <CairoClock />
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <KilnWordmark size="sm" showSub={false} />
                    <KilnWordmark size="lg" />
                  </div>
                  <MachinedSeam bench="00" label={t(surface.label)} accentTick />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 06 · Big Custom Studio Blocks */}
        <section className="flex flex-col gap-8">
          <MachinedSeam
            bench="06"
            label={t("Custom Studio Blocks")}
            accentTick
          />

          {/* StudioTelemetryPlate across Canvas, Anode, Volt */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="surface-canvas chamfer-md border border-seam/60 p-5">
              <StudioTelemetryPlate />
            </div>
            <div className="surface-anode chamfer-md border border-seam/60 p-5">
              <StudioTelemetryPlate />
            </div>
            <div className="surface-volt chamfer-md border border-seam/60 p-5">
              <StudioTelemetryPlate />
            </div>
          </div>

          {/* DevMegaFoundryCard */}
          <DevMegaFoundryCard />

          {/* WorkSpecimenPlate (full + reversed + all 6 schematics) */}
          <div className="flex flex-col gap-8">
            {SAMPLE_WORKS.map((work, index) => (
              <WorkSpecimenPlate
                key={work.num}
                work={work}
                reversed={index % 2 === 1}
                variant="full"
              />
            ))}
          </div>

          {/* WorkSpecimenPlate compact rows */}
          <div className="flex flex-col gap-3">
            {SAMPLE_WORKS.slice(0, 3).map((work) => (
              <WorkSpecimenPlate
                key={`compact-${work.num}`}
                work={work}
                variant="compact"
              />
            ))}
          </div>
        </section>
      </main>

      <KilnToast message={toastMsg} />
      <SiteFooter />
    </div>
  );
}
