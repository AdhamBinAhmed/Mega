"use client";

import type { ReactNode } from "react";
import { DataToken, SpecChip } from "../kiln";
import { useLang } from "../../lib/i18n";
import type { Chapter } from "../../new-era/content";

/**
 * The chapter motif, shared by the intro (Scene 4) and the /new-era overview
 * so both experiences read as one story. Kiln plate styling.
 */
export default function ChapterCard({
  chapter,
  icon,
  as,
  className = "",
  compact = false,
}: {
  chapter: Chapter;
  icon?: ReactNode;
  /** Render as a link/section wrapper when the caller needs one. */
  as?: React.ElementType;
  className?: string;
  compact?: boolean;
}) {
  const { t } = useLang();
  const Tag = as ?? "div";
  // The distinctive word is set in Volt, as elsewhere on the site.
  const name = t(chapter.name);
  const accent = chapter.accent ? t(chapter.accent) : undefined;
  const idx = accent ? name.indexOf(accent) : -1;

  return (
    <Tag
      className={[
        "plate-recess chamfer-md relative flex h-full flex-col gap-4 overflow-hidden text-start transition-colors duration-200 motion-reduce:transition-none [@media(hover:hover)]:group-hover:bg-canvas",
        compact ? "p-4" : "min-h-[220px] p-5 sm:p-6",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/* Volt top rule that draws in on hover/focus, like the capability plates. */}
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[2px] bg-volt ltr:origin-left rtl:origin-right scale-x-0 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none [@media(hover:hover)]:group-hover:scale-x-100 group-focus-visible:scale-x-100"
      />

      <div className="flex items-center justify-between gap-3">
        <DataToken>{chapter.n}</DataToken>
        <span className="font-sans text-[13px] font-semibold text-ink-dim">{t(chapter.label)}</span>
      </div>

      {icon ? (
        <span aria-hidden="true" className="text-volt-ink leading-none">
          {icon}
        </span>
      ) : null}

      <span className={["font-display font-bold text-ink", compact ? "text-lg" : "text-2xl"].join(" ")}>
        {idx >= 0 ? (
          <>
            {name.slice(0, idx)}
            <span className="text-volt-ink">{name.slice(idx, idx + accent!.length)}</span>
            {name.slice(idx + accent!.length)}
          </>
        ) : (
          name
        )}
      </span>

      {!compact ? (
        <span className="font-sans text-[14px] leading-relaxed text-ink-dim">{t(chapter.summary)}</span>
      ) : null}

      {chapter.chip ? (
        <span className="mt-auto [--recess:var(--plate)]">
          <SpecChip>{t(chapter.chip)}</SpecChip>
        </span>
      ) : null}
    </Tag>
  );
}
