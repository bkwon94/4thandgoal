# A new season

The site, the pipeline, and the API follow the **current season**: the newest season of `client.toml` that has a
published week (ADR 0045). No Makefile, workflow, or recipe of the verify map names a season year.
`scripts/season_year_rule.py` fails on a year in them. So a new season needs these steps only.

1. Add the table `[seasons.<year>]` with the league id of the new season to `clients/<slug>/client.toml` of each client.
   This changes no page and no API answer.
2. Build the first week of the new season: `make -C apps/pipeline build CLIENT=<slug> WEEK=<week>`. With no `SEASON`,
   the CLI takes the season that Sleeper is in.
3. Publish that week: `make -C apps/pipeline publish CLIENT=<slug> WEEK=<week>`. The publish moves the site and the
   API to the new season at one time.
4. Launch the site with `bin/verify launch --client cpc`, and run `bin/verify smoke`. Each recipe opens the routes of
   the current season, because `map drive` and the smoke run put the season in place of `<season>`.

These parts follow the current season with no edit:

- Each target of `apps/pipeline/Makefile` passes `--season` only when `SEASON` is set.
- The daily refresh of `.github/workflows/refresh.yml` sends no season, and the refresh route refreshes the current
  season.
- Each recipe of `verify-map/features/` writes `<season>` for the season, and names no week number. `<week>` is the
  newest published week of the season, also in the playoffs. `<week-1>` and `<week-2>` are the two weeks before it. A
  recipe with `<week-2>` needs three published weeks.
- The ladder of the power rankings ends with the regular season, so its recipe picks a tab by its place, not by `<week>`.

To run a command on another season, set `SEASON`, such as `make -C apps/pipeline facts CLIENT=cpc WEEK=13 SEASON=<year>`.
