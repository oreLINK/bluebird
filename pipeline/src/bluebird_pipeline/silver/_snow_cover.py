"""Silver dataset ``snow_cover``: snow on the ground from the avalanche bulletins (BRA).

Each Météo-France avalanche bulletin carries, besides the danger level, the
snow depth on the ground of its massif (from Météo-France's snowpack model and
observations): in cm, at 1500, 2000 and 2500 m, on north and south facing
slopes, with the elevation down to which the ground is snow-covered on each
side. Its ``ENNEIGEMENT`` block gives the state on the morning of the day the
bulletin is issued; its ``ENNEIGEMENTS`` block the seven days before, which
gives the trend (building up or melting).

One row per massif, day, elevation and aspect. The same bronze batch as
``avalanche_bulletin`` (source ``meteofrance_bra``, no extra request) is
parsed by :func:`.transformer_meteofrance_bra.parse_snow_cover`; the
``snow_depth`` aggregator reads it.
"""

from __future__ import annotations

from typing import Any

import polars as pl

SNOW_COVER_DATASET = "snow_cover"

SNOW_COVER_SCHEMA: dict[str, Any] = {
    "massif_number": pl.Int32,  # Météo-France massif number (stations: `avalanche_massif`)
    "day": pl.Date,  # local day whose morning the depth describes
    "elevation_m": pl.Int32,  # 1500, 2000 or 2500
    "aspect": pl.Utf8,  # "N" or "S"
    "depth_cm": pl.Float64,  # snow depth on the ground
    "limit_m": pl.Int32,  # lowest snow-covered elevation on that side; null when unknown
    "issued_at": pl.Datetime("us", "UTC"),  # bulletin the row comes from (the latest wins)
}
