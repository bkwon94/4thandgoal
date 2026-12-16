import { z } from "zod";

export const boardScoresSchema = z.object({
  usage: z.number(),
  environment: z.number(),
  projection: z.number(),
});

export const waiverFactSchema = z.object({
  id: z.string(),
  text: z.string(),
  numbers: z.array(z.string()),
  teams: z.array(z.string()),
  players: z.array(z.string()),
});

export const lastLikeSchema = z.object({
  player_id: z.string(),
  name: z.string(),
  roster_id: z.number(),
  team: z.string(),
  week: z.number(),
  bid: z.number(),
});

export const waiverPriceSchema = z.object({
  bid: z.number(),
  fact: waiverFactSchema,
  last_like: lastLikeSchema.nullable(),
  outbid: z.record(z.string(), z.number()),
});

export const claimStanceSchema = z.enum(["backs", "disputes", "news"]);

export const researchClaimSchema = z.object({
  text: z.string(),
  url: z.string(),
  source: z.string(),
  date: z.string(),
  stance: claimStanceSchema,
});

export const dropInfoSchema = z.object({
  roster_id: z.number(),
  holder: z.string(),
  reason: z.string(),
  beaten_by: z.string(),
  beaten_by_name: z.string(),
  margin: z.number(),
});

export const waiverPlayerSchema = z.object({
  player_id: z.string(),
  name: z.string(),
  position: z.string(),
  team: z.string(),
  week_projection: z.number(),
  ros_projection: z.number(),
  scores: boardScoresSchema,
  board_score: z.number(),
  bye: z.number().nullable().optional(),
  injury_status: z.string().nullable().optional(),
  return_week: z.number().nullable().optional(),
  trending_count: z.number().optional(),
  facts: z.array(waiverFactSchema).optional(),
  price: waiverPriceSchema.nullable().optional(),
  research: z.array(researchClaimSchema).optional(),
  reason: z.string().nullable().optional(),
  drop: dropInfoSchema.nullable().optional(),
});

export const budgetRowSchema = z.object({
  roster_id: z.number(),
  budget_left: z.number(),
  waiver_order: z.number(),
});

export const waiverBoardSchema = z.object({
  schema_version: z.literal(1),
  week: z.number(),
  built: z.string(),
  buckets: z.record(z.string(), z.array(waiverPlayerSchema)),
  budgets: z.array(budgetRowSchema),
  experts_missing: z.boolean().optional(),
});
