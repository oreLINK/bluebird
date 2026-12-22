# Feature `live-webcam-link` — Live webcam link

> ![Published](../../badges/published.svg) &nbsp; Added **2026-11-06** · PR #10 · [All current features](../../current.md)

On today's **Bluebird** tile, a red **LIVE** badge links the leading
resort's summit webcam on its provider's site (Skaping), so the visitor can
check the sky with their own eyes. Only while the day is in progress and the
chance is high enough. The webcam image itself is never shown.

## At a glance

| | |
|---|---|
| Where | the Bluebird ranking tile (`full`), top left corner under the time badge |
| Configuration | `webcams` of each station (`position`, `provider`, official `url`); tile rule `webcam: { positions, min_probability }` in `config/tiles.yaml` |
| Logic | `liveWebcam(tile, view, now, stationWebcams)` of `web/src/lib/webcams.ts` (pure, tested) |
| Component | `web/src/tiles/parts/BadgeLive.svelte` (a real `<a>`, new tab) |
| First resort | Cauterets (summit webcam) |
| Tests | `web/src/lib/webcams.test.ts` |

## How it works

1. The tile's `webcam` rule names the webcam positions it accepts and a
   minimum probability (60 % for the bluebird day).
2. `liveWebcam` returns a link only when the period shown is **in progress
   today**, the leading resort has a webcam at one of those positions, and
   its probability reaches the minimum.
3. `BadgeLive` draws the badge outside the tile's track (no link inside a
   panel button), with `--live-bg` / `--on-live`.

## Rules to keep

- Webcams are links, never images: never display, download or store a
  webcam image until the owner agrees (CONTEXT.md invariant 25).
- Never for tomorrow: a webcam shows the present.
- Live `full` / `banner` tiles only (`compact` refuses `webcam`).

## Run and test

```bash
cd web && npx vitest run src/lib/webcams.test.ts
```

## Limits and next

- The image as the tile's background needs the webcam owner's agreement →
  [Webcam background](../../future/webcam-background/webcam-background.md).

## Code map

| Part | File |
|---|---|
| Rule | `web/src/lib/webcams.ts` (`liveWebcam`) |
| Badge | `web/src/tiles/parts/BadgeLive.svelte` |
| Config | `config/stations/pyrenees.yaml` (`webcams`), `config/tiles.yaml` (`webcam`), `config.py` |
| Docs | TILES.md §5, README.md "Link a station webcam" |
