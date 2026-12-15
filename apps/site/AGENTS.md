# 4thandgoal site

The Next.js site. It builds one client, named by the env value `CLIENT`. The build copies `clients/$CLIENT/published/`
into `public/`, and the site renders each `public/<season>/week-NN/page.json` and its images.
The root AGENTS.md holds the style, the flow, and the tracker.

## Commands

Run these in `apps/site/`.

- Install: `pnpm install`
- Dev server: `CLIENT=cpc pnpm dev`
- Build the static export: `CLIENT=cpc pnpm build`. The `prebuild` step checks `client.toml` and writes the generated files.
- Test: `pnpm test`. It runs `pnpm test:bun`. The tests read the generated files, so run `pnpm check:fast` or a build first.
- Test on Bun: `pnpm test:bun [<bun test flag> ...]`. `scripts/bun-test.mjs` runs `bun test --isolate` from `apps/site` on `src/`, `scripts/`, `test/`, `properties/`, and the `site/` folder of each package. With `--isolate`, each file has its own global, module registry, and window, in the same worker process. The preload `test/preload.ts` gives happy-dom, and `bunfig.toml` of `apps/site` loads it. `bunfig.toml` does not read `isolate`, so a direct `bun test` call needs the flag.
- Run one shard of the unit suite: set `BUN_TEST_SHARD=<i>/<n>`, such as `BUN_TEST_SHARD=2/3 pnpm test:bun`. The split uses the time of each file in `bun-test-timings.json`. Refresh that file with `pnpm test:bun --timings=bun-test-timings.json --update-timings`.
- Run only the tests that a diff can reach: set `BUN_TEST_BASE=<ref>`, such as `BUN_TEST_BASE=main pnpm test:bun`. It adds `bun test --changed=<ref>`. A diff that names a file of `FULL_SUITE_FILES` in `scripts/test-scope.mjs`, such as the lock file or the preload, runs the full suite. CI sets it on a PR only.
- Check the export: `CLIENT=cpc pnpm check:export`. Run it after `pnpm build`, with the same `CLIENT`.
- Check the readability floor: `CLIENT=cpc pnpm check:floor`. Run it after `pnpm build`, with the same `CLIENT`. Add `-g <route>` to check one page. It runs the parallel pass, then the tests tagged `@timing` alone with one worker.
- Test the rules of the floor, the full-page shot, the smoke run, and the CLI verify: `pnpm test:floor`. It needs Chromium and WebKit once: `pnpm exec playwright install chromium webkit`.
- Pick: `bin/verify pick [--base <ref>] [<file> ...]` at the repo root. It prints the features of `verify-map/pick.json` that the diff since the merge base picks. The default base is `main`.
- Smoke run: `bin/verify smoke --out <dir> [<feature> ...]` at the repo root. It drives the recipe of each named feature of the feature map with the browser actions of the CLI, at 390x660 WebKit and 1280x800 Chromium. A layout feature adds 810x980 and 1080x740. A feature that calls Claude runs once, at 390x660. It uses the live instance when Doctor is green, so it builds nothing. Otherwise it launches its own instance in a temp folder and stops it at the end. The `4ag:verify` skill says how.
- Property run: `bin/verify property-run --out <folder> [--time <limit>] [--client <slug>] [--start <route>] [--width <px>] [--height <px>] [--build-now <time>] [--grade]` at the repo root. Bombadil explores the built site of one client with random actions, and checks each property of `properties/spec.ts` in each state. It launches its own instance in a temp folder with no model key, and stops it at the end. It prints one line `properties:` with the name of each property of the run. Each property reads the page through a pure function of `properties/`, so a Bun test proves it. A layout property holds when its break ends within 3 seconds, so a part in motion gives no violation. `--grade` runs `properties/grade.ts`, which adds one action that fills a two-team trade by the recipe of the feature "Analyzer" and presses "Grade the Trade". It needs a client with Trades open, such as `--client norcal --start /analyze/ --build-now 2026-11-21T09:55:00-05:00`. It writes `run.log`, `run.trace`, and `api.log`, and exits 1 with a violation. Use a temp folder outside the repo, because one trace is 20 to 30 MB. No check runs it (ADR 0044).
- CLI verify: run `bin/verify help` at the repo root, from any folder. `bin/verify launch --client cpc` builds one client against its own local API, copies the export into `.verify/` at the root, and keeps a site server and the API alive on free ports. Add `--season-state table-only`, `two-seasons`, or `past-season` to launch on a temp root with a second season or a past season. `bin/verify season-root --state <state>` makes that root and prints its path. `bin/verify doctor` checks that instance and changes nothing. `bin/verify browser <action>` sends one user action to a page that stays open between calls: `open`, `click`, `fill`, `press`, `scroll`, `expect`, `snapshot`, `screenshot`, `storage`, `reload`, `note`, and `close`. `storage --key <key> [--value <text>]` prints or sets one key of the local storage, for a test that needs a value of an older build. `open --record <folder> --feature <sub-feature id> --entry <entry point>` records the session in `<folder>/session.txt`: each command with its result, each POST that the page sent with its body, and the state of the page after it. This record and its proof files are the evidence of a site test. `note --unreachable <unmet precondition>` adds an `unreachable:` line after a failed command. `screenshot --full` shoots the whole page after a scroll pass. A handle is a role and an accessible name, such as `--role button --name Skip`. `bin/verify run --out <folder> -- <command>` writes the command, its stdout, its stderr, and its exit code to `<folder>/output.txt`. `bin/verify cleanup` stops only what the CLI started. `bin/verify map check` checks the feature map of the skill `4ag:verify` against the feature entry contract, and fails on a week number in the map. `bin/verify map drive <feature> --out <folder>` runs the recipe of one feature on the live instance, with `<season>` as the current season and `<week>`, `<week-1>`, and `<week-2>` as its latest published week and the two weeks before it, and `bin/verify features` lists the map. Each command ends with a line that starts with `ok:` or `fail:`. A usage error or a missing precondition exits 2, and its last line `next:` names the fix. The code is `scripts/verify.mjs` and `scripts/verify/`. It needs Node 24, and the API needs uv. One checkout has one instance.
- Check all: `pnpm check`. It runs the fast check, the rules of the floor, then the build, `check:export`, and `check:floor` of each client under `clients/`. For a client with the finder on, it also builds it a second time against the local API URL and runs the grade-bar project on that export. Then it builds the fixture client of the midseason report and runs the floor of the report on it. Last, `pnpm check:season-states` builds cpc on each season state of the CLI verify. CI runs it in shard 1 of the browser half. CI runs the same two halves, `make check-site-unit` and `make check-site-browser`, in the full run, and in a diff run that selects them.
- Launch time probe: `pnpm perf:launch`. It runs `bin/verify launch --client cpc`, then `bin/verify cleanup`, and exits 1 if the launch takes more than 10 s. It exits 2 if an instance is live. No check runs it.
- Type check: `pnpm typecheck`. It runs `next typegen`, then `bun check --no-script`. The flag stops `bun check` from running the script `check` of this app. It needs Bun 1.4.5 or later.
- Run one shard of each Playwright run: set `PLAYWRIGHT_SHARD=<i>/<n>`, such as `PLAYWRIGHT_SHARD=2/7 CLIENT=cpc pnpm check:floor`. CI runs the browser check in a matrix of 7 shards. The reporter `scripts/playwright-shard-reporter.mjs` splits the tests by the time of each one in `playwright-timings.json`. Refresh that file with `node scripts/playwright-timings.mjs <run id> ...`, with the ids of green `Check` runs. The project `floor-timing` keeps one worker.
- Lint: `pnpm lint`. Oxlint runs the config `.oxlintrc.json` of the repo root on all site code. Set `LINT_FILES` to paths from the repo root to lint only those files.
- Format: `pnpm fmt`. `bun fmt` rewrites all site code and package code. The config is `bunfig.toml` at the repo root. It sorts the Tailwind classes. Set `FMT_FILES` to paths from the repo root to format only those files.
- Format check: `pnpm fmt:check`. It exits 1 and names each file that is out of format. It takes `FMT_FILES` as well. The hook and CI run it.
- Bun version: `.bun-version` at the repo root pins it, and CI installs that version. `bun check` and `bun fmt` need 1.4.5 or later.
- Fast check: `pnpm check:fast`. It runs the client build of `cpc`. Then the lint, the format check, typecheck, and `pnpm test:bun` run at the same time through `scripts/parallel.py` of the root. `pnpm test:bun` runs the files in 3 worker processes on a local run, and in one worker process per CPU core when `CI` is set. Set `BUN_TEST_WORKERS=<n>` to change the count. The hook sets 3. The hook runs it and lints and checks the format of only the staged site files. With a selection, the root `make check-fast` sets `BUN_TEST_BASE`, `BUN_TEST_FILES`, and `BUN_TEST_ONLY_FILES` from `scripts/changed_apps.py` of the root.

## Write a test for `bun test`

Each site test runs on `bun test` with happy-dom (ADR 0038). No test runs on Vitest. A test imports only from `bun:test`, and these rules replace the `vi` calls of Vitest.

1. Use `mock` for a fake function, `spyOn` for a spy, and `mock.module` for a fake module.
6. Use `resetModules()` of `apps/site/test/reset-modules.ts` for a module that reads an env value when it loads, such as `src/lib/config.ts`. Then import the module again. The readers of `src/lib/data/` read `process.cwd` on each call, so a spy on it needs no reset.
7. Use `setSystemTime` to fix only `Date`. Use `setDefaultTimeout` to change the time limit of each test of a file.
8. Run `pnpm test:bun` in full before the merge.

The preload unmounts each React Testing Library render after each test, so a file needs no `cleanup` of its own. The preload also marks the `finished` promise of a canceled animation as handled, as a browser does, so a Framer Motion part ends with no `AbortError`. happy-dom has a desktop-wide window, so a test of a page that opens the menu sheet calls `stubPhone` of `test/phone.ts` in `beforeEach`. If a test needs a real jsdom feature, the ticket names it for Brian.

The preload gives each test a `fetch` that rejects each call to a host other than `localhost` or `127.0.0.1`, as when the API is down. So no test sends a request to the live API. A test that needs an answer of the API stubs `fetch` in its own `beforeEach`.

The preload makes happy-dom act as a browser in five more ways. `test/dom.test.ts` proves each one.

- `TransformStream` and `WritableStream` are the web stream classes of Bun. happy-dom sets them to the Node classes `Stream.Transform` and `Stream.Writable`, so the native `pipeThrough` refused them, and each streamed Answer showed "The question did not go through".
- A failed expect prints a node as its markup. Bun prints each own property of an object, and a happy-dom node reaches the whole window. With no fix, each failed check of a `waitFor` on a node prints megabytes, and one test stalls for minutes.
- `requestAnimationFrame` runs about 60 frames each second. Each callback of one frame gets the same time. The frame timer keeps the real `setTimeout`. A test that fakes `setTimeout` leaves the frames running.
- The page URL is `http://localhost:3000/`, so a relative `img` src resolves and fires no `error`.
- A `spyOn(Storage.prototype, "getItem")` acts on `localStorage` and `sessionStorage`, also after the first call.

happy-dom differs from jsdom in these ways too. The preload does not change them, so each test that depends on them has its own fix.

- The window is 1024 pixels wide, and `matchMedia` answers each width query. jsdom has no `matchMedia`, so a test there saw the phone tier. For the phone tier, spy on `matchMedia` in `beforeEach` with a stub that matches no query.
- `IntersectionObserver` exists, but it never reports an entry. A part that waits on `inView` of Framer Motion never starts. jsdom has none, so the part ran its fallback.
- `Element.prototype.animate` exists, so Framer Motion runs `opacity`, `transform`, `filter`, `clipPath`, and `backgroundColor` as a Web Animation. The inline style then holds no middle value. In jsdom, Framer Motion wrote each frame to the inline style.
- `bun test --isolate` gives each file its own global, its own module registry, and its own window, and it runs the preload again for each file. Framer Motion reads `(prefers-reduced-motion)` once per file, and it decides once per file if it uses `Element.prototype.animate`. So the first render of a file sets reduced motion for each later test of that file, and a spy on `matchMedia` after it has no effect. A direct `bun test` call with no `--isolate` shares one registry and one window across the files, so a file can pass alone and fail in that run.

## Rules

- The hook does not run `pnpm install`. In a new worktree with no `node_modules`, run `pnpm install` first.
- The pipeline owns the shape of each published file. Change the schema in `packages/<package>/site/schema/` and the pipeline writer together (ADR 0013).
- Never edit a file with a `GENERATED` first line. Change `client.toml` or `scripts/client-build.mjs`, and build again.
- A component takes data and returns markup. It reads no file, no env, and no config (ADR 0012).
- Each package folder holds a README with the headings Knows, Ports, and Does not do (ADR 0016).
