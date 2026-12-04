// app/components/kiln/SiteFooter.tsx
"use client";

import Link from "next/link";
import { FiArrowUp, FiArrowUpRight } from "react-icons/fi";
import { useLang } from "@/app/lib/i18n";
import { CairoClock } from "./CairoClock";
import { KilnButton } from "./KilnButton";
import { KilnWordmark } from "./KilnWordmark";

export interface SiteFooterProps {
  className?: string;
}

const NAVIGATE_LINKS = [
  { label: "Services", href: "/#services", external: false },
  { label: "DevMega", href: "https://dev.megadevs.site", external: true },
  { label: "Works", href: "/works", external: false },
  { label: "Our Story", href: "/history", external: false },
  { label: "Contact", href: "/#contact", external: false },
] as const;

const STUDIO_YEAR = 2026;

export function SiteFooter({ className }: SiteFooterProps = {}) {
  const { t } = useLang();

  const handleTopOfBench = () => {
    if (typeof window === "undefined") return;
    const reduce = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <footer
      className={[
        "surface-anode border-t border-seam/70 pt-14 sm:pt-16",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,52px)]">
        {/* Top staggered 3-column grid */}
        <div className="grid grid-cols-1 gap-10 pb-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-12">
          {/* Column 1: Navigate */}
          <div className="flex flex-col items-start gap-3">
            <h2 className="mb-1 inline-flex items-center gap-2 font-sans text-sm font-semibold text-ink">
              <span aria-hidden="true" className="h-1.5 w-4 bg-volt" />
              <span>{t("Navigate")}</span>
            </h2>
            <ul className="flex flex-col items-start gap-0.5">
              {NAVIGATE_LINKS.map((item) => (
                <li key={item.href}>
                  {item.external ? (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-cursor="launch"
                      className="kiln-link min-h-[44px] font-sans text-[15px] font-medium text-ink-dim hover:text-ink focus-visible:outline-2 focus-visible:outline-volt-ink focus-visible:outline-offset-2"
                    >
                      <span>{t(item.label)}</span>
                      <FiArrowUpRight
                        aria-hidden="true"
                        className="size-3.5 text-ink-mute rtl:-scale-x-100"
                      />
                    </a>
                  ) : (
                    <Link
                      href={item.href}
                      className="kiln-link min-h-[44px] font-sans text-[15px] font-medium text-ink-dim hover:text-ink focus-visible:outline-2 focus-visible:outline-volt-ink focus-visible:outline-offset-2"
                    >
                      {t(item.label)}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Column 2: Connect */}
          <div className="flex flex-col items-start gap-3 lg:pt-6">
            <h2 className="mb-1 inline-flex items-center gap-2 font-sans text-sm font-semibold text-ink">
              <span aria-hidden="true" className="h-1.5 w-4 bg-seam-strong" />
              <span>{t("Connect")}</span>
            </h2>
            <ul className="flex flex-col items-start gap-0.5">
              <li>
                <a
                  href="mailto:megatrondevs@gmail.com"
                  data-cursor="copy"
                  className="kiln-link min-h-[44px] font-sans text-[15px] font-medium text-ink-dim hover:text-ink focus-visible:outline-2 focus-visible:outline-volt-ink focus-visible:outline-offset-2"
                >
                  {t("Email")}
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/AdhamBinAhmed"
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="launch"
                  className="kiln-link min-h-[44px] font-sans text-[15px] font-medium text-ink-dim hover:text-ink focus-visible:outline-2 focus-visible:outline-volt-ink focus-visible:outline-offset-2"
                >
                  <span>GitHub</span>
                  <FiArrowUpRight
                    aria-hidden="true"
                    className="size-3.5 text-ink-mute rtl:-scale-x-100"
                  />
                </a>
              </li>
              <li>
                <Link
                  href="/palestine"
                  className="kiln-link min-h-[44px] font-sans text-[15px] font-medium text-ink-dim hover:text-ink focus-visible:outline-2 focus-visible:outline-volt-ink focus-visible:outline-offset-2"
                >
                  {t("Palestine")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Studio */}
          <div className="flex flex-col items-start gap-4 lg:pt-12">
            <h2 className="inline-flex items-center gap-2 font-sans text-sm font-semibold text-ink">
              <span aria-hidden="true" className="h-1.5 w-4 bg-volt" />
              <span>{t("Studio")}</span>
            </h2>

            <div className="flex flex-col items-start gap-2.5">
              <span className="font-sans text-[15px] font-medium text-ink-dim">
                {t("Cairo · UTC+3")}
              </span>
              <CairoClock />
            </div>

            <KilnButton
              variant="outline"
              size="md"
              onClick={handleTopOfBench}
              className="mt-1 self-start"
            >
              <FiArrowUp aria-hidden="true" />
              <span>{t("Top of bench")}</span>
            </KilnButton>
          </div>
        </div>

        {/* Legal copyright bar */}
        <div className="flex flex-col gap-4 border-t border-seam/60 py-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-4">
            <KilnWordmark size="sm" />
            <span className="font-sans text-[13.5px] text-ink-dim text-start">
              © {STUDIO_YEAR} {t("MEGA Devs · Cairo, Egypt · All rights reserved")}
            </span>
          </div>
          <span className="font-sans text-[13px] text-ink-mute text-start">
            {t("Designed & built in-house — press / for commands")}
          </span>
        </div>
      </div>

      {/* Bottom monumental cropped colophon */}
      <div
        aria-hidden="true"
        dir="ltr"
        className="pointer-events-none select-none overflow-hidden border-t border-seam/40 pt-3"
      >
        <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,52px)]">
          <p className="translate-y-[0.15em] whitespace-nowrap font-display text-[clamp(2.5rem,13vw,11.5rem)] font-extrabold leading-[0.78] tracking-[-0.04em] text-transparent [-webkit-text-stroke:1.5px_var(--seam)]">
            MEGA{" "}
            <span className="font-light [-webkit-text-stroke:1px_var(--seam-strong)]">
              DEVS
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
