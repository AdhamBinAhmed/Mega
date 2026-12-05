"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { FiArrowLeft, FiCheck, FiCode, FiDownload, FiLink, FiRefreshCw, FiRotateCcw, FiUpload } from "react-icons/fi";
import { DetentSwitch, KilnToast } from "@/app/components/kiln";
import { useLang } from "@/app/lib/i18n";
import {
  clearStored,
  decodeShare,
  encodeShare,
  exportJson,
  generateCode,
  hasBlobValues,
  importJson,
  isBlobUrl,
  loadStored,
  mountKey,
  sanitizeConfig,
  saveStored,
} from "@/app/lib/pro-designs/config";
import { GROUPS, defaultsFor, type Config, type ConfigValue, type DesignDef, type GroupId } from "@/app/lib/pro-designs/schemas";
import { DESIGN_BY_SLUG, type DesignSlug } from "@/app/lib/pro-designs/schemas";
import BottomSheet from "./BottomSheet";
import { ControlField, SMALL_BUTTON, FIELD } from "./Controls";
import { DesignRenderer, STAGE_BACKGROUNDS } from "./DesignPreview";
import "./i18n";

type StageBg = keyof typeof STAGE_BACKGROUNDS;

function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), ms);
    return () => window.clearTimeout(id);
  }, [value, ms]);
  return debounced;
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers / insecure origins: fall back to a hidden textarea.
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function initialConfig(design: DesignDef): Config {
  // URL config wins over localStorage, which wins over the defaults.
  const fromUrl = decodeShare(design, new URLSearchParams(window.location.search).get("c"));
  return fromUrl ?? loadStored(design) ?? defaultsFor(design);
}

export default function ProDesignEditor({ slug }: { slug: DesignSlug }) {
  const design = DESIGN_BY_SLUG[slug];
  const { t } = useLang();
  const reducedMotion = useReducedMotion();

  const [config, setConfig] = useState<Config>(() => initialConfig(design));
  const applied = useDebounced(config, 50);
  const [replay, setReplay] = useState(0);
  const [stageBg, setStageBg] = useState<StageBg>("dark");
  const [stageSize, setStageSize] = useState<"desktop" | "mobile">("desktop");
  const [openGroups, setOpenGroups] = useState<Set<GroupId>>(() => new Set(["content", "appearance", "media"]));
  const [confirmReset, setConfirmReset] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const importRef = useRef<HTMLInputElement>(null);

  const say = useCallback((message: string) => {
    setToast(null);
    window.clearTimeout(toastTimer.current);
    // Re-key so the same message twice still re-announces.
    window.requestAnimationFrame(() => setToast(message));
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const set = useCallback((key: string, value: ConfigValue) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  }, []);

  // Autosave (never blob: uploads or the camera switch; see portableDiff).
  useEffect(() => {
    saveStored(design, applied);
  }, [design, applied]);

  // Revoke object URLs from uploads once nothing references them, and all of
  // them when the editor unmounts.
  const owned = useRef(new Set<string>());
  useEffect(() => {
    const live = new Set([...Object.values(config), ...Object.values(applied)].filter(isBlobUrl));
    for (const url of live) owned.current.add(url);
    for (const url of owned.current) {
      if (!live.has(url)) {
        URL.revokeObjectURL(url);
        owned.current.delete(url);
      }
    }
  }, [config, applied]);
  useEffect(() => {
    const urls = owned.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const onContactClick = useCallback(() => say(t("Contact clicked")), [say, t]);
  const onWebcamError = useCallback(
    (error: Error) => {
      say(error?.message ? `${t("Camera unavailable")}: ${error.message}` : t("Camera unavailable"));
      setConfig((prev) => ({ ...prev, webcam: false }));
    },
    [say, t]
  );

  const groups = useMemo(
    () =>
      GROUPS.map((g) => ({ ...g, controls: design.controls.filter((c) => c.group === g.id) })).filter(
        (g) => g.controls.length > 0
      ),
    [design]
  );
  const code = useMemo(() => generateCode(design, config), [design, config]);
  const previewKey = `${replay}:${mountKey(design, applied)}`;

  const toggleGroup = (id: GroupId) =>
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  useEffect(() => {
    if (!confirmReset) return;
    const id = window.setTimeout(() => setConfirmReset(false), 4000);
    return () => window.clearTimeout(id);
  }, [confirmReset]);

  const reset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setConfirmReset(false);
    setConfig(defaultsFor(design));
    clearStored(design);
    setReplay((n) => n + 1);
    say(t("Reset to defaults"));
  };

  const applyPreset = (id: string) => {
    const preset = design.presets.find((p) => p.id === id);
    if (!preset) return;
    setConfig(sanitizeConfig(design, { ...defaultsFor(design), ...preset.values }));
    setReplay((n) => n + 1);
    say(`${t("Preset applied")}: ${t(preset.label)}`);
  };

  const share = async () => {
    const url = new URL(window.location.href);
    url.search = "";
    url.hash = "";
    url.searchParams.set("c", encodeShare(design, config));
    const ok = await copyText(url.toString());
    if (!ok) return say(t("Could not copy the link"));
    say(hasBlobValues(config) ? t("Link copied — uploaded files are not included") : t("Link copied"));
  };

  const copyCode = async () => {
    const ok = await copyText(code);
    say(ok ? t("Code copied") : t("Could not copy the code"));
  };

  const download = () => {
    const blob = new Blob([exportJson(design, config)], { type: "application/json" });
    const href = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = href;
    a.download = `${design.slug}.config.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(href), 1000);
    say(hasBlobValues(config) ? t("Exported — uploaded files are not included") : t("Config exported"));
  };

  const onImport = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 64 * 1024) return say(t("That file is too large."));
    const result = importJson(design, await file.text());
    if (!result.ok) return say(t(result.error));
    setConfig(result.config);
    setReplay((n) => n + 1);
    say(t("Config imported"));
  };

  const toolButton = `${SMALL_BUTTON} shrink-0`;

  const panelTitle = (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-base font-bold text-ink">{t("Controls")}</h2>
        <button type="button" onClick={reset} className={`${toolButton} ${confirmReset ? "border-volt text-ink" : ""}`}>
          <FiRotateCcw aria-hidden="true" />
          {confirmReset ? t("Confirm reset?") : t("Reset")}
        </button>
      </div>
      <label className="sr-only" htmlFor="pd-preset">
        {t("Presets")}
      </label>
      <select
        id="pd-preset"
        value=""
        onChange={(e) => applyPreset(e.target.value)}
        className={`${FIELD} cursor-pointer`}
      >
        <option value="" disabled>
          {t("Apply a preset…")}
        </option>
        {design.presets.map((p) => (
          <option key={p.id} value={p.id}>
            {t(p.label)}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-[1480px] px-[clamp(12px,3vw,40px)] pb-32 pt-24 lg:pb-16">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <Link
            href="/pro-designs"
            className="inline-flex min-h-11 items-center gap-2 font-sans text-[13px] font-semibold text-ink-dim hover:text-ink"
          >
            <FiArrowLeft aria-hidden="true" className="rtl:rotate-180" />
            {t("Pro Designs")}
          </Link>
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">{t(design.title)}</h1>
          <p className="mt-1 max-w-[60ch] font-sans text-sm text-ink-dim">{t(design.description)}</p>
        </div>
        <div className="flex max-w-full gap-2 overflow-x-auto pb-1">
          <button type="button" className={toolButton} onClick={() => setReplay((n) => n + 1)}>
            <FiRefreshCw aria-hidden="true" />
            {t("Replay intro")}
          </button>
          <button type="button" className={toolButton} onClick={copyCode}>
            <FiCode aria-hidden="true" />
            {t("Copy code")}
          </button>
          <button type="button" className={toolButton} onClick={share}>
            <FiLink aria-hidden="true" />
            {t("Share link")}
          </button>
          <button type="button" className={toolButton} onClick={download}>
            <FiDownload aria-hidden="true" />
            {t("Export JSON")}
          </button>
          <button type="button" className={toolButton} onClick={() => importRef.current?.click()}>
            <FiUpload aria-hidden="true" />
            {t("Import JSON")}
          </button>
          <input
            ref={importRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              void onImport(file);
            }}
          />
        </div>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Preview */}
        <section aria-label={t("Preview")} className="min-w-0 flex-1 lg:sticky lg:top-24">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <DetentSwitch
              ariaLabel={t("Preview background")}
              value={stageBg}
              onChange={(v) => setStageBg(v as StageBg)}
              options={[
                { value: "dark", label: t("Dark") },
                { value: "light", label: t("Light") },
                { value: "brand", label: t("Brand") },
              ]}
            />
            <DetentSwitch
              ariaLabel={t("Preview size")}
              value={stageSize}
              onChange={(v) => setStageSize(v as "desktop" | "mobile")}
              options={[
                { value: "desktop", label: t("Desktop") },
                { value: "mobile", label: t("Mobile") },
              ]}
            />
          </div>
          {reducedMotion ? (
            <p className="mb-3 border-s-2 border-volt ps-3 font-sans text-xs text-ink-dim">
              {t("Reduced motion is on in your system settings, so intros, tilt and the breeze are turned down.")}
            </p>
          ) : null}
          <div
            className="relative flex h-[62vh] min-h-[480px] items-center justify-center overflow-hidden border border-seam lg:h-[70vh] lg:min-h-[520px]"
            style={STAGE_BACKGROUNDS[stageBg]}
          >
            <div
              className={[
                "flex h-full w-full items-center justify-center",
                stageSize === "mobile" ? "max-w-[390px] border-x border-dashed border-seam-strong" : "",
              ].join(" ")}
            >
              <DesignRenderer
                key={previewKey}
                design={design}
                config={applied}
                onContactClick={onContactClick}
                onWebcamError={onWebcamError}
              />
            </div>
          </div>
        </section>

        {/* Controls: bottom sheet on phones, sticky sidebar on desktop */}
        <BottomSheet title={panelTitle}>
          {groups.map((group) => {
            const open = openGroups.has(group.id);
            return (
              <div key={group.id} className="border-b border-seam">
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={`pd-group-${group.id}`}
                  onClick={() => toggleGroup(group.id)}
                  className="flex min-h-12 w-full items-center justify-between gap-3 font-sans text-[12px] font-bold uppercase tracking-[0.08em] text-ink-dim hover:text-ink"
                >
                  {t(group.label)}
                  <span aria-hidden="true" className="font-mono text-base text-volt-ink">
                    {open ? "−" : "+"}
                  </span>
                </button>
                <div id={`pd-group-${group.id}`} hidden={!open} className="flex flex-col gap-5 pb-5">
                  {group.controls.map((control) => (
                    <ControlField
                      key={control.key}
                      control={control}
                      value={config[control.key]}
                      onChange={(value) => set(control.key, value)}
                    />
                  ))}
                </div>
              </div>
            );
          })}

          <div className="pt-4">
            <button type="button" className={`${SMALL_BUTTON} w-full`} aria-expanded={showCode} onClick={() => setShowCode((s) => !s)}>
              <FiCode aria-hidden="true" />
              {showCode ? t("Hide code") : t("View code")}
            </button>
            {showCode ? (
              <div className="relative mt-3">
                <pre dir="ltr" className="max-h-80 overflow-auto border border-seam bg-recess p-3 font-mono text-[12px] leading-relaxed text-ink-dim">
                  <code>{code}</code>
                </pre>
                <button
                  type="button"
                  onClick={copyCode}
                  className="absolute end-2 top-2 inline-flex min-h-9 items-center gap-1 border border-seam bg-plate px-2 font-sans text-xs font-semibold text-ink"
                >
                  <FiCheck aria-hidden="true" />
                  {t("Copy")}
                </button>
              </div>
            ) : null}
            <p className="mt-6 font-sans text-xs leading-relaxed text-ink-mute">
              {t("Your changes are saved in this browser only. Uploaded files never leave your device.")}
            </p>
          </div>
        </BottomSheet>
      </div>

      <KilnToast message={toast} />
    </div>
  );
}
