"""Silver layer contract: ``Transformer`` classes turn one bronze batch into a table.

Silver tables are typed, tidy (one row per observation) and use canonical
column names and units, whatever the source:

- times in UTC (``time_utc``), heights in metres, temperatures in °C,
  precipitation in mm, snowfall in cm, wind in km/h.

Each Transformer declares the ``dataset`` it produces and its column ``schema``;
:meth:`Transformer.conform` enforces it so gold code can rely on it.

Reference datasets (sources with ``schedule: reference``, e.g. pistes and lifts)
are also serialised to committed files under ``config/reference/``: such a
Transformer sets ``reference_suffix`` and implements :meth:`reference_file`
and :meth:`read_reference`. See :mod:`bluebird_pipeline.reference`.

A Transformer may also produce *extra datasets* from the same bronze batch
(``extra_datasets``, :meth:`Transformer.transform_extra`), when one answer
holds two kinds of data: the avalanche bulletins also give the snow on the
ground. They are written next to the main dataset by the same silver step
(no extra request) and read by gold like any dataset.

Season datasets (sources with ``schedule: season``, used by Rewind) are also
written once to committed files under ``config/rewind/``: such a Transformer
sets ``season_suffix`` and implements :meth:`season_file` and
:meth:`read_season`. See :mod:`bluebird_pipeline.rewind`.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any, ClassVar

import polars as pl

from ..bronze.base import BronzeBatch
from ..config import Massif, Source
from ..context import RunContext
from ..registry import Registry


class Transformer(ABC):
    """Clean and normalise the bronze batch of one source.

    Subclasses set ``dataset`` and ``schema``, implement :meth:`transform`, and
    register with ``@register_transformer("id")``.
    """

    id: ClassVar[str]
    dataset: ClassVar[str]
    schema: ClassVar[dict[str, Any]]

    #: Extra datasets made from the same bronze batch: name -> column schema.
    extra_datasets: ClassVar[dict[str, dict[str, Any]]] = {}

    #: Extension of the committed reference file (e.g. ".geojson") when this
    #: dataset is reference data; ``None`` for daily data.
    reference_suffix: ClassVar[str | None] = None
    #: Extension of the committed season file (e.g. ".hourly.parquet") when this
    #: dataset is a season archive (Rewind); ``None`` otherwise.
    season_suffix: ClassVar[str | None] = None

    def __init__(self, source: Source) -> None:
        self.source = source

    @abstractmethod
    def transform(self, batch: BronzeBatch, ctx: RunContext) -> pl.DataFrame:
        """Return the silver table for ``batch``; call :meth:`conform` before returning."""

    def transform_extra(self, batch: BronzeBatch, ctx: RunContext) -> dict[str, pl.DataFrame]:
        """Tables of the ``extra_datasets`` for ``batch`` (none by default)."""
        return {}

    @classmethod
    def datasets(cls) -> tuple[str, ...]:
        """Every silver dataset this Transformer writes: the main one, then the extras."""
        return (cls.dataset, *cls.extra_datasets)

    def reference_file(self, frame: pl.DataFrame, massif: Massif, ctx: RunContext) -> bytes | None:
        """Serialise the rows of ``massif`` as a reference file, or ``None`` if it has no rows.

        The output must be deterministic (sorted, stable formatting) so that a
        refresh produces a readable diff in the pull request.
        """
        raise NotImplementedError(f"{type(self).__name__} does not produce reference data")

    @classmethod
    def read_reference(cls, content: bytes) -> pl.DataFrame:
        """Parse one reference file back into a table with :attr:`schema`."""
        raise NotImplementedError(f"{cls.__name__} does not produce reference data")

    def season_columns(self) -> list[str]:
        """Value columns this source fills in the season file (merged by column)."""
        raise NotImplementedError(f"{type(self).__name__} does not produce season data")

    def season_file(self, frame: pl.DataFrame, massif: Massif, ctx: RunContext) -> bytes | None:
        """Serialise the rows of ``massif`` as a season file, or ``None`` if it has no rows."""
        raise NotImplementedError(f"{type(self).__name__} does not produce season data")

    @classmethod
    def read_season(cls, content: bytes) -> pl.DataFrame:
        """Parse one season file back into a table with :attr:`schema`."""
        raise NotImplementedError(f"{cls.__name__} does not produce season data")

    def conform(self, frame: pl.DataFrame, schema: dict[str, Any] | None = None) -> pl.DataFrame:
        """Add missing columns as nulls, cast every column, and order them as ``schema``
        (the main dataset's, or an extra dataset's)."""
        schema = self.schema if schema is None else schema
        missing = [name for name in schema if name not in frame.columns]
        if missing:
            frame = frame.with_columns(pl.lit(None).alias(name) for name in missing)
        return frame.select(pl.col(name).cast(dtype) for name, dtype in schema.items())


TRANSFORMERS: Registry[Transformer] = Registry("transformer")
register_transformer = TRANSFORMERS.register
