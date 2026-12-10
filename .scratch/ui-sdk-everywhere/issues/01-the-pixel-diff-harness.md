# 01: The pixel diff harness

Spec: `.scratch/ui-sdk-everywhere/PRD.md`. Acceptance tests AT-1, AT-2, and AT-3.

**App:** site

**What to build:** A `make` target of the site app builds the static export of `main` and of the branch, each with `CLIENT=cpc` and the same `BUILD_NOW`. It writes the base shots from `main` and compares the branch against them with Playwright `toHaveScreenshot`. It covers the 9 routes and the 8 open states of AT-2, at 390x660 WebKit, 810x980, 1080x740, and 1280x800. This ticket moves no part, so each later ticket has its guard from the start.

**Blocked by:** none

**Status:** done

- [x] The target runs reduced motion, `animations: "disabled"`, a hidden caret, a wait for `networkidle` and `document.fonts.ready`, and an abort of each request that does not go to localhost.
- [x] The target sets `threshold: 0.1` and `maxDiffPixels: 0`. `/` gets a viewport shot, each other route a full-page shot, and each open state a viewport shot.
- [x] Three runs on the Spec branch give 36 of 36 route shots and each open-state shot with 0 failed shots.
- [x] A scratch change of `--radius-card` from 20px to 18px fails at least 1 shot (AT-3). The change is not committed.
- [x] The base shots are not committed, and CI does not run the target.
- [x] The README of the site app names the target and when a ticket runs it.

## Comments

- Closes with the squash merge of the spec PR. The branch `ui-sdk-everywhere-01` merged into `ui-sdk-everywhere` on 2026-12-07, with the commits bae8b98f, 9e8398e8, ebd61b10, ba95967d.
- The proof: `make check-fast` passed on each merge, the pixel diff gave 64 passed and 0 failed against main, and the Judge gave PASS on all 40 acceptance tests.
- Read 5 files: AGENTS.md, apps/site/AGENTS.md, .scratch/ui-sdk-everywhere/PRD.md, .scratch/ui-sdk-everywhere/ACCEPTANCE.md, .scratch/ui-sdk-everywhere/issues/01-the-pixel-diff-harness.md. The build agent read more source files, and its report gave no count.
