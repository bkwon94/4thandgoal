import { z } from "zod";

const rosterKey = z.coerce.number();

const pairSchema = z.tuple([z.number(), z.number()]);

export const simRunSchema = z.object({
  scores: z.record(rosterKey, z.array(z.number().nullable())),
  table: z.array(z.number()),
  bracket: z.array(z.array(pairSchema)),
  champion: z.number(),
});

export const teamSimSchema = z.object({
  roster_id: z.number(),
  playoff: z.number(),
  bye: z.number(),
  final: z.number(),
  title: z.number(),
  seeds: z.record(rosterKey, z.number()),
  final_wins: z.record(rosterKey, z.number()),
  mean_wins: z.number(),
});

export const simParametersSchema = z.object({
  playoff_spots: z.number(),
  bye_count: z.number(),
  median_game: z.boolean(),
  reseed: z.boolean(),
});

export const simSchema = z.object({
  schema_version: z.number(),
  season: z.number(),
  week: z.number(),
  runs: z.number(),
  weeks: z.array(z.number()),
  bracket_weeks: z.array(z.number()),
  records: z.record(rosterKey, z.tuple([z.number(), z.number(), z.number()]).rest(z.number())),
  schedule: z.record(rosterKey, z.array(pairSchema)),
  parameters: simParametersSchema,
  teams: z.record(rosterKey, teamSimSchema),
  sample: z.array(simRunSchema),
  names: z.record(rosterKey, z.string()),
});

const gameSchema = z.enum(["win", "loss"]);
const medianSchema = z.enum(["above", "below"]).nullable();
const oddsSchema = z.number().int().nullable();

export const playoffResultSchema = z.object({
  game: gameSchema,
  title: oddsSchema,
  chance: z.number(),
  about: z.boolean(),
});

export const playoffGameSchema = z.object({
  week: z.number(),
  opponent: z.number(),
  results: z.array(playoffResultSchema),
});

export const bracketGameSchema = z.object({
  teams: z.tuple([z.number().nullable(), z.number().nullable()]),
  scores: z.tuple([z.number(), z.number()]).nullable(),
  winner: z.number().nullable(),
});

export const bracketRoundSchema = z.object({
  week: z.number(),
  played: z.boolean(),
  games: z.array(bracketGameSchema),
});

export const bracketTeamSchema = z.object({
  roster_id: z.number(),
  seed: z.number().int(),
  title: z.number().int(),
  alive: z.boolean(),
});

export const playoffsSchema = z.object({
  seed: z.number().int().nullable(),
  alive: z.boolean(),
  title: z.number().int(),
  week: z.number().nullable(),
  bye: z.boolean(),
  game: playoffGameSchema.nullable(),
  teams: z.array(bracketTeamSchema),
  rounds: z.array(bracketRoundSchema),
  champion: z.number().nullable(),
});

export const goalOddsSchema = z.object({
  odds: z.number().int(),
  status: z.enum(["in", "out", "open"]),
});

const goalsSchema = z.record(z.string(), goalOddsSchema);

const otherResultSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("game"), winner: z.number(), loser: z.number() }),
  z.object({
    kind: z.literal("median"),
    roster_id: z.number(),
    median: z.enum(["above", "below"]),
  }),
]);

export const clinchWaySchema = z.object({
  game: z.enum(["win", "loss"]).nullable(),
  median: z.enum(["above", "below"]).nullable(),
  others: z.array(otherResultSchema),
  chance: z.number(),
});

export const clinchLineSchema = z.object({
  goal: z.enum(["spot", "bye"]),
  status: z.enum(["in", "out"]),
  ways: z.array(clinchWaySchema).min(1),
});

export const boardTeamSchema = z.object({
  roster_id: z.number(),
  goals: goalsSchema,
  clinch: z.array(clinchLineSchema).default([]),
});

export const conditionSchema = z.object({
  roster_id: z.number(),
  record: z.tuple([z.number(), z.number()]),
});

export const planGameSchema = z.object({
  winner: z.number(),
  loser: z.number(),
  odds: z.number().int(),
});

export const planWeekSchema = z.object({
  week: z.number(),
  opponent: z.number(),
  game: z.enum(["win", "loss"]),
  median: z.enum(["above", "below"]).nullable(),
  root_for: z.array(planGameSchema),
  win: z.number().nullable().default(null),
  win_sure: z.number().nullable().default(null),
  median_score: z.number().nullable().default(null),
  median_sure: z.number().nullable().default(null),
});

export const weekPlanSchema = z.object({
  weeks: z.array(planWeekSchema),
  any_order: z.boolean(),
  odds: z.number().int(),
});

export const scoreToBeatSchema = z.object({
  week: z.number(),
  opponent: z.number(),
  win: z.number(),
  win_sure: z.number(),
  median: z.number().nullable(),
  median_sure: z.number().nullable(),
});

export const pathSchema = z.object({
  conditions: z.array(conditionSchema).min(1).max(3),
  chance: z.number(),
  odds: z.number().int(),
  runs: z.number().int(),
  plan: weekPlanSchema.nullable().default(null),
});

export const finishCaseSchema = z.enum(["sure", "paths", "best", "open", "none"]);

export const finishSchema = z.object({
  more_wins: z.number().int(),
  record: z.tuple([z.number(), z.number()]),
  chance: z.number(),
  odds: z.number().int(),
  about: z.boolean(),
  case: finishCaseSchema,
  paths: z.array(pathSchema),
  plan: weekPlanSchema.nullable().default(null),
});

export const cardRootSchema = z.object({
  winner: z.number(),
  loser: z.number(),
  odds: z.number().int(),
  other: z.number().int(),
});

export const cardMedianSchema = z.object({
  roster_id: z.number(),
  odds: z.number().int(),
});

export const cardResultSchema = z.object({
  game: gameSchema,
  median: medianSchema,
  chance: z.number(),
  about: z.boolean(),
});

export const tieGapSchema = z.object({
  roster_id: z.number(),
  points: z.number(),
});

export const cardGoalSchema = z.object({
  odds: z.array(oddsSchema),
  root_for: z.array(z.array(cardRootSchema)).default([]),
  median_root: z.array(z.array(cardMedianSchema)).default([]),
  tiebreak: tieGapSchema.nullable().default(null),
});

export const weekCardSchema = z.object({
  week: z.number(),
  opponent: z.number(),
  results: z.array(cardResultSchema),
  goals: z.record(z.string(), cardGoalSchema),
});

export const simPageSchema = z.object({
  you: z.number(),
  playoff: z.number().int(),
  status: z.enum(["in", "out", "open"]),
  record: z.tuple([z.number(), z.number()]),
  weeks_left: z.number().int(),
  wins_left: z.number().int(),
  need: z.number().int().nullable(),
  sentence: z.string(),
  playoffs: playoffsSchema.nullable().default(null),
  goals: goalsSchema.default({}),
  open_goal: z.string().nullable().default(null),
  finishes: z.record(z.string(), z.array(finishSchema)).default({}),
  score_to_beat: z.array(scoreToBeatSchema).default([]),
  week_card: weekCardSchema.nullable().default(null),
});

export const weekSimSchema = simSchema.extend({
  effective_runs: z.number(),
  sample_weights: z.array(z.number()),
  pages: z.record(rosterKey, simPageSchema),
  fact: z.string().nullable(),
  played: z.record(rosterKey, z.record(rosterKey, z.number())).default({}),
  board: z.array(boardTeamSchema).default([]),
});
