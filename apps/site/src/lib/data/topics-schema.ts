import { z } from "zod";
import { ladderBlockSchema } from "./blocks/ladder-schema";
import { matchupBlockSchema } from "./blocks/matchup-schema";
import { rankMoversBlockSchema } from "./blocks/rank-movers-schema";
import { recapBlockSchema } from "./blocks/recap-schema";
import { scheduleBlockSchema } from "./blocks/schedule-schema";

export const LEAGUE_TOPICS = [
  "week_recap",
  "last_matchup",
  "next_matchup",
  "power_rankings",
  "playoff_race",
  "your_season",
  "leaders_trades",
] as const;

export const leagueTopicSchema = z.enum(LEAGUE_TOPICS);

export const topicStatSchema = z.object({ label: z.string(), value: z.string() });

export const topicRowSchema = z.object({
  label: z.string(),
  value: z.string(),
  note: z.string().nullable(),
  roster_id: z.number().nullable(),
  you: z.boolean(),
});

export const topicBlockSchema = z.discriminatedUnion("kind", [
  recapBlockSchema,
  matchupBlockSchema,
  rankMoversBlockSchema,
  ladderBlockSchema,
  scheduleBlockSchema,
]);

export const topicAnswerSchema = z.object({
  topic: leagueTopicSchema,
  fact: z.string(),
  stats: z.array(topicStatSchema),
  rows: z.array(topicRowSchema),
  text: z.array(z.string()),
  block: topicBlockSchema.nullish(),
});

export const topicsFileSchema = z.object({
  schema_version: z.union([z.literal(1), z.literal(2)]),
  season: z.number(),
  week: z.number(),
  teams: z.record(z.string(), z.array(topicAnswerSchema)),
});

export type LeagueTopic = z.infer<typeof leagueTopicSchema>;
export type TopicStat = z.infer<typeof topicStatSchema>;
export type TopicRow = z.infer<typeof topicRowSchema>;
export type TopicBlock = z.infer<typeof topicBlockSchema>;
export type TopicAnswer = z.infer<typeof topicAnswerSchema>;
export type TopicsFile = z.infer<typeof topicsFileSchema>;
