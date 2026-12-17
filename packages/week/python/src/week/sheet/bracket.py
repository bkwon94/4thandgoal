"""
Builds the facts of a playoff week: the result of each game of both brackets, the byes, the games of next week, the
fees of the toilet bowl, the final places, and the champion. GLOSSARY.md, "Winners bracket", "Toilet bowl".
The toilet bowl sends the lower score on, toward last place, so its facts never call a score a win.
"""
from facts.tokens import Nums, fact
from league.bracket import next_game_waits
from league.client import Client
from league.models import BracketGame, Brackets, Fact
from week.sheet.base import Context


def facts(c: Context, client: Client) -> list[Fact]:
    """The bracket facts of a playoff week. A regular week has none."""
    if c.brackets is None:
        return []
    return bye_facts(c) + next_facts(c) + fee_facts(c) + place_facts(c)


def _brackets(c: Context) -> Brackets:
    assert c.brackets is not None
    return c.brackets


def _teams(game: BracketGame) -> tuple[int, int]:
    assert game.t1 is not None and game.t2 is not None
    return game.t1, game.t2


def _decided(game: BracketGame) -> tuple[int, int]:
    assert game.goes_on is not None and game.other is not None
    return game.goes_on, game.other


def _scores(game: BracketGame) -> dict[int, float]:
    t1, t2 = _teams(game)
    assert game.score1 is not None and game.score2 is not None
    return {t1: game.score1, t2: game.score2}


def _seed(c: Context, rid: int, n: Nums) -> str:
    return f"{c.team(rid)} (the {n(c.by_rank[rid].rank)} seed)"


def _is_semifinal(c: Context, game: BracketGame) -> bool:
    """A game that sends its winner to the final."""
    final = next((g for r in _brackets(c).winners for g in r.games if g.place == 1), None)
    return game.kind == "winners" and game.place is None and final is not None and game.round == final.round - 1


def _toilet_places(c: Context, place: int) -> tuple[int, int]:
    """The better and the worse place of the toilet bowl game for `place`: the game for 1 is the game for last place."""
    count = c.client.settings.team_count
    return count - place, count + 1 - place


def _winners_name(c: Context, game: BracketGame, n: Nums) -> str:
    if game.place == 1:
        return "the final"
    if game.place is not None:
        return f"the game for {n.ord(game.place)} place"
    if _is_semifinal(c, game):
        return "the semifinal"
    return f"round {n(game.round)} of the winners bracket"


def _toilet_name(c: Context, game: BracketGame, n: Nums) -> str:
    if game.place == 1:
        return "the toilet bowl final"
    if game.place is not None:
        better, worse = _toilet_places(c, game.place)
        return f"the toilet bowl game for {n.ord(better)} and {n.ord(worse)} place"
    return f"round {n(game.round)} of the toilet bowl"


def result_text(c: Context, game: BracketGame, n: Nums) -> str:
    """The result of one bracket game of this week. A tie in the toilet bowl waits for Sleeper."""
    scores = _scores(game)
    if game.kind == "losers":
        name = _toilet_name(c, game, n)
        if game.goes_on is None:
            t1, t2 = _teams(game)
            return (f"{c.team(t1)} and {c.team(t2)} tied at {n(scores[t1])} in {name}. "
                    "The result waits for Sleeper, because Sleeper has no tie rule for the toilet bowl.")
        low, high = _decided(game)
        text = f"{c.team(low)} scored {n(scores[low])} to {n(scores[high])} for {c.team(high)} in {name}, so "
        if game.place is None:
            return text + f"{c.team(low)} goes on toward last place and {c.team(high)} is safe."
        better, worse = _toilet_places(c, game.place)
        return text + f"{c.team(high)} finishes {n.ord(better)} and {c.team(low)} finishes {n.ord(worse)}."
    name = _winners_name(c, game, n)
    up, down = _decided(game)
    if scores[up] == scores[down]:
        text = (f"{c.team(up)} and {c.team(down)} tied at {n(scores[up])} in {name}, "
                f"and {c.team(up)} goes on as the higher seed")
    else:
        text = f"{c.team(up)} beat {c.team(down)} {n(scores[up])} to {n(scores[down])} in {name}"
    if game.place == 1:
        return text + " and wins the title."
    if game.place is not None:
        return text + f", so {c.team(up)} finishes {n.ord(game.place)} and {c.team(down)} finishes {n.ord(game.place + 1)}."
    if _is_semifinal(c, game):
        return text + " and goes on to the final."
    return text + " and goes on."


def bye_facts(c: Context) -> list[Fact]:
    """One fact per team with a bye this week, id `BR.bye.<roster>`."""
    out = []
    for rnd in _brackets(c).rounds(c.week.week):
        name = "the winners bracket" if rnd.kind == "winners" else "the toilet bowl"
        for rid in rnd.byes:
            n = Nums()
            text = f"{_seed(c, rid, n)} has a bye in round {n(rnd.round)} of {name}, so it has no game this week."
            out.append(fact(f"BR.bye.{rid}", text, n, [c.team(rid)], []))
    return out


def next_facts(c: Context) -> list[Fact]:
    """One fact per bracket game of next week with both teams set, id `NX.<game>`, one per team whose next game waits
    for a result from Sleeper, id `NX.wait.<roster>`, and one per team with no game next week, id `NX.none.<roster>`.
    The last season week has no next week."""
    if c.week.week >= c.client.settings.last_season_week:
        return []
    out = []
    brackets = _brackets(c)
    games = [g for g in brackets.games(c.week.week + 1) if g.t1 is not None and g.t2 is not None]
    for game in games:
        n = Nums()
        out.append(fact(f"NX.{game.id}", _next_text(c, game, n), n, [c.team(t) for t in _teams(game)], []))
    playing = {t for g in brackets.games(c.week.week + 1) for t in (g.t1, g.t2)}
    decided = brackets.places(c.client.settings.team_count)
    for rid in sorted(c.week.teams):
        if next_game_waits(brackets, c.week.week, rid):
            n = Nums()
            out.append(fact(f"NX.wait.{rid}", f"The next game of {c.team(rid)} waits for a result from Sleeper.", n,
                            [c.team(rid)], []))
            continue
        if rid in playing:
            continue
        n = Nums()
        text = f"{c.team(rid)} has no game next week."
        if rid in decided:
            text += f" It finishes {n.ord(decided[rid])}."
        out.append(fact(f"NX.none.{rid}", text, n, [c.team(rid)], []))
    return out


def _next_text(c: Context, game: BracketGame, n: Nums) -> str:
    high, low = sorted(_teams(game), key=lambda rid: c.by_rank[rid].rank)
    pair = f"{_seed(c, high, n)} plays {_seed(c, low, n)}"
    if game.kind == "winners":
        if game.place == 1:
            return f"In the final next week, {pair} for the title."
        if game.place is not None:
            return f"Next week {pair} for {n.ord(game.place)} place."
        if _is_semifinal(c, game):
            return f"In the semifinal next week, {pair}. The winner goes on to the final."
        return f"In round {n(game.round)} of the winners bracket next week, {pair}. The winner goes on."
    if game.place == 1:
        last, before = n.ord(c.client.settings.team_count), n.ord(c.client.settings.team_count - 1)
        text = f"In the toilet bowl final next week, {pair}. The lower score finishes {last}"
        if c.fees is not None:
            return (text + f" and pays ${n(c.fees.last_place)}. The higher score finishes {before} and pays "
                    f"${n(c.fees.second_last_place)}.")
        return text + f", and the higher score finishes {before}."
    if game.place is not None:
        better, worse = _toilet_places(c, game.place)
        return (f"In the toilet bowl next week, {pair} for {n.ord(better)} place. The higher score finishes "
                f"{n.ord(better)}, and the lower score finishes {n.ord(worse)}.")
    return f"In round {n(game.round)} of the toilet bowl next week, {pair}. The lower score goes on toward last place."


def fee_facts(c: Context) -> list[Fact]:
    """The fee rule, id `FEE.rule`, and one fact per fee owed, id `FEE.<roster>`. A client with no fees has none."""
    if c.fees is None:
        return []
    count = c.client.settings.team_count
    n = Nums()
    text = (f"The two teams of the toilet bowl final pay a fee: last place pays ${n(c.fees.last_place)}, and "
            f"{n.ord(count - 1)} place pays ${n(c.fees.second_last_place)}.")
    out = [fact("FEE.rule", text, n, [], [])]
    for owed in c.fees.owed:
        n = Nums()
        team = c.team(owed.roster_id)
        if not owed.final:
            text = f"{team} plays in the toilet bowl final and owes at least ${n(owed.amount)}."
        elif owed.amount == c.fees.last_place:
            text = f"{team} finishes last, in {n.ord(count)} place, and pays ${n(owed.amount)}."
        else:
            text = f"{team} finishes {n.ord(count - 1)} and pays ${n(owed.amount)}."
        out.append(fact(f"FEE.{owed.roster_id}", text, n, [team], []))
    return out


def place_facts(c: Context) -> list[Fact]:
    """The final places, id `PL.<place>`, and the champion with the road to the title, id `BR.champion`. Only the last
    season week has them."""
    if c.places is None:
        return []
    out = []
    for rid, place in sorted(c.places.items(), key=lambda item: item[1]):
        n = Nums()
        out.append(fact(f"PL.{place}", f"{c.team(rid)} finishes {n.ord(place)}.", n, [c.team(rid)], []))
    champion = next((rid for rid, place in c.places.items() if place == 1), None)
    if champion is None:
        return out
    n = Nums()
    road = [g for r in _brackets(c).winners for g in r.games if g.goes_on == champion and g.other is not None]
    beaten = [f"{c.team(_decided(g)[1])} in {_winners_name(c, g, n)}" for g in road]
    final = road[-1]
    scores = _scores(final)
    text = (f"{_seed(c, champion, n)} wins the title. It beat {_join(beaten)}. The final ended "
            f"{n(scores[champion])} to {n(scores[_decided(final)[1]])}.")
    out.append(fact("BR.champion", text, n, [c.team(champion)] + [c.team(_decided(g)[1]) for g in road], []))
    return out


def _join(parts: list[str]) -> str:
    if len(parts) <= 2:
        return " and ".join(parts)
    return ", ".join(parts[:-1]) + f", and {parts[-1]}"
