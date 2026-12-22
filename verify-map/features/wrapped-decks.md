# Wrapped decks

The pipeline writes the text of each card of Wrapped of a finished season: the league deck and the deck of each manager. Each card has a title of 6 words or fewer and a text of 30 words or fewer, checked against the facts. The writer is the Claude API when the shell has a key, else `claude -p` on the subscription. The build prints the size of the largest prompt of each deck, and writes `wrapped.json` and `wrapped-review.md` into the build folder of the season. It refuses a season that Sleeper has not finished. No page shows the decks yet.

## Sub-features

- `wrapped-decks-build` writes `wrapped.json` and `wrapped-review.md` of a finished season and prints the prompt sizes.
- `wrapped-decks-read` reads the count of decks and cards back from the written file.
- `wrapped-decks-review` names the writer and each template card in the review file.
- `wrapped-decks-refuse` refuses a season in progress and names its last scored week.
- `wrapped-decks-publish` asks `[y/N]` first, then copies `wrapped.json` to the published folder, commits it, and pushes it. An answer other than `y` prints `Not published.`.

## How to get to it (user POV)

- Run `make -C apps/pipeline wrapped CLIENT=cpc SEASON=<season>` in a terminal.
- Run `make -C apps/pipeline wrapped-publish CLIENT=cpc SEASON=<season>` in a terminal, after a build.

## Driving it with verify

Preconditions:

- `uv` is on PATH, and `uv sync --all-packages` ran at the root.
- `claude` is on PATH and logged in, for the build of a finished season with no `ANTHROPIC_API_KEY`. The refusal calls no writer.
- The network reaches `api.sleeper.app` and `github.com` for the nflverse schedule.
- `clients/cpc/build/<season>/` holds no `wrapped.json`, so the last bullet proves that the refusal wrote no deck.
- No instance is needed.

- **Refuse the season in progress.** Run the build on the current season, and print its exit code. Run `bin/verify run --out <proof>/refuse -- sh -c 'env -u ANTHROPIC_API_KEY make -C apps/pipeline wrapped CLIENT=cpc SEASON=<season>; echo "exit code of the build: $?"'`. Before the final, the stdout says `season of cpc is not finished`, names the last scored week, and ends with `exit code of the build: 2`. After the final, it writes the decks and ends with `exit code of the build: 0`.
- **Check that no deck was written.** Run `bin/verify run --out <proof>/no-deck -- test ! -e clients/cpc/build/<season>/wrapped.json`. Before the final, the output ends with `exit code: 0`: the file does not exist.

## Gotchas

- The recipe uses `<season>`, the current season, which is in progress until the final. A finished season, such as the season before it, builds the decks. The tests of a plan name that year.
- A build calls Claude once to write and once to check each card, about 330 calls for 12 managers. With `claude -p` it takes about 10 minutes and costs no API money.
- Never run `wrapped-publish` in a recipe: it pushes `main`.
- Never commit `wrapped.json`, `wrapped-review.md`, or `wrapped-facts.json` of a build. Remove them after a run.
- A card that fails its checks twice takes its template text. The review lists each one.
