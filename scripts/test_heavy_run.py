"""
Tests the lock of scripts/heavy_run.py in one process: 2 holders take the 2 slots, a third run waits, and the log holds
its wait. Each test has its own lock folder, so it takes no slot of the Mac. The tests of real processes and of the
heavy runs that use the lock are in scripts/slow/test_heavy_run.py.
"""
import re
import tempfile
import threading
import time
import unittest
from pathlib import Path

import heavy_run


class TheLock(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name) / "lock"

    def hold(self, name: str):
        slot = heavy_run.take_slot(name, self.folder)
        self.addCleanup(slot.close)
        return slot

    def wait_in_thread(self, name: str, order: list[str]) -> threading.Thread:
        def run() -> None:
            slot = heavy_run.take_slot(name, self.folder)
            order.append(name)
            slot.close()

        thread = threading.Thread(target=run, daemon=True)
        thread.start()
        return thread

    def waits(self) -> list[str]:
        log = self.folder / "waits.log"
        return log.read_text().splitlines() if log.exists() else []

    def test_a_third_run_waits_for_a_free_slot_and_then_gets_it(self):
        first = self.hold("one")
        self.hold("two")
        order = []
        third = self.wait_in_thread("three", order)
        time.sleep(0.5)
        self.assertEqual(order, [])
        first.close()
        third.join(timeout=10)
        self.assertEqual(order, ["three"])

    def test_the_log_holds_one_line_for_the_wait_with_its_seconds(self):
        first = self.hold("one")
        self.hold("two")
        third = self.wait_in_thread("three", [])
        time.sleep(0.6)
        first.close()
        third.join(timeout=10)
        lines = self.waits()
        self.assertEqual(len(lines), 1, lines)
        match = re.search(r" three waited (\d+\.\d) s ", lines[0])
        self.assertIsNotNone(match, lines[0])
        self.assertGreaterEqual(float(match[1]), 0.5, lines[0])

    def test_a_run_with_a_free_slot_logs_no_wait(self):
        self.hold("one").close()
        self.hold("two")
        self.hold("three")
        self.assertEqual(self.waits(), [])

    def test_a_later_run_does_not_pass_the_run_that_waits(self):
        first = self.hold("one")
        self.hold("two")
        order = []
        third = self.wait_in_thread("three", order)
        time.sleep(0.3)
        fourth = self.wait_in_thread("four", order)
        time.sleep(0.3)
        first.close()
        third.join(timeout=10)
        fourth.join(timeout=10)
        self.assertEqual(order, ["three", "four"])
        self.assertEqual(len(self.waits()), 2)


if __name__ == "__main__":
    unittest.main()
