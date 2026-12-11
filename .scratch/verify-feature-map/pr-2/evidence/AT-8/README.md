# AT-8: the feature power-rankings of cpc

An agent drove the recipe `features/power-rankings.md` with one `bin/verify` command per user action.
The instance was `cpc`, week 13, Trades closed, on a phone: WebKit at 390x660, light theme.
This file gives no verdict.

## Proof files

| File | Sub-feature id | Entry point | What it holds |
| --- | --- | --- | --- |
| `drive.log` | each id | both | Each command in order, with its `ok:` line. |
| `ladder.aria.txt` | `ladder-open` | The route `/rankings/` | `heading "The Ladder"`, `tab "Week 13" [selected]`, `tabpanel "Week 13"`, the link "Cornerstone Fantasy Football League". |
| `ladder.png` | `ladder-open` | The route `/rankings/` | The hero card of rank 1, the week tabs with 13 chosen, the logo of the league in the banner. |
| `week-12.aria.txt` | `ladder-week`, `ladder-details` | The route `/rankings/`, then the tab "Week 12" | `tab "Week 12" [selected]`, `tabpanel "Week 12"`, `button "Hide the details" [expanded]`. |
| `week-12.png` | `ladder-week`, `ladder-details` | The route `/rankings/`, then the tab "Week 12" | Tab 12 chosen and the open row. The shot caught the open transition, so the text of the details is blurred. |
| `week-12-details.png` | `ladder-details` | The route `/rankings/`, then the tab "Week 12" | The open row after the transition ends. It comes from the extra check at the end of `drive.log`. |
| `menu.aria.txt` | `ladder-menu` | The menu of the page `/rankings/#week-12` | The open menu with `link "Power Rankings The league, ranked"`. |
| `menu.png` | `ladder-menu` | The menu of the page `/rankings/#week-12` | The open menu with the row "Power Rankings". |
| `menu-entry.aria.txt` | `ladder-menu` | The menu, then the link "Power Rankings The league, ranked" | `tab "Week 13" [selected]`, `tabpanel "Week 13"`, URL `/rankings/`. |
| `menu-entry.png` | `ladder-menu` | The menu, then the link "Power Rankings The league, ranked" | The page on week 13 again, with the logo of the league. |
| `session.txt` | each id | both | The session of the agent and its report. |

## Notes

- The menu entry started on the page `/rankings/#week-12`. The link moved the page from week 12 to week 13, and the URL lost `#week-12`.
- The steps `menu.aria.txt`, `menu.png`, `week-12.png`, `menu-entry.aria.txt`, and `menu-entry.png` are extra captures. The recipe does not name them.
- The extra check opened a second browser session and ran the week switch and the details again. It changed no recipe step.
- The recipe has no terminal command, so the folder has no `output.txt`.
- No proof file holds a key.
