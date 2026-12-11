$ env -u ANTHROPIC_API_KEY claude -p --plugin-dir .claude/plugin "/4ag:verify Prove the feature power-rankings of cpc. Put the proof in .scratch/verify-feature-map/pr-2/evidence/AT-8."
# AT-8 evidence: the feature power-rankings of cpc

An agent drove the recipe `.claude/plugin/skills/verify/features/power-rankings.md` by hand, one `bin/verify` command per user action. This file gives no test verdict.

## Instance

- `bin/verify launch --client cpc` gave `ok: cpc is live in 12.2 s`, with `build cpc: Trades closed`.
- `bin/verify doctor` gave `ok: 8 of 8 checks pass for cpc at http://127.0.0.1:49877`.
- The browser is WebKit at 390x660, the size `phone`.
- The recipe calls no Claude, so the shell held no key.

## Proof files

| File | Sub-feature | Entry point | What it shows |
| --- | --- | --- | --- |
| `drive.log` | all four | both | Each command in order, its `ok:` line, and its exit code. Each exit code is 0. |
| `ladder.aria.txt`, `ladder.png` | `ladder-open` | The route `/rankings/` | `heading "The Ladder"`, `tab "Week 13" [selected]`, `tabpanel "Week 13"`, and the hero card of rank 1. |
| `week-12.aria.txt`, `week-12.png` | `ladder-week`, `ladder-details` | The route `/rankings/`, then the tab "Week 12" | `tab "Week 12" [selected]`, `tabpanel "Week 12"`, and `button "Hide the details" [expanded]` on the first row. |
| `menu.aria.txt`, `menu.png` | `ladder-menu` | `Open the menu` | The open menu with `link "Power Rankings The league, ranked"`. |
| `menu-entry.aria.txt`, `menu-entry.png` | `ladder-menu` | `Open the menu`, then the link `Power Rankings The league, ranked` | The URL returns to `/rankings/`, with `tab "Week 13" [selected]` and `tabpanel "Week 13"`. |

Each snapshot holds `link "Cornerstone Fantasy Football League"`. Each shot shows the logo of the league in the banner.

## Notes

- `drive.log` prints each command without the quotes of its `--name` value. The run passed each name as one quoted argument, as the recipe writes it.
- The recipe names no shot for week 12, no proof of the open menu, and no proof after the menu link. The run added `week-12.png`, `menu.*`, and `menu-entry.*` to show the state after each action.
- The menu entry starts on `/rankings/#week-12`, the page of the recipe. The run did not open the menu from a different page.
- `ladder.png` is a shot of the viewport. It shows the hero card and the week tabs. The rows of the ladder are below the viewport, and `ladder.aria.txt` holds them.
