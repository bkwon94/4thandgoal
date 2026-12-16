import { z } from "zod";
import {
  analyzeResponseSchema,
  asOfSchema,
  bulletSchema,
  findResponseSchema,
  tradedPlayerSchema,
} from "@cpc/analyzer/lib/schemas/api";
import { AskError, type AskTarget, postClient, statusError } from "./ask-api";
import type { Turn } from "./chat-turns";
import { type SellList, sellListSchema } from "./sell-list";
import { tradeBlockSchema } from "./trade-block";

export const tradeFormSchema = z.object({
  asker: z.number(),
  partner: z.number().nullable(),
  gives: z.array(z.string()),
  gets: z.array(z.string()),
});
export type TradeForm = z.infer<typeof tradeFormSchema>;

export const sellHighSchema = z.object({
  season: z.number(),
  team: z.object({ roster_id: z.number(), team: z.string() }),
  picks: z.array(
    z.object({ player: tradedPlayerSchema, headline: z.string(), bullets: z.array(bulletSchema) }),
  ),
  empty: z.string().nullable(),
  as_of: asOfSchema,
});
export type SellHigh = z.infer<typeof sellHighSchema>;

export const tradeAnswerSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("check"),
    document: analyzeResponseSchema,
    block: tradeBlockSchema.optional(),
  }),
  z.object({ kind: z.literal("form"), form: tradeFormSchema }),
  z.object({
    kind: z.literal("ideas"),
    document: findResponseSchema,
    block: tradeBlockSchema.optional(),
  }),
  z.object({ kind: z.literal("sell"), document: sellHighSchema, block: sellListSchema.optional() }),
]);
export type TradeAnswer = z.infer<typeof tradeAnswerSchema>;

export const tradeReadSchema = z.object({ key: z.string(), at: z.string() });
export type TradeRead = z.infer<typeof tradeReadSchema>;

const partSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("data-step"),
    data: z.object({ line: z.string(), live: z.boolean().optional() }),
  }),
  z.object({ type: z.literal("data-key"), data: tradeReadSchema }),
  z.object({ type: z.literal("data-block"), data: sellListSchema }),
  z.object({ type: z.literal("data-answer"), data: tradeAnswerSchema }),
  z.object({
    type: z.literal("data-error"),
    data: z.object({ status: z.number(), line: z.string() }),
  }),
  z.object({
    type: z.literal("data-cap"),
    data: z.object({ cap: z.enum(["team", "league"]), line: z.string() }),
  }),
]);

export type TradeEvents = {
  onStep: (line: string, live: boolean) => void;
  onKey: (read: TradeRead) => void;
  onAnswer: (answer: TradeAnswer) => void;
  onCap: (line: string) => void;
};

export type TradeRequest =
  | { mode: "check"; question: string; roster_id: number }
  | { mode: "ideas"; roster_id: number; partner: number | null; question?: string; turns?: Turn[] }
  | { mode: "sell"; roster_id: number };

export type TradeSteps = { lines: string[]; live: boolean };
export const noSteps: TradeSteps = { lines: [], live: false };

export function addStep(steps: TradeSteps, line: string, live: boolean): TradeSteps {
  const kept = steps.live ? steps.lines.slice(0, -1) : steps.lines;
  return { lines: [...kept, line], live };
}

export function endSteps(steps: TradeSteps): string[] {
  return steps.live ? steps.lines.slice(0, -1) : steps.lines;
}

const ROUTE_PATH: Record<TradeRequest["mode"], string> = {
  check: "trade-check",
  ideas: "trade-ideas",
  sell: "sell-high",
};

async function readParts(body: ReadableStream<Uint8Array>, events: TradeEvents): Promise<boolean> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let answered = false;
  let sellList: SellList | null = null;
  for (;;) {
    const { value, done } = await reader.read();
    buffer += value ? decoder.decode(value, { stream: !done }) : "";
    const blocks = buffer.split("\n\n");
    buffer = done ? "" : (blocks.pop() ?? "");
    for (const block of blocks) {
      const line = block.trim();
      if (!line.startsWith("data: ") || line === "data: [DONE]") continue;
      const part = partSchema.safeParse(JSON.parse(line.slice("data: ".length)));
      if (!part.success) continue;
      if (part.data.type === "data-step")
        events.onStep(part.data.data.line, part.data.data.live ?? false);
      if (part.data.type === "data-key") events.onKey(part.data.data);
      if (part.data.type === "data-error")
        throw new AskError(part.data.data.status, part.data.data.line);
      if (part.data.type === "data-block") sellList = part.data.data;
      if (part.data.type === "data-answer") {
        answered = true;
        const answer = part.data.data;
        events.onAnswer(
          answer.kind === "sell" && sellList ? { ...answer, block: sellList } : answer,
        );
      }
      if (part.data.type === "data-cap") {
        answered = true;
        events.onCap(part.data.data.line);
      }
    }
    if (done) return answered;
  }
}

export async function streamTrade(
  target: AskTarget,
  passphrase: string,
  request: TradeRequest,
  events: TradeEvents,
): Promise<void> {
  const { mode, ...body } = request;
  const response = await postClient(target, passphrase, ROUTE_PATH[mode], body);
  if (!response.body) throw statusError(response);
  let answered: boolean;
  try {
    answered = await readParts(response.body, events);
  } catch (error) {
    if (error instanceof AskError) throw error;
    throw new AskError(502, "The API sent an answer the site cannot read.");
  }
  if (!answered) throw new AskError(502, "The stream ended with no Answer.");
}
