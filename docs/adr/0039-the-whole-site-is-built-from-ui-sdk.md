# The whole site is built from ui-sdk

ADR 0037 made ui-sdk the source of each new interactive part, but it let old parts stay until a ticket touched them. So the site kept two sources of parts, `@base-ui/react` and ui-sdk, and many hand-built ones, and an agent had to learn each one. We decided that each part that ui-sdk ships comes from its wrapper (ADR 0035), the old parts too, and that `@base-ui/react` leaves the repo. One source of parts and lint errors that name the wrapper let an agent build UI with no search, and the same wrappers later carry the agent tools of the site. Brian decided it on 2026-12-05 (spec `ui-sdk-everywhere`). This ADR supersedes the consequence of ADR 0037 that no spec rewrites old parts for their own sake.

## Considered Options

- Move each old part only when a ticket touches it (ADR 0037). The mix stays for months, and some parts never move.
- Move only the interactive parts. Non-interactive parts that ui-sdk ships, such as `avatar`, `meter`, and `toast`, keep a second source.
- Move each part that ui-sdk ships. Layout and text stay as design primitives, because ui-sdk ships no layout or text part.

## Consequences

- `@ui-sdk/react` and `@ui-sdk/core` move to `0.1.0-beta.24`, each at one exact version. A beta can break, and the wrappers keep each break in one file.
- `framer-motion` stays for page and scroll motion (ADR 0028). Motion inside a part comes from ui-sdk.
- The look stays the same. A pixel diff of each route proves the move.
