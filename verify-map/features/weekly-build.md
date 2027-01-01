# Weekly build

The weekly build of the pipeline turns the saved inputs of one week into the facts and the page data that the site renders. A rebuild of a saved week reads no live source and calls no model. It writes the facts into the data folder and the page data into the build folder. The site shows the output only after a publish, in the features `Week report` and `Front door`.

## Sub-features

- `build-facts` rebuilds `facts.json` of a saved week from its saved inputs.
- `build-page-json` writes `page.json`, `waiver.json`, and `topics.json` of a saved week. It prints only the path of `page.json`.
- `build-read` reads the week number back from the written `page.json`.

## How to get to it (user POV)

- Run `make -C apps/pipeline facts CLIENT=cpc SEASON=<season> WEEK=<week-1>` in a terminal.
- Run `make -C apps/pipeline page-json CLIENT=cpc SEASON=<season> WEEK=<week-1>` in a terminal.
- Run `make -C apps/pipeline help` for the list of the targets.

## Driving it with verify

Preconditions:

- `uv` is on PATH, and `uv sync --all-packages` ran at the root.
- `git status --short clients/` prints nothing, so the restore loses no change.
- No instance is needed.

- **Rebuild the facts.** Rebuild the facts of the week before the latest week of cpc. Run `bin/verify run --out <proof>/facts -- make -C apps/pipeline facts CLIENT=cpc SEASON=<season> WEEK=<week-1>`. The stdout ends with `clients/cpc/data/<season>/week-<week-1:02>/facts.json`, and `output.txt` ends with `exit code: 0`.
- **Write the page data.** Write `page.json` of the same week. Run `bin/verify run --out <proof>/page-json -- make -C apps/pipeline page-json CLIENT=cpc SEASON=<season> WEEK=<week-1>`. The stdout ends with `clients/cpc/build/<season>/week-<week-1:02>/page.json`, and `output.txt` ends with `exit code: 0`.
- **Read the week back.** Read the season and the week of the written file. Run `bin/verify run --out <proof>/read -- python3 -c "import json, sys; page = json.load(open(sys.argv[1])); print(sys.argv[1], {key: page[key] for key in sys.argv[2:]})" clients/cpc/build/<season>/week-<week-1:02>/page.json season week`. The stdout reads `clients/cpc/build/<season>/week-<week-1:02>/page.json {'season': <season>, 'week': <week-1>}`, with the current season and the week in place of the placeholders.
- **Restore the files.** Put back each file that the rebuild wrote. Run `bin/verify run --out <proof>/restore -- git checkout -- clients/cpc/data/<season>/week-<week-1:02> clients/cpc/build/<season>/week-<week-1:02>`. The output ends with `exit code: 0`, and `git status --short clients/` prints nothing.

## Gotchas

- The rebuild rewrites `facts.json`, `page.json`, `waiver.json`, and `topics.json` of the week before the latest week. Never commit them. The last bullet restores them.
- With no `WEEK`, make stops with `Set WEEK.` and starts no build. With no `SEASON`, the CLI asks Sleeper for its season, so the rebuild reads a live source. Between seasons, Sleeper can name a season other than the season of the saved week. Each make call of this recipe sets `SEASON=<season>` and `WEEK=<week-1>`.
- `uv run --exact` syncs the shared `.venv` to the pipeline. A test of another member that runs at the same time can lose a package.
- The full weekly build fetches live data and calls the writer. This recipe does not prove that part.
- `make -C apps/pipeline sim` with the same flags writes `sim.json` of a saved week into the build folder, with no writer and no network. This recipe does not prove it.
- A client folder with no saved inputs for the week fails the rebuild of the facts.
- The rebuild reads no chart, so it needs no folder `data/nfl/cache/charts/`.
- The make call prints the absolute path of each written file. The recipe checks only its end.
