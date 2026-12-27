"""Configuration models, loading and cross-file validation.

All human-edited configuration lives in the repository ``config/`` folder as
YAML. This module defines one strict pydantic model per file. Unknown keys are
rejected, so typos fail loudly instead of being silently ignored.

The same models are exported as JSON Schemas (``bluebird schemas``). Editors use
them to validate YAML, and the frontend generates its TypeScript types from them.
"""

from __future__ import annotations

import itertools
import re
from collections import Counter
from dataclasses import dataclass, field
from datetime import date, datetime, time, timedelta
from pathlib import Path
from typing import Annotated, Any, Literal, get_args
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

import yaml
from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    ValidationError,
    field_validator,
    model_validator,
)

from .paths import default_config_dir

# --------------------------------------------------------------------------- types

Slug = Annotated[str, StringConstraints(pattern=r"^[a-z0-9]+(?:[_-][a-z0-9]+)*$")]
"""Lower-case identifier made of letters, digits, '-' and '_'."""

LocalTime = Annotated[str, StringConstraints(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")]
"""Local wall-clock time formatted HH:MM."""

Band = Literal["base", "mid", "summit"]
"""Elevation band of a station at which weather is sampled."""

Aspect = Literal["N", "NE", "E", "SE", "S", "SW", "W", "NW"]

KpiKind = Literal["live", "season"]
"""live: a probability for today (daily run); season: a value over a past season (Rewind)."""

FilterLevel = Literal["subcategory", "mood_group", "mood"]
"""Built-in kinds of the filter levels after level 1: sub-category, and the two levels
of the Mood filter (sub-mood such as Sur place, then the mood). Time is not a level:
the date menu of the floating row chooses the day and each tile swipes through its
periods (README.md "Day toggle")."""

MOOD_LEVELS: tuple[FilterLevel, ...] = ("mood_group", "mood")
"""The levels of a filter with `moods`, always both, in this order."""

MAX_FILTER_LEVELS = 3
"""Depth of the filter bar: the topic chip (level 1) plus at most two levels."""

HttpUrl = Annotated[str, StringConstraints(pattern=r"^https://\S+$")]
PageLinkUrl = Annotated[
    str, StringConstraints(pattern=r"^(https://\S+|mailto:[^\s@/?]+@[^\s@/?]+\.[^\s@/?]+)$")
]
"""A page link: an https:// address, or a mailto: link to one address (the publisher's contact)."""

WebcamPosition = Literal["summit", "slopes", "village", "nordic"]
"""Where a webcam looks: top of the ski area, the slopes, the resort village, a nordic site."""

TileScope = Literal["ranking", "station"]
"""How many stations a tile shows: `ranking` = every station on one KPI; `station` = one resort,
on its station page (format `solo`)."""

TileFormat = Literal["full", "banner", "compact", "solo"]
"""Size and layout of a tile (web/src/tiles/registry.ts)."""

TileVisual = Literal["scene", "photo"]
# Styled titles of `full` tiles (TILES.md §3): a WordArt-like title proper to one
# KPI, in a free self-hosted font, with the standard title as fallback.
TitleStyle = Literal["sunrise", "danger_sign"]
# Effects of `solo` tiles (TILES.md §2): a minimal animated layer behind the value, or a
# painted scene (web/src/tiles/solo/tileSoloStage.ts), dark in both modes.
SoloEffect = Literal[
    "snow",
    "sun",
    "bluebird",
    "wind",
    "cold",
    "stake",
    "summit_stake",
    "bubbles",
    "sunset",
    "spruce",
    "snow_gun",
    "corduroy",
    "fresh_tracks",
    "corn",
    "hoarfrost",
    "wet_snow",
    "piste_totem",
    "whiteout",
    "milky_way",
    "deckchair",
    "chains",
    "spindrift",
    "none",
]
# Charts of the expanded solo tile (TILES.md §2): the whole forecast of its KPI.
SoloChartKind = Literal["list", "columns", "range", "rings", "timeline", "profile"]
"""Background of the image of `full` and `banner` tiles (`webcam` is planned)."""

TimeTone = Literal["morning", "midday", "afternoon", "evening", "night"]

# Colours of the levels of a `scale` display (`--scale-<tone>-*` tokens): the
# European avalanche danger scale, 1 (green) to 5 (red and black checkerboard).
ScaleTone = Literal["danger-1", "danger-2", "danger-3", "danger-4", "danger-5"]
BandTone = Literal["gold", "silver", "bronze", "neutral", "wine"]
"""Colours of the named bands of a `value` display: medals, neutral, wine (TILES.md §9)."""
"""Colour of the moment cell of the tile time badge (`--tone-<tone>-*` tokens of the site)."""

DayTone = Literal["today", "tonight", "tomorrow", "weekend", "later"]
"""Colour of the day cell of the tile time badge (`--when-<tone>` tokens): today, tonight,
tomorrow, then the later days of the horizon (a Saturday or Sunday, another day)."""

Reliability = Literal["low", "medium", "high"]
"""Reliability of a live value, from the lowest (`confidence` in gold)."""

RELIABILITY_RANK: dict[str, int] = {"low": 0, "medium": 1, "high": 2}

#: Placeholder of `later_label`: the weekday and day of the month ("samedi 16").
LATER_DAY = "day"
"""Absolute https:// URL."""


_PLACEHOLDER = re.compile(r"\{(\w+)\}")


def parse_local_time(value: str) -> time:
    """Convert an ``HH:MM`` string into a :class:`datetime.time`."""
    hours, minutes = value.split(":")
    return time(int(hours), int(minutes))


class ConfigError(ValueError):
    """Raised when a configuration file is missing, malformed or inconsistent."""


class StrictModel(BaseModel):
    """Base model: unknown keys are errors and instances are immutable."""

    model_config = ConfigDict(extra="forbid", frozen=True)


class Localized(StrictModel):
    """A user-facing string in every supported UI language."""

    fr: str = Field(min_length=1)
    en: str = Field(min_length=1)
    es: str = Field(min_length=1)


# ------------------------------------------------------------------------ massifs


Country = Annotated[str, StringConstraints(pattern=r"^[A-Z]{2}$")]


class Continent(StrictModel):
    """A continent: the level between the world and the massifs (Monde > Continent >
    Massif > Domaine > Station)."""

    id: Slug
    name: Localized


class Massif(StrictModel):
    """A mountain range grouping several stations."""

    id: Slug
    name: Localized
    continent: Slug = Field(description="Its continent (`continents` of config/massifs.yaml).")
    timezone: str = "Europe/Paris"
    enabled: bool = True
    order: int = Field(default=100, description="Sort order in the site menu.")
    bbox: list[float] = Field(
        min_length=4, max_length=4, description="[min_lon, min_lat, max_lon, max_lat]"
    )
    skyline: list[Annotated[float, Field(ge=0, le=1)]] = Field(
        default_factory=list,
        description="Relative ridge heights (0..1), west to east, for the banner illustrations.",
    )

    @field_validator("timezone")
    @classmethod
    def _known_timezone(cls, value: str) -> str:
        try:
            ZoneInfo(value)
        except ZoneInfoNotFoundError as exc:
            raise ValueError(f"unknown IANA timezone '{value}'") from exc
        return value

    @property
    def tz(self) -> ZoneInfo:
        return ZoneInfo(self.timezone)


class MassifsFile(StrictModel):
    """Schema of ``config/massifs.yaml``."""

    continents: list[Continent] = Field(min_length=1)
    massifs: list[Massif]


# ----------------------------------------------------------------------- stations


class Elevation(StrictModel):
    """Elevations of a ski area, in metres."""

    base: int = Field(ge=0, le=5000)
    summit: int = Field(ge=0, le=5000)
    mid: int | None = Field(default=None, description="Defaults to the base/summit average.")

    @model_validator(mode="after")
    def _ordered(self) -> Elevation:
        if self.summit <= self.base:
            raise ValueError("summit must be higher than base")
        if self.mid is not None and not self.base <= self.mid <= self.summit:
            raise ValueError("mid must be between base and summit")
        return self

    def at(self, band: Band) -> int:
        """Return the elevation of a band, computing ``mid`` when it is not set."""
        if band == "mid":
            if self.mid is not None:
                return self.mid
            return round((self.base + self.summit) / 20) * 10
        return self.base if band == "base" else self.summit


class Webcam(StrictModel):
    """A live webcam of a station, linked from its tiles (the image itself is never shown)."""

    id: Slug
    name: str = Field(min_length=1, description="Place of the camera, e.g. 'Les Crêtes'.")
    position: WebcamPosition
    elevation: int | None = Field(default=None, ge=0, le=9000, description="Metres.")
    provider: Literal["skaping"] = Field(description="Company that streams the webcam.")
    url: HttpUrl = Field(description="Official page of the webcam, opened in a new tab.")


class Station(StrictModel):
    """A ski resort."""

    id: Slug
    name: str = Field(min_length=1)
    short_name: str | None = Field(
        default=None,
        min_length=1,
        max_length=20,
        description="Compact name displayed in the tiles; defaults to `name`.",
    )
    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)
    elevation: Elevation
    aspects: list[Aspect] = Field(default_factory=list, description="Dominant slope aspects.")
    grooming_end: LocalTime | None = Field(default=None, description="Overrides the default.")
    lifts_open: LocalTime | None = Field(default=None, description="Overrides the default.")
    website: str | None = None
    enabled: bool = True
    country: Country = Field(
        default="FR",
        description="ISO 3166-1 alpha-2 code of the resort's country (its flag abroad).",
    )
    ski_area: Slug | None = Field(
        default=None,
        description=(
            "Ski area (domaine) it belongs to (`ski_areas` of its file): its page is then "
            "stations/<massif>/<ski_area>/<station>/."
        ),
    )
    webcams: list[Webcam] = Field(
        default_factory=list, description="Live webcams, linked from the tiles (`webcam` rule)."
    )
    countries: list[Country] = Field(
        default_factory=list,
        description=(
            "Other countries a cross-border ski area reaches (ISO 3166-1 alpha-2), shown as "
            "extra flags on the station page and in the search; `country` gives the first one."
        ),
    )
    avalanche_massif: int | None = Field(
        default=None,
        ge=1,
        description=(
            "Number of the Météo-France avalanche massif the station belongs to (its avalanche "
            "bulletin, KPI `avalanche_risk`); none for a resort without a French bulletin."
        ),
    )

    @field_validator("webcams")
    @classmethod
    def _unique_webcams(cls, value: list[Webcam]) -> list[Webcam]:
        ids = [w.id for w in value]
        if len(set(ids)) != len(ids):
            raise ValueError("duplicate webcam id")
        return value


class StationDefaults(StrictModel):
    """Values applied to every station of the file unless it overrides them."""

    grooming_end: LocalTime = "02:00"
    lifts_open: LocalTime = "09:00"


class SkiArea(StrictModel):
    """A ski area (domaine) linking several stations (Grand Tourmalet, Portes du
    Soleil…), the level between the massif and the station; its stations may sit in
    several countries. Its values are those of its stations (one picked per KPI,
    `domain` of config/kpis.yaml); its page lists them."""

    id: Slug
    name: str = Field(min_length=1)
    short_name: str | None = Field(
        default=None,
        min_length=1,
        max_length=20,
        description="Compact name displayed in the tiles; defaults to `name`.",
    )


class StationsFile(StrictModel):
    """Schema of ``config/stations/<massif>.yaml``."""

    defaults: StationDefaults = Field(default_factory=StationDefaults)
    ski_areas: list[SkiArea] = Field(default_factory=list)
    stations: list[Station]


@dataclass(frozen=True)
class StationRef:
    """A station resolved against its massif and its file defaults."""

    massif: Massif
    station: Station
    grooming_end: time
    lifts_open: time

    @property
    def id(self) -> str:
        return self.station.id


# --------------------------------------------------------------------------- KPIs


class DriverSpec(StrictModel):
    """How to display one explanatory value attached to a KPI result."""

    label: Localized
    unit: str | None = None
    decimals: int = Field(default=0, ge=0, le=3)


class ValueSpec(StrictModel):
    """Unit of the value of a season KPI, as published and displayed (e.g. 4.43 m)."""

    unit: str = Field(min_length=1)
    decimals: int = Field(default=0, ge=0, le=3)
    scale: float = Field(
        default=1.0,
        gt=0,
        description=(
            "Multiplier from the aggregator's unit (cm for snow, h for durations) to `unit`, "
            "e.g. 0.01 to publish centimetres as metres."
        ),
    )
    unit_label: Localized | None = Field(
        default=None,
        description="Unit as shown on the site when it differs by language (e.g. jours / days).",
    )
    unit_label_one: Localized | None = Field(
        default=None,
        description="Singular of `unit_label` (e.g. jour / day), used where the language says so.",
    )
    max: float | None = Field(
        default=None,
        gt=0,
        description=(
            "Value (in `unit`) of a full bar in the tiles, e.g. 100 for a percentage. "
            "Default: the best value of the ranking."
        ),
    )


class DisplayLevel(StrictModel):
    """A level of a `levels` display, shown from probability `min` (e.g. Oui from 0.6)."""

    min: float = Field(ge=0, le=1)
    label: Localized


class DisplayBand(StrictModel):
    """A named band of a `value` display, for values up to `max` (none: every value above)."""

    max: float | None = None
    label: Localized
    tone: BandTone | None = Field(
        default=None,
        description=(
            "Colour of the band on the tiles (`--band-<tone>-*` tokens): the leader's value in "
            "its metal and its name on a medal pill on `full` / `banner` tiles, the value pills "
            "of the expanded ranking tinted, without the band name (e.g. the crus of the "
            "Millésime: gold, silver, bronze, neutral, wine)."
        ),
    )


VERDICT_MAX_CHARS = 56
"""Longest verdict sentence: it must hold in the two lines a `solo` tile gives it."""

VERDICT_NOTE = "{note}"
"""Placeholder of a verdict for the KPI's `note` driver, filled on the site ("17:49")."""

_VERDICT_NOTE_SAMPLE = "00:00"
"""What `VERDICT_NOTE` is measured as without a unit: a time ("17:49")."""


def _verdict_note_sample(unit: str | None) -> str:
    """What `VERDICT_NOTE` is measured as for a note driver of this unit ("−10 °C", "45 km/h")."""
    if unit is None:
        return _VERDICT_NOTE_SAMPLE
    return f"−00 {unit}" if unit == "°C" else f"00 {unit}"


_VERDICT_PLACEHOLDER = re.compile(r"\{[^{}]*\}")


class Verdict(StrictModel):
    """A sentence of the station page (`solo` tiles) for the values up to `max` (none: above).

    Written in advance, never generated: the site picks the band the shown value falls in.
    The band also sets the strength of the tile's effect (TILES.md §2). At most
    `VERDICT_MAX_CHARS` characters in every language, so it holds in two lines.
    `{note}` stands for the KPI's `note` driver ("Coucher à {note}" → "Coucher à 17:49"; a
    number is rounded with its unit: "−3 °C", "45 km/h"), measured as long as its unit
    writes it (`_verdict_note_sample`).
    """

    max: float | None = None
    text: Localized

    @model_validator(mode="after")
    def _short(self) -> Verdict:
        _check_verdict_length(self.text)
        return self


def _check_verdict_length(text: Localized, note: str = _VERDICT_NOTE_SAMPLE) -> None:
    """Refuses a verdict sentence longer than `VERDICT_MAX_CHARS` in any language."""
    for lang, value in text.model_dump().items():
        if len(value.replace(VERDICT_NOTE, note)) > VERDICT_MAX_CHARS:
            raise ValueError(
                f"verdict '{value}' ({lang}) is longer than {VERDICT_MAX_CHARS} characters:"
                " a solo tile shows two lines"
            )


def _bands_error(maxima: list[float | None]) -> bool:
    """Whether bands (by `max`) are badly ordered: increasing `max`, the last one without."""
    known = [m for m in maxima[:-1] if m is not None]
    return maxima[-1] is not None or len(known) != len(maxima) - 1 or known != sorted(known)


class CertifiedSource(StrictModel):
    """Link from the back of a `certified` KPI's tiles to the official source itself."""

    url: HttpUrl = Field(description="Official page (e.g. the avalanche bulletins), new tab.")
    label: Localized = Field(description="Text of the link (e.g. Lire le bulletin officiel).")
    issued_driver: str | None = Field(
        default=None,
        description=(
            "Driver of the KPI holding when the source was issued (an ISO datetime, e.g. "
            "`issued_at` of the avalanche bulletin): the expanded tiles and the share image "
            "show that date, as the source's licence asks."
        ),
    )


class ScaleStep(StrictModel):
    """A step of a `scale` display: one level of an official scale (e.g. avalanche danger 4)."""

    value: int = Field(ge=0, description="The level, as held by the display `driver`.")
    tone: ScaleTone = Field(
        description="Colour of the level on the tiles (`--scale-<tone>-*` tokens in tokens.css)."
    )
    label: Localized = Field(description="Name of the level, shown on the tile back.")
    advice: Localized | None = Field(
        default=None, description="What to do at this level, shown on the tile back."
    )
    verdict: Localized | None = Field(
        default=None,
        description=(
            "Sentence of the level on the station page (`solo` tile), under the level: the "
            "advice condensed to `VERDICT_MAX_CHARS` characters (two lines). Needed on every "
            "step of a KPI shown by a station tile."
        ),
    )

    @model_validator(mode="after")
    def _short(self) -> ScaleStep:
        if self.verdict is not None:
            _check_verdict_length(self.verdict)
        return self


class KpiDisplay(StrictModel):
    """How a live KPI is shown on its tiles (the probability is always computed).

    percent  the probability ("82 %"), optionally with a `note` driver in small
             type (e.g. the sunset time);
    value    the median of the scenarios, from `driver`, in the KPI `value` unit
             ("4 cm", "-24 °C"); the ranking follows that value (`order`), and
             reliability comes from the spread between the two `range` drivers
             (p10, p90): high within `tolerance`, medium within twice it;
             `bands` name ranges of values (e.g. the wind chill risk);
    levels   a decision from the probability ("Oui", "Possible", "Non");
    scale    a level of an official scale, from `driver` (e.g. avalanche danger
             1 to 5): the tiles show the number on a block in the colour of its
             `steps` tone; the back lists every step with its name and advice.
    """

    kind: Literal["percent", "value", "levels", "scale"] = "percent"
    driver: str | None = Field(
        default=None, description="value: driver holding the median; scale: the level."
    )
    range: list[str] | None = Field(
        default=None, min_length=2, max_length=2, description="value: p10 and p90 drivers."
    )
    tolerance: float | None = Field(
        default=None, gt=0, description="value: p90 - p10 spread of a high reliability."
    )
    bands: list[DisplayBand] = Field(default_factory=list)
    levels: list[DisplayLevel] = Field(default_factory=list)
    steps: list[ScaleStep] = Field(
        default_factory=list, description="scale: the levels, by increasing `value`."
    )
    note: str | None = Field(
        default=None,
        description=(
            "Driver of the value's note: it fills `{note}` in the `verdicts` (the sunset"
            " time) and shows under the value in the facts of the expanded solo tile."
        ),
    )

    @model_validator(mode="after")
    def _complete(self) -> KpiDisplay:
        if self.kind == "value" and not (self.driver and self.range and self.tolerance):
            raise ValueError("a `value` display needs `driver`, `range` and `tolerance`")
        if self.kind == "scale":
            values = [step.value for step in self.steps]
            if not self.driver or len(values) < 2 or values != sorted(set(values)):
                raise ValueError(
                    "a `scale` display needs `driver` and 2+ `steps` by increasing value"
                )
        if self.kind == "levels":
            mins = [level.min for level in self.levels]
            if len(mins) < 2 or mins != sorted(mins, reverse=True) or mins[-1] != 0:
                raise ValueError("`levels` need 2+ levels by decreasing `min`, the last at 0")
        if self.bands and _bands_error([band.max for band in self.bands]):
            raise ValueError("`bands` need increasing `max`, the last one without `max`")
        return self

    @property
    def drivers(self) -> list[str]:
        """Drivers the display reads."""
        return [d for d in [self.driver, *(self.range or []), self.note] if d]


class SlotThresholds(StrictModel):
    """Significance thresholds of a live KPI for its time slots (morning, afternoon…)."""

    floor: float = Field(description="Below it (top-3 mean) the tile is not significant.")
    strong: float = Field(description="At or beyond it the impact is full (1).")

    @model_validator(mode="after")
    def _distinct(self) -> SlotThresholds:
        if self.floor == self.strong:
            raise ValueError("`floor` and `strong` must differ")
        return self

    @property
    def lower_is_stronger(self) -> bool:
        return self.strong < self.floor


class KpiVisibility(SlotThresholds):
    """How a live KPI competes for the home page (visibility score, README.md).

    The measure is the mean of the top 3 stations of the chosen place: the
    median value of the display `driver` (`value`) or the probability
    (`probability`, 0..1). Impact = (measure - floor) / (strong - floor),
    clamped to 0..1; `strong` below `floor` means lower is stronger (e.g. a
    colder wind chill). Below `floor` the tile is hidden from the home page.
    """

    priority: float = Field(gt=0, le=1, description="Editorial weight of the KPI (0..1].")
    measure: Literal["value", "probability"] | None = Field(
        default=None,
        description="value (needs a `value` display) or probability; default from the display.",
    )
    alert: float | None = Field(
        default=None,
        description=(
            "Measure at or beyond which the tile is an alert: shown right after the pinned "
            "tiles (and, for the `early_alerts` filters of layout.yaml, tomorrow from noon)."
        ),
    )
    slots: SlotThresholds | None = Field(
        default=None,
        description="`floor` and `strong` for the time slots, when they differ from the day's.",
    )


class Kpi(StrictModel):
    """A KPI computed by a gold-layer Aggregator."""

    id: Slug
    aggregator: Slug = Field(description="Id of a registered gold Aggregator.")
    kind: KpiKind = Field(
        default="live",
        description=(
            "live: probability for today, computed by the daily run; season: value over "
            "a past season, computed by `bluebird rewind` (config/rewinds.yaml)."
        ),
    )
    value: ValueSpec | None = Field(
        default=None, description="Unit and decimals of the value; required for season KPIs."
    )
    display: KpiDisplay = Field(
        default_factory=KpiDisplay,
        description="Live KPIs: shown as a percent (default), a value, levels or a scale.",
    )
    domain: Literal["max", "min"] = Field(
        default="max",
        description=(
            "Which station stands for a ski area (domaine) in the rankings: the one with "
            "the highest value (max: the best of an asset, the worst of a danger) or the "
            "lowest (min: the best of a nuisance, e.g. a white day)."
        ),
    )
    order: Literal["desc", "asc"] = Field(
        default="desc",
        description=(
            "Ranking order: desc puts the highest value first; asc the lowest "
            "(e.g. fewest white days)."
        ),
    )
    enabled: bool = True
    certified: bool = Field(
        default=False,
        description=(
            "The value is relayed as is from an official source (e.g. the Météo-France "
            "avalanche bulletin), never computed by Bluebird: a blue rosette next to the tile "
            "title, explained on the back."
        ),
    )
    certified_source: CertifiedSource | None = Field(
        default=None,
        description=(
            "certified KPIs: the official page to read the source itself (e.g. the full "
            "avalanche bulletin), linked from the back of the tiles, opened in a new tab."
        ),
    )
    name: Localized
    description: Localized
    method: Localized | None = Field(
        default=None,
        description=(
            "How the KPI is computed, in plain words, shown on the back of its tiles. "
            "`{param}` placeholders are replaced by the values of `params`."
        ),
    )
    params: dict[str, Any] = Field(default_factory=dict)
    drivers: dict[str, DriverSpec] = Field(default_factory=dict)
    filters: list[Slug] = Field(
        default_factory=list,
        description="Ids of the filters (config/filters.yaml) this KPI appears under.",
    )
    periods: list[Slug] = Field(
        default_factory=lambda: ["day"],
        min_length=1,
        description=(
            "Ids of the periods (config/periods.yaml) a live KPI is computed for; "
            "ignored for season KPIs."
        ),
    )
    visibility: KpiVisibility | None = Field(
        default=None,
        description=(
            "Live KPIs: priority and significance thresholds of the home page visibility "
            "score; without it the KPI is never ranked on the home page."
        ),
    )
    verdicts: list[Verdict] = Field(
        default_factory=list,
        description=(
            "Live KPIs on the station page (`solo` tiles): one sentence per band of the value "
            "shown (the median of a `value` display, else the probability, 0..1), by "
            "increasing `max`, the last one without. A `scale` display uses its step names."
        ),
    )
    verdict_driver: str | None = Field(
        default=None,
        description=(
            "A driver of the KPI whose value, rounded to a whole number, picks the `verdicts` "
            "band (and the effect level) instead of the value shown: e.g. the sunny share of "
            "the slot, when the hours shown depend on the length of the slot."
        ),
    )

    @model_validator(mode="after")
    def _verdicts(self) -> Kpi:
        if self.verdicts and _bands_error([v.max for v in self.verdicts]):
            raise ValueError(
                f"KPI '{self.id}': `verdicts` need increasing `max`, the last one without `max`"
            )
        if self.verdict_driver is not None:
            if not self.verdicts:
                raise ValueError(f"KPI '{self.id}': `verdict_driver` needs `verdicts`")
            if self.verdict_driver not in self.drivers:
                raise ValueError(
                    f"KPI '{self.id}': verdict driver '{self.verdict_driver}' is not in `drivers`"
                )
        for verdict in self.verdicts:
            for lang, text in verdict.text.model_dump().items():
                unknown = [p for p in _VERDICT_PLACEHOLDER.findall(text) if p != VERDICT_NOTE]
                if unknown:
                    raise ValueError(
                        f"KPI '{self.id}': verdict '{text}' ({lang}) has unknown placeholders"
                        f" {unknown}: only {VERDICT_NOTE}"
                    )
                if VERDICT_NOTE in text and self.display.note is None:
                    raise ValueError(
                        f"KPI '{self.id}': verdict '{text}' ({lang}) uses {VERDICT_NOTE}"
                        " but the KPI display has no `note` driver"
                    )
            # With its note as long as the KPI's note driver writes it ("−10 °C").
            if self.display.note is not None and self.display.note in self.drivers:
                unit = self.drivers[self.display.note].unit
                try:
                    _check_verdict_length(verdict.text, _verdict_note_sample(unit))
                except ValueError as error:
                    raise ValueError(f"KPI '{self.id}': {error}") from None
        # A toned band's name is on its medal beside the sentence: the sentence never repeats it.
        medals = {band.max: band.label for band in self.display.bands if band.tone}
        for verdict in self.verdicts:
            label = medals.get(verdict.max)
            if label is None:
                continue
            for lang, text in verdict.text.model_dump().items():
                name = getattr(label, lang)
                if name.casefold() in text.casefold():
                    raise ValueError(
                        f"KPI '{self.id}': verdict '{text}' ({lang}) repeats the band name "
                        f"'{name}', already on its medal"
                    )
        return self

    @property
    def visibility_measure(self) -> Literal["value", "probability"]:
        """What the visibility thresholds compare: the display value or the probability."""
        if self.visibility and self.visibility.measure:
            return self.visibility.measure
        return "value" if self.display.kind in ("value", "scale") else "probability"

    @model_validator(mode="after")
    def _visibility(self) -> Kpi:
        vis = self.visibility
        if vis is None:
            return self
        if self.kind == "season":
            raise ValueError(f"season KPI '{self.id}' cannot have `visibility`")
        measure = self.visibility_measure
        if measure == "value" and self.display.kind not in ("value", "scale"):
            raise ValueError(
                f"KPI '{self.id}': visibility measure `value` needs a `value` or `scale` display"
            )
        thresholds = [vis.floor, vis.strong, *([vis.alert] if vis.alert is not None else [])]
        if vis.slots:
            thresholds += [vis.slots.floor, vis.slots.strong]
            if vis.slots.lower_is_stronger != vis.lower_is_stronger:
                raise ValueError(f"KPI '{self.id}': `slots` thresholds go the other way")
        if measure == "probability" and not all(0 <= t <= 1 for t in thresholds):
            raise ValueError(f"KPI '{self.id}': probability thresholds are between 0 and 1")
        return self

    @model_validator(mode="after")
    def _certified_source(self) -> Kpi:
        if self.certified_source is not None and not self.certified:
            raise ValueError(f"KPI '{self.id}': `certified_source` needs `certified: true`")
        issued = self.certified_source.issued_driver if self.certified_source else None
        if issued is not None and issued not in self.drivers:
            raise ValueError(
                f"KPI '{self.id}': `certified_source.issued_driver` '{issued}' is not one of "
                "its drivers"
            )
        return self

    @model_validator(mode="after")
    def _value_for_season(self) -> Kpi:
        if self.kind == "season" and self.value is None:
            raise ValueError(f"season KPI '{self.id}' needs `value` (unit, decimals)")
        if self.kind == "season" and self.display.kind != "percent":
            raise ValueError(f"season KPI '{self.id}' is always shown as its value")
        if self.display.kind == "value" and self.value is None:
            raise ValueError(f"KPI '{self.id}': a `value` display needs `value` (unit, decimals)")
        for driver in self.display.drivers:
            if driver not in self.drivers:
                raise ValueError(f"KPI '{self.id}': display driver '{driver}' is not in `drivers`")
        return self


class KpisFile(StrictModel):
    """Schema of ``config/kpis.yaml``."""

    kpis: list[Kpi]


# ------------------------------------------------------------------------ periods


class Period(StrictModel):
    """A time slot of the ski day a KPI is computed for (morning, evening…)."""

    id: Slug
    start: LocalTime
    end: LocalTime = Field(description="'00:00' after a later start means midnight.")
    native_window: bool = Field(
        default=False,
        description=(
            "The KPI computes over its own window (e.g. the whole ski day); "
            "`start`/`end` then only decide when the period is shown."
        ),
    )
    labels: list[Localized] = Field(
        min_length=1,
        description=(
            "Label per named day: [today, tomorrow], where the period is written out "
            "(tile back, screen readers, service status)."
        ),
    )
    later_label: Localized | None = Field(
        default=None,
        description=(
            "The period written out on the later days of the horizon (day-grain periods "
            "only), with `{day}` for the weekday and day of the month: '{day} soir' gives "
            "'samedi 16 soir'."
        ),
    )
    name: Localized | None = Field(
        default=None,
        description=(
            "The time slot in a word (Matin, Après-midi…), the legend of the moments in "
            "the guide; required for time slots."
        ),
    )
    badge: Localized | None = Field(
        default=None,
        description=(
            "Short moment cell of the tile time badge, beside the day ('Matin', 'PM'); "
            "none for a whole-day period, whose badge shows the day alone."
        ),
    )
    tone: TimeTone | None = Field(
        default=None,
        description=(
            "Colour of the moment cell; required with `badge`. Today, a `night` tone "
            "shows `badge_tonight` alone ('Cette nuit')."
        ),
    )


class BadgeDay(StrictModel):
    """Day cell of the tile time badge: a short label in the colour of the day."""

    tone: DayTone
    label: Localized


class BadgeLater(StrictModel):
    """Day cell of the time badge on the later days: the short weekday and date ('Sam. 16')."""

    weekday: DayTone = Field(description="Colour of a later Monday to Friday.")
    weekend: DayTone = Field(description="Colour of a later Saturday or Sunday.")


class ReliabilityCap(StrictModel):
    """Highest reliability shown from a day of the horizon on (0 = today)."""

    from_day: int = Field(ge=1, description="First day offset the cap applies to.")
    max: Reliability


class PeriodsFile(StrictModel):
    """Schema of ``config/periods.yaml``."""

    day_start: LocalTime = Field(
        default="06:00",
        description="Local time a ski day starts: ski day D runs from D day_start to D+1.",
    )
    horizon_days: int = Field(
        default=2, ge=1, le=7, description="Ski days published: 1 = today, 2 = + tomorrow…"
    )
    slot_days: int = Field(
        default=2,
        ge=1,
        description=(
            "Ski days with time slots (today, tomorrow); the later days of the horizon "
            "only have the day-grain periods (`native_window`)."
        ),
    )
    days: list[Localized] = Field(
        default_factory=list,
        description="Names of the named days ('Aujourd'hui', 'Demain'): [today, …].",
    )
    badge_days: list[BadgeDay] = Field(
        default_factory=list,
        description="Day cell of the tile time badge on the named days: [today, tomorrow].",
    )
    badge_later: BadgeLater | None = Field(
        default=None,
        description=(
            "Day cell of the time badge beyond the named days: the date written by the "
            "site ('Sam. 16') in a colour for weekdays and one for the weekend."
        ),
    )
    reliability_caps: list[ReliabilityCap] = Field(
        default_factory=list,
        description=(
            "Reliability shown at most from a day on: far forecasts err more often than "
            "their scenarios' agreement says (applied to every live KPI in gold)."
        ),
    )
    badge_tonight: BadgeDay | None = Field(
        default=None,
        description=(
            "Replaces today + a `night` moment on the time badge, in one cell ('Cette nuit')."
        ),
    )
    periods: list[Period] = Field(min_length=1)

    def minutes_after_day_start(self, value: str) -> int:
        """Minutes from ``day_start`` to the wall-clock ``value`` (0..1439)."""
        start = parse_local_time(self.day_start)
        moment = parse_local_time(value)
        delta = (moment.hour * 60 + moment.minute) - (start.hour * 60 + start.minute)
        return delta % 1440

    def span(self, period: Period) -> tuple[int, int]:
        """``(start, end)`` of ``period`` in minutes after ``day_start``; end in 1..1440."""
        start = self.minutes_after_day_start(period.start)
        end = self.minutes_after_day_start(period.end) or 1440
        return start, end

    @property
    def named_days(self) -> int:
        """Days of the horizon with a name of their own (today, tomorrow)."""
        return min(self.horizon_days, len(self.badge_days))

    def has_period(self, period: Period, offset: int) -> bool:
        """Whether ``period`` is computed on day ``offset``: time slots stop after ``slot_days``."""
        return period.native_window or offset < self.slot_days

    def reliability_cap(self, offset: int) -> Reliability | None:
        """Highest reliability shown on day ``offset``, or ``None`` without a cap."""
        caps = [cap for cap in self.reliability_caps if cap.from_day <= offset]
        return max(caps, key=lambda cap: cap.from_day).max if caps else None

    def errors(self) -> list[str]:
        errors: list[str] = []
        slots: list[tuple[int, int, str]] = []
        if self.slot_days > self.horizon_days:
            errors.append(
                f"`slot_days` ({self.slot_days}) is longer than the horizon ({self.horizon_days})"
            )
        if self.slot_days > len(self.badge_days):
            errors.append("every day with time slots needs its name in `badge_days`")
        for period in self.periods:
            start, end = self.span(period)
            if end <= start:
                errors.append(f"period '{period.id}' ends before it starts")
            named = min(
                self.horizon_days, self.slot_days if not period.native_window else self.named_days
            )
            if len(period.labels) < named:
                errors.append(
                    f"period '{period.id}' needs {named} labels "
                    f"(one per named day), has {len(period.labels)}"
                )
            later = period.native_window and self.horizon_days > len(period.labels)
            if later and period.later_label is None:
                errors.append(
                    f"period '{period.id}' needs a `later_label` for the days after its labels"
                )
            if period.later_label is not None:
                if not period.native_window:
                    errors.append(f"time slot '{period.id}' has no later days: drop `later_label`")
                for lang, text in period.later_label.model_dump().items():
                    found = _PLACEHOLDER.findall(text)
                    if found != [LATER_DAY]:
                        errors.append(
                            f"period '{period.id}' later_label.{lang} needs '{{{LATER_DAY}}}' "
                            "once and no other placeholder"
                        )
            if not period.native_window:
                slots.append((start, end, period.id))
                if period.name is None:
                    errors.append(f"time slot '{period.id}' needs a `name`")
            if period.badge is not None and period.tone is None:
                errors.append(f"period '{period.id}' needs a `tone` for its `badge`")
        if self.horizon_days > len(self.badge_days) and self.badge_later is None:
            errors.append("`badge_later` is needed by the days after `badge_days`")
        steps = [(cap.from_day, RELIABILITY_RANK[cap.max]) for cap in self.reliability_caps]
        if steps != sorted(steps) or len({d for d, _ in steps}) != len(steps):
            errors.append("`reliability_caps` must be sorted by `from_day`, one per day")
        elif any(b[1] > a[1] for a, b in itertools.pairwise(steps)):
            errors.append("`reliability_caps` cannot raise the reliability on a later day")
        if any(p.tone == "night" for p in self.periods) and self.badge_tonight is None:
            errors.append("`badge_tonight` is needed by the periods of tone `night`")
        if len(self.days) < self.named_days:
            errors.append(
                f"`days` needs {self.named_days} names (one per day of `badge_days`), "
                f"has {len(self.days)}"
            )
        cursor = 0
        for start, end, period_id in sorted(slots):
            if start != cursor:
                kind = "overlaps the previous slot" if start < cursor else "leaves a gap before it"
                errors.append(f"period '{period_id}' {kind}")
            cursor = max(cursor, end)
        if slots and cursor != 1440:
            errors.append("time slots must cover the whole ski day (24 h from day_start)")
        return errors


# -------------------------------------------------------------------- tiles/layout


class TileWebcam(StrictModel):
    """When a tile links the live webcam of its leading station (today only)."""

    positions: list[WebcamPosition] = Field(
        min_length=1,
        description="Webcam positions that suit the KPI, by preference (first match wins).",
    )
    min_probability: float = Field(
        default=0.6,
        ge=0,
        le=1,
        description="Probability the leading station needs for the webcam link to show.",
    )


class SoloChart(StrictModel):
    """Chart of the whole forecast in the expanded solo tile (tile option `chart`).

    ``list`` (default) lists the periods; ``columns`` (median as a column, likely
    range as a whisker) and ``range`` (likely range as a bar, median as a dot)
    need a ``value`` display with a ``range``; ``timeline`` (each slot along the
    day, filled by the KPI's ``verdict_driver``, a percentage) a ``value``
    display; ``rings`` (one ring per day) a ``percent`` display; ``profile``
    (the resort's mountain split at an elevation) a ``scale`` display and the
    drivers of the level below (``low``) and above (``high``) the elevation
    ``limit`` (in m).
    """

    kind: SoloChartKind
    low: str | None = None
    high: str | None = None
    limit: str | None = None

    @model_validator(mode="after")
    def _split(self) -> SoloChart:
        split = [self.low, self.high, self.limit]
        if self.kind == "profile" and None in split:
            raise ValueError("chart `profile` needs the drivers `low`, `high` and `limit`")
        if self.kind != "profile" and any(split):
            raise ValueError(f"chart `{self.kind}` takes no `low`, `high` or `limit`")
        return self


class BreakdownItem(StrictModel):
    """One part of a solo tile's breakdown: a driver of the KPI and, optionally, its weight."""

    driver: str = Field(description="A driver of the KPI (its label names the part).")
    weight: str | None = Field(
        default=None, description="A param of the KPI giving the part's weight, in %."
    )


class BreakdownCap(StrictModel):
    """Why the value is lower than the total of its parts: the cap's reason and level."""

    driver: str = Field(description="Driver naming the cap applied (a reason id), if any.")
    value: str | None = Field(
        default=None, description="Driver of the level of the cap applied, shown in its row."
    )
    reasons: dict[Slug, Localized] = Field(
        min_length=1, description="The words of each reason id, shown under the parts."
    )


class SoloBreakdown(StrictModel):
    """The parts of a value in the expanded solo tile (tile option `breakdown`).

    For a value made of weighted parts (the five pillars of the Millésime): each part as a
    bar out of `max`, with its label and its weight, then the total of the parts, the cap
    that lowered it (if one applied) and the value shown (the median scenario's).
    """

    items: list[BreakdownItem] = Field(min_length=2)
    max: float = Field(gt=0, description="Top of every part (100 for a rating out of 100).")
    total: str | None = Field(
        default=None, description="Driver of the value the parts give, before any cap."
    )
    floor: str | None = Field(
        default=None,
        description=(
            "Param of the bottom of the scale the weighted mean of the parts is set on "
            "(`rating_floor`: total = floor + (100 - floor) x the mean), shown under the total."
        ),
    )
    cap: BreakdownCap | None = None

    @model_validator(mode="after")
    def _cap_needs_total(self) -> SoloBreakdown:
        if self.cap is not None and self.total is None:
            raise ValueError("a breakdown `cap` needs its `total` (the value before the cap)")
        return self


def solo_breakdown(options: dict[str, Any]) -> SoloBreakdown | None:
    """The `breakdown` option of a solo tile, if any."""
    raw = options.get("breakdown")
    return None if raw is None else SoloBreakdown.model_validate(raw)


def solo_chart(options: dict[str, Any]) -> SoloChart:
    """The `chart` option of a solo tile: a kind (``columns``) or a ``{kind: profile…}`` object."""
    raw = options.get("chart", "list")
    return SoloChart(kind=raw) if isinstance(raw, str) else SoloChart.model_validate(raw)


class Tile(StrictModel):
    """A KPI container displayed on the page.

    Tiles are classified on three axes: `scope` (how many stations), `format`
    (size and layout) and `visual` (background of the image). Whether they show
    forecasts or a past season comes from the `kind` of their KPIs.
    """

    id: Slug
    scope: TileScope = Field(
        default="ranking",
        description=(
            "`ranking`: every station ranked on one KPI; `station`: one resort, on its station "
            "page (format `solo`, order in `station` of config/layout.yaml)."
        ),
    )
    format: TileFormat = Field(
        description=(
            "`full`: the image fills the card; `banner`: image band on top; `compact`: "
            "no image, half the height of a banner tile; `solo`: one value of one resort, "
            "swiped through its periods (scope `station` only)."
        )
    )
    visual: TileVisual = Field(
        default="scene",
        description=(
            "Image of a `full` or `banner` tile: `scene` (illustration, option `scene`) or "
            "`photo` (photo of the leading station, else the illustration)."
        ),
    )
    webcam: TileWebcam | None = Field(
        default=None,
        description=(
            "Live tiles of format `full` or `banner`: a LIVE badge links the webcam of the "
            "leading station while today's period is in progress."
        ),
    )
    kpis: list[Slug] = Field(default_factory=list)
    title: Localized | None = Field(
        default=None,
        description=(
            "Defaults to the first KPI's name. Never contains the period: the site shows "
            "it on the time badge of each tile instance (day + moment, `config/periods.yaml`)."
        ),
    )
    icon: str | None = None
    periods: list[Slug] | None = Field(
        default=None,
        description=(
            "Periods to show a tile of live KPIs for; defaults to every period of its KPIs."
        ),
    )
    title_style: TitleStyle | None = Field(
        default=None,
        description=(
            "Tiles of format `full` or `banner`: a styled title proper to the KPI, in the "
            "site's font. On `full`, an editorial title (a small capital line, then the strong "
            "word large); on `banner`, the standard title led by an emblem, with an edge under "
            "the image band. `sunrise`: a warm gradient word, a rising sun, a dawn edge; "
            "`danger_sign`: a small yellow danger sign, hazard stripes."
        ),
    )
    options: dict[str, Any] = Field(default_factory=dict)

    @model_validator(mode="after")
    def _check_axes(self) -> Tile:
        if self.title_style is not None and self.format == "compact":
            raise ValueError("`title_style` is for tiles of format `full` or `banner` only")
        if self.format == "compact":
            if "visual" in self.model_fields_set:
                raise ValueError("a compact tile has no image: remove `visual`")
            if self.webcam is not None:
                raise ValueError("a compact tile has no image: remove `webcam`")
        if "photo" in self.options:
            raise ValueError("option `photo` is replaced by `visual: photo`")
        if (self.scope == "station") != (self.format == "solo"):
            raise ValueError("format `solo` and scope `station` go together")
        if self.format == "solo":
            if "visual" in self.model_fields_set or self.webcam is not None:
                raise ValueError("a solo tile has no image: remove `visual` and `webcam`")
            if len(self.kpis) != 1:
                raise ValueError("a solo tile shows exactly one KPI")
            effect = self.options.get("effect", "none")
            if effect not in get_args(SoloEffect):
                raise ValueError(f"unknown solo effect '{effect}'")
            for name, read in (("chart", solo_chart), ("breakdown", solo_breakdown)):
                try:
                    read(self.options)
                except ValidationError as error:
                    raise ValueError(f"option `{name}`: {error.errors()[0]['msg']}") from None
        else:
            for name in ("chart", "breakdown"):
                if name in self.options:
                    raise ValueError(f"option `{name}` is for solo tiles")
        return self


class TilesFile(StrictModel):
    """Schema of ``config/tiles.yaml``."""

    tiles: list[Tile]


class FilterSubcategory(StrictModel):
    """A sub-category of a level-1 filter (level `subcategory`), e.g. Poudreuse under Glisse."""

    id: Slug
    name: Localized
    icon: str | None = None
    kpis: list[Slug] = Field(min_length=1, description="KPIs of the sub-category.")


class Mood(StrictModel):
    """A mood (level `mood`), e.g. Freerider: the KPIs that matter for that wish of the day.

    Unlike sub-categories, a KPI can belong to several moods; the page shows all of them,
    ordered by the home page visibility score (lib/homeFeed.ts).
    """

    id: Slug
    name: Localized
    icon: str | None = None
    kpis: list[Slug] = Field(min_length=1, description="Live KPIs shown under this mood.")


class MoodGroup(StrictModel):
    """A sub-mood (level `mood_group`), e.g. Sur place or En route, and its moods."""

    id: Slug
    name: Localized
    icon: str | None = None
    tomorrow_only: bool = Field(
        default=False,
        description="Show tomorrow's periods only, at any time of day (e.g. Je monte demain).",
    )
    moods: list[Mood] = Field(min_length=1)


class Filter(StrictModel):
    """A level-1 chip of the filter bar: shows the tiles of the KPIs tagged with its id."""

    id: Slug
    name: Localized
    icon: str | None = None
    enabled: bool = Field(
        default=True,
        description="Show the chip on the site; a disabled filter is kept but never shown.",
    )
    theme: Literal["default", "rewind", "mood"] = Field(
        default="default",
        description=(
            "Colour of the chip (rewind: Christmas red; mood: moving multicolour text and border)."
        ),
    )
    levels: list[FilterLevel] = Field(
        default_factory=list,
        max_length=MAX_FILTER_LEVELS - 1,
        description=(
            "Levels offered once this filter is chosen: `subcategory` (its "
            "`subcategories`), or the Mood filter's `mood_group` and `mood`. Live KPIs only."
        ),
    )

    subcategories: list[FilterSubcategory] = Field(
        default_factory=list,
        description="Sub-categories for the `subcategory` level; every KPI of the filter in one.",
    )
    moods: list[MoodGroup] = Field(
        default_factory=list,
        description=(
            "Sub-moods and moods for the `mood_group` and `mood` levels; the filter then "
            "shows the KPIs of its moods (no `filters:` tag needed)."
        ),
    )

    @field_validator("levels")
    @classmethod
    def _unique_levels(cls, value: list[str]) -> list[str]:
        if len(set(value)) != len(value):
            raise ValueError("a filter level kind can only appear once")
        return value

    @model_validator(mode="after")
    def _moods_and_levels(self) -> Filter:
        mood_levels = [level for level in self.levels if level in MOOD_LEVELS]
        if self.moods and tuple(self.levels) != MOOD_LEVELS:
            raise ValueError("a filter with `moods` has exactly the levels [mood_group, mood]")
        if mood_levels and not self.moods:
            raise ValueError("the `mood_group` and `mood` levels need `moods`")
        if self.moods and self.subcategories:
            raise ValueError("a filter has `subcategories` or `moods`, not both")
        return self

    @property
    def mood_kpis(self) -> list[str]:
        """Every KPI of the filter's moods, once, in order of appearance."""
        return list(dict.fromkeys(k for g in self.moods for m in g.moods for k in m.kpis))


class FiltersFile(StrictModel):
    """Schema of ``config/filters.yaml``: the filter bar, in display order."""

    filters: list[Filter] = Field(min_length=1)


class HomeTile(StrictModel):
    """A tile of the home page (no filter selected), for one of its periods."""

    tile: Slug = Field(description="Live tile of config/tiles.yaml.")
    period: Slug = Field(description="Period shown (today's, or tomorrow's once today's is over).")


class RelevanceStep(StrictModel):
    """From local time `from`, the relevance factor is `factor` (until the next step)."""

    from_: LocalTime = Field(alias="from", description="Local time, on the ski day clock.")
    factor: float = Field(ge=0, le=1)


Steps = Annotated[list[RelevanceStep], Field(min_length=1)]


class SlotRelevance(StrictModel):
    """Relevance of today's time slots: in progress, the next one, the later ones."""

    current: float = Field(default=1.0, ge=0, le=1)
    next: float = Field(default=0.9, ge=0, le=1)
    later: float = Field(default=0.7, ge=0, le=1)


class TomorrowSlots(StrictModel):
    """Factor of tomorrow's time slots: the first one of the day, the others."""

    first: float = Field(default=0.9, ge=0, le=1)
    later: float = Field(default=0.6, ge=0, le=1)


class TomorrowRelevance(StrictModel):
    """Relevance of tomorrow's tiles: 0 before the first step, then step x period factor."""

    steps: Steps
    slots: TomorrowSlots = Field(default_factory=TomorrowSlots)


class EarlyAlerts(StrictModel):
    """Tomorrow's alerts of these filters show from `from` (before the tomorrow steps)."""

    filters: list[Slug] = Field(min_length=1)
    from_: LocalTime = Field(alias="from")
    factor: float = Field(gt=0, le=1)


class HomeRelevance(StrictModel):
    """Relevance factor of a candidate tile by the time of day (ski day clock)."""

    slots: SlotRelevance = Field(default_factory=SlotRelevance)
    today: dict[Slug, Steps] = Field(
        description="Steps of today's day-grain periods (day, sunset, overnight) by local time."
    )
    tomorrow: TomorrowRelevance
    early_alerts: EarlyAlerts | None = None


class HomeReliability(StrictModel):
    """Reliability factor: confidence of the top stations, stale data, station coverage."""

    high: float = Field(default=1.0, ge=0, le=1)
    medium: float = Field(default=0.85, ge=0, le=1)
    low: float = Field(default=0.65, ge=0, le=1)
    stale: float = Field(default=0.7, ge=0, le=1, description="Multiplier for stale values.")
    coverage_min: float = Field(
        default=0.5, ge=0, le=1, description="Share of the place's stations with a value."
    )
    coverage: float = Field(default=0.8, ge=0, le=1, description="Multiplier below `coverage_min`.")


class HomeDiversity(StrictModel):
    """At most `per_category` tiles of one category among the first `first` ranked tiles."""

    first: int = Field(default=6, ge=1)
    per_category: int = Field(default=2, ge=1)


class HomePage(StrictModel):
    """The home page (no filter selected): pinned tiles, then the other live tiles."""

    mode: Literal["scored", "layout", "fixed"] = Field(
        default="scored",
        description=(
            "scored: pinned tiles, alerts, then by visibility score; layout: pinned tiles, then "
            "every other live tile in the order of the layout (`default` or the massif's "
            "override), on its first day-grain period; fixed: pinned + fallback."
        ),
    )
    pinned: list[HomeTile] = Field(
        default_factory=list, description="Always first, whatever their score, in this order."
    )
    fallback: list[HomeTile] = Field(
        default_factory=list,
        description="Shown after the pinned tiles in `fixed` mode, or when no tile is significant.",
    )
    limit: int = Field(
        default=50,
        ge=1,
        description="Most tiles on the home page, pinned included (the page stays short).",
    )
    top: int = Field(default=3, ge=1, description="Stations averaged by the measure.")
    relevance: HomeRelevance | None = None
    reliability: HomeReliability = Field(default_factory=HomeReliability)
    diversity: HomeDiversity = Field(default_factory=HomeDiversity)

    @model_validator(mode="after")
    def _scored_needs_relevance(self) -> HomePage:
        if self.mode == "scored" and self.relevance is None:
            raise ValueError("the `scored` home page needs `relevance`")
        return self


class SpotOrigin(StrictModel):
    """A starting point offered by the place pill of the Spot page (a city)."""

    id: Slug
    name: Localized
    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)


class SpotDrive(StrictModel):
    """Driving time estimated from the distance as the crow flies (road times come later)."""

    road_factor: float = Field(ge=1, description="Road length over the distance as the crow flies.")
    speed_kmh: float = Field(gt=0, description="Mean speed on that road length.")
    fixed_min: float = Field(ge=0, description="Minutes added to every trip (town, parking).")
    round_min: int = Field(ge=1, description="Times are rounded to this many minutes.")


class SpotHero(StrictModel):
    """ "Ton spot du jour": the best value of `kpi` once the drive is counted."""

    kpi: Slug
    free_min: int = Field(ge=0, description="Minutes of driving that cost nothing.")
    minutes_per_point: float = Field(
        gt=0, description="Beyond `free_min`, one point of the value lost per this many minutes."
    )
    reasons: list[Slug] = Field(
        default_factory=list, description="KPIs whose values explain the choice (chips)."
    )


SectionTone = Literal["wine", "blue", "ice", "violet", "pine", "sun", "gold"]


class SpotSection(StrictModel):
    """A row of the Spot page: resorts within reach, by a KPI's value or by driving time."""

    id: Slug
    kpi: Slug
    sort: Literal["value", "drive"] = Field(
        description="value: best value first (the KPI's order); drive: nearest first."
    )
    icon: str
    tone: SectionTone = Field(
        default="blue",
        description=(
            "Colour of the row's title: a gradient from this tone into the text colour "
            "(tokens `--section-<tone>`, TILES.md §9 'Section titles')."
        ),
    )
    title: Localized
    subtitle: Localized


class SpotPage(StrictModel):
    """The Spot page (the site's home): the best resorts within reach of a starting point."""

    radius_min: int = Field(
        ge=15, description="Default driving time: resorts within it are shown (one of the choices)."
    )
    radius_options: list[int] = Field(
        default_factory=list,
        description=(
            "Driving times the visitor can choose from (minutes, increasing, `radius_min` "
            "among them); none: `radius_min` only, no menu."
        ),
    )
    per_section: int = Field(
        ge=1, le=12, description="Cards of a row (its top), before 'See all' when it is on."
    )
    see_all: bool = Field(
        default=True,
        description="Show 'See all' (every resort of a row) when it has more cards; off: hidden.",
    )
    drive: SpotDrive
    hero: SpotHero
    origins: list[SpotOrigin] = Field(min_length=1)
    sections: list[SpotSection] = Field(min_length=1)

    @model_validator(mode="after")
    def _radius_options(self) -> SpotPage:
        options = self.radius_options
        if not options:
            return self
        if options != sorted(set(options)) or options[0] < 15:
            raise ValueError("`radius_options` must increase, from 15 minutes")
        if self.radius_min not in options:
            raise ValueError("`radius_min` must be one of `radius_options`")
        return self


class AlertTexts(StrictModel):
    """The sentence of an alert family at each level, in every language."""

    none: Localized
    warning: Localized
    danger: Localized


class AlertFamily(StrictModel):
    """A family of alerts: one live KPI compared with two thresholds on the chosen day.

    The quantity compared is the one the tile shows: the level of a `scale`, the
    median of a `value` display (rounded as shown), the probability (0..1) of a
    `percent` or `levels` display. `danger` above `warning` = the higher the
    worse; below it = the lower the worse (a cold).
    """

    id: Slug
    kpi: Slug
    icon: str = Field(min_length=1, description="Icon name (web/src/components/Icon.svelte).")
    name: Localized = Field(
        description="Full name: the alert capsule, the alerts window and the accessible labels."
    )
    warning: float = Field(description="Yellow from this quantity (included).")
    danger: float = Field(description="Red from this quantity (included).")
    say: AlertTexts

    @model_validator(mode="after")
    def _thresholds(self) -> AlertFamily:
        if self.warning == self.danger:
            raise ValueError("`warning` and `danger` must differ")
        return self


class Alerts(StrictModel):
    """The alert capsule of the Spot and station pages (README.md "Alerts")."""

    families: list[AlertFamily] = Field(min_length=1, max_length=6)


class LayoutFile(StrictModel):
    """Schema of ``config/layout.yaml``: home page and tile order, optionally per massif."""

    home: HomePage = Field(
        default_factory=lambda: HomePage(mode="fixed"),
        description="Home page: pinned tiles, then tiles ranked by their visibility score.",
    )
    default: list[Slug]
    overrides: dict[str, list[Slug]] = Field(default_factory=dict)
    station: list[Slug] = Field(
        default_factory=list,
        description="Order of the `solo` tiles on every station page (scope `station`).",
    )
    spot: SpotPage | None = Field(
        default=None, description="The Spot page, the site's home (resorts within reach)."
    )
    alerts: Alerts | None = Field(
        default=None, description="Alert squares of the Spot and station pages, by family."
    )


# ------------------------------------------------------------------------ sources


class Attribution(StrictModel):
    """Credit displayed on the tile backs and on the "about" page (config/pages.yaml)."""

    name: str
    url: str
    license: str | None = None


class Source(StrictModel):
    """A data source: a bronze Extractor paired with a silver Transformer."""

    id: Slug
    extractor: Slug
    transformer: Slug
    enabled: bool = True
    schedule: Literal["daily", "on_demand", "reference", "season"] = Field(
        default="daily",
        description=(
            "daily: fetched by every refresh; on_demand: only with `bluebird run --source`; "
            "reference: slow-changing data refreshed with `bluebird reference` and "
            "committed under config/reference/; season: archive of a closed season, "
            "fetched once by `bluebird rewind` and committed under config/rewind/."
        ),
    )
    params: dict[str, Any] = Field(default_factory=dict)
    attribution: Attribution


class SourcesFile(StrictModel):
    """Schema of ``config/sources.yaml``."""

    sources: list[Source]


# ------------------------------------------------------------------------ rewinds


class Rewind(StrictModel):
    """A Rewind: the review of a closed ski season, ranked on season KPIs."""

    id: Slug = Field(description="Season id, e.g. 2025-26; also the folder in config/rewind/.")
    name: Localized
    start: date = Field(description="First day of the season (local), included.")
    end: date = Field(description="Last day of the season (local), included.")
    massifs: list[Slug] = Field(min_length=1)
    kpis: list[Slug] = Field(min_length=1, description="Season KPIs of this Rewind.")
    filter: Slug = Field(
        description="Level-1 filter (config/filters.yaml) showing its tiles (no levels)."
    )
    enabled: bool = True

    @model_validator(mode="after")
    def _ordered(self) -> Rewind:
        if self.end <= self.start:
            raise ValueError(f"rewind '{self.id}': end must be after start")
        return self

    def window(self, tz: ZoneInfo) -> tuple[datetime, datetime]:
        """``(start, end]`` of the season as aware datetimes: local midnights."""
        start = datetime.combine(self.start, time(0), tzinfo=tz)
        end = datetime.combine(self.end + timedelta(days=1), time(0), tzinfo=tz)
        return start, end


class RewindsFile(StrictModel):
    """Schema of ``config/rewinds.yaml``."""

    rewinds: list[Rewind] = Field(default_factory=list)


# -------------------------------------------------------------------------- pages


class PageLink(StrictModel):
    """An external link listed in a page section."""

    label: Localized
    url: PageLinkUrl = Field(
        description="https:// address (opened in a new tab) or mailto: link (the mail app)."
    )


class PageSection(StrictModel):
    """A titled section of a page: paragraphs, links and/or a built-in block."""

    id: Slug
    title: Localized
    paragraphs: list[Localized] = Field(default_factory=list)
    links: list[PageLink] = Field(default_factory=list)
    block: (
        Literal[
            "data_sources",
            "photo_credits",
            "local_data",
            "audience_choice",
            "service_summary",
            "service_sources",
            "service_transforms",
            "service_kpis",
            "service_tiles",
        ]
        | None
    ) = Field(
        default=None,
        description=(
            "Content generated by the site after the paragraphs: data_sources lists the "
            "attribution of every enabled source (config/sources.yaml); photo_credits "
            "lists every banner photo credit (web/src/assets/photos/credits.yaml); "
            "local_data lists the settings stored on the device and a button to delete them; "
            "audience_choice is the toggle that stops the audience measurement on the device; "
            "service_* show the status of the last refresh (diamond/status.json): "
            "summary, data sources, transformations, KPIs, tiles of the current massif."
        ),
    )

    @model_validator(mode="after")
    def _not_empty(self) -> PageSection:
        if not (self.paragraphs or self.links or self.block):
            raise ValueError(f"section '{self.id}' needs paragraphs, links or a block")
        return self


# First path segments of the site (web/src/lib/routes.ts `RESERVED_SEGMENTS`): never a page id.
RESERVED_PATHS = ("stations", "favorites", "search", "menu", "kpi", "data", "assets")


class Page(StrictModel):
    """A full-window page opened over the site (about, legal notice…)."""

    id: Slug = Field(
        description=(
            "Also the address of the page (/<id>/). Not one of the paths the site keeps: "
            + ", ".join(RESERVED_PATHS)
            + "."
        )
    )
    title: Localized
    sections: list[PageSection] = Field(min_length=1)


DocVisual = Literal[
    "logo",
    "kpi_questions",
    "ranking_tile",
    "spot_hero",
    "alert_squares",
    "station_tiles",
    "millesime",
    "tile_swipe",
    "favorites",
    "privacy",
    "tile_kinds",
    "tile_front",
    "tile_formats",
    "time_badges",
    "ranking_list",
    "tile_back",
    "solo_facts",
    "certified",
    "tile_signs",
    "install",
]

# A browser control or menu item drawn by the `install` visual; `addr` is the address field.
InstallIcon = Literal[
    "addr",
    "back",
    "more",
    "kebab",
    "menu",
    "share",
    "tabs",
    "home",
    "add",
    "star",
    "copy",
    "book",
    "install",
]


class InstallRow(StrictModel):
    """One item of a browser menu drawn by the `install` visual."""

    icon: InstallIcon
    label: Localized = Field(description="As the browser writes it in each language.")
    target: bool = Field(default=False, description="The item to tap, ringed. One per menu.")


class InstallScreen(StrictModel):
    """The phone screen of one step of the `install` visual (web/src/docs/DocInstall.svelte)."""

    kind: Literal["bar", "sheet", "popup", "ios_add", "android_add", "home"] = Field(
        description=(
            "bar: the browser's toolbar (`edge`, `items`, `target`); sheet: a menu rising from "
            "the bottom; popup: a menu under the top right corner (`rows`); ios_add: the iOS "
            "'Add to Home Screen' sheet; android_add: an Android dialog (`title`, `button`); "
            "home: the home screen with the Bluebird icon."
        )
    )
    edge: Literal["top", "bottom"] = "bottom"
    items: list[InstallIcon] = Field(default_factory=list)
    target: InstallIcon | None = None
    rows: list[InstallRow] = Field(default_factory=list)
    title: Localized | None = None
    button: Localized | None = None

    @model_validator(mode="after")
    def _fields_of_kind(self) -> InstallScreen:
        kind = self.kind
        if kind == "bar" and (not self.items or self.target not in self.items):
            raise ValueError("an install `bar` needs `items` and a `target` among them")
        if kind in ("sheet", "popup") and sum(r.target for r in self.rows) != 1:
            raise ValueError(f"an install `{kind}` needs `rows` with exactly one `target`")
        if kind == "android_add" and (self.title is None or self.button is None):
            raise ValueError("an install `android_add` needs `title` and `button`")
        if kind != "bar" and (self.items or self.target):
            raise ValueError(f"an install `{kind}` takes no `items` nor `target`")
        if kind not in ("sheet", "popup") and self.rows:
            raise ValueError(f"an install `{kind}` takes no `rows`")
        if kind != "android_add" and (self.title or self.button):
            raise ValueError(f"an install `{kind}` takes no `title` nor `button`")
        return self


# What each doc visual draws from the configuration: (field, minimum count, tile scope).
DOC_VISUAL_NEEDS: dict[str, tuple[str, int, str | None]] = {
    "kpi_questions": ("kpis", 2, None),
    "ranking_tile": ("tiles", 1, "ranking"),
    "tile_formats": ("tiles", 2, "ranking"),
    "ranking_list": ("tiles", 1, "ranking"),
    "tile_swipe": ("tiles", 1, "ranking"),
    "tile_kinds": ("tiles", 2, None),
    "station_tiles": ("tiles", 1, "station"),
    "millesime": ("tiles", 1, "station"),
    "solo_facts": ("tiles", 1, "station"),
}


class DocPage(StrictModel):
    """One page of a doc: a visual, a title, then a short text or a numbered list."""

    id: Slug
    visual: DocVisual = Field(
        description=(
            "What the site draws above the title, from the real tile parts and today's data "
            "where it can (web/src/docs/DocVisual.svelte)."
        )
    )
    tiles: list[Slug] = Field(
        default_factory=list,
        description="Tiles (config/tiles.yaml) a visual draws: ranking or station tiles.",
    )
    kpis: list[Slug] = Field(
        default_factory=list, description="Live KPIs a visual draws (kpi_questions)."
    )
    title: Localized
    text: Localized | None = None
    steps: list[Localized] = Field(
        default_factory=list,
        description="A numbered list instead of the text; the numbers answer the visual's marks.",
    )
    screen: InstallScreen | None = Field(
        default=None, description="The phone screen drawn by the `install` visual (only)."
    )

    @model_validator(mode="after")
    def _one_body(self) -> DocPage:
        if (self.text is None) == (not self.steps):
            raise ValueError(f"doc page '{self.id}' needs either `text` or `steps`")
        if (self.visual == "install") != (self.screen is not None):
            raise ValueError(f"doc page '{self.id}': `screen` goes with the `install` visual")
        return self


class DocBrowser(StrictModel):
    """The pages of a doc for one browser of a platform."""

    id: Literal["safari", "chrome", "firefox", "edge", "samsung"] = Field(
        description="Detected from the visitor's browser (web/src/lib/docs.ts `detectDevice`)."
    )
    name: str = Field(description="Its brand name, the same in every language.")
    pages: list[DocPage] = Field(min_length=1, max_length=12)


class DocPlatform(StrictModel):
    """A platform of a doc that depends on the visitor's phone (`platforms`)."""

    id: Literal["ios", "android"]
    name: Localized
    browsers: list[DocBrowser] = Field(min_length=1)


class Doc(StrictModel):
    """A doc of the Menu view: pages swiped one by one, all drawn on the same model."""

    id: Slug = Field(description="Also its address (/<id>/), like a page.")
    title: Localized
    first_visit: bool = Field(
        default=False,
        description=(
            "Offered once on the first visit (a discreet prompt at the bottom), with "
            "Skip and a last button that closes it. At most one doc."
        ),
    )
    numbered: bool = Field(
        default=False,
        description="The title of every page but the last starts with its step number (1., 2.…).",
    )
    pages: list[DocPage] = Field(default_factory=list, max_length=12)
    platforms: list[DocPlatform] = Field(
        default_factory=list,
        description=(
            "Instead of `pages`: pages per platform and browser, with a toggle for each; the "
            "doc opens on the visitor's own phone and browser."
        ),
    )

    @model_validator(mode="after")
    def _pages_or_platforms(self) -> Doc:
        if bool(self.pages) == bool(self.platforms):
            raise ValueError(f"doc '{self.id}' needs either `pages` or `platforms`")
        return self

    def page_runs(self) -> list[tuple[str, list[DocPage]]]:
        """Every run of pages of the doc, with where it is (for messages)."""
        if self.pages:
            return [("", self.pages)]
        return [
            (f" ({platform.id}/{browser.id})", browser.pages)
            for platform in self.platforms
            for browser in platform.browsers
        ]


class MenuLinks(StrictModel):
    """The Menu view of the site: its docs, the pages it lists, then the source repository."""

    repository: HttpUrl
    docs: list[Slug] = Field(
        default_factory=list, description="Ids of the docs of the Docs section, in order."
    )
    pages: list[Slug] = Field(description="Ids of the pages listed in the Menu view, in order.")


class PagesFile(StrictModel):
    """Schema of ``config/pages.yaml``: the Menu view's links, the docs and the pages."""

    menu: MenuLinks
    docs: list[Doc] = Field(default_factory=list)
    pages: list[Page]


# ------------------------------------------------------------------------- config


@dataclass(frozen=True)
class Config:
    """The whole validated configuration."""

    root: Path
    massifs: list[Massif]
    stations: dict[str, StationsFile]
    kpis: list[Kpi]
    filters: list[Filter]
    tiles: list[Tile]
    layout: LayoutFile
    sources: list[Source]
    periods: PeriodsFile
    pages: PagesFile
    rewinds: list[Rewind]
    continents: list[Continent] = field(default_factory=list)

    # -- lookups ---------------------------------------------------------------

    def massif(self, massif_id: str) -> Massif:
        for massif in self.massifs:
            if massif.id == massif_id:
                return massif
        raise ConfigError(f"unknown massif '{massif_id}'")

    def enabled_massifs(self, only: list[str] | None = None) -> list[Massif]:
        """Enabled massifs sorted by ``order``, optionally restricted to ``only``."""
        massifs = [m for m in self.massifs if m.enabled and (not only or m.id in only)]
        return sorted(massifs, key=lambda m: (m.order, m.id))

    def station_refs(self, massif_ids: list[str] | None = None) -> list[StationRef]:
        """Enabled stations of enabled massifs, with defaults resolved."""
        refs: list[StationRef] = []
        for massif in self.enabled_massifs(massif_ids):
            stations_file = self.stations.get(massif.id)
            if stations_file is None:
                continue
            defaults = stations_file.defaults
            for station in stations_file.stations:
                if not station.enabled:
                    continue
                refs.append(
                    StationRef(
                        massif=massif,
                        station=station,
                        grooming_end=parse_local_time(
                            station.grooming_end or defaults.grooming_end
                        ),
                        lifts_open=parse_local_time(station.lifts_open or defaults.lifts_open),
                    )
                )
        return refs

    def enabled_kpis(self, kind: KpiKind | None = None) -> list[Kpi]:
        """Enabled KPIs, optionally of one kind (``live`` for the daily run)."""
        return [k for k in self.kpis if k.enabled and (kind is None or k.kind == kind)]

    def rewind(self, rewind_id: str) -> Rewind:
        for rewind in self.rewinds:
            if rewind.id == rewind_id:
                return rewind
        raise ConfigError(f"unknown rewind '{rewind_id}'")

    def kpi(self, kpi_id: str) -> Kpi:
        for kpi in self.kpis:
            if kpi.id == kpi_id:
                return kpi
        raise ConfigError(f"unknown KPI '{kpi_id}'")

    def period(self, period_id: str) -> Period:
        for period in self.periods.periods:
            if period.id == period_id:
                return period
        raise ConfigError(f"unknown period '{period_id}'")

    def is_live_tile(self, tile: Tile) -> bool:
        """Whether a tile shows live KPIs (one tile per period) rather than a Rewind."""
        kinds = {k.kind for k in self.kpis if k.id in tile.kpis}
        return "live" in kinds or not kinds

    def tile_periods(self, tile: Tile) -> list[str]:
        """Period ids a tile is shown for, in ``periods.yaml`` order (none for a Rewind)."""
        if not self.is_live_tile(tile):
            return []
        wanted = set(tile.periods or [])
        if not wanted:
            for kpi_id in tile.kpis:
                kpi = next((k for k in self.kpis if k.id == kpi_id), None)
                wanted.update(kpi.periods if kpi else [])
        return [p.id for p in self.periods.periods if p.id in wanted]

    def enabled_sources(
        self, schedule: str | None = None, only: list[str] | None = None
    ) -> list[Source]:
        """Enabled sources; ``only`` selects sources by id regardless of schedule."""
        if only:
            unknown = set(only) - {s.id for s in self.sources}
            if unknown:
                raise ConfigError(f"unknown source(s): {', '.join(sorted(unknown))}")
            return [s for s in self.sources if s.enabled and s.id in only]
        return [
            s for s in self.sources if s.enabled and (schedule is None or s.schedule == schedule)
        ]

    # -- cross-file checks -----------------------------------------------------

    def reference_errors(self) -> list[str]:
        """Return every inconsistency between configuration files."""
        errors: list[str] = []

        def duplicates(kind: str, ids: list[str]) -> None:
            for value, count in Counter(ids).items():
                if count > 1:
                    errors.append(f"duplicate {kind} id '{value}'")

        massif_ids = {m.id for m in self.massifs}
        kpi_ids = {k.id for k in self.kpis}
        tile_ids = {t.id for t in self.tiles}

        duplicates("massif", [m.id for m in self.massifs])
        duplicates("station", [s.id for f in self.stations.values() for s in f.stations])
        continent_ids = {c.id for c in self.continents}
        duplicates("continent", [c.id for c in self.continents])
        for massif in self.massifs:
            if self.continents and massif.continent not in continent_ids:
                errors.append(f"massif '{massif.id}' has unknown continent '{massif.continent}'")
            stations_file = self.stations.get(massif.id)
            if stations_file is None:
                continue
            area_ids = {d.id for d in stations_file.ski_areas}
            duplicates(f"massif '{massif.id}' ski area", [d.id for d in stations_file.ski_areas])
            # A ski area and a station share the address stations/<massif>/<id>/.
            for clash in sorted(area_ids & {s.id for s in stations_file.stations}):
                errors.append(f"massif '{massif.id}': '{clash}' is both a ski area and a station")
            for station in stations_file.stations:
                if station.ski_area is not None and station.ski_area not in area_ids:
                    errors.append(
                        f"station '{station.id}' references unknown ski area '{station.ski_area}'"
                    )
            for area in stations_file.ski_areas:
                members = [s for s in stations_file.stations if s.ski_area == area.id and s.enabled]
                if len(members) < 2:
                    errors.append(f"ski area '{area.id}' needs at least two enabled stations")
        duplicates("KPI", [k.id for k in self.kpis])
        duplicates("tile", [t.id for t in self.tiles])
        duplicates("filter", [f.id for f in self.filters])
        duplicates("source", [s.id for s in self.sources])

        for massif_id in sorted(massif_ids - self.stations.keys()):
            errors.append(f"massif '{massif_id}' has no config/stations/{massif_id}.yaml")
        for file_id in sorted(self.stations.keys() - massif_ids):
            errors.append(f"config/stations/{file_id}.yaml does not match any massif id")

        for kpi in self.kpis:
            for language, text in kpi.description.model_dump().items():
                if _PLACEHOLDER.search(text):
                    errors.append(
                        f"KPI '{kpi.id}' description ({language}) has a placeholder; "
                        "only `method` is filled with params: write the value"
                    )
            if kpi.method is None:
                continue
            for language, text in kpi.method.model_dump().items():
                for placeholder in sorted(set(_PLACEHOLDER.findall(text)) - kpi.params.keys()):
                    errors.append(
                        f"KPI '{kpi.id}' method ({language}) uses '{{{placeholder}}}', "
                        "which is not one of its params"
                    )

        filter_ids = {f.id for f in self.filters}
        for kpi in self.kpis:
            for filter_id in kpi.filters:
                if filter_id not in filter_ids:
                    errors.append(f"KPI '{kpi.id}' references unknown filter '{filter_id}'")
        used = {fid for kpi in self.kpis if kpi.enabled for fid in kpi.filters}
        kpis_by_id = {k.id: k for k in self.kpis}
        for flt in self.filters:
            if not flt.moods:
                continue
            if any(kpis_by_id.get(k) and kpis_by_id[k].enabled for k in flt.mood_kpis):
                used.add(flt.id)
            duplicates(f"filter '{flt.id}' sub-mood", [g.id for g in flt.moods])
            duplicates(f"filter '{flt.id}' mood", [m.id for g in flt.moods for m in g.moods])
            for group in flt.moods:
                for mood in group.moods:
                    duplicates(f"mood '{mood.id}' KPI", mood.kpis)
                    for kpi_id in mood.kpis:
                        kpi = kpis_by_id.get(kpi_id)
                        if kpi is None:
                            errors.append(f"mood '{mood.id}' references unknown KPI '{kpi_id}'")
                        elif kpi.kind != "live":
                            errors.append(f"mood '{mood.id}': KPI '{kpi_id}' is not live")
                    if not any(kpis_by_id.get(k) and kpis_by_id[k].enabled for k in mood.kpis):
                        errors.append(f"mood '{mood.id}' has no enabled KPI")
        for flt in self.filters:
            if flt.enabled and flt.id not in used:
                errors.append(f"filter '{flt.id}' matches no enabled KPI")
            tagged = [k for k in self.kpis if flt.id in k.filters]
            if flt.levels and any(k.kind != "live" for k in tagged):
                errors.append(f"filter '{flt.id}' has levels but shows season KPIs")
            if ("subcategory" in flt.levels) != bool(flt.subcategories):
                errors.append(
                    f"filter '{flt.id}': the `subcategory` level and `subcategories` go together"
                )
            duplicates(f"filter '{flt.id}' subcategory", [g.id for g in flt.subcategories])
            grouped = [kpi_id for g in flt.subcategories for kpi_id in g.kpis]
            tagged_ids = {k.id for k in tagged}
            for kpi_id in sorted(set(grouped) - tagged_ids):
                errors.append(
                    f"filter '{flt.id}': sub-category KPI '{kpi_id}' is not tagged with it"
                )
            if flt.subcategories:
                for kpi_id in sorted(tagged_ids - set(grouped)):
                    errors.append(f"filter '{flt.id}': KPI '{kpi_id}' is in no sub-category")
                for kpi_id, count in Counter(grouped).items():
                    if count > 1:
                        errors.append(
                            f"filter '{flt.id}': KPI '{kpi_id}' is in several sub-categories"
                        )

        errors.extend(f"periods.yaml: {e}" for e in self.periods.errors())
        duplicates("period", [p.id for p in self.periods.periods])
        period_ids = {p.id for p in self.periods.periods}
        for kpi in self.kpis:
            for period_id in kpi.periods:
                if period_id not in period_ids:
                    errors.append(f"KPI '{kpi.id}' references unknown period '{period_id}'")

        for tile in self.tiles:
            for kpi_id in tile.kpis:
                if kpi_id not in kpi_ids:
                    errors.append(f"tile '{tile.id}' references unknown KPI '{kpi_id}'")
            live = self.is_live_tile(tile)
            if tile.title is not None:
                for language, text in tile.title.model_dump().items():
                    if "{period}" in text:
                        errors.append(
                            f"tile '{tile.id}' title ({language}) cannot use '{{period}}': "
                            "the time badge shows the period"
                        )
            if not live and tile.periods:
                errors.append(f"Rewind tile '{tile.id}' cannot list periods")
            if not live and tile.webcam is not None:
                errors.append(f"Rewind tile '{tile.id}' cannot link a webcam")
            kpi_periods = {p for k in self.kpis if k.id in tile.kpis for p in k.periods}
            for period_id in tile.periods or []:
                if period_id not in kpi_periods:
                    errors.append(
                        f"tile '{tile.id}' period '{period_id}' is not computed by its KPIs"
                    )

        layouts = {"default": self.layout.default} | {
            f"overrides.{k}": v for k, v in self.layout.overrides.items()
        }
        for name, tile_list in layouts.items():
            for tile_id in tile_list:
                if tile_id not in tile_ids:
                    errors.append(f"layout '{name}' references unknown tile '{tile_id}'")
            duplicates(f"layout '{name}' tile", tile_list)
        tile_scopes = {t.id: t.scope for t in self.tiles}
        for name, tile_list in layouts.items():
            for tile_id in tile_list:
                if tile_scopes.get(tile_id) == "station":
                    errors.append(f"layout '{name}': station tile '{tile_id}' goes in `station`")
        duplicates("layout 'station' tile", self.layout.station)
        kpis_of = {k.id: k for k in self.kpis}
        for tile_id in self.layout.station:
            if tile_id not in tile_ids:
                errors.append(f"layout 'station' references unknown tile '{tile_id}'")
            elif tile_scopes[tile_id] != "station":
                errors.append(f"layout 'station': tile '{tile_id}' is not a station tile")
        for tile in self.tiles:
            if tile.scope != "station":
                continue
            kpi = kpis_of.get(tile.kpis[0])
            if kpi is None:
                continue
            if kpi.kind != "live":
                errors.append(f"station tile '{tile.id}' needs a live KPI")
            elif kpi.display.kind != "scale" and not kpi.verdicts:
                errors.append(f"station tile '{tile.id}': KPI '{kpi.id}' has no `verdicts`")
            elif kpi.display.kind == "scale":
                missing = [s.value for s in kpi.display.steps or [] if s.verdict is None]
                if missing:
                    errors.append(
                        f"station tile '{tile.id}': KPI '{kpi.id}' has scale steps without"
                        f" `verdict`: {missing}"
                    )
            errors.extend(self._chart_errors(tile, kpi))
            errors.extend(self._breakdown_errors(tile, kpi))
        for massif_id in self.layout.overrides:
            if massif_id not in massif_ids:
                errors.append(f"layout override for unknown massif '{massif_id}'")
        tiles_by_id = {t.id: t for t in self.tiles}
        errors.extend(self._home_errors(tiles_by_id, filter_ids))
        errors.extend(self._spot_errors())
        errors.extend(self._alert_errors())

        kpis_by_id = {k.id: k for k in self.kpis}
        filters_by_id = {f.id: f for f in self.filters}
        duplicates("rewind", [r.id for r in self.rewinds])
        for rewind in self.rewinds:
            for massif_id in rewind.massifs:
                if massif_id not in massif_ids:
                    errors.append(f"rewind '{rewind.id}' references unknown massif '{massif_id}'")
            for kpi_id in rewind.kpis:
                kpi = kpis_by_id.get(kpi_id)
                if kpi is None:
                    errors.append(f"rewind '{rewind.id}' references unknown KPI '{kpi_id}'")
                elif kpi.kind != "season":
                    errors.append(f"rewind '{rewind.id}': KPI '{kpi_id}' is not a season KPI")
            flt = filters_by_id.get(rewind.filter)
            if flt is None:
                errors.append(f"rewind '{rewind.id}' references unknown filter '{rewind.filter}'")
            elif flt.levels:
                errors.append(f"rewind '{rewind.id}': filter '{rewind.filter}' cannot have levels")
        in_rewinds = {kpi_id for r in self.rewinds for kpi_id in r.kpis}
        for kpi in self.kpis:
            if kpi.kind == "season" and kpi.id not in in_rewinds:
                errors.append(f"season KPI '{kpi.id}' is not part of any rewind")

        page_ids = {p.id for p in self.pages.pages}
        duplicates("page", [p.id for p in self.pages.pages])
        for page in self.pages.pages:
            duplicates(f"page '{page.id}' section", [s.id for s in page.sections])
            if page.id in RESERVED_PATHS:
                errors.append(f"page id '{page.id}' is a path the site keeps for itself")
        for page_id in self.pages.menu.pages:
            if page_id not in page_ids:
                errors.append(f"menu references unknown page '{page_id}'")
        errors.extend(self._doc_errors(page_ids))

        return errors

    def _doc_errors(self, page_ids: set[str]) -> list[str]:
        """Docs: ids unlike pages and reserved paths, one first-visit doc, their visuals' data."""
        errors: list[str] = []
        docs = self.pages.docs
        seen: set[str] = set()
        for doc_id in [d.id for d in docs]:
            if doc_id in seen:
                errors.append(f"duplicate doc id '{doc_id}'")
            seen.add(doc_id)
        tiles = {t.id: t for t in self.tiles}
        kpis = {k.id: k for k in self.kpis}
        for doc in docs:
            if doc.id in page_ids:
                errors.append(f"doc id '{doc.id}' is also a page id")
            if doc.id in RESERVED_PATHS:
                errors.append(f"doc id '{doc.id}' is a path the site keeps for itself")
            platforms = [p.id for p in doc.platforms]
            if len(platforms) != len(set(platforms)):
                errors.append(f"doc '{doc.id}': duplicate platforms")
            for platform in doc.platforms:
                browsers = [b.id for b in platform.browsers]
                if len(browsers) != len(set(browsers)):
                    errors.append(f"doc '{doc.id}': duplicate browsers on '{platform.id}'")
            for run, run_pages in doc.page_runs():
                ids = [p.id for p in run_pages]
                if len(ids) != len(set(ids)):
                    errors.append(f"doc '{doc.id}'{run}: duplicate page ids")
            for run, page in [(r, p) for r, ps in doc.page_runs() for p in ps]:
                where = f"doc '{doc.id}'{run} page '{page.id}'"
                for tile_id in page.tiles:
                    if tile_id not in tiles:
                        errors.append(f"{where} references unknown tile '{tile_id}'")
                for kpi_id in page.kpis:
                    kpi = kpis.get(kpi_id)
                    if kpi is None or not kpi.enabled or kpi.kind != "live":
                        errors.append(f"{where}: '{kpi_id}' is not an enabled live KPI")
                need = DOC_VISUAL_NEEDS.get(page.visual)
                if need is None:
                    if page.tiles or page.kpis:
                        errors.append(f"{where}: visual `{page.visual}` takes no tiles nor KPIs")
                    continue
                field_name, least, scope = need
                given = getattr(page, field_name)
                if len(given) < least:
                    errors.append(
                        f"{where}: visual `{page.visual}` needs at least {least} {field_name}"
                    )
                if scope:
                    errors += [
                        f"{where}: visual `{page.visual}` needs {scope} tiles ('{t}')"
                        for t in page.tiles
                        if t in tiles and tiles[t].scope != scope
                    ]
        if sum(d.first_visit for d in docs) > 1:
            errors.append("only one doc can be `first_visit`")
        doc_ids = {d.id for d in docs}
        for doc_id in self.pages.menu.docs:
            if doc_id not in doc_ids:
                errors.append(f"menu references unknown doc '{doc_id}'")
        return errors

    @staticmethod
    def _chart_errors(tile: Tile, kpi: Kpi) -> list[str]:
        """The chart of a solo tile's expanded view must suit its KPI's display and drivers."""
        chart = solo_chart(tile.options)
        needs = {
            "columns": "value",
            "range": "value",
            "timeline": "value",
            "rings": "percent",
            "profile": "scale",
        }.get(chart.kind)
        where = f"station tile '{tile.id}': chart `{chart.kind}`"
        if needs is None:
            return []
        if kpi.display.kind != needs:
            return [f"{where} needs a `{needs}` display (KPI '{kpi.id}' is `{kpi.display.kind}`)"]
        if chart.kind == "timeline" and kpi.verdict_driver is None:
            return [f"{where} needs the KPI `verdict_driver` (a percentage)"]
        missing = [d for d in (chart.low, chart.high, chart.limit) if d and d not in kpi.drivers]
        return [f"{where}: driver '{d}' is not in KPI '{kpi.id}' `drivers`" for d in missing]

    @staticmethod
    def _breakdown_errors(tile: Tile, kpi: Kpi) -> list[str]:
        """The parts of a solo tile's breakdown are drivers of its KPI, weights its params."""
        breakdown = solo_breakdown(tile.options)
        if breakdown is None:
            return []
        where = f"station tile '{tile.id}': breakdown"
        errors = [
            f"{where}: driver '{d}' is not in KPI '{kpi.id}' `drivers`"
            for d in [i.driver for i in breakdown.items]
            + ([breakdown.total] if breakdown.total else [])
            + ([breakdown.cap.value] if breakdown.cap and breakdown.cap.value else [])
            if d not in kpi.drivers
        ]
        errors += [
            f"{where}: weight '{i.weight}' is not in KPI '{kpi.id}' `params`"
            for i in breakdown.items
            if i.weight and i.weight not in kpi.params
        ]
        if breakdown.floor and breakdown.floor not in kpi.params:
            errors.append(f"{where}: floor '{breakdown.floor}' is not in KPI '{kpi.id}' `params`")
        return errors

    def _live_day_kpi(self, where: str, kpi_id: str, errors: list[str]) -> Kpi | None:
        """The enabled live KPI with a whole-day period `day`, else None (errors added)."""
        kpi = next((k for k in self.kpis if k.id == kpi_id), None)
        if kpi is None:
            errors.append(f"layout '{where}' references unknown KPI '{kpi_id}'")
        elif not kpi.enabled:
            pass  # the site leaves out what a disabled KPI would show
        elif kpi.kind != "live":
            errors.append(f"layout '{where}': KPI '{kpi_id}' is not a live KPI")
        elif "day" not in (kpi.periods or []):
            errors.append(f"layout '{where}': KPI '{kpi_id}' has no period 'day'")
        else:
            return kpi
        return None

    def _alert_errors(self) -> list[str]:
        """Inconsistencies of the alert families (layout.yaml `alerts`) with the KPIs."""
        alerts = self.layout.alerts
        if alerts is None:
            return []
        errors: list[str] = []
        for kind, ids in (
            ("id", [f.id for f in alerts.families]),
            ("KPI", [f.kpi for f in alerts.families]),
        ):
            for value, count in Counter(ids).items():
                if count > 1:
                    errors.append(f"duplicate layout 'alerts' family {kind} '{value}'")
        for family in alerts.families:
            where = f"alerts.{family.id}"
            self._live_day_kpi(where, family.kpi, errors)
            kpi = next((k for k in self.kpis if k.id == family.kpi), None)
            if kpi is None or kpi.kind != "live":
                continue  # reported above; a disabled KPI is still checked
            display = kpi.display
            thresholds = (family.warning, family.danger)
            if display.kind == "scale":
                steps = {s.value for s in display.steps or []}
                wrong = [t for t in thresholds if t not in steps]
                if wrong:
                    errors.append(
                        f"layout '{where}': thresholds {wrong} are not steps of KPI '{kpi.id}'"
                    )
            elif display.kind in ("percent", "levels"):
                if not all(0 < t <= 1 for t in thresholds):
                    errors.append(
                        f"layout '{where}': KPI '{kpi.id}' shows a probability, "
                        "thresholds must be in (0, 1]"
                    )
            elif display.kind != "value":
                errors.append(f"layout '{where}': KPI '{kpi.id}' cannot raise alerts")
        return errors

    def _spot_errors(self) -> list[str]:
        """Inconsistencies of the Spot page (layout.yaml `spot`) with the KPIs and periods."""
        spot = self.layout.spot
        if spot is None:
            return []
        errors: list[str] = []

        def live_day(where: str, kpi_id: str) -> Kpi | None:
            return self._live_day_kpi(where, kpi_id, errors)

        hero = live_day("spot.hero", spot.hero.kpi)
        if hero is not None and hero.display.kind != "value":
            errors.append(f"layout 'spot.hero': KPI '{hero.id}' needs a `value` display")
        for kpi_id in spot.hero.reasons:
            live_day("spot.hero.reasons", kpi_id)
        for kind, ids in (
            ("origin", [o.id for o in spot.origins]),
            ("section", [s.id for s in spot.sections]),
        ):
            for value, count in Counter(ids).items():
                if count > 1:
                    errors.append(f"duplicate layout 'spot' {kind} id '{value}'")
        for section in spot.sections:
            live_day(f"spot.sections.{section.id}", section.kpi)
        return errors

    def _home_errors(self, tiles_by_id: dict[str, Tile], filter_ids: set[str]) -> list[str]:
        """Inconsistencies of the home page (layout.yaml `home`) with tiles, periods, KPIs."""
        errors: list[str] = []
        home = self.layout.home
        for kind, entries in (("pinned", home.pinned), ("fallback", home.fallback)):
            keys = [f"{h.tile}@{h.period}" for h in entries]
            for value, count in Counter(keys).items():
                if count > 1:
                    errors.append(f"duplicate layout 'home.{kind}' entry id '{value}'")
            for entry in entries:
                tile = tiles_by_id.get(entry.tile)
                if tile is None:
                    errors.append(f"layout 'home.{kind}' references unknown tile '{entry.tile}'")
                elif tile.scope == "station":
                    errors.append(
                        f"layout 'home.{kind}': station tile '{tile.id}' cannot be on the home page"
                    )
                elif not self.is_live_tile(tile):
                    errors.append(
                        f"layout 'home.{kind}': Rewind tile '{tile.id}' cannot be on the home page"
                    )
                elif entry.period not in self.tile_periods(tile):
                    errors.append(
                        f"layout 'home.{kind}': tile '{tile.id}' is not shown for period "
                        f"'{entry.period}'"
                    )
        relevance = home.relevance  # the `scored` page and the mood pages, whatever the mode
        if relevance is None:
            return errors

        clock = self.periods.minutes_after_day_start

        def increasing(name: str, steps: list[RelevanceStep]) -> None:
            times = [clock(step.from_) for step in steps]
            if times != sorted(set(times)):
                errors.append(f"layout '{name}': steps must follow the ski day clock (from 06:00)")

        day_grain = {p.id for p in self.periods.periods if p.native_window}
        for period_id, steps in relevance.today.items():
            if period_id not in day_grain:
                errors.append(f"layout 'home.relevance.today': '{period_id}' is not day-grain")
            increasing(f"home.relevance.today.{period_id}", steps)
        increasing("home.relevance.tomorrow", relevance.tomorrow.steps)
        early = relevance.early_alerts
        if early is not None:
            for filter_id in early.filters:
                if filter_id not in filter_ids:
                    errors.append(
                        f"layout 'home.relevance.early_alerts': unknown filter '{filter_id}'"
                    )
            if clock(early.from_) >= clock(relevance.tomorrow.steps[0].from_):
                errors.append(
                    "layout 'home.relevance.early_alerts': `from` must come before the "
                    "first tomorrow step"
                )
        for kpi in self.enabled_kpis(kind="live"):
            if kpi.visibility is None:
                errors.append(f"live KPI '{kpi.id}' needs `visibility` (scored home page)")
                continue
            for period_id in sorted(set(kpi.periods) & day_grain - relevance.today.keys()):
                errors.append(
                    f"layout 'home.relevance.today' needs steps for period '{period_id}' "
                    f"(KPI '{kpi.id}')"
                )
        return errors


class _StrictLoader(yaml.SafeLoader):
    """Safe YAML loader that rejects duplicate keys, like the site's YAML parser.

    PyYAML keeps the last value of a repeated key silently, so a pasted line
    could drop a value from the pipeline while the site build fails.
    """

    def construct_mapping(self, node: yaml.MappingNode, deep: bool = False) -> dict[Any, Any]:
        seen: set[Any] = set()
        for key_node, _ in node.value:
            key = self.construct_object(key_node, deep=deep)
            if key in seen:
                raise yaml.constructor.ConstructorError(
                    "while constructing a mapping",
                    node.start_mark,
                    f"duplicate key {key!r}",
                    key_node.start_mark,
                )
            seen.add(key)
        return super().construct_mapping(node, deep=deep)


def _read_model[M: BaseModel](path: Path, model: type[M]) -> M:
    if not path.is_file():
        raise ConfigError(f"missing configuration file {path}")
    try:
        with path.open(encoding="utf-8") as handle:
            data = yaml.load(handle, Loader=_StrictLoader)
        return model.model_validate(data)
    except yaml.YAMLError as exc:
        raise ConfigError(f"{path}: invalid YAML: {exc}") from exc
    except ValidationError as exc:
        raise ConfigError(f"{path}: {exc}") from exc


def load_config(config_dir: Path | None = None) -> Config:
    """Load and validate every configuration file.

    Raises :class:`ConfigError` on schema errors or cross-file inconsistencies.
    """
    root = Path(config_dir) if config_dir else default_config_dir()
    stations_dir = root / "stations"
    config = Config(
        root=root,
        massifs=(massifs_file := _read_model(root / "massifs.yaml", MassifsFile)).massifs,
        continents=massifs_file.continents,
        stations={
            path.stem: _read_model(path, StationsFile)
            for path in sorted(stations_dir.glob("*.yaml"))
        },
        kpis=_read_model(root / "kpis.yaml", KpisFile).kpis,
        filters=_read_model(root / "filters.yaml", FiltersFile).filters,
        tiles=_read_model(root / "tiles.yaml", TilesFile).tiles,
        layout=_read_model(root / "layout.yaml", LayoutFile),
        sources=_read_model(root / "sources.yaml", SourcesFile).sources,
        periods=_read_model(root / "periods.yaml", PeriodsFile),
        pages=_read_model(root / "pages.yaml", PagesFile),
        rewinds=_read_model(root / "rewinds.yaml", RewindsFile).rewinds,
    )
    errors = config.reference_errors()
    if errors:
        raise ConfigError("configuration is inconsistent:\n  - " + "\n  - ".join(errors))
    return config
