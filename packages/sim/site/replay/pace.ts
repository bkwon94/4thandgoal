import type { TargetAndTransition, Transition } from "framer-motion";
import { EASE_OUT, INSTANT } from "@cpc/design/lib/motion";

export type Pace = {
  off: boolean;
  still: boolean;
};

const FADE = 0.3;

export const SPRING: Transition = { type: "spring", bounce: 0.25, duration: 0.6 };

export function enter(
  pace: Pace,
  from: {
    x?: number | string;
    y?: number | string;
    scale?: number;
    scaleX?: number;
    scaleY?: number;
  },
  {
    duration = 0.5,
    delay = 0,
    spring = false,
  }: { duration?: number; delay?: number; spring?: boolean } = {},
) {
  const rest = Object.fromEntries(
    Object.keys(from).map((key) => [key, key.startsWith("scale") ? 1 : 0]),
  );
  if (pace.still)
    return { initial: false as const, animate: { opacity: 1, ...rest }, transition: INSTANT };
  if (pace.off) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1 } satisfies TargetAndTransition,
      transition: { duration: FADE, delay },
    };
  }
  return {
    initial: { opacity: 0, ...from },
    animate: { opacity: 1, ...rest } satisfies TargetAndTransition,
    transition: spring ? { ...SPRING, delay } : { duration, delay, ease: EASE_OUT },
  };
}
