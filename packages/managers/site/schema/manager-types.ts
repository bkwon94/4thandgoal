import type { z } from "zod";
import type * as schema from "./managers";

export type ManagerTeam = z.infer<typeof schema.managerTeamSchema>;
export type ManagerPlayer = z.infer<typeof schema.managerPlayerSchema>;
export type MoveAdd = z.infer<typeof schema.moveAddSchema>;
export type MoveTrade = z.infer<typeof schema.moveTradeSchema>;
export type MoveWeek = z.infer<typeof schema.moveWeekSchema>;
export type Moves = z.infer<typeof schema.movesSchema>;
export type BestAdd = z.infer<typeof schema.bestAddSchema>;
export type TopPerformer = z.infer<typeof schema.topPerformerSchema>;
export type SeasonWeek = z.infer<typeof schema.seasonWeekSchema>;
export type BenchWorst = z.infer<typeof schema.benchWorstSchema>;
export type Bench = z.infer<typeof schema.benchSchema>;
export type AwardCounts = z.infer<typeof schema.awardCountsSchema>;
export type SlotRank = z.infer<typeof schema.slotRankSchema>;
export type GradePart = z.infer<typeof schema.gradePartSchema>;
export type ManagerGrade = z.infer<typeof schema.managerGradeSchema>;
export type ManagerEntry = z.infer<typeof schema.managerEntrySchema>;
export type ManagersFile = z.infer<typeof schema.managersFileSchema>;

export type JoinedOdds = {
  playoff: number;
  bye: number;
  seed: number | null;
  status: "in" | "out" | "open";
};

export type Manager = ManagerEntry & {
  standing: number;
  rank: number | null;
  movement: number | null;
  odds: JoinedOdds | null;
  odds_change: number | null;
};

export type Managers = { season: number; through: number; managers: Manager[] };
