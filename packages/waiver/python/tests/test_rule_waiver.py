"""
Runs the rule tests of the pipeline on the waiver package: the suppression comments and the READMEs.
The layer rule of tests/test_layers.py in the pipeline reads the waiver package too. See ADR 0010 and ADR 0014.
"""
import re
from pathlib import Path

import test_rule_readmes as readmes
import test_rule_suppressions as suppressions
from rule_report import Offense, report

ROOT = Path(__file__).resolve().parent.parent

ALLOW: dict[tuple[str, str], str] = {}


def test_no_comment_in_the_waiver_package_silences_a_rule():
    offenses = suppressions._comment_offenses(ROOT, ALLOW)
    assert not offenses, report(offenses)


def test_each_readme_of_the_waiver_package_has_the_three_headings_and_is_short():
    offenses = readmes._heading_offenses(ROOT) + readmes._length_offenses(ROOT)
    assert not offenses, report(offenses)


def test_the_waiver_package_has_a_readme_with_the_three_headings():
    offenses = [offense for offense in readmes._package_readme_offenses(ROOT.parents[2])
                if offense.path.startswith("packages/waiver")]
    assert not offenses, report(offenses)


NOT_IN_COPY = re.compile(r"\brivals?\b", re.IGNORECASE)


def test_the_waiver_package_says_no_rival_in_its_code_or_its_copy():
    repo = ROOT.parents[2]
    sources = [*sorted((ROOT / "src").rglob("*.py")), *sorted((repo / "packages/waiver/site").rglob("*.ts*"))]
    offenses = [
        Offense(
            path=path.relative_to(repo).as_posix(), line=number, rule_id="waiver/copy-word",
            what=f"The line holds the word '{match.group()}'.",
            rule="The copy says manager or another manager, never rival", adr="ADR 0014",
            fix="Write 'manager' or 'another manager'.")
        for path in sources
        for number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), start=1)
        for match in NOT_IN_COPY.finditer(line)
    ]
    assert not offenses, report(offenses)
