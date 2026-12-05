"use client";

import type { CSSProperties } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { CheckmarkBadge01Icon, FingerPrintIcon } from "@hugeicons/core-free-icons";

/**
 * Content for ReflectiveCard's official `children` slot: the same badge /
 * status / name / ID layout as upstream, plus the owner's photo in a window
 * that is blended into the metal (screen on dark, multiply on light), so the
 * reflection and the sweeping light band still play across the face.
 * Colours come from the card's own --rc-* variables, so themes keep working.
 */
export default function ReflectivePhotoContent({
  photo,
  photoOpacity,
  theme,
  name,
  role,
  badge,
  status,
  idLabel,
  idValue,
}: {
  photo: string;
  photoOpacity: number;
  theme: "dark" | "light";
  name?: string;
  role?: string;
  badge?: string;
  status?: string;
  idLabel?: string;
  idValue?: string;
}) {
  const photoStyle: CSSProperties = {
    mixBlendMode: theme === "light" ? "multiply" : "screen",
    opacity: photoOpacity,
    // Soft fade at the edges so the photo reads as etched into the plate.
    maskImage: "radial-gradient(120% 95% at 50% 40%, #000 55%, transparent 100%)",
    WebkitMaskImage: "radial-gradient(120% 95% at 50% 40%, #000 55%, transparent 100%)",
  };

  return (
    <>
      {(badge || status) && (
        <div className="flex items-center gap-3 text-[13px] leading-5">
          {badge && (
            <span className="inline-flex items-center gap-1.5 font-medium [color:var(--rc-ink)]">
              <HugeiconsIcon icon={CheckmarkBadge01Icon} size={16} strokeWidth={1.8} />
              {badge}
            </span>
          )}
          {status && (
            <span className="ms-auto inline-flex items-center gap-2 [color:var(--rc-muted)]">
              <span className="h-1.5 w-1.5 rounded-full [background:var(--rc-status)]" />
              {status}
            </span>
          )}
        </div>
      )}

      <div
        className="relative mt-4 min-h-0 flex-1 overflow-hidden"
        style={{ borderRadius: "var(--rc-tile-radius)" }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- owner-supplied Cloudinary/https photo */}
        <img
          src={photo}
          alt={name || ""}
          draggable={false}
          className="pointer-events-none h-full w-full select-none object-cover object-top grayscale-[35%]"
          style={photoStyle}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit]"
          style={{ boxShadow: "inset 0 0 0 1px var(--rc-tile-edge)" }}
        />
      </div>

      <div className="mt-4">
        {name && (
          <h3 className="m-0 text-[24px] font-medium leading-[1.15] tracking-[-0.02em] [color:var(--rc-ink)] [text-wrap:balance]">
            {name}
          </h3>
        )}
        {role && <p className="mb-0 mt-1 text-[14px] leading-[1.4] [color:var(--rc-muted)]">{role}</p>}
      </div>

      {(idLabel || idValue) && (
        <div className="mt-5 flex items-end justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            {idLabel && <span className="text-[12px] leading-4 [color:var(--rc-muted)]">{idLabel}</span>}
            {idValue && (
              <span className="overflow-hidden text-ellipsis whitespace-nowrap font-mono text-[15px] leading-5 tracking-[0.02em] tabular-nums [color:var(--rc-ink)]">
                {idValue}
              </span>
            )}
          </div>
          <span
            className="relative box-border flex h-11 w-11 flex-none items-center justify-center"
            style={{
              borderRadius: "var(--rc-tile-radius)",
              background: "var(--rc-tile)",
              boxShadow: "var(--rc-tile-shadow)",
              color: "var(--rc-muted)",
            }}
          >
            <span
              className="pointer-events-none absolute inset-0 rounded-[inherit]"
              style={{ boxShadow: "inset 0 0 0 1px var(--rc-tile-edge), inset 0 1px 0 var(--rc-tile-highlight)" }}
            />
            <HugeiconsIcon icon={FingerPrintIcon} size={22} strokeWidth={1.6} />
          </span>
        </div>
      )}
    </>
  );
}
