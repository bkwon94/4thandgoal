import type { CSSProperties, ReactNode } from "react";
import { Avatar } from "@cpc/league/avatar";
import { Headshot } from "@cpc/league/headshot";
import type { BreakCount, PlayoffGame, Player, Team, Trade, WeekScore } from "../schema/wrapped";
import { points, tenths } from "./format";
import { type Avatars, avatarOf, headshotOf } from "./pictures";

export type Motion = "rise" | "left" | "right" | "pop" | "unmask" | "grow" | "draw" | "fade";

export function step(order: number): CSSProperties {
  return { "--i": order } as CSSProperties;
}

export function Enter({
  motion,
  order,
  className,
  children,
}: {
  motion: Motion;
  order: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div data-a={motion} style={step(order)} className={className}>
      {children}
    </div>
  );
}

export function Big({
  value,
  label,
  size = "md",
  order,
}: {
  value: ReactNode;
  label: string;
  size?: "hero" | "lg" | "inline" | "md" | "sm";
  order: number;
}) {
  return (
    <div data-a="rise" style={step(order)} className={`wr-big wr-big--${size}`}>
      <span className="wr-bv">{value}</span>
      <span className="wr-bl">{label}</span>
    </div>
  );
}

export function TeamAvatar({
  team,
  avatars,
  size = "md",
}: {
  team: Team;
  avatars: Avatars;
  size?: "sm" | "md" | "lg";
}) {
  return (
    <span className={`wr-av wr-av--${size}`}>
      <Avatar src={avatarOf(avatars, team.roster_id)} className="wr-av-img" />
    </span>
  );
}

function Side({
  team,
  avatars,
  won,
  side,
  order,
}: {
  team: Team;
  avatars: Avatars;
  won: boolean;
  side: "left" | "right";
  order: number;
}) {
  return (
    <div data-a={side} style={step(order)} className="wr-side" data-won={won}>
      <TeamAvatar team={team} avatars={avatars} />
      <span className="wr-side-team">{team.team}</span>
      <span className="wr-side-manager">{team.manager}</span>
    </div>
  );
}

export function GameRow({
  a,
  b,
  scoreA,
  scoreB,
  meta,
  avatars,
  order,
}: {
  a: Team;
  b: Team;
  scoreA: number;
  scoreB: number;
  meta: string;
  avatars: Avatars;
  order: number;
}) {
  const aWon = scoreA > scoreB;
  return (
    <div className="wr-game">
      <p data-a="rise" style={step(order)} className="wr-game-meta">
        {meta}
      </p>
      <div className="wr-game-row">
        <Side team={a} avatars={avatars} won={aWon} side="left" order={order + 1} />
        <div data-a="pop" style={step(order + 2)} className="wr-game-score">
          <span data-won={aWon}>{points(scoreA)}</span>
          <span data-won={!aWon}>{points(scoreB)}</span>
        </div>
        <Side team={b} avatars={avatars} won={!aWon} side="right" order={order + 1} />
      </div>
    </div>
  );
}

export function PlayerTile({
  player,
  kicker,
  value,
  unit,
  label,
  order,
  size = "lg",
  meta = true,
}: {
  player: Player;
  kicker: string;
  meta?: boolean;
  value: string;
  unit?: string;
  label: string;
  order: number;
  size?: "lg" | "md";
}) {
  return (
    <div className={`wr-tile wr-tile--${size}`}>
      <div data-a="unmask" style={step(order)} className="wr-shot">
        <Headshot src={headshotOf(player)} className="wr-shot-img" />
      </div>
      <div className="wr-tile-info">
        <span data-a="rise" style={step(order + 1)} className="wr-kicker">
          {kicker}
        </span>
        <span data-a="rise" style={step(order + 1)} className="wr-tile-name">
          {player.name}
        </span>
        {meta ? (
          <span data-a="rise" style={step(order + 2)} className="wr-tile-meta">
            {[player.position, player.nfl_team].filter(Boolean).join(" · ")}
          </span>
        ) : null}
        <span data-a="rise" style={step(order + 2)} className="wr-tile-value">
          {value}
          {unit ? <span className="wr-unit"> {unit}</span> : null}
        </span>
        <span data-a="rise" style={step(order + 3)} className="wr-tile-label">
          {label}
        </span>
      </div>
    </div>
  );
}

export type RankRow = {
  key: string;
  mark?: ReactNode;
  lead?: ReactNode;
  name: string;
  sub?: string;
  value?: ReactNode;
};

export function Rank({
  rows,
  order,
  look = "plain",
  label,
}: {
  rows: RankRow[];
  order: number;
  look?: "plain" | "tall" | "faces" | "compact" | "awards";
  label?: string;
}) {
  return (
    <ol className={`wr-rank wr-rank--${look}`} aria-label={label}>
      {rows.map((row, index) => (
        <li key={row.key} data-a="rise" style={step(order + index)}>
          {row.mark !== undefined ? <span className="wr-rank-mark">{row.mark}</span> : null}
          {row.lead}
          <span className="wr-rank-text">
            <span className="wr-rank-name">{row.name}</span>
            {row.sub ? <span className="wr-rank-sub">{row.sub}</span> : null}
          </span>
          {row.value !== undefined ? <span className="wr-rank-value">{row.value}</span> : null}
        </li>
      ))}
    </ol>
  );
}

export function SmallShot({ player }: { player: Player }) {
  return (
    <span className="wr-shot wr-shot--xs">
      <Headshot src={headshotOf(player)} className="wr-shot-img" />
    </span>
  );
}

export function Path({
  games,
  labelOf,
  end,
  order,
}: {
  games: PlayoffGame[];
  labelOf: (game: PlayoffGame) => string;
  end: string;
  order: number;
}) {
  return (
    <ol className="wr-path" data-a="draw" style={step(order)}>
      {games.map((game, index) => (
        <li key={game.week} className="wr-node" data-won={game.won}>
          <span className="wr-dot" data-a="pop" style={step(order + 2 * index + 1)} />
          <span data-a="right" style={step(order + 2 * index + 1)} className="wr-node-label">
            {labelOf(game)}
          </span>
          <span data-a="right" style={step(order + 2 * index + 2)} className="wr-node-game">
            <span className="wr-node-result">{game.won ? "W" : "L"}</span>
            <span className="wr-node-team">{game.opponent.team}</span>
            <span className="wr-node-score">
              {points(game.score)}-{points(game.opponent_score)}
            </span>
          </span>
        </li>
      ))}
      <li className="wr-node wr-node--end">
        <span className="wr-dot" data-a="pop" style={step(order + 2 * games.length + 1)} />
        <span data-a="right" style={step(order + 2 * games.length + 1)} className="wr-node-end">
          {end}
        </span>
      </li>
    </ol>
  );
}

export function WeekChart({
  weeks,
  best,
  worst,
  order,
}: {
  weeks: WeekScore[];
  best: WeekScore;
  worst: WeekScore;
  order: number;
}) {
  const top = Math.max(...weeks.flatMap((week) => [week.score, week.week_median])) * 1.12;
  const height = (value: number) => `${((value / top) * 100).toFixed(2)}%`;
  const markOf = (week: WeekScore) =>
    week.week === best.week ? "best" : week.week === worst.week ? "worst" : "other";
  return (
    <figure className="wr-chart">
      <div
        className="wr-chart-plot"
        role="img"
        aria-label={`Your score each week against the league median. Best: week ${best.week}, ${points(best.score)}. Worst: week ${worst.week}, ${points(worst.score)}.`}
      >
        {weeks.map((week, index) => (
          <div key={week.week} className="wr-chart-col" data-mark={markOf(week)}>
            <span
              data-a="grow"
              style={{ ...step(order + index / 3), height: height(week.score) }}
              className="wr-chart-bar"
            />
            <span style={{ bottom: height(week.week_median) }} className="wr-chart-median" />
            {markOf(week) === "other" ? null : (
              <span style={{ bottom: height(week.score) }} className="wr-chart-note">
                {tenths(week.score)}
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="wr-chart-weeks" aria-hidden>
        {weeks.map((week) => (
          <span key={week.week}>{week.week}</span>
        ))}
      </div>
      <figcaption className="wr-legend">
        <span className="wr-legend-bar">Your score</span>
        <span className="wr-legend-median">League median</span>
      </figcaption>
    </figure>
  );
}

const BADGE: Record<BreakCount["kind"], string> = {
  collapse: "C",
  one_score_loss: "2",
  lost_as_favorite: "F",
  above_median_loss: "M",
  early_exit: "E",
};

export function badgesOf(kinds: BreakCount["kind"][]): string {
  return (Object.keys(BADGE) as BreakCount["kind"][])
    .filter((kind) => kinds.includes(kind))
    .map((kind) => BADGE[kind])
    .join(" ");
}

export function BreakKey({ counts, order }: { counts: BreakCount[]; order: number }) {
  const shown = counts.filter((count) => count.count > 0);
  return (
    <div className="wr-key">
      <ul aria-label="The kinds of bad breaks">
        {shown.map((count, index) => (
          <li key={count.kind} data-a="rise" style={step(order + index)}>
            <span className="wr-key-badge" aria-hidden>
              {BADGE[count.kind]}
            </span>
            <span className="wr-key-count">{count.count}</span>
            <span className="wr-key-label">{count.label}</span>
          </li>
        ))}
      </ul>
      <p data-a="rise" style={step(order + shown.length)} className="wr-key-note">
        The big number counts losses. One loss can be more than one kind.
      </p>
    </div>
  );
}

export function TradeColumns({ trade, order }: { trade: Trade; order: number }) {
  return (
    <div className="wr-cols">
      {trade.sides.map((side, index) => (
        <div key={side.team.roster_id} data-a="rise" style={step(order + index)} className="wr-col">
          <p className="wr-col-team">{side.team.team}</p>
          <ul>
            {side.got.map((got) => (
              <li key={got.player.player_id}>
                <SmallShot player={got.player} />
                <span className="wr-col-name">{got.player.name}</span>
                <span className="wr-col-points">{tenths(got.starter_points)}</span>
              </li>
            ))}
            {side.picks > 0 ? (
              <li className="wr-col-extra">
                {side.picks} {side.picks === 1 ? "pick" : "picks"}
              </li>
            ) : null}
            {side.dollars > 0 ? <li className="wr-col-extra">${side.dollars} of bids</li> : null}
          </ul>
          <p className="wr-col-total">
            {tenths(side.starter_points)}
            <span className="wr-unit"> starter points after</span>
          </p>
        </div>
      ))}
    </div>
  );
}
