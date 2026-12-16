const REST = 0.001;

export function springCurve({
  bounce = 0.3,
  steps = 40,
}: { bounce?: number; steps?: number } = {}): string {
  const damping = 1 - Math.min(Math.max(bounce, 0), 0.9);
  const frequency = Math.log(1 / REST) / damping;
  const position = (t: number) => {
    const decay = Math.exp(-damping * frequency * t);
    if (damping >= 1) return 1 - decay * (1 + frequency * t);
    const swing = frequency * Math.sqrt(1 - damping * damping);
    return (
      1 - decay * (Math.cos(swing * t) + ((damping * frequency) / swing) * Math.sin(swing * t))
    );
  };
  const values = Array.from(
    { length: steps + 1 },
    (_, step) => Math.round(position(step / steps) * 10000) / 10000,
  );
  values[0] = 0;
  values[steps] = 1;
  return `linear(${values.join(", ")})`;
}
