# 07: The toggles

Spec: `.scratch/ui-sdk-everywhere/PRD.md`. Acceptance tests AT-23, AT-25, and AT-35.

**App:** site

**What to build:** Each of the 7 chip rows with `aria-pressed` is sorted as a filter or a view switch, and the sort is in the close comment. Each filter row uses `ToggleGroup`, with one Tab stop and arrow keys. Each single toggle uses `Toggle`. The two-option switch of the lineup block and the sim step bar use `SegmentedControl`, and the step bar indicator replaces the `layoutId` slide.

**Blocked by:** 06

**Status:** done

- [x] The close comment lists the 7 rows, each as a filter or a view switch.
- [x] Each filter row is a ui-sdk `ToggleGroup`. One Tab reaches it, and ArrowRight moves within it (AT-23).
- [x] The drift field toggle and the finder toggle are ui-sdk `Toggle`.
- [x] On the sim page, the step bar is a `SegmentedControl`, and its indicator sits under the chosen step (AT-25).
- [x] Each trade-block toggle shows visible text that is not empty (AT-35).
- [x] Each box of the ticket holds after the pixel diff target passes against `main`, with 0 failed shots.

## Comments

The sort of the 7 chip rows with `aria-pressed`. A filter narrows one list and has a chip that shows all, or a press that clears it. A view switch picks which content shows, and one choice is always on. Ticket 08 moves each view switch to `Tabs`.

| Row | File | Sort | Part |
| --- | --- | --- | --- |
| Playoff Race chips: All, In, Bubble, Out | `packages/managers/site/page/index-list.tsx` | filter | `ToggleGroup`, in this ticket |
| Position chips of the Gets picker: All, QB, RB, WR, TE, DEF | `packages/analyzer/site/form/player-sheet.tsx` | filter | `ToggleGroup`, in this ticket |
| Position leaders chips: one board per position | `packages/week/site/chapters/position-leaders.tsx` | view switch | `Tabs`, ticket 08 |
| Position top 10 switch: one board per position, opens on RB | `packages/midseason/site/act-one/top10.tsx` | view switch | `Tabs`, ticket 08 |
| War chest bucket chips | `packages/waiver/site/war-chest.tsx`, `Buckets` | view switch | `Tabs`, ticket 08 |
| War chest Also rows: a row picks the player of the sheet | `packages/waiver/site/war-chest.tsx`, `RestList` | view switch | `Tabs`, ticket 08. It is a list of rows, so ticket 08 may judge it closer to the drift field `Toggle`. |
| Power rankings week chips | `packages/rankings/site/chapters/power-rankings.tsx`, `WeekChips` | view switch | `Tabs`, ticket 08 |

AT-23 names the Playoff Race row on `/2026/managers/`. AT-24 names the Position top 10 switch on `/midseason/2026/`.

Other changes of this ticket:

- The drift field orb and the partner row of the finder (`TeamRow`) are ui-sdk `Toggle`.
- The lineup total switch and the sim step bar are `SegmentedControl`. The wrapper takes `look="bare"`, so a part with its own look keeps only the behavior. The step bar indicator replaces the `stage-mark` `layoutId` slide. It slides in 250 ms with the brand ease-out, and it jumps with reduced motion and on its first placement.
- A real browser check at 390x660 put the new step bar mark at the same box as the old mark: 24, 99, 42 by 2 under Games.

- Closes with the squash merge of the spec PR. The branch `ui-sdk-everywhere-07` merged into `ui-sdk-everywhere` on 2026-12-07, with the commits a7047c61.
- The proof: `make check-fast` passed on each merge, the pixel diff gave 64 passed and 0 failed against main, and the Judge gave PASS on all 40 acceptance tests.
- Read 5 files: AGENTS.md, apps/site/AGENTS.md, .scratch/ui-sdk-everywhere/PRD.md, .scratch/ui-sdk-everywhere/ACCEPTANCE.md, .scratch/ui-sdk-everywhere/issues/07-the-toggles.md. The build agent read more source files, and its report gave no count.
