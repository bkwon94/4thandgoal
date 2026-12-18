import type { CardOf, PlayoffGame } from "../schema/wrapped";
import { dollars, kickoffLabel, ordinal, points, record, tenths, thousands } from "./format";
import {
  ChanceChart,
  Cutout,
  Enter,
  Face,
  Label,
  Ladder,
  PlayerLine,
  Roll,
  Rows,
  ScoreBug,
  Stat,
  Tally,
  TradeSwap,
  WeekLine,
  collapseOf,
  shortKind,
  step,
} from "./parts";
import type { VizProps as Props } from "./props";

function place(final: number | null, seed: number): string {
  return final === null ? `seed ${seed}` : ordinal(final);
}

const NO_TEAM = { roster_id: 0, team: "You", manager: "" };

export function M1({ card }: Props<CardOf<"M1">>) {
  const data = card.data;
  return (
    <>
      <Stat size="hero" value={record(data.wins, data.losses)} label="record" order={0} />
      <div className="wr-strip">
        <Stat
          size="sm"
          value={place(data.final_place, data.seed)}
          label={`final place of ${data.teams}`}
          order={2}
        />
        <Stat size="sm" value={ordinal(data.seed)} label="seed" order={3} />
        <Stat
          size="sm"
          value={points(data.points_for)}
          label={`points for · ${ordinal(data.points_for_rank)}`}
          order={4}
        />
        <Stat size="sm" value={points(data.points_against)} label="points against" order={5} />
      </div>
    </>
  );
}

export function M2({ card }: Props<CardOf<"M2">>) {
  const data = card.data;
  return (
    <>
      <WeekLine weeks={data.weeks} best={data.best} worst={data.worst} order={0} />
      <div className="wr-duo">
        <Stat
          size="md"
          hi
          value={points(data.best.score)}
          label={`peak · week ${data.best.week} · vs ${data.best.opponent.team}`}
          order={3}
        />
        <Stat
          size="md"
          value={points(data.worst.score)}
          label={`floor · week ${data.worst.week} · ${data.worst.won ? "still a win" : `vs ${data.worst.opponent.team}`}`}
          order={4}
        />
      </div>
    </>
  );
}

export function M3({ card }: Props<CardOf<"M3">>) {
  const { player, game } = card.data;
  return (
    <>
      <Cutout player={player} order={0}>
        <Stat size="hero" value={tenths(card.data.points)} label="points" order={2} />
      </Cutout>
      <PlayerLine player={player} meta={`week ${game.week}`} order={3} />
      <Label order={4}>
        {game.won ? "Won" : "Lost"} {points(game.score)}-{points(game.opponent_score)} against{" "}
        {game.opponent.team}
      </Label>
    </>
  );
}

export function M4({ card }: Props<CardOf<"M4">>) {
  const data = card.data;
  return (
    <>
      <div className="wr-board" role="table" aria-label="Close games and blowouts">
        <div role="row" className="wr-board-head">
          <span role="columnheader" />
          <span role="columnheader">Won</span>
          <span role="columnheader">Lost</span>
        </div>
        {[
          {
            name: "Narrow",
            rule: "under 10",
            won: data.narrow_wins,
            lost: data.narrow_losses,
            order: 0,
          },
          {
            name: "Blowout",
            rule: "20 or more",
            won: data.blowout_wins,
            lost: data.blowout_losses,
            order: 2,
          },
        ].map((line) => (
          <div
            key={line.name}
            role="row"
            className="wr-board-row"
            data-a="rise"
            style={step(line.order)}
          >
            <span role="rowheader" className="wr-board-name">
              {line.name}
              <small>{line.rule}</small>
            </span>
            <span role="cell" className="wr-board-cell" data-hi>
              <Roll value={String(line.won)} />
            </span>
            <span role="cell" className="wr-board-cell">
              <Roll value={String(line.lost)} />
            </span>
          </div>
        ))}
      </div>
      <Label order={4}>Margins in points</Label>
    </>
  );
}

export function M5({ card }: Props<CardOf<"M5">>) {
  const data = card.data;
  return (
    <>
      <Stat
        size="hero"
        value={record(data.all_play_wins, data.all_play_losses)}
        label="against every team, every week"
        order={0}
      />
      <Rows
        order={2}
        rows={[
          {
            key: "best",
            mark: "Best",
            name: `Schedule of ${data.best_schedule.of.team}`,
            value: record(data.best_schedule.wins, data.best_schedule.losses),
          },
          {
            key: "worst",
            mark: "Worst",
            name: `Schedule of ${data.worst_schedule.of.team}`,
            value: record(data.worst_schedule.wins, data.worst_schedule.losses),
          },
          {
            key: "against",
            mark: ordinal(data.points_against_rank),
            name: "Points against",
            value: points(data.points_against),
          },
        ]}
      />
    </>
  );
}

export function M6({ card, team }: Props<CardOf<"M6">>) {
  const data = card.data;
  const collapse = collapseOf(data.breaks);
  if (collapse) {
    return (
      <>
        <div className="wr-peak" data-a="rise" style={step(0)}>
          <span className="wr-peak-value">
            <span>{tenths(collapse.collapse!.chance * 100)}%</span>
            <i className="wr-strike" aria-hidden />
          </span>
          <span className="wr-peak-label">
            Win chance in week {collapse.week} at the {kickoffLabel(collapse.collapse!.kickoff)}{" "}
            kickoff, up {points(collapse.collapse!.lead)}
          </span>
        </div>
        <ChanceChart brk={collapse} order={1} />
        <ScoreBug
          left={{ team: team ?? collapse.team, score: collapse.score, won: false }}
          right={{ team: collapse.opponent, score: collapse.opponent_score, won: true }}
          middle="Final"
          order={3}
        />
      </>
    );
  }
  const breaks = [...data.breaks]
    .filter((each) => !each.won)
    .sort((a, b) => a.margin - b.margin)
    .slice(0, 3)
    .sort((a, b) => a.week - b.week);
  return (
    <>
      <Enter motion="rise" order={0} className="wr-tally-row wr-tally-row--hero">
        <Tally count={data.count} order={0} />
        <span className="wr-tally-text">
          <b>{data.count}</b> bad breaks
        </span>
      </Enter>
      <Rows
        order={2}
        label="The bad breaks with the widest margins"
        rows={breaks.map((each) => ({
          key: String(each.week),
          mark: `Wk ${each.week}`,
          name: each.opponent.team,
          sub: each.kinds.map(shortKind).join(" · "),
          value: `${points(each.score)}-${points(each.opponent_score)}`,
        }))}
      />
    </>
  );
}

export function M7({ card, team }: Props<CardOf<"M7">>) {
  const data = card.data;
  const you = team ?? NO_TEAM;
  return (
    <>
      <Enter motion="pop" order={0} className="wr-seeds">
        <span className="wr-seed">{ordinal(data.seed)}</span>
        <svg className="wr-seed-arrow" viewBox="0 0 48 24" aria-hidden>
          <path pathLength={1} d="M2 12 H44 M34 3 L45 12 L34 21" />
        </svg>
        <span className="wr-seed wr-seed--alt">{ordinal(data.seed_if_won)}</span>
      </Enter>
      <Label order={1}>
        Your seed, then your seed with a win: {data.line === "bye" ? "a bye" : "the playoffs"}
      </Label>
      <ScoreBug
        left={{ team: you, score: data.game.score, won: data.game.won }}
        right={{ team: data.game.opponent, score: data.game.opponent_score, won: !data.game.won }}
        middle={`Wk ${data.game.week}`}
        order={3}
      />
    </>
  );
}

export function M8({ card }: Props<CardOf<"M8">>) {
  const data = card.data;
  const save = data.bench_save;
  return (
    <>
      {save ? (
        <>
          <Cutout player={save.bench} order={0}>
            <Stat
              size="lg"
              hi
              value={tenths(save.bench_points)}
              label="on your bench that week"
              order={2}
            />
          </Cutout>
          <PlayerLine
            player={save.bench}
            meta={`week ${save.week} · lost by ${points(Math.abs(save.margin))}`}
            order={3}
          />
        </>
      ) : null}
      <div className="wr-duo">
        <Stat
          size={save ? "sm" : "hero"}
          value={record(data.best_lineup_wins, data.best_lineup_losses)}
          label="with the best lineup"
          order={4}
        />
        <Stat size="sm" value={points(data.bench_points)} label="bench points, season" order={5} />
      </div>
    </>
  );
}

function cost(tile: { price: number | null; round: number; pick: number }): string {
  return tile.price === null ? `round ${tile.round}, pick ${tile.pick}` : dollars(tile.price);
}

export function M9({ card }: Props<CardOf<"M9">>) {
  const [best, ...more] = card.data.best;
  const row = (tile: CardOf<"M9">["data"]["best"][number], mark: string) => ({
    key: `${mark}-${tile.player.player_id}`,
    lead: <Face player={tile.player} />,
    mark,
    name: tile.player.name,
    sub: `${cost(tile)} · ${tile.fate}`,
    value: tenths(tile.starter_points),
  });
  return (
    <>
      {best ? (
        <>
          <Cutout player={best.player} size="md" order={0}>
            <Stat
              size="lg"
              hi
              value={tenths(best.starter_points)}
              label={`starter points for ${cost(best)}`}
              order={2}
            />
          </Cutout>
          <PlayerLine player={best.player} meta="best pick" order={3} />
        </>
      ) : null}
      <Rows
        order={4}
        rows={[
          ...more.slice(0, 1).map((tile) => row(tile, "Best")),
          ...card.data.worst.slice(0, 1).map((tile) => row(tile, "Worst")),
        ]}
      />
    </>
  );
}

export function M10({ card }: Props<CardOf<"M10">>) {
  const data = card.data;
  const [best] = data.best;
  const [worst] = data.worst;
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
          <PlayerLine player={best.player} meta="best pickup" order={3} />
        </>
      ) : null}
      <div className="wr-strip wr-strip--three">
        <Stat size="sm" value={thousands(data.adds)} label="adds" order={4} />
        <Stat
          size="sm"
          value={record(data.bids_won, data.bids_lost)}
          label="bids won-lost"
          order={5}
        />
        <Stat
          size="sm"
          value={data.average_bid === null ? "none" : dollars(Math.round(data.average_bid))}
          label="average bid"
          order={6}
        />
      </div>
      <Rows
        order={7}
        rows={[
          ...(worst && !data.got_away
            ? [
                {
                  key: "worst",
                  lead: <Face player={worst.player} />,
                  mark: "Worst",
                  name: worst.player.name,
                  sub: dollars(worst.bid),
                  value:
                    worst.dollars_per_point === null
                      ? "never started"
                      : `$${points(worst.dollars_per_point)} a point`,
                },
              ]
            : []),
          ...(data.got_away
            ? [
                {
                  key: "got-away",
                  lead: <Face player={data.got_away.player} />,
                  mark: "Gone",
                  name: data.got_away.player.name,
                  sub: `dropped · week ${data.got_away.week}`,
                  value: `${tenths(data.got_away.points_after)} after`,
                },
              ]
            : []),
        ]}
      />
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
    <>
      <Label order={0}>{head}</Label>
      <TradeSwap trade={shown} order={1} />
    </>
  );
}

export function M12({ card }: Props<CardOf<"M12">>) {
  const data = card.data;
  const same = data.ride.player_id === data.mvp.player_id;
  return (
    <>
      <Cutout player={data.ride} order={0}>
        <Stat size="hero" value={String(data.weeks)} label="weeks on your roster" order={2} />
      </Cutout>
      <PlayerLine
        player={data.ride}
        meta={same ? "ride or die and MVP" : "ride or die"}
        order={3}
      />
      {same ? (
        <Stat
          size="md"
          hi
          value={tenths(data.mvp_points)}
          label="starter points, the most on the team"
          order={4}
        />
      ) : (
        <Rows
          order={4}
          rows={[
            {
              key: "mvp",
              lead: <Face player={data.mvp} />,
              mark: "MVP",
              name: data.mvp.name,
              sub: "the most starter points",
              value: tenths(data.mvp_points),
            },
          ]}
        />
      )}
    </>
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
      <Stat
        size="hero"
        hi={final === 1}
        value={final === null ? "—" : ordinal(final)}
        label={`final place · ${data.bracket === "winners" ? "playoffs" : "consolation bracket"} · seed ${data.seed}`}
        order={0}
      />
      {data.games.length > 0 ? (
        <Ladder games={data.games} labelOf={(game) => playoffLabel(data.bracket, game)} order={2} />
      ) : null}
    </>
  );
}

export function M14({ card }: Props<CardOf<"M14">>) {
  const data = card.data;
  const value = Number.isInteger(data.value) ? thousands(data.value) : points(data.value);
  return (
    <Enter motion="pop" order={0} className="wr-medal">
      <span className="wr-medal-label">{data.label}</span>
      <Stat
        size="hero"
        value={value}
        label={data.league_average === 0 ? "" : `league average ${points(data.league_average)}`}
        order={1}
      />
    </Enter>
  );
}
