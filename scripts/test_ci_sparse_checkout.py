"""
Fails on each checkout step of a CI workflow that can check out a file under an evidence folder.
No job reads an evidence file, and the evidence folders hold most of the bytes of the repo, so a full checkout is slow.
A checkout step is sparse in non-cone mode. It either lists a few files, or keeps the whole tree with `/*` and drops
the evidence folders with `!/.scratch/*/evidence/`. Non-cone mode is the mode of actions/checkout that reads a `!` pattern.
The spec is .scratch/fast-loop/PRD.md, AT-17.
The jobs of a records run also drop the images of the records and the large client data files, which no test of
theirs reads, so each checkout fetches about 95 MB, not about 710 MB (AT-14).
"""
import re
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
EVIDENCE_PATTERN = "!/.scratch/*/evidence/"
SECTION_EVIDENCE_PATTERN = "!/.scratch/*/pr-*/evidence/"
CHECKOUT = re.compile(r"uses: actions/checkout@\S+\n((?:[ ]{8,}\S.*\n)*)")
IMAGE_PATTERNS = ("!/.scratch/**/*.png", "!/.scratch/**/*.gif")
DATA_PATTERNS = ("!/clients/*/data/**/players.json", "!/clients/*/data/**/projections.json",
                 "!/clients/*/data/**/stats.json")
RULE = "each CI checkout step checks out no file under an evidence folder (.scratch/fast-loop/PRD.md, AT-17)"
FIX = (
    "give the step a with block that sets sparse-checkout-cone-mode: false and a sparse-checkout list. "
    f"Keep the whole tree with /* and drop the evidence folders with {EVIDENCE_PATTERN} and {SECTION_EVIDENCE_PATTERN}, "
    "or list only the files the job needs."
)


def workflows() -> dict[str, str]:
    return {path.name: path.read_text() for path in sorted((REPO / ".github/workflows").glob("*.yml"))}


def gaps(block: str) -> list[str]:
    found = []
    if not block.startswith("        with:\n"):
        found.append("The checkout step has no with block, so it checks out the whole tree.")
    if "sparse-checkout: " not in block or "sparse-checkout-cone-mode: false" not in block:
        found.append("The checkout step is not sparse in non-cone mode.")
    if "/*\n" in block and EVIDENCE_PATTERN not in block:
        found.append(f"The checkout step keeps the whole tree with /* and has no {EVIDENCE_PATTERN}.")
    if "/*\n" in block and SECTION_EVIDENCE_PATTERN not in block:
        found.append(f"The checkout step keeps the whole tree with /* and has no {SECTION_EVIDENCE_PATTERN}.")
    if any("/evidence" in line and "!" not in line for line in block.splitlines()):
        found.append("The checkout step lists a path under an evidence folder to keep.")
    return found


def offenses(texts: dict[str, str]) -> list[str]:
    """One report of ADR 0016 per gap of each checkout step."""
    found = []
    for name, text in texts.items():
        for match in CHECKOUT.finditer(text):
            line = text.count("\n", 0, match.start()) + 1
            for gap in gaps(match.group(1)):
                found.append(f".github/workflows/{name}:{line}  ci/sparse-checkout\n  {gap}\n  Rule: {RULE}.\n  Fix: {FIX}")
    return found


class TheOffenseReport(unittest.TestCase):
    def test_a_whole_tree_checkout_that_keeps_the_evidence_prints_an_offense_with_the_rule_and_the_fix(self):
        workflow = (
            "jobs:\n  check:\n    steps:\n      - uses: actions/checkout@v7\n        with:\n"
            "          sparse-checkout: |\n            /*\n          sparse-checkout-cone-mode: false\n"
        )
        found = offenses({"check.yml": workflow})
        self.assertEqual(len(found), 2, found)
        self.assertTrue(found[0].startswith(".github/workflows/check.yml:4  ci/sparse-checkout\n"), found[0])
        self.assertIn("  Rule: ", found[0])
        self.assertIn("  Fix: ", found[0])

    def test_a_whole_tree_checkout_that_keeps_the_evidence_of_a_section_is_an_offense(self):
        workflow = (
            "      - uses: actions/checkout@v7\n        with:\n          sparse-checkout: |\n            /*\n"
            f"            {EVIDENCE_PATTERN}\n          sparse-checkout-cone-mode: false\n"
        )
        found = offenses({"check.yml": workflow})
        self.assertEqual(len(found), 1, found)
        self.assertIn(SECTION_EVIDENCE_PATTERN, found[0])

    def test_a_checkout_with_no_with_block_is_an_offense(self):
        found = offenses({"deploy.yml": "    steps:\n      - uses: actions/checkout@v7\n      - run: make\n"})
        self.assertTrue(found)
        self.assertIn("no with block", found[0])

    def test_a_checkout_that_lists_a_few_files_is_no_offense(self):
        workflow = (
            "      - uses: actions/checkout@v7\n        with:\n          sparse-checkout: |\n"
            "            scripts/verdict.py\n          sparse-checkout-cone-mode: false\n"
        )
        self.assertEqual(offenses({"verdict.yml": workflow}), [])


def checkout_of(workflow: str, job: str) -> str:
    """The with block of the checkout step of a job of the workflow."""
    text = (REPO / ".github/workflows" / workflow).read_text()
    body = re.search(rf"^  {re.escape(job)}:\n(.*?)(?=^  \S|\Z)", text, re.M | re.S)
    assert body, f"{workflow} has no job {job}"
    return CHECKOUT.search(body.group(1)).group(1)


class TheLightCheckouts(unittest.TestCase):
    def test_the_jobs_of_a_records_run_drop_the_images_of_the_records_and_the_large_client_data(self):
        for job in ("scripts", "rule-tests", "rule-tests-python", "rule-tests-site"):
            block = checkout_of("check.yml", job)
            for pattern in (*IMAGE_PATTERNS, *DATA_PATTERNS):
                with self.subTest(job=job, pattern=pattern):
                    self.assertIn(f"            {pattern}\n", block)


class TheCheckoutsOfThePythonJobs(unittest.TestCase):
    def test_the_pipeline_and_api_jobs_drop_the_images_of_the_records(self):
        # AT-13: the images hold about 275 MB, and no pipeline or API test reads them.
        for job in ("pipeline-parallel", "pipeline-serial", "api"):
            block = checkout_of("check.yml", job)
            for pattern in IMAGE_PATTERNS:
                with self.subTest(job=job, pattern=pattern):
                    self.assertIn(f"            {pattern}\n", block)


class TheWorkflowsOfTheRepo(unittest.TestCase):
    def test_the_workflows_have_checkout_steps(self):
        steps = sum(len(CHECKOUT.findall(text)) for text in workflows().values())
        self.assertGreaterEqual(steps, 10)

    def test_no_checkout_step_can_check_out_an_evidence_file(self):
        found = offenses(workflows())
        if found:
            self.fail(f"{len(found)} offenses.\n\n" + "\n\n".join(found))


if __name__ == "__main__":
    unittest.main()
