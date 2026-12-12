/* The types of scripts/verify/explore.mjs, for the rules of the property run. */
export type ExploreOptions = {
  site: string;
  spec?: string;
  url: string;
  out: string;
  time: string;
  width: number;
  height: number;
  exitOnViolation?: boolean;
  log: (line: string) => void;
};
export function exploreSite(options: ExploreOptions): Promise<{
  code: number;
  states: number;
  violations: { property: string; url: string }[];
}>;
