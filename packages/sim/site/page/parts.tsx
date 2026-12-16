import { AnimatePresence, motion, useIsPresent } from "framer-motion";
import { useSyncExternalStore } from "react";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";
import { cn } from "@cpc/design/lib/utils";

const TABLET = "(min-width: 40rem)";

function onTierChange(change: () => void): () => void {
  const query = window.matchMedia(TABLET);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
}

export function useTabletUp(): boolean {
  return useSyncExternalStore(
    onTierChange,
    () => window.matchMedia(TABLET).matches,
    () => false,
  );
}

export function Bar({ value, className }: { value: number | null; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("h-sp-1 rounded-pill bg-bar-off block overflow-hidden", className)}
    >
      <span
        className="rounded-pill bg-accent block h-full origin-left"
        style={{ transform: `scaleX(${Math.min(100, Math.max(0, value ?? 0)) / 100})` }}
      />
    </span>
  );
}

const SWAP = { duration: 0.2, ease: "easeInOut" } as const;

export function SoftText({ text, className }: { text: string; className?: string }) {
  return (
    <span className={cn("inline-grid", className)}>
      <AnimatePresence initial={false} mode="sync">
        <SoftLayer key={text} text={text} />
      </AnimatePresence>
    </span>
  );
}

function SoftLayer({ text }: { text: string }) {
  const off = useMotionOff();
  const present = useIsPresent();
  return (
    <motion.span
      aria-hidden={present ? undefined : true}
      className="[grid-area:1/1]"
      initial={off ? false : { opacity: 0, filter: "blur(2px)" }}
      animate={{ opacity: 1, filter: "blur(0px)" }}
      exit={off ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, filter: "blur(2px)" }}
      transition={SWAP}
    >
      {text}
    </motion.span>
  );
}
