// app/components/kiln/DataToken.tsx

import type { HTMLAttributes, ReactNode } from "react";

export interface DataTokenProps
  extends Omit<HTMLAttributes<HTMLSpanElement>, "children" | "className"> {
  children: ReactNode;
  className?: string;
}

export function DataToken({ children, className, ...rest }: DataTokenProps) {
  return (
    <span
      {...rest}
      className={[
        "kiln-data inline-flex h-6 items-center rounded-[4px] border border-seam/50 bg-recess px-2 text-xs leading-none text-ink",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </span>
  );
}
