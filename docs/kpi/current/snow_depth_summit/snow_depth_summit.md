# KPI `snow_depth_summit` — Snow at the top of the slopes

> ![Published](../../../features/badges/published.svg) &nbsp; Added **2026-12-17** · PR #21 · [All current KPIs](../../current.md)
>
> Neige en haut des pistes · Snow at the top · Nieve en la cima

How deep the snow on the ground is in the morning at the highest point of
the resort's slopes (`elevation.summit` of the station, mean of north- and
south-facing slopes), for the seven days of the horizon. An estimate from the Météo-France
avalanche bulletin's snow depth plus the ensemble's snowfall and melt since:
**not certified** (no rosette).

It is the twin of [`snow_depth_base`](../snow_depth_base/snow_depth_base.md):
same sources, silver dataset, aggregator, calibration, display, verdicts,
failures and code. Read that page for the whole journey; this one lists what
differs.

## At a glance

| | |
|---|---|
| Kind | `live`, refreshed every 6 hours, November to May |
| Category / filter | Snow (Neige) → group On the ground (Au sol) |
| Periods | `day` only, the seven days of the horizon (today, tomorrow, then five more days; reliability capped far ahead: medium from J+2, low from J+4) |
| Display | `value`: median depth in cm (`depth_cm_p50`), likely range p10–p90, tolerance 15 cm |
| Tiles | `snow_depth_summit` (format `compact`, icon `mountain`, a podium swiped from today to tomorrow); `station_snow_depth_summit` (station page, `solo`, `effect: summit_stake`, `chart: columns`) |
| KPI page (no filter) | priority 0.55, shown from 60 cm, full strength at 180 cm, no alert |
| Spot page | the row "Les plus enneigées" (`spot.sections` `snowiest`): the resorts within 3 h by depth, on photo cards with the sentence of the depth |
| Sources | Météo-France API *DonneesPubliquesBRA* (snow depth) + Open-Meteo ensemble (snowfall, temperature) |
| Certified | no |

## What differs from the base

| | Base | Top |
|---|---|---|
| `level` | `base` (`elevation.base`) | `summit` (`elevation.summit`) |
| `band` of the ensemble | `mid` (no base band), brought down with the lapse rate | `summit`, brought to the summit elevation |
| Bulletin elevation used | often below 1500 m: extrapolated down to the snow limit | above 2500 m (Piau-Engaly 2600, Saint-Lary 2515 m): the 2500 m value |
| Rain | frequent: hours warmer than `snow_max_c` add no snow | rare |
| `enough_cm` (probability) | 40 cm | 80 cm |
| Visibility | 0.6, 30 → 100 cm | 0.55, 60 → 180 cm |
| Main error | extrapolation below the bulletin | crests scoured by the wind (the value is rather optimistic) |
| Solo effect | `stake`: the snow stake in the snow | `summit_stake`: the same stake before a crest, colder snow, a stronger wind (faster spindrift, slanted flakes), rimed with ice: feathers grown into the wind, a cap of ice, a few icicles, a shine sliding down (`rime` 0.75, a little less than the iciest drawing) |

The demo ranks the summits 150 cm at the top and Ascou-Pailhères 55 cm at the bottom of
the list.

## Visuals

Screenshots at 390 px (demo data). The formats it can take are the same as
the base one ([`snow_depth_base`](../snow_depth_base/snow_depth_base.md#tiles-that-can-show-this-kpi-by-size)).

| ✅ `compact` (fr, light) | ✅ `solo` (fr, dark) | ✅ `solo` (es, light) | ✅ expanded tile (en, dark) |
|---|---|---|---|
| <img src="screenshots/format-compact.jpg" width="240" alt="Compact tile: Neige en haut des pistes, the leader large, then the second and the third"> | <img src="screenshots/station-solo-dark-fr.jpg" width="220" alt="Solo tile of Cauterets: Neige en haut des pistes, 140 cm, the rimed stake deep in the snow"> | <img src="screenshots/station-solo-light-es.jpg" width="220" alt="Solo tile in Spanish, light mode, with its rimed stake"> | <img src="screenshots/station-zoom-dark-en.jpg" width="200" alt="Expanded tile in English, dark mode: the rimed stake in large under Snow at the top, 140 cm and its sentence; below the Today badge and the date, the description, Median value, Likely range 130 to 150 cm, Confidence and Rank"> |

| ✅ Station page, top (en, dark) |
|---|
| <img src="screenshots/station-page-dark-en.jpg" width="260" alt="Top of the Cauterets station page in English, dark mode: the photo, the flag, the name, then the line Pyrenees, ↓ 1,850 m, ↑ 2,415 m, and the solo tile Snow at the top, 140 cm, below"> |
| The hero of the station page: the resort's massif first on the line of the elevations, then its base and summit; the tile is moved up under the hero for the picture |

| ✅ Share image (Publicación 4:5, es, light) |
|---|
| <img src="screenshots/share-post-light-es.jpg" width="260" alt="Share image in Spanish, light mode: the rimed stake in the snow fading into the page behind the Bluebird logo, Cauterets and Pirineos, then Nieve en la cima, 140 cm, its sentence, the date badge and medium reliability, the site address and the sources"> |
| Made by the share button of the solo tile (`tiles/solo/tileSoloShareRender.ts`), in the language and appearance of the site |

## Run and test

See [`snow_depth_base`](../snow_depth_base/snow_depth_base.md#run-and-test);
`tests/gold/test_snow_depth.py` checks the summit value and that the summit
keeps its snow when the base gets rain.
