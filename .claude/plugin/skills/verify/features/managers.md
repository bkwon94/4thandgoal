# Managers

The managers index lists each team with its playoff odds. A tap on a row opens its card with the record, the grade, and a link to the manager page, which shows the Season So Far, the roster, and the moves of that team. The smoke flows `Managers index` and `Manager page` drive it.

## Sub-features

- `managers-index` lists each team with its odds, from the menu.
- `managers-card` opens the card of one row with its grade dial.
- `managers-page` opens the manager page of one team.

## How to get to it (user POV)

- Choose `Open the menu`, then the link `Managers Grades and records`.
- Open the route `/2026/managers/`.
- Choose a row of the list "Standings" of a week report, which opens the manager page of that team.
- Choose the link `Manager page` on the hero card of the power rankings.

## Driving it with verify

Preconditions:

- An instance of `cpc` is live, and `bin/verify doctor` passes each check.
- No browser session is open.

- **Open the index.** Start on another page, and choose the menu link. Run `bin/verify browser open /rankings/ --size phone`, `bin/verify browser click --role button --name "Open the menu"`, `bin/verify browser click --role link --name "Managers Grades and records"`, and `bin/verify browser expect --role heading --name "Managers"`. The page "Managers" shows the heading and the list "Index List".
- **Proof of the index.** Capture the closed rows. Run `bin/verify browser expect --role list --name "Index List"`, `bin/verify browser snapshot --aria --path <proof>/index.aria.txt`, and `bin/verify browser screenshot --path <proof>/index.png`. The snapshot holds one button per team.
- **Open a card.** Choose the first row. Run `bin/verify browser click --selector 'role=list[name="Index List"] >> role=button'` and `bin/verify browser expect --role list --name "Grade Dial"`. The card opens with the grade dial and the link to the manager page.
- **Open the manager page.** Choose the link of the card. Run `bin/verify browser click --selector 'role=link[name=/Manager page of /]'` and `bin/verify browser expect --role heading --name "Season So Far"`. The manager page of that team opens.
- **Proof of the manager page.** Capture the page. Run `bin/verify browser snapshot --aria --path <proof>/manager.aria.txt` and `bin/verify browser screenshot --path <proof>/manager.png`. The snapshot holds `heading "Season So Far"` and `heading "Roster"`.
- **Close.** End the session. Run `bin/verify browser close`. The instance stays live.

## Gotchas

- The name of each row spells the team name with a space between the letters, such as "1 L i l F r i d g e 100%". Use the list as the handle, not the name.
- The link of a card has the name "Manager page Manager page of" and the team name. The selector matches the open card only.
- The filter buttons "All", "In", "Bubble", and "Out" name a count that changes each week. "Bubble 0" is disabled in week 13.
