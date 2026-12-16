import { z } from "zod";

export const byePlayerSchema = z.object({
  player_id: z.string(),
  name: z.string(),
  position: z.string(),
  key: z.boolean(),
});

export const teamSchema = z.object({
  roster_id: z.number(),
  name: z.string(),
  owner: z.string(),
  avatar_url: z.string().nullable(),
  wins: z.number(),
  losses: z.number(),
  points_for: z.number(),
  byes: z.array(byePlayerSchema).optional(),
});

export const playerLineSchema = z.object({
  player_id: z.string(),
  name: z.string(),
  position: z.string(),
  nfl_team: z.string().nullable(),
  points: z.number(),
  projection: z.number().nullable(),
  season_avg: z.number().nullable(),
  started: z.boolean(),
  slot: z.string().nullable(),
  injury_status: z.string().nullable(),
  injury_body_part: z.string().nullable(),
});

export const matchupSideSchema = z.object({
  team: teamSchema,
  score: z.number(),
  top: playerLineSchema.nullable(),
  winner: z.boolean(),
  loser: z.boolean(),
});

export const pickSchema = z.object({
  reason: z.string(),
  sides: z.tuple([matchupSideSchema, matchupSideSchema]),
});

export const gameChangerSchema = z.object({
  award: z.object({
    key: z.string(),
    line: playerLineSchema,
    roster_id: z.number(),
    reason: z.string(),
  }),
  team: z.string(),
});

export const awardSchema = z.discriminatedUnion("missing", [
  z.object({ title: z.string(), missing: z.literal(true) }),
  z.object({
    title: z.string(),
    missing: z.literal(false),
    player: z.string(),
    player_id: z.string(),
    points: z.number(),
    team: z.string(),
    projection: z.number().nullable(),
  }),
]);

export const leaderRowSchema = z.object({
  rank: z.number(),
  player: z.string(),
  player_id: z.string(),
  nfl_team: z.string().nullable(),
  points: z.number(),
  team: z.string(),
});

export const leaderBoardSchema = z.object({
  position: z.string(),
  rows: z.array(leaderRowSchema),
});

export const tradeSideSchema = z.object({
  team: teamSchema,
  players: z.array(z.object({ name: z.string(), headshot: z.string() })),
  picks: z.array(z.string()),
});

export const tradeSchema = z.object({ sides: z.array(tradeSideSchema) });

export const matchupSchema = z.object({
  id: z.number(),
  sides: z.tuple([matchupSideSchema, matchupSideSchema]),
  is_pick: z.boolean(),
  recap: z.string().nullable(),
});

export const medianSchema = z.object({
  value: z.number(),
  above: z.object({ team: teamSchema, gap: z.number() }),
  below: z.object({ team: teamSchema, gap: z.number() }),
  bars: z.array(
    z.object({ team: teamSchema, score: z.number(), above: z.boolean(), pct: z.number() }),
  ),
  line_pct: z.number(),
});

export const tableRowSchema = z.object({
  standing: z.object({
    rank: z.number(),
    roster_id: z.number(),
    wins: z.number(),
    losses: z.number(),
    points_for: z.number(),
  }),
  team: teamSchema,
});

export const nextGameSchema = z.object({
  a: teamSchema,
  b: teamSchema,
  must_watch: z.boolean(),
  reason: z.string().nullable(),
});

export const bracketSideSchema = z.object({
  team: teamSchema,
  seed: z.number(),
  score: z.number().nullable(),
});

export const bracketGameSchema = z.object({
  id: z.number(),
  round: z.number(),
  week: z.number(),
  place: z.number().nullable(),
  a: bracketSideSchema.nullable(),
  b: bracketSideSchema.nullable(),
  goes_on: z.number().nullable(),
  source: z.enum(["provider", "scores", "waits", "open"]),
  recap: z.string().nullable(),
});

export const bracketRoundSchema = z.object({
  round: z.number(),
  week: z.number(),
  byes: z.array(z.object({ team: teamSchema, seed: z.number() })),
  games: z.array(bracketGameSchema),
});

export const placeSchema = z.object({
  place: z.number(),
  team: teamSchema,
  fee: z.number().nullable(),
});

export const championSchema = z.object({
  team: teamSchema,
  seed: z.number(),
  road: z.array(
    z.object({
      week: z.number(),
      round: z.number(),
      place: z.number().nullable(),
      opponent: teamSchema,
      score: z.number(),
      opponent_score: z.number(),
    }),
  ),
});

export const feesSchema = z.object({
  last_place: z.number(),
  second_last_place: z.number(),
  owed: z.array(z.object({ team: teamSchema, amount: z.number(), final: z.boolean() })),
});

export const blurbsSchema = z
  .object({
    motw: z.string().optional(),
    game_changer: z.string().optional(),
    awards: z.string(),
    position_leaders: z.string().optional(),
    median: z.string().optional(),
    next_week: z.string().optional(),
  })
  .catchall(z.string().optional());

export const avatarMapSchema = z.record(z.string(), z.string());
export const headshotMapSchema = z.record(z.string(), z.string());

export const weekPageSchema = z.object({
  schema_version: z.literal(2),
  season: z.number(),
  week: z.number(),
  edition: z.enum(["regular", "playoff"]).optional(),
  dates: z.string(),
  publish_date: z.string(),
  summary: z.string(),
  teams: z.record(z.string(), teamSchema),
  pick: pickSchema.nullable(),
  game_changer: gameChangerSchema.nullable(),
  awards: z.array(awardSchema),
  leaders: z.array(leaderBoardSchema),
  trades: z.array(tradeSchema),
  matchups: z.array(matchupSchema),
  median: medianSchema.nullable(),
  table: z.array(tableRowSchema).nullish(),
  next: z.array(nextGameSchema),
  blurbs: blurbsSchema,
  avatars: avatarMapSchema,
  headshots: headshotMapSchema,
  bracket: z
    .object({ winners: z.array(bracketRoundSchema), losers: z.array(bracketRoundSchema) })
    .optional(),
  places: z.array(placeSchema).optional(),
  champion: championSchema.nullable().optional(),
  fees: feesSchema.optional(),
});
