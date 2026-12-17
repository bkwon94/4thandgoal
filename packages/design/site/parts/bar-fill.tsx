/**
 * The one bar fill of the look: the fill of a bar at its percent, which grows once from 0 when it enters the viewport.
 * The growth is a scale only, so the fill keeps its exact width or height, and reduced motion or no script shows it at rest.
 * Use it when: a bar needs a fill at its percent that grows once.
 * Do not use it when: the bars show a week series. Use the Trend tile in `Tile`.
 */
"use client";

import { animate, inView } from "framer-motion";
import { type ComponentProps, useEffect, useRef } from "react";
import { useMotionOff } from "../hooks/use-motion-off";
import { DURATION, RISE_EASE } from "../lib/motion";
import { cn } from "../lib/utils";
import { VIEW_MARGIN } from "./reveal";

type BarFillProps = Omit<ComponentProps<"span">, "style"> & {
  pct: number;
  axis?: "x" | "y";
};

export function BarFill({ pct, axis = "x", className, ...rest }: BarFillProps) {
  const off = useMotionOff();
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const fill = ref.current;
    if (off || !fill) return;
    const scale = axis === "x" ? "scaleX" : "scaleY";
    fill.style.transform = `${scale}(0)`;
    let stop = () => {};
    const grow = () => {
      const growth = animate(
        fill,
        { [scale]: [0, 1] },
        { duration: DURATION.rise, ease: RISE_EASE },
      );
      stop = () => growth.stop();
    };
    let unwatch = () => {};
    // WARNING: IntersectionObserver never reports a fill at scale 0 because it has no area, so the watch sits on the track.
    if (typeof IntersectionObserver === "undefined") grow();
    else unwatch = inView(fill.parentElement ?? fill, grow, { margin: VIEW_MARGIN });
    return () => {
      unwatch();
      stop();
    };
  }, [off, axis]);
  const size = axis === "x" ? { width: `${pct}%` } : { height: `${pct}%` };
  return (
    <span
      ref={ref}
      data-bar-fill
      className={cn(axis === "x" ? "origin-left" : "origin-bottom", className)}
      style={size}
      {...rest}
    />
  );
}
