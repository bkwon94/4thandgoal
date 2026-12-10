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

PROJECT = "4thandgoal"
REPO = "bkwon94/4thandgoal"
GITHUB = f"https://github.com/{REPO}/blob/main"

# The statuses that Brian sets in the queue. A push writes one of them only when it makes the task.
TRIAGE_STATUSES = ("needs-triage", "needs-info", "ready-for-agent", "ready-for-human")
# The statuses that only the skills set. A push always writes them.
FLOW_STATUSES = ("in-progress", "in-review", "blocked")
OPEN_STATUSES = TRIAGE_STATUSES + FLOW_STATUSES
# The statuses of a closed ticket. Only the flow sets them.
CLOSED_STATUSES = ("done", "wontfix")
APPS = ("site", "pipeline", "api")
# A push replaces only these labels on a task, and keeps every other label that Brian adds.
FLOW_LABELS = OPEN_STATUSES + ("wontfix", "decision") + APPS

# An open decision ticket waits on Brian or on an agent by its kind. A grill and a prototype need Brian. A research and
# a spec ticket are work that an agent clears.
DECISION_KINDS = {"grill": "ready-for-human", "prototype": "ready-for-human", "research": "ready-for-agent",
                  "spec": "ready-for-agent"}

# The metadata lines of a ticket, such as "**Status:** ready-for-agent". The Status line may be plain or bold, as in
# the tracker rule of the pipeline and of the site.
STATUS_LINE = re.compile(r"^(?:\*\*)?Status:(?:\*\*)?[ \t]*(\S*)", re.MULTILINE)
KIND_LINE = re.compile(r"^\*\*Kind:\*\*\s*(\S*)", re.MULTILINE)
BLOCKED_LINE = re.compile(r"^\*\*Blocked by:\*\*\s*(.*?)\s*$", re.MULTILINE)
WHAT_TO_BUILD = re.compile(r"^\*\*What to build:\*\*\s*(.+)$", re.MULTILINE)
# A paragraph that is not prose: a heading, a metadata line such as "**Kind:** grill", or a pointer such as "Map: x".
NOT_PROSE = re.compile(r"^(#|\*\*[^*]+:\*\*|[A-Z][A-Za-z ]*: |[-*] |\d+\. )")
H1 = re.compile(r"^#\s+(?:(\d+):\s*)?(.+?)\s*$", re.MULTILINE)
SUMMARY_LIMIT = 500
# A dead network can hang one `td` call for about 2 minutes, because the SDK retries. A push gives up sooner. A `gh`
# call has the same limit.
CALL_TIMEOUT = 10


@dataclass(frozen=True)
class Ticket:
    """One ticket or decision ticket, as the push reads it from its file."""
    key: str
    feature: str
    title: str
    status: str
    decision: bool
    apps: tuple[str, ...]
    description: str


def _feature(key: str) -> str:
    """The feature slug, the folder under .scratch/, which names the section of the task."""
    return key.split("/")[1]


# A quick file sits in one shared folder, not in a feature folder. The folder names a fixed section of its own, and
# the sweep never archives it, because Brian drops new tasks there from his phone.
QUICK_SECTIONS = {"bugs": "Bugs", "quick-wins": "Quick Wins"}
# A quick run lives on its own branch, `bug-<slug>` or `win-<slug>`, not on a spec branch named for its folder.
QUICK_BRANCH_PREFIXES = {"bugs": "bug", "quick-wins": "win"}


def section_name(feature: str) -> str:
    """The name of the queue section of a feature. A quick folder has a fixed name. Any other feature keeps its slug."""
    return QUICK_SECTIONS.get(feature, feature)


def _section(feature: str, queue: "Queue") -> tuple[str, str | None]:
    """The section name of the feature, and its id in the queue, or None when the queue has no such section."""
    name = section_name(feature)
    return name, queue.sections.get(name)


def _app_words(text: str) -> tuple[str, ...]:
    """The app labels that a text names, in the order of APPS. `both` names the site and the pipeline."""
    words = set(re.findall(r"[a-z]+", text.lower()))
    if "both" in words:
        words |= {"site", "pipeline"}
    return tuple(app for app in APPS if app in words)


# A reader gives the text of a file by its path from the repo root, or None when the file does not exist. It reads the
# checkout, or a branch for a feature on a live spec branch.
Reader = Callable[[str], "str | None"]


def checkout_reader(root: Path) -> Reader:
    """Read the files of the checkout at the root."""
    def read(path: str) -> str | None:
        file = root / path
        return file.read_text() if file.is_file() else None
    return read


def branch_reader(root: Path, branch: str) -> Reader:
    """Read the files of a branch of the repo at the root, with no checkout of that branch."""
    def read(path: str) -> str | None:
        show = _git(root, "show", f"{branch}:{path}")
        return show.stdout if show.returncode == 0 else None
    return read


def _apps(read: Reader, key: str) -> tuple[str, ...]:
    """The app of a ticket: the subfolder of a shared feature, else the App column of its row in state.md, else the
    Apps line of its PRD."""
    parts = key.split("/")
    if len(parts) > 3 and parts[2] in APPS:
        return (parts[2],)
    feature = parts[1]
    state = read("docs/agents/state.md")
    if state is not None:
        row = re.compile(rf"^\|\s*`?{re.escape(feature)}`?\s*\|\s*([^|]*)\|", re.MULTILINE)
        apps = _app_words(" ".join(row.findall(state)))
        if apps:
            return apps
    prd = read(f".scratch/{feature}/PRD.md")
    if prd is not None:
        line = re.search(r"^Apps:([^.\n]*)", prd, re.MULTILINE)
        if line:
            return _app_words(line.group(1))
    return ()


def _on_main(root: Path, key: str) -> bool:
    """Whether the file exists on the branch main of the repo at the root.

    A root that is not the top of a git repo has no main, such as a folder of fixtures inside the repo.
    """
    return _is_repo_top(root) and _git(root, "cat-file", "-e", f"main:{key}").returncode == 0


def _git(root: Path, *args: str, timeout: float | None = None) -> subprocess.CompletedProcess:
    """Run one git command in the repo at the root, with no GIT_ variable from a hook."""
    return subprocess.run(["git", "-C", str(root), *args], capture_output=True, text=True, env=_clean_git_env(),
                          timeout=timeout)


def _is_repo_top(root: Path) -> bool:
    """Whether the root is the top of a git repo, and not a folder inside one."""
    top = _git(root, "rev-parse", "--show-toplevel")
    return top.returncode == 0 and Path(top.stdout.strip()).resolve() == root.resolve()


def _clean_git_env() -> dict[str, str]:
    """The environment with no GIT_ variable. A git hook sets GIT_DIR and GIT_INDEX_FILE, which would point the call at
    the repo of the hook in place of the root."""
    return {name: value for name, value in os.environ.items() if not name.startswith("GIT_")}


def _summary(text: str) -> str | None:
    """The inline `**What to build:**` text, or else the first paragraph of prose of the body, cut to 500 characters."""
    match = WHAT_TO_BUILD.search(text)
    if match:
        summary = match.group(1)
    else:
        paragraphs = (p.strip() for p in re.split(r"\n\s*\n", text))
        summary = next((p for p in paragraphs if p and not NOT_PROSE.match(p)), None)
        if summary is None:
            return None
    summary = " ".join(summary.split())
    return summary if len(summary) <= SUMMARY_LIMIT else summary[:SUMMARY_LIMIT - 3] + "..."


def load_ticket(root: Path, path: Path) -> Ticket:
    """Read the ticket at the path. The key is its path from the root, as the first line of the task description."""
    key = path.resolve().relative_to(root.resolve()).as_posix()
    return ticket_of(root, key, path.read_text(), checkout_reader(root))


def ticket_of(root: Path, key: str, text: str, read: Reader) -> Ticket:
    """The ticket with the key and the text. The reader gives state.md and the PRD from the same place as the text."""
    path = Path(key)
    number, name = H1.search(text).groups()
    number = number or path.name.split("-")[0]
    quick = _is_quick(key)
    decision = _is_decision(path)
    status = _status(text)
    if decision and status == "open":
        status = DECISION_KINDS.get(_first(KIND_LINE, text), "needs-triage")
    # A ticket with no Status line is open. An odd word, which the tracker rule rejects, never becomes a label.
    if status not in OPEN_STATUSES + CLOSED_STATUSES:
        status = "needs-triage"
    blocked = _first(BLOCKED_LINE, text)
    # "None (can start immediately)." and "none. Before this ticket, ..." both mean no blocker.
    if blocked and re.match(r"none\b", blocked, re.IGNORECASE):
        blocked = None
    feature = _feature(key)
    apps = _apps(read, key)
    lines = [
        f"4ag: {key}",
        f"App: {', '.join(apps)}" if apps else None,
        f"Blocked by: {blocked}" if blocked else None,
        f"{GITHUB}/{key}" if _on_main(root, key) else _branch_line(key),
        _summary(text),
    ]
    if quick:
        # A quick file has no number. Its slug is not a number, so the title is the H1 alone.
        title = name
    else:
        title = f"Decision {number}: {name}" if decision else f"{number} {name}"
    return Ticket(
        key=key, feature=feature, title=title,
        status=status, decision=decision, apps=apps, description="\n".join(line for line in lines if line),
    )


def _status(text: str) -> str:
    """The first word of the Status line of a ticket, in lowercase with no trailing punctuation, or "" when it has
    none. The tracker rule of the pipeline and of the site read it the same way."""
    return (_first(STATUS_LINE, text) or "").lower().rstrip(".,;:")


def _branch_line(key: str) -> str:
    """The line that names the branch of a file off main: the branch of a quick run, or the spec branch of a feature."""
    feature = _feature(key)
    if _is_quick(key):
        return f"On the branch {QUICK_BRANCH_PREFIXES[feature]}-{Path(key).stem}."
    return f"On the spec branch {feature}."


def _is_quick(key: str) -> bool:
    """Whether the file of the key is a quick file, `.scratch/bugs/<slug>.md` or `.scratch/quick-wins/<slug>.md`."""
    return _feature(key) in QUICK_SECTIONS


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


def plan_push(ticket: Ticket, queue: Queue) -> list[list[str]]:
    """The `td` commands that make the task of the ticket match its file. Each command omits the leading `td`.

    No command sets the priority or the order, because the queue owns them. A quick file of several items can have
    several tasks with its key line, one for each task that `take` claimed, so the push plans each of them. Two tasks
    plan the same `label create` or `section create`, so the second copy drops out.
    """
    tasks = [task for task in queue.tasks if _key(task) == ticket.key]
    closed = ticket.status in CLOSED_STATUSES
    if not tasks:
        # A closed ticket never enters the queue.
        return [] if closed else _plan_ticket_add(ticket, queue)
    plan: list[list[str]] = []
    for task in tasks:
        plan += [command for command in _plan_task_update(ticket, task, queue) if command not in plan]
    return plan


def _plan_task_update(ticket: Ticket, task: dict, queue: Queue) -> list[list[str]]:
    """The `td` commands that make one task of the ticket match its file."""
    labels = _labels(ticket, task["labels"])
    plan = [["label", "create", "--name", label] for label in labels
            if label in FLOW_LABELS and label not in queue.labels]
    update = []
    # The task of a quick file is often a task that Brian filed and `take` claimed. It keeps the title and the text of
    # Brian, so a push changes only its labels and its section.
    if not _is_quick(ticket.key):
        if task["content"] != ticket.title:
            update += ["--content", ticket.title]
        if _bare_links(task["description"]) != ticket.description:
            update += ["--description", ticket.description]
    if set(labels) != set(task["labels"]):
        update += ["--labels", ",".join(labels)]
    if update:
        plan.append(["task", "update", f"id:{task['id']}", *update])
    name, section = _section(ticket.feature, queue)
    if section is None:
        plan.append(_section_create(name, queue))
        plan.append(["task", "move", f"id:{task['id']}", "--project", f"id:{queue.project_id}",
                     "--section", name])
    elif task["sectionId"] != section:
        plan.append(["task", "move", f"id:{task['id']}", "--section", f"id:{section}"])
    # Only the merge sweep completes the task of a done ticket. A done decision ticket has no merge, so it completes
    # here.
    if ticket.status == "wontfix" or (ticket.status == "done" and ticket.decision):
        plan.append(["task", "complete", f"id:{task['id']}"])
    return plan


# Todoist stores a bare URL in a description as a markdown link with the title of the page, `[<title>](<url>)`.
TITLED_LINK = re.compile(r"\[[^\]\n]*\]\((https?://[^)\s]+)\)")


def _bare_links(description: str) -> str:
    """The description with each titled link back as its bare URL, as the push writes it."""
    return TITLED_LINK.sub(r"\1", description)


def _labels(ticket: Ticket, current: list[str]) -> list[str]:
    """The labels of the task: the labels of Brian outside the flow, then the status, `decision`, and the apps.

    A flow status in the file always wins. A triage status that Brian set in the queue wins over a triage status
    in the file, because the queue owns the triage. A flow label in the queue gives way to the file, because only
    the skills set a flow label, and a file back at a triage status means a skill moved the ticket on.
    """
    others = [label for label in current if label not in FLOW_LABELS]
    queued = next((label for label in current if label in OPEN_STATUSES), None)
    if ticket.status in TRIAGE_STATUSES and queued in TRIAGE_STATUSES:
        status = queued
    elif ticket.status == "done":
        # A done decision ticket completes with no status label. A done ticket keeps its label until the sweep.
        status = None if ticket.decision else queued
    else:
        status = ticket.status
    flow = [status] if status else []
    return others + flow + (["decision"] if ticket.decision else []) + list(ticket.apps)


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


def _plan_ticket_add(ticket: Ticket, queue: Queue) -> list[list[str]]:
    """Make the task of the ticket, and first each missing label."""
    labels = _labels(ticket, [])
    plan = [["label", "create", "--name", label] for label in labels if label not in queue.labels]
    return plan + _plan_task_add(ticket.title, section_name(ticket.feature), labels, ticket.description, queue)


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
    description has no key line, because `take` or `push` adds it later. The caller checks the section against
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
    """The `td` commands that close the tasks of each merged spec PR, given the state of the PR of each wait task.

    For a merged PR, the task of each ticket that is `done` on main completes, then the wait task. A ticket still open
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
        state = states.get(int(MERGE_PR_TITLE.match(wait["content"]).group(1)))
        if state == "MERGED":
            for task in queue.tasks:
                key = _key(task) or ""
                if key.startswith(f".scratch/{feature}/") and _done_on_main(root, ref, key):
                    complete(task)
            complete(wait)
            if feature not in swept:
                swept.append(feature)
        elif state == "CLOSED":
            labels = [label for label in wait["labels"] if label not in OPEN_STATUSES] + ["blocked"]
            if set(labels) != set(wait["labels"]):
                plan.append(["task", "update", f"id:{wait['id']}", "--labels", ",".join(labels)])

    for feature in swept:
        # A quick section stays, because Brian drops new tasks there. Each other feature keeps its slug as its name.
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


IDEAS = "Ideas"
# The filter of the steps that wait on Brian. Its query reads the project and the label, not a description.
WAITS_FILTER = ("Waits on Brian", f"#{PROJECT} & @ready-for-human")
# A ticket or a decision ticket is a file such as `03-the-skill-sync.md`. A research ticket keeps its notes beside it
# in `03-the-skill-sync.notes.md`, which is not a ticket.
TICKET_FILE = re.compile(r"^\d+-[^.]+\.md$")


def spec_branches(root: Path) -> list[str]:
    """The local branches that hold a feature folder of their own name, `.scratch/<branch>/`, in name order.

    A root that is not the top of a git repo has no branch, such as a folder of fixtures inside the repo.
    """
    if not _is_repo_top(root):
        return []
    refs = _git(root, "for-each-ref", "--format=%(refname:short)", "refs/heads")
    return sorted(branch for branch in refs.stdout.split()
                  if _git(root, "cat-file", "-e", f"{branch}:.scratch/{branch}").returncode == 0)


def _is_ticket(key: str) -> bool:
    parts = key.split("/")
    return parts[-2] in ("issues", "decisions") and TICKET_FILE.match(parts[-1]) is not None


def _branch_tickets(root: Path, branch: str) -> list[str]:
    """The keys of the tickets and decision tickets of the feature on its spec branch."""
    files = _git(root, "ls-tree", "-r", "--name-only", branch, "--", f".scratch/{branch}/").stdout.split("\n")
    return sorted(key for key in files if key and _is_ticket(key))


def plan_import(root: Path, queue: Queue, filters: dict, prs: dict[str, list[dict]]) -> list[list[str]]:
    """The `td` commands that load the open work into the queue, given the PRs of each spec branch from `gh`.

    First come the labels of the flow, the Ideas section, and the filter, each only when it is missing. Then a push
    of each ticket and decision ticket, and a wait task for each open PR of a live spec. A live spec branch has no
    merged PR, and its feature reads from the branch. Each other feature reads from the checkout. A squash merge leaves
    the commits of the branch off main, so only `gh` tells a merged branch.
    """
    plan = [["label", "create", "--name", label] for label in FLOW_LABELS if label not in queue.labels]
    if IDEAS not in queue.sections:
        plan.append(_section_create(IDEAS, queue))
    name, query = WAITS_FILTER
    if not any(item["name"] == name for item in filters["results"]):
        plan.append(["filter", "create", "--name", name, "--query", query])
    # The pushes below see each label of the flow, because the first commands make the missing ones.
    pushes = Queue(queue.project_id, queue.sections, queue.tasks, queue.labels | set(FLOW_LABELS))

    live = [branch for branch in spec_branches(root)
            if branch in prs and not any(pr["state"] == "MERGED" for pr in prs[branch])]
    checkout = root / ".scratch"
    features = {path.name for path in checkout.iterdir() if path.is_dir()} if checkout.is_dir() else set()
    for feature in sorted(features | set(live)):
        if feature in live:
            read = branch_reader(root, feature)
            keys = _branch_tickets(root, feature)
        else:
            read = checkout_reader(root)
            keys = [path.relative_to(root).as_posix() for path in _feature_tickets(root, feature)]
        for key in keys:
            plan += plan_push(ticket_of(root, key, read(key), read), pushes)
        for pr in prs.get(feature, []) if feature in live else []:
            if pr["state"] == "OPEN":
                plan += plan_wait(feature, "merge-pr", pr["number"], False, pushes)

    # Each push plans the section of a new feature, so the second plan of the same section drops out.
    unique: list[list[str]] = []
    for command in plan:
        if command[:2] != ["section", "create"] or command not in unique:
            unique.append(command)
    return unique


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


def read_prs(branch: str) -> list[dict]:
    """The number and the state of each PR from the branch, from `gh`."""
    return json.loads(run_gh(["pr", "list", "--head", branch, "--state", "all", "--json", "number,state"],
                             f"the PRs of {branch}"))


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


def _ticket_path(root: Path, given: str) -> Path:
    """The path of a ticket, given as an absolute path, a path from the root, or a path from the current folder."""
    path = Path(given)
    if path.is_absolute():
        return path
    return root / path if (root / path).is_file() else Path.cwd() / path


def push(args: argparse.Namespace) -> tuple[str, list[list[str]]]:
    ticket = load_ticket(args.root, _ticket_path(args.root, args.path))
    # A failed read below names the ticket by its key in the warning.
    args.target = ticket.key
    return ticket.key, plan_push(ticket, read_queue())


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


def import_(args: argparse.Namespace) -> tuple[str, list[list[str]]]:
    args.target = "the open work"
    queue = read_queue()
    filters = run_td(["filter", "list"])
    return "import", plan_import(args.root, queue, filters,
                                 {branch: read_prs(branch) for branch in spec_branches(args.root)})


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
    push_parser = subcommands.add_parser("push", parents=[shared], help="make the task of one ticket match its file")
    push_parser.add_argument("path", help="the path of a ticket or a decision ticket")
    push_parser.set_defaults(plan=push)
    wait_parser = subcommands.add_parser("wait", parents=[shared], help="open or complete the wait task of one step")
    wait_parser.add_argument("feature", help="the feature slug, which names the section")
    wait_parser.add_argument("kind", choices=WAIT_TITLES, help="the step that waits on Brian")
    wait_parser.add_argument("number", nargs="?", type=int, help="the number of the PR, for merge-pr")
    wait_parser.add_argument("--done", action="store_true", help="complete the wait task")
    wait_parser.set_defaults(plan=wait)
    sweep_parser = subcommands.add_parser("sweep", parents=[shared], help="close the tasks of each merged spec PR")
    sweep_parser.set_defaults(plan=sweep)
    pull_parser = subcommands.add_parser("pull", parents=[shared],
                                         help="write the triage in the queue into the Status lines of a feature")
    pull_parser.add_argument("feature", help="the feature slug, the folder under .scratch/")
    pull_parser.set_defaults(plan=pull)
    take_parser = subcommands.add_parser("take", parents=[shared],
                                         help="claim the open task of a name in Bugs or Quick Wins")
    take_parser.add_argument("name", help="the title of the task")
    take_parser.add_argument("path", help="the path of the quick file, which becomes the key line of the task")
    take_parser.set_defaults(plan=take)
    add_parser = subcommands.add_parser("add", parents=[shared],
                                        help="file one new task with the label needs-triage in Bugs, Quick Wins, or Ideas")
    add_parser.add_argument("section", help="Bugs, Quick Wins, or Ideas")
    add_parser.add_argument("title", help="the title of the task")
    add_parser.add_argument("--description", default="", help="the text of the task, with no key line")
    add_parser.set_defaults(plan=add)
    import_parser = subcommands.add_parser("import", parents=[shared],
                                           help="load the open work, the labels, Ideas, and the filter into the queue")
    import_parser.set_defaults(plan=import_)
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
