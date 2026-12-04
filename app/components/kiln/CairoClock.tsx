// app/components/kiln/CairoClock.tsx
"use client";

import { useSyncExternalStore } from "react";
import { DataToken } from "./DataToken";

export interface CairoClockProps {
  className?: string;
}

const CAIRO_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Cairo",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

let currentTimeSnapshot = "";
let intervalId: ReturnType<typeof setInterval> | null = null;
const subscribers = new Set<() => void>();

function formatCairoTime(): string {
  return CAIRO_FORMATTER.format(new Date());
}

function subscribe(listener: () => void): () => void {
  subscribers.add(listener);
  if (intervalId === null) {
    currentTimeSnapshot = formatCairoTime();
    intervalId = setInterval(() => {
      const next = formatCairoTime();
      if (next !== currentTimeSnapshot) {
        currentTimeSnapshot = next;
        subscribers.forEach((cb) => cb());
      }
    }, 1000);
  }

  return () => {
    subscribers.delete(listener);
    if (subscribers.size === 0 && intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
  };
}

function getSnapshot(): string {
  if (!currentTimeSnapshot) {
    currentTimeSnapshot = formatCairoTime();
  }
  return currentTimeSnapshot;
}

function getServerSnapshot(): string {
  return "--:--:--";
}

export function CairoClock({ className }: CairoClockProps) {
  const time = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  return (
    <DataToken
      aria-label="Cairo studio time"
      style={{ contain: "layout style" }}
      className={["tabular-nums min-w-[84px] justify-center", className]
        .filter(Boolean)
        .join(" ")}
    >
      {time}
    </DataToken>
  );
}
