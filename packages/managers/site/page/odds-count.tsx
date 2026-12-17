"use client";

import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { useEffect } from "react";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";
import { DURATION, EASE_OUT } from "@cpc/design/lib/motion";

export function OddsCount({ value }: { value: number }) {
  const off = useMotionOff();
  const count = useMotionValue(value);
  const shown = useTransform(count, (latest) => Math.round(latest));
  useEffect(() => {
    if (off) return;
    const controls = animate(count, value, {
      from: 0,
      duration: DURATION.decision,
      ease: EASE_OUT,
    });
    return () => controls.stop();
  }, [off, value, count]);
  return (
    <>
      <motion.span>{shown}</motion.span>%
    </>
  );
}
