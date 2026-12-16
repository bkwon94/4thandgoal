export type StageSide = {
  team: string;
  manager: string;
  gets: { name: string; position: string }[];
};

export type StageTrade = StageSide[];

const FIRST_LINE = "Weighing the sides";
const LAST_LINE = "Weighing it all together";

const GENERAL_LINES = [
  "Checking roster fit",
  "Reading the standings",
  "Looking at the schedule ahead",
  "Reading recent usage",
  "Checking the injury report",
  "Sizing up the upside",
  "Following the playoff race",
];

const PATTERN = "GNGGNGNGNG";

const NAME_SHAPES: ((side: StageSide, round: number) => string | null)[] = [
  (side, round) =>
    side.gets.length > 0 ? `Reading ${side.gets[round % side.gets.length].name}'s season` : null,
  (side, round) =>
    side.gets.length > 0
      ? `Checking ${side.team}'s depth at ${side.gets[round % side.gets.length].position}`
      : null,
  (side) => `Weighing what ${side.manager} gives up`,
];

function namedLines(trade: StageTrade): string[] {
  const lines = new Set<string>();
  for (let k = 0; k < 4 * trade.length * NAME_SHAPES.length; k++) {
    const line = NAME_SHAPES[k % NAME_SHAPES.length](
      trade[k % trade.length],
      Math.floor(k / trade.length),
    );
    if (line) lines.add(line);
  }
  return [...lines];
}

export function stageLines(trade: StageTrade): string[] {
  const named = namedLines(trade).slice(0, PATTERN.split("N").length - 1);
  const general = [...GENERAL_LINES];
  const middle = [...PATTERN].map((slot) => {
    const line =
      slot === "N" ? (named.shift() ?? general.shift()) : (general.shift() ?? named.shift());
    return line ?? "";
  });
  return [FIRST_LINE, ...middle, LAST_LINE];
}
