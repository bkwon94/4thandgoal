"""
Builds weeks 14 to 17 of the finished CPC season 2025 from the fixture playoffs-2025, with no Claude call and no network
call, so each chapter has its fallback text. The golden test of the playoff weeks reads the files of weeks 15 to 17.
The season states playoff-15, playoff-16, and playoff-17 of the CLI verify run it as a script on a temp root that holds
the client cpc with the season 2025 alone:

    python tests/playoffs.py <root> <last week>

It copies the fixture into the data of the client, builds each week from 14 to the last week, and publishes each one
into the published folder of the client, as the weekly build and the publish leave them. Run it with no argument to
rewrite the golden copies under tests/fixtures/golden/playoffs-2025/.
"""
import json
import shutil
import sys
import tempfile
from datetime import datetime
from pathlib import Path

from fakes import TEST_SIM_RUNS, FakeJev, no_claims, no_news

from cornerstone.pipeline import run_build
from cornerstone.value_models import VALUE_MODELS
from facts.writer import WriterError
from league.client import Client, read_client_values
from league.paths import build_dir, client_dir, nfl_dir, raw_dir, week_dir
from league.provider.raw import RawLeague
from league.provider.sleeper import FETCHED_FILE, league_settings

FIXTURE = Path(__file__).parent / "fixtures" / "playoffs-2025"
GOLDEN_DIR = Path(__file__).parent / "fixtures" / "golden" / "playoffs-2025"
SEASON = 2025
FIRST_WEEK = 14
PLAYOFF_WEEKS = (15, 16, 17)
GOLDEN_FILES = ("facts.json", "page.json")


def _no_claude(system, user, model):
    raise WriterError("the playoff build makes no Claude call")


def _no_nflverse(*args):
    raise WriterError("the playoff build reads no nflverse")


def fixture_client(folder: Path, nfl: Path, values_folder: Path) -> Client:
    """The client cpc with the League settings of the fixture, its data in `folder`, and the values of the
    client.toml of `values_folder`."""
    league = RawLeague.model_validate_json((FIXTURE / "league.json").read_text(encoding="utf-8"))
    return Client(slug="cpc", folder=folder, nfl_dir=nfl, values=read_client_values(values_folder, VALUE_MODELS),
                  settings=league_settings(league))


def build_weeks(client: Client, last: int) -> dict[int, Path]:
    """Copy the fixture through week `last` into the data of `client`, then build weeks 14 to `last`. It returns the
    page.json of each week. A later week stays out, as it is not played yet."""
    def later(folder: str, names: list[str]) -> list[str]:
        return [name for name in names if name.startswith("week-") and int(name.removeprefix("week-")) > last]

    shutil.copytree(FIXTURE, client.folder / "data" / str(SEASON), ignore=later, dirs_exist_ok=True)
    pages = {}
    for week in range(FIRST_WEEK, last + 1):
        fetched = json.loads((raw_dir(client.folder, SEASON, week) / FETCHED_FILE).read_text(encoding="utf-8"))
        pages[week] = run_build(client.folder, SEASON, week, _no_claude, fetch=False, news=no_news,
                                fetch_bytes=lambda url: None, nflverse=_no_nflverse, research=no_claims,
                                started=datetime.fromisoformat(fetched["transactions"]), client=client, jev=FakeJev(),
                                sim_runs=TEST_SIM_RUNS)
    return pages


def golden_files(client: Client, week: int) -> dict[str, Path]:
    return {"facts.json": week_dir(client.folder, SEASON, week) / "facts.json",
            "page.json": build_dir(client.folder) / str(SEASON) / f"week-{week:02d}" / "page.json"}


def publish(client: Client, last: int) -> None:
    """Copy each built week and the season files into the published folder, as the publish of each week does."""
    built, published = build_dir(client.folder) / str(SEASON), client.folder / "published" / str(SEASON)
    for week in range(FIRST_WEEK, last + 1):
        shutil.copytree(built / f"week-{week:02d}", published / f"week-{week:02d}", dirs_exist_ok=True)
    for name in ("rankings.json", "managers.json"):
        shutil.copy2(built / name, published / name)


def main(args: list[str]) -> int:
    if args:
        root, last = Path(args[0]), int(args[1])
        folder = client_dir(root, "cpc")
        client = fixture_client(folder, nfl_dir(root), folder)
        build_weeks(client, last)
        publish(client, last)
        print(f"ok: weeks {FIRST_WEEK} to {last} of cpc {SEASON} are published in {folder / 'published'}")
        return 0
    with tempfile.TemporaryDirectory() as repo:
        folder = Path(repo)
        client = fixture_client(folder, folder / "nfl", client_dir(Path(__file__).resolve().parents[3], "cpc"))
        build_weeks(client, max(PLAYOFF_WEEKS))
        for week in PLAYOFF_WEEKS:
            for name, path in golden_files(client, week).items():
                out = GOLDEN_DIR / f"week-{week}" / name
                out.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(path, out)
                print(f"wrote {out}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
