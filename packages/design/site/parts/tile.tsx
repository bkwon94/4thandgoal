/**
 * The tile: a small card with one number, its label above it, and an optional note under it. The page tone sits on a card or the page, and the hero tone sits on the raised surface of the hero.
 * A Trend tile adds a small chart of the same number from week 1 to the page week, after the Lime Metrics method.
 * Use it when: one number needs a label above it and an optional note.
 * Do not use it when: the content is a row or prose. Use `Card`.
 */
import { useId, type ReactNode } from "react";
import { STABLE_ID } from "../lib/stable-id";
import { cn } from "../lib/utils";

export type TrendPoint = { week: number; value: number };

export type TileTrend = {
  points: TrendPoint[];
  week: number;
  kind: "bars" | "step" | "dots";
  text: string;
};

type TileProps = {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  trend?: TileTrend;
  tone?: "page" | "hero";
  stable?: string;
  className?: string;
};

const TONES = {
  page: { box: "bg-raised text-ink", label: "text-mute", note: "text-ink-2" },
  hero: { box: "bg-chip-dark text-on-dark", label: "text-on-dark-muted", note: "text-on-dark-2" },
} as const;

const CHART_W = 100;
const CHART_H = 32;
const BAR_GAP = 0.27;

function Bars({ points, week }: { points: TrendPoint[]; week: number }) {
  const high = Math.max(...points.map((point) => point.value), 0);
  const width = CHART_W / (points.length + (points.length - 1) * BAR_GAP);
  return points.map((point, index) => {
    const height = high === 0 ? 0 : (point.value / high) * CHART_H;
    const lit = point.week === week;
    return (
      <rect
        key={point.week}
        data-week={point.week}
        data-value={point.value}
        data-lit={lit || undefined}
        x={index * width * (1 + BAR_GAP)}
        y={CHART_H - height}
        width={width}
        height={height}
        rx={1.5}
        className={lit ? "fill-accent" : "fill-current opacity-35"}
      />
    );
  });
}

function Step({ points, week }: { points: TrendPoint[]; week: number }) {
  const fadeId = useId();
  const values = points.map((point) => point.value);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const y = (value: number) =>
    high === low ? CHART_H / 2 : 2 + ((high - value) * (CHART_H - 4)) / (high - low);
  const step = CHART_W / points.length;
  const line = points
    .map(
      (point, index) =>
        `${index === 0 ? `M0 ${y(point.value)}` : `V${y(point.value)}`} H${(index + 1) * step}`,
    )
    .join(" ");
  const markIndex = points.findIndex((point) => point.week === week);
  return (
    <>
      <defs>
        <linearGradient id={fadeId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity={0.4} />
          <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
        </linearGradient>
      </defs>
      <path data-step d={`${line} V${CHART_H} H0 Z`} fill={`url(#${fadeId})`} />
      <path
        d={line}
        fill="none"
        strokeWidth={1.5}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        className="stroke-ink"
      />
      {markIndex >= 0 && (
        <line
          x1={markIndex * step}
          x2={(markIndex + 1) * step}
          y1={y(points[markIndex].value)}
          y2={y(points[markIndex].value)}
          strokeWidth={3}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          className="stroke-accent"
        />
      )}
    </>
  );
}

function Dots({ points, week }: { points: TrendPoint[]; week: number }) {
  const slot = CHART_W / points.length;
  return (
    <>
      <line
        x1={0}
        x2={CHART_W}
        y1={CHART_H / 2}
        y2={CHART_H / 2}
        strokeWidth={1}
        vectorEffect="non-scaling-stroke"
        className="stroke-current opacity-35"
      />
      {points
        .map((point, index) => ({ point, x: (index + 0.5) * slot }))
        .filter(({ point }) => point.value > 0)
        .map(({ point, x }) => {
          const lit = point.week === week;
          return (
            // WARNING: A circle stretches with the SVG, so a zero-length line with a round cap and non-scaling stroke draws each dot.
            <line
              key={point.week}
              data-week={point.week}
              data-value={point.value}
              data-lit={lit || undefined}
              x1={x}
              x2={x}
              y1={CHART_H / 2}
              y2={CHART_H / 2}
              strokeWidth={8}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              className={lit ? "stroke-accent" : "stroke-ink"}
            />
          );
        })}
    </>
  );
}

function TrendChart({ trend }: { trend: TileTrend }) {
  if (trend.points.length === 0) return null;
  return (
    <svg
      role="img"
      aria-label={trend.text}
      viewBox={`0 0 ${CHART_W} ${CHART_H}`}
      preserveAspectRatio="none"
      className="mt-sp-2 text-mute block h-8 w-full overflow-visible"
    >
      {trend.kind === "bars" && <Bars points={trend.points} week={trend.week} />}
      {trend.kind === "step" && <Step points={trend.points} week={trend.week} />}
      {trend.kind === "dots" && <Dots points={trend.points} week={trend.week} />}
    </svg>
  );
}

export function Tile({ label, value, note, trend, tone = "page", stable, className }: TileProps) {
  const colors = TONES[tone];
  return (
    <div
      className={cn("rounded-tile p-sp-4", colors.box, className)}
      {...(stable ? { [STABLE_ID]: stable } : {})}
    >
      <div
        className={cn(
          "text-meta tracking-caps font-mono leading-tight font-bold uppercase",
          colors.label,
        )}
      >
        {label}
      </div>
      <div className="mt-sp-1 text-stat leading-stat font-mono font-bold tabular-nums">{value}</div>
      {note !== undefined && (
        <div className={cn("mt-sp-1 text-meta leading-tight", colors.note)}>{note}</div>
      )}
      {trend && <TrendChart trend={trend} />}
    </div>
  );
}
