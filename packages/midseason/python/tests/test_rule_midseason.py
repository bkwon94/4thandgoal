"""
Runs the rule tests of the pipeline on the midseason package: the suppression comments and the READMEs.
The layer rule of tests/test_layers.py in the pipeline reads the midseason package too. See ADR 0010 and ADR 0014.
"""
from pathlib import Path

import test_rule_readmes as readmes
import test_rule_suppressions as suppressions
from rule_report import report

ROOT = Path(__file__).resolve().parent.parent
REPO = ROOT.parents[2]

ALLOW: dict[tuple[str, str], str] = {}


def test_no_comment_in_the_midseason_package_silences_a_rule():
    offenses = suppressions._comment_offenses(ROOT, ALLOW)
    assert not offenses, report(offenses)


def test_each_readme_of_the_midseason_package_has_the_three_headings_and_is_short():
    offenses = readmes._heading_offenses(ROOT) + readmes._length_offenses(ROOT)
    assert not offenses, report(offenses)


def test_the_midseason_package_has_a_readme_with_the_three_headings():
    offenses = [offense for offense in readmes._package_readme_offenses(REPO)
                if offense.path.startswith("packages/midseason")]
    assert (REPO / "packages" / "midseason" / "README.md").is_file()
    assert not offenses, report(offenses)
