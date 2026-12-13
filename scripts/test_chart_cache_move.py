"""
Tests the move of scripts/chart_cache_move.py on a temp chart cache: each old chart file goes into its season folder.
"""
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parent / "chart_cache_move.py"


def _run(root: Path) -> subprocess.CompletedProcess:
    return subprocess.run([sys.executable, "-B", str(SCRIPT), "2026", "--root", str(root)],
                          capture_output=True, text=True)


def _files(root: Path) -> list[str]:
    return sorted(str(path.relative_to(root)) for path in root.rglob("*") if path.is_file())


class TheChartCacheMove(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name) / "charts"
        for name in ("1QB0.5PPR4pt/week-06.json", "1QB0.5PPR4pt/week-06.png", "1QB1.0PPR4pt/week-11.json"):
            (self.root / name).parent.mkdir(parents=True, exist_ok=True)
            (self.root / name).write_text(name)

    def test_each_old_file_goes_under_the_season_folder(self):
        result = _run(self.root)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertEqual(_files(self.root), ["1QB0.5PPR4pt/2026/week-06.json", "1QB0.5PPR4pt/2026/week-06.png",
                                             "1QB1.0PPR4pt/2026/week-11.json"])
        self.assertEqual((self.root / "1QB0.5PPR4pt/2026/week-06.json").read_text(), "1QB0.5PPR4pt/week-06.json")
        self.assertIn("moved 3 chart files", result.stdout)

    def test_a_second_run_moves_nothing_and_exits_0(self):
        _run(self.root)
        result = _run(self.root)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertIn("moved 0 chart files", result.stdout)
        self.assertEqual(len(_files(self.root)), 3)

    def test_a_file_already_in_the_season_folder_stays_and_the_old_file_stays_beside_it(self):
        (self.root / "1QB0.5PPR4pt/2026").mkdir()
        (self.root / "1QB0.5PPR4pt/2026/week-06.json").write_text("newer")
        result = _run(self.root)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertEqual((self.root / "1QB0.5PPR4pt/2026/week-06.json").read_text(), "newer")
        self.assertTrue((self.root / "1QB0.5PPR4pt/week-06.json").exists())
        self.assertIn("kept", result.stdout)

    def test_a_missing_cache_moves_nothing_and_exits_0(self):
        result = _run(self.root.parent / "none")
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertIn("moved 0 chart files", result.stdout)


if __name__ == "__main__":
    unittest.main()
