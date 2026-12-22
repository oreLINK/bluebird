# Feature `painted-solo-tiles` — Painted solo tiles and effects

> ![Published](../../badges/published.svg) &nbsp; Added **2026-12-17** · PR #20 · [All current features](../../current.md)

Every solo tile has an animated scene whose level follows the band of the
value: snow from flurries to a storm, a sky from grey to bluebird, a frozen
window pane, a windsock, a snow stake buried to the depth shown, champagne
bubbles in the colour of the cru, a sunset "Embrasement", and thirteen
painted scenes. The text takes the ink that reads on the pixels under it.

## At a glance

| | |
|---|---|
| Where | station page, its expanded tiles, the docs, the share images |
| Configuration | tile option `effect` in `config/tiles.yaml`; levels from the KPI's `verdicts` bands |
| Components | `tiles/solo/TileSoloEffect.svelte` (`SoloCanvas`) |
| Scenes | `tileSoloScene.ts`, `tileSoloStake.ts`, `tileSoloBubbles.ts`, `tileSoloSunset.ts`, `tileSoloStage*.ts`; colours `tileSoloColour.ts`; ink `tileSoloInk.ts` |
| Tests | `web/src/tiles/solo/*.test.ts` (scenes, stake surface, ink), `web/src/lib/stationPage.test.ts` (`effectStrength`) |

## What the visitor sees

| Bluebird sky (fr, dark) | Snow stake (fr, dark) | Bubbles of the crus |
|---|---|---|
| <img src="../../../kpi/current/bluebird_day_chance/screenshots/solo-dark-4.jpg" width="240" alt="Bluebird solo tile: a clear blue sky over snowy ridges"> | <img src="../../../kpi/current/snow_depth_base/screenshots/station-solo-dark-fr.jpg" width="240" alt="Snow at the base: a red and white stake buried in the snow"> | <img src="../../../kpi/current/millesime/screenshots/solo-bubbles-crus.jpg" width="240" alt="Millésime tiles with champagne bubbles in the colour of each cru"> |

More pictures on each KPI page of [docs/kpi/](../../../kpi/README.md)
(section "Visuals").

## How it works

```mermaid
flowchart LR
  V["value of the panel"] --> B["band of the verdicts<br>effectStrength (Band.at for wind, stake)"]
  B --> S["sceneOf → Scene<br>(sky, flakes, stage, level)"]
  S --> C["SoloCanvas<br>draws, eases between panels"]
  C --> I["backdrop → pickInk<br>data-ink on texts"]
```

1. `effectStrength` turns the band into a level 0..1 (`cold` reversed;
   wind and stakes follow the value's position between the bounds,
   `Band.at`).
2. `sceneOf` (pure) builds the scene of each kind; `SoloCanvas` draws it on
   a canvas (seeded particles, the painted sky, the windsock simulated as a
   small physical chain, the stake, the dusk, the painted stages) and eases
   between panels.
3. 0.9 s after a change, `backdrop` measures the pixels under each text and
   `pickInk` sets `data-ink` / `data-halo` (contrast 4.5:1).
4. Off screen the scene pauses (`IntersectionObserver`); with reduced
   motion it is a still frame.

## Rules to keep

- Effects stay inside the tile; the page background stays plain
  (invariant 14).
- Levels come from the verdict bands, never from a new threshold in code.
- Text ink comes from the pixels, never a fixed colour per scene; painted
  stages keep the dark appearance in both modes.
- Effect modules never import `tileSoloScene.ts` (import cycle, CONTEXT.md
  §8); no canvas `filter` (Safari).

## History

| Date | Change |
|---|---|
| 2026-12-17 | First effects: snow, sun, cold, snow stake (PRs #20, #21) |
| 2026-12-19 | Bluebird sky, windsock as a physical chain |
| 2026-12-20 | Champagne bubbles of the Millésime |
| 2026-12-21 | The sunset "Embrasement" |
| 2026-12-22 | Thirteen painted scenes, text ink from the pixels |

## Limits and next

- Ranking tiles have no effect yet →
  [Tile effects on ranking tiles](../../future/ranking-tile-effects/ranking-tile-effects.md).

## Code map

| Part | File |
|---|---|
| Layer | `web/src/tiles/solo/TileSoloEffect.svelte` |
| Scenes | `web/src/tiles/solo/tileSoloScene.ts`, `tileSoloStake.ts`, `tileSoloBubbles.ts`, `tileSoloSunset.ts`, `tileSoloStage.ts`, `tileSoloStageKit.ts`, `tileSoloStageSnow.ts`, `tileSoloStageGlide.ts`, `tileSoloStageSky.ts`, `tileSoloStageMountain.ts` |
| Colours and ink | `web/src/tiles/solo/tileSoloColour.ts`, `tileSoloInk.ts`, `--solo-*` tokens |
| Levels | `web/src/lib/stationPage.ts` (`effectStrength`) |
| Docs | TILES.md §2 and §9, README.md "Station page" |
