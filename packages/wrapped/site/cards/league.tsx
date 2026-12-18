import { Button } from "@cpc/design/ui/button";
import type { CardOf, PlayoffGame } from "../schema/wrapped";
import { dollars, ordinal, points, tenths, thousands } from "./format";
import {
  Big,
  BreakKey,
  Enter,
  GameRow,
  Path,
  PlayerTile,
  Rank,
  SmallShot,
  TeamAvatar,
  TradeColumns,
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
    <div className="wr-bigs">
      <Big
        size="hero"
        value={thousands(Math.round(data.total_points))}
        label="points scored"
        order={0}
      />
      <Big value={thousands(data.games)} label="games" order={1} />
      <Big value={thousands(data.transactions)} label="moves" order={2} />
      <Big value={thousands(data.trades)} label="trades" order={3} />
      <Big value={dollars(data.dollars_won)} label="won on waivers" order={4} />
    </div>
  );
}

export function L2({ card, avatars }: Props<CardOf<"L2">>) {
  const data = card.data;
  const seed = `seed ${data.seed}${data.bye ? " · bye" : ""}`;
  return (
    <>
      <Enter motion="rise" order={0} className="wr-head">
        <TeamAvatar team={data.team} avatars={avatars} size="lg" />
        <span className="wr-head-text">
          <span className="wr-head-name">{data.team.team}</span>
          <span className="wr-head-meta">
            {data.team.manager} · {seed}
          </span>
        </span>
      </Enter>
      <Path
        games={data.games}
        labelOf={(game) => roundName(data.games, game)}
        end="Champion"
        order={1}
      />
    </>
  );
}

export function L3({ card }: Props<CardOf<"L3">>) {
  const data = card.data;
  return (
    <Rank
      look="tall"
      order={0}
      rows={[
        {
          key: "most-for",
          mark: "PF",
          name: data.most_for.team.team,
          sub: "Most points for",
          value: points(data.most_for.points),
        },
        {
          key: "least-for",
          mark: "PF",
          name: data.least_for.team.team,
          sub: "Fewest points for",
          value: points(data.least_for.points),
        },
        {
          key: "most-against",
          mark: "PA",
          name: data.most_against.team.team,
          sub: "Most points against",
          value: points(data.most_against.points),
        },
      ]}
    />
  );
}

export function L4({ card }: Props<CardOf<"L4">>) {
  const data = card.data;
  return (
    <>
      <Big size="inline" value={data.count} label={`bad breaks for ${data.team.team}`} order={0} />
      <BreakKey counts={data.key} order={1} />
    </>
  );
}

export function L5({ card, avatars }: Props<CardOf<"L5">>) {
  const data = card.data;
  return (
    <>
      <GameRow
        a={data.underdog}
        b={data.favorite}
        scoreA={data.score}
        scoreB={data.opponent_score}
        meta={`Week ${data.week} · projected ${tenths(data.underdog_projection)} to ${tenths(data.favorite_projection)}`}
        avatars={avatars}
        order={0}
      />
      {data.hero ? (
        <PlayerTile
          player={data.hero.player}
          kicker="Underdog hero"
          value={tenths(data.hero.points)}
          unit="pts"
          label={`season average ${points(data.hero.average)}`}
          order={4}
        />
      ) : null}
    </>
  );
}

export function L6({ card, avatars }: Props<CardOf<"L6">>) {
  const { closest, biggest } = card.data;
  return (
    <>
      <GameRow
        a={closest.winner}
        b={closest.loser}
        scoreA={closest.winner_score}
        scoreB={closest.loser_score}
        meta={`Closest · week ${closest.week} · by ${points(closest.margin)}`}
        avatars={avatars}
        order={0}
      />
      <GameRow
        a={biggest.winner}
        b={biggest.loser}
        scoreA={biggest.winner_score}
        scoreB={biggest.loser_score}
        meta={`Biggest blowout · week ${biggest.week} · by ${points(biggest.margin)}`}
        avatars={avatars}
        order={4}
      />
    </>
  );
}

export function L7({ card }: Props<CardOf<"L7">>) {
  const data = card.data;
  return (
    <Rank
      look="tall"
      order={0}
      rows={[
        {
          key: "moves",
          mark: "01",
          name: data.most_transactions.team.team,
          sub: "Most moves",
          value: data.most_transactions.count,
        },
        {
          key: "trades",
          mark: "02",
          name: data.most_trades.team.team,
          sub: "Most trades",
          value: data.most_trades.count,
        },
        {
          key: "bid",
          lead: <SmallShot player={data.biggest_bid.player} />,
          name: data.biggest_bid.player.name,
          sub: `Biggest bid · week ${data.biggest_bid.week} · ${data.biggest_bid.team.team}`,
          value: dollars(data.biggest_bid.bid),
        },
      ]}
    />
  );
}

function perPoint(dollarsPerPoint: number | null): string {
  return dollarsPerPoint === null ? "never started" : `$${points(dollarsPerPoint)} a point`;
}

export function L8({ card }: Props<CardOf<"L8">>) {
  const [best, ...moreBest] = card.data.best;
  const [worst, ...moreWorst] = card.data.worst;
  return (
    <>
      {best ? (
        <div className="wr-sec">
          <PlayerTile
            size="md"
            meta={false}
            player={best.player}
            kicker="Best pickup"
            value={tenths(best.starter_points)}
            unit="pts"
            label={`for ${dollars(best.bid)} · ${best.team.team}`}
            order={0}
          />
          <Rank
            look="compact"
            order={4}
            rows={moreBest.map((pickup) => ({
              key: pickup.player.player_id,
              lead: <SmallShot player={pickup.player} />,
              name: pickup.player.name,
              sub: `${dollars(pickup.bid)} · ${pickup.team.team}`,
              value: tenths(pickup.starter_points),
            }))}
          />
        </div>
      ) : null}
      {worst ? (
        <div className="wr-sec">
          <PlayerTile
            size="md"
            meta={false}
            player={worst.player}
            kicker="Worst pickup"
            value={dollars(worst.bid)}
            label={`${perPoint(worst.dollars_per_point)} · ${worst.team.team}`}
            order={6}
          />
          <Rank
            look="compact"
            order={10}
            rows={moreWorst.map((pickup) => ({
              key: pickup.player.player_id,
              lead: <SmallShot player={pickup.player} />,
              name: pickup.player.name,
              sub: `${dollars(pickup.bid)} · ${pickup.team.team}`,
              value: perPoint(pickup.dollars_per_point),
            }))}
          />
        </div>
      ) : null}
    </>
  );
}

function cost(tile: { price: number | null; round: number; pick: number }): string {
  return tile.price === null ? `round ${tile.round}, pick ${tile.pick}` : dollars(tile.price);
}

export function L9({ card }: Props<CardOf<"L9">>) {
  const row = (tile: CardOf<"L9">["data"]["steals"][number]) => ({
    key: tile.player.player_id,
    lead: <SmallShot player={tile.player} />,
    name: tile.player.name,
    sub: `${cost(tile)} · ${tile.team.team} · ${tile.fate}`,
    value: `${tile.player.position}${tile.points_rank}`,
  });
  return (
    <>
      <div className="wr-sec">
        <p data-a="rise" style={step(0)} className="wr-sub-head">
          Steals · finish at the position
        </p>
        <Rank look="faces" order={1} rows={card.data.steals.map(row)} />
      </div>
      <div className="wr-sec">
        <p data-a="rise" style={step(4)} className="wr-sub-head">
          Busts · finish at the position
        </p>
        <Rank look="faces" order={5} rows={card.data.busts.map(row)} />
      </div>
    </>
  );
}

export function L10({ card }: Props<CardOf<"L10">>) {
  const row = (gap: CardOf<"L10">["data"]["surprises"][number]) => ({
    key: gap.player.player_id,
    lead: <SmallShot player={gap.player} />,
    name: gap.player.name,
    sub: `${tenths(gap.points)} pts · projected ${tenths(gap.projection)}`,
    value: `${gap.gap >= 0 ? "+" : "−"}${tenths(Math.abs(gap.gap))}`,
  });
  return (
    <>
      <div className="wr-sec">
        <p data-a="rise" style={step(0)} className="wr-sub-head">
          Surprises
        </p>
        <Rank look="faces" order={1} rows={card.data.surprises.map(row)} />
      </div>
      <div className="wr-sec">
        <p data-a="rise" style={step(4)} className="wr-sub-head">
          Letdowns
        </p>
        <Rank look="faces" order={5} rows={card.data.letdowns.map(row)} />
      </div>
    </>
  );
}

export function L11({ card }: Props<CardOf<"L11">>) {
  const { trade_of_the_year: year, most_lopsided: lopsided, count } = card.data;
  const same = year.week === lopsided.week && year.total === lopsided.total;
  const [ahead, behind] = [...lopsided.sides].sort((a, b) => b.starter_points - a.starter_points);
  return (
    <>
      <div className="wr-sec">
        <p data-a="rise" style={step(0)} className="wr-sub-head">
          Trade of the year · week {year.week} · 1 of {count}
        </p>
        <TradeColumns trade={year} order={1} />
      </div>
      {same || !ahead || !behind ? null : (
        <p data-a="rise" style={step(3)} className="wr-line">
          <span className="wr-sub-head">Most lopsided · week {lopsided.week}</span>
          <span>
            {ahead.team.team} {tenths(ahead.starter_points)}, {behind.team.team}{" "}
            {tenths(behind.starter_points)}
          </span>
        </p>
      )}
    </>
  );
}

export function L12({ card, avatars }: Props<CardOf<"L12">>) {
  const data = card.data;
  return (
    <>
      <Enter motion="rise" order={0} className="wr-head">
        <TeamAvatar team={data.last} avatars={avatars} size="lg" />
        <span className="wr-head-text">
          <span className="wr-head-name">{data.last.team}</span>
          <span className="wr-head-meta">{data.last.manager} · last place</span>
        </span>
      </Enter>
      <Path
        games={data.toilet_bowl}
        labelOf={(game) => `Toilet bowl · wk ${game.week}`}
        end={
          data.toilet_bowl.at(-1)?.place
            ? ordinal(data.toilet_bowl.at(-1)!.place!) + " place"
            : "Last place"
        }
        order={1}
      />
      {data.fees.length > 0 ? (
        <p data-a="rise" style={step(7)} className="wr-chips">
          {data.fees.map((fee) => (
            <span key={fee.team.roster_id} className="wr-chip">
              {fee.team.team} · {dollars(fee.amount)}
            </span>
          ))}
        </p>
      ) : null}
    </>
  );
}

export function L13({ card, openDeck, yourTeam }: Props<CardOf<"L13">>) {
  return (
    <>
      <ol className="wr-rank wr-rank--awards" aria-label="The awards">
        {card.data.map((award, index) => (
          <li key={award.team.roster_id} data-a="rise" style={step(index / 2)}>
            <Button
              variant="plain"
              className="wr-award"
              aria-label={`Play the deck of ${award.team.team}: ${award.title}`}
              onClick={() => openDeck(award.team.roster_id)}
            >
              <span className="wr-rank-name">{award.team.team}</span>
              <span className="wr-rank-sub">{award.title}</span>
            </Button>
          </li>
        ))}
      </ol>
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
