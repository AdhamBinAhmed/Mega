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

function startTimer(): void {
  if (intervalId !== null || typeof document !== "undefined" && document.hidden) return;
  currentTimeSnapshot = formatCairoTime();
  intervalId = setInterval(() => {
    const next = formatCairoTime();
    if (next !== currentTimeSnapshot) {
      currentTimeSnapshot = next;
      subscribers.forEach((cb) => cb());
    }
  }, 1000);
}

function stopTimer(): void {
  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

function onVisibilityChange(): void {
  if (typeof document === "undefined") return;
  if (document.hidden) {
    stopTimer();
  } else if (subscribers.size > 0) {
    const next = formatCairoTime();
    const changed = next !== currentTimeSnapshot;
    currentTimeSnapshot = next;
    if (changed) subscribers.forEach((cb) => cb());
    startTimer();
  }
}

function subscribe(listener: () => void): () => void {
  const wasEmpty = subscribers.size === 0;
  subscribers.add(listener);
  if (wasEmpty && typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onVisibilityChange);
  }
  startTimer();

  return () => {
    subscribers.delete(listener);
    if (subscribers.size === 0) {
      stopTimer();
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibilityChange);
      }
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
