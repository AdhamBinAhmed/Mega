// app/components/kiln/KilnDropzone.tsx
"use client";

import { useId, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { useLang } from "@/app/lib/i18n";
import { DataToken } from "./DataToken";

export interface KilnDropzoneProps {
  onFile: (file: File) => void;
  accept?: string;
  maxMb?: number;
  previewUrl?: string | null;
  label: string;
  hint?: string;
  dragging?: boolean;
  className?: string;
}

function isSafePreviewUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  return (
    url.startsWith("https://") ||
    url.startsWith("http://") ||
    url.startsWith("blob:") ||
    url.startsWith("data:image/") ||
    url.startsWith("/")
  );
}

function matchesAccept(file: File, accept?: string): boolean {
  if (!accept) return true;
  const rules = accept
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  if (rules.length === 0) return true;

  const mime = file.type.toLowerCase();
  const name = file.name.toLowerCase();

  return rules.some((rule) => {
    if (rule === "*/*") return true;
    if (rule.endsWith("/*")) {
      return mime.startsWith(rule.slice(0, -1));
    }
    if (rule.startsWith(".")) {
      return name.endsWith(rule);
    }
    return mime === rule;
  });
}

export function KilnDropzone({
  onFile,
  accept,
  maxMb = 10,
  previewUrl,
  label,
  hint,
  dragging = false,
  className,
}: KilnDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const { t } = useLang();
  const [isDragActive, setIsDragActive] = useState(false);
  const [validationErrorKind, setValidationErrorKind] = useState<
    "type" | "size" | null
  >(null);

  const activeDrag = Boolean(dragging || isDragActive);
  const validationError =
    validationErrorKind === "type"
      ? t("Unsupported file type.")
      : validationErrorKind === "size"
        ? `${t("File exceeds the maximum size.")} (${maxMb} MB)`
        : null;

  const validateAndEmit = (file: File | undefined) => {
    if (!file) return;
    if (!matchesAccept(file, accept)) {
      setValidationErrorKind("type");
      return;
    }
    if (maxMb && file.size > maxMb * 1024 * 1024) {
      setValidationErrorKind("size");
      return;
    }
    setValidationErrorKind(null);
    onFile(file);
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    validateAndEmit(file);
    e.currentTarget.value = "";
  };

  const handleDragEnter = (e: DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(true);
  };

  const handleDragOver = (e: DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragActive) setIsDragActive(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    const file = e.dataTransfer.files?.[0];
    validateAndEmit(file);
  };

  const validPreview = isSafePreviewUrl(previewUrl) ? previewUrl : null;

  return (
    <div className={["flex flex-col", className].filter(Boolean).join(" ")}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        tabIndex={-1}
        aria-hidden="true"
        onChange={handleInputChange}
        className="sr-only"
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        aria-describedby={validationError ? errorId : undefined}
        className={[
          "group flex min-h-[120px] w-full cursor-pointer items-center justify-between gap-4 rounded-[8px] border-[1.5px] border-dashed p-4 text-start transition-colors duration-150 motion-reduce:transition-none",
          "focus-visible:outline-2 focus-visible:outline-volt-ink focus-visible:outline-offset-[3px]",
          activeDrag
            ? "border-volt-ink bg-plate"
            : validationError
              ? "border-status-err bg-recess"
              : "border-seam-strong bg-recess [@media(hover:hover)]:hover:border-ink-dim [@media(hover:hover)]:hover:bg-plate",
        ].join(" ")}
      >
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          {validPreview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={validPreview}
              alt=""
              className="chamfer-sm h-14 w-14 shrink-0 border border-seam bg-plate object-cover"
            />
          ) : (
            <span
              aria-hidden="true"
              className={[
                "chamfer-sm flex h-12 w-12 shrink-0 items-center justify-center bg-plate transition-colors duration-150 motion-reduce:transition-none",
                activeDrag
                  ? "text-volt-ink"
                  : "text-ink-dim [@media(hover:hover)]:group-hover:text-ink",
              ].join(" ")}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
              >
                <path
                  d="M10 13V4M10 4L6.5 7.5M10 4L13.5 7.5"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="square"
                />
                <path
                  d="M3.5 13.5V16H16.5V13.5"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="square"
                />
              </svg>
            </span>
          )}

          <div className="min-w-0 flex-1">
            <span className="block font-sans text-sm font-semibold text-ink">
              {label}
            </span>
            {hint && (
              <span className="mt-1 block font-sans text-xs text-ink-dim">
                {hint}
              </span>
            )}
          </div>
        </div>

        <DataToken className="shrink-0">≤ {maxMb} MB</DataToken>
      </button>

      {validationError && (
        <p
          id={errorId}
          role="alert"
          className="mt-1.5 flex items-center gap-1.5 font-sans text-xs font-medium text-status-err text-start"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <path
              d="M8 1.75L14.5 13.25H1.5L8 1.75Z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="miter"
            />
            <path
              d="M8 6V9.25"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="square"
            />
            <rect x="7.25" y="10.75" width="1.5" height="1.5" fill="currentColor" />
          </svg>
          <span>{validationError}</span>
        </p>
      )}
    </div>
  );
}
