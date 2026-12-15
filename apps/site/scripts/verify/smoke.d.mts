/* The types of scripts/verify/smoke.mjs, for the rules of the smoke run. */
export type SmokeBullet = {
  label: string;
  condition: string | null;
  sizes: string[] | null;
  commands: string[];
};
export type SmokeFeature = {
  name: string;
  claude: boolean;
  layout: boolean;
  bullets: SmokeBullet[];
};
export type SmokeOptions = {
  features: SmokeFeature[];
  url: string;
  api?: string;
  out: string;
  tradesClosed?: boolean;
  season?: number;
  week?: number | null;
  log: (line: string) => void;
};
export function runSmoke(options: SmokeOptions): Promise<{ failures: string[] }>;
