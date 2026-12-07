# 05: Avatar and Meter

Spec: `.scratch/ui-sdk-everywhere/PRD.md`. Acceptance tests AT-32 to AT-34.

**App:** site

**What to build:** The league avatars, the headshots, and the 3 raw avatar images come from ui-sdk `Avatar` through a new `avatar` Wrapper. A broken image shows the same default image as before, with no `onError` code. An avatar beside a manager name is `aria-hidden`, and an avatar with no name beside it has a name. The share bar comes from ui-sdk `Meter` through a new `meter` Wrapper.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] The `avatar` and `meter` Wrappers exist, and each has its pass-through test.
- [ ] The league avatar and headshot keep their names and call the `avatar` Wrapper. No raw avatar image is left.
- [ ] On `/managers/` with each avatar image request aborted, each avatar shows the default image (AT-32).
- [ ] The accessibility snapshots of `/managers/` and the team sheet match the rule of AT-33.
- [ ] On `/2026/week-12/`, each share bar has `role="meter"` with a value (AT-34).
- [ ] Each box of the ticket holds after the pixel diff target passes against `main`, with 0 failed shots.
