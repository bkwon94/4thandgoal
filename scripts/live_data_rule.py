"""
Fails on a Python test file that reads the live files of a real client: clients/<slug>/published, data, or build. A
weekly publish rewrites those files, so a test that pins a team name, a roster, or a week number of them fails on main
(#61, #95, #97). The site tests read a fixed copy under apps/site/src/fixtures/sites/, and a Python test reads one under
tests/fixtures/. LIVE_READERS holds each file that reads live data now, with its kind and its reason. The list only gets
shorter: an entry whose file reads no live data fails too.
Run `python3 scripts/live_data_rule.py [root]`. The exit code is 1 when a file breaks the rule.
"""
import ast
import re
import sys
from pathlib import Path

TEST_FOLDERS = ("apps/pipeline/tests", "apps/api/tests", "packages/*/python/tests")
LIVE_FOLDERS = {"published", "data", "build"}
FIX = "Read a fixed copy under tests/fixtures/. A publish rewrites the live files."
# Only a file with a quoted live folder name and a mark of a client folder can build a live path, so the rest go
# unparsed. A file that names a client path of a helper module, such as SAVED of conftest.py, is parsed too.
FOLDER_MARK = re.compile(r"""["'](?:[^"'\n]*/)?(?:published|data|build)(?:/[^"'\n]*)?["']""")
CLIENT_MARK = re.compile(r"""["']clients["'/]|client_dir|\.folder\b""")
SHAPE = "checks the shape of each live file, pins no value"
PINS = "pins a value"
# Each file that reads live data now, with its kind and its reason. A later fix moves each PINS file to a fixed copy.
LIVE_READERS: dict[str, tuple[str, str]] = {
    "apps/pipeline/tests/conftest.py": (PINS, "SAVED and saved_repo give saved cpc data to tests that pin it."),
    "apps/pipeline/tests/test_facts_league.py": (PINS, "It pins the names and scores of saved weeks 7 and 13."),
    "apps/pipeline/tests/test_league_settings.py": (PINS, "It pins the settings of the saved league files."),
    "apps/pipeline/tests/test_manager_grade.py": (SHAPE, "It checks the four slots of each live grade."),
    "apps/pipeline/tests/test_measures.py": (PINS, "It pins the measures of a trade of saved week 8."),
    "apps/pipeline/tests/test_midseason.py": (PINS, "It pins the midseason report of the saved cpc weeks."),
    "apps/pipeline/tests/test_midseason_draft.py": (PINS, "It pins the draft of the saved norcal weeks."),
    "apps/pipeline/tests/test_sheet_impact.py": (PINS, "It pins the playoff odds of saved week 8."),
    "apps/pipeline/tests/test_sim.py": (PINS, "It pins the sim of saved weeks 8, 10, and 11."),
    "apps/pipeline/tests/test_sim_tiebreak.py": (PINS, "It pins the seeds of each saved bracket."),
    "apps/pipeline/tests/test_snapshot.py": (PINS, "It pins the rank of a receiver in saved week 8."),
    "apps/pipeline/tests/test_topics.py": (PINS, "It pins the Answers of published weeks 8 and 9."),
    "apps/pipeline/tests/test_week_line.py": (PINS, "It pins the trade window of saved week 8."),
    "apps/pipeline/tests/test_writer.py": (PINS, "It pins the prose facts of saved week 8."),
    "apps/api/tests/test_api.py": (PINS, "Its sources read the trending adds of saved week 9."),
    "apps/api/tests/test_next_matchup.py": (PINS, "It pins the league spread of the published sim."),
    "apps/api/tests/test_nfl_game.py": (PINS, "It pins the NFL game card of the saved cpc history."),
    "apps/api/tests/test_personal_topics.py": (PINS, "It pins the personal Answers of saved week 9."),
    "apps/api/tests/test_start_sit.py": (PINS, "It pins the lineup of the saved cpc history."),
    "apps/api/tests/test_trade_topics.py": (PINS, "It pins the rosters of saved week 9."),
}


def segments(node: ast.AST) -> list[str | None]:
    """The path parts of the right side of a /: the parts of a string, or None for a part that is not a constant."""
    if isinstance(node, ast.Constant) and isinstance(node.value, str):
        return [part for part in node.value.split("/") if part]
    return [None]


def kind(node: ast.AST, names: dict[str, str]) -> str | None:
    """Where a path expression points: "repo" for the checkout, "clients", "client" for a real client, "client object"
    for cpc_client() with no folder of its own, "live" inside a live folder, or None for any other place."""
    if isinstance(node, ast.Name):
        return "repo" if node.id == "__file__" else names.get(node.id)
    if isinstance(node, ast.Attribute):
        inner = kind(node.value, names)
        return "client" if inner == "client object" and node.attr == "folder" else inner if inner == "repo" else None
    if isinstance(node, ast.Subscript):
        return "repo" if kind(node.value, names) == "repo" else None
    if isinstance(node, ast.Call):
        func = node.func.id if isinstance(node.func, ast.Name) else None
        if func == "client_dir" and node.args and kind(node.args[0], names) == "repo":
            return "client"
        if func == "cpc_client" and not {"at", "root"} & {each.arg for each in node.keywords}:
            return "client object"
        parts = [node.func.value] if isinstance(node.func, ast.Attribute) else node.args if func == "Path" else []
        return "repo" if any(kind(part, names) == "repo" for part in parts) else None
    if isinstance(node, ast.BinOp) and isinstance(node.op, ast.Div):
        place = kind(node.left, names)
        for part in segments(node.right):
            place = {"repo": "clients" if part == "clients" else None, "clients": "client",
                     "client": "live" if part in LIVE_FOLDERS else None, "live": "live"}.get(place)
        return place
    return None


def bind(statements: list[ast.stmt], names: dict[str, str]) -> dict[str, str]:
    """The names of one scope with the place of the path that each one holds. A nested function has its own scope."""
    names = dict(names)
    for statement in statements:
        for node in [statement] if isinstance(statement, ast.FunctionDef) else ast.walk(statement):
            if isinstance(node, (ast.Assign, ast.AnnAssign)) and node.value is not None:
                targets = node.targets if isinstance(node, ast.Assign) else [node.target]
                for target in targets:
                    if isinstance(target, ast.Name):
                        names[target.id] = kind(node.value, names)
    return {name: place for name, place in names.items() if place}


def live_lines(statements: list[ast.stmt], names: dict[str, str], imported: set[str]) -> set[int]:
    """The lines that build a live path, or that use an imported name of one."""
    names = bind(statements, names)
    lines = set()
    for statement in statements:
        if isinstance(statement, (ast.FunctionDef, ast.AsyncFunctionDef)):
            lines |= live_lines(statement.body, names, imported)
            statement = ast.Module(body=statement.decorator_list + [statement.args], type_ignores=[])
        for node in ast.walk(statement):
            built = isinstance(node, ast.BinOp) and kind(node, names) == "live" != kind(node.left, names)
            if built or isinstance(node, ast.Name) and node.id in imported and names.get(node.id) == "live":
                lines.add(node.lineno)
    return lines


def module_names(tree: ast.Module, exported: dict[str, dict[str, str]]) -> dict[str, str]:
    """The names that a file imports from a helper module of the tests, such as cpc.py or conftest.py."""
    return {alias.asname or alias.name: exported[node.module][alias.name] for node in tree.body
            if isinstance(node, ast.ImportFrom) and node.module in exported
            for alias in node.names if alias.name in exported[node.module]}


def check_live_data(root: Path, known: dict[str, tuple[str, str]] = LIVE_READERS) -> list[str]:
    files = sorted(path for folder in TEST_FOLDERS for path in root.glob(f"{folder}/**/*.py"))
    trees = {path: ast.parse(path.read_text(errors="replace")) for path in files if not path.name.startswith("test_")}
    exported: dict[str, dict[str, str]] = {}
    # A helper imports from another helper, such as conftest.py from cpc.py, so the second pass sees each name.
    for _ in range(2):
        for path, tree in trees.items():
            exported.setdefault(path.stem, {}).update(bind(tree.body, module_names(tree, exported)))
    client_names = {name for names in exported.values() for name, place in names.items() if place != "repo"
                    and place != "client object"}
    found: dict[str, set[int]] = {}
    for path in files:
        if path not in trees:
            text = path.read_text(errors="replace")
            marked = FOLDER_MARK.search(text) and CLIENT_MARK.search(text)
            if not marked and not any(re.search(rf"\b{name}\b", text) for name in client_names):
                continue
            trees[path] = ast.parse(text)
        imported = module_names(trees[path], exported)
        if lines := live_lines(trees[path].body, imported, set(imported)):
            found[path.relative_to(root).as_posix()] = lines
    offenses = [f"{relative}:{line}  This test reads the live files of a real client. {FIX}"
                for relative, lines in found.items() if relative not in known for line in sorted(lines)]
    offenses += [f"{relative}:1  This file reads no live data now. Delete its entry from LIVE_READERS in "
                 "scripts/live_data_rule.py." for relative in sorted(set(known) - set(found))]
    return offenses


if __name__ == "__main__":
    offenses = check_live_data(Path(sys.argv[1] if len(sys.argv) > 1 else "."))
    for offense in offenses:
        print(offense)
    sys.exit(1 if offenses else 0)
