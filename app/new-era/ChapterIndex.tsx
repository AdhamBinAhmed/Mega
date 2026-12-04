"use client";

import { useEffect, useState } from "react";
import { useLang } from "../lib/i18n";
import { NEW_ERA } from "./content";

/**
 * Sticky chapter rail (wide desktop only). Tracks the section in view and
 * doubles as a reading-progress indicator for chapters 01–04.
 */
export default function ChapterIndex() {
  const { t } = useLang();
  const [active, setActive] = useState<string>(NEW_ERA.chapters[0].id);

  useEffect(() => {
    const sections = NEW_ERA.chapters
      .map((c) => document.getElementById(c.id))
      .filter((el): el is HTMLElement => !!el);
    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: 0 }
    );
    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const activeIndex = NEW_ERA.chapters.findIndex((c) => c.id === active);

  return (
    <nav
      aria-label={t("The chapters")}
      className="fixed top-1/2 start-4 z-40 hidden -translate-y-1/2 flex-col gap-3.5 min-[1440px]:flex"
    >
      {NEW_ERA.chapters.map((c, i) => {
        const on = c.id === active;
        return (
          <a
            key={c.id}
            href={`#${c.id}`}
            aria-current={on ? "true" : undefined}
            className={[
              "relative flex items-center gap-2.5 border-s ps-3 font-sans text-[12px] font-semibold transition-colors duration-200 motion-reduce:transition-none",
              i <= activeIndex ? "border-volt" : "border-seam",
              on ? "text-ink" : "text-ink-mute [@media(hover:hover)]:hover:text-ink-dim",
            ].join(" ")}
          >
            <span className="font-mono tabular-nums">{c.n}</span>
            <span className="max-w-[12ch]">{t(c.name)}</span>
          </a>
        );
      })}
    </nav>
  );
}
