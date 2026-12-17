# Wrapped reads the season live and keeps no raw copy

Wrapped is a deck of cards about one whole season. Its build needs each week of the season: the matchups with the
bench points, the transactions with each bid, the stats, the projections, the draft, and both brackets. Brian decided
in the plan `.scratch/season-wrapped/PLAN.md` that the build reads them live from Sleeper at build time.

## The facts

- One live read of cpc 2025 gave 17 weeks, the draft, and both brackets in about 5 s of wall time on 2026-12-17.
- Sleeper keeps a finished season: the league of 2025 has status `complete`, and each week keeps its scores.
- Each league names the league of the season before in `previous_league_id`. `client.toml` names only the leagues of
  the seasons that the weekly build covers.
- The saved history of the weekly build can miss the waiver run after a build, so the midseason report already fetches
  the transactions again.

## The decisions

1. **The build reads the whole season live.** `fetch_season` of `league.provider.sleeper` reads the league, the
   users, the rosters, the draft, each week to the last scored week, both brackets, and the players file. It holds
   them in memory as one `RawSeason`.
2. **Wrapped keeps no raw copy.** The build saves no raw file and no history week. It writes only
   `wrapped-facts.json` into the build folder of the season. The players file stays in the shared cache.
3. **A past season needs no table in `client.toml`.** The fetch starts at the newest league of the client and steps
   back through `previous_league_id` to the asked season.
4. **The saved weekly files stay as they are.** Wrapped never reads them, and the weekly build never reads Wrapped.

## What it costs

- The build needs the network and a live Sleeper. A Sleeper outage stops the build with a plain message.
- Sleeper can correct a stat after a build, so a second build can give a different fact. The publish fixes one result.
- The tests read a saved Sleeper sample under `packages/wrapped/python/tests/fixtures/`, not the network.
