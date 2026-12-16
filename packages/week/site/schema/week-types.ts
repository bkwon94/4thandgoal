/**
 * The types of the week page JSON that the Python build writes beside each week's images.
 * Each type is inferred from its schema in week.ts, which covers the whole file.
 * The JSON turns int keys into strings, so maps take string roster ids.
 */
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

/* One row of the week list. It has no schema, because the pipeline does not publish it. The loader builds it from the page and its folder.
   The href carries the base path, because every week link is a plain anchor. */
export type WeekSummary = {
  number: number;
  dates: string;
  href: string;
  // The two teams of the Matchup of the Week, winner first, as the home page lists them under the dates. A playoff
  // week has none.
  pickTeams: [string, string] | null;
  // The round of the playoffs that the week plays, such as "Semifinals". A regular week has none.
  round: string | null;
};
