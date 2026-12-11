"""
Fails on a Python file that starts a git child process with the GIT_* variables of a commit hook. Under the hook, such a
call wrote core.bare=true to the config of the repo (2026-12-08). A copy of the filter drifts: commit 6e95fcbe fixed two
copies that dropped only 3 variables. So each git call passes the env of the one owner, scripts/git_env.py.
Run `python3 scripts/git_env_rule.py [root]`. The exit code is 1 when a file breaks the rule.
"""
import ast
import os
import re
import sys
from pathlib import Path

SKIPPED = {"node_modules", ".git", ".venv", ".next", ".scratch", ".pnpm-store", ".claude", "dist", "build", "__pycache__"}
OWNER = ("scripts/git_env.py", "git_env.clean_env")
# A copy of the owner, for a folder whose tests cannot import scripts/ with no path hack. Each copy drops every GIT_*.
# The rerun job checks out scripts/rerun.py alone from main, so that file imports no other script.
COPIES = {"apps/pipeline/tests/": ("apps/pipeline/tests/rule_report.py", "rule_report.clean_git_env"),
          "scripts/rerun.py": ("scripts/rerun.py", "clean_env")}
ENV_FUNCTIONS = {"clean_env", "clean_git_env"}
COPY_NAME = re.compile(r"clean_(?:git_)?env")
# Only a file with one of these marks can hold a git call, a copy, or a name of the owner env, so the rest go unparsed.
MARKS = re.compile(r'"git"|GIT_|clean_')
SUBPROCESS_CALLS = {"run", "check_output", "check_call", "call", "Popen"}
# Each file whose git calls keep the env of their caller, with the reason.
KEPT = {
    "scripts/changed_apps.py": "It runs in the hook and reads the staged index of the commit on purpose.",
    "scripts/main_guard.py": "It runs in the hook and reads the branch and the staged paths of the commit on purpose.",
    "scripts/api_change.py": "Only CI runs it, and CI sets no GIT_* variable.",
    "scripts/ci_select.py": "It reads the repo of its caller. Its test passes the owner env to the process.",
    "scripts/judge_diff.py": "A Step script acts on the checkout of its caller, and no hook runs it.",
    "scripts/merge_ticket.py": "A Step script acts on the checkout of its caller, and no hook runs it.",
    "scripts/pr_record.py": "A Step script acts on the checkout of its caller, and no hook runs it.",
    "scripts/retro_run.py": "A Step script acts on the checkout of its caller, and no hook runs it.",
    "scripts/scope.py": "A Step script acts on the checkout of its caller, and no hook runs it.",
    "scripts/worktree.py": "A Step script acts on the checkout of its caller, and no hook runs it.",
    "scripts/test_adr_index.py": "It lists the tracked files of the repo itself from the root, so a staged file counts.",
    "scripts/test_readme_paths.py": "It lists the tracked files of the repo itself from the root, so a staged file counts.",
    "scripts/test_verdict.py": "git hash-object without -w reads and writes no repo.",
    "apps/api/tests/test_ask.py": "git check-ignore reads the ignore files of the repo itself and writes nothing.",
    "apps/pipeline/src/cornerstone/publish.py": "The publish commits to the repo of its caller. Its tests drop the GIT_* "
                                                "variables of the process first.",
    "apps/pipeline/src/cornerstone/cli.py": "Product code asks the repo of its caller if git ignores a folder.",
    "apps/pipeline/src/cornerstone/evidence_eval.py": "Product code cannot import scripts/ or the tests. Its own filter "
                                                      "drops GIT_DIR, GIT_INDEX_FILE, and GIT_WORK_TREE.",
}


def names_in(node: ast.AST) -> set[str]:
    return {each.id if isinstance(each, ast.Name) else each.attr
            for each in ast.walk(node) if isinstance(each, (ast.Name, ast.Attribute))}


def is_git_call(node: ast.AST) -> bool:
    return (isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute) and node.func.attr in SUBPROCESS_CALLS
            and names_in(node.func.value) == {"subprocess"} and bool(node.args)
            and isinstance(node.args[0], (ast.List, ast.Tuple)) and bool(node.args[0].elts)
            and isinstance(node.args[0].elts[0], ast.Constant) and node.args[0].elts[0].value == "git")


def clean_names(nodes: list[ast.AST]) -> set[str]:
    """The names that hold the owner env: each target of an assignment whose value calls the owner."""
    clean = set()
    for node in nodes:
        if isinstance(node, (ast.Assign, ast.AnnAssign)) and node.value and names_in(node.value) & ENV_FUNCTIONS:
            targets = node.targets if isinstance(node, ast.Assign) else [node.target]
            clean |= {name for target in targets for name in names_in(target)} - {"self", "cls"}
    return clean


def file_offenses(relative: str, nodes: list[ast.AST], text: str, exported: dict[str, set[str]]) -> list[str]:
    owner = next((copy for folder, copy in COPIES.items() if relative.startswith(folder)), OWNER)
    clean = ENV_FUNCTIONS | clean_names(nodes) | {
        alias.name for node in nodes if isinstance(node, ast.ImportFrom)
        for alias in node.names if alias.name in exported.get(node.module, ())}
    found = []
    for node in nodes:
        if isinstance(node, ast.FunctionDef) and COPY_NAME.search(node.name) and relative not in (OWNER[0], owner[0]):
            found.append((node.lineno, "This copy of the git env filter can drift. Delete it and use "
                                       f"{owner[1]}()."))
        if is_git_call(node) and relative not in KEPT:
            env = next((each.value for each in node.keywords if each.arg == "env"), None)
            if env is None or not names_in(env) & clean:
                found.append((node.lineno, f"This git call keeps the hook env. Pass env={owner[1]}()."))
    if relative == owner[0] and 'startswith("GIT_")' not in text:
        found.append((1, 'This copy of the git env filter drops only some GIT_* variables. Drop each name that '
                         'startswith("GIT_").'))
    return [f"{relative}:{line}  {message}" for line, message in sorted(found)]


def check_git_env(root: Path) -> list[str]:
    parsed = {}
    for folder, names, files in os.walk(root):
        names[:] = sorted(name for name in names if name not in SKIPPED)
        for name in sorted(files):
            path = Path(folder) / name
            if name.endswith(".py") and MARKS.search(text := path.read_text(errors="replace")):
                parsed[path.relative_to(root).as_posix()] = (list(ast.walk(ast.parse(text))), text)
    exported = {Path(relative).stem: clean_names(nodes) for relative, (nodes, _) in parsed.items()}
    return [offense for relative, (nodes, text) in parsed.items()
            for offense in file_offenses(relative, nodes, text, exported)]


if __name__ == "__main__":
    offenses = check_git_env(Path(sys.argv[1] if len(sys.argv) > 1 else "."))
    for offense in offenses:
        print(offense)
    sys.exit(1 if offenses else 0)
