"use client";

import { useEffect, useMemo, useState } from "react";
import { FiRefreshCw, FiRotateCcw } from "react-icons/fi";
import { useReducedMotion } from "framer-motion";
import { useLang } from "@/app/lib/i18n";
import {
  readStored,
  resolveConfig,
  sanitizeOverrides,
  toStored,
  type ProfileIdentity,
  type StoredCardDesign,
} from "@/app/lib/pro-designs/config";
import { DESIGNS, GROUPS, type Config, type ConfigValue, type GroupId } from "@/app/lib/pro-designs/schemas";
import { ControlField, FIELD, MediaUploadContext, SMALL_BUTTON, type MediaUploader } from "./Controls";
import { useWebglSupport } from "./DesignPreview";
import "./i18n";

function DesignOption({
  checked,
  title,
  tagline,
  onSelect,
}: {
  checked: boolean;
  title: string;
  tagline: string;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onSelect}
      className={[
        "flex min-h-16 flex-col items-start justify-center gap-1 border px-3 py-2.5 text-start transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-ink",
        checked ? "border-volt bg-recess" : "border-seam bg-plate hover:border-seam-strong",
      ].join(" ")}
    >
      <span className="font-sans text-[13px] font-semibold text-ink">{title}</span>
      {tagline ? <span className="font-sans text-xs text-ink-mute">{tagline}</span> : null}
    </button>
  );
}

/**
 * Dashboard section for picking and customizing the portfolio card design.
 * Saves `cardDesign: { slug, config }` (overrides only) through onChange;
 * the session (webcam) never leaves the dashboard.
 */
export default function CardDesignEditor({
  value,
  onChange,
  identity,
  session,
  onSessionChange,
  onReplay,
  uploader,
}: {
  value: StoredCardDesign | null;
  onChange: (next: StoredCardDesign | null) => void;
  identity: ProfileIdentity;
  session: Config;
  onSessionChange: (next: Config) => void;
  onReplay: () => void;
  uploader: MediaUploader;
}) {
  const { t } = useLang();
  const reducedMotion = useReducedMotion();
  const parsed = useMemo(() => readStored(value), [value]);
  const design = parsed?.design ?? null;
  const overrides = useMemo(() => parsed?.overrides ?? {}, [parsed]);
  const resolved = useMemo(
    () => (design ? { ...resolveConfig(design, overrides, identity), ...session } : null),
    [design, overrides, identity, session]
  );
  const supported = useWebglSupport(design?.needs ?? null);
  const [openGroups, setOpenGroups] = useState<Set<GroupId>>(() => new Set(["content", "appearance"]));
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!confirmReset) return;
    const id = window.setTimeout(() => setConfirmReset(false), 4000);
    return () => window.clearTimeout(id);
  }, [confirmReset]);

  const groups = useMemo(
    () =>
      design
        ? GROUPS.map((g) => ({ ...g, controls: design.controls.filter((c) => c.group === g.id) })).filter(
            (g) => g.controls.length > 0
          )
        : [],
    [design]
  );

  const setProp = (key: string, next: ConfigValue) => {
    if (!design) return;
    const control = design.controls.find((c) => c.key === key);
    if (control?.sessionOnly) {
      onSessionChange({ ...session, [key]: next });
      return;
    }
    onChange(toStored(design, { ...overrides, [key]: next }));
  };

  const pick = (slug: StoredCardDesign["slug"] | null) => {
    onSessionChange({});
    onChange(slug ? { slug, config: {} } : null);
  };

  return (
    <div className="flex flex-col gap-5">
      <div role="radiogroup" aria-label={t("Card design")} className="grid grid-cols-2 gap-2">
        <DesignOption checked={!design} title={t("None")} tagline={t("Just the profile")} onSelect={() => pick(null)} />
        {DESIGNS.map((d) => (
          <DesignOption
            key={d.slug}
            checked={design?.slug === d.slug}
            title={t(d.title)}
            tagline={t(d.tagline)}
            onSelect={() => pick(d.slug)}
          />
        ))}
      </div>

      {design && resolved ? (
        <>
          <p className="font-sans text-xs leading-relaxed text-ink-dim">
            {t(design.description)} {t("It appears as a hero above your profile.")}
          </p>
          {supported === false && design.needs ? (
            <p role="status" className="border-s-2 border-[#f87171] ps-3 font-sans text-xs text-ink-dim">
              {t("This browser has WebGL turned off, so the preview can't render it. Visitors with WebGL will still see it.")}
            </p>
          ) : null}
          {reducedMotion ? (
            <p className="border-s-2 border-volt ps-3 font-sans text-xs text-ink-dim">
              {t("Reduced motion is on in your system settings, so intros, tilt and the breeze are turned down.")}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <label className="sr-only" htmlFor="card-design-preset">
              {t("Presets")}
            </label>
            <select
              id="card-design-preset"
              value=""
              onChange={(e) => {
                const preset = design.presets.find((p) => p.id === e.target.value);
                if (preset) {
                  onChange(toStored(design, sanitizeOverrides(design, preset.values)));
                  onReplay();
                }
              }}
              className={`${FIELD} min-w-0 flex-1 basis-48 cursor-pointer`}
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
            <button type="button" className={SMALL_BUTTON} onClick={onReplay}>
              <FiRefreshCw aria-hidden="true" />
              {t("Replay intro")}
            </button>
            <button
              type="button"
              className={`${SMALL_BUTTON} ${confirmReset ? "border-volt text-ink" : ""}`}
              onClick={() => {
                if (!confirmReset) return setConfirmReset(true);
                setConfirmReset(false);
                onSessionChange({});
                onChange({ slug: design.slug, config: {} });
                onReplay();
              }}
            >
              <FiRotateCcw aria-hidden="true" />
              {confirmReset ? t("Confirm reset?") : t("Reset")}
            </button>
          </div>

          <MediaUploadContext.Provider value={uploader}>
            <div className="border-t border-seam">
              {groups.map((group) => {
                const open = openGroups.has(group.id);
                const panelId = `card-design-${group.id}`;
                return (
                  <div key={group.id} className="border-b border-seam">
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-controls={panelId}
                      onClick={() =>
                        setOpenGroups((prev) => {
                          const next = new Set(prev);
                          if (next.has(group.id)) next.delete(group.id);
                          else next.add(group.id);
                          return next;
                        })
                      }
                      className="flex min-h-12 w-full items-center justify-between gap-3 font-sans text-[12px] font-bold uppercase tracking-[0.08em] text-ink-dim hover:text-ink"
                    >
                      {t(group.label)}
                      <span aria-hidden="true" className="font-mono text-base text-volt-ink">
                        {open ? "−" : "+"}
                      </span>
                    </button>
                    <div id={panelId} hidden={!open} className="flex flex-col gap-5 pb-5">
                      {group.controls.map((control) => {
                        const linked = control.key in design.identity && !(control.key in overrides);
                        return (
                          <ControlField
                            key={control.key}
                            control={linked ? { ...control, hint: "Follows your profile until you change it." } : control}
                            value={resolved[control.key]}
                            onChange={(next) => setProp(control.key, next)}
                          />
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </MediaUploadContext.Provider>
        </>
      ) : null}
    </div>
  );
}

