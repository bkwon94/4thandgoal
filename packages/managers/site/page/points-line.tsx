"use client";

import { motion, type Variants } from "framer-motion";
import { type ReactNode, useId } from "react";
import { VIEW_MARGIN } from "@cpc/design/parts/reveal";
import { count } from "@cpc/design/format/format";
import { useMotionOff } from "@cpc/design/hooks/use-motion-off";
import { DURATION, EASE_OUT, INSTANT } from "@cpc/design/lib/motion";
import { cn } from "@cpc/design/lib/utils";
import type { SeasonWeek } from "../schema/manager-types";
import { mediansOf } from "./medians";

const WIDTH = 600;
const HEIGHT = 160;
const PAD_X = 8;
const PAD_Y = 10;
const MASK_STROKE = 6;

function summary(weeks: SeasonWeek[], medians: number[] | null): string {
  const wins = weeks.filter((week) => week.won === true).length;
  const losses = weeks.filter((week) => week.won === false).length;
  const results = `Weeks ${weeks[0].week} to ${weeks.at(-1)!.week}: ${count(wins, "win", "wins")}, ${count(losses, "loss", "losses")}.`;
  if (medians === null) return results;
  const above = weeks.filter((week, i) => week.points > medians[i]).length;
  return `${results} Above the median in ${above} of ${weeks.length}.`;
}

function pathOf(points: [number, number][]): string {
  return points
    .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(" ");
}

function drawOf(off: boolean): Variants {
  return {
    start: { pathLength: 0 },
    drawn: {
      pathLength: 1,
      transition: off ? INSTANT : { duration: DURATION.reveal, ease: EASE_OUT },
    },
  };
}

function dotOf(off: boolean, i: number, total: number): Variants {
  const delay = total === 1 ? 0 : (i * DURATION.reveal) / (total - 1);
  return {
    start: { opacity: 0 },
    drawn: {
      opacity: 1,
      transition: off ? INSTANT : { duration: DURATION.dot, ease: EASE_OUT, delay },
    },
  };
}

function Sample({ children }: { children: ReactNode }) {
  return (
    <svg aria-hidden viewBox="0 0 16 10" className="h-sp-3 w-sp-5 block flex-none overflow-visible">
      {children}
    </svg>
  );
}

function Legend({ median }: { median: boolean }) {
  const all = [
    {
      label: "Points",
      sample: <line x1={0} y1={5} x2={16} y2={5} strokeWidth={1.5} className="stroke-ink" />,
    },
    {
      label: "League Median",
      sample: (
        <line
          x1={0}
          y1={5}
          x2={16}
          y2={5}
          strokeWidth={1}
          strokeDasharray="4 3"
          className="stroke-mute"
        />
      ),
    },
    {
      label: "Win",
      sample: <circle cx={8} cy={5} r={4} strokeWidth={1.5} className="fill-ink stroke-ink" />,
    },
    {
      label: "Loss",
      sample: <circle cx={8} cy={5} r={4} strokeWidth={1.5} className="fill-page stroke-ink" />,
    },
  ];
  const keys = median ? all : all.filter(({ label }) => label !== "League Median");
  return (
    <ul
      aria-label="Legend"
      className="mt-sp-2 gap-x-sp-4 gap-y-sp-1 text-meta text-mute m-0 flex list-none flex-wrap p-0"
    >
      {keys.map(({ label, sample }) => (
        <li key={label} className="gap-sp-1 flex items-center">
          <Sample>{sample}</Sample>
          {label}
        </li>
      ))}
    </ul>
  );
}

export function PointsLine({ weeks }: { weeks: SeasonWeek[] }) {
  const titleId = useId();
  const descId = useId();
  const maskId = useId();
  const off = useMotionOff();
  if (weeks.length === 0) return null;

  const medians = mediansOf(weeks);
  const values = [...weeks.map((week) => week.points), ...(medians ?? [])];
  const low = Math.min(...values);
  const high = Math.max(...values);
  const x = (i: number) =>
    weeks.length === 1 ? WIDTH / 2 : PAD_X + (i * (WIDTH - 2 * PAD_X)) / (weeks.length - 1);
  const y = (v: number) =>
    high === low ? HEIGHT / 2 : PAD_Y + ((high - v) * (HEIGHT - 2 * PAD_Y)) / (high - low);
  const team = weeks.map((week, i): [number, number] => [x(i), y(week.points)]);
  const median = medians?.map((value, i): [number, number] => [x(i), y(value)]) ?? null;
  const first = weeks[0].week;
  const last = weeks.at(-1)!.week;

  const watch = !off && typeof IntersectionObserver !== "undefined";
  const play = watch
    ? { whileInView: "drawn", viewport: { once: true, margin: VIEW_MARGIN } }
    : { animate: "drawn" };

  return (
    <div>
      <motion.svg
        initial="start"
        {...play}
        role="img"
        aria-labelledby={titleId}
        aria-describedby={descId}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="block h-auto w-full overflow-visible"
      >
        <title id={titleId}>
          {median ? "Points per week against the league median" : "Points per week"}
        </title>
        <desc id={descId}>{summary(weeks, medians)}</desc>
        {median && (
          <path
            data-median
            d={pathOf(median)}
            fill="none"
            strokeWidth={1}
            strokeDasharray="4 3"
            vectorEffect="non-scaling-stroke"
            className="stroke-mute"
          />
        )}
        {
          // WARNING: Browsers scale the dash of a non-scaling stroke to the screen, so the mask path must not set vectorEffect or the draw stops short.
        }
        <mask id={maskId} maskUnits="userSpaceOnUse">
          <motion.path
            data-draw
            variants={drawOf(off)}
            d={pathOf(team)}
            fill="none"
            stroke="white"
            strokeWidth={MASK_STROKE}
          />
        </mask>
        <path
          d={pathOf(team)}
          mask={`url(#${maskId})`}
          fill="none"
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
          className="stroke-ink"
        />
        {weeks.map((week, i) => {
          const result = week.won === null ? "none" : week.won ? "win" : "loss";
          return (
            <motion.circle
              key={week.week}
              data-reveal
              variants={dotOf(off, i, weeks.length)}
              data-result={result}
              cx={team[i][0]}
              cy={team[i][1]}
              r={result === "none" ? 3 : 5}
              strokeWidth={1.5}
              vectorEffect="non-scaling-stroke"
              className={cn(
                result === "win" && "fill-ink stroke-ink",
                result === "loss" && "fill-page stroke-ink",
                result === "none" && "fill-page stroke-mute",
              )}
            />
          );
        })}
      </motion.svg>
      <div aria-hidden className="mt-sp-1 text-meta text-mute flex justify-between tabular-nums">
        <span>{`Week ${first}`}</span>
        {last !== first && <span>{`Week ${last}`}</span>}
      </div>
      <Legend median={median !== null} />
    </div>
  );
}
