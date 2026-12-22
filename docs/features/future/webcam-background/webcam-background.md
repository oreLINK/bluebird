# Feature `webcam-background` — Webcam background

> ![Specification](../../badges/specification.svg) &nbsp; Added **2026-11-06** · Feasibility 🔴 · [All future features](../../future.md)

`visual: webcam`: the live image of the leading resort's webcam as the
picture of a `full` or `banner` tile, today only and for the indicators its
position suits (first: the bluebird day with a summit webcam), instead of
today's [LIVE link](../../current/live-webcam-link/live-webcam-link.md).

## At a glance

| | |
|---|---|
| State | specification, **blocked** until a webcam owner agrees |
| Feasibility | 🔴: images all rights reserved |
| Builds on | [Live webcam link](../../current/live-webcam-link/live-webcam-link.md), the tile axis `visual` |
| Next step | ask Skaping or a resort |

## Why

A live picture of the sky says more than a percentage, today. It could also
calibrate white days (image brightness and contrast).

## How it would work

1. Skaping serves a still JPG every 30 minutes at a predictable URL:
   `skaping.s3.gra.io.cloud.ovh.net/<resort>/<cam>/<view>/YYYY/MM/DD/{large,small,thumb}/HH-MM.jpg`
   (a 360° panorama ~4:1: one crop per webcam).
2. The tile picks the image of the current half hour; missing (403) or at
   night, it falls back to the photo.
3. `visual: webcam` joins the tile axis (`config.py`, TILES.md).

## Rules and constraints

- Webcams are links, never images, until the owner agrees (invariant 25).
- A privacy notice: visitors would load an OVH image.

## Open questions

- Crop per webcam; which KPIs suit which webcam position.

## Next step

Ask Skaping or a resort for a written agreement.
