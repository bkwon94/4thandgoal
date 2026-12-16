"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { spinners } from "unicode-animations";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";
import { QUICK, SLOW, STAGGER, fadeIn } from "./motion";

export type Step = { line: string; done: boolean };

export const FIRST_LINE = "Reading the league";

export const INTENT_MS = SLOW * 1000;

export function useIntentDelay(ms = INTENT_MS): boolean {
  const [passed, setPassed] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setPassed(true), ms);
    return () => clearTimeout(timer);
  }, [ms]);
  return passed;
}

const BRAILLE = spinners.braille;

export function Spinner({ className = "" }: { className?: string }) {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const timer = setInterval(
      () => setFrame((count) => (count + 1) % BRAILLE.frames.length),
      BRAILLE.interval,
    );
    return () => clearInterval(timer);
  }, []);
  return (
    <span data-mark="" aria-hidden className={className}>
      {BRAILLE.frames[frame]}
    </span>
  );
}

function Mark({ live }: { live: boolean }) {
  const off = useMotionOff();
  return (
    <span className="w-sp-4 flex flex-none items-center justify-center">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={live ? "live" : "done"}
          className="flex items-center justify-center"
          initial={off ? { opacity: 0 } : { opacity: 0, filter: "blur(2px)" }}
          animate={off ? { opacity: 1 } : { opacity: 1, filter: "blur(0px)" }}
          exit={off ? { opacity: 0 } : { opacity: 0, filter: "blur(2px)" }}
          transition={fadeIn(QUICK)}
        >
          {!live ? (
            <span data-mark="" aria-hidden className="text-mute">
              ✔
            </span>
          ) : off ? (
            <span data-mark="" data-dot="" aria-hidden className="bg-ink size-1.5 rounded-full" />
          ) : (
            <Spinner className="text-ink" />
          )}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function Steps({
  steps,
  live,
  first = FIRST_LINE,
}: {
  steps: Step[];
  live: boolean;
  first?: string;
}) {
  const off = useMotionOff();
  const lines = live && steps.length === 0 ? [{ line: first, done: false }] : steps;
  if (lines.length === 0) return null;
  return (
    <div role="status">
      <ol aria-label="Steps" className="gap-sp-1 m-0 flex list-none flex-col p-0">
        {lines.map((step, index) => {
          const running = live && !step.done;
          return (
            <motion.li
              key={index}
              data-state={running ? "live" : "done"}
              className="gap-sp-2 text-meta flex items-center font-mono leading-tight"
              initial={off ? { opacity: 0 } : { opacity: 0, y: 4, filter: "blur(2px)" }}
              animate={off ? { opacity: 1 } : { opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={fadeIn(QUICK, Math.min(index, 6) * STAGGER)}
            >
              <Mark live={running} />
              <span
                data-line=""
                className={`transition-colors duration-150 ${running ? "text-ink" : "text-mute"}`}
              >
                {running ? `${step.line}…` : step.line}
              </span>
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}
