// app/components/kiln/KilnAccordion.tsx
"use client";

import { useId, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

export interface KilnAccordionItem {
  id: string;
  title: ReactNode;
  content: ReactNode;
}

export interface KilnAccordionProps {
  items: KilnAccordionItem[];
  defaultOpenId?: string | null;
  single?: boolean;
  className?: string;
}

export function KilnAccordion({
  items,
  defaultOpenId = null,
  single = true,
  className,
}: KilnAccordionProps) {
  const baseId = useId();
  const prefersReduced = useReducedMotion();
  const [openIds, setOpenIds] = useState<string[]>(() =>
    defaultOpenId ? [defaultOpenId] : []
  );

  const toggleItem = (id: string) => {
    setOpenIds((prev) => {
      const isCurrentlyOpen = prev.includes(id);
      if (isCurrentlyOpen) {
        return prev.filter((openId) => openId !== id);
      }
      return single ? [id] : [...prev, id];
    });
  };

  return (
    <div
      className={["w-full border-t border-seam", className]
        .filter(Boolean)
        .join(" ")}
    >
      {items.map((item) => {
        const isOpen = openIds.includes(item.id);
        const triggerId = `${baseId}-trigger-${item.id}`;
        const panelId = `${baseId}-panel-${item.id}`;

        return (
          <div key={item.id} className="border-b border-seam">
            <button
              id={triggerId}
              type="button"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => toggleItem(item.id)}
              className="group flex min-h-[56px] w-full cursor-pointer items-center justify-between gap-4 py-4 text-start font-sans text-base font-semibold text-ink transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-volt-ink focus-visible:outline-offset-2 [@media(hover:hover)]:hover:text-volt-ink motion-reduce:transition-none"
            >
              <span className="min-w-0 flex-1 text-start">{item.title}</span>
              <span
                aria-hidden="true"
                className={[
                  "inline-flex h-6 w-6 shrink-0 items-center justify-center transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
                  isOpen ? "rotate-45 text-volt-ink" : "rotate-0 text-ink-dim",
                ].join(" ")}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M8 2.5V13.5M2.5 8H13.5"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="square"
                  />
                </svg>
              </span>
            </button>

            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  key="content"
                  id={panelId}
                  role="region"
                  aria-labelledby={triggerId}
                  initial={
                    prefersReduced ? { opacity: 0 } : { height: 0, opacity: 0 }
                  }
                  animate={
                    prefersReduced
                      ? { opacity: 1 }
                      : { height: "auto", opacity: 1 }
                  }
                  exit={
                    prefersReduced ? { opacity: 0 } : { height: 0, opacity: 0 }
                  }
                  transition={
                    prefersReduced
                      ? { duration: 0.08 }
                      : { duration: 0.26, ease: [0.16, 1, 0.3, 1] }
                  }
                  className="overflow-hidden"
                >
                  <div className="pb-5 pe-8 font-sans text-[15px] leading-relaxed text-ink-dim text-start">
                    {item.content}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
