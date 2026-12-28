"""
Tests of the text of each card of Wrapped, on the saved Sleeper sample of cpc 2025. The writer is the FakeWriter of
the pipeline tests, so no test calls Claude.
"""
from functools import partial

import pytest
from fakes import FakeWriter

from facts.tokens import Nums, fact
from facts.writer import claude_call
from league.claude_errors import WriterError
from league.models import Sentence, Verdict, VerifyOut, WriterOut
from wrapped.league_facts import league_facts
from wrapped.manager_facts import TITLES, manager_facts
from wrapped.prose import (
    STAT_NAMES,
    TEXT_WORDS,
    TITLE_WORDS,
    CardFacts,
    card_call,
    card_failures,
    changed_cards,
    deck_sheet,
    league_cards,
    manager_cards,
    rewrite_deck,
    season_fact,
    template_card,
    text_words,
    write_deck,
    write_decks,
)
from wrapped.published import Card, Deck, read_wrapped, review_text, template_cards, wrapped_of, write_wrapped
from wrapped.season import Season, Team, season_of

ALWAYS = ["M1", "M2", "M3", "M4", "M5", "M9", "M10", "M12", "M13", "M14"]
PROMPT_LIMIT = 120_000
TEAM = Team(roster_id=1, team="Woody's World", manager="dkim475")
OTHER = Team(roster_id=2, team="Pukachu", manager="tjhong0104")


@pytest.fixture(scope="module")
def league(season: Season):
    return league_facts(season, fees=(50, 25))


@pytest.fixture(scope="module")
def managers(season: Season):
    return manager_facts(season)


def _cards() -> tuple[CardFacts, CardFacts]:
    n = Nums()
    trade = fact("M11.trade.1", f"A trade, in week {n(6)}: Woody's World got Brian Robinson Jr. and {n(48.06)} starter "
                                f"points from him after it.", n, ["Woody's World"], ["Brian Robinson Jr."])
    n = Nums()
    other = fact("M11.other", f"Pukachu scored {n(101.5)} that week.", n, ["Pukachu"], [])
    n = Nums()
    count = fact("M11.count", f"Woody's World made {n(1)} trade.", n, ["Woody's World"], [])
    return CardFacts("M11", "Your trades", [count, trade], {}), CardFacts("M12", "Ride or die", [other], {})


def _out(*texts: str, ids: tuple[str, ...] = ("M11.trade.1",)) -> WriterOut:
    title, *rest = texts
    return WriterOut(sentences=[Sentence(text=title, fact_ids=[]),
                                *(Sentence(text=text, fact_ids=list(ids)) for text in rest)])


def _passed(count: int) -> VerifyOut:
    return VerifyOut(verdicts=[Verdict(index=i, supported=True, reason="in the facts") for i in range(count)])


def _write(*answers):
    writer = FakeWriter(list(answers))
    card, other = _cards()
    run = write_deck(TEAM, [card, other], season_fact(2025, "Cornerstone League", 14, 17),
                     partial(claude_call, writer=writer))
    return run.cards[0], writer


def test_a_title_of_6_words_and_a_text_of_30_words_pass_and_one_more_word_fails():
    text = " ".join(["word"] * TEXT_WORDS)
    assert card_failures(_out(" ".join(["Title"] * TITLE_WORDS), text)) == []
    assert card_failures(_out(" ".join(["Title"] * (TITLE_WORDS + 1)), text)) == [
        "[0] the title has 7 words; the limit is 6"]
    assert card_failures(_out("Title", text + " more")) == ["[1] the text has 31 words; the limit is 30"]


@pytest.mark.parametrize("card_id", ["L4", "L5", "L9", "L14", "M9", "M15"])
def test_a_card_with_a_visual_that_fills_the_card_has_a_text_of_14_words_or_fewer(card_id):
    card = CardFacts(card_id, "A theme", [], {})
    assert text_words(card_id) == 14
    ids = ("L5.upset.count",)
    assert card_failures(_out("Title", " ".join(["word"] * 14), ids=ids), card) == []
    assert card_failures(_out("Title", " ".join(["word"] * 15), ids=ids), card) == [
        "[1] the text has 15 words; the limit is 14"]
    assert card_failures(_out("Title", " ".join(["word"] * 19)), CardFacts("L3", "A theme", [], {})) == []


def test_the_writer_gets_the_word_limit_of_a_short_card_with_its_title(managers):
    cards = manager_cards(next(iter(managers.values())))
    sheet = deck_sheet(cards, season_fact(2025, "Cornerstone League", 14, 17))
    limits = {chapter.key: chapter.max_words for chapter in sheet.chapters}
    assert limits["M5"] == limits["M9"] == TITLE_WORDS + 14
    assert limits["M1"] is None


def test_the_text_of_the_luck_card_says_wins_if_you_played_everyone(managers):
    m5 = _manager_cards(managers, "dkim475")["M5"]
    assert text_words("M5") == 14
    said = "You won 6. Wins if you played everyone: 7.91."
    assert card_failures(_out("Title", said, ids=("M5.everyone",)), m5) == []
    assert card_failures(_out("Title", "You won 6. Your scores earned 7.91 wins.", ids=("M5.everyone",)), m5) == [
        '[1] the text does not say "Wins if you played everyone"; say it with the wins of M5.everyone']
    out = _out("The schedule had other plans", said, ids=("M5.everyone",))
    writer = FakeWriter([out, _passed(2)])
    run = write_deck(TEAM, [m5], season_fact(2025, "Cornerstone League", 14, 17), partial(claude_call, writer=writer))
    assert run.cards[0].card.text == said and not run.cards[0].card.template
    assert '"Wins if you played everyone"' in str(writer.calls[0])


def test_the_template_text_of_the_luck_card_says_wins_if_you_played_everyone(managers):
    m5 = _manager_cards(managers, "dkim475")["M5"]
    assert template_card(m5).text == "Woody's World won 6. Wins if you played everyone: 7.91."


def test_a_kickoff_time_in_the_title_fails_because_a_title_says_what_happened():
    assert card_failures(_out("Week 8, 4:25", "They lost.")) == [
        "[0] the title has the clock time 4:25; say what happened, and put the time in the text with its kickoff"]


def test_a_clock_time_in_the_text_needs_its_kickoff_in_the_same_sentence():
    assert card_failures(_out("The lead that slipped", "At the Sunday 4:25 pm kickoff, they led by 30.")) == []
    assert card_failures(_out("The lead that slipped", "They led by 30 at 4:25.")) == [
        "[1] the clock time 4:25 stands alone; say which kickoff it is, such as \"at the Sunday 4:25 pm kickoff\""]


def test_the_title_of_your_title_card_never_repeats_the_award_name(managers):
    m14 = _manager_cards(managers, "bkwon")["M14"]
    assert card_failures(_out("Always working the phones", "They made 9 trades."), m14) == []
    assert card_failures(_out("Most trades in the league", "They made 9 trades."), m14) == [
        ("[0] the title repeats the award name \"The most trades\"; say what the award means for this team, in your "
         "own words")]


def test_a_sentence_with_3_numbers_fails_and_a_name_with_a_digit_is_no_number(managers):
    assert card_failures(_out("The long season", "They went 9-5, scored 1,623, and won 7.")) == [
        "[1] the sentence holds 3 numbers; the limit is 2"]
    l2 = _manager_cards(managers, "bkwon")["M14"]._replace(facts=[fact("X", "Tet2 Holiday won.", Nums(),
                                                                         ["Tet2 Holiday"], [])])
    assert card_failures(_out("The long season", "Tet2 Holiday went 9-5 and scored 1,623."), l2) == []


def test_the_close_calls_card_says_1_game_not_1_games(managers):
    m4 = _manager_cards(managers, "bkwon")["M4"]
    assert m4.facts[0].text == "Super Lamario Bros won 1 game and lost 4 by less than 10 points."


def test_a_title_that_a_card_before_it_in_the_deck_holds_fails_the_card():
    out = _out("The phones never stopped.", "They made 9 trades.")
    assert card_failures(out, None, ["The busy desk", "The phones never stopped"]) == [
        ("[0] the title \"The phones never stopped.\" is the title of a card before it in the deck; write a title "
         "of its own")]
    assert card_failures(out, None, ["The busy desk"]) == []


def test_the_writer_of_a_deck_gives_each_card_a_title_that_no_card_before_it_holds():
    writer = FakeWriter([_out("The trade", "Woody's World got 48.06 starter points from it."), _passed(2),
                         _out("THE TRADE", "Pukachu scored 101.5 that week.", ids=("M11.other",)),
                         _out("The other side", "Pukachu scored 101.5 that week.", ids=("M11.other",)), _passed(2)])
    run = write_deck(TEAM, list(_cards()), season_fact(2025, "Cornerstone League", 14, 17),
                     partial(claude_call, writer=writer))
    assert [written.card.title for written in run.cards] == ["The trade", "The other side"]
    assert "is the title of a card before it in the deck" in str(writer.calls[3].content)


def test_a_banned_word_fails_the_card_so_the_writer_fixes_it_at_once():
    assert card_failures(_out("The close ones", "A loss by 1 decided it.")) == ["[1] banned word 'decided'"]


def test_a_number_word_fails_the_card_so_the_writer_writes_digits():
    assert card_failures(_out("Two arms off the wire", "They added 24.")) == [
        "[0] the number word 'Two' is not in the facts; write the number as digits"]


def test_a_length_of_time_that_no_fact_gives_fails_the_card():
    assert card_failures(_out("Near the top all year", "They went 8-6.")) == [
        "[0] the length of time 'all year' is in no fact; say only what the facts give"]


def test_the_card_call_asks_the_writer_again_with_the_failures_before_it_gives_up(managers):
    m14 = _manager_cards(managers, "bkwon")["M14"]
    answers = [_out("One two three four five six seven", "They made 9 trades."),
               _out("Always working the phones", "They made 9 trades.")]
    users: list[str] = []

    def call(system, user, output_model):
        users.append(user)
        return answers.pop(0)

    out = card_call(call, [], m14)("system", "user", WriterOut)
    assert isinstance(out, WriterOut)
    assert out.sentences[0].text == "Always working the phones"
    assert users[0] == "user"
    assert "[0] the title has 7 words; the limit is 6" in users[1]

    answers = [_out("One two three four five six seven", "x."), _out("One two three four five six seven", "x.")]
    with pytest.raises(WriterError, match="the title has 7 words"):
        card_call(call, [], m14)("system", "user", WriterOut)


def test_a_card_that_passes_the_checks_keeps_its_title_and_its_text():
    written, writer = _write(_out("The trade.", "Week 6. Woody's World got 48.06 starter points from it."),
                             _passed(2))
    assert (written.card.title, written.card.text, written.card.template) == (
        "The trade", "Week 6. Woody's World got 48.06 starter points from it.", False)
    system = writer.calls[0].system or ""
    assert "narrator of a sports film" in system
    assert "group chat" not in system


def test_a_player_named_brian_keeps_his_name():
    written, _ = _write(_out("The trade", "Brian Robinson Jr. gave Woody's World 48.06 starter points."), _passed(2))
    assert not written.card.template


@pytest.mark.parametrize("text", [
    "Woody's World got 49.06 starter points from it.",
    "Pukachu watched Woody's World take 48.06 starter points.",
    "Brian made the trade, and Woody's World got 48.06 starter points.",
    "Another rival watched Woody's World take 48.06 starter points.",
    "Woody's World got 48.06 starter points from Advisor.",
])
def test_a_text_with_a_number_or_a_name_outside_the_facts_or_a_banned_word_fails_and_takes_the_template(text):
    written, writer = _write(_out("The trade", text), _out("The trade", text))
    assert written.card.template
    assert written.card.title == "Your trades"
    assert written.card.text.startswith("Woody's World made 1 trade.")
    assert [call.output_model for call in writer.calls[:2]] == [WriterOut, WriterOut]


def test_a_title_over_6_words_goes_back_to_the_writer_as_feedback():
    long_title = _out("The trade that changed the whole season", "Woody's World got 48.06 starter points.")
    written, writer = _write(long_title, _out("The trade", "Woody's World got 48.06 starter points."), _passed(2))
    assert not written.card.template
    assert "the title has 7 words; the limit is 6" in str(writer.calls[1].content)


def test_two_failed_writes_give_the_template_text_and_the_review_names_the_card(league, managers):
    league_run, manager_runs = write_decks(league, managers, partial(claude_call, writer=FakeWriter()), workers=1)
    decks = [league_run, *manager_runs]
    assert all(written.card.template for run in decks for written in run.cards)
    wrapped = wrapped_of(2025, "Cornerstone League", league_run, manager_runs)
    review = review_text(wrapped, decks, "claude -p", "make wrapped-publish CLIENT=cpc SEASON=2025")
    assert "Writer: claude -p." in review
    assert f"Template cards: {len(template_cards(decks))}." in review
    assert "- the league deck L1" in review


def test_the_league_deck_of_cpc_2025_has_14_cards_and_each_manager_deck_has_the_cards_that_always_show(
        league, managers):
    assert [card.id for card in league_cards(league, managers)] == [*(f"L{n}" for n in range(1, 13)), "L14", "L13"]
    for m in managers.values():
        assert set(ALWAYS) <= {card.id for card in manager_cards(m)}
    woody = next(m for m in managers.values() if m.team.manager == "dkim475")
    assert [card.id for card in manager_cards(woody)] == [
        "M1", "M2", "M3", "M4", "M8", "M5", "M6", "M7", "M9", "M10", "M11", "M12", "M13", "M14"]


def test_each_template_card_fits_the_word_limits(league, managers):
    cards = [*league_cards(league, managers), *(c for m in managers.values() for c in manager_cards(m))]
    for card in cards:
        template = template_card(card)
        assert len(template.title.split()) <= TITLE_WORDS, card.id
        assert 0 < len(template.text.split()) <= text_words(card.id), card.id


def test_each_stat_of_a_title_has_a_name():
    assert set(STAT_NAMES) == set(TITLES)
    assert STAT_NAMES["luck"] == "as its luck score, the mean of its 4 luck factor ranks"


def test_the_wrapped_file_holds_the_league_deck_and_each_manager_deck(league, managers, tmp_path):
    league_run, manager_runs = write_decks(league, managers, partial(claude_call, writer=FakeWriter()), workers=1)
    out = write_wrapped(wrapped_of(2025, "Cornerstone League", league_run, manager_runs), tmp_path)
    back = read_wrapped(tmp_path)
    assert out.name == "wrapped.json"
    assert (back.season, back.card_seconds, back.league.team) == (2025, 8, None)
    assert [card.id for card in back.league.cards] == [*(f"L{n}" for n in range(1, 13)), "L14", "L13"]
    assert len(back.managers) == 12
    woody = next(deck for deck in back.managers if deck.team and deck.team.manager == "dkim475")
    m1 = woody.cards[0]
    assert (m1.id, m1.data["wins"], m1.data["losses"]) == ("M1", 6, 8)
    assert back.league.cards[13].data[0]["title"]


def test_the_largest_prompt_of_each_deck_stays_under_120000_characters(league, managers):
    league_run, manager_runs = write_decks(league, managers, partial(claude_call, writer=FakeWriter()), workers=1)
    largest = max(run.largest_prompt for run in [league_run, *manager_runs])
    assert 0 < largest < PROMPT_LIMIT


def _manager_cards(managers, manager: str) -> dict[str, CardFacts]:
    m = next(m for m in managers.values() if m.team.manager == manager)
    return {card.id: card for card in manager_cards(m)}


def test_the_playoff_card_of_bkwon_names_the_game_for_7th_place_of_the_toilet_bowl(managers):
    m13 = _manager_cards(managers, "bkwon")["M13"]
    assert [f.text for f in m13.facts] == [
        "Super Lamario Bros was the 7th seed and played in the toilet bowl.",
        ("In week 15 of the toilet bowl, Super Lamario Bros beat Worst Chase Scenario 142.8 to 101.4. Worst Chase "
         "Scenario went on toward last place."),
        "In week 16, Super Lamario Bros lost to Woody's World 94.54 to 137.96. It was the game for 7th place.",
        "Super Lamario Bros finished 8th.",
    ]


def test_the_bottom_card_names_the_last_game_as_the_game_for_11th_place(league, managers):
    l12 = next(card for card in league_cards(league, managers) if card.id == "L12")
    assert l12.facts[-3].text == ("In week 17, toot toot lost to Hooked on BoNix 66.5 to 102.9. It was the game for "
                                  "11th place.")


def test_the_last_card_of_a_manager_tells_what_its_title_means_and_never_uses_the_word_title(managers):
    for m in managers.values():
        m14 = _manager_cards(managers, m.team.manager)["M14"]
        assert m14.theme == "Your title"
        assert all("title" not in f.text for f in m14.facts), m.team.manager
    m14 = _manager_cards(managers, "bkwon")["M14"]
    assert [f.text for f in m14.facts] == [
        ("Super Lamario Bros had 9 trades, the most trades in the league, against a league average of 3.5. No stat "
         "of Super Lamario Bros stood further from the league average."),
        "Super Lamario Bros went 7-7 in the regular season, the 7th seed, and finished 8th of 12.",
    ]


def test_the_title_card_gives_the_rank_that_its_title_names(managers):
    bijan = next(m for m in managers.values() if m.team.team == "To Infinity and Bijan")
    m14 = _manager_cards(managers, bijan.team.manager)["M14"]
    assert m14.facts[0].text.startswith(
        "To Infinity and Bijan had 213.88 points on the bench, the 2nd most points on the bench in the league,")
    assert "2" in m14.facts[0].numbers


def test_each_bad_break_fact_names_its_week_so_a_sentence_can_cite_it_alone(managers):
    fridge = next(m for m in managers.values() if m.team.team == "Lil Fridge")
    m6 = {f.id: f for f in _manager_cards(managers, fridge.team.manager)["M6"].facts}
    assert m6["M6.w1.upset"].text.startswith("In week 1, Lil Fridge was the favorite")
    assert "1" in m6["M6.w1.upset"].numbers


def test_the_bad_breaks_card_leads_with_the_leader_and_ends_with_the_worst_bad_break(league, managers):
    l4 = next(card for card in league_cards(league, managers) if card.id == "L4")
    assert [f.id for f in l4.facts] == [
        "L4.most", "L4.key", "L4.worst", "L4.worst.margin", "L4.worst.collapse", "L4.worst.left", "L4.worst.upset"]
    assert l4.facts[0].text == "Woody's World had 7 bad breaks, the most in the league."
    assert l4.facts[2].text.startswith("The worst bad break of the season: In week 12, Pukachu lost to")
    assert template_card(l4).text == "Woody's World had 7 bad breaks, the most in the league."
    assert [row["count"] for row in l4.data["teams"]] == [7, 6, 6, 5, 5, 5, 4, 4, 3, 3, 3, 2]


def test_each_fact_of_the_upsets_card_holds_upset_and_no_fact_names_a_player(league, managers):
    l5 = next(card for card in league_cards(league, managers) if card.id == "L5")
    assert l5.theme == "Upsets"
    assert [f.id for f in l5.facts] == ["L5.upset.count", "L5.upset.wins", "L5.upset.losses", "L5.upset",
                                        "L5.upset.gap"]
    assert all(".upset" in f.id for f in l5.facts)
    assert all(not f.players for f in l5.facts)
    assert "33" in l5.facts[0].numbers
    assert l5.facts[1].text == "TOP HEAVY won 6 games as the underdog, the most upset wins in the league."
    assert l5.facts[2].text == "Woody's World lost 5 games as the favorite, the most upset losses in the league."
    assert template_card(l5).text == "The regular season had 33 upsets, wins by the team with the smaller projection."
    assert (l5.data["wins"]["count"], l5.data["losses"]["count"]) == (6, 5)


def test_the_text_of_the_upsets_card_cites_the_count_of_upsets(league, managers):
    l5 = next(card for card in league_cards(league, managers) if card.id == "L5")
    biggest = _out("Upsets everywhere", "Hooked on BoNix beat Woody's World, 101.52 to 101.38.", ids=("L5.upset",))
    assert card_failures(biggest, l5) == ["[1] the text does not give the count of upsets; cite L5.upset.count"]
    counted = _out("Upsets everywhere", "The season had 33 upsets.", ids=("L5.upset.count",))
    assert card_failures(counted, l5) == []


def test_the_writer_gets_the_word_limit_of_14_for_the_bad_breaks_and_the_upsets_cards(league, managers):
    sheet = deck_sheet(league_cards(league, managers), season_fact(2025, "Cornerstone League", 14, 17))
    limits = {chapter.key: chapter.max_words for chapter in sheet.chapters}
    assert limits["L4"] == limits["L5"] == TITLE_WORDS + 14
    assert limits["L6"] is None

def test_the_luck_card_leads_with_the_luck_rank_and_says_wins_if_you_played_everyone(managers):
    m5 = _manager_cards(managers, "dkim475")["M5"]
    assert m5.theme == "Your luck"
    texts = {f.id: f.text for f in m5.facts}
    assert list(texts)[:6] == ["M5.everyone", "M5.rank", "M5.against", "M5.opponents", "M5.starts", "M5.schedule"]
    assert texts["M5.rank"] == "Woody's World was 12th of 12 in the luck rank, from 4 factors."
    assert texts["M5.opponents"] == ("The opponents of Woody's World scored 57.46 points under their projections in "
                                     "all, the 9th luckiest of 12.")
    assert texts["M5.everyone"] == "Woody's World won 6. Wins if you played everyone: 7.91."
    assert texts["M5.schedule"] == ("By its scores each week, Woody's World earned 7.91 wins against everyone, and it won "
                                    "6 head-to-head. That gap was the 12th luckiest of 12.")
    assert not any("all-play" in text.lower() for text in texts.values())


def test_the_title_card_of_a_luck_title_gives_the_luck_rank(managers):
    woody = next(m for m in managers.values() if m.team.manager == "dkim475")
    unlucky = woody.title.model_copy(update={"stat": "luck", "label": "The 2nd unluckiest team", "value": 8.5,
                                             "rank": 2, "luck_rank": 11})
    m14 = manager_cards(woody.model_copy(update={"title": unlucky}))[-1]
    assert m14.facts[0].text.startswith(
        "Woody's World was 11th of 12 in the luck rank, the 2nd unluckiest team in the league.")


def test_the_luck_card_of_the_league_names_the_2_luckiest_and_the_2_unluckiest_teams(league, managers):
    l14 = next(card for card in league_cards(league, managers) if card.id == "L14")
    assert l14.theme == "The luck of the league"
    assert [f.text for f in l14.facts[:4]] == [
        "Super Lamario Bros was the luckiest team in the league, 1st of 12 in the luck rank.",
        "Lieutenant Dan's Legs was the 2nd luckiest team in the league, 2nd of 12 in the luck rank.",
        "Worst Chase Scenario was the 2nd unluckiest team in the league, 11th of 12 in the luck rank.",
        "Woody's World was the unluckiest team in the league, 12th of 12 in the luck rank."]
    assert [row["rank"] for row in l14.data["rows"]] == [1, 2, 11, 12]


def test_the_draft_card_of_a_manager_gives_the_grade_and_its_4_picks(managers):
    m9 = _manager_cards(managers, "dkim475")["M9"]
    assert [f.id for f in m9.facts] == ["M9.grade", "M9.best.1", "M9.best.2", "M9.worst.1", "M9.worst.2"]
    assert m9.facts[0].text == ("The draft: Woody's World got the draft grade F, 11th of 12. Its picks scored 266.31 "
                                "fewer starter points than their prices usually buy in this league.")
    assert "356.9 starter points" in m9.facts[1].text and "174.5 more" in m9.facts[1].text
    assert m9.facts[3].text == ("A pick that missed: Woody's World drafted Joe Burrow for $24. He scored 15.9 starter "
                                "points for Woody's World, 156.7 fewer than that price usually buys in this league.")
    assert m9.data["grade"] == "F" and len(m9.data["best"]) == len(m9.data["worst"]) == 2


def test_the_median_card_and_the_median_line_of_the_season_card_show_only_in_a_median_season(sample, managers):
    assert all("M15" not in [c.id for c in manager_cards(m)] for m in managers.values())
    woody = _manager_cards(managers, "dkim475")
    assert "M1.median" not in [f.id for f in woody["M1"].facts]
    settings = sample.league.settings.model_copy(update={"league_average_match": 1})
    season = season_of(sample.model_copy(update={"league": sample.league.model_copy(update={"settings": settings})}))
    median = manager_facts(season)
    cards = _manager_cards(median, "dkim475")
    assert [c.id for c in manager_cards(next(m for m in median.values() if m.team.manager == "dkim475"))][:3] == [
        "M1", "M15", "M2"]
    m1 = {f.id: f.text for f in cards["M1"].facts}
    assert m1["M1.median"] == "Woody's World went 6-8 head-to-head and 7-7 in the median games."
    m15 = {f.id: f.text for f in cards["M15"].facts}
    assert cards["M15"].theme == "The median game"
    assert m15["M15.seed"] == "Woody's World was the 7th seed. Without the median game, it would have been the 9th seed."
    assert m15["M15.split"].startswith("Woody's World had 1 lucky win, head-to-head wins")
    assert m15["M15.week"] == ("The median game helped Woody's World the most in week 12: Woody's World lost to Lil "
                               "Fridge with 118.72, over the week median of 102.16, so it won the median game.")
    fridge = {f.id: f.text for f in _manager_cards(median, "TeamJu")["M15"].facts}
    assert fridge["M15.week"].startswith("The median game hurt Lil Fridge the most in week 10:")
    assert "M15.week" not in {f.id for f in _manager_cards(median, "wsh5022")["M15"].facts}


def test_the_trades_card_gives_only_the_trade_that_its_hero_shows(league, managers):
    l11 = next(card for card in league_cards(league, managers) if card.id == "L11")
    assert [f.id for f in l11.facts] == ["L11.count", "L11.year"]


def test_the_moves_and_trades_cards_give_only_what_their_rows_show(managers):
    for m in managers.values():
        cards = _manager_cards(managers, m.team.manager)
        m10 = [f.id for f in cards["M10"].facts]
        assert len([i for i in m10 if i.startswith("M10.best")]) <= 1
        worst = [i for i in m10 if i.startswith("M10.worst")]
        assert len(worst) <= (0 if "M10.got_away" in m10 else 1)
        if "M11" in cards:
            assert len([f for f in cards["M11"].facts if f.id.startswith("M11.trade")]) == 1


def test_the_draft_card_gives_the_steal_and_the_bust_of_its_hero_and_the_best_and_the_worst_draft(league, managers):
    l9 = next(card for card in league_cards(league, managers) if card.id == "L9")
    assert [f.id for f in l9.facts] == ["L9.steal.1", "L9.bust.1", "L9.best_draft", "L9.worst_draft"]
    assert l9.facts[2].text == ("The best draft: To Infinity and Bijan got the draft grade A, 1st of 12. Its picks "
                                "scored 527.03 more starter points than their prices usually buy in this league.")
    assert l9.facts[3].text.startswith("The worst draft: TOP HEAVY got the draft grade F, 12th of 12.")
    steal, bust = l9.data["steals"][0], l9.data["busts"][0]
    assert steal["player"]["name"] in l9.facts[0].text and bust["player"]["name"] in l9.facts[1].text


def test_the_projections_card_gives_only_the_rows_of_its_chart(league, managers):
    l10 = next(card for card in league_cards(league, managers) if card.id == "L10")
    assert [f.id for f in l10.facts] == ["L10.surprise.1", "L10.surprise.2", "L10.letdown.1", "L10.letdown.2"]
    names = [g["player"]["name"] for g in [*l10.data["surprises"][:2], *l10.data["letdowns"][:2]]]
    assert all(name in f.text for name, f in zip(names, l10.facts, strict=True))


def test_the_awards_card_leads_in_and_keeps_one_title_for_each_manager_in_its_data(league, managers):
    l13 = next(card for card in league_cards(league, managers) if card.id == "L13")
    assert [f.text for f in l13.facts] == [
        "Each of the 12 managers takes one title: the stat that set the team furthest from the league average."]
    assert len(l13.data) == 12
    assert {row["title"] for row in l13.data} == {m.title.label for m in managers.values()}


def test_the_season_in_numbers_writes_large_totals_as_a_person_reads_them(league, managers):
    l1 = next(card for card in league_cards(league, managers) if card.id == "L1")
    texts = " ".join(f.text for f in l1.facts)
    assert "The teams scored 20,518 points in all." in texts
    assert "for $1,084 and lost 155. They bid $1,872 in all." in texts
    assert season_fact(2025, "Cornerstone League", 14, 17).text.startswith("These cards tell the 2025 season")


def _published(*cards: CardFacts) -> Deck:
    return Deck(team=TEAM, cards=[Card(id=card.id, title=f"Old title of {card.id}", text=f"Old text of {card.id}.",
                                       template=False, data=card.data) for card in cards])


def test_only_a_new_card_a_card_with_changed_data_or_a_named_card_is_written_again():
    trades, ride = _cards()
    deck = _published(trades, ride)
    assert changed_cards([trades, ride], deck) == set()
    assert changed_cards([trades, ride], deck, also=["M12"]) == {"M12"}
    moved = trades._replace(data={"week": 7})
    assert changed_cards([moved, ride], deck) == {"M11"}
    assert changed_cards([trades], Deck(team=TEAM, cards=[])) == {"M11"}


def test_a_new_field_that_holds_none_is_no_change_but_a_new_field_with_a_value_is():
    trades, ride = _cards()
    deck = _published(trades._replace(data={"week": 6}), ride)
    assert changed_cards([trades._replace(data={"week": 6, "median": None}), ride], deck) == set()
    assert changed_cards([trades._replace(data={"week": 6, "median": {"wins": 7}}), ride], deck) == {"M11"}


def test_writing_one_card_again_keeps_the_title_and_the_text_of_each_other_card():
    trades, ride = _cards()
    writer = FakeWriter([_out("The trade.", "Week 6. Woody's World got 48.06 starter points from it."), _passed(2)])
    run = rewrite_deck(_published(trades, ride), [trades, ride], season_fact(2025, "Cornerstone League", 14, 17),
                       partial(claude_call, writer=writer), ["M11"])
    assert [(w.card.id, w.card.title, w.card.text) for w in run.cards] == [
        ("M11", "The trade", "Week 6. Woody's World got 48.06 starter points from it."),
        ("M12", "Old title of M12", "Old text of M12.")]
    assert run.cards[1].results == []


def test_writing_a_card_again_drops_a_card_that_the_facts_no_longer_give():
    trades, ride = _cards()
    run = rewrite_deck(_published(trades, ride), [trades], season_fact(2025, "Cornerstone League", 14, 17),
                       partial(claude_call, writer=FakeWriter([])), [])
    assert [w.card.id for w in run.cards] == ["M11"]


def test_a_card_written_again_never_takes_the_title_of_another_card_of_the_deck():
    trades, ride = _cards()
    writer = FakeWriter([_out("Old title of M12.", "Week 6. Woody's World got 48.06 starter points from it."),
                         _out("The trade.", "Week 6. Woody's World got 48.06 starter points from it."), _passed(2)])
    run = rewrite_deck(_published(trades, ride), [trades, ride], season_fact(2025, "Cornerstone League", 14, 17),
                       partial(claude_call, writer=writer), ["M11"])
    assert run.cards[0].card.title == "The trade"
