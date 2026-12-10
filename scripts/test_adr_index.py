"""
Tests that docs/adr/README.md links each ADR file, and that each link in it reaches a file.
An ADR missing from the index is a decision an agent never finds (ADR 0016 report shape).
"""
import re
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ADR_DIR = ROOT / "docs" / "adr"
INDEX = ADR_DIR / "README.md"
LINK = re.compile(r"\]\(([^)\s#]+)(?:#[^)]*)?\)")
RULE = "Rule: the ADR index links each ADR file (docs/adr/0016-the-rules-are-checks.md)."


def adr_files() -> list[str]:
    listed = subprocess.run(
        ["git", "ls-files", "docs/adr/*.md"],
        cwd=ROOT, capture_output=True, text=True, check=True,
    ).stdout.split()
    names = [Path(name).name for name in listed if (ROOT / name).is_file()]
    return sorted(name for name in names if name != "README.md")


def index_links() -> list[tuple[int, str]]:
    found = []
    for number, line in enumerate(INDEX.read_text().splitlines(), start=1):
        for target in LINK.findall(line):
            if "://" not in target:
                found.append((number, target))
    return found


def offenses() -> list[str]:
    found = []
    linked = {target for _, target in index_links()}
    for name in adr_files():
        if name not in linked:
            found.append(
                "docs/adr/README.md:1  adr/not-indexed\n"
                f"  docs/adr/{name} has no link in docs/adr/README.md.\n"
                f"  {RULE}\n"
                f"  Fix: add a row for {name} to the table in docs/adr/README.md."
            )
    for number, target in index_links():
        if not (ADR_DIR / target).is_file():
            found.append(
                f"docs/adr/README.md:{number}  adr/dead-link\n"
                f"  docs/adr/README.md links {target}, which does not exist.\n"
                f"  {RULE}\n"
                "  Fix: correct the link target, or remove the row."
            )
    return found


class TheAdrIndexRule(unittest.TestCase):
    def test_each_adr_file_is_linked_and_each_link_resolves(self):
        found = offenses()
        self.assertEqual(found, [], "\n" + "\n".join(found))


if __name__ == "__main__":
    unittest.main()
