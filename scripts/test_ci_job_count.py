"""
Tests that a full run of Check starts 20 jobs or fewer at the same time, the free limit of GitHub. A job past the limit
waits in the queue, so the run is slower. Two jobs can run at the same time when neither one needs the other, through
any chain of needs. Each shard of a matrix is one job. The spec is .scratch/fast-loop/PRD.md, story 31.
"""
import re
import unittest
from pathlib import Path

from ci_select import outputs

REPO = Path(__file__).resolve().parent.parent
WORKFLOW = (REPO / ".github/workflows/check.yml").read_text()
LIMIT = 20
FULL = outputs(REPO, "push", "refs/heads/main", None)


def jobs(text: str) -> dict[str, str]:
    body = text[text.index("\njobs:\n"):]
    return {match[1]: match[2] for match in re.finditer(r"^  ([a-z0-9-]+):\n(.*?)(?=^  \S|\Z)", body, re.M | re.S)}


def needs(job: str) -> set[str]:
    match = re.search(r"^    needs: (.*)$", job, re.M)
    return set(match[1].strip("[]").split(", ")) if match else set()


def size(job: str) -> int:
    match = re.search(r"^        shard: \[(.*)\]$", job, re.M)
    return len(match[1].split(", ")) if match else 1


def holds_in_a_full_run(term: str) -> bool:
    selected = re.fullmatch(r"needs\.select\.outputs\.([a-z-]+) == 'true'", term)
    if selected:
        return FULL[selected[1]] == "true"
    return term != "github.event_name == 'pull_request'"


def runs_in_a_full_run(job: str) -> bool:
    """A full run is a push to main. A job runs unless a term of its if names a select output that is false or asks for
    a PR."""
    condition = re.search(r"^    if: (.*)$", job, re.M)
    return condition is None or all(map(holds_in_a_full_run, condition[1].split(" && ")))


def most_at_once(graph: dict[str, tuple[set[str], int]]) -> int:
    """The largest count of jobs of which no job needs another, the count that can run at the same time."""
    ancestors = {name: set() for name in graph}
    for name in graph:
        todo = list(graph[name][0])
        while todo:
            parent = todo.pop()
            if parent not in ancestors[name]:
                ancestors[name].add(parent)
                todo.extend(graph[parent][0])
    names = sorted(graph)

    def best(index: int, chosen: list[str]) -> int:
        if index == len(names):
            return sum(graph[name][1] for name in chosen)
        name = names[index]
        skip = best(index + 1, chosen)
        if any(name in ancestors[other] or other in ancestors[name] for other in chosen):
            return skip
        return max(skip, best(index + 1, chosen + [name]))

    return best(0, [])


def full_run_graph(text: str) -> dict[str, tuple[set[str], int]]:
    found = {name: job for name, job in jobs(text).items() if runs_in_a_full_run(job)}
    return {name: (needs(job) & found.keys(), size(job)) for name, job in found.items()}


class TheCount(unittest.TestCase):
    def test_jobs_that_need_each_other_do_not_add_up(self):
        graph = {"select": (set(), 1), "a": ({"select"}, 3), "b": ({"select"}, 2), "check": ({"a", "b"}, 1)}
        self.assertEqual(most_at_once(graph), 5)

    def test_a_job_that_needs_no_job_runs_beside_the_jobs_after_select(self):
        graph = {"select": (set(), 1), "a": ({"select"}, 3), "lone": (set(), 2), "check": ({"a"}, 1)}
        self.assertEqual(most_at_once(graph), 5)


class TheFullRun(unittest.TestCase):
    def test_a_full_run_starts_20_jobs_or_fewer_at_the_same_time(self):
        count = most_at_once(full_run_graph(WORKFLOW))
        self.assertLessEqual(count, LIMIT, f"A full run of Check can start {count} jobs at the same time. Rule: a full run "
                             f"starts {LIMIT} jobs or fewer (.scratch/fast-loop/PRD.md, story 31). Fix: cut a shard, or "
                             "make a job need another job or skip a full run.")

    def test_a_job_with_a_term_that_asks_for_a_pr_or_a_false_output_skips_a_full_run(self):
        self.assertFalse(runs_in_a_full_run("    if: github.event_name != 'pull_request' && github.event_name == 'pull_request'\n"))
        self.assertFalse(runs_in_a_full_run("    if: github.event_name != 'pull_request' && needs.select.outputs.rule-tests == 'true'\n"))
        self.assertTrue(runs_in_a_full_run("    if: github.event_name != 'pull_request' && needs.select.outputs.api == 'true'\n"))

    def test_the_count_sees_each_shard_of_the_browser_matrix(self):
        self.assertEqual(full_run_graph(WORKFLOW)["site-browser"][1], 7)


if __name__ == "__main__":
    unittest.main()
