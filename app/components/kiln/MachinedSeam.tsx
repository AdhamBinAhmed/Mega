// app/components/kiln/MachinedSeam.tsx

import { DataToken } from "./DataToken";

export interface MachinedSeamProps {
  label?: string;
  bench?: string;
  accentTick?: boolean;
  className?: string;
}

export function MachinedSeam({
  label,
  bench,
  accentTick = false,
  className,
}: MachinedSeamProps) {
  const isDecorative = !label && !bench;

  return (
    <div
      aria-hidden={isDecorative || undefined}
      className={["flex w-full items-center gap-3 py-2", className]
        .filter(Boolean)
        .join(" ")}
    >
      <span
        aria-hidden="true"
        className="h-2 w-16 shrink-0 bg-seam-strong chamfer-sm"
      />
      {accentTick && (
        <span aria-hidden="true" className="h-2 w-2 shrink-0 bg-volt" />
      )}
      {bench && <DataToken>{bench}</DataToken>}
      {label && (
        <span className="shrink-0 font-sans text-[13px] font-semibold text-ink-dim">
          {label}
        </span>
      )}
      <span aria-hidden="true" className="h-px flex-1 bg-seam/70" />
    </div>
  );
}
