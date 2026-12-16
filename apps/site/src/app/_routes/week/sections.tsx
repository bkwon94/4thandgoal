/**
 * The sections of each week edition. A section has its id, its rail label, its show rule, and its component.
 * An edition is an ordered list of sections, and the page and the chapter rail read the same list.
 */
import { Fragment, type ReactNode } from "react";
import { ChapterRail, type RailChapter } from "@cpc/design/parts/chapter-rail";
import { PageColumn } from "@cpc/design/parts/page-column";
import { AllMatchups } from "@cpc/week/chapters/all-matchups";
import { Awards } from "@cpc/week/chapters/awards";
import { BracketChapter, bracketChapterId } from "@cpc/week/chapters/bracket";
import { Champion } from "@cpc/week/chapters/champion";
import { FinalPlaces } from "@cpc/week/chapters/final-places";
import { GameChanger } from "@cpc/week/chapters/game-changer";
import { MatchupOfTheWeek } from "@cpc/week/chapters/matchup-of-the-week";
import { MedianGame } from "@cpc/week/chapters/median-game";
import { NextWeek } from "@cpc/week/chapters/next-week";
import { PlayoffHead } from "@cpc/week/chapters/playoff-head";
import { PositionLeaders } from "@cpc/week/chapters/position-leaders";
import { Standings } from "@cpc/week/chapters/standings";
import { Trades } from "@cpc/week/chapters/trades";
import { WeekNumbers } from "@cpc/week/chapters/week-numbers";
import type { WeekTrends } from "@cpc/week/chapters/week-trends";
import { playoffRound, weekGameNames } from "@cpc/week/parts/bracket-model";
import { matchupScene } from "@cpc/week/parts/matchup-scene";
import type { WeekPage } from "@cpc/week/schema/week-types";

export type Edition = NonNullable<WeekPage["edition"]>;

export type SectionContext = {
  page: WeekPage;
  managersHref: string | null;
  trends: WeekTrends | null;
};

/* A section with a null label renders on the page and has no rail link, such as the four numbers. */
export type WeekSection = {
  id: string;
  label: string | null;
  show: (context: SectionContext) => boolean;
  render: (context: SectionContext) => ReactNode;
};

const always = () => true;

const motw: WeekSection = {
  id: "motw",
  label: "Matchup of the Week",
  show: ({ page }) => page.pick !== null,
  render: ({ page }) =>
    page.pick && (
      <MatchupOfTheWeek
        week={page.week}
        dates={page.dates}
        publishDate={page.publish_date}
        pick={page.pick}
        avatars={page.avatars}
        headshots={page.headshots}
        blurb={page.blurbs.motw ?? ""}
        // The hero of the Matchup is the first hero of the page, so it draws the scene of the week (decision 07).
        scene={matchupScene({ ...page, pick: page.pick })}
      />
    ),
};

const numbers: WeekSection = {
  id: "numbers",
  label: null,
  show: always,
  render: ({ page, trends }) => (
    <WeekNumbers
      matchups={page.matchups}
      median={page.median}
      gameChanger={page.game_changer}
      trends={trends}
    />
  ),
};

const matchups: WeekSection = {
  id: "matchups",
  label: "Every game",
  show: ({ page }) => page.matchups.length > 0,
  render: ({ page, managersHref }) => (
    <AllMatchups matchups={page.matchups} avatars={page.avatars} managersHref={managersHref} />
  ),
};

const gameChanger: WeekSection = {
  id: "game-changer",
  label: "Game Changer",
  show: ({ page }) => page.game_changer !== null,
  render: ({ page }) =>
    page.game_changer && (
      <GameChanger
        gameChanger={page.game_changer}
        headshots={page.headshots}
        blurb={page.blurbs.game_changer}
      />
    ),
};

const awards: WeekSection = {
  id: "awards",
  label: "Awards",
  show: always,
  render: ({ page }) => (
    <Awards awards={page.awards} headshots={page.headshots} blurb={page.blurbs.awards} />
  ),
};

const leaders: WeekSection = {
  id: "leaders",
  label: "Position leaders",
  show: ({ page }) => page.leaders.length > 0,
  render: ({ page }) => (
    <PositionLeaders
      leaders={page.leaders}
      headshots={page.headshots}
      blurb={page.blurbs.position_leaders}
    />
  ),
};

const trades: WeekSection = {
  id: "trades",
  label: "Trades",
  show: ({ page }) => page.trades.length > 0,
  render: ({ page, managersHref }) => (
    <Trades trades={page.trades} avatars={page.avatars} managersHref={managersHref} />
  ),
};

const median: WeekSection = {
  id: "median",
  label: "The median game",
  show: ({ page }) => page.median !== null,
  render: ({ page }) => (
    <MedianGame median={page.median} avatars={page.avatars} blurb={page.blurbs.median} />
  ),
};

const standings: WeekSection = {
  id: "standings",
  label: "Standings",
  show: always,
  render: ({ page, managersHref }) => (
    <Standings
      table={page.table ?? []}
      avatars={page.avatars}
      managersHref={managersHref}
      hasMedianGame={page.median !== null}
    />
  ),
};

const nextWeek: WeekSection = {
  id: "next-week",
  label: "Next week",
  show: always,
  render: ({ page }) => (
    <NextWeek
      week={page.week}
      games={page.next}
      avatars={page.avatars}
      blurb={page.blurbs.next_week}
    />
  ),
};

/* The last playoff week has no next week, so its Next week shows only with a game. Each card names its game. */
const playoffNextWeek: WeekSection = {
  ...nextWeek,
  show: ({ page }) => page.next.length > 0,
  render: ({ page }) => (
    <NextWeek
      week={page.week}
      games={page.next}
      avatars={page.avatars}
      blurb={page.blurbs.next_week}
      gameNames={
        page.bracket
          ? weekGameNames(page.bracket, page.week + 1, Object.keys(page.teams).length)
          : {}
      }
    />
  ),
};

const teamCount = (page: WeekPage) => Object.keys(page.teams).length;

/* The head of a playoff week before its champion: the week and the round as the title of the page. */
const playoffHead: WeekSection = {
  id: "playoff-head",
  label: null,
  show: ({ page }) => !page.champion && playoffRound(page) !== null,
  render: ({ page }) => (
    <PlayoffHead week={page.week} dates={page.dates} round={playoffRound(page) ?? ""} />
  ),
};

const champion: WeekSection = {
  id: "champion",
  label: "Champion",
  show: ({ page }) => Boolean(page.champion),
  render: ({ page }) =>
    page.champion && (
      <Champion
        season={page.season}
        week={page.week}
        champion={page.champion}
        avatars={page.avatars}
      />
    ),
};

function bracketSection(kind: "winners" | "losers"): WeekSection {
  return {
    id: bracketChapterId(kind),
    label: kind === "winners" ? "Winners bracket" : "Toilet bowl",
    show: ({ page }) => (page.bracket?.[kind].length ?? 0) > 0,
    render: ({ page }) =>
      page.bracket && (
        <BracketChapter
          kind={kind}
          rounds={page.bracket[kind]}
          week={page.week}
          teams={teamCount(page)}
          avatars={page.avatars}
          matchups={page.matchups}
          fees={kind === "losers" ? page.fees : undefined}
        />
      ),
  };
}

const places: WeekSection = {
  id: "places",
  label: "Final places",
  show: ({ page }) => (page.places?.length ?? 0) > 0,
  render: ({ page }) =>
    page.places && (
      <FinalPlaces
        season={page.season}
        places={page.places}
        avatars={page.avatars}
        fees={page.fees}
      />
    ),
};

/* The tile of a package, such as the Sim tile, as a section. A week with no data for it has no tile. */
export function tileSection({
  chapter,
  tile,
}: {
  chapter: RailChapter;
  tile: ReactNode;
}): WeekSection {
  return { id: chapter.id, label: chapter.label, show: always, render: () => tile };
}

/* The sections of each edition, in the order of the page. The tiles of the packages sit after Standings. */
export const EDITIONS: Record<Edition, (tiles: WeekSection[]) => WeekSection[]> = {
  regular: (tiles) => [
    motw,
    numbers,
    matchups,
    gameChanger,
    awards,
    leaders,
    trades,
    median,
    standings,
    ...tiles,
    nextWeek,
  ],
  /* Weeks 15 and 16 open with the winners bracket. Week 17 opens with the champion and ends with the final places. */
  playoff: () => [
    playoffHead,
    champion,
    bracketSection("winners"),
    bracketSection("losers"),
    gameChanger,
    awards,
    leaders,
    playoffNextWeek,
    places,
  ],
};

export function EditionColumn({
  sections,
  context,
  footer,
}: {
  sections: WeekSection[];
  context: SectionContext;
  footer: ReactNode;
}) {
  const shown = sections.filter((section) => section.show(context));
  const chapters = shown.flatMap(({ id, label }) => (label === null ? [] : [{ id, label }]));
  return (
    <PageColumn rail={<ChapterRail chapters={chapters} />}>
      {/* The hero and the four numbers rise in on load. Each chapter below rises in once as it enters the view.
          From the rail tier Next week fills the view under the top band, so a jump to it puts its heading in the band of the rail. */}
      <div className="gap-sp-6 px-gutter pt-sp-4 pb-sp-6 tablet:px-0 rail:[&>#next-week]:min-h-[calc(100dvh-var(--spacing-band-height))] flex flex-col">
        {shown.map((section) => (
          <Fragment key={section.id}>{section.render(context)}</Fragment>
        ))}
        {footer}
      </div>
    </PageColumn>
  );
}
