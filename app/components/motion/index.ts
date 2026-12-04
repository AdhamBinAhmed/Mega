// app/components/motion/index.ts

export { FitText, type FitTextProps } from "./FitText";
export {
  SplitWords,
  type SplitWordsProps,
  type SplitWordsElement,
} from "./SplitWords";
export {
  MagneticDetent,
  type MagneticDetentProps,
} from "./MagneticDetent";
export { OscillographRail } from "./OscillographRail";
export { CaliperCursor } from "./CaliperCursor";

export { gsap, ScrollTrigger, useGSAP, registerGsap } from "@/app/lib/gsap";
export {
  setScrollProgress,
  getScrollProgress,
  setBench,
  getBench,
  subscribeScroll,
  subscribeBench,
  type BenchState,
} from "@/app/lib/bench-store";
export { useReducedMotion } from "@/app/hooks/use-reduced-motion";
