"""
Tests the push of a ticket with a task, the merge sweep, and the import of scripts/queue.py. Each plan reads git.
Each case runs git child processes, so the file uses more than 1 second of CPU time and sits in scripts/slow/.
The plans of the other subcommands are tested in scripts/test_queue.py.
"""
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from test_queue import (  # noqa: E402
    CLOSED,
    DECISION_01,
    DECISION_02,
    FIXTURES,
    MERGED,
    OPEN,
    PROJECT,
    PUSHED,
    ROOT,
    SECTION_ZZ,
    TASK_01,
    TASK_02,
    TASK_03,
    TRIAGED,
    WAITS,
    WAIT_16,
    WAIT_34,
    ZZ,
    load_ticket,
    option,
    plan_push,
    queue,
    queue_script,
    td_json,
    words,
)


class APushOfATicketWithATask(unittest.TestCase):
    """The queue holds the tasks that a push of the throwaway feature makes. Some tests change a file first."""

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name) / "root"
        shutil.copytree(ROOT, self.root)

    def edit(self, path: str, old: str, new: str) -> Path:
        file = self.root / ZZ / path
        text = file.read_text()
        self.assertIn(old, text)
        file.write_text(text.replace(old, new))
        return file

    def push(self, path: str, state: dict) -> list[list[str]]:
        return plan_push(load_ticket(self.root, self.root / ZZ / path), queue(**state))

    def test_a_second_push_of_each_file_plans_zero_writes(self):
        for path in ("issues/01-zz-ready.md", "issues/02-zz-blocked.md", "decisions/01-grill-zz-question.md",
                     "decisions/02-research-zz-question.md"):
            with self.subTest(path):
                self.assertEqual(self.push(path, PUSHED), [])

    def test_the_triage_label_the_extra_label_and_the_priority_of_brian_stay(self):
        self.assertEqual(self.push("issues/01-zz-ready.md", TRIAGED), [])

    def test_a_flow_status_replaces_the_triage_label_and_keeps_the_extra_label(self):
        self.edit("issues/01-zz-ready.md", "**Status:** ready-for-agent", "**Status:** in-review")
        self.assertEqual(self.push("issues/01-zz-ready.md", TRIAGED),
                         [["task", "update", TASK_01, "--labels", "phone,in-review"]])

    def test_a_triage_status_in_the_file_replaces_an_old_flow_label(self):
        # The skills set the flow labels. A file back at a triage status means a skill moved the ticket on.
        self.edit("issues/02-zz-blocked.md", "**Status:** blocked", "**Status:** ready-for-agent")
        self.assertEqual(self.push("issues/02-zz-blocked.md", PUSHED),
                         [["task", "update", TASK_02, "--labels", "ready-for-agent"]])

    def test_a_task_out_of_its_section_moves_back(self):
        self.assertEqual(self.push("issues/02-zz-blocked.md", TRIAGED),
                         [["task", "move", TASK_02, "--section", "id:6j2Gq9xWJwFvVfMx"]])

    def test_a_new_summary_updates_the_description(self):
        self.edit("issues/02-zz-blocked.md", "It names no real work.", "It names no work.")
        plan = self.push("issues/02-zz-blocked.md", PUSHED)
        self.assertEqual([command[:3] for command in plan], [["task", "update", TASK_02]])
        self.assertTrue(option(plan[0], "--description").endswith("It names no work."))

    def test_a_new_comment_in_the_file_changes_nothing(self):
        file = self.root / ZZ / "issues/02-zz-blocked.md"
        file.write_text(file.read_text() + "\n## Comments\n\n- 2026-11-12: a new note on the ticket.\n")
        self.assertEqual(self.push("issues/02-zz-blocked.md", PUSHED), [])

    def test_a_done_decision_ticket_completes_its_task(self):
        self.edit("decisions/01-grill-zz-question.md", "**Status:** open", "**Status:** done")
        self.assertEqual(self.push("decisions/01-grill-zz-question.md", PUSHED), [
            ["task", "update", DECISION_01, "--labels", "decision"],
            ["task", "complete", DECISION_01],
        ])

    def test_a_done_ticket_never_completes_from_a_push(self):
        # Only the merge sweep completes the task of a done ticket.
        self.edit("issues/02-zz-blocked.md", "**Status:** blocked", "**Status:** done")
        self.assertEqual(self.push("issues/02-zz-blocked.md", PUSHED), [])

    def test_a_wontfix_ticket_completes_with_the_label_wontfix(self):
        self.edit("issues/01-zz-ready.md", "**Status:** ready-for-agent", "**Status:** wontfix")
        self.assertEqual(self.push("issues/01-zz-ready.md", TRIAGED), [
            ["task", "update", TASK_01, "--labels", "phone,wontfix"],
            ["task", "complete", TASK_01],
        ])

    def test_a_closed_ticket_with_no_task_plans_nothing(self):
        self.assertEqual(plan_push(load_ticket(ROOT, ROOT / ZZ / "issues/03-zz-done.md"), queue()), [])

    def test_a_new_ticket_goes_into_the_section_that_exists(self):
        file = self.root / ZZ / "issues/04-zz-new.md"
        file.write_text((self.root / ZZ / "issues/01-zz-ready.md").read_text().replace("01: ZZ ready", "04: ZZ new"))
        self.assertEqual([command[:3] for command in self.push("issues/04-zz-new.md", PUSHED)],
                         [["task", "add", "04 ZZ new"]])
        self.assertEqual(option(self.push("issues/04-zz-new.md", PUSHED)[0], "--section"), "id:6j2Gq9xWJwFvVfMx")

    def test_an_odd_status_gives_needs_triage_and_makes_no_odd_label(self):
        file = self.edit("issues/01-zz-ready.md", "**Status:** ready-for-agent", "**Status:** backlog")
        file.rename(file.with_name("05-zz-odd.md"))
        add = self.push("issues/05-zz-odd.md", PUSHED)[-1]
        self.assertEqual(option(add, "--labels"), "needs-triage")

    def test_no_push_sets_the_priority(self):
        for state in (PUSHED, TRIAGED, {}):
            for path in ("issues/01-zz-ready.md", "issues/02-zz-blocked.md"):
                for command in self.push(path, state):
                    self.assertNotIn("--priority", command)
                    self.assertNotIn("--order", command)


class TheMergeSweep(unittest.TestCase):
    """The root is a git repo whose branch main holds the throwaway feature, because the sweep reads main."""

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name) / "repo"
        shutil.copytree(ROOT, self.root)

    def set_status(self, path: str, old: str, new: str) -> None:
        file = self.root / ZZ / path
        text = file.read_text()
        self.assertIn(f"**Status:** {old}", text)
        file.write_text(text.replace(f"**Status:** {old}", f"**Status:** {new}"))

    def commit_main(self) -> None:
        for args in (["init", "-q", "-b", "main"], ["add", "-A"],
                     ["-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "-m", "fixture"]):
            subprocess.run(["git", "-C", str(self.root), *args], check=True, env=queue_script._clean_git_env())

    def sweep(self, states: dict[int, str]) -> list[list[str]]:
        return queue_script.plan_sweep(self.root, queue(**WAITS), states)

    def test_the_saved_gh_output_reads_as_each_state(self):
        self.assertEqual((MERGED, CLOSED, OPEN), ("MERGED", "CLOSED", "OPEN"))

    def test_the_sweep_reads_each_open_merge_pr_task(self):
        self.assertEqual(queue_script.merge_prs(queue(**WAITS)), [34, 16, 13])

    def test_a_merged_pr_completes_its_done_tickets_then_its_wait_task_and_a_closed_pr_gives_blocked(self):
        self.commit_main()
        self.assertEqual(self.sweep({34: MERGED, 16: CLOSED, 13: MERGED}), [
            ["task", "complete", TASK_03],
            ["task", "complete", WAIT_34],
            ["task", "update", WAIT_16, "--labels", "phone,blocked"],
        ])

    def test_an_open_pr_changes_nothing(self):
        self.commit_main()
        self.assertEqual(self.sweep({34: OPEN, 16: OPEN, 13: OPEN}), [])

    def test_a_ticket_done_only_off_main_keeps_its_task(self):
        self.commit_main()
        self.set_status("issues/02-zz-blocked.md", "blocked", "done")
        self.assertNotIn(["task", "complete", TASK_02], self.sweep({34: MERGED, 16: OPEN, 13: OPEN}))

    def test_the_section_is_archived_after_every_task_in_it_is_complete(self):
        self.set_status("issues/01-zz-ready.md", "ready-for-agent", "done")
        self.set_status("issues/02-zz-blocked.md", "blocked", "done")
        self.set_status("decisions/01-grill-zz-question.md", "open", "done")
        self.set_status("decisions/02-research-zz-question.md", "open", "done")
        self.commit_main()
        self.assertEqual(self.sweep({34: MERGED, 16: MERGED, 13: OPEN}), [
            ["task", "complete", TASK_01],
            ["task", "complete", TASK_02],
            ["task", "complete", TASK_03],
            ["task", "complete", DECISION_01],
            ["task", "complete", DECISION_02],
            ["task", "complete", WAIT_34],
            ["task", "complete", WAIT_16],
            ["section", "archive", SECTION_ZZ],
        ])

    def test_a_closed_pr_already_blocked_plans_nothing(self):
        self.commit_main()
        blocked = queue(**WAITS)
        next(task for task in blocked.tasks if task["content"] == "Merge PR #16")["labels"] = ["blocked", "phone"]
        self.assertEqual(queue_script.plan_sweep(self.root, blocked, {34: OPEN, 16: CLOSED, 13: OPEN}), [])

    def git(self, *args: str) -> None:
        subprocess.run(["git", "-C", str(self.root), *args], check=True, env=queue_script._clean_git_env())

    def commit(self) -> None:
        self.git("add", "-A")
        self.git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "-m", "next")

    def test_the_sweep_reads_origin_main_when_it_exists(self):
        # Brian merged on GitHub: origin/main has 01 done, and the local main is one commit behind.
        self.commit_main()
        self.set_status("issues/01-zz-ready.md", "ready-for-agent", "done")
        self.commit()
        self.git("update-ref", "refs/remotes/origin/main", "HEAD")
        self.git("reset", "-q", "--hard", "HEAD~1")
        self.assertIn(["task", "complete", TASK_01], self.sweep({34: MERGED, 16: OPEN, 13: OPEN}))

    def test_the_sweep_reads_the_local_main_with_no_origin_main(self):
        self.commit_main()
        self.set_status("issues/01-zz-ready.md", "ready-for-agent", "done")
        self.commit()
        self.assertIn(["task", "complete", TASK_01], self.sweep({34: MERGED, 16: OPEN, 13: OPEN}))
        # An origin/main that is behind wins over the local main, so 01 keeps its task.
        self.git("update-ref", "refs/remotes/origin/main", "HEAD~1")
        self.assertNotIn(["task", "complete", TASK_01], self.sweep({34: MERGED, 16: OPEN, 13: OPEN}))

    def test_a_root_with_no_main_completes_no_ticket(self):
        self.assertEqual(self.sweep({34: MERGED, 16: OPEN, 13: OPEN}), [["task", "complete", WAIT_34]])


BRANCH = FIXTURES / "branch"


def gh_prs(name: str) -> list[dict]:
    """The PRs of one branch from saved real output of `gh pr list --head <branch> --state all --json number,state`."""
    return json.loads((FIXTURES / "gh" / name).read_text())


class TheImport(unittest.TestCase):
    """The root is a git repo. Its branch main holds the fixture tickets. The branch codex-flow adds a feature that
    only it holds, and it has no PR. The branch midseason-report adds an open ticket, and its PR merged as #13."""

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name) / "repo"
        shutil.copytree(ROOT, self.root)
        self.git("init", "-q", "-b", "main")
        self.commit("fixture")
        for feature in ("codex-flow", "midseason-report"):
            self.git("checkout", "-q", "-b", feature)
            shutil.copytree(BRANCH / ".scratch" / feature, self.root / ".scratch" / feature)
            self.commit(feature)
            self.git("checkout", "-q", "main")
        self.prs = {"codex-flow": gh_prs("list-codex-flow.json"), "midseason-report": gh_prs("list-midseason-report.json")}

    def git(self, *args: str) -> None:
        subprocess.run(["git", "-C", str(self.root), *args], check=True, env=queue_script._clean_git_env())

    def commit(self, message: str) -> None:
        self.git("add", "-A")
        self.git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "-m", message)

    def plan(self, state: dict | None = None, filters: str = "filters-default.json") -> list[list[str]]:
        return queue_script.plan_import(self.root, queue(**(state or {})), json.loads(td_json(filters)), self.prs)

    def adds(self, plan: list[list[str]]) -> dict[str, list[str]]:
        return {command[2]: command for command in plan if command[:2] == ["task", "add"]}

    def test_the_spec_branches_are_the_local_branches_with_a_feature_folder(self):
        self.assertEqual(queue_script.spec_branches(self.root), ["codex-flow", "midseason-report"])

    def test_a_ticket_on_a_live_spec_branch_reads_from_that_branch_with_no_link(self):
        add = self.adds(self.plan())["01 The rules move to AGENTS.md"]
        self.assertEqual(option(add, "--section"), "codex-flow")
        self.assertEqual(option(add, "--labels"), "in-review,site,pipeline")
        description = option(add, "--description")
        self.assertEqual(description.splitlines()[:4], [
            "4ag: .scratch/codex-flow/issues/01-the-rules-move-to-agents-md.md", "App: site, pipeline",
            "On the spec branch codex-flow.", description.splitlines()[3]])
        self.assertTrue(description.splitlines()[3].startswith("The repo rules live in `AGENTS.md`"))
        self.assertNotIn("github.com", description)

    def test_a_spec_branch_with_a_merged_pr_is_skipped(self):
        self.assertFalse([command for command in self.plan() if "midseason-report" in words(command)])

    def test_an_empty_queue_first_gets_the_labels_the_ideas_section_and_the_filter(self):
        plan = self.plan()
        self.assertEqual(plan[:15], [["label", "create", "--name", label] for label in (
            "needs-triage", "needs-info", "ready-for-agent", "ready-for-human", "in-progress", "in-review", "blocked",
            "wontfix", "decision", "site", "pipeline", "api")] + [
            ["section", "create", "--name", "Ideas", "--project", PROJECT],
            ["filter", "create", "--name", "Waits on Brian", "--query", "#4thandgoal & @ready-for-human"],
            ["section", "create", "--name", "codex-flow", "--project", PROJECT],
        ])
        self.assertEqual([command for command in plan[15:] if command[0] == "label"], [])

    def test_each_open_ticket_and_open_decision_ticket_enters_and_no_done_ticket(self):
        self.assertEqual(sorted(self.adds(self.plan())), [
            "01 The rules move to AGENTS.md",
            "01 ZZ ready", "02 ZZ blocked", "03 Push makes one task match one ticket",
            "09 The home page test reads a class name", "11 The bench sentence and the odds change words",
            "Decision 01: Does the grill ZZ question need Brian?",
            "Decision 02: What does the research ZZ question find?",
        ])

    def test_a_research_note_is_not_a_ticket(self):
        notes = ".scratch/todoist-queue/decisions/02-research-td-facts.notes.md"
        self.assertTrue((self.root / notes).is_file())
        self.assertNotIn(notes, words(sum(self.plan(), [])))

    def test_each_section_is_made_once(self):
        sections = [command[3] for command in self.plan() if command[:2] == ["section", "create"]]
        self.assertEqual(sections, ["Ideas", "codex-flow", "manager-pages", "site-pages", "todoist-queue",
                                    "zz-queue-check"])

    def test_an_open_pr_of_a_live_spec_makes_its_merge_wait(self):
        # No PR is open on 2026-11-12, so the open state comes from the saved `gh pr view` output of an open PR.
        self.prs["codex-flow"] = [{"number": 36, "state": OPEN}]
        self.assertEqual(self.adds(self.plan())["Merge PR #36"][-1],
                         "4ag: codex-flow/wait/merge-pr\nhttps://github.com/bkwon94/4thandgoal/pull/36")

    def test_a_link_that_todoist_turned_into_a_titled_link_plans_no_update(self):
        # Todoist stores a bare URL in a description as a markdown link with the title of the page.
        imported = queue(tasks="tasks-imported.json", sections="sections-imported.json", labels="labels-imported.json")
        ticket = load_ticket(self.root, self.root / ".scratch/site-pages/issues/09-home-test-class-name.md")
        self.assertIn("](https://github.com/", queue_script.task_of(imported.tasks, ticket.key)["description"])
        self.assertEqual(plan_push(ticket, imported), [])

    def test_a_second_import_plans_zero_writes(self):
        root = Path(self.root.parent) / "zz-only"
        root.mkdir()
        shutil.copytree(ROOT / ZZ, root / ZZ)
        imported = queue(**PUSHED)
        imported.sections.update(queue(sections="sections-imported.json").sections)
        self.assertEqual(queue_script.plan_import(root, imported, json.loads(td_json("filters-imported.json")), {}),
                         [])

    def test_a_folder_inside_the_repo_has_no_spec_branch(self):
        self.assertEqual(queue_script.spec_branches(ROOT), [])


if __name__ == "__main__":
    unittest.main()
