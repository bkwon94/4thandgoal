import { Button } from "@cpc/design/ui/button";
import { type CSSProperties, useState } from "react";
import type { CardOf, PlayoffGame } from "../schema/wrapped";
import { dollars, ordinal, points, tenths, thousands } from "./format";
import {
  BigNumber,
  GapBars,
  Hero,
  LeagueBars,
  MAX_ROWS,
  Path,
  PlayerHero,
  Roll,
  Rows,
  Shot,
  TeamMark,
  Versus,
  m,
  playoffStep,
} from "./parts";
import type { VizProps as Props } from "./props";
import { yourWrappedLabel } from "../labels";

const ROUND_NAMES = ["Final", "Semifinal", "Quarterfinal"];

function roundName(games: PlayoffGame[], game: PlayoffGame): string {
  const fromEnd = games.length - 1 - games.indexOf(game);
  return ROUND_NAMES[fromEnd] ?? `Round ${game.round}`;
}

export function L1({ card }: Props<CardOf<"L1">>) {
  return (
    <Hero className="wr-number">
      <BigNumber
        value={thousands(Math.round(card.data.total_points))}
        unit="Points scored"
        sub={`by every team, in ${thousands(card.data.games)} games`}
      />
    </Hero>
  );
}

export function L2({ card }: Props<CardOf<"L2">>) {
  const data = card.data;
  const games = [...data.games].reverse();
  return (
    <Path
      way="up"
      crown
      head={
        <>
          <p className="wr-path-word">{data.team.team}</p>
          <p className="wr-path-meta">
            {ordinal(data.seed)} seed{data.bye ? ", with a bye" : ""}
          </p>
        </>
      }
      steps={games.map((game, index) =>
        playoffStep(game, roundName(data.games, game), index === 0),
      )}
    />
  );
}

export function L3({ card }: Props<CardOf<"L3">>) {
  const data = card.data;
  const row = (
    key: string,
    mark: string,
    each: { team: { roster_id: number; team: string; manager: string }; points: number },
  ) => ({
    key,
    mark,
    lead: <TeamMark team={each.team} />,
    name: each.team.team,
    value: thousands(Math.round(each.points)),
  });
  return (
    <Hero className="wr-list">
      <Rows
        at={200}
        label="Where the points went, in the regular season"
        rows={[
          row("most-for", "Most points for", data.most_for),
          row("least-for", "Fewest points for", data.least_for),
          row("most-against", "Most points against", data.most_against),
        ]}
      />
    </Hero>
  );
}

export function L4({ card }: Props<CardOf<"L4">>) {
  const data = card.data;
  const values = data.teams.map((row) => ({ roster_id: row.team.roster_id, value: row.count }));
  const average = values.reduce((sum, bar) => sum + bar.value, 0) / (values.length || 1);
  const count = String(data.count);
  return (
    <Hero className="wr-lead">
      <div className="wr-lead-head" data-block="hero">
        <p className="wr-lead-num" {...m("slam", 300, { "--len": count.length } as CSSProperties)}>
          <Roll value={count} at={300} />
        </p>
        <div className="wr-lead-who" {...m("rise", 700)}>
          <p className="wr-lead-name">{data.team.team}</p>
          <p className="wr-lead-unit">
            {data.count === 1 ? "bad break" : "bad breaks"}, the most in the league
          </p>
        </div>
      </div>
      <div className="wr-lead-viz" data-block="visual">
        <LeagueBars
          values={values}
          yours={data.team.roster_id}
          average={average}
          show={(value) => value.toFixed(2)}
          counted
        />
      </div>
    </Hero>
  );
}

type UpsetSide = CardOf<"L5">["data"]["wins"];

function upsetMarks(side: UpsetSide, top: number, at: number, label: string) {
  return (
    <span className="wr-marks" role="img" aria-label={label}>
      {side.games.map((game, index) => (
        <i
          key={`${game.week}-${game.opponent.roster_id}`}
          className="wr-mark"
          data-mark
          {...m("grow-y", at + index * 60, {
            "--h": (game.gap / top).toFixed(4),
          } as CSSProperties)}
        />
      ))}
    </span>
  );
}

export function L5({ card }: Props<CardOf<"L5">>) {
  const { wins, losses } = card.data;
  const top = Math.max(1, ...[...wins.games, ...losses.games].map((game) => game.gap));
  return (
    <Versus
      at={100}
      left={{
        name: wins.team.team,
        value: String(wins.count),
        note: "upset wins as the underdog",
        won: true,
      }}
      right={{
        name: losses.team.team,
        value: String(losses.count),
        note: "upset losses as the favorite",
        won: false,
      }}
    >
      <div className="wr-upsets" data-block="visual">
        <p className="wr-marks-key" {...m("fade", 900)}>
          One bar per upset. Height: projection gap.
        </p>
        {upsetMarks(wins, top, 700, `${wins.count} upset wins, one bar each`)}
        {upsetMarks(losses, top, 820, `${losses.count} upset losses, one bar each`)}
      </div>
    </Versus>
  );
}

export function L6({ card }: Props<CardOf<"L6">>) {
  const { closest, biggest } = card.data;
  return (
    <Hero className="wr-number wr-beats">
      <div className="wr-beat" data-beat="1" {...m("swing", 200)}>
        <p className="wr-big-unit">Closest game, week {closest.week}</p>
        <p className="wr-beat-num">{points(closest.margin)}</p>
        <p className="wr-big-sub">
          {closest.winner.team} over {closest.loser.team}
        </p>
      </div>
      <div className="wr-beat" data-beat="2" {...m("slam", 1900)}>
        <p className="wr-big-unit">Biggest blowout, week {biggest.week}</p>
        <p className="wr-beat-num">{points(biggest.margin)}</p>
        <p className="wr-big-sub">
          {biggest.winner.team} over {biggest.loser.team}
        </p>
      </div>
    </Hero>
  );
}

export function L7({ card }: Props<CardOf<"L7">>) {
  const data = card.data;
  const bid = data.biggest_bid;
  return (
    <Hero className="wr-list">
      <Rows
        at={200}
        label="The busiest managers"
        rows={[
          {
            key: "moves",
            mark: "Most moves",
            lead: <TeamMark team={data.most_transactions.team} />,
            name: data.most_transactions.team.team,
            value: thousands(data.most_transactions.count),
          },
          {
            key: "trades",
            mark: "Most trades",
            lead: <TeamMark team={data.most_trades.team} />,
            name: data.most_trades.team.team,
            value: thousands(data.most_trades.count),
          },
          {
            key: "bid",
            mark: "Biggest bid",
            lead: <Shot player={bid.player} className="wr-face" />,
            name: bid.player.name,
            sub: `${bid.team.team}, week ${bid.week}`,
            value: dollars(bid.bid),
          },
        ]}
      />
    </Hero>
  );
}

export function L8({ card }: Props<CardOf<"L8">>) {
  const [best] = card.data.best;
  if (!best) return null;
  return (
    <PlayerHero
      player={best.player}
      value={tenths(best.starter_points)}
      unit={`Starter points for ${dollars(best.bid)}`}
      tag={dollars(best.bid)}
      meta={`${best.team.team} · week ${best.week}`}
    />
  );
}

function cost(tile: { price: number | null; round: number; pick: number }): string {
  return tile.price === null ? `Round ${tile.round}, pick ${tile.pick}` : dollars(tile.price);
}

export function L9({ card }: Props<CardOf<"L9">>) {
  const [steal] = card.data.steals;
  const [bust] = card.data.busts;
  if (!steal || !bust) return null;
  const side = (tile: typeof steal, word: string, won: boolean) => ({
    name: tile.player.name,
    value: `${tile.player.position}${tile.points_rank}`,
    note: `${word} · ${cost(tile)} · ${tile.team.team}`,
    won,
    lead: <Shot player={tile.player} className="wr-vs-shot" />,
  });
  const { best_draft: best, worst_draft: worst } = card.data;
  return (
    <Versus at={100} left={side(steal, "Steal", true)} right={side(bust, "Bust", false)}>
      <p className="wr-draft-line" {...m("rise", 1300)}>
        <span>
          Best draft <b>{best.grade}</b> {best.team.team}
        </span>
        <span>
          Worst draft <b>{worst.grade}</b> {worst.team.team}
        </span>
      </p>
    </Versus>
  );
}

export function L10({ card }: Props<CardOf<"L10">>) {
  const gap = (each: CardOf<"L10">["data"]["surprises"][number]) => ({
    key: each.player.player_id,
    player: each.player,
    gap: each.gap,
    sub: `${tenths(each.points)} points, projected ${tenths(each.projection)}`,
  });
  return (
    <GapBars
      gaps={[
        ...card.data.surprises.slice(0, 2).map(gap),
        ...card.data.letdowns.slice(0, 2).map(gap),
      ]}
    />
  );
}

type TradeSide = CardOf<"L11">["data"]["trade_of_the_year"]["sides"][number];

export function gotList(side: TradeSide) {
  const shown = side.got.slice(0, 3);
  const more = side.got.length - shown.length;
  return (
    <ul className="wr-got">
      {shown.map((got) => (
        <li key={got.player.player_id}>
          <Shot player={got.player} className="wr-face wr-face--small" />
          <span>{got.player.name}</span>
        </li>
      ))}
      {more > 0 || side.picks > 0 ? (
        <li className="wr-got-more">
          {[
            more > 0 ? `and ${more} more` : null,
            side.picks > 0 ? `${side.picks} ${side.picks === 1 ? "pick" : "picks"}` : null,
          ]
            .filter(Boolean)
            .join(", ")}
        </li>
      ) : null}
    </ul>
  );
}

export function L11({ card }: Props<CardOf<"L11">>) {
  const [left, right] = card.data.trade_of_the_year.sides;
  if (!left || !right) return null;
  const side = (each: TradeSide, other: TradeSide) => ({
    name: `${each.team.team} got`,
    value: tenths(each.starter_points),
    note: "starter points after the trade",
    won: each.starter_points >= other.starter_points,
    extra: gotList(each),
  });
  return <Versus at={100} middle="for" left={side(left, right)} right={side(right, left)} />;
}

function lastPlace(games: PlayoffGame[]): number {
  const final = games.at(-1);
  if (!final || final.place === null) return 0;
  return final.won ? final.place : final.place + 1;
}

export function L12({ card }: Props<CardOf<"L12">>) {
  const data = card.data;
  return (
    <Path
      way="down"
      head={
        <>
          <p className="wr-path-word">{ordinal(lastPlace(data.toilet_bowl))}</p>
          <p className="wr-path-meta">{data.last.team} finished last</p>
        </>
      }
      steps={data.toilet_bowl.map((game, index) =>
        playoffStep(
          game,
          game.place === null ? "Toilet bowl" : `For ${ordinal(game.place)} place`,
          index === data.toilet_bowl.length - 1,
        ),
      )}
    />
  );
}

type Award = CardOf<"L13">["data"][number];

function pagesOf(awards: Award[], yourTeam: number | null): Award[][] {
  const yours = awards.find((award) => award.team.roster_id === yourTeam) ?? awards[0];
  const rest = awards.filter((award) => award !== yours);
  const pages: Award[][] = yours ? [[yours]] : [];
  for (let start = 0; start < rest.length; start += MAX_ROWS)
    pages.push(rest.slice(start, start + MAX_ROWS));
  return pages;
}

function rangeOf(pages: Award[][], page: number): string {
  const first = pages.slice(0, page).flat().length + 1;
  const last = first + pages[page]!.length - 1;
  return first === last ? String(first) : `${first}–${last}`;
}

const HOP = 230;
const FIRST_HOP = 500;

function shareOf(value: number, low: number, high: number): string {
  return String(Number((high > low ? (value - low) / (high - low) : 0).toFixed(4)));
}

export function L14({ card }: Props<CardOf<"L14">>) {
  const { league, teams } = card.data;
  const scores = league.map((row) => row.score);
  const [low, high] = [Math.min(...scores), Math.max(...scores)];
  const shares = league.map((row) => shareOf(row.score, low, high));
  const ends = new Set([1, 2, teams - 1, teams]);
  const lastIndex = league.length - 1;
  const landAt = (index: number) => FIRST_HOP + (index + 1) * HOP;
  const centerOf = (index: number) => ((index + 0.5) / league.length).toFixed(4);
  return (
    <Hero className="wr-bounce">
      <div
        className="wr-stairs"
        style={
          {
            "--n": league.length,
            "--g": Math.max(Number(shares[league.length - 2] ?? 1), 0.01),
          } as CSSProperties
        }
      >
        <div
          className="wr-steps"
          role="img"
          aria-label={`${teams} teams as steps from the luckiest to the unluckiest. Each drop is the gap in luck score.`}
        >
          {league.map((row, index) => (
            <span
              key={row.team.roster_id}
              className="wr-step"
              data-mark
              data-lit={row.rank <= 2 ? "lucky" : row.rank >= teams - 1 ? "unlucky" : undefined}
              style={{ "--i": index, "--f": shares[index] } as CSSProperties}
            >
              {index > 0 ? (
                <i
                  className="wr-riser"
                  data-mark
                  style={{ "--f0": shares[index - 1] } as CSSProperties}
                />
              ) : null}
            </span>
          ))}
          {league.map((row, index) => (
            <span
              key={`hop ${row.team.roster_id}`}
              className="wr-hop"
              data-last={index === lastIndex ? "" : undefined}
              style={
                {
                  "--x0": index === 0 ? (-0.5 / league.length).toFixed(4) : centerOf(index - 1),
                  "--f0": index === 0 ? "-0.4" : shares[index - 1],
                  "--x1": centerOf(index),
                  "--f1": shares[index],
                  "--d": `${FIRST_HOP + index * HOP}ms`,
                } as CSSProperties
              }
            >
              <i className="wr-ball" data-mark />
            </span>
          ))}
        </div>
        <ol
          className="wr-ends"
          aria-label={`The two luckiest and the two unluckiest teams of ${teams}, by the luck rank`}
        >
          {league
            .map((row, index) => ({ row, index }))
            .filter(({ row }) => ends.has(row.rank))
            .map(({ row, index }) => (
              <li
                key={row.team.roster_id}
                className="wr-end"
                data-end={row.rank <= 2 ? "top" : "bottom"}
                data-lit={row.rank <= 2 ? "lucky" : "unlucky"}
                {...m("fade", landAt(index), {
                  "--i": index,
                  "--f": shares[index],
                  "--f-near": row.rank === 1 || row.rank === teams - 1 ? "-9" : shares[index - 1],
                } as CSSProperties)}
              >
                <span className="wr-end-rank">{ordinal(row.rank)}</span>
                <span className="wr-end-name">{row.team.team}</span>
              </li>
            ))}
        </ol>
      </div>
    </Hero>
  );
}

export function L13({ card, openDeck, yourTeam, season }: Props<CardOf<"L13">>) {
  const pages = pagesOf(card.data, yourTeam);
  const [shown, show] = useState(0);
  const total = card.data.length;
  if (pages.length === 0) return null;
  return (
    <Hero className="wr-titles">
      {pages.map((page, number) => (
        <ol
          key={number}
          className="wr-awards"
          data-hero-page={number === 0}
          aria-label={`Titles ${rangeOf(pages, number)} of ${total}`}
          data-shown={number === shown}
          hidden={number !== shown}
        >
          {page.map((award, index) => (
            <li
              key={award.team.roster_id}
              className="wr-award-row"
              data-yours={award.team.roster_id === yourTeam}
              {...m("deal", number === 0 ? 300 : index * 140, {
                "--tilt": `${index % 2 === 0 ? -2 : 2}deg`,
              } as CSSProperties)}
            >
              <Button
                variant="plain"
                className="wr-award"
                aria-label={`Play the deck of ${award.team.team}: ${award.title}`}
                onClick={() => openDeck(award.team.roster_id)}
              >
                {number === 0 ? (
                  <span className="wr-award-who">
                    {award.team.roster_id === yourTeam ? "Your title · " : ""}
                    <span className="wr-award-team">{award.team.team}</span>
                  </span>
                ) : null}
                <span className="wr-award-title">{award.title}</span>
                {number === 0 ? null : <span className="wr-award-team">{award.team.team}</span>}
              </Button>
            </li>
          ))}
        </ol>
      ))}
      {pages.length > 1 ? (
        <div className="wr-pager" {...m("rise", 900)}>
          <span className="wr-pager-count">
            {rangeOf(pages, shown)} of {total}
          </span>
          <Button
            variant="plain"
            className="wr-pager-next"
            aria-label={
              shown < pages.length - 1 ? "Show more titles" : "Show the first title again"
            }
            onClick={() => show((shown + 1) % pages.length)}
          >
            {shown < pages.length - 1 ? "More titles" : "Back to the start"}
            <span aria-hidden> →</span>
          </Button>
        </div>
      ) : null}
      {yourTeam === null ? null : (
        <Button
          variant="plain"
          className="wr-offer"
          {...m("rise", 1100)}
          onClick={() => openDeck(yourTeam)}
        >
          {yourWrappedLabel(season)}
          <span aria-hidden className="wr-offer-arrow">
            →
          </span>
        </Button>
      )}
    </Hero>
  );
}
