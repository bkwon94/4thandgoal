"""
The fact tokens: the number tokens, Nums, and fact. Each package that builds a fact sheet reads them.
Nums records each number as the page shows it, so the verifier can match a sentence number to a cited fact.
"""
import re
from decimal import ROUND_HALF_UP, Decimal

from league.models import Fact
from league.numbers import ordinal, r2

NUMBER_TOKEN = re.compile(r"\d{1,3}(?:,\d{3})+(?:\.\d+)?(?!\d)|\d+-\d+|(?<!\d)-?\d+(?:\.\d+)?|\d+(?:\.\d+)?")
PART_TOKEN = re.compile(r"\d+(?:\.\d+)?")
TOTAL_FROM = 1000


def fmt(x: float) -> str:
    """Shortest two-decimal form: 106.8 for 106.80, 21 for 21.0."""
    return f"{r2(x):.2f}".rstrip("0").rstrip(".")


class Nums:
    """Formats values for fact text and records each one, so `numbers` is exact. With `totals`, a value of 1000 or
    more reads as a person reads a total: a whole number with a comma per thousand, such as 20,518."""

    def __init__(self, *, totals: bool = False) -> None:
        self.seen: list[str] = []
        self.totals = totals

    def __call__(self, x: float) -> str:
        if self.totals and abs(x) >= TOTAL_FROM:
            s = f"{int(Decimal(str(x)).quantize(Decimal(1), rounding=ROUND_HALF_UP)):,}"
        else:
            s = str(x) if isinstance(x, int) else fmt(x)
        self.seen.append(s)
        return s

    def ord(self, n: int) -> str:
        self.seen.append(str(n))
        return ordinal(n)

    def record(self, wins: int, losses: int) -> str:
        self.seen += [str(wins), str(losses), f"{wins}-{losses}"]
        return f"{wins}-{losses}"

    def text(self, raw: str) -> str:
        """Record the numbers in text that code already wrote. Rewrite decimals to the page form."""
        out = PART_TOKEN.sub(
            lambda m: fmt(float(m.group())) if "." in m.group() else m.group(), raw
        )
        for token in NUMBER_TOKEN.findall(out):
            self.seen += [token, *(p for p in PART_TOKEN.findall(token) if p != token)]
        return out


def fact(fid: str, text: str, n: Nums, teams: list[str], players: list[str]) -> Fact:
    return Fact(id=fid, text=text, numbers=n.seen, teams=teams, players=players)
