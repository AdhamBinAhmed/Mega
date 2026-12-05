"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { registerTranslations, useLang } from "../lib/i18n";
import {
  KilnWordmark,
  KilnButton,
  DetentSwitch,
  MachinedSeam,
  DataToken,
  KilnToast,
} from "./kiln/index";

registerTranslations("ar", {
  "Controls": "عناصر التحكم",
  "Menu": "القائمة",
  "Portal": "البوابة",
  "Command Index": "فهرس الأوامر",
  "Open menu": "فتح القائمة",
  "Close menu": "إغلاق القائمة",
  "Switch language": "تبديل اللغة",
  "MEGA Devs — home": "MEGA Devs — الرئيسية",
  "No matching commands": "لا توجد نتائج مطابقة",
  "New Era": "عهد جديد",
  "Pro Designs": "تصاميم احترافية",
});

function ThemeIcon({ theme }: { theme: "light" | "dark" }) {
  if (theme === "light") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-[17px]"
        aria-hidden="true"
      >
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-[17px]"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}

// Full section index — powers the ⌘/Index palette and the mobile drawer.
const sections = [
  { l: "Services", h: "/#services" },
  { l: "Process", h: "/#process" },
  { l: "New Era", h: "/new-era" },
  { l: "Works", h: "/works" },
  { l: "Pro Designs", h: "/pro-designs" },
  { l: "Our Story", h: "/history" },
  { l: "Stack", h: "/#stack" },
  { l: "FAQ", h: "/#faq" },
  { l: "Team", h: "/#developers" },
  { l: "Contact", h: "/#contact" },
  { l: "Palestine", h: "/palestine" },
];

// Only the essentials sit on the desktop bar.
const essentials = [
  { l: "New Era", h: "/new-era" },
  { l: "Works", h: "/works" },
  { l: "Pro Designs", h: "/pro-designs" },
  { l: "Our Story", h: "/history" },
  { l: "Contact", h: "/#contact" },
];

// Top-level routes that belong to the MEGA Devs app itself and keep the navbar.
// Anything else at the root (e.g. /adham) is a user profile/site and hides it.
const APP_SEGMENTS = new Set(["", "works", "history", "dashboard", "login", "palestine", "new-era", "pro-designs"]);

function isSubdomainHost(host: string): boolean {
  const h = host.split(":")[0];
  if (h.endsWith("localhost")) return h !== "localhost"; // e.g. adham.localhost
  if (h === "127.0.0.1" || h.endsWith("vercel.app")) return false;
  const root = "megadevs.site";
  if (h === root || h === `www.${root}`) return false;
  return h.endsWith(`.${root}`); // e.g. adham.megadevs.site
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const [host] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return window.location.hostname;
  });
  const barRef = useRef<HTMLDivElement>(null);
  const { t, lang, dir, toggle: toggleLang } = useLang();
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    if (typeof window === "undefined") return "dark";
    return ((localStorage.getItem("theme") as "light" | "dark" | null) || "dark");
  });
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdVal, setCmdVal] = useState("");
  const [cmdFocus, setCmdFocus] = useState(-1);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const switching = useRef(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // Floating bar: glass at scroll 0 → anodized plate after 24px (stays pinned while scrolling).
  // No per-frame React state — DOM attribute only.
  useEffect(() => {
    const el = barRef.current;
    let isScrolled: boolean | null = null;
    const onScroll = () => {
      if (!el) return;
      const next = window.scrollY > 24;
      if (next === isScrolled) return;
      isScrolled = next;
      if (next) el.setAttribute("data-scrolled", "true");
      else el.removeAttribute("data-scrolled");
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close overlays on route change (deferred to avoid synchronous setState in effect)
  useEffect(() => {
    const timer = setTimeout(() => {
      setMenuOpen(false);
      setCmdOpen(false);
      setCmdFocus(-1);
    }, 0);
    return () => clearTimeout(timer);
  }, [pathname]);

  // Keyboard shortcuts: / or Cmd/Ctrl+K opens command palette, Esc closes overlays.
  useEffect(() => {
    const kd = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isCmdK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k";
      const isSlash =
        e.key === "/" && !/^(input|textarea|select)$/i.test(target?.tagName);
      if ((isCmdK || isSlash) && !cmdOpen) {
        e.preventDefault();
        setCmdOpen(true);
        setCmdFocus(-1);
      }
      if (e.key === "Escape") {
        setCmdOpen(false);
        setMenuOpen(false);
        setCmdFocus(-1);
      }
    };
    window.addEventListener("keydown", kd);
    return () => window.removeEventListener("keydown", kd);
  }, [cmdOpen]);

  // Toast auto-dismiss
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(timer);
  }, [toast]);

  const showToast = (message: string) => {
    setToast(message);
  };

  const closeCmd = () => {
    setCmdOpen(false);
    setCmdFocus(-1);
    setCmdVal("");
  };

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    const el = document.documentElement;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("animate" in Element.prototype) || switching.current) {
      el.setAttribute("data-theme", next);
      try {
        localStorage.setItem("theme", next);
      } catch {}
      setTheme(next);
      return;
    }
    switching.current = true;
    el.classList.add("theming");
    const dissolve = el.animate(
      [{ opacity: 1 }, { opacity: 0.5 }, { opacity: 1 }],
      { duration: 260, easing: "ease-in-out" }
    );
    window.setTimeout(() => {
      el.setAttribute("data-theme", next);
      try {
        localStorage.setItem("theme", next);
      } catch {}
    }, 95);
    const cleanupThemeSwitch = () => {
      el.classList.remove("theming");
      switching.current = false;
      setTheme(next);
    };
    dissolve.onfinish = cleanupThemeSwitch;
    dissolve.oncancel = cleanupThemeSwitch;
  };

  const handleCopyEmail = () => {
    navigator.clipboard?.writeText("megatrondevs@gmail.com");
    showToast(t("Email copied to clipboard"));
  };

  const handleScrollTop = () => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };

  const handleOpenGitHub = () => {
    window.open("https://github.com/AdhamBinAhmed", "_blank", "noopener,noreferrer");
  };

  const handleOpenPalestine = () => {
    router.push("/palestine");
  };

  const runAction = (id: "theme" | "email" | "top" | "github" | "palestine") => {
    switch (id) {
      case "theme":
        toggleTheme();
        break;
      case "email":
        handleCopyEmail();
        break;
      case "top":
        handleScrollTop();
        break;
      case "github":
        handleOpenGitHub();
        break;
      case "palestine":
        handleOpenPalestine();
        break;
    }
  };

  // Actions available via command palette.
  const actions: ReadonlyArray<{
    id: "theme" | "email" | "top" | "github" | "palestine";
    l: string;
  }> = [
    { id: "theme", l: "Toggle Theme" },
    { id: "email", l: "Copy Email" },
    { id: "top", l: "Scroll to Top" },
    { id: "github", l: "Open GitHub" },
    { id: "palestine", l: "Stand with Palestine" },
  ];

  const q = cmdVal.trim().toLowerCase();
  const secMatches = sections.filter(
    (n) => !q || n.l.toLowerCase().includes(q) || t(n.l).toLowerCase().includes(q)
  );
  const actMatches = actions.filter(
    (a) => !q || a.l.toLowerCase().includes(q) || t(a.l).toLowerCase().includes(q)
  );
  type CmdItem = {
    l: string;
    h?: string;
    actionId?: "theme" | "email" | "top" | "github" | "palestine";
  };
  const allMatches: CmdItem[] = [
    ...secMatches,
    ...actMatches.map((a) => ({ l: a.l, actionId: a.id })),
  ];

  const seg = pathname.split("/")[1] || "";
  const hideNav =
    !APP_SEGMENTS.has(seg) || (host !== null && isSubdomainHost(host));
  if (hideNav) return null;

  const isExternal = (href: string) => href.startsWith("http");

  return (
    <>
      {/* ── FLOATING BAR ── */}
      <header
        ref={barRef}
        style={{ contain: "layout style" }}
        className={[
          "fixed top-3 inset-x-0 z-50 mx-auto flex h-[54px] w-[calc(100%-1.5rem)] max-w-[1160px] items-center justify-center",
          "surface-glass chamfer-sm border border-seam/0",
          "transition-[background-color,border-color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
          "data-[scrolled=true]:bg-plate/90 data-[scrolled=true]:border-seam",
        ].join(" ")}
      >
        <div className="flex w-full items-center justify-between gap-2 px-3 sm:gap-3 sm:px-4">
          {/* Brand — KilnWordmark replaces the broken raster image */}
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 text-nowrap"
            aria-label={t("MEGA Devs — home")}
          >
            {/* Visibility lives on wrappers: KilnWordmark's own `inline-flex`
                beats `hidden` in the generated CSS, so both marks showed on phones. */}
            <span className="flex sm:hidden">
              <KilnWordmark size="sm" showSub={false} />
            </span>
            <span className="hidden sm:flex">
              <KilnWordmark size="md" showSub={true} />
            </span>
          </Link>

          {/* Essential links (desktop) */}
          <nav className="hidden md:flex items-center gap-5 text-start">
            {essentials.map((n) => {
              const ext = isExternal(n.h);
              const isActive = !ext && !n.h.startsWith("/#") && pathname === n.h;
              return (
                <KilnButton
                  key={n.l}
                  variant="link"
                  size="md"
                  className={[
                    "min-h-[44px]",
                    isActive ? "text-volt-ink font-semibold" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  href={n.h}
                  target={ext ? "_blank" : undefined}
                  rel={ext ? "noopener noreferrer" : undefined}
                  aria-current={isActive ? "page" : undefined}
                  data-cursor={ext ? "launch" : undefined}
                >
                  {t(n.l)}
                </KilnButton>
              );
            })}
          </nav>

          {/* End controls */}
          <div className="flex items-center gap-1 sm:gap-2">
            {/* / Index keycap + command palette trigger */}
            <KilnButton
              variant="ghost"
              size="sm"
              className="max-[374px]:hidden min-h-[44px] min-w-[44px] w-auto px-2 sm:px-3"
              onClick={() => {
                setCmdOpen(true);
                setCmdFocus(-1);
              }}
              aria-label={t("Command Index")}
              title={`/ ${t("Index")}`}
            >
              <DataToken>/</DataToken>
              <span className="hidden sm:inline font-sans text-[12.5px] leading-none">
                {t("Index")}
              </span>
            </KilnButton>

            {/* EN⇄AR detent switch */}
            <DetentSwitch
              options={[
                { value: "en", label: "EN" },
                { value: "ar", label: "AR" },
              ]}
              value={lang}
              onChange={(v) => {
                if (v !== lang) toggleLang();
              }}
              ariaLabel={t("Switch language")}
            />

            {/* Theme Anode⇄Porcelain toggle (desktop/tablet bar; also in mobile drawer) */}
            <KilnButton
              variant="ghost"
              size="icon"
              className="max-sm:hidden min-h-[44px] min-w-[44px]"
              onClick={toggleTheme}
              aria-label={
                theme === "light"
                  ? t("Switch to Anode (Dark)")
                  : t("Switch to Porcelain (Light)")
              }
              title={
                theme === "light"
                  ? t("Switch to Anode (Dark)")
                  : t("Switch to Porcelain (Light)")
              }
            >
              <ThemeIcon theme={theme} />
            </KilnButton>

            {/* Portal / Dashboard link (desktop/tablet bar; also in mobile drawer) */}
            <KilnButton
              variant="outline"
              size="sm"
              className="max-sm:hidden"
              href="/login"
              data-cursor="launch"
            >
              {t("Portal")}
            </KilnButton>

            {/* Mobile menu trigger (44×44 touch target) */}
            <button
              type="button"
              className="flex h-11 w-11 shrink-0 items-center justify-center md:hidden"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? t("Close menu") : t("Open menu")}
            >
              <span className="relative block h-4 w-5 shrink-0">
                {menuOpen ? (
                  <>
                    <span
                      className="absolute start-0 top-1/2 h-[1.5px] w-full -translate-y-1/2 rotate-45 bg-ink transition-transform duration-200 motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                    <span
                      className="absolute start-0 top-1/2 h-[1.5px] w-full -translate-y-1/2 -rotate-45 bg-ink transition-transform duration-200 motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                  </>
                ) : (
                  <>
                    <span
                      className="absolute start-0 top-1/2 h-[1.5px] w-full -translate-y-[6.5px] bg-ink transition-transform duration-200 motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                    <span
                      className="absolute start-0 top-1/2 h-[1.5px] w-full -translate-y-1/2 bg-ink transition-transform duration-200 motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                    <span
                      className="absolute start-0 top-1/2 h-[1.5px] w-full translate-y-[5px] bg-ink transition-transform duration-200 motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                  </>
                )}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* ── MOBILE DRAWER ── */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              aria-hidden="true"
              className="fixed inset-0 z-50 bg-canvas/85"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReduced ? 0.08 : 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={() => setMenuOpen(false)}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={t("Menu")}
              style={{ willChange: "transform, opacity" }}
              className="fixed inset-y-0 end-0 z-50 surface-anode chamfer-sm flex h-full w-full max-w-[360px] flex-col"
              initial={
                prefersReduced
                  ? { opacity: 0 }
                  : { opacity: 0, x: dir === "rtl" ? "-100%" : "100%" }
              }
              animate={prefersReduced ? { opacity: 1 } : { opacity: 1, x: 0 }}
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { opacity: 0, x: dir === "rtl" ? "-100%" : "100%" }
              }
              transition={{
                duration: prefersReduced ? 0.08 : 0.24,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              <div className="flex items-center justify-between border-b border-seam/60 p-4 shrink-0">
                <span className="font-sans font-semibold text-ink">{t("Menu")}</span>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label={t("Close menu")}
                  className="flex h-11 w-11 items-center justify-center text-ink-mute hover:text-ink"
                >
                  <span className="relative block h-4 w-4 shrink-0">
                    <span
                      className="absolute start-0 top-1/2 h-[1.5px] w-full -translate-y-1/2 rotate-45 bg-ink"
                      aria-hidden="true"
                    />
                    <span
                      className="absolute start-0 top-1/2 h-[1.5px] w-full -translate-y-1/2 -rotate-45 bg-ink"
                      aria-hidden="true"
                    />
                  </span>
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                <span className="mb-2 block text-start font-sans text-xs font-semibold text-ink-mute">
                  {t("Sections")}
                </span>
                {sections.map((n) => {
                  const ext = isExternal(n.h);
                  return (
                    <KilnButton
                      key={n.l}
                      variant="ghost"
                      size="md"
                      className="w-full justify-start px-3 py-2.5 min-h-[44px] text-start text-ink [&:hover]:bg-recess [&:hover]:text-ink"
                      href={n.h}
                      target={ext ? "_blank" : undefined}
                      rel={ext ? "noopener noreferrer" : undefined}
                      onClick={() => setMenuOpen(false)}
                      data-cursor={ext ? "launch" : undefined}
                    >
                      {t(n.l)}
                    </KilnButton>
                  );
                })}
              </div>

              <MachinedSeam label={t("Controls")} />

              <div className="flex flex-col gap-2 border-t border-seam/60 p-4 shrink-0">
                <KilnButton
                  variant="ghost"
                  size="md"
                  className="w-full justify-start min-h-[44px] text-start"
                  onClick={toggleTheme}
                >
                  <ThemeIcon theme={theme} />
                  <span>
                    {theme === "light"
                      ? t("Switch to Anode (Dark)")
                      : t("Switch to Porcelain (Light)")}
                  </span>
                </KilnButton>
                <button
                  type="button"
                  onClick={toggleLang}
                  className="flex w-full min-h-[44px] items-center justify-start gap-2 px-3 py-2.5 text-start text-ink transition-colors duration-200 hover:bg-recess"
                >
                  <span className="font-sans text-[13px] font-semibold">
                    {lang === "ar" ? "EN" : "AR"}
                  </span>
                  <span className="ms-auto text-xs text-ink-mute">
                    {lang === "ar" ? "English" : "العربية"}
                  </span>
                </button>
                <KilnButton
                  variant="outline"
                  size="md"
                  className="w-full min-h-[44px]"
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                >
                  {t("Portal")}
                </KilnButton>
                <KilnButton
                  variant="primary"
                  size="md"
                  className="w-full min-h-[44px]"
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                >
                  {t("Start a project")}
                </KilnButton>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── COMMAND PALETTE ── */}
      <AnimatePresence>
        {cmdOpen && (
          <>
            <motion.div
              aria-hidden="true"
              className="fixed inset-0 z-50 bg-canvas/85"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReduced ? 0.08 : 0.15, ease: [0.16, 1, 0.3, 1] }}
              onClick={closeCmd}
            />
            <div
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
              onClick={closeCmd}
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label={t("Command Index")}
                style={{ willChange: "transform, opacity" }}
                className="plate-raised chamfer-md flex max-h-[85vh] w-full max-w-[520px] flex-col"
                initial={
                  prefersReduced
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.96, y: -16 }
                }
                animate={
                  prefersReduced
                    ? { opacity: 1 }
                    : { opacity: 1, scale: 1, y: 0 }
                }
                exit={
                  prefersReduced
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.96, y: -16 }
                }
                transition={{ duration: prefersReduced ? 0.08 : 0.2, ease: [0.16, 1, 0.3, 1] }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center gap-2 border-b border-seam/60 px-5 py-4 shrink-0">
                  <DataToken className="shrink-0">/</DataToken>
                  <input
                    autoFocus
                    value={cmdVal}
                    onChange={(e) => {
                      setCmdVal(e.target.value);
                      setCmdFocus(-1);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        closeCmd();
                      }
                      if (e.key === "Enter") {
                        const target = allMatches[cmdFocus >= 0 ? cmdFocus : 0];
                        if (!target) return;
                        if (typeof target.h === "string") {
                          const href = target.h;
                          if (isExternal(href)) {
                            window.open(href, "_blank", "noopener,noreferrer");
                          } else {
                            router.push(href);
                          }
                        } else if (target.actionId) {
                          runAction(target.actionId);
                        }
                        closeCmd();
                      }
                      if (e.key === "ArrowDown") {
                        e.preventDefault();
                        if (allMatches.length === 0) return;
                        setCmdFocus((prev) =>
                          Math.min(prev + 1, allMatches.length - 1)
                        );
                      }
                      if (e.key === "ArrowUp") {
                        e.preventDefault();
                        if (allMatches.length === 0) return;
                        setCmdFocus((prev) => Math.max(prev - 1, 0));
                      }
                    }}
                    placeholder={t("Navigate or run a command...")}
                    className="flex-1 border-none bg-transparent text-base sm:text-[14px] text-ink outline-none placeholder:text-ink-mute"
                  />
                  <DataToken className="shrink-0">{t("ESC")}</DataToken>
                </div>

                <div className="flex-1 overflow-y-auto p-3">
                  {secMatches.length > 0 && (
                    <>
                      <div className="mb-2 block px-3 text-start font-sans text-xs font-semibold text-ink-mute">
                        {t("Sections")}
                      </div>
                      {secMatches.map((n, i) => {
                        const ext = isExternal(n.h);
                        const active = i === cmdFocus && cmdFocus < secMatches.length;
                        const rowClass =
                          "flex items-center gap-2.5 px-3 py-2.5 min-h-[44px] text-start text-ink rounded-[6px] transition-colors duration-150 " +
                          (active
                            ? "bg-recess text-volt-ink"
                            : "hover:bg-recess hover:text-ink");
                        const rowContent = (
                          <>
                            <span className="w-5 shrink-0 text-xs text-ink-mute tabular-nums">
                              {i + 1}
                            </span>
                            <span>{t(n.l)}</span>
                          </>
                        );
                        return ext ? (
                          <a
                            key={n.l}
                            href={n.h}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={closeCmd}
                            className={rowClass}
                          >
                            {rowContent}
                          </a>
                        ) : (
                          <Link
                            key={n.l}
                            href={n.h}
                            onClick={closeCmd}
                            className={rowClass}
                          >
                            {rowContent}
                          </Link>
                        );
                      })}
                    </>
                  )}
                  {actMatches.length > 0 && (
                    <>
                      <div className="mb-2 mt-3 block px-3 text-start font-sans text-xs font-semibold text-ink-mute">
                        {t("Actions")}
                      </div>
                      {actMatches.map((a, i) => {
                        const idx = secMatches.length + i;
                        const active = i === cmdFocus - secMatches.length;
                        return (
                          <button
                            type="button"
                            key={a.l}
                            onClick={() => {
                              runAction(a.id);
                              closeCmd();
                            }}
                            className={
                              "flex w-full items-center gap-2.5 px-3 py-2.5 min-h-[44px] text-start text-ink rounded-[6px] transition-colors duration-150 " +
                              (active
                                ? "bg-recess text-volt-ink"
                                : "hover:bg-recess hover:text-ink")
                            }
                          >
                            <span className="w-5 shrink-0 text-xs text-ink-mute">
                              {String.fromCharCode(65 + idx)}
                            </span>
                            <span>{t(a.l)}</span>
                          </button>
                        );
                      })}
                    </>
                  )}
                  {secMatches.length === 0 && actMatches.length === 0 && (
                    <div className="px-3 py-4 text-start text-[13px] text-ink-mute">
                      {t("No matching commands")}
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>

      {/* ── TOAST ── */}
      <KilnToast message={toast} />
    </>
  );
}
