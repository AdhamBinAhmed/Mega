// app/components/kiln/DetentSwitch.tsx
"use client";

import { useId, useRef, type KeyboardEvent } from "react";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { useLang } from "@/app/lib/i18n";

export interface DetentOption {
  value: string;
  label: string;
}

export interface DetentSwitchProps {
  options: DetentOption[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  className?: string;
}

export function DetentSwitch({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: DetentSwitchProps) {
  const indicatorId = useId();
  const prefersReduced = useReducedMotion();
  const { dir } = useLang();
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  if (options.length === 0) return null;

  const activeIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value)
  );

  const selectAt = (index: number) => {
    const target = options[index];
    if (!target) return;
    onChange(target.value);
    buttonRefs.current[index]?.focus();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const len = options.length;
    const isRtl =
      dir === "rtl" ||
      (typeof document !== "undefined" &&
        document.documentElement.dir === "rtl");

    const nextKey = isRtl ? "ArrowLeft" : "ArrowRight";
    const prevKey = isRtl ? "ArrowRight" : "ArrowLeft";

    if (e.key === nextKey || e.key === "ArrowDown") {
      e.preventDefault();
      selectAt((index + 1) % len);
    } else if (e.key === prevKey || e.key === "ArrowUp") {
      e.preventDefault();
      selectAt((index - 1 + len) % len);
    } else if (e.key === "Home") {
      e.preventDefault();
      selectAt(0);
    } else if (e.key === "End") {
      e.preventDefault();
      selectAt(len - 1);
    }
  };

  return (
    <LayoutGroup id={`detent-group-${indicatorId}`}>
      <div
        role="radiogroup"
        aria-label={ariaLabel}
        className={[
          "plate-recess chamfer-sm inline-flex min-h-[44px] items-center gap-1 p-1",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {options.map((option, index) => {
          const isActive = option.value === value;
          const isTabTarget = index === activeIndex;

          return (
            <button
              key={option.value}
              ref={(el) => {
                buttonRefs.current[index] = el;
              }}
              type="button"
              role="radio"
              aria-checked={isActive}
              tabIndex={isTabTarget ? 0 : -1}
              onClick={() => onChange(option.value)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={[
                "relative z-10 inline-flex min-h-[44px] cursor-pointer items-center justify-center px-3.5 font-sans text-[13.5px] font-semibold leading-none whitespace-nowrap transition-colors duration-150 select-none motion-reduce:transition-none",
                "focus-visible:outline-2 focus-visible:outline-volt-ink focus-visible:outline-offset-1",
                isActive
                  ? "text-on-volt"
                  : "text-ink-dim [@media(hover:hover)]:hover:text-ink",
              ].join(" ")}
            >
              {isActive && (
                <motion.span
                  layoutId={`kiln-detent-${indicatorId}`}
                  aria-hidden="true"
                  style={{ willChange: "transform" }}
                  transition={
                    prefersReduced
                      ? { duration: 0 }
                      : { duration: 0.18, ease: [0.2, 0, 0, 1] }
                  }
                  className="surface-volt chamfer-sm absolute inset-0 -z-10"
                />
              )}
              <span className="relative z-10">{option.label}</span>
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
