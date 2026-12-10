# 04: Can a pixel diff prove the look stays the same

Map: `.scratch/ui-sdk-everywhere/MAP.md`.

**Kind:** prototype

**Blocked by:** none

**Status:** done

## Question

The spec proves "same look" with a screenshot of each route on `main` and on the branch at 390x660 WebKit, 810x980, 1080x740, and 1280x800, then a pixel diff. Fonts, motion, the hero canvas, and live data can make two runs of one commit differ. Build a throwaway harness on two runs of `main`. Find the threshold and the waits that give a zero diff on one commit, and show Brian a diff of a real change. Delete the harness after.

## Decision

A pixel diff proves the look. Brian, 2026-12-06.

1. Use Playwright `toHaveScreenshot`. The base shots come from the static export of `main`. The export of the branch is compared against them. Both builds use `CLIENT=cpc` and the same `BUILD_NOW`.
2. Turn on reduced motion and `animations: "disabled"`. Hide the caret. Wait for `networkidle` and `document.fonts.ready`. Abort each request that does not go to localhost.
3. Set `threshold: 0.1` and `maxDiffPixels: 0`.
4. Take a full-page shot of each route. A route that opens a fixed sheet on load gets a viewport-only shot. Today only `/` does that.
5. Add a shot of each open state of each moved part, such as the menu sheet, a select, a dialog, and a second tab. Each open-state shot is a viewport shot. Brian chose this, because a first-load shot shows no open part.

What the prototype found, on two runs of one commit, 9 routes, at 390x660 WebKit, 810x980, 1080x740, and 1280x800:

- At threshold 0 with full-page shots, 33 of 36 shots match. `/` on Chromium never holds still. The page is 824 px tall in an 800 px viewport, so the full-page shot resizes the viewport and the fixed team-pick sheet moves. No animation runs there.
- With `/` as a viewport shot, 35 of 36 match at threshold 0. One avatar edge differs by 105 px of anti-alias noise.
- At threshold 0.1, 36 of 36 match over 3 runs. One run takes about 25 s.
- With motion on, the 404 page fails each run, because its scene moves without end. So the diff runs with reduced motion.
- A real change of `--radius-card` from 20px to 18px fails 8 shots, by 33 to 169 px each, at the card corners of `/2026/week-12/` and `/analyze/`.
- The open menu sheet matches over 3 runs at 390x660 and 810x980. The `Past weeks` button is not visible on first load, so its shot opens it from the menu.

The harness is deleted. Its files were `apps/site/e2e/proto-pixel-diff.spec.ts`, `apps/site/e2e/proto-open.spec.ts`, and `apps/site/proto-pixel-diff.config.ts`.
