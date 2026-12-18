# wrapped: the story decks of one finished season

## Knows

- The live read of one season in `season.py`: the raw season that `fetch_season` of `league.provider.sleeper` gives, its history, its teams, the seeds, and both brackets (`cpc-wrapped`, imported as `wrapped`). A playoff week pairs each team by the game of its bracket.
- The kickoff of each NFL game in `kickoff.py`, from the nflverse schedule `games.csv`. It maps the nflverse team codes to the Sleeper codes.
- The bad breaks in `breaks.py`: the losses by 2 points or less, the collapses, the losses as the favorite, the losses above the median, and the early exits with their knock-ons. The win chance fits the spread of a score around its projection on the season.
- The facts of the 14 cards of the deck of each manager in `manager_facts.py`, and one printed line per manager. What could have been reuses `best_score` and `lineup_choices` of `midseason`, and the draft reuses `draft_rows`.
- The facts of the 12 data cards of the league deck in `league_facts.py`, and one printed line per card. The draft reuses `draft_value` of `midseason`, and the adds and the trades reuse its stints. The busiest card ranks the Transaction count, which counts a drop alone.
- The text of each card in `prose.py`, written and checked by `write_and_verify` of `facts` with the voice and the rules of `prompts/`, and the published decks and the review of a build in `published.py`. A card that fails twice takes its template text. The story player in `site/` plays the decks over the home page.
- `tests/fixtures/games-2025.csv` holds the regular-season rows of the nflverse schedule of 2025, with only the columns of a kickoff.
- `tests/fixtures/cpc-2025.json` is a saved Sleeper sample of the finished cpc 2025 season of 2026-12-17. It keeps only the players of a roster, a draft, or a transaction, and only the stat keys that a card reads.

## Ports

- The app hands in the raw season: the pipeline passes the newest league id of the client and the season to the fetch, which steps back through `previous_league_id`.
- The app hands in the kickoffs of the season, read with `fetch_kickoffs` into the shared nflverse cache.
- The app hands in the two fees of the toilet bowl from the values of `week`, and the Claude call: the Claude API with a key, else `claude -p`.

## Does not do

- It keeps no copy of the raw data and saves no weekly file (ADR 0050). The pipeline writes only the facts file of the season, wrapped-facts.json, in its build folder.
- It imports no app, only `league`, `facts`, and `midseason`. `tests/test_layers.py` of the pipeline checks it.
- It picks no writer and pushes nothing. The pipeline publishes the decks, and the home page plays them.
