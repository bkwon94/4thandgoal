"""
Tests that each CI job checks out no file under an evidence folder.
Each case reads the real workflows. A checkout step either lists a few files or drops the evidence folders.
"""
import re
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
WORKFLOWS = sorted((REPO / ".github/workflows").glob("*.yml"))
EVIDENCE_PATTERN = "!/.scratch/*/evidence/"


def checkout_steps():
    """Yield the workflow name and the text of the with block of each checkout step."""
    for workflow in WORKFLOWS:
        text = workflow.read_text()
        for match in re.finditer(r"uses: actions/checkout@\S+\n((?:[ ]{8,}\S.*\n)*)", text):
            yield workflow.name, match.group(1)


class TheSparseCheckout(unittest.TestCase):
    def test_the_workflows_have_checkout_steps(self):
        self.assertGreaterEqual(len(list(checkout_steps())), 10)

    def test_each_checkout_step_has_a_with_block(self):
        for name, block in checkout_steps():
            with self.subTest(workflow=name):
                self.assertTrue(block.startswith("        with:\n"), block)

    def test_each_checkout_step_is_sparse_in_non_cone_mode(self):
        for name, block in checkout_steps():
            with self.subTest(workflow=name, block=block):
                self.assertIn("sparse-checkout: ", block)
                self.assertIn("sparse-checkout-cone-mode: false", block)

    def test_each_checkout_of_the_whole_tree_drops_the_evidence_folders(self):
        for name, block in checkout_steps():
            if "/*\n" not in block:
                continue
            with self.subTest(workflow=name, block=block):
                self.assertIn(EVIDENCE_PATTERN, block)

    def test_no_checkout_step_lists_a_path_under_an_evidence_folder_to_keep(self):
        for name, block in checkout_steps():
            kept = [line.strip() for line in block.splitlines() if "/evidence" in line and "!" not in line]
            with self.subTest(workflow=name):
                self.assertEqual(kept, [])


if __name__ == "__main__":
    unittest.main()
