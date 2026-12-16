import { useEffect, useState } from "react";
import { type MatchupBlock, matchupBlockSchema } from "@/lib/data/blocks/matchup-schema";
import { type AskTarget, postClient } from "./ask-api";

export const LIVE_MATCHUP_TOPIC = "next_matchup";

export function liveMatchupOf(text: string): MatchupBlock | null {
  for (const line of text.split("\n")) {
    if (!line.startsWith("data: ") || line === "data: [DONE]") continue;
    const part = JSON.parse(line.slice("data: ".length)) as { type?: string; data?: unknown };
    if (part.type !== "data-block") continue;
    const parsed = matchupBlockSchema.safeParse(part.data);
    if (parsed.success) return parsed.data;
  }
  return null;
}

export async function fetchLiveMatchup(
  target: AskTarget,
  passphrase: string,
  rosterId: number,
): Promise<MatchupBlock | null> {
  const response = await postClient(target, passphrase, "next-matchup", {
    roster_id: rosterId,
    season: target.season,
  });
  return liveMatchupOf(await response.text());
}

export function readTimeLine(readAt: string, timeZone?: string): string {
  const time = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).format(new Date(readAt));
  return `Live projections as of ${time}`;
}

export type LiveSource = { target: AskTarget; passphrase: () => string | null };

export function useLiveMatchup(
  source: LiveSource | undefined,
  topic: string,
  rosterId: number,
): MatchupBlock | null {
  const [card, setCard] = useState<MatchupBlock | null>(null);
  useEffect(() => {
    const passphrase = source?.passphrase();
    if (!source || !passphrase || topic !== LIVE_MATCHUP_TOPIC) return;
    let current = true;
    fetchLiveMatchup(source.target, passphrase, rosterId)
      .then((block) => current && setCard(block))
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [source, topic, rosterId]);
  return card;
}
