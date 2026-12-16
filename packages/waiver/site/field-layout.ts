export const FIELD = { width: 358, height: 316 } as const;

export const LABEL = { width: 84, height: 30, gap: 4 } as const;

export const TAG = { out: 10, up: 6 } as const;

export type Slot = {
  x: number;
  y: number;
  size: number;
  dx: number;
  dy: number;
  period: number;
};

export const SLOTS: readonly Slot[] = [
  { x: 179, y: 70, size: 88, dx: 8, dy: -10, period: 7 },
  { x: 58, y: 20, size: 64, dx: -8, dy: 8, period: 9 },
  { x: 300, y: 30, size: 64, dx: 8, dy: 8, period: 8 },
  { x: 58, y: 170, size: 52, dx: 8, dy: -8, period: 10 },
  { x: 300, y: 180, size: 52, dx: -8, dy: -8, period: 6 },
  { x: 179, y: 220, size: 52, dx: -6, dy: 6, period: 11 },
];

export type Box = { left: number; top: number; right: number; bottom: number };

export function slotBox(slot: Slot): Box {
  const half = Math.max(slot.size / 2 + TAG.out, LABEL.width / 2);
  const driftX = Math.abs(slot.dx);
  const driftY = Math.abs(slot.dy);
  return {
    left: slot.x - half - driftX,
    top: slot.y - TAG.up - driftY,
    right: slot.x + half + driftX,
    bottom: slot.y + slot.size + LABEL.gap + LABEL.height + driftY,
  };
}

export function fieldScale(width: number): number {
  return width > 0 ? Math.min(1, width / FIELD.width) : 1;
}

export function scaleSlot(slot: Slot, scale: number): Slot {
  return {
    x: slot.x * scale,
    y: slot.y * scale,
    size: slot.size * scale,
    dx: slot.dx * scale,
    dy: slot.dy * scale,
    period: slot.period,
  };
}
