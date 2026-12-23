# Feature `resort-opening-status` — Resort opening status

> ![Specification](../../badges/specification.svg) &nbsp; Added **2026-12-19** · Feasibility 🟡/🔴 · [All future features](../../future.md)

How many lifts and pistes are open **today**, per resort, and a
"Fermée" / "Ouverture partielle" mark on the other rankings. An observed
state, never a forecast. **The next feature** (decided 2026-12-21).

## At a glance

| | |
|---|---|
| State | specification: plan decided 2026-12-21 |
| Feasibility | 🟡/🔴: two free feeds without a key; an official source needs an agreement |
| New KPIs | `lifts_open`, `pistes_open` (live, today only, filter `access`) |
| Coverage | ~14 of 18 resorts with the free feeds together (measured before the 2026-12-23 additions; 28 resorts now) |
| Approval needed | yes: external services (AGENTS.md §4) |
| Next step | the one-week audit, once the owner approves |

## Why

A great forecast is worth nothing if the lifts are closed; it is the most
asked question after the weather.

## What the visitor would see

- Two tiles in the Accès category: "16/19 remontées", "38/45 pistes"
  (pistes also by colour), ranked by the share open, each with the time and
  source of its reading.
- On the other rankings, a "Fermée" or "Ouverture partielle" mark when
  confirmed.
- Later, a Rewind KPI "days open".

## How it would work

```mermaid
flowchart LR
  A["open-piste<br>(JSON, CC BY 4.0)"] --> B["bronze open_piste"]
  K["SkiRadar<br>(1 request per massif)"] --> C["bronze skiradar"]
  B & C --> S["silver resort_status<br>trust rules"]
  S --> G["gold lifts_open, pistes_open<br>today only"]
  G --> D["payload → tiles, Fermée marks"]
```

**Data checked on 2026-12-19:**

| Feed | Access | Coverage | Notes |
|---|---|---|---|
| open-piste (`open-piste.raed.dev/resorts`) | JSON, no key; daily Parquet history Dec–Apr | 13 of 18 (none for Cauterets, Piau-Engaly, Val Louron, Font-Romeu, Ascou-Pailhères missing) | CC BY 4.0, data from Lumiplan read at 05, 08, 14, 21 UTC |
| SkiRadar (`api.skiradar.fr/api/v1/geo-feed?niche=montagne&massif=pyrenees`) | one request for the massif, 30 req/min | 10 of 18, Font-Romeu included | attribution "skiradar.fr" |

Cauterets, Piau-Engaly, Val Louron and Ascou-Pailhères would need the N'PY site (scraper,
terms to check) or a paid feed (OnTheSnow partner API, Lumiplan contract).

**In the code:** bronze sources `open_piste` and `skiradar` (grouped
requests, `attribution`), silver dataset `resort_status` (station, reading
time, lifts and pistes open / total, by colour, source), the ids of each
feed per station in `config/stations/<massif>.yaml`, the freshest valid
reading wins; not `certified` (relayed by a third party).

<details>
<summary><strong>Plan for reliable figures</strong> (decided 2026-12-21)</summary>

1. **A one-week audit, nothing shown**: log both feeds and the official
   pages of the 28 stations several times a day; measure coverage,
   publication time and disagreement; only show the stations that pass
   (e.g. a reading of the day before 10:00 nine days in ten).
2. **Official source first**: ask Lumiplan for data access (most French
   resorts' bulletins, likely paid) and N'PY for its 7 resorts (Cauterets,
   Gourette, Grand Tourmalet, Luz Ardiden, Peyragudes, Piau-Engaly, La Pierre
   Saint-Martin); the free feeds only to cross-check or as a fallback;
   never read Lumiplan's undocumented endpoints without an agreement.
3. **Trust rules in silver**: same-day readings only, open ≤ total, totals
   close to the `domain_features` counts, contradictions dropped; two
   sources agreeing = confirmed, one = shown with its source, disagreeing =
   not shown; Grand Tourmalet at the ski-area level (the feeds publish one
   domain).
4. **Light refreshes** of this source only at about 09:30 and 11:00
   (resorts publish around 08:00–09:00).
5. **Every figure shows its reading time and source**, yesterday's greyed
   then dropped; "Fermée" marks only when confirmed; not `certified`
   without an official agreement.
6. **A line per source on the status page**, fixture tests failing on a
   format change, a daily history (later the Rewind "days open").

</details>

## Limits known

- Figures are uneven: Peyragudes 16/19 lifts but 2/45 pistes, Gourette
  "0/1 piste", the two feeds disagree on Saint-Lary.
- open-piste is a personal project republishing Lumiplan data: rights and
  lifetime unsure (its CC BY 4.0 covers its own work, not the resorts'
  data; no Lumiplan permission stated; no public Lumiplan API found,
  2026-12-21).

## Open questions

- Answers of Lumiplan and N'PY.
- How the 06:00 refresh, before the resorts publish, shows the day.

## Next step

The one-week audit, once the owner approves the sources.
