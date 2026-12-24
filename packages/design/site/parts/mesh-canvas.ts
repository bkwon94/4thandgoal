import {
  type MeshLine,
  type MeshNodes,
  type MeshWeight,
  meshNodes,
  pointOnLine,
  pullSigma,
  turnPulls,
} from "./mesh-math";

type MeshPoint = { x: number; y: number };

type MeshAnchor = MeshPoint & { w: number; h: number };

export type MeshDrive = (
  now: number,
  anchors: readonly MeshAnchor[],
) => {
  weights: MeshWeight[];
  busy: boolean;
  pulses?: number;
  flash?: { at: MeshAnchor; amount: number };
  lightIn?: MeshAnchor;
};

const IDLE_DRIVE: MeshDrive = () => ({ weights: [], busy: false });

const WAIT_PULL = 0.5;

export function waitDrive(start: number): MeshDrive {
  return (now, anchors) => {
    const pulls = turnPulls(now - start, anchors.length, WAIT_PULL);
    return {
      weights: anchors.map((a, i) => ({ x: a.x, y: a.y, pull: pulls[i] })),
      busy: true,
      pulses: 1,
    };
  };
}

const FLASH_PEAK_MS = 60;
const FLASH_FADE_MS = 180;
const FLASH_END_MS = 600;
const DIP_START_MS = 150;
const DIP_END_MS = 1300;
const REVEAL_PULL = 0.55;

function flashAt(since: number): number {
  if (since < 0 || since >= FLASH_END_MS) return 0;
  return since < FLASH_PEAK_MS
    ? since / FLASH_PEAK_MS
    : Math.exp(-(since - FLASH_PEAK_MS) / FLASH_FADE_MS);
}

function dipAt(since: number): number {
  const u = (since - DIP_START_MS) / (DIP_END_MS - DIP_START_MS);
  if (u <= 0 || u >= 1) return 0;
  return REVEAL_PULL * Math.sin(Math.PI * u ** 0.6) ** 2;
}

export function revealDrive(start: number, favored: number | null): MeshDrive {
  return (now, anchors) => {
    const since = now - start;
    const at = favored === null ? undefined : anchors[favored];
    if (!at) return { weights: anchors.map((a) => ({ x: a.x, y: a.y, pull: 0 })), busy: false };
    const flash = flashAt(since);
    const dip = dipAt(since);
    return {
      weights: anchors.map((a, i) => ({ x: a.x, y: a.y, pull: i === favored ? dip : 0 })),
      busy: since < DIP_END_MS,
      flash: flash > 0 ? { at, amount: flash } : undefined,
      lightIn: at,
    };
  };
}

export type MeshParts = {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  hero: HTMLElement;
  probe: HTMLElement;
  motionOff: boolean;
  drive?: MeshDrive;
};

const DOT_SIZE = 1.6;
const DOT_ALPHA = 0.22;
const GLOW = { rx: 0.38, ry: 0.46, cy: 1.12, fade: 0.7 };
const HOLE_DEPTH = 0.5;
const HOLE_DEPTH_SMALL = 0.88;
const SMALL_TEXT_PX = 14;
const HOLE_BLUR = 10;
const HOLE_PAD_X = 8;
const HOLE_PAD_Y = 6;
const SETTLE_MS = 400;
const MAX_DPR = 2;
const FAR = 10000;

const WEIGHT_LIGHT = 0.8;
const WEIGHT_LIGHT_REACH = 2.6;

const FLASH_PEAK = 0.95;
const REGION_PAD_Y = 4;
const REGION_CORE = 0.6;

const PULSE_COUNT = 8;
const PULSE_SPEED = 2.2;
const PULSE_BOOST = 3;
const PULSE_TAIL = 2.4;
const TAIL_STEPS = 12;
const BLOOM = 12;
const PULSE_CLEAR = 2 * BLOOM;
const PULSE_FADE = 3;
const MAX_STEP_S = 1 / 30;

type Hole = { x: number; y: number; w: number; h: number; depth: number };
type Pulse = MeshLine & { t: number; sign: 1 | -1; speed: number };

// WARNING: Only the browser resolves color-mix() and oklch() to channels, so a 1px canvas draws the color and reads it back.
function channels(color: string): [number, number, number, number] {
  const probe = document.createElement("canvas").getContext("2d");
  if (!probe) return [0, 0, 0, 0];
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
  return [r, g, b, a / 255];
}

function insideSteadyBox({ target }: MutationRecord): boolean {
  const el = target instanceof Element ? target : target.parentElement;
  return Boolean(el?.closest("[data-mesh-steady]"));
}

export function runMesh({
  canvas,
  ctx,
  hero,
  probe,
  motionOff,
  drive = IDLE_DRIVE,
}: MeshParts): () => void {
  const content = hero.querySelector<HTMLElement>(":scope > [data-hero-content]");
  let width = 0;
  let height = 0;
  let dpr = 1;
  let pitch = 24;
  let colors = {
    grid: "",
    dot: "",
    glow: [0, 0, 0, 0] as number[],
    pulse: [0, 0, 0, 0] as number[],
  };
  let raf = 0;
  let inView = true;
  let owed = true;
  let settleUntil = 0;
  let frames = 0;
  let layoutStale = true;
  let holeList: Hole[] = [];
  let anchors: MeshAnchor[] = [];
  const mask = document.createElement("canvas");
  const maskCtx = mask.getContext("2d");
  const region = document.createElement("canvas");
  const regionCtx = region.getContext("2d");
  let pulses: Pulse[] = [];
  let pulseShare = 0;
  let lastNow = 0;

  function readColors() {
    const [grid, glow, dot, pulse] = Array.from(probe.children).map(
      (child) => getComputedStyle(child).color,
    );
    colors = { grid, dot, glow: channels(glow), pulse: channels(pulse ?? glow) };
    pitch =
      parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue("--spacing-hero-grid"),
      ) || 24;
  }

  function resize() {
    const box = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    width = box.width;
    height = box.height;
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    mask.width = canvas.width;
    mask.height = canvas.height;
    region.width = canvas.width;
    region.height = canvas.height;
    layoutStale = true;
  }

  function holes(): Hole[] {
    if (!content) return [];
    const origin = canvas.getBoundingClientRect();
    const list: Hole[] = [];
    const add = (box: DOMRect, depth: number) => {
      if (box.width > 0 && box.height > 0)
        list.push({
          x: box.left - origin.left,
          y: box.top - origin.top,
          w: box.width,
          h: box.height,
          depth,
        });
    };
    const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement;
      if (!el || !node.textContent?.trim() || el.closest("[data-mesh-skip]")) continue;
      const depth =
        parseFloat(getComputedStyle(el).fontSize) <= SMALL_TEXT_PX ? HOLE_DEPTH_SMALL : HOLE_DEPTH;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const line of range.getClientRects()) add(line, depth);
    }
    for (const chip of content.querySelectorAll("[data-mesh-hole]"))
      add(chip.getBoundingClientRect(), HOLE_DEPTH);
    return list;
  }

  function readAnchors(): MeshAnchor[] {
    if (!content) return [];
    const origin = canvas.getBoundingClientRect();
    return Array.from(content.querySelectorAll("[data-mesh-anchor]"), (el) => {
      const box = el.getBoundingClientRect();
      return {
        x: box.left - origin.left + box.width / 2,
        y: box.top - origin.top + box.height / 2,
        w: box.width,
        h: box.height,
      };
    });
  }

  function readLayout() {
    layoutStale = false;
    holeList = holes();
    anchors = readAnchors();
    if (!maskCtx) return;
    maskCtx.setTransform(1, 0, 0, 1, 0, 0);
    maskCtx.clearRect(0, 0, mask.width, mask.height);
    maskCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    maskCtx.fillStyle = "#000";
    maskCtx.shadowColor = "#000";
    // WARNING: A canvas shadow ignores the context transform, so the blur and the offset scale by the pixel ratio here.
    maskCtx.shadowBlur = HOLE_BLUR * dpr;
    maskCtx.shadowOffsetX = FAR * dpr;
    for (const hole of holeList) {
      maskCtx.globalAlpha = hole.depth;
      maskCtx.fillRect(
        hole.x - HOLE_PAD_X - FAR,
        hole.y - HOLE_PAD_Y,
        hole.w + 2 * HOLE_PAD_X,
        hole.h + 2 * HOLE_PAD_Y,
      );
    }
    maskCtx.globalAlpha = 1;
  }

  function gridPath({ cols, rows, x, y }: MeshNodes): Path2D {
    const path = new Path2D();
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const k = j * cols + i;
        if (i === 0) path.moveTo(x[k], y[k]);
        else path.lineTo(x[k], y[k]);
      }
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const k = j * cols + i;
        if (j === 0) path.moveTo(x[k], y[k]);
        else path.lineTo(x[k], y[k]);
      }
    return path;
  }

  function drawGrid(nodes: MeshNodes, path: Path2D) {
    const { x, y } = nodes;
    ctx.lineWidth = 1;
    ctx.strokeStyle = colors.grid;
    ctx.stroke(path);
    ctx.globalAlpha = DOT_ALPHA;
    ctx.fillStyle = colors.dot;
    const half = DOT_SIZE / 2;
    for (let k = 0; k < x.length; k++) ctx.fillRect(x[k] - half, y[k] - half, DOT_SIZE, DOT_SIZE);
    ctx.globalAlpha = 1;
  }

  function drawWeightLight(path: Path2D, weights: MeshWeight[]) {
    const [r, g, b] = colors.pulse;
    const reach = pullSigma(width) * WEIGHT_LIGHT_REACH;
    for (const w of weights) {
      if (w.pull < 0.01) continue;
      const peak = Math.min(1, w.pull / WAIT_PULL) * WEIGHT_LIGHT;
      const fill = ctx.createRadialGradient(w.x, w.y, 0, w.x, w.y, reach);
      fill.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${peak})`);
      fill.addColorStop(0.4, `rgba(${r}, ${g}, ${b}, ${peak * 0.4})`);
      fill.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.strokeStyle = fill;
      ctx.stroke(path);
    }
  }

  function drawInBox(path: Path2D, at: MeshAnchor, alpha: number) {
    if (!regionCtx || region.width < 1 || region.height < 1 || alpha < 0.01) return;
    const [r, g, b] = colors.pulse;
    regionCtx.setTransform(1, 0, 0, 1, 0, 0);
    regionCtx.globalCompositeOperation = "source-over";
    regionCtx.clearRect(0, 0, region.width, region.height);
    regionCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    regionCtx.lineWidth = 1;
    regionCtx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${Math.min(1, alpha)})`;
    regionCtx.stroke(path);
    regionCtx.globalCompositeOperation = "destination-in";
    regionCtx.translate(at.x, at.y);
    regionCtx.scale(at.w / 2 + pitch, at.h / 2 + REGION_PAD_Y);
    const keep = regionCtx.createRadialGradient(0, 0, 0, 0, 0, 1);
    keep.addColorStop(0, "#000");
    keep.addColorStop(REGION_CORE, "#000");
    keep.addColorStop(1, "rgba(0, 0, 0, 0)");
    regionCtx.fillStyle = keep;
    regionCtx.fillRect(-1, -1, 2, 2);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(region, 0, 0);
    ctx.restore();
  }

  function drawFlash(path: Path2D, flash: { at: MeshAnchor; amount: number }) {
    drawInBox(path, flash.at, FLASH_PEAK * flash.amount);
  }

  function clearOf(px: number, py: number): number {
    let f = 1;
    for (const hole of holeList) {
      const dx = Math.max(hole.x - HOLE_PAD_X - px, 0, px - (hole.x + hole.w + HOLE_PAD_X));
      const dy = Math.max(hole.y - HOLE_PAD_Y - py, 0, py - (hole.y + hole.h + HOLE_PAD_Y));
      if (dx >= PULSE_CLEAR || dy >= PULSE_CLEAR) continue;
      f = Math.min(f, Math.hypot(dx, dy) / PULSE_CLEAR);
      if (f === 0) return 0;
    }
    return Math.min(1, f);
  }

  function spawn(nodes: MeshNodes, spread: boolean): Pulse {
    const dir: "h" | "v" = Math.random() < 0.5 ? "h" : "v";
    const sign: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
    const lines = dir === "h" ? nodes.rows : nodes.cols;
    const length = dir === "h" ? nodes.cols : nodes.rows;
    const near =
      anchors.length > 0 && Math.random() < 0.5
        ? anchors[Math.floor(Math.random() * anchors.length)]
        : null;
    const index = near
      ? Math.round(((dir === "h" ? near.y : near.x) + pitch) / pitch + (Math.random() - 0.5) * 6)
      : 1 + Math.floor(Math.random() * (lines - 2));
    const t = spread
      ? Math.random() * (length - 1)
      : sign > 0
        ? -PULSE_TAIL
        : length - 1 + PULSE_TAIL;
    return {
      dir,
      index: Math.max(1, Math.min(lines - 2, index)),
      t,
      sign,
      speed: PULSE_SPEED * (0.8 + Math.random() * 0.4),
    };
  }

  function drawPulses(nodes: MeshNodes, weights: MeshWeight[], want: number, step: number) {
    pulseShare += (want - pulseShare) * Math.min(1, step * PULSE_FADE);
    if (want > 0) {
      const spread = pulses.length === 0;
      while (pulses.length < PULSE_COUNT) pulses.push(spawn(nodes, spread));
    }
    if (pulseShare < 0.01 && want === 0) {
      pulses = [];
      return;
    }
    const [r, g, b] = colors.pulse;
    const twoSigmaSq = 2 * pullSigma(width) ** 2;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    pulses = pulses.filter((pulse) => {
      const head = pointOnLine(nodes, pulse, pulse.t);
      let boost = 0;
      for (const w of weights)
        boost += w.pull * Math.exp(-((head.x - w.x) ** 2 + (head.y - w.y) ** 2) / twoSigmaSq);
      pulse.t += pulse.sign * pulse.speed * (1 + PULSE_BOOST * boost) * step;
      const length = pulse.dir === "h" ? nodes.cols : nodes.rows;
      if (pulse.t < -PULSE_TAIL || pulse.t > length - 1 + PULSE_TAIL) return false;
      for (let i = TAIL_STEPS; i >= 1; i--) {
        const u = i / TAIL_STEPS;
        const at = pointOnLine(nodes, pulse, pulse.t - pulse.sign * u * PULSE_TAIL);
        const alpha = pulseShare * (1 - u) ** 2 * 0.9 * clearOf(at.x, at.y);
        if (alpha < 0.01) continue;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(at.x, at.y, 0.8 + (1 - u) * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
      const clear = clearOf(head.x, head.y) * pulseShare;
      if (clear < 0.01) return true;
      const bloom = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, BLOOM);
      bloom.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.5 * clear})`);
      bloom.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.globalAlpha = 1;
      ctx.fillStyle = bloom;
      ctx.fillRect(head.x - BLOOM, head.y - BLOOM, 2 * BLOOM, 2 * BLOOM);
      ctx.fillStyle = `rgb(${(r + 255 * 2) / 3}, ${(g + 255 * 2) / 3}, ${(b + 255 * 2) / 3})`;
      ctx.globalAlpha = clear;
      ctx.beginPath();
      ctx.arc(head.x, head.y, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      return true;
    });
    ctx.restore();
  }

  function drawGlow() {
    const [r, g, b, a] = colors.glow;
    ctx.save();
    ctx.translate(width, height * GLOW.cy);
    ctx.scale(width * GLOW.rx, height * GLOW.ry);
    const fill = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    // WARNING: Canvas gradients blend toward the color of a transparent stop, so the end stop keeps the glow color at zero alpha.
    fill.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${a})`);
    fill.addColorStop(GLOW.fade, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.fillStyle = fill;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  function cutHoles() {
    if (mask.width < 1 || mask.height < 1) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "destination-out";
    ctx.drawImage(mask, 0, 0);
    ctx.restore();
  }

  function frame(now: number) {
    raf = 0;
    owed = false;
    if (layoutStale || now < settleUntil) readLayout();
    const step = lastNow ? Math.min(MAX_STEP_S, (now - lastNow) / 1000) : 0;
    lastNow = now;
    const drawn = drive(now, anchors);
    const weights = motionOff ? [] : drawn.weights;
    const pulseWant = motionOff ? 0 : (drawn.pulses ?? 0);
    const flash = motionOff ? undefined : drawn.flash;
    ctx.clearRect(0, 0, width, height);
    if (width >= 2 && height >= 2) {
      const nodes = meshNodes(width, height, pitch, weights);
      const path = gridPath(nodes);
      drawGrid(nodes, path);
      if (drawn.lightIn)
        drawInBox(
          path,
          drawn.lightIn,
          Math.min(1, Math.max(0, ...weights.map((w) => w.pull)) / WAIT_PULL) * WEIGHT_LIGHT,
        );
      else drawWeightLight(path, weights);
      if (flash) drawFlash(path, flash);
      drawGlow();
      drawPulses(nodes, weights, pulseWant, step);
      cutHoles();
    }
    canvas.dataset.meshFrames = String(++frames);
    canvas.dataset.meshPulls = (
      motionOff ? drawn.weights.map(() => 0) : drawn.weights.map((w) => w.pull)
    )
      .map((p) => p.toFixed(3))
      .join(",");
    canvas.dataset.meshFlash = (flash?.amount ?? 0).toFixed(3);
    const fading = pulses.length > 0 && pulseShare >= 0.01;
    if (((drawn.busy || fading) && !motionOff) || now < settleUntil) schedule();
    else lastNow = 0;
  }

  function schedule() {
    owed = true;
    if (raf || !inView || document.hidden) return;
    raf = requestAnimationFrame(frame);
  }

  function touch() {
    layoutStale = true;
    if (!motionOff) settleUntil = performance.now() + SETTLE_MS;
    schedule();
  }

  function onMutations(records: MutationRecord[]) {
    if (records.every(insideSteadyBox)) {
      layoutStale = true;
      schedule();
    } else touch();
  }

  function pause() {
    lastNow = 0;
    if (!raf) return;
    cancelAnimationFrame(raf);
    raf = 0;
    owed = true;
  }

  readColors();
  resize();
  schedule();

  const sized = new ResizeObserver(() => {
    resize();
    touch();
  });
  sized.observe(canvas);
  if (content) sized.observe(content);
  const changed = new MutationObserver(onMutations);
  if (content) changed.observe(content, { childList: true, subtree: true, characterData: true });
  const themed = new MutationObserver(() => {
    readColors();
    touch();
  });
  themed.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  const seen = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (!inView) pause();
    else if (owed) schedule();
  });
  seen.observe(canvas);
  const onVisibility = () => {
    if (document.hidden) pause();
    else if (owed) schedule();
  };
  document.addEventListener("visibilitychange", onVisibility);

  return () => {
    if (raf) cancelAnimationFrame(raf);
    sized.disconnect();
    changed.disconnect();
    themed.disconnect();
    seen.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
  };
}
