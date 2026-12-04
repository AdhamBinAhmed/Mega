"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { FiArrowRight, FiArrowUpRight } from "react-icons/fi";
import {
  ShieldCheckIcon,
  Widget5Icon,
  SmartphoneIcon,
  UsersGroupRoundedIcon,
  MagnifierIcon,
  BugIcon,
  UserCheckRoundedIcon,
  Code2Icon,
  ServerIcon,
  LockKeyholeIcon,
  PaletteIcon,
  TransferHorizontalIcon,
  CalculatorIcon,
  QrCodeIcon,
} from "@solar-icons/react/linear";
import { DataToken, KilnButton, MachinedSeam, SpecChip } from "../components/kiln";
import Reveal from "../components/Reveal";
import ChapterCard from "../components/new-era/ChapterCard";
import { useLang } from "../lib/i18n";
import { NEW_ERA, type Chapter, type ChapterId } from "./content";

const TOOL_ICONS: Record<string, React.ComponentType<{ size?: number | string }>> = {
  MagnifierIcon,
  BugIcon,
  UserCheckRoundedIcon,
  Code2Icon,
  ServerIcon,
  LockKeyholeIcon,
  PaletteIcon,
  TransferHorizontalIcon,
  CalculatorIcon,
  QrCodeIcon,
};

const CHAPTER_ICONS: Record<ChapterId, React.ComponentType<{ size?: number | string }>> = {
  cyber: ShieldCheckIcon,
  tools: Widget5Icon,
  megaos: SmartphoneIcon,
  team: UsersGroupRoundedIcon,
};

/* ── Shared Kiln building blocks ─────────────────────────────────────────── */

const CONTAINER = "mx-auto max-w-[1360px] px-[clamp(16px,4vw,52px)]";

/** A home-page style bench: seam divider on top, alternating canvas / plate. */
function Bench({
  id,
  tone = "canvas",
  bench,
  label,
  children,
}: {
  id: string;
  tone?: "canvas" | "plate";
  bench: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className={[
        "relative z-10 scroll-mt-24 border-t border-seam/60 py-20 text-ink sm:py-24 lg:py-28",
        tone === "plate" ? "bg-plate" : "bg-canvas",
      ].join(" ")}
    >
      <div className={CONTAINER}>
        <MachinedSeam bench={bench} label={label} accentTick />
        <div className="pt-8 sm:pt-10">{children}</div>
      </div>
    </section>
  );
}

/** Small Volt-tick kicker used above every heading on the home page. */
function Kicker({ children }: { children: ReactNode }) {
  return (
    <div className="inline-flex items-center gap-2.5 font-sans text-sm font-semibold text-ink-dim">
      <span aria-hidden="true" className="h-1.5 w-5 shrink-0 bg-volt-ink" />
      <span>{children}</span>
    </div>
  );
}

/** Splits a display name so the accent word is set in Volt. */
function Accented({ text, accent }: { text: string; accent?: string }) {
  const idx = accent ? text.indexOf(accent) : -1;
  if (idx < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <span className="text-volt-ink">{text.slice(idx, idx + accent!.length)}</span>
      {text.slice(idx + accent!.length)}
    </>
  );
}

function ChapterHeading({ chapter }: { chapter: Chapter }) {
  const { t } = useLang();
  return (
    <div className="flex flex-col items-start gap-5 text-start">
      <Kicker>{t(chapter.label)}</Kicker>
      <h2 className="text-kiln-xl font-display font-bold text-ink text-start">
        <Accented text={t(chapter.name)} accent={chapter.accent && t(chapter.accent)} />
      </h2>
      <p className="max-w-[58ch] font-sans text-[15.5px] leading-relaxed text-ink-dim">
        {t(chapter.summary)}
      </p>
    </div>
  );
}

/** External link button with the "opens in a new tab" announcement. */
function ExternalCta({ href, label }: { href: string; label: string }) {
  const { t } = useLang();
  return (
    <KilnButton
      variant="primary"
      size="lg"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      cursor="launch"
      aria-label={`${label} (${t("opens in a new tab")})`}
    >
      <span>{label}</span>
      <FiArrowUpRight aria-hidden="true" className="rtl:-scale-x-100" />
    </KilnButton>
  );
}

/* ── 1. Hero ─────────────────────────────────────────────────────────────── */
export function NeHero() {
  const { t } = useLang();
  const title = t(NEW_ERA.title);
  const accent = t(NEW_ERA.titleAccent);
  return (
    <header id="top" className="relative z-10 scroll-mt-24 bg-canvas pt-28 pb-16 text-ink sm:pt-36 sm:pb-20">
      <div className={CONTAINER}>
        <MachinedSeam bench="00" label={t(NEW_ERA.title)} accentTick />

        <div className="flex flex-col items-start gap-6 pt-10 text-start sm:pt-14">
          <div className="flex flex-wrap items-center gap-2.5">
            <SpecChip>{t(NEW_ERA.kicker)}</SpecChip>
            <span className="inline-flex items-center gap-2 font-sans text-[13px] font-semibold text-volt-ink">
              <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 bg-volt" />
              2026 — 2027
            </span>
          </div>

          <h1 className="text-kiln-xxl font-display font-bold text-ink text-start">
            <Accented text={title} accent={accent} />
            <span className="text-volt-ink">.</span>
          </h1>

          <p className="font-display text-2xl font-bold text-ink sm:text-3xl">
            {t(NEW_ERA.headline)}
          </p>
          <p className="max-w-[58ch] font-sans text-[15.5px] leading-relaxed text-ink-dim sm:text-base">
            {t(NEW_ERA.dek)}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <KilnButton variant="primary" size="lg" href="#chapters" cursor="inspect">
              <span>{t("Explore the chapters")}</span>
              <FiArrowRight aria-hidden="true" className="rtl:rotate-180" />
            </KilnButton>
            <KilnButton variant="outline" size="lg" href="/#contact" cursor="build">
              <span>{t("Start a Project")}</span>
            </KilnButton>
          </div>
        </div>

        {/* Engraved 2026 → 2027 rule */}
        <div aria-hidden="true" className="mt-14 flex items-center gap-4 sm:mt-16">
          <DataToken>2026</DataToken>
          <span className="h-px flex-1 bg-seam/70" />
          <span className="h-2 w-2 shrink-0 bg-volt" />
          <span className="h-px flex-1 bg-seam/70" />
          <DataToken>2027</DataToken>
        </div>
      </div>
    </header>
  );
}

/* ── 2. Chapter overview ─────────────────────────────────────────────────── */
export function NeChapters() {
  const { t } = useLang();
  return (
    <Bench id="chapters" tone="plate" bench="01" label={t("The chapters")}>
      <Reveal stagger={0.08} className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {NEW_ERA.chapters.map((c) => {
          const Icon = CHAPTER_ICONS[c.id];
          const wide = c.id === "cyber" || c.id === "megaos";
          return (
            <a
              key={c.id}
              href={`#${c.id}`}
              className={[
                "group block focus-visible:outline-2 focus-visible:outline-volt-ink focus-visible:outline-offset-[3px]",
                wide ? "lg:col-span-2" : "",
              ].join(" ")}
            >
              <ChapterCard chapter={c} icon={<Icon size={28} />} />
            </a>
          );
        })}
      </Reveal>
    </Bench>
  );
}

/* ── 3. MEGA Cyber ───────────────────────────────────────────────────────── */
function CyberScanPreview() {
  const ref = useRef<HTMLDivElement | null>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let inView = true;

    const sync = () => {
      setPaused(!inView || document.hidden);
    };

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              inView = entries[entries.length - 1]?.isIntersecting ?? true;
              sync();
            },
            { threshold: 0 }
          )
        : null;
    observer?.observe(el);
    document.addEventListener("visibilitychange", sync);
    sync();

    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-scan-paused={paused ? "true" : undefined}
      className="plate-recess chamfer-md overflow-hidden"
    >
      <div className="flex items-center gap-1.5 border-b border-seam/60 px-4 py-3">
        <span className="h-2 w-2 bg-seam-strong" />
        <span className="h-2 w-2 bg-seam-strong" />
        <span className="h-2 w-2 bg-seam-strong" />
        <span className="ms-auto">
          <DataToken>cyber.megadevs.site</DataToken>
        </span>
      </div>
      <div className="relative flex min-h-[220px] flex-col gap-3 overflow-hidden p-6">
        <span className="h-2.5 w-full bg-seam/70" />
        <span className="h-2.5 w-3/5 bg-seam/70" />
        <span className="h-2.5 w-full bg-seam/70" />
        <span className="h-2.5 w-3/5 bg-seam/70" />
        <span className="h-2.5 w-4/5 bg-seam/70" />
        <span className="ne-scan-line" />
      </div>
    </div>
  );
}

export function NeCyber() {
  const { t } = useLang();
  const c = NEW_ERA.chapters[0];
  return (
    <Bench id="cyber" bench={c.n} label={t(c.name)}>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
        <Reveal className="lg:col-span-6">
          <ChapterHeading chapter={c} />
          <div className="pt-8">
            <ExternalCta href={c.href!} label={t("Visit MEGA Cyber")} />
          </div>
        </Reveal>

        {/* Abstract scan over a wireframe browser — CSS only, no imagery. */}
        <Reveal className="lg:col-span-6">
          <CyberScanPreview />
        </Reveal>
      </div>
    </Bench>
  );
}

/* ── 4. MEGA Tools ───────────────────────────────────────────────────────── */
export function NeTools() {
  const { t } = useLang();
  const c = NEW_ERA.chapters[1];
  return (
    <Bench id="tools" tone="plate" bench={c.n} label={t(c.name)}>
      <Reveal className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-8">
          <ChapterHeading chapter={c} />
        </div>
        <div className="flex items-center gap-4 lg:col-span-4 lg:justify-end">
          <span className="font-display text-6xl font-bold leading-none text-volt-ink tabular-nums">
            10+
          </span>
          <span className="font-sans text-sm font-medium leading-snug text-ink-dim">
            {t("free developer tools")}
            <br />
            {t("one platform, just sign in")}
          </span>
        </div>
      </Reveal>

      <Reveal
        stagger={0.05}
        className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-3.5 lg:grid-cols-3 xl:grid-cols-5"
      >
        {NEW_ERA.tools.map((tool) => {
          const Icon = TOOL_ICONS[tool.icon] ?? Widget5Icon;
          return (
            <div
              key={tool.name}
              className="group plate-recess chamfer-sm flex flex-col gap-3 p-5 text-start transition-colors duration-200 motion-reduce:transition-none [@media(hover:hover)]:hover:bg-canvas"
            >
              <div className="flex items-start justify-between gap-2">
                <span aria-hidden="true" className="text-volt-ink leading-none">
                  <Icon size={22} />
                </span>
                <span
                  aria-hidden="true"
                  className="mt-1.5 h-1.5 w-3.5 shrink-0 bg-seam-strong transition-colors duration-200 motion-reduce:transition-none [@media(hover:hover)]:group-hover:bg-volt-ink"
                />
              </div>
              <span className="font-sans text-[15px] font-semibold text-ink">
                <bdi dir="ltr">{tool.name}</bdi>
              </span>
              <span className="font-sans text-[13px] leading-relaxed text-ink-dim">{t(tool.blurb)}</span>
            </div>
          );
        })}
      </Reveal>

      <Reveal className="pt-10">
        <ExternalCta href={c.href!} label={t("Open MEGA Tools")} />
      </Reveal>
    </Bench>
  );
}

/* ── 5. Redesign & MegaOS ────────────────────────────────────────────────── */
const subscribeNoop = () => () => {};
function getDaysLeft(): number {
  const ms = new Date(NEW_ERA.returnsAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / 86_400_000));
}
function getDaysLeftServer(): number | null {
  return null;
}

function Countdown() {
  const { t } = useLang();
  // null on the server and during hydration, so both renders agree.
  const days = useSyncExternalStore(subscribeNoop, getDaysLeft, getDaysLeftServer);
  if (days === null) return <span aria-hidden="true" className="inline-block h-11" />;
  if (days === 0) {
    return <span className="font-display text-xl font-bold text-volt-ink">{t("MegaOS is back")}</span>;
  }
  return (
    <span className="inline-flex items-baseline gap-2 font-sans text-sm font-medium text-ink-dim">
      <b className="font-display text-3xl font-bold text-volt-ink tabular-nums">{days.toLocaleString()}</b>
      {t("days until MegaOS returns")}
    </span>
  );
}

export function NeMegaOS() {
  const { t } = useLang();
  const c = NEW_ERA.chapters[2];
  return (
    <Bench id="megaos" bench={c.n} label={t(c.name)}>
      <Reveal>
        <ChapterHeading chapter={c} />
      </Reveal>

      <Reveal className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-3 sm:gap-0">
        {NEW_ERA.revival.map((step) => (
          <div
            key={step.when}
            className={[
              "relative flex flex-col gap-1.5 border-t-2 pt-5 text-start sm:pe-6",
              step.highlight ? "border-volt" : "border-seam/70",
            ].join(" ")}
          >
            <span
              aria-hidden="true"
              className={[
                "absolute -top-[5px] start-0 h-2 w-2",
                step.highlight ? "bg-volt" : "bg-seam-strong",
              ].join(" ")}
            />
            <DataToken>{t(step.when)}</DataToken>
            <span
              className={[
                "font-display text-xl font-bold",
                step.highlight ? "text-volt-ink" : "text-ink",
              ].join(" ")}
            >
              {t(step.what)}
            </span>
          </div>
        ))}
      </Reveal>

      <Reveal className="flex flex-wrap items-center gap-x-8 gap-y-5 pt-12">
        <Countdown />
        <ExternalCta href={c.href!} label={t("See the new MegaOS")} />
      </Reveal>
    </Bench>
  );
}

/* ── 6. Team restructuring ───────────────────────────────────────────────── */
export function NeTeam() {
  const { t } = useLang();
  const c = NEW_ERA.chapters[3];
  return (
    <Bench id="team" tone="plate" bench={c.n} label={t(c.label)}>
      <Reveal>
        <ChapterHeading chapter={c} />
      </Reveal>

      {/* Units only — no names or roles. */}
      <Reveal stagger={0.08} className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-3.5 lg:grid-cols-4">
        {NEW_ERA.units.map((u, i) => (
          <div key={u.name} className="plate-recess chamfer-sm flex flex-col gap-3 p-5 text-start">
            <DataToken>{String(i + 1).padStart(2, "0")}</DataToken>
            <span className="font-display text-xl font-bold text-ink">{t(u.name)}</span>
            <span className="font-sans text-[13px] font-semibold text-volt-ink">{t(u.note)}</span>
          </div>
        ))}
      </Reveal>
    </Bench>
  );
}

/* ── 7. Closing vision ───────────────────────────────────────────────────── */
export function NeVision() {
  const { t } = useLang();
  return (
    <section id="vision" className="relative z-10 scroll-mt-24 border-t border-seam/60 bg-canvas py-20 text-ink sm:py-24 lg:py-32">
      <div className={CONTAINER}>
        <Reveal className="flex flex-col items-center gap-8 text-center">
          <h2 className="text-kiln-xl font-display font-bold text-ink">
            <span className="block">{t("A New Era.")}</span>
            <span className="block">
              A New <span className="text-volt-ink">MEGA</span>.
            </span>
          </h2>

          <ul className="flex flex-wrap justify-center gap-2.5">
            {NEW_ERA.chapters
              .filter((c) => c.href)
              .map((c) => (
                <li key={c.id}>
                  <a
                    href={c.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${t(c.name)} (${t("opens in a new tab")})`}
                    className="chamfer-sm inline-flex min-h-[44px] items-center gap-2 border border-seam bg-recess px-4 font-sans text-sm font-semibold text-ink-dim transition-colors duration-200 motion-reduce:transition-none [@media(hover:hover)]:hover:text-volt-ink focus-visible:outline-2 focus-visible:outline-volt-ink focus-visible:outline-offset-2"
                  >
                    {t(c.name)}
                    <FiArrowUpRight aria-hidden="true" className="size-4 rtl:-scale-x-100" />
                  </a>
                </li>
              ))}
          </ul>

          <div className="flex flex-wrap justify-center gap-3">
            <KilnButton variant="primary" size="lg" href="/" cursor="launch">
              <span>{t("Back to MEGA Devs")}</span>
            </KilnButton>
            <KilnButton variant="outline" size="lg" href="/#contact" cursor="build">
              <span>{t("Start a Project")}</span>
            </KilnButton>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
