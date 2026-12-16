export type TopicKind = "league" | "personal" | "judgment";

export type Topic = { key: string; name: string; chip: string; kind: TopicKind };

export const TOPICS: readonly Topic[] = [
  { key: "week_recap", name: "Week recap", chip: "Recap", kind: "league" },
  { key: "last_matchup", name: "Your last matchup", chip: "Result", kind: "league" },
  { key: "next_matchup", name: "Your next matchup", chip: "Next game", kind: "league" },
  { key: "power_rankings", name: "Power rankings", chip: "Ranks", kind: "league" },
  { key: "playoff_race", name: "Playoff race", chip: "Playoffs", kind: "league" },
  { key: "your_season", name: "Your season", chip: "Season", kind: "league" },
  {
    key: "leaders_trades",
    name: "Position leaders and recent trades",
    chip: "Leaders",
    kind: "league",
  },
  { key: "waiver_targets", name: "Waiver targets", chip: "Waivers", kind: "personal" },
  { key: "stack_up", name: "How you stack up", chip: "Roster", kind: "personal" },
  { key: "weak_spots", name: "Weak spots", chip: "Holes", kind: "personal" },
  { key: "start_sit", name: "Start or sit", chip: "Start/sit", kind: "personal" },
  { key: "sell_high", name: "Sell high or buy low", chip: "Sell high", kind: "judgment" },
  { key: "trade_ideas", name: "Trade ideas", chip: "Trades", kind: "judgment" },
  { key: "trade_check", name: "Trade check", chip: "Check", kind: "judgment" },
];

export function openTopics(tradesClosed: boolean): readonly Topic[] {
  return tradesClosed ? TOPICS.filter((topic) => topic.kind !== "judgment") : TOPICS;
}

export function topicName(key: string): string {
  return TOPICS.find((topic) => topic.key === key)?.name ?? key;
}

export const SUGGESTION_COUNT = 3;

const DAY_LEADS: Record<number, string[]> = {
  0: ["start_sit", "next_matchup", "weak_spots", "playoff_race"],
  1: ["next_matchup", "playoff_race", "power_rankings"],
  2: ["week_recap", "last_matchup", "power_rankings", "playoff_race"],
  3: ["waiver_targets", "weak_spots", "start_sit", "power_rankings", "week_recap", "playoff_race"],
  4: ["start_sit", "next_matchup", "trade_ideas", "sell_high", "weak_spots", "playoff_race"],
  5: ["start_sit", "next_matchup", "weak_spots", "playoff_race"],
  6: ["start_sit", "next_matchup", "weak_spots", "playoff_race"],
};

export function dayOrder(day: number, tradesClosed = false): string[] {
  const kept = openTopics(tradesClosed).map((topic) => topic.key);
  const leads = (DAY_LEADS[day] ?? []).filter((key) => kept.includes(key));
  return [...leads, ...kept.filter((key) => !leads.includes(key))];
}

export function pickSuggestions(
  day: number,
  facts: Record<string, string>,
  opened: Record<string, string>,
  urgent: string[] = [],
  tradesClosed = false,
): string[] {
  const order = dayOrder(day, tradesClosed);
  return [
    ...urgent.filter((key) => order.includes(key)),
    ...order.filter((key) => !urgent.includes(key)),
  ]
    .filter((key) => key in facts && opened[key] !== facts[key])
    .slice(0, SUGGESTION_COUNT);
}
