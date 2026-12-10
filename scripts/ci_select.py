"""
The first job of Check and the jobs rule-tests-python and rule-tests-site run it. It prints the jobs that the run selects, one `<name>=<value>` line each, for
$GITHUB_OUTPUT. Each later job runs only when its line says true, and the gate passes a skipped job.
A pull request gets a diff run: the select rule of scripts/select_rule.py maps its changed paths to the jobs.
A push to main gets a full run, so a break that a diff run missed cannot deploy. A weekly publish is the one exception:
a push of only the publish folders of scripts/main_guard.py gets the select rule, so a new week goes live in minutes.
A manual dispatch and a call from a deploy get a full run. A diff that git cannot list gets a full run too.
The single tests of the selection that no selected job runs go to the jobs rule-tests, rule-tests-python, and rule-tests-site, such as the
tracker rule tests of a records-only PR. Run `python3 scripts/ci_select.py <event> <ref> <base> [<head>]`. The head is HEAD by default. See ADR 0016 and the spec
.scratch/fast-loop/PRD.md.
"""
import subprocess
import sys
from pathlib import Path

from main_guard import PUBLISH_FOLDER
from select_rule import Selection, select

# The jobs of Check that the rule selects, by the name of the job. The packages job runs the Python side of each package.
JOBS = ("site-unit", "site-browser", "pipeline-parallel", "pipeline-serial", "api", "packages")


def _is_diff_run(event: str, ref: str, files: list[str] | None) -> bool:
    if files is None:
        return False
    if event == "pull_request":
        return True
    return event == "push" and ref == "refs/heads/main" and bool(files) and all(map(PUBLISH_FOLDER.match, files))


def _selection(root: Path, event: str, ref: str, files: list[str] | None) -> Selection:
    if _is_diff_run(event, ref, files):
        return select(root, files)
    return Selection(full=True, groups=list(JOBS), tests=[], site_unit="full")


def outputs(root: Path, event: str, ref: str, files: list[str] | None) -> dict[str, str]:
    """The output lines of the first job: each job with true or false, the base of the site unit job, and the tests."""
    selection = _selection(root, event, ref, files)
    groups = set(selection.groups)
    picked = {job: job in groups or (job == "packages" and any(g.startswith("packages/") for g in groups))
              for job in JOBS}
    site_full = selection.full or selection.site_unit == "full"
    python_tests = [test for test in selection.tests if test.endswith(".py") and not picked["pipeline-parallel"]]
    site_tests = [test for test in selection.tests if not test.endswith(".py") and not site_full]
    found = {"full": "true" if selection.full else "false"}
    found |= {job: "true" if value else "false" for job, value in picked.items()}
    found["site-unit-base"] = "HEAD^1" if event == "pull_request" and not site_full else ""
    found["rule-tests"] = "true" if python_tests or site_tests else "false"
    found["python-tests"] = " ".join(python_tests)
    found["site-tests"] = " ".join(site_tests)
    return found


def changed_files(base: str, head: str) -> list[str] | None:
    """The paths that differ between the base and the head, or None when git cannot list them."""
    run = subprocess.run(["git", "diff", "--name-only", "--no-renames", base, head], capture_output=True, text=True)
    return run.stdout.splitlines() if run.returncode == 0 else None


def main() -> None:
    event, ref, base, head = (sys.argv[1:] + ["HEAD"])[:4]
    root = Path(__file__).resolve().parent.parent
    for name, value in outputs(root, event, ref, changed_files(base, head)).items():
        print(f"{name}={value}")


if __name__ == "__main__":
    main()
