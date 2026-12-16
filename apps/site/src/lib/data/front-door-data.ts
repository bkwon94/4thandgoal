import { existsSync } from "node:fs";
import { gameId } from "@cpc/week/chapters/next-week";
import { join } from "node:path";
import { clientValues } from "../../generated/client-values";
import { managerHref, managersHref, rankingsHref, waiverHref, weekHref } from "../routes";
import { readPublished } from "./published-file";
import { type LeagueTopic, type TopicAnswer, topicsFileSchema } from "./topics-schema";
import type { WeekPage } from "@cpc/week/schema/week-types";
import { listWeeks, loadWeek, type WeekRef } from "./week-data";

export type DoorTeam = {
  id: number;
  name: string;
  avatar: string | null;
  wins: number;
  losses: number;
  rank: number;
};

export type DoorAnswer = TopicAnswer & { href: string | null };

export type FrontDoorData = {
  week: number;
  teams: DoorTeam[];
  answers: Record<number, DoorAnswer[]>;
  personalHrefs: Record<number, Record<PersonalTopic, string | null>>;
};

type PersonalTopic = "weak_spots" | "stack_up" | "waiver_targets";

const TOPICS_VERSIONS = [1, 2] as const;

const publicFile = (...parts: string[]) => join(process.cwd(), "public", ...parts);

function bracketOf(page: WeekPage, rosterId: number): string {
  const inLosers = (page.bracket?.losers ?? []).some(
    (round) =>
      round.byes.some((bye) => bye.team.roster_id === rosterId) ||
      round.games.some((game) =>
        [game.a, game.b].some((side) => side?.team.roster_id === rosterId),
      ),
  );
  return inLosers ? "toilet-bowl" : "winners-bracket";
}

function gameOf(page: WeekPage, rosterId: number, when: "last" | "next"): string {
  const playoff = page.edition === "playoff";
  if (when === "last") {
    if (playoff) return bracketOf(page, rosterId);
    const game = page.matchups.find((matchup) =>
      matchup.sides.some((side) => side.team.roster_id === rosterId),
    );
    return game
      ? gameId("last", game.sides[0].team.roster_id, game.sides[1].team.roster_id)
      : "matchups";
  }
  const game = page.next.find(
    (next) => next.a.roster_id === rosterId || next.b.roster_id === rosterId,
  );
  if (game) return gameId("next", game.a.roster_id, game.b.roster_id);
  return playoff ? bracketOf(page, rosterId) : "next-week";
}

function hrefOf(topic: LeagueTopic, ref: WeekRef, page: WeekPage, rosterId: number): string | null {
  const week = weekHref(ref.season, ref.week);
  const managers = existsSync(publicFile(ref.season, "managers.json"));
  switch (topic) {
    case "week_recap":
      return week;
    case "last_matchup":
      return `${week}#${gameOf(page, rosterId, "last")}`;
    case "next_matchup":
      return `${week}#${gameOf(page, rosterId, "next")}`;
    case "leaders_trades":
      return `${week}#leaders`;
    case "power_rankings":
      return existsSync(publicFile(ref.season, "rankings.json")) ? rankingsHref() : null;
    case "playoff_race":
      if (page.edition === "playoff") return `${week}#${bracketOf(page, rosterId)}`;
      return managers ? `${managersHref(ref.season)}#race` : null;
    case "your_season":
      return managers ? managerHref(ref.season, rosterId) : null;
  }
}

function personalHrefsOf(ref: WeekRef, rosterId: number): Record<PersonalTopic, string | null> {
  const hasManagers =
    clientValues.packages.includes("managers") &&
    existsSync(publicFile(ref.season, "managers.json"));
  const hasWaiver =
    clientValues.packages.includes("waiver") &&
    existsSync(publicFile(ref.season, ref.week, "waiver.json"));
  const manager = hasManagers ? managerHref(ref.season, rosterId) : null;
  const waiver = hasWaiver ? waiverHref(ref.season, ref.week) : null;
  return { weak_spots: manager, stack_up: manager, waiver_targets: waiver };
}

export function loadFrontDoor(): FrontDoorData | null {
  const ref = listWeeks().at(-1);
  if (!ref) return null;
  const page = loadWeek(ref.season, ref.week);
  const folder = `/${ref.season}/${ref.week}`;
  const teams = (page.table ?? []).map(({ team, standing }) => {
    const avatar = page.avatars[String(team.roster_id)];
    return {
      id: team.roster_id,
      name: team.name,
      avatar: avatar ? `${folder}/${avatar}` : null,
      wins: standing.wins,
      losses: standing.losses,
      rank: standing.rank,
    };
  });
  teams.sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
  const topics = readPublished(
    publicFile(ref.season, ref.week, "topics.json"),
    TOPICS_VERSIONS,
    topicsFileSchema,
  );
  const answers: Record<number, DoorAnswer[]> = {};
  for (const [key, list] of Object.entries(topics?.teams ?? {})) {
    const rosterId = Number(key);
    answers[rosterId] = list.map((answer) => ({
      ...answer,
      href: hrefOf(answer.topic, ref, page, rosterId),
    }));
  }
  const personalHrefs = Object.fromEntries(
    teams.map((team) => [team.id, personalHrefsOf(ref, team.id)]),
  );
  return { week: page.week, teams, answers, personalHrefs };
}
