// app/components/kiln/KilnInput.tsx

import {
  useId,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";

interface KilnFieldMeta {
  label: string;
  hint?: string;
  error?: string;
  containerClassName?: string;
}

export interface KilnInputProps
  extends KilnFieldMeta,
    InputHTMLAttributes<HTMLInputElement> {}

export interface KilnTextareaProps
  extends KilnFieldMeta,
    TextareaHTMLAttributes<HTMLTextAreaElement> {}

export interface KilnSelectProps
  extends KilnFieldMeta,
    SelectHTMLAttributes<HTMLSelectElement> {}

function fieldControlClasses(hasError: boolean, extra?: string): string {
  return [
    "w-full rounded-[6px] bg-recess font-sans text-base sm:text-[15px] text-ink text-start placeholder:text-ink-mute transition-colors duration-150 motion-reduce:transition-none",
    "disabled:opacity-50 disabled:cursor-not-allowed",
    hasError
      ? "border-2 border-status-err focus:bg-canvas focus-visible:outline-2 focus-visible:outline-status-err focus-visible:outline-offset-[2px]"
      : "border-[1.5px] border-seam hover:border-seam-strong focus:bg-canvas focus:border-volt-ink focus:outline-2 focus:outline-volt-ink focus:-outline-offset-2",
    extra,
  ]
    .filter(Boolean)
    .join(" ");
}

function ErrorBadge({ id, message }: { id: string; message: string }) {
  return (
    <p
      id={id}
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
      <span>{message}</span>
    </p>
  );
}

export function KilnInput({
  label,
  hint,
  error,
  containerClassName,
  className,
  id,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ...rest
}: KilnInputProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy =
    [ariaDescribedBy, errorId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={["flex flex-col", containerClassName].filter(Boolean).join(" ")}>
      <label
        htmlFor={fieldId}
        className="mb-1.5 block font-sans text-sm font-semibold text-ink text-start"
      >
        {label}
      </label>
      <input
        id={fieldId}
        aria-invalid={error ? true : ariaInvalid}
        aria-describedby={describedBy}
        className={fieldControlClasses(Boolean(error), ["h-11 px-3.5", className].filter(Boolean).join(" "))}
        {...rest}
      />
      {error && errorId && <ErrorBadge id={errorId} message={error} />}
      {hint && hintId && (
        <p id={hintId} className="mt-1.5 font-sans text-xs text-ink-mute text-start">
          {hint}
        </p>
      )}
    </div>
  );
}

export function KilnTextarea({
  label,
  hint,
  error,
  containerClassName,
  className,
  id,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ...rest
}: KilnTextareaProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy =
    [ariaDescribedBy, errorId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={["flex flex-col", containerClassName].filter(Boolean).join(" ")}>
      <label
        htmlFor={fieldId}
        className="mb-1.5 block font-sans text-sm font-semibold text-ink text-start"
      >
        {label}
      </label>
      <textarea
        id={fieldId}
        aria-invalid={error ? true : ariaInvalid}
        aria-describedby={describedBy}
        className={fieldControlClasses(
          Boolean(error),
          ["min-h-[108px] resize-y px-3.5 py-2.5", className]
            .filter(Boolean)
            .join(" ")
        )}
        {...rest}
      />
      {error && errorId && <ErrorBadge id={errorId} message={error} />}
      {hint && hintId && (
        <p id={hintId} className="mt-1.5 font-sans text-xs text-ink-mute text-start">
          {hint}
        </p>
      )}
    </div>
  );
}

export function KilnSelect({
  label,
  hint,
  error,
  containerClassName,
  className,
  id,
  children,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ...rest
}: KilnSelectProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy =
    [ariaDescribedBy, errorId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={["flex flex-col", containerClassName].filter(Boolean).join(" ")}>
      <label
        htmlFor={fieldId}
        className="mb-1.5 block font-sans text-sm font-semibold text-ink text-start"
      >
        {label}
      </label>
      <div className="relative">
        <select
          id={fieldId}
          aria-invalid={error ? true : ariaInvalid}
          aria-describedby={describedBy}
          className={fieldControlClasses(
            Boolean(error),
            ["h-11 appearance-none ps-3.5 pe-10", className]
              .filter(Boolean)
              .join(" ")
          )}
          {...rest}
        >
          {children}
        </select>
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-ink-dim"
        >
          <path
            d="M4 6L8 10L12 6"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="square"
          />
        </svg>
      </div>
      {error && errorId && <ErrorBadge id={errorId} message={error} />}
      {hint && hintId && (
        <p id={hintId} className="mt-1.5 font-sans text-xs text-ink-mute text-start">
          {hint}
        </p>
      )}
    </div>
  );
}
