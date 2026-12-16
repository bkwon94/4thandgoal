import { z } from "zod";

export const blurbSentenceSchema = z.object({ text: z.string(), fact_ids: z.array(z.string()) });

export const componentsSchema = z.object({
  standing: z.number(),
  form: z.number(),
  schedule_played: z.number(),
  scoring: z.number(),
});

export const oddsSchema = z.object({
  playoff: z.number(),
  bye: z.number(),
  seed: z.number().nullable(),
  status: z.enum(["in", "out", "open"]),
});

export const rankingsRowSchema = z.object({
  roster_id: z.number(),
  name: z.string(),
  wins: z.number(),
  losses: z.number(),
  rank: z.number(),
  movement: z.number().nullable(),
  components: componentsSchema,
  blurb: z.array(blurbSentenceSchema),
  odds: oddsSchema.optional(),
});

export const rankingsWeekSchema = z.object({ week: z.number(), rows: z.array(rankingsRowSchema) });

export const rankingsSchema = z.object({
  schema_version: z.literal(1),
  season: z.number(),
  weeks: z.array(rankingsWeekSchema),
});
