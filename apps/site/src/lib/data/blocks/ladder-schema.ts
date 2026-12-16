import { z } from "zod";

export const ladderBlockSchema = z.object({
  kind: z.literal("ladder"),
  playoff_teams: z.number(),
  rows: z.array(
    z.object({
      roster_id: z.number(),
      name: z.string(),
      rank: z.number(),
      record: z.string(),
      odds: z.number().nullable(),
      you: z.boolean(),
    }),
  ),
  finishes: z
    .array(
      z.object({
        name: z.string(),
        record: z.string(),
        chance: z.number(),
        odds: z.number(),
        about: z.boolean(),
      }),
    )
    .default([]),
  pill: z
    .object({ kind: z.enum(["clinched", "out"]), label: z.string() })
    .nullable()
    .default(null),
});

export type LadderBlock = z.infer<typeof ladderBlockSchema>;
export type LadderFinish = LadderBlock["finishes"][number];

export const oddsWords = (odds: number | null): string =>
  odds === null ? "no odds" : `${odds}% playoff odds`;

export const finishOdds = (finish: LadderFinish): string =>
  `${finish.about ? "about " : ""}${finish.odds}%`;

export const finishWords = (finish: LadderFinish): string =>
  `${finish.name}, ends ${finish.record}, ${Math.round(finish.chance)}% likely: ${finishOdds(finish)} playoff odds`;

export function ladderText(block: LadderBlock): string {
  const rows = block.rows
    .map((row) => `${row.rank}. ${row.name}, ${row.record}, ${oddsWords(row.odds)}`)
    .join("; ");
  const status = block.pill ? ` Status: ${block.pill.label}.` : "";
  const finishes = block.finishes.length
    ? ` Rest of season: ${block.finishes.map(finishWords).join("; ")}.`
    : "";
  return `Standings: ${rows}. The top ${block.playoff_teams} make the playoffs.${status}${finishes}`;
}
