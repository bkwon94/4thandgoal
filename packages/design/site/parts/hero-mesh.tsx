/**
 * The mesh: the live grid art of a hero, as a client leaf that holds the canvas, so `Hero` stays a server component.
 * The page passes it as the art of a hero, and it starts the runner of `mesh-canvas.ts` on a `2d` context.
 * Use it when: a hero needs the live grid art as its `art`.
 * Do not use it when: the hero shows a scene of a matchup. Use `HeroSceneCanvas`.
 */
"use client";

import { useEffect, useRef } from "react";
import { useMotionOff } from "../hooks/use-motion-off";
import { type MeshDrive, runMesh } from "./mesh-canvas";

export function HeroMesh({ drive }: { drive?: MeshDrive }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  const motionOff = useMotionOff();

  useEffect(() => {
    const hero = canvas.current?.closest("section");
    if (!canvas.current || !probe.current || !hero || typeof IntersectionObserver === "undefined")
      return;
    const ctx = canvas.current.getContext("2d");
    if (!ctx) return;
    return runMesh({ canvas: canvas.current, ctx, hero, probe: probe.current, motionOff, drive });
  }, [motionOff, drive]);

  return (
    <>
      <canvas ref={canvas} data-hero-mesh className="absolute inset-0 block size-full" />
      <span ref={probe} className="hidden">
        <span className="text-grid" />
        <span className="text-accent-glow" />
        <span className="text-on-dark-muted" />
        <span className="text-accent-text" />
      </span>
    </>
  );
}
