import type { DoorAnswer } from "@/lib/data/front-door-data";
import { AskError, MISSING_PAGE, type AskAnswer, type SiteAnswerPage } from "./ask-api";
import type { Turn } from "./chat-turns";
import type { TradeAnswer, TradeRead, TradeRequest } from "./trade-api";
import type { FreeResult } from "./free-stream";
import {
  type PersonalBlock,
  type PersonalResult,
  type PersonalTopic,
  isPersonal,
} from "./personal-stream";
import { topicName } from "./topics";

export type ThreadItem =
  | { kind: "topic"; key: string; team: number; question: string | null }
  | { kind: "pending"; question: string }
  | { kind: "miss"; question: string; closest: string[]; block?: PersonalBlock }
  | { kind: "cap"; question: string; line: string; closest: string[] }
  | {
      kind: "note";
      question: string;
      line: string;
      topic: string | null;
      team: number | null;
      retry: boolean;
    }
  | {
      kind: "trade";
      mode: TradeMode;
      question: string;
      steps: string[];
      answer: TradeAnswer | null;
      read?: TradeRead;
    }
  | { kind: "free"; question: string; result: FreeResult | null }
  | { kind: "site"; question: string; page: SiteAnswerPage }
  | {
      kind: "personal";
      key: PersonalTopic;
      team: number;
      question: string | null;
      result: PersonalResult | null;
    };

export type TradeMode = "check" | "ideas" | "sell";
export const TRADE_TOPICS: Record<string, TradeMode> = {
  trade_check: "check",
  trade_ideas: "ideas",
  sell_high: "sell",
};
export const TRADE_TOPIC_OF: Record<TradeMode, string> = {
  check: "trade_check",
  ideas: "trade_ideas",
  sell: "sell_high",
};

export function tradePartner(answer: TradeAnswer): number | null {
  switch (answer.kind) {
    case "check":
      return (
        answer.document.trade.sides.find((side) => side.roster_id !== answer.document.trade.asker)
          ?.roster_id ?? null
      );
    case "ideas":
      return answer.document.trade_pair.partner?.roster_id ?? null;
    case "sell":
    case "form":
      return null;
  }
}

export function tradeRequestOf(
  entry: { mode: TradeMode; question: string; answer: TradeAnswer },
  rosterId: number,
): TradeRequest {
  if (entry.mode === "check")
    return { mode: "check", question: entry.question, roster_id: rosterId };
  if (entry.mode === "ideas") {
    const partner = tradePartner(entry.answer);
    if (entry.question === topicName(TRADE_TOPIC_OF.ideas))
      return { mode: "ideas", roster_id: rosterId, partner };
    return { mode: "ideas", roster_id: rosterId, partner, question: entry.question };
  }
  return { mode: "sell", roster_id: rosterId };
}

export function ideasRequestOf(
  route: { team: number | null },
  question: string,
  rosterId: number,
  turns: Turn[],
): TradeRequest {
  const partner = route.team !== null && route.team !== rosterId ? route.team : null;
  return { mode: "ideas", roster_id: rosterId, partner, question, turns };
}

export const TRADE_LINES: Record<string, string> = {
  trade_check: "Name a trade, get the read",
  trade_ideas: "Offers for your weak spots",
  sell_high: "Who to move while his price is up",
};

export const REFUSE_LINE = "I can't answer that. Ask about your team, another team, or the league.";
export const RETRY_LINE = "The question did not go through. Ask again.";

export function itemOfRoute(
  route: AskAnswer,
  question: string,
  yourTeam: number,
  answers: Record<number, DoorAnswer[]>,
  tradesClosed = false,
): ThreadItem {
  const closest = tradesClosed ? route.closest.filter((key) => !TRADE_TOPICS[key]) : route.closest;
  switch (route.route) {
    case "topic": {
      const team = route.team ?? yourTeam;
      const key = route.topic ?? "";
      if (isPersonal(key)) return { kind: "personal", key, team, question, result: null };
      const ready = (answers[team] ?? []).some((answer) => answer.topic === key);
      return ready
        ? { kind: "topic", key, team, question }
        : {
            kind: "note",
            question,
            line: `${topicName(key)} opens here soon.`,
            topic: null,
            team: null,
            retry: false,
          };
    }
    case "free":
      return { kind: "free", question, result: null };
    case "miss":
      return { kind: "miss", question, closest };
    case "refuse":
      return { kind: "note", question, line: REFUSE_LINE, topic: null, team: null, retry: false };
    case "cap":
      return { kind: "cap", question, line: route.line ?? "", closest };
    case "closed":
      return {
        kind: "note",
        question,
        line: route.line ?? "",
        topic: null,
        team: null,
        retry: false,
      };
    case "site":
      return { kind: "site", question, page: route.page ?? MISSING_PAGE };
  }
}

export function itemOfError(error: unknown, question: string): ThreadItem {
  if (error instanceof AskError && error.closedLine !== undefined) {
    return {
      kind: "note",
      question,
      line: error.closedLine,
      topic: null,
      team: null,
      retry: false,
    };
  }
  if (error instanceof AskError && error.status === 429) {
    const wait = error.retryAfter
      ? `Try again in ${error.retryAfter} seconds.`
      : "Try again in a minute.";
    return {
      kind: "note",
      question,
      line: `That is a lot of questions at once. ${wait}`,
      topic: null,
      team: null,
      retry: false,
    };
  }
  return { kind: "note", question, line: RETRY_LINE, topic: null, team: null, retry: true };
}
