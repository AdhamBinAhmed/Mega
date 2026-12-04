// app/components/home/NewEraSpotlight.tsx
"use client";

import Link from "next/link";
import { FiArrowRight } from "react-icons/fi";
import { registerTranslations, useLang } from "@/app/lib/i18n";
import { NEW_ERA } from "@/app/new-era/content";
import { DataToken, KilnButton, SpecChip } from "@/app/components/kiln";

registerTranslations("ar", {
  "New Era": "عهد جديد",
  "Explore the New Era": "استكشف العهد الجديد",
});

/**
 * Homepage spotlight for the New Era announcement (replaces the DevMega
 * foundry card). Copy comes only from `new-era/content.ts`.
 */
export default function NewEraSpotlight() {
  const { t } = useLang();

  return (
    <section
      id="new-era"
      aria-labelledby="new-era-spotlight-heading"
      className="scroll-mt-24 py-12 sm:py-16"
    >
      <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,52px)]">
        <div className="plate-raised chamfer-lg relative grid grid-cols-1 overflow-hidden lg:grid-cols-12">
          {/* Top-start 4px Volt calibration bar */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 start-0 h-1 w-32 bg-volt"
          />

          {/* Primary 7-col announcement copy */}
          <div className="flex flex-col items-start gap-5 p-6 pt-8 sm:p-8 sm:pt-9 lg:col-span-7 lg:p-10">
            <div className="flex flex-wrap items-center gap-2.5">
              <SpecChip>{t(NEW_ERA.kicker)}</SpecChip>
              {NEW_ERA.showNavBadge ? (
                <span className="inline-flex items-center gap-2 font-sans text-[13px] font-semibold text-volt-ink">
                  <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 bg-volt" />
                  {t(NEW_ERA.title)}
                </span>
              ) : null}
            </div>

            <h2
              id="new-era-spotlight-heading"
              className="text-kiln-l font-display font-bold text-ink text-start"
            >
              {t(NEW_ERA.headline)}
            </h2>

            <p className="max-w-[58ch] font-sans text-[15.5px] leading-relaxed text-ink-dim text-start">
              {t(NEW_ERA.dek)}
            </p>

            <div className="pt-2">
              <KilnButton variant="primary" size="lg" href="/new-era" cursor="launch">
                <span>{t("Explore the New Era")}</span>
                <FiArrowRight aria-hidden="true" className="rtl:rotate-180" />
              </KilnButton>
            </div>
          </div>

          {/* Trailing 5-col chapter rail */}
          <nav
            aria-label={t("The chapters")}
            className="flex flex-col gap-4 border-t border-seam/60 bg-recess/65 p-6 sm:p-8 lg:col-span-5 lg:border-t-0 lg:border-s lg:border-seam/60 lg:p-10"
          >
            <div className="flex items-center justify-between gap-3 border-b border-seam/60 pb-4">
              <DataToken>/new-era</DataToken>
              <span aria-hidden="true" className="h-2 w-2 shrink-0 bg-volt" />
            </div>

            <ol className="flex flex-1 flex-col justify-center divide-y divide-seam/60">
              {NEW_ERA.chapters.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/new-era#${c.id}`}
                    className="group flex items-center gap-4 py-3.5 text-start focus-visible:outline-2 focus-visible:outline-volt-ink focus-visible:outline-offset-2"
                  >
                    <DataToken>{c.n}</DataToken>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="font-display text-lg font-bold text-ink transition-colors duration-200 motion-reduce:transition-none [@media(hover:hover)]:group-hover:text-volt-ink">
                        {t(c.name)}
                      </span>
                      <span className="font-sans text-[13px] font-medium text-ink-dim">
                        {t(c.label)}
                      </span>
                    </span>
                    <FiArrowRight
                      aria-hidden="true"
                      className="size-4 shrink-0 text-ink-mute transition-colors duration-200 motion-reduce:transition-none rtl:rotate-180 [@media(hover:hover)]:group-hover:text-volt-ink"
                    />
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </div>
    </section>
  );
}
