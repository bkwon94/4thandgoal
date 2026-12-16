import { z } from "zod";

export const managerTeamSchema = z.object({
  name: z.string(),
  owner: z.string(),
  avatar_url: z.string().nullable(),
});

export const managerPlayerSchema = z.object({
  player_id: z.string(),
  name: z.string(),
  position: z.string().nullable(),
});

export const moveAddSchema = managerPlayerSchema.extend({
  kind: z.enum(["waiver", "free_agent"]),
  bid: z.number().nullable(),
});

export const moveTradeSchema = z.object({
  with: z.array(z.number()),
  gave: z.array(managerPlayerSchema),
  got: z.array(managerPlayerSchema),
});

export const moveWeekSchema = z.object({
  week: z.number(),
  adds: z.array(moveAddSchema),
  drops: z.array(managerPlayerSchema),
  trades: z.array(moveTradeSchema),
});

export const movesSchema = z.object({
  adds: z.number(),
  drops: z.number(),
  trades: z.number(),
  weeks: z.array(moveWeekSchema),
});

export const bestAddSchema = managerPlayerSchema.extend({
  week: z.number(),
  points: z.number(),
  projection: z.number(),
  games: z.number(),
});

export const topPerformerSchema = managerPlayerSchema.extend({
  points: z.number(),
  games: z.number(),
  per_game: z.number(),
});

export const seasonWeekSchema = z.object({
  week: z.number(),
  points: z.number(),
  median: z.number().nullable(),
  won: z.boolean().nullable(),
});

export const benchWorstSchema = z.object({
  week: z.number(),
  points: z.number(),
  player_id: z.string(),
  name: z.string(),
});

export const benchSchema = z.object({ total: z.number(), worst: benchWorstSchema.nullable() });

export const awardCountsSchema = z.object({
  top_scorer: z.number(),
  mvb: z.number(),
  game_changer: z.number(),
  underperformer: z.number(),
});

export const slotRankSchema = z.object({
  position: z.enum(["QB", "RB", "WR", "TE"]),
  rank: z.number(),
  depth: z.enum(["stacked", "deep", "fine", "thin"]),
});

export const gradePartSchema = z.object({
  key: z.enum(["projection", "production", "depth"]),
  rank: z.number(),
});

const OLD_PART_KEY = "trade_value";
const dropOldParts = (parts: unknown) =>
  Array.isArray(parts) ? parts.filter((part) => part?.key !== OLD_PART_KEY) : parts;

export const managerGradeSchema = z.object({
  letter: z.string(),
  slots: z.array(slotRankSchema),
  parts: z.preprocess(dropOldParts, z.array(gradePartSchema)),
  read: z.string(),
});

export const managerEntrySchema = z.object({
  roster_id: z.number(),
  team: managerTeamSchema,
  wins: z.number(),
  losses: z.number(),
  points_for: z.number(),
  moves: movesSchema,
  best_adds: z.array(bestAddSchema),
  top_performers: z.array(topPerformerSchema),
  weeks: z.array(seasonWeekSchema),
  bench: benchSchema.nullable(),
  awards: awardCountsSchema,
  grade: managerGradeSchema.nullable(),
});

export const managersFileSchema = z.object({
  schema_version: z.literal(1),
  season: z.number(),
  through: z.number(),
  managers: z.array(managerEntrySchema),
});
