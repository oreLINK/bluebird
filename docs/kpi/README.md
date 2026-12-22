# KPI pages

One folder per KPI: its page follows the data from the source to the screen (configuration, request,
parsing, maths, display, tiles, home page, limits, code map) and its `screenshots/`. Keep a page true
with every change to its KPI ([AGENTS.md](../../AGENTS.md) §1). `pipeline/tests/test_kpi_docs.py`
checks that every KPI of `config/kpis.yaml` has its page and a row below.

| KPI | Name | Kind | Category |
|---|---|---|---|
| [`snowfall_chance`](snowfall_chance/snowfall_chance.md) | Snowfall | live | Snow |
| [`snow_depth_base`](snow_depth_base/snow_depth_base.md) | Snow at the base | live | Snow |
| [`snow_depth_summit`](snow_depth_summit/snow_depth_summit.md) | Snow at the top | live | Snow |
| [`offpiste_powder_chance`](offpiste_powder_chance/offpiste_powder_chance.md) | Off-piste powder | live | Snow quality |
| [`onpiste_powder_chance`](onpiste_powder_chance/onpiste_powder_chance.md) | On-piste powder | live | Snow quality |
| [`whiteout_chance`](whiteout_chance/whiteout_chance.md) | White day | live | Sky |
| [`bluebird_day_chance`](bluebird_day_chance/bluebird_day_chance.md) | Bluebird | live | Sky |
| [`powder_alert_chance`](powder_alert_chance/powder_alert_chance.md) | Snow alert | live | Snow |
| [`snowmaking_chance`](snowmaking_chance/snowmaking_chance.md) | Snow cannons | live | Snow |
| [`spring_snow_chance`](spring_snow_chance/spring_snow_chance.md) | Spring snow | live | Snow quality |
| [`hard_snow_chance`](hard_snow_chance/hard_snow_chance.md) | Hard snow | live | Snow quality |
| [`heavy_snow_chance`](heavy_snow_chance/heavy_snow_chance.md) | Heavy snow | live | Snow quality |
| [`easy_conditions_chance`](easy_conditions_chance/easy_conditions_chance.md) | Easy conditions | live | Snow quality |
| [`sunset_chance`](sunset_chance/sunset_chance.md) | Sunset | live | Sky |
| [`starry_night_chance`](starry_night_chance/starry_night_chance.md) | Starry night | live | Sky |
| [`sunny_slot_chance`](sunny_slot_chance/sunny_slot_chance.md) | Full sun | live | Sky |
| [`wind_chill_chance`](wind_chill_chance/wind_chill_chance.md) | Wind chill | live | Comfort |
| [`mild_day_chance`](mild_day_chance/mild_day_chance.md) | Mild day | live | Comfort |
| [`chains_chance`](chains_chance/chains_chance.md) | Chains needed | live | Getting there |
| [`lift_wind_chance`](lift_wind_chance/lift_wind_chance.md) | Lifts in the wind | live | Getting there |
| [`wind_slab_chance`](wind_slab_chance/wind_slab_chance.md) | Wind-blown snow | live | Safety |
| [`avalanche_risk`](avalanche_risk/avalanche_risk.md) | Avalanche danger | live | Safety |
| [`millesime`](millesime/millesime.md) | Vintage | live | pinned |
| [`season_total_snowfall`](season_total_snowfall/season_total_snowfall.md) | Season snowfall | season | Rewind 25/26 |
| [`season_longest_snowfall`](season_longest_snowfall/season_longest_snowfall.md) | Longest snowfall | season | Rewind 25/26 |
| [`season_domain_snowfall`](season_domain_snowfall/season_domain_snowfall.md) | Season snowfall on the slopes | season | Rewind 25/26 |
| [`season_offpiste_snowfall`](season_offpiste_snowfall/season_offpiste_snowfall.md) | Off-piste season snowfall | season | Rewind 25/26 |
| [`season_deep_snow_days`](season_deep_snow_days/season_deep_snow_days.md) | Ideal snow cover days | season | Rewind 25/26 |
| [`season_white_days`](season_white_days/season_white_days.md) | White days of the season | season | Rewind 25/26 |
