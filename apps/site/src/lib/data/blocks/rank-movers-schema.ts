import { z } from "zod";

export const rankMoversBlockSchema = z.object({
  kind: z.literal("rank_movers"),
  rows: z.array(
    z.object({
      roster_id: z.number(),
      name: z.string(),
      rank: z.number(),
      move: z.number().nullable(),
      you: z.boolean(),
    }),
  ),
});

export type RankMoversBlock = z.infer<typeof rankMoversBlockSchema>;

export const moveWords = (move: number | null): string =>
  move === null || move === 0 ? "no change" : move > 0 ? `up ${move}` : `down ${-move}`;

export function rankMoversText(block: RankMoversBlock): string {
  return `Power rankings: ${block.rows.map((row) => `${row.rank}. ${row.name}, ${moveWords(row.move)}`).join("; ")}.`;
}
