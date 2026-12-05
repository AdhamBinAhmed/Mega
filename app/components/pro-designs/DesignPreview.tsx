"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import { useLang } from "@/app/lib/i18n";
import ReflectivePhotoContent from "./ReflectivePhotoContent";
import type { Config, DesignDef, DesignSlug } from "@/app/lib/pro-designs/schemas";

/** Card-shaped placeholder: the static poster and the loading skeleton. */
export function DesignSkeleton({ slug, label }: { slug: DesignSlug; label?: string }) {
  const shape =
    slug === "profile-card"
      ? "h-[440px] w-[300px] rounded-[26px]"
      : slug === "reflective-card"
        ? "h-[400px] w-[256px] rounded-[24px]"
        : "h-[300px] w-[214px] rounded-[18px] mt-24";
  return (
    <div className="relative flex h-full w-full items-start justify-center pt-6" aria-hidden={label ? undefined : true}>
      {slug === "lanyard" ? (
        <span aria-hidden="true" className="absolute top-0 h-28 w-[18px] bg-seam-strong/70" />
      ) : null}
      <div
        className={`${shape} relative max-w-[90%] overflow-hidden border border-seam bg-recess motion-safe:animate-pulse`}
      >
        <span className="absolute inset-x-6 bottom-8 h-3 bg-seam-strong/70" />
        <span className="absolute inset-x-6 bottom-14 h-5 w-2/3 bg-seam-strong" />
      </div>
      {label ? <span className="sr-only">{label}</span> : null}
    </div>
  );
}

const ProfileCard = dynamic(() => import("../reactbits/ProfileCard"), {
  ssr: false,
  loading: () => <DesignSkeleton slug="profile-card" />,
});
const Lanyard = dynamic(() => import("../reactbits/Lanyard"), {
  ssr: false,
  loading: () => <DesignSkeleton slug="lanyard" />,
});
const ReflectiveCard = dynamic(() => import("../reactbits/ReflectiveCard"), {
  ssr: false,
  loading: () => <DesignSkeleton slug="reflective-card" />,
});

// ── WebGL capability probe (cached, client only) ──────────────────────────

const support: Partial<Record<"webgl" | "webgl2", boolean>> = {};

function probe(kind: "webgl" | "webgl2"): boolean {
  if (support[kind] !== undefined) return support[kind]!;
  let ok = false;
  try {
    const canvas = document.createElement("canvas");
    const gl = (kind === "webgl2"
      ? canvas.getContext("webgl2")
      : canvas.getContext("webgl2") || canvas.getContext("webgl")) as WebGLRenderingContext | null;
    ok = !!gl && !gl.isContextLost();
    // Free the probe context right away; browsers cap live contexts.
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    ok = false;
  }
  support[kind] = ok;
  return ok;
}

const noopSubscribe = () => () => {};

/** null while server rendering / before hydration. */
export function useWebglSupport(needs: DesignDef["needs"]): boolean | null {
  return useSyncExternalStore(
    noopSubscribe,
    () => (needs ? probe(needs) : true),
    () => null
  );
}

export function WebglFallback({ needs }: { needs: "webgl" | "webgl2" }) {
  const { t } = useLang();
  return (
    <div role="status" className="flex h-full w-full items-center justify-center p-6">
      <div className="plate-recess chamfer-md max-w-sm p-6 text-start">
        <p className="font-display text-base font-bold text-ink">{t("3D preview unavailable")}</p>
        <p className="mt-2 font-sans text-sm leading-relaxed text-ink-dim">
          {needs === "webgl2"
            ? t("This design needs WebGL2, which your browser or device has turned off.")
            : t("This design needs WebGL, which your browser or device has turned off.")}
        </p>
      </div>
    </div>
  );
}

// ── Renderer ──────────────────────────────────────────────────────────────

export interface DesignRendererProps {
  design: DesignDef;
  config: Config;
  onContactClick?: () => void;
  onWebcamError?: (error: Error) => void;
}

/**
 * Renders one design from a config. Undefined values fall through to the
 * component's own defaults, exactly like omitting the prop.
 */
export function DesignRenderer({ design, config, onContactClick, onWebcamError }: DesignRendererProps) {
  const supported = useWebglSupport(design.needs);
  if (supported === null) return <DesignSkeleton slug={design.slug} />;
  if (!supported && design.needs) return <WebglFallback needs={design.needs} />;

  // Wrapper-only settings (e.g. the Reflective Card photo) are not props of
  // the React Bits components, so they are split off before spreading.
  const props: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(config)) {
    if (!design.controls.some((ctl) => ctl.key === key && ctl.wrapper)) props[key] = value;
  }
  const c = props as Record<string, never>;
  switch (design.component) {
    case "ProfileCard":
      return <ProfileCard {...c} onContactClick={onContactClick} />;
    case "Lanyard":
      return <Lanyard {...c} />;
    case "ReflectiveCard": {
      const photo = typeof config.photo === "string" && config.photo ? config.photo : null;
      const withPhoto = !!photo && config.showPhoto !== false;
      const text = (k: string) => (typeof config[k] === "string" ? (config[k] as string) : undefined);
      return (
        <ReflectiveCard {...c} onWebcamError={onWebcamError}>
          {withPhoto ? (
            <ReflectivePhotoContent
              photo={photo}
              photoOpacity={typeof config.photoOpacity === "number" ? config.photoOpacity : 0.85}
              theme={config.theme === "light" ? "light" : "dark"}
              name={text("name")}
              role={text("role")}
              badge={text("badge")}
              status={text("status")}
              idLabel={text("idLabel")}
              idValue={text("idValue")}
            />
          ) : undefined}
        </ReflectiveCard>
      );
    }
  }
}
