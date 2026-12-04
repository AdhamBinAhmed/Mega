// app/lib/bench-store.ts

export interface BenchState {
  id: string;
  index: number;
}

type ScrollListener = (progress: number) => void;
type BenchListener = (bench: BenchState) => void;

let scrollProgress = 0;
let currentBench: BenchState = Object.freeze({ id: "01", index: 0 });

const scrollListeners = new Set<ScrollListener>();
const benchListeners = new Set<BenchListener>();

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

export function setScrollProgress(n: number): void {
  const next = clamp01(n);
  if (next === scrollProgress) return;
  scrollProgress = next;
  scrollListeners.forEach((cb) => cb(scrollProgress));
}

export function getScrollProgress(): number {
  return scrollProgress;
}

export function setBench(id: string, index: number): void {
  if (currentBench.id === id && currentBench.index === index) return;
  currentBench = Object.freeze({ id, index });
  benchListeners.forEach((cb) => cb(currentBench));
}

export function getBench(): BenchState {
  return currentBench;
}

export function subscribeScroll(cb: ScrollListener): () => void {
  scrollListeners.add(cb);
  return () => {
    scrollListeners.delete(cb);
  };
}

export function subscribeBench(cb: BenchListener): () => void {
  benchListeners.add(cb);
  return () => {
    benchListeners.delete(cb);
  };
}
