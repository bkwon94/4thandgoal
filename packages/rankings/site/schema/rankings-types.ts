import type { z } from "zod";
import type * as schema from "./rankings";

export type BlurbSentence = z.infer<typeof schema.blurbSentenceSchema>;
export type Components = z.infer<typeof schema.componentsSchema>;
export type Odds = z.infer<typeof schema.oddsSchema>;
export type RankingsRow = z.infer<typeof schema.rankingsRowSchema>;
export type RankingsWeek = z.infer<typeof schema.rankingsWeekSchema>;
export type Rankings = z.infer<typeof schema.rankingsSchema>;
