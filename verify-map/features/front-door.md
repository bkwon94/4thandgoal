# Front door

The front door is the home page of the site. A first-visit reader picks a team, skips or follows the Tour, and asks a question about the league, and Claude answers with a Checked mark. After the final, the home page also plays the decks of Wrapped over the page. The smoke run drives this recipe as `Front door`.

## Sub-features

- `door-team-pick` asks a first-visit reader for a team and keeps the pick.
- `door-tour-skip` skips the first-visit Tour of the Suggestions.
- `door-passphrase` asks for the league passphrase on the first question, with the focus in its field.
- `door-answer` sends the question to Claude and shows one answer marked Checked.
- `door-wrapped-league` plays the league deck of Wrapped over the home page at `/?wrapped=league`, one card at a time, with one bar per card.
- `door-wrapped-manager` plays the deck of one manager at `/?wrapped=<roster id>`, moves by tap, arrow key, or the buttons "Back" and "Next card", pauses on a press, and closes on Esc, the close button, or a swipe down.
- `door-playoffs` answers the chip "Playoffs" in a playoff week with the seed, the bracket, a bye of the week, and the next game or the final place of the team, with no odds.

## How to get to it (user POV)

- Open the route `/`.
- Choose the link `Cornerstone Fantasy Football League` in the banner of any page.
- Choose `Open the menu`, then the link `Home Ask about your team`.
- Open the route `/?wrapped=league` for the league deck, or `/?wrapped=<roster id>` for the deck of one manager.
- Choose a title on the last card of the league deck to play the deck of that manager. The card shows one title first. The button `Show more titles` shows the next titles, up to four at a time.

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
- The answer calls Claude through the local API. It costs a few cents, and it takes up to a minute. With no key in the shell of the launch, the route of the question fails before Claude, and the article shows "The question did not go through. Ask again." with the button "Ask again".
- A second session keeps no team and no passphrase, because each session starts a fresh browser context. A kept passphrase skips the sheet.
- The kept team `cpc.your-team` holds its season, such as `{"season":<season>,"team":1}`. A bare roster id from an older build counts as the first season of the client. With `--season-state two-seasons`, a team of the first season reads as no pick, so the dialog "Which team is yours?" opens again.
- The names of the radios and of the h1 hold team names and records, which change each week. Use the first radio and the text "Ask about".
- The status "Checked" has no accessible name, so the handle is a selector inside the article of the question.
- Each request of the front door holds the season of the build, such as `"season":<season>`. The API answers 422 "The season <n> is not the current season." for another season, so an instance that builds one season against an API of another season gets no answer.
- In a playoff week, the chip "Playoffs" answers from the brackets of the weekly build, with no model key. Launch `--season-state playoff-15`, `playoff-16`, or `playoff-17`, pick a team, and skip the Tour. The chip "Playoffs" has the name "Playoff race: <fact>". Choose it, give the passphrase, then choose "Open Playoff race". The answer is the article "Playoff race". Its link "Read the full report" goes to `#winners-bracket` or `#toilet-bowl` of the week. After a tied game, the answer says that the next game waits for a result from Sleeper.
- Wrapped plays only when the published folder of the current season holds `wrapped.json`. Launch `--season-state playoff-17`: it holds the decks of the finished season of the fixture. Open `/?wrapped=league`, then find the bars with `bin/verify browser snapshot`: the list "Cards" holds one item per card, such as "Card 1: now". A card shows for 8 seconds. Press Space or hold the pointer down to pause it. Tap the right half with `bin/verify browser click --selector "[data-testid=wrapped-stage]" --at 0.8,0.5`, and hold with `--at 0.5,0.5 --hold 8`. Read the bar of the card with `bin/verify browser read --selector ".wr-fill[data-state=now]" --property transform`, before and after the hold.
- Space pauses the deck until a second Space. The pause also stops the entry of the next card, so that card stays blank, and a click on its buttons fails. Press Space again before you go to another card. The pause does not change the ARIA snapshot, so check the shot.
- The last card stays when its time ends. A next action on it closes the deck.
- In a session with no kept team, the dialog "Which team is yours?" sits under the deck and shows after the deck closes.
- The deck loads its file only when it opens, so the first card shows after one fetch of `/<season>/wrapped.json`. An unknown roster id plays the league deck.
- After Sleeper leaves the current season, the API answers from the last saved week of that season. The state `past-season` of `bin/verify launch --season-state` shows it: Sleeper is in a later season than the current season of the temp root. The Start or sit facts need the live week, so they do not show then.
