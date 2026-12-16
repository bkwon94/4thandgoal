"use client";

import { Button } from "@cpc/design/ui/button";
import { Collapsible, CollapsibleTrigger } from "@cpc/design/ui/collapsible";
import { motion } from "framer-motion";
import { PencilIcon } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type {
  AnalyzeResponse,
  AsOf,
  ReadSide,
  Fairness,
  Lean,
  TradeSide,
  TradedPlayer,
} from "../lib/analyze-types";
import { favoredSide } from "../lib/favored-side";
import { knownGamesSegments } from "../lib/known-games-segments";
import { BulletRows } from "./bullet-rows";
import { SideTabs } from "./side-tabs";
import { TradeOnStage, type StageSide } from "./trade-on-stage";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";
import { DURATION, EASE_OUT, INSTANT, rise } from "@cpc/design/lib/motion";
import { Blurb } from "@cpc/design/parts/blurb";
import { Card } from "@cpc/design/parts/card";
import { Chapter } from "@cpc/design/parts/chapter";
import { Hero } from "@cpc/design/parts/hero";
import { HeroMesh } from "@cpc/design/parts/hero-mesh";
import { revealDrive } from "@cpc/design/parts/mesh-canvas";
import { Headshot } from "@cpc/league/headshot";
import { Label } from "@cpc/design/parts/label";
import { cn } from "@cpc/design/lib/utils";
import { stableId, textId, TRADE_KEY } from "@cpc/design/lib/stable-id";

export type SwapSide = TradeSide & { mine: boolean };

type Side = SwapSide & ReadSide;

function joinSides(doc: AnalyzeResponse): Side[] {
  const sides = doc.trade.sides.flatMap((trade) => {
    const decided = doc.sides.find((s) => s.roster_id === trade.roster_id);
    return decided ? [{ ...trade, ...decided, mine: trade.roster_id === doc.trade.asker }] : [];
  });
  return sides.sort((a, b) => Number(b.mine) - Number(a.mine));
}

function Caps({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("text-label tracking-caps text-mute font-bold uppercase", className)}>
      {children}
    </span>
  );
}

type Move = { word: "To" | "From"; team: string };

function PlayerChip({ player, move }: { player: TradedPlayer; move?: Move }) {
  return (
    <li className="rounded-card bg-page px-sp-2 pt-sp-2 pb-sp-3 flex flex-col items-center overflow-hidden text-center">
      {
        // WARNING: Tailwind preflight sets max-width 100% on each img, so max-w-none lets the headshot stretch into the chip margins.
      }
      <Headshot
        src={player.headshot}
        lazy
        className="-mx-sp-2 -mt-sp-2 mb-sp-2 h-headshot border-accent from-card to-page block max-w-none self-stretch border-b-2 bg-linear-to-b object-contain object-bottom"
      />
      <b className="text-row tracking-snug leading-tight font-extrabold">{player.name}</b>
      <span className="py-sp-1 text-meta text-mute">
        {player.position} · {player.nfl_team ?? "FA"}
      </span>
      {move && (
        <span className="text-meta leading-tight break-words">
          <Caps>{move.word}</Caps> <span className="text-ink font-bold">{move.team}</span>
        </span>
      )}
    </li>
  );
}

function SwapColumn({ side }: { side: SwapSide }) {
  return (
    <div className="row-span-3 grid min-w-0 grid-rows-subgrid gap-y-0">
      <div className="text-meta text-center leading-tight font-extrabold hyphens-auto">
        {side.team}
      </div>
      <span className="mt-sp-2 mb-sp-1 text-label text-mute justify-self-center font-bold tracking-wide uppercase">
        {side.mine ? "You Get" : "Gets"}
      </span>
      <ul className="gap-sp-2 m-0 flex list-none flex-col p-0">
        {side.gets.map((player) => (
          <PlayerChip key={player.player_id} player={player} />
        ))}
      </ul>
    </div>
  );
}

function teamOf(sides: SwapSide[], rosterId: number | undefined): string | undefined {
  return rosterId === undefined ? undefined : sides.find((s) => s.roster_id === rosterId)?.team;
}

function ChipGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <span className="mb-sp-1 text-label text-mute block font-bold tracking-wide uppercase">
        {label}
      </span>
      <ul className="gap-sp-2 m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] p-0">
        {children}
      </ul>
    </div>
  );
}

function SwapRow({ side, sides }: { side: SwapSide; sides: SwapSide[] }) {
  return (
    <div
      role="group"
      aria-label={side.team}
      className="gap-sp-3 border-divider pb-sp-4 flex flex-col border-b last:border-b-0 last:pb-0"
    >
      <div className="text-meta leading-tight font-extrabold hyphens-auto">{side.team}</div>
      <div className="gap-sp-3 tablet:grid tablet:grid-cols-2 tablet:gap-x-sp-4 flex flex-col">
        <ChipGroup label={side.mine ? "You Give" : "Gives"}>
          {side.gives.map((player) => {
            const team = teamOf(sides, player.to);
            return (
              <PlayerChip
                key={player.player_id}
                player={player}
                move={team ? { word: "To", team } : undefined}
              />
            );
          })}
        </ChipGroup>
        <ChipGroup label={side.mine ? "You Get" : "Gets"}>
          {side.gets.map((player) => {
            const team = teamOf(sides, player.from);
            return (
              <PlayerChip
                key={player.player_id}
                player={player}
                move={team ? { word: "From", team } : undefined}
              />
            );
          })}
        </ChipGroup>
      </div>
    </div>
  );
}

export function SwapCard({ sides }: { sides: SwapSide[] }) {
  if (sides.length > 2) {
    return (
      <div
        className="gap-sp-4 rounded-card bg-card p-sp-3 flex flex-col"
        {...stableId("swap-card")}
      >
        {sides.map((side) => (
          <SwapRow key={side.roster_id} side={side} sides={sides} />
        ))}
      </div>
    );
  }
  const [left, right] = sides;
  return (
    <div className="rounded-card bg-card p-sp-3" {...stableId("swap-card")}>
      <div className="gap-x-sp-2 gap-y-sp-4 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <SwapColumn side={left} />
        <div className="before:bg-divider relative row-span-3 flex flex-col items-center before:absolute before:inset-y-0 before:left-1/2 before:w-px before:content-['']">
          <span className="mt-sp-5 bg-accent p-sp-1 text-label tracking-caps text-on-dark relative rounded-sm font-extrabold uppercase">
            For
          </span>
        </div>
        <SwapColumn side={right} />
      </div>
    </div>
  );
}

const REVEAL = { scale: 200, fill: 260, case: 450, cards: 500 } as const;

function useBeat(ms: number, off: boolean): boolean {
  const [on, setOn] = useState(off);
  useEffect(() => {
    if (off) {
      setOn(true);
      return;
    }
    const timer = setTimeout(() => setOn(true), ms);
    return () => clearTimeout(timer);
  }, [ms, off]);
  return on;
}

const LEAN_COLOR: Record<Lean, string> = {
  "Send it": "text-accent-text",
  "Lean yes": "text-accent-text",
  "Gut call": "text-on-dark-2",
  "Lean no": "text-on-dark",
  Pass: "text-on-dark",
};

const SCALE: readonly Lean[] = ["Pass", "Lean no", "Gut call", "Lean yes", "Send it"];

function LeanScale({ lean, off }: { lean: Lean; off: boolean }) {
  return (
    <motion.ol
      aria-label="The Lean scale"
      className="max-w-measure gap-x-sp-1 m-0 grid list-none grid-cols-5"
      initial={off ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={off ? INSTANT : { duration: 0.2, ease: EASE_OUT, delay: REVEAL.scale / 1000 }}
    >
      {SCALE.map((step) => {
        const lit = step === lean;
        return (
          <li key={step} aria-current={lit ? "step" : undefined} className="gap-sp-1 flex flex-col">
            <span
              aria-hidden="true"
              className="h-sp-1 rounded-pill bg-rule-dark relative block overflow-hidden"
            >
              {lit && (
                <motion.span
                  data-reveal-part="scale"
                  className="rounded-pill bg-accent absolute inset-0 origin-left"
                  initial={off ? false : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={
                    off ? INSTANT : { duration: 0.3, ease: EASE_OUT, delay: REVEAL.fill / 1000 }
                  }
                />
              )}
            </span>
            <span
              className={cn(
                "text-label tracking-caps text-center leading-tight font-bold uppercase",
                lit ? "text-on-dark" : "text-on-dark-muted",
              )}
            >
              {step}
            </span>
          </li>
        );
      })}
    </motion.ol>
  );
}

function CaseText({ readCase }: { readCase: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="gap-sp-1 flex flex-col items-start">
      <div className="max-w-measure">
        <p
          id={id}
          className={cn(
            "text-lead leading-body text-on-dark-2 m-0",
            !open && "max-tablet:line-clamp-3",
          )}
          {...textId("blurb", readCase)}
        >
          {readCase}
        </p>
      </div>
      {!open && (
        <CollapsibleTrigger
          aria-controls={id}
          className="press min-h-touch text-meta text-accent-text focus-visible:outline-accent-text tablet:hidden cursor-pointer font-bold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Read the full case
        </CollapsibleTrigger>
      )}
    </Collapsible>
  );
}

function ReadHero({
  lean,
  readCase,
  team,
  asOf,
  sides,
  fairness,
  favored,
  stage,
}: {
  lean: Lean;
  readCase: string;
  team?: string;
  asOf: AsOf;
  sides: SwapSide[];
  fairness?: Fairness | null;
  favored: number | null;
  stage: StageSide[];
}) {
  const off = useMotionOff();
  const [drive] = useState(() => revealDrive(performance.now(), favored));
  const caseShown = useBeat(REVEAL.case, off);
  const note = asOf.no_chart && asOf.no_chart_note;
  const card =
    note || fairness ? (
      <Card>
        <NoChartLine asOf={asOf} />
        {fairness && (
          <div className={note ? "mt-sp-4" : undefined}>
            <FairnessBlock sides={sides} fairness={fairness} />
          </div>
        )}
      </Card>
    ) : null;
  return (
    <Hero
      label="The Read"
      art={<HeroMesh drive={drive} />}
      level={2}
      eyebrow={`The read for ${team ?? "Your Side"}`}
      title={
        <motion.span
          className={cn("inline-block", LEAN_COLOR[lean])}
          {...stableId("lean-word")}
          {...rise(off, { duration: DURATION.decision })}
        >
          {lean}
        </motion.span>
      }
      feature={
        <div className="gap-sp-4 flex flex-col">
          <TradeOnStage sides={stage} show="tokens" />
          <LeanScale lean={lean} off={off} />
          <div className={cn("t-stagger gap-sp-4 flex flex-col", caseShown && "is-shown")}>
            <div className="t-stagger-line t-stagger-line--1">
              <CaseText readCase={readCase} />
            </div>
            {card && <div className="t-stagger-line t-stagger-line--2">{card}</div>}
          </div>
        </div>
      }
    />
  );
}

const FAIRNESS_WORD = {
  fair: {
    word: "Fair",
    color: "text-mute",
    meaning: "No side gives much more than it gets, so every side can take it without a loss.",
  },
  lopsided: { word: "Lopsided", color: "text-ink", meaning: "It gives more than it gets." },
} as const;

function ReasonFold({ reason }: { reason: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [long, setLong] = useState(false);
  const [open, setOpen] = useState(false);
  const id = useId();
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || open) return;
    const measure = () => setLong(el.scrollHeight > el.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [reason, open]);
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="flex flex-col items-start">
      <p
        ref={ref}
        id={id}
        className={cn("max-w-measure text-lead text-ink-2 m-0", !open && "line-clamp-3")}
        {...textId("blurb", reason)}
      >
        {reason}
      </p>
      {long && !open && (
        <CollapsibleTrigger
          aria-controls={id}
          className="press -my-sp-1 min-h-touch min-w-touch text-meta text-accent-ink focus-visible:outline-accent inline-flex cursor-pointer items-center font-bold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          More
        </CollapsibleTrigger>
      )}
    </Collapsible>
  );
}

function FairnessBlock({ sides, fairness }: { sides: SwapSide[]; fairness: Fairness }) {
  const state = FAIRNESS_WORD[fairness.state];
  const word = state.word;
  const line =
    fairness.state === "lopsided"
      ? `${word}: ${sides.find((s) => s.roster_id === fairness.gives_more)!.team} gives more.`
      : word;
  return (
    <div>
      <div className="mb-sp-2 gap-sp-2 flex flex-wrap items-center">
        <span className="text-meta text-mute font-mono leading-tight font-bold tracking-wide uppercase">
          Fairness
        </span>
        <span
          className={cn(
            "rounded-pill border-rule px-sp-3 py-sp-1 text-row tracking-snug m-0 border leading-tight font-extrabold",
            state.color,
          )}
        >
          {line}
        </span>
      </div>
      <p className="mb-sp-3 text-lead text-mute mt-0">{state.meaning}</p>
      <ul className="gap-sp-2 m-0 flex list-none flex-col p-0">
        {sides.map((side) => (
          <li key={side.roster_id}>
            <Caps className="mb-sp-1 block">{side.team}</Caps>
            <ReasonFold
              reason={fairness.sides.find((f) => f.roster_id === side.roster_id)?.reason ?? ""}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function WeekLines({ side }: { side: Side }) {
  return (
    <div
      role="region"
      aria-label="This week and next"
      className="mt-sp-4 border-rule px-sp-3 py-sp-2 border"
    >
      <Caps className="text-ink">This week and next</Caps>
      <ul className="mt-sp-2 max-w-measure gap-sp-1 text-meta text-ink-2 mb-0 flex list-none flex-col p-0">
        {side.week_lines.map((line) => (
          <li key={line.week}>{line.text}</li>
        ))}
      </ul>
    </div>
  );
}

function SideRead({ side }: { side: Side }) {
  return (
    <div>
      <BulletRows bullets={side.bullets} idBase={side.roster_id} />

      {side.week_lines.length > 0 && <WeekLines side={side} />}
    </div>
  );
}

function SidesHeader({ onEdit }: { onEdit?: () => void }) {
  if (!onEdit) return <Label heading>The Sides</Label>;
  return (
    <div className="-mt-sp-3 mb-sp-1 gap-sp-3 flex items-center justify-between">
      <Label heading className="mb-0">
        The Sides
      </Label>
      <Button
        variant="plain"
        type="button"
        onClick={onEdit}
        aria-label="Edit the trade"
        className="press -mr-sp-2 min-h-touch min-w-touch gap-sp-1 rounded-pill px-sp-2 text-meta text-accent-ink focus-visible:outline-accent flex cursor-pointer items-center justify-center font-bold focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <PencilIcon aria-hidden="true" className="size-sp-4" />
        Edit
      </Button>
    </div>
  );
}

export function AsOfLine({ doc }: { doc: { as_of: AsOf; stale: string[] } }) {
  const { as_of, stale } = doc;
  const tradeWeek = as_of.known_games?.week ?? as_of.stats_through + 1;
  const staleSegments = stale.includes("stats") ? [`Week ${tradeWeek} stats not fetched`] : [];
  return (
    <div className="text-meta text-mute m-0 tabular-nums">
      {[...knownGamesSegments(as_of), ...staleSegments].join(" · ")}
      {as_of.rosters_fetched !== null && <RostersFetched iso={as_of.rosters_fetched} />}
    </div>
  );
}

function RostersFetched({ iso }: { iso: string }) {
  const fetched = new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
  return (
    <>
      {" · rosters fetched "}
      <time dateTime={iso} suppressHydrationWarning>
        {fetched}
      </time>
    </>
  );
}

export function NoChartLine({ asOf }: { asOf: AsOf }) {
  if (!asOf.no_chart || !asOf.no_chart_note) return null;
  return <p className="pt-sp-3 text-lead text-mute m-0">{asOf.no_chart_note}</p>;
}

export function tradeKey(doc: AnalyzeResponse): string {
  return [...doc.trade.sides]
    .sort((a, b) => a.roster_id - b.roster_id)
    .map(
      (side) =>
        `${side.roster_id}:${side.gives
          .map((player) => player.player_id)
          .sort()
          .join(",")}`,
    )
    .join("|");
}

function CardsSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="t-skel-skeleton is-pulsing gap-sp-3 tablet:gap-card-gap flex flex-col"
    >
      {["14rem", "6rem"].map((height) => (
        <div key={height} className="gap-sp-3 px-gutter py-sp-5 tablet:bg-page flex flex-col">
          <span className="h-sp-3 rounded-pill bg-rule block w-1/4" />
          <span className="rounded-card bg-raised block" style={{ height }} />
        </div>
      ))}
    </div>
  );
}

export default function AnalyzeResult({
  doc,
  avatars = new Map(),
  onEdit,
}: {
  doc: AnalyzeResponse;
  avatars?: ReadonlyMap<number, string | null>;
  onEdit?: () => void;
}) {
  const off = useMotionOff();
  const cardsShown = useBeat(REVEAL.cards, off);
  const sides = joinSides(doc);
  const askerTeam = sides.find((s) => s.roster_id === doc.trade.asker)?.team;
  const favoredRoster = favoredSide(doc);
  const favored =
    favoredRoster === null ? null : sides.findIndex((s) => s.roster_id === favoredRoster);

  return (
    <motion.div
      className="tablet:flex tablet:flex-col tablet:gap-card-gap"
      {...{ [TRADE_KEY]: tradeKey(doc) }}
      initial={off ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      transition={{ duration: DURATION.page, ease: "easeOut" }}
    >
      <ReadHero
        lean={doc.lean}
        readCase={doc.case}
        team={askerTeam}
        asOf={doc.as_of}
        sides={sides}
        fairness={doc.fairness}
        favored={favored !== null && favored >= 0 ? favored : null}
        stage={sides.map((side) => ({
          id: side.roster_id,
          team: side.team,
          avatar: avatars.get(side.roster_id) ?? null,
          players: side.gets.map((player) => ({
            id: player.player_id,
            name: player.name,
            headshot: player.headshot,
          })),
        }))}
      />

      <div className={cn("t-skel", cardsShown && "is-revealed")}>
        <CardsSkeleton />
        <div className="t-skel-content tablet:flex tablet:flex-col tablet:gap-card-gap">
          <Chapter>
            <SidesHeader onEdit={onEdit} />
            <SideTabs
              label="The sides"
              tabs={sides
                .filter((side) => side.bullets.length > 0 || side.week_lines.length > 0)
                .map((side) => ({
                  key: side.roster_id,
                  label: side.team,
                  panel: <SideRead side={side} />,
                }))}
            />
          </Chapter>

          <Chapter>
            <Label heading>Suggested Counters</Label>
            <Blurb>No counters yet.</Blurb>
            <div className="mt-sp-4">
              <AsOfLine doc={doc} />
            </div>
          </Chapter>
        </div>
      </div>
    </motion.div>
  );
}
