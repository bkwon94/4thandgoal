import { Button } from "@cpc/design/ui/button";
import { type CSSProperties, useState } from "react";
import type { CardOf, PlayoffGame } from "../schema/wrapped";
import { dollars, kickoffLabel, ordinal, points, tenths, thousands } from "./format";
import {
  BreakKey,
  ChanceChart,
  Cutout,
  Enter,
  Face,
  GapBars,
  Label,
  MAX_ROWS,
  Ladder,
  PlayerLine,
  Rows,
  ScoreBug,
  Stat,
  Tally,
  TeamAvatar,
  TradeSwap,
  collapseOf,
  step,
} from "./parts";
import type { VizProps as Props } from "./props";

const ROUND_NAMES = ["Final", "Semifinal", "Quarterfinal"];

function roundName(games: PlayoffGame[], game: PlayoffGame): string {
  const fromEnd = games.length - 1 - games.indexOf(game);
  return `${ROUND_NAMES[fromEnd] ?? `Round ${game.round}`} · wk ${game.week}`;
}

export function L1({ card }: Props<CardOf<"L1">>) {
  const data = card.data;
  return (
    <>
      <Stat
        size="hero"
        value={thousands(Math.round(data.total_points))}
        label="points scored"
        order={0}
      />
      <div className="wr-strip">
        <Stat size="sm" value={thousands(data.games)} label="games" order={2} />
        <Stat size="sm" value={thousands(data.transactions)} label="moves" order={3} />
        <Stat size="sm" value={thousands(data.trades)} label="trades" order={4} />
        <Stat size="sm" value={dollars(data.dollars_won)} label="won on waivers" order={5} />
      </div>
    </>
  );
}

export function L2({ card, avatars }: Props<CardOf<"L2">>) {
  const data = card.data;
  const seed = `seed ${data.seed}${data.bye ? " · bye" : ""}`;
  return (
    <>
      <Enter motion="pop" order={0} className="wr-crowned">
        <span className="wr-crowned-av">
          <TeamAvatar team={data.team} avatars={avatars} size="lg" />
          <svg className="wr-crown" viewBox="0 0 40 24" aria-hidden>
            <path d="M3 21 L5 6 L13 13 L20 3 L27 13 L35 6 L37 21 Z" />
          </svg>
        </span>
        <span className="wr-crowned-text">
          <span className="wr-crowned-label">Champion</span>
          <span className="wr-crowned-word">{data.team.team}</span>
          <span className="wr-crowned-meta">{seed}</span>
        </span>
      </Enter>
      <Ladder games={data.games} labelOf={(game) => roundName(data.games, game)} order={2} />
    </>
  );
}

export function L3({ card }: Props<CardOf<"L3">>) {
  const data = card.data;
  return (
    <>
      <Stat
        size="hero"
        hi
        value={thousands(Math.round(data.most_for.points))}
        label={`most points for · ${data.most_for.team.team}`}
        order={0}
      />
      <Rows
        order={2}
        rows={[
          {
            key: "least-for",
            mark: "PF",
            name: data.least_for.team.team,
            sub: "Fewest points for",
            value: thousands(Math.round(data.least_for.points)),
          },
          {
            key: "most-against",
            mark: "PA",
            name: data.most_against.team.team,
            sub: "Most points against",
            value: thousands(Math.round(data.most_against.points)),
          },
        ]}
      />
    </>
  );
}

export function L4({ card }: Props<CardOf<"L4">>) {
  const data = card.data;
  const worst = collapseOf([data.worst]);
  return (
    <>
      {worst ? (
        <>
          <Label order={0}>
            {worst.team.team} · week {worst.week} · win chance at the{" "}
            {kickoffLabel(worst.collapse!.kickoff)} kickoff, up {points(worst.collapse!.lead)}
          </Label>
          <ChanceChart brk={worst} order={1} />
          <ScoreBug
            left={{ team: worst.team, score: worst.score, won: false }}
            right={{ team: worst.opponent, score: worst.opponent_score, won: true }}
            middle="Final"
            order={3}
          />
        </>
      ) : (
        <ScoreBug
          left={{ team: data.worst.team, score: data.worst.score, won: data.worst.won }}
          right={{
            team: data.worst.opponent,
            score: data.worst.opponent_score,
            won: !data.worst.won,
          }}
          middle={`Wk ${data.worst.week}`}
          order={0}
        />
      )}
      {worst ? null : (
        <>
          <Enter motion="rise" order={1} className="wr-tally-row wr-tally-row--hero">
            <Tally count={data.count} order={1} />
            <span className="wr-tally-text">
              <b>{data.count}</b> bad breaks, the most: {data.team.team}
            </span>
          </Enter>
          <BreakKey counts={data.key} order={3} />
        </>
      )}
    </>
  );
}

export function L5({ card, avatars }: Props<CardOf<"L5">>) {
  const data = card.data;
  return (
    <>
      {data.hero ? (
        <Cutout player={data.hero.player} size="md" order={0}>
          <Stat
            size="lg"
            value={tenths(data.hero.points)}
            label={`points · average ${points(data.hero.average)}`}
            order={2}
          />
        </Cutout>
      ) : (
        <Enter motion="pop" order={0} className="wr-faceoff">
          <TeamAvatar team={data.underdog} avatars={avatars} size="xl" />
        </Enter>
      )}
      {data.hero ? (
        <PlayerLine player={data.hero.player} meta={data.underdog.team} order={3} />
      ) : null}
      <ScoreBug
        left={{ team: data.underdog, score: data.score, won: true }}
        right={{ team: data.favorite, score: data.opponent_score, won: false }}
        middle={`Wk ${data.week}`}
        order={4}
      />
      <Label order={5}>
        Projected {data.underdog.team} {tenths(data.underdog_projection)} · {data.favorite.team}{" "}
        {tenths(data.favorite_projection)}
      </Label>
    </>
  );
}

export function L6({ card }: Props<CardOf<"L6">>) {
  const { closest, biggest } = card.data;
  return (
    <div className="wr-split">
      {[
        { game: closest, name: "Closest", order: 0 },
        { game: biggest, name: "Biggest blowout", order: 3 },
      ].map(({ game, name, order }) => (
        <div key={name} className="wr-split-half">
          <Stat
            size="lg"
            hi={order === 0}
            value={points(game.margin)}
            label={`${name} · week ${game.week} · margin`}
            order={order}
          />
          <ScoreBug
            left={{ team: game.winner, score: game.winner_score, won: true }}
            right={{ team: game.loser, score: game.loser_score, won: false }}
            middle="Final"
            order={order + 1}
          />
        </div>
      ))}
    </div>
  );
}

export function L7({ card }: Props<CardOf<"L7">>) {
  const data = card.data;
  const bid = data.biggest_bid;
  return (
    <>
      <Stat
        size="hero"
        value={thousands(data.most_transactions.count)}
        label={`moves, the most · ${data.most_transactions.team.team}`}
        order={0}
      />
      <Rows
        order={2}
        rows={[
          {
            key: "trades",
            mark: "Trades",
            name: data.most_trades.team.team,
            sub: "Most trades",
            value: String(data.most_trades.count),
          },
          {
            key: "bid",
            lead: <Face player={bid.player} />,
            mark: "Bid",
            name: bid.player.name,
            sub: `week ${bid.week} · ${bid.team.team}`,
            value: dollars(bid.bid),
          },
        ]}
      />
    </>
  );
}

function perPoint(dollarsPerPoint: number | null): string {
  return dollarsPerPoint === null ? "never started" : `$${points(dollarsPerPoint)} a point`;
}

export function L8({ card }: Props<CardOf<"L8">>) {
  const [best] = card.data.best;
  const worst = card.data.worst;
  return (
    <>
      {best ? (
        <>
          <Cutout player={best.player} size="md" order={0}>
            <Stat
              size="lg"
              hi
              value={tenths(best.starter_points)}
              label={`points for ${dollars(best.bid)}`}
              order={2}
            />
          </Cutout>
          <PlayerLine player={best.player} meta={`best pickup · ${best.team.team}`} order={3} />
        </>
      ) : null}
      <Rows
        order={4}
        rows={[
          ...worst.slice(0, 2).map((pickup, index) => ({
            key: `worst-${pickup.player.player_id}`,
            lead: <Face player={pickup.player} />,
            mark: index === 0 ? "Worst" : undefined,
            name: pickup.player.name,
            sub: `${dollars(pickup.bid)} · ${pickup.team.team}`,
            value: perPoint(pickup.dollars_per_point),
          })),
        ]}
      />
    </>
  );
}

function cost(tile: { price: number | null; round: number; pick: number }): string {
  return tile.price === null ? `round ${tile.round}, pick ${tile.pick}` : dollars(tile.price);
}

export function L9({ card }: Props<CardOf<"L9">>) {
  const [steal, ...steals] = card.data.steals;
  const busts = card.data.busts;
  const row = (tile: CardOf<"L9">["data"]["steals"][number], mark: string) => ({
    key: `${mark}-${tile.player.player_id}`,
    lead: <Face player={tile.player} />,
    mark,
    name: tile.player.name,
    sub: `${cost(tile)} · ${tile.team.team}`,
    value: `${tile.player.position}${tile.points_rank}`,
  });
  return (
    <>
      {steal ? (
        <>
          <Cutout player={steal.player} size="md" order={0}>
            <Stat
              size="lg"
              hi
              value={`${steal.player.position}${steal.points_rank}`}
              label={`finish for ${cost(steal)}`}
              order={2}
            />
          </Cutout>
          <PlayerLine player={steal.player} meta={`steal · ${steal.team.team}`} order={3} />
        </>
      ) : null}
      <Rows
        order={4}
        rows={[
          ...steals.slice(0, 1).map((tile) => row(tile, "Steal")),
          ...busts.slice(0, 1).map((tile) => row(tile, "Bust")),
        ]}
      />
    </>
  );
}

export function L10({ card }: Props<CardOf<"L10">>) {
  const gap = (each: CardOf<"L10">["data"]["surprises"][number]) => ({
    key: each.player.player_id,
    player: each.player,
    gap: each.gap,
    sub: `${tenths(each.points)} pts · projected ${tenths(each.projection)}`,
  });
  return (
    <>
      <Label order={0}>Points against the projection</Label>
      <GapBars
        order={1}
        gaps={[
          ...card.data.surprises.slice(0, 2).map(gap),
          ...card.data.letdowns.slice(0, 2).map(gap),
        ]}
      />
    </>
  );
}

export function L11({ card }: Props<CardOf<"L11">>) {
  const { trade_of_the_year: year, count } = card.data;
  return (
    <>
      <Label order={0}>
        Trade of the year · week {year.week} · the best of {count} trades
      </Label>
      <TradeSwap trade={year} order={1} />
    </>
  );
}

export function L12({ card, avatars }: Props<CardOf<"L12">>) {
  const data = card.data;
  return (
    <>
      <Enter motion="pop" order={0} className="wr-crowned">
        <span className="wr-crowned-av">
          <TeamAvatar team={data.last} avatars={avatars} size="lg" />
        </span>
        <span className="wr-crowned-text">
          <span className="wr-crowned-label">Last place</span>
          <span className="wr-crowned-word">{data.last.team}</span>
        </span>
      </Enter>
      <Ladder
        games={data.toilet_bowl}
        labelOf={(game) => `Toilet bowl · wk ${game.week}`}
        order={2}
      />
      {data.fees.length > 0 ? (
        <Label order={6}>
          {data.fees
            .slice(0, 2)
            .map((fee) => `${fee.team.team} pays ${dollars(fee.amount)}`)
            .join(" · ")}
        </Label>
      ) : null}
    </>
  );
}

type Award = CardOf<"L13">["data"][number];

function pagesOf(awards: Award[]): Award[][] {
  const pages: Award[][] = [];
  for (let start = 0; start < awards.length; start += MAX_ROWS) {
    pages.push(awards.slice(start, start + MAX_ROWS));
  }
  return pages;
}

function rangeOf(pages: Award[][], page: number): string {
  const first = pages.slice(0, page).flat().length + 1;
  return `${first}–${first + pages[page]!.length - 1}`;
}

export function L13({ card, openDeck, yourTeam }: Props<CardOf<"L13">>) {
  const pages = pagesOf(card.data);
  const [picked, pick] = useState<number | null>(null);
  const shown = picked ?? 0;
  const edge = (page: number) => ({
    "data-first": page === 0,
    "data-last": page === pages.length - 1,
    style: { "--p": page } as CSSProperties,
  });
  return (
    <>
      <div className="wr-board" data-picked={picked !== null}>
        {pages.map((page, number) => (
          <ol
            key={number}
            className="wr-awards"
            aria-label={`Awards ${rangeOf(pages, number)} of ${card.data.length}`}
            data-page={number}
            data-shown={number === shown}
            {...edge(number)}
          >
            {page.map((award, index) => (
              <li
                key={award.team.roster_id}
                data-a="rise"
                style={{ "--k": index } as CSSProperties}
                data-yours={award.team.roster_id === yourTeam}
              >
                <Button
                  variant="plain"
                  className="wr-award"
                  aria-label={`Play the deck of ${award.team.team}: ${award.title}`}
                  onClick={() => openDeck(award.team.roster_id)}
                >
                  <span className="wr-award-team">{award.team.team}</span>
                  <span className="wr-award-title">{award.title}</span>
                </Button>
              </li>
            ))}
          </ol>
        ))}
        {pages.length > 1 ? (
          <div className="wr-pager" aria-label="Pages of awards" role="group">
            {pages.map((_, number) => (
              <Button
                key={number}
                variant="plain"
                className="wr-pager-page"
                aria-pressed={number === shown}
                aria-label={`Show awards ${rangeOf(pages, number)}`}
                data-shown={number === shown}
                onClick={() => pick(number)}
                {...edge(number)}
              >
                {rangeOf(pages, number)}
              </Button>
            ))}
          </div>
        ) : null}
      </div>
      {yourTeam !== null && card.data.some((award) => award.team.roster_id === yourTeam) ? (
        <Enter motion="rise" order={7} className="wr-cta-row">
          <Button variant="plain" className="wr-cta" onClick={() => openDeck(yourTeam)}>
            Play your season
          </Button>
        </Enter>
      ) : null}
    </>
  );
}
