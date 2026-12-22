# Feature `alerts-v2` — Alerts v2

> ![Framing](../../badges/framing.svg) &nbsp; Added **2026-12-22** · Feasibility 🟡 · [All future features](../../future.md)

Add the Météo-France weather vigilance (wind, snow and ice, storms), rain on
snow, UV and the Spanish avalanche bulletin (AEMET) to the
[alerts](../../current/alerts/alerts.md).

## At a glance

| | |
|---|---|
| State | framing: the need is clear, the approach is being chosen |
| Feasibility | 🟡: new sources, some with a key |
| Builds on | [Alerts](../../current/alerts/alerts.md) (five families, `alerts` of `layout.yaml`) |
| Approval needed | yes: the vigilance API and AEMET keys (AGENTS.md §4) |
| Next step | list the vigilance API endpoints and quotas |

## Why

Alerts v1 come from our own KPIs only. An official red vigilance or rain on
the snow is what a skier must not miss.

## What it would do

| New family or source | Shown as | Data |
|---|---|---|
| Weather vigilance (wind, snow and ice, storms) | its official colour, a warning or a danger | Météo-France vigilance API (key) |
| Rain on snow | a warning when rain falls on the slopes | the ensemble (rain at mid and summit) |
| UV | a warning on a high index | a UV forecast (not fetched today) |
| Avalanche in Spain | the same scale as the BRA | AEMET OpenData (free key) |

## How it would work

1. Each new source follows the recipe "Add a source" (CONTEXT.md §7): a
   grouped request, `attribution`, the key in a GitHub secret passed to its
   bronze job only.
2. Families and thresholds stay in `alerts` of `config/layout.yaml`;
   `lib/alerts.ts` keeps its rules (warning, danger, low reliability lowers
   a danger).
3. Rain on snow and UV become live KPIs first (a tile, then an alert
   family), so the alert keeps reading a KPI as today.

## Open questions

- Which vigilance colours map to warning and danger (yellow = nothing?).
- AEMET only once there are Spanish resorts ([Alps and cross-border
  resorts](../alps-and-cross-border/alps-and-cross-border.md)).

## Next step

List the vigilance API endpoints and quotas, then ask the owner.
