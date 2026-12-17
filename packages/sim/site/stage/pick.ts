export function pickRun(weights: number[], random: () => number): number {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const at = random() * total;
  let end = 0;
  let last = 0;
  for (const [index, weight] of weights.entries()) {
    if (weight <= 0) continue;
    end += weight;
    last = index;
    if (at < end) return index;
  }
  // WARNING: JavaScript float sums can end just under the random point, so the loop can fall through; the last weighted run must take it.
  return last;
}
