# Feature `sunset-v2` — A better sunset

> ![Framing](../../badges/framing.svg) &nbsp; Added **2026-12-21** · Feasibility 🟢/🟡 · [All future features](../../future.md)

Look west along the sun's azimuth, tell the clouds that hide the sun from
those that set the sky on fire, a "sky on fire" reading, a sea of clouds as
a bonus, the real sunset time behind the ridges, and whether the top can be
reached at that time.

## At a glance

| | |
|---|---|
| State | framing: the need is clear, the approach is being chosen |
| Feasibility | 🟢 for the clouds, 🟡 for the real horizon (an elevation model) |
| Builds on | the KPI [`sunset_chance`](../../../kpi/current/sunset_chance/sunset_chance.md) |
| Detailed ideas | [Ideas for a v2](../../../kpi/current/sunset_chance/sunset_chance.md#ideas-for-a-v2) of the KPI page |
| Next step | pick the first step of the KPI page's list |

## Why

The sunset counts the clouds above the summit only, all alike, behind a
flat horizon: a high veil that turns red counts against it, a low deck in
the west that hides the sun does not.

## What it would do

- **Clouds by layer**: low clouds westward hide the sun; high veils catch
  the light ("sky on fire").
- **Look west**: sample the clouds along the sun's azimuth, tens of km out.
- **Real horizon**: the sunset time behind the ridges from an elevation
  model (🟡).
- **Sea of clouds** as a bonus; whether the last lift reaches the top in
  time.

## How it would work

The steps, their data and their order are written in the KPI page (one
place for them): [docs/kpi/sunset_chance](../../../kpi/current/sunset_chance/sunset_chance.md#ideas-for-a-v2).
A change of maths bumps the aggregator `version` (invariant 6); the
`verdicts` and the painted scene stay.

## Open questions

Listed in the KPI page.

## Next step

Pick the first step of the KPI page's list (clouds by layer, no new data).
