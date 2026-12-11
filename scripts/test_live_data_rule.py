"""
Tests the rule of scripts/live_data_rule.py with Python test files in a scratch folder, and with the files of the repo.
A test that pins a value of a live file of a real client fails on main after the next weekly publish.
"""
import tempfile
import unittest
from pathlib import Path

from live_data_rule import FIX, LIVE_READERS, PINS, SHAPE, check_live_data

ROOT = Path(__file__).resolve().parent.parent
READS = f"This test reads the live files of a real client. {FIX}"
CPC_HELPER = 'from pathlib import Path\n\nROOT = Path(__file__).resolve().parents[3]\n'
# apps/pipeline/tests/test_topics.py at 85fc9b0a^ (#97). The week 11 publish renamed teams in the files that it read.
TOPICS_BEFORE_85FC9B0A = '''from cpc import ROOT, cpc_client
from league.paths import client_dir

CPC = client_dir(ROOT, "cpc")


def _published_week_9(tmp_path, slug):
    published = client_dir(ROOT, slug) / "published" / "2026"
    shutil.copy(published / "week-09" / "page.json", tmp_path / "page.json")


def test_a_league_answer_reuses_the_blurbs_and_the_data_of_the_week(tmp_path):
    page = json.loads((CPC / "published" / "2026" / "week-08" / "page.json").read_text(encoding="utf-8"))
'''


class TheLiveDataRule(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.addCleanup(self.tmp.cleanup)
        self.write("apps/pipeline/tests/cpc.py", CPC_HELPER)

    def write(self, name: str, text: str) -> None:
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)

    def test_the_topics_test_before_85fc9b0a_fails_and_names_the_fix(self):
        self.write("apps/pipeline/tests/test_topics.py", TOPICS_BEFORE_85FC9B0A)
        self.assertEqual(check_live_data(self.root, {}), [
            f"apps/pipeline/tests/test_topics.py:8  {READS}", f"apps/pipeline/tests/test_topics.py:13  {READS}"])

    def test_a_package_test_that_reads_the_build_folder_fails(self):
        self.write("packages/sim/python/tests/test_a.py",
                   'from pathlib import Path\nSIM = Path(__file__).parents[4] / "clients" / "norcal" / "build"\n')
        self.assertEqual(check_live_data(self.root, {}), [f"packages/sim/python/tests/test_a.py:2  {READS}"])

    def test_a_live_name_of_a_helper_fails_in_each_file_that_uses_it(self):
        self.write("apps/pipeline/tests/conftest.py", 'from cpc import ROOT\nSAVED = ROOT / "clients/cpc/data/2026"\n')
        self.write("apps/pipeline/tests/test_a.py", 'from conftest import SAVED\nRAW = SAVED / "week-08"\n')
        self.assertEqual(check_live_data(self.root, {}), [
            f"apps/pipeline/tests/conftest.py:2  {READS}", f"apps/pipeline/tests/test_a.py:2  {READS}"])

    def test_the_folder_of_the_real_client_object_fails(self):
        self.write("apps/api/tests/test_a.py", 'from cpc import cpc_client\nSAVED = cpc_client().folder / "data"\n')
        self.assertEqual(check_live_data(self.root, {}), [f"apps/api/tests/test_a.py:2  {READS}"])

    def test_a_client_folder_in_a_scratch_folder_passes(self):
        self.write("apps/pipeline/tests/test_a.py", 'from cpc import ROOT, cpc_client\n'
                                                    'def test_a(tmp_path):\n'
                                                    '    ROOT = tmp_path\n'
                                                    '    page = ROOT / "clients" / "cpc" / "published" / "page.json"\n'
                                                    '    raw = cpc_client(at=tmp_path).folder / "data"\n'
                                                    'TOML = ROOT / "clients" / "cpc" / "client.toml"\n')
        self.assertEqual(check_live_data(self.root, {}), [])

    def test_an_entry_whose_file_reads_no_live_data_fails(self):
        self.write("apps/api/tests/test_a.py", 'FIXED = "fixtures/sim.json"\n')
        self.assertEqual(check_live_data(self.root, {"apps/api/tests/test_a.py": (PINS, "A reason.")}), [
            ("apps/api/tests/test_a.py:1  This file reads no live data now. Delete its entry from LIVE_READERS in "
             "scripts/live_data_rule.py.")])

    def test_each_entry_has_a_kind_and_a_reason(self):
        for relative, (kind, reason) in LIVE_READERS.items():
            self.assertIn(kind, (SHAPE, PINS), relative)
            self.assertTrue(reason.endswith("."), relative)

    def test_the_files_of_the_repo_pass(self):
        self.assertEqual(check_live_data(ROOT), [])


if __name__ == "__main__":
    unittest.main()
