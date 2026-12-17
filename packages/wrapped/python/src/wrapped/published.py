"""
The published decks of Wrapped, wrapped.json: the league deck and the deck of each manager, each card with its title,
its text, and its data for the story player. And the review file of a build, wrapped-review.md, that names the writer
and each card that took its template text. GLOSSARY.md, "Wrapped", "Deck", and "Card".
"""
from pathlib import Path
from typing import Any

from pydantic import BaseModel

from league.files import write_bytes_atomic
from league.models import VerifyResult
from wrapped.season import Team

WRAPPED_FILE = "wrapped.json"
REVIEW_FILE = "wrapped-review.md"
CARD_SECONDS = 8


class Card(BaseModel):
    """One card: its id, such as L1 or M3, its title, its text, whether the text is the template text, and the facts
    of the card that the story player draws."""
    id: str
    title: str
    text: str
    template: bool
    data: Any


class Deck(BaseModel):
    """One deck: the league deck has no team, and the deck of a manager has the team of that manager."""
    team: Team | None
    cards: list[Card]


class Wrapped(BaseModel):
    """The decks of one finished season, with the time of each card in seconds."""
    season: int
    league_name: str
    card_seconds: int = CARD_SECONDS
    league: Deck
    managers: list[Deck]


class WrittenCard(BaseModel):
    """One card as the build wrote it: the card, the cited fact texts, and the verifier result of each attempt."""
    card: Card
    cited: list[str]
    results: list[VerifyResult]


class DeckRun(BaseModel):
    """One deck as the build wrote it, and the size in characters of its largest prompt."""
    team: Team | None
    cards: list[WrittenCard]
    largest_prompt: int


def wrapped_of(season: int, league_name: str, league: DeckRun, managers: list[DeckRun]) -> Wrapped:
    def deck(run: DeckRun) -> Deck:
        return Deck(team=run.team, cards=[written.card for written in run.cards])
    return Wrapped(season=season, league_name=league_name, league=deck(league), managers=[deck(m) for m in managers])


def write_wrapped(wrapped: Wrapped, season_build: Path) -> Path:
    out = season_build / WRAPPED_FILE
    out.parent.mkdir(parents=True, exist_ok=True)
    write_bytes_atomic(out, (wrapped.model_dump_json(indent=2) + "\n").encode("utf-8"))
    return out


def read_wrapped(season_build: Path) -> Wrapped:
    return Wrapped.model_validate_json((season_build / WRAPPED_FILE).read_text(encoding="utf-8"))


def deck_name(run: DeckRun) -> str:
    return "the league deck" if run.team is None else f"the deck of {run.team.team}"


def template_cards(decks: list[DeckRun]) -> list[str]:
    """One line per card that took its template text, with its deck and its id."""
    return [f"{deck_name(run)} {written.card.id}" for run in decks for written in run.cards if written.card.template]


def _attempt_lines(results: list[VerifyResult]) -> list[str]:
    lines = []
    for number, result in enumerate(results, start=1):
        failures = [*result.code_failures, *(f"[{v.index}] {v.reason}" for v in result.verdicts if not v.supported)]
        lines.append(f"- Attempt {number}: " + ("passed." if result.passed else "failed: " + "; ".join(failures)))
    return lines


def review_text(wrapped: Wrapped, decks: list[DeckRun], writer: str, publish_command: str) -> str:
    """The review of a build: the writer, the template cards, the largest prompt, and each card with its cited facts
    and the verifier result of each attempt."""
    templates = template_cards(decks)
    lines = [
        f"# Wrapped {wrapped.season}: {wrapped.league_name}",
        "",
        f"Writer: {writer}.",
        f"Decks: 1 league deck of {len(wrapped.league.cards)} cards and {len(wrapped.managers)} manager decks.",
        f"Largest prompt: {max(run.largest_prompt for run in decks)} characters.",
        f"Template cards: {len(templates)}.",
        *(f"- {line}" for line in templates),
        "",
        f"Read each card, then publish with {publish_command}.",
    ]
    for run in decks:
        lines += ["", f"## {deck_name(run).capitalize()}"]
        for written in run.cards:
            card = written.card
            lines += ["", f"### {card.id}: {card.title}", "", card.text, "",
                      "Template text." if card.template else "Written text.", "", "Cited facts:",
                      *(f"- {text}" for text in written.cited), "", *_attempt_lines(written.results)]
    return "\n".join(lines) + "\n"


def write_review(text: str, season_build: Path) -> Path:
    out = season_build / REVIEW_FILE
    out.parent.mkdir(parents=True, exist_ok=True)
    write_bytes_atomic(out, text.encode("utf-8"))
    return out
