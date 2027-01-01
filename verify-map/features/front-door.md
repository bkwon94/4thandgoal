# Front door

The front door is the home page of the site. A first-visit reader picks a team, skips or follows the Tour, and asks a question about the league, and Claude answers with a Checked mark. After the final, when the current season has its Wrapped file, the Wrapped home takes the place of the front door: it shows no ask box, and its two buttons play the deck of Your team and the league deck. The smoke run drives this recipe as `Front door`.

## Sub-features

- `door-team-pick` asks a first-visit reader for a team and keeps the pick.
- `door-tour-skip` skips the first-visit Tour of the Suggestions.
- `door-passphrase` asks for the league passphrase on the first question, with the focus in its field.
- `door-answer` sends the question to Claude and shows one answer marked Checked.
- `door-wrapped-league` plays the league deck of Wrapped over the home page at `/?wrapped=league`, one card at a time, with one bar per card.
- `door-wrapped-manager` plays the deck of one manager at `/?wrapped=<roster id>`, moves by tap or key, pauses on a press, and closes on Esc, the close button, a swipe down, or a step past the last card.
- `door-wrapped-home` shows the Wrapped home at `/` after the final, with the buttons "Your <season> Fantasy Season Wrapped" and "<season> <short league name> Wrapped" and no ask box. With no kept team, the button of Your team opens the team picker first.
- `door-wrapped-menu` keeps only Home, the weekly reports, and Managers in the menu of a site with the Wrapped home.
- `door-wrapped-offer` offers the deck of Your team on the last card of the league deck, when the reader has a kept team.
- `door-team-change` opens the dialog "Which team is yours?" again from the button "Your team: <team>. Change the team". With an empty thread, the button sits under the ask box. With a thread, it sits beside "Clear".
- `door-clear` empties the thread with the button "Clear".
- `door-chip` opens a topic from its chip in two taps. The first tap shows a strip with the fact and the button "Open <topic>". That button, or a second tap on the chip, opens the answer. With no kept passphrase, the first tap asks for it before the strip. A topic of the list "All Topics" under "More" opens in one tap.
- `door-playoffs` answers the topic "Playoff race" in a playoff week with the seed, the bracket, a bye of the week, the next game or the final place of the team, and the fee that the team owes, with no odds. Only a team that owes a fee shows the line "Fee".
- `door-site-answer` answers a question about the pages of the site with a link to a page, such as "Open the Playoff Sim", or with a list of the pages. For a page that the site does not have, it says "The site has no page for that. Here is what it has." above the list "Pages". The answer needs the model keys.
- `door-miss` shows "I can't answer that." with the group "Closest Topics" for a question that no topic answers. The answer needs the model keys.
- `door-trades-closed` answers a trade question after the Lock with "The trade deadline has passed. Trades open again next season." and no Checked mark. The answer needs the model keys.
- `door-cap` shows a cap line in place of a new Claude answer. After 25 Claude answers for one team in one day, it says "That's 25 questions today. Ask again tomorrow." After the league spends its budget of the month, it says "The league's question budget is used up for this month." with the reset date. The group "Closest Topics" shows when the question has close topics. The answer needs the model keys.
- `door-refresh` shows the line "Your roster changed since <day>." with the button "Refresh" on an old personal answer or trade answer, after a change of the roster.

## How to get to it (user POV)

- Open the route `/`.
- Choose the link `Cornerstone Fantasy Football League` in the banner of any page.
- Choose `Open the menu`, then the link `Home Ask about your team`. From 1024 px, choose the link `Home` of the navigation "Site menu".
- On the Wrapped home, choose `Your <season> Fantasy Season Wrapped` or `<season> <short league name> Wrapped`.
- With a kept team, choose `Your <season> Fantasy Season Wrapped` on the last card of the league deck.
- Open the route `/?wrapped=league` for the league deck, or `/?wrapped=<roster id>` for the deck of one manager.
- Choose a title on the last card of the league deck to play the deck of that manager. The button "Show more titles" shows the other titles.

## Driving it with verify

Preconditions:

- An instance of `cpc` is live, launched in a shell that sourced `~/.secrets`, and `bin/verify doctor` passes each check.
- No browser session is open, so the browser has no kept team and no kept passphrase.
- The passphrase of the local API is `localtest`.

- **Open the front door.** Open the home page on a phone. Run `bin/verify browser open / --size phone` and `bin/verify browser expect --role dialog --name "Which team is yours?"`. The dialog "Which team is yours?" lists each team of the league.
- **Pick a team.** Choose the first team. Run `bin/verify browser click --role radio` and `bin/verify browser expect --role dialog --name "Suggestions" --wait 10`. The Tour opens at "1 of 4".
- **Skip the Tour.** Choose `Skip`. Run `bin/verify browser click --role button --name "Skip"`, `bin/verify browser expect --text "Ask about"`, and `bin/verify browser expect --role group --name "Suggestions"`. The h1 reads "Ask about" and the team, and the topic chips show.
- **Ask a question.** Choose the example question "who has the best roster". Run `bin/verify browser click --role button --name "who has the best roster"`, `bin/verify browser expect --role dialog --name "What is the league passphrase?"`, and `bin/verify browser expect --role textbox --name "League passphrase" --focused`. The passphrase sheet opens with the focus in its field.
- **Send the passphrase.** Type the passphrase and send it. Run `bin/verify browser fill --role textbox --name "League passphrase" --value localtest`, `bin/verify browser click --role button --name "Use this passphrase"`, and `bin/verify browser expect --role article --name "who has the best roster"`. The question shows in the thread.
- **Read the answer.** Wait for the answer of Claude. Run `bin/verify browser expect --selector 'role=article[name="who has the best roster"] >> role=status >> text=Checked' --wait 120`. The answer shows, marked Checked.
- **Proof.** Capture the answer. Run `bin/verify browser snapshot --aria --path <proof>/answer.aria.txt` and `bin/verify browser screenshot --path <proof>/answer.png`. The snapshot holds `article "who has the best roster"` and `status: Checked`.
- **Close.** End the session. Run `bin/verify browser close`. The instance stays live.

## Gotchas

- The Tour opens about 1.7 s after the team pick on the Mac, and later on a slow CI runner. The click on `Skip` has a limit of 3 s, so wait for the dialog "Suggestions" with `--wait 10` first. A tap on a topic before the Skip loses the race, and the Tour opens over the answer later.
- On a first visit, the Tour has the step "Suggestions" only when the latest week has its `topics.json`. The weeks of `--season-state two-seasons` have none, so the Tour there opens on the dialog "Ask" at "1 of 3".
- To see the Tour again on a phone or an upright tablet, choose `Open the menu`, then `Show the tour`. From 1024 px, choose the button "Show the tour" of the page.
- The answer calls Claude through the local API. It costs a few cents, and it takes up to a minute. With no key in the shell of the launch, the route of the question fails before Claude, and the article shows "The question did not go through. Ask again." with the button "Ask again". The route of the suggestions answers 503 then too, but the site drops that error: the Tour step "Suggestions" and the chips still show from `topics.json`. So a run with no key passes each bullet up to "Read the answer", and the smoke run of this feature is red at that bullet.
- A second session keeps no team and no passphrase, because each session starts a fresh browser context. A kept passphrase skips the sheet.
- The kept team `cpc.your-team` holds its season, such as `{"season":<season>,"team":1}`. A bare roster id from an older build counts as the first season of the client. With `--season-state two-seasons`, a team of the first season reads as no pick, so the dialog "Which team is yours?" opens again.
- The names of the radios and of the h1 hold team names and records, which change each week. Use the first radio and the text "Ask about".
- The status "Checked" has no accessible name, so the handle is a selector inside the article of the question.
- Each request of the front door holds the season of the build, such as `"season":<season>`. The API answers 422 "The season <n> is not the current season." for another season, so an instance that builds one season against an API of another season gets no answer.
- In a playoff week, the topic "Playoff race" answers from the brackets of the weekly build, with no model key. The default launch reaches it when the latest week of `cpc` is a playoff week. `--season-state playoff-15` or `playoff-16` gives a fixed round. The state `playoff-17` shows the Wrapped home, which has no chips. Pick a team, and skip the Tour. The topic has the name "Playoff race: <fact>". Only three chips show, and the topic is not always one of them, so open the full list. Run `bin/verify browser click --role button --name "More"`, then `bin/verify browser click --selector 'role=list[name="All Topics"] >> role=button[name=/^Playoff race: /]'`, and give the passphrase. The answer is the article "Playoff race". Its link "Read the full report" goes to `#winners-bracket` or `#toilet-bowl` of the week. After a tied game, the answer says that the next game waits for a result from Sleeper.
- Wrapped plays only when the published folder of the current season holds `wrapped.json`. Launch `--season-state playoff-17`: it holds the decks of the finished season of the fixture. Open `/?wrapped=league`, then find the bars with `bin/verify browser snapshot`: the list "Cards" holds one item per card, such as "Card 1: now". A card shows for 8 seconds, and the last card stays open. The deck opens on card 1, so card <n> is <n> less 1 presses of `bin/verify browser press --key ArrowRight` away. One more press on the last card closes the deck. The timer can move a card between two presses, so check the card with `bin/verify browser expect --role listitem --name "Card 4: now"`. A text of the card that leaves still passes an `expect` for a moment, and a card takes about 3 s to come to rest before a shot. Press Space or hold the pointer down to pause it. Press Space again before the next ArrowRight: a card that opens during the pause stays blank until the pause ends. Tap the right half with `bin/verify browser click --selector "[data-testid=wrapped-stage]" --at 0.8,0.5`, and hold with `--at 0.5,0.5 --hold 8`. Read the bar of the card with `bin/verify browser read --selector ".wr-fill[data-state=now]" --property transform`, before and after the hold.
- The Wrapped home shows only with `--season-state playoff-17`, whose current season holds `wrapped.json`. The default launch keeps the front door, so this recipe drives the front door. On the Wrapped home, run `bin/verify browser open / --size phone`, `bin/verify browser expect --role button --name "Your <season> Fantasy Season Wrapped"`, and `bin/verify browser click --role button --name "Your <season> Fantasy Season Wrapped"`. With no kept team, the dialog "Which team is yours?" opens. Run `bin/verify browser click --role radio` to pick the first team, and the deck of that team opens. The menu item Home there reads "Home The season, wrapped".
- `<short league name>` is the short name of the brand, "Cornerstone League" in `cpc`. It is not the name in the banner.
- The first week of the next season ends the Wrapped home: the current season changes (ADR 0045), and `/` is the front door again with its full menu.
- The deck loads its file only when it opens, so the first card shows after one fetch of `/<season>/wrapped.json`. An unknown roster id plays the league deck.
- After Sleeper leaves the current season, the API answers from the last saved week of that season. The state `past-season` of `bin/verify launch --season-state` shows it: Sleeper is in a later season than the current season of the temp root. The Start or sit facts need the live week, so they do not show then.
