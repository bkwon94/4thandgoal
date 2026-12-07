# 12: Base UI leaves and the lint grows

Spec: `.scratch/ui-sdk-everywhere/PRD.md`. Acceptance tests AT-5, AT-10, AT-11, AT-13 to AT-17, AT-21, and AT-37 to AT-40.

**App:** site

**What to build:** `@base-ui/react` leaves the site app and the design package. `design/no-raw-element` fails a raw `<input>` and `<select>`, the `motion.` form of each banned element, an import of `@base-ui/react`, and an import of `framer-motion` in the ui folder. Each error names its Wrapper with the text of the PRD. The final checks of the spec run.

**Blocked by:** 03, 04, 05, 06, 07, 08, 09, 10, 11

**Status:** ready-for-agent

- [x] `@base-ui/react` is in no `package.json` and not in the lock file (AT-5).
- [x] The rule test has a fixture for each new case, and each error text matches the PRD (AT-10, AT-11, AT-13 to AT-15).
- [x] `oxlint` on the site gives 0 errors of `design/no-raw-element` (AT-16).
- [x] Each Wrapper of the ui folder has its pass-through test (AT-17).
- [x] No `role="tab"`, `role="checkbox"`, or `aria-pressed` is left outside the ui folder and the tests (AT-21).
- [x] The searches of AT-38 to AT-40 give the results that the tests name.
- [ ] The `verify` smoke run passes each flow (AT-37).
- [x] Each box of the ticket holds after the pixel diff target passes against `main`, with 0 failed shots. The run covers each route and each open state (AT-1, AT-2).
