# 03: What each wrapper exposes for later agent tools

Map: `.scratch/ui-sdk-everywhere/MAP.md`.

**Kind:** research

**Blocked by:** 01

**Status:** done

## Question

A later spec adds agent tools to the site through the ui-sdk `agent` module, `createAgent`, and WebMCP. This spec writes each wrapper. Find what the ui-sdk agent API needs from a part, such as a stable name, a label, or a registration call. Decide what each wrapper takes now, so the later spec adds tools with no second pass over every file. Name what can wait for the later spec.

## Decision

The findings are in `decisions/03-research-agent-ready-wrappers.notes.md`. Facts from `react@24:docs/agents.md` and the `.d.ts` files of `0.1.0-beta.24` decide it. Research agent, 2026-12-06.

- A part needs no id, no schema, no provider, and no registration call. `createAgent` finds each mounted ui-sdk part. The app registers the tools `act`, `query`, and `snapshot` once.
- A part needs three things from its wrapper. It is a ui-sdk part. It has an accessible name. The wrapper passes `aria-*`, `data-agent-*`, `render`, and `ref` through to the part.
- Each of the 14 wrappers spreads `...props`, and React 19 passes `ref`. No wrapper needs a new prop for agents. The move to ui-sdk is the work, and this spec does it.
- An item or a tab takes its name from its visible text. The agent ignores `aria-label` on an item, so the trade-block toggles need visible text.
- These wait for the agent spec, and none needs a second pass over a wrapper: the bridge and `registerTools` with its `allow` rule, the chat with `agentTools`, one agent test per page, and `data-review-loc`.
- Risks for the agent spec: WebMCP runs only in Chrome and Edge origin trials and ChatGPT Desktop, not Safari. The agent API changed in most betas, and the docs call it experimental.

The judgment calls for this spec move to `decisions/06-grill-part-choices.md`, items 12 to 17.
