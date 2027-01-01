# Wrapped facts

The pipeline reads one whole season of a league live from Sleeper, with the kickoffs of the nflverse schedule, and writes the facts of the league deck and of the deck of each manager of Wrapped. It prints one line per league card and one line per manager, and writes `wrapped-facts.json` into the build folder of the season. It keeps no copy of the raw data and calls no model. No page reads this file. The decks show the facts through `wrapped.json`.

## Sub-features

- `wrapped-facts-lines` prints one line per data card of the league deck, from L1 to L12, then L14, the luck of the league.
- `wrapped-facts-file` writes `wrapped-facts.json` of the season into the build folder.
- `wrapped-facts-managers` prints one line per manager with the record, the seed, the final place, the title, the luck rank, the draft grade with its rank, and the cards with a story. In a season with the median game, the line also gives the head-to-head record, the median record, and the seed without the median game.
- `wrapped-facts-read` reads the season and the last week back from the written file.
- `wrapped-facts-manager-read` reads the count of managers and the cards of one manager back from the written file.

## How to get to it (user POV)

- Run `make -C apps/pipeline wrapped-facts CLIENT=cpc SEASON=<season>` in a terminal.
- Run `make -C apps/pipeline help` for the list of the targets.

## Driving it with verify

Preconditions:

- `uv` is on PATH, and `uv sync --all-packages` ran at the root.
- The network reaches `api.sleeper.app` and `github.com` for the nflverse schedule.
- `clients/cpc/build/<season>/wrapped-facts.json` does not exist, so the last bullet removes only the file of this run.
- No instance is needed.

- **Write the league facts.** Read the season of cpc live and write its facts. Run `bin/verify run --out <proof>/facts -- make -C apps/pipeline wrapped-facts CLIENT=cpc SEASON=<season>`. The stdout has one line for each card from `L1 The season in numbers:` to `L12 The bottom:`, then `L14 The luck of the league:` with 4 teams. Then it has one line per manager with `luck rank` and `draft grade`, which ends with `Cards: M1` and the other cards with a story. In a season with the median game, `M15` follows `M1`, and the line holds `head-to-head`, `median`, and `without the median game`. The output ends with `clients/cpc/build/<season>/wrapped-facts.json` and `exit code: 0`.
- **Read the facts back.** Read the season, the last week, and the count of games of the written file. Run `bin/verify run --out <proof>/read -- python3 -c "import json, sys; league = json.load(open(sys.argv[1]))['league']; print(sys.argv[1], league['season'], league['last_week'], league['numbers']['games'])" clients/cpc/build/<season>/wrapped-facts.json`. The stdout reads `clients/cpc/build/<season>/wrapped-facts.json <season>`, then the last scored week and the count of games.
- **Read the facts of the managers.** Read the count of managers and the cards of the first manager of the written file. Run `bin/verify run --out <proof>/managers -- python3 -c "import json, sys; managers = json.load(open(sys.argv[1]))['managers']; first = next(iter(managers.values())); print(len(managers), first['team']['manager'], first['season']['wins'], first['season']['losses'], sorted(key for key, value in first.items() if value is not None))" clients/cpc/build/<season>/wrapped-facts.json`. The stdout starts with the count of rosters, `12` in cpc, then the manager, the wins, the losses, and the names of the facts with a value.
- **Remove the file.** Remove the file that the run wrote. Run `bin/verify run --out <proof>/restore -- rm clients/cpc/build/<season>/wrapped-facts.json`. The output ends with `exit code: 0`, and `git status --short clients/` prints nothing.

## Gotchas

- The command needs `SEASON`. With no `SEASON`, make stops and names it.
- A season of the past needs no table in `client.toml`: the fetch steps back from the newest league through `previous_league_id`. The tests of a plan pass the year of a finished season of cpc.
- The current season of `cpc` has the median game, so each manager line holds `M15` and `head-to-head`. The season before it has no median game, so its lines hold neither.
- The record, the seed, and the points of some teams of `cpc` differ from the published pages of this season. The pages count the saved scores, and one saved week has scores that a person patched after a rescinded trade. This command reads the live scores of Sleeper, which have no patch.
- The line `L4 Bad breaks:` gives the count of each team, the leader, and the worst break. The line `L5 Upsets:` gives the count of upsets, the team with the most upset wins, the team with the most upset losses, and the biggest upset.
- A season in progress gives the facts up to its last scored week. Before the finals have scores, the line L2 says `no final result yet.`, and the line L12 says `no toilet bowl final yet.`
- Never commit `wrapped-facts.json`. The last bullet removes it.
- The read downloads the nflverse schedule into `data/nfl/cache/nflverse/games.csv` when that copy is older than one day. With no network, the command stops before that download with `Sleeper request failed:`. When only the download fails, the command uses the old copy and logs a warning. With no copy, it stops with a traceback that ends with `NoSchedule`.
- The line of a manager says `no final place` until the place game of that team has a score. Some place games are in the second playoff round, so some managers get a place before the final. A card with no story yet drops out.
- The read takes a few seconds and fetches the players file again when its cache under `data/nfl/cache/` is older than one day.
