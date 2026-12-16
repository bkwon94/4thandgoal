"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { AnimatePresence, motion } from "framer-motion";
import { forwardRef, useEffect, useMemo, useRef, useState } from "react";
import { CheckIcon } from "lucide-react";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";
import { BlockView } from "./answer-block";
import type { AskTarget } from "./ask-api";
import type { Turn } from "./chat-turns";
import {
  type CheckState,
  type FreeResult,
  type FreeView,
  isKept,
  newPace,
  pacedView,
  shownText,
  viewOf,
} from "./free-stream";
import { QuestionBubble, Surface, TopicChip } from "./miss-card";
import { QUICK, SLOW, SMOOTH, STAGGER, VERY_SLOW, fadeIn } from "./motion";
import { Steps } from "./steps";
import { TextBlock, textWords } from "./text-block";

export const HOLD_MS = 2 * SLOW * 1000;

export const SETTLE_MS = 2 * SLOW * 1000;

export function useAnswerStream<V extends FreeView>({
  target,
  passphrase,
  path,
  body,
  text,
  read,
  settle,
  onError,
}: {
  target: AskTarget;
  passphrase: string;
  path: string;
  body: object;
  text: string;
  read: (message: UIMessage | undefined) => V;
  settle: (view: V) => boolean;
  onError: () => void;
}): { view: V; busy: boolean; kept: boolean } {
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: `${target.url}/clients/${encodeURIComponent(target.client)}/${path}`,
        headers: { "X-League-Passphrase": passphrase },
        body: { ...body, season: target.season },
      }),
    [target, passphrase, path, body],
  );
  const { messages, sendMessage, status, error } = useChat({ transport });
  const sent = useRef(false);
  const ended = useRef(false);
  const [sendEnded, setSendEnded] = useState(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    let live = true;
    void sendMessage({ text }).then(() => live && setSendEnded(true));
    return () => {
      // WARNING: React strict mode unmount stops useChat and drops the unsent message, so the cleanup clears sent and the remount sends again.
      live = false;
      sent.current = false;
    };
  }, [sendMessage, text]);
  const message = messages.findLast((candidate) => candidate.role === "assistant");
  const raw = read(message);
  const kept = isKept(message);
  const pace = useRef(newPace());
  const checkedAt = useRef<number | null>(null);
  const [, wakeUp] = useState(0);
  const now = performance.now();
  const { view, wake } = kept
    ? { view: raw, wake: null }
    : pacedView(raw, pace.current, now, HOLD_MS);
  if (view.check === "checked") checkedAt.current ??= now;
  const settleAt = wake ?? (view.check === "checked" ? checkedAt.current! + SETTLE_MS : null);
  useEffect(() => {
    if (ended.current || settleAt === null || settleAt <= now) return;
    const timer = setTimeout(() => wakeUp((count) => count + 1), settleAt - now);
    return () => clearTimeout(timer);
  });
  useEffect(() => {
    if (ended.current) return;
    if (error || status === "error") {
      ended.current = true;
      onError();
    } else if (status !== "ready" || (settleAt !== null && settleAt > now)) {
    } else if (sent.current && settle(view)) {
      ended.current = true;
    } else if (
      (messages.length > 1 && raw.check !== "checked") ||
      (sendEnded && message === undefined)
    ) {
      ended.current = true;
      onError();
    }
  });
  return { view, busy: status !== "ready", kept };
}

export const FIXING_LINE = "Fixing a number…";

function StreamText({ text, live }: { text: string; live: boolean }) {
  const count = textWords(text);
  const delays = useRef<number[]>([]);
  const sweepEnd = useRef(0);
  const fresh = count - delays.current.length;
  if (live && fresh > 0) {
    const now = performance.now();
    const step = Math.min(STAGGER, VERY_SLOW / fresh) * 1000;
    let at = Math.max(now, sweepEnd.current);
    for (let index = 0; index < fresh; index++) {
      delays.current.push(at - now);
      at += step;
    }
    sweepEnd.current = at - step;
  }
  const word = (token: string, index: number) => (
    <span
      className="stream-word"
      style={{ animationDelay: `${Math.round(delays.current[index] ?? 0)}ms` }}
    >
      {token}
    </span>
  );
  return <TextBlock text={text} className="text-ink" word={live ? word : undefined} />;
}

function Shimmer({ children }: { children: string }) {
  const off = useMotionOff();
  if (off) return <span className="text-mute">{children}</span>;
  return (
    <span className="shimmer-sweep [background-image:linear-gradient(90deg,var(--color-mute)_0%,var(--color-mute)_40%,var(--color-ink)_50%,var(--color-mute)_60%,var(--color-mute)_100%)] [background-size:400%_100%] bg-clip-text text-transparent">
      {children}
    </span>
  );
}

function CheckMark({ state, live }: { state: CheckState; live: boolean }) {
  const off = useMotionOff();
  const checked = state === "checked";
  return (
    <p
      role="status"
      className="min-h-sp-5 text-meta m-0 flex items-center leading-tight font-semibold"
    >
      <AnimatePresence mode="popLayout" initial={live}>
        <motion.span
          key={checked ? "checked" : "checking"}
          className={`gap-sp-1 inline-flex items-center ${checked ? "text-ink" : "text-mute"}`}
          initial={off ? { opacity: 0 } : { opacity: 0, filter: "blur(2px)" }}
          animate={off ? { opacity: 1 } : { opacity: 1, filter: "blur(0px)" }}
          exit={off ? { opacity: 0 } : { opacity: 0, filter: "blur(2px)" }}
          transition={{ duration: 0.2, ease: "easeInOut" }}
        >
          {checked ? (
            <CheckIcon aria-hidden className="size-sp-4" strokeWidth={2.5} />
          ) : (
            <span aria-hidden className="size-sp-4 border-rule rounded-full border-2" />
          )}
          {checked ? "Checked" : "Checking"}
        </motion.span>
      </AnimatePresence>
    </p>
  );
}

export function FreeBody({
  view,
  live,
  first,
  you,
}: {
  view: FreeView;
  live: boolean;
  first?: string;
  you?: string;
}) {
  const off = useMotionOff();
  const fixing = view.second !== null;
  const waiting = live && view.check === null && !view.first && !fixing;
  return (
    <>
      <Steps steps={view.steps} live={waiting} first={first} />
      <AnimatePresence mode="wait" initial={false}>
        {fixing ? (
          <motion.div
            key="second"
            className="gap-sp-4 flex flex-col"
            {...(off ? {} : { initial: { opacity: 0 }, animate: { opacity: 1 } })}
            transition={fadeIn(QUICK)}
          >
            {view.second === "" && (
              <p className="text-body m-0 leading-tight font-semibold">
                <Shimmer>{FIXING_LINE}</Shimmer>
              </p>
            )}
            {view.second && <StreamText text={view.second} live={live} />}
            {view.second && view.answerBlock && (
              <BlockView block={view.answerBlock} live={live} you={you} />
            )}
          </motion.div>
        ) : (
          view.first && (
            <motion.div
              key="first"
              exit={off ? { opacity: 0 } : { opacity: 0, filter: "blur(2px)" }}
              transition={{ duration: QUICK, ease: SMOOTH }}
              className="gap-sp-4 flex flex-col"
            >
              <StreamText text={view.first} live={live} />
              {view.answerBlock && <BlockView block={view.answerBlock} live={live} you={you} />}
            </motion.div>
          )
        )}
      </AnimatePresence>
      {view.check && view.check !== "fixing" && view.check !== "failed" && (
        <CheckMark state={view.check} live={live} />
      )}
    </>
  );
}

type Shared = {
  question: string;
  teamName: (team: number | null) => string | undefined;
  you?: string;
  onPick: (key: string, team: number | null) => void;
};

function SuggestionChip({
  suggestion,
  teamName,
  onPick,
}: { suggestion: FreeResult["suggestion"] } & Omit<Shared, "question">) {
  if (!suggestion) return null;
  return (
    <div className="gap-sp-2 flex flex-wrap">
      <TopicChip
        topic={suggestion.topic}
        team={teamName(suggestion.team)}
        index={0}
        onPick={(key) => onPick(key, suggestion.team)}
      />
    </div>
  );
}

export const FreeAnswerCard = forwardRef<HTMLElement, Shared & { result: FreeResult }>(
  function FreeAnswerCard({ question, result, teamName, you, onPick }, ref) {
    const view: FreeView = {
      steps: result.steps.map((line) => ({ line, done: true })),
      first: result.text,
      second: null,
      answerBlock: result.block ?? null,
      check: "checked",
      suggestion: result.suggestion,
      closest: null,
    };
    return (
      <AnimatePresence initial={false}>
        <article
          key="kept"
          ref={ref}
          aria-label={question}
          className="scroll-mt-door-under-head gap-sp-3 flex flex-col"
        >
          <QuestionBubble question={question} />
          <Surface>
            <FreeBody view={view} live={false} you={you} />
            <SuggestionChip suggestion={result.suggestion} teamName={teamName} onPick={onPick} />
          </Surface>
        </article>
      </AnimatePresence>
    );
  },
);

export const FreeAnswerLive = forwardRef<
  HTMLElement,
  Shared & {
    target: AskTarget;
    passphrase: string;
    body: { roster_id: number; week: number; turns?: Turn[] };
    onDone: (result: FreeResult) => void;
    onMiss: (closest: string[]) => void;
    onError: () => void;
  }
>(function FreeAnswerLive(
  { question, target, passphrase, body, teamName, you, onPick, onDone, onMiss, onError },
  ref,
) {
  const fields = useMemo(() => ({ question, ...body }), [question, body]);
  const { view, busy, kept } = useAnswerStream({
    target,
    passphrase,
    path: "ask/free",
    body: fields,
    text: question,
    read: viewOf,
    settle: (ended) => {
      if (ended.check === "checked") {
        onDone({
          steps: ended.steps.map((step) => step.line),
          text: shownText(ended),
          suggestion: ended.suggestion,
          block: ended.answerBlock,
        });
        return true;
      }
      if (ended.closest) {
        onMiss(ended.closest);
        return true;
      }
      return false;
    },
    onError,
  });
  return (
    <article
      ref={ref}
      aria-label={question}
      aria-busy={busy}
      className="scroll-mt-door-under-head gap-sp-3 flex flex-col"
    >
      <QuestionBubble question={question} />
      <Surface>
        <FreeBody view={view} live={!kept} you={you} />
        {view.check === "checked" && (
          <SuggestionChip suggestion={view.suggestion} teamName={teamName} onPick={onPick} />
        )}
      </Surface>
    </article>
  );
});
