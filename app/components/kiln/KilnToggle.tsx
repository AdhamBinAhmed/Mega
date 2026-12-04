// app/components/kiln/KilnToggle.tsx
"use client";

import { useId } from "react";

export interface KilnToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  id?: string;
  disabled?: boolean;
  className?: string;
}

export function KilnToggle({
  checked,
  onChange,
  label,
  description,
  id,
  disabled = false,
  className,
}: KilnToggleProps) {
  const generatedId = useId();
  const switchId = id ?? generatedId;
  const labelId = `${switchId}-label`;
  const descId = description ? `${switchId}-desc` : undefined;

  return (
    <div
      className={[
        "flex items-center justify-between gap-4",
        disabled && "opacity-45",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="min-w-0 flex-1 text-start">
        <label
          id={labelId}
          htmlFor={switchId}
          className={[
            "block font-sans text-sm font-semibold text-ink select-none",
            disabled ? "cursor-not-allowed" : "cursor-pointer",
          ].join(" ")}
        >
          {label}
        </label>
        {description && (
          <p id={descId} className="mt-0.5 font-sans text-xs text-ink-dim">
            {description}
          </p>
        )}
      </div>

      <button
        id={switchId}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={descId}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={[
          "relative inline-flex min-h-[44px] min-w-[48px] shrink-0 items-center justify-center rounded-[4px]",
          "focus-visible:outline-2 focus-visible:outline-volt-ink focus-visible:outline-offset-[3px]",
          disabled ? "cursor-not-allowed" : "cursor-pointer",
        ].join(" ")}
      >
        <span
          aria-hidden="true"
          className={[
            "relative flex h-[26px] w-12 items-center rounded-[4px] border px-[3px] transition-colors duration-[140ms] ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none",
            checked
              ? "border-volt bg-volt"
              : "border-seam-strong bg-recess",
          ].join(" ")}
        >
          <span
            className={[
              "h-[18px] w-[18px] rounded-[2px] transition-[transform,background-color] duration-[140ms] ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none",
              checked
                ? "ltr:translate-x-[22px] rtl:-translate-x-[22px] bg-on-volt"
                : "translate-x-0 bg-ink-dim",
            ].join(" ")}
          />
        </span>
      </button>
    </div>
  );
}
