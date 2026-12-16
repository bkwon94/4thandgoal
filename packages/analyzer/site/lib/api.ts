import { z, type ZodType } from "zod";
import type { AnalyzeResponse, FindResponse, FinderTrade } from "./analyze-types";
import {
  analyzeResponseSchema,
  findResponseSchema,
  finderTradeSchema,
  playerSchema,
  teamSchema,
  teamsResponseSchema,
  tradeWireResponseSchema,
  wireTradeSchema,
} from "./schemas/api";

export type ApiTarget = { url: string; client: string; season: number };

function clientBase(target: ApiTarget): string {
  return `${target.url}/clients/${encodeURIComponent(target.client)}`;
}

export type TeamPlayer = z.infer<typeof playerSchema>;
export type Team = z.infer<typeof teamSchema>;
export type WireTrade = z.infer<typeof wireTradeSchema>;

export class ApiError extends Error {
  readonly status: number;
  readonly retryAfter?: number;
  readonly detail?: string;

  constructor(status: number, message: string, retryAfter?: number, detail?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.retryAfter = retryAfter;
    this.detail = detail;
  }
}

async function errorDetail(response: Response): Promise<string | undefined> {
  try {
    const body = await response.json();
    const detail = body?.detail;
    if (typeof detail === "string") return detail;
    if (typeof detail?.message === "string") return detail.message;
    if (body?.closed === true && typeof body.line === "string") return body.line;
  } catch {}
  return undefined;
}

function parseBody<S extends ZodType>(schema: S, body: unknown, route: string): z.output<S> {
  const result = schema.safeParse(body);
  if (result.success) return result.data;
  const issues = result.error.issues.map(
    (issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`,
  );
  throw new ApiError(502, `The API sent a wrong body for ${route}. ${issues.join("; ")}`);
}

export async function toApiError(response: Response): Promise<ApiError> {
  const retryAfter = Number(response.headers.get("Retry-After"));
  const detail = await errorDetail(response);
  return new ApiError(
    response.status,
    detail ?? (response.statusText || `Request failed with status ${response.status}`),
    Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined,
    detail,
  );
}

const HOUR_SECONDS = 3600;

function waitText(seconds: number): string {
  if (seconds <= HOUR_SECONDS) return `Try again in ${seconds} seconds.`;
  return `Try again in ${Math.ceil(seconds / HOUR_SECONDS)} hours.`;
}

export function retryText(seconds?: number): string {
  return `Too many requests. ${seconds ? waitText(seconds) : "Try again soon."}`;
}

export type ErrorView = { message: string };

export function toErrorLine(error: unknown, timedOut: boolean, timeoutMessage: string): ErrorView {
  if (timedOut) return { message: timeoutMessage };
  if (error instanceof ApiError) {
    if (error.status === 422) return { message: error.message };
    if (error.status === 502) return { message: "The API sent an answer the site cannot read." };
    if (error.status === 429) return { message: retryText(error.retryAfter) };
    if (error.status === 410 && error.detail) return { message: error.detail };
    if (error.status === 503) {
      return {
        message: error.detail ?? "The analyzer is down for the moment. Try again in a few minutes.",
      };
    }
  }
  return { message: "The API did not answer. Try again." };
}

export async function fetchTeams(target: ApiTarget, passphrase: string): Promise<Team[]> {
  const response = await fetch(`${clientBase(target)}/teams?season=${target.season}`, {
    headers: { "X-League-Passphrase": passphrase },
  });
  if (!response.ok) throw await toApiError(response);
  return parseBody(teamsResponseSchema, await response.json(), "/teams").teams;
}

export async function fetchTradeWire(target: ApiTarget, passphrase: string): Promise<WireTrade[]> {
  const response = await fetch(`${clientBase(target)}/deadline/trades?season=${target.season}`, {
    headers: { "X-League-Passphrase": passphrase },
  });
  if (!response.ok) throw await toApiError(response);
  return parseBody(tradeWireResponseSchema, await response.json(), "/deadline/trades").trades;
}

export type AnalyzeGive = { player_id: string; to: number };

export type AnalyzeSide = { roster_id: number; gives: AnalyzeGive[] };

export type AnalyzeRequest = {
  season: number;
  asker: number;
  sides: AnalyzeSide[];
};

async function postJson<S extends ZodType>(
  target: ApiTarget,
  path: string,
  schema: S,
  passphrase: string,
  body: unknown,
  signal: AbortSignal,
): Promise<z.output<S>> {
  const response = await fetch(`${clientBase(target)}${path}`, {
    method: "POST",
    headers: { "X-League-Passphrase": passphrase, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok) throw await toApiError(response);
  return parseBody(schema, await response.json(), path);
}

export function postAnalyze(
  target: ApiTarget,
  passphrase: string,
  body: AnalyzeRequest,
  signal: AbortSignal,
): Promise<AnalyzeResponse> {
  return postJson(target, "/analyze", analyzeResponseSchema, passphrase, body, signal);
}

export type FindRequest = {
  season: number;
  asker: number;
  partner?: number;
  limit?: { aim_position: string };
  trade_block?: string[];
};

export type FindEvents = {
  onStep: (line: string, live: boolean) => void;
  onTeam: (rosterId: number) => void;
  onTrade?: (index: number, most: number, trade: FinderTrade) => void;
  onShortlist?: (trades: ShortlistTrade[]) => void;
  onTradesCount?: (count: number) => void;
  onTradesDone?: () => void;
};

const shortlistPlayerSchema = z.object({ name: z.string(), last: z.string() });
const shortlistTradeSchema = z.object({
  offer_id: z.string(),
  gives: z.array(shortlistPlayerSchema),
  gets: z.array(shortlistPlayerSchema),
});
export type ShortlistTrade = z.infer<typeof shortlistTradeSchema>;

const findPartSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("data-step"),
    data: z.object({ line: z.string(), live: z.boolean().optional() }),
  }),
  z.object({ type: z.literal("data-team"), data: z.object({ roster_id: z.number() }) }),
  z.object({
    type: z.literal("data-trade"),
    data: z.object({ index: z.number(), most: z.number(), trade: finderTradeSchema }),
  }),
  z.object({
    type: z.literal("data-shortlist"),
    data: z.object({ trades: z.array(shortlistTradeSchema) }),
  }),
  z.object({ type: z.literal("data-trades-count"), data: z.object({ count: z.number() }) }),
  z.object({ type: z.literal("data-trades-done"), data: z.object({}) }),
  z.object({
    type: z.literal("data-answer"),
    data: z.object({ kind: z.literal("find"), document: findResponseSchema }),
  }),
  z.object({
    type: z.literal("data-error"),
    data: z.object({ status: z.number(), line: z.string() }),
  }),
]);

export async function streamFind(
  target: ApiTarget,
  passphrase: string,
  body: FindRequest,
  events: FindEvents,
  signal: AbortSignal,
): Promise<FindResponse> {
  const response = await fetch(`${clientBase(target)}/find-stream`, {
    method: "POST",
    headers: { "X-League-Passphrase": passphrase, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok) throw await toApiError(response);
  if (!response.body) throw new ApiError(502, "The find stream sent no body.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    buffer += value ? decoder.decode(value, { stream: !done }) : "";
    const blocks = buffer.split("\n\n");
    buffer = done ? "" : (blocks.pop() ?? "");
    for (const block of blocks) {
      const line = block.trim();
      if (!line.startsWith("data: ") || line === "data: [DONE]") continue;
      const part = findPartSchema.safeParse(JSON.parse(line.slice("data: ".length)));
      if (!part.success) continue;
      const { type, data } = part.data;
      if (type === "data-step") events.onStep(data.line, data.live ?? false);
      if (type === "data-team") events.onTeam(data.roster_id);
      if (type === "data-trade") events.onTrade?.(data.index, data.most, data.trade);
      if (type === "data-shortlist") events.onShortlist?.(data.trades);
      if (type === "data-trades-count") events.onTradesCount?.(data.count);
      if (type === "data-trades-done") events.onTradesDone?.();
      if (type === "data-error") throw new ApiError(data.status, data.line, undefined, data.line);
      if (type === "data-answer") {
        void drain(reader);
        return data.document;
      }
    }
    if (done) throw new ApiError(502, "The find stream ended with no document.");
  }
}

async function drain(reader: ReadableStreamDefaultReader<Uint8Array>): Promise<void> {
  try {
    while (!(await reader.read()).done);
  } catch {}
}
