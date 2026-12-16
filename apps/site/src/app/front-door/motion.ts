import type { Transition } from "framer-motion";

export const SMOOTH = [0.22, 1, 0.36, 1] as const;

export const SHEET_SPRING: Transition = { type: "spring", bounce: 0.12, duration: 0.45 };

export const GLIDE: Transition = { type: "spring", bounce: 0, duration: 0.45 };

export const morphId = (key: string) => `suggestion-${key}`;

export function bubbleIn(off: boolean, morph?: string) {
  return morph && !off
    ? {
        layoutId: morph,
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        transition: { layout: GLIDE, opacity: fadeIn(FAST) },
      }
    : riseIn(off);
}

export const haloOf = (question: string) => Math.min(1, question.trim().length / 24);

export const STAGGER = 0.04;
export const QUICK = 0.15;
export const FAST = 0.25;
export const SLOW = 0.4;
export const VERY_SLOW = 0.5;

export const EASE_IN_OUT = "easeInOut";

export const SCALE_MEDIUM = 0.97;
export const SCALE_TINY = 0.99;
export const BLUR_SMALL = "blur(2px)";

export const staggerOf = (index: number) => Math.min(index, 6) * STAGGER;

export const orStill = (still: boolean, transition: Transition): Transition =>
  still ? { duration: 0 } : transition;

export const fadeIn = (duration: number, delay = 0): Transition => ({
  duration,
  ease: SMOOTH,
  delay,
});

export function riseIn(
  off: boolean,
  { delay = 0, text = false }: { delay?: number; text?: boolean } = {},
) {
  const from = off
    ? { opacity: 0 }
    : text
      ? { opacity: 0, y: 12, filter: "blur(3px)" }
      : { opacity: 0, y: 8 };
  const to = off
    ? { opacity: 1 }
    : text
      ? { opacity: 1, y: 0, filter: "blur(0px)" }
      : { opacity: 1, y: 0 };
  return { initial: from, animate: to, transition: fadeIn(text ? VERY_SLOW : 0.35, delay) };
}
