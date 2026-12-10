"""
The job deploy-api-build of Check runs it on a push to main. It prints `api=true` when the change since the last deploy
touches a path of the API image, and `api=false` when it does not, as one line for $GITHUB_OUTPUT.
The base is the head commit of the last green push run of Check on main, because each green run starts the deploy. A red
run deploys nothing, so the next green run builds every change since the last green one.
An empty base, or a base that git cannot reach, prints `api=true`, because a missed deploy is worse than an extra one.
Run `python3 scripts/api_change.py <base> <head>` at the root of the checkout. The spec is .scratch/fast-loop/PRD.md.
"""
import subprocess
import sys

# The image holds the sim file of each published week, and the What-if reads the latest one, so a publish of a sim file
# deploys the API. The glob magic gives each pattern the meaning of a GitHub path filter: "*" stops at "/", and "**" does not.
PATHS = (
    ":(glob)apps/api/**",
    ":(glob)apps/pipeline/**",
    ":(glob)packages/league/python/**",
    ":(glob)packages/facts/python/**",
    ":(glob)packages/analyzer/python/**",
    ":(glob)clients/*/client.toml",
    ":(glob)clients/*/prompts/**",
    ":(glob)clients/*/published/*/week-*/sim.json",
    "pyproject.toml",
    "uv.lock",
    ".github/workflows/check.yml",
    ".github/workflows/deploy-api.yml",
)


def git(*args: str) -> int:
    return subprocess.run(["git", *args], capture_output=True).returncode


def changed(base: str, head: str) -> bool:
    """True when the API paths differ between the base and the head, or when git cannot compare them."""
    if not base:
        return True
    # The checkout takes one commit, and the diff needs only the trees of the base, so the fetch takes no file content.
    if git("cat-file", "-e", f"{base}^{{commit}}") != 0:
        git("fetch", "--no-tags", "--depth=1", "--filter=blob:none", "origin", base)
    return git("diff", "--quiet", base, head, "--", *PATHS) != 0


if __name__ == "__main__":
    base, head = sys.argv[1:3]
    print(f"api={'true' if changed(base, head) else 'false'}")
