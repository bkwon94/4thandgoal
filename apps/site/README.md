# Cornerstone League Weekly

The Cornerstone League Weekly site. Each client serves at `<slug>.4thandgoal.app`, so CPC is at `cpc.4thandgoal.app`.
This repo holds the Next.js source. The Python pipeline in `apps/pipeline` publishes each week's `page.json` and images into `clients/<slug>/published/`. The build
copies the published data of one client into `public/`. The site renders every page, the home page included, from that JSON.

## Install

Use Node 22 or newer. The `.nvmrc` pins 22.

```
pnpm install
```

Install the commit hook one time per clone with `prek install`, or `pnpm hook:install`. Each worktree then reads its own branch's `.pre-commit-config.yaml`.

## Run

```
CLIENT=cpc pnpm dev
```

## Build and export

`pnpm build` writes the static export of one client to `out/`. The export has trailing slashes and no server.
The env value `CLIENT` names the client folder under `clients/`. A build with no `CLIENT` fails.

```
CLIENT=cpc pnpm build
CLIENT=cpc pnpm check:export
```

The `prebuild` step runs `scripts/client-build.mjs`. It checks `clients/$CLIENT/client.toml` against the JSON Schema
that the pipeline exports, with `ajv`. Then it writes the route file of each package of the client, the registry,
and the client values, and copies the client's `published/` into `public/`. Git ignores each generated file.
The registry lists the menu link and the home section of each package of the client only, so an omitted package ships no code.

`pnpm check:export` runs after the build. It checks that every file under `public/` exists in
`out/` with the same bytes, and that the export holds no route and no code of a package that the client omits.
It exits 1 and names the first mismatch. `pnpm check` builds and checks each client under `clients/`.

To look at the export, serve `out/`:

```
python3 -m http.server --directory out
```

## Test

```
pnpm test
pnpm typecheck
```

`pnpm check` runs `check:fast`, then `check:browser`. `check:browser` runs the rules of the floor, then the build and the checks of each client. CI runs the two halves as `make check-site-unit` and `make check-site-browser`. `pnpm check:fast` runs the client build of `cpc`, the lint, the format check, typecheck, and test. The commit hook runs it. The hook does not run `pnpm install`. If the hook fails in a worktree with no `node_modules`, run `pnpm install`.

## Pixel diff

`make pixel-diff` proves that a change keeps the look of the site. Run it in `apps/site/` with Node 24 or later.

1. It builds the static export of `main` and of the work tree, each with `CLIENT=cpc` and the same `BUILD_NOW`.
2. It writes the base shots from the export of `main`, then compares the export of the work tree against them.
3. It shoots 9 routes and 8 open states at 390x660 WebKit, 810x980, 1080x740, and 1280x800.

The menu sheet and the Past weeks menu get no shot at 1080x740 and 1280x800, because the desktop tier hides them.
The second side tab of the analyzer shows the recorded grade of trade T, so the run makes no live Claude call.
The settings come from decision 04 of `ui-sdk-everywhere`: reduced motion, `threshold: 0.1`, and `maxDiffPixels: 0`.

Each part ticket of `ui-sdk-everywhere` runs it before its merge into the Spec branch. The Judge reads its HTML report as evidence.
The shots and the report go to a folder per worktree under the temp folder of the system, and the run prints its path.
No shot is committed, and CI does not run the target, because its base is `main` at the time of the run.
Set `PIXEL_BASE` to compare against another ref.

## Schema version

The week pages read `page.json` at schema version 2. The build fails loud on any other version.
Ship the reader of the site for a new version before the pipeline bumps the version.

## Config

All values are build-time. Only `src/lib/config.ts` reads them.

| Variable | Default | Meaning |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `https://api.4thandgoal.app` | Base URL of the site API. |
| `CLIENT` | none | The slug of the client folder under `clients/`. The build fails with no value. |
| `CLIENT_ROOT` | the repo root | The folder that holds `clients/` and the exported schemas. Set it to build a test client from a temp folder. |

A value that changes with the league comes from `client.toml`: the package list, the finder, the usage code, and the
season, which is the latest season of the client.

## Deploy

Each client is one Cloudflare Worker with static assets. The Worker name is the client slug. The site has no base
path, because each client serves at the root of its own host.

A push to `main` runs the check, then deploys each client. The workflow is `.github/workflows/deploy-sites.yml`.
It has one job per folder under `clients/`. Each job builds the export with `CLIENT=<slug>`, runs `check:export`,
and deploys `out/` with the Cloudflare action `wrangler-action`. A failed step stops the deploy of that client.

The prebuild step writes `wrangler.jsonc` for `CLIENT`. Git ignores the file. It declares no route, because Brian adds
the Custom Domain in the Cloudflare dashboard.

The Python publish in `apps/pipeline` writes the week folder, with `page.json` and the images, into `clients/cpc/published/` and pushes to
`main`. That push starts the deploy.
