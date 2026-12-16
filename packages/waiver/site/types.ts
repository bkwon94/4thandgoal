import type { z } from "zod";
import type * as schema from "./schema";

export type BoardScores = z.infer<typeof schema.boardScoresSchema>;
export type WaiverFact = z.infer<typeof schema.waiverFactSchema>;
export type LastLike = z.infer<typeof schema.lastLikeSchema>;
export type WaiverPrice = z.infer<typeof schema.waiverPriceSchema>;
export type ClaimStance = z.infer<typeof schema.claimStanceSchema>;
export type ResearchClaim = z.infer<typeof schema.researchClaimSchema>;
export type DropInfo = z.infer<typeof schema.dropInfoSchema>;
export type WaiverPlayer = z.infer<typeof schema.waiverPlayerSchema>;
export type BudgetRow = z.infer<typeof schema.budgetRowSchema>;
export type WaiverBoard = z.infer<typeof schema.waiverBoardSchema>;

export const BEST_ADDS = "best_adds";

export const BUCKETS = [
  { key: BEST_ADDS, name: "Best" },
  { key: "trending", name: "Trending" },
  { key: "sneaky", name: "Sneaky" },
  { key: "stashes", name: "Stash" },
  { key: "drops", name: "Drops" },
] as const;

export type BucketKey = (typeof BUCKETS)[number]["key"];

export type TeamNames = Readonly<Record<string, { name: string; owner: string }>>;

export type AvatarMap = Readonly<Record<string, string>>;

export type PickerTeam = {
  roster_id: number;
  team: string;
  manager: string;
  avatar: string;
  players: never[];
};

export type TeamPickerProps = {
  label: string;
  teams: PickerTeam[];
  value: number | null;
  disabledId: number | null;
  onChange: (rosterId: number) => void;
};
