"""
The package values of week, under [values.week] of client.toml.
"make schema" in packages/week/python exports the model to values.schema.json beside this file.
"""
from typing import ClassVar

from pydantic import PositiveInt, model_validator

from league.values import PackageValues


class WeekValues(PackageValues):
    """The package values of week. A client with both fees has fees in the toilet bowl, and one with neither has none."""

    package: ClassVar[str] = "week"

    # The fee of last place, in dollars. The toilet bowl final decides it.
    last_place_fee: PositiveInt | None = None
    # The fee of the place before last, in dollars.
    second_last_place_fee: PositiveInt | None = None

    @model_validator(mode="after")
    def _both_fees_or_neither(self) -> "WeekValues":
        if (self.last_place_fee is None) != (self.second_last_place_fee is None):
            raise ValueError("Set both last_place_fee and second_last_place_fee, or neither.")
        return self
