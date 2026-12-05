"use client";

import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { DetentSwitch } from "@/app/components/kiln";
import { useLang } from "@/app/lib/i18n";
import { safeMediaUrl, isBlobUrl } from "@/app/lib/pro-designs/config";
import type {
  ColorControl,
  ConfigValue,
  Control,
  MediaControl,
  NumberControl,
  SelectControl,
  SizeControl,
  TextControl,
} from "@/app/lib/pro-designs/schemas";

/**
 * Where uploads go. The dashboard provides one that uploads to Cloudinary and
 * returns an https URL that can be saved; without it, uploads become in-tab
 * blob: URLs (preview only).
 */
export type MediaUploader = (file: File, kind: "image" | "video") => Promise<string>;
export const MediaUploadContext = createContext<MediaUploader | null>(null);

const FIELD =
  "min-h-11 w-full border border-seam bg-recess px-3 font-sans text-sm text-ink outline-none transition-colors placeholder:text-ink-mute focus-visible:border-volt focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-volt-ink";
const SMALL_BUTTON =
  "inline-flex min-h-11 items-center justify-center gap-1.5 border border-seam bg-plate px-3 font-sans text-[13px] font-semibold text-ink-dim transition-colors hover:border-seam-strong hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-ink disabled:opacity-45";

export function FieldShell({
  label,
  htmlFor,
  hint,
  error,
  aside,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string | null;
  aside?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useLang();
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={htmlFor} className="font-sans text-[13px] font-semibold text-ink">
          {t(label)}
        </label>
        {aside}
      </div>
      {children}
      {hint ? <p className="font-sans text-xs leading-relaxed text-ink-mute">{t(hint)}</p> : null}
      {error ? (
        <p role="alert" className="font-sans text-xs leading-relaxed text-[#f87171]">
          {t(error)}
        </p>
      ) : null}
    </div>
  );
}

type OnChange = (value: ConfigValue) => void;

function TextField({ control, value, onChange }: { control: TextControl; value: string; onChange: OnChange }) {
  const id = useId();
  return (
    <FieldShell label={control.label} htmlFor={id} hint={control.hint}>
      <input
        id={id}
        type="text"
        value={value}
        maxLength={control.maxLength ?? 120}
        onChange={(e) => onChange(e.target.value)}
        className={FIELD}
        dir="auto"
      />
    </FieldShell>
  );
}

function decimals(step: number) {
  const s = String(step);
  return s.includes(".") ? s.split(".")[1].length : 0;
}

function NumberField({ control, value, onChange }: { control: NumberControl; value: number; onChange: OnChange }) {
  const id = useId();
  const { t } = useLang();
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? value.toFixed(decimals(control.step));
  const commit = (text: string) => {
    const n = Number(text);
    if (text.trim() !== "" && Number.isFinite(n)) onChange(Math.min(control.max, Math.max(control.min, n)));
    setDraft(null);
  };
  return (
    <FieldShell
      label={control.label}
      htmlFor={id}
      hint={control.hint}
      aside={
        <input
          type="text"
          inputMode="decimal"
          aria-label={`${t(control.label)} ${t("value")}`}
          value={shown}
          onChange={(e) => {
            setDraft(e.target.value);
            const n = Number(e.target.value);
            if (e.target.value.trim() !== "" && Number.isFinite(n) && n >= control.min && n <= control.max) onChange(n);
          }}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit((e.target as HTMLInputElement).value);
          }}
          className="min-h-9 w-20 border border-seam bg-recess px-2 text-end font-mono text-[13px] tabular-nums text-ink outline-none focus-visible:border-volt"
        />
      }
    >
      <input
        id={id}
        type="range"
        min={control.min}
        max={control.max}
        step={control.step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-11 w-full cursor-pointer accent-[var(--volt)]"
      />
    </FieldShell>
  );
}

function SwitchField({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  const id = useId();
  const { t } = useLang();
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-4">
        <label htmlFor={id} className="cursor-pointer font-sans text-[13px] font-semibold text-ink">
          {t(label)}
        </label>
        <button
          id={id}
          type="button"
          role="switch"
          aria-checked={checked}
          onClick={() => onChange(!checked)}
          className="relative inline-flex min-h-11 min-w-12 shrink-0 items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-ink"
        >
          <span
            aria-hidden="true"
            className={[
              "flex h-[26px] w-12 items-center rounded-[4px] border px-[3px] transition-colors duration-150 motion-reduce:transition-none",
              checked ? "border-volt bg-volt" : "border-seam-strong bg-recess",
            ].join(" ")}
          >
            <span
              className={[
                "h-[18px] w-[18px] rounded-[2px] transition-transform duration-150 motion-reduce:transition-none",
                checked ? "bg-on-volt ltr:translate-x-[22px] rtl:-translate-x-[22px]" : "bg-ink-dim",
              ].join(" ")}
            />
          </span>
        </button>
      </div>
      {hint ? <p className="font-sans text-xs leading-relaxed text-ink-mute">{t(hint)}</p> : null}
    </div>
  );
}

function SelectField({ control, value, onChange }: { control: SelectControl; value: string; onChange: OnChange }) {
  const id = useId();
  const { t } = useLang();
  if (control.options.length <= 3) {
    return (
      <FieldShell label={control.label} hint={control.hint}>
        <DetentSwitch
          ariaLabel={t(control.label)}
          value={value}
          onChange={onChange}
          options={control.options.map((o) => ({ value: o, label: t(o) }))}
          className="w-full"
        />
      </FieldShell>
    );
  }
  return (
    <FieldShell label={control.label} htmlFor={id} hint={control.hint}>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={`${FIELD} cursor-pointer`}>
        {control.options.map((o) => (
          <option key={o} value={o}>
            {t(o)}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

function ColorField({
  control,
  value,
  onChange,
}: {
  control: ColorControl;
  value: string | undefined;
  onChange: OnChange;
}) {
  const id = useId();
  const { t } = useLang();
  const [draft, setDraft] = useState<string | null>(null);
  const on = value !== undefined;
  const current = value ?? control.seed ?? "#000000";
  return (
    <FieldShell
      label={control.label}
      htmlFor={id}
      hint={control.hint}
      aside={
        control.optional ? (
          <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 font-sans text-xs font-semibold text-ink-dim">
            <input
              type="checkbox"
              checked={on}
              onChange={(e) => onChange(e.target.checked ? current : undefined)}
              className="h-4 w-4 accent-[var(--volt)]"
            />
            {t("Set")}
          </label>
        ) : null
      }
    >
      <div className={["flex items-center gap-2", on ? "" : "opacity-45"].join(" ")}>
        <input
          id={id}
          type="color"
          value={current.length === 4 ? `#${[...current.slice(1)].map((d) => d + d).join("")}` : current}
          disabled={!on}
          onChange={(e) => onChange(e.target.value)}
          aria-label={t(control.label)}
          className="h-11 w-14 shrink-0 cursor-pointer border border-seam bg-recess p-1 disabled:cursor-not-allowed"
        />
        <input
          type="text"
          value={draft ?? (on ? current : t("none"))}
          disabled={!on}
          aria-label={`${t(control.label)} hex`}
          onChange={(e) => {
            setDraft(e.target.value);
            if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(e.target.value)) onChange(e.target.value.toLowerCase());
          }}
          onBlur={() => setDraft(null)}
          spellCheck={false}
          dir="ltr"
          className={`${FIELD} font-mono uppercase`}
        />
      </div>
    </FieldShell>
  );
}

/**
 * Loads a URL the way the component will. For CORS-loaded fields a failure is
 * retried without crossOrigin, to tell a CORS block from a broken link.
 */
function probeMedia(kind: "image" | "video", url: string, cors: boolean): Promise<null | "cors" | "broken"> {
  const load = (withCors: boolean) =>
    new Promise<boolean>((resolve) => {
      const el = kind === "image" ? new Image() : document.createElement("video");
      if (withCors) el.crossOrigin = "anonymous";
      const done = (ok: boolean) => {
        el.removeAttribute("src");
        resolve(ok);
      };
      if (el instanceof HTMLImageElement) {
        el.onload = () => done(true);
        el.onerror = () => done(false);
      } else {
        el.preload = "metadata";
        el.muted = true;
        el.onloadedmetadata = () => done(true);
        el.onerror = () => done(false);
      }
      el.src = url;
    });
  return load(cors).then(async (ok) => {
    if (ok) return null;
    if (!cors) return "broken";
    return (await load(false)) ? "cors" : "broken";
  });
}

function MediaField({
  control,
  value,
  onChange,
}: {
  control: MediaControl;
  value: string | undefined;
  onChange: OnChange;
}) {
  const id = useId();
  const { t } = useLang();
  const fileRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const uploader = useContext(MediaUploadContext);
  const empty = control.default === "" ? "" : undefined;
  const isUpload = isBlobUrl(value);

  // Re-check whatever URL is applied (presets, share links, pasted values).
  useEffect(() => {
    if (!value || isUpload) return;
    let live = true;
    probeMedia(control.kind, value, !!control.cors).then((problem) => {
      if (!live) return;
      setError(
        problem === "cors"
          ? "This image host blocks cross-origin use; upload the file instead."
          : problem === "broken"
            ? control.kind === "video"
              ? "This video could not be loaded."
              : "This image could not be loaded."
            : null
      );
    });
    return () => {
      live = false;
    };
  }, [value, isUpload, control.kind, control.cors]);

  const applyUrl = (text: string) => {
    setDraft(null);
    if (!text.trim()) {
      setError(null);
      onChange(empty);
      return;
    }
    const safe = safeMediaUrl(text);
    if (!safe || isBlobUrl(safe)) {
      setError("Use an http(s) link, or upload a file.");
      return;
    }
    setError(null);
    onChange(safe);
  };

  return (
    <FieldShell label={control.label} htmlFor={id} hint={control.hint} error={error}>
      <div className="flex items-stretch gap-2">
        <span className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden border border-seam bg-recess">
          {value ? (
            control.kind === "image" ? (
              // eslint-disable-next-line @next/next/no-img-element -- user-supplied preview thumbnail
              <img src={value} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="font-mono text-[10px] text-ink-dim">MP4</span>
            )
          ) : (
            <span aria-hidden="true" className="h-px w-5 rotate-45 bg-seam-strong" />
          )}
        </span>
        <input
          id={id}
          type="url"
          inputMode="url"
          placeholder={t("Paste a link…")}
          value={draft ?? (isUpload ? t("Uploaded file") : (value ?? ""))}
          readOnly={isUpload && draft === null}
          onFocus={() => {
            if (isUpload) setDraft("");
          }}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={(e) => {
            // Compare against the applied value rather than relying on the
            // draft state, which may not have re-rendered yet (paste + blur).
            if (isUpload && draft === null) return;
            if (draft !== null || e.target.value !== (value ?? "")) applyUrl(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") applyUrl((e.target as HTMLInputElement).value);
            if (e.key === "Escape") setDraft(null);
          }}
          spellCheck={false}
          dir="ltr"
          className={`${FIELD} min-w-0 flex-1`}
        />
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          className={`${SMALL_BUTTON} flex-1`}
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
        >
          {uploading ? t("Uploading…") : t("Upload")}
        </button>
        <button
          type="button"
          className={SMALL_BUTTON}
          disabled={!value}
          onClick={() => {
            setDraft(null);
            setError(null);
            onChange(empty);
          }}
        >
          {t("Clear")}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept={control.kind === "image" ? "image/*" : "video/*"}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            if (!file.type.startsWith(`${control.kind}/`)) {
              setError(control.kind === "image" ? "Choose an image file." : "Choose a video file.");
              return;
            }
            setError(null);
            setDraft(null);
            if (!uploader) {
              // Preview-only fallback; the owning editor revokes it.
              onChange(URL.createObjectURL(file));
              return;
            }
            if (file.size > 20 * 1024 * 1024) {
              setError("That file is too large (20 MB max).");
              return;
            }
            setUploading(true);
            uploader(file, control.kind)
              .then((url) => {
                const safe = safeMediaUrl(url);
                if (safe) onChange(safe);
                else setError("The upload failed. Try again.");
              })
              .catch(() => setError("The upload failed. Try again."))
              .finally(() => setUploading(false));
          }}
        />
      </div>
    </FieldShell>
  );
}

function SizeField({ control, value, onChange }: { control: SizeControl; value: number | string; onChange: OnChange }) {
  const id = useId();
  const { t } = useLang();
  const percent = typeof value === "string";
  const amount = percent ? Number.parseFloat(value) : value;
  const [draft, setDraft] = useState<string | null>(null);
  const commit = (text: string) => {
    setDraft(null);
    const n = Number(text);
    if (!Number.isFinite(n) || text.trim() === "") return;
    onChange(percent ? `${Math.min(100, Math.max(5, n))}%` : Math.min(control.maxPx, Math.max(40, Math.round(n))));
  };
  return (
    <FieldShell label={control.label} htmlFor={id} hint={control.hint}>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          value={draft ?? String(amount)}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit((e.target as HTMLInputElement).value);
          }}
          dir="ltr"
          className={`${FIELD} min-w-0 flex-1 font-mono tabular-nums`}
        />
        <DetentSwitch
          ariaLabel={`${t(control.label)} ${t("unit")}`}
          value={percent ? "%" : "px"}
          onChange={(unit) => {
            if (unit === "%" && !percent) onChange("100%");
            if (unit === "px" && percent) onChange(control.default);
          }}
          options={[
            { value: "px", label: "px" },
            { value: "%", label: "%" },
          ]}
        />
      </div>
    </FieldShell>
  );
}

export function ControlField({
  control,
  value,
  onChange,
}: {
  control: Control;
  value: ConfigValue;
  onChange: OnChange;
}) {
  switch (control.kind) {
    case "text":
      return <TextField control={control} value={String(value ?? "")} onChange={onChange} />;
    case "number":
      return <NumberField control={control} value={typeof value === "number" ? value : control.default} onChange={onChange} />;
    case "boolean":
      return <SwitchField label={control.label} hint={control.hint} checked={!!value} onChange={onChange} />;
    case "select":
      return <SelectField control={control} value={String(value ?? control.default)} onChange={onChange} />;
    case "color":
      return <ColorField control={control} value={typeof value === "string" ? value : undefined} onChange={onChange} />;
    case "image":
    case "video":
      return <MediaField control={control} value={typeof value === "string" && value ? value : undefined} onChange={onChange} />;
    case "size":
      return (
        <SizeField
          control={control}
          value={typeof value === "number" || typeof value === "string" ? value : control.default}
          onChange={onChange}
        />
      );
  }
}

export { SwitchField, SMALL_BUTTON, FIELD };
