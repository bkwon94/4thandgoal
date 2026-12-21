"""
The package values of wrapped, under [values.wrapped] of client.toml.
"make schema" in packages/wrapped/python exports the model to values.schema.json beside this file.
"""
from typing import ClassVar

from league.values import PackageValues


class WrappedValues(PackageValues):
    """The package values of wrapped. It has no values."""

    package: ClassVar[str] = "wrapped"
