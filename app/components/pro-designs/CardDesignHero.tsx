"use client";

import { createContext, useContext, useMemo } from "react";
import { mountKey, readStored, resolveConfig, type ProfileIdentity } from "@/app/lib/pro-designs/config";
import type { Config } from "@/app/lib/pro-designs/schemas";
import { DesignRenderer } from "./DesignPreview";

/**
 * Editor-only extras for the dashboard preview: session props that are never
 * saved (the webcam), a replay counter for "Replay intro", and the camera
 * error callback. The public portfolio has no provider, so none of this
 * applies there — visitors are never asked for their camera.
 */
export interface CardSession {
  session: Config;
  replay: number;
  onWebcamError?: (error: Error) => void;
}
export const CardSessionContext = createContext<CardSession | null>(null);

export default function CardDesignHero({
  cardDesign,
  identity,
  contactHref,
  compact = false,
}: {
  /** The raw, untrusted `cardDesign` field from the profile document. */
  cardDesign: unknown;
  identity: ProfileIdentity;
  /** Where the ProfileCard contact button goes (mailto: or an in-page anchor). */
  contactHref?: string;
  compact?: boolean;
}) {
  const sessionCtx = useContext(CardSessionContext);
  const parsed = useMemo(() => readStored(cardDesign), [cardDesign]);
  const config = useMemo(() => {
    if (!parsed) return null;
    const resolved = resolveConfig(parsed.design, parsed.overrides, identity);
    return sessionCtx ? { ...resolved, ...sessionCtx.session } : resolved;
  }, [parsed, identity, sessionCtx]);

  if (!parsed || !config) return null;
  const { design } = parsed;

  const onContactClick = () => {
    if (!contactHref) return;
    if (contactHref.startsWith("#")) {
      document.querySelector(contactHref)?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      window.location.href = contactHref;
    }
  };

  return (
    <section
      aria-label={design.title}
      className={[
        "relative z-[1] mx-auto flex w-full max-w-5xl items-center justify-center",
        compact ? "h-[440px]" : "h-[min(74vh,720px)] min-h-[520px]",
      ].join(" ")}
    >
      <DesignRenderer
        key={`${sessionCtx?.replay ?? 0}:${mountKey(design, config)}`}
        design={design}
        config={config}
        onContactClick={onContactClick}
        onWebcamError={sessionCtx?.onWebcamError}
      />
    </section>
  );
}
