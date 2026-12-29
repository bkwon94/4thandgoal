import type { Action } from "@antithesishq/bombadil/browser";
import { pathOf } from "./text.ts";

export type CloseClick = { control: string; open: boolean };

export type TeamView = { kept: string | null; names: Record<string, string>; shown: string[] };

export type PageState = {
  url: string;
  busy: string[];
  dialogs: string[];
  closeClick: CloseClick | null;
  team: TeamView;
};

export const isBusy = (page: PageState): boolean => page.busy.length > 0;

const CLOSE_CONTROL = /^(Close|Close the menu|Close the replay|Not now|Done)$|^Done\s\(/;

export const isCloseControl = (name: string): boolean => CLOSE_CONTROL.test(name);

export const waitsOnClose = (page: PageState): boolean => page.closeClick?.open === true;

export const shownTeams = (team: TeamView): string[] => {
  const names = Object.values(team.names).sort((a, b) => b.length - a.length);
  return team.shown.map((text) => names.find((name) => text.includes(name)) ?? text);
};

export const keptRosterId = (raw: string | null): string | null => {
  if (raw === null || /^\d+$/.test(raw)) return raw;
  try {
    const team: unknown = (JSON.parse(raw) as { team?: unknown } | null)?.team;
    return typeof team === "number" ? String(team) : null;
  } catch {
    return null;
  }
};

export const showsOtherTeam = (team: TeamView): boolean => {
  const kept = team.kept === null ? undefined : team.names[team.kept];
  return kept !== undefined && shownTeams(team).some((name) => name !== kept);
};

export const reloadKeeps = (before: PageState, after: PageState): boolean => {
  const teams = shownTeams(before.team);
  return (
    after.url === before.url &&
    (teams.length === 0 || shownTeams(after.team).join("\n") === teams.join("\n"))
  );
};

const startsAnotherPage = (action: Action | null): boolean =>
  action === "Back" ||
  action === "Forward" ||
  (action !== null &&
    typeof action === "object" &&
    "Click" in action &&
    action.Click.fingerprint.tag === "a");

export const reloadSettles = (
  before: PageState,
  after: PageState,
  action: Action | null,
): boolean => reloadKeeps(before, after) || startsAnotherPage(action);

export const showsMoreThanOneDialog = (page: PageState): boolean => page.dialogs.length > 1;

export const leftByLink = (action: Action | null, before: string, after: string): boolean =>
  action !== null &&
  typeof action === "object" &&
  "Click" in action &&
  action.Click.fingerprint.tag === "a" &&
  pathOf(after) !== pathOf(before);

export const backReturns = (action: Action | null, before: string, after: string): boolean =>
  action !== "Back" || after === before;
