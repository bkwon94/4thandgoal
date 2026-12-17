"""
Publish a built week into the published data of its client, clients/<slug>/published/, in the same repo.
It commits the season folders of the build and the data, copies the week folder and the season files, then commits the published season folder and pushes.
The publish of the midseason report checks each blurb of the draft again, then commits midseason.json and sim.json and pushes.
The publish of Wrapped commits wrapped.json of a finished season and pushes.
"""
import logging
import shutil
import subprocess
from pathlib import Path

from facts.writer import ClaudeCall
from league.client import Client
from league.paths import build_dir, season_dir, site_week_dir, week_label
from midseason.prose import read_draft_facts, recheck_prose
from midseason.published import MIDSEASON_FILE, read_midseason, report_blurbs
from sim.published import SIM_FILE
from wrapped.published import WRAPPED_FILE, read_wrapped

SITE_DOMAIN = "4thandgoal.app"

log = logging.getLogger(__name__)


def site_page_url(slug: str, season: int, week: int) -> str:
    """The public URL of one week's page of the client `slug`."""
    return f"https://{slug}.{SITE_DOMAIN}/{season}/{week_label(week)}/"


class PublishError(Exception):
    """A publish step failed. The message names the step and the cause."""


def _git(cwd: Path, *args: str, ok: tuple[int, ...] = (0,)) -> int:
    result = subprocess.run(["git", *args], cwd=cwd, check=False, capture_output=True, text=True)
    if result.returncode not in ok:
        raise PublishError(f"git {' '.join(args)} failed in {cwd}: {result.stderr.strip() or result.stdout.strip()}")
    return result.returncode


def _commit_if_staged(cwd: Path, message: str, *paths: str) -> None:
    if _git(cwd, "diff", "--cached", "--quiet", "--", *paths, ok=(0, 1)) == 0:
        return
    _git(cwd, "commit", "-m", message, "--", *paths)


def _push(site_repo: Path) -> None:
    _git(site_repo, "push")


def _repo_root(repo: Path) -> Path:
    result = subprocess.run(
        ["git", "rev-parse", "--show-toplevel"], cwd=repo, check=False, capture_output=True, text=True
    )
    if result.returncode != 0:
        raise PublishError(f"{repo} is not in a git checkout: {result.stderr.strip()}")
    return Path(result.stdout.strip())


def run_publish(
        repo: Path, season: int, week: int, slug: str, folder: Path, site_repo: Path | None = None,
        push: bool = True) -> str:
    """Publish one week of the client `slug`. `folder` is the client folder, which holds its build folder and its
    data. The site repo is the root of the pipeline's checkout, unless a test names another."""
    build = build_dir(folder)
    data = folder / "data"
    page = site_week_dir(build, season, week) / "page.json"
    if not page.exists():
        raise PublishError(f"{page} does not exist. Build the week first.")
    if site_repo is None:
        site_repo = _repo_root(repo)
    if not (site_repo / ".git").exists():
        raise PublishError(f"{site_repo} is not a git checkout.")

    report = [str(path) for path in (season_dir(build, season), season_dir(data, season)) if path.exists()]
    _git(folder, "add", "--", *report)
    _commit_if_staged(folder, f"Week {week} report", *report)

    public_dir = site_repo / "clients" / slug / "published"
    week_path = Path(str(season)) / week_label(week)
    shutil.copytree(
        build / week_path, public_dir / week_path, dirs_exist_ok=True
    )
    rankings = season_dir(build, season) / "rankings.json"
    if rankings.exists():
        shutil.copy2(rankings, public_dir / str(season) / "rankings.json")
    else:
        log.warning("%s missing: the publish goes out without rankings.json", rankings)
    managers = season_dir(build, season) / "managers.json"
    if managers.exists():
        shutil.copy2(managers, public_dir / str(season) / "managers.json")
    else:
        log.warning("%s missing: the publish goes out without managers.json", managers)
    published = str((public_dir / str(season)).relative_to(site_repo))
    _git(site_repo, "add", "--", published)
    _commit_if_staged(site_repo, f"Week {week}", published)
    if push:
        _push(site_repo)
    return site_page_url(slug, season, week)


MIDSEASON_FILES = (MIDSEASON_FILE, SIM_FILE)


def midseason_page_url(slug: str, season: int) -> str:
    """The public URL of the midseason report of the client `slug`."""
    return f"https://{slug}.{SITE_DOMAIN}/{season}/midseason/"


def run_midseason_publish(
        repo: Path, season: int, week: int, call: ClaudeCall, *, client: Client, site_repo: Path | None = None,
        push: bool = True) -> str:
    """Publish the draft of the midseason report of `week`. The verifier checks each blurb of the draft again, so an
    edit cannot add an uncited number or claim. On a failure, nothing is copied and nothing is committed.

    Why: the publish rule of ADR 0019 lets a publish stage only the season folders of the client. This publish stages
    only its two files in the published season folder. It then pushes, as the weekly publish does, so the report goes
    live with no second step.
    """
    season_build = season_dir(build_dir(client.folder), season)
    missing = [name for name in MIDSEASON_FILES if not (season_build / name).exists()]
    if missing:
        raise PublishError(f"{season_build} has no {' and no '.join(missing)}. Build the report first.")
    report = read_midseason(season_build)
    if report.week != week:
        raise PublishError(f"The draft is the report of week {report.week}, not week {week}. "
                           f"Run make midseason CLIENT={client.slug} WEEK={week} first.")
    if site_repo is None:
        site_repo = _repo_root(repo)
    if not (site_repo / ".git").exists():
        raise PublishError(f"{site_repo} is not a git checkout.")
    failures = recheck_prose(report_blurbs(report), read_draft_facts(season_build), call,
                             prompts_dir=client.voice_dir)
    if failures:
        refusal = "Nothing is published. Fix each blurb in the draft, then run the publish again."
        raise PublishError("\n".join([*failures, refusal]))
    public_dir = site_repo / "clients" / client.slug / "published" / str(season)
    public_dir.mkdir(parents=True, exist_ok=True)
    for name in MIDSEASON_FILES:
        shutil.copy2(season_build / name, public_dir / name)
    paths = [str((public_dir / name).relative_to(site_repo)) for name in MIDSEASON_FILES]
    _git(site_repo, "add", "--", *paths)
    _commit_if_staged(site_repo, f"Midseason report week {week}", *paths)
    if push:
        _push(site_repo)
    return midseason_page_url(client.slug, season)


def wrapped_page_url(slug: str) -> str:
    """The public URL of the home of the client `slug`, where Wrapped plays after the season."""
    return f"https://{slug}.{SITE_DOMAIN}/"


def run_wrapped_publish(
        repo: Path, season: int, *, client: Client, site_repo: Path | None = None, push: bool = True) -> str:
    """Publish wrapped.json of `season`: copy it to the published season folder, commit only that file, and push.

    The build checked each card, and a card that failed took its template text, so the publish checks only that the
    file is the build of this season.
    """
    season_build = season_dir(build_dir(client.folder), season)
    if not (season_build / WRAPPED_FILE).exists():
        raise PublishError(f"{season_build} has no {WRAPPED_FILE}. "
                           f"Run make wrapped CLIENT={client.slug} SEASON={season} first.")
    built = read_wrapped(season_build)
    if built.season != season:
        raise PublishError(f"{WRAPPED_FILE} in {season_build} is the build of {built.season}, not {season}.")
    if site_repo is None:
        site_repo = _repo_root(repo)
    if not (site_repo / ".git").exists():
        raise PublishError(f"{site_repo} is not a git checkout.")
    public_dir = site_repo / "clients" / client.slug / "published" / str(season)
    public_dir.mkdir(parents=True, exist_ok=True)
    shutil.copy2(season_build / WRAPPED_FILE, public_dir / WRAPPED_FILE)
    path = str((public_dir / WRAPPED_FILE).relative_to(site_repo))
    _git(site_repo, "add", "--", path)
    _commit_if_staged(site_repo, f"Wrapped {season}", path)
    if push:
        _push(site_repo)
    return wrapped_page_url(client.slug)
