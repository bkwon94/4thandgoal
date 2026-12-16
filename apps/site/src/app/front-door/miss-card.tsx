"use client";

import { Button } from "@cpc/design/ui/button";
import { motion } from "framer-motion";
import { forwardRef, type ReactNode } from "react";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";
import { BlockView } from "./answer-block";
import { AnswerBody } from "./answer-card";
import { FAST, SLOW, STAGGER, bubbleIn, fadeIn } from "./motion";
import { type PersonalBlock, shownBlock } from "./personal-stream";
import { Steps } from "./steps";
import { TOPICS } from "./topics";

export const MISS_LEAD = "I can't answer that.";

export function QuestionBubble({ question, morph }: { question: string; morph?: string }) {
  const off = useMotionOff();
  return (
    <motion.p
      className="rounded-hero rounded-br-letter bg-ink px-sp-4 py-sp-2 text-body text-card m-0 max-w-[85%] self-end leading-tight font-semibold break-words"
      {...bubbleIn(off, morph)}
    >
      {question}
    </motion.p>
  );
}

export function Surface({ children }: { children: ReactNode }) {
  const off = useMotionOff();
  return (
    <motion.div
      className="door-sheen gap-sp-3 rounded-card border-door-hair bg-card p-sp-4 flex flex-col border"
      initial={off ? { opacity: 0 } : { opacity: 0, y: 6, filter: "blur(3px)" }}
      animate={off ? { opacity: 1 } : { opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={fadeIn(SLOW, 0.08)}
    >
      {children}
    </motion.div>
  );
}

export function TopicChip({
  topic,
  team,
  index,
  onPick,
}: {
  topic: string;
  team?: string;
  index: number;
  onPick: (key: string) => void;
}) {
  const off = useMotionOff();
  const name = TOPICS.find((candidate) => candidate.key === topic)?.name ?? topic;
  return (
    <Button
      variant="plain"
      onClick={() => onPick(topic)}
      render={
        <motion.button
          initial={off ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
          animate={off ? { opacity: 1 } : { opacity: 1, scale: 1 }}
          transition={fadeIn(FAST, 0.2 + index * STAGGER)}
        />
      }
      className="press min-h-touch rounded-pill border-rule bg-page px-sp-4 text-body text-ink hover-fine:bg-raised flex items-center border leading-tight font-semibold transition-[background-color,transform] duration-150"
    >
      {name}
      {team && <span className="ml-sp-2 text-mute font-normal">{team}</span>}
    </Button>
  );
}

function ClosestTopics({ closest, onPick }: { closest: string[]; onPick: (key: string) => void }) {
  return (
    <div className="gap-sp-2 flex flex-col">
      <span className="text-meta tracking-caps text-mute font-mono leading-tight uppercase">
        Closest Topics
      </span>
      <div role="group" aria-label="Closest Topics" className="gap-sp-2 flex flex-wrap">
        {closest.map((topic, index) => (
          <TopicChip key={topic} topic={topic} index={index} onPick={onPick} />
        ))}
      </div>
    </div>
  );
}

export const MissCard = forwardRef<
  HTMLElement,
  {
    question: string;
    closest: string[];
    onPick: (key: string) => void;
    block?: PersonalBlock;
    avatars?: Record<number, string | null>;
  }
>(function MissCard({ question, closest, onPick, block, avatars = {} }, ref) {
  const shown = block ? shownBlock(block) : null;
  const miss = (
    <>
      <p className="text-body text-ink m-0 leading-tight font-semibold">{MISS_LEAD}</p>
      <ClosestTopics closest={closest} onPick={onPick} />
    </>
  );
  return (
    <article
      ref={ref}
      aria-label={question}
      className="scroll-mt-door-under-head gap-sp-3 flex flex-col"
    >
      <QuestionBubble question={question} />
      {shown ? (
        <AnswerBody
          answer={{ stats: shown.stats, rows: shown.rows, text: [], href: null }}
          avatars={avatars}
        >
          {shown.answerBlock && <BlockView block={shown.answerBlock} live={false} />}
          <div className="gap-sp-3 flex flex-col">{miss}</div>
        </AnswerBody>
      ) : (
        <Surface>{miss}</Surface>
      )}
    </article>
  );
});

export const CapCard = forwardRef<
  HTMLElement,
  { question: string; line: string; closest: string[]; onPick: (key: string) => void }
>(function CapCard({ question, line, closest, onPick }, ref) {
  const cut = line.indexOf(". ");
  const lead = cut < 0 ? line : line.slice(0, cut + 1);
  const detail = cut < 0 ? "" : line.slice(cut + 2);
  return (
    <article
      ref={ref}
      aria-label={question}
      className="scroll-mt-door-under-head gap-sp-3 flex flex-col"
    >
      <QuestionBubble question={question} />
      <Surface>
        <p className="gap-sp-1 text-body m-0 flex flex-col">
          <span className="text-ink leading-tight font-semibold">{lead}</span>
          {detail && <span className="leading-body text-ink-2"> {detail}</span>}
        </p>
        {closest.length > 0 && <ClosestTopics closest={closest} onPick={onPick} />}
      </Surface>
    </article>
  );
});

export const NoteCard = forwardRef<
  HTMLElement,
  {
    question: string;
    line: string;
    action?: { label: string; onClick: () => void };
    topic?: string;
    team?: string;
    onPick?: (key: string) => void;
  }
>(function NoteCard({ question, line, action, topic, team, onPick }, ref) {
  return (
    <article
      ref={ref}
      aria-label={question}
      className="scroll-mt-door-under-head gap-sp-3 flex flex-col"
    >
      <QuestionBubble question={question} />
      <Surface>
        <p className="text-body leading-body text-ink-2 m-0">{line}</p>
        {(action || (topic && onPick)) && (
          <div className="gap-sp-2 flex flex-wrap">
            {topic && onPick && <TopicChip topic={topic} team={team} index={0} onPick={onPick} />}
            {action && (
              <Button
                variant="plain"
                type="button"
                onClick={action.onClick}
                className="press min-h-touch rounded-pill bg-ink px-sp-4 text-body text-card flex items-center leading-tight font-semibold"
              >
                {action.label}
              </Button>
            )}
          </div>
        )}
      </Surface>
    </article>
  );
});

export const PendingCard = forwardRef<HTMLElement, { question: string }>(function PendingCard(
  { question },
  ref,
) {
  return (
    <article
      ref={ref}
      aria-label={question}
      aria-busy="true"
      className="scroll-mt-door-under-head gap-sp-3 flex flex-col"
    >
      <QuestionBubble question={question} />
      <Surface>
        <Steps steps={[]} live />
      </Surface>
    </article>
  );
});
