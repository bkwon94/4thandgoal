"""
Makes the Todoist project 4thandgoal, the queue, match the tracker in .scratch/. Each subcommand plans its td calls.
Skills call it with python3. It uses only the Python standard library. See .scratch/todoist-queue/PRD.md.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shlex
import shutil
import subprocess
import sys
from dataclasses import dataclass
from datetime import date, timedelta
from pathlib import Path
from typing import Callable

import names
from git_env import clean_env

PROJECT = "4thandgoal"
REPO = "bkwon94/4thandgoal"

# The statuses that Brian sets in the queue.
TRIAGE_STATUSES = ("needs-triage", "needs-info", "ready-for-agent", "ready-for-human")
# The statuses that only the flow sets.
FLOW_STATUSES = ("in-progress", "in-review", "blocked")
OPEN_STATUSES = TRIAGE_STATUSES + FLOW_STATUSES
# The statuses of a closed ticket. Only the flow sets them.
CLOSED_STATUSES = ("done", "wontfix")


# The metadata lines of a ticket, such as "**Status:** ready-for-agent". The Status line may be plain or bold, as in
# the tracker rule of the pipeline and of the site.
STATUS_LINE = re.compile(r"^(?:\*\*)?Status:(?:\*\*)?[ \t]*(\S*)", re.MULTILINE)
# A dead network can hang one `td` call for about 2 minutes, because the SDK retries. A call gives up sooner. A `gh`
# call has the same limit.
CALL_TIMEOUT = 10


# The folders bugs and quick-wins name the intake sections of 4ag:fix. The sweep never archives them, because Brian
# drops new tasks there from his phone.
QUICK_SECTIONS = {"bugs": "Bugs", "quick-wins": "Quick Wins"}


def section_name(feature: str) -> str:
    """The name of the queue section of a feature. An intake folder has a fixed name. Any other feature keeps its slug."""
    return QUICK_SECTIONS.get(feature, feature)


def _git(root: Path, *args: str, timeout: float | None = None) -> subprocess.CompletedProcess:
    """Run one git command in the repo at the root, with no GIT_ variable from a hook."""
    return subprocess.run(["git", "-C", str(root), *args], capture_output=True, text=True, env=clean_env(),
                          timeout=timeout)


def _is_repo_top(root: Path) -> bool:
    """Whether the root is the top of a git repo, and not a folder inside one."""
    top = _git(root, "rev-parse", "--show-toplevel")
    return top.returncode == 0 and Path(top.stdout.strip()).resolve() == root.resolve()


def _status(text: str) -> str:
    """The first word of the Status line of a ticket, in lowercase with no trailing punctuation, or "" when it has
    none. The tracker rule of the pipeline and of the site read it the same way."""
    return (_first(STATUS_LINE, text) or "").lower().rstrip(".,;:")


def _is_decision(path: Path) -> bool:
    """Whether the ticket at the path is a decision ticket, a file in a decisions/ folder."""
    return path.parent.name == "decisions"


def _first(pattern: re.Pattern, text: str) -> str | None:
    match = pattern.search(text)
    return match.group(1) if match else None


@dataclass
class Queue:
    """The project, its sections, its open tasks, and the labels, as `td` reads them."""
    project_id: str
    sections: dict[str, str]
    tasks: list[dict]
    labels: set[str]

    @classmethod
    def from_json(cls, projects: str, sections: str, tasks: str, labels: str) -> "Queue":
        """The queue from the text of four `td` reads, as a test reads it from the saved files."""
        return cls.from_data(json.loads(projects), json.loads(sections), json.loads(tasks), json.loads(labels))

    @classmethod
    def from_data(cls, projects: dict, sections: dict, tasks: dict, labels: dict) -> "Queue":
        return cls(
            project_id=project_id(projects),
            sections={section["name"]: section["id"] for section in sections["results"]},
            tasks=tasks["results"],
            labels={label["name"] for label in labels["results"]} | set(labels.get("sharedLabels") or []),
        )


def _key(task: dict) -> str | None:
    """The key of a task, from the first line of its description, such as `4ag: <path>`."""
    line = (task.get("description") or "").split("\n")[0]
    return line[len("4ag: "):] if line.startswith("4ag: ") else None


def task_of(tasks: list[dict], key: str) -> dict | None:
    """The task whose description starts with the key line of the ticket, `4ag: <key>`.

    No Todoist filter reads a description, so the match is local, on the one read of the tasks.
    """
    return next((task for task in tasks if _key(task) == key), None)


def project_id(projects: dict) -> str:
    """The id of the project 4thandgoal. The repo holds no Todoist id, so the script finds the project by its name."""
    for project in projects["results"]:
        if project["name"] == PROJECT:
            return project["id"]
    raise QueueError("NO_PROJECT", f"Todoist has no project named {PROJECT}")


def _section_create(name: str, queue: Queue) -> list[str]:
    return ["section", "create", "--name", name, "--project", f"id:{queue.project_id}"]


def _plan_task_add(title: str, name: str, labels: list[str], description: str, queue: Queue) -> list[list[str]]:
    """Make a task in the section called name, and first the section when it is missing. A command after a planned
    `section create` names the section, because its id is not known yet."""
    section = queue.sections.get(name)
    plan = [] if section else [_section_create(name, queue)]
    plan.append(["task", "add", title, "--project", f"id:{queue.project_id}",
                 "--section", f"id:{section}" if section else name,
                 "--labels", ",".join(labels), "--description", description])
    return plan


# The kinds of a wait task, each with its title. The section names the feature, so the title does not.
WAIT_TITLES = {"approve-prd": "Approve PRD", "approve-acceptance": "Approve ACCEPTANCE",
               "approve-tickets": "Approve tickets", "merge-pr": "Merge PR #{}"}
PULL = f"https://github.com/{REPO}/pull"


def plan_wait(feature: str, kind: str, number: int | None, done: bool, queue: Queue) -> list[list[str]]:
    """The `td` commands that open the wait task of one step that waits on Brian, or complete it when done is set.

    The key of a wait task is `<feature>/wait/<kind>`. A feature can wait on two PRs at once, so the title of the task
    tells two merge-pr tasks apart.
    """
    key = f"{feature}/wait/{kind}"
    title = WAIT_TITLES[kind].format(number)
    task = next((task for task in queue.tasks if _key(task) == key and (number is None or task["content"] == title)),
                None)
    if done:
        return [["task", "complete", f"id:{task['id']}"]] if task else []
    if task:
        return []
    lines = [f"4ag: {key}"]
    if kind == "merge-pr":
        lines.append(f"{PULL}/{number}")
    plan = [["label", "create", "--name", "ready-for-human"]] if "ready-for-human" not in queue.labels else []
    return plan + _plan_task_add(title, section_name(feature), ["ready-for-human"], "\n".join(lines), queue)


# A task that Brian or a skill files by hand lands in one of these sections, and waits for triage.
ADD_SECTIONS = ("Bugs", "Quick Wins", "Ideas")


def plan_add(section: str, title: str, description: str, queue: Queue) -> list[list[str]]:
    """The `td` commands that file one new task with the label needs-triage in Bugs, Quick Wins, or Ideas. The
    description has no key line, because `take` adds it later. The caller checks the section against
    ADD_SECTIONS.
    """
    plan = [] if "needs-triage" in queue.labels else [["label", "create", "--name", "needs-triage"]]
    return plan + _plan_task_add(title, section, ["needs-triage"], description, queue)


def plan_take(name: str, path: str, queue: Queue) -> tuple[list[dict], list[list[str]]]:
    """The open tasks of the name in Bugs or Quick Wins, and the `td` command that puts the key line `4ag: <path>` first
    in the description of the one match.

    The update keeps the id, the section, the title, and the text of the task. An old key line from another run gives
    way to the new one, so the task never holds two key lines. A task that has the key line already needs no command.
    A name with no open task, or with more than one, plans no command, because a guess could claim the wrong task.
    """
    sections = {queue.sections[section] for section in QUICK_SECTIONS.values() if section in queue.sections}
    tasks = [task for task in queue.tasks if task["content"] == name and task["sectionId"] in sections]
    if len(tasks) != 1:
        return tasks, []
    task = tasks[0]
    key = f"4ag: {path}"
    old = task.get("description") or ""
    if _key(task) == path:
        return tasks, []
    if _key(task) is not None:
        old = old.split("\n", 1)[1] if "\n" in old else ""
    return tasks, [["task", "update", f"id:{task['id']}", "--description", f"{key}\n{old}" if old else key]]


MERGE_PR_TITLE = re.compile(r"^Merge PR #(\d+)$")


def _wait_feature(task: dict) -> str | None:
    """The feature of an open `Merge PR #N` wait task, or None for any other task."""
    key = _key(task) or ""
    if not MERGE_PR_TITLE.match(task["content"]) or not key.endswith("/wait/merge-pr"):
        return None
    return key.split("/")[0]


def merge_prs(queue: Queue) -> list[int]:
    """The number of the PR of each open `Merge PR #N` wait task, in the order of the queue."""
    return [int(MERGE_PR_TITLE.match(task["content"]).group(1)) for task in queue.tasks if _wait_feature(task)]


def pr_state(text: str) -> str:
    """The state of a PR, MERGED, CLOSED, or OPEN, from the output of `gh pr view N --json state`."""
    return json.loads(text)["state"]


def _main_ref(root: Path) -> str | None:
    """The ref of main that the sweep reads: origin/main when it exists, else the local main.

    Brian merges on GitHub, so the local main is behind until a pull. The sweep handler fetches origin/main first. A
    root that is not the top of a git repo has no main.
    """
    if not _is_repo_top(root):
        return None
    origin = _git(root, "rev-parse", "--verify", "--quiet", "refs/remotes/origin/main").returncode == 0
    return "origin/main" if origin else "main"


def _done_on_main(root: Path, ref: str | None, key: str) -> bool:
    """Whether the ticket is `done` on the ref of main.

    The sweep reads main and not the checkout, because only a merge sets `done`. A root with no main holds no done
    ticket.
    """
    if ref is None:
        return False
    show = _git(root, "show", f"{ref}:{key}")
    return show.returncode == 0 and _status(show.stdout) == "done"


def _root_holds(root: Path, ref: str | None, feature: str) -> bool:
    """Whether the root holds the folder of the feature, in the checkout or on the ref of main.

    Brian merges on GitHub, so the checkout may be behind main and lack a feature that main holds.
    """
    if (root / ".scratch" / feature).is_dir():
        return True
    return ref is not None and _git(root, "cat-file", "-e", f"{ref}:.scratch/{feature}").returncode == 0


def plan_sweep(root: Path, queue: Queue, states: dict[int, str]) -> list[list[str]]:
    """The `td` commands that close the tasks of each merged PR, given the state of the PR of each wait task.

    For a merged PR, the task whose key names the PR, `<folder>/pr/<n>` of a 4ag:fix run, and the task of each ticket
    that is `done` on main complete, then the wait task. A ticket still open
    on main, such as a follow-up, keeps its task. A section is archived only after every task in it is complete,
    because an archive also archives the open tasks. A PR closed without a merge gives its wait task `blocked`. An open
    PR changes nothing. A feature that the root does not hold is skipped, so a sweep with a temp root never touches a
    real feature.
    """
    plan: list[list[str]] = []
    completed: set[str] = set()
    swept: list[str] = []
    ref = _main_ref(root)

    def complete(task: dict) -> None:
        if task["id"] not in completed:
            completed.add(task["id"])
            plan.append(["task", "complete", f"id:{task['id']}"])

    for wait in queue.tasks:
        feature = _wait_feature(wait)
        if feature is None or not _root_holds(root, ref, feature):
            continue
        number = int(MERGE_PR_TITLE.match(wait["content"]).group(1))
        state = states.get(number)
        if state == "MERGED":
            for task in queue.tasks:
                key = _key(task) or ""
                fix_task = key == f"{feature}/pr/{number}"
                if fix_task or (key.startswith(f".scratch/{feature}/") and _done_on_main(root, ref, key)):
                    complete(task)
            complete(wait)
            if feature not in swept:
                swept.append(feature)
        elif state == "CLOSED":
            labels = [label for label in wait["labels"] if label not in OPEN_STATUSES] + ["blocked"]
            if set(labels) != set(wait["labels"]):
                plan.append(["task", "update", f"id:{wait['id']}", "--labels", ",".join(labels)])

    for feature in swept:
        # An intake section stays, because Brian drops new tasks there. Each other feature keeps its slug as its name.
        if feature in QUICK_SECTIONS:
            continue
        section = queue.sections.get(feature)
        if section and all(task["id"] in completed for task in queue.tasks if task["sectionId"] == section):
            plan.append(["section", "archive", f"id:{section}"])
    return plan


def _feature_tickets(root: Path, feature: str) -> list[Path]:
    """The tickets and decision tickets of a feature, also those in the site/ and pipeline/ subfolders of a shared
    feature."""
    folder = root / ".scratch" / feature
    return sorted(path for path in folder.rglob("*.md") if _is_ticket(path.relative_to(root).as_posix()))


def plan_pull(root: Path, feature: str, queue: Queue, completed: dict,
              comments: Callable[[str], dict]) -> list[tuple[str, str]]:
    """The tickets of the feature whose Status line the queue changes, as (key, status) pairs.

    The queue owns the triage, so a triage label from Brian becomes the status of a ticket. A closed ticket keeps its
    status, because only the flow closes a ticket.
    """
    plan = []
    for path in _feature_tickets(root, feature):
        key = path.relative_to(root).as_posix()
        status = _status(path.read_text())
        if status in CLOSED_STATUSES:
            continue
        task = task_of(queue.tasks, key)
        if task is None:
            # An open task of the same ticket wins over a completed one, because Brian reopened it.
            done = task_of(completed["results"], key)
            if done is not None:
                plan.append((key, "done" if _says_done(comments(done["id"])) else "wontfix"))
            continue
        # A decision ticket has no triage status in its file, only open, done, or wontfix.
        if _is_decision(path):
            continue
        label = next((label for label in task["labels"] if label in TRIAGE_STATUSES), None)
        if label and label != status:
            plan.append((key, label))
    return plan


def _says_done(comments: dict) -> bool:
    """Whether a comment on a task holds the word done, as in "done in #34"."""
    return any(re.search(r"\bdone\b", comment.get("content") or "", re.IGNORECASE) for comment in comments["results"])


def write_statuses(root: Path, plan: list[tuple[str, str]], dry_run: bool) -> None:
    """Print each planned status, and write it into the Status line of its ticket unless this is a dry run.

    The new status replaces the whole line, because the text after the first word belongs to the old status.
    """
    for key, status in plan:
        path = root / key
        text = path.read_text()
        print(f"pull {key}: {_status(text) or 'none'} -> {status}")
        if not dry_run:
            path.write_text(re.sub(r"^(?:\*\*)?Status:(?:\*\*)?.*$", f"**Status:** {status}", text, count=1, flags=re.MULTILINE))
    print(f"{len(plan)} file{'' if len(plan) == 1 else 's'}{' planned, none written' if dry_run else ' written'}.")


# A ticket or a decision ticket is a file such as `03-the-skill-sync.md`. A research ticket keeps its notes beside it
# in `03-the-skill-sync.notes.md`, which is not a ticket.
TICKET_FILE = re.compile(r"^\d+-[^.]+\.md$")


def _is_ticket(key: str) -> bool:
    parts = key.split("/")
    return parts[-2] in ("issues", "decisions") and TICKET_FILE.match(parts[-1]) is not None


class QueueError(Exception):
    """A failed `td` or `gh` call. Every failure of `td` exits 1, so the JSON error line on stderr names the cause."""

    def __init__(self, code: str, message: str):
        super().__init__(f"{code} {message}")
        self.code = code

    @classmethod
    def from_stderr(cls, stderr: str) -> "QueueError":
        for line in reversed(stderr.strip().splitlines()):
            try:
                error = json.loads(line)["error"]
                return cls(error.get("code", "ERROR"), error.get("message", ""))
            except (ValueError, KeyError, TypeError):
                continue
        return cls("ERROR", " ".join(stderr.split()) or "td failed with no message")


def _version(folder: Path) -> tuple[int, ...]:
    return tuple(int(n) for n in re.findall(r"\d+", folder.parent.name))


def td_bin_folder(home: Path, env: dict[str, str]) -> Path | None:
    """The bin folder of the newest nvm Node that holds `td`. QUEUE_TD_BIN overrides it.

    No shell PATH holds `td`, because nvm loads lazily, and the shebang of `td` needs `node` on the PATH.
    """
    if env.get("QUEUE_TD_BIN"):
        return Path(env["QUEUE_TD_BIN"])
    folders = [td.parent for td in (home / ".nvm/versions/node").glob("*/bin/td")]
    return max(folders, key=_version) if folders else None


def run_td(command: list[str]) -> dict:
    """Run one `td` command with JSON output and return the JSON. A failure raises QueueError."""
    env = dict(os.environ)
    folder = td_bin_folder(Path.home(), env)
    if folder:
        env["PATH"] = os.pathsep.join([str(folder), env.get("PATH", "")])
    td = str(folder / "td") if folder else "td"
    try:
        run = subprocess.run([td, *command, "--json"], capture_output=True, text=True, env=env, timeout=CALL_TIMEOUT)
    except subprocess.TimeoutExpired:
        raise QueueError("TIMEOUT", f"td gave no answer in {CALL_TIMEOUT} seconds") from None
    except FileNotFoundError:
        raise QueueError("NO_TD", "td is not in an nvm Node and not on the PATH") from None
    if run.returncode != 0:
        raise QueueError.from_stderr(run.stderr)
    return json.loads(run.stdout) if run.stdout.strip() else {}


def read_queue() -> Queue:
    """Four reads of `td`: the project, its sections, its open tasks, and the labels."""
    projects = run_td(["project", "list", "--search", PROJECT])
    project = f"id:{project_id(projects)}"
    return Queue.from_data(
        projects,
        run_td(["section", "list", "--project", project]),
        run_td(["task", "list", "--project", project, "--all"]),
        run_td(["label", "list", "--all"]),
    )


# The folders where Homebrew puts `gh`. A run from a clean environment, such as `env -i`, has no PATH to find it.
GH_FOLDERS = ("/opt/homebrew/bin", "/usr/local/bin")


def run_gh(args: list[str], what: str) -> str:
    """Run one `gh` command and return its output. Each call names the repo, so it works from a temp root with no
    remote. A failure raises QueueError, so it warns like a failed `td` call."""
    gh = shutil.which("gh") or shutil.which("gh", path=os.pathsep.join(GH_FOLDERS)) or "gh"
    try:
        run = subprocess.run([gh, *args, "--repo", REPO], capture_output=True, text=True, timeout=CALL_TIMEOUT)
    except subprocess.TimeoutExpired:
        raise QueueError("GH_TIMEOUT", f"gh gave no answer about {what} in {CALL_TIMEOUT} seconds") from None
    except FileNotFoundError:
        raise QueueError("NO_GH", "gh is not on the PATH") from None
    if run.returncode != 0:
        raise QueueError("GH_ERROR", " ".join(run.stderr.split()) or f"gh failed about {what} with no message")
    return run.stdout


def read_pr_state(number: int) -> str:
    """The state of one PR, from `gh`."""
    return pr_state(run_gh(["pr", "view", str(number), "--json", "state"], f"PR #{number}"))


def report_failure(subcommand: str, target: str, error: QueueError) -> int:
    """Print one warning line and return 0. A failed Todoist call never stops the work of a skill."""
    print(f"warning: the queue {subcommand} of {target} failed: {error}. The queue is behind the tracker.")
    return 0


def run_plan(plan: list[list[str]], dry_run: bool) -> None:
    """Print each planned command, and run it unless this is a dry run."""
    for command in plan:
        print("td " + shlex.join(command))
        if not dry_run:
            run_td(command)
    print(f"{len(plan)} command{'' if len(plan) == 1 else 's'}{' planned, none sent' if dry_run else ' sent'}.")


def wait(args: argparse.Namespace) -> tuple[str, list[list[str]]]:
    args.target = f"{args.feature}/wait/{args.kind}"
    return args.target, plan_wait(args.feature, args.kind, args.number, args.done, read_queue())


def take(args: argparse.Namespace) -> tuple[str, list[list[str]]]:
    """Print the title and the description of the task, then plan its claim. A missing task, or a name with more than
    one open task, warns and plans nothing."""
    args.target = args.name
    tasks, plan = plan_take(args.name, args.path, read_queue())
    if not tasks:
        print(f"warning: the queue has no open task named {args.name!r} in Bugs or Quick Wins. Nothing changed.")
    elif len(tasks) > 1:
        print(f"warning: the queue has {len(tasks)} open tasks named {args.name!r} in Bugs or Quick Wins. Rename one "
              "in Todoist, then take it again. Nothing changed.")
    else:
        print(f"{tasks[0]['content']}\n{tasks[0].get('description') or ''}")
    return args.name, plan


def add(args: argparse.Namespace) -> tuple[str, list[list[str]]]:
    """Plan one new task in the section. A section outside Bugs, Quick Wins, and Ideas warns and plans nothing.
    A title or a description with a manager name or a team name prints the hits, plans nothing, and exits 1."""
    args.target = args.title
    if args.section not in ADD_SECTIONS:
        print(f"warning: {args.section!r} is not a section for a new task. Use {', '.join(ADD_SECTIONS)}. "
              "Nothing changed.")
        return args.title, []
    known = names.load_names(args.root)
    hits = names.find_hits({"the title": args.title, "the description": args.description}, known)
    if hits:
        print(names.report(hits, len(known)))
        args.refused = True
        return args.title, []
    return args.title, plan_add(args.section, args.title, args.description, read_queue())


def fetch_main(root: Path) -> None:
    """Fetch main from origin, so the sweep sees each merge on GitHub. A failed fetch warns, and the sweep reads the
    last fetched main."""
    if not _is_repo_top(root):
        return
    try:
        fetch = _git(root, "fetch", "--quiet", "origin", "main", timeout=CALL_TIMEOUT)
    except subprocess.TimeoutExpired:
        error = f"no answer in {CALL_TIMEOUT} seconds"
    else:
        error = (" ".join(fetch.stderr.split()) or "no message") if fetch.returncode != 0 else None
    if error:
        print(f"warning: git fetch origin main failed: {error}. The sweep reads the last fetched main.")


def sweep(args: argparse.Namespace) -> tuple[str, list[list[str]]]:
    # A failed read names what the sweep reads in the warning.
    args.target = "each open Merge PR task"
    fetch_main(args.root)
    queue = read_queue()
    return "sweep", plan_sweep(args.root, queue, {number: read_pr_state(number) for number in merge_prs(queue)})


# The completed-task read of `td` covers at most 93 days per call.
COMPLETED_DAYS = 90


def pull(args: argparse.Namespace) -> tuple[str, list[tuple[str, str]]]:
    """Every read comes before the first write, so a failed read changes no file."""
    args.target = args.feature
    args.run = lambda plan, dry_run: write_statuses(args.root, plan, dry_run)
    queue_id = project_id(run_td(["project", "list", "--search", PROJECT]))
    project = f"id:{queue_id}"
    queue = Queue(queue_id, {}, run_td(["task", "list", "--project", project, "--all"])["results"], set())
    today = date.today()
    completed = run_td(["completed", "list", "--project", project, "--since",
                        (today - timedelta(days=COMPLETED_DAYS)).isoformat(), "--until",
                        (today + timedelta(days=1)).isoformat(), "--all"])
    return args.feature, plan_pull(args.root, args.feature, queue, completed,
                                   lambda task_id: run_td(["comment", "list", f"id:{task_id}", "--all"]))


def main(argv: list[str]) -> int:
    # Each subcommand shares --dry-run and --root, and returns its target and its plan.
    shared = argparse.ArgumentParser(add_help=False)
    shared.add_argument("--dry-run", action="store_true", help="print the td commands and send nothing")
    shared.add_argument("--root", type=Path, default=Path(__file__).resolve().parent.parent,
                        help="read the tracker under this folder in place of the repo root")
    parser = argparse.ArgumentParser(description="Make the Todoist queue match the tracker in .scratch/.")
    subcommands = parser.add_subparsers(dest="subcommand", required=True)
    wait_parser = subcommands.add_parser("wait", parents=[shared], help="open or complete the wait task of one step")
    wait_parser.add_argument("feature", help="the feature slug, which names the section")
    wait_parser.add_argument("kind", choices=WAIT_TITLES, help="the step that waits on Brian")
    wait_parser.add_argument("number", nargs="?", type=int, help="the number of the PR, for merge-pr")
    wait_parser.add_argument("--done", action="store_true", help="complete the wait task")
    wait_parser.set_defaults(plan=wait)
    sweep_parser = subcommands.add_parser("sweep", parents=[shared], help="close the tasks of each merged PR")
    sweep_parser.set_defaults(plan=sweep)
    pull_parser = subcommands.add_parser("pull", parents=[shared],
                                         help="write the triage in the queue into the Status lines of a feature")
    pull_parser.add_argument("feature", help="the feature slug, the folder under .scratch/")
    pull_parser.set_defaults(plan=pull)
    take_parser = subcommands.add_parser("take", parents=[shared],
                                         help="claim the open task of a name in Bugs or Quick Wins")
    take_parser.add_argument("name", help="the title of the task")
    take_parser.add_argument("path", help="the key line of the task: <folder>/pr/<n> for a 4ag:fix PR")
    take_parser.set_defaults(plan=take)
    add_parser = subcommands.add_parser("add", parents=[shared],
                                        help="file one new task with the label needs-triage in Bugs, Quick Wins, or Ideas")
    add_parser.add_argument("section", help="Bugs, Quick Wins, or Ideas")
    add_parser.add_argument("title", help="the title of the task")
    add_parser.add_argument("--description", default="", help="the text of the task, with no key line")
    add_parser.set_defaults(plan=add)
    args = parser.parse_args(argv)
    if args.subcommand == "wait" and args.kind == "merge-pr" and args.number is None and not args.done:
        wait_parser.error("merge-pr needs the number of the PR")

    try:
        _, plan = args.plan(args)
        if getattr(args, "refused", False):
            return 1
        # A subcommand that writes files in place of `td` commands sets its own runner.
        getattr(args, "run", run_plan)(plan, args.dry_run)
    except QueueError as error:
        return report_failure(args.subcommand, getattr(args, "target", args.subcommand), error)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
