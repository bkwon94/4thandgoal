# Cornerstone

The terms of the site in `apps/site/` and the pipeline in `apps/pipeline/`. Each term has one meaning.
A term sits in the section of the app that owns it. The workflow terms hold for both apps.

## Site language

The public site of each client league under `clients/`, such as `cpc` and `norcal`. It renders the weekly report, the power rankings, and the trade analyzer that the pipeline publishes.

**Top band**:
The band at the top of every page with the brand mark and the theme button. On a desktop it also holds the pill bar. Below the desktop tier it holds the menu button.
_Avoid_: Masthead, header, nav bar, top bar, banner

**Menu**:
The list of the links of a client. It shows as the menu sheet on a phone and a tablet, which drops from the top band, and as the pill bar on a desktop.
_Avoid_: Drawer, nav, hamburger, navigation

**Pill bar**:
The row of destinations with full labels in the top band of a desktop.
_Avoid_: Tab bar, nav bar, link row

**Week chip**:
The control in the top band that shows the current week and opens the strip of the weeks of the season.
_Avoid_: Week picker, week dropdown, week selector

**Season page**:
The page of one season at `/<season>/`. It links each page that the season has, such as the power rankings and the managers, and lists each week of the season. The menu links the season page of each past season, as "2026 season".
_Avoid_: Archive, season index, year page

**Past season**:
A season with a published week that is not the current season. A client with one season has no past season.
_Avoid_: Old season, archive season

**Page column**:
The centered column that holds every page's content.
_Avoid_: Container, wrapper, main column

**Tier**:
One of the three viewport ranges the site designs for: phone, tablet, and desktop.
_Avoid_: Breakpoint, screen size, device class

**Chapter rail**:
The list of the weekly report's chapters that sits beside the content on a desktop and marks the chapter in view.
_Avoid_: Sidebar, table of contents, TOC, outline

**Chapter**:
One part of a page under its heading, such as Awards of the week page. "Card" names a plain surface, and "Tile" names a small card with one number.
_Avoid_: Section, block, panel, black chapter, dark chapter

**Edition**:
The ordered list of the chapters of one weekly report. The page and the chapter rail read the same list, and the pipeline writes facts and text only for its chapters. The regular edition is the page of a regular week. The playoff edition is the page of a week after the last regular week: the brackets, the awards, the position leaders, next week, and in the last week the champion and the final places. A `page.json` with no `edition` key is regular. The code names one entry of the list a section (ADR 0047).
_Avoid_: Layout, template, variant, mode

**Sheet**:
The panel that moves in from an edge over the dimmed page, such as the team list, the player picker of the analyzer, and the menu sheet. The pipeline term is "Fact sheet". `Drawer` names the ui-sdk part in code only.
_Avoid_: Drawer, modal, overlay

**Page**:
The surface behind the cards. It is dark in the dark theme and light in the light theme.
_Avoid_: Background, canvas, body

**Theme**:
The light or dark set of surface and text colors, inside the brand of the client. The reader picks one with the theme button, and the choice holds across visits.
_Avoid_: Mode, scheme, skin, color mode

**Theme button**:
The control in the top band that switches the theme.
_Avoid_: Toggle, switch, mode button, dark mode toggle

**Side**:
One team in a proposed trade, with the players it gives and the players it gets.
_Avoid_: Party, team slot, leg, participant

**Asker**:
The side that asks for the grade. The decision is for the asker. On the form the asker is the first side, "Your Team".
_Avoid_: My team, owner, requester, user

**Destination**:
The side that a given player goes to. With two sides it is the other side. With three or more sides the reader picks it per player.
_Avoid_: Target, recipient, receiver

**Picker**:
A select control on the trade form: one per side for the team, and one per side for the players it gives.
_Avoid_: Dropdown, chooser, selector, list

**Swap card**:
The chapter of the result that shows what every side gives and gets.
_Avoid_: Trade summary, exchange, ledger, Ledger card

**Ledger card**:
The Finder trade card. It shows one offer in two columns, "You get" and "You give". Each player row shows the name, the position, the NFL team, and the rank. Under each column sits its trade value total. One gap line under the totals reads, for example, "You get 9% more trade value". It is not the ledger of the Managers index.
_Avoid_: Swap card, offer card

**Manager page**:
The page for one team of the league, for one season, with its grade, odds, moves, and performers.
_Avoid_: Team page, owner page, profile

**Managers index**:
The page that lists the twelve teams of a season and links to each manager page.
_Avoid_: Roster list, team list, directory

**Hero**:
The loud top surface of each page, with the grid texture and the brand glow. It stays dark in both themes. It holds its content in the seven hero slots. On a manager page it holds the avatar, the team name, the grade, and the record.
_Avoid_: Header, banner, masthead, title block

**Hero slot**:
One of the six named places of a hero, in a fixed order: eyebrow, title, meta, feature, stats, and action. Only the title is required. The feature holds the one part that is unique to a page.
_Avoid_: Region, section, area, child

**Hero scene**:
The art of the first hero of a page: points of light that drift in and settle into a small chart of the page's real data, such as the scores of the week. A reader taps or slides across it to read one light.
_Avoid_: Animation, visualization, chart, particles, constellation

**Bench points**:
The points a team left on its bench in a week: the best lineup's points minus the lineup it started.
_Avoid_: Lineup efficiency, optimal lineup gap, points lost

**Points line**:
The small chart on a manager page with the team's points per week against the league median, a dot per week.
_Avoid_: Sparkline, trend, graph

**Slot rank**:
Where a team's starters at one position rank in the league, with one word for depth.
The depth words are stacked, deep, fine, and thin. A spare counts only inside the league's starter count.
_Avoid_: Position grade, position strength, tier

**Moves**:
A team's adds, drops, bids, and trades, listed by week on its manager page.
_Avoid_: Transactions, activity, log

**Best adds**:
The adds that scored the most points for the team after the add, in any number of games.
_Avoid_: Waiver wins, steals. Top pickups is a different term: the waiver bucket of the pool.

**Top performers**:
The players that scored the most points for the team while they started for it, year to date.
_Avoid_: Studs, stars, leaders

**Season numbers**:
The four numbers under the points line: the season high, the season low, the streak, and the record against the median.
_Avoid_: Stats row, shelf, summary

**Ladder**:
The layout of the rankings page: a hero for the team at rank 1 and one card for each other team.
_Avoid_: Rankings table, leaderboard, list

**Stack**:
The layout of the analyzer page: one scroll with the teams row and one card for each team of the trade.
_Avoid_: Trade form layout, wizard, steps

**Open card**:
The one part that opens and closes a card with more detail: a head, then a panel with an overview line, chips, a text, and an optional link. GameCard, LadderCard, and the rows of the Index list use it. A closed panel stays in the page, so find-in-page finds its text.
_Avoid_: Accordion, expander, collapsible, drawer

**Grade dial**:
Three arcs, one for each part of the Roster grade, each lit by the rank of the team on that part. Each arc has one blade per team, and rank 1 lights every blade. Season So Far shows it large, and an open row of the Index list shows it small.
_Avoid_: Gauge, meter, health ring, radar

**Trend tile**:
A tile of the week page or the manager page with a small chart of its number from week 1 to the page week, as bars, a stepped area, or dots. A text gives the number and one short sentence of the trend.
_Avoid_: Sparkline, metric card, chart tile

**Ready halo**:
The glow around the grade button of the Stack. It brightens with each passed check of each side, and it is full only when the trade can grade.
_Avoid_: Progress glow, submit glow, pulse

**Index list**:
The ledger of the Managers index, not the Ledger card: one row per team in power rank order, with the place, the avatar, the team name, and the playoff odds. The chips All, In, Bubble, and Out filter the rows by race group. On a phone and a tablet a tap opens a row in place. On desktop the ledger sits beside a sticky stage, the hero of the page.
_Avoid_: Manager cards, roster table, team list

**Race group**:
The group of a team in the chips of the Index list: In, Bubble, or Out. In is clinched or odds of 75% or more. Bubble is odds of 25% to under 75%. Out is eliminated or odds under 25%, so the group Out is wider than the term Out of the pipeline.
_Avoid_: Tier, bracket, playoff status

**Topic**:
One thing the front door can answer, such as the recap, your roster, the playoff race, waiver targets, or trade ideas. Jev routes each question to a Topic.
_Avoid_: Intent, category, feature, skill

**Answer**:
What the front door shows for one question: a short form of the chapters of a Topic, a short Claude answer, or an honest miss. An Answer of a Topic links to its page.
_Avoid_: Card (a card is a plain surface), reply, response, result

**Suggestion**:
A Topic that the front door offers for Your team before the manager asks, such as "Week 9 in 3 lines".
_Avoid_: Recommendation, prompt, nudge, tip

**Thread**:
The list of the questions of a manager and their Answers on the front door, for one team in one fantasy week.
_Avoid_: Chat, conversation, feed, history

**Tour**:
The short set of Stops on the front door that shows a league mate what each part of it does and where the pages are. Each browser sees it once, and the menu can show it again.
_Avoid_: Tutorial, onboarding, walkthrough, guide, coach marks

**Stop**:
One spotlight of the Tour on one real control of the front door, with its header, its line of text, and its controls.
_Avoid_: Step (a step is a part of the trade flow), slide, tooltip, popover

**Route**:
Where the ask box sends one typed question: a Topic, a free answer, a Site answer, an honest miss, or a calm refusal. Jev answers 8 typed questions in one request, or 10 when the request holds the pages of the site, and a table in code picks the route from the answers with the cutoffs 0.7 and 0.3.
_Avoid_: Intent, classification, dispatch

**Site answer**:
The Answer to a question about the site itself, such as where a page is, what tools exist, or what one tool does. It links to each page it names, and code builds it from the Menu with no Claude text.
_Avoid_: Help, site map, nav answer, guide

**Tool**:
A page of a client where the manager puts something in and gets a result, such as the trade analyzer or the sim. A page to read, such as the week or the rankings, is not a Tool.
_Avoid_: App, feature, widget, utility

**Honest miss**:
The Answer to a question that this season's data cannot answer, such as injury news or a past season. It says what the site does not have and offers the 3 closest Topics. The API logs each one for 90 days (ADR 0031).
_Avoid_: Error, fallback, no result, "I don't know"

**Start or sit**:
The Topic that gives Your team its starters for this fantasy week, with each Swap and each Pivot explained. It reads live data.
_Avoid_: Lineup advice, sit/start, start em sit em

**Week lineup**:
The Lineup by this week's projection, scored with the league's own scoring, after the hard rules: slot eligibility, the bye, OUT, IR, or suspended, and the game lock. It is the base of the Start or sit Answer, before Jev judges.
_Avoid_: Optimal lineup, projected lineup, best lineup

**Swap**:
A bench player that Jev starts over the starter of the Week lineup in a slot he can fill.
_Avoid_: Upgrade, change, move

**Pivot**:
The bench player to start if a Questionable starter is ruled out.
_Avoid_: Backup, handcuff (a handcuff is the backup of the same NFL team), fallback

**Fact sheet**:
The facts of one player that Jev reads for a Swap: the projection and its stat line, the defense against his position, the expected margin, the pass or run tilt of his team, his share, and his status.
_Avoid_: Profile, scouting report, matchup data

**Text block**:
The block that holds the text of an Answer, with a small set of markdown marks. Code strips the marks before the Jev check.
_Avoid_: Prose block (that is a brief of the pipeline), body, markdown

### The code

**Part**:
A React component that takes data and returns markup, shared across pages: the chapter card, the team name, the player row, the points line. A part never reads a file, the env, or a route.
_Avoid_: Widget, shared component, common component, block

**Primitive**:
A ui-sdk wrapper under the parts, in `packages/design/site/ui/`: a button, a sheet, a popover, the tabs (ADR 0039). A primitive knows nothing of the league.
_Avoid_: Base component, atom, ui element

**Shell**:
The parts that frame every page: the top band, the pill bar, and the theme button.
_Avoid_: Layout, chrome, frame, nav

**Loader**:
The one build-time reader of a published file. It checks the shape and hands typed data to the app layer. Only the app layer calls a loader.
_Avoid_: Fetcher, reader, data module

**Stage line**:
One short line under the analyzer title during a grade wait. It never says that a step is done.
_Avoid_: Loading message, progress line, status line

**Mesh**:
The live grid art of the analyzer hero, which weighs the sides of the trade during a grade wait. It is not a hero scene, because it fills the whole hero and sits under text.
_Avoid_: Grid animation, background, hero scene

**Role token**:
A look token whose name says what it is for, such as the gutter or the wash of a chosen chip. A part uses a role token where one exists.
_Avoid_: Semantic token, alias, design variable

**Scale step**:
A look token that names one size on a fixed scale, such as the third spacing step. It has no role, and a role token may point at it.
_Avoid_: Primitive, base token, raw value

**Wrapper**:
The one file of the design package that owns one ui-sdk part, gives it the look, and is the only file that imports it.
_Avoid_: Adapter, shim, component wrapper, ui-sdk component

**Behavior**:
A unit of interaction logic with no look, such as a focus trap, roving focus, a drag, or a dismiss, that a part composes.
_Avoid_: Hook, mixin, headless component, primitive

## Pipeline language

The pipeline builds the weekly report page for the Cornerstone fantasy football league. It turns Sleeper and nflverse
data into facts, the facts into prose blocks, and the prose blocks into page data for the site.

### The fact sheet

**Fact**:
One sentence of true data with an ID, the numbers it holds, and the teams and players it names.
_Avoid_: stat, data point

**Fact sheet**:
Every fact of one week plus the prose blocks that cite them.

**Fact group**:
One module of the fact sheet that builds the facts of one subject, such as the standings or the awards, and feeds the prose blocks that cite them. A fact group is not a prose block.
_Avoid_: fact chapter, section, builder

**Prose block**:
One unit of prose on the page, with the fact IDs it may cite and the sentence range it must fit.
The pipeline code still names it `chapter`. A later ticket renames the code.
_Avoid_: chapter (that is the site card), section, blurb (a blurb is the written output, a prose block is the brief)

**Blurb**:
The sentences the writer wrote for one prose block, each with the fact IDs it cites.

**Reaction sentence**:
One sentence per blurb that reacts to the sentence before it and cites no fact ID. It has no digit,
no team or player name, and fewer than 8 words, and it counts in the sentence range.
The last-name match is case-sensitive, so "that hurts" passes when Jalen Hurts is in scope.
_Avoid_: aside, uncited sentence

**Banned word**:
A word on the "Banned words" line of the vocabulary file. The code check fails a sentence that
has one, after the names are removed.

**Banned phrase**:
A phrase on the "Banned phrases" line of the vocabulary file. The code check fails it the same way
as a banned word, matched as whole words.

**Writer**:
The Claude call that turns one prose block and its facts into a blurb.

**Verifier**:
The code check and the Claude check that reject a blurb with an uncited number or claim.
The code check does not match the last name of an out-of-scope player when that name is a word of
a scope team name. So a bare "London" passes when London Cooking is in scope.
The full name "Drake London" still fails.

**Jev check**:
One request to the TypeSafe Jev model about one blurb, with all its questions. It returns one Jev answer per question.
In the weekly build, it runs beside the Claude check and logs only.
_Avoid_: Jev verdict (a Test verdict is the Judge's, and the analyzer gives a Lean)

**Jev answer**:
The typed result of one question of a Jev check, such as the probability that a sentence follows from its facts.

**Cascade**:
The facts check in two steps: the Jev check runs first, and the Claude check runs only when a Jev answer is not sure.
A failed Jev call never counts as a pass.

**Game time**:
The NFL games of the week that kick off together, by the Eastern kickoff: Thursday, the early Sunday
games, the late Sunday games, Sunday night, and Monday. Every day but Sunday is one game time.
_Avoid_: slot (that is a lineup slot), window, time slot

**Lead by game time**:
The margin of one matchup after each game time in which one of its starters played, and the count of
lead changes. The `M<n>.lead` fact gives it.

**Turn**:
A matchup whose leader before its last game time lost the game. The `M<n>.turn` fact names the
starters of that last game time and their points.
_Avoid_: comeback, collapse

**Injury play**:
The first play of the week where the nflverse play by play says a carrier was hurt. The
`M<n>.hurt.<pid>` fact gives its quarter and its clock for a starter.

### The season

**Remaining schedule**:
The pairs of every regular-season week after next week, weeks N+2 to 14, saved with the week's raw
data as `schedule.json`. Next week's pairs stay in the next-week fetch. The odds engine reads both.
_Avoid_: schedule (alone; that is the schedule played component), fixtures

**Playoff odds**:
The share of the engine's runs in which a team ends in a playoff spot, as a whole percent from 1 to 99.
A clinched team shows 100 and a team that is out shows 0. Each run plays every remaining week with
the head-to-head game and the median game. The `ODDS.` fact also gives the bye odds and the most likely seed. Use "odds" in code and
"Playoff %" on the page. The fact says "about" before the number.
_Avoid_: playoff chances, chance, probability, projection (that is a player's projected points)

**Must Watch**:
One of the two top next-week games. The games rank first by the sum, over both teams, of the change in playoff
odds that a win or a loss makes. The storyline score breaks a tie. With no odds, the storyline score alone ranks
the games. The page marks a Must Watch game and gives its reason.
_Avoid_: game of the week (that is this week's matchup of the week), featured game

**Storyline**:
One data-backed reason a next-week game matters, from a fixed set: streak on the line, projected shootout,
rematch, revenge, near the cut, top of the table. Each has a weight. A game's storyline score is the sum.
_Avoid_: angle, narrative, hook

**Key starter**:
A player a team started in at least 3 of its last 4 completed weeks, at QB, RB, WR, or TE. With fewer than 4
played weeks, 2 of 3, then 2 of 2. The rule reads real starts, not the best lineup. A kicker or a defense is never one. The
injury toll reads the last 4 weeks that the player could play: it skips his injured weeks and his byes.
_Avoid_: star (that is a chart rank), stud, core player, regular

**Bye line**:
The line under a team in a next-week game card that names every rostered player of that team on bye next
week, key starters first and marked. A team with nobody on bye has no bye line. The prose about the byes is
part of the Next Week blurb, not of the line.
_Avoid_: bye note, bye alert, bye hole (that is a trade term)

**Thin data**:
A build with no NFL schedule, or with fewer than 2 completed weeks of history. The bye lists are empty, and the
build makes no bye fact, not even a "nobody on bye" fact.
_Avoid_: missing data, sparse data, partial data

**Bye cover**:
The bench player with the highest lineup value who can fill the slot a key starter on bye leaves open. A slot
with no such bench player has no cover.
_Avoid_: backup, replacement, fill-in

**Streak on the line**:
A storyline: a team enters next week on 3 or more head-to-head wins or losses in a row. The median game
does not count. The storyline names the length and the kind.

**Projected shootout**:
A storyline: both teams' best projected lineups for next week rank in the top four of the league. Not the
NFL shootout, which is a real game with a high total.
_Avoid_: shootout (alone, for the storyline), high-scoring game, track meet

**Rematch**:
A storyline: the two teams met earlier this season. The storyline names the week and the result. The
loser of that game also gets the revenge storyline.

**Swing**:
The playoff odds of both sides of one Must Watch game of next week: each side's odds after a win and
after a loss. The `SW.` fact gives it as "A win puts X at 71%, a loss at 38%."
An open side with a gap under `SWING_FLAT` reads "X stays near 60% either way." A side that is in or out
reads "X is in either way." or "X is out either way."
_Avoid_: swing player (that is a player who outscored the margin), leverage

**Impact fact**:
The `M<n>.impact` fact. It gives what this week did to each team of one matchup: the standings place
before and after, the cut, the playoff odds before and after, the median result, the streak, and a
clinch or an out. It lists only the parts that apply this week. The odds change is for the whole
week, not for the one game, so the text says "this week".
_Avoid_: stakes (that is before the game), swing (that is the Must Watch line), movement (that is the power rank)

**Standings place**:
The place of a team in the standings, from 1 to 12. It is not the power rank. A fact writes "rose
from 5th to 3rd in the standings", never "moved".
_Avoid_: rank (alone), move, movement

**Clinched**:
A team that is sure of a playoff spot by a plain check on wins. No team outside the playoff spots can
reach its wins, even with 2 wins in every week left. Use "in" in code and "In" on the page.
_Avoid_: locked, safe

**Out**:
A team that cannot reach the wins of the last playoff spot with 2 wins every week left. Use "out" in
code and "Out" on the page.
For a player, the page writes "listed Out" or names the injury.
_Avoid_: eliminated, dead

**Winners bracket**:
The playoff bracket of the teams in the playoff spots, from the week after the last regular week. The higher score
goes on. A tie goes to the higher seed. The top seeds have a bye in round 1. The build takes each game of a playoff
week from the brackets and never from the Sleeper pairs of that week, because Sleeper corrects them late. With new
pairs after round 1, the top seed left meets the lowest seed left.
_Avoid_: playoffs (alone, for the bracket), championship bracket

**Toilet bowl**:
The losers bracket of the teams outside the playoff spots. The lower score goes on, toward last place, and Sleeper
marks that team as the winner. A tie waits for the result of Sleeper. With new pairs after round 1, the lowest seed
meets the best seed left. The code names it the losers bracket.
_Avoid_: consolation bracket (that is a bracket where the higher score goes on), loser's bracket, win (for the team
that goes on)

**Place game**:
A bracket game that decides a final place, such as the game for 3rd place. The final of the winners bracket decides
1st place, and the final of the toilet bowl decides last place.
_Avoid_: consolation game, final (alone)

**Final places**:
The place of each team from 1 to 12 after the last week of the season, from the place games of both brackets. A
result that Sleeper set wins over the scores, and the build logs the difference. Records, ranks, and the season
files stop at the last regular week, so no playoff game changes a record.
_Avoid_: final standings (the standings stop at the last regular week), final rank

### The page

**Position leader**:
One of the three started players with the most points at one position this week, league wide.
_Avoid_: top scorer (that is the award and the per-team matchup fact)

**Headshot**:
The portrait of a player from the Sleeper image CDN, or the NFL team logo for a DEF. Fetched at
build time; a missing one shows the default silhouette.
_Avoid_: photo, avatar (that is the team image)

### Power rankings

**Power rank**:
The place from 1 to 12 by power score, for one week.

**Power score**:
The weighted mean of the four components, with the weights in `POWER_WEIGHTS`.

**Component**:
One of the four ranked inputs of the power score: standing, form, schedule played, scoring. Each has a rank of 1 to 12.
It is not a React component. The site names those a part or a primitive.
_Avoid_: schedule strength (for schedule played). Schedule played is distinct from the next
opponent win rate, which covers next week only.

**Form**:
The component for how a team plays now. It reads the last 3 weeks: the head-to-head game at double the
weight of the median game, and the all-play record.
_Avoid_: momentum, results (alone)

**All-play record**:
Wins and losses as if a team played every other team that week.

**Form streak**:
Wins or losses in a row over the last 3 weeks, newest game back, with the median game counted. A
head-to-head game counts 2 and a median game counts 1. The median game is the newer game of its week.
A tie ends it. It feeds the form component only.
_Avoid_: streak (alone). The streak fact on the page is head to head only.

**Quality win**:
A head-to-head win against a team in the top 4 of the standings of that week.

**Movement**:
Last week's power rank minus this week's. Positive is up.

**Rank why**:
The `PR.{rid}.why` fact. For a team that moved, it names this week's game and the component whose
rank changed most. For a team that held, it names its best and its worst component. The writer cites
it for every team that moved `WHY_MOVE_AT` or more places either way.

**Odds why**:
The `ODDS.{rid}.why` fact. It gives the projected pace, the season pace, and the rank of the
remaining schedule, the inputs behind the playoff odds. The writer cites it for a team under .500
with odds at or above `WHY_ODDS_AT` percent, and for a team over .500 with odds under it.

**Required fact**:
A fact id a prose block must cite, listed on the prose block and named in the writer prompt. The rankings
prose block requires the rank why of every mover and the odds why of a team whose odds and record disagree.
The code check fails a blurb that leaves one uncited by that team's sentences.
_Avoid_: mandatory fact, forced citation

**Projected pace**:
The mean of a team's projected best-lineup totals over the weeks left, rounded to a whole point.
_Avoid_: projection (alone).

**Season pace**:
The mean of a team's scores over the weeks played, rounded to a whole point. The rank of the
remaining schedule reads the season pace of the opponents left.

**Roster tag**:
The roster ID on a sentence of the rankings prose block. It names the team the sentence is about, so
the season file puts the sentence in that team's row. Other prose blocks leave it empty.

**Opener**:
The first sentence of a team in the rankings prose block. The code check compares its first 3 words,
with case and edge punctuation ignored.

**The cut**:
The last playoff spot. A standing fact for a team with the wins of that spot ends in one fixed
phrase: "in the last playoff spot" for the team in it, "level with the last playoff spot" for a
tied team above it, and "1 spot outside the playoff spots" or "2 spots outside the playoff
spots", and so on, for a tied team below it.

### Trades

**Trade**:
A Sleeper transaction that moves players or picks between two or more rosters.
_Avoid_: deal, swap (a swap the analyzer grades before it happens is a proposed trade)

**Trade window**:
The span of time whose trades belong to one week's page: from the Tuesday cutoff that opens the
week to the Tuesday cutoff that opens the next. Build time plays no part.

**Tuesday cutoff**:
08:00 Eastern on the Tuesday after a week's games. It opens the next week's trade window, so a
Tuesday or Wednesday trade belongs to the week whose games come next.

**Late trade**:
A trade made after the lineups locked, so the lineup shows the roster from before it.

**Trade card**:
The page element for one trade: one column per side with the team and the players it got, a FOR tag
between two sides.

### The analyzer

**Advisor**:
The part of the analyzer and the finder that reads the trade fact sheet and the playbook and advises the asker on a proposed trade, as a manager of the league does. It gives the lean, the case, and the fairness.
_Avoid_: Judge (that is the Workflow subagent), grader, analyst, engine

**Playbook**:
The trade tips of one client, in its voice folder, that the Advisor reads, such as "RBs are worth more this
season in half PPR". A tip states a rule, not a list of names.
_Avoid_: rubric, rules, criteria

**Proposed trade**:
A proposed swap of players between two to four teams that the analyzer grades before it happens: the sides,
the players each gives, the destination of each given player, and which side asked.
_Avoid_: Trade (alone; that is the Sleeper transaction), deal, proposal, swap

**Grade**:
The whole read of the Advisor on one proposed trade: the lean, the case, and the fairness. A grade holds
no letter. "Grade the Trade" asks for one. The weekly page shows no grade.
_Avoid_: score, rating, letter

**Grade limit**:
The cap on analyze calls that reach Claude, per client address: 5 per minute and 20 per day.
A finder call counts one grade too. A cached repeat does not count.
_Avoid_: quota, rate limit (alone)

**Measure**:
One named computation that turns raw data into a fact of the trade fact sheet: roster fit, standing, trend and
usage, injury, upside, superstar, handcuff, schedule, or expected gap. It moves nothing. The Advisor weighs its fact.
_Avoid_: adjuster, factor, criterion, rule

**Lineup**:
The best set of starters of one roster: which starting slot takes which player, who is out, and who covers a bye. It is a term of the league package, so every package reads the same lineup.
_Avoid_: Starters (alone), depth, best ball

**Lineup value**:
The points per game a player counts for in a side's best lineup, or his projection ahead when he is due back.
Inside the grade, the points per game are his season points per game, over the games he played. The weekly
report reads his points per game over the last 4 weeks. A player out for the season counts for 0.
_Avoid_: value (alone), worth

**Due back**:
A player the returns file lists with a return week after the last completed week, so he is out now and returns later.
_Avoid_: injured (alone), on the mend

**Lean**:
The advice of the Advisor for the asker on one proposed trade: Send it, Lean yes, Gut call, Lean no, or Pass.
A gut call is a real answer for a close trade, not a failure. The page leads with the lean. Use "lean" in code
and on the page.
_Avoid_: verdict (that is the Workflow test verdict), decision, answer, recommendation

**Case**:
The advice under the lean, in the voice of the league: the risk, the upside, and the condition it rests on,
such as "if you believe Henry bounces back, this is worth it". It backs its claims with facts but does not list stats.
_Avoid_: reason, verdict reason, summary

**Fairness**:
Whether a proposed trade is fair to every side, with one reason per side. The Advisor sets it, and it has
two states: fair and lopsided. A lopsided trade names the side that gives more.
_Avoid_: balance, even trade

**Finder**:
The search for trades the asker could send. It looks at every partner, or at one partner the asker picks. The partner
filter runs with each partner and stops none. Code builds every one-for-one, two-for-one, and one-for-two trade that
passes the Value screen, and Jev makes the shortlist. The Advisor then picks up to three trades from the shortlist that
are good for both, and writes why each one works. The trades share no player. A handcuff, a player out with no return
week, and an unlisted player are never in a trade. The chart lists no kicker and no defense, so they are always unlisted.
_Avoid_: suggested trades, counters (a counter changes one trade for one side)

**Trade block**:
The players of the asker's own roster that the asker wants to move, at most 3. Each trade of the Finder sends at least
one of them. The block is empty until the manager adds a player, and an empty block sets no rule.
_Avoid_: anchor (on the page), shop list, picks

**Partner filter**:
The first step of the finder: the Spares tree on both sides of each pair, once per partner. It runs with every
partner or with one picked partner, and with an anchor or a Trade block too. It stops no partner. Its answers become
reasons on the pick sheet.
_Avoid_: prefilter, screen

**Target**:
A retired word of the finder. The finder has no targets step, because the Value screen is the one source of
offers. Say Value offer.
_Avoid_: candidate, pick

**Offer**:
A trade that the finder builds before Jev makes the shortlist. It comes from the Value screen only. Each side gives one to three players. In code it is a `ProposedTrade`, and it has an `offer_id`.
_Avoid_: proposal, option

**Shape**:
How many players each side of a trade gives, such as 1-for-1, 2-for-1, 3-for-1, or 3-for-2. A shape counts in both directions.
_Avoid_: format, trade type, size

**Value screen**:
The one cut of the finder by math. It keeps a trade only when the sums of the trade chart values of the two sides sit close together, before Jev reads it. The side that gets more players must get the larger sum.
_Avoid_: value filter, band, fair filter

**Value offer**:
An Offer that the Value screen gives. Each Offer is a Value offer.
_Avoid_: value pair, value trade, math offer

**Fair cache**:
The fair answers of the Value offers in the memory of the API process. The key is the client, the season, the chart
week, and the player ids of each side in the side order. One answer serves a press of either team (decision 19).
_Avoid_: prefetch store, fair store

**Fair warm-up**:
The worker of the API that fills the Fair cache for every team pair before a press. It asks only the keys that the
cache does not hold, and it waits while a press is live.
_Avoid_: prewarm, prefetch

**Shortlist**:
The trades of the finder that pass the Jev questions, for the Advisor to read. It holds 10 offers. The best offer of
each shape direction comes first, then the best of each partner, then the best of each player that the asker gives.
The rest follow by the fair mean.
_Avoid_: candidates, top trades

**Jev tree**:
A decision in code whose inputs are tiny Jev questions. Jev gives each judgment, and code combines the answers into
the result. Jev never makes the decision itself. Each tree has a backtest.
_Avoid_: classifier, Jev decision

**Spares tree**:
The Jev tree that says if a team can spare a player at a weak starting slot of another team. Code lists the players
at those positions who have a backup above the line who can play now. A player who is Out is never cover. Jev asks of each one if he would start over the weak starter,
with the chart values as facts. It gives reasons, not a gate: a "yes" for a player that the asker gets becomes a
pick sheet fact of each offer that brings him, and it drops no offer.
_Avoid_: spares question, spares gate

**Backtest**:
The run of a Jev tree on every Backtest mark, to count the right answers. A change to a tree merges only if no mark
that it got right breaks and the count does not drop.
_Avoid_: eval, regression run

**Backtest mark**:
One answer of a Jev tree that Brian marked wrong, with the right answer. It comes from his pass over a run of the
tree, or from a bad Finder trade traced to the Jev answer that let it through.
_Avoid_: case (that is the Case of the Advisor), label, test case

**Finder document**:
The answer of the find route that the site renders: the season, the two teams, the as-of stamps, and up to
three trades. Each trade holds its offer id, its two sides, and the read of the Advisor: the Lean, the Case, and the
Bullets, in the same shape as the analyzer. A trade opens in the analyzer with that read, so no second grade runs. The
Finder shows no trade with the Lean "Lean no" or "Pass". When the Advisor fails twice, each trade of the shortlist has
no Lean, no Case, and no Bullet, its fact lines hold plain facts, and the document flags the fallback. An empty list carries a plain line that says why no trade works.
_Avoid_: finder result, suggestions

**Inner word**:
A word of the code that a manager does not use: "trade value", "highest-value", "best lineup", "the line",
"hole", "return bet", "one step", "no step", "takes RB", "takes WR", "takes TE", "takes QB", and "sits on the
bench". No bullet and no case holds one. The Ledger card is the one place that shows "trade value". "The better player" replaces "the highest-value player". "Star",
"opportunity", and "win-now move" are words a manager uses, so they are not inner words.
_Avoid_: banned word (alone)

**Bullets**:
The 3 to 5 sentences that the Advisor writes for one side, one claim each, each with a mark. Each claim rests on
a fact of the trade fact sheet. A finder trade gets 2 to 4 bullets. The fallback has none.
_Avoid_: analysis paragraph, factor, row

**Mark**:
For, against, or even, for one bullet. Use `mark` in code and on the page.
_Avoid_: lean (that is the advice of the Advisor), factor lean, sign

**Side shape**:
The exact two sides, in roster order, each once, that an analysis response must hold.

**Before the trade**:
Weeks 1 to N-1, for a proposed trade in week N. The standings, the chart week, the due-back rule, and the
injury report end there. Player stats end at the known games.

**Known games**:
Weeks 1 to N-1, plus every week N game that has a stat line on Sleeper, final or in progress. Every player
stat a grade reads ends there: points, snap share, target share, red zone touches, and the WOPR window.
_Avoid_: partial week, live stats, current week

**In progress**:
A week N game past its kickoff by less than 4 hours 30 minutes. The as-of stamp counts them, and every
bullet that reads one says so.
_Avoid_: live game, ongoing

**Pending**:
A known game whose stat line lacks a count the grade wants, such as snaps on a Sunday night. The grade
skips that count for that game and never reads it as zero. The as-of stamp names what is pending.
_Avoid_: missing, late

**Trade value**:
A player's worth on the half-PPR redraft trade value chart for the week of the trade. It is a fact the
Advisor weighs. The words show on a page in one place: the two totals and the gap line of the Ledger card.
_Avoid_: value (alone), chart value, price

**Chart week**:
The chart whose date falls in a week's trade window. A trade in week N uses the week N chart.

**Unlisted**:
A traded player with no row on the chart week's chart. He gets no trade value, so the Advisor weighs his side on the
other facts alone.

**Consolidation**:
A trade where one side gets more players than the other, such as two for one.

**Handcuff**:
The backup to a roster's own starting running back. Insurance, never a player with no stats. A backup who
takes 25% or more of his team's carries over his last 3 played games is not a handcuff. He scores points of
his own, so every measure and the finder read him as any running back. A handcuff blocks a lineup loss
in roster fit, never a hole. This gate reads his carries over
those 3 games from the Sleeper stat lines, not the one-game carry share from the play by play. With fewer
than 2 played games, or with no carry data, the depth chart alone decides.

**Position order**:
The tie rule the measures use at equal rank and points: RB over WR, WR over TE, TE over QB, QB over
K, K over DEF.

**Position rank**:
A player's place at his position among every player with a stat line in the known games, rostered or
not, by lineup value. RB24 is the 24th running back in the league, not on the 12 rosters. A player with
no game in the window ranks last. Inside the grade, the window is the season, so the rank sorts by season points
per game. The weekly report keeps the window of the last 4 weeks.
_Avoid_: positional rank, tier (alone), ranking

**Season rank**:
A player's place at his position by his total points this season, as Sleeper sorts it. It is the rank that the
text of a grade shows, such as WR60.
_Avoid_: overall rank, position rank (that is the measure inside the grade)

**Recent rank**:
A player's place at his position by points per game over the games he played in the last 4 weeks, with no due-back
step. A grade shows it only beside the Season rank, with its label, when the two differ by `RECENT_RANK_GAP` spots or
more.
_Avoid_: form rank, hot rank, rank (alone)

**Week line**:
The line of a grade that says, for one side and one week, how the trade changes the players who play that week at
each position the trade touches. It names byes, players listed Out or IR, players who step up, and the opponent of
each player the side gets with its rank at his position. The code writes it for the trade week and the next week. It
is a fact the Advisor weighs.
_Avoid_: weekly impact, matchup line, lineup fit

**Steps up**:
A player steps up for a week when the player directly ahead of him on his NFL team's depth chart, at his
position, is out for that week by the out rules of the Week line. The player ahead can be on no roster. A player who
is out himself, or whose team has a bye, does not step up. The Week line names no step-up when the newest depth chart
is more than `STEP_UP_CHART_HOURS` older than the grade, or when the grade has no time.
_Avoid_: promoted, next man up, starts (alone)

**The line**:
The last position rank a starter can hold: 36 at RB and WR, 24 at QB and TE. A flex slot reads the
line of the player's own position. K and DEF have no line.
_Avoid_: replacement level, floor, cutoff

**Hole**:
A starting slot that, after a trade, holds a player below the line or holds no player. A starter due back
inside the return window with no bench player above the line to cover him is a hole. A starter due back
after the return window is a hole. A starter out with no return week on file is a hole. A bye is never a hole.
A player a side gets who starts after the trade and has his bye in the trade week is a fact of the sheet,
and the Advisor weighs it with the race group of the side. A hole that exists before the trade too is not new.
_Avoid_: gap, weakness, need, bye hole

**Return window**:
The trade week and the next two weeks. A starter due back inside it needs a bench player to cover him.
_Avoid_: bye window

**Depth**:
The count of a side's players at one position, starters and bench, above the line. It reads QB, RB,
WR, and TE, before and after a trade.
The depth word of a manager page counts a spare only inside the league's starter count at the position:
"stacked" with two spares, "deep" with one, "fine" with none, and "thin" with a hole.
_Avoid_: bench strength, room

**Strength**:
How many of a side's RB1, RB2, WR1, and WR2 starters hold a position rank of 24 or better. A starter
outside the top 24 but above the line is weak, not a hole.
_Avoid_: quality, power, tier (alone)

### Start or sit

**Pair**:
Two players on one roster that fit one lineup slot, which the manager asks the analyzer to compare for the
game week. QB with QB, K with K, DEF with DEF, and any mix of RB, WR, and TE.
_Avoid_: matchup (that is a player against a defense), duo

**Game week**:
The first week of the season with no scores. A start or sit decision is always for the game week.
_Avoid_: next week, upcoming week, current week

**Before the game**:
Weeks 1 to N-1, for a decision in game week N. Every fact on the start or sit fact sheet ends there.

**Either**:
The start or sit answer when the two players are too close to split: play either one. The other two answers
name the player to start.
_Avoid_: toss-up, close call, coin flip

**Source**:
The plain name of the dataset a fact came from, its week span, and a URL. Code writes every source. The page
shows one under each bullet.
_Avoid_: citation, reference

### Player data from nflverse

**Pass target**:
A pass play with a receiver, two-point tries left out. The nflverse rule, which our count follows.
_Avoid_: look, pass attempt to, target (alone; "Target" is a player of the finder)

**Target share**:
A player's share of his team's pass targets in one game, from the nflverse weekly player file. Our own count is the fallback for a week the file lacks. The trade measures read the Sleeper share, which holds the same counts.
_Avoid_: target rate, target percent

**Air yards share**:
A player's share of his team's air yards in one game, from the nflverse weekly player file. It can be negative on a pass behind the line.
_Avoid_: aDOT share, depth share

**Carry share**:
A player's share of his team's carries in one game, in percent, from our own count of the play by play.
_Avoid_: rush share, touch share

**WOPR**:
Weighted opportunity rating: 1.5 times target share plus 0.7 times air yards share, per game, from the nflverse weekly player file. It is not a share, so it can pass 100 or go negative.
_Avoid_: opportunity share, volume score

**Expected points**:
What a player's volume should have scored in one game, from ffopportunity, rescaled to the league's half-PPR scoring.
_Avoid_: xFP, projected points (that is the Sleeper projection, before the game)

**Expected gap**:
A player's points in this league minus his expected points, per game. Positive is over expected, negative is under.
_Avoid_: luck, regression, variance

**Expected window**:
The last 3 games a player played, the span the expected gap averages over for the trade measures. A player with fewer than 2 games in it has no gap.
_Avoid_: recent games, sample

**Pass rate over expected**:
How much more or less a team passes than the nflverse model expects, given down, distance, and score, per game.
_Avoid_: PROE, pass lean, neutral pass rate (that is the waiver board's older measure)

**Shootout**:
A next-week NFL game where both teams have a positive pass rate over expected over the last 3 games each played. A team with fewer games uses all of them.
_Avoid_: high-scoring game, fun matchup

**Unlucky award**:
The weekly award to the started player with the largest expected gap under zero, at least 5 points under. No award when no starter clears the floor.
_Avoid_: regression candidate

**Lucky award**:
The weekly award to the started player with the largest expected gap over zero, at least 5 points over. No award when no starter clears the floor.
_Avoid_: fluke, outlier

### The waiver page

**Waiver pool**:
Every player with a team, active, at QB, RB, WR, TE, K, or DEF, who is on no roster in this league.
Sleeper gives a defense no status, so an active defense counts on its active flag.
Sleeper gives an IR player the status Inactive. An active player with that status and an out injury status
joins the pool for stashes only. Every other bucket skips a player who is out.
Use "pool" in code and "free agents" on the page.
_Avoid_: free agent list, waiver wire (alone; that is the page)

**Bucket**:
One ranked list of the waiver board, such as the top pickups. It holds at most `BUCKET_SIZE` players and
at most `PER_POSITION` of one position. A player can sit in more than one bucket.
_Avoid_: tier, group, tab (a tab is the page control that shows one bucket)

**Top pickups**:
The bucket of the pool players with the best board score, at QB, RB, WR, or TE only. K and DEF stay
in the pool but never land in it. A top pickup needs a rest of season projection above 0. The code names it
`best_adds`, and the waiver page tab says "Best".
_Avoid_: best adds (that is the look-back of a manager page), top adds

**Trending**:
The bucket of the pool players at QB, RB, WR, or TE with the most Sleeper adds in the last day. A trending
player needs a rest of season projection above 0.
_Avoid_: hot, buzz, most added

**Drop candidate**:
A rostered player at QB, RB, WR, or TE whose snap share fell `DROP_WEEKS` weeks in a row, and whose
rest of season projection is below the best pool player at his position. The drops bucket holds the
top `BUCKET_SIZE` drop candidates by the margin, with no cap per position. Each drop candidate names
the roster that holds him and the pool player who beats him. A drop candidate carries no price.
_Avoid_: cut, drop (alone; that is a transaction), sell

**Margin**:
The per-week rest of season projection difference between a drop candidate and the pool player who
beats him: the difference over weeks N+1 to 17, divided by the count of those weeks, to one decimal.
_Avoid_: gap (that is the swing's difference between a win and a loss), edge

**Sneaky add**:
A healthy pool player at QB, RB, WR, or TE whose usage trend score is in the top quarter and whose
projection score is in the bottom half, or for whom every player above him on the depth chart is out. An
out backup under a healthy starter opens no role. A sneaky add needs a rest of season projection above 0. The
bucket ranks by usage trend, with the shared cap. A player in the top pickups is not a sneaky add. The reason code
is `usage_rise` or `behind_injury`.
_Avoid_: sleeper, deep add. Sleeper is the league app.

**Stash**:
A pool player at QB, RB, WR, or TE who is out with a return week inside the season and a rest of season
projection in the top half of his position. The returns file gives the return week first, the injury report
second. A handcuff counts too: an RB one slot below a healthy starter whose rest of season projection is in
the top half of every RB, rostered or not. A stash needs a rest of season projection above 0. The bucket
ranks by rest of season projection, with the shared cap. The reason code is `return` or `handcuff`.
_Avoid_: IR stash (alone), hold

**Story fact**:
The injury fact of a bucket entry behind an injured player: "{starter} is {status}, and {name} is next on the
depth chart." It comes from the injury status and the depth chart, names the starter in its players, and may be
empty.
_Avoid_: injury note, news fact

**Budget table**:
One row per roster with its FAAB budget left and its waiver order. The budget left is the league
budget minus the budget the roster used.
_Avoid_: FAAB table, bank

**Board score**:
The weighted sum of a pool player's three scores, each from 0 to 1: usage trend, environment, and
projection, with the weights of `BOARD_WEIGHTS`. The projection score is the rest of season
projection, weeks N+1 to 17, ranked inside the position. A score with no input counts 0.
_Avoid_: rank (that is the place in a bucket), value, power score

**Usage trend**:
The rise in a player's snap share plus his pass targets or carries share over the last `USAGE_WEEKS` weeks, ranked inside the position.
_Avoid_: momentum, buzz

**Environment**:
The team's rank in plays per game, plus neutral pass rate for a QB, WR, or TE, or rush success for an RB.
_Avoid_: situation, offense grade

**Snap share**:
The percent of the team's offensive snaps a player played in one week, from the nflverse snap counts.
_Avoid_: playing time, usage (alone)

**Neutral pass rate**:
The percent of passes on a team's neutral plays: first or second down, score within 7, first three quarters, not the half's last two minutes.
_Avoid_: pass rate over expected, PROE

**Rush success**:
The percent of a team's designed runs that nflverse marks as a success.
_Avoid_: rush efficiency, YPC

**Bid to win**:
The price of a pool player: the smallest whole dollar above the highest bid the model expects from any
bidder. A bidder's expected bid is his budget left times `NEED_SHARE` times the player's board score.
The need share is 0.35 when the bidder has fewer healthy starters at the position than the lineup's
dedicated slots need. It is 0.12 otherwise. The most recent winning claim at the position in the last
`FLOOR_WEEKS` weeks raises the floor to that bid plus one. The price never exceeds the highest budget
left in the league. Every bucket but drops carries it, as a fact with its inputs in the numbers.
_Avoid_: value, cost, FAAB value

**Last like him**:
The most recent winning waiver claim at a pool player's position this season, with the player, the
team, the week, and the bid. Empty when no claim at the position won. The match is on position alone,
because a past claim has no bucket tier.
_Avoid_: comp, last comparable

**Research claim**:
One sentence from a web source about a ranked pool player, with its URL, the source name, the date, and
a stance: it backs the engine's facts, disputes them, or is plain news. The search reads only the last
7 days, Yahoo Fantasy first. A claim with no URL is dropped. Each player keeps at most
`CLAIMS_PER_PLAYER`, and at most `RESEARCH_PLAYERS` players get a search. The claims save as the fact
family `WV.research.{player_id}.{n}`. The fact ID is the citation. The URL is text the page shows. When the search fails for every
player, the board sets `experts_missing`. Use "experts" on the page.
_Avoid_: expert take (alone), quote, rumor

**Upside**:
The measure that finds a player a side gets who is a star return bet or who has an opportunity. Its fact says so, and the Advisor weighs it.
_Avoid_: potential, ceiling, buy low

**Star**:
A player with a chart value in the top of his position on the league's chart, such as the top 6 QB. `star_rank_by_position`
in the client sets the count per position. A position not in it has no stars.
_Avoid_: stud, elite, top guy

**Superstar**:
A player in the top 8 trade values of the week, over all positions. `SUPERSTAR_RANK` sets the count. Not every
star is a superstar. A superstar is not always a star: the Star rank of a position can be below 8, such as the top 6
QB. A week with no chart reads the newest saved chart of the two weeks before, and the reason then says "last week".
_Avoid_: stud, elite

**Star return bet**:
A star who is out now and is not out for the season. His return week may be missing. The injury measure states his return, and the Advisor weighs it.
_Avoid_: injured star, stash

**Out for the season**:
A player the returns file marks with `season` in place of a return week. He counts zero chart value for the side that gets him.
_Avoid_: season-ending, done for the year, IR (alone)

**Opportunity**:
A player whose same-position teammate is out for the season or out with no near return, and whose snap share, target share, air yards share, or WOPR points up.
_Avoid_: breakout, vacated targets, opened role

**Best lineup**:
The starters a roster could have started for the most points, by the league's slots.
The best lineup of a week reads the real points.
The best lineups of the grade read the projections ahead and the points per game.
_Avoid_: Optimal lineup, perfect lineup, max lineup

**Move**:
One change to a roster in a week: an add from the waiver pool with its bid, or a trade.
_Avoid_: Transaction, pickup, acquisition

**Add**:
A move that brings a player onto a roster from the waiver pool, by a Sleeper waiver or free agent transaction. A trade is a move but not an add.
_Avoid_: Claim, pickup, signing

**Drop**:
A player taken off a roster and put in the waiver pool, in a week.
_Avoid_: Cut, release, waive

**Roster grade**:
The letter, A to D, that says how good a roster is now, from a 0 to 100 score of three parts.
The parts are the projection ahead, the season production, and the depth and holes.
The slot ranks read the current roster by the projections ahead, never by recent points or injury status.
The file carries the rank of the roster on each part, from 1 to 12, and never the score.
The read is the grade in words from the slot ranks: strong in the top quarter, soft in the bottom quarter, deep with a spare, thin at a hole.
A stacked position reads "Deep" in the grade read.
_Avoid_: Score, rating, power score

### The platform

**Provider**:
The service the league's data comes from. Sleeper is the one provider today. The provider's field names stop at its adapter; the rest of the pipeline sees only the models.
_Avoid_: Source, platform, backend, API

**Bundle**:
The raw data, the history, and the facts of one week, loaded together before the writer runs. The code that builds a prose block reads the bundle and the client, and nothing else.
_Avoid_: Context, week data, state

**Published file**:
One JSON file the render step writes under the build folder `clients/<slug>/build/` and publish copies into `clients/<slug>/published/`: a week page, a waiver board, the rankings, the managers file. The pipeline owns its shape, and the site reads it with one loader.
_Avoid_: Snapshot, data file, output, artifact, feed, export

### The midseason report

**Midseason report**:
The one page per season that recaps the season to date for one client: arcs, steals and busts, waiver pickups, trades, schedule luck, and the sim of the weeks left. Brian runs its build by hand for one week, and it does not rebuild each week. The route is `/<season>/midseason/`. The old URL `/midseason/<season>/` answers 301 to it.
_Avoid_: Season recap, halftime report, mid-year review

**Arc**:
The shape of one team's season to date, found from the data, from a fixed set such as a turnaround or a collapse. An arc is about a team's season. A Storyline is about one next-week game.
_Avoid_: Storyline (that is the reason a next-week game matters), narrative, story

**Draft value**:
A player's points to date against his draft cost in his league's own draft: dollars in an auction, pick number in a snake. It names a steal or a bust.
_Avoid_: Value (alone), ADP, Trade value (that is the chart worth of a player)

**All-play wins**:
The sum of a team's weekly all-play win rates, a tie counted as half. It is the number of head-to-head wins that the team's scores earned with an average schedule. The report page labels it "Wins if you played everyone", because readers do not know the term.
_Avoid_: Expected wins (Expected points is a player term), projected wins

**Schedule luck**:
A team's head-to-head wins minus its All-play wins, for weeks 1 to the report week. The median game stays out. Positive is lucky. It is a team measure, not the Lucky award or the Unlucky award of a player.
_Avoid_: Luck (alone), overachiever (a prose word only), expected gap (that is a player term)

**Schedule swap**:
A team's record with another team's schedule and its own scores. In the week that the other team played it, the team plays the other team. A median game keeps its own result, so the real schedule gives the real record.
_Avoid_: Schedule strength, what-if record

**Roast setting**:
The voice of a client's report prose: `off`, `warm`, `hot`, or `savage`. It sets the voice of the whole paragraph, not one sentence. Every level keeps to football and cites real facts.
_Avoid_: Heat, roast level, tone

**Quick hits**:
The block at the end of Act II of the midseason report that holds lineup choices and the injury toll.
_Avoid_: Odds and ends, misc, extras

**Injury toll**:
The starter games that a team lost to injury, by NFL week. It is a cost, not a chance. An absence is a run of NFL games with no
snap for the player, and it is an injury when one of its weeks has an Out row or an out status. A bye neither counts
nor ends it. Each game of the absence is a starter game when the player was a Key starter of the team at its start.
The team keeps the loss if it drops or trades him while he is out, until he plays again. The "hurt" tag of a draft
bust reads the same missed games.
_Avoid_: Injury luck

**Position top 10**:
The 10 players with the most points at one position, weeks 1 to the report week, in the league's own scoring. Every NFL player counts, rostered or not. It is the league-wide list of the midseason report.
_Avoid_: Top performers (that is a team's own starters on the manager page), Position leader (that is the top 3 of one week)

**Opener**:
The top of the midseason report: the title race, with the title odds of the leaders and of the record leader.
_Avoid_: Hero (that is the top of a manager page), cover, banner

**Act**:
One of the three parts of the midseason report, each opened by a dark title page: How we got here, The moves, and What comes next.
_Avoid_: Section, part

**Spread rule**:
Each team gets at least one and at most three headlines in the midseason report: a callout, an award, or an arc.
_Avoid_: Fairness rule, balance

**Headline**:
One mention of a team as the subject of the midseason report: a callout, an award, or an arc. The opener and a table row are not headlines.
_Avoid_: Mention, feature

**Callout**:
A headline that names the #1 team of a ranking in a chapter, such as the biggest steal of the draft. When the #1 team holds three headlines, the callout names the next team, and the table still shows every team.
_Avoid_: Highlight, spotlight

**Takeover**:
The weeks when the home page shows the midseason report in place of its usual top, through the report week.
_Avoid_: Banner, promo

**Report tile**:
The home tile with one big fact and a link to the midseason report. It stays after the takeover ends.
_Avoid_: Card, teaser

**Sim tile**:
The tile of each week page, right after Standings, with Your team's playoff odds and a link to the sim page.
_Avoid_: Report tile, odds card

**Sim run**:
One stored season of the sim, with every team's score for each week left. The replay plays one sim run per press.
_Avoid_: Simulation, sample, scenario

**What-if**:
A set of results that a manager sets for Your team in the weeks left: a win or a loss, and above or below the median. The sim draws every other game.
_Avoid_: Scenario, simulation, prediction

**The Race**:
The name of the sim page on the site, with the short label "Race". Use "sim" in code and "the sim page" in the docs. The route is `/<season>/sim/`. The old URL `/sim/<season>/` answers 301 to it.
_Avoid_: The race (lower case), Season sim (the old name), playoff picture, race page

**In the hunt**:
A team that is neither Clinched nor Out for the Goal of the view, by the plain check on wins. The Race shows it as a quiet yellow label, Clinched as quiet green, and Out as quiet red.
_Avoid_: Bubble (that is a Race group by odds), alive, in contention

**Live name**:
The team name and avatar that Sleeper shows now, which the browser reads after the page loads. The page shows the published name first and swaps it only for a renamed team.
_Avoid_: Current name, fresh name, real name

**Goal**:
What a team aims at in the weeks left: a playoff spot, a bye, or one seed. The sim page answers for one Goal at a time.
_Avoid_: Target (a retired word of the finder), aim, objective

**Finish**:
One final record of a team for the weeks left, such as 5-1, with the median game counted. The Finish list holds each Finish with its odds of the Goal.
_Avoid_: Rung, ladder (that is the layout of the rankings page), outcome

**Path**:
One set of results of other teams that, with a Finish, reaches the Goal, with the odds that it happens. A Path names up to 3 teams.
_Avoid_: Scenario, route, way in

**Week plan**:
The weeks of one Path, one row per week left: the results of the team, the Score to beat, and the games to root for.
_Avoid_: Schedule, roadmap, plan (alone)

**Score to beat**:
The score that a team needs in one week to beat its opponent or the median, at 50% and at 80%.
_Avoid_: Target score, points needed, threshold

**League board**:
The view of the sim page with one row per team: the odds of each Goal and the Clinch lines of this week.
_Avoid_: Playoff picture, scoreboard, race board

**Clinch line**:
One plain sentence of the results this week that make a team Clinched or Out for one Goal.
_Avoid_: Scenario, clinch scenario, magic number

**Announcement**:
The modal that introduces one new feature, once per browser, until the visitor dismisses it or follows its link.
_Avoid_: Popup, banner, promo

**Points over the line**:
A player's points in one start minus that week's score at the line of his position: RB36, WR36, or TE24. It ranks the waiver pickups of the midseason report. K and DEF have no line, so they have none.
_Avoid_: Points over replacement, VORP, value over replacement

**Swung win**:
A win of a team that the points of one of its starters decided: the team won, and that starter scored more than the margin.
_Avoid_: Clutch win, game winner, difference maker

**Trade result**:
The midseason report's label for one past trade, from the net Points over the line of each side since the trade: Robbery, Clear win, Slight edge, Even, or Too soon.
_Avoid_: Grade (that is the analyzer's letter for a proposed trade), hindsight grade, trade score

### Wrapped

**Wrapped**:
The story of one finished season of a client, told as decks of cards that play over the site after the final. Its build reads the whole season live from the provider and keeps no copy of the raw data (ADR 0050).
_Avoid_: Recap, year in review, season report (the midseason report is a different page)

**Deck**:
One ordered set of cards of Wrapped: the league deck of the whole league, or the deck of one manager. A card whose story does not fit the season drops out of its deck.
_Avoid_: Story (alone), slideshow, carousel

**Card**:
One page of a deck with one theme, one set of data, and one visual form, such as a big number or a game row. The league deck numbers its cards L1 to L14, and the deck of a manager M1 to M15.
_Avoid_: Slide, chapter (that is a part of the week report), tile (that is one player on a card)

**Luck rank**:
The place of a team in the luck of the regular season, from 1, the luckiest, to the count of teams. It orders the teams by the mean of four factor ranks: points against, opponent points against projection, own starts under projection, and Schedule luck. A tie goes to the team with fewer points against.
_Avoid_: Luck (alone), all-play pace, luck score (that is the mean, not the place)

**Median record**:
The wins and the losses of a team in the median games of the regular season. Only a season with the median game has it. The head-to-head record and the median record sum to the record.
_Avoid_: Median wins (alone), league average record

**Draft grade**:
The letter of the draft of a manager: A for draft ranks 1 and 2, B for 3 to 5, C for 6 to 8, D for 9 and 10, F for 11 and 12. The draft rank orders the managers by the draft surplus, the sum of the pick surpluses. A pick surplus is the starter points of a pick for the team that drafted him minus the points that his price usually buys, from one least-squares line per position on the league draft.
_Avoid_: Draft value (that is the cost rank against the points rank of one player), draft score

**Bad break**:
A game of the regular season with one of these kinds: a loss by 2 points or less, a collapse, a loss as the favorite, a loss with a score above the median of the week, or an early exit. An early exit is a bad break in a win too. One loss can be more than one kind, so the count of bad breaks counts losses.
_Avoid_: Bad beat, unlucky loss, heartbreak (that is an award of the record book)

**Collapse**:
A loss after a win chance of 90% or more at a kickoff of the game after the first. The win chance takes the lead, the projections of the starters of each team left to play, and the spread of a score around its projection, fitted on the season. The kickoffs come from the nflverse schedule.
_Avoid_: Choke, blown lead (a big lead alone is no collapse)

**Early exit**:
A starter with a projection of 10 points or more who played less than 25% of the offensive snaps of his NFL team and scored less than 5 points. Its knock-on is a starter of any roster from the same NFL team in the same week who scored less than half of his projection.
_Avoid_: Injury (the early exit reads the snaps, not the injury report), dud

**Swing game**:
The loss of the regular season of a manager whose flip to a win moves the final seed the most, into the playoffs or into a bye. A team with no such loss has no swing game.
_Avoid_: Must-win game, turning point

**Favorite**:
The team of a game with the larger sum of the Sleeper projections of its starters. An upset is a win of the other team.
_Avoid_: Projected winner, chalk

**Transaction count**:
The number of complete Sleeper transactions that a team took part in over a season: each trade, each add, and each drop alone. The busiest card of Wrapped ranks it. It differs from a count of Moves, because a drop alone is no Move.
_Avoid_: Move count, activity

## Client language

The terms of the structure that both apps share: the clients, the packages, and the apps.

**Client**:
One league and its site, over every season. A client has one provider per season, its own packages, its own brand, and its own URL. Its slug is the league slug.
_Avoid_: League config, tenant, customer, instance, site

**Brand**:
The identity of one client: the color roles, the logo, and the copy. A brand gives a light set and a dark set of colors, and the Wrapped palette. It paints the look. It lives in `brand.toml`.
_Avoid_: Theme, skin, style, palette, look

**Wrapped palette**:
The colors of the Wrapped decks of one client, in the `[wrapped]` table of `brand.toml`: the ink ground, the raised surface, the paper text, the muted text, the brand colors, and 3 extra colors. Each card takes one tone: the brand colors first, then the extra colors, in turn. A hero card fills its ground with its tone. Each text of the palette passes 4.5 to 1.
_Avoid_: Deck theme, Wrapped brand, Wrapped colors

**Product name**:
The one name of the app across all clients. It names the domain, the repo, and the plugin. It is not the brand of a client.
_Avoid_: Brand name, brand, app name, company name

**Look**:
The fonts, the radii, the layout, the components, and the motion that every client shares. Each brand paints the look with its colors.
_Avoid_: Design system, shell, report look, style, skin

**Readability floor**:
The four rules that each page of the site meets in each client, each theme, and each width: the text size, the contrast, the tap targets, and no sideways scroll.
_Avoid_: Floor (alone), a11y checks, quality bar

**Prose**:
Text that is a sentence, such as a blurb, a recap, or an error line. The readability floor holds prose to a larger size than other text.
_Avoid_: Body text, copy, paragraph

**Build folder**:
The folder `clients/<slug>/build/` of one client: each page file and season file that its build writes. Publish copies one week of it into the published data of the client.
_Avoid_: Site folder, output folder, dist

**Base role**:
One of the six colors that a brand must set in each set: the accent, the band, the page, the card, the text, and the muted text.
_Avoid_: Primary color, brand color, palette

**Derived role**:
A color that the design package computes from the base roles with a formula, such as the accent text or the lifted card. A brand can override it.
_Avoid_: Computed color, secondary color, shade

**Package**:
One domain of the league, in both languages: the rules, the ports, the fakes, the parts, and the screens. A client takes a package or omits it as a whole.
_Avoid_: Module, feature, plugin, library, lib

**League package**:
The one package that each client takes: the shape of any league, with its rosters, weeks, players, history, and provider. It names no client.
_Avoid_: Core, common, shared, base, utils

**Chapter port**:
The port of the week package through which another package gives one chapter of the weekly report: its facts and its chapter. The week owns the page and the order of the chapters. A client that omits the package gets a week with no such chapter.
_Avoid_: Plugin, hook, slot, extension point

**Design package**:
The one site package that each client takes: the primitives, the parts, the shell, and the code that applies a brand. It holds no rule of the league, so its name is not a league word.
_Avoid_: Design system, UI kit, components, parts (alone; a part is one component of it)

**Current season**:
The one season that a client shows and serves: the newest season of `client.toml` that has a published week. A client with no published week uses its newest season table. A new season table changes nothing until the first week of that season publishes. The site build, each site reader, and the API read it (ADR 0045).
_Avoid_: Latest season, newest season, active season, this season (in code)

**First season**:
The oldest season table of `client.toml`. Each value that the browser keeps, such as Your team or the Thread, holds its season, and a value with no season counts as the first season. A read drops a value of another season than the current season.
_Avoid_: Oldest season, start season

**League settings**:
The sizes of one season of a league that the provider gives: the team count, the playoff spots, the roster slots, and the weeks of the regular season. The lines and the star ranks derive from them.
_Avoid_: League config, sizes (alone), league rules

**Median game**:
The second game of each week, against the median score of the league. A league has it or not, and the League settings say which. With no median game, a week is one game.
_Avoid_: All-play, league average game

**Returns file**:
The one shared NFL file that names the week each injured player returns. A return week is the same in each league, so no client owns the file.
_Avoid_: Injury file, return list, returns.json (alone; that names the old file of one season)

**Package value**:
One value that a package names in its README, with its default. A client sets it in `client.toml` only when it differs from the default.
_Avoid_: Flag, feature flag, setting, option

**App**:
One thing that we deploy, such as the site or the API. An app holds only the build config, the routes, and the code that wires the packages. It holds no rule of a domain.
_Avoid_: Shell (that is the frame of a page), service, project

**Deadline week**:
The event of the trade deadline on the site of one client. It runs from its deploy until the Lock, then it turns off by itself. The value `deadline_week = true` in the season table `[seasons.<season>]` turns it on for that season. A Lock alone does not.
_Avoid_: Deadline event, trade week, promo

**Lock**:
The time when Sleeper closes trades for the season, as the value `lock` of the season table `[seasons.<season>]` in the client config. Each reader takes the Lock of the Current season, so the Lock of one season never closes the next one. The Deadline banner counts down to it. Code and config say Lock; site copy says "trade deadline".
_Avoid_: Deadline (alone), cutoff, close

**Deadline banner**:
The slim strip under the top band of each page during Deadline week. It counts down to the Lock with a tilde for the estimate, and a tap anywhere on it opens the Trade Wire. It hides at the Lock.
_Avoid_: Banner (alone), countdown bar, alert, announcement

**Trades closed**:
The state of a client after the Lock of its Current season. Each trade tool is closed: the analyzer with its Finder, the Deadline banner and the Trade Wire, and the trade Topics of the front door. The trade history stays. A Current season with no Lock never has trades closed. Site copy says "The trade deadline has passed."
_Avoid_: Trades off, locked, offseason, close (alone)

**Trade Wire**:
The live list of the trades that Sleeper accepts in the league during Deadline week, newest first, in a sheet that the Deadline banner opens.
_Avoid_: Feed, ticker, transaction history (that is the list of the weekly build)

**Commissioner**:
The person who runs the league of a client. Site copy says "the commissioner" and never names the person.
_Avoid_: Admin, owner, a real name

## Workflow

**Plan file**:
The one file of a feature, `.scratch/<feature>/PLAN.md`, that `4ag:plan` writes and Brian gives one go on. It says what changes, has one section per PR with seven boxes, and ends with what stays unproven.
_Avoid_: PRD, roadmap, design doc

**Live box**:
The box of a PR section of a plan file that holds its acceptance tests, each with the lines Flow, When, and Then.
_Avoid_: Test plan, QA box, live test (alone)

**Run folder**:
The folder that holds the evidence and the `VERDICTS.md` of one section of a plan file: `.scratch/<feature>/` for a plan with one section, else `.scratch/<feature>/pr-<n>/`.
_Avoid_: Output folder, evidence folder

**Variation**:
A `4ag` skill that copies a pstack playbook, names its version, and lists only the steps where it differs.
_Avoid_: Fork, wrapper, override

**Map**:
The optional page of an old feature that sets its destination, what is decided, what is not yet specified, and what is out of scope. A plan feature has none. `scripts/map_rule.py` still checks the maps of old features.
_Avoid_: Roadmap, overview, brief

**Decision ticket**:
A note of an old feature that records one choice and how it was reached. A plan feature has none. `scripts/map_rule.py` still checks the decision tickets of old features.
_Avoid_: ADR, decision log, design note

**Spec**:
The statement of one old feature in its `PRD.md`: what it does and how a reader proves it works. A plan feature has a plan file in its place. `scripts/tracker_formats_rule.py` still checks the header of each spec.
_Avoid_: PRD (alone), requirements, design doc

**Record branch**:
The branch `main`. It takes work only through the squash merge of a PR by Brian. No agent commits on it, except to publish a week.
_Avoid_: Trunk, master, default branch, release branch

**Acceptance test**:
A statement of behavior, `AT-<n>`, that a reader checks on the finished work, with evidence. A plan file holds it in a Live box. An old feature holds it in `ACCEPTANCE.md`, which `scripts/acceptance_rule.py` still checks.
_Avoid_: Test case, QA step, check, criterion

**Test verdict**:
The word PASS, FAIL, or BLOCKED that the Judge gives to one acceptance test. Only a test verdict counts toward a merge. A FAIL from Brian overrides it.
_Avoid_: Verdict (alone), lean (that is the advice of the analyzer), result, approval, sign-off, status

**Judge**:
The fresh subagent that reads only the acceptance tests and their evidence, and gives each test its Test verdict. It did not build the work.
_Avoid_: Grader, reviewer, checker, QA agent

**Evidence**:
The files and the observation that show what the finished work does for one acceptance test. It holds no Test verdict.
_Avoid_: Proof, result, QA output

**Session record**:
The file `session.txt` of one recorded browser session of `bin/verify`, in the evidence folder of a site test. It holds the open command, the sub-feature id, and the entry point, then each command with its result and the state of the page after it. A path that the data cannot reach adds an `unreachable:` line.
_Avoid_: Step list, transcript, drive log

**Evidence flag**:
A note from Jev that the evidence of one acceptance test of an old feature may not show what the test asks. It holds a reason and is never a Test verdict. A plan feature has none. `scripts/pr_record.py` still checks the flags of old features.
_Avoid_: Pre-check, screen, pre-verdict, lint

**Queue**:
The Todoist project `4thandgoal`, where Brian files and orders new work. Its sections Bugs and Quick Wins are the intake of `4ag:fix`. The tracker in `.scratch/` owns the content and done-ness of the work.
_Avoid_: Board, backlog, Todoist tracker, mirror

**Wait task**:
A task in the queue that marks one step that waits on Brian, such as a PR to merge.
_Avoid_: Reminder, gate, approval task

**Merge sweep**:
The step at the start of each `4ag` skill that finds each merged PR of a wait task and closes its tasks in the queue.
_Avoid_: Sync, cleanup, close job

**Bug**:
A fault where the code does not do what it should. `4ag:fix` shows it red before the fix.
_Avoid_: Defect, issue, problem

**Quick win**:
A small change of behavior or text on purpose, where no bug exists. `4ag:fix` takes it, and shows its new test red, then green.
_Avoid_: Tweak, chore, small change, improvement

**Done condition**:
The one sentence that says when the change of one `4ag:fix` run is done. It is not an acceptance test.
_Avoid_: Acceptance test, criterion, definition of done

**Smoke run**:
One run of `bin/verify smoke` that drives the recipe of each feature that a change picks, at each smoke size, with no agent, before the PR opens. It uses the live instance when Doctor is green.
_Avoid_: Smoke test, verify step, sanity check, manual test

**Property run**:
One run of `bin/verify property-run`: Bombadil explores the built site of one client with random actions for a time limit, and checks each property of `apps/site/properties/spec.ts` in each state. It calls no model. `4ag:build` and `4ag:fix` run it two times after the smoke run of a change to the site or the API, and a red run stops the section. No CI job runs it (ADR 0049).
_Avoid_: Fuzz run, monkey test, chaos test

**Upkeep run**:
One run of `node scripts/upkeep.mjs run`, which the launchd job starts each day at 18:00. Each step runs a pstack upkeep skill headless in its own worktree of the base, `origin/main` by default, only on a signal, such as a stale feature of `bin/verify map stale`. It opens at most one PR per step and never merges (ADR 0046).
_Avoid_: Cron run, maintenance job, nightly

**Property**:
A rule of the site that holds in each state, after any order of actions. Each one is an export of `apps/site/properties/spec.ts`, and a property run checks it.
_Avoid_: Invariant, assertion, check

**Flaky test**:
A test that passes and fails on the same commit with no change. It gets a fix of its cause, or a delete with the reason written down, never a retry.
_Avoid_: Flake (alone), intermittent test, unstable test

**Diff run**:
The run of the `Check` workflow on a pull request, with only the tests that the select rule picks from its changed paths. Its gate job blocks the merge.
_Avoid_: Fast check, PR check, partial run

**Full run**:
The run of every test, on each push to the record branch except a weekly publish. A red full run blocks the deploy.
_Avoid_: Main check, nightly, full check

**Select rule**:
The code that maps a set of changed paths to the tests that must run. The diff run, the commit hook, and the agent runs use the same rule.
_Avoid_: Test filter, scope, affected tests

**Pick list**:
The file `pick.json` of the `4ag:verify` skill: the name of each feature, the globs of the code it covers, and the flags `claude` and `layout`. A diff picks its features by the globs. It holds no steps: the recipe holds them.
_Avoid_: Flow list, test plan, scenario list

**Feature map**:
The folder `features/` of the `4ag:verify` skill: a README and one file per user-facing feature. Each file says what the feature is, how a user reaches it, its recipe, and its gotchas. `bin/verify map check` holds it to the feature entry contract.
_Avoid_: Flow list, test plan, feature list

**Recipe**:
The labeled bullets of the section "Driving it with verify" of one feature file. Each bullet pairs one user action with an exact `bin/verify` command and the result that a user sees. `bin/verify map drive` runs it with no agent.
_Avoid_: Script, steps, playbook

**Live instance**:
The one site server and local API of a checkout that `bin/verify launch` starts and `bin/verify cleanup` stops. Doctor checks it and changes nothing.
_Avoid_: Dev server, preview, environment

**Rule test**:
A test, a lint rule, or a hook step that fails when the repo breaks one rule. It prints each offense with the rule and the fix.
_Avoid_: Check (alone), guard, validator

**Offense**:
One place where the repo breaks one rule, as a rule test prints it.
_Avoid_: Violation, error, finding

**Step script**:
A script under `scripts/` that does one sequence of steps of a skill. The skill names its command, not its steps.
_Avoid_: Helper, tool, automation
