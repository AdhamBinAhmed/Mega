// app/components/kiln/WorkSpecimenPlate.tsx
"use client";

import { FiArrowUpRight, FiLock } from "react-icons/fi";
import { registerTranslations, useLang } from "@/app/lib/i18n";
import { safeUrl } from "@/app/lib/sanitizeUrl";
import { DataToken } from "./DataToken";
import { KilnButton } from "./KilnButton";
import { SpecChip } from "./SpecChip";
import { StatusChip } from "./StatusChip";

registerTranslations("ar", {
  "Developer Tool": "أداة مطوّرين",
});

export type WorkSchematicKind =
  | "toolkit"
  | "mobile"
  | "storefront"
  | "ai"
  | "infra"
  | "portfolio";

export interface WorkMetric {
  k: string;
  v: string;
}

export interface WorkItem {
  num: string;
  title: string;
  category: string;
  year: string;
  desc: string;
  tags: string[];
  status: "Live" | "Private";
  link: string;
  schematic: WorkSchematicKind;
  metrics?: WorkMetric[];
  confirmMetrics?: boolean;
}

export interface WorkSpecimenPlateProps {
  work: WorkItem;
  reversed?: boolean;
  variant?: "full" | "compact";
  className?: string;
}

function formatSpecimenHost(work: WorkItem): string {
  if (work.status === "Live" && work.link && work.link !== "#") {
    return work.link.replace(/^https?:\/\//, "").replace(/\/$/, "");
  }
  return `${work.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.internal`;
}

function HardwareSchematic({ kind }: { kind: WorkSchematicKind }) {
  switch (kind) {
    case "toolkit":
      return (
        <svg
          viewBox="0 0 360 210"
          className="h-auto w-full"
          fill="none"
          aria-hidden="true"
        >
          {/* Central client-side execution bus */}
          <rect
            x="22"
            y="18"
            width="316"
            height="174"
            stroke="var(--seam)"
            strokeWidth="1"
          />
          <line
            x1="22"
            y1="105"
            x2="338"
            y2="105"
            stroke="var(--seam-strong)"
            strokeWidth="1.25"
          />
          {/* 4x2 modular utility nodes */}
          {[0, 1, 2, 3].map((col) => {
            const x = 38 + col * 74;
            const active = col === 0 || col === 2;
            return (
              <g key={col}>
                <polygon
                  points={`${x + 6},34 ${x + 64},34 ${x + 64},78 ${x + 58},84 ${x},84 ${x},40`}
                  fill="var(--plate)"
                  stroke={active ? "var(--volt-ink)" : "var(--seam-strong)"}
                  strokeWidth="1.25"
                />
                <rect
                  x={x + 8}
                  y="44"
                  width="18"
                  height="4"
                  fill={active ? "var(--volt)" : "var(--seam-strong)"}
                />
                <rect
                  x={x + 8}
                  y="54"
                  width="42"
                  height="3"
                  fill="var(--seam)"
                />
                <rect
                  x={x + 8}
                  y="62"
                  width="30"
                  height="3"
                  fill="var(--seam)"
                />
                <line
                  x1={x + 32}
                  y1="84"
                  x2={x + 32}
                  y2="105"
                  stroke="var(--seam-strong)"
                  strokeWidth="1.25"
                />

                <polygon
                  points={`${x + 6},126 ${x + 64},126 ${x + 64},170 ${x + 58},176 ${x},176 ${x},132`}
                  fill="var(--plate)"
                  stroke="var(--seam-strong)"
                  strokeWidth="1.25"
                />
                <rect
                  x={x + 8}
                  y="136"
                  width="22"
                  height="4"
                  fill={col === 1 ? "var(--volt)" : "var(--seam-strong)"}
                />
                <rect
                  x={x + 8}
                  y="146"
                  width="40"
                  height="3"
                  fill="var(--seam)"
                />
                <rect
                  x={x + 8}
                  y="154"
                  width="26"
                  height="3"
                  fill="var(--seam)"
                />
                <line
                  x1={x + 32}
                  y1="105"
                  x2={x + 32}
                  y2="126"
                  stroke="var(--seam-strong)"
                  strokeWidth="1.25"
                />
                <rect
                  x={x + 29}
                  y="102"
                  width="6"
                  height="6"
                  fill={active ? "var(--volt)" : "var(--plate)"}
                  stroke="var(--seam-strong)"
                  strokeWidth="1"
                />
              </g>
            );
          })}
        </svg>
      );

    case "mobile":
      return (
        <svg
          viewBox="0 0 360 210"
          className="h-auto w-full"
          fill="none"
          aria-hidden="true"
        >
          {/* Chamfered AOSP handset chassis */}
          <polygon
            points="48,18 144,18 154,28 154,192 48,192 38,182 38,28"
            fill="var(--plate)"
            stroke="var(--seam-strong)"
            strokeWidth="1.5"
          />
          <rect
            x="52"
            y="34"
            width="88"
            height="136"
            fill="var(--canvas)"
            stroke="var(--seam)"
            strokeWidth="1"
          />
          {/* Top sensor notch + calibration bar */}
          <rect x="78" y="24" width="36" height="4" fill="var(--seam-strong)" />
          <rect x="62" y="46" width="68" height="18" fill="var(--recess)" />
          <rect x="68" y="53" width="24" height="4" fill="var(--volt)" />
          {/* Module tiles */}
          {[0, 1, 2].map((row) => (
            <g key={row}>
              <rect
                x="62"
                y={74 + row * 28}
                width="30"
                height="20"
                fill="var(--plate)"
                stroke="var(--seam)"
                strokeWidth="1"
              />
              <rect
                x="100"
                y={74 + row * 28}
                width="30"
                height="20"
                fill="var(--plate)"
                stroke={row === 0 ? "var(--volt-ink)" : "var(--seam)"}
                strokeWidth="1"
              />
            </g>
          ))}
          {/* Kernel / HAL / System image stack */}
          {[
            { y: 32, w: 138, accent: true },
            { y: 84, w: 138, accent: false },
            { y: 136, w: 138, accent: false },
          ].map((layer, idx) => (
            <g key={idx}>
              <line
                x1="154"
                y1={layer.y + 20}
                x2="184"
                y2={layer.y + 20}
                stroke="var(--seam-strong)"
                strokeWidth="1.25"
              />
              <polygon
                points={`192,${layer.y} ${184 + layer.w},${layer.y} ${184 + layer.w},${layer.y + 34} ${176 + layer.w},${layer.y + 42} 184,${layer.y + 42} 184,${layer.y + 8}`}
                fill="var(--plate)"
                stroke={layer.accent ? "var(--volt-ink)" : "var(--seam-strong)"}
                strokeWidth="1.25"
              />
              <rect
                x="196"
                y={layer.y + 12}
                width="32"
                height="5"
                fill={layer.accent ? "var(--volt)" : "var(--seam-strong)"}
              />
              <rect
                x="196"
                y={layer.y + 23}
                width="92"
                height="4"
                fill="var(--seam)"
              />
              <rect
                x="300"
                y={layer.y + 12}
                width="10"
                height="16"
                fill="var(--recess)"
                stroke="var(--seam)"
                strokeWidth="1"
              />
            </g>
          ))}
        </svg>
      );

    case "storefront":
      return (
        <svg
          viewBox="0 0 360 210"
          className="h-auto w-full"
          fill="none"
          aria-hidden="true"
        >
          {/* Outer frame */}
          <polygon
            points="32,20 336,20 336,182 326,192 22,192 22,30"
            fill="var(--plate)"
            stroke="var(--seam-strong)"
            strokeWidth="1.25"
          />
          {/* Route header bar */}
          <line
            x1="22"
            y1="48"
            x2="336"
            y2="48"
            stroke="var(--seam)"
            strokeWidth="1"
          />
          <rect x="38" y="31" width="44" height="6" fill="var(--ink-dim)" />
          <rect x="130" y="31" width="90" height="6" fill="var(--recess)" />
          <rect x="292" y="29" width="28" height="10" fill="var(--volt)" />
          {/* 3-column storefront catalog plates */}
          {[0, 1, 2].map((col) => {
            const x = 38 + col * 96;
            const featured = col === 1;
            return (
              <g key={col}>
                <polygon
                  points={`${x + 6},64 ${x + 86},64 ${x + 86},146 ${x + 80},152 ${x},152 ${x},70`}
                  fill="var(--canvas)"
                  stroke={featured ? "var(--volt-ink)" : "var(--seam)"}
                  strokeWidth="1.25"
                />
                <rect
                  x={x + 8}
                  y="74"
                  width="70"
                  height="42"
                  fill="var(--recess)"
                />
                <rect
                  x={x + 8}
                  y="124"
                  width="48"
                  height="5"
                  fill="var(--ink-dim)"
                />
                <rect
                  x={x + 8}
                  y="135"
                  width="30"
                  height="4"
                  fill={featured ? "var(--volt-ink)" : "var(--seam-strong)"}
                />
              </g>
            );
          })}
          {/* Inventory & checkout pipeline rail */}
          <line
            x1="38"
            y1="170"
            x2="320"
            y2="170"
            stroke="var(--seam-strong)"
            strokeWidth="1.25"
          />
          {[80, 180, 280].map((cx, i) => (
            <rect
              key={cx}
              x={cx - 6}
              y="164"
              width="12"
              height="12"
              fill={i === 2 ? "var(--volt)" : "var(--plate)"}
              stroke="var(--seam-strong)"
              strokeWidth="1.25"
            />
          ))}
        </svg>
      );

    case "ai":
      return (
        <svg
          viewBox="0 0 360 210"
          className="h-auto w-full"
          fill="none"
          aria-hidden="true"
        >
          {/* Orthogonal trace mesh */}
          {[48, 105, 162].map((y1) =>
            [68, 142].map((y2) => (
              <line
                key={`${y1}-${y2}`}
                x1="70"
                y1={y1}
                x2="150"
                y2={y2}
                stroke="var(--seam)"
                strokeWidth="1"
              />
            ))
          )}
          {[68, 142].map((y2) =>
            [56, 105, 154].map((y3) => (
              <line
                key={`${y2}-${y3}`}
                x1="176"
                y1={y2}
                x2="246"
                y2={y3}
                stroke="var(--seam-strong)"
                strokeWidth="1"
              />
            ))
          )}
          {[56, 105, 154].map((y3) => (
            <line
              key={y3}
              x1="272"
              y1={y3}
              x2="306"
              y2="105"
              stroke="var(--volt-ink)"
              strokeWidth="1.25"
            />
          ))}
          {/* Input telemetry nodes */}
          {[48, 105, 162].map((cy) => (
            <rect
              key={cy}
              x="44"
              y={cy - 12}
              width="24"
              height="24"
              fill="var(--plate)"
              stroke="var(--seam-strong)"
              strokeWidth="1.25"
            />
          ))}
          {/* Feature layer */}
          {[68, 142].map((cy) => (
            <polygon
              key={cy}
              points={`154,${cy - 15} 178,${cy - 15} 178,${cy + 9} 172,${cy + 15} 148,${cy + 15} 148,${cy - 9}`}
              fill="var(--plate)"
              stroke="var(--seam-strong)"
              strokeWidth="1.5"
            />
          ))}
          {/* Inference classifier layer */}
          {[56, 105, 154].map((cy, idx) => (
            <rect
              key={cy}
              x="246"
              y={cy - 11}
              width="24"
              height="22"
              fill={idx === 1 ? "var(--recess)" : "var(--plate)"}
              stroke={idx === 1 ? "var(--volt-ink)" : "var(--seam-strong)"}
              strokeWidth="1.25"
            />
          ))}
          {/* Output decision gate */}
          <polygon
            points="312,85 336,85 336,119 330,125 306,125 306,91"
            fill="var(--plate)"
            stroke="var(--volt-ink)"
            strokeWidth="1.5"
          />
          <rect x="315" y="99" width="12" height="12" fill="var(--volt)" />
        </svg>
      );

    case "infra":
      return (
        <svg
          viewBox="0 0 360 210"
          className="h-auto w-full"
          fill="none"
          aria-hidden="true"
        >
          {/* Rack chassis units */}
          {[26, 78, 130].map((y, idx) => (
            <g key={y}>
              <polygon
                points={`32,${y} 200,${y} 200,${y + 34} 192,${y + 42} 24,${y + 42} 24,${y + 8}`}
                fill="var(--plate)"
                stroke="var(--seam-strong)"
                strokeWidth="1.25"
              />
              <rect
                x="36"
                y={y + 13}
                width="10"
                height="16"
                fill={idx < 2 ? "var(--status-ok)" : "var(--volt)"}
              />
              <rect
                x="56"
                y={y + 14}
                width="74"
                height="4"
                fill="var(--ink-dim)"
              />
              <rect
                x="56"
                y={y + 24}
                width="48"
                height="4"
                fill="var(--seam)"
              />
              <line
                x1="200"
                y1={y + 21}
                x2="246"
                y2="105"
                stroke="var(--seam-strong)"
                strokeWidth="1.25"
              />
            </g>
          ))}
          {/* Telemetry bus & stream conduit */}
          <polygon
            points="254,54 334,54 334,148 326,156 246,156 246,62"
            fill="var(--plate)"
            stroke="var(--volt-ink)"
            strokeWidth="1.5"
          />
          <polyline
            points="258,126 274,108 288,116 304,84 322,94"
            stroke="var(--volt-ink)"
            strokeWidth="2"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
          <rect x="258" y="68" width="28" height="4" fill="var(--volt)" />
          <rect x="258" y="138" width="60" height="4" fill="var(--seam)" />
        </svg>
      );

    case "portfolio":
      return (
        <svg
          viewBox="0 0 360 210"
          className="h-auto w-full"
          fill="none"
          aria-hidden="true"
        >
          {/* Editorial dossier sheet */}
          <polygon
            points="38,20 334,20 334,180 324,190 26,190 26,32"
            fill="var(--plate)"
            stroke="var(--seam-strong)"
            strokeWidth="1.25"
          />
          {/* Chamfered avatar / brand aperture */}
          <polygon
            points="52,40 106,40 106,94 98,102 44,102 44,48"
            fill="var(--recess)"
            stroke="var(--volt-ink)"
            strokeWidth="1.25"
          />
          <rect x="64" y="60" width="22" height="22" fill="var(--volt)" />
          {/* Display identity block */}
          <rect x="124" y="44" width="144" height="12" fill="var(--ink-dim)" />
          <rect x="124" y="66" width="186" height="6" fill="var(--seam-strong)" />
          <rect x="124" y="80" width="140" height="6" fill="var(--seam)" />
          {/* Link-node grid */}
          {[0, 1].map((row) =>
            [0, 1].map((col) => {
              const x = 44 + col * 140;
              const y = 118 + row * 30;
              return (
                <g key={`${row}-${col}`}>
                  <rect
                    x={x}
                    y={y}
                    width="128"
                    height="22"
                    fill="var(--canvas)"
                    stroke="var(--seam)"
                    strokeWidth="1"
                  />
                  <rect
                    x={x + 10}
                    y={y + 8}
                    width="64"
                    height="5"
                    fill="var(--ink-dim)"
                  />
                  <rect
                    x={x + 106}
                    y={y + 8}
                    width="12"
                    height="5"
                    fill={row === 0 && col === 0 ? "var(--volt)" : "var(--seam-strong)"}
                  />
                </g>
              );
            })
          )}
        </svg>
      );
  }
}

export function WorkSpecimenPlate({
  work,
  reversed = false,
  variant = "full",
  className,
}: WorkSpecimenPlateProps) {
  const { t } = useLang();
  const isLive = work.status === "Live";
  const resolvedLink =
    isLive && work.link && work.link !== "#" ? safeUrl(work.link) : "#";

  if (variant === "compact") {
    return (
      <article
        className={[
          "plate chamfer-sm flex flex-col gap-4 p-4 transition-colors duration-200 motion-reduce:transition-none sm:p-5 lg:flex-row lg:items-center lg:justify-between [@media(hover:hover)]:hover:bg-recess/70",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
          <div className="flex shrink-0 items-center gap-3">
            <span className="engraved-numeral text-[1.75rem] leading-none">
              {work.num}
            </span>
            <SpecChip>{t(work.category)}</SpecChip>
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <h3 className="truncate font-display text-lg font-bold text-ink text-start">
              {work.title}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {work.tags.map((tag) => {
                const label = t(tag);
                return (
                  <SpecChip key={tag}>
                    {label === tag ? <bdi dir="ltr">{tag}</bdi> : label}
                  </SpecChip>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 sm:justify-end">
          <DataToken>{work.year}</DataToken>
          <StatusChip
            status={isLive ? "live" : "private"}
            label={t(work.status)}
          />
          {isLive && resolvedLink !== "#" ? (
            <KilnButton
              variant="outline"
              size="icon"
              href={resolvedLink}
              target="_blank"
              rel="noopener noreferrer"
              cursor="launch"
              aria-label={`${t("Visit Project")}: ${work.title}`}
              className="h-11 w-11"
            >
              <FiArrowUpRight aria-hidden="true" className="rtl:-scale-x-100" />
            </KilnButton>
          ) : (
            <KilnButton
              variant="recess"
              size="icon"
              disabled
              aria-label={`${t("Confidential")}: ${work.title}`}
              className="h-11 w-11"
            >
              <FiLock aria-hidden="true" />
            </KilnButton>
          )}
        </div>
      </article>
    );
  }

  return (
    <article
      className={[
        "grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center lg:gap-0",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/* Visual half: Architectural Hardware Schematic */}
      <div
        className={[
          "plate-recess chamfer-md flex flex-col gap-4 p-5 sm:p-7",
          reversed
            ? "lg:col-span-7 lg:col-start-6 lg:row-start-1 lg:ps-12"
            : "lg:col-span-7 lg:col-start-1 lg:row-start-1 lg:pe-12",
        ].join(" ")}
      >
        <div className="flex items-center gap-2.5 border-b border-seam/60 pb-3">
          <span
            aria-hidden="true"
            className={[
              "h-2 w-2 shrink-0",
              isLive ? "bg-volt" : "bg-seam-strong",
            ].join(" ")}
          />
          <span className="kiln-data min-w-0 truncate text-xs text-ink-dim">
            {formatSpecimenHost(work)}
          </span>
          <span className="kiln-data ms-auto shrink-0 text-xs text-ink-mute">
            {work.num}
          </span>
        </div>

        <div dir="ltr" className="py-2">
          <HardwareSchematic kind={work.schematic} />
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-seam/60 pt-3 font-sans text-xs font-medium text-ink-mute">
          <span>{t(work.category)}</span>
          <span className="kiln-data">{work.year}</span>
        </div>
      </div>

      {/* Spec half: Overlapping machined plate */}
      <div
        className={[
          "plate-raised chamfer-md relative z-10 flex flex-col gap-5 p-6 sm:p-8",
          reversed
            ? "lg:col-span-5 lg:col-start-1 lg:row-start-1 lg:-me-8"
            : "lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:-ms-8",
        ].join(" ")}
      >
        <div className="flex flex-wrap items-center gap-3">
          <span className="engraved-numeral text-[2rem] leading-none">
            {work.num}
          </span>
          <SpecChip>{t(work.category)}</SpecChip>
          <DataToken className="ms-auto">{work.year}</DataToken>
        </div>

        <h3 className="text-kiln-l font-display font-bold text-ink text-start">
          {work.title}
        </h3>

        <p className="font-sans text-[15px] leading-relaxed text-ink-dim text-start">
          {t(work.desc)}
        </p>

        {work.metrics && work.metrics.length > 0 && (
          <>
            {/* [CONFIRM] Metrics passed with confirmMetrics require owner verification */}
            <dl
              data-confirm={work.confirmMetrics ? "true" : undefined}
              className="flex flex-wrap items-start gap-x-6 gap-y-3 border-y border-seam/60 py-4"
            >
              {work.metrics.map((m) => (
                <div
                  key={`${m.k}-${m.v}`}
                  className="flex flex-col gap-1 text-start"
                >
                  <dt className="order-2 font-sans text-xs font-medium text-ink-dim">
                    {t(m.v)}
                  </dt>
                  <dd className="order-1 font-display text-base font-bold text-ink tabular-nums sm:text-lg">
                    <bdi dir="ltr">{t(m.k)}</bdi>
                  </dd>
                </div>
              ))}
            </dl>
          </>
        )}

        <div className="flex flex-wrap gap-2">
          {work.tags.map((tag) => {
            const label = t(tag);
            return (
              <SpecChip key={tag}>
                {label === tag ? <bdi dir="ltr">{tag}</bdi> : label}
              </SpecChip>
            );
          })}
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-seam/60 pt-4">
          <StatusChip
            status={isLive ? "live" : "private"}
            label={t(work.status)}
          />

          {isLive && resolvedLink !== "#" ? (
            <KilnButton
              variant="outline"
              size="md"
              href={resolvedLink}
              target="_blank"
              rel="noopener noreferrer"
              cursor="launch"
            >
              <span>{t("Visit Project")}</span>
              <FiArrowUpRight aria-hidden="true" className="rtl:-scale-x-100" />
            </KilnButton>
          ) : (
            <KilnButton variant="recess" size="md" disabled>
              <FiLock aria-hidden="true" />
              <span>{t("Confidential")}</span>
            </KilnButton>
          )}
        </div>
      </div>
    </article>
  );
}
