"""
Checks every blurb sentence against its cited facts, in code, with a second Claude call, and with a Jev check that logs.
A failed blurb is rewritten once with feedback, then replaced by a template sentence.
"""
import logging
import re
import string
from collections.abc import Collection, Sequence
from pathlib import Path
from typing import cast

import anthropic
from pydantic import ValidationError

from facts.chapters import RANKINGS_CHAPTER, two_team_chapter
from facts.jev_check import jev_check
from facts.names import last_name
from facts.tokens import NUMBER_TOKEN
from facts.writer import (
    CHECK_ERRORS,
    DEFAULT_PROMPTS,
    PROMPT_FILES,
    ClaudeCall,
    RefusalError,
    WriterError,
    load_prompt,
    template_blurb,
    with_terms,
    write_blurb,
)
from league.jev_port import Jev, JevError
from league.models import (
    Blurb,
    Chapter,
    FactSheet,
    JevCheck,
    Verdict,
    VerifyOut,
    VerifyResult,
)

log = logging.getLogger(__name__)

DECIDED_WORDS = ["decided", "decider", "decide"]
GATED_WORDS: list[tuple[list[str], tuple[str, ...]]] = [
    (DECIDED_WORDS + ["won it", "blew it"], (".driver",)),
    (["upset"], (".upset",)),
    (["recent add", "waiver add", "free agent add", "new pickup"], (".move.", "W.adds")),
    (["lucky"], (".move.", "W.adds", "AW.lucky")),
    (["unlucky"], ("AW.unlucky",)),
    (["because", "thanks to", "cost", "sank", "carried"], (".driver", ".swing", ".dropswing")),
]
ONCE_PER_PAGE_WORDS = ["lucky", "unlucky"]
AWARD_WORDS = {"lucky": "AW.lucky", "unlucky": "AW.unlucky"}
AWARDS_CHAPTER = "awards"
NUMBER_WORDS = [
    "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven",
    "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen",
    "nineteen", "twenty", "dozen",
]
SENTENCE_NUMBER_LIMIT = 2
CLOCK = re.compile(r"\d+:\d{2}\b")
REACTION_WORD_LIMIT = 8
WHICH_TAIL = re.compile(r",\s*which\b", re.IGNORECASE)
AND_THATS_TAIL = re.compile(r",\s*and that(?:'|’)?s\b[^,]*$", re.IGNORECASE)
OPENER_WORDS = 3
OPENER_PUNCTUATION = string.punctuation + "“”‘’—"
NUMBERLESS_MIN_SENTENCES = 3
VOWEL_SOUND_NUMBER = r"8(?:[\d,.]*\d)?|1[18](?:\.\d+)?(?![\d,])"
A_BEFORE_VOWEL_NUMBER = re.compile(rf"(?<!\w)a\s+({VOWEL_SOUND_NUMBER})", re.IGNORECASE)
ODDS_PERCENT = re.compile(r"(?<![\w.])(\d+(?:\.\d+)?)\s*(?:%|percent\b)")
AN_BEFORE_NUMBER = re.compile(r"(?<!\w)an\s+(\d(?:[\d,.]*\d)?)", re.IGNORECASE)


URL = re.compile(r"https?://[^\s()\[\]<>]*[^\s()\[\]<>.,;:!?'\"]")


def without_urls(text: str) -> str:
    """The text with each web URL replaced by a space."""
    return URL.sub(" ", text)


def normalize_number(number: str) -> str:
    number = number.replace(",", "")
    return number.removesuffix(".0")


def _numbers(fids: list[str], sheet: FactSheet) -> set[str]:
    return {normalize_number(n) for fid in fids for n in sheet.facts[fid].numbers}


def _whole_pattern(word: str) -> str:
    """The regex for a word or a phrase as a whole, with no word character on either side."""
    return rf"(?<!\w){re.escape(word)}(?!\w)"


def whole_word(word: str, text: str) -> bool:
    return re.search(_whole_pattern(word), text, re.IGNORECASE) is not None


def number_failures(bare: str, cited_numbers: set[str], cited_text: str) -> list[str]:
    """The number rule on prose with the names removed: each digit and each number word must come from the cited
    facts."""
    failures = [
        f"number {token} is not in the cited facts"
        for token in NUMBER_TOKEN.findall(bare)
        if normalize_number(token) not in cited_numbers
    ]
    failures += [
        f"number word '{word}' is not in the cited facts"
        for word in NUMBER_WORDS
        if whole_word(word, bare) and not whole_word(word, cited_text)
    ]
    return failures


def _banned(prompts_dir: Path, heading: str) -> list[str]:
    """The comma list on the line after a vocabulary heading, such as "## Banned words"."""
    text = load_prompt(prompts_dir, "vocabulary.md")
    line = text.split(heading, 1)[1].strip().splitlines()[0]
    return [w.strip().rstrip(".") for w in line.split(":", 1)[1].split(",")]


def once_words(bare: str) -> set[str]:
    """The once-per-page words in one sentence. The whole-word match keeps "unlucky" out of "lucky"."""
    return {word for word in ONCE_PER_PAGE_WORDS if whole_word(word, bare)}


def page_words(blurb: Blurb, chapter: Chapter | None) -> set[str]:
    """The once-per-page words that a blurb says.

    The function removes the chapter names first, as the code check does. The chapter is None for a saved blurb whose
    chapter the saved facts no longer hold, so the function removes no names.
    """
    names = [*chapter.scope_teams, *chapter.scope_players] if chapter is not None else []
    return {word for s in blurb.sentences for word in once_words(remove_names(without_urls(s.text), names))}


def reserved_words(chapter_key: str, sheet: FactSheet) -> set[str]:
    """The award words that the awards chapter owns, so any other chapter starts with them used."""
    if chapter_key == AWARDS_CHAPTER:
        return set()
    return {word for word, fid in AWARD_WORDS.items() if fid in sheet.facts}


def page_word_feedback(used_words: Collection[str]) -> str | None:
    """The lines that name the used words, so the writer does not spend an attempt on a known failure."""
    lines = [f"Do not say '{w}'. Another chapter of this page already does." for w in sorted(used_words)]
    return "\n".join(lines) or None


def remove_names(text: str, names: list[str]) -> str:
    for name in sorted(names, key=len, reverse=True):
        text = re.sub(_whole_pattern(name), " ", text)
    return text


def team_mentions(team: str, text: str) -> int:
    """The whole-phrase mentions of a team name, in any case.

    A name that is also a common phrase, such as "behold the lamb", counts only as the full phrase.
    A capital at the start of a sentence still counts.
    """
    return len(re.findall(_whole_pattern(team), text, re.IGNORECASE))


def repeated_teams(texts: list[str], teams: list[str]) -> list[tuple[int, str, int]]:
    """Each team named more than once across the texts.

    Each item is the index of the text with the second mention, the team, and the count.
    The prose names a team once, so a second mention is a failure.
    """
    found = []
    for team in sorted(set(teams)):
        counts = [team_mentions(team, text) for text in texts]
        total = sum(counts)
        if total > 1:
            running = 0
            for i, count in enumerate(counts):
                running += count
                if running > 1:
                    found.append((i, team, total))
                    break
    return found


def repeat_failure(where: str, team: str, count: int) -> str:
    """The failure line for a team named more than once. The blurb check and the analysis check share it."""
    return (f"{where}: team {team} is named {count} times; name it once, "
            "then write 'this side', 'they', or the player names")


def _week_numbers(sheet: FactSheet) -> set[str]:
    week = sheet.facts.get("W.week")
    if week is None:
        return set()
    number = int(week.numbers[0])
    return {str(number), str(number + 1)}


def reaction_failures(text: str, scope_names: list[str], scope_last: set[str | None]) -> list[str]:
    """The limits on a reaction sentence: no digit, no scope name, and fewer than 8 words."""
    failures = []
    if re.search(r"\d", text):
        failures.append("a reaction sentence has a digit; cite a fact or drop the number")
    named = [n for n in scope_names if whole_word(n, text)]
    named += sorted(last for last in scope_last if last and re.search(_whole_pattern(last), text))
    if named:
        failures.append(f"a reaction sentence names {named[0]}; cite a fact or drop the name")
    if len(text.split()) >= REACTION_WORD_LIMIT:
        failures.append(f"a reaction sentence has {REACTION_WORD_LIMIT} or more words; keep it short or cite a fact")
    return failures


def number_count(bare: str) -> int:
    """The numbers in a sentence. A record such as 9-7, a percent such as 87%, and a clock such as 3:06 count once each."""
    return len(CLOCK.findall(bare)) + len(NUMBER_TOKEN.findall(CLOCK.sub(" ", bare)))


def article_failures(text: str) -> list[str]:
    """The article rule: "an", not "a", before a number read with a vowel sound, such as "an 8.13".
    Any other number takes "a", such as "a 9" or "a 110"."""
    failures = [f"write 'an {number}', not 'a {number}'" for number in A_BEFORE_VOWEL_NUMBER.findall(text)]
    failures += [
        f"write 'a {number}', not 'an {number}'"
        for number in AN_BEFORE_NUMBER.findall(text)
        if not re.fullmatch(VOWEL_SOUND_NUMBER, number)
    ]
    return failures


def odds_kind_failures(bare: str, text: str, fact_ids: list[str], sheet: FactSheet) -> list[str]:
    """An odds number in prose must sit in a sentence that says "playoff odds" or "bye odds".

    An odds number is a percent that a cited `ODDS.` or `SW.` fact holds. The seed and the why numbers are not odds.
    """
    if re.search(r"playoff odds|bye odds", text, re.IGNORECASE):
        return []
    odds = {
        normalize_number(n)
        for fid in fact_ids
        if fid in sheet.facts and fid.startswith(("ODDS.", "SW.")) and not fid.endswith(".why")
        for n in sheet.facts[fid].numbers
    }
    return [
        f"odds number {token} needs 'playoff odds' or 'bye odds' in the same sentence"
        for token in ODDS_PERCENT.findall(bare)
        if normalize_number(token) in odds
    ]


def numberless_failures(bares: list[str]) -> list[str]:
    """A blurb of 3 or more sentences needs one sentence with no digit. The texts have the names removed."""
    if len(bares) < NUMBERLESS_MIN_SENTENCES or not all(re.search(r"\d", b) for b in bares):
        return []
    indexes = ", ".join(str(i) for i in range(len(bares)))
    return [f"[0] every sentence has a number (sentences {indexes}); write at least one sentence with no number"]


def roster_tag_failures(blurb: Blurb, chapter: Chapter, sheet: FactSheet) -> list[str]:
    """The roster tag rules of the rankings chapter: every sentence tagged, 1 to 3 sentences per team,
    and the team's first sentence cites its PR fact. A tagged reaction sentence counts toward the 3."""
    teams = {int(fid.split(".")[1]): sheet.facts[fid].teams[0] for fid in chapter.fact_ids if fid.startswith("PR.")}
    by_team: dict[int, list[int]] = {rid: [] for rid in teams}
    failures = []
    for i, sentence in enumerate(blurb.sentences):
        if sentence.roster_id is None:
            failures.append(f"[{i}] the sentence has no roster tag; set roster_id to the team it is about")
        elif sentence.roster_id not in teams:
            failures.append(f"[{i}] roster tag {sentence.roster_id} is not a team in this chapter")
        else:
            by_team[sentence.roster_id].append(i)
    for rid, name in teams.items():
        indexes = by_team[rid]
        if not indexes:
            failures.append(f"[0] team {name} has no sentence; give every team 1 to 3 sentences")
            continue
        if len(indexes) > 3:
            failures.append(f"[{indexes[3]}] team {name} has {len(indexes)} sentences; give every team 1 to 3")
        if f"PR.{rid}" not in blurb.sentences[indexes[0]].fact_ids:
            failures.append(f"[{indexes[0]}] the first sentence about team {name} must cite PR.{rid}")
    return failures


def opener_failures(blurb: Blurb, chapter: Chapter, sheet: FactSheet) -> list[str]:
    """No two teams in the rankings chapter open on the same first 3 words.

    The chapter is one call, so the writer sees all twelve rows, yet it still repeats a stock opener such as
    "Scoring has dipped to". Only the first sentence of each team counts as its opener.
    """
    teams = {int(fid.split(".")[1]): sheet.facts[fid].teams[0] for fid in chapter.fact_ids if fid.startswith("PR.")}
    seen: dict[tuple[str, ...], int] = {}
    opened: set[int] = set()
    failures = []
    for i, sentence in enumerate(blurb.sentences):
        rid = sentence.roster_id
        if rid not in teams or rid in opened:
            continue
        opened.add(rid)
        words = tuple(w.strip(OPENER_PUNCTUATION) for w in sentence.text.lower().split()[:OPENER_WORDS])
        if words in seen:
            failures.append(
                f"[{i}] team {teams[rid]} opens with '{' '.join(words)}', as team {teams[seen[words]]} does;"
                " give each team its own opener"
            )
        else:
            seen[words] = rid
    return failures


def code_check(
    blurb: Blurb, chapter: Chapter, sheet: FactSheet, used_words: Collection[str] = frozenset(), *, prompts_dir: Path
) -> list[str]:
    """The code rules on one blurb. `used_words` are the once-per-page words that another chapter already said."""
    failures: list[str] = []
    in_chapter = {*chapter.fact_ids, *chapter.callback_ids}
    league_teams = {t for f in sheet.facts.values() for t in f.teams}
    league_players = {p for c in sheet.chapters for p in c.scope_players}
    scope_names = [*chapter.scope_teams, *chapter.scope_players]
    in_scope_last = {last_name(p) for p in chapter.scope_players}
    in_scope_last_words = {last.split()[-1] for last in in_scope_last if last}
    scope_team_words = {w.lower() for t in chapter.scope_teams for w in t.split()}
    defense_words = {w.lower() for p in chapter.scope_players for w in p.split()
                     if any(f"{p} (DEF," in sheet.facts[fid].text for fid in chapter.fact_ids if fid in sheet.facts)}
    banned = _banned(prompts_dir, "## Banned words")
    banned_phrases = _banned(prompts_dir, "## Banned phrases")
    always_allowed = _week_numbers(sheet)
    reactions = 0
    bares: list[str] = []

    for i, sentence in enumerate(blurb.sentences):
        if not sentence.fact_ids:
            reactions += 1
            if reactions > chapter.max_reactions and chapter.max_reactions == 1:
                failures.append(f"[{i}] a second reaction sentence; a blurb may hold one, so cite a fact")
            elif reactions > chapter.max_reactions:
                failures.append(f"[{i}] reaction sentence {reactions}; a blurb may hold {chapter.max_reactions}, "
                                "so cite a fact")
            failures += [f"[{i}] {m}" for m in reaction_failures(sentence.text, scope_names, in_scope_last)]

        valid_ids = []
        for fid in sentence.fact_ids:
            if fid in sheet.facts and fid in in_chapter:
                valid_ids.append(fid)
            else:
                failures.append(f"[{i}] fact ID {fid} is not in this chapter")
        cited = _numbers(valid_ids, sheet)

        bare = remove_names(without_urls(sentence.text), scope_names)
        bares.append(bare)
        cited_text = " ".join(sheet.facts[fid].text for fid in valid_ids)
        ids = ", ".join(sentence.fact_ids)
        for message in number_failures(bare, cited | always_allowed, cited_text):
            suffix = "" if message.startswith("number word") or not ids else f" {ids}"
            failures.append(f"[{i}] {message}{suffix}")

        numbers = number_count(bare)
        if numbers > SENTENCE_NUMBER_LIMIT:
            failures.append(f"[{i}] the sentence holds {numbers} numbers; the limit is {SENTENCE_NUMBER_LIMIT}")
        failures += [f"[{i}] {m}" for m in article_failures(sentence.text)]
        failures += [f"[{i}] {m}" for m in odds_kind_failures(bare, sentence.text, valid_ids, sheet)]

        if "[" in sentence.text:
            failures.append(f"[{i}] the text has a '[': put fact IDs in fact_ids only")

        for team in sorted(league_teams - set(chapter.scope_teams)):
            if team in bare:
                failures.append(f"[{i}] team {team} is not in this chapter")

        for player in sorted(league_players - set(chapter.scope_players)):
            last = last_name(player)
            skip = (not last or last in in_scope_last or last in in_scope_last_words
                    or last.lower() in scope_team_words or last.lower() in defense_words)
            if player in bare or (last and not skip and whole_word(last, bare)):
                failures.append(f"[{i}] player {player} is not on a team in this chapter")

        for word in banned:
            if whole_word(word, bare):
                failures.append(f"[{i}] banned word '{word}'")
        for phrase in banned_phrases:
            if whole_word(phrase, bare):
                failures.append(f"[{i}] banned phrase '{phrase}'")

        for words, markers in GATED_WORDS:
            for word in words:
                if whole_word(word, bare) and not any(
                    m in fid for fid in sentence.fact_ids for m in markers
                ):
                    needs = " or ".join(markers)
                    failures.append(f"[{i}] '{word}' needs a cited {needs} fact")

    for word in ONCE_PER_PAGE_WORDS:
        said = [i for i, bare in enumerate(bares) if word in once_words(bare)]
        if len(said) > 1:
            where = ", ".join(f"[{i}]" for i in said[:-1]) + f" and [{said[-1]}]"
            failures.append(f"[{said[1]}] sentences {where} say '{word}'; a page may say it once")
        if said and word in used_words:
            failures.append(f"[{said[0]}] says '{word}', but another chapter of this page already did")

    if two_team_chapter(chapter.key):
        for i, team, mentions in repeated_teams([s.text for s in blurb.sentences], chapter.scope_teams):
            failures.append(repeat_failure(f"[{i}] the blurb", team, mentions))

    if chapter.key == RANKINGS_CHAPTER:
        failures += roster_tag_failures(blurb, chapter, sheet)
        failures += opener_failures(blurb, chapter, sheet)

    if chapter.key.startswith("recap_"):
        cited_ids = {fid for s in blurb.sentences for fid in s.fact_ids}
        for fid in chapter.fact_ids:
            if fid.endswith(".turn") and fid not in cited_ids:
                failures.append(f"[0] the chapter holds the turn fact {fid}; cite it and tell the turn")

    for fid in chapter.required:
        rid = int(fid.split(".")[1])
        if not any(fid in s.fact_ids and s.roster_id == rid for s in blurb.sentences):
            failures.append(f"[0] required fact {fid} is not cited")

    tails = [i for i, s in enumerate(blurb.sentences) if WHICH_TAIL.search(s.text)]
    if len(tails) > 1:
        failures.append(f"[{tails[1]}] {len(tails)} sentences have a ', which' tail; a blurb may hold one")

    for i, sentence in enumerate(blurb.sentences):
        if AND_THATS_TAIL.search(sentence.text):
            failures.append(f"[{i}] the sentence ends in \", and that's X\"; that closer is banned")

    if chapter.key != RANKINGS_CHAPTER:
        failures += numberless_failures(bares)

    if chapter.max_reactions > 1 and blurb.sentences and reactions == len(blurb.sentences):
        failures.append("[0] the blurb cites no fact; cite a fact in its first sentence")

    words = sum(len(sentence.text.split()) for sentence in blurb.sentences)
    if chapter.max_words is not None and words > chapter.max_words:
        failures.append(f"[0] the blurb has {words} words; the limit is {chapter.max_words}")

    count = len(blurb.sentences)
    if not chapter.min_sentences <= count <= chapter.max_sentences:
        failures.append(
            f"[0] {count} sentences; the range is {chapter.min_sentences} to {chapter.max_sentences}"
        )
    return failures


def build_verifier_prompt(
    blurb: Blurb, chapter: Chapter, sheet: FactSheet, *, prompts_dir: Path, terms: Sequence[str] = (),
) -> tuple[str, str]:
    system = "\n\n".join([with_terms(load_prompt(prompts_dir, "vocabulary.md"), terms),
                           load_prompt(prompts_dir, "verifier.md")])
    lines = [
        f"Chapter: {chapter.title}",
        "",
        "Chapter facts:",
        *(f"- {fid}: {sheet.facts[fid].text}" for fid in chapter.fact_ids if fid in sheet.facts),
        *(["", "Facts of the other chapters, for a callback:",
           *(f"- {fid}: {sheet.facts[fid].text}" for fid in chapter.callback_ids if fid in sheet.facts)]
          if chapter.callback_ids else []),
        "",
        "Sentences. Give one verdict per sentence, in order:",
        *(
            f"{i}. {s.text} [ids: {', '.join(s.fact_ids)}]"
            for i, s in enumerate(blurb.sentences)
        ),
    ]
    return system, "\n".join(lines)


def claude_verify(
    blurb: Blurb, chapter: Chapter, sheet: FactSheet, call: ClaudeCall, *, prompts_dir: Path,
    terms: Sequence[str] = (),
) -> list[Verdict]:
    system, user = build_verifier_prompt(blurb, chapter, sheet, prompts_dir=prompts_dir, terms=terms)
    verdicts = cast(VerifyOut, call(system, user, VerifyOut)).verdicts
    n, m = len(verdicts), len(blurb.sentences)
    if n != m:
        reason = f"verifier returned {n} verdicts for {m} sentences"
        return [Verdict(index=i, supported=False, reason=reason) for i in range(m)]
    return verdicts


def _logged_jev_check(
    blurb: Blurb, chapter: Chapter, sheet: FactSheet, jev: Jev, *, prompts_dir: Path, terms: Sequence[str],
) -> JevCheck:
    """The Jev check of the blurb. A failed call records its error, so it never counts as a pass or stops the build."""
    try:
        return jev_check(blurb, chapter, sheet, jev, prompts_dir=prompts_dir, terms=terms)
    except JevError as err:
        log.warning("Jev check failed for %s: %s", chapter.key, err)
        return JevCheck(error=str(err))


def verify_blurb(
    blurb: Blurb, chapter: Chapter, sheet: FactSheet, call: ClaudeCall, used_words: Collection[str] = frozenset(),
    *, prompts_dir: Path, terms: Sequence[str] = (), jev: Jev | None = None,
) -> VerifyResult:
    """The code check, then the Claude check. With `jev`, the Jev check runs beside the Claude check and logs only.

    A `jev` of None runs no Jev check. The weekly build passes the real adapter. Raises one of CHECK_ERRORS when the
    Claude check fails.
    """
    result = _code_and_jev_check(blurb, chapter, sheet, used_words, prompts_dir=prompts_dir, terms=terms, jev=jev)
    if result.code_failures:
        return result
    return _with_claude_verdicts(result, blurb, chapter, sheet, call, prompts_dir=prompts_dir, terms=terms)


def _code_and_jev_check(
    blurb: Blurb, chapter: Chapter, sheet: FactSheet, used_words: Collection[str], *, prompts_dir: Path,
    terms: Sequence[str], jev: Jev | None,
) -> VerifyResult:
    """The attempt before the Claude check: its sentences, its code failures, and its Jev check. It has not passed."""
    sentences = [s.text for s in blurb.sentences]
    failures = code_check(blurb, chapter, sheet, used_words, prompts_dir=prompts_dir)
    if failures:
        return VerifyResult(chapter=chapter.key, code_failures=failures, verdicts=[], passed=False,
                            sentences=sentences)
    jev_result = None if jev is None else _logged_jev_check(blurb, chapter, sheet, jev, prompts_dir=prompts_dir,
                                                            terms=terms)
    return VerifyResult(chapter=chapter.key, code_failures=[], verdicts=[], passed=False, sentences=sentences,
                        jev=jev_result)


def _with_claude_verdicts(
    result: VerifyResult, blurb: Blurb, chapter: Chapter, sheet: FactSheet, call: ClaudeCall, *, prompts_dir: Path,
    terms: Sequence[str],
) -> VerifyResult:
    """The attempt with its Claude verdicts. Raises one of CHECK_ERRORS when the Claude check fails."""
    verdicts = claude_verify(blurb, chapter, sheet, call, prompts_dir=prompts_dir, terms=terms)
    return result.model_copy(update={"verdicts": verdicts, "passed": all(v.supported for v in verdicts)})


def _feedback(result: VerifyResult) -> str:
    return "\n".join(
        [
            *result.code_failures,
            *(f"Sentence {v.index}: {v.reason}" for v in result.verdicts if not v.supported),
        ]
    )


def write_and_verify(
    chapter: Chapter, sheet: FactSheet, call: ClaudeCall, used_words: Collection[str] = frozenset(), *,
    prompts_dir: Path, terms: Sequence[str] = (), jev: Jev | None = None, files: Sequence[str] = PROMPT_FILES,
    rules_dir: Path = DEFAULT_PROMPTS,
) -> tuple[Blurb, list[VerifyResult]]:
    """Write one blurb and check it, with one retry. `terms` are the extra vocabulary of a core package. `files` and
    `rules_dir` name the prompt files of the writer, as `build_writer_prompt` reads them.

    With `jev`, each attempt that passes the code check gets a Jev check too. It logs only. A `jev` of None runs no
    Jev check. The weekly build passes the real adapter.
    """
    results: list[VerifyResult] = []
    page_words = page_word_feedback(used_words)
    feedback = None
    for attempt in (1, 2):
        try:
            blurb = write_blurb(chapter, sheet, call, feedback, page_words, attempt, prompts_dir=prompts_dir,
                                terms=terms, files=files, rules_dir=rules_dir)
        except (RefusalError, WriterError, ValidationError, anthropic.AnthropicError) as err:
            log.warning("writer failed for %s: %s", chapter.key, err)
            result = VerifyResult(
                chapter=chapter.key,
                code_failures=[f"writer error: {err}"],
                verdicts=[],
                passed=False,
            )
        else:
            result = _code_and_jev_check(blurb, chapter, sheet, used_words, prompts_dir=prompts_dir, terms=terms,
                                         jev=jev)
            if not result.code_failures:
                try:
                    result = _with_claude_verdicts(result, blurb, chapter, sheet, call, prompts_dir=prompts_dir,
                                                   terms=terms)
                except CHECK_ERRORS as err:
                    log.warning("verifier failed for %s: %s", chapter.key, err)
                    result = result.model_copy(update={"code_failures": [f"verifier error: {err}"]})
            if result.passed:
                results.append(result)
                return blurb, results
        results.append(result)
        feedback = _feedback(result)
    return template_blurb(chapter, sheet), results
