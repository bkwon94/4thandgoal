"use client";

import { motion } from "framer-motion";
import { type ReactNode, forwardRef } from "react";
import { ArrowRightIcon } from "lucide-react";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";
import { Avatar } from "@cpc/league/avatar";
import type { DoorAnswer } from "@/lib/data/front-door-data";
import type { TopicRow } from "@/lib/data/topics-schema";
import { type LiveSource, readTimeLine, useLiveMatchup } from "./live-matchup";
import { FAST, SLOW, VERY_SLOW, bubbleIn, fadeIn, riseIn } from "./motion";
import { type AnswerBlock, BlockView } from "./answer-block";
import { TextBlock } from "./text-block";

export const AnswerCard = forwardRef<
  HTMLElement,
  {
    name: string;
    answer: DoorAnswer;
    team: number;
    avatars: Record<number, string | null>;
    morph?: string;
    live?: LiveSource;
  }
>(function AnswerCard({ name, answer, team, avatars, morph, live }, ref) {
  const off = useMotionOff();
  const card = useLiveMatchup(live, answer.topic, team);
  const shared = bubbleIn(off, morph);
  return (
    <article
      ref={ref}
      aria-label={name}
      className="scroll-mt-door-under-head gap-sp-3 flex flex-col"
    >
      <motion.p
        className="rounded-hero rounded-br-letter bg-ink px-sp-4 py-sp-2 text-body text-card m-0 max-w-[85%] self-end leading-tight font-semibold"
        {...shared}
      >
        {name}
      </motion.p>
      <AnswerBody
        answer={card ? { ...answer, block: card } : answer}
        avatars={avatars}
        asOf={card?.read_at ? readTimeLine(card.read_at) : undefined}
        swap={card?.read_at}
      />
    </article>
  );
});

export function AnswerBody({
  answer,
  avatars,
  asOf,
  swap,
  children,
}: {
  answer: Pick<DoorAnswer, "stats" | "rows" | "text" | "href"> & { block?: AnswerBlock | null };
  avatars: Record<number, string | null>;
  asOf?: string;
  swap?: string;
  children?: ReactNode;
}) {
  const off = useMotionOff();
  const block = answer.block ?? null;
  const stats = block ? [] : answer.stats;
  const rows = block ? [] : answer.rows;
  return (
    <motion.div
      className="door-sheen gap-sp-4 rounded-card border-door-hair bg-card p-sp-4 flex flex-col border"
      initial={off ? { opacity: 0 } : { opacity: 0, scale: 0.98, filter: "blur(6px)" }}
      animate={off ? { opacity: 1 } : { opacity: 1, scale: 1, filter: "blur(0px)" }}
      transition={fadeIn(SLOW, 0.08)}
    >
      {block && (
        <motion.div
          key={swap ?? "first"}
          initial={
            swap === undefined
              ? false
              : off
                ? { opacity: 0.4 }
                : { opacity: 0.4, filter: "blur(2px)" }
          }
          animate={off ? { opacity: 1 } : { opacity: 1, filter: "blur(0px)" }}
          transition={fadeIn(FAST)}
        >
          <BlockView block={block} live={swap === undefined} />
        </motion.div>
      )}
      {stats.length > 0 && (
        <dl className="gap-x-sp-6 gap-y-sp-3 m-0 flex flex-wrap">
          {stats.map((stat) => (
            <div key={stat.label} className="gap-sp-1 flex min-w-0 flex-col">
              <dt className="text-meta tracking-caps text-mute font-mono leading-tight uppercase">
                {stat.label}
              </dt>
              <dd className="text-stat m-0 leading-tight font-bold whitespace-nowrap tabular-nums">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {asOf && <p className="text-meta text-mute m-0 font-mono leading-tight">{asOf}</p>}
      {rows.length > 0 && (
        <ul className="border-rule m-0 flex list-none flex-col border-t p-0">
          {rows.map((row, index) => (
            <AnswerRow
              key={`${row.label}-${index}`}
              row={row}
              avatar={row.roster_id === null ? undefined : avatars[row.roster_id]}
            />
          ))}
        </ul>
      )}
      {answer.text.length > 0 && (
        <motion.div {...riseIn(off, { delay: 0.2, text: true })}>
          <TextBlock text={answer.text.join("\n\n")} className="text-ink-2" />
        </motion.div>
      )}
      {children}
      {answer.href !== null && (
        <motion.a
          href={answer.href}
          className="press group -mx-sp-2 min-h-touch gap-sp-2 rounded-pill px-sp-2 text-body text-accent-ink flex items-center self-start leading-tight font-semibold no-underline"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={fadeIn(VERY_SLOW, 0.3)}
        >
          <span>Read the full report</span>
          <ArrowRightIcon
            aria-hidden
            className="size-sp-4 group-hover:translate-x-sp-0 transition-transform duration-150 ease-out motion-reduce:transition-none"
            strokeWidth={2.25}
          />
        </motion.a>
      )}
    </motion.div>
  );
}

function AnswerRow({ row, avatar }: { row: TopicRow; avatar: string | null | undefined }) {
  return (
    <li
      className={`gap-x-sp-3 border-rule py-sp-2 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center border-b last:border-b-0 ${row.you ? "" : "text-ink-2"}`}
    >
      {avatar === undefined ? (
        <span
          aria-hidden
          className={`h-sp-5 w-sp-1 rounded-pill ${row.you ? "bg-accent" : "bg-rule"}`}
        />
      ) : avatar ? (
        <Avatar
          src={avatar}
          size={24}
          className={`bg-raised flex-none rounded-full object-cover ${row.you ? "ring-accent ring-2" : ""}`}
        />
      ) : (
        <span aria-hidden className="size-sp-6 bg-raised flex-none rounded-full" />
      )}
      <span className="flex min-w-0 flex-col">
        <span
          className={`text-row truncate leading-tight ${row.you ? "text-ink font-bold" : "font-semibold"}`}
        >
          {row.label}
        </span>
        {row.note && (
          <span className="text-meta text-mute truncate font-mono leading-tight">{row.note}</span>
        )}
      </span>
      <span
        className={`text-row font-mono leading-tight tabular-nums ${row.you ? "text-ink font-bold" : ""}`}
      >
        {row.value}
      </span>
    </li>
  );
}
