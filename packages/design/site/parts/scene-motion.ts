import type { SceneBox, ScenePoint } from "./scene-math";

export const SETTLE_MS = 1500;
export const LINES_MS = 250;
export const REST_MS = SETTLE_MS + LINES_MS;

export type ScenePhase = "settle" | "rest";

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

export function easeOut(t: number): number {
  return 1 - (1 - clamp01(t)) ** 4;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function scatterOf(count: number, box: SceneBox, seed: number): ScenePoint[] {
  const random = mulberry32(seed);
  return Array.from({ length: count }, () => ({
    x: box.padding + random() * (box.width - 2 * box.padding),
    y: box.padding + random() * (box.height - 2 * box.padding),
  }));
}

export function settleAt(from: ScenePoint[], to: ScenePoint[], elapsed: number): ScenePoint[] {
  const t = easeOut(elapsed / SETTLE_MS);
  if (t >= 1) return to;
  return from.map((start, index) => ({
    x: start.x + (to[index].x - start.x) * t,
    y: start.y + (to[index].y - start.y) * t,
  }));
}

export function linesAt(elapsed: number): number {
  return clamp01((elapsed - SETTLE_MS) / LINES_MS);
}

export function phaseAt(elapsed: number): ScenePhase {
  return elapsed >= REST_MS ? "rest" : "settle";
}

export type DustPoint = { x: number; y: number; vx: number; vy: number };

export function dustOf(count: number, box: SceneBox, seed: number): DustPoint[] {
  const random = mulberry32(seed);
  return Array.from({ length: Math.max(40, Math.min(80, count)) }, () => ({
    x: random() * box.width,
    y: random() * box.height,
    vx: (random() - 0.5) * 16,
    vy: (random() - 0.5) * 10,
  }));
}

const wrap = (value: number, size: number) => ((value % size) + size) % size;

export function dustAt(
  dust: DustPoint[],
  box: SceneBox,
  elapsed: number,
  stopAt: number = REST_MS,
): ScenePoint[] {
  const seconds = Math.min(elapsed, stopAt) / 1000;
  return dust.map((point) => ({
    x: wrap(point.x + point.vx * seconds, box.width),
    y: wrap(point.y + point.vy * seconds, box.height),
  }));
}

const DRIFT_REACH = 14;

export function driftAt(from: ScenePoint[], box: SceneBox, elapsed: number): ScenePoint[] {
  const seconds = elapsed / 1000;
  return from.map((start, index) => {
    const speed = 0.35 + (index % 5) * 0.08;
    const angle = seconds * speed + index * 1.7;
    return {
      x: Math.max(
        box.padding,
        Math.min(box.width - box.padding, start.x + DRIFT_REACH * Math.cos(angle)),
      ),
      y: Math.max(
        box.padding,
        Math.min(box.height - box.padding, start.y + DRIFT_REACH * Math.sin(angle * 1.3)),
      ),
    };
  });
}
