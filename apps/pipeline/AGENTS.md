# Cornerstone Weekly

## Purpose

This tool builds a weekly report page for each client league under `clients/`. It reads
league data from Sleeper. It writes the chapters of the report and writes the page data. The site in `apps/site` renders the pages.
The root AGENTS.md holds the style, the flow, and the tracker. `GLOSSARY.md` names the chapter of prose a "Prose block".

## Commands

Run these in `apps/pipeline/`. Run `make help` for the full list.

- Install: `make install`.
- Check: `make check`.
- Build a week: `make build CLIENT=cpc WEEK=<W>`.
- Publish a week: `make publish CLIENT=cpc WEEK=<W>`. It commits `clients/<slug>/build/<season>/`, `clients/<slug>/data/<season>/`, and `clients/<slug>/published/<season>/`, then pushes `main`.
- Local API on port 8080: `make -C ../api api`. The API is its own app in `apps/api/`.

## Pipeline

1. Fetch the raw league data from Sleeper.
2. Save the raw data under `clients/<slug>/data/` and cache the shared NFL data under `data/nfl/cache/`, both at the repo root.
3. Compute the stats for each chapter.
4. Write the chapter text with the Anthropic API.
5. Write `page.json` and the images into the build folder `clients/<slug>/build/`.
6. Publish the week folder to `clients/<slug>/published/` of this repo.

## Publish rule

Four commands push `main`: `cornerstone publish` for a week, `cornerstone midseason-publish` for the midseason report, `cornerstone wrapped-publish` for Wrapped, and `make push`. No other command or script pushes the site.

## Tests

- Run `uv run pytest` for the default suite.
- Run a test marked `live` on purpose with `uv run pytest -m live`.
- Run `make check` before a merge.
- Name a rule test `tests/test_rule_<topic>.py`. `make rules` finds each one with no edit.

## Agent skills

### Triage labels

Seven labels: the five default names, unchanged, plus `in-review` and `blocked`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root, shared with the site. See `docs/agents/domain.md`.
