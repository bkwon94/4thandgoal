import { num } from "@cpc/design/format/format";
import { cn } from "@cpc/design/lib/utils";
import { Hero } from "@cpc/design/parts/hero";
import type { HeroScene } from "@cpc/design/parts/scene-math";
import { PhotoFrame } from "@cpc/design/parts/photo-frame";
import { Rise } from "@cpc/design/parts/rise";
import type { AvatarMap, HeadshotMap, MatchupSide, Pick } from "../schema/week-types";
import { Avatar } from "@cpc/league/avatar";
import { avatarSrc } from "@cpc/league/images";
import { ShareBar, shareOf } from "../parts/share-bar";
import { photoOf } from "../parts/photo";
import { textId } from "@cpc/design/lib/stable-id";

const twoDigits = (week: number) => String(week).padStart(2, "0");

function topLine(side: MatchupSide): string | null {
  return side.top ? `${side.top.name} · ${side.top.position} · ${num(side.top.points)}` : null;
}

export function TeamRow({
  side,
  avatars,
  lead,
  withTop = true,
}: {
  side: MatchupSide;
  avatars: AvatarMap;
  lead: boolean;
  withTop?: boolean;
}) {
  const top = withTop ? topLine(side) : null;
  return (
    <div className="gap-sp-3 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center">
      <Avatar src={avatarSrc(avatars, side.team.roster_id)} />
      <div className="min-w-0">
        <div
          className={cn(
            "text-lead w-fit leading-tight",
            lead ? "text-on-dark font-bold" : "text-on-dark-2",
          )}
        >
          {side.team.name}
        </div>
        {top !== null && (
          <div className="mt-sp-1 text-meta text-on-dark-muted w-fit leading-tight">{top}</div>
        )}
      </div>
      <div
        className={cn(
          "text-score leading-stat font-mono tabular-nums",
          lead ? "text-on-dark font-bold" : "text-on-dark-muted",
        )}
      >
        {num(side.score)}
      </div>
    </div>
  );
}

export function matchupTitle(pick: Pick): string {
  const [first, second] = pick.sides;
  const margin = first.score - second.score;
  return margin === 0
    ? `${first.team.name} and ${second.team.name} tie`
    : `${first.team.name} by ${num(margin)}`;
}

const REASON =
  "w-fit font-mono text-meta leading-tight font-bold tracking-caps text-accent-text uppercase";

export function MatchupOfTheWeek({
  week,
  dates,
  publishDate,
  pick,
  avatars,
  headshots,
  blurb,
  scene,
}: {
  week: number;
  dates: string;
  publishDate: string;
  pick: Pick;
  avatars: AvatarMap;
  headshots: HeadshotMap;
  blurb: string;
  scene?: HeroScene;
}) {
  const [first, second] = pick.sides;
  return (
    <div id="motw" className="gap-sp-5 flex flex-col">
      <Hero
        label="Matchup of the Week"
        eyebrow={`Week ${twoDigits(week)} // Matchup of the Week`}
        title={matchupTitle(pick)}
        scene={scene}
        meta={`${dates} · Published ${publishDate}`}
        feature={
          <Rise step={1} className="gap-sp-3 flex flex-col">
            <div className="gap-sp-4 flex items-center justify-between">
              <div className={REASON}>{pick.reason}</div>
              {first.top !== null && (
                <PhotoFrame
                  src={photoOf(headshots, first.top.player_id)}
                  name={first.top.name}
                  size="lg"
                />
              )}
            </div>
            <TeamRow side={first} avatars={avatars} lead />
            <TeamRow side={second} avatars={avatars} lead={false} />
          </Rise>
        }
        action={
          <Rise step={2} className="w-full">
            <ShareBar share={shareOf(first.score, second.score)} tone="hero" />
          </Rise>
        }
      />
      <Rise step={3}>
        <p
          className="max-w-measure text-lead leading-body text-ink-2 m-0"
          {...textId("blurb", blurb)}
        >
          {blurb}
        </p>
      </Rise>
    </div>
  );
}
