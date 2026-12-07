# 06: Which part choices does Brian make

Map: `.scratch/ui-sdk-everywhere/MAP.md`.

**Kind:** grill

**Blocked by:** 02, 03

**Status:** done

## Question

The inventory of ticket 02 leaves 11 judgment calls, and ticket 03 adds 6. Each one changes a ticket or a look. The notes are in `decisions/02-research-part-inventory.notes.md`, section "Open points for Brian".

1. Does content motion inside a sheet count as page motion?
2. Does `PendingButton` merge into `Button`?
3. Do the `Select` and `Dialog` wrappers move now, or does `Select` go until a part uses it?
4. Which part do the chip rows and the step bar use: ToggleGroup, RadioGroup, Tabs, or SegmentedControl?
5. Do the 4 native `title` hints become Tooltip? A ui-sdk tooltip does not open on a tap.
6. Do the password fields use PasswordInput, with a show toggle and a new look, or Input with `type="password"`?
7. Toast, Progress, Separator, and Timeline have no site code. Do the data bars become Meter, or `steps.tsx` become Timeline?
8. Do `sheet-grip` and `sheet-bleed` keep their `data-slot`, or move to `data-name`? 7 test reads use them.
9. Does the Open card take only the Collapsible state and `hiddenUntilFound`, with its motion kept in CSS, or stay hand-built?
10. Which egg spots move in the eggs dialogs ticket? Brian confirms each one.
11. Does the lint also fail `motion.<element>` for each element it bans? `motion.button` gets past it at 4 places now.

From `decisions/03-research-agent-ready-wrappers.notes.md`, section "Open points for Brian":

12. Do the marks on the 5 paid call sites go in now or in the agent spec, and which mark: `data-agent-confirm` or `data-agent-hidden`?
13. Does this spec move the 37 raw `<a>` links to `Button render={<a />}`, or does the agent spec?
14. Do the avatars get `aria-hidden`, or a name each?
15. Do the egg hunt and the claim tear stay hidden from agents?
16. Does the Tour stop card stay hidden from agents?
17. Does this spec add a test per wrapper that `aria-label` and `data-agent-*` reach the element?

## Decision

Brian decided each item, 2026-12-06. Items 10 and 15 drop, because the eggs are removed on the branch `eggs-removal`.

1. Content motion inside a sheet counts as page motion and stays on `framer-motion`. ui-sdk owns the open, the close, and the drag of the sheet.
2. `PendingButton` merges into `Button` as a `pending` prop. One part has one wrapper (ADR 0035).
3. `ui/select.tsx` is deleted, because it has no user.
4. A chip row that switches a view uses `Tabs`. A chip row that filters uses `ToggleGroup`. The step bar uses `SegmentedControl`. A row that does both uses `Tabs`.
5. The 4 native `title` hints stay. A ui-sdk Tooltip does not open on a tap.
6. The password fields use `Input` with `type="password"`, so the look stays the same.
7. Toast, Progress, Separator, and Timeline get no site code. `bar-fill.tsx` and `steps.tsx` stay.
8. `sheet-grip` and `sheet-bleed` move from `data-slot` to `data-name`, with their test reads. ui-sdk owns `data-slot`.
9. The Open card uses ui-sdk `Collapsible` for its state and `hiddenUntilFound`. The CSS keeps the spring and blur of ADR 0028. Ticket 03 shows that a hand-built Open card is invisible to agents.
10. Dropped: the eggs are removed.
11. The lint also fails `motion.<element>` for each element it bans. The 4 `motion.button` spots move.
12. The marks on the paid call sites wait for the agent spec, which also picks the kind of mark.
13. The move of the raw `<a>` links to `Button render={<a />}` waits for the agent spec.
14. An avatar gets `aria-hidden` when the manager name sits next to it. Otherwise it gets a name.
15. Dropped: the eggs are removed.
16. The Tour stop card stays hidden from agents.
17. Each wrapper gets one test that `aria-label` and `data-agent-*` reach the element.
18. `ui/dialog.tsx` is deleted, because its only planned users were the egg cards. The lint names `Sheet` for a raw `<dialog>`.
19. `eggs-removal` merges to `main` first. The spec branch merges `main` before `4ag:to-spec` runs. The spec drops the egg spots from the inventory of ticket 02, and no new research runs.
