import type { CardOf, Trade } from "../schema/wrapped";
import { gotList } from "./league";
import { average, dollars, ordinal, points, record, tenths, thousands } from "./format";
import {
  BigNumber,
  ChanceChart,
  Hero,
  LeagueBars,
  MarginBars,
  Path,
  PlayerHero,
  Rows,
  Shot,
  Versus,
  WeekLine,
  collapseOf,
  m,
  playoffStep,
} from "./parts";
import type { VizProps as Props } from "./props";

export function M1({ card }: Props<CardOf<"M1">>) {
  const data = card.data;
  const split = data.median;
  return (
    <Hero className="wr-number">
      <BigNumber
        value={record(data.wins, data.losses)}
        unit="Your record"
        sub={`in the regular season, the ${ordinal(data.seed)} seed of ${data.teams}`}
      />
      {split ? (
        <p className="wr-split" {...m("rise", 1300)}>
          <span>
            <b>{record(split.head_to_head_wins, split.head_to_head_losses)}</b> head-to-head
          </span>
          <span>
            <b>{record(split.median_wins, split.median_losses)}</b> against the median
          </span>
        </p>
      ) : null}
    </Hero>
  );
}

export function M15({ card }: Props<CardOf<"M15">>) {
  const data = card.data;
  const moved = data.seed !== data.seed_without;
  return (
    <Versus
      at={100}
      middle="vs"
      left={{
        name: "Median wins",
        value: String(data.wins),
        note: "above the week median",
        won: data.wins >= data.losses,
      }}
      right={{
        name: "Median losses",
        value: String(data.losses),
        note: "below the week median",
        won: data.losses > data.wins,
      }}
    >
      <ol className="wr-facts" aria-label="What the median game changed" {...m("rise", 1200)}>
        <li>
          <span className="wr-facts-name">Your seed</span>
          <span className="wr-facts-value">{ordinal(data.seed)}</span>
          <span className="wr-facts-sub">
            {moved ? `${ordinal(data.seed_without)} without it` : "the same without it"}
          </span>
        </li>
        <li>
          <span className="wr-facts-name">Lucky wins</span>
          <span className="wr-facts-value">{data.lucky_wins.length}</span>
          <span className="wr-facts-sub">won under the median</span>
        </li>
        <li>
          <span className="wr-facts-name">Unlucky losses</span>
          <span className="wr-facts-value">{data.unlucky_losses.length}</span>
          <span className="wr-facts-sub">lost over the median</span>
        </li>
      </ol>
    </Versus>
  );
}

export function M2({ card }: Props<CardOf<"M2">>) {
  return <WeekLine weeks={card.data.weeks} best={card.data.best} worst={card.data.worst} />;
}

export function M3({ card }: Props<CardOf<"M3">>) {
  const { player, game } = card.data;
  return (
    <PlayerHero
      player={player}
      value={tenths(card.data.points)}
      unit={`Points in week ${game.week}`}
      meta={`${[player.position, player.nfl_team].filter(Boolean).join(" · ")} · ${game.won ? "won" : "lost"} ${points(game.score)}–${points(game.opponent_score)}`}
    />
  );
}

export function M4({ card }: Props<CardOf<"M4">>) {
  const data = card.data;
  const pips = (count: number, won: boolean) => (
    <span className="wr-pips" aria-hidden>
      {Array.from({ length: count }, (_, index) => (
        <i key={index} data-won={won} {...m("pop", 900 + index * 160)} />
      ))}
    </span>
  );
  return (
    <Versus
      at={100}
      left={{
        name: "Close wins",
        value: String(data.narrow_wins),
        note: "by less than 10",
        won: data.narrow_wins >= data.narrow_losses,
        extra: pips(data.narrow_wins, true),
      }}
      right={{
        name: "Close losses",
        value: String(data.narrow_losses),
        note: "by less than 10",
        won: data.narrow_losses > data.narrow_wins,
        extra: pips(data.narrow_losses, false),
      }}
    />
  );
}

function luckiest(rank: number, teams: number): string {
  return `${rank === 1 ? "The luckiest" : `${ordinal(rank)} luckiest`} of ${teams}`;
}

export function M5({ card }: Props<CardOf<"M5">>) {
  const data = card.data;
  const over = data.opponents_over_projection;
  return (
    <Hero className="wr-list wr-luck">
      <div className="wr-rank" {...m("slam", 150)}>
        <p className="wr-rank-unit">Your luck rank</p>
        <p className="wr-rank-num">
          {ordinal(data.rank)}
          <span className="wr-rank-of"> of {data.teams}</span>
        </p>
      </div>
      <Rows
        at={500}
        label="The three luck factors on your rows: points against, your opponents against their projections, and your starts under projection"
        rows={[
          {
            key: "against",
            mark: "Points against",
            name: "Scored against you",
            sub: luckiest(data.points_against_rank, data.teams),
            value: points(data.points_against),
          },
          {
            key: "opponents",
            mark: "Opponents against projection",
            name: over < 0 ? "Under their projections" : "Over their projections",
            sub: luckiest(data.opponents_rank, data.teams),
            value: `${over < 0 ? "−" : "+"}${points(Math.abs(over))}`,
          },
          {
            key: "starts",
            mark: "Starts under projection",
            name: `Of your ${data.starts} starts`,
            sub: luckiest(data.starts_rank, data.teams),
            value: String(data.starts_under),
          },
        ]}
      />
    </Hero>
  );
}

export function M6({ card }: Props<CardOf<"M6">>) {
  const collapse = collapseOf(card.data.breaks);
  return collapse ? (
    <ChanceChart brk={collapse} who="Your" />
  ) : (
    <MarginBars breaks={card.data.breaks} />
  );
}

export function M7({ card, team }: Props<CardOf<"M7">>) {
  const data = card.data;
  return (
    <Versus
      at={100}
      left={{
        name: team?.team ?? "You",
        value: points(data.game.score),
        note: data.game.won ? "Won" : "Lost",
        won: data.game.won,
      }}
      right={{
        name: data.game.opponent.team,
        value: points(data.game.opponent_score),
        note: data.game.won ? "Lost" : "Won",
        won: !data.game.won,
      }}
      middle={`Wk ${data.game.week}`}
    >
      <p className="wr-swing" {...m("rise", 1300)}>
        <span className="wr-swing-seed">{ordinal(data.seed_if_won)}</span>
        <span className="wr-swing-text">
          The seed a win would have given you, not the {ordinal(data.seed)}, and{" "}
          {data.line === "bye" ? "a bye" : "the playoffs"}
        </span>
      </p>
    </Versus>
  );
}

export function M8({ card }: Props<CardOf<"M8">>) {
  const data = card.data;
  return (
    <Hero className="wr-number">
      <BigNumber
        value={record(data.best_lineup_wins, data.best_lineup_losses)}
        unit="With the best lineup each week"
        sub={`You went ${record(data.wins, data.best_lineup_wins + data.best_lineup_losses - data.wins)} with the one you set`}
        motion="swing"
      />
    </Hero>
  );
}

function cost(tile: { price: number | null; round: number; pick: number }): string {
  return tile.price === null ? `Round ${tile.round}, pick ${tile.pick}` : dollars(tile.price);
}

export function M9({ card }: Props<CardOf<"M9">>) {
  const data = card.data;
  const picks = [
    ...data.best.map((pick) => ({ pick, mark: "Best pick" })),
    ...data.worst.map((pick) => ({ pick, mark: "Worst pick" })),
  ];
  return (
    <Hero className="wr-number wr-grade">
      <div className="wr-grade-head">
        <p className="wr-grade-letter" {...m("stamp", 200)}>
          {data.grade}
        </p>
        <p className="wr-grade-rank" {...m("fade", 700)}>
          <span className="wr-grade-unit">Your draft grade</span>
          <span>
            {ordinal(data.rank)} of {data.teams}
          </span>
        </p>
      </div>
      <Rows
        at={900}
        label="Your two best picks and your two worst picks against what their cost usually buys"
        rows={picks.map(({ pick, mark }) => ({
          key: `${mark} ${pick.player.player_id}`,
          mark: "",
          lead: <Shot player={pick.player} className="wr-face" />,
          name: pick.player.name,
          sub: `${mark} · ${cost(pick)}`,
          value: tenths(pick.starter_points),
        }))}
      />
      <p className="wr-list-key" {...m("fade", 1900)}>
        Starter points for you
      </p>
    </Hero>
  );
}

export function M10({ card }: Props<CardOf<"M10">>) {
  const data = card.data;
  const [best] = data.best;
  const [worst] = data.worst;
  const away = data.got_away;
  return (
    <Hero className="wr-list">
      <Rows
        at={200}
        label="Your best add, your worst add, and the one you dropped"
        rows={[
          ...(best
            ? [
                {
                  key: "best",
                  mark: "Best add",
                  lead: <Shot player={best.player} className="wr-face" />,
                  name: best.player.name,
                  sub: `${dollars(best.bid)}, week ${best.week}`,
                  value: tenths(best.starter_points),
                },
              ]
            : []),
          ...(worst
            ? [
                {
                  key: "worst",
                  mark: "Worst add",
                  lead: <Shot player={worst.player} className="wr-face" />,
                  name: worst.player.name,
                  sub: `${dollars(worst.bid)}, week ${worst.week}`,
                  value: tenths(worst.starter_points),
                },
              ]
            : []),
          ...(away
            ? [
                {
                  key: "away",
                  mark: "The one you dropped",
                  lead: <Shot player={away.player} className="wr-face" />,
                  name: away.player.name,
                  sub: `dropped in week ${away.week}`,
                  value: tenths(away.points_after),
                },
              ]
            : []),
        ]}
      />
      <p className="wr-list-key" {...m("fade", 1200)}>
        Starter points for each player
      </p>
    </Hero>
  );
}

function shownTrade(data: CardOf<"M11">["data"]): Trade | undefined {
  return data.hurt ?? data.trades.toSorted((a, b) => b.total - a.total)[0];
}

export function M11({ card, team }: Props<CardOf<"M11">>) {
  const trade = shownTrade(card.data);
  if (!trade) return null;
  const yours =
    trade.sides.find((side) => side.team.roster_id === team?.roster_id) ?? trade.sides[0]!;
  const theirs = trade.sides.find((side) => side !== yours) ?? trade.sides[1]!;
  return (
    <Versus
      at={100}
      middle={`Wk ${trade.week}`}
      left={{
        name: `${theirs.team.team} got`,
        value: tenths(theirs.starter_points),
        note: "their starter points after",
        won: theirs.starter_points > yours.starter_points,
        extra: gotList(theirs),
      }}
      right={{
        name: "You got",
        value: tenths(yours.starter_points),
        note: "your starter points after",
        won: yours.starter_points >= theirs.starter_points,
        extra: gotList(yours),
      }}
    />
  );
}

export function M12({ card }: Props<CardOf<"M12">>) {
  const data = card.data;
  const where = [data.ride.position, data.ride.nfl_team].filter(Boolean).join(" · ");
  const mvp = data.ride.player_id === data.mvp.player_id;
  return (
    <PlayerHero
      player={data.ride}
      value={String(data.weeks)}
      unit="Weeks on your roster"
      meta={
        mvp ? `${where} · ${tenths(data.mvp_points)} starter points, the most on your team` : where
      }
    />
  );
}

export function M13({ card }: Props<CardOf<"M13">>) {
  const data = card.data;
  const up = data.bracket === "winners";
  const games = up ? [...data.games].reverse() : data.games;
  const label = (game: (typeof data.games)[number]) =>
    game.place !== null ? `For ${ordinal(game.place)} place` : up ? "Playoffs" : "Consolation";
  return (
    <Path
      way={up ? "up" : "down"}
      crown={data.final_place === 1}
      head={
        <>
          <p className="wr-path-word">
            {data.final_place === null ? `Seed ${data.seed}` : ordinal(data.final_place)}
          </p>
          <p className="wr-path-meta">
            {data.final_place === null ? "" : "Final place, "}
            {up ? "the playoffs" : "the consolation bracket"}, from the {ordinal(data.seed)} seed
          </p>
        </>
      }
      steps={games.map((game, index) =>
        playoffStep(game, label(game), up ? index === 0 : index === games.length - 1),
      )}
    />
  );
}

const STAT_UNIT: Record<string, string> = {
  wins: "Your wins",
  points_for: "Your points for",
  points_against: "Your points against",
  narrow_wins: "Your narrow wins",
  narrow_losses: "Your narrow losses",
  blowout_wins: "Your blowout wins",
  blowout_losses: "Your blowout losses",
  bad_breaks: "Your bad breaks",
  transactions: "Your moves",
  trades: "Your trades",
  average_bid: "Your average winning bid",
  bench_points: "Your points on the bench",
  luck: "Your luck score",
  best_week: "Your highest week",
  worst_week: "Your lowest week",
};

function statValue(data: CardOf<"M14">["data"]): string {
  if (data.luck_rank !== null) return ordinal(data.luck_rank);
  return Number.isInteger(data.value) ? thousands(data.value) : points(data.value);
}

export function M14({ card, team }: Props<CardOf<"M14">>) {
  const data = card.data;
  const unit =
    data.luck_rank !== null
      ? `Your luck rank of ${data.league.length}`
      : (STAT_UNIT[data.stat] ?? "Your number");
  return (
    <Hero className="wr-number wr-title-stat">
      <p className="wr-award-name" {...m("drop", 100)}>
        {data.label}
      </p>
      <BigNumber value={statValue(data)} unit={unit} at={500} />
      <LeagueBars
        values={data.league}
        yours={team?.roster_id ?? null}
        average={data.league_average}
        show={average}
      />
    </Hero>
  );
}
