# ui-sdk everywhere: map

App: site.
Spec branch: `ui-sdk-everywhere`.

## DESTINATION

Each part that ui-sdk ships comes from its one wrapper in `packages/design/site/ui/`, at `@ui-sdk/*` `0.1.0-beta.24`, and `@base-ui/react` and the hand-built interactive parts are gone. The look stays the same, a pixel diff per route proves it, and the lint names the wrapper for each raw interactive element.

## DECISIONS SO FAR

- The goal is a site that agents can build and use. This spec serves the coding agent: one source of parts and lint errors that name the fix. Brian, 2026-12-05.
- Each part that ui-sdk ships moves, the non-interactive ones too, such as `avatar`, `meter`, `progress`, `separator`, `timeline`, `toast`, and `tooltip`. Layout and text stay as design primitives on plain elements, because ui-sdk ships no layout or text part. Brian, 2026-12-05.
- `@ui-sdk/react` and `@ui-sdk/core` move from `0.1.0-beta.2` to `0.1.0-beta.24`, the latest on 2026-12-05, each pinned at one exact version. Each part keeps one wrapper (ADR 0035). Brian, 2026-12-05.
- `framer-motion` stays for page and scroll motion, such as the hero and the scrolltide parts (ADR 0028). Motion inside a part moves to ui-sdk. Brian, 2026-12-05.
- The apps are the site: `apps/site/src` and each `packages/*/site`. The pipeline and the API have no UI. Brian, 2026-12-05.
- The look stays the same. A screenshot of each route on `main` and on the branch, at 390x660 WebKit, 810x980, 1080x740, and 1280x800, goes through a pixel diff. Brian, 2026-12-05.
- `design-rule-no-raw-element` grows: it fails an import of `@base-ui/react`, a `framer-motion` import inside a part, and a raw `<button>`, `<input>`, `<select>`, or `<dialog>` outside `packages/design/site/ui/`. The error text names the wrapper. Brian, 2026-12-05.
- ADR 0039 makes ui-sdk the source of the whole site and supersedes the ADR 0037 rule that no spec rewrites old parts. Brian, 2026-12-05.
- `GLOSSARY.md` gets **Behavior** and **Wrapper**. Brian, 2026-12-05.
- beta.2 to beta.24 breaks no type. The risk is Drawer behavior in `sheet`, so the bump is the first ticket, alone, with the sheet e2e tests. `globals.css` imports `@ui-sdk/core/layer.css`. `decisions/01-research-beta-24-changes.md`.
- Each part maps to a ui-sdk part except 2 builds from core. The `button` wrapper is the widest change. 5 of 59 `framer-motion` files hold motion inside a part. No test reads a Base UI slot. The order has 11 tickets after the bump. `decisions/02-research-part-inventory.md`.
- An agent finds each ui-sdk part by itself. A wrapper needs a ui-sdk part, an accessible name, and a pass-through of `aria-*`, `data-agent-*`, `render`, and `ref`. Each wrapper spreads its props now, so no wrapper needs a new prop. `decisions/03-research-agent-ready-wrappers.md`.
- `PendingButton` merges into `Button`. `ui/select.tsx` and `ui/dialog.tsx` go. Chips use Tabs or ToggleGroup by role. Password fields use `Input`. The Open card takes `Collapsible` and keeps its CSS motion. The lint also bans `motion.<element>`. Each wrapper gets a pass-through test. Paid-action marks and link moves wait for the agent spec. `eggs-removal` merges first. `decisions/06-grill-part-choices.md`.
- The pixel diff uses `toHaveScreenshot` with reduced motion, `threshold: 0.1`, and `maxDiffPixels: 0`, and it gives 36 of 36 matches on one commit. `/` gets a viewport shot. Each open state of each moved part gets a shot too. `decisions/04-prototype-pixel-diff.md`.
- The spec is `PRD.md`, with 12 tickets: the pixel diff harness first, then the bump alone. Brian approved it on 2026-12-06. `decisions/05-spec-hand-off.md`.

## NOT YET SPECIFIED

None.

## OUT OF SCOPE

- Agent tools on the site: WebMCP tools for reads, moves between pages, and actions with no passphrase, a research of `createAgent` with the front-door chat, and tools that drive automated verification. They need the wrappers first and add a public surface, so they get their own spec and map after this one merges. Actions behind the passphrase stay closed to agents, because they call paid models. Whether that spec adds WebMCP for desktop browsers or starts with the chat alone is its own choice, because WebMCP runs in no Safari.
- The egg hunt. The branch `eggs-removal` removes it before this spec starts.
- A redesign. The look stays the same so a pixel diff can prove the move.
- Page and scroll motion on `framer-motion`. A full move doubles the spec and puts the scrolltide parts at risk.
