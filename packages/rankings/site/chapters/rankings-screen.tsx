import type { ComponentProps } from "react";
import { TopBand } from "@cpc/design/shell/top-band";
import { PageColumn } from "@cpc/design/parts/page-column";
import { Blurb } from "@cpc/design/parts/blurb";
import { Chapter } from "@cpc/design/parts/chapter";
import { Label } from "@cpc/design/parts/label";
import type { Rankings } from "../schema/rankings-types";
import { PowerRankings } from "./power-rankings";

type ShellValues = Pick<ComponentProps<typeof TopBand>, "title" | "brand" | "menu">;

export function RankingsScreen({
  rankings,
  avatars,
  managersHref,
  finalWeek = null,
  shell,
  pageHref,
}: {
  rankings: Rankings | null;
  avatars: Readonly<Record<string, string>>;
  managersHref: string | null;
  finalWeek?: number | null;
  shell: ShellValues;
  pageHref: string;
}) {
  if (!rankings || rankings.weeks.length === 0) {
    return (
      <>
        <TopBand {...shell} pageHref={pageHref} />
        <PageColumn>
          <Chapter>
            <Label heading>Power Rankings</Label>
            <Blurb>No power rankings are published yet.</Blurb>
          </Chapter>
        </PageColumn>
      </>
    );
  }
  return (
    <>
      <TopBand {...shell} pageHref={pageHref} />
      <PageColumn>
        <PowerRankings
          weeks={rankings.weeks}
          avatars={avatars}
          managersHref={managersHref}
          finalWeek={finalWeek}
        />
      </PageColumn>
    </>
  );
}
