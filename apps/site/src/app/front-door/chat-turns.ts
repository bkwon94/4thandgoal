import type { DoorAnswer } from "@/lib/data/front-door-data";
import { blockText } from "./answer-block";
import { ALL_PAGES, MISSING_PAGE, type SiteAnswerPage } from "./ask-api";
import type { ThreadItem } from "./ask-thread";
import { MISS_LEAD } from "./miss-card";
import { personalName } from "./thread";
import type { TradeAnswer } from "./trade-api";

export type Turn = { question: string; answer: string };

export const TURNS_MAX_CHARS = 32_000;
export const TURN_QUESTION_MAX = 300;
export const TURN_ANSWER_MAX = 2_000;

function turnOf(
  item: ThreadItem,
  answers: Record<number, DoorAnswer[]>,
  teamName: (team: number) => string | undefined,
): Turn | null {
  if (item.kind === "topic") {
    const answer = (answers[item.team] ?? []).find((candidate) => candidate.topic === item.key);
    if (!answer) return null;
    return {
      question: personalName(item, teamName(item.team)),
      answer: answer.text.join(" ") || answer.fact,
    };
  }
  const line = turnLine(item, teamName);
  if (!line) return null;
  if (item.kind === "free" && item.result) {
    const block = item.result.block;
    return {
      question: line.name,
      answer: block ? `${item.result.text} ${blockText(block)}` : item.result.text,
    };
  }
  if (item.kind === "personal" && item.result)
    return { question: line.name, answer: item.result.text };
  return { question: line.name, answer: line.fact };
}

const TURN_OFFERS_MAX = 3;

type TradeSide = Extract<TradeAnswer, { kind: "check" }>["document"]["trade"]["sides"][number];

function sidesLine(sides: TradeSide[]): string {
  return sides
    .map(
      (side) =>
        `${side.team} gives ${side.gives.map((player) => player.name).join(", ") || "nobody"}.`,
    )
    .join(" ");
}

function tradeFact(answer: TradeAnswer): string {
  switch (answer.kind) {
    case "check":
      return `${answer.document.lean}. ${sidesLine(answer.document.trade.sides)}`;
    case "form":
      return "Pick the players on the Trade page";
    case "ideas": {
      const { trades, near, empty } = answer.document;
      const ideas = near
        .slice(0, TURN_OFFERS_MAX)
        .map(
          (idea, i) =>
            `Idea ${trades.length + i + 1}: ${sidesLine(idea.sides)} Why not: ${idea.reason}`,
        );
      if (trades.length === 0)
        return ideas.length === 0
          ? "No offer found"
          : ["No clear offer.", ...(empty ? [empty] : []), ...ideas].join(" ");
      const offers = trades
        .slice(0, TURN_OFFERS_MAX)
        .map((trade, i) => `Offer ${i + 1}: ${sidesLine(trade.sides)}`);
      return [
        trades.length === 1 ? "1 offer." : `${trades.length} offers.`,
        ...offers,
        ...ideas,
      ].join(" ");
    }
    case "sell": {
      const names = answer.document.picks.map((pick) => pick.player.name);
      return names.length === 0 ? "No clear sell" : `Sell ${names.join(", ")}`;
    }
  }
}

function siteFact(page: SiteAnswerPage): string {
  if (page === ALL_PAGES) return "A list of the pages of the site.";
  if (page === MISSING_PAGE) return "The site has no page for that.";
  return `A link to the ${page} page of the site.`;
}

function turnLine(
  item: Exclude<ThreadItem, { kind: "topic" }>,
  teamName: (team: number) => string | undefined,
): { name: string; fact: string } | null {
  switch (item.kind) {
    case "pending":
      return null;
    case "trade":
      return item.answer ? { name: item.question, fact: tradeFact(item.answer) } : null;
    case "free":
      return item.result ? { name: item.question, fact: item.result.text } : null;
    case "personal":
      return item.result
        ? { name: personalName(item, teamName(item.team)), fact: item.result.text }
        : null;
    case "miss":
      return { name: item.question, fact: MISS_LEAD };
    case "cap":
    case "note":
      return { name: item.question, fact: item.line };
    case "site":
      return { name: item.question, fact: siteFact(item.page) };
  }
}

export function threadTurns(
  items: ThreadItem[],
  answers: Record<number, DoorAnswer[]>,
  teamName: (team: number) => string | undefined,
): Turn[] {
  const turns = items
    .map((item) => turnOf(item, answers, teamName))
    .filter(
      (turn): turn is Turn =>
        turn !== null && turn.question.trim() !== "" && turn.answer.trim() !== "",
    )
    .map((turn) => ({
      question: turn.question.slice(0, TURN_QUESTION_MAX),
      answer: turn.answer.slice(0, TURN_ANSWER_MAX),
    }));
  const kept: Turn[] = [];
  let size = 0;
  for (const turn of turns.toReversed()) {
    size += turn.question.length + turn.answer.length;
    if (size > TURNS_MAX_CHARS) break;
    kept.unshift(turn);
  }
  return kept;
}

export function turnsBefore(
  entries: (ThreadItem & { id: number })[],
  id: number,
  answers: Record<number, DoorAnswer[]>,
  teamName: (team: number) => string | undefined,
): Turn[] {
  const at = entries.findIndex((entry) => entry.id === id);
  return threadTurns(at < 0 ? entries : entries.slice(0, at), answers, teamName);
}
