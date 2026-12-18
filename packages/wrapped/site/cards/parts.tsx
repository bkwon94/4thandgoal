import type { CSSProperties, ReactNode } from "react";
import { Avatar } from "@cpc/league/avatar";
import { Headshot } from "@cpc/league/headshot";
import type {
  BadBreak,
  BreakCount,
  Player,
  PlayoffGame,
  Team,
  Trade,
  WeekScore,
} from "../schema/wrapped";
import { kickoffLabel, points, tenths } from "./format";
import { type Avatars, avatarOf, headshotOf } from "./pictures";

export const MAX_ROWS = 4;

export type Motion = "rise" | "left" | "right" | "pop" | "fade" | "cut" | "grow" | "draw";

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

export function Roll({ value, className }: { value: string; className?: string }) {
  const digits = [...value];
  return (
    <span className={`wr-roll ${className ?? ""}`}>
      <span className="sr-only">{value}</span>
      <span className="wr-roll-in" aria-hidden>
        {digits.map((char, index) =>
          /\d/.test(char) ? (
            <span key={index} className="wr-dg">
              <span
                className="wr-col"
                style={{ "--n": char, "--j": digits.length - 1 - index } as CSSProperties}
              >
                {"0123456789".split("").map((digit) => (
                  <span key={digit}>{digit}</span>
                ))}
              </span>
            </span>
          ) : (
            <span key={index} className="wr-dp">
              {char}
            </span>
          ),
        )}
      </span>
    </span>
  );
}

export function Stat({
  value,
  label,
  order,
  size = "md",
  hi = false,
}: {
  value: string;
  label: ReactNode;
  order: number;
  size?: "hero" | "lg" | "md" | "sm";
  hi?: boolean;
}) {
  return (
    <div data-a="rise" style={step(order)} className={`wr-stat wr-stat--${size}`} data-hi={hi}>
      <Roll value={value} className="wr-stat-value" />
      <span className="wr-stat-label">{label}</span>
    </div>
  );
}

export function Label({ children, order }: { children: ReactNode; order: number }) {
  return (
    <p data-a="rise" style={step(order)} className="wr-label">
      {children}
    </p>
  );
}

export function TeamAvatar({
  team,
  avatars,
  size = "md",
}: {
  team: Team;
  avatars: Avatars;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  return (
    <span className={`wr-av wr-av--${size}`}>
      <Avatar src={avatarOf(avatars, team.roster_id)} className="wr-av-img" />
    </span>
  );
}

export function Face({ player }: { player: Player }) {
  return (
    <span className="wr-face">
      <Headshot src={headshotOf(player)} className="wr-face-img" />
    </span>
  );
}

export function Cutout({
  player,
  order,
  size = "lg",
  children,
}: {
  player: Player;
  order: number;
  size?: "lg" | "md";
  children?: ReactNode;
}) {
  return (
    <div className={`wr-cut wr-cut--${size}`}>
      <span data-a="pop" style={step(order)} className="wr-disc" aria-hidden />
      <div data-a="cut" style={step(order + 1)} className="wr-cut-shot">
        <Headshot src={headshotOf(player)} name={player.name} className="wr-cut-img" />
      </div>
      {children ? (
        <div data-a="left" style={step(order + 2)} className="wr-cut-over">
          {children}
        </div>
      ) : null}
    </div>
  );
}

export function PlayerLine({
  player,
  meta,
  order,
}: {
  player: Player;
  meta?: string;
  order: number;
}) {
  return (
    <div data-a="rise" style={step(order)} className="wr-player-line">
      <span className="wr-player-name">{player.name}</span>
      <span className="wr-player-meta">
        {[player.position, player.nfl_team, meta].filter(Boolean).join(" · ")}
      </span>
    </div>
  );
}

export type Side = { team: Team; score: number; won: boolean };

export function ScoreBug({
  left,
  right,
  middle,
  order,
}: {
  left: Side;
  right: Side;
  middle: string;
  order: number;
}) {
  return (
    <div data-a="rise" style={step(order)} className="wr-bug">
      {[left, right].map((side, index) => (
        <div key={index} className="wr-bug-side" data-won={side.won} data-end={index === 1}>
          <span className="wr-bug-team">{side.team.team}</span>
          <span className="wr-bug-score">{points(side.score)}</span>
        </div>
      ))}
      <span className="wr-bug-mid">{middle}</span>
    </div>
  );
}

export type Row = {
  key: string;
  lead?: ReactNode;
  mark?: string;
  name: string;
  sub?: string;
  value?: string;
};

export function Rows({ rows, order, label }: { rows: Row[]; order: number; label?: string }) {
  return (
    <ol className="wr-rows" aria-label={label}>
      {rows.slice(0, MAX_ROWS).map((row, index) => (
        <li key={row.key} data-a="right" style={step(order + index)}>
          {row.mark && !row.lead ? <span className="wr-row-mark">{row.mark}</span> : null}
          {row.lead}
          <span className="wr-row-text">
            <span className="wr-row-name">{row.name}</span>
            {row.sub || (row.mark && row.lead) ? (
              <span className="wr-row-sub">
                {row.lead && row.mark ? <b className="wr-row-tag">{row.mark}</b> : null}
                {row.lead && row.mark && row.sub ? " · " : null}
                {row.sub}
              </span>
            ) : null}
          </span>
          {row.value ? <span className="wr-row-value">{row.value}</span> : null}
        </li>
      ))}
    </ol>
  );
}

export function Ladder({
  games,
  labelOf,
  order,
}: {
  games: PlayoffGame[];
  labelOf: (game: PlayoffGame) => string;
  order: number;
}) {
  const shown = [...games].reverse().slice(0, MAX_ROWS);
  return (
    <ol className="wr-ladder" aria-label="The playoff games, the last one first">
      {shown.map((game, index) => (
        <li
          key={game.week}
          data-a={index % 2 === 0 ? "right" : "left"}
          style={step(order + index)}
          className="wr-rung"
          data-top={index === 0}
          data-won={game.won}
        >
          <span className="wr-rung-label">{labelOf(game)}</span>
          <span className="wr-rung-result">{game.won ? "W" : "L"}</span>
          <span className="wr-rung-team">{game.opponent.team}</span>
          <span className="wr-rung-score">
            {points(game.score)}
            <small>-{points(game.opponent_score)}</small>
          </span>
        </li>
      ))}
    </ol>
  );
}

export function Tally({ count, order }: { count: number; order: number }) {
  const groups = Math.ceil(count / 5);
  const strokes = Array.from({ length: count }, (_, index) => {
    const group = Math.floor(index / 5);
    const left = group * 36;
    return index % 5 === 4
      ? `M${left} 36 L${left + 30} 8`
      : `M${left + 4 + (index % 5) * 7} 4 L${left + 4 + (index % 5) * 7} 40`;
  });
  return (
    <svg
      className="wr-tally"
      viewBox={`-2 0 ${groups * 36} 44`}
      style={{ ...step(order), width: `calc(var(--u) * ${groups * 9})` }}
      aria-hidden
    >
      {strokes.map((d, index) => (
        <path key={index} d={d} pathLength={1} style={{ "--t": index } as CSSProperties} />
      ))}
    </svg>
  );
}

const KIND_SHORT: Record<BreakCount["kind"], string> = {
  collapse: "Collapse",
  one_score_loss: "By 2 or less",
  lost_as_favorite: "As the favorite",
  above_median_loss: "Above the median",
  early_exit: "Early exit",
};

export function shortKind(kind: BreakCount["kind"]): string {
  return KIND_SHORT[kind];
}

export function BreakKey({ counts, order }: { counts: BreakCount[]; order: number }) {
  const shown = [...counts]
    .filter((count) => count.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, MAX_ROWS);
  return (
    <ul className="wr-key" aria-label="The kinds of bad breaks">
      {shown.map((count, index) => (
        <li key={count.kind} data-a="rise" style={step(order + index / 2)}>
          <b>{count.count}</b>
          <span>{count.label}</span>
        </li>
      ))}
    </ul>
  );
}

const PLOT = { width: 320, height: 130, top: 12, bottom: 122 };

export function collapseOf(breaks: BadBreak[]): BadBreak | null {
  return (
    breaks
      .filter((each) => each.collapse !== null && each.chances.length > 1)
      .sort((a, b) => b.collapse!.chance - a.collapse!.chance)[0] ?? null
  );
}

function percent(chance: number): string {
  return `${tenths(chance * 100)}%`;
}

export function ChanceChart({ brk, order }: { brk: BadBreak; order: number }) {
  const peak = brk.collapse!;
  const values = [...brk.chances.map((point) => point.chance), 0];
  const x = (index: number) => 6 + (index * (PLOT.width - 12)) / (values.length - 1);
  const y = (chance: number) => PLOT.bottom - chance * (PLOT.bottom - PLOT.top);
  const peakIndex = brk.chances.findIndex((point) => point.kickoff === peak.kickoff);
  const line = (from: number, to: number) =>
    values
      .slice(from, to + 1)
      .map(
        (chance, index) =>
          `${index === 0 ? "M" : "L"}${x(from + index).toFixed(1)} ${y(chance).toFixed(1)}`,
      )
      .join(" ");
  const last = values.length - 1;
  const at = (index: number) => ({
    left: `${((x(index) / PLOT.width) * 100).toFixed(2)}%`,
    top: `${((y(values[index]!) / PLOT.height) * 100).toFixed(2)}%`,
  });
  return (
    <figure className="wr-chance" data-a="draw" style={step(order)}>
      <svg
        viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
        role="img"
        aria-label={`The win chance at each kickoff of week ${brk.week}: ${percent(peak.chance)} at the ${kickoffLabel(peak.kickoff)} kickoff, then a loss.`}
      >
        <defs>
          <linearGradient id={`wr-area-${brk.week}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="currentColor" stopOpacity="0.45" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line className="wr-grid" x1="0" x2={PLOT.width} y1={y(1)} y2={y(1)} />
        <line className="wr-grid" x1="0" x2={PLOT.width} y1={y(0.5)} y2={y(0.5)} />
        <line className="wr-base" x1="0" x2={PLOT.width} y1={y(0)} y2={y(0)} />
        <path
          className="wr-area"
          d={`${line(0, last)} L${x(last)} ${y(0)} L${x(0)} ${y(0)} Z`}
          fill={`url(#wr-area-${brk.week})`}
        />
        <path className="wr-climb" pathLength={1} d={line(0, peakIndex)} />
        <path className="wr-crash" pathLength={1} d={line(peakIndex, last)} />
        {values.map((chance, index) => (
          <circle
            key={index}
            className="wr-pt"
            data-peak={index === peakIndex}
            data-end={index === last}
            cx={x(index)}
            cy={y(chance)}
            r={index === peakIndex || index === last ? 5 : 3}
          />
        ))}
      </svg>
      <span className="wr-axis" style={{ top: `${((y(1) / PLOT.height) * 100).toFixed(2)}%` }}>
        100%
      </span>
      <span
        className="wr-tag wr-tag--peak"
        style={at(peakIndex)}
        data-edge={edgeOf(peakIndex, last)}
      >
        {percent(peak.chance)}
      </span>
      <span className="wr-tag wr-tag--end" style={at(last)} data-edge="end">
        Final · 0%
      </span>
    </figure>
  );
}

function edgeOf(index: number, last: number): "start" | "middle" | "end" {
  return index / last < 0.15 ? "start" : index / last > 0.85 ? "end" : "middle";
}

export function WeekLine({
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
  const scores = weeks.map((week) => week.score);
  const [low, high] = [Math.min(...scores), Math.max(...scores)];
  const width = 320;
  const height = 170;
  const x = (index: number) => 14 + (index * (width - 28)) / Math.max(1, weeks.length - 1);
  const y = (score: number) => 150 - ((score - low) / Math.max(1, high - low)) * 120;
  const line = weeks
    .map(
      (week, index) =>
        `${index === 0 ? "M" : "L"}${x(index).toFixed(1)} ${y(week.score).toFixed(1)}`,
    )
    .join(" ");
  const bestIndex = weeks.findIndex((week) => week.week === best.week);
  const worstIndex = weeks.findIndex((week) => week.week === worst.week);
  const last = weeks.length - 1;
  const place = (index: number) => ({
    left: `${((x(index) / width) * 100).toFixed(2)}%`,
    top: `${((y(weeks[index]!.score) / height) * 100).toFixed(2)}%`,
  });
  return (
    <figure className="wr-weeks" data-a="draw" style={step(order)}>
      <div className="wr-weeks-plot">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Your score each week. Best: week ${best.week}, ${points(best.score)}. Worst: week ${worst.week}, ${points(worst.score)}.`}
        >
          <defs>
            <linearGradient id="wr-weeks-area" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="currentColor" stopOpacity="0.4" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            className="wr-area"
            d={`${line} L${x(last)} ${height} L${x(0)} ${height} Z`}
            fill="url(#wr-weeks-area)"
          />
          <path className="wr-line" pathLength={1} d={line} />
          {weeks.map((week, index) => (
            <circle
              key={week.week}
              className="wr-dot"
              style={{ "--t": index } as CSSProperties}
              cx={x(index)}
              cy={y(week.score)}
              r={3.5}
            />
          ))}
          <circle className="wr-ring wr-ring--best" cx={x(bestIndex)} cy={y(best.score)} r={10} />
          <circle
            className="wr-ring wr-ring--worst"
            cx={x(worstIndex)}
            cy={y(worst.score)}
            r={10}
          />
        </svg>
        <span
          className="wr-tag wr-tag--best"
          style={place(bestIndex)}
          data-edge={edgeOf(bestIndex, last)}
        >
          Wk {best.week}
        </span>
        <span
          className="wr-tag wr-tag--worst"
          style={place(worstIndex)}
          data-edge={edgeOf(worstIndex, last)}
        >
          Wk {worst.week}
        </span>
      </div>
      <ol className="wr-wl" aria-label="Each week, won or lost">
        {weeks.map((week) => (
          <li
            key={week.week}
            data-won={week.won}
            aria-label={`Week ${week.week}: ${week.won ? "won" : "lost"}`}
          >
            {week.won ? "W" : "L"}
          </li>
        ))}
      </ol>
    </figure>
  );
}

export type Gap = { key: string; player: Player; gap: number; sub: string };

export function GapBars({ gaps, order }: { gaps: Gap[]; order: number }) {
  const shown = gaps.slice(0, MAX_ROWS);
  const most = Math.max(...shown.map((gap) => Math.abs(gap.gap)), 1);
  return (
    <ol className="wr-gaps" aria-label="Points above or below the projection">
      {shown.map((gap, index) => (
        <li key={gap.key} data-a="right" style={step(order + index)} data-up={gap.gap >= 0}>
          <Face player={gap.player} />
          <span className="wr-row-text">
            <span className="wr-row-name">{gap.player.name}</span>
            <span className="wr-row-sub">{gap.sub}</span>
          </span>
          <span className="wr-gap-track" aria-hidden>
            <span
              className="wr-gap-bar"
              style={{ width: `${((Math.abs(gap.gap) / most) * 50).toFixed(2)}%` }}
            />
          </span>
          <span className="wr-row-value">
            {gap.gap >= 0 ? "+" : "−"}
            {tenths(Math.abs(gap.gap))}
          </span>
        </li>
      ))}
    </ol>
  );
}

const SHOWN_GOT = 3;

export function TradeSwap({ trade, order }: { trade: Trade; order: number }) {
  return (
    <div className="wr-swap">
      {trade.sides.slice(0, 2).map((side, index) => {
        const extras = [
          side.picks > 0 ? `${side.picks} ${side.picks === 1 ? "pick" : "picks"}` : null,
          side.dollars > 0 ? `$${side.dollars} of bids` : null,
        ].filter(Boolean);
        const more = side.got.length - SHOWN_GOT;
        return (
          <div
            key={side.team.roster_id}
            data-a={index === 0 ? "left" : "right"}
            style={step(order + index)}
            className="wr-swap-side"
          >
            <p className="wr-swap-team">{side.team.team} got</p>
            <ul>
              {side.got.slice(0, SHOWN_GOT).map((got) => (
                <li key={got.player.player_id}>
                  <Face player={got.player} />
                  <span className="wr-swap-name">{got.player.name}</span>
                </li>
              ))}
              {more > 0 ? <li className="wr-swap-extra">and {more} more</li> : null}
              {extras.length > 0 ? <li className="wr-swap-extra">{extras.join(" · ")}</li> : null}
            </ul>
            <Roll value={tenths(side.starter_points)} className="wr-swap-total" />
            <span className="wr-swap-label">starter points after the trade</span>
          </div>
        );
      })}
    </div>
  );
}
