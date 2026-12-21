"""
The client: the kernel keys of clients/<slug>/client.toml, the check of each [values.<package>] table, the exported
JSON Schemas, and the League settings. The CLI and the API entry build the Client once with load_client.
"""
import inspect
import json
import tomllib
from collections.abc import Callable, Iterable, Sequence
from datetime import datetime
from functools import cached_property
from pathlib import Path
from typing import Annotated, Any, Literal, Self, TypeVar
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import (
    AwareDatetime,
    BaseModel,
    ConfigDict,
    Field,
    StrictBool,
    ValidationError,
    WithJsonSchema,
    field_validator,
    model_validator,
)

from league.league_settings import LeagueSettings
from league.paths import client_dir, league_file, nfl_dir, published_dir
from league.values import LeagueValues, PackageValues

CLIENT_SCHEMA = Path(__file__).parent / "client.schema.json"
VALUES_SCHEMA = "values.schema.json"
CLIENT_FILE = "client.toml"

ValueModels = Sequence[type[PackageValues]]
V = TypeVar("V", bound=PackageValues)

TABLES_SCHEMA = {"type": "object", "additionalProperties": {"type": "object"}}

PackageName = Literal["week", "rankings", "managers", "waiver", "analyzer", "sim", "midseason", "wrapped"]
PACKAGE_NEEDS: dict[PackageName, PackageName] = {"midseason": "sim"}


class ClientError(ValueError):
    """A client file that is missing or breaks a rule. The message names the file and the bad value."""


class _Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)


# WARNING: The site build checks this schema with ajv, which has no date-time format, so keep the pattern.
LOCK_SCHEMA = {
    "anyOf": [{"type": "string", "pattern": r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(Z|[+-]\d{2}:\d{2})$"}, {"type": "null"}],
    "default": None,
}
SEASON_KEYS = ("lock", "deadline_week")


class Season(_Strict):
    """The provider, the league id, and the trade deadline of one season. The provider gives the league a new id each
    season."""
    provider: Literal["sleeper"]
    league_id: str
    lock: Annotated[AwareDatetime | None, WithJsonSchema(LOCK_SCHEMA)] = None
    deadline_week: bool = False


class MenuItem(_Strict):
    """One menu item: the home page or one package of the list, with an optional label."""
    page: Literal["home"] | None = None
    package: PackageName | None = None
    label: str | None = None

    @model_validator(mode="after")
    def _one_target(self) -> Self:
        if (self.page is None) == (self.package is None):
            raise ValueError("A menu item names one of page or package.")
        return self


class Menu(_Strict):
    """The menu items. The look of the site owns the navigation, so a client sets no layout (ADR 0024).
    With no items, the site build puts the home page first, then the package list."""
    items: list[MenuItem] | None = None
    front_door_items: list[MenuItem] | None = None


class ClientValues(_Strict):
    """The values of one client. The seasons, the timezone, and the package list are required."""
    packages: list[PackageName]
    timezone: str
    usage_code: str | None = None
    seasons: dict[int, Season] = Field(min_length=1)
    package_values: Annotated[dict[str, PackageValues], WithJsonSchema(TABLES_SCHEMA)] = Field(
        default_factory=dict, alias="values")
    menu: Menu = Field(default_factory=Menu)
    front_door: StrictBool = False

    @field_validator("timezone")
    @classmethod
    def _known_timezone(cls, name: str) -> str:
        try:
            ZoneInfo(name)
        except (ZoneInfoNotFoundError, ValueError):
            raise ValueError(f"{name} is not an IANA timezone name.") from None
        return name

    @model_validator(mode="after")
    def _menu_names_taken_packages(self) -> Self:
        for item in [*(self.menu.items or []), *(self.menu.front_door_items or [])]:
            if item.package is not None and item.package not in self.packages:
                raise ValueError(f"The menu item for {item.package} names a package that is not in the package list.")
        return self

    @model_validator(mode="after")
    def _each_needed_package_is_taken(self) -> Self:
        for package, needed in PACKAGE_NEEDS.items():
            if package in self.packages and needed not in self.packages:
                raise ValueError(f"The {package} package needs the {needed} package. Add {needed} to the package list.")
        return self

    def package(self, model: type[V]) -> V:
        """The checked package values of the package of `model`. A package off the list has none, so a KeyError."""
        values = self.package_values[model.package]
        assert isinstance(values, model)
        return values

    @classmethod
    def from_toml_text(cls, text: str, path: Path, models: ValueModels) -> "ClientValues":
        """The values of the TOML text of `path`, with each table checked by its model in `models`.

        A bad file raises ClientError with the file and each bad value.
        """
        try:
            data = tomllib.loads(text)
        except tomllib.TOMLDecodeError as err:
            raise ClientError(f"{path} is not valid TOML: {err}") from None
        tables = data.pop("values", {})
        try:
            kernel = cls.model_validate(data)
        except ValidationError as err:
            raise ClientError(f"{path} breaks a rule:\n" + "\n".join(_lines(err))) from None
        moved = _season_key_lines(tables, current_season(path.parent, kernel.seasons))
        checked, lines = _check_tables(tables, kernel.packages, models)
        lines = [*moved, *(line for line in lines if line not in _season_key_errors(tables))]
        if lines:
            raise ClientError(f"{path} breaks a rule:\n" + "\n".join(lines))
        return kernel.model_copy(update={"package_values": checked})


def _season_keys_in_tables(tables: Any) -> list[tuple[str, str]]:
    """Each (table, key) pair of a [values.<package>] table that holds a key of the season table."""
    if not isinstance(tables, dict):
        return []
    return [(name, key) for name, table in tables.items() if isinstance(table, dict) for key in SEASON_KEYS
            if key in table]


def _season_key_errors(tables: Any) -> set[str]:
    """The unknown-key line of the package check for each key of the season table in a [values.<package>] table."""
    return {f"- values.{name}.{key}: is not a known key" for name, key in _season_keys_in_tables(tables)}


def _season_key_lines(tables: Any, season: int) -> list[str]:
    """One line per key of the season table in a [values.<package>] table, with the season table to move it to."""
    return [f"- values.{name}.{key}: sits in the season table. Move it to [seasons.{season}]."
            for name, key in _season_keys_in_tables(tables)]


def _check_tables(tables: Any, packages: list[PackageName], models: ValueModels) -> tuple[dict[str, PackageValues],
                                                                                          list[str]]:
    """The checked table of league and of each package of the list, and one plain line per broken rule.

    A package with no table takes the defaults of its model. A table of a package off the list fails.
    """
    if not isinstance(tables, dict):
        return {}, ["- values: is not a table"]
    taken = ["league", *packages]
    lines = [f"- values.{name}: names a package that is not in the package list" for name in tables if name not in taken]
    by_name = {model.package: model for model in models}
    checked: dict[str, PackageValues] = {}
    for name in taken:
        model = by_name.get(name)
        if model is None:
            continue
        table = tables.get(name, {})
        if not isinstance(table, dict):
            lines.append(f"- values.{name}: is not a table")
            continue
        try:
            checked[name] = model.model_validate(table)
        except ValidationError as err:
            lines.extend(_lines(err, ("values", name)))
    return checked, lines


def _lines(err: ValidationError, prefix: tuple[str, ...] = ()) -> list[str]:
    """One plain line per broken rule: the key path under `prefix` and the reason, with no pydantic text."""
    out = []
    for error in err.errors():
        where = ".".join(str(part) for part in (*prefix, *error["loc"]))
        reason = error["msg"].removeprefix("Value error, ")
        if error["type"] == "extra_forbidden":
            reason = "is not a known key"
        elif error["type"] == "missing":
            reason = "is required"
        elif error["type"] == "literal_error":
            reason = f"{error['input']!r} is not a value it accepts. {reason}"
        out.append(f"- {where}: {reason}" if where else f"- {reason}")
    return out


def read_client_values(folder: Path, models: ValueModels) -> ClientValues:
    """The checked values of the client folder `folder`, each table by its model in `models`.

    A missing or bad file raises ClientError.
    """
    path = folder / CLIENT_FILE
    if not path.is_file():
        raise ClientError(f"No {CLIENT_FILE} for the client {folder.name} at {path}.")
    return ClientValues.from_toml_text(path.read_text(encoding="utf-8"), path, models)


SchemaModel = type[ClientValues] | type[PackageValues]


def schema_file(model: SchemaModel) -> Path:
    """The exported schema file of `model`: client.schema.json for the kernel keys, else values.schema.json beside it."""
    if model is ClientValues:
        return CLIENT_SCHEMA
    return Path(inspect.getfile(model)).parent / VALUES_SCHEMA


def _package_of(model: SchemaModel) -> str:
    return model.package if issubclass(model, PackageValues) else "league"


def _schema_text(model: SchemaModel) -> str:
    return json.dumps(model.model_json_schema(), indent=2) + "\n"


def write_schema_file(model: SchemaModel, path: Path | None = None) -> Path:
    """Write the exported JSON Schema of `model`, as the site build reads it."""
    path = path or schema_file(model)
    path.write_text(_schema_text(model), encoding="utf-8")
    return path


def check_schema_file(model: SchemaModel, path: Path | None = None) -> None:
    """Raise ClientError when the schema file of `model` differs from the model, so a stale export fails the check."""
    path = path or schema_file(model)
    if not path.is_file() or path.read_text(encoding="utf-8") != _schema_text(model):
        package = _package_of(model)
        raise ClientError(f"The schema file {path} of {package} is stale. Run make schema in packages/{package}/python "
                          "and commit the file.")


def check_schema_files(models: ValueModels) -> None:
    """Check the kernel schema and the schema of each model in `models`. The first stale file raises ClientError."""
    for model in (ClientValues, *models):
        check_schema_file(model)


PUBLISHED_WEEK = "week-[0-9][0-9]/page.json"


def current_season(folder: Path, seasons: Iterable[int]) -> int:
    """The current season of the client folder `folder`: the newest of `seasons` with a published week, else the newest
    of `seasons`. GLOSSARY.md, "Current season" (ADR 0045)."""
    seasons = list(seasons)
    published = [season for season in seasons if any(published_dir(folder, season).glob(PUBLISHED_WEEK))]
    return max(published or seasons)


class Client(BaseModel):
    """One league and its site: the folder of the client, its values, and the League settings of the season of the
    run. GLOSSARY.md, "Client". The sizes come from the provider, so a typed size never disagrees with the league.
    """

    model_config = ConfigDict(frozen=True)

    slug: str
    folder: Path
    nfl_dir: Path
    values: ClientValues
    settings: LeagueSettings

    @property
    def tz(self) -> ZoneInfo:
        """The league timezone as a ZoneInfo, so a caller can make an aware datetime with it."""
        return ZoneInfo(self.values.timezone)

    @property
    def chart(self) -> str | None:
        """The trade value chart of the client, the package value `chart` of league. None is no chart."""
        return self.values.package(LeagueValues).chart

    @property
    def voice_dir(self) -> Path:
        """The prompts folder of the client. Its tone.md and vocabulary.md replace the default voice."""
        return self.folder / "prompts"

    def league_id(self, season: int) -> str:
        """The provider league id of `season`. A season with no id stops the fetch with a plain message."""
        if season not in self.values.seasons:
            raise ClientError(f"No league id for season {season}. Add [seasons.{season}] to {self.folder / CLIENT_FILE}.")
        return self.values.seasons[season].league_id

    @cached_property
    def current_season(self) -> int:
        """The current season of the client, read from its published folder once per Client (ADR 0045)."""
        return current_season(self.folder, self.values.seasons)

    @property
    def lock(self) -> datetime | None:
        """The Lock of the current season. A season with no Lock has Trades open."""
        return self.values.seasons[self.current_season].lock

    @property
    def current_league_id(self) -> str:
        """The league id of the current season. A live fetch uses it, because it learns the season from the reply."""
        return self.values.seasons[self.current_season].league_id


SettingsFetch = Callable[[str, Path], LeagueSettings]


def load_client(root: Path, slug: str, season: int | None, fetch_settings: SettingsFetch,
                models: ValueModels) -> Client:
    """The client `slug` under the repo root `root`, with the League settings of `season`. `models` checks the tables.

    A season of None takes the current season of the client, so a caller reads the file one time.
    A missing or bad client.toml, or a season the file does not name, raises ClientError.
    """
    folder = client_dir(root, slug)
    values = read_client_values(folder, models)
    if season is None:
        season = current_season(folder, values.seasons)
    if season not in values.seasons:
        raise ClientError(f"{folder / CLIENT_FILE} has no [seasons.{season}].")
    settings = fetch_settings(values.seasons[season].league_id, league_file(folder, season))
    return Client(slug=slug, folder=folder, nfl_dir=nfl_dir(root), values=values, settings=settings)
