export type MeshWeight = { x: number; y: number; pull: number };

export type MeshNodes = { cols: number; rows: number; x: Float32Array; y: Float32Array };

const PULL_SIGMA = 85;
const PULL_SIGMA_SHARE = 0.18;

const MIN_PULL = 0.002;

export function pullSigma(width: number): number {
  return Math.min(PULL_SIGMA, width * PULL_SIGMA_SHARE);
}

export function meshNodes(
  width: number,
  height: number,
  pitch: number,
  weights: readonly MeshWeight[],
): MeshNodes {
  const cols = Math.ceil(width / pitch) + 3;
  const rows = Math.ceil(height / pitch) + 3;
  const origin = -pitch + 0.5;
  const x = new Float32Array(cols * rows);
  const y = new Float32Array(cols * rows);
  const live = weights.filter((w) => w.pull > MIN_PULL);
  const twoSigmaSq = 2 * pullSigma(width) ** 2;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const nx = origin + i * pitch;
      const ny = origin + j * pitch;
      let dx = 0;
      let dy = 0;
      for (const w of live) {
        const ox = nx - w.x;
        const oy = ny - w.y;
        const pull = Math.exp(-(ox * ox + oy * oy) / twoSigmaSq) * w.pull;
        dx -= ox * pull;
        dy -= oy * pull;
      }
      const k = j * cols + i;
      x[k] = nx + dx;
      y[k] = ny + dy;
    }
  }
  return { cols, rows, x, y };
}

export const TURN_MS = 1250;

export function turnPulls(since: number, count: number, peak: number): number[] {
  const pulls = new Array<number>(count).fill(0);
  if (count === 0 || since < 0) return pulls;
  const phase = since / TURN_MS;
  const turn = Math.floor(phase);
  pulls[turn % count] = peak * Math.sin(Math.PI * (phase - turn)) ** 2;
  return pulls;
}

export type MeshLine = { dir: "h" | "v"; index: number };

export function pointOnLine(
  { cols, rows, x, y }: MeshNodes,
  line: MeshLine,
  t: number,
): { x: number; y: number } {
  const count = line.dir === "h" ? cols : rows;
  const at = Math.max(0, Math.min(count - 1.001, t));
  const k = Math.floor(at);
  const f = at - k;
  const node = (n: number) => (line.dir === "h" ? line.index * cols + n : n * cols + line.index);
  const a = node(k);
  const b = node(k + 1);
  return { x: x[a] + (x[b] - x[a]) * f, y: y[a] + (y[b] - y[a]) * f };
}
