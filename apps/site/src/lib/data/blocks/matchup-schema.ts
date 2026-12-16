import { z } from "zod";
import { gap, num } from "@cpc/design/format/format";

const matchupPlayerSchema = z.object({
  name: z.string(),
  position: z.string(),
  nfl_team: z.string().nullable(),
  points: z.number(),
});

const matchupTeamSchema = z.object({ roster_id: z.number(), name: z.string(), score: z.number() });

export const matchupBlockSchema = z.object({
  kind: z.literal("matchup"),
  final: z.boolean(),
  you: matchupTeamSchema,
  them: matchupTeamSchema,
  odds: z.number().nullable(),
  slots: z.array(
    z.object({
      slot: z.string(),
      you: matchupPlayerSchema.nullable(),
      them: matchupPlayerSchema.nullable(),
    }),
  ),
  read_at: z.string().optional(),
});

export type MatchupBlock = z.infer<typeof matchupBlockSchema>;
export type MatchupSlot = MatchupBlock["slots"][number];

export const slotGap = (slot: MatchupSlot): number =>
  (slot.you?.points ?? 0) - (slot.them?.points ?? 0);

export function matchupText(block: MatchupBlock): string {
  const kind = block.final ? "Final" : "Projected";
  const odds = block.odds === null ? "" : ` Win odds ${Math.round(block.odds * 100)}%.`;
  const slots = block.slots.map(
    (slot) =>
      `${slot.slot} ${slot.you?.name ?? "empty"} ${num(slot.you?.points ?? 0)} vs ${slot.them?.name ?? "empty"} ${num(slot.them?.points ?? 0)} (${gap(slotGap(slot))})`,
  );
  return `${kind}: ${block.you.name} ${num(block.you.score)}, ${block.them.name} ${num(block.them.score)}.${odds} ${slots.join("; ")}.`;
}
