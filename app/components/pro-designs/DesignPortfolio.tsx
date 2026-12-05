"use client";

import { createContext, useContext, useEffect, useMemo, type CSSProperties } from "react";
import { FiArrowDown, FiArrowUpRight } from "react-icons/fi";
import { useLang } from "@/app/lib/i18n";
import { safeUrl } from "@/app/lib/sanitizeUrl";
import { contactHrefFor, mountKey, readStored, resolveConfig, safeMediaUrl } from "@/app/lib/pro-designs/config";
import type { Config, DesignSlug } from "@/app/lib/pro-designs/schemas";
import { buildLinks, type Profile } from "../pro/proData";
import { DesignRenderer } from "./DesignPreview";
import "./i18n";
import "../../[subdomain]/pro-design.css";
import "../../[subdomain]/subdomain-bg.css";

/**
 * Editor-only extras for the dashboard preview: session props that are never
 * saved (the webcam), a replay counter for "Replay intro", and the camera
 * error callback. Public portfolios have no provider, so visitors are never
 * asked for their camera.
 */
export interface CardSession {
  session: Config;
  replay: number;
  onWebcamError?: (error: Error) => void;
}
export const CardSessionContext = createContext<CardSession | null>(null);

/** Same accent palette as the classic profile card (profile.themeColor). */
const ACCENTS: Record<string, { a: string; b: string; glow: string }> = {
  blue: { a: "#3b82f6", b: "#818cf8", glow: "59,130,246" },
  purple: { a: "#a855f7", b: "#ec4899", glow: "168,85,247" },
  emerald: { a: "#10b981", b: "#06b6d4", glow: "16,185,129" },
  rose: { a: "#f43f5e", b: "#fb923c", glow: "244,63,94" },
  amber: { a: "#f59e0b", b: "#ef4444", glow: "245,158,11" },
  slate: { a: "#94a3b8", b: "#cbd5e1", glow: "148,163,184" },
};

/** Per-design backdrop, so each portfolio has its own atmosphere. */
function backdrop(slug: DesignSlug, light: boolean): string {
  if (light) {
    return "radial-gradient(90% 60% at 80% 0%, rgba(var(--dp-glow),0.18) 0%, transparent 60%), linear-gradient(180deg, #f6f6f7 0%, #e9e9ec 100%)";
  }
  switch (slug) {
    case "profile-card":
      return "radial-gradient(70% 55% at 78% 30%, rgba(var(--dp-glow),0.30) 0%, transparent 60%), radial-gradient(50% 40% at 10% 90%, rgba(168,85,247,0.16) 0%, transparent 70%), #07070a";
    case "lanyard":
      return "radial-gradient(60% 50% at 70% 0%, rgba(var(--dp-glow),0.28) 0%, transparent 65%), linear-gradient(180deg, #0b0b0e 0%, #060608 100%)";
    case "reflective-card":
      return "radial-gradient(80% 60% at 75% 40%, rgba(255,255,255,0.07) 0%, transparent 60%), radial-gradient(40% 35% at 15% 15%, rgba(var(--dp-glow),0.2) 0%, transparent 70%), #08080a";
  }
}

/**
 * The profile's "Background Style" (Appearance section), as the same layer
 * classes the classic profile uses. "bg-grid" (the default) keeps the
 * design's own fine grid; "plain" shows only the design's backdrop.
 */
const BG_LAYERS: Record<string, string[]> = {
  "bg-glow": ["bg-glow"],
  noise: ["noise"],
  "bg-aurora": ["bg-aurora"],
  "bg-cyber": ["bg-cyber"],
  "bg-stars": ["bg-stars"],
  "bg-holo": ["bg-holo"],
  "bg-glass": ["bg-glass-orbs"],
  "bg-mesh": ["bg-mesh"],
  "bg-matrix": ["bg-matrix"],
  "bg-vapor": ["bg-vapor"],
  "bg-topo": ["bg-topo"],
  "bg-bokeh": ["bg-bokeh"],
  "bg-liquid": ["bg-liquid"],
  "bg-nebula": ["bg-nebula"],
  "bg-plasma": ["bg-plasma"],
  "bg-circuit": ["bg-circuit"],
};

const EYEBROW: Record<DesignSlug, string> = {
  "profile-card": "/ portfolio",
  lanyard: "/ access pass",
  "reflective-card": "/ id verified",
};

/**
 * A full portfolio page built around one React Bits design, filled from the
 * owner's existing profile (name, role, photo, accent, links). The design's
 * own look comes from the saved `cardDesign` config.
 */
export default function DesignPortfolio({ profile, preview = false }: { profile: Profile; preview?: boolean }) {
  const { t } = useLang();
  const sessionCtx = useContext(CardSessionContext);
  const parsed = useMemo(() => readStored(profile.cardDesign), [profile.cardDesign]);
  const identity = useMemo(
    () => ({ name: profile.name, role: profile.role, subdomain: profile.subdomain, photoUrl: profile.photoUrl }),
    [profile.name, profile.role, profile.subdomain, profile.photoUrl]
  );
  const config = useMemo(() => {
    if (!parsed) return null;
    const resolved = resolveConfig(parsed.design, parsed.overrides, identity);
    return sessionCtx ? { ...resolved, ...sessionCtx.session } : resolved;
  }, [parsed, identity, sessionCtx]);
  const links = useMemo(() => buildLinks(profile), [profile]);

  // Full takeover: hide the global MEGA navbar while mounted (as Pro Design does).
  useEffect(() => {
    if (preview) return;
    const root = document.documentElement;
    root.classList.add("pro-active");
    return () => root.classList.remove("pro-active");
  }, [preview]);

  if (!parsed || !config) return null;
  const { design } = parsed;
  const accent = ACCENTS[profile.themeColor || "blue"] ?? ACCENTS.blue;
  const light = config.theme === "light";
  const name = (profile.name || "").trim() || "Your Name";
  const role = (profile.role || "").trim();
  const contactHref = contactHrefFor(profile.gmail, "#connect");
  const isLanyard = design.slug === "lanyard";

  const onContactClick = () => {
    if (contactHref.startsWith("#")) {
      document.querySelector(contactHref)?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      window.location.assign(contactHref);
    }
  };

  const ink = light ? "#18181b" : "#f4f4f5";
  const muted = light ? "rgba(24,24,27,0.62)" : "rgba(244,244,245,0.62)";
  const line = light ? "rgba(24,24,27,0.12)" : "rgba(255,255,255,0.09)";
  const tile = light ? "rgba(255,255,255,0.7)" : "rgba(255,255,255,0.035)";

  const rootStyle = {
    "--dp-a": accent.a,
    "--dp-b": accent.b,
    "--dp-glow": accent.glow,
    "--dp-ink": ink,
    "--dp-muted": muted,
    "--dp-line": line,
    "--dp-tile": tile,
    background: backdrop(design.slug, light),
    color: ink,
  } as CSSProperties;

  const bgStyle = typeof profile.backgroundStyle === "string" ? profile.backgroundStyle : "bg-grid";
  // http(s) from Firestore, or the dashboard's in-tab blob: preview.
  const customBg = bgStyle === "custom" ? safeMediaUrl(profile.customBgUrl) : null;

  const firstName = name.split(/\s+/)[0];

  return (
    <div
      className={["@container relative w-full overflow-hidden", preview ? "min-h-full" : "min-h-screen"].join(" ")}
      style={rootStyle}
      data-portfolio-design={design.slug}
    >
      {/* Background Style from the profile's Appearance settings */}
      {bgStyle === "bg-grid" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            backgroundImage: `linear-gradient(var(--dp-line) 1px, transparent 1px), linear-gradient(90deg, var(--dp-line) 1px, transparent 1px)`,
            backgroundSize: "64px 64px",
            maskImage: "radial-gradient(ellipse 80% 60% at 50% 30%, #000 30%, transparent 80%)",
            WebkitMaskImage: "radial-gradient(ellipse 80% 60% at 50% 30%, #000 30%, transparent 80%)",
          }}
        />
      )}
      {(BG_LAYERS[bgStyle] ?? []).map((cls) => (
        <div key={cls} aria-hidden="true" className={cls} />
      ))}
      {bgStyle === "custom" && customBg && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: `url("${customBg}")`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundAttachment: preview ? undefined : "fixed",
            opacity: 0.3,
          }}
        />
      )}

      {/* Top bar */}
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 @3xl:px-8">
        <a href="#top" className="flex items-center gap-2.5 font-semibold tracking-tight" style={{ color: ink }}>
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: "var(--dp-a)", boxShadow: "0 0 14px rgba(var(--dp-glow),0.9)" }} />
          {name}
        </a>
        <a
          href="#connect"
          className="rounded-full border px-4 py-2 text-sm font-medium transition-colors hover:bg-[var(--dp-tile)]"
          style={{ borderColor: line, color: ink }}
        >
          {t("Connect")}
        </a>
      </header>

      {/* Hero: copy + the live design */}
      <section
        id="top"
        className={[
          "relative z-10 mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-5 @3xl:grid-cols-[1fr_1.05fr] @3xl:px-8",
          preview ? "pb-10" : "min-h-[calc(100svh-84px)] pb-16",
        ].join(" ")}
      >
        <div className="order-2 flex flex-col items-start gap-5 @3xl:order-1">
          <p className="font-mono text-xs uppercase tracking-[0.35em]" style={{ color: "var(--dp-a)" }}>
            {t(EYEBROW[design.slug])}
          </p>
          <h1 className="text-[clamp(2.6rem,9cqi,5.6rem)] font-bold leading-[0.95] tracking-[-0.04em]" style={{ color: ink }}>
            {name}
          </h1>
          {role ? (
            <p className="max-w-md text-lg leading-relaxed" style={{ color: muted }}>
              {role}
            </p>
          ) : null}
          <div className="mt-2 flex flex-wrap gap-3">
            <a
              href={safeUrl(contactHref, "#connect")}
              className="inline-flex min-h-12 items-center gap-2 rounded-full px-6 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5"
              style={{ background: "linear-gradient(135deg, var(--dp-a), var(--dp-b))", boxShadow: "0 10px 30px -10px rgba(var(--dp-glow),0.8)" }}
            >
              {contactHref.startsWith("mailto:") ? t("Email me") : t("Get in touch")}
              <FiArrowUpRight aria-hidden="true" className="rtl:-scale-x-100" />
            </a>
            <a
              href="#connect"
              className="inline-flex min-h-12 items-center gap-2 rounded-full border px-6 text-sm font-semibold transition-colors hover:bg-[var(--dp-tile)]"
              style={{ borderColor: line, color: ink }}
            >
              {t("See my links")}
              <FiArrowDown aria-hidden="true" />
            </a>
          </div>
          {links.length > 0 ? (
            <p className="font-mono text-xs" style={{ color: muted }}>
              {links.length} {links.length === 1 ? t("place to find me") : t("places to find me")}
              {isLanyard ? ` · ${t("drag the badge")}` : ""}
            </p>
          ) : null}
        </div>

        <div
          className={[
            "order-1 flex w-full items-center justify-center @3xl:order-2",
            isLanyard ? (preview ? "h-[440px]" : "h-[min(82svh,780px)] min-h-[460px]") : preview ? "min-h-[460px]" : "min-h-[560px]",
          ].join(" ")}
        >
          <DesignRenderer
            key={`${sessionCtx?.replay ?? 0}:${mountKey(design, config)}`}
            design={design}
            config={config}
            onContactClick={onContactClick}
            onWebcamError={sessionCtx?.onWebcamError}
          />
        </div>
      </section>

      {/* Connect */}
      <section id="connect" className="relative z-10 mx-auto max-w-6xl scroll-mt-6 px-5 pb-20 @3xl:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-t pt-10" style={{ borderColor: line }}>
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.35em]" style={{ color: "var(--dp-a)" }}>
              / {t("connect")}
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight @3xl:text-4xl" style={{ color: ink }}>
              {t("Find me around the web.")}
            </h2>
          </div>
          <p className="max-w-xs text-sm" style={{ color: muted }}>
            {t("Say hi to")} {firstName}.
          </p>
        </div>

        {links.length > 0 ? (
          <ul className="grid grid-cols-1 gap-3 @xl:grid-cols-2 @4xl:grid-cols-3">
            {links.map((node) => {
              const href = safeUrl(node.href);
              const Icon = node.icon;
              const external = href.startsWith("http");
              return (
                <li key={node.key}>
                  <a
                    href={href}
                    target={external ? "_blank" : undefined}
                    rel={external ? "noopener noreferrer" : undefined}
                    className="group flex min-h-16 items-center gap-4 rounded-2xl border px-4 py-3 backdrop-blur-sm transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-[var(--dp-a)]"
                    style={{ borderColor: line, background: tile }}
                  >
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                      style={{ background: "rgba(var(--dp-glow),0.14)", color: "var(--dp-a)" }}
                    >
                      <Icon size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold" style={{ color: ink }}>
                        {node.label}
                      </span>
                      <span className="block truncate text-sm" style={{ color: muted }}>
                        {node.detail}
                      </span>
                    </span>
                    <FiArrowUpRight
                      aria-hidden="true"
                      className="shrink-0 opacity-50 transition-opacity group-hover:opacity-100 rtl:-scale-x-100"
                    />
                  </a>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="font-mono text-sm" style={{ color: muted }}>
            {t("No links added yet.")}
          </p>
        )}

        <footer
          className="mt-16 flex flex-col items-center justify-between gap-3 border-t pt-6 text-sm @xl:flex-row"
          style={{ borderColor: line, color: muted }}
        >
          <span>
            © {new Date().getFullYear()} {name}
          </span>
          <span className="font-mono text-[0.7rem] uppercase tracking-[0.2em]">
            {t("Powered by")}{" "}
            <a href="https://megadevs.site" target="_blank" rel="noopener noreferrer" className="hover:underline" style={{ color: ink }}>
              MEGA DEVS
            </a>
          </span>
        </footer>
      </section>
    </div>
  );
}
