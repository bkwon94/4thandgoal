import { z } from "zod";
import type { SitePage } from "@/app/site-pages";
import type { PackageName } from "@/lib/client-values";
import type { Turn } from "./chat-turns";

export type AskTarget = { url: string; client: string; season: number };

export const ALL_PAGES = "all";
export const MISSING_PAGE = "missing";
export type SiteAnswerPage = PackageName | typeof ALL_PAGES | typeof MISSING_PAGE;

const PAGE_KEYS: Record<PackageName, true> = {
  week: true,
  rankings: true,
  managers: true,
  waiver: true,
  analyzer: true,
  sim: true,
  midseason: true,
};

const isPageKey = (value: string): value is PackageName => Object.hasOwn(PAGE_KEYS, value);

function sitePageOf(value: string): SiteAnswerPage {
  if (value === ALL_PAGES || value === MISSING_PAGE) return value;
  return isPageKey(value) ? value : MISSING_PAGE;
}

export const askAnswerSchema = z.object({
  route: z.enum(["topic", "free", "miss", "refuse", "cap", "site", "closed"]),
  line: z.string().nullable().default(null),
  topic: z.string().nullable(),
  team: z.number().nullable(),
  closest: z.array(z.string()),
  suggestion: z.string().nullable(),
  page: z
    .string()
    .nullable()
    .default(null)
    .transform((value) => (value === null ? null : sitePageOf(value))),
});
export type AskAnswer = z.infer<typeof askAnswerSchema>;

export type AskPage = Pick<SitePage, "key" | "label" | "blurb">;

export const askPagesOf = (pages: SitePage[]): AskPage[] =>
  pages.map(({ key, label, blurb }) => ({ key, label, blurb }));

export type AskQuestion = {
  question: string;
  roster_id: number;
  week: number;
  turns?: Turn[];
  pages?: AskPage[];
};

export class AskError extends Error {
  readonly status: number;
  readonly retryAfter?: number;
  readonly closedLine?: string;

  constructor(status: number, message: string, retryAfter?: number, closedLine?: string) {
    super(message);
    this.name = "AskError";
    this.status = status;
    this.retryAfter = retryAfter;
    this.closedLine = closedLine;
  }
}

export async function postClient(
  target: AskTarget,
  passphrase: string,
  path: string,
  body: unknown,
): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(`${target.url}/clients/${encodeURIComponent(target.client)}/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-League-Passphrase": passphrase },
      body: JSON.stringify(body),
    });
  } catch {
    throw new AskError(0, "The question did not reach the site.");
  }
  if (!response.ok) throw await failureOf(response);
  return response;
}

const closedBodySchema = z.object({ closed: z.literal(true), line: z.string() });

async function failureOf(response: Response): Promise<AskError> {
  if (response.status === 410) {
    const body = closedBodySchema.safeParse(await response.json().catch(() => null));
    if (body.success) return new AskError(410, response.statusText, undefined, body.data.line);
  }
  return statusError(response);
}

export function statusError(response: Response): AskError {
  const seconds = Number(response.headers.get("Retry-After"));
  return new AskError(
    response.status,
    response.statusText,
    Number.isFinite(seconds) && seconds > 0 ? seconds : undefined,
  );
}

export async function readBody<T>(response: Response, schema: z.ZodType<T>): Promise<T> {
  const parsed = schema.safeParse(await response.json());
  if (!parsed.success) throw new AskError(502, "The API sent an answer the site cannot read.");
  return parsed.data;
}

export async function askRoute(
  target: AskTarget,
  passphrase: string,
  body: AskQuestion,
): Promise<AskAnswer> {
  return readBody(
    await postClient(target, passphrase, "ask", { ...body, season: target.season }),
    askAnswerSchema,
  );
}
