# Feature `rewind-each-season` — A Rewind each season

> ![Specification](../../badges/specification.svg) &nbsp; Added **2026-10-04** · Feasibility 🟢 · [All future features](../../future.md)

A season review for every closed season, from 2026/27, and the Rewind
filter shown again. The mechanism exists: [Rewind 25/26](../../current/rewind-25-26/rewind-25-26.md).

## At a glance

| | |
|---|---|
| State | specification: the recipe exists |
| Feasibility | 🟢: the Open-Meteo archive, about 3,400 weighted calls per Pyrenees Rewind |
| Builds on | [Rewind 25/26](../../current/rewind-25-26/rewind-25-26.md) (in test) |
| Depends on | the end of the season (2027-05-01) |
| Next step | after 2027-05-01 |

## Why

A season review is the only look back the site gives.

## How it would work

1. The recipe "Add a Rewind" (CONTEXT.md §7): a new entry in
   `config/rewinds.yaml`, its filter, the season KPIs.
2. `bluebird rewind --rewind 2026-27` once the season is over (it refuses
   before), the archive committed through a pull request.
3. Show the Rewind filter again (`enabled: true`).

## Open questions

- When the Rewind filter comes back.
- New season KPIs: high avalanche danger days
  ([Avalanche bulletin archive](../avalanche-archive/avalanche-archive.md)),
  days open ([Resort opening status](../resort-opening-status/resort-opening-status.md)).

## Next step

After 2027-05-01.
