# The current season is the newest season with a published week

The plan `.scratch/multi-season/PLAN.md` gets the site, the pipeline, and the API ready for a second season. Each part
picked its season in its own way. The Python `latest_season` and the site build took the newest season table of
`client.toml`. The site reader `latestSeason` took the newest season folder with a week page. The build helper
`latestSeasonDir` took the newest season folder, empty or not. So a new table `[seasons.2027]` moved the analyzer and the
API to 2027 while the pages stayed on 2026, and an empty `published/2027/` removed the managers pages.

## The decision

Each part reads one season, the **current season**: the newest season of `client.toml` that has a published week. A
published week is a file `published/<season>/week-NN/page.json` of the client. A client with no published week uses its
newest season table.

- `current_season` of `packages/league/python/src/league/client.py` gives it, and `Client.current_season` reads it once
  per Client. `load_client` with no season takes it. Each API route reads `client.current_season`.
- `currentSeason` of `apps/site/scripts/client-build.mjs` gives it. The build writes it into `client-values.ts`, and
  each site reader reads `clientValues.season`. Only the current season builds the managers routes.
- The API image keeps the page file of each published week, so the API on Fly reads the same season as the site.

## The cost

- A new season table changes no page and no API answer. The first publish of a week of the new season moves the site and
  the API at one time. Before that publish, the API serves the last season.
- Each reader of the season reads one folder list per build or per API start.
- A season folder with season files but no week page does not count. The first week page of a season must publish
  before its season files show.
