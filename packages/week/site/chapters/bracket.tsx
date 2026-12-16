/**
 * One bracket of a playoff week: the tree of the whole bracket, the place games under it, then the games of the page
 * week as cards with the recap in place. One part draws the winners bracket and the toilet bowl.
 * On a phone the tree flows down, one round under the other. From the tablet tier it flows from left to right.
 */
import { cn } from "@cpc/design/lib/utils";
import { Card } from "@cpc/design/parts/card";
import { OpenCard } from "@cpc/design/parts/open-card";
import { stableId, textId } from "@cpc/design/lib/stable-id";
import { Avatar } from "@cpc/league/avatar";
import { avatarSrc } from "@cpc/league/images";
import type {
  AvatarMap,
  BracketGame,
  BracketRound,
  Fees,
  Matchup,
  Team,
} from "../schema/week-types";
import {
  type BracketKind,
  type BracketSide,
  type Outcome,
  type Owed,
  feeOf,
  feeText,
  gameName,
  outcomeOf,
  outcomeText,
  pendingName,
  placeGames,
  roundName,
  score,
  treeRounds,
  weekByes,
  weekGames,
} from "../parts/bracket-model";
import { WeekChapter } from "../parts/week-chapter";
import { gameId } from "./next-week";

type BracketProps = {
  kind: BracketKind;
  rounds: BracketRound[];
  week: number;
  // The count of the teams of the league. The toilet bowl counts its places from last.
  teams: number;
  avatars: AvatarMap;
  // The games of the week with their recaps. A bracket game holds the same recap, and the card shows it once.
  matchups: Matchup[];
  // The fees of the toilet bowl. A client with no fees passes none, and no text names a fee.
  fees?: Fees;
};

const COLUMNS: Record<number, string> = {
  1: "tablet:grid-cols-1",
  2: "tablet:grid-cols-2",
  3: "tablet:grid-cols-3",
  4: "tablet:grid-cols-4",
};

/* The rows of each column from the tablet tier: one row per game of the widest round, so the centers of a pair of games
   and of the game that they feed line up across the columns. */
const ROWS: Record<number, string> = {
  1: "tablet:grid-rows-1",
  2: "tablet:grid-rows-2",
  4: "tablet:grid-rows-4",
};
const SPANS: Record<number, string> = {
  1: "tablet:row-span-1",
  2: "tablet:row-span-2",
  4: "tablet:row-span-4",
};

/* The lines between two rounds, from the tablet tier. A game that feeds one game of the same count draws a line right
   across the gap. A pair of games that feeds one game draws an elbow: a line right to the middle of the gap, then a line
   to the middle of the pair. The fed game draws the last line from the middle of the gap into its box. The column gap is
   sp-4 and the row gap is sp-2, so the middle of the gap is sp-2 out and the middle of the pair is sp-1 past each cell.
   Each line is an element, not a pseudo element, because axe cannot read the color behind a text over a pseudo element. */
const LINE = "tablet:block bg-divider pointer-events-none absolute hidden";
const LINES = {
  straight: [{ line: "out", className: "top-1/2 left-full h-px w-sp-4" }],
  top: [
    { line: "out", className: "top-1/2 left-full h-px w-sp-2" },
    // oxlint-disable-next-line design/no-arbitrary-value -- half the cell and half the row gap, to the middle of the pair
    {
      line: "elbow",
      className: "ml-sp-2 top-1/2 left-full h-[calc(50%+var(--spacing-sp-1))] w-px",
    },
  ],
  bottom: [
    { line: "out", className: "top-1/2 left-full h-px w-sp-2" },
    // oxlint-disable-next-line design/no-arbitrary-value -- half the cell and half the row gap, to the middle of the pair
    {
      line: "elbow",
      className: "ml-sp-2 bottom-1/2 left-full h-[calc(50%+var(--spacing-sp-1))] w-px",
    },
  ],
  fed: [{ line: "in", className: "top-1/2 right-full h-px w-sp-2" }],
} as const;

function linesOf(
  count: number,
  before: number | undefined,
  after: number | undefined,
  index: number,
) {
  const out =
    after === count
      ? LINES.straight
      : after !== undefined && after * 2 === count
        ? index % 2 === 0
          ? LINES.top
          : LINES.bottom
        : [];
  return [...out, ...(before !== undefined && before === count * 2 ? LINES.fed : [])];
}

const LABEL = "text-meta tracking-caps font-mono leading-tight uppercase";

function DownMark() {
  return (
    <svg
      aria-hidden="true"
      width="10"
      height="10"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="flex-none"
    >
      <path d="M12 4v16M6 14l6 6 6-6" />
    </svg>
  );
}

function SafeMark() {
  return (
    <svg
      aria-hidden="true"
      width="10"
      height="10"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="flex-none"
    >
      <path d="M5 12l5 5 9-10" />
    </svg>
  );
}

/* The low tone marks the team that moves toward last place or that owes a fee. The high tone marks a team that goes
   on or is safe. */
const LOW = "bg-status-out-tint text-status-out-ink";
const HIGH = "bg-status-in-tint text-status-in-ink";

function toneOf(outcome: Outcome | null, teams: number): string {
  if (outcome === null) return "bg-raised text-ink-2";
  if (outcome.kind === "closer") return LOW;
  if (outcome.kind === "safe" || outcome.kind === "on") return HIGH;
  if (outcome.kind === "place" && outcome.place === 1) return HIGH;
  if (outcome.kind === "place" && outcome.place === teams) return LOW;
  return "bg-raised text-ink-2";
}

function Pill({ children, tone }: { children: string; tone: string }) {
  return (
    <span
      className={cn(
        "gap-sp-1 rounded-pill px-sp-2 py-sp-0 text-meta inline-flex w-fit items-center leading-tight font-bold",
        tone,
      )}
    >
      {children}
    </span>
  );
}

/* One side of a game of the tree: the seed, the name, and the score. On a phone the score sits under the name, and the
   name clamps at two lines. From the tablet tier the score floats right, so the name wraps under it and takes two full
   lines before it cuts. A side with no team yet names the team that it waits for. A fee shows only once the game has its
   result: before it, the cards and the text under the heading say what each team owes at least. */
function TreeSide({
  kind,
  game,
  side,
  rounds,
  teams,
  fees,
}: {
  kind: BracketKind;
  game: BracketGame;
  side: BracketSide | null;
  rounds: BracketRound[];
  teams: number;
  fees?: Fees;
}) {
  const row =
    "gap-x-sp-2 px-sp-2 py-sp-1 border-rule min-h-touch grid grid-cols-[auto_minmax(0,1fr)] items-center border-t first:border-t-0";
  if (side === null)
    return (
      <div className={row} data-tree-side>
        <span className="text-row text-mute col-span-2 leading-tight italic">
          {pendingName(kind, game, rounds)}
        </span>
      </div>
    );
  const outcome = outcomeOf(kind, game, side, teams);
  const owed =
    kind === "losers" && game.place === 1 && game.goes_on !== null
      ? feeOf(fees, side.team.roster_id)
      : null;
  const lead = game.goes_on === side.team.roster_id;
  const text = outcomeText(outcome, teams);
  return (
    <div
      data-tree-side
      className={cn(
        row,
        outcome?.kind === "closer" || (outcome?.kind === "place" && outcome.place === teams)
          ? cn(LOW, "font-bold")
          : lead && kind === "winners"
            ? "text-ink font-bold"
            : outcome === null
              ? "text-ink"
              : "text-ink-2",
      )}
    >
      <span className="text-meta font-mono tabular-nums">
        <span className="sr-only">Seed </span>
        {side.seed}
      </span>
      {/* oxlint-disable-next-line design/no-arbitrary-value -- two lines of the name, the clamp of the float layout */}
      <div className="gap-sp-1 text-row tablet:block tablet:max-h-[2lh] tablet:overflow-hidden flex min-w-0 flex-col-reverse leading-tight">
        {side.score !== null && (
          // The score comes first, so it can float, and a screen reader hears it after the name.
          <span
            aria-hidden="true"
            className="gap-sp-1 tablet:float-right tablet:ml-sp-2 inline-flex items-center self-end font-mono tabular-nums"
          >
            {owed && <span className="text-meta">{`$${owed.amount}`}</span>}
            {outcome?.kind === "safe" && <SafeMark />}
            {outcome?.kind === "closer" && <DownMark />}
            {score(side.score)}
          </span>
        )}
        <span data-tree-name className="max-tablet:line-clamp-2 break-words">
          {side.team.name}
        </span>
        {side.score !== null && (
          <span className="sr-only">
            {[owed && `$${owed.amount}`, score(side.score), text].filter(Boolean).join(", ")}
          </span>
        )}
      </div>
    </div>
  );
}

/* One game box of the tree or of the place games. The game of the page week takes the brand edge. A box of the tree has
   no header, because the title of its round names it and its week. A place game sits outside the rounds, so its header
   names the game and its week, and says Next for a game of next week. */
function TreeGame({
  kind,
  game,
  rounds,
  week,
  teams,
  fees,
  header,
}: {
  kind: BracketKind;
  game: BracketGame;
  rounds: BracketRound[];
  week: number;
  teams: number;
  fees?: Fees;
  header: boolean;
}) {
  const current = game.week === week;
  return (
    <div
      {...stableId("bracket-game", game.id)}
      className={cn(
        "rounded-tile bg-page w-full overflow-hidden border",
        current ? "border-accent" : "border-rule",
      )}
    >
      {header && (
        <div
          data-bracket-header
          className={cn(LABEL, "bg-raised px-sp-2 py-sp-1 text-mute gap-sp-2 flex justify-between")}
        >
          <span>{`${gameName(kind, game, rounds, teams)} · Wk ${game.week}`}</span>
          {game.week === week + 1 && <span className="text-ink-2 font-bold">Next</span>}
        </div>
      )}
      {[game.a, game.b].map((side, index) => (
        <TreeSide
          key={side?.team.roster_id ?? `open-${index}`}
          kind={kind}
          game={game}
          side={side}
          rounds={rounds}
          teams={teams}
          fees={fees}
        />
      ))}
    </div>
  );
}

function Tree(props: {
  kind: BracketKind;
  rounds: BracketRound[];
  week: number;
  teams: number;
  fees?: Fees;
}) {
  const tree = treeRounds(props.rounds).filter((round) => round.games.length > 0);
  const rows = Math.max(...tree.map((round) => round.games.length));
  return (
    <ul
      aria-label="The tree"
      className={cn("gap-sp-4 tablet:grid m-0 flex list-none flex-col p-0", COLUMNS[tree.length])}
    >
      {tree.map((round, index) => {
        const before = tree[index - 1]?.games.length;
        const after = tree[index + 1]?.games.length;
        return (
          <li key={round.round} className="gap-sp-2 flex flex-col">
            <h3
              data-bracket-header
              className={cn(LABEL, "text-mute gap-sp-2 m-0 flex tracking-normal")}
            >
              <span>{`${roundName(props.kind, round.round, props.rounds)} · Wk ${round.week}`}</span>
              {round.week === props.week + 1 && (
                <span className="text-accent-ink font-bold">Next</span>
              )}
            </h3>
            <ul
              className={cn(
                "gap-sp-2 tablet:grow tablet:grid-cols-1 m-0 grid list-none grid-cols-2 p-0",
                ROWS[rows],
              )}
            >
              {round.games.map((game, gameIndex) => (
                <li
                  key={game.id}
                  data-tree-game={round.round}
                  className={cn(
                    "tablet:flex tablet:items-center relative",
                    round.games.length === 1 && "col-span-2",
                    SPANS[rows / round.games.length],
                  )}
                >
                  <TreeGame
                    kind={props.kind}
                    game={game}
                    rounds={props.rounds}
                    week={props.week}
                    teams={props.teams}
                    fees={props.fees}
                    header={false}
                  />
                  {linesOf(round.games.length, before, after, gameIndex).map(
                    ({ line, className }) => (
                      <span
                        key={line}
                        aria-hidden="true"
                        data-line={line}
                        className={cn(LINE, className)}
                      />
                    ),
                  )}
                </li>
              ))}
            </ul>
          </li>
        );
      })}
    </ul>
  );
}

function PlaceGames(props: {
  kind: BracketKind;
  rounds: BracketRound[];
  week: number;
  teams: number;
  fees?: Fees;
}) {
  const games = placeGames(props.rounds);
  if (games.length === 0) return null;
  return (
    <div className="gap-sp-2 flex flex-col">
      <h3 className={cn(LABEL, "text-accent-ink m-0 font-bold")}>Place games</h3>
      <ul
        aria-label="Place games"
        className="gap-sp-2 tablet:grid-cols-2 m-0 grid list-none grid-cols-1 p-0"
      >
        {games.map((game) => (
          <li key={game.id}>
            <TreeGame
              kind={props.kind}
              game={game}
              rounds={props.rounds}
              week={props.week}
              teams={props.teams}
              fees={props.fees}
              header
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

/* One team of a card: the avatar, the full name, the seed, the outcome, the fee, and the score. The name wraps and
   never cuts, so a long name reads in full here. */
function CardSide({
  team,
  seed,
  points,
  outcome,
  owed,
  teams,
  avatars,
}: {
  team: Team;
  seed: number;
  points: number | null;
  outcome: Outcome | null;
  owed: Owed | null;
  teams: number;
  avatars: AvatarMap;
}) {
  const text = outcomeText(outcome, teams);
  const low = outcome?.kind === "closer" || (outcome?.kind === "place" && outcome.place === teams);
  return (
    <span
      className={cn(
        "gap-x-sp-3 rounded-tile px-sp-2 py-sp-2 grid grid-cols-[auto_minmax(0,1fr)_auto] items-start",
        low && "bg-status-out-tint",
      )}
    >
      <Avatar src={avatarSrc(avatars, team.roster_id)} />
      <span className="gap-sp-1 flex min-w-0 flex-col">
        <span
          className={cn(
            "text-body leading-tight font-bold break-words",
            low ? "text-status-out-ink" : "text-ink",
          )}
        >
          {team.name}
        </span>
        <span className="text-meta text-mute leading-tight">{`Seed ${seed}`}</span>
        {(text !== null || owed !== null) && (
          <span className="gap-sp-1 flex flex-wrap">
            {text !== null && <Pill tone={toneOf(outcome, teams)}>{text}</Pill>}
            {owed !== null && <Pill tone={LOW}>{feeText(owed)}</Pill>}
          </span>
        )}
      </span>
      <span
        className={cn(
          "text-lead font-mono leading-tight tabular-nums",
          low ? "text-status-out-ink font-bold" : "text-ink",
        )}
      >
        {points === null ? "Bye" : score(points)}
      </span>
    </span>
  );
}

function GameCard({
  kind,
  game,
  rounds,
  teams,
  avatars,
  recap,
  fees,
}: {
  kind: BracketKind;
  game: BracketGame;
  rounds: BracketRound[];
  teams: number;
  avatars: AvatarMap;
  recap: string | null;
  fees?: Fees;
}) {
  const sides = [game.a, game.b].filter((side): side is BracketSide => side !== null);
  const head = (
    <>
      <span className={cn(LABEL, "text-mute flex justify-between")}>
        <span>{gameName(kind, game, rounds, teams)}</span>
        {recap !== null && <span aria-hidden="true">Recap</span>}
      </span>
      {sides.map((side) => (
        <CardSide
          key={side.team.roster_id}
          team={side.team}
          seed={side.seed}
          points={side.score}
          outcome={outcomeOf(kind, game, side, teams)}
          owed={feeOf(fees, side.team.roster_id)}
          teams={teams}
          avatars={avatars}
        />
      ))}
    </>
  );
  const id =
    sides.length === 2
      ? gameId("last", sides[0].team.roster_id, sides[1].team.roster_id)
      : undefined;
  if (recap === null)
    return (
      <li id={id} className="list-none">
        <Card className="gap-sp-3 flex flex-col">{head}</Card>
      </li>
    );
  return (
    <li id={id} className="list-none">
      <OpenCard
        as="div"
        panelId={`recap-${game.id}`}
        panelMarks={stableId("recap", game.id)}
        textMarks={textId("blurb", recap)}
        headClassName="gap-sp-2"
        head={head}
        text={recap}
      />
    </li>
  );
}

function ByeCard({
  byes,
  avatars,
  teams,
}: {
  byes: { team: Team; seed: number }[];
  avatars: AvatarMap;
  teams: number;
}) {
  return (
    <li className="list-none">
      <Card className="gap-sp-2 flex flex-col">
        <span className={cn(LABEL, "text-mute")}>Bye</span>
        {byes.map(({ team, seed }) => (
          <CardSide
            key={team.roster_id}
            team={team}
            seed={seed}
            points={null}
            outcome={null}
            owed={null}
            teams={teams}
            avatars={avatars}
          />
        ))}
      </Card>
    </li>
  );
}

/* The list of the names, with "and" before the last: "toot toot and Hooked on BoNix". */
const names = (teams: Team[]) =>
  teams.length < 2
    ? (teams[0]?.name ?? "")
    : `${teams
        .slice(0, -1)
        .map((team) => team.name)
        .join(", ")} and ${teams.at(-1)!.name}`;

/* The text under the title: the rule of the bracket, the byes of round 1, and the fees of the toilet bowl. */
function intro(kind: BracketKind, rounds: BracketRound[], teams: number, fees?: Fees): string[] {
  if (kind === "winners") {
    const byes = rounds[0]?.byes ?? [];
    const seeds = byes.map(({ seed }) => seed);
    const line =
      seeds.length === 0
        ? ""
        : ` ${seeds.length === 1 ? "Seed" : "Seeds"} ${seeds.slice(0, -1).join(", ")}${seeds.length > 1 ? " and " : ""}${seeds.at(-1)} ${seeds.length === 1 ? "has" : "have"} a bye in round 1.`;
    return [`The high score moves on.${line}`];
  }
  if (fees === undefined) return ["The low score moves on, toward last place."];
  const lines = [
    `The low score moves on, toward last place. Last place pays $${fees.last_place}, and ${teams - 1}th place pays $${fees.second_last_place}.`,
  ];
  const owed = [...fees.owed].sort((a, b) => b.amount - a.amount);
  if (owed.length > 0 && owed.every((each) => each.final))
    lines.push(owed.map((each) => `${each.team.name} pays $${each.amount}`).join(", and ") + ".");
  else if (owed.length > 0)
    lines.push(
      `${names(owed.map((each) => each.team))} owe at least $${fees.second_last_place}. The last place game decides who pays $${fees.last_place}.`,
    );
  return lines;
}

/* The id of the chapter of a bracket. The rail and the answers of the front door link to it. */
export const bracketChapterId = (kind: BracketKind) =>
  kind === "winners" ? "winners-bracket" : "toilet-bowl";

export function BracketChapter({
  kind,
  rounds,
  week,
  teams,
  avatars,
  matchups,
  fees,
}: BracketProps) {
  const first = rounds[0];
  const field = first === undefined ? 0 : first.games.length * 2 + first.byes.length;
  const games = weekGames(rounds, week);
  const byes = weekByes(rounds, week);
  const recapOf = (game: BracketGame) =>
    game.recap ?? matchups.find((matchup) => matchup.id === game.id)?.recap ?? null;
  return (
    <WeekChapter
      id={bracketChapterId(kind)}
      title={kind === "winners" ? "Winners bracket" : "Toilet bowl"}
      note={`${field} teams`}
    >
      {intro(kind, rounds, teams, fees).map((line) => (
        <p key={line} className="max-w-measure text-lead leading-body text-ink-2 m-0">
          {line}
        </p>
      ))}
      {kind === "losers" && (
        <div aria-hidden="true" className="gap-sp-2 flex flex-wrap">
          <Pill tone={HIGH}>Safe</Pill>
          <Pill tone={LOW}>One step closer to last</Pill>
        </div>
      )}
      <Card className="gap-sp-5 flex flex-col">
        <Tree kind={kind} rounds={rounds} week={week} teams={teams} fees={fees} />
        <PlaceGames kind={kind} rounds={rounds} week={week} teams={teams} fees={fees} />
      </Card>
      {(games.length > 0 || byes.length > 0) && (
        <div className="gap-sp-2 flex flex-col">
          <h3 className={cn(LABEL, "text-accent-ink m-0 font-bold")}>{`Week ${week} games`}</h3>
          <ul
            aria-label={`Week ${week} games`}
            className="gap-sp-2 tablet:grid-cols-2 m-0 grid grid-cols-1 p-0"
          >
            {games.map((game) => (
              <GameCard
                key={game.id}
                kind={kind}
                game={game}
                rounds={rounds}
                teams={teams}
                avatars={avatars}
                recap={recapOf(game)}
                fees={fees}
              />
            ))}
            {byes.length > 0 && <ByeCard byes={byes} avatars={avatars} teams={teams} />}
          </ul>
        </div>
      )}
    </WeekChapter>
  );
}
