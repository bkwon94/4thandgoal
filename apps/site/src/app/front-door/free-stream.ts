import type { UIMessage } from "ai";
import { type AnswerBlock, answerBlockOf } from "./answer-block";

export type FreeStep = { line: string; done: boolean };

export type CheckState = "checking" | "fixing" | "checked" | "failed";

export type FreeView = {
  steps: FreeStep[];
  first: string;
  second: string | null;
  answerBlock: AnswerBlock | null;
  check: CheckState | null;
  suggestion: { topic: string; team: number | null } | null;
  closest: string[] | null;
};

export type FreeResult = {
  steps: string[];
  text: string;
  suggestion: { topic: string; team: number | null } | null;
  block?: AnswerBlock | null;
};

export function stepLine(tool: string, input: unknown): string {
  const args = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const week = typeof args.week === "number" ? args.week : null;
  const named = (key: string) => (typeof args[key] === "string" ? (args[key] as string) : null);
  switch (tool) {
    case "standings":
      return "Reading the standings";
    case "week_results":
      return week ? `Reading week ${week}` : "Reading the week";
    case "week_moves":
      return week ? `Reading the moves of week ${week}` : "Reading the moves of the week";
    case "moves_feed":
      return week ? `Reading the moves of week ${week}` : "Reading the moves of this week";
    case "season_moves":
      return "Reading every move of the season";
    case "team_roster":
      return named("team") ? `Reading the roster of ${named("team")}` : "Reading a roster";
    case "player_log":
      return named("player") ? `Reading the game log of ${named("player")}` : "Reading a game log";
    default:
      return "Reading the league data";
  }
}

type Part = UIMessage["parts"][number];

function toolOf(part: Part): { name: string; input: unknown; done: boolean } | null {
  if (part.type === "dynamic-tool")
    return {
      name: part.toolName,
      input: part.input,
      done: part.state === "output-available" || part.state === "output-error",
    };
  if (!part.type.startsWith("tool-")) return null;
  const tool = part as Part & { input?: unknown; state?: string };
  return {
    name: part.type.slice("tool-".length),
    input: tool.input,
    done: tool.state === "output-available" || tool.state === "output-error",
  };
}

function dataOf<T>(part: Part, kind: string): T | null {
  return part.type === `data-${kind}` ? ((part as { data: unknown }).data as T) : null;
}

export function viewOf(message: UIMessage | undefined): FreeView {
  const view: FreeView = {
    steps: [],
    first: "",
    second: null,
    answerBlock: null,
    check: null,
    suggestion: null,
    closest: null,
  };
  for (const part of message?.parts ?? []) {
    const tool = toolOf(part);
    if (tool) view.steps.push({ line: stepLine(tool.name, tool.input), done: tool.done });
    else if (part.type === "text") {
      if (view.second === null) view.first += part.text;
      else view.second += part.text;
    } else if (part.type === "data-fix") {
      view.second = "";
      view.answerBlock = null;
    } else if (part.type === "data-block") {
      view.answerBlock = answerBlockOf((part as { data: unknown }).data);
    } else {
      const check = dataOf<{ state: CheckState }>(part, "check");
      if (check) view.check = check.state;
      const suggestion = dataOf<{ topic: string; team: number | null }>(part, "suggestion");
      if (suggestion) view.suggestion = suggestion;
      const miss = dataOf<{ closest: string[] }>(part, "miss");
      if (miss) view.closest = miss.closest;
    }
  }
  if (view.second !== null || view.check !== "checked") view.first = "";
  if (view.second !== null && view.check !== "checked") view.second = "";
  if (view.check !== "checked") view.answerBlock = null;
  return view;
}

export const shownText = (view: FreeView) => (view.second ?? view.first).trim();

export const isKept = (message: UIMessage | undefined) =>
  !!message?.parts.some((part) => part.type === "text") &&
  !message.parts.some((part) => part.type === "step-start");

export type Pace = { checkFirst: number | null; fixing: number | null; checkSecond: number | null };
export const newPace = (): Pace => ({ checkFirst: null, fixing: null, checkSecond: null });

export function pacedView<V extends FreeView>(
  view: V,
  pace: Pace,
  now: number,
  hold: number,
): { view: V; wake: number | null } {
  const held = (key: keyof Pace) => {
    pace[key] ??= now;
    return now - pace[key] < hold ? pace[key] + hold : null;
  };
  if (view.check === null && view.second === null) return { view, wake: null };
  const firstWake = held("checkFirst");
  if (firstWake !== null && (view.second !== null || view.check !== "checking"))
    return {
      view: { ...view, first: "", second: null, answerBlock: null, check: "checking" },
      wake: firstWake,
    };
  if (view.second === null) return { view, wake: null };
  const fixingWake = held("fixing");
  if (fixingWake !== null)
    return { view: { ...view, second: "", answerBlock: null, check: "fixing" }, wake: fixingWake };
  if (view.check !== "checking" && view.check !== "checked") return { view, wake: null };
  const secondWake = held("checkSecond");
  if (secondWake !== null && view.check === "checked")
    return {
      view: { ...view, second: "", answerBlock: null, check: "checking" },
      wake: secondWake,
    };
  return { view, wake: null };
}
