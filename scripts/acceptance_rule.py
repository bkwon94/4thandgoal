"""
Fails on an acceptance test with a bad id, a missing labelled line, or two Then lines.
Run `python3 scripts/acceptance_rule.py [root]`. The exit code is 1 when a tracked file breaks a rule. See ADR 0016.
"""
import re
import sys

from tracker_files import Offense, features, line_of, report, section

LABELS = ("App:", "Stories:", "Given:", "When:", "Then:", "Evidence:")
TEST_BLOCK = re.compile(r"^AT-.*?(?=\n\n|\Z)", re.MULTILINE | re.DOTALL)
GOOD_ID = re.compile(r"^AT-([1-9]\d*): \S")


def test_offenses(path: str, text: str, block: re.Match) -> list[Offense]:
    first = block.group(0).splitlines()[0]
    line = line_of(text, block)
    good = GOOD_ID.match(first)
    if not good:
        return [Offense(path, line, "acceptance/test-id", f"The test line {first!r} has no id and title in the form AT-<n>: <title>.",
                        "a test id is AT-<n>, with no leading zero, and a title follows it", "write the line as AT-<n>: <title>.")]
    name = f"AT-{good.group(1)}"
    if re.search(r"\bRetired\b", first):
        return []
    lines = block.group(0).splitlines()[1:]
    found = [Offense(path, line, "acceptance/test-line", f"{name} has no line that starts with {label}.",
                     f"each test has the lines {', '.join(LABELS)}", f"add the line {label}.")
             for label in LABELS if not any(item.startswith(label) for item in lines)]
    if sum(item.startswith("Then:") for item in lines) > 1:
        found.append(Offense(path, line, "acceptance/one-then", f"{name} has more than one Then line.",
                             "each test has one Then line, so a FAIL names one defect", "split the test, or merge the Then lines."))
    return found


def offenses(files: dict[str, str]) -> list[Offense]:
    found = []
    for name in features(files):
        path = f".scratch/{name}/ACCEPTANCE.md"
        tests = section(files.get(path, ""), "Tests")
        if not tests:
            continue
        text = files[path]
        ids = []
        for block in TEST_BLOCK.finditer(text, tests.start(1), tests.end(1)):
            found += test_offenses(path, text, block)
            ids += GOOD_ID.findall(block.group(0).splitlines()[0])
        found += [Offense(path, 1, "acceptance/test-id", f"AT-{number} appears {ids.count(number)} times.",
                          "a test id is unique", "renumber the second test.") for number in sorted(set(ids)) if ids.count(number) > 1]
    return found


if __name__ == "__main__":
    sys.exit(report(offenses))
