import { record } from "@cpc/design/format/format";
import { Card } from "@cpc/design/parts/card";
import type { AvatarMap, ByePlayer, NextGame, Team } from "../schema/week-types";
import { Avatar } from "@cpc/league/avatar";
import { avatarSrc } from "@cpc/league/images";
import { pairKey } from "../parts/bracket-model";
import { WeekChapter } from "../parts/week-chapter";
import { stableId, textId } from "@cpc/design/lib/stable-id";

export function gameId(when: "last" | "next", a: number, b: number): string {
  return `${when === "next" ? "next-game" : "game"}-${Math.min(a, b)}-${Math.max(a, b)}`;
}

function ByeLine({ byes }: { byes: ByePlayer[] }) {
  return (
    // oxlint-disable-next-line design/no-arbitrary-value -- the bye line lines up under the name, past the avatar and one step
    <div className="text-meta leading-body text-mute pl-[calc(var(--spacing-avatar)+var(--spacing-sp-3))]">
      <span className="tracking-caps font-mono uppercase">On bye</span>{" "}
      {byes.map((player, index) => (
        <span key={player.player_id}>
          {index > 0 && " · "}
          {player.key ? (
            <strong className="text-ink font-semibold">{player.name}</strong>
          ) : (
            <span>{player.name}</span>
          )}
          {` ${player.position}`}
        </span>
      ))}
    </div>
  );
}

function Side({ team, avatars }: { team: Team; avatars: AvatarMap }) {
  return (
    <div className="gap-sp-1 flex flex-col">
      <div className="gap-sp-3 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center">
        <Avatar src={avatarSrc(avatars, team.roster_id)} />
        <span className="text-body truncate leading-tight font-bold">{team.name}</span>
        <span className="text-meta text-ink-2 font-mono tabular-nums">
          {record(team.wins, team.losses)}
        </span>
      </div>
      {team.byes && team.byes.length > 0 && <ByeLine byes={team.byes} />}
    </div>
  );
}

function Game({ game, avatars, name }: { game: NextGame; avatars: AvatarMap; name?: string }) {
  return (
    <article
      id={gameId("next", game.a.roster_id, game.b.roster_id)}
      data-must-watch={game.must_watch}
      {...stableId("next-game", game.a.roster_id, game.b.roster_id)}
    >
      <Card edge={game.must_watch} className="gap-sp-3 flex h-full flex-col">
        {name !== undefined && (
          <span className="text-meta tracking-caps text-mute font-mono leading-tight uppercase">
            {name}
          </span>
        )}
        {game.must_watch && (
          <div className="gap-sp-1 flex flex-col">
            <span className="text-meta tracking-caps text-accent-ink font-mono leading-tight font-bold uppercase">
              Must Watch
            </span>
            {game.reason && <span className="text-row leading-body text-ink-2">{game.reason}</span>}
          </div>
        )}
        <Side team={game.a} avatars={avatars} />
        <Side team={game.b} avatars={avatars} />
      </Card>
    </article>
  );
}

export function NextWeek({
  week,
  games,
  avatars,
  blurb,
  gameNames = {},
}: {
  week: number;
  games: NextGame[];
  avatars: AvatarMap;
  blurb?: string;
  gameNames?: Record<string, string>;
}) {
  return (
    <WeekChapter
      id="next-week"
      title="Next week"
      note={`Week ${String(week + 1).padStart(2, "0")}`}
    >
      {blurb && (
        <p
          className="max-w-measure text-lead leading-body text-ink-2 m-0"
          {...textId("blurb", blurb)}
        >
          {blurb}
        </p>
      )}
      <div className="gap-sp-2 tablet:grid-cols-2 grid grid-cols-1">
        {games.map((game) => (
          <Game
            key={game.a.roster_id}
            game={game}
            avatars={avatars}
            name={gameNames[pairKey(game.a.roster_id, game.b.roster_id)]}
          />
        ))}
      </div>
    </WeekChapter>
  );
}
