/**
 * The one reveal of the site: content fades and rises in once, when it enters the viewport or when it mounts.
 * It is the client leaf of the static pages, so the sections around it stay server components.
 * Use it when: one block fades and rises in once.
 * Do not use it when: the whole page enters in a stagger. Use `Rise`.
 */
"use client";

import { motion } from "framer-motion";
import { type ReactNode } from "react";
import { useMarkHydrated } from "../hooks/use-mark-hydrated";
import { useMotionOff } from "../hooks/use-motion-off";
import { DURATION, EASE_OUT, INSTANT, RISE } from "../lib/motion";

export const VIEW_MARGIN = "0% 0% -8% 0%";

const HIDDEN = { opacity: 0, y: RISE };
const SHOWN = { opacity: 1, y: 0 };
const FADE_HIDDEN = { opacity: 0 };
const FADE_SHOWN = { opacity: 1 };

type RevealProps = {
  children?: ReactNode;
  trigger?: "view" | "mount";
  rise?: boolean;
  delay?: number;
  duration?: number;
  ease?: readonly [number, number, number, number];
  className?: string;
};

export function Reveal({
  children,
  trigger = "view",
  rise = true,
  delay = 0,
  duration = DURATION.reveal,
  ease = EASE_OUT,
  className,
}: RevealProps) {
  const off = useMotionOff();
  useMarkHydrated();
  const watch = trigger === "view" && typeof IntersectionObserver !== "undefined";
  const shown = rise ? SHOWN : FADE_SHOWN;
  const play =
    off || !watch
      ? { animate: shown }
      : { whileInView: shown, viewport: { once: true, margin: VIEW_MARGIN } };
  return (
    <motion.div
      data-reveal
      className={className}
      initial={rise ? HIDDEN : FADE_HIDDEN}
      {...play}
      transition={off ? INSTANT : { duration, ease, delay }}
    >
      {children}
    </motion.div>
  );
}
