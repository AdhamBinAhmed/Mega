// app/components/motion/SplitWords.tsx

import { Fragment } from "react";

export type SplitWordsElement = "h1" | "h2" | "h3" | "p" | "span" | "div";

export interface SplitWordsProps {
  text: string;
  className?: string;
  as?: SplitWordsElement;
}

export function SplitWords({
  text,
  className,
  as = "p",
}: SplitWordsProps) {
  const Tag = as;
  const normalized = text.trim();
  const words = normalized ? normalized.split(/\s+/) : [];

  return (
    <Tag className={className} aria-label={text}>
      {words.map((word, index) => (
        <Fragment key={`${index}-${word}`}>
          <span data-word="" aria-hidden="true" className="inline-block">
            {word}
          </span>
          {index < words.length - 1 ? <span aria-hidden="true"> </span> : null}
        </Fragment>
      ))}
    </Tag>
  );
}
