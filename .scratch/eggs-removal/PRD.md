# Eggs removal: the eggs feature leaves the repo

Status: ready-for-agent
Date: 2026-12-05
Apps: both, plus the API. The site loses the egg board page, the egg banner, the egg hunt, and its tests. The API loses the eggs routes, the egg store, and its settings. The pipeline loses the `egg-draft` and `egg-drop` commands and the egg drop step of `publish`.
Spec branch: `eggs-removal`.
Source: the grill session of 2026-12-05, Q1 to Q6. No map, because no fog was left. ADR 0033 sent the change here, because it moves a seam.
Tickets: none yet. `4ag:to-tickets` writes them.

## Problem Statement

The eggs feature never ran in a real hunt, and Brian does not plan to run one. Its code is still in all three apps and in a whole workspace package, `packages/eggs/`. That is about 166 files.

The dead code has a cost on each change:

1. CI runs the egg tests, and the browser check has its own `eggs` Playwright project and a special rule in the shard reporter.
2. The API starts only with a commissioner key for each client of the eggs package. It also mounts four route groups that no page uses.
3. `publish` runs an egg drop as its last step, on each weekly build.
4. Other packages, such as the analyzer and the manager pages, carry hooks and comments that only exist for the egg hunt.
5. `GLOSSARY.md` holds about ten egg terms. A reader must learn them, but they name nothing that runs.

## Solution

The eggs feature leaves the repo in one spec and one PR.

1. The package `packages/eggs/` is deleted, both its Python half and its site half. It leaves both workspaces and both lock files.
2. The site has no egg board page, no egg banner, no egg hunt, and no egg entry in the menu. A visit to the old egg board path gets the normal 404 page of the site.
3. The API has no eggs routes, no egg store, no egg rate limits, and no commissioner key. A call to an old eggs path gets 404.
4. The pipeline has no `egg-draft` and no `egg-drop` command. `publish` ends after its deploy step, with no egg drop.
5. A client has no `eggs` package and no `[values.eggs]` table. The client schema no longer accepts them.
6. `GLOSSARY.md` has no egg terms. The term **Commissioner** stays, with a definition that does not name eggs.
7. After the merge, Brian deletes the volume folder and unsets the secrets on Fly by hand. The PR body gives the exact commands and a check for each one.

## User Stories

1. As a manager, I want the site to show no egg banner on the home page, so that I see no contest that does not exist.
2. As a manager, I want the menu to show no egg board, so that each entry leads to a page that has content.
3. As a manager, I want a press or a hold on an avatar or a table cell to do nothing new, so that no "Crack the egg" button shows.
4. As a manager, I want the old egg board path to show the normal 404 page, so that an old link fails in a clear way.
5. As a manager, I want the trade analyzer to work as before, so that the removal costs me nothing.
6. As a manager, I want the manager pages to work as before, so that the removal costs me nothing.
7. As a manager, I want the front door and its tour to work as before, so that the removal costs me nothing.
8. As a manager, I want the site to send no egg check to the API, so that the site makes fewer calls.
9. As the commissioner, I want the weekly `publish` to end with no egg drop, so that a build has one step less that can warn.
10. As the commissioner, I want no `egg-draft` and no `egg-drop` command, so that the pipeline help lists only real work.
11. As the commissioner, I want the API to start with no commissioner key, so that a deploy needs one secret less for each client.
12. As the commissioner, I want the API to serve no eggs routes, so that no open route exists that no page uses.
13. As the commissioner, I want an exact list of manual steps on Fly, so that I can delete the egg folder and the secrets with no guess.
14. As the commissioner, I want a check for each manual step, so that I know that each step worked.
15. As the commissioner, I want a client config with an `eggs` package to fail the client check, so that the feature cannot come back by a typo.
16. As the commissioner, I want the client `cpc` to keep each other package, so that nothing else changes for its managers.
17. As an agent, I want `GLOSSARY.md` to hold no egg terms, so that I do not learn words for code that does not exist.
18. As an agent, I want the term Commissioner defined without eggs, so that the site copy rule "the commissioner" still has a source.
19. As an agent, I want no hook in another package that only the egg hunt reads, so that I do not keep dead code alive.
20. As an agent, I want each hook that another reader still uses to stay, so that the removal breaks nothing.
21. As an agent, I want a comment that names the egg hunt to name the real reader, or to go away, so that each comment is true.
22. As an agent, I want the browser check to have no `eggs` project and no egg rule in the shard reporter, so that CI is simpler.
23. As an agent, I want the API image to hold no eggs package, so that the image is smaller and the Dockerfile is true.
24. As an agent, I want `uv sync --all-packages` and `pnpm install` to pass with no eggs member, so that a fresh checkout works.
25. As an agent, I want `make check` to pass at the end, so that the removal leaves the repo green.
26. As an agent, I want the old egg folders under `.scratch/` to stay as history, so that the record of past work is not lost.
27. As an agent, I want each open egg ticket set to `wontfix`, so that the state file and the queue show no egg work.
28. As an agent, I want ADR 0036 to stay as it is, so that an ADR stays a record of its own time.
29. As an agent, I want the flow list and the evidence labels to name no egg flow, so that a smoke run picks no dead flow.
30. As an agent, I want the site fixtures to hold no egg data, so that a test reads only real shapes.

## Implementation Decisions

- **One rule for hooks.** A hook in another package goes away only when the egg hunt is its only reader. A hook that another reader uses stays, and its comment names the real reader. A closed side tab stays in the page, because a screen reader needs it. This covers `data-trade-answer`, the trade key, the stable id `lean-word`, the stable ids of the player rows, the stable id helper of the design package, and the side tabs.
- **The package goes whole.** `packages/eggs/` is deleted. Its workspace entries, the site dependency `@cpc/eggs`, the `transpilePackages` entry, the API dependency `cpc-eggs`, the first-party list of the API lint config, and the API image lines all go. Both lock files are made again with `uv sync --all-packages` and `pnpm install`.
- **The client shape.** The client schema of the league package drops `eggs` from the packages it accepts, and drops the `eggs` values table. `clients/cpc/client.toml` drops `eggs` from its packages and drops `[values.eggs]`. This is a removal of a shape, so it adds no new field.
- **The site.** The egg route folder, the egg board page, the egg banner of the home page, the egg band, the egg menu entry, the egg hunt targets, and their styles go. The shell props, the client values, the route list, and the config stop reading eggs. The site build of a client stops copying any egg data.
- **The API.** The four eggs route groups, the egg check limit, the board read limit, the commissioner guard, the egg store, `CORNERSTONE_EGGS_DIR`, and the commissioner key settings go. The app starts for every client with no eggs check. `fly.toml` drops the `CORNERSTONE_EGGS_DIR` line. The analyzer rate limit keeps each window that another route still uses.
- **The pipeline.** The `egg-draft` and `egg-drop` commands, their modules, their Makefile targets, and the `--eggs-file` flag of `publish` go. `publish` ends with the step before the egg drop. The evidence labels and the evidence questions drop each egg entry.
- **The tests.** Each test file of eggs goes, in the site, the API, and the pipeline. AT-33 of `front-door-tour.spec.ts` goes, because it only proves that no egg check goes out. The `eggs` Playwright project, the `test:eggs` script, and the egg rule of the shard reporter go. Each other test that names eggs keeps its real assert and drops only the egg part.
- **The records.** `GLOSSARY.md` drops each egg term. **Commissioner** stays with a definition that does not name eggs. No new ADR, because git can undo a removal. ADR 0036 stays as it is. `apps/site/AGENTS.md`, the package READMEs, and the API README drop each egg line.
- **The tracker.** The old egg folders under `.scratch/` stay. Each open egg ticket gets `Status: wontfix`, and its queue task gets the `wontfix` close.
- **Live data.** The code change touches nothing on Fly. After the merge, Brian deletes `/data/eggs` on the volume and runs `fly secrets unset` for each `CORNERSTONE_COMMISSIONER_KEY_<SLUG>`. The PR body gives each command and a check. The egg file `~/cpc-eggs/` is outside the repo, so Brian deletes it himself if he wants. No backup, because no hunt ever ran.

## Testing Decisions

- A good test here checks behavior from the outside: a page, a route, a command, a sync. It does not check that a file is gone. A search of the repo is evidence, not a test.
- **Seam 1: the site, as a browser sees it.** The existing Playwright floor on the built client `cpc` shows no egg banner, no egg menu entry, and a 404 page on the old egg board path. Prior art: `apps/site/e2e/floor-rules.spec.ts` and `front-door-tour.spec.ts`.
- **Seam 2: the API, as an HTTP client sees it.** The FastAPI test client shows that an old eggs path answers 404, and that the app starts with no commissioner key. Prior art: `apps/api/tests/test_api.py`.
- **Seam 3: the pipeline CLI.** The CLI parser has no `egg-draft` and no `egg-drop` command, and `publish` takes no `--eggs-file`. Prior art: `apps/pipeline/tests/test_cli.py`.
- **Seam 4: the client check.** A client config with the `eggs` package fails the client schema. Prior art: `apps/pipeline/tests/test_client.py` and the client tests of the league package.
- **The whole repo.** `uv sync --all-packages`, `pnpm install --frozen-lockfile`, and `make check` pass. CI runs the full suite.
- Brian checks these four seams with the spec.

## Out of Scope

- The deletion of the data and the secrets on Fly. Brian does these by hand after the merge, from the commands in the PR body.
- The egg file `~/cpc-eggs/` on the Mac of Brian.
- A change to ADR 0036 or any other ADR.
- The deletion of the old egg folders under `.scratch/`.
- A change to the published data of past weeks under `clients/<slug>/published/`. A search found the word "egg" there only in normal prose, such as "a goose egg".
- Any new feature in the space the egg banner leaves on the home page. The page closes the gap as it is.

## Further Notes

- A grep at the start of the session found about 166 files outside `.scratch/` that name eggs. The `packages/eggs/` folder holds 87 of them.
- Some hits in the clients data, such as projections and blurbs, are prose like "goose egg". They are not part of the feature and stay.
- The removal should come before any new work on the home page, so that the work does not touch the egg banner.
