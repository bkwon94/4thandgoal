# 4thandgoal site

The Next.js site. It builds one client, named by the env value `CLIENT`. The build copies `clients/$CLIENT/published/`
into `public/`, and the site renders each `public/<season>/week-NN/page.json` and its images.
The root AGENTS.md holds the style, the flow, and the tracker.

## Commands

Run these in `apps/site/`.

- Install: `pnpm install`
- Dev server: `CLIENT=cpc pnpm dev`
- Build the static export: `CLIENT=cpc pnpm build`.
- Test: `pnpm test`. The tests read the generated files, so run `pnpm check:fast` or a build first.
- Test on Bun: `pnpm test:bun [<bun test flag> ...]`. `bunfig.toml` does not read `isolate`, so a direct `bun test` call needs the flag.
- Run one shard of the unit suite: set `BUN_TEST_SHARD=<i>/<n>`, such as `BUN_TEST_SHARD=2/3 pnpm test:bun`. Refresh `bun-test-timings.json` with `pnpm test:bun --timings=bun-test-timings.json --update-timings`.
- Run only the tests that a diff can reach: set `BUN_TEST_BASE=<ref>`, such as `BUN_TEST_BASE=main pnpm test:bun`. CI sets it on a PR only.
- Check the export: `CLIENT=cpc pnpm check:export`. Run it after `pnpm build`, with the same `CLIENT`.
- Check the readability floor: `CLIENT=cpc pnpm check:floor`. Run it after `pnpm build`, with the same `CLIENT`. Add `-g <route>` to check one page.
- Test the rules of the floor, the full-page shot, the smoke run, and the CLI verify: `pnpm test:floor`. It needs Chromium and WebKit once: `pnpm exec playwright install chromium webkit`.
- Pick: `bin/verify pick [--base <ref>] [<file> ...]` at the repo root.
- Smoke run: `bin/verify smoke --out <dir> [<feature> ...]` at the repo root. The `4ag:verify` skill says how.
- Property run: `bin/verify property-run --out <folder> [--time <limit>] [--client <slug>] [--start <route>] [--width <px>] [--height <px>] [--build-now <time>] [--grade]` at the repo root. Bombadil checks each property of `properties/spec.ts` in each state. Each property reads the page through a pure function of `properties/`, so a Bun test proves it. `--grade` runs `properties/grade.ts`. It needs a client with Trades open, such as `--client norcal --start /analyze/ --build-now 2026-11-21T09:55:00-05:00`. It exits 1 with a violation. Use a temp folder outside the repo, because one trace is 20 to 30 MB. No check runs it (ADR 0044).
- CLI verify: run `bin/verify help` at the repo root, from any folder, for each command and each browser action. Run `bin/verify <command> --help` for one command. `bin/verify launch` copies the export into `.verify/` at the root. The record of `bin/verify browser open --record` and its proof files are the evidence of a site test. A handle is a role and an accessible name, such as `--role button --name Skip`. `bin/verify cleanup` stops only what the CLI started. Each command ends with a line that starts with `ok:` or `fail:`. A usage error or a missing precondition exits 2, and its last line `next:` names the fix. The code is `scripts/verify.mjs` and `scripts/verify/`. It needs Node 24, and the API needs uv. One checkout has one instance.
- Check all: `pnpm check`. It runs the fast check, the rules of the floor, then the build, `check:export`, and `check:floor` of each client under `clients/`. For a client with the finder on, it also builds it a second time against the local API URL and runs the grade-bar project on that export. Then it builds the fixture client of the midseason report and runs the floor of the report on it. Last, `pnpm check:season-states` builds cpc on each season state of the CLI verify. CI runs it in shard 1 of the browser half. CI runs the same two halves, `make check-site-unit` and `make check-site-browser`, in the full run, and in a diff run that selects them.
- Launch time probe: `pnpm perf:launch`. No check runs it.
- Type check: `pnpm typecheck`. The flag `--no-script` stops `bun check` from running the script `check` of this app. It needs Bun 1.4.5 or later.
- Run one shard of each Playwright run: set `PLAYWRIGHT_SHARD=<i>/<n>`, such as `PLAYWRIGHT_SHARD=2/7 CLIENT=cpc pnpm check:floor`. CI runs the browser check in a matrix of 7 shards. Refresh `playwright-timings.json` with `node scripts/playwright-timings.mjs <run id> ...`, with the ids of green `Check` runs.
- Lint: `pnpm lint`. Set `LINT_FILES` to paths from the repo root to lint only those files.
- Format: `pnpm fmt`. The config is `bunfig.toml` at the repo root. It sorts the Tailwind classes. Set `FMT_FILES` to paths from the repo root to format only those files.
- Format check: `pnpm fmt:check`. It exits 1 and names each file that is out of format. It takes `FMT_FILES` as well.
- Bun version: `.bun-version` at the repo root pins it, and CI installs that version. `bun check` and `bun fmt` need 1.4.5 or later.
- Fast check: `pnpm check:fast`. Set `BUN_TEST_WORKERS=<n>` to change the count of worker processes of `pnpm test:bun`.

## Write a test for `bun test`

Each site test runs on `bun test` with happy-dom (ADR 0038). No test runs on Vitest. A test imports only from `bun:test`, and these rules replace the `vi` calls of Vitest.

1. Use `mock` for a fake function, `spyOn` for a spy, and `mock.module` for a fake module.
6. Use `resetModules()` of `apps/site/test/reset-modules.ts` for a module that reads an env value when it loads, such as `src/lib/config.ts`. Then import the module again. The readers of `src/lib/data/` read `process.cwd` on each call, so a spy on it needs no reset.
7. Use `setSystemTime` to fix only `Date`. Use `setDefaultTimeout` to change the time limit of each test of a file.
8. Run `pnpm test:bun` in full before the merge.

happy-dom has a desktop-wide window, so a test of a page that opens the menu sheet calls `stubPhone` of `test/phone.ts` in `beforeEach`. If a test needs a real jsdom feature, the ticket names it for Brian.

The preload gives each test a `fetch` that rejects each call to a host other than `localhost` or `127.0.0.1`, as when the API is down. So no test sends a request to the live API. A test that needs an answer of the API stubs `fetch` in its own `beforeEach`.

`test/dom.test.ts` proves each way that the preload makes happy-dom act as a browser.

happy-dom differs from jsdom in these ways. The preload does not change them, so each test that depends on them has its own fix.

- The window is 1024 pixels wide, and `matchMedia` answers each width query. jsdom has no `matchMedia`, so a test there saw the phone tier. For the phone tier, spy on `matchMedia` in `beforeEach` with a stub that matches no query.
- `IntersectionObserver` exists, but it never reports an entry. A part that waits on `inView` of Framer Motion never starts. jsdom has none, so the part ran its fallback.
- `Element.prototype.animate` exists, so Framer Motion runs `opacity`, `transform`, `filter`, `clipPath`, and `backgroundColor` as a Web Animation. The inline style then holds no middle value. In jsdom, Framer Motion wrote each frame to the inline style.
- `bun test --isolate` gives each file its own global, its own module registry, and its own window, and it runs the preload again for each file. Framer Motion reads `(prefers-reduced-motion)` once per file, and it decides once per file if it uses `Element.prototype.animate`. So the first render of a file sets reduced motion for each later test of that file, and a spy on `matchMedia` after it has no effect. A direct `bun test` call with no `--isolate` shares one registry and one window across the files, so a file can pass alone and fail in that run.

## Rules

- The hook does not run `pnpm install`. In a new worktree with no `node_modules`, run `pnpm install` first.
- The pipeline owns the shape of each published file. Change the schema in `packages/<package>/site/schema/` and the pipeline writer together (ADR 0013).
- Never edit a file with a `GENERATED` first line. Change `client.toml` or `scripts/client-build.mjs`, and build again.
