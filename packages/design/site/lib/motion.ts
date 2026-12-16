import { type TargetAndTransition, type Transition } from "framer-motion";

// WARNING: Framer Motion takes an ease as numbers, not a CSS variable, so this copy of --ease-out in globals.css must stay.
export const EASE_OUT = [0.23, 1, 0.32, 1] as const;

export const SMOOTH_OUT = [0.22, 1, 0.36, 1] as const;

export const RISE_EASE = [0.16, 1, 0.3, 1] as const;

export const INSTANT: Transition = { duration: 0 };

export const RISE = "var(--spacing-sp-2)";

export const SWEEP_EASE = "easeInOut";

export const DRIFT_EASE = "easeInOut";

export const DURATION = {
  rise: 0.7,
  page: 0.3,
  collapse: 0.24,
  decision: 0.36,
  fairness: 0.3,
  sweep: 1.4,
  reveal: 0.4,
  hero: 0.5,
  dot: 0.16,
} as const;

export const REVEAL_STAGGER = 0.05;

const STAGGER_CAP = 4;

export function stagger(index: number): number {
  return Math.min(index, STAGGER_CAP) * REVEAL_STAGGER;
}

export const HERO_DELAY = { glow: 0, cutout: 0.08, points: 0.24 } as const;

const ENTER: Transition = { duration: 0.2, ease: EASE_OUT };
const EXIT: Transition = { duration: 0.15, ease: EASE_OUT };

export function enterExit(off: boolean) {
  return {
    initial: off ? (false as const) : { opacity: 0, y: RISE },
    animate: { opacity: 1, y: 0 } satisfies TargetAndTransition,
    exit: { opacity: 0, transition: off ? INSTANT : EXIT } satisfies TargetAndTransition,
    transition: off ? INSTANT : ENTER,
  };
}

export function rise(off: boolean, { duration, delay = 0 }: { duration: number; delay?: number }) {
  return {
    initial: off ? (false as const) : { opacity: 0, y: RISE },
    animate: { opacity: 1, y: 0 } satisfies TargetAndTransition,
    transition: off ? INSTANT : { duration, ease: EASE_OUT, delay },
  };
}
