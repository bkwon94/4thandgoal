"use client";

import { Button } from "@cpc/design/ui/button";
import { AnimatePresence, motion } from "framer-motion";
import { forwardRef } from "react";
import { RotateCwIcon } from "lucide-react";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";
import { BlockView } from "./answer-block";
import { AnswerBody } from "./answer-card";
import type { AskTarget } from "./ask-api";
import type { Turn } from "./chat-turns";
import { FreeBody, useAnswerStream } from "./free-answer";
import { shownText } from "./free-stream";
import { QuestionBubble, Surface } from "./miss-card";
import { riseIn } from "./motion";
import { Steps, useIntentDelay } from "./steps";
import {
  type PersonalBlock,
  type PersonalCap,
  type PersonalResult,
  type PersonalTopic,
  type PersonalView,
  personalViewOf,
  shownBlock,
} from "./personal-stream";

export const WRITING_LINE = "Writing";

type Shared = {
  name: string;
  href: string | null;
  avatars: Record<number, string | null>;
  morph?: string;
};

function PersonalBody({
  block,
  view,
  live,
  href,
  avatars,
}: {
  block: PersonalBlock;
  view: PersonalView;
  live: boolean;
  href: string | null;
  avatars: Shared["avatars"];
}) {
  const checked = view.check === "checked";
  const { stats, rows, asOf, answerBlock } = shownBlock(block);
  return (
    <AnswerBody
      answer={{ stats, rows, text: [], href: checked ? href : null }}
      avatars={avatars}
      asOf={asOf}
    >
      {answerBlock && <BlockView block={answerBlock} live={live} />}
      <div className="gap-sp-3 flex flex-col">
        <FreeBody view={view} live={live} first={WRITING_LINE} />
      </div>
    </AnswerBody>
  );
}

export const REFRESH_LABEL = "Refresh";

export function StaleLine({ line, onRefresh }: { line: string; onRefresh: () => void }) {
  const off = useMotionOff();
  return (
    <motion.div
      className="gap-x-sp-2 gap-y-sp-1 px-sp-1 flex flex-wrap items-center"
      {...riseIn(off)}
    >
      <p role="status" className="text-meta text-ink m-0 leading-tight font-semibold">
        {line}
      </p>
      <Button
        variant="plain"
        type="button"
        onClick={onRefresh}
        className="press min-h-touch gap-sp-1 rounded-pill border-door-hair bg-card px-sp-3 text-meta text-ink hover-fine:bg-raised flex items-center border leading-tight font-semibold"
      >
        <RotateCwIcon aria-hidden className="size-sp-4" strokeWidth={2.25} />
        {REFRESH_LABEL}
      </Button>
    </motion.div>
  );
}

export const PersonalAnswerCard = forwardRef<
  HTMLElement,
  Shared & { result: PersonalResult; stale?: { line: string; onRefresh: () => void } | null }
>(function PersonalAnswerCard({ name, href, avatars, result, stale = null }, ref) {
  const view: PersonalView = {
    steps: [],
    first: result.text,
    answerBlock: null,
    second: null,
    check: stale ? null : "checked",
    suggestion: null,
    closest: null,
    block: result.block,
    key: result.key,
    cap: null,
  };
  return (
    <AnimatePresence initial={false}>
      <article
        key="kept"
        ref={ref}
        aria-label={name}
        data-stale={stale ? "" : undefined}
        className="scroll-mt-door-under-head gap-sp-3 flex flex-col"
      >
        <QuestionBubble question={name} />
        {stale && <StaleLine line={stale.line} onRefresh={stale.onRefresh} />}
        <div
          className={`flex flex-col transition-opacity duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${stale ? "opacity-60" : "opacity-100"}`}
        >
          <PersonalBody
            block={result.block}
            view={view}
            live={false}
            href={href}
            avatars={avatars}
          />
        </div>
      </article>
    </AnimatePresence>
  );
});

export const PersonalAnswerLive = forwardRef<
  HTMLElement,
  Shared & {
    target: AskTarget;
    passphrase: string;
    body: {
      topic: PersonalTopic;
      roster_id: number;
      team: number | null;
      turns?: Turn[];
      question?: string;
    };
    onDone: (result: PersonalResult) => void;
    onMiss: (closest: string[], block: PersonalBlock | null) => void;
    onCap: (cap: PersonalCap) => void;
    onError: () => void;
  }
>(function PersonalAnswerLive(
  { name, href, avatars, morph, target, passphrase, body, onDone, onMiss, onCap, onError },
  ref,
) {
  const { view, busy, kept } = useAnswerStream({
    target,
    passphrase,
    path: "personal",
    body,
    text: name,
    read: personalViewOf,
    settle: (ended) => {
      if (ended.check === "checked" && ended.block && ended.key) {
        onDone({ block: ended.block, text: shownText(ended), key: ended.key });
        return true;
      }
      if (ended.cap) {
        onCap(ended.cap);
        return true;
      }
      if (ended.closest) {
        onMiss(ended.closest, ended.block);
        return true;
      }
      return false;
    },
    onError,
  });
  const waited = useIntentDelay();
  return (
    <article
      ref={ref}
      aria-label={name}
      aria-busy={busy}
      className="scroll-mt-door-under-head gap-sp-3 flex flex-col"
    >
      <QuestionBubble question={name} morph={morph} />
      {view.block ? (
        <PersonalBody block={view.block} view={view} live={!kept} href={href} avatars={avatars} />
      ) : (
        waited && (
          <Surface>
            <Steps steps={[]} live />
          </Surface>
        )
      )}
    </article>
  );
});
