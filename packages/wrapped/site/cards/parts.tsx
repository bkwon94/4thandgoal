import type { CSSProperties, ReactNode } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@cpc/design/ui/avatar";
import type { BadBreak, Player, PlayoffGame, Team, WeekScore } from "../schema/wrapped";
import { kickoffParts, points, tenths } from "./format";
import { headshotOf, largeHeadshotOf } from "./pictures";

export const MAX_ROWS = 4;

export type Motion =
  | "rise"
  | "drop"
  | "left"
  | "right"
  | "pop"
  | "slam"
  | "stamp"
  | "fade"
  | "deal"
  | "swing"
  | "lift"
  | "grow-x"
  | "grow-y"
  | "sink"
  | "draw"
  | "shake";

export function m(motion: Motion, at: number, style: CSSProperties = {}) {
  return { "data-m": motion, style: { "--d": `${Math.round(at)}ms`, ...style } as CSSProperties };
}

export function Hero({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={`wr-hero ${className ?? ""}`} data-hero>
      {children}
    </div>
  );
}

export function Roll({ value, at, className }: { value: string; at: number; className?: string }) {
  const digits = [...value];
  return (
    <span className={`wr-roll ${className ?? ""}`} style={{ "--d": `${at}ms` } as CSSProperties}>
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

function initialsOf(name: string): string {
  return name
    .split(" ")
    .filter((word) => /^[A-Za-z]/.test(word))
    .map((word) => word[0])
    .slice(0, 2)
    .join("");
}

export function Shot({ player, className }: { player: Player; className?: string }) {
  return (
    <span className={`wr-shot ${className ?? ""}`}>
      <Avatar className="wr-shot-pic">
        <AvatarImage src={largeHeadshotOf(player)} alt={player.name} className="wr-shot-img" />
        <AvatarFallback className="wr-shot-pic">
          <Avatar className="wr-shot-pic">
            <AvatarImage src={headshotOf(player)} alt={player.name} className="wr-shot-img" />
            <AvatarFallback className="wr-shot-initials" aria-hidden>
              {initialsOf(player.name)}
            </AvatarFallback>
          </Avatar>
        </AvatarFallback>
      </Avatar>
    </span>
  );
}

export function TeamMark({ team }: { team: Team }) {
  return (
    <span className="wr-mono" aria-hidden>
      {initialsOf(team.team) || team.team.slice(0, 1)}
    </span>
  );
}

export type Row = {
  key: string;
  lead?: ReactNode;
  mark: string;
  name: string;
  sub?: string;
  value: string;
};

export function Rows({ rows, at, label }: { rows: Row[]; at: number; label: string }) {
  return (
    <ol className="wr-rows" aria-label={label}>
      {rows.slice(0, MAX_ROWS).map((row, index) => (
        <li
          key={row.key}
          className="wr-row"
          {...m("deal", at + index * 260, {
            "--tilt": `${index % 2 === 0 ? -3 : 3}deg`,
          } as CSSProperties)}
        >
          <span className="wr-row-mark">{row.mark}</span>
          <span className="wr-row-main">
            {row.lead}
            <span className="wr-row-text">
              <span className="wr-row-name">{row.name}</span>
              {row.sub ? <span className="wr-row-sub">{row.sub}</span> : null}
            </span>
          </span>
          <span className="wr-row-value">{row.value}</span>
        </li>
      ))}
    </ol>
  );
}

export type Side = {
  name: string;
  value: string;
  note?: string;
  won?: boolean;
  lead?: ReactNode;
  extra?: ReactNode;
};

export function Versus({
  left,
  right,
  middle = "vs",
  at,
  children,
}: {
  left: Side;
  right: Side;
  middle?: string;
  at: number;
  children?: ReactNode;
}) {
  return (
    <Hero className="wr-vs">
      {[left, right].map((side, index) => (
        <div
          key={index}
          className="wr-vs-side"
          data-end={index === 1}
          data-won={side.won}
          {...m(index === 0 ? "left" : "right", at)}
        >
          {side.lead}
          <p className="wr-vs-name" data-block="hero">
            {side.name}
          </p>
          <p className="wr-vs-value" data-block="hero">
            {side.value}
          </p>
          {side.note ? (
            <p className="wr-vs-note" data-block="hero">
              {side.note}
            </p>
          ) : null}
          {side.extra}
        </div>
      ))}
      <span className="wr-vs-mid" aria-hidden {...m("pop", at + 420)}>
        {middle}
      </span>
      {children}
    </Hero>
  );
}

export type PathStep = {
  key: string;
  node: string;
  label: string;
  name: string;
  score: string;
  top?: boolean;
  won: boolean;
};

export function Path({
  head,
  steps,
  way,
  crown,
}: {
  head: ReactNode;
  steps: PathStep[];
  way: "up" | "down";
  crown?: boolean;
}) {
  const shown = steps.slice(0, MAX_ROWS);
  const at = (index: number) =>
    way === "up" ? 300 + (shown.length - 1 - index) * 480 : 300 + index * 480;
  const done = 300 + shown.length * 480;
  const headRow = way === "up" ? 1 : shown.length + 1;
  const rowOf = (index: number) => (way === "up" ? index + 2 : index + 1);
  return (
    <Hero className="wr-path">
      <div
        className="wr-path-grid"
        data-way={way}
        style={{ "--rows": shown.length } as CSSProperties}
      >
        <span className="wr-band" aria-hidden>
          <span
            className="wr-band-fill"
            {...m(way === "up" ? "grow-y" : "sink", 200, { "--dur": `${done}ms` } as CSSProperties)}
          />
        </span>
        <span className="wr-path-cap" aria-hidden style={{ gridRow: headRow }}>
          {crown ? <Crown at={done} /> : <span className="wr-path-pin" {...m("pop", done)} />}
        </span>
        <div
          className="wr-path-head"
          {...m(way === "up" ? "drop" : "rise", done - 100, { gridRow: headRow })}
        >
          {head}
        </div>
        {shown.map((step, index) => (
          <span
            key={`node-${step.key}`}
            className="wr-node"
            data-won={step.won}
            aria-hidden
            {...m("pop", at(index), { gridRow: rowOf(index) })}
          >
            <small>Wk</small>
            {step.node}
          </span>
        ))}
        {shown.map((step, index) => (
          <div
            key={step.key}
            className="wr-path-step"
            data-top={step.top}
            data-won={step.won}
            {...m(way === "up" ? "left" : "right", at(index) + 40, { gridRow: rowOf(index) })}
          >
            <span className="wr-path-label">{step.label}</span>
            <span className="wr-path-name">{step.name}</span>
            <span className="wr-path-score">{step.score}</span>
          </div>
        ))}
      </div>
    </Hero>
  );
}

function Crown({ at }: { at: number }) {
  return (
    <svg className="wr-crown" viewBox="0 0 48 36" aria-hidden {...m("stamp", at)}>
      <path
        className="wr-crown-body"
        d="M6 27 L3.5 10.5 L9 18.5 L13.5 5 L18.8 14.5 L24 2.5 L29.2 14.5 L34.5 5 L39 18.5 L44.5 10.5 L42 27 Z"
      />
      <rect className="wr-crown-band" x="5.5" y="26" width="37" height="7.5" rx="1.6" />
      <circle className="wr-crown-body" cx="3.5" cy="9.6" r="2.1" />
      <circle className="wr-crown-body" cx="13.5" cy="4.1" r="2.1" />
      <circle className="wr-crown-body" cx="24" cy="1.8" r="2.1" />
      <circle className="wr-crown-body" cx="34.5" cy="4.1" r="2.1" />
      <circle className="wr-crown-body" cx="44.5" cy="9.6" r="2.1" />
      <path className="wr-crown-gem" d="M24 26.9 L26.6 29.75 L24 32.6 L21.4 29.75 Z" />
    </svg>
  );
}

export function playoffStep(game: PlayoffGame, label: string, top: boolean): PathStep {
  return {
    key: String(game.week),
    node: String(game.week),
    label,
    name: `${game.won ? "Beat" : "Lost to"} ${game.opponent.team}`,
    score: `${points(game.score)}–${points(game.opponent_score)}`,
    top,
    won: game.won,
  };
}

export function collapseOf(breaks: BadBreak[]): BadBreak | null {
  return (
    breaks
      .filter((each) => each.collapse !== null && each.chances.length > 1)
      .sort((a, b) => b.collapse!.chance - a.collapse!.chance)[0] ?? null
  );
}

const PLOT = { width: 320, height: 200, top: 14, bottom: 190, left: 12, right: 308 };

function percent(chance: number): string {
  return `${tenths(chance * 100)}%`;
}

function place(x: number, y: number): CSSProperties {
  return {
    left: `${((x / PLOT.width) * 100).toFixed(2)}%`,
    top: `${((y / PLOT.height) * 100).toFixed(2)}%`,
  };
}

export function ChanceChart({ brk, who }: { brk: BadBreak; who: string }) {
  const peak = brk.collapse!;
  const values = [...brk.chances.map((point) => point.chance), 0];
  const last = values.length - 1;
  const peakIndex = Math.max(
    0,
    brk.chances.findIndex((point) => point.kickoff === peak.kickoff),
  );
  const x = (index: number) =>
    index === last
      ? PLOT.right - 4
      : PLOT.left + 6 + (index * (PLOT.right - 70 - PLOT.left)) / Math.max(1, last - 1);
  const y = (chance: number) => PLOT.bottom - chance * (PLOT.bottom - PLOT.top);
  const line = (from: number, to: number) =>
    values
      .slice(from, to + 1)
      .map(
        (chance, index) =>
          `${index === 0 ? "M" : "L"}${x(from + index).toFixed(1)} ${y(chance).toFixed(1)}`,
      )
      .join(" ");
  const climb = 300;
  const climbMs = 1500;
  const crashAt = climb + climbMs + 500;
  const kick = kickoffParts(peak.kickoff);
  return (
    <Hero className="wr-chance">
      <p className="wr-chance-big" {...m("pop", crashAt - 300)}>
        <span className="sr-only">{`${percent(peak.chance)} win chance`}</span>
        <span aria-hidden>{tenths(peak.chance * 100)}</span>
        <span className="wr-chance-pct" aria-hidden>
          %
        </span>
        <i className="wr-strike" aria-hidden {...m("grow-x", crashAt + 360)} />
      </p>
      <p className="wr-chance-when" {...m("fade", crashAt - 200)}>
        {who} win chance at the {kick.day} {kick.time} kickoff, up {points(peak.lead)}
      </p>
      <figure className="wr-chance-plot" {...m("shake", crashAt + 260)}>
        <svg
          viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={`The win chance at each kickoff of week ${brk.week}: ${percent(peak.chance)} at the ${kick.day} ${kick.time} kickoff, then a loss.`}
        >
          <line className="wr-grid" x1="0" x2={PLOT.width} y1={y(0.5)} y2={y(0.5)} />
          <line className="wr-base" x1="0" x2={PLOT.width} y1={y(0)} y2={y(0)} />
          <path
            className="wr-hope"
            d={`${line(0, peakIndex)} L${x(peakIndex)} ${y(0)} L${x(0)} ${y(0)} Z`}
            {...m("fade", climb + climbMs)}
          />
          <path
            className="wr-lost"
            d={`${line(peakIndex, last)} L${x(peakIndex)} ${y(0)} Z`}
            {...m("fade", crashAt + 200)}
          />
          <path
            className="wr-climb"
            pathLength={1}
            d={line(0, peakIndex)}
            {...m("draw", climb, { "--dur": `${climbMs}ms` } as CSSProperties)}
          />
          <path
            className="wr-crash"
            pathLength={1}
            d={line(peakIndex, last)}
            {...m("draw", crashAt, { "--dur": "260ms" } as CSSProperties)}
          />
        </svg>
        {values.map((chance, index) => (
          <span
            key={index}
            className="wr-pt"
            data-peak={index === peakIndex}
            data-end={index === last}
            aria-hidden
            {...m(
              "pop",
              index === last ? crashAt + 240 : climb + (index / Math.max(1, peakIndex)) * climbMs,
              place(x(index), y(chance)),
            )}
          />
        ))}
        <span className="wr-axis-half" aria-hidden style={place(PLOT.right, y(0.5))}>
          50%
        </span>
        <span
          className="wr-tag-end"
          aria-hidden
          {...m("fade", crashAt + 260, place(x(last), y(0)))}
        >
          Final
        </span>
      </figure>
      <p className="wr-chance-axis">Win chance at each kickoff of week {brk.week}</p>
    </Hero>
  );
}

export function MarginBars({ breaks }: { breaks: BadBreak[] }) {
  const shown = breaks.filter((each) => !each.won).sort((a, b) => a.week - b.week);
  const most = Math.max(...shown.map((each) => Math.abs(each.margin)), 1);
  const closest = shown.reduce<BadBreak | null>(
    (best, each) => (best === null || Math.abs(each.margin) < Math.abs(best.margin) ? each : best),
    null,
  );
  return (
    <Hero className="wr-margins">
      <div
        className="wr-margins-plot"
        role="img"
        aria-label={`Each bad break you lost, by its margin. The closest: week ${closest?.week}, by ${points(Math.abs(closest?.margin ?? 0))}.`}
      >
        {shown.map((each, index) => (
          <span
            key={each.week}
            className="wr-margin"
            data-closest={each === closest}
            style={{ "--h": (Math.abs(each.margin) / most).toFixed(3) } as CSSProperties}
            aria-hidden
          >
            <span className="wr-margin-week">Wk {each.week}</span>
            <span className="wr-margin-well">
              <span className="wr-margin-bar" {...m("sink", 300 + index * 140)} />
            </span>
            <span className="wr-margin-value" {...m("fade", 700 + index * 140)}>
              {tenths(Math.abs(each.margin))}
            </span>
          </span>
        ))}
      </div>
      <p className="wr-margins-key">Each bar is one loss, as deep as its margin</p>
    </Hero>
  );
}

export function WeekLine({
  weeks,
  best,
  worst,
}: {
  weeks: WeekScore[];
  best: WeekScore;
  worst: WeekScore;
}) {
  const scores = weeks.map((week) => week.score);
  const [low, high] = [Math.min(...scores), Math.max(...scores)];
  const x = (index: number) =>
    PLOT.left + 8 + (index * (PLOT.right - PLOT.left - 16)) / Math.max(1, weeks.length - 1);
  const y = (score: number) =>
    PLOT.bottom - 14 - ((score - low) / Math.max(1, high - low)) * (PLOT.bottom - PLOT.top - 50);
  const line = weeks
    .map(
      (week, index) =>
        `${index === 0 ? "M" : "L"}${x(index).toFixed(1)} ${y(week.score).toFixed(1)}`,
    )
    .join(" ");
  const bestIndex = weeks.findIndex((week) => week.week === best.week);
  const worstIndex = weeks.findIndex((week) => week.week === worst.week);
  const drawMs = 1800;
  const share = (index: number) => index / Math.max(1, weeks.length - 1);
  const edge = (index: number) =>
    share(index) < 0.25 ? "start" : share(index) > 0.75 ? "end" : "middle";
  return (
    <Hero className="wr-weeks">
      <figure className="wr-weeks-plot">
        <svg
          viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={`Your score each week. Peak: week ${best.week}, ${points(best.score)}. Floor: week ${worst.week}, ${points(worst.score)}.`}
        >
          <path
            className="wr-weeks-area"
            d={`${line} L${x(weeks.length - 1)} ${y(low)} L${x(0)} ${y(low)} Z`}
            {...m("fade", 300 + drawMs)}
          />
          <path
            className="wr-weeks-line"
            pathLength={1}
            d={line}
            {...m("draw", 300, { "--dur": `${drawMs}ms` } as CSSProperties)}
          />
        </svg>
        {weeks.map((week, index) => (
          <span
            key={week.week}
            className="wr-week-dot"
            data-won={week.won}
            data-mark={index === bestIndex ? "peak" : index === worstIndex ? "floor" : undefined}
            aria-hidden
            {...m("pop", 300 + share(index) * drawMs, place(x(index), y(week.score)))}
          />
        ))}
        {[
          { index: bestIndex, week: best, name: "Peak" },
          { index: worstIndex, week: worst, name: "Floor" },
        ].map(({ index, week, name }) => (
          <span
            key={name}
            className="wr-week-tag"
            data-mark={name.toLowerCase()}
            data-edge={edge(index)}
            {...m(
              "pop",
              300 + drawMs + (name === "Peak" ? 100 : 450),
              place(x(index), y(week.score)),
            )}
          >
            <b>{points(week.score)}</b>
            <small>
              {name}, week {week.week}
            </small>
          </span>
        ))}
      </figure>
      <p className="wr-weeks-key">Your score in each week, wins in the solid dots</p>
    </Hero>
  );
}

export type Gap = { key: string; player: Player; gap: number; sub: string };

export function GapBars({ gaps }: { gaps: Gap[] }) {
  const shown = gaps.slice(0, MAX_ROWS);
  const most = Math.max(...shown.map((gap) => Math.abs(gap.gap)), 1);
  return (
    <Hero className="wr-gaps">
      <ol className="wr-gap-list" aria-label="Points above or below the projection">
        {shown.map((gap, index) => (
          <li key={gap.key} className="wr-gap" data-up={gap.gap >= 0}>
            <span className="wr-gap-who" {...m("fade", 200 + index * 240)}>
              <Shot player={gap.player} className="wr-face" />
              <span className="wr-gap-text">
                <span className="wr-gap-name">{gap.player.name}</span>
                <span className="wr-gap-sub">{gap.sub}</span>
              </span>
            </span>
            <span className="wr-gap-track" aria-hidden>
              <span
                className="wr-gap-bar"
                {...m("grow-x", 420 + index * 240, {
                  "--w": (Math.abs(gap.gap) / most).toFixed(3),
                } as CSSProperties)}
              />
              <span className="wr-gap-value" {...m("fade", 900 + index * 240)}>
                {gap.gap >= 0 ? "+" : "−"}
                {tenths(Math.abs(gap.gap))}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </Hero>
  );
}

export function BigNumber({
  value,
  unit,
  sub,
  at = 200,
  motion = "slam",
}: {
  value: string;
  unit: ReactNode;
  sub?: ReactNode;
  at?: number;
  motion?: Motion;
}) {
  return (
    <div className="wr-big">
      <p className="wr-big-unit" {...m("fade", at + 500)}>
        {unit}
      </p>
      <p className="wr-big-num" {...m(motion, at, { "--len": value.length } as CSSProperties)}>
        <Roll value={value} at={at} />
      </p>
      {sub ? (
        <p className="wr-big-sub" {...m("rise", at + 900)}>
          {sub}
        </p>
      ) : null}
    </div>
  );
}

export function PlayerHero({
  player,
  value,
  unit,
  tag,
  meta,
}: {
  player: Player;
  value: string;
  unit: string;
  tag?: string;
  meta: string;
}) {
  return (
    <Hero className="wr-ph">
      <div className="wr-ph-stage">
        <span className="wr-ph-shot" {...m("lift", 150)}>
          <Shot player={player} className="wr-ph-img" />
        </span>
        {tag ? (
          <span className="wr-ph-tag" {...m("stamp", 1700)}>
            {tag}
          </span>
        ) : null}
        <div className="wr-ph-stat">
          <p className="wr-ph-unit" {...m("fade", 1200)}>
            {unit}
          </p>
          <p className="wr-ph-num" {...m("slam", 800, { "--len": value.length } as CSSProperties)}>
            <Roll value={value} at={800} />
          </p>
        </div>
      </div>
      <div className="wr-ph-band" {...m("rise", 60)}>
        <p className="wr-ph-name">{player.name}</p>
        <p className="wr-ph-meta">{meta}</p>
      </div>
    </Hero>
  );
}

const COUNT_INSIDE = 24;

export function LeagueBars({
  values,
  yours,
  average,
  show,
  counted = false,
}: {
  values: { roster_id: number; value: number }[];
  yours: number | null;
  average: number;
  show: (value: number) => string;
  counted?: boolean;
}) {
  const bars = values.toSorted((a, b) => b.value - a.value || a.roster_id - b.roster_id);
  const all = [0, average, ...bars.map((bar) => bar.value)];
  const [low, high] = [Math.min(...all), Math.max(...all)];
  const at = (value: number) => ((value - low) / (high - low || 1)) * 100;
  const counts = counted ? ` Their counts: ${bars.map((bar) => bar.value).join(", ")}.` : "";
  const below = counted
    ? Math.max(
        0,
        bars.findIndex((bar) => bar.value < average),
      )
    : 0;
  return (
    <figure
      className="wr-league"
      data-counted={counted || undefined}
      aria-label={`Each bar is one manager, high to low.${counts} League average ${show(average)}.`}
    >
      <div className="wr-league-plot" aria-hidden style={{ "--n": bars.length } as CSSProperties}>
        {bars.map((bar, index) => (
          <span
            key={bar.roster_id}
            className="wr-league-bar"
            data-yours={bar.roster_id === yours}
            {...m("grow-y", 900 + index * 60, {
              "--x": index,
              bottom: `${Math.min(at(0), at(bar.value))}%`,
              height: `max(3px, ${Math.abs(at(bar.value) - at(0))}%)`,
            } as CSSProperties)}
          >
            {counted ? (
              <span
                className="wr-league-count"
                data-out={at(bar.value) - at(0) < COUNT_INSIDE || undefined}
                {...m("fade", 1500 + index * 60)}
              >
                {bar.value}
              </span>
            ) : null}
          </span>
        ))}
        <span
          className="wr-league-avg"
          {...m("fade", 1800, {
            bottom: `${at(average)}%`,
            left: below > 0 ? `calc(${below} * 100% / var(--n))` : undefined,
          })}
        />
        {counted ? (
          <span
            className="wr-league-avg-key"
            {...m("fade", 1800, {
              bottom: `${at(average)}%`,
              width: `max(calc(${bars.length - below} * 100% / var(--n)), 7em)`,
            })}
          >
            League average {show(average)}
          </span>
        ) : null}
      </div>
      {counted ? null : (
        <figcaption className="wr-league-key" {...m("fade", 1800)}>
          Each bar is one manager. The line is the league average, {show(average)}.
        </figcaption>
      )}
    </figure>
  );
}
