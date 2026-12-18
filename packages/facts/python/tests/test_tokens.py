"""
Tests for the fact tokens: the page form of a number, the numbers that Nums records, and the number tokens.
The verifier matches each sentence number to these records, so a missed number fails a true sentence.
"""
from facts.tokens import NUMBER_TOKEN, Nums, fact, fmt
from facts.verifier import normalize_number, number_failures


def test_fmt_writes_the_shortest_two_decimal_form():
    assert [fmt(106.8), fmt(21.0), fmt(8.125), fmt(-3.456)] == ["106.8", "21", "8.13", "-3.46"]


def test_a_fact_carries_every_number_as_the_page_shows_it():
    n = Nums()
    text = f"Team A scored {n(118.40)} to go {n.record(5, 2)}, {n.ord(3)} in the league."
    built = fact("ST.1", text, n, teams=["Team A"], players=[])
    assert built.text == "Team A scored 118.4 to go 5-2, 3rd in the league."
    assert built.numbers == ["118.4", "5", "2", "5-2", "3"]


def test_nums_text_rewrites_decimals_and_records_the_parts_of_a_record():
    n = Nums()
    assert n.text("won 33-30 with 12.50 points, a -4 swing") == "won 33-30 with 12.5 points, a -4 swing"
    assert n.seen == ["33-30", "33", "30", "12.5", "-4", "4"]


def test_the_number_token_keeps_a_record_and_a_negative_number_whole():
    assert NUMBER_TOKEN.findall("a 9-7 record, a -2.5 gap, and 87 points") == ["9-7", "-2.5", "87"]


def test_the_number_token_keeps_a_total_with_commas_whole():
    assert NUMBER_TOKEN.findall("$1,084 for 20,518 points in weeks 1, 2") == ["1,084", "20,518", "1", "2"]
    assert NUMBER_TOKEN.findall("They bid $1,872. Pukachu scored 1,622.8.") == ["1,872", "1,622.8"]


def test_nums_of_totals_rounds_a_total_of_1000_or_more_and_groups_its_thousands():
    n = Nums(totals=True)
    assert [n(20517.58), n(1084), n(1292.5), n(999.99), n(12)] == ["20,518", "1,084", "1,293", "999.99", "12"]


def test_a_grouped_total_in_a_sentence_matches_the_exact_total_of_its_fact():
    n = Nums(totals=True)
    built = fact("L1.points", f"The teams scored {n(20517.58)} points in all.", n, [], [])
    assert built.text == "The teams scored 20,518 points in all."
    cited = {normalize_number(x) for x in built.numbers}
    assert number_failures("They scored 20,518 points.", cited, built.text) == []
    assert number_failures("The teams scored 20,518.", cited, built.text) == []
    assert number_failures("They scored 20518 points.", cited, built.text) == []
    assert number_failures("They scored 20,517 points.", cited, built.text) == ["number 20,517 is not in the cited facts"]
    assert number_failures("They scored 20517.58 points.", cited, built.text) == [
        "number 20517.58 is not in the cited facts"]
