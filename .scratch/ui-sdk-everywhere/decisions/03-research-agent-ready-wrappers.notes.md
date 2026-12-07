# 03 notes: what each wrapper exposes for later agent tools

Summary: a ui-sdk part needs no id, no schema, and no registration call. `createAgent` finds each mounted ui-sdk part by itself, and the app registers the three tools `act`, `query`, and `snapshot` once.
A part needs three things from a wrapper: it must be a ui-sdk part, it must have an accessible name, and the wrapper must pass `aria-*`, `data-agent-*`, `render`, and `ref` through to the part.
Each wrapper in `packages/design/site/ui/` already spreads `...props`, so the move to ui-sdk is the main work. Base UI parts, raw elements, and plain `<a>` links are invisible to the bridge.
The tool setup, the `allow` rules, the `data-agent-confirm` marks on paid actions, and the move of links to `Button` can wait for the agent spec.
The main risks: WebMCP runs only in Chrome 149 and Edge 150 origin trials and in ChatGPT Desktop, not in Safari. The agent API changed in most betas from beta.2 to beta.24.

## Method and sources

- Packages: the tarballs of `@ui-sdk/react` and `@ui-sdk/core` at `0.1.0-beta.24`, unpacked at `/private/tmp/claude-503/s/483131749603/scratchpad/uisdk02/` by ticket 02. No package script ran.
- Citation form: `react@24:<path>` and `core@24:<path>` are paths in the unpacked packages. `core@2:<path>` is the installed `0.1.0-beta.2` at `node_modules/.pnpm/@ui-sdk+core@0.1.0-beta.2/node_modules/@ui-sdk/core/`. A repo path is from the worktree root.
- Main texts read: `react@24:docs/agents.md` (1,988 lines), `core@24:skills/ui-sdk/references/agent-ready.md`, `core@24:dist/page/agent/agent.js`, `core@24:dist/page/observe/registry.js`, `core@24:dist/page/observe/marks.js`, and the `agent:` key of each part in `core@24:dist/components/*/*.js`.
- `react@24:docs/agents.md` and `core@24:docs/agents.md` differ in one line only, a link (`diff` gives line 433).
- WebMCP: the spec at https://webmachinelearning.github.io/webmcp/ (Draft Community Group Report, 4 December 2026), the explainer at https://github.com/webmachinelearning/webmcp, and `implementation-status.md` in that repo.
- Releases: `gh api repos/vercel-labs/ui/releases`, the notes of `@ui-sdk/core` and `@ui-sdk/react` from beta.12 to beta.24.
- The site: the 14 wrappers in `packages/design/site/ui/`, and their users. Searches use rg over `apps/site/src` and `packages/*/site`, without test files.

## 1. What the agent API needs from a part

The bridge reads parts, not tools that you write. Each need below has its source.

| Need | Required? | What it is | Source |
| --- | --- | --- | --- |
| A ui-sdk part | Yes | `snapshot()` lists only ui-sdk components. A plain `<button>`, a bare `<input>`, `<textarea>`, or `<select>`, and `FieldControl` are invisible. | `core@24:skills/ui-sdk/references/agent-ready.md:15` to `18`. `react@24:docs/agents.md:461` |
| An accessible name | Yes | The `label` of an entry is the accessible name: the label part, `aria-label` or `aria-labelledby` on the root or group, the name of the input, then the title, heading, trigger, or button text. | `agent-ready.md:9`. `core@24:dist/page/observe/registry.js:214` to `272`. `core@24:dist/page/observe/marks.js:50` to `69` |
| A name unique where it sits | Should | A step finds its part by label. A label matches every label that holds its words, and an exact match does not win. An ambiguous label fails the step and lists each match. | `agent-ready.md:9` to `10`. `agents.md:475` |
| Visible text on items and tabs | Yes, for items | Items and tabs are named by their visible text. `aria-label` on an item is ignored. | `agent-ready.md:11` |
| A name, or `aria-hidden`, on a support part | Should | A Tooltip needs its own `aria-label`. An Avatar needs `role="img"` with `aria-label`, or `aria-hidden="true"` when it is decorative. | `agent-ready.md:13` |
| A title on a dialog | Should | An open Dialog, Drawer, or Popover takes its name from its title, then its trigger. With neither, the `aria-label` of its content names it. A dialog with several triggers needs `keepMounted` on its content so that its title names it while closed. | `agent-ready.md:14`. core beta.19 note `d985a1d` |
| State through change callbacks | Yes | An agent change calls the part API, not a key or pointer handler. A check in `onClick` or `onKeyDown` never sees it. `details.source === "agent"` marks it, and `details.cancel()` refuses it. | `agent-ready.md:19` to `21`. `agents.md:1210` to `1228` |
| Three marks, and only these | When needed | `data-agent-confirm="<sentence>"` needs a person. `data-agent-hidden` hides a region. `data-agent-secret` hides a value. The bridge reads each mark with `closest()`, so a mark on an element around the part works too. | `agent-ready.md:22` to `25`. `agents.md:1146` to `1208`. `marks.js:15` to `27` |
| Attributes and `ref` reach the element | Yes | A ui-sdk part passes its attributes, handlers, and ref to its element. A component in `render` must forward them too. | `react@24:docs/parts-and-composition.md:61` |
| An `agent` key | Only on a custom primitive | A primitive from `definePrimitive` lists the API methods that an agent may call in `agent.actions`, with optional `closed`, `items`, `reveals`, `shown`, and `secret`. The parts that ui-sdk ships carry their own key. | `agent-ready.md:26` to `39`. `agents.md:1956` to `1987` |
| `data-review-loc="file:line"` | No | It gives `source` in a development snapshot, so that an agent goes from an entry to its code. A build step must add it. Production leaves it out. | `agents.md:1726`. `agent.js:399` |

What the API does not need:

- No stable id. The bridge gives each part a ref `c<n>` from a counter when the part mounts (`registry.js:28` to `50`). The ref changes on each page load, so the label is the stable handle. `act` takes a label or a ref (`agents.md:475`).
- No schema per part. `agentTools` holds one JSON Schema for each of the three tools (`agent.js:2485` to `2530`).
- No context provider. The React entry `react@24:dist/agent.js` only re-exports `createAgent`, `agentTools`, and `registerTools` from `@ui-sdk/core/agent`.
- No registration call per part. See section 2.

A password field needs no mark. The bridge treats a field as secret when its `type` or `autocomplete` holds `password`, `one-time-code`, or `cc-*` (`registry.js:113` to `114`, `agents.md:1204`). The 3 passphrase fields of the site use `type="password"`: `packages/analyzer/site/form/passphrase-dialog.tsx:74`, `apps/site/src/app/front-door/passphrase-sheet.tsx:83`, and `packages/eggs/site/hunt/claim-sheet.tsx:291`.

## 2. How `createAgent`, the tools, and WebMCP find and drive parts

A part registers itself. The app registers the tools by hand, once.

1. `createAgent()` makes the bridge. "It finds the components already on the page and registers new ones as they're created; importing the entry alone doesn't start registration" (`agents.md:1681`, also `:405`). The registry hooks into the kernel watchers of each primitive (`registry.js:5`) and stores each part with its slots (`registry.js:28` to `50`).
2. Create it in client code only, such as a `"use client"` module, in Next.js (`agent-ready.md:68`). Import it from the same package as the parts, so that they share one copy of the core (`agents.md:1681`).
3. The bridge has `snapshot()`, `act({ steps })`, `query(...)`, and `subscribe(...)` (`agents.md:1671` to `1928`). A step is `{ ref, action, args }`. The action comes from the `agent.actions` of the part, or from `press` on a button (`agents.md:1745` to `1773`).
4. `agentTools` gives the names, descriptions, and JSON Schemas of `act`, `query`, and `snapshot` (`agents.md:1930` to `1940`). For a model on the server, such as the front-door chat, the route declares these tools without `execute`, and the browser runs each call on the bridge (`agents.md:1456` to `1492`).
5. `registerTools(agent, { allow })` calls `document.modelContext.registerTool` for each of the three tools, with the annotations `readOnlyHint`, `untrustedContentHint`, and `consequentialHint` (`agent.js:2443` to `2482`). It needs an `allow` function, or it throws (`agent.js:2444`). In a browser without `document.modelContext`, it does nothing (`agents.md:1642`). It returns a function that removes the tools (`agents.md:1644` to `1652`).
6. `allow` on `createAgent` decides each step. A step on a `data-agent-confirm` mark carries `step.confirm`. With no `allow`, that step fails with "Needs a person" (`agents.md:1683` to `1688`, `agent.js:1505` to `1512`).

So a wrapper must pass through only what the part itself needs:

- the accessible name: `aria-label`, `aria-labelledby`, `htmlFor` on a label, or children with visible text;
- the three marks `data-agent-confirm`, `data-agent-hidden`, and `data-agent-secret`;
- `render`, so that a `Button` can render a link and stay visible to the bridge (`react@24:docs/components/button.md:266` to `277`);
- `ref`, and the change callbacks such as `onValueChange`, `onOpenChange`, and `onPressedChange`.

Each wrapper today spreads `...props` onto its part (see the table in section 3). React 19 passes `ref` as a prop (`apps/site/package.json:55` has `react` `^19.3.1`), so the spread forwards `ref` too. No wrapper needs a new prop for the agent.

## 3. What each wrapper must take or pass through now

The inventory of ticket 02 lists 14 wrappers and the new wrappers that its tickets add. Each row below gives the need for the agent.

- `button.tsx` is on Base UI now (`button.tsx:7`). It must move to the ui-sdk `Button`. Until then, the bridge cannot see 84 buttons in 48 files. It must keep `render` and `...props` (`button.tsx:55` to `63`). The ui-sdk `Button` has no `agent` key: the bridge offers `press` on each button (`agents.md:461`).
- `pending-button.tsx` is on ui-sdk. The snapshot shows `pending` while an action runs (`agents.md:1717`). No change.
- `collapsible.tsx` is on ui-sdk. Its `agent` key is `{ actions: ["setOpen"], reveals: true }` (`core@24:dist/components/collapsible/collapsible.js:187`), so a step finds a part behind a closed panel. The trigger text names it. No change.
- `dialog.tsx` must move to the ui-sdk `Dialog` (`agent: { actions: ["setOpen"] }`, `core@24:dist/components/dialog/dialog-primitive.js:57`). `DialogTitle` must stay a ui-sdk title part, because the title names the dialog.
- `input.tsx` must move to the ui-sdk `Input` (`input/input.js:59`). The ask box (H10), the search field (H12), and the password fields (H11) must use it, or the bridge cannot fill them.
- `label.tsx` must move to the ui-sdk `Label`. It has `agent: { shown: () => false }` (`label/label.js:163`): the label is not an entry, but it names its control. It must pass `htmlFor`, or sit in a `Field`.
- `popover.tsx` must move to the ui-sdk `Popover` (`popover/popover.js:209`). `PopoverTitle` names it, then the trigger.
- `scroll-area.tsx` is on ui-sdk. The scroll area has no `agent` key and is not a control. No change.
- `segmented-control.tsx` is on ui-sdk (`segmented-control/segmented-control.js:125`, `closed: true`). The root needs a name. Each of the 3 users sets `aria-label`: `mode-switch.tsx:52`, `trade-finder.tsx:268`, and `goal-switch.tsx:49`. Each item needs visible text.
- `select.tsx` must move to the ui-sdk `Select` (`select/select.js:69`). It has no user. A later user must name the trigger with a `Field` label or `aria-label`.
- `sheet.tsx` is on ui-sdk `Drawer` (`agent: { actions: ["setOpen", "setSnapPoint"] }`, `drawer/drawer.js:303`). `SheetTitle` or the trigger names it. The one sheet with no title, `packages/analyzer/site/deadline/deadline-banner.tsx:110`, has a trigger with `aria-label` at `:115`. `SheetGrip` and the bleed are `aria-hidden` plain elements, and the bridge skips them. No change.
- `stop-card.tsx` is on ui-sdk `Popover`, modal, with no trigger. `StopCardTitle` names it. No change. See open point 6.
- `toggle-group.tsx` is on ui-sdk (`toggle/toggle-group.js:213`, `toggle/toggle.js:257`). Each group sets `aria-label`. The Toggle items of `packages/analyzer/site/form/trade-block.tsx:154` carry `aria-label`, which the bridge ignores on an item (`agent-ready.md:11`). Each item needs visible text that names it.
- `bar-chart.tsx` is a custom primitive. It has `agent: { actions: ["pick"] }` and `controlled: ["value"]` (`bar-chart.tsx:21`, `:56`). Both users name the root: `packages/sim/site/page/finish-list.tsx:90` and `league-board.tsx:124`. No change.

The new wrappers from the ticket 02 order:

- `ui/tabs.tsx` (H1, H15): the `Tabs` key is `{ actions: ["setValue"], closed: true, reveals: true }` (`tabs/tabs.js:608`). Each tab needs visible text.
- `ui/radio.tsx` and `ui/checkbox.tsx` (H4, H5): `radio/radio.js:98` and `checkbox/checkbox.js:257`. The group needs a name, and each item needs visible text.
- `ui/field.tsx`, if it comes (H13): `FieldLabel` names the control. The `Field` key shows the field only while it has errors (`field/field.js:458`).
- The `Avatar` move: each avatar needs `role="img"` with `aria-label`, or `aria-hidden="true"` (`agent-ready.md:13`). The wrapper must pass both through. See open point 3.
- The `Meter` move (`share-bar.tsx`): `MeterLabel` or `aria-label` on the root names it (`react@24:docs/components/meter.md:50`).

Two hand-built parts change what an agent can reach:

- The Open card (H8) hides its body with `hidden="until-found"` (`packages/design/site/parts/open-card.tsx:142`, `:201`). The bridge skips a part under `hidden` (`agents.md:1206`, `agent.js:243`). If the Open card stays hand-built, an agent cannot open it or reach what it holds. As a ui-sdk `Collapsible`, it gets `setOpen` and `reveals`. See open point 4.
- The tear of the claim ticket (H16) starts on Enter or Space (`packages/eggs/site/hunt/claim-ticket.tsx:160`, `:244`). An agent `press` runs no key handler (`agent-ready.md:19`), so an agent cannot tear the ticket. See open point 5.

## 4. What can wait for the agent spec

Each item below sits outside the wrappers, so the agent spec adds it with no second pass over a wrapper.

1. The bridge module: one `"use client"` file that calls `createAgent` with an `allow`. It needs no wrapper change, because parts register themselves (`agents.md:1681`).
2. `registerTools` for WebMCP, and its `allow`. It needs a choice on the passphrase rule and on browser support first.
3. The front-door chat with `agentTools`: a route change on the server and a call loop in the browser (`agents.md:1456` to `1492`). It touches the chat files, not the wrappers.
4. The `data-agent-confirm` or `data-agent-hidden` marks on actions behind the passphrase. A mark is an attribute at the call site, or on any element around it (`marks.js:15` to `27`). The wrappers already pass it. The call sites are few: the ask box (`apps/site/src/app/front-door/ask-box.tsx:56`), the Grade bar (`packages/analyzer/site/form/grade-bar.tsx:49`), the trade form (`trade-form.tsx:612`), and the Finder (`trade-finder.tsx:863`, `:873`). See open point 1.
5. The move of plain links to `Button render={<a />}`. The site has 37 raw `<a>` in 32 files and no `next/link`. Each `<a>` is invisible to the bridge (`agents.md:461`). The move changes call sites, not the `button.tsx` wrapper, so it can wait if the wrapper keeps `render`. See open point 2.
6. A unique label check. The agent test of `agent-ready.md:72` to `113` fails on each nameless or missing control. Each page needs one test, and the test needs the bridge first.
7. `data-review-loc` for `source` in development. It needs a build step that the agent spec can add (`agents.md:1726`).
8. History, undo, and observe (`agents.md:1239` to `1455`). No wrapper takes part in them.

## 5. Risks

- **Browser support for WebMCP.** The spec is a "Draft Community Group Report" of 4 December 2026 and "is not a W3C Standard nor is it on the W3C Standards Track" (https://webmachinelearning.github.io/webmcp/). `implementation-status.md` lists an origin trial in Chrome 149 and in Edge 150, support in ChatGPT Desktop, and Brave Leo from about January 5, 2027. Safari and Firefox have only a standards-position issue. The site is mobile first and is tested on iPhone WebKit, so a phone visitor gets no WebMCP tools today. `registerTools` does nothing there and causes no error (`agents.md:1642`).
- **An origin trial.** A Chrome or Edge origin trial needs a token for the origin. A trial ends, and the API can change before it ships. The spec names the API `document.modelContext`, and `registerTool` takes `{ signal }` to remove a tool. ui-sdk beta.24 uses that same shape (`agent.js:2447` to `2479`).
- **A public surface.** WebMCP tools are open to any browser agent on the page. The passphrase lives in the browser after one entry (`apps/site/src/app/front-door/front-door.tsx:4` to `5`, `:166`). So an agent in the browser of a person who entered it can press a paid action, unless a mark or `allow` stops it. The tool results also hold page text, such as manager names. ui-sdk sets `untrustedContentHint` and tells the model to treat that text as data (`agents.md:1654` to `1660`).
- **Cost.** The bridge and WebMCP cost nothing: they run in the browser. A paid model runs only through the front-door chat, or through a press of an action behind the passphrase. The agent entry is about 100 KB of source before minify (`wc -c core@24:dist/page/agent/agent.js` gives 100,285). It loads only where the app imports `@ui-sdk/react/agent`.
- **Changes between betas.** The agent API changed in most betas. The exports stay the same from beta.2 to beta.24 (`core@2:dist/page/agent/agent.d.ts:251`, `core@24:dist/page/agent/agent.d.ts:364`). But the types add `tools`, `closed`, `from`, `section`, `more`, and an `act` `signal` (`diff` of the two `agent.d.ts` files). `docs/agents.md` grows from 1,523 to 1,988 lines. core beta.17 (`cede51f`) changes how a step finds its part and refuses a number outside `min` and `max` instead of a clamp. core beta.19 (`145f4ed`, `d985a1d`) changes how a dialog gets its name. core beta.24 has 10 agent fixes, such as `b2711e7` and `0e2ca5b`. Docs say "The `agent` key is experimental" (`agents.md:1094`). The agent spec must pin one beta and read the release notes before each bump.
- **Labels that collide.** About 80 plain buttons and 15 disclosures exist (ticket 02, H7). Text such as "Show all" can repeat on one page. A repeated label fails a step until the row text or a section tells the parts apart (`agent-ready.md:10`, `agents.md:1710`). The agent test of section 4, item 6, finds each collision.

## Table: wrapper, what it takes now, what waits

| Wrapper | What it takes now | What waits |
| --- | --- | --- |
| `button.tsx` | Move to ui-sdk `Button`. Keep `...props`, `render`, and `ref`. Fold in H14 `motion.button` through `render` | `data-agent-confirm` on paid actions. Links through `render={<a />}` |
| `pending-button.tsx` | Nothing. It is on ui-sdk and spreads props | Marks on Grade, Finder, and trade form |
| `collapsible.tsx` | Nothing. Trigger text names it | Nothing |
| `dialog.tsx` | Move to ui-sdk `Dialog`. Keep the title as a ui-sdk part | `keepMounted` if a dialog gets several triggers |
| `input.tsx` | Move to ui-sdk `Input`. H10, H11, and H12 use it | Nothing. Password fields are secret on their own |
| `label.tsx` | Move to ui-sdk `Label`. Pass `htmlFor` | Nothing |
| `popover.tsx` | Move to ui-sdk `Popover`. Keep `PopoverTitle` | Nothing |
| `scroll-area.tsx` | Nothing | Nothing |
| `segmented-control.tsx` | Nothing. Users name the root. Items have text | Nothing |
| `select.tsx` | Move to ui-sdk `Select`, or delete (ticket 02, open point 3) | A name for the trigger when a user comes |
| `sheet.tsx` | Nothing. Title or trigger names each sheet | Nothing |
| `stop-card.tsx` | Nothing | Maybe `data-agent-hidden` on the Tour (open point 6) |
| `toggle-group.tsx` | Nothing in the wrapper. H2, H3, and H6 move to it | Visible text on the trade block items |
| `bar-chart.tsx` | Nothing. It has its `agent` key | Nothing |
| `ui/tabs.tsx` (new) | ui-sdk `Tabs`. Spread props. Tabs carry visible text | Nothing |
| `ui/radio.tsx`, `ui/checkbox.tsx` (new) | ui-sdk parts. Spread props. Group name, item text | Nothing |
| `ui/field.tsx` (new, optional) | ui-sdk `Field` with `FieldLabel` | Nothing |
| Avatar and Headshot (ticket 02, row 4) | Pass `role`, `aria-label`, and `aria-hidden` | Which avatars are decorative (open point 3) |
| Meter (`share-bar.tsx`) | `MeterLabel` or `aria-label` on the root | Nothing |
| Open card (H8) | `Collapsible` gives `setOpen` and `reveals` | If it stays hand-built, agents cannot reach its body (open point 4) |

## Open points for Brian

1. **Marks on paid actions now or later.** A `data-agent-confirm` or `data-agent-hidden` on the 5 paid call sites costs one attribute each and changes no look. It can come in this spec, or in the agent spec. Which? And which mark: `confirm`, so a person can approve, or `hidden`, so agents never see the action?
2. **Links.** 37 raw `<a>` in 32 files are invisible to the bridge. Moves between pages need them as `Button render={<a />}`. Does this spec move them, with the pixel diff as a guard, or does the agent spec move them? The `design/no-raw-element` rule could also name `Button` for a raw `<a>`.
3. **Avatars.** Most headshots sit beside a name. Should they get `aria-hidden="true"`, so the snapshot stays short? Or should each get `role="img"` with a name?
4. **Open card.** ticket 02, open point 9, asks whether the Open card moves to `Collapsible`. If it stays hand-built, an agent cannot open it, and its body stays out of each snapshot. Does that change the answer?
5. **Eggs.** An agent cannot tear the claim ticket, because a `press` runs no key handler. Should the egg hunt stay closed to agents with `data-agent-hidden`, so that an agent cannot find the eggs? Brian confirms each egg spot.
6. **The Tour.** The Stop card is modal and not dismissible. An agent sees it and can press its buttons. Should the Tour be `data-agent-hidden`, or open to agents?
7. **A wrapper test.** One test per wrapper could check that `aria-label` and a `data-agent-*` attribute reach the element. It proves the pass-through now, with no bridge. Does this spec add it, or does the agent test of the later spec cover it?
8. **WebMCP reach.** No WebMCP tools reach a phone today. Does the agent spec still register them for desktop Chrome, Edge, and ChatGPT Desktop, or does it start with the front-door chat alone?
