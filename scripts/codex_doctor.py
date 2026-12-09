"""
Checks each part of the Codex setup of docs/agents/codex.md that a script can read: each skill link and the two ruleset checks.
Run `python3 scripts/codex_doctor.py`. It prints one pass line or one gap line per check, and a gap line names the setup step.
The exit code is 1 when a check has a gap. `--home` sets the home folder, and `--skip-rulesets` leaves out the gh calls.
"""
import argparse
import json
import subprocess
from pathlib import Path

GUIDE = "docs/agents/codex.md"
SKILL_STEPS = {"research": 3, "diagnosing-bugs": 6}
RULESET_STEP = 4
RULE_TYPES = ["deletion", "non_fast_forward", "required_status_checks", "pull_request"]
ADMIN_ROLE = 5


def fix(step: int) -> str:
    return f"Fix: step {step} of {GUIDE}."


def link_result(home: Path, name: str, step: int):
    path = home / ".agents/skills" / name / "SKILL.md"
    label = f"skill link {name}"
    if path.is_file():
        return label, None
    return label, f"no file at {path}. {fix(step)}"


def missing_rules(ruleset: dict) -> list[str]:
    rules = {rule["type"]: rule.get("parameters", {}) for rule in ruleset.get("rules", [])}
    missing = [f"the rule {kind}" for kind in RULE_TYPES if kind not in rules]
    checks = rules.get("required_status_checks", {}).get("required_status_checks", [])
    if "required_status_checks" in rules and not any(check.get("context") == "verdict" for check in checks):
        missing.append("the check verdict")
    admin = {"actor_id": ADMIN_ROLE, "bypass_mode": "always"}
    if not any(admin.items() <= actor.items() for actor in ruleset.get("bypass_actors", [])):
        missing.append("the admin role with the bypass mode always")
    if "~DEFAULT_BRANCH" not in ruleset.get("conditions", {}).get("ref_name", {}).get("include", []):
        missing.append("the target ~DEFAULT_BRANCH")
    return missing


def ruleset_results(listed: list, ruleset):
    active = [r for r in listed if r.get("name") == "main" and r.get("enforcement") == "active"]
    results = [("ruleset main is active", None if active else f"no active ruleset main. {fix(RULESET_STEP)}")]
    if ruleset is not None:
        missing = missing_rules(ruleset)
        gap = f"it lacks {', '.join(missing)}. {fix(RULESET_STEP)}" if missing else None
        results.append(("ruleset main holds the rules, the bypass, and the target", gap))
    return results


def ruleset_gaps(listed: list, ruleset) -> list[str]:
    return [gap for _, gap in ruleset_results(listed, ruleset) if gap]


def gh_json(path: str):
    run = subprocess.run(["gh", "api", path], capture_output=True, text=True)
    if run.returncode != 0:
        raise RuntimeError(run.stdout + run.stderr)
    return json.loads(run.stdout)


def github_results(repo: str):
    try:
        listed = gh_json(f"repos/{repo}/rulesets")
        active = [r for r in listed if r.get("name") == "main" and r.get("enforcement") == "active"]
        ruleset = gh_json(f"repos/{repo}/rulesets/{active[0]['id']}") if active else None
    except (OSError, RuntimeError, ValueError) as error:
        return [("gh api reads the rulesets", f"{str(error).strip()}. Fix: run `gh auth login`.")]
    return ruleset_results(listed, ruleset)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.strip().splitlines()[0])
    parser.add_argument("--home", type=Path, default=Path.home())
    parser.add_argument("--repo", default="bkwon94/4thandgoal")
    parser.add_argument("--skip-rulesets", action="store_true")
    args = parser.parse_args()
    results = [link_result(args.home, name, step) for name, step in SKILL_STEPS.items()]
    if not args.skip_rulesets:
        results += github_results(args.repo)
    for label, gap in results:
        print(f"gap: {label}: {gap}" if gap else f"pass: {label}")
    return 1 if any(gap for _, gap in results) else 0


if __name__ == "__main__":
    raise SystemExit(main())
