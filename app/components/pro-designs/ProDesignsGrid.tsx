"use client";

import { useEffect, useRef, useState } from "react";
import { FiArrowRight } from "react-icons/fi";
import { DataToken, KilnButton } from "@/app/components/kiln";
import { useLang } from "@/app/lib/i18n";
import { sanitizeConfig } from "@/app/lib/pro-designs/config";
import { DESIGNS, defaultsFor, type Config, type DesignDef } from "@/app/lib/pro-designs/schemas";
import { DesignRenderer, DesignSkeleton, STAGE_BACKGROUNDS } from "./DesignPreview";
import "./i18n";

/** Tile previews use each design's first (MEGA Devs) preset, sized down. */
function tileConfig(design: DesignDef): Config {
  const preset = design.presets[0];
  const config = sanitizeConfig(design, { ...defaultsFor(design), ...preset.values });
  if (design.slug === "reflective-card") return { ...config, width: 250, height: 390 };
  return config;
}

/**
 * Mounts the live component only while the tile is on screen (WebGL contexts
 * are freed when it scrolls away); otherwise shows a static poster.
 */
function LiveTile({ design }: { design: DesignDef }) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [config] = useState(() => tileConfig(design));

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      rootMargin: "120px 0px",
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="relative h-[460px] w-full overflow-hidden" style={STAGE_BACKGROUNDS.brand}>
      {inView ? (
        <div
          className={[
            "flex h-full w-full items-center justify-center",
            design.slug === "profile-card" ? "scale-[0.84]" : "",
          ].join(" ")}
        >
          <DesignRenderer design={design} config={config} />
        </div>
      ) : (
        <DesignSkeleton slug={design.slug} label={design.title} />
      )}
    </div>
  );
}

export default function ProDesignsGrid({ headingLevel = 3 }: { headingLevel?: 2 | 3 }) {
  const { t } = useLang();
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {DESIGNS.map((design, i) => (
        <li key={design.slug} className="plate-raised chamfer-md flex flex-col overflow-hidden">
          <LiveTile design={design} />
          <div className="flex flex-1 flex-col gap-3 border-t border-seam p-5">
            <div className="flex items-center justify-between gap-3">
              <DataToken>{String(i + 1).padStart(2, "0")}</DataToken>
              <span className="font-sans text-[12px] font-semibold text-ink-mute">{t(design.tagline)}</span>
            </div>
            <Heading className="font-display text-xl font-bold text-ink">{t(design.title)}</Heading>
            <p className="font-sans text-sm leading-relaxed text-ink-dim">{t(design.description)}</p>
            <div className="mt-auto pt-2">
              <KilnButton variant="outline" size="md" href={`/pro-designs/${design.slug}`}>
                <span>{t("Open the editor")}</span>
                <FiArrowRight aria-hidden="true" className="rtl:rotate-180" />
              </KilnButton>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ReactBitsCredit() {
  const { t } = useLang();
  return (
    <p className="font-sans text-xs leading-relaxed text-ink-mute">
      <a
        href="https://reactbits.dev"
        target="_blank"
        rel="noopener noreferrer"
        className="underline decoration-seam-strong underline-offset-4 hover:text-ink"
      >
        {t("Components from React Bits by David Haz (MIT + Commons Clause).")}
      </a>
    </p>
  );
}
