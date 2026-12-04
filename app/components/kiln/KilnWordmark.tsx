// app/components/kiln/KilnWordmark.tsx

export type KilnWordmarkSize = "sm" | "md" | "lg" | "colophon";

export interface KilnWordmarkProps {
  size?: KilnWordmarkSize;
  showSub?: boolean;
  className?: string;
}

const SIZE_CONFIG: Record<
  KilnWordmarkSize,
  { icon: number; main: string; sub: string; offset: string }
> = {
  sm: {
    icon: 26,
    main: "text-[16px]",
    sub: "text-[8.5px]",
    offset: "-ml-[2px]",
  },
  md: {
    icon: 32,
    main: "text-[20px]",
    sub: "text-[10px]",
    offset: "-ml-[2px]",
  },
  lg: {
    icon: 40,
    main: "text-[25px]",
    sub: "text-[12px]",
    offset: "-ml-[3px]",
  },
  colophon: {
    icon: 48,
    main: "text-[30px]",
    sub: "text-[14px]",
    offset: "-ml-[3px]",
  },
};

export function KilnWordmark({
  size = "md",
  showSub = true,
  className,
}: KilnWordmarkProps) {
  const cfg = SIZE_CONFIG[size];

  return (
    <span
      dir="ltr"
      className={[
        "inline-flex shrink-0 items-center text-ink select-none leading-none",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <svg
        width={cfg.icon}
        height={cfg.icon}
        viewBox="0 0 34 34"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <circle cx="16" cy="17" r="15" fill="var(--volt)" />
        <path
          d="M10.5 27V7.5H16.2L21.5 17.8L26.8 7.5H32.5V27H27.7V14.6L23.2 22.8H19.8L15.3 14.6V27H10.5Z"
          fill="var(--on-volt)"
        />
      </svg>

      <span
        className={[
          "inline-flex flex-col items-start justify-center leading-none",
          cfg.offset,
        ].join(" ")}
      >
        <span
          className={[
            "font-display font-extrabold tracking-tight text-ink leading-[0.95]",
            cfg.main,
          ].join(" ")}
        >
          EGADevs
          <span className="text-volt-ink">.</span>
        </span>
        {showSub && (
          <span
            className={[
              "mt-[2px] font-sans font-bold tracking-normal text-ink-dim leading-none whitespace-nowrap",
              cfg.sub,
            ].join(" ")}
          >
            Engineering Studio
          </span>
        )}
      </span>
    </span>
  );
}
