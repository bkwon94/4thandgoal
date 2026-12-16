import type { z } from "zod";
import type * as schema from "./week";

export type ByePlayer = z.infer<typeof schema.byePlayerSchema>;
export type Team = z.infer<typeof schema.teamSchema>;
export type PlayerLine = z.infer<typeof schema.playerLineSchema>;
export type MatchupSide = z.infer<typeof schema.matchupSideSchema>;
export type Pick = z.infer<typeof schema.pickSchema>;
export type GameChanger = z.infer<typeof schema.gameChangerSchema>;
export type Award = z.infer<typeof schema.awardSchema>;
export type LeaderRow = z.infer<typeof schema.leaderRowSchema>;
export type LeaderBoard = z.infer<typeof schema.leaderBoardSchema>;
export type TradeSide = z.infer<typeof schema.tradeSideSchema>;
export type Trade = z.infer<typeof schema.tradeSchema>;
export type Matchup = z.infer<typeof schema.matchupSchema>;
export type Median = z.infer<typeof schema.medianSchema>;
export type TableRow = z.infer<typeof schema.tableRowSchema>;
export type NextGame = z.infer<typeof schema.nextGameSchema>;
export type BracketGame = z.infer<typeof schema.bracketGameSchema>;
export type BracketRound = z.infer<typeof schema.bracketRoundSchema>;
export type Place = z.infer<typeof schema.placeSchema>;
export type Champion = z.infer<typeof schema.championSchema>;
export type Fees = z.infer<typeof schema.feesSchema>;
export type Blurbs = z.infer<typeof schema.blurbsSchema>;
export type AvatarMap = z.infer<typeof schema.avatarMapSchema>;
export type HeadshotMap = z.infer<typeof schema.headshotMapSchema>;
export type WeekPage = z.infer<typeof schema.weekPageSchema>;

export type WeekSummary = {
  number: number;
  dates: string;
  href: string;
  pickTeams: [string, string] | null;
  round: string | null;
};
