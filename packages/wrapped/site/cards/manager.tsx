import type { CSSProperties } from "react";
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

type MedianWeek = CardOf<"M15">["data"]["weeks"][number];

function luckOf(week: MedianWeek): "lucky" | "unlucky" | undefined {
  if (week.won && !week.median_won) return "lucky";
  if (!week.won && week.median_won) return "unlucky";
  return undefined;
}

const WEEK_STEP = 55;

export function M15({ card }: Props<CardOf<"M15">>) {
  const data = card.data;
  const moved = data.seed !== data.seed_without;
  const biggest = data.biggest?.week ?? null;
  const lit = data.weeks.some((week) => luckOf(week));
  const seedAt = 300 + data.weeks.length * WEEK_STEP + 250;
  return (
    <Hero className="wr-median">
      <div className="wr-seed">
        <p className="wr-seed-unit" {...m("fade", 100)}>
          Your seed
        </p>
        <p className="wr-seed-num" {...m("slam", seedAt)}>
          {ordinal(data.seed)}
        </p>
        {moved ? (
          <p className="wr-seed-was" {...m("rise", seedAt + 520)}>
            <s>{ordinal(data.seed_without)}</s> on head-to-head alone
          </p>
        ) : null}
      </div>
      <div className="wr-median-box">
        <div
          className="wr-median-weeks"
          role="img"
          aria-label={`${data.weeks.length} weeks: ${data.lucky_wins.length} won under the median, ${data.unlucky_losses.length} lost over it`}
        >
          {data.weeks.map((week, index) => (
            <span
              key={week.week}
              className="wr-median-week"
              data-mark
              data-lit={luckOf(week)}
              data-ring={week.week === biggest ? "" : undefined}
              {...m("pop", 300 + index * WEEK_STEP)}
            >
              {week.week}
            </span>
          ))}
        </div>
        {lit ? (
          <p className="wr-viz-key" {...m("fade", seedAt)}>
            Gold: won under the median. Rose: lost over it.
          </p>
        ) : null}
      </div>
    </Hero>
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

function opponentsLine(over: number): string {
  return `Your opponents scored ${points(Math.abs(over))} ${over < 0 ? "under" : "over"} their projections`;
}

const RAIL_STEP = 420;

export function M5({ card }: Props<CardOf<"M5">>) {
  const data = card.data;
  const rails = [
    {
      key: "against",
      name: `Opponents scored ${points(data.points_against)} against you`,
      rank: data.points_against_rank,
    },
    {
      key: "opponents",
      name: opponentsLine(data.opponents_over_projection),
      rank: data.opponents_rank,
    },
    {
      key: "starts",
      name: `${data.starts_under} of your ${data.starts} starts scored under projection`,
      rank: data.starts_rank,
    },
  ];
  const heroAt = 300 + rails.length * RAIL_STEP + 500;
  const along = (rank: number) => (data.teams > 1 ? (rank - 1) / (data.teams - 1) : 0);
  return (
    <Hero className="wr-luck">
      <div className="wr-rank">
        <p className="wr-rank-num" {...m("slam", heroAt)}>
          {ordinal(data.rank)}
        </p>
        <p className="wr-rank-unit" {...m("fade", 100)}>
          <span>Your luck rank</span> <span>of {data.teams}</span>
        </p>
      </div>
      <div className="wr-rails-box">
        <ol
          className="wr-rails"
          aria-label="Three luck factors, each ranked from the luckiest"
          style={{ "--n": data.teams } as CSSProperties}
        >
          {rails.map((rail, index) => (
            <li key={rail.key} className="wr-rail" {...m("fade", 200 + index * RAIL_STEP)}>
              <span className="wr-rail-name">{rail.name}</span>
              <span
                className="wr-rail-track"
                data-mark
                style={
                  {
                    "--at": along(rail.rank).toFixed(4),
                    "--d": `${300 + index * RAIL_STEP}ms`,
                  } as CSSProperties
                }
              >
                <i className="wr-rail-trail" aria-hidden />
                <span
                  className="wr-puck"
                  data-mark
                  aria-label={`${ordinal(rail.rank)} of ${data.teams}`}
                >
                  {rail.rank}
                </span>
              </span>
            </li>
          ))}
        </ol>
        <p className="wr-rail-ends" {...m("fade", 200)}>
          <span>Luckiest</span>
          <span>Unluckiest</span>
        </p>
      </div>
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

function cost(pick: { price: number | null; round: number; pick: number }): string {
  return pick.price === null ? `Rd ${pick.round}, pick ${pick.pick}` : dollars(pick.price);
}

function signed(x: number): string {
  return `${x < 0 ? "−" : "+"}${tenths(Math.abs(x))}`;
}

const PICK_STEP = 140;

export function M9({ card }: Props<CardOf<"M9">>) {
  const data = card.data;
  const picks = [...data.best, ...data.worst];
  const widest = Math.max(...picks.map((pick) => Math.abs(pick.surplus)), 1);
  const auction = picks.some((pick) => pick.price !== null);
  return (
    <Hero className="wr-grade">
      <div className="wr-grade-head">
        <p className="wr-grade-letter" data-mark data-grade={data.grade} {...m("stamp", 200)}>
          {data.grade}
        </p>
        <p className="wr-grade-rank" {...m("fade", 650)}>
          <span className="wr-grade-unit">Your draft grade</span>
          <span>
            {ordinal(data.rank)} of {data.teams}
          </span>
        </p>
      </div>
      <div className="wr-picks-box">
        <ol
          className="wr-picks"
          aria-label="Your two best picks and your two worst picks against what their cost usually buys"
        >
          {picks.map((pick, index) => (
            <li
              key={`${index} ${pick.player.player_id}`}
              className="wr-pick"
              {...m("rise", 900 + index * PICK_STEP)}
            >
              <Shot player={pick.player} className="wr-face" />
              <span className="wr-pick-name">{pick.player.name}</span>
              <span className="wr-pick-surplus" data-sign={pick.surplus < 0 ? "under" : "over"}>
                {signed(pick.surplus)}
              </span>
              <span className="wr-pick-meta">
                {cost(pick)} · {tenths(pick.starter_points)} pts
              </span>
              <span
                className="wr-pick-bar"
                data-mark
                data-sign={pick.surplus < 0 ? "under" : "over"}
                style={{ "--w": (Math.abs(pick.surplus) / widest).toFixed(4) } as CSSProperties}
              >
                <i className="wr-pick-zero" aria-hidden />
                <i
                  className="wr-pick-fill"
                  aria-hidden
                  {...m("grow-x", 1150 + index * PICK_STEP, { "--dur": "620ms" } as CSSProperties)}
                />
              </span>
            </li>
          ))}
        </ol>
        <p className="wr-viz-key" {...m("fade", 1150 + picks.length * PICK_STEP)}>
          Bars: over or under what {auction ? "the price" : "the pick"} buys.
        </p>
      </div>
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
