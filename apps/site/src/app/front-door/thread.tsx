"use client";

import { MotionConfig } from "framer-motion";
import { type ReactNode, type RefObject, useState } from "react";
import type { DoorAnswer } from "@/lib/data/front-door-data";
import { AnswerCard } from "./answer-card";
import type { LiveSource } from "./live-matchup";
import { morphId } from "./motion";
import { TRADE_TOPIC_OF, type ThreadItem } from "./ask-thread";
import { topicName } from "./topics";

export type Entry = ThreadItem & { id: number };

export function Thread({
  entries,
  answers,
  avatars,
  newest,
  live,
  renderOther,
}: {
  entries: Entry[];
  answers: Record<number, DoorAnswer[]>;
  avatars: Record<number, string | null>;
  newest: RefObject<HTMLElement | null>;
  live?: LiveSource;
  renderOther: (
    entry: Exclude<Entry, { kind: "topic" }>,
    ref: RefObject<HTMLElement | null> | undefined,
    morph: string | undefined,
  ) => ReactNode;
}) {
  const [kept] = useState(() => new Set(entries.slice(0, -1).map((entry) => entry.id)));
  return (
    <div className="flex flex-col">
      {entries.map((entry, index) => {
        const last = index === entries.length - 1;
        let body: ReactNode;
        if (entry.kind !== "topic") {
          body = renderOther(entry, last ? newest : undefined, last ? morphOf(entry) : undefined);
        } else {
          const answer = (answers[entry.team] ?? []).find(
            (candidate) => candidate.topic === entry.key,
          );
          if (!answer) return null;
          const name = entry.question ?? topicName(entry.key);
          body = (
            <AnswerCard
              ref={last ? newest : undefined}
              name={name}
              answer={answer}
              team={entry.team}
              avatars={avatars}
              live={live}
              morph={last ? morphOf(entry) : undefined}
            />
          );
        }
        const turn =
          last && index > 0
            ? " min-h-[calc(var(--spacing-door-fill)-var(--spacing-door-head)-var(--spacing-sp-2)+var(--spacing-sp-6)-var(--door-dock,0px))] desktop:min-h-[calc(var(--spacing-door-fill-desktop)-var(--spacing-door-head)-var(--spacing-sp-2)+var(--spacing-sp-6)-var(--door-dock,0px))]"
            : "";
        return (
          <div key={entry.id} className={`${index > 0 ? "pt-sp-6" : ""}${turn}`}>
            <MotionConfig reducedMotion={kept.has(entry.id) ? "always" : "never"}>
              {body}
            </MotionConfig>
          </div>
        );
      })}
    </div>
  );
}

function morphOf(entry: Entry): string | undefined {
  if (entry.kind === "topic" || entry.kind === "personal")
    return entry.question === null ? morphId(entry.key) : undefined;
  if (entry.kind === "trade")
    return entry.question === topicName(TRADE_TOPIC_OF[entry.mode])
      ? morphId(TRADE_TOPIC_OF[entry.mode])
      : undefined;
  return undefined;
}

export function personalName(
  entry: { key: string; question: string | null },
  other: string | undefined,
): string {
  const topic = topicName(entry.key);
  return entry.question ?? (other ? `${topic}: ${other}` : topic);
}
