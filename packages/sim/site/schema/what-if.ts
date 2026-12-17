import { z } from "zod";
import { boardTeamSchema, simPageSchema, simRunSchema, teamSimSchema } from "./sim";

const rosterKey = z.coerce.number();

export const setResultSchema = z.object({
  week: z.number().int(),
  game: z.enum(["win", "loss"]),
  median: z.enum(["above", "below"]).nullable(),
});

export const whatIfAnswerSchema = z.object({
  schema_version: z.number(),
  season: z.number(),
  week: z.number(),
  runs: z.number(),
  effective_runs: z.number(),
  you: z.number(),
  set: z.array(setResultSchema),
  teams: z.record(rosterKey, teamSimSchema),
  sample: z.array(simRunSchema),
  sample_weights: z.array(z.number()),
  page: simPageSchema,
  board: z.array(boardTeamSchema).default([]),
});
