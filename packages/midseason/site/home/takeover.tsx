import { oneDecimal, ordinal } from "@cpc/design/format/format";
import { Hero } from "@cpc/design/parts/hero";
import { Rise } from "@cpc/design/parts/rise";
import { Tile } from "@cpc/design/parts/tile";
import type { Midseason } from "../schema/midseason-types";
import { fullRecord } from "../report/numbers";

export const takeoverOn = (report: Midseason, latestWeek: number) =>
  latestWeek <= report.takeover_end_week;

export function Takeover({ report, href }: { report: Midseason; href: string }) {
  const { leaders, record_leader: top } = report.opener.facts;
  return (
    <Hero
      label={`${report.season} Midseason Report`}
      eyebrow={`${report.season} Midseason Report // Week ${report.week}`}
      title={report.opener.title}
      level={2}
      stats={
        <Rise step={1} className="tablet:min-w-max w-full">
          <ol
            aria-label="Title odds"
            className="gap-sp-2 tablet:grid-cols-3 m-0 grid list-none grid-cols-1 p-0"
          >
            {leaders.map((leader) => (
              <li key={leader.roster_id}>
                <Tile
                  tone="hero"
                  label="Title odds"
                  value={`${oneDecimal(leader.title_odds)}%`}
                  note={leader.name}
                />
              </li>
            ))}
          </ol>
          <Tile
            tone="hero"
            label="Record leader"
            value={top.title_odds === null ? "No odds" : `${oneDecimal(top.title_odds)}%`}
            note={`${top.name}, ${fullRecord(top.wins, top.losses, top.ties)}${top.title_rank === null ? "" : `, ${ordinal(top.title_rank)} in title odds`}`}
            className="mt-sp-2"
          />
        </Rise>
      }
      action={
        <Rise step={2} className="tablet:w-auto w-full">
          <a
            href={href}
            className="press min-h-touch rounded-pill bg-accent px-sp-6 text-body text-on-dark flex items-center justify-center text-center font-bold no-underline"
          >
            Read the Midseason Report
          </a>
        </Rise>
      }
    />
  );
}
