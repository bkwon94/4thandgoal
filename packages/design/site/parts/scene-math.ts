export function sceneScore(points: number): string {
  return String(Number(points.toFixed(2)));
}

export function sceneGuideScore(points: number): string {
  return points.toFixed(2);
}

export type SceneTone = "flare" | "bright" | "dim";

export type SceneLight = { x: number; y: number; label: string; tone: SceneTone };

export type ScenePoint = { x: number; y: number };

export type SceneGuide = { label: string; points: ScenePoint[] };

export type SceneMargin = { from: number; to: number; text: string };

export type SceneMode = "settle" | "drift";

export type HeroScene = {
  lights: SceneLight[];
  guides: SceneGuide[];
  margin: SceneMargin | null;
  restIndex: number | null;
  mode: SceneMode;
};

export type SceneBox = { width: number; height: number; padding: number };

export const SCENE_PADDING = 16;

function rangeOf(values: number[]): { low: number; span: number } {
  const low = Math.min(...values);
  const high = Math.max(...values);
  return { low, span: high - low || 1 };
}

function scaleOf(scene: HeroScene, box: SceneBox): (point: ScenePoint) => ScenePoint {
  const all = [...scene.lights, ...scene.guides.flatMap((guide) => guide.points)];
  const xs = rangeOf(all.map((point) => point.x));
  const ys = rangeOf(all.map((point) => point.y));
  const inner = { width: box.width - 2 * box.padding, height: box.height - 2 * box.padding };
  return (point) => ({
    x: box.padding + ((point.x - xs.low) / xs.span) * inner.width,
    y: box.padding + (1 - (point.y - ys.low) / ys.span) * inner.height,
  });
}

export function sceneLines(lights: SceneLight[]): [number, number][] {
  const order = lights.map((light, index) => ({ x: light.x, index })).sort((a, b) => a.x - b.x);
  const pairs: [number, number][] = [];
  for (let step = 0; step + 1 < order.length; step++)
    pairs.push([order[step].index, order[step + 1].index]);
  return pairs;
}

export function placeLights(scene: HeroScene, box: SceneBox): ScenePoint[] {
  const scale = scaleOf(scene, box);
  return scene.lights.map((light) => scale(light));
}

export function placeGuides(scene: HeroScene, box: SceneBox): SceneGuide[] {
  const scale = scaleOf(scene, box);
  return scene.guides.map((guide) => ({ label: guide.label, points: guide.points.map(scale) }));
}

export function nearestLight(points: ScenePoint[], at: ScenePoint): number | null {
  let best: number | null = null;
  let bestDistance = Infinity;
  points.forEach((point, index) => {
    const distance = Math.hypot(point.x - at.x, point.y - at.y);
    if (distance < bestDistance) {
      best = index;
      bestDistance = distance;
    }
  });
  return best;
}

export type SceneSize = { width: number; height: number };

export type SceneRect = { x: number; y: number; width: number; height: number };

export type LabelSide = "right" | "left";

export const LABEL_GAP = 8;

function clamp(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(value, high));
}

export function placeLabel(
  point: ScenePoint,
  size: SceneSize,
  box: Pick<SceneBox, "width" | "height">,
): SceneRect & { side: LabelSide } {
  const side: LabelSide = point.x + LABEL_GAP + size.width > box.width ? "left" : "right";
  const x = side === "right" ? point.x + LABEL_GAP : point.x - LABEL_GAP - size.width;
  return {
    side,
    x: clamp(x, 0, box.width - size.width),
    y: clamp(point.y - size.height / 2, 0, box.height - size.height),
    width: size.width,
    height: size.height,
  };
}

function lightRect(point: ScenePoint): SceneRect {
  return {
    x: point.x - LIGHT_CLEARANCE,
    y: point.y - LIGHT_CLEARANCE,
    width: 2 * LIGHT_CLEARANCE,
    height: 2 * LIGHT_CLEARANCE,
  };
}

export function placeLightLabel(
  points: ScenePoint[],
  index: number,
  size: SceneSize,
  box: Pick<SceneBox, "width" | "height">,
): SceneRect & { side: LabelSide } {
  const point = points[index];
  const first = placeLabel(point, size, box);
  const others = points.filter((_, other) => other !== index).map(lightRect);
  const sides: LabelSide[] = first.side === "right" ? ["right", "left"] : ["left", "right"];
  const level = -size.height / 2;
  const under = LIGHT_CLEARANCE;
  const over = -LIGHT_CLEARANCE - size.height;
  const beside = sides.flatMap((side) =>
    [level, under, over].map((rise) => ({
      side,
      x: side === "right" ? point.x + LABEL_GAP : point.x - LABEL_GAP - size.width,
      y: point.y + rise,
    })),
  );
  const centered = clamp(point.x - size.width / 2, 0, box.width - size.width);
  const slides: number[] = [];
  for (let x = 0; x <= box.width - size.width; x += LABEL_GAP) slides.push(x);
  slides.sort((a, b) => Math.abs(a - centered) - Math.abs(b - centered));
  const rows = [under, over, under + size.height, over - size.height];
  const around = rows.flatMap((rise) =>
    [centered, ...slides].map((x) => ({ side: first.side, x, y: point.y + rise })),
  );
  for (const place of [...beside, ...around]) {
    const label = { ...place, width: size.width, height: size.height };
    const inside =
      label.x >= 0 &&
      label.y >= 0 &&
      label.x + label.width <= box.width &&
      label.y + label.height <= box.height;
    if (inside && !others.some((rect) => overlaps(label, rect))) return label;
  }
  return first;
}

export const LABEL_FONT_PX = 12;

export function estimateTextSize(text: string, fontPx: number = LABEL_FONT_PX): SceneSize {
  return { width: Math.ceil(text.length * fontPx * 0.6), height: Math.ceil(fontPx * 1.4) };
}

function overlaps(a: SceneRect, b: SceneRect): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

const LIGHT_CLEARANCE = 6;

export function placeMarginMark(
  points: ScenePoint[],
  margin: SceneMargin,
  size: SceneSize,
  labels: SceneRect[],
  box: Pick<SceneBox, "width" | "height">,
): SceneRect | null {
  const a = points[margin.from];
  const b = points[margin.to];
  const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const top = Math.min(a.y, b.y);
  const bottom = Math.max(a.y, b.y);
  const left = Math.min(a.x, b.x);
  const right = Math.max(a.x, b.x);
  const blocked = [...labels, ...points.map(lightRect)];

  const step = size.height;
  const farthest = Math.max(box.width, box.height);
  for (let away = LABEL_GAP; away <= farthest; away += step) {
    const places: ScenePoint[] = [
      { x: middle.x - size.width / 2, y: top - away - size.height },
      { x: middle.x - size.width / 2, y: bottom + away },
      { x: left - away - size.width, y: middle.y - size.height / 2 },
      { x: right + away, y: middle.y - size.height / 2 },
    ];
    for (const place of places) {
      const mark = { ...place, width: size.width, height: size.height };
      const inside =
        mark.x >= 0 &&
        mark.y >= 0 &&
        mark.x + mark.width <= box.width &&
        mark.y + mark.height <= box.height;
      if (inside && !blocked.some((rect) => overlaps(mark, rect))) return mark;
    }
  }
  return null;
}

export const HINT_TEXT = "TAP OR SLIDE";

const HINT_INSET = 8;

export type SceneLayout = {
  points: ScenePoint[];
  guides: SceneGuide[];
  labels: (SceneRect & { side: LabelSide })[];
  guideLabels: SceneRect[];
  mark: SceneRect | null;
  hint: SceneRect | null;
};

function placeGuideLabel(
  guide: SceneGuide,
  size: SceneSize,
  blocked: SceneRect[],
  box: Pick<SceneBox, "width" | "height">,
): SceneRect {
  const ends = [...guide.points].sort((a, b) => a.x - b.x);
  const left = ends[0];
  const right = ends[ends.length - 1];
  const over = (point: ScenePoint) => point.y - LABEL_GAP / 2 - size.height;
  const under = (point: ScenePoint) => point.y + LABEL_GAP / 2;
  const places = [
    { x: left.x, y: over(left) },
    { x: right.x - size.width, y: over(right) },
    { x: left.x, y: under(left) },
    { x: right.x - size.width, y: under(right) },
  ].map((place) => ({
    x: clamp(place.x, 0, box.width - size.width),
    y: clamp(place.y, 0, box.height - size.height),
    width: size.width,
    height: size.height,
  }));
  return places.find((place) => !blocked.some((rect) => overlaps(place, rect))) ?? places[0];
}

function placeHint(
  size: SceneSize,
  blocked: SceneRect[],
  box: Pick<SceneBox, "width" | "height">,
): SceneRect | null {
  const left = HINT_INSET;
  const right = box.width - HINT_INSET - size.width;
  const top = HINT_INSET;
  const bottom = box.height - HINT_INSET - size.height;
  const corners = [
    { x: left, y: top },
    { x: right, y: top },
    { x: right, y: bottom },
    { x: left, y: bottom },
  ];
  for (const corner of corners) {
    const hint = { ...corner, width: size.width, height: size.height };
    if (!blocked.some((rect) => overlaps(hint, rect))) return hint;
  }
  return null;
}

export function layoutScene(
  scene: HeroScene,
  box: SceneBox,
  measure: (text: string) => SceneSize = (text) => estimateTextSize(text),
): SceneLayout {
  const points = placeLights(scene, box);
  const guides = placeGuides(scene, box);
  const labels = scene.lights.map((light, index) =>
    placeLightLabel(points, index, measure(light.label), box),
  );
  const ends = scene.margin ? [scene.margin.from, scene.margin.to] : [];
  const shown = [...new Set([...ends, ...(scene.restIndex === null ? [] : [scene.restIndex])])].map(
    (index) => labels[index],
  );
  const mark = scene.margin
    ? placeMarginMark(points, scene.margin, measure(scene.margin.text), shown, box)
    : null;
  const blocked = [...points.map(lightRect), ...shown, ...(mark ? [mark] : [])];
  const guideLabels: SceneRect[] = [];
  for (const guide of guides) {
    const label = placeGuideLabel(guide, measure(guide.label), [...blocked, ...guideLabels], box);
    guideLabels.push(label);
  }
  const hint = placeHint(measure(HINT_TEXT), [...blocked, ...guideLabels], box);
  return { points, guides, labels, guideLabels, mark, hint };
}
