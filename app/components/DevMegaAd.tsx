// app/components/DevMegaAd.tsx
"use client";

import { FiArrowUpRight } from "react-icons/fi";
import { registerTranslations, useLang } from "@/app/lib/i18n";
import { DataToken, KilnButton, SpecChip, StatusChip } from "./kiln";

registerTranslations("ar", {
  "Launch the toolkit": "افتح الأدوات",
});

const TOOLS = [
  "DevLens",
  "StackTrace",
  "DevProof",
  "RegexLab",
  "APIForge",
  "EnvVault",
  "Color Picker",
  "Base64 Codec",
] as const;

const HREF = "https://dev.megadevs.site";

export interface DevMegaFoundryCardProps {
  className?: string;
}

export function DevMegaFoundryCard({ className }: DevMegaFoundryCardProps = {}) {
  const { t } = useLang();

  return (
    <div
      data-cursor="launch"
      className={[
        "plate-raised chamfer-lg relative grid grid-cols-1 overflow-hidden lg:grid-cols-12",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/* Top-start 4px Volt calibration bar */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 start-0 h-1 w-32 bg-volt"
      />

      {/* Primary 7-col foundry copy + tool matrix */}
      <div className="flex flex-col items-start gap-5 p-6 pt-8 sm:p-8 sm:pt-9 lg:col-span-7 lg:p-10">
        <div className="flex flex-wrap items-center gap-2.5">
          <StatusChip status="live" label={t("Now Live")} />
          <SpecChip>{t("Free Forever")}</SpecChip>
        </div>

        <h2 className="text-kiln-l font-display font-bold text-ink text-start">
          {t("DevMega — ")}
          <span className="font-semibold text-volt-ink">
            {t("8 free tools")}
          </span>
          {t(" for developers")}
        </h2>

        <p className="max-w-[58ch] font-sans text-[15.5px] leading-relaxed text-ink-dim text-start">
          {t(
            "A privacy-first toolkit that stays in your browser: repo analysis, error debugging, a real regex IDE, API workspace, and more. Fast, local, and completely free."
          )}
        </p>

        <ul
          className="flex flex-wrap gap-2"
          aria-label={t("Tools")}
        >
          {TOOLS.map((name) => (
            <li key={name}>
              <SpecChip>{name}</SpecChip>
            </li>
          ))}
        </ul>

        <div className="pt-2">
          <KilnButton
            variant="primary"
            size="lg"
            href={HREF}
            target="_blank"
            rel="noopener noreferrer"
            cursor="launch"
          >
            <span>{t("Launch the toolkit")}</span>
            <FiArrowUpRight aria-hidden="true" className="rtl:-scale-x-100" />
          </KilnButton>
        </div>
      </div>

      {/* Trailing 5-col vertical spec rail */}
      <aside
        aria-label={t("DevMega developer tools")}
        className="flex flex-col justify-between gap-6 border-t border-seam/60 bg-recess/65 p-6 sm:p-8 lg:col-span-5 lg:border-t-0 lg:border-s lg:border-seam/60 lg:p-10"
      >
        <div className="flex items-center justify-between gap-3 border-b border-seam/60 pb-4">
          <DataToken>dev.megadevs.site</DataToken>
          <span
            aria-hidden="true"
            className="h-2 w-2 shrink-0 bg-volt"
          />
        </div>

        <dl className="flex flex-1 flex-col justify-center divide-y divide-seam/60">
          <div className="flex items-baseline justify-between gap-4 py-4 first:pt-0">
            <dt className="font-sans text-sm font-medium text-ink-dim text-start">
              {t("Tools")}
            </dt>
            <dd className="font-display text-3xl font-bold text-ink tabular-nums">
              8
            </dd>
          </div>

          <div className="flex flex-col gap-1 py-4 text-start">
            <dd className="font-display text-xl font-bold text-ink">
              {t("Client-side")}
            </dd>
            <dt className="font-sans text-sm font-medium text-ink-dim">
              {t("Private")}
            </dt>
          </div>

          <div className="flex flex-col gap-1 py-4 last:pb-0 text-start">
            <dd className="font-display text-xl font-bold text-ink">
              {t("No Account Required")}
            </dd>
            <dt className="font-sans text-sm font-medium text-ink-dim">
              {t("Free Forever")}
            </dt>
          </div>
        </dl>
      </aside>
    </div>
  );
}

export default function DevMegaAd() {
  const { t } = useLang();

  return (
    <section
      id="tools"
      aria-label={t("DevMega developer tools")}
      className="py-12 sm:py-16"
    >
      <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,52px)]">
        <DevMegaFoundryCard />
      </div>
    </section>
  );
}
