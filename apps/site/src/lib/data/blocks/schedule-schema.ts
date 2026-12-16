import { z } from "zod";
import { ordinal } from "@cpc/design/format/format";

export const scheduleBlockSchema = z.object({
  kind: z.literal("schedule"),
  playoff_teams: z.number(),
  teams: z.number(),
  rows: z.array(
    z.object({
      week: z.number(),
      roster_id: z.number(),
      opponent: z.string(),
      rank: z.number(),
      record: z.string(),
    }),
  ),
});

export type ScheduleBlock = z.infer<typeof scheduleBlockSchema>;

export function scheduleText(block: ScheduleBlock): string {
  const rows = block.rows
    .map((row) => `week ${row.week}, ${row.opponent} (${ordinal(row.rank)}, ${row.record})`)
    .join("; ");
  return `Weeks left: ${rows}. The top ${block.playoff_teams} of ${block.teams} make the playoffs.`;
}
