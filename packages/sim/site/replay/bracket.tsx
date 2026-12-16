"use client";

import { animate, motion } from "framer-motion";
import { useEffect, useRef } from "react";
import { oneDecimal } from "@cpc/design/format/format";
import { cn } from "@cpc/design/lib/utils";
import { enter, type Pace, SPRING } from "./pace";
import type { BracketGame, BracketTeam, ReplayRound } from "./season";
import { stableId } from "@cpc/design/lib/stable-id";

const COUNT_UP_SECONDS = 0.6;

function Score({ value, live }: { value: number; live: boolean }) {
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!live || box.current === null) return;
    const node = box.current;
    const controls = animate(0, value, {
      duration: COUNT_UP_SECONDS,
      ease: "easeOut",
      onUpdate: (v) => (node.textContent = oneDecimal(v)),
    });
    return () => controls.stop();
  }, [live, value]);
  return (
    <span ref={box} data-score className="text-meta font-mono font-bold tabular-nums">
      {oneDecimal(value)}
    </span>
  );
}

function Chip({
  team,
  round,
  flight,
  pace,
}: {
  team: { roster_id: number; seed: number };
  round: number;
  flight?: string;
  pace: Pace;
}) {
  const moving = !pace.off && !pace.still;
  return (
    <motion.span
      {...stableId("bracket", round, team.roster_id)}
      layoutId={moving ? flight : undefined}
      transition={SPRING}
      className="size-sp-6 rounded-report bg-accent text-meta inline-flex flex-none items-center justify-center font-mono font-bold text-white"
    >
      {team.seed}
    </motion.span>
  );
}

function TeamRow({
  team,
  round,
  decided,
  won,
  live,
  flight,
  pace,
}: {
  team: BracketTeam;
  round: number;
  decided: boolean;
  won: boolean;
  live: boolean;
  flight?: string;
  pace: Pace;
}) {
  return (
    <div
      className={cn(
        "gap-sp-2 py-sp-1 relative flex items-center",
        decided && !won ? "text-on-dark-muted" : "text-on-dark",
      )}
    >
      <Chip team={team} round={round} flight={flight} pace={pace} />
      <span data-team-name className="text-meta min-w-0 flex-1 leading-tight font-semibold">
        {team.name}
      </span>
      {decided ? (
        <Score value={team.score} live={live} />
      ) : (
        <span className="text-meta text-on-dark-muted font-mono">–</span>
      )}
      {decided && won && (
        <motion.span
          aria-hidden="true"
          {...enter(pace, { scaleX: 0 }, { duration: 0.5, delay: live ? COUNT_UP_SECONDS : 0 })}
          className="bg-accent absolute inset-x-0 bottom-0 h-0.5 origin-left"
        />
      )}
    </div>
  );
}

function Line({ lit, last, pace }: { lit: boolean; last: boolean; pace: Pace }) {
  if (last) return null;
  const color = lit ? "bg-accent" : "bg-rule-dark";
  return (
    <>
      <motion.span
        aria-hidden="true"
        {...enter(pace, { scaleX: 0 }, { duration: 0.4, delay: 0.3 })}
        className={cn(
          "w-sp-6 absolute top-1/2 left-full hidden h-0.5 origin-left transition-colors duration-300 @xl:block",
          color,
        )}
      />
      <motion.span
        aria-hidden="true"
        {...enter(pace, { scaleY: 0 }, { duration: 0.4, delay: 0.3 })}
        className={cn(
          "h-sp-6 absolute top-full left-1/2 w-0.5 origin-top transition-colors duration-300 @xl:hidden",
          color,
        )}
      />
    </>
  );
}

function Game({
  game,
  decided,
  live,
  last,
  arrived,
  departed,
  round,
  pace,
}: {
  game: BracketGame;
  decided: boolean;
  live: boolean;
  last: boolean;
  arrived: Set<number>;
  departed: boolean;
  round: number;
  pace: Pace;
}) {
  const { high, low, winner } = game;
  const flight = (rid: number) => (arrived.has(rid) ? `seat-${round - 1}-${rid}` : undefined);
  return (
    <div
      role="group"
      aria-label={`Seed ${high.seed} ${high.name} against seed ${low.seed} ${low.name}`}
      data-winner={decided ? winner : undefined}
      className="rounded-report border-rule-dark bg-chip-dark px-sp-2 py-sp-1 relative border"
    >
      {[high, low].map((team) => (
        <TeamRow
          key={team.roster_id}
          team={team}
          round={round}
          decided={decided}
          won={winner === team.roster_id}
          live={live}
          flight={flight(team.roster_id)}
          pace={pace}
        />
      ))}
      {decided && departed && (
        <span
          data-departed
          aria-hidden="true"
          className="absolute top-full left-1/2 -translate-x-1/2 @xl:top-1/2 @xl:left-full @xl:translate-x-0 @xl:-translate-y-1/2"
        >
          <Chip
            team={winner === high.roster_id ? high : low}
            round={round + 1}
            flight={`seat-${round}-${winner}`}
            pace={pace}
          />
        </span>
      )}
      <Line lit={decided} last={last} pace={pace} />
    </div>
  );
}

export function Bracket({
  rounds,
  shown,
  decided,
  live,
  pace,
}: {
  rounds: ReplayRound[];
  shown: number;
  decided: number;
  live: boolean;
  pace: Pace;
}) {
  return (
    <div className="@container">
      <ol aria-label="Bracket" className="gap-sp-6 m-0 grid list-none p-0 @xl:grid-cols-3">
        {rounds.slice(0, shown).map((round, r) => {
          const last = r === rounds.length - 1;
          const arrived = new Set(r === 0 ? [] : rounds[r - 1].games.map((game) => game.winner));
          return (
            <motion.li
              key={round.label}
              aria-label={`${round.label}, week ${round.week}`}
              {...enter(pace, { x: -24 }, { duration: 0.5 })}
              className="gap-sp-3 flex flex-col"
            >
              <div className="gap-sp-2 flex items-baseline justify-between">
                <span className="text-meta tracking-caps text-on-dark font-mono font-bold uppercase">
                  {round.label}
                </span>
                <span className="text-meta text-on-dark-muted font-mono">{`Wk ${round.week}`}</span>
              </div>
              <div className="gap-sp-6 @xl:gap-sp-3 flex flex-1 flex-col justify-around">
                {round.games.map((game) => (
                  <Game
                    key={`${game.high.roster_id}-${game.low.roster_id}`}
                    game={game}
                    decided={r < decided}
                    live={live && r === decided - 1}
                    last={last}
                    arrived={arrived}
                    departed={r === shown - 1 && r < decided && !last}
                    round={r}
                    pace={pace}
                  />
                ))}
                {round.byes.map((team) => (
                  <div
                    key={team.roster_id}
                    className="gap-sp-2 rounded-report border-rule-dark px-sp-2 py-sp-2 text-on-dark flex items-center border border-dashed"
                  >
                    <Chip team={team} round={r} pace={pace} />
                    <span
                      data-team-name
                      className="text-meta min-w-0 flex-1 leading-tight font-semibold"
                    >
                      {team.name}
                    </span>
                    <span className="text-meta tracking-caps text-on-dark-2 font-mono font-bold">
                      BYE
                    </span>
                  </div>
                ))}
              </div>
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}
