"""
The one owner of the environment of a git child process. A commit hook sets GIT_DIR, GIT_INDEX_FILE, and more GIT_*
variables. A git call that keeps them acts on the index or the config of the repo of the hook, not on its own folder.
scripts/git_env_rule.py fails on a git call that does not pass this environment.
"""
import os


def clean_env(**extra: str) -> dict[str, str]:
    """The environment of this process with each GIT_* variable dropped, then the extra variables."""
    return {**{name: value for name, value in os.environ.items() if not name.startswith("GIT_")}, **extra}
