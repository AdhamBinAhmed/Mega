// app/components/kiln/KilnToast.tsx
"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

export interface KilnToastProps {
  message: string | null;
  className?: string;
}

export function KilnToast({ message, className }: KilnToastProps) {
  const prefersReduced = useReducedMotion();

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed inset-x-0 bottom-6 z-[9000] flex justify-center px-4"
    >
      <AnimatePresence>
        {message && (
          <motion.div
            key={message}
            initial={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, y: 12, scale: 0.98 }
            }
            animate={
              prefersReduced
                ? { opacity: 1 }
                : { opacity: 1, y: 0, scale: 1 }
            }
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, y: 8, scale: 0.98 }
            }
            transition={{
              duration: prefersReduced ? 0.08 : 0.18,
              ease: [0.16, 1, 0.3, 1],
            }}
            className={[
              "surface-anode chamfer-sm pointer-events-auto relative flex max-w-md items-center gap-3 overflow-hidden py-3 ps-5 pe-4 font-sans text-sm font-medium text-ink shadow-[0_12px_32px_rgba(0,0,0,0.35)]",
              className,
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <span
              aria-hidden="true"
              className="absolute inset-y-0 start-0 w-[3px] bg-volt"
            />
            <span>{message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
