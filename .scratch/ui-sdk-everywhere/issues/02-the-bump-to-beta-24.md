# 02: The bump to beta.24

Spec: `.scratch/ui-sdk-everywhere/PRD.md`. Acceptance tests AT-5 and AT-6 to AT-8.

**App:** site

**What to build:** `@ui-sdk/react` and `@ui-sdk/core` move to `0.1.0-beta.24`, each pinned at one exact version with no caret. The global stylesheet imports `@ui-sdk/core/layer.css` in place of the bare layer line. The menu sheet, the team sheet, and the Announcement open, drag, and close as before. No part moves in this ticket.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Both packages read `0.1.0-beta.24` with no caret, and the lock file has no other ui-sdk version.
- [ ] The global stylesheet imports `@ui-sdk/core/layer.css` and has no bare `@layer ui-sdk;` line.
- [ ] The e2e specs of the menu sheet, the team sheet, and the Announcement pass with 0 retries.
- [ ] At 390x660 WebKit, a swipe down closes the menu sheet (AT-7).
- [ ] The pixel diff target passes against `main` with 0 failed shots. If the segmented control slides on the first paint, the ticket adds `data-visible` and names it in the close comment.
