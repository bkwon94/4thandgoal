"use client";

import { Button } from "@cpc/design/ui/button";
import { AnimatePresence, frame, motion } from "framer-motion";
import { type CSSProperties, Fragment, useEffect, useMemo, useRef, useState } from "react";
import { ChevronsUpDownIcon } from "lucide-react";
import { clearPassphrase, getPassphrase, setPassphrase } from "@cpc/analyzer/lib/passphrase";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";
import { Avatar } from "@cpc/league/avatar";
import { useKeyboardRaised } from "@cpc/design/shell/keyboard";
import type { DoorAnswer, DoorTeam } from "@/lib/data/front-door-data";
import { analyzeHref } from "@/lib/routes";
import { type AskTarget, AskError, askPagesOf, askRoute } from "./ask-api";
import { AskBox } from "./ask-box";
import { Dock } from "./dock";
import { turnsBefore } from "./chat-turns";
import {
  RETRY_LINE,
  TRADE_LINES,
  TRADE_TOPICS,
  TRADE_TOPIC_OF,
  type ThreadItem,
  ideasRequestOf,
  itemOfError,
  itemOfRoute,
  tradePartner,
  tradeRequestOf,
} from "./ask-thread";
import { FreeAnswerCard, FreeAnswerLive } from "./free-answer";
import { CapCard, MissCard, NoteCard, PendingCard } from "./miss-card";
import { keepFocus, closeKeyboard } from "./keyboard-tap";
import { FAST, GLIDE, fadeIn, riseIn } from "./motion";
import { PersonalAnswerCard, PersonalAnswerLive } from "./personal-answer";
import type { SitePage } from "@/app/site-pages";
import { SiteAnswer } from "./site-answer";
import { PERSONAL_LINES, isPersonal } from "./personal-stream";
import type { StoreSeasons } from "@cpc/league/stored-season";
import { getOpened, markOpened } from "./opened-store";
import { Suggestions } from "./suggestions";
import { PassphraseSheet } from "./passphrase-sheet";
import { TeamSheet } from "./team-sheet";
import { Tour } from "./tour";
import { type Entry, Thread, personalName } from "./thread";
import { clearThread, getThread, saveThread } from "./thread-store";
import {
  type KeyItem,
  type ServedSuggestions,
  checkCurrent,
  fetchSuggestions,
  shownFacts,
  staleLine,
} from "./suggestions-api";
import { dayOrder, pickSuggestions, topicName } from "./topics";
import { TradeCard } from "./trade-answer";
import {
  type TradeRead,
  type TradeRequest,
  type TradeSteps,
  addStep,
  endSteps,
  noSteps,
  streamTrade,
} from "./trade-api";
import { getYourTeam, setYourTeam } from "./your-team-store";

const EXAMPLES = ["who has the best roster", "week 1 results"];

function greeting(hour: number): string {
  return hour < 5
    ? "Late night"
    : hour < 12
      ? "Good morning"
      : hour < 18
        ? "Good afternoon"
        : "Good evening";
}

export function FrontDoor({
  siteName,
  week,
  teams,
  answers,
  personalHrefs = {},
  pages = [],
  askTarget,
  seasons,
  tradesClosed = false,
}: {
  siteName: string;
  week: number;
  teams: DoorTeam[];
  answers: Record<number, DoorAnswer[]>;
  personalHrefs?: Record<number, Record<string, string | null>>;
  pages?: SitePage[];
  askTarget: AskTarget;
  seasons: StoreSeasons;
  tradesClosed?: boolean;
}) {
  const off = useMotionOff();
  const [day, setDay] = useState<number | null>(null);
  const [opened, setOpened] = useState<Record<string, string>>({});
  const [thread, setThread] = useState<Entry[]>([]);
  const live = useMemo(() => ({ target: askTarget, passphrase: getPassphrase }), [askTarget]);
  const nextId = useRef(0);
  const [moreOpen, setMoreOpen] = useState(false);
  const newest = useRef<HTMLElement>(null);
  const [teamId, setTeamId] = useState<number | null | undefined>(undefined);
  const [picking, setPicking] = useState(false);
  const [passStep, setPassStep] = useState<{ wrong: boolean; waiting: number | null } | null>(null);
  const afterPassphrase = useRef<(() => void) | null>(null);
  const [passphraseCount, setPassphraseCount] = useState(0);
  const [hour, setHour] = useState<number | null>(null);
  const [served, setServed] = useState<{ team: number; suggestions: ServedSuggestions } | null>(
    null,
  );
  const [stale, setStale] = useState<Record<string, string | null>>({});
  const openedNow = useRef(opened);
  openedNow.current = opened;
  const load = (id: number): Entry[] =>
    getThread(id, week, seasons).map((item) => ({ ...item, id: nextId.current++ }));

  useEffect(() => {
    const stored = getYourTeam();
    const known = teams.some((team) => team.id === stored) ? stored : null;
    setTeamId(known);
    if (known !== null) {
      setOpened(getOpened(known, week, seasons));
      setThread(load(known));
    }
    const now = new Date();
    setHour(now.getHours());
    setDay(now.getDay());
  }, [teams, week, seasons]);

  useEffect(() => {
    if (teamId != null) saveThread(teamId, week, seasons, thread);
  }, [thread, teamId, week, seasons]);

  useEffect(() => {
    const passphrase = getPassphrase();
    if (teamId == null || day === null || !passphrase) return;
    let live = true;
    fetchSuggestions(askTarget, passphrase, {
      roster_id: teamId,
      order: dayOrder(day, tradesClosed),
      opened: openedNow.current,
    })
      .then((suggestions) => live && setServed({ team: teamId, suggestions }))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [teamId, day, askTarget, passphraseCount, tradesClosed]);

  const kept: KeyItem[] = thread.flatMap((entry): KeyItem[] => {
    if (teamId == null) return [];
    if (entry.kind === "personal" && entry.result)
      return [
        {
          topic: entry.key,
          roster_id: teamId,
          team: entry.team === teamId ? null : entry.team,
          key: entry.result.key,
        },
      ];
    if (entry.kind === "trade" && entry.answer && entry.read)
      return [
        {
          topic: TRADE_TOPIC_OF[entry.mode] as KeyItem["topic"],
          roster_id: teamId,
          team: tradePartner(entry.answer),
          key: entry.read.key,
        },
      ];
    return [];
  });
  const keptNow = useRef(kept);
  keptNow.current = kept;
  const keptSignature = kept.map((item) => item.key).join("|");
  useEffect(() => {
    const passphrase = getPassphrase();
    if (teamId == null || !passphrase || keptSignature === "") return;
    let live = true;
    checkCurrent(askTarget, passphrase, keptNow.current)
      .then((states) => {
        if (!live) return;
        setStale(
          Object.fromEntries(
            states.filter((state) => !state.current).map((state) => [state.key, state.kept_at]),
          ),
        );
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [teamId, keptSignature, askTarget]);

  const dock = useRef<HTMLDivElement>(null);
  const [dockHeight, setDockHeight] = useState(0);
  const section = useRef<HTMLElement>(null);
  // WARNING: iOS Safari keeps the layout viewport full height under the keyboard, so an empty Thread pins its dock above the keyboard.
  const raised = useKeyboardRaised();
  useEffect(() => {
    const element = dock.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setDockHeight(element.offsetHeight));
    observer.observe(element);
    return () => observer.disconnect();
  }, [teamId, off, thread.length === 0]);

  const scrollDue = useRef(false);
  useEffect(() => {
    scrollDue.current = thread.length > 0;
  }, [thread, off]);
  useEffect(() => {
    if (!scrollDue.current) return;
    const height = dock.current?.offsetHeight ?? dockHeight;
    if (height !== dockHeight) return setDockHeight(height);
    scrollDue.current = false;
    // WARNING: Framer Motion calls window.scrollTo after it measures, which stops an earlier smooth scroll in WebKit, so scroll in frame.postRender.
    const turn = newest.current;
    frame.postRender(() => {
      if (dock.current)
        section.current?.style.setProperty("--door-dock", `${dock.current.offsetHeight}px`);
      turn?.scrollIntoView?.({ behavior: off ? "auto" : "smooth", block: "start" });
    });
  }, [thread, off, dockHeight]);

  const team = teams.find((candidate) => candidate.id === teamId) ?? null;
  const sheetOpen = teamId === null || picking;
  const mine = team ? (answers[team.id] ?? []) : [];
  const servedNow = served && team && served.team === team.id ? served.suggestions : null;
  const facts = {
    ...Object.fromEntries(mine.map((answer) => [answer.topic, answer.fact])),
    ...servedNow?.facts,
  };
  const picks =
    day === null ? [] : pickSuggestions(day, facts, opened, servedNow?.urgent ?? [], tradesClosed);
  const avatars = Object.fromEntries(teams.map((candidate) => [candidate.id, candidate.avatar]));
  const empty = thread.length === 0;
  const pinned = raised && empty;
  const last = thread.at(-1)?.kind;
  const missed = last === "miss" || last === "cap";
  const put = (id: number, item: ThreadItem, append = false) =>
    setThread((entries) => {
      const at = entries.findIndex((entry) => entry.id === id);
      if (at < 0) return append ? [...entries, { ...item, id }] : entries;
      return entries.map((entry, index) => (index === at ? { ...item, id } : entry));
    });
  const runTrade = async (
    id: number,
    question: string,
    request: TradeRequest,
    passphrase: string,
    closest: string[],
    append = false,
  ) => {
    let steps: TradeSteps = noSteps;
    let read: TradeRead | undefined;
    const show = (answer: Extract<ThreadItem, { kind: "trade" }>["answer"], first = false) =>
      put(
        id,
        {
          kind: "trade",
          mode: request.mode,
          question,
          steps: answer ? endSteps(steps) : steps.lines,
          answer,
          ...(read ? { read } : {}),
        },
        first && append,
      );
    show(null, true);
    try {
      await streamTrade(askTarget, passphrase, request, {
        onStep: (line, live) => {
          steps = addStep(steps, line, live);
          show(null);
        },
        onKey: (key) => {
          read = key;
        },
        onAnswer: (answer) => show(answer),
        onCap: (line) => put(id, { kind: "cap", question, line, closest }),
      });
    } catch (error) {
      if (error instanceof AskError && error.status === 401) {
        put(id, { kind: "pending", question });
        return askPassphrase(
          true,
          id,
          (fresh) => void runTrade(id, question, request, fresh, closest),
        );
      }
      put(id, itemOfError(error, question));
    }
  };
  const askPassphrase = (
    wrong: boolean,
    waiting: number | null,
    then: (passphrase: string) => void,
  ) => {
    if (wrong) clearPassphrase();
    afterPassphrase.current = () => then(getPassphrase() ?? "");
    setPassStep({ wrong, waiting });
  };
  const askFirst = (then: () => void) => {
    if (getPassphrase()) return false;
    setMoreOpen(false);
    askPassphrase(false, null, then);
    return true;
  };
  const open = (key: string, of: number | null = null) => {
    if (!team) return;
    if (!getPassphrase()) {
      setMoreOpen(false);
      return askPassphrase(false, null, () => open(key, of));
    }
    const owner = of ?? team.id;
    const mode = TRADE_TOPICS[key];
    if (mode) {
      setMoreOpen(false);
      const name = topicName(key);
      const partner = owner === team.id ? null : owner;
      if (mode === "check") {
        put(
          nextId.current++,
          {
            kind: "trade",
            mode,
            question: name,
            steps: [],
            answer: { kind: "form", form: { asker: team.id, partner, gives: [], gets: [] } },
          },
          true,
        );
        return;
      }
      const passphrase = getPassphrase() ?? "";
      if (owner === team.id && facts[key])
        setOpened(markOpened(team.id, week, seasons, key, facts[key]));
      const closest = picks.filter((pick) => !TRADE_TOPICS[pick]);
      void runTrade(
        nextId.current++,
        name,
        mode === "sell" ? { mode, roster_id: team.id } : { mode, roster_id: team.id, partner },
        passphrase,
        closest,
        true,
      );
      return;
    }
    if (isPersonal(key)) {
      setMoreOpen(false);
      if (owner === team.id && facts[key])
        setOpened(markOpened(team.id, week, seasons, key, facts[key]));
      put(
        nextId.current++,
        { kind: "personal", key, team: owner, question: null, result: null },
        true,
      );
      return;
    }
    const answer = (answers[owner] ?? []).find((candidate) => candidate.topic === key);
    setMoreOpen(false);
    if (!answer) {
      const name = topicName(key);
      put(
        nextId.current++,
        {
          kind: "note",
          question: name,
          line: `${name} opens here soon.`,
          topic: null,
          team: null,
          retry: false,
        },
        true,
      );
      return;
    }
    if (owner === team.id) setOpened(markOpened(team.id, week, seasons, key, answer.fact));
    put(nextId.current++, { kind: "topic", key, team: owner, question: null }, true);
  };
  const turnsOf = (id: number) =>
    turnsBefore(thread, id, answers, (other) =>
      team && other !== team.id
        ? teams.find((candidate) => candidate.id === other)?.name
        : undefined,
    );
  const send = async (id: number, question: string, append = false) => {
    if (!team) return;
    const passphrase = getPassphrase();
    put(id, { kind: "pending", question }, append);
    if (!passphrase) return askPassphrase(false, id, () => void send(id, question));
    try {
      const turns = turnsOf(id);
      const route = await askRoute(askTarget, passphrase, {
        question,
        roster_id: team.id,
        week,
        turns,
        pages: askPagesOf(pages),
      });
      const mode = route.route === "topic" && route.topic ? TRADE_TOPICS[route.topic] : undefined;
      if (mode === "check")
        return void (await runTrade(
          id,
          question,
          { mode, question, roster_id: team.id },
          passphrase,
          route.closest,
        ));
      if (mode === "sell")
        return void (await runTrade(
          id,
          question,
          { mode, roster_id: team.id },
          passphrase,
          route.closest,
        ));
      if (mode === "ideas")
        return void (await runTrade(
          id,
          question,
          ideasRequestOf(route, question, team.id, turns),
          passphrase,
          route.closest,
        ));
      put(id, itemOfRoute(route, question, team.id, answers, tradesClosed));
    } catch (error) {
      if (error instanceof AskError && error.status === 401)
        return askPassphrase(true, id, () => void send(id, question));
      put(id, itemOfError(error, question));
    }
  };
  const ask = (question: string) => {
    setMoreOpen(false);
    void send(nextId.current++, question, true);
  };
  const pick = (id: number) => {
    setYourTeam(id);
    setTeamId(id);
    setOpened(getOpened(id, week, seasons));
    setThread(load(id));
    setMoreOpen(false);
    setPicking(false);
  };
  const clear = () => {
    if (!team) return;
    clearThread(team.id, week, seasons);
    setThread([]);
    setMoreOpen(false);
  };
  const changeTeam = team && (
    <Button
      variant="plain"
      type="button"
      onClick={() => setPicking(true)}
      aria-label={`Your team: ${team.name}. Change the team`}
      className="press -ml-sp-2 min-h-touch gap-sp-2 rounded-pill px-sp-2 text-meta text-mute hover-fine:text-ink flex min-w-0 items-center leading-tight"
    >
      {team.avatar ? (
        <Avatar
          src={team.avatar}
          size={20}
          className="bg-raised flex-none rounded-full object-cover"
        />
      ) : (
        <span aria-hidden className="size-sp-5 bg-raised flex-none rounded-full" />
      )}
      <span className="truncate">{empty ? "Not your team? Change it" : team.name}</span>
      {!empty && (
        <ChevronsUpDownIcon aria-hidden className="size-sp-4 flex-none" strokeWidth={2.25} />
      )}
    </Button>
  );

  return (
    <>
      <section
        ref={section}
        aria-label="Thread"
        style={{ "--door-dock": `${dockHeight}px` } as CSSProperties}
        className={`min-h-door-fill max-w-door desktop:min-h-door-fill-desktop px-gutter mx-auto flex w-full flex-col ${empty ? "pt-sp-6 pb-door-lift justify-center" : "pt-sp-2 justify-end"}`}
      >
        {team && (
          <div key={team.id} className={`gap-sp-5 flex flex-col ${empty ? "" : "min-h-0 flex-1"}`}>
            {empty ? (
              <motion.div className="gap-sp-2 flex flex-col" {...riseIn(off, { text: true })}>
                <span className="text-meta tracking-caps text-mute font-mono leading-tight uppercase">
                  {hour !== null ? `${greeting(hour)} · ` : ""}Week {week}
                </span>
                <h1 className="text-score tablet:text-headline m-0 leading-tight font-bold tracking-tight">
                  <span className="text-mute">Ask about</span>{" "}
                  <span className="text-door-name">{team.name}</span>
                </h1>
                <p className="text-lead text-mute m-0 leading-tight">or any team in the league.</p>
                <p className="gap-x-sp-1 text-body text-mute m-0 flex flex-wrap items-center leading-tight">
                  <span>Try</span>
                  {EXAMPLES.map((example, index) => (
                    <Fragment key={example}>
                      {index > 0 && <span>or</span>}
                      <Button
                        variant="plain"
                        type="button"
                        onMouseDown={keepFocus}
                        onClick={() => {
                          ask(example);
                          closeKeyboard();
                        }}
                        className="press min-h-touch text-ink decoration-door-hair hover-fine:decoration-ink inline-flex items-center underline decoration-1 underline-offset-4 transition-[text-decoration-color,transform] duration-150"
                      >
                        <span aria-hidden>&ldquo;</span>
                        {example}
                        <span aria-hidden>&rdquo;</span>
                      </Button>
                    </Fragment>
                  ))}
                </p>
              </motion.div>
            ) : (
              <div className="flex flex-1 flex-col">
                <h1 className="sr-only">Ask about {team.name}</h1>
                <header
                  aria-label="Thread header"
                  className="top-band-height -mx-gutter min-h-door-head gap-sp-3 bg-page px-gutter sticky z-10 flex items-center justify-between"
                >
                  {changeTeam}
                  <Button
                    variant="plain"
                    type="button"
                    onClick={clear}
                    className="press -mr-sp-2 min-h-touch rounded-pill px-sp-3 text-meta text-mute hover-fine:text-ink flex flex-none items-center leading-tight font-semibold"
                  >
                    Clear
                  </Button>
                </header>
                <Thread
                  entries={thread}
                  answers={answers}
                  avatars={avatars}
                  newest={newest}
                  live={live}
                  renderOther={(entry, ref, morph) => {
                    switch (entry.kind) {
                      case "pending":
                        return <PendingCard ref={ref} question={entry.question} />;
                      case "trade": {
                        const since = entry.read ? stale[entry.read.key] : undefined;
                        const { answer } = entry;
                        const passphrase = getPassphrase();
                        const refresh =
                          since !== undefined && answer && entry.read && passphrase
                            ? {
                                line: staleLine(since ?? entry.read.at),
                                onRefresh: () =>
                                  void runTrade(
                                    entry.id,
                                    entry.question,
                                    tradeRequestOf({ ...entry, answer }, team.id),
                                    passphrase,
                                    picks.filter((pick) => !TRADE_TOPICS[pick]),
                                  ),
                              }
                            : null;
                        return (
                          <TradeCard
                            ref={ref}
                            question={entry.question}
                            steps={entry.steps}
                            answer={entry.answer}
                            analyze={analyzeHref()}
                            stale={refresh}
                            morph={morph}
                          />
                        );
                      }
                      case "miss":
                        return (
                          <MissCard
                            ref={ref}
                            question={entry.question}
                            closest={entry.closest}
                            block={entry.block}
                            avatars={avatars}
                            onPick={(key) => open(key)}
                          />
                        );
                      case "cap":
                        return (
                          <CapCard
                            ref={ref}
                            question={entry.question}
                            line={entry.line}
                            closest={entry.closest}
                            onPick={(key) => open(key)}
                          />
                        );
                      case "free": {
                        const shared = {
                          question: entry.question,
                          teamName: (id: number | null) =>
                            id !== null && id !== team.id
                              ? teams.find((other) => other.id === id)?.name
                              : undefined,
                          you: team.name,
                          onPick: (key: string, id: number | null) => open(key, id),
                        };
                        return entry.result ? (
                          <FreeAnswerCard ref={ref} result={entry.result} {...shared} />
                        ) : (
                          <FreeAnswerLive
                            ref={ref}
                            target={askTarget}
                            passphrase={getPassphrase() ?? ""}
                            body={{ roster_id: team.id, week, turns: turnsOf(entry.id) }}
                            onDone={(result) =>
                              put(entry.id, { kind: "free", question: entry.question, result })
                            }
                            onMiss={(closest) =>
                              put(entry.id, { kind: "miss", question: entry.question, closest })
                            }
                            onError={() =>
                              put(entry.id, {
                                kind: "note",
                                question: entry.question,
                                line: RETRY_LINE,
                                topic: null,
                                team: null,
                                retry: true,
                              })
                            }
                            {...shared}
                          />
                        );
                      }
                      case "personal": {
                        const other =
                          entry.team !== team.id
                            ? teams.find((candidate) => candidate.id === entry.team)?.name
                            : undefined;
                        const shared = {
                          name: personalName(entry, other),
                          href: personalHrefs[entry.team]?.[entry.key] ?? null,
                          avatars,
                          morph,
                        };
                        const since = entry.result ? stale[entry.result.key] : undefined;
                        return entry.result ? (
                          <PersonalAnswerCard
                            ref={ref}
                            result={entry.result}
                            stale={
                              since !== undefined
                                ? {
                                    line: staleLine(since),
                                    onRefresh: () => put(entry.id, { ...entry, result: null }),
                                  }
                                : null
                            }
                            {...shared}
                          />
                        ) : (
                          <PersonalAnswerLive
                            ref={ref}
                            target={askTarget}
                            passphrase={getPassphrase() ?? ""}
                            body={{
                              topic: entry.key,
                              roster_id: team.id,
                              team: entry.team === team.id ? null : entry.team,
                              ...(entry.question !== null
                                ? { turns: turnsOf(entry.id), question: entry.question }
                                : {}),
                            }}
                            onDone={(result) => put(entry.id, { ...entry, result })}
                            onMiss={(closest, block) =>
                              put(entry.id, {
                                kind: "miss",
                                question: shared.name,
                                closest,
                                ...(block ? { block } : {}),
                              })
                            }
                            onCap={(cap) =>
                              put(entry.id, {
                                kind: "cap",
                                question: shared.name,
                                line: cap.line,
                                closest: cap.closest,
                              })
                            }
                            onError={() =>
                              put(entry.id, {
                                kind: "note",
                                question: shared.name,
                                line: RETRY_LINE,
                                topic: null,
                                team: null,
                                retry: true,
                              })
                            }
                            {...shared}
                          />
                        );
                      }
                      case "site":
                        return (
                          <SiteAnswer
                            ref={ref}
                            question={entry.question}
                            page={entry.page}
                            pages={pages}
                          />
                        );
                      case "note":
                        return (
                          <NoteCard
                            ref={ref}
                            question={entry.question}
                            line={entry.line}
                            topic={entry.topic ?? undefined}
                            team={
                              entry.team !== null && entry.team !== team.id
                                ? teams.find((other) => other.id === entry.team)?.name
                                : undefined
                            }
                            onPick={(key) => open(key, entry.team)}
                            action={
                              entry.retry
                                ? {
                                    label: "Ask again",
                                    onClick: () => void send(entry.id, entry.question),
                                  }
                                : undefined
                            }
                          />
                        );
                    }
                  }}
                />
              </div>
            )}
            <AnimatePresence initial={false} mode="popLayout">
              <Dock
                key={off ? (empty ? "dock-center" : "dock-foot") : "dock"}
                ref={dock}
                layout={off ? false : "position"}
                transition={{ layout: GLIDE }}
                // oxlint-disable-next-line design/no-arbitrary-value -- the pinned ask box clears the safe-area inset plus one step, a one-off
                className={`gap-sp-3 flex flex-col ${pinned ? "bottom-door-foot max-w-door border-rule bg-page px-gutter py-sp-3 fixed inset-x-0 z-10 mx-auto w-full border-t" : empty ? "" : "bottom-door-foot -mx-gutter border-rule bg-page px-gutter pt-sp-3 desktop:bottom-0 sticky z-10 border-t pb-[calc(var(--spacing-sp-3)+var(--spacing-door-safe))]"}`}
                exit={off ? { opacity: 0, transition: fadeIn(FAST) } : undefined}
              >
                {!missed && (day === null || picks.length > 0 || moreOpen) ? (
                  <motion.div {...riseIn(off, { delay: 0.06 })}>
                    <Suggestions
                      picks={day === null ? null : picks}
                      facts={{
                        ...(tradesClosed ? {} : TRADE_LINES),
                        ...PERSONAL_LINES,
                        ...shownFacts(facts, servedNow?.kickoffs ?? {}),
                      }}
                      moreOpen={moreOpen}
                      onMore={setMoreOpen}
                      onPick={(key) => open(key)}
                      askFirst={askFirst}
                      tradesClosed={tradesClosed}
                    />
                  </motion.div>
                ) : null}
                <motion.div
                  {...riseIn(off, { delay: 0.08 })}
                  layout={off ? false : "position"}
                  transition={{ ...riseIn(off, { delay: 0.08 }).transition, layout: GLIDE }}
                >
                  <AskBox onAsk={ask} pending={thread.some((entry) => entry.kind === "pending")} />
                </motion.div>
                {empty && !pinned && (
                  <motion.div className="flex" {...riseIn(off, { delay: 0.16 })}>
                    {changeTeam}
                  </motion.div>
                )}
              </Dock>
            </AnimatePresence>
            {pinned && <div aria-hidden style={{ height: dockHeight }} className="flex-none" />}
          </div>
        )}
      </section>
      <AnimatePresence>
        {teamId !== undefined && sheetOpen && (
          <TeamSheet
            key="sheet"
            siteName={siteName}
            teams={teams}
            current={team?.id ?? null}
            onPick={pick}
            onClose={team ? () => setPicking(false) : undefined}
          />
        )}
        {team && !sheetOpen && passStep && (
          <PassphraseSheet
            key="passphrase"
            siteName={siteName}
            wrong={passStep.wrong}
            onPassphrase={(value) => {
              setPassphrase(value);
              setPassStep(null);
              setPassphraseCount((count) => count + 1);
              const then = afterPassphrase.current;
              afterPassphrase.current = null;
              then?.();
            }}
            onClose={() => {
              const { waiting } = passStep;
              afterPassphrase.current = null;
              setPassStep(null);
              if (waiting !== null)
                setThread((entries) => entries.filter((entry) => entry.id !== waiting));
            }}
          />
        )}
      </AnimatePresence>
      <Tour ready={team !== null && !sheetOpen && passStep === null} tradesClosed={tradesClosed} />
    </>
  );
}
