"use client";

import { Button } from "@cpc/design/ui/button";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@cpc/design/ui/segmented-control";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { Pause, Play, RotateCcw, SkipForward, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";
import { EASE_OUT } from "@cpc/design/lib/motion";
import { cn } from "@cpc/design/lib/utils";
import type { Avatars } from "../page/sim-page";
import { replaySeason, type ReplaySeason } from "../replay/season";
import type { WeekSim } from "../schema/sim-types";
import { BracketScreen, ChampionScreen } from "./bracket";
import { pickRun } from "./pick";
import { EYEBROW, FADE_IN, FADE_OUT, Standings, SwapText, WeekGames, ZoneKey } from "./standings";
import { marksOf, stepsOf, type Step } from "./steps";

export type StageAsk = { mode: "season" } | { mode: "week"; week: number };

export type StageRuns = Pick<WeekSim, "teams" | "sample" | "sample_weights">;

const SCREENS = [
  { id: "season", label: "Season" },
  { id: "bracket", label: "Playoffs" },
  { id: "champion", label: "Champion" },
] as const;

const PARTS = [
  { id: "games", label: "Games" },
  { id: "standings", label: "Standings" },
] as const;

const CONTROL = cn(
  "press h-touch min-w-touch gap-sp-2 rounded-report px-sp-4 text-body flex flex-none items-center justify-center font-semibold",
  "focus-visible:outline-on-dark outline-none focus-visible:outline-2 focus-visible:outline-offset-2",
  "[&_svg]:size-sp-5 [&_svg]:flex-none",
);
const QUIET = "border border-rule-dark text-on-dark hover-fine:bg-chip-dark";

function Tabs({
  items,
  at,
  label,
  off,
  open,
  onGo,
}: {
  items: readonly { id: string; label: string }[];
  at: number;
  label: string;
  off: boolean;
  open: boolean[];
  onGo: (index: number) => void;
}) {
  return (
    <SegmentedControl
      look="bare"
      aria-label={label}
      value={items[at]?.id ?? null}
      onValueChange={(next) => {
        const index = items.findIndex((s) => s.id === next);
        if (index >= 0) onGo(index);
      }}
      className="gap-sp-1 relative isolate flex min-w-0 items-center"
    >
      <SegmentedControlIndicator
        // oxlint-disable-next-line design/no-arbitrary-value -- the mark insets the measured box of the step by its padding
        className="rounded-report bg-accent absolute top-[calc(var(--segmented-control-indicator-top)+var(--segmented-control-indicator-height)-var(--spacing-sp-2)-0.125rem)] left-[calc(var(--segmented-control-indicator-left)+var(--spacing-sp-2))] h-0.5 w-[calc(var(--segmented-control-indicator-width)-2*var(--spacing-sp-2))] transition-[left,width] duration-250 ease-(--ease-out) data-[activation-direction=none]:transition-none motion-reduce:transition-none"
      />
      {items.map((s, i) => (
        <SegmentedControlItem
          key={s.id}
          value={s.id}
          render={
            <motion.button
              initial={false}
              animate={off ? { opacity: open[i] ? 1 : 0.4 } : undefined}
              transition={FADE_IN}
            />
          }
          disabled={!open[i]}
          className={cn(
            EYEBROW,
            "h-touch px-sp-2 focus-visible:outline-on-dark relative flex items-center transition-[color,opacity] duration-300 outline-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] disabled:cursor-default disabled:opacity-40",
            i === at
              ? "text-on-dark"
              : open[i]
                ? "text-on-dark-2 hover-fine:text-on-dark"
                : "text-on-dark-muted",
          )}
        >
          {s.label}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}

function sayAt(season: ReplaySeason, step: Step, week: number): string {
  if (step.screen === "season") {
    if (step.kind === "start") return "Standings at the start of the sim";
    if (step.kind === "cut") return "The playoff field is set";
    return `Week ${season.weeks[step.index].week} final`;
  }
  if (step.screen === "bracket")
    return `${season.rounds[step.round].label}${step.decided ? " results" : ""}`;
  if (step.screen === "champion") return `${season.champion.name} wins the title in this run`;
  return step.kind === "after" ? `Standings after week ${week}` : `Week ${week} games`;
}

const partOf = (s: Step): string =>
  s.screen === "week" ? (s.kind === "after" ? "standings" : "games") : s.screen;

function Player({
  startWeek,
  season,
  avatars,
  yourTeam,
  mode,
  weekIndex,
  off,
  onAgain,
  onClose,
}: {
  startWeek: number;
  season: ReplaySeason;
  avatars: Avatars;
  yourTeam: number;
  mode: "season" | "week";
  weekIndex: number;
  off: boolean;
  onAgain: () => void;
  onClose: () => void;
}) {
  const steps = useMemo(() => stepsOf(season, mode), [season, mode]);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [jumped, setJumped] = useState(false);
  const step = steps[at];
  const ended = at === steps.length - 1;
  const [reached, setReached] = useState(0);
  useEffect(() => setReached((now) => Math.max(now, at)), [at]);
  const part = partOf(step);
  const [settled, setSettled] = useState(false);
  const afterWeek = step.screen === "week" && step.kind === "after";
  useEffect(() => {
    if (!afterWeek) return;
    const timer = setTimeout(() => setSettled(true), off || jumped ? 0 : 700);
    return () => clearTimeout(timer);
  }, [afterWeek, off, jumped]);

  useEffect(() => {
    if (!playing || ended) return;
    const timer = setTimeout(() => {
      setJumped(false);
      setAt((now) => now + 1);
    }, step.ms);
    return () => clearTimeout(timer);
  }, [at, playing, ended, step.ms]);

  const skip = () => {
    let end = at;
    while (end + 1 < steps.length && partOf(steps[end + 1]) === part) end += 1;
    setJumped(true);
    setAt(end === at ? at + 1 : end);
  };

  const firstOf = (id: string) => steps.findIndex((s) => partOf(s) === id);
  const tabs = (mode === "season" ? SCREENS : PARTS).filter((t) => firstOf(t.id) >= 0);
  const lastOf = (id: string) => steps.findLastIndex((s) => partOf(s) === id);
  const tabAt = tabs.findIndex((t) => t.id === part);
  const tabOpen = tabs.map((t) => firstOf(t.id) >= 0 && firstOf(t.id) <= reached);
  const goTab = (i: number) => {
    const target = Math.min(lastOf(tabs[i].id), reached);
    if (target < 0 || target === at) return;
    setPlaying(false);
    setJumped(true);
    setAt(target);
  };

  const spots = season.seeds.length;
  const screen = step.screen;
  const week = season.weeks[weekIndex];

  let body: React.ReactNode;
  if (step.screen === "season") {
    const shown = step.index;
    const rows = shown < 0 ? season.start : season.weeks[shown].standings;
    const current = shown < 0 ? null : season.weeks[shown];
    const title =
      step.kind === "cut"
        ? "Playoff field set"
        : current === null
          ? `After week ${startWeek}`
          : `Week ${current.week}`;
    body = (
      <div className="gap-sp-2 flex h-full min-h-0 flex-col">
        <SwapText
          text={title}
          off={off}
          className="text-stat text-on-dark leading-tight font-bold"
        />
        <ZoneKey byes={season.byes} spots={spots} />
        <Standings
          rows={rows}
          marks={current === null ? null : marksOf(current)}
          week={current?.week ?? null}
          spots={spots}
          byes={season.byes}
          yourTeam={yourTeam}
          avatars={avatars}
          off={off}
          cut={step.kind === "cut"}
        />
      </div>
    );
  } else if (step.screen === "week") {
    const played = step.kind !== "before";
    const live = step.kind === "games" && !jumped;
    const before = weekIndex === 0 ? season.start : season.weeks[weekIndex - 1].standings;
    const moved = step.kind === "after" && settled;
    body = (
      <div className="gap-sp-2 flex h-full min-h-0 flex-col">
        <span className="text-stat text-on-dark leading-tight font-bold tabular-nums">{`Week ${week.week}`}</span>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={part}
            initial={off ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.15, ease: EASE_OUT } }}
            transition={{ duration: 0.3, ease: EASE_OUT }}
            className="gap-sp-2 flex min-h-0 flex-1 flex-col"
          >
            {part === "games" ? (
              <WeekGames week={week} played={played} live={live} yourTeam={yourTeam} />
            ) : (
              <>
                <ZoneKey byes={season.byes} spots={spots} />
                <Standings
                  rows={moved ? week.standings : before}
                  marks={moved ? marksOf(week) : null}
                  week={moved ? week.week : null}
                  spots={spots}
                  byes={season.byes}
                  yourTeam={yourTeam}
                  avatars={avatars}
                  off={off}
                  cut={false}
                />
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    );
  } else if (step.screen === "bracket") {
    body = (
      <BracketScreen
        season={season}
        round={step.round}
        decided={step.decided}
        jumped={jumped}
        avatars={avatars}
        yourTeam={yourTeam}
        off={off}
      />
    );
  } else {
    body = (
      <ChampionScreen
        season={season}
        avatars={avatars}
        yourTeam={yourTeam}
        off={off}
        jumped={jumped}
      />
    );
  }

  const enterScreen = off
    ? {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.3 },
      }
    : screen !== "season" && !jumped
      ? {
          initial: false as const,
          animate: { opacity: 1 },
          exit: { opacity: 0, transition: { duration: 0.2, ease: EASE_OUT } },
        }
      : {
          initial: { opacity: 0, y: 8 },
          animate: { opacity: 1, y: 0 },
          exit: { opacity: 0, transition: { duration: 0.2, ease: EASE_OUT } },
          transition: { duration: 0.4, ease: EASE_OUT, delay: 0.1 },
        };

  const controls = ended ? (
    <>
      <Button
        variant="plain"
        type="button"
        onClick={onAgain}
        className={cn(CONTROL, "bg-accent text-on-dark hover-fine:opacity-90")}
      >
        <RotateCcw aria-hidden />
        Sim again
      </Button>
      <Button variant="plain" type="button" onClick={onClose} className={cn(CONTROL, QUIET)}>
        Done
      </Button>
    </>
  ) : (
    <>
      <Button
        variant="plain"
        type="button"
        aria-label={playing ? "Pause" : "Play"}
        onClick={() => setPlaying((now) => !now)}
        className={cn(CONTROL, QUIET, "px-0")}
      >
        {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
      </Button>
      <Button variant="plain" type="button" onClick={skip} className={cn(CONTROL, QUIET)}>
        <SkipForward aria-hidden />
        Skip
      </Button>
      <Button
        variant="plain"
        type="button"
        onClick={onAgain}
        className={cn(CONTROL, QUIET, "ml-auto")}
      >
        <RotateCcw aria-hidden />
        Sim again
      </Button>
    </>
  );

  return (
    <>
      <p role="status" className="sr-only">
        {sayAt(season, step, week?.week ?? 0)}
      </p>
      <header className="gap-sp-3 flex h-[calc(var(--spacing-touch)+var(--spacing-sp-2))] flex-none items-center justify-between">
        <Tabs
          items={tabs}
          at={tabAt}
          label={mode === "season" ? "Screens" : "Parts of the week"}
          off={off}
          open={tabOpen}
          onGo={goTab}
        />
        <Button
          variant="plain"
          type="button"
          aria-label="Close the replay"
          onClick={onClose}
          className={cn(CONTROL, "text-on-dark hover-fine:bg-chip-dark px-0")}
        >
          <X aria-hidden />
        </Button>
      </header>
      <div data-testid="stage-body" className="relative min-h-0 flex-1">
        <LayoutGroup>
          <AnimatePresence initial={false}>
            <motion.div key={screen} {...enterScreen} className="absolute inset-0 flex flex-col">
              {body}
            </motion.div>
          </AnimatePresence>
        </LayoutGroup>
      </div>
      <div
        role="group"
        aria-label="Replay controls"
        // oxlint-disable-next-line design/no-arbitrary-value -- the controls keep the larger of one step and the safe-area inset, a one-off
        className="gap-sp-2 pt-sp-3 flex flex-none items-center pb-[max(var(--spacing-sp-3),var(--spacing-door-safe))]"
      >
        {off ? (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={ended ? "end" : "play"}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: FADE_OUT }}
              transition={FADE_IN}
              className="gap-sp-2 flex min-w-0 flex-1 items-center"
            >
              {controls}
            </motion.div>
          </AnimatePresence>
        ) : (
          controls
        )}
      </div>
    </>
  );
}

export function SimStage({
  sim,
  runs,
  avatars,
  yourTeam,
  ask,
  random,
  onDone,
}: {
  sim: WeekSim;
  runs: StageRuns;
  avatars: Avatars;
  yourTeam: number;
  ask: StageAsk;
  random: () => number;
  onDone: () => void;
}) {
  const off = useMotionOff();
  const pick = useCallback(() => pickRun(runs.sample_weights, random), [runs, random]);
  const [take, setTake] = useState(() => ({ index: pick(), count: 0 }));
  const [closing, setClosing] = useState(false);
  const layer = useRef<HTMLElement>(null);
  const season = useMemo(
    () => replaySeason({ ...sim, teams: runs.teams, sample: [runs.sample[take.index]] }, 0),
    [sim, runs, take.index],
  );
  const found = ask.mode === "week" ? season.weeks.findIndex((w) => w.week === ask.week) : -1;
  const weekIndex = found < 0 ? 0 : found;

  const close = useCallback(() => setClosing(true), []);
  const again = () => setTake((was) => ({ index: pick(), count: was.count + 1 }));

  useEffect(() => {
    const root = document.documentElement;
    const was = root.style.overflow;
    root.style.overflow = "hidden";
    layer.current?.focus();
    return () => {
      root.style.overflow = was;
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  useEffect(() => {
    if (!closing) return;
    const timer = setTimeout(onDone, 150);
    return () => clearTimeout(timer);
  }, [closing, onDone]);

  return (
    <motion.section
      ref={layer}
      tabIndex={-1}
      aria-label="Sim replay"
      initial={off ? { opacity: 0 } : { opacity: 0, y: 8 }}
      animate={closing ? (off ? { opacity: 0 } : { opacity: 0, y: 8 }) : { opacity: 1, y: 0 }}
      transition={{ duration: closing ? 0.15 : 0.25, ease: EASE_OUT }}
      className="top-band-height h-door-fill bg-band px-gutter text-on-dark fixed inset-x-0 z-30 flex flex-col overflow-hidden outline-none"
    >
      <div className="max-w-stage mx-auto flex h-full min-h-0 w-full flex-col">
        <Player
          key={take.count}
          startWeek={sim.week}
          season={season}
          avatars={avatars}
          yourTeam={yourTeam}
          mode={ask.mode}
          weekIndex={weekIndex}
          off={off}
          onAgain={again}
          onClose={close}
        />
      </div>
    </motion.section>
  );
}
