export type AnalyzerMode = "grade" | "find";

export function readMode(search: string, finderOn: boolean): AnalyzerMode {
  const mode = new URLSearchParams(search).get("mode");
  return mode === "find" && finderOn ? "find" : "grade";
}

export function withMode(search: string, mode: AnalyzerMode): string {
  const query = new URLSearchParams(search);
  query.set("mode", mode);
  return `?${query.toString()}`;
}
