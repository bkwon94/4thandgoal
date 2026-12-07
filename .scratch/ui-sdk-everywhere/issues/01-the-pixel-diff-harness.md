# 01: The pixel diff harness

Spec: `.scratch/ui-sdk-everywhere/PRD.md`. Acceptance tests AT-1, AT-2, and AT-3.

**App:** site

**What to build:** A `make` target of the site app builds the static export of `main` and of the branch, each with `CLIENT=cpc` and the same `BUILD_NOW`. It writes the base shots from `main` and compares the branch against them with Playwright `toHaveScreenshot`. It covers the 9 routes and the 8 open states of AT-2, at 390x660 WebKit, 810x980, 1080x740, and 1280x800. This ticket moves no part, so each later ticket has its guard from the start.

**Blocked by:** none

**Status:** ready-for-agent

- [ ] The target runs reduced motion, `animations: "disabled"`, a hidden caret, a wait for `networkidle` and `document.fonts.ready`, and an abort of each request that does not go to localhost.
- [ ] The target sets `threshold: 0.1` and `maxDiffPixels: 0`. `/` gets a viewport shot, each other route a full-page shot, and each open state a viewport shot.
- [ ] Three runs on the Spec branch give 36 of 36 route shots and each open-state shot with 0 failed shots.
- [ ] A scratch change of `--radius-card` from 20px to 18px fails at least 1 shot (AT-3). The change is not committed.
- [ ] The base shots are not committed, and CI does not run the target.
- [ ] The README of the site app names the target and when a ticket runs it.
