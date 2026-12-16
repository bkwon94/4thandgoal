import { z } from "zod";

export const sentenceSchema = z.object({
  text: z.string(),
  fact_ids: z.array(z.string()),
  roster_id: z.number().nullable().optional(),
});

export const blurbSchema = z.object({
  chapter: z.string(),
  sentences: z.array(sentenceSchema),
  attempt: z.number(),
  fallback: z.boolean(),
});

const prose = { blurb: blurbSchema.nullable() };

export const titleLeaderSchema = z.object({
  roster_id: z.number(),
  name: z.string(),
  title_odds: z.number(),
});

export const recordLeaderSchema = z.object({
  roster_id: z.number(),
  name: z.string(),
  wins: z.number(),
  losses: z.number(),
  ties: z.number(),
  title_odds: z.number().nullable(),
  title_rank: z.number().nullable(),
});

export const openerSchema = z.object({
  title: z.string(),
  facts: z.object({ leaders: z.array(titleLeaderSchema), record_leader: recordLeaderSchema }),
  ...prose,
});

export const teamStateSchema = z.object({
  roster_id: z.number(),
  name: z.string(),
  rank: z.number(),
  wins: z.number(),
  losses: z.number(),
  ties: z.number(),
  points_for: z.number(),
  points_against: z.number(),
  streak: z.object({ kind: z.enum(["W", "L"]), length: z.number() }).nullable(),
  playoff_odds: z.number().nullable(),
});

export const stateChapterSchema = z.object({
  key: z.literal("state"),
  title: z.string(),
  facts: z.object({ teams: z.array(teamStateSchema) }),
  ...prose,
});

export const windowRecordSchema = z.object({
  first_week: z.number(),
  last_week: z.number(),
  wins: z.number(),
  losses: z.number(),
  ties: z.number(),
});

export const arcSchema = z.object({
  kind: z.enum([
    "Turnaround",
    "Collapse",
    "Wire to wire",
    "Never got going",
    "Roller coaster",
    "Snakebit",
    "Smoke and mirrors",
    "Heater",
  ]),
  swing: z.number(),
  start: windowRecordSchema.nullable(),
  now: windowRecordSchema.nullable(),
  win_streak: z.number().nullable(),
  loss_streak: z.number().nullable(),
  schedule_luck: z.number().nullable(),
});

export const teamArcsSchema = z.object({
  roster_id: z.number(),
  name: z.string(),
  arcs: z.array(arcSchema),
});

export const arcsChapterSchema = z.object({
  key: z.literal("arcs"),
  title: z.string(),
  facts: z.object({ teams: z.array(teamArcsSchema) }),
  ...prose,
});

export const teamLuckSchema = z.object({
  roster_id: z.number(),
  name: z.string(),
  head_to_head_wins: z.number(),
  all_play_wins: z.number(),
  schedule_luck: z.number(),
  points_against: z.number(),
  points_against_rank: z.number(),
  close_wins: z.number(),
  close_losses: z.number(),
  close_ties: z.number(),
});

export const swapCellSchema = z.object({
  schedule_of: z.number(),
  wins: z.number(),
  losses: z.number(),
  ties: z.number(),
});

export const swapRowSchema = z.object({
  roster_id: z.number(),
  name: z.string(),
  cells: z.array(swapCellSchema),
});

export const bestMissedSchema = swapCellSchema.extend({ roster_id: z.number() });

export const swapRecordSchema = z.object({
  wins: z.number(),
  losses: z.number(),
  ties: z.number(),
});

export const swapEndSchema = swapRecordSchema.extend({
  schedules: z.array(z.number()),
  change: z.number(),
});

export const bestAndWorstSchema = z.object({
  roster_id: z.number(),
  name: z.string(),
  real: swapRecordSchema,
  best: swapEndSchema,
  worst: swapEndSchema,
});

export const scheduleSwapSchema = z.object({
  rows: z.array(swapRowSchema),
  best_missed: z.array(bestMissedSchema),
  most_better: z.object({ roster_id: z.number(), count: z.number() }).nullable(),
  best_and_worst: z.array(bestAndWorstSchema),
});

export const luckExampleSchema = z.object({
  roster_id: z.number(),
  name: z.string(),
  week: z.number(),
  score: z.number(),
  outscored: z.number(),
  others: z.number(),
  week_wins: z.number(),
  season_outscored: z.number(),
  season_games: z.number(),
  all_play_wins: z.number(),
  head_to_head_wins: z.number(),
  schedule_luck: z.number(),
});

export const luckChapterSchema = z.object({
  key: z.literal("luck"),
  title: z.string(),
  facts: z.object({
    teams: z.array(teamLuckSchema),
    swap: scheduleSwapSchema,
    example: luckExampleSchema.nullable(),
    weeks: z.number(),
    median_games: z.number(),
  }),
  ...prose,
});

export const injuredStarterSchema = z.object({
  player_id: z.string(),
  name: z.string(),
  position: z.string(),
  games: z.number(),
  weeks: z.array(z.number()),
});

export const teamInjuryTollSchema = z.object({
  roster_id: z.number(),
  name: z.string(),
  rank: z.number(),
  games: z.number(),
  players: z.array(injuredStarterSchema),
});

export const injuryChapterSchema = z.object({
  key: z.literal("injuries"),
  title: z.string(),
  facts: z.object({ teams: z.array(teamInjuryTollSchema) }),
  ...prose,
});

export const topPlayerSchema = z.object({
  rank: z.number(),
  player_id: z.string(),
  name: z.string(),
  position: z.string(),
  nfl_team: z.string().nullable(),
  points: z.number(),
  games: z.number(),
  points_per_game: z.number(),
  roster_id: z.number().nullable(),
  manager: z.string().nullable(),
  tag: z.string().nullable(),
});

export const positionBoardSchema = z.object({
  position: z.string(),
  players: z.array(topPlayerSchema),
});

export const top10ChapterSchema = z.object({
  key: z.literal("top10"),
  title: z.string(),
  facts: z.object({ positions: z.array(positionBoardSchema) }),
  ...prose,
});

export const draftRowSchema = z.object({
  player_id: z.string(),
  name: z.string(),
  position: z.string(),
  roster_id: z.number(),
  team: z.string(),
  cost: z.number(),
  cost_rank: z.number(),
  points: z.number(),
  points_rank: z.number(),
  swing: z.number(),
  tag: z.enum(["hurt", "just bad"]).nullable(),
});

export const letdownSchema = draftRowSchema.extend({
  price_rank: z.number(),
  last_top_week: z.number().nullable(),
});

export const draftChapterSchema = z.object({
  key: z.literal("draft"),
  title: z.string(),
  facts: z.object({
    draft_type: z.enum(["auction", "snake", "linear"]),
    steals: z.array(draftRowSchema),
    busts: z.array(draftRowSchema),
    letdowns: z.array(letdownSchema),
  }),
  ...prose,
});

export const pickupSchema = z.object({
  player_id: z.string(),
  player: z.string(),
  position: z.string(),
  roster_id: z.number(),
  team: z.string(),
  week: z.number(),
  bid: z.number(),
  starts: z.number(),
  points: z.number(),
  points_over_line: z.number().nullable(),
  swung_wins: z.number(),
  played: z.boolean(),
});

export const outbidSchema = z.object({
  player_id: z.string(),
  player: z.string(),
  roster_id: z.number(),
  team: z.string(),
  bid: z.number(),
  winner_roster_id: z.number(),
  winner: z.string(),
  winner_bid: z.number(),
  margin: z.number(),
  winner_points_over_line: z.number(),
});

export const streamerSchema = z.object({
  roster_id: z.number(),
  team: z.string(),
  players: z.number(),
  starts: z.number(),
  points: z.number(),
});

export const waiversChapterSchema = z.object({
  key: z.literal("waivers"),
  title: z.string(),
  facts: z.object({
    hits: z.array(pickupSchema),
    misses: z.array(pickupSchema),
    outbid: z.array(outbidSchema),
    streamers: z.array(streamerSchema),
  }),
  ...prose,
});

export const tradePlayerSchema = z.object({
  player_id: z.string(),
  player: z.string(),
  position: z.string(),
  starts: z.number(),
  points_over_line: z.number().nullable(),
  hurt_on_arrival: z.boolean(),
});

export const tradeSideSchema = z.object({
  roster_id: z.number(),
  team: z.string(),
  got: z.array(tradePlayerSchema),
  net: z.number(),
  since: z.object({ wins: z.number(), losses: z.number(), ties: z.number() }),
});

export const tradeCardSchema = z.object({
  transaction_id: z.string(),
  week: z.number(),
  weeks_since: z.number(),
  sides: z.array(tradeSideSchema),
  gap: z.number(),
  result: z.enum(["Robbery", "Clear win", "Slight edge", "Even", "Too soon"]),
  winner: z.string().nullable(),
});

export const tradesChapterSchema = z.object({
  key: z.literal("trades"),
  title: z.string(),
  facts: z.object({ trades: z.array(tradeCardSchema) }),
  ...prose,
});

export const lostWeekSchema = z.object({
  week: z.number(),
  opponent_roster_id: z.number(),
  opponent: z.string(),
  score: z.number(),
  best: z.number(),
  bench_points: z.number(),
  margin: z.number(),
});

export const teamLineupSchema = z.object({
  roster_id: z.number(),
  name: z.string(),
  rank: z.number(),
  bench_points: z.number(),
  lost_with_better: z.array(lostWeekSchema),
});

export const lineupChapterSchema = z.object({
  key: z.literal("lineup"),
  title: z.string(),
  facts: z.object({ teams: z.array(teamLineupSchema) }),
  ...prose,
});

export const teamScoreSchema = z.object({
  week: z.number(),
  roster_id: z.number(),
  team: z.string(),
  score: z.number(),
});

export const gameSchema = z.object({
  week: z.number(),
  winner_roster_id: z.number(),
  winner: z.string(),
  winner_score: z.number(),
  loser_roster_id: z.number(),
  loser: z.string(),
  loser_score: z.number(),
  margin: z.number(),
});

export const awardSchema = z.object({
  key: z.enum([
    "mvp",
    "streaming-king",
    "bench-crime",
    "heartbreak",
    "beatdown",
    "most-active",
    "set-and-forget",
  ]),
  title: z.string(),
  roster_id: z.number(),
  team: z.string(),
  value: z.number(),
  player: z.string().nullable(),
  player_id: z.string().nullable(),
  week: z.number().nullable(),
  in_record_book: z.boolean(),
  fact: z.string(),
  short_fact: z.string(),
});

export const recordsChapterSchema = z.object({
  key: z.literal("records"),
  title: z.string(),
  facts: z.object({
    high: teamScoreSchema,
    low: teamScoreSchema,
    biggest_margin: gameSchema,
    closest: gameSchema,
    awards: z.array(awardSchema),
  }),
  ...prose,
});

export const gameLeftSchema = z.object({
  week: z.number(),
  opponent: z.number(),
  name: z.string(),
  wins: z.number(),
  losses: z.number(),
  ties: z.number(),
});

export const teamLookAheadSchema = z.object({
  roster_id: z.number(),
  name: z.string(),
  games: z.array(gameLeftSchema),
  opponents_rate: z.number().nullable(),
});

export const lookAheadChapterSchema = z.object({
  key: z.literal("look-ahead"),
  title: z.string(),
  facts: z.object({
    teams: z.array(teamLookAheadSchema),
    softest: z.number().nullable(),
    hardest: z.number().nullable(),
  }),
  ...prose,
});

export const quickHitsChapterSchema = z.object({
  key: z.literal("quick-hits"),
  title: z.string(),
  chapters: z.array(z.discriminatedUnion("key", [lineupChapterSchema, injuryChapterSchema])),
});

export const chapterSchema = z.discriminatedUnion("key", [
  stateChapterSchema,
  arcsChapterSchema,
  luckChapterSchema,
  top10ChapterSchema,
  draftChapterSchema,
  waiversChapterSchema,
  tradesChapterSchema,
  recordsChapterSchema,
  quickHitsChapterSchema,
  lookAheadChapterSchema,
]);

export const actSchema = z.object({
  key: z.enum(["how-we-got-here", "the-moves", "what-comes-next"]),
  title: z.string(),
  chapters: z.array(chapterSchema),
});

export const reportTileSchema = z.object({
  label: z.string(),
  value: z.string(),
  note: z.string(),
});

export const midseasonSchema = z.object({
  schema_version: z.literal(1),
  season: z.number(),
  week: z.number(),
  takeover_end_week: z.number(),
  opener: openerSchema,
  acts: z.array(actSchema),
  tile: reportTileSchema,
});
