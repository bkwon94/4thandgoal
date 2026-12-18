import type { CardOf, Pickup, PlayoffGame } from "../schema/wrapped";
import { dollars, ordinal, points, record, tenths, thousands } from "./format";
import {
  BreakKey,
  Big,
  Enter,
  GameRow,
  Path,
  PlayerTile,
  Rank,
  SmallShot,
  TradeColumns,
  WeekChart,
  badgesOf,
  step,
} from "./parts";
import type { VizProps as Props } from "./props";

function place(final: number | null, seed: number): string {
  return final === null ? `seed ${seed}` : ordinal(final);
}

export function M1({ card }: Props<CardOf<"M1">>) {
  const data = card.data;
  return (
    <div className="wr-bigs">
      <Big size="hero" value={record(data.wins, data.losses)} label="record" order={0} />
      <Big
        value={place(data.final_place, data.seed)}
        label={`final place of ${data.teams}`}
        order={1}
      />
      <Big value={ordinal(data.seed)} label="seed" order={2} />
      <Big
        value={points(data.points_for)}
        label={`points for · ${ordinal(data.points_for_rank)}`}
        order={3}
      />
      <Big value={points(data.points_against)} label="points against" order={4} />
    </div>
  );
}

export function M2({ card }: Props<CardOf<"M2">>) {
  const data = card.data;
  return (
    <>
      <div className="wr-duo">
        <Big value={points(data.best.score)} label={`best · week ${data.best.week}`} order={0} />
        <Big value={points(data.worst.score)} label={`worst · week ${data.worst.week}`} order={1} />
      </div>
      <WeekChart weeks={data.weeks} best={data.best} worst={data.worst} order={2} />
    </>
  );
}

export function M3({ card }: Props<CardOf<"M3">>) {
  const { player, game } = card.data;
  return (
    <PlayerTile
      player={player}
      kicker={`Week ${game.week}`}
      value={tenths(card.data.points)}
      unit="pts"
      label={`${game.won ? "Won" : "Lost"} ${points(game.score)}-${points(game.opponent_score)} against ${game.opponent.team}`}
      order={0}
    />
  );
}

export function M4({ card }: Props<CardOf<"M4">>) {
  const data = card.data;
  return (
    <>
      <div className="wr-bigs wr-bigs--four">
        <Big size="lg" value={data.narrow_wins} label="narrow wins" order={0} />
        <Big size="lg" value={data.narrow_losses} label="narrow losses" order={1} />
        <Big size="lg" value={data.blowout_wins} label="blowout wins" order={2} />
        <Big size="lg" value={data.blowout_losses} label="blowout losses" order={3} />
      </div>
      <p data-a="rise" style={step(4)} className="wr-note">
        Narrow: less than 10 points. Blowout: 20 points or more.
      </p>
    </>
  );
}

export function M5({ card }: Props<CardOf<"M5">>) {
  const data = card.data;
  return (
    <div className="wr-bigs">
      <Big
        size="hero"
        value={record(data.all_play_wins, data.all_play_losses)}
        label="against every team, every week"
        order={0}
      />
      <Big value={ordinal(data.points_against_rank)} label="in points against" order={1} />
      <Big value={points(data.points_against)} label="points against" order={2} />
      <Big
        value={record(data.best_schedule.wins, data.best_schedule.losses)}
        label={`with the schedule of ${data.best_schedule.of.team}`}
        order={3}
      />
      <Big
        value={record(data.worst_schedule.wins, data.worst_schedule.losses)}
        label={`with the schedule of ${data.worst_schedule.of.team}`}
        order={4}
      />
    </div>
  );
}

export function M6({ card }: Props<CardOf<"M6">>) {
  const data = card.data;
  const breaks = [...data.breaks].sort((a, b) => a.week - b.week);
  return (
    <>
      <Big size="inline" value={data.count} label="bad breaks" order={0} />
      <ol className="wr-games" aria-label="Each bad break">
        {breaks.map((item, index) => (
          <li key={item.week} data-a="rise" style={step(1 + index / 2)}>
            <span className="wr-games-week">Wk {item.week}</span>
            <span className="wr-games-team">{item.opponent.team}</span>
            <span className="wr-games-kinds">{badgesOf(item.kinds)}</span>
            <span className="wr-games-score">
              {points(item.score)}-{points(item.opponent_score)}
            </span>
          </li>
        ))}
      </ol>
      <BreakKey counts={data.key} order={2 + breaks.length / 2} />
    </>
  );
}

export function M7({ card, team, avatars }: Props<CardOf<"M7">>) {
  const data = card.data;
  const you = team ?? { roster_id: 0, team: "You", manager: "" };
  return (
    <>
      <Enter motion="rise" order={0} className="wr-swap">
        <span className="wr-swap-seed">{ordinal(data.seed)}</span>
        <span className="wr-swap-arrow" aria-hidden>
          →
        </span>
        <span className="wr-swap-seed wr-swap-seed--alt">{ordinal(data.seed_if_won)}</span>
        <span className="wr-bl">
          your seed, then the seed with a win: {data.line === "bye" ? "a bye" : "the playoffs"}
        </span>
      </Enter>
      <GameRow
        a={you}
        b={data.game.opponent}
        scoreA={data.game.score}
        scoreB={data.game.opponent_score}
        meta={`The swing game · week ${data.game.week}`}
        avatars={avatars}
        order={1}
      />
    </>
  );
}

export function M8({ card }: Props<CardOf<"M8">>) {
  const data = card.data;
  const save = data.bench_save;
  return (
    <>
      <div className="wr-duo">
        <Big
          value={record(data.best_lineup_wins, data.best_lineup_losses)}
          label="with the best lineup"
          order={0}
        />
        <Big value={points(data.bench_points)} label="points on the bench" order={1} />
      </div>
      {save ? (
        <PlayerTile
          player={save.bench}
          kicker={`Week ${save.week} · lost by ${points(Math.abs(save.margin))}`}
          value={tenths(save.bench_points)}
          unit="pts"
          label={
            save.starter
              ? `on the bench, while ${save.starter.name} scored ${tenths(save.starter_points)}`
              : "on the bench"
          }
          order={2}
        />
      ) : null}
    </>
  );
}

function cost(tile: { price: number | null; round: number; pick: number }): string {
  return tile.price === null ? `round ${tile.round}, pick ${tile.pick}` : dollars(tile.price);
}

export function M9({ card }: Props<CardOf<"M9">>) {
  const row = (tile: CardOf<"M9">["data"]["best"][number]) => ({
    key: tile.player.player_id,
    lead: <SmallShot player={tile.player} />,
    name: tile.player.name,
    sub: `${cost(tile)} · ${tile.fate}`,
    value: tenths(tile.starter_points),
  });
  return (
    <>
      <div className="wr-sec">
        <p data-a="rise" style={step(0)} className="wr-sub-head">
          Best picks · starter points
        </p>
        <Rank look="faces" order={1} rows={card.data.best.map(row)} />
      </div>
      <div className="wr-sec">
        <p data-a="rise" style={step(4)} className="wr-sub-head">
          Worst picks · starter points
        </p>
        <Rank look="faces" order={5} rows={card.data.worst.map(row)} />
      </div>
    </>
  );
}

function pickupRow(pickup: Pickup, mark: string) {
  return {
    key: `${mark}-${pickup.player.player_id}`,
    mark,
    name: pickup.player.name,
    value: `${dollars(pickup.bid)} · ${tenths(pickup.starter_points)}`,
  };
}

export function M10({ card }: Props<CardOf<"M10">>) {
  const data = card.data;
  const [best, ...moreBest] = data.best;
  const [worst, ...moreWorst] = data.worst;
  const rows = [
    ...moreBest.map((pickup) => pickupRow(pickup, "Good")),
    ...moreWorst.map((pickup) => pickupRow(pickup, "Bad")),
  ];
  return (
    <>
      <div className="wr-bigs wr-bigs--three">
        <Big size="sm" value={thousands(data.adds)} label="adds" order={0} />
        <Big
          size="sm"
          value={record(data.bids_won, data.bids_lost)}
          label="bids won-lost"
          order={1}
        />
        <Big
          size="sm"
          value={data.average_bid === null ? "none" : dollars(Math.round(data.average_bid))}
          label="average bid"
          order={2}
        />
      </div>
      <div className="wr-pair wr-pair--two">
        {best ? (
          <PlayerTile
            size="md"
            meta={false}
            player={best.player}
            kicker="Best pickup"
            value={tenths(best.starter_points)}
            unit="pts"
            label={`for ${dollars(best.bid)}`}
            order={3}
          />
        ) : null}
        {worst ? (
          <PlayerTile
            size="md"
            meta={false}
            player={worst.player}
            kicker="Worst pickup"
            value={dollars(worst.bid)}
            label={
              worst.dollars_per_point === null
                ? "never started"
                : `$${points(worst.dollars_per_point)} a point`
            }
            order={5}
          />
        ) : null}
      </div>
      <div className="wr-sec">
        <p data-a="rise" style={step(7)} className="wr-sub-head">
          More adds · bid · points
        </p>
        <Rank
          look="compact"
          order={8}
          rows={[
            ...rows,
            ...(data.got_away
              ? [
                  {
                    key: "got-away",
                    mark: "Gone",
                    name: data.got_away.player.name,
                    value: `wk ${data.got_away.week} · ${tenths(data.got_away.points_after)}`,
                  },
                ]
              : []),
          ]}
        />
      </div>
    </>
  );
}

export function M11({ card }: Props<CardOf<"M11">>) {
  const data = card.data;
  const shown = data.hurt ?? [...data.trades].sort((a, b) => b.total - a.total)[0];
  if (!shown) return null;
  const head = data.hurt
    ? `The trade that hurt · week ${shown.week}`
    : `${data.trades.length === 1 ? "Your one trade" : `Biggest of ${data.trades.length}`} · week ${shown.week}`;
  return (
    <div className="wr-sec">
      <p data-a="rise" style={step(0)} className="wr-sub-head">
        {head}
      </p>
      <TradeColumns trade={shown} order={1} />
    </div>
  );
}

export function M12({ card }: Props<CardOf<"M12">>) {
  const data = card.data;
  return (
    <div className="wr-pair wr-pair--stack">
      <PlayerTile
        player={data.ride}
        kicker="Ride or die"
        value={String(data.weeks)}
        unit="weeks"
        label="on your roster"
        order={0}
      />
      <PlayerTile
        player={data.mvp}
        kicker="MVP"
        value={tenths(data.mvp_points)}
        unit="pts"
        label="as your starter"
        order={4}
      />
    </div>
  );
}

function playoffLabel(bracket: CardOf<"M13">["data"]["bracket"], game: PlayoffGame): string {
  const name = bracket === "winners" ? "Playoffs" : "Consolation";
  return `${name} · wk ${game.week}`;
}

export function M13({ card }: Props<CardOf<"M13">>) {
  const data = card.data;
  const final = data.final_place;
  return (
    <>
      <Enter motion="rise" order={0} className="wr-place">
        <span className="wr-place-value">{final === null ? "—" : ordinal(final)}</span>
        <span className="wr-head-text">
          <span className="wr-head-name">final place</span>
          <span className="wr-head-meta">
            {data.bracket === "winners" ? "playoffs" : "consolation bracket"} · seed {data.seed}
          </span>
        </span>
      </Enter>
      {data.games.length > 0 ? (
        <Path
          games={data.games}
          labelOf={(game) => playoffLabel(data.bracket, game)}
          end={
            final === 1 ? "Champion" : final === null ? "Season over" : `${ordinal(final)} place`
          }
          order={1}
        />
      ) : null}
    </>
  );
}

export function M14({ card }: Props<CardOf<"M14">>) {
  const data = card.data;
  const value = Number.isInteger(data.value) ? thousands(data.value) : points(data.value);
  return (
    <Enter motion="pop" order={0} className="wr-award-title">
      <span className="wr-award-label">{data.label}</span>
      <span className="wr-award-value">{value}</span>
      <span className="wr-bl">league average {points(data.league_average)}</span>
    </Enter>
  );
}
