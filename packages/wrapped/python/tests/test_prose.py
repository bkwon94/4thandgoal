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
    league_cards,
    manager_cards,
    rewrite_deck,
    season_fact,
    template_card,
    write_deck,
    write_decks,
)
from wrapped.published import Card, Deck, read_wrapped, review_text, template_cards, wrapped_of, write_wrapped
from wrapped.season import Season, Team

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


def test_the_league_deck_of_cpc_2025_has_13_cards_and_each_manager_deck_has_the_cards_that_always_show(
        league, managers):
    assert [card.id for card in league_cards(league, managers)] == [f"L{n}" for n in range(1, 14)]
    for m in managers.values():
        assert set(ALWAYS) <= {card.id for card in manager_cards(m)}


def test_each_template_card_fits_the_word_limits(league, managers):
    cards = [*league_cards(league, managers), *(c for m in managers.values() for c in manager_cards(m))]
    for card in cards:
        template = template_card(card)
        assert len(template.title.split()) <= TITLE_WORDS, card.id
        assert 0 < len(template.text.split()) <= TEXT_WORDS, card.id


def test_each_stat_of_a_title_has_a_name():
    assert set(STAT_NAMES) == set(TITLES)
    assert STAT_NAMES["luck"] == "more wins than its scores earned"


def test_the_wrapped_file_holds_the_league_deck_and_each_manager_deck(league, managers, tmp_path):
    league_run, manager_runs = write_decks(league, managers, partial(claude_call, writer=FakeWriter()), workers=1)
    out = write_wrapped(wrapped_of(2025, "Cornerstone League", league_run, manager_runs), tmp_path)
    back = read_wrapped(tmp_path)
    assert out.name == "wrapped.json"
    assert (back.season, back.card_seconds, back.league.team) == (2025, 8, None)
    assert [card.id for card in back.league.cards] == [f"L{n}" for n in range(1, 14)]
    assert len(back.managers) == 12
    woody = next(deck for deck in back.managers if deck.team and deck.team.manager == "dkim475")
    m1 = woody.cards[0]
    assert (m1.id, m1.data["wins"], m1.data["losses"]) == ("M1", 6, 8)
    assert back.league.cards[12].data[0]["title"]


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


def test_the_bad_breaks_card_leads_with_the_game_of_its_chart(league, managers):
    l4 = next(card for card in league_cards(league, managers) if card.id == "L4")
    assert l4.data["worst"]["team"]["team"] == "Pukachu"
    assert l4.facts[0].text.startswith("The worst bad break of the season: In week 12, Pukachu lost to")
    assert [f.id for f in l4.facts][-2:] == ["L4.most", "L4.key"]
    assert template_card(l4).text.startswith("The worst bad break of the season: In week 12, Pukachu lost to")


def test_the_luck_card_says_wins_if_you_played_everyone(managers):
    m5 = _manager_cards(managers, "dkim475")["M5"]
    assert m5.facts[0].text == "Wins if you played everyone: Woody's World went 87-67."


def test_the_title_card_of_the_luckiest_team_says_how_many_more_wins_than_its_scores_earned(managers):
    fridge = next(m for m in managers.values() if m.team.team == "Lil Fridge")
    assert fridge.title.label == "The luckiest team"
    m14 = _manager_cards(managers, fridge.team.manager)["M14"]
    assert m14.facts[0].text.startswith(
        "Lil Fridge had 2.73 more wins than its scores earned, the luckiest team in the league,")
    unlucky = fridge.title.model_copy(update={"label": "The 2nd unluckiest team", "value": -1.5, "rank": 2})
    m14 = manager_cards(fridge.model_copy(update={"title": unlucky}))[-1]
    assert m14.facts[0].text.startswith(
        "Lil Fridge had 1.5 fewer wins than its scores earned, the 2nd unluckiest team in the league,")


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


def test_the_draft_card_gives_only_the_steal_and_the_bust_that_its_hero_shows(league, managers):
    l9 = next(card for card in league_cards(league, managers) if card.id == "L9")
    assert [f.id for f in l9.facts] == ["L9.steal.1", "L9.bust.1"]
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
