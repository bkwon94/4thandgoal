# 09: The forms

Spec: `.scratch/ui-sdk-everywhere/PRD.md`. Acceptance tests AT-26 to AT-28.

**App:** site

**What to build:** New `radio`, `checkbox`, and `field` Wrappers come from ui-sdk. The team picker and the team sheet pick use `RadioGroup`, and the check mark moves to the `Radio` indicator. The player sheet list uses `CheckboxGroup`. The raw ask, search, and password fields use `Input`, the password fields with `type="password"`. The passphrase forms and the ask form use `Field`.

**Blocked by:** 06

**Status:** done

- [x] The `radio`, `checkbox`, and `field` Wrappers exist, and each has its pass-through test.
- [x] In the team sheet, a pick sets `role="radio"` and `aria-checked="true"` and shows the check mark (AT-26).
- [x] In the player sheet, a press sets `aria-checked="true"` on a ui-sdk `Checkbox` (AT-27).
- [x] `getByLabel` finds the passphrase field, of type `password`, with no show toggle (AT-28).
- [x] No raw `<input>` is left outside the ui folder.
- [x] Each box of the ticket holds after the pixel diff target passes against `main`, with 0 failed shots. The team sheet and passphrase sheet open-state shots are in the run.

## Comments

- Closes with the squash merge of the spec PR. The branch `ui-sdk-everywhere-09` merged into `ui-sdk-everywhere` on 2026-12-07, with the commits ebc9577b.
- The proof: `make check-fast` passed on each merge, the pixel diff gave 64 passed and 0 failed against main, and the Judge gave PASS on all 40 acceptance tests.
- Read 5 files: AGENTS.md, apps/site/AGENTS.md, .scratch/ui-sdk-everywhere/PRD.md, .scratch/ui-sdk-everywhere/ACCEPTANCE.md, .scratch/ui-sdk-everywhere/issues/09-the-forms.md. The build agent read more source files, and its report gave no count.
