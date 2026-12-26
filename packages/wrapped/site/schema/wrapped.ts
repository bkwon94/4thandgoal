import { z } from "zod";

const team = z.object({ roster_id: z.number().int(), team: z.string(), manager: z.string() });
const player = z.object({
  player_id: z.string(),
  name: z.string(),
  position: z.string(),
  nfl_team: z.string().nullable().optional(),
});
const game = z.object({
  week: z.number().int(),
  winner: team,
  loser: team,
  winner_score: z.number(),
  loser_score: z.number(),
  margin: z.number(),
});
const playoffGame = z.object({
  week: z.number().int(),
  round: z.number().int(),
  place: z.number().int().nullable(),
  opponent: team,
  score: z.number(),
  opponent_score: z.number(),
  won: z.boolean(),
});
const weekScore = z.object({
  week: z.number().int(),
  opponent: team,
  score: z.number(),
  opponent_score: z.number(),
  won: z.boolean(),
  week_median: z.number(),
});
const breakKind = z.enum([
  "one_score_loss",
  "collapse",
  "lost_as_favorite",
  "above_median_loss",
  "early_exit",
]);
const breakCount = z.object({ kind: breakKind, label: z.string(), count: z.number().int() });
const winChance = z.object({
  chance: z.number(),
  kickoff: z.string(),
  lead: z.number(),
  left: z.array(player),
  opponent_left: z.array(player),
  left_projection: z.number(),
  opponent_left_projection: z.number(),
});
const kickoffChance = z.object({ kickoff: z.string(), chance: z.number() });
const lostStarter = z.object({
  player,
  projection: z.number(),
  points: z.number(),
  snap_share: z.number().nullable(),
  cause: player,
});
const badBreak = z.object({
  week: z.number().int(),
  team,
  opponent: team,
  won: z.boolean(),
  score: z.number(),
  opponent_score: z.number(),
  margin: z.number(),
  projection: z.number(),
  opponent_projection: z.number(),
  week_median: z.number(),
  kinds: z.array(breakKind),
  collapse: winChance.nullable(),
  chances: z.array(kickoffChance).default([]),
  lost_starters: z.array(lostStarter),
  points_lost: z.number(),
});
const upsetSide = z.object({
  team,
  count: z.number().int(),
  games: z.array(z.object({ week: z.number().int(), opponent: team, gap: z.number() })),
});
const pickup = z.object({
  team,
  player,
  week: z.number().int(),
  bid: z.number().int(),
  starts: z.number().int(),
  starter_points: z.number(),
  dollars_per_point: z.number().nullable(),
});
const fate = z.enum(["stayed", "traded", "dropped"]);
const draftTile = z.object({
  team,
  player,
  round: z.number().int(),
  pick: z.number().int(),
  price: z.number().int().nullable(),
  cost_rank: z.number().int(),
  points: z.number(),
  points_rank: z.number().int(),
  fate,
});
const gradedPick = z.object({
  player,
  round: z.number().int(),
  pick: z.number().int(),
  price: z.number().int().nullable(),
  starter_points: z.number(),
  expected: z.number(),
  surplus: z.number(),
});
const draftRank = z.object({
  team,
  rank: z.number().int(),
  teams: z.number().int(),
  grade: z.string(),
  surplus: z.number(),
});
const projectionGap = z.object({
  player,
  points: z.number(),
  projection: z.number(),
  gap: z.number(),
  games: z.number().int(),
});
const tradeSide = z.object({
  team,
  got: z.array(z.object({ player, starter_points: z.number() })),
  picks: z.number().int(),
  dollars: z.number().int(),
  starter_points: z.number(),
});
const trade = z.object({
  week: z.number().int(),
  sides: z.array(tradeSide),
  total: z.number(),
  gap: z.number(),
});
const teamPoints = z.object({ team, points: z.number() });
const teamCount = z.object({ team, count: z.number().int() });

const card = <Id extends string, Data extends z.ZodType>(id: Id, data: Data) =>
  z.object({
    id: z.literal(id),
    title: z.string(),
    text: z.string(),
    template: z.boolean(),
    data,
  });

const leagueCards = [
  card(
    "L1",
    z.object({
      games: z.number().int(),
      regular_games: z.number().int(),
      playoff_games: z.number().int(),
      total_points: z.number(),
      transactions: z.number().int(),
      trades: z.number().int(),
      bids_won: z.number().int(),
      bids_lost: z.number().int(),
      dollars_won: z.number().int(),
      dollars_bid: z.number().int(),
    }),
  ),
  card(
    "L2",
    z.object({
      team,
      seed: z.number().int(),
      bye: z.boolean(),
      games: z.array(playoffGame),
      final: game,
    }),
  ),
  card("L3", z.object({ most_for: teamPoints, least_for: teamPoints, most_against: teamPoints })),
  card(
    "L4",
    z.object({
      teams: z.array(z.object({ team, count: z.number().int(), losses: z.number().int() })),
      team,
      count: z.number().int(),
      key: z.array(breakCount),
      worst: badBreak,
    }),
  ),
  card(
    "L5",
    z.object({
      count: z.number().int(),
      wins: upsetSide,
      losses: upsetSide,
      biggest: z.object({
        week: z.number().int(),
        underdog: team,
        favorite: team,
        underdog_projection: z.number(),
        favorite_projection: z.number(),
        gap: z.number(),
        score: z.number(),
        opponent_score: z.number(),
      }),
    }),
  ),
  card("L6", z.object({ closest: game, biggest: game })),
  card(
    "L7",
    z.object({
      most_transactions: teamCount,
      most_trades: teamCount,
      biggest_bid: z.object({ team, player, bid: z.number().int(), week: z.number().int() }),
    }),
  ),
  card("L8", z.object({ best: z.array(pickup), worst: z.array(pickup) })),
  card(
    "L9",
    z.object({
      draft_type: z.string(),
      steals: z.array(draftTile),
      busts: z.array(draftTile),
      best_draft: draftRank,
      worst_draft: draftRank,
    }),
  ),
  card("L10", z.object({ surprises: z.array(projectionGap), letdowns: z.array(projectionGap) })),
  card(
    "L11",
    z.object({ count: z.number().int(), trade_of_the_year: trade, most_lopsided: trade }),
  ),
  card(
    "L12",
    z.object({
      last: team,
      second_last: team,
      toilet_bowl: z.array(playoffGame),
      fees: z.array(z.object({ team, amount: z.number().int() })),
    }),
  ),
  card("L13", z.array(z.object({ team, title: z.string() }))),
  card(
    "L14",
    z.object({
      teams: z.number().int(),
      rows: z.array(z.object({ team, rank: z.number().int(), score: z.number() })),
      league: z.array(z.object({ team, rank: z.number().int(), score: z.number() })),
    }),
  ),
] as const;

const managerCards = [
  card(
    "M1",
    z.object({
      wins: z.number().int(),
      losses: z.number().int(),
      points_for: z.number(),
      points_against: z.number(),
      seed: z.number().int(),
      final_place: z.number().int().nullable(),
      points_for_rank: z.number().int(),
      teams: z.number().int(),
      median: z
        .object({
          head_to_head_wins: z.number().int(),
          head_to_head_losses: z.number().int(),
          median_wins: z.number().int(),
          median_losses: z.number().int(),
        })
        .nullable()
        .default(null),
    }),
  ),
  card("M2", z.object({ best: weekScore, worst: weekScore, weeks: z.array(weekScore) })),
  card("M3", z.object({ player, points: z.number(), game: weekScore })),
  card(
    "M4",
    z.object({
      narrow_wins: z.number().int(),
      narrow_losses: z.number().int(),
      blowout_wins: z.number().int(),
      blowout_losses: z.number().int(),
    }),
  ),
  card(
    "M5",
    z.object({
      rank: z.number().int(),
      teams: z.number().int(),
      score: z.number(),
      points_against: z.number(),
      points_against_rank: z.number().int(),
      opponents_over_projection: z.number(),
      opponents_rank: z.number().int(),
      starts_under: z.number().int(),
      starts: z.number().int(),
      starts_rank: z.number().int(),
      wins: z.number().int(),
      all_play_wins: z.number(),
      schedule_rank: z.number().int(),
      best_schedule: z.object({ of: team, wins: z.number().int(), losses: z.number().int() }),
      worst_schedule: z.object({ of: team, wins: z.number().int(), losses: z.number().int() }),
    }),
  ),
  card(
    "M6",
    z.object({ count: z.number().int(), key: z.array(breakCount), breaks: z.array(badBreak) }),
  ),
  card(
    "M7",
    z.object({
      game: weekScore,
      seed: z.number().int(),
      seed_if_won: z.number().int(),
      line: z.enum(["bye", "playoffs"]),
    }),
  ),
  card(
    "M8",
    z.object({
      best_lineup_wins: z.number().int(),
      best_lineup_losses: z.number().int(),
      wins: z.number().int(),
      bench_points: z.number(),
      losses_won: z.number().int(),
      bench_save: z
        .object({
          week: z.number().int(),
          opponent: team,
          margin: z.number(),
          bench: player,
          bench_points: z.number(),
          starter: player.nullable(),
          starter_points: z.number(),
        })
        .nullable(),
    }),
  ),
  card(
    "M9",
    z.object({
      draft_type: z.string(),
      grade: z.string(),
      rank: z.number().int(),
      teams: z.number().int(),
      surplus: z.number(),
      best: z.array(gradedPick),
      worst: z.array(gradedPick),
    }),
  ),
  card(
    "M10",
    z.object({
      adds: z.number().int(),
      bids_won: z.number().int(),
      bids_lost: z.number().int(),
      average_bid: z.number().nullable(),
      best: z.array(pickup),
      worst: z.array(pickup),
      got_away: z
        .object({
          player,
          week: z.number().int(),
          points_after: z.number(),
          teams: z.array(team),
        })
        .nullable(),
    }),
  ),
  card(
    "M11",
    z.object({ trades: z.array(trade), hurt: trade.nullable(), hurt_gap: z.number().nullable() }),
  ),
  card(
    "M12",
    z.object({ ride: player, weeks: z.number().int(), mvp: player, mvp_points: z.number() }),
  ),
  card(
    "M13",
    z.object({
      bracket: z.enum(["winners", "losers"]).nullable(),
      games: z.array(playoffGame),
      seed: z.number().int(),
      final_place: z.number().int().nullable(),
    }),
  ),
  card(
    "M14",
    z.object({
      stat: z.string(),
      label: z.string(),
      value: z.number(),
      league_average: z.number(),
      league: z.array(z.object({ roster_id: z.number().int(), value: z.number() })),
      luck_rank: z.number().int().nullable().default(null),
    }),
  ),
  card(
    "M15",
    z.object({
      wins: z.number().int(),
      losses: z.number().int(),
      head_to_head_wins: z.number().int(),
      head_to_head_losses: z.number().int(),
      seed: z.number().int(),
      seed_without: z.number().int(),
      lucky_wins: z.array(weekScore),
      unlucky_losses: z.array(weekScore),
      biggest: weekScore.nullable(),
      weeks: z.array(
        z.object({
          week: z.number().int(),
          score: z.number(),
          week_median: z.number(),
          won: z.boolean(),
          median_won: z.boolean(),
        }),
      ),
    }),
  ),
] as const;

const cardSchema = z.discriminatedUnion("id", [...leagueCards, ...managerCards]);

const deckSchema = z.object({ team: team.nullable(), cards: z.array(cardSchema) });

export const wrappedSchema = z.object({
  season: z.number().int(),
  league_name: z.string(),
  card_seconds: z.number().positive(),
  league: deckSchema,
  managers: z.array(deckSchema),
});

export type Wrapped = z.infer<typeof wrappedSchema>;
export type Deck = z.infer<typeof deckSchema>;
export type Card = z.infer<typeof cardSchema>;
export type CardId = Card["id"];
export type CardOf<Id extends CardId> = Extract<Card, { id: Id }>;
export type Team = z.infer<typeof team>;
export type Player = z.infer<typeof player>;
export type PlayoffGame = z.infer<typeof playoffGame>;
export type WeekScore = z.infer<typeof weekScore>;
export type Trade = z.infer<typeof trade>;
export type BadBreak = z.infer<typeof badBreak>;
