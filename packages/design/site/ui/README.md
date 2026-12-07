# packages/design/site/ui: the shadcn primitives

## Knows

- The button, the checkbox, the collapsible, the field, the input, the label, the popover, the radio, the scroll area, the segmented control, the sheet, the stop card, and the toggle group. Each one wraps a ui-sdk part, and the bar chart is built from `@ui-sdk/core`. Each one adds the site styles.
- The sheet wraps the ui-sdk `Drawer`: root, trigger, backdrop, content, grip, title, and close. `sheet.tsx` imports `@ui-sdk`. The content of a top or bottom sheet has a bleed past its anchored edge. A drag past the open height stretches the sheet a little, and the bleed keeps that edge on the screen.
- The button wraps the ui-sdk `Button`, with the cva variants of the site. `variant="plain"` keeps only the given classes. The `pending` prop marks an async action: a Promise that `onClick` returns keeps the button pending, with `aria-busy` and `data-pending`. With no `pending`, the button drops that Promise and stays pressable. A `render` prop gives another element, such as a `motion.button` for page motion.
- The toggle group wraps the ui-sdk `Toggle` and `ToggleGroup`. `toggle-group.tsx` imports `@ui-sdk`. The scroll area wraps the ui-sdk `ScrollArea`: root, viewport, and content. `scroll-area.tsx` imports `@ui-sdk`. The viewport is the native scroller and hides its scrollbar, so a part sets only its size, mask, and padding. The bar chart (`bar-chart.tsx`) is built from `@ui-sdk/core`, because ui-sdk ships no chart: one named group, one tab stop, the arrow keys between bars, and a press that picks a bar.
- The segmented control wraps the ui-sdk `SegmentedControl`: root, sliding indicator, and items. `segmented-control.tsx` imports `@ui-sdk`. The items split the full width in equal parts, the pill slides in 250 ms with the brand ease-out, and `tone="dark"` sets it on a hero. `look="bare"` drops the pill look of each part, so a part with its own look, such as the sim step bar, keeps only the behavior.
- The collapsible wraps the ui-sdk `Collapsible`: root, trigger, and panel. `collapsible.tsx` imports `@ui-sdk`. The default panel fades in with a small rise. The `grow` panel grows its height on the grid rows and stays in the page, hidden, while closed. Reduced motion opens the `grow` panel at once. The avatar wraps the ui-sdk `Avatar`: root, image, and fallback. The fallback shows until the image loads and stays when it fails, so a part needs no error handler. The meter wraps the ui-sdk `Meter`, whose root has the meter role and reads its value. `avatar.tsx` and `meter.tsx` import `@ui-sdk`.
- The stop card wraps the ui-sdk `Popover` for the Tour: root, content, title, and line. It is modal, has no trigger, and never turns into a sheet. `stop-card.tsx` imports `@ui-sdk`. It has its own name because `popover.tsx` is the popover that a trigger opens.
- `SheetGrip` is the plain bar that shows a sheet drags. A sheet with one snap point takes it, not the handle button of the `Drawer`. `sheet-jsdom.ts` holds the jsdom stand-ins that a test imports before it opens the sheet.
- The label wraps the ui-sdk `Label`, and the input wraps the ui-sdk `Input`. `variant="plain"` keeps only the given classes, for a field inside a styled box of its own, such as the pill of the ask box. The radio, the checkbox, and the field wrap the ui-sdk `RadioGroup`, `CheckboxGroup`, and `Field` with their parts. Each item reports `aria-checked` and `data-checked`. `Field render={<form />}` makes the form the field.

## Ports

None.

## Does not do

- It knows no league term. A component that shows a team, a player, or a week is a part in `site/parts/`, or it lives in its page folder.
- It holds no state of the site and no `cn` helper. `site/lib/utils.ts` holds the helper.
- No file outside this folder imports `@ui-sdk` or renders a raw `<button>`, `<input>`, `<select>`, or `<dialog>`, or the `motion.` form of each. In `.oxlintrc.json`, `no-restricted-imports` fails the import, and `design/no-raw-element` fails the element and names its wrapper. For a button it names `Button`, its `variant="plain"`, which keeps your own classes, and its `pending` prop for an async action. For an input it names `Input`, for a select `RadioGroup` or `Tabs`, and for a dialog `Sheet`. An element in the `render` prop of a Wrapper passes. Test files may render a raw element. The rule also fails an import of `@base-ui/react` in any file, and an import of `framer-motion` in this folder, because motion inside a part comes from the ui-sdk state attributes.
- It reads no file, no env, and no config, and it calls no loader (ADR 0012).
