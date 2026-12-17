import type { z } from "zod";
import type * as schema from "./schemas/api";

export type TradedPlayer = z.infer<typeof schema.tradedPlayerSchema>;
export type TradeSide = z.infer<typeof schema.tradeSideSchema>;
export type Lean = z.infer<typeof schema.leanSchema>;
export type Mark = z.infer<typeof schema.markSchema>;
export type Bullet = z.infer<typeof schema.bulletSchema>;
export type ReadSide = z.infer<typeof schema.readSideSchema>;
export type Fairness = z.infer<typeof schema.fairnessSchema>;
export type AsOf = z.infer<typeof schema.asOfSchema>;
export type AnalyzeResponse = z.infer<typeof schema.analyzeResponseSchema>;
export type FinderTrade = z.infer<typeof schema.finderTradeSchema>;
export type NearIdea = z.infer<typeof schema.nearIdeaSchema>;
export type FindResponse = z.infer<typeof schema.findResponseSchema>;
