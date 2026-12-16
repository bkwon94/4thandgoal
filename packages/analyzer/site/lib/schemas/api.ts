import { z } from "zod";

export const playerSchema = z.object({
  player_id: z.string(),
  name: z.string(),
  position: z.string(),
  nfl_team: z.string().nullable(),
  headshot: z.string(),
});

export const teamSchema = z.object({
  roster_id: z.number(),
  team: z.string(),
  manager: z.string(),
  avatar: z.string().nullable().default(null),
  players: z.array(playerSchema),
});

export const teamsResponseSchema = z.object({ teams: z.array(teamSchema) });

export const tradedPlayerSchema = playerSchema.extend({
  season_rank: z.string().nullable().optional(),
  recent_rank: z.string().nullable().optional(),
});

export const givenPlayerSchema = tradedPlayerSchema.extend({ to: z.number().optional() });

export const gotPlayerSchema = tradedPlayerSchema.extend({ from: z.number().optional() });

export const tradeSideSchema = z.object({
  roster_id: z.number(),
  team: z.string(),
  gives: z.array(givenPlayerSchema),
  gets: z.array(gotPlayerSchema),
});

export const leanSchema = z.enum(["Send it", "Lean yes", "Gut call", "Lean no", "Pass"]);

export const markSchema = z.enum(["for", "against", "even"]);

export const bulletSchema = z.object({
  text: z.string(),
  mark: markSchema,
  fact_id: z.string(),
  fact_text: z.string(),
});

export const weekLineSchema = z.object({
  week: z.number(),
  text: z.string(),
});

export const readSideSchema = z.object({
  roster_id: z.number(),
  bullets: z.array(bulletSchema),
  week_lines: z.array(weekLineSchema),
});

export const fairnessSideSchema = z.object({
  roster_id: z.number(),
  reason: z.string(),
});

export const fairnessSchema = z
  .object({
    sides: z.array(fairnessSideSchema),
  })
  .and(
    z.union([
      z.object({ state: z.literal("fair"), gives_more: z.null() }),
      z.object({ state: z.literal("lopsided"), gives_more: z.number() }),
    ]),
  );

export const knownGamesSchema = z.object({
  week: z.number(),
  games: z.number(),
  in_progress: z.number(),
  pending: z.record(z.string(), z.number()),
});

export const asOfSchema = z.object({
  chart_week: z.number().nullable(),
  stats_through: z.number(),
  completed_through: z.number().optional(),
  known_games: knownGamesSchema.nullable().optional(),
  no_chart: z.boolean().optional(),
  no_chart_note: z.string().nullable().optional(),
  rosters_fetched: z.string().nullable(),
});

export const analyzeResponseSchema = z.object({
  trade: z.object({
    asker: z.number(),
    sides: z.array(tradeSideSchema),
  }),
  lean: leanSchema,
  case: z.string(),
  fairness: fairnessSchema.optional(),
  sides: z.array(readSideSchema),
  as_of: asOfSchema,
  missing: z.array(z.string()),
  stale: z.array(z.string()),
});

export const tradeTotalSchema = z.object({
  roster_id: z.number(),
  trade_value: z.number().nullable(),
});

export const finderTradeSchema = z.object({
  offer_id: z.string(),
  sides: z.array(tradeSideSchema),
  totals: z.array(tradeTotalSchema),
  lean: leanSchema.nullable(),
  case: z.string().nullable(),
  bullets: z.array(bulletSchema),
  fact_lines: z.array(z.string()),
});

export const nearIdeaSchema = z.object({
  offer_id: z.string(),
  sides: z.array(tradeSideSchema),
  totals: z.array(tradeTotalSchema),
  reason: z.string(),
});

export const findResponseSchema = z.object({
  season: z.number(),
  trade_pair: z.object({
    asker: z.object({ roster_id: z.number(), team: z.string() }),
    partner: z.object({ roster_id: z.number(), team: z.string() }).nullable(),
  }),
  trades: z.array(finderTradeSchema),
  near: z.array(nearIdeaSchema),
  empty: z.string().nullable(),
  as_of: asOfSchema,
  fallback: z.boolean(),
  missing: z.array(z.string()),
  stale: z.array(z.string()),
});

export const wireSideSchema = z.object({
  roster_id: z.number(),
  team: z.string(),
  avatar: z.string().nullable(),
  players: z.array(z.object({ player_id: z.string(), name: z.string(), position: z.string() })),
  faab: z.number(),
});

export const wireTradeSchema = z.object({
  transaction_id: z.string(),
  accepted_at: z.string(),
  teams: z.array(wireSideSchema),
});

export const tradeWireResponseSchema = z.object({
  leg: z.number(),
  trades: z.array(wireTradeSchema),
});
