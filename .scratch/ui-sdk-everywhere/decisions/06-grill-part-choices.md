# 06: Which part choices does Brian make

Map: `.scratch/ui-sdk-everywhere/MAP.md`.

**Kind:** grill

**Blocked by:** 02

**Status:** open

## Question

The inventory of ticket 02 leaves 11 judgment calls. Each one changes a ticket or a look. The notes are in `decisions/02-research-part-inventory.notes.md`, section "Open points for Brian".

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

## Decision

None yet.
