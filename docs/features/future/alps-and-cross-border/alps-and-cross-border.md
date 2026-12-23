# Feature `alps-and-cross-border` — Alps and cross-border resorts

> ![Framing](../../badges/framing.svg) &nbsp; Added **2026-10-07** · Feasibility 🟢/🟡 · [All future features](../../future.md)

Northern and Southern Alps, Massif Central, Vosges, Jura, then the Spanish
and Andorran Pyrenees (Baqueira-Beret, Formigal, Cerler, La Molina,
Grandvalira…), Switzerland and Italy, in the [place menu](../../current/place-menu/place-menu.md).

## At a glance

| | |
|---|---|
| State | framing: the need is clear, the approach is being chosen |
| Feasibility | 🟢 for the navigation (configuration), 🟡 for quota and payload size, 🔴 for official data abroad |
| Builds on | [Place menu](../../current/place-menu/place-menu.md) (continents, flags), [Ski areas](../../current/ski-areas/ski-areas.md) |
| Needs | a snow depth and an avalanche danger outside France (AEMET, ICGC, Aran: [Alerts v2](../alerts-v2/alerts-v2.md)) |
| Next step | measure the Open-Meteo quota of a refresh with the 28 French Pyrenean resorts |

## Why

One massif today, and only its French side: the 28 French alpine resorts
of the Pyrenees are in since 2026-12-23 (9 added that day: Artouste,
Gavarnie-Gèdre, Hautacam, Cambre d'Aze, Les Monts d'Olmes, Goulier,
Camurac, Mijanès-Donezan, Bourg-d'Oueil). Left out then: Puyvalador
(reopening unclear in 2026/27), Issarbe and the other cross-country sites.

## How it would work

Configuration only for the navigation (recipes "Add a massif" and "Add a
foreign resort", CONTEXT.md §7), but limits:

| Limit | Today | Spanish and Andorran Pyrenees (~18–25 resorts) | Large massif (Alps) | Ways out |
|---|---|---|---|---|
| **Open-Meteo quota** (every location and member weighs) | 28 resorts × 2 bands (ensemble), × 3 bands (Météo-France) | +65 to +90 % of locations | ~120 resorts, ~4 × today's request | split the source by massif, stagger the refreshes, drop the `base` band of the Météo-France source |
| **Payload size** | ~830 KB raw for 28 resorts (~33 KB gzipped) | ~1.5 MB raw (~60 KB gzipped) | ~3.5 MB | per-zone payloads, or the top N plus the chosen zone per ranking |
| **Official data** | Météo-France bulletin for every resort (10 avalanche massifs) | none: no `avalanche_massif` (the 2026 massif list has no 71 Andorre) | Météo-France covers the French Alps | see below |

**What a resort without a Météo-France bulletin loses** (checked in the
code on 2026-12-23): the avalanche danger, the snow at the base and at the
top (they start from the bulletin's snow depth) and therefore the
**Millésime**, which needs both snow depths (`aggregator_millesime.py`
returns no rating without them). Such a resort would never be the spot of
the day, nor in the Millésime rows of the Spot page, the favourites row or
the pinned tile of the KPI view, and the avalanche alert would stay silent,
which reads as "no danger".

Other effects of the Spanish side:

- **Drives**: `driveMinutes` (crow flies × road factor) is optimistic
  across the border (Envalira, the Bielsa, Somport and Vielha tunnels);
  starting points to add: Zaragoza, Lleida, Huesca, Pamplona, Andorra la
  Vella.
- **Reference data**: large areas (Grandvalira, Baqueira) exceed the 4 km
  radius of the Overpass query, their pistes would be under-counted.
- **Massif box**: La Molina, Masella and Port del Comte lie south of the
  `bbox` of the Pyrenees (42.4° N); the box is not checked, widen it for
  consistency.

## Open questions

- **Snow depth abroad**: AEMET (key, Aragon and Navarre), ICGC (Catalonia)
  and the Conselh Generau d'Aran (Baqueira) bulletins, licences and APIs
  unknown; or the model's snow depth alone, labelled as an estimate; or a
  Millésime without its snow cover pillar.
- **An unknown avalanche danger**: show "no bulletin" in the alerts rather
  than nothing, before any resort without a bulletin is added.
- **Large areas**: one station per lift-linked area (Grandvalira, Baqueira,
  Alp 2500 = La Molina + Masella, Pal Arinsal) or one per sector (2 ensemble
  locations each); no ski area for a shared pass without linked lifts
  (Formigal-Panticosa, Candanchú-Astún).
- Which massif first; how to split the payload.

## Next step

Measure the Open-Meteo quota of a refresh with the 28 French resorts
(weighted calls against the 10,000 a day of the free tier), then decide the
snow depth abroad.
