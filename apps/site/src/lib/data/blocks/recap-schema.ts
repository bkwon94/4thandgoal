import { z } from "zod";
import { num, ordinal } from "@cpc/design/format/format";

export const recapBlockSchema = z.object({
  kind: z.literal("recap"),
  score: z.number(),
  place: z.number(),
  teams: z.number(),
  opponent: z.string().nullable(),
  opponent_score: z.number().nullable(),
  strip: z.array(
    z.object({ roster_id: z.number(), name: z.string(), score: z.number(), you: z.boolean() }),
  ),
  median: z.number().nullable(),
  top: z
    .object({
      name: z.string(),
      position: z.string(),
      points: z.number(),
      projection: z.number().nullable(),
    })
    .nullable(),
  sentence: z.string().nullable(),
});

export type RecapBlock = z.infer<typeof recapBlockSchema>;

export function recapText(block: RecapBlock): string {
  const game =
    block.opponent && block.opponent_score !== null
      ? ` against ${block.opponent}, ${num(block.opponent_score)}`
      : "";
  const median = block.median === null ? "" : ` The median was ${num(block.median)}.`;
  const top = block.top
    ? ` Top scorer: ${block.top.name}, ${num(block.top.points)}${block.top.projection === null ? "" : ` (projected ${num(block.top.projection)})`}.`
    : "";
  return `You scored ${num(block.score)}${game}, ${ordinal(block.place)} of ${block.teams}.${median}${top}`;
}
