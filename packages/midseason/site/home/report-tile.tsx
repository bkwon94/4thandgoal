import type { Midseason } from "../schema/midseason-types";

// WARNING: axe gives no contrast verdict on a lone arrow glyph and the floor fails, so the arrow stays an SVG.
export function ReportTile({ report, href }: { report: Midseason; href: string }) {
  const { label, value, note } = report.tile;
  return (
    <a
      href={href}
      className="press group gap-x-sp-3 rounded-card border-rule bg-card p-sp-4 text-ink grid grid-cols-[minmax(0,1fr)_auto] items-center border no-underline"
    >
      <span className="gap-sp-1 flex min-w-0 flex-col">
        <span className="text-meta tracking-caps text-accent-ink font-mono leading-tight font-bold uppercase">
          {`${report.season} Midseason Report`}
        </span>
        <span className="text-meta tracking-caps text-mute font-mono leading-tight uppercase">
          {label}
        </span>
        <b className="text-score font-mono leading-tight tabular-nums">{value}</b>
        <span className="text-lead group-hover:text-accent-ink leading-tight">{note}</span>
      </span>
      <svg
        aria-hidden="true"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-mute"
      >
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </a>
  );
}
