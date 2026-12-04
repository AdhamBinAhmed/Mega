// app/components/kiln/StatusChip.tsx

export type KilnStatus = "live" | "private" | "draft" | "paused";

export interface StatusChipProps {
  status: KilnStatus;
  label?: string;
  className?: string;
}

const DEFAULT_LABELS: Record<KilnStatus, string> = {
  live: "Live",
  private: "Private",
  draft: "Draft",
  paused: "Paused",
};

const CONTAINER_STYLES: Record<KilnStatus, string> = {
  live: "border border-seam bg-recess text-status-ok",
  private: "border border-seam bg-recess text-ink-dim",
  draft: "border border-dashed border-seam-strong bg-transparent text-ink-mute",
  paused: "border border-seam bg-recess text-ink-dim",
};

export function StatusChip({ status, label, className }: StatusChipProps) {
  const displayLabel = label ?? DEFAULT_LABELS[status];

  return (
    <span
      className={[
        "inline-flex h-7 items-center gap-2 rounded-[4px] px-2.5 font-sans text-[13px] font-semibold leading-none",
        CONTAINER_STYLES[status],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {status === "live" && (
        <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 bg-status-ok" />
      )}
      {status === "private" && (
        <span
          aria-hidden="true"
          className="h-2 w-2 shrink-0 rotate-45 border-[1.5px] border-current"
        />
      )}
      {status === "draft" && (
        <span
          aria-hidden="true"
          className="h-2 w-2 shrink-0 border border-dashed border-current"
        />
      )}
      {status === "paused" && (
        <span
          aria-hidden="true"
          className="inline-flex h-2.5 shrink-0 items-center gap-[2px]"
        >
          <span className="h-2.5 w-[2px] bg-current" />
          <span className="h-2.5 w-[2px] bg-current" />
        </span>
      )}
      <span>{displayLabel}</span>
    </span>
  );
}
