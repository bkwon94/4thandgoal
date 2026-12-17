"""
Tests of the text of each card of Wrapped, on the saved Sleeper sample of cpc 2025. The writer is the FakeWriter of
the pipeline tests, so no test calls Claude.
"""
from functools import partial

import pytest
from fakes import FakeWriter

from facts.tokens import Nums, fact
from facts.writer import claude_call
from league.models import Sentence, Verdict, VerifyOut, WriterOut
from wrapped.league_facts import league_facts
from wrapped.manager_facts import TITLES, manager_facts
from wrapped.prose import (
    STAT_NAMES,
    TEXT_WORDS,
    TITLE_WORDS,
    CardFacts,
    card_failures,
    league_cards,
    manager_cards,
    season_fact,
    write_deck,
    write_decks,
)
from wrapped.published import read_wrapped, review_text, template_cards, wrapped_of, write_wrapped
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
    from wrapped.prose import template_card
    cards = [*league_cards(league, managers), *(c for m in managers.values() for c in manager_cards(m))]
    for card in cards:
        template = template_card(card)
        assert len(template.title.split()) <= TITLE_WORDS, card.id
        assert 0 < len(template.text.split()) <= TEXT_WORDS, card.id


def test_each_stat_of_a_title_has_a_name():
    assert set(STAT_NAMES) == set(TITLES)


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
