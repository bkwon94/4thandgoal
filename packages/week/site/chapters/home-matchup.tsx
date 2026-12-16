import { Hero } from "@cpc/design/parts/hero";
import type { HeroScene } from "@cpc/design/parts/scene-math";
import { Rise } from "@cpc/design/parts/rise";
import type { AvatarMap, Pick } from "../schema/week-types";
import { matchupTitle, TeamRow } from "./matchup-of-the-week";
import { textId } from "@cpc/design/lib/stable-id";

const twoDigits = (week: number) => String(week).padStart(2, "0");

export function firstSentence(blurb: string): string {
  const match = /^.*?[.!?](?=\s|$)/s.exec(blurb.trim());
  return match ? match[0] : blurb.trim();
}

export function HomeMatchup({
  week,
  pick,
  avatars,
  blurb,
  href,
  scene,
}: {
  week: number;
  pick: Pick;
  avatars: AvatarMap;
  blurb: string;
  href: string;
  scene?: HeroScene;
}) {
  const [first, second] = pick.sides;
  return (
    <div className="gap-sp-5 flex flex-col">
      <Hero
        label="Matchup of the Week"
        eyebrow={`Week ${twoDigits(week)} // Matchup of the Week`}
        title={matchupTitle(pick)}
        scene={scene}
        level={2}
        meta={pick.reason}
        feature={
          <Rise step={1} className="gap-sp-3 flex flex-col">
            <TeamRow side={first} avatars={avatars} lead withTop={false} />
            <TeamRow side={second} avatars={avatars} lead={false} withTop={false} />
          </Rise>
        }
        action={
          <Rise step={2} className="tablet:w-auto w-full">
            <a
              href={href}
              className="press min-h-touch rounded-pill bg-accent px-sp-6 text-body text-on-dark flex items-center justify-center font-bold no-underline"
            >
              {`Read Week ${week}`}
            </a>
          </Rise>
        }
      />
      <Rise step={3}>
        <p
          className="max-w-measure text-lead leading-body text-ink-2 m-0"
          {...textId("blurb", firstSentence(blurb))}
        >
          {firstSentence(blurb)}
        </p>
      </Rise>
    </div>
  );
}
