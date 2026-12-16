/**
 * The champion of the last playoff week: the hero of the page, with the team, its seed, the final score, and the road
 * to the title, one row per game.
 */
import { Hero } from "@cpc/design/parts/hero";
import { Avatar } from "@cpc/league/avatar";
import { avatarSrc } from "@cpc/league/images";
import type { AvatarMap, Champion as ChampionData } from "../schema/week-types";
import { score } from "../parts/bracket-model";

const twoDigits = (week: number) => String(week).padStart(2, "0");

/* The game of the road by the round: the final, the semifinal, or round N. The road ends with the final. */
function roundOf(index: number, count: number, round: number): string {
  if (index === count - 1) return "Final";
  if (index === count - 2 && round > 1) return "Semifinal";
  return `Round ${round}`;
}

export function Champion({
  season,
  week,
  champion,
  avatars,
}: {
  season: number;
  week: number;
  champion: ChampionData;
  avatars: AvatarMap;
}) {
  const final = champion.road.at(-1);
  return (
    <div id="champion">
      <Hero
        label="Champion"
        eyebrow={`Week ${twoDigits(week)} // ${season} Champion`}
        title={champion.team.name}
        meta={
          final === undefined
            ? `Seed ${champion.seed}`
            : `Beat ${final.opponent.name} ${score(final.score)} to ${score(final.opponent_score)} in the final.`
        }
        feature={
          <div className="gap-sp-4 flex flex-col">
            <div className="gap-sp-3 flex items-center">
              <Avatar src={avatarSrc(avatars, champion.team.roster_id)} size="headshot" />
              <span className="text-meta tracking-caps text-on-dark-2 font-mono font-bold uppercase">{`Seed ${champion.seed}`}</span>
            </div>
            <h2 className="text-meta tracking-caps text-accent-text m-0 font-mono font-bold uppercase">
              Road to the title
            </h2>
            <ol
              aria-label="Road to the title"
              className="gap-sp-3 border-rule-dark pl-sp-4 m-0 flex list-none flex-col border-l p-0"
            >
              {champion.road.map((game, index) => (
                <li
                  key={game.week}
                  className="gap-x-sp-3 grid grid-cols-[minmax(0,1fr)_auto] items-end"
                >
                  <span className="gap-sp-0 flex min-w-0 flex-col">
                    <span className="text-meta tracking-caps text-on-dark-muted font-mono uppercase">
                      {`Week ${game.week} · ${roundOf(index, champion.road.length, game.round)}`}
                    </span>
                    <span className="text-body text-on-dark leading-tight break-words">{`Beat ${game.opponent.name}`}</span>
                  </span>
                  <span className="gap-sp-2 text-body flex font-mono tabular-nums">
                    <b className="text-on-dark">{score(game.score)}</b>
                    <span className="text-on-dark-muted">{score(game.opponent_score)}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        }
      />
    </div>
  );
}
