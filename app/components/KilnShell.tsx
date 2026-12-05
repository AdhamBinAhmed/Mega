// app/components/KilnShell.tsx
"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useLang } from "../lib/i18n";
import CaliperCursor from "./motion/CaliperCursor";
import OscillographRail from "./motion/OscillographRail";

const MercuryCanvas = dynamic(() => import("./webgl/MercuryCanvas"), {
  ssr: false,
});

const WEBGL_ROUTES = new Set(["/", "/login"]);
const RAIL_ROUTES = new Set(["/"]);
const CURSOR_ROUTES = new Set([
  "/",
  "/works",
  "/history",
  "/palestine",
  "/login",
  "/new-era",
  "/pro-designs",
  "/pro-designs/profile-card",
  "/pro-designs/lanyard",
  "/pro-designs/reflective-card",
  "/dashboard",
  "/builder",
  "/dev/components",
]);
const STUDIO_ROUTES = new Set([
  "/",
  "/works",
  "/history",
  "/palestine",
  "/login",
  "/new-era",
  "/pro-designs",
  "/pro-designs/profile-card",
  "/pro-designs/lanyard",
  "/pro-designs/reflective-card",
  "/dashboard",
  "/builder",
  "/dev/components",
]);

function isSubdomainHost(host: string): boolean {
  const h = host.split(":")[0].toLowerCase();
  if (!h) return false;
  if (h.endsWith("localhost")) return h !== "localhost";
  if (h === "127.0.0.1" || h.endsWith(".vercel.app")) return false;
  const root = "megadevs.site";
  if (h === root || h === `www.${root}`) return false;
  return h.endsWith(`.${root}`);
}

const subscribeNoop = () => () => {};
function getSubdomainSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return isSubdomainHost(window.location.hostname);
}
function getSubdomainServerSnapshot(): boolean {
  return false;
}

export default function KilnShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "/";
  const { t } = useLang();
  const onSubdomain = useSyncExternalStore(
    subscribeNoop,
    getSubdomainSnapshot,
    getSubdomainServerSnapshot
  );
  const [idleReady, setIdleReady] = useState(false);

  const normalizedPath = pathname.length > 1 && pathname.endsWith("/")
    ? pathname.slice(0, -1)
    : pathname;

  const isStudioRoute = !onSubdomain && STUDIO_ROUTES.has(normalizedPath);
  const showWebgl = !onSubdomain && WEBGL_ROUTES.has(normalizedPath);
  const showRail = !onSubdomain && RAIL_ROUTES.has(normalizedPath);
  const showCursor = !onSubdomain && CURSOR_ROUTES.has(normalizedPath);

  useEffect(() => {
    if (!showWebgl) return;
    let cancelled = false;
    const markReady = () => {
      if (!cancelled) setIdleReady(true);
    };

    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(markReady, { timeout: 220 });
      return () => {
        cancelled = true;
        window.cancelIdleCallback(id);
      };
    }

    const timer = globalThis.setTimeout(markReady, 120);
    return () => {
      cancelled = true;
      globalThis.clearTimeout(timer);
    };
  }, [showWebgl]);

  if (!isStudioRoute) {
    return <>{children}</>;
  }

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[600] surface-volt chamfer-sm px-4 py-2.5 text-sm font-semibold text-on-volt focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-2"
      >
        {t("Skip to content")}
      </a>
      {showWebgl && idleReady && <MercuryCanvas />}
      {showRail && <OscillographRail />}
      {showCursor && <CaliperCursor />}
      <div id="main-content" tabIndex={-1} className="outline-none">
        {children}
      </div>
    </>
  );
}
