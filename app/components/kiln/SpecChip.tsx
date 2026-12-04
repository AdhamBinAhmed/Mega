// app/components/kiln/SpecChip.tsx

import type { ReactNode } from "react";

export interface SpecChipProps {
  children: ReactNode;
  selected?: boolean;
  onClick?: () => void;
  className?: string;
}

export function SpecChip({
  children,
  selected = false,
  onClick,
  className,
}: SpecChipProps) {
  const surfaceTone = selected
    ? "bg-ink text-canvas"
    : "bg-recess text-ink [@media(hover:hover)]:group-hover:bg-plate";

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={selected}
        className={[
          "group relative inline-flex h-8 shrink-0 cursor-pointer items-center px-3 font-sans text-[13px] font-medium leading-none transition-transform duration-150 active:translate-y-px focus-visible:outline-2 focus-visible:outline-volt-ink focus-visible:outline-offset-[3px] motion-reduce:transition-none motion-reduce:active:transform-none",
          "before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-['']",
          selected ? "text-canvas" : "text-ink",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <span
          aria-hidden="true"
          className={[
            "pointer-events-none absolute inset-0 chamfer-sm transition-colors duration-150 motion-reduce:transition-none",
            surfaceTone,
          ].join(" ")}
        />
        <span className="relative z-10 inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className={[
              "h-1.5 w-1.5 shrink-0 transition-colors duration-150 motion-reduce:transition-none",
              selected
                ? "bg-volt"
                : "bg-seam-strong [@media(hover:hover)]:group-hover:bg-volt-ink",
            ].join(" ")}
          />
          <span>{children}</span>
        </span>
      </button>
    );
  }

  return (
    <span
      className={[
        "inline-flex h-8 shrink-0 items-center px-3 font-sans text-[13px] font-medium leading-none chamfer-sm",
        selected ? "bg-ink text-canvas" : "bg-recess text-ink",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </span>
  );
}
