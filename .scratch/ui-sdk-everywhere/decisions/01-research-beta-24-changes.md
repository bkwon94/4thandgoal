# 01: What changes from beta.2 to beta.24

Map: `.scratch/ui-sdk-everywhere/MAP.md`.

**Kind:** research

**Blocked by:** none

**Status:** done

## Question

The design package pins `@ui-sdk/react` and `@ui-sdk/core` at `0.1.0-beta.2`. The latest is `0.1.0-beta.24`, from 2026-12-03. The spec must know each breaking change that hits the 9 wrappers that import `@ui-sdk` now: `bar-chart`, `collapsible`, `pending-button`, `scroll-area`, `segmented-control`, `sheet`, `stop-card`, `toggle-group`, and the sheet test helpers. It must also know each new part or behavior since beta.2 that the move can use. Use the changelog, the release notes, and a diff of the published `.d.ts` files.

## Decision

Findings: `01-research-beta-24-changes.notes.md`.

1. The move from `0.1.0-beta.2` to `0.1.0-beta.24` breaks no type. Each wrapper type-checks against beta.24 with no edit. No import, prop, type, data attribute, or CSS variable that a wrapper uses changed. The peers stay at `react >=19`, and the `web.css` path is the same.
2. The changes that matter are behavior changes, most of them in the Drawer under `sheet`: the exit state, the swipe close, the iOS dim, and the backdrop `inset: 0`. The `scroll-area` viewport with no scroll is no longer a Tab stop.
3. The version bump is the first ticket of the spec, alone, before any part moves. Its check is `make check-fast` and the e2e tests of the menu sheet, the team sheet, and the Announcement.
4. `globals.css` changes its bare `@layer ui-sdk;` to `@import "@ui-sdk/core/layer.css"`, the path the docs give now.
5. The segmented control does not use `data-visible`, because the look stays the same. The spec adds it only if the pixel diff shows a slide on the first paint.
6. The new parts the move can use: `layer.css`, `SelectScrollUpArrow` and `SelectScrollDownArrow`, `inline` on popover and dialog content, `followHover` on the segmented-control indicator, `matchesSheet()`, `settle` from `@ui-sdk/core/testing`, and the slot types at the root of `@ui-sdk/core`.
7. A ui-sdk part keeps its own `data-slot` and ignores one that a wrapper passes. Ticket 02 lists each test and CSS rule that reads a `data-slot` of a Base UI or shadcn wrapper.
8. Read each release note of `vercel-labs/ui` before each later bump, because the notes mark many behavior changes as "Patch".
