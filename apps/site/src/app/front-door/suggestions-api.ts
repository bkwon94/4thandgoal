import { z } from "zod";
import { type AskTarget, postClient, readBody } from "./ask-api";
import { kickoffText } from "./lineup-block";
import { PERSONAL_TOPICS } from "./personal-stream";

export const suggestionsSchema = z.object({
  facts: z.record(z.string(), z.string()),
  urgent: z.array(z.string()),
  kickoffs: z.record(z.string(), z.number()).default({}),
});
export type ServedSuggestions = z.infer<typeof suggestionsSchema>;

export type KeyItem = {
  topic: (typeof PERSONAL_TOPICS)[number] | "trade_check" | "trade_ideas" | "sell_high";
  roster_id: number;
  team: number | null;
  key: string;
};

export const currentSchema = z.object({
  answers: z.array(
    z.object({ key: z.string(), current: z.boolean(), kept_at: z.string().nullable() }),
  ),
});
export type KeyState = z.infer<typeof currentSchema>["answers"][number];

async function post<T>(
  target: AskTarget,
  passphrase: string,
  path: string,
  body: object,
  schema: z.ZodType<T>,
): Promise<T> {
  return readBody(
    await postClient(target, passphrase, path, { ...body, season: target.season }),
    schema,
  );
}

export function fetchSuggestions(
  target: AskTarget,
  passphrase: string,
  body: { roster_id: number; order: string[]; opened: Record<string, string> },
): Promise<ServedSuggestions> {
  return post(target, passphrase, "suggestions", body, suggestionsSchema);
}

export async function checkCurrent(
  target: AskTarget,
  passphrase: string,
  answers: KeyItem[],
): Promise<KeyState[]> {
  return (await post(target, passphrase, "personal/current", { answers }, currentSchema)).answers;
}

export function shownFacts(
  facts: Record<string, string>,
  kickoffs: Record<string, number>,
): Record<string, string> {
  return {
    ...facts,
    ...Object.fromEntries(
      Object.entries(kickoffs).map(([key, ms]) => [key, `Next kickoff ${kickoffText(ms)}`]),
    ),
  };
}

export function staleLine(keptAt: string | null): string {
  const day = keptAt ? new Date(keptAt).toLocaleDateString("en-US", { weekday: "long" }) : null;
  return day && day !== "Invalid Date"
    ? `Your roster changed since ${day}.`
    : "Your roster changed.";
}
