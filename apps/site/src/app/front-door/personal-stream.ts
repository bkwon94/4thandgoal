import type { UIMessage } from "ai";
import { z } from "zod";
import {
  type TopicRow,
  type TopicStat,
  topicRowSchema,
  topicStatSchema,
} from "@/lib/data/topics-schema";
import { type AnswerBlock, answerBlockSchema } from "./answer-block";
import { type FreeView, viewOf } from "./free-stream";
import { comparisonBlockSchema } from "./comparison-block";
import { lineupBlockSchema } from "./lineup-block";

export const PERSONAL_TOPICS = ["weak_spots", "stack_up", "waiver_targets", "start_sit"] as const;
export type PersonalTopic = (typeof PERSONAL_TOPICS)[number];
export const isPersonal = (key: string): key is PersonalTopic =>
  (PERSONAL_TOPICS as readonly string[]).includes(key);

export const PERSONAL_LINES: Record<PersonalTopic, string> = {
  weak_spots: "Where your lineup is soft",
  stack_up: "Your roster against the league",
  waiver_targets: "Adds that fit your weak spots",
  start_sit: "Your lineup for this week",
};

const personalHeadSchema = z.object({
  topic: z.enum(PERSONAL_TOPICS),
  team: z.number(),
  fact: z.string(),
});

const rowsBlockSchema = personalHeadSchema.extend({
  kind: z.literal("rows").default("rows"),
  stats: z.array(topicStatSchema),
  rows: z.array(topicRowSchema),
  as_of: z.string().optional(),
  block: answerBlockSchema.optional(),
});

export const personalBlockSchema = z.union([
  rowsBlockSchema,
  lineupBlockSchema,
  comparisonBlockSchema,
  z.intersection(answerBlockSchema, personalHeadSchema),
]);
export type PersonalBlock = z.infer<typeof personalBlockSchema>;

export function shownBlock(block: PersonalBlock): {
  stats: TopicStat[];
  rows: TopicRow[];
  asOf?: string;
  answerBlock: AnswerBlock | null;
} {
  if (block.kind === "rows") {
    if (block.block) return { stats: [], rows: [], asOf: block.as_of, answerBlock: block.block };
    return { stats: block.stats, rows: block.rows, asOf: block.as_of, answerBlock: null };
  }
  return { stats: [], rows: [], answerBlock: block };
}

export type PersonalCap = { line: string; closest: string[] };

export type PersonalView = FreeView & {
  block: PersonalBlock | null;
  key: string | null;
  cap: PersonalCap | null;
};

export const personalResultSchema = z.object({
  block: personalBlockSchema,
  text: z.string(),
  key: z.string(),
});
export type PersonalResult = z.infer<typeof personalResultSchema>;

export function personalViewOf(message: UIMessage | undefined): PersonalView {
  let block: PersonalBlock | null = null;
  let key: string | null = null;
  let cap: PersonalCap | null = null;
  for (const part of message?.parts ?? []) {
    if (part.type === "data-block") {
      const parsed = personalBlockSchema.safeParse((part as { data: unknown }).data);
      if (parsed.success) block = parsed.data;
    } else if (part.type === "data-key") {
      const data = (part as { data: { key?: unknown } }).data;
      if (typeof data?.key === "string") key = data.key;
    } else if (part.type === "data-cap") {
      const data = (part as { data: { line?: unknown; closest?: unknown } }).data;
      if (typeof data?.line === "string" && Array.isArray(data.closest))
        cap = { line: data.line, closest: data.closest.map(String) };
    }
  }
  return { ...viewOf(message), answerBlock: null, block, key, cap };
}
