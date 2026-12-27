from __future__ import annotations

from datetime import time
from pathlib import Path

import pytest
from _factories import TWO_STATIONS, tiny_config_dir
from pydantic import ValidationError

from bluebird_pipeline.checks import plugin_errors
from bluebird_pipeline.config import Config, ConfigError, Elevation, PageLink, load_config


def test_repository_config_is_valid(repo_config: Config) -> None:
    assert repo_config.reference_errors() == []
    assert plugin_errors(repo_config) == []
    assert len(repo_config.station_refs()) >= 15


def test_places_run_from_the_continent_to_the_ski_area(repo_config: Config) -> None:
    pyrenees = next(m for m in repo_config.massifs if m.id == "pyrenees")
    assert pyrenees.continent in {c.id for c in repo_config.continents}
    stations = repo_config.stations["pyrenees"]
    assert [a.id for a in stations.ski_areas] == ["grand-tourmalet"]
    tourmalet = [s.id for s in stations.stations if s.ski_area == "grand-tourmalet"]
    assert tourmalet == ["la-mongie", "bareges"]


def test_station_defaults_are_resolved(two_station_config: Config) -> None:
    alpha, beta = two_station_config.station_refs()
    assert (alpha.grooming_end, alpha.lifts_open) == (time(2, 0), time(9, 0))
    assert beta.grooming_end == time(22, 0)  # station override


def test_mid_elevation_defaults_to_rounded_average() -> None:
    assert Elevation(base=1420, summit=2600).at("mid") == 2010
    assert Elevation(base=1420, summit=2600, mid=1900).at("mid") == 1900


@pytest.mark.parametrize(
    ("bad_yaml", "message"),
    [
        (TWO_STATIONS.replace("name: Alpha", "name: Alpha\n    altitude: 3"), "Extra inputs"),
        (TWO_STATIONS.replace("summit: 2500", "summit: 1000"), "summit must be higher"),
        (TWO_STATIONS.replace('lifts_open: "09:00"', 'lifts_open: "9h"'), "String should match"),
        (TWO_STATIONS.replace("id: beta", "id: alpha"), "duplicate station id"),
        (TWO_STATIONS.replace("name: Beta", "name: Beta\n    zone: x"), "Extra inputs"),
        (
            TWO_STATIONS.replace("name: Alpha", "name: Alpha\n    country: fr"),
            "String should match",
        ),
        (TWO_STATIONS.replace("id: beta", "id: alpha-beta"), "both a ski area and a station"),
        (
            TWO_STATIONS.replace("    ski_area: alpha-beta\n    name: Beta", "    name: Beta"),
            "'alpha-beta' needs at least two enabled stations",
        ),
        (
            TWO_STATIONS.replace(
                "ski_area: alpha-beta\n    name: Beta", "ski_area: nope\n    name: Beta"
            ),
            "unknown ski area 'nope'",
        ),
        (
            TWO_STATIONS.replace(
                "  - id: alpha-beta\n    name: Alpha-Beta\n",
                "  - id: alpha-beta\n    name: Alpha-Beta\n  - id: alpha-beta\n    name: Again\n",
            ),
            "duplicate massif 'pyrenees' ski area id",
        ),
    ],
)
def test_invalid_stations_are_rejected(tmp_path: Path, bad_yaml: str, message: str) -> None:
    with pytest.raises(ConfigError, match=message):
        load_config(tiny_config_dir(tmp_path, bad_yaml))


def test_layout_must_reference_existing_tiles(tmp_path: Path) -> None:
    config_dir = tiny_config_dir(tmp_path)
    (config_dir / "layout.yaml").write_text("default: [snowfall_today, nope]\n", encoding="utf-8")
    with pytest.raises(ConfigError, match="unknown tile 'nope'"):
        load_config(config_dir)


def test_massif_without_station_file_is_rejected(tmp_path: Path) -> None:
    config_dir = tiny_config_dir(tmp_path)
    (config_dir / "stations" / "pyrenees.yaml").rename(config_dir / "stations" / "alps.yaml")
    with pytest.raises(ConfigError, match=r"has no config/stations/pyrenees\.yaml"):
        load_config(config_dir)


def test_unknown_aggregator_and_bad_params_are_reported(tmp_path: Path) -> None:
    config_dir = tiny_config_dir(tmp_path)
    kpis = (config_dir / "kpis.yaml").read_text(encoding="utf-8")
    kpis = kpis.replace("aggregator: onpiste_powder_chance", "aggregator: does_not_exist")
    kpis = kpis.replace("threshold_cm: 1.0", "threshold_cm: -1")
    (config_dir / "kpis.yaml").write_text(kpis, encoding="utf-8")
    errors = plugin_errors(load_config(config_dir))
    assert any("unknown aggregator 'does_not_exist'" in e for e in errors)
    assert any("snowfall_chance' params" in e for e in errors)


def test_committed_reference_files_cover_every_station(repo_config: Config) -> None:
    from bluebird_pipeline.reference import load_reference, missing_references

    assert missing_references(repo_config) == [], "run `uv run bluebird reference`"
    domains = load_reference(repo_config, "domain_features")
    assert domains is not None
    stations = {ref.id for ref in repo_config.station_refs()}
    assert set(domains["station_id"]) == stations, "a station has no piste or lift"


def test_duplicate_yaml_keys_are_rejected(tmp_path: Path) -> None:
    config_dir = tiny_config_dir(tmp_path)
    kpis = (config_dir / "kpis.yaml").read_text(encoding="utf-8")
    line = "    aggregator: snowfall_chance\n"
    (config_dir / "kpis.yaml").write_text(kpis.replace(line, line + line, 1), encoding="utf-8")
    with pytest.raises(ConfigError, match="duplicate key 'aggregator'"):
        load_config(config_dir)


def test_kpi_filters_must_exist_and_every_filter_must_match_a_kpi(tmp_path: Path) -> None:
    config_dir = tiny_config_dir(tmp_path)
    kpis = (config_dir / "kpis.yaml").read_text(encoding="utf-8")
    (config_dir / "kpis.yaml").write_text(kpis.replace("filters: [snow]", "filters: [snw]"))
    with pytest.raises(ConfigError) as error:
        load_config(config_dir)
    assert "KPI 'snowfall_chance' references unknown filter 'snw'" in str(error.value)
    assert "filter 'snow' matches no enabled KPI" in str(error.value)


@pytest.mark.parametrize(
    ("file", "old", "new", "message"),
    [
        (
            "layout.yaml",
            "{ tile: whiteout, period: day }",
            "{ tile: nope, period: day }",
            "layout 'home.fallback' references unknown tile 'nope'",
        ),
        (
            "layout.yaml",
            "{ tile: onpiste_powder, period: day }",
            "{ tile: onpiste_powder, period: evening }",
            "tile 'onpiste_powder' is not shown for period 'evening'",
        ),
        (
            "layout.yaml",
            "{ tile: whiteout, period: day }",
            "{ tile: rewind_2025_26_white_days, period: day }",
            "Rewind tile 'rewind_2025_26_white_days' cannot be on the home page",
        ),
        (
            "layout.yaml",
            "{ tile: whiteout, period: day }",
            "{ tile: onpiste_powder, period: day }",
            "duplicate layout 'home.fallback' entry id 'onpiste_powder@day'",
        ),
        (
            "filters.yaml",
            "levels: [subcategory]\n",
            "levels: [subcategory, subcategory]\n",
            "only appear once",
        ),
        (
            "filters.yaml",
            "levels: [subcategory]\n",
            "levels: [subcategory, day]\n",
            "Input should be",
        ),
        (
            "filters.yaml",
            "kpis: [easy_conditions_chance]",
            "kpis: [easy_conditions_chance, heavy_snow_chance]",
            "KPI 'heavy_snow_chance' is in several sub-categories",
        ),
        (
            "filters.yaml",
            "kpis: [spring_snow_chance, hard_snow_chance, heavy_snow_chance]",
            "kpis: [spring_snow_chance, hard_snow_chance]",
            "KPI 'heavy_snow_chance' is in no sub-category",
        ),
        (
            "filters.yaml",
            "kpis: [wind_chill_chance]",
            "kpis: [wind_chill_chance, chains_chance]",
            "sub-category KPI 'chains_chance' is not tagged with it",
        ),
        (
            "filters.yaml",
            "levels: [subcategory]\n",
            "levels: []\n",
            "`subcategory` level and `subcategories`",
        ),
        (
            "periods.yaml",
            "    name: { fr: Nuit, en: Night, es: De madrugada }\n",
            "",
            "'night' needs a `name`",
        ),
        (
            "periods.yaml",
            "  - { fr: Demain, en: Tomorrow, es: Mañana }\n",
            "",
            "`days` needs 2 names",
        ),
    ],
)
def test_invalid_filter_levels_and_home_tiles_are_rejected(
    tmp_path: Path, file: str, old: str, new: str, message: str
) -> None:
    config_dir = tiny_config_dir(tmp_path)
    text = (config_dir / file).read_text(encoding="utf-8")
    assert old in text
    (config_dir / file).write_text(text.replace(old, new, 1), encoding="utf-8")
    with pytest.raises(ConfigError, match=message):
        load_config(config_dir)


def test_filters_have_at_most_four_levels(repo_config: Config) -> None:
    from bluebird_pipeline.config import MAX_FILTER_LEVELS, Filter

    with pytest.raises(ValueError, match="at most 2"):
        Filter.model_validate(
            {
                "id": "x",
                "name": {"fr": "x", "en": "x", "es": "x"},
                "levels": ["subcategory", "mood_group", "mood"],
            }
        )
    assert all(1 + len(f.levels) <= MAX_FILTER_LEVELS for f in repo_config.filters)


def test_millesime_bluebird_and_avalanche_lead_the_home_page(repo_config: Config) -> None:
    home = repo_config.layout.home
    pinned = [(p.tile, p.period) for p in home.pinned]
    assert pinned == [("millesime", "day"), ("bluebird_day", "day"), ("avalanche_risk", "day")]
    assert home.mode == "layout"
    assert home.limit == 50


def test_the_layout_groups_live_tiles_by_category(repo_config: Config) -> None:
    """After the three pinned tiles, the live tiles follow the categories in their order."""
    tiles = {t.id: t for t in repo_config.tiles}
    order = ["snow", "snow-quality", "sky", "comfort", "access", "safety"]
    live = [
        repo_config.kpi(tiles[t].kpis[0])
        for t in repo_config.layout.default[3:]
        if repo_config.kpi(tiles[t].kpis[0]).kind == "live"
    ]
    ranks = [order.index(k.filters[0]) for k in live]
    assert ranks == sorted(ranks)
    assert repo_config.layout.default[:3] == ["millesime", "bluebird_day", "avalanche_risk"]


def test_every_live_kpi_competes_for_the_home_page(repo_config: Config) -> None:
    for kpi in repo_config.enabled_kpis(kind="live"):
        assert kpi.visibility is not None, kpi.id
        assert 0 < kpi.visibility.priority <= 1
    assert all(k.visibility is None for k in repo_config.enabled_kpis(kind="season"))


@pytest.mark.parametrize(
    ("file", "old", "new", "message"),
    [
        (
            "kpis.yaml",
            "    visibility: { priority: 0.75, floor: 0.4, strong: 0.8 }\n",
            "",
            "live KPI 'whiteout_chance' needs `visibility`",
        ),
        (
            "kpis.yaml",
            "visibility: { priority: 0.75, floor: 0.4, strong: 0.8 }",
            "visibility: { priority: 0.75, floor: 40, strong: 80 }",
            "probability thresholds are between 0 and 1",
        ),
        (
            "kpis.yaml",
            "visibility: { priority: 0.75, floor: 0.4, strong: 0.8 }",
            "visibility: { priority: 0.75, measure: value, floor: 0.4, strong: 0.8 }",
            "measure `value` needs a `value` or `scale` display",
        ),
        (
            "kpis.yaml",
            "visibility: { priority: 0.75, floor: 0.4, strong: 0.8 }",
            "visibility: { priority: 0.75, floor: 0.4, strong: 0.4 }",
            "`floor` and `strong` must differ",
        ),
        (
            "kpis.yaml",
            "slots: { floor: 2, strong: 15 }",
            "slots: { floor: 15, strong: 2 }",
            "`slots` thresholds go the other way",
        ),
        (
            "layout.yaml",
            '        - { from: "20:00", factor: 1.0 }\n',
            '        - { from: "16:00", factor: 1.0 }\n',
            "steps must follow the ski day clock",
        ),
        (
            "layout.yaml",
            '      from: "12:00"\n',
            '      from: "18:00"\n',
            "`from` must come before the first tomorrow step",
        ),
        (
            "layout.yaml",
            "      filters: [access]\n",
            "      filters: [acces]\n",
            "unknown filter 'acces'",
        ),
        (
            "layout.yaml",
            "      overnight:\n",
            "      morning:\n",
            "'morning' is not day-grain",
        ),
        (
            "layout.yaml",
            "  relevance:\n",
            "  relevanc:\n",
            "relevanc",
        ),
    ],
)
def test_invalid_visibility_settings_are_rejected(
    tmp_path: Path, file: str, old: str, new: str, message: str
) -> None:
    config_dir = tiny_config_dir(tmp_path)
    text = (config_dir / file).read_text(encoding="utf-8")
    assert old in text
    (config_dir / file).write_text(text.replace(old, new, 1), encoding="utf-8")
    with pytest.raises(ConfigError, match=message):
        load_config(config_dir)


def test_method_placeholders_must_be_kpi_params(tmp_path: Path) -> None:
    config_dir = tiny_config_dir(tmp_path)
    kpis = (config_dir / "kpis.yaml").read_text(encoding="utf-8")
    kpis = kpis.replace("{threshold_cm} cm.", "{threshold} cm.", 1)
    (config_dir / "kpis.yaml").write_text(kpis, encoding="utf-8")
    with pytest.raises(ConfigError, match=r"method \(fr\) uses '\{threshold\}'"):
        load_config(config_dir)


def test_stations_show_their_full_name(repo_config: Config) -> None:
    refs = {ref.id: ref.station for ref in repo_config.station_refs()}
    assert refs["piau-engaly"].name == "Piau-Engaly"
    assert all(s.short_name is None for s in refs.values())


def _edit(config_dir: Path, name: str, old: str, new: str) -> None:
    path = config_dir / name
    text = path.read_text(encoding="utf-8")
    assert old in text, old
    path.write_text(text.replace(old, new, 1), encoding="utf-8")


def test_repository_periods_cover_the_ski_day(repo_config: Config) -> None:
    periods = repo_config.periods
    assert periods.errors() == []
    assert periods.span(repo_config.period("night")) == (1080, 1440)  # 00:00-06:00
    assert periods.span(repo_config.period("evening")) == (720, 1080)  # 18:00-00:00


def test_menu_pages_must_exist(tmp_path: Path) -> None:
    config_dir = tiny_config_dir(tmp_path)
    pages = (config_dir / "pages.yaml").read_text(encoding="utf-8")
    assert "pages: [about, status, legal, privacy]" in pages
    pages = pages.replace("pages: [about, status, legal, privacy]", "pages: [about, nope]")
    (config_dir / "pages.yaml").write_text(pages, encoding="utf-8")
    with pytest.raises(ConfigError, match="menu references unknown page 'nope'"):
        load_config(config_dir)


@pytest.mark.parametrize(
    ("old", "new", "message"),
    [
        ('start: "12:00"\n    end: "14:00"', 'start: "12:00"\n    end: "13:00"', "leaves a gap"),
        ('start: "14:00"\n    end: "18:00"', 'start: "13:00"\n    end: "18:00"', "overlaps"),
        (
            "      - { fr: demain soir, en: tomorrow evening, es: mañana por la tarde }\n",
            "",
            "needs 2 labels",
        ),
    ],
)
def test_time_slots_must_tile_the_day(tmp_path: Path, old: str, new: str, message: str) -> None:
    config_dir = tiny_config_dir(tmp_path)
    _edit(config_dir, "periods.yaml", old, new)
    with pytest.raises(ConfigError, match=message):
        load_config(config_dir)


@pytest.mark.parametrize(
    ("old", "new", "message"),
    [
        ("        block: data_sources\n", "", "needs paragraphs, links or a block"),
        ("  repository: https://", "  repository: http://", "String should match"),
        ("  - id: legal\n", "  - id: about\n", "duplicate page id 'about'"),
        ("  - id: legal\n", "  - id: stations\n", "page id 'stations' is a path the site keeps"),
    ],
)
def test_invalid_pages_are_rejected(tmp_path: Path, old: str, new: str, message: str) -> None:
    config_dir = tiny_config_dir(tmp_path)
    pages = (config_dir / "pages.yaml").read_text(encoding="utf-8")
    assert old in pages
    (config_dir / "pages.yaml").write_text(pages.replace(old, new, 1), encoding="utf-8")
    with pytest.raises(ConfigError, match=message):
        load_config(config_dir)


def test_certified_issue_date_must_be_a_driver(tmp_path: Path) -> None:
    config_dir = tiny_config_dir(tmp_path)
    _edit(config_dir, "kpis.yaml", "issued_driver: issued_at", "issued_driver: published")
    with pytest.raises(ConfigError, match="issued_driver` 'published' is not one of its drivers"):
        load_config(config_dir)


def test_the_avalanche_bulletin_date_is_shown(repo_config: Config) -> None:
    kpi = next(k for k in repo_config.kpis if k.id == "avalanche_risk")
    assert kpi.certified_source is not None
    assert kpi.certified_source.issued_driver == "issued_at"


def test_kpi_and_tile_periods_must_exist(tmp_path: Path) -> None:
    config_dir = tiny_config_dir(tmp_path)
    _edit(
        config_dir, "kpis.yaml", "periods: [day, morning, midday, afternoon]", "periods: [brunch]"
    )
    with pytest.raises(ConfigError, match="unknown period 'brunch'"):
        load_config(config_dir)


def test_tile_titles_cannot_use_the_period_placeholder(tmp_path: Path) -> None:
    config_dir = tiny_config_dir(tmp_path)
    _edit(config_dir, "tiles.yaml", "en: Snowfall,", 'en: "Snowfall {period}",')
    with pytest.raises(ConfigError, match=r"title \(en\) cannot use '\{period\}'"):
        load_config(config_dir)


def test_periods_need_a_day_badge_per_day(tmp_path: Path) -> None:
    config_dir = tiny_config_dir(tmp_path)
    _edit(
        config_dir,
        "periods.yaml",
        "  - { tone: tomorrow, label: { fr: Dem., en: Tmrw, es: Mañana } }\n",
        "",
    )
    with pytest.raises(ConfigError, match="every day with time slots needs its name"):
        load_config(config_dir)


def test_repository_horizon_has_slots_on_two_days_only(repo_config: Config) -> None:
    periods = repo_config.periods
    assert (periods.horizon_days, periods.slot_days) == (7, 2)
    day = next(p for p in periods.periods if p.id == "day")
    slot = next(p for p in periods.periods if not p.native_window)
    assert periods.has_period(day, 6)
    assert periods.has_period(slot, 1)
    assert not periods.has_period(slot, 2)
    assert [periods.reliability_cap(d) for d in range(7)] == [
        None,
        None,
        "medium",
        "medium",
        "low",
        "low",
        "low",
    ]


@pytest.mark.parametrize(
    ("old", "new", "message"),
    [
        ("slot_days: 2\n", "slot_days: 8\n", "`slot_days` \\(8\\) is longer than the horizon"),
        ("badge_later: { weekday: later, weekend: weekend }\n", "", "`badge_later` is needed"),
        (
            '    later_label: { fr: "{day}", en: "on {day}", es: "el {day}" }\n',
            "",
            "period 'day' needs a `later_label`",
        ),
        (
            '    later_label: { fr: "{day}", en: "on {day}", es: "el {day}" }\n',
            '    later_label: { fr: "{day} {day}", en: "on {day}", es: "el {day}" }\n',
            "later_label.fr needs '\\{day\\}' once",
        ),
        (
            "  - { from_day: 4, max: low }\n",
            "  - { from_day: 4, max: high }\n",
            "cannot raise the reliability",
        ),
        (
            "  - { from_day: 4, max: low }\n",
            "  - { from_day: 1, max: low }\n",
            "must be sorted by `from_day`",
        ),
    ],
)
def test_later_days_need_their_labels_badge_and_sorted_caps(
    tmp_path: Path, old: str, new: str, message: str
) -> None:
    config_dir = tiny_config_dir(tmp_path)
    _edit(config_dir, "periods.yaml", old, new)
    with pytest.raises(ConfigError, match=message):
        load_config(config_dir)


def test_a_period_badge_needs_a_tone(tmp_path: Path) -> None:
    config_dir = tiny_config_dir(tmp_path)
    _edit(config_dir, "periods.yaml", "    tone: midday\n", "")
    with pytest.raises(ConfigError, match="period 'midday' needs a `tone`"):
        load_config(config_dir)


def test_repository_periods_have_short_time_badges(repo_config: Config) -> None:
    periods = repo_config.periods
    assert [d.tone for d in periods.badge_days] == ["today", "tomorrow"]
    assert periods.badge_tonight is not None
    assert repo_config.period("day").badge is None  # whole day: the day alone
    assert repo_config.period("sunset").tone == "evening"
    assert repo_config.period("overnight").tone == "night"
    for period in periods.periods:
        if period.badge is not None:
            assert len(period.badge.fr) <= 6, period.id


def test_tile_periods_default_to_those_of_its_kpis(repo_config: Config) -> None:
    tiles = {t.id: t for t in repo_config.tiles}
    assert repo_config.tile_periods(tiles["onpiste_powder"]) == [
        "day",
        "morning",
        "midday",
        "afternoon",
    ]
    assert repo_config.tile_periods(tiles["snowfall_today"])[0] == "day"


@pytest.mark.parametrize(
    ("file", "old", "new", "message"),
    [
        (
            "rewinds.yaml",
            "      - season_total_snowfall\n",
            "      - snowfall_chance\n",
            "KPI 'snowfall_chance' is not a season KPI",
        ),
        (
            "filters.yaml",
            "    theme: rewind\n",
            "    theme: rewind\n    levels: [subcategory]\n",
            "filter 'rewind-2025-26' cannot have levels",
        ),
        ("rewinds.yaml", "    end: 2026-05-01", "    end: 2025-11-01", "end must be after start"),
        ("kpis.yaml", "    value: { unit: h, decimals: 0 }\n", "", "needs `value`"),
    ],
)
def test_invalid_rewinds_are_rejected(
    tmp_path: Path, file: str, old: str, new: str, message: str
) -> None:
    config_dir = tiny_config_dir(tmp_path)
    text = (config_dir / file).read_text(encoding="utf-8")
    assert old in text
    (config_dir / file).write_text(text.replace(old, new, 1), encoding="utf-8")
    with pytest.raises(ConfigError, match=message):
        load_config(config_dir)


def test_season_kpis_need_a_season_aggregator(tmp_path: Path) -> None:
    config_dir = tiny_config_dir(tmp_path)
    kpis = (config_dir / "kpis.yaml").read_text(encoding="utf-8")
    kpis = kpis.replace("aggregator: season_total_snowfall", "aggregator: snowfall_chance", 1)
    (config_dir / "kpis.yaml").write_text(kpis, encoding="utf-8")
    errors = plugin_errors(load_config(config_dir))
    assert any("has kind season but aggregator 'snowfall_chance'" in e for e in errors)


def test_kpi_descriptions_have_no_placeholders(tmp_path: Path) -> None:
    config_dir = tiny_config_dir(tmp_path)
    kpis = (config_dir / "kpis.yaml").read_text(encoding="utf-8")
    kpis = kpis.replace(
        "le manteau neigeux dépasse 70 cm", "le manteau neigeux dépasse {threshold_cm} cm", 1
    )
    (config_dir / "kpis.yaml").write_text(kpis, encoding="utf-8")
    with pytest.raises(ConfigError, match=r"description \(fr\) has a placeholder"):
        load_config(config_dir)


@pytest.mark.parametrize(
    "url",
    ["https://example.org/a", "mailto:someone@example.org"],
)
def test_page_links_take_https_or_one_mail_address(url: str) -> None:
    link = PageLink.model_validate({"label": {"fr": "a", "en": "a", "es": "a"}, "url": url})
    assert link.url == url


@pytest.mark.parametrize(
    "url",
    [
        "http://example.org/",
        "mailto:nobody",
        "mailto:a@example.org?subject=hi",
        "mailto:a@example.org,b@example.org",
        "javascript:alert(1)",
    ],
)
def test_page_links_refuse_other_schemes(url: str) -> None:
    with pytest.raises(ValidationError):
        PageLink.model_validate({"label": {"fr": "a", "en": "a", "es": "a"}, "url": url})


def test_legal_notice_is_anonymous_with_a_contact(repo_config: Config) -> None:
    """Article 1-1, II LCEN: a non-professional publisher may stay anonymous
    if the host is named with its address; the page still gives a contact."""
    legal = next(p for p in repo_config.pages.pages if p.id == "legal")
    sections = {s.id: s for s in legal.sections}
    host = " ".join(p.fr for p in sections["host"].paragraphs or [])
    assert "GitHub, Inc." in host and "San Francisco" in host
    publisher = sections["publisher"]
    assert any(link.url.startswith("mailto:") for link in publisher.links or [])
    text = " ".join(p.fr + p.en + p.es for p in publisher.paragraphs or [])
    assert "1-1, II" in text


def test_licence_is_all_rights_reserved_and_linked(repo_config: Config) -> None:
    """The repository is all rights reserved by oreLINK (no civil name, like the
    legal notice); third-party parts keep their licences; the legal notice says
    so and links the LICENSE file."""
    text = (Path(__file__).resolve().parents[2] / "LICENSE").read_text(encoding="utf-8")
    assert "Copyright (c) 2026 oreLINK. All rights reserved." in text
    for kept in ("SIL Open Font License", "ISC", "ODbL", "CC BY 4.0", "Licence Ouverte"):
        assert kept in text
    legal = next(p for p in repo_config.pages.pages if p.id == "legal")
    prop = next(s for s in legal.sections if s.id == "property")
    assert any(link.url.endswith("/LICENSE") for link in prop.links)
    assert all("oreLINK" in p.fr and "oreLINK" in p.es for p in prop.paragraphs[:1])


def test_privacy_page_names_the_controller_and_the_right_to_object(
    repo_config: Config,
) -> None:
    """GDPR art. 13: the controller and its contact, where the counter keeps
    its data, the legal basis, the transfers of the host, and the toggle that
    refuses the audience measurement (block audience_choice)."""
    privacy = next(p for p in repo_config.pages.pages if p.id == "privacy")
    sections = {s.id: s for s in privacy.sections}
    assert any(link.url.startswith("mailto:") for link in sections["controller"].links)
    audience = sections["audience"]
    assert audience.block == "audience_choice"
    text = " ".join(p.fr for p in audience.paragraphs)
    assert "Hetzner" in text and "6.1.f" in text
    hosting = " ".join(p.fr + p.en + p.es for p in sections["hosting"].paragraphs)
    assert "Data Privacy Framework" in hosting


def test_service_status_page_is_listed_in_the_menu(repo_config: Config) -> None:
    pages = {p.id: p for p in repo_config.pages.pages}
    assert "status" in repo_config.pages.menu.pages
    blocks = [s.block for s in pages["status"].sections if s.block]
    assert blocks == [
        "service_summary",
        "service_sources",
        "service_transforms",
        "service_kpis",
        "service_tiles",
    ]


def test_docs_are_listed_and_explain_their_marks(repo_config: Config) -> None:
    docs = {d.id: d for d in repo_config.pages.docs}
    assert repo_config.pages.menu.docs == ["first-steps", "guide", "install"]
    assert [d.id for d in repo_config.pages.docs if d.first_visit] == ["first-steps"]
    # The install doc: every browser of iPhone and Android, numbered steps, the home screen last.
    install = docs["install"]
    assert install.numbered
    assert {p.id: [b.id for b in p.browsers] for p in install.platforms} == {
        "ios": ["safari", "chrome", "firefox", "edge"],
        "android": ["chrome", "samsung", "firefox", "edge"],
    }
    for _, pages in install.page_runs():
        assert pages[-1].screen is not None and pages[-1].screen.kind == "home"
        assert all(p.screen and p.screen.kind != "home" for p in pages[:-1])
    # One step per mark drawn by web/src/docs/DocVisual.svelte.
    marks = {"tile_front": 8, "tile_signs": 6, "privacy": 4}
    for doc in docs.values():
        for page in [p for _, ps in doc.page_runs() for p in ps]:
            if page.visual in marks:
                assert len(page.steps) == marks[page.visual], (doc.id, page.id)


@pytest.mark.parametrize(
    ("old", "new", "message"),
    [
        ("    first_visit: true\n", "    first_visit: true\n    first_visit: true\n", "duplicate"),
        (
            "  docs: [first-steps, guide, install]",
            "  docs: [first-steps, nope]",
            "unknown doc 'nope'",
        ),
        ("            target: more\n", "            target: share\n", "a `target` among them"),
        (
            "          visual: install\n",
            "          visual: logo\n",
            "goes with the `install` visual",
        ),
        (
            "            - icon: copy\n",
            "            - icon: copy\n              target: true\n",
            "one `target`",
        ),
        (
            "      - id: chrome\n        name: Chrome\n",
            "      - id: safari\n        name: Chrome\n",
            "duplicate browsers",
        ),
        (
            "        tiles: [station_millesime]\n",
            "        tiles: [millesime]\n",
            "needs station tiles",
        ),
        (
            "        visual: favorites\n",
            "        visual: favorites\n        tiles: [millesime]\n",
            "takes no tiles",
        ),
        ("  - id: guide\n", "  - id: about\n", "also a page id"),
    ],
)
def test_doc_errors(tmp_path: Path, old: str, new: str, message: str) -> None:
    config_dir = tiny_config_dir(tmp_path)
    pages = (config_dir / "pages.yaml").read_text(encoding="utf-8")
    assert old in pages
    (config_dir / "pages.yaml").write_text(pages.replace(old, new, 1), encoding="utf-8")
    with pytest.raises(ConfigError, match=message):
        load_config(config_dir)


@pytest.mark.parametrize(
    ("old", "new", "message"),
    [
        (
            "range: [snow_cm_p10, snow_cm_p90], tolerance: 3 }",
            "range: [snow_cm_p10, snow_cm_p90] }",
            "needs `driver`, `range` and `tolerance`",
        ),
        (
            "driver: snow_cm_p50, range: [snow_cm_p10, snow_cm_p90], tolerance: 3",
            "driver: snow_cm_p75, range: [snow_cm_p10, snow_cm_p90], tolerance: 3",
            "display driver 'snow_cm_p75' is not in `drivers`",
        ),
        (
            '        - { min: 0, label: { fr: Non, en: "No", es: "No" } }\n',
            '        - { min: 0.1, label: { fr: Non, en: "No", es: "No" } }\n',
            "the last at 0",
        ),
        (
            "        - { max: -48, label:"
            " { fr: risque grave, en: severe risk, es: riesgo severo } }\n",
            "        - { max: -60, label:"
            " { fr: risque grave, en: severe risk, es: riesgo severo } }\n",
            "increasing `max`",
        ),
        (
            "        - { max: -48, label:",
            "        - { max: -48, tone: copper, label:",
            "Input should be 'gold'",
        ),
    ],
)
def test_invalid_kpi_displays_are_rejected(
    tmp_path: Path, old: str, new: str, message: str
) -> None:
    config_dir = tiny_config_dir(tmp_path)
    text = (config_dir / "kpis.yaml").read_text(encoding="utf-8")
    assert old in text
    (config_dir / "kpis.yaml").write_text(text.replace(old, new, 1), encoding="utf-8")
    with pytest.raises(ConfigError, match=message):
        load_config(config_dir)


def test_millesime_bands_carry_their_medal(repo_config: Config) -> None:
    display = repo_config.kpi("millesime").display
    assert display is not None
    assert [band.tone for band in display.bands] == ["wine", "neutral", "bronze", "silver", "gold"]


def test_value_displays_rank_by_value_and_rate_the_spread() -> None:
    from bluebird_pipeline.gold.base import spread_confidence

    assert spread_confidence(1.0, 3.5, 3, 91) == "high"
    assert spread_confidence(1.0, 6.0, 3, 91) == "medium"
    assert spread_confidence(0.0, 9.0, 3, 91) == "low"
    assert spread_confidence(1.0, 2.0, 3, 5) == "low"  # too few scenarios
    assert spread_confidence(None, 2.0, 3, 91) == "low"


WEBCAM = (
    "    webcams:\n"
    "      - { id: top, name: Top, position: summit, provider: skaping,"
    ' url: "https://www.skaping.com/alpha/top" }\n'
)


def test_station_webcams_are_read(tmp_path: Path) -> None:
    stations = TWO_STATIONS.replace(
        "    elevation: { base: 1500, summit: 2500 }\n",
        "    elevation: { base: 1500, summit: 2500 }\n" + WEBCAM,
    )
    config = load_config(tiny_config_dir(tmp_path, stations))
    alpha = config.stations["pyrenees"].stations[0]
    assert [(w.id, w.position, w.provider) for w in alpha.webcams] == [("top", "summit", "skaping")]


@pytest.mark.parametrize(
    ("webcam", "message"),
    [
        (WEBCAM.replace("position: summit", "position: roof"), "Input should be 'summit'"),
        (WEBCAM.replace('"https://', '"http://'), "String should match"),
        (WEBCAM.replace("provider: skaping", "provider: viewsurf"), "Input should be 'skaping'"),
        (WEBCAM + WEBCAM.replace("    webcams:\n", ""), "duplicate webcam id"),
    ],
)
def test_invalid_webcams_are_rejected(tmp_path: Path, webcam: str, message: str) -> None:
    anchor = "    elevation: { base: 1500, summit: 2500 }\n"
    stations = TWO_STATIONS.replace(anchor, anchor + webcam)
    with pytest.raises(ConfigError, match=message):
        load_config(tiny_config_dir(tmp_path, stations))


def test_tiles_are_classified_by_scope_format_and_visual(repo_config: Config) -> None:
    tiles = {t.id: t for t in repo_config.tiles}
    assert {t.scope for t in tiles.values()} == {"ranking", "station"}
    assert {t.format for t in tiles.values()} == {"full", "banner", "compact", "solo"}
    solos = [t for t in tiles.values() if t.format == "solo"]
    assert solos and all(t.scope == "station" for t in solos)
    assert tiles["offpiste_powder"].visual == "scene"  # default, compact tiles have no image
    assert tiles["bluebird_day"].visual == "photo"
    rule = tiles["bluebird_day"].webcam
    assert rule is not None and rule.positions == ["summit"] and rule.min_probability == 0.6
    assert [t.id for t in tiles.values() if t.webcam] == ["bluebird_day"]


@pytest.mark.parametrize(
    ("old", "new", "message"),
    [
        ("    format: compact\n", "    format: ranking\n", "Input should be 'full'"),
        ("    format: compact\n", "    format: compact\n    visual: photo\n", "has no image"),
        (
            "    format: compact\n",
            "    format: compact\n    webcam: { positions: [summit] }\n",
            "has no image",
        ),
        ("      scene: piste\n", "      scene: piste\n      photo: leader\n", "visual: photo"),
        ("    scope: ranking\n", "    scope: station\n", "`solo` and scope `station` go together"),
        (
            "    kpis: [season_total_snowfall]\n",
            "    kpis: [season_total_snowfall]\n    webcam: { positions: [summit] }\n",
            "cannot link a webcam",
        ),
        (
            "    webcam: { positions: [summit], min_probability: 0.6 }\n",
            "    webcam: { positions: [] }\n",
            "at least 1 item",
        ),
    ],
)
def test_invalid_tile_axes_are_rejected(tmp_path: Path, old: str, new: str, message: str) -> None:
    config_dir = tiny_config_dir(tmp_path)
    if old == "    scope: ranking\n":
        _edit(
            config_dir,
            "tiles.yaml",
            "    format: compact\n",
            "    scope: ranking\n    format: compact\n",
        )
    _edit(config_dir, "tiles.yaml", old, new)
    with pytest.raises(ConfigError, match=message):
        load_config(config_dir)


def test_mood_sits_between_rewind_and_snow(repo_config: Config) -> None:
    ids = [f.id for f in repo_config.filters]
    assert ids[:3] == ["rewind-2025-26", "mood", "snow"]
    mood = repo_config.filters[1]
    assert mood.theme == "mood"
    assert [g.id for g in mood.moods] == ["on-site", "on-the-way"]
    assert [m.id for m in mood.moods[0].moods] == [
        "freerider",
        "carver",
        "dolce-vita",
        "snowplough",
        "little-ones",
    ]
    assert [m.id for m in mood.moods[1].moods] == ["heading-up", "heading-down"]
    assert mood.moods[1].tomorrow_only and not mood.moods[0].tomorrow_only
    assert 1 + len(mood.levels) <= 4


@pytest.mark.parametrize(
    ("old", "new", "message"),
    [
        (
            "kpis: [chains_chance, snowfall_chance, onpiste_powder_chance, bluebird_day_chance]",
            "kpis: [chains_chance, nope_chance]",
            "mood 'heading-down' references unknown KPI 'nope_chance'",
        ),
        (
            "kpis: [chains_chance, snowfall_chance, onpiste_powder_chance, bluebird_day_chance]",
            "kpis: [chains_chance, season_white_days]",
            "mood 'heading-down': KPI 'season_white_days' is not live",
        ),
        (
            "kpis: [chains_chance, snowfall_chance, onpiste_powder_chance, bluebird_day_chance]",
            "kpis: [chains_chance, chains_chance]",
            "duplicate mood 'heading-down' KPI id 'chains_chance'",
        ),
        ("- id: carver\n", "- id: freerider\n", "duplicate filter 'mood' mood id 'freerider'"),
        (
            "    levels: [mood_group, mood]\n",
            "    levels: [mood, mood_group]\n",
            "exactly the levels",
        ),
        (
            "    levels: [mood_group, mood]\n",
            "    levels: [subcategory]\n",
            "exactly the levels",
        ),
    ],
)
def test_invalid_moods_are_rejected(tmp_path: Path, old: str, new: str, message: str) -> None:
    config_dir = tiny_config_dir(tmp_path)
    text = (config_dir / "filters.yaml").read_text(encoding="utf-8")
    assert old in text
    (config_dir / "filters.yaml").write_text(text.replace(old, new, 1), encoding="utf-8")
    with pytest.raises(ConfigError, match=message):
        load_config(config_dir)


def test_mood_levels_need_moods() -> None:
    from bluebird_pipeline.config import Filter

    name = {"fr": "x", "en": "x", "es": "x"}
    with pytest.raises(ValueError, match="need `moods`"):
        Filter.model_validate({"id": "x", "name": name, "levels": ["mood_group", "mood"]})


def test_the_bluebird_day_tile_is_full_with_a_photo_and_a_webcam(repo_config: Config) -> None:
    """The flagship tile, pinned first on the home page: large, with a photo and the LIVE link."""
    tile = next(t for t in repo_config.tiles if t.id == "bluebird_day")
    assert (tile.format, tile.visual) == ("full", "photo")
    assert tile.webcam is not None and "summit" in tile.webcam.positions
    assert tile.title_style is None  # styled titles are off: icon and plain title


def test_a_styled_title_is_for_full_and_banner_tiles_only() -> None:
    from bluebird_pipeline.config import Tile

    title = {"fr": "x", "en": "x", "es": "x"}
    base = {"id": "t", "kpis": ["k"], "title": title, "title_style": "sunrise"}
    assert Tile.model_validate({**base, "format": "full"}).title_style == "sunrise"
    assert Tile.model_validate({**base, "format": "banner"}).title_style == "sunrise"
    with pytest.raises(ValueError, match="`title_style` is for tiles of format `full` or `banner`"):
        Tile.model_validate({**base, "format": "compact"})


def test_station_page_tiles_are_solo_tiles_in_the_station_layout(repo_config: Config) -> None:
    """The station page shows `solo` tiles only, in `station` order, never on the home page."""
    tiles = {t.id: t for t in repo_config.tiles}
    station = repo_config.layout.station
    assert station[:3] == ["station_millesime", "station_bluebird", "station_avalanche"]
    assert all(tiles[t].scope == "station" for t in station)
    assert not set(station) & set(repo_config.layout.default)
    kpis = {k.id: k for k in repo_config.kpis}
    for tile_id in station:
        kpi = kpis[tiles[tile_id].kpis[0]]
        assert kpi.kind == "live"
        if kpi.display.kind == "scale":
            assert all(step.verdict for step in kpi.display.steps or []), tile_id
        else:
            assert kpi.verdicts, tile_id


SOLO = {
    "id": "s",
    "scope": "station",
    "format": "solo",
    "kpis": ["k"],
    "title": {"fr": "x", "en": "x", "es": "x"},
}


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"scope": "ranking"}, "go together"),
        ({"format": "compact"}, "go together"),
        ({"visual": "photo"}, "has no image"),
        ({"kpis": ["a", "b"]}, "exactly one KPI"),
        ({"options": {"effect": "rain"}}, "unknown solo effect 'rain'"),
        ({"options": {"chart": "pie"}}, "option `chart`"),
        ({"options": {"chart": {"kind": "profile", "low": "a"}}}, "needs the drivers"),
        ({"options": {"chart": {"kind": "columns", "low": "a"}}}, "takes no `low`"),
        ({"scope": "ranking", "format": "full", "options": {"chart": "columns"}}, "solo tiles"),
        (
            {"options": {"breakdown": {"max": 10, "items": [{"driver": "a"}]}}},
            "option `breakdown`",
        ),
        (
            {"scope": "ranking", "format": "full", "options": {"breakdown": {"max": 10}}},
            "option `breakdown` is for solo tiles",
        ),
    ],
)
def test_invalid_solo_tiles_are_rejected(change: dict[str, object], message: str) -> None:
    from bluebird_pipeline.config import Tile

    assert Tile.model_validate({**SOLO, "options": {"effect": "snow"}}).format == "solo"
    with pytest.raises(ValueError, match=message):
        Tile.model_validate({**SOLO, **change})


@pytest.mark.parametrize(
    ("name", "old", "new", "message"),
    [
        (
            "layout.yaml",
            "  - station_bluebird\n",
            "  - station_bluebird\n  - snowfall_today\n",
            "tile 'snowfall_today' is not a station tile",
        ),
        (
            "layout.yaml",
            "  - station_bluebird\n",
            "  - station_bluebird\n  - nope\n",
            "layout 'station' references unknown tile 'nope'",
        ),
        (
            "layout.yaml",
            "default:\n",
            "default:\n  - station_sun\n",
            "station tile 'station_sun' goes in `station`",
        ),
        (
            "kpis.yaml",
            "      - { max: 0, text: { fr: Pas de soleil attendu.",
            "      - { max: 99, text: { fr: Pas de soleil attendu.",
            "`verdicts` need increasing `max`",
        ),
        (
            "kpis.yaml",
            "    verdict_driver: sunny_pct_p50\n",
            "    verdict_driver: nope\n",
            "verdict driver 'nope' is not in `drivers`",
        ),
        (
            "kpis.yaml",
            '          verdict: { fr: "Restez sur les pistes : grandes avalanches attendues.",'
            ' en: "Stay on open pistes: large avalanches expected.",'
            ' es: "No salgas de las pistas: se esperan grandes aludes." }\n',
            "",
            r"KPI 'avalanche_risk' has scale steps without `verdict`: \[5\]",
        ),
        (
            "tiles.yaml",
            "options: { effect: sun, chart: timeline }",
            "options: { effect: sun, chart: rings }",
            "chart `rings` needs a `percent` display",
        ),
        (
            "tiles.yaml",
            "options: { effect: cold, chart: range }",
            "options: { effect: cold, chart: timeline }",
            "chart `timeline` needs the KPI `verdict_driver`",
        ),
        (
            "tiles.yaml",
            "low: level_low, high: level_high",
            "low: level_min, high: level_high",
            "driver 'level_min' is not in KPI 'avalanche_risk'",
        ),
        (
            "tiles.yaml",
            "{ driver: sky_score, weight: weight_sky }",
            "{ driver: sky_points, weight: weight_sky }",
            "breakdown: driver 'sky_points' is not in KPI 'millesime'",
        ),
        (
            "tiles.yaml",
            "{ driver: sky_score, weight: weight_sky }",
            "{ driver: sky_score, weight: weight_air }",
            "breakdown: weight 'weight_air' is not in KPI 'millesime' `params`",
        ),
        (
            "tiles.yaml",
            "        total: rating_before_cap\n",
            "        total: rating_first\n",
            "breakdown: driver 'rating_first' is not in KPI 'millesime'",
        ),
        (
            "tiles.yaml",
            "          value: cap_value\n",
            "          value: cap_level\n",
            "breakdown: driver 'cap_level' is not in KPI 'millesime'",
        ),
        (
            "tiles.yaml",
            "        total: rating_before_cap\n",
            "",
            "needs its `total`",
        ),
        (
            "tiles.yaml",
            "        floor: rating_floor\n",
            "        floor: rating_base\n",
            "breakdown: floor 'rating_base' is not in KPI 'millesime' `params`",
        ),
    ],
)
def test_invalid_station_pages_are_rejected(
    tmp_path: Path, name: str, old: str, new: str, message: str
) -> None:
    config_dir = tiny_config_dir(tmp_path)
    _edit(config_dir, name, old, new)
    with pytest.raises(ConfigError, match=message):
        load_config(config_dir)


def test_station_tiles_need_verdicts(tmp_path: Path) -> None:
    config_dir = tiny_config_dir(tmp_path)
    path = config_dir / "kpis.yaml"
    text = path.read_text(encoding="utf-8")
    start = text.index("  - id: chains_chance\n")
    head = text.index("    verdicts:\n", start)
    end = text.index("\n    name:", head) + 1
    path.write_text(text[:head] + text[end:], encoding="utf-8")
    with pytest.raises(ConfigError, match="KPI 'chains_chance' has no `verdicts`"):
        load_config(config_dir)


def test_the_millesime_breakdown_explains_every_cap(repo_config: Config) -> None:
    """The station tile names its five pillars and every cap the aggregator can apply."""
    from bluebird_pipeline.config import solo_breakdown
    from bluebird_pipeline.gold.aggregator_millesime import DayInputs, MillesimeParams, caps_of

    tile = next(t for t in repo_config.tiles if t.id == "station_millesime")
    breakdown = solo_breakdown(tile.options)
    assert breakdown is not None and breakdown.cap is not None
    assert len(breakdown.items) == 5
    assert breakdown.total == "rating_before_cap" and breakdown.cap.value == "cap_value"
    params = MillesimeParams.model_validate(repo_config.kpi("millesime").params)
    worst = DayInputs(
        depth_base_cm=0,
        depth_summit_cm=0,
        powder=0,
        spring=0,
        hard=1,
        heavy=1,
        sunny_pct=0,
        whiteout=1,
        lift_wind=1,
        wind_chill=1,
        mild=0,
        avalanche_level=5,
    )
    assert {cap for cap, _ in caps_of(worst, params)} <= set(breakdown.cap.reasons)


def test_a_station_can_reach_other_countries() -> None:
    from bluebird_pipeline.config import Station

    base = {"id": "s", "name": "S", "lat": 42.5, "lon": 1.5, "elevation": {"base": 1, "summit": 2}}
    assert Station.model_validate({**base, "countries": ["ES"]}).countries == ["ES"]
    with pytest.raises(ValueError, match="pattern"):
        Station.model_validate({**base, "countries": ["es"]})


def test_verdicts_hold_in_two_lines() -> None:
    from bluebird_pipeline.config import VERDICT_MAX_CHARS, Verdict

    short = {"fr": "Court.", "en": "Short.", "es": "Corto."}
    assert Verdict.model_validate({"text": short}).max is None
    with pytest.raises(ValueError, match="two lines"):
        Verdict.model_validate({"text": {**short, "es": "x" * (VERDICT_MAX_CHARS + 1)}})


def test_verdict_note_counts_as_a_time() -> None:
    from bluebird_pipeline.config import VERDICT_MAX_CHARS, Verdict

    short = {"fr": "Court.", "en": "Short.", "es": "Corto."}
    # "{note}" is measured as "00:00": one character less than the placeholder.
    fits = "x" * (VERDICT_MAX_CHARS - 5) + "{note}"
    assert Verdict.model_validate({"text": {**short, "fr": fits}}).text.fr == fits
    with pytest.raises(ValueError, match="two lines"):
        Verdict.model_validate({"text": {**short, "fr": "x" + fits}})


def test_verdict_note_counts_as_long_as_its_unit(tmp_path: Path) -> None:
    # The spring snow's note is a temperature: "{note}" is measured as "−00 °C",
    # one character more than a time.
    config_dir = tiny_config_dir(tmp_path)
    _edit(
        config_dir,
        "kpis.yaml",
        'fr: "Pas de vraie moquette\\u00a0: regel raté ({note})."',
        f'fr: "{"x" * 51}{{note}}"',
    )
    with pytest.raises(ConfigError, match=r"spring_snow_chance.*two lines"):
        load_config(config_dir)


@pytest.mark.parametrize(
    ("old", "new", "error"),
    [
        (
            'fr: "Coucher à\\u00a0{note}, peut-être entre les nuages."',
            'fr: "Coucher à\\u00a0{heure}, peut-être entre les nuages."',
            r"unknown placeholders \['\{heure\}'\]",
        ),
        (
            "display: { kind: percent, note: sunset_time }",
            "display: { kind: percent }",
            "uses \\{note\\} but the KPI display has no `note` driver",
        ),
    ],
)
def test_verdict_placeholders_need_the_note_driver(
    tmp_path: Path, old: str, new: str, error: str
) -> None:
    config_dir = tiny_config_dir(tmp_path)
    _edit(config_dir, "kpis.yaml", old, new)
    with pytest.raises(ConfigError, match=error):
        load_config(config_dir)


def test_verdicts_never_repeat_the_name_on_their_medal(tmp_path: Path) -> None:
    config_dir = tiny_config_dir(tmp_path)
    _edit(
        config_dir,
        "kpis.yaml",
        'fr: "Une journée à ne pas manquer."',
        'fr: "Grand cru, une journée à ne pas manquer."',
    )
    with pytest.raises(ConfigError, match="repeats the band name 'grand cru'"):
        load_config(config_dir)


def test_scale_step_sentences_hold_in_two_lines() -> None:
    from bluebird_pipeline.config import VERDICT_MAX_CHARS, ScaleStep

    short = {"fr": "Court.", "en": "Short.", "es": "Corto."}
    step = {"value": 4, "tone": "danger-4", "label": short}
    assert ScaleStep.model_validate({**step, "verdict": short}).verdict is not None
    with pytest.raises(ValueError, match="two lines"):
        ScaleStep.model_validate(
            {**step, "verdict": {**short, "fr": "x" * (VERDICT_MAX_CHARS + 1)}}
        )


@pytest.mark.parametrize(
    ("old", "new", "message"),
    [
        ("      kpi: snow_depth_summit\n", "      kpi: snow_depth\n", "unknown KPI 'snow_depth'"),
        (
            "      kpi: onpiste_powder_chance\n",
            "      kpi: season_total_snowfall\n",
            "KPI 'season_total_snowfall' is not a live KPI",
        ),
        (
            "      kpi: sunny_slot_chance\n      sort: value\n",
            "      kpi: snowmaking_chance\n      sort: value\n",
            "KPI 'snowmaking_chance' has no period 'day'",
        ),
        (
            "    kpi: millesime\n    free_min:",
            "    kpi: bluebird_day_chance\n    free_min:",
            "'spot.hero': KPI 'bluebird_day_chance' needs a `value` display",
        ),
        ("    - id: nearest\n", "    - id: best\n", "duplicate layout 'spot' section id 'best'"),
        (
            "    - { id: bordeaux,",
            "    - { id: toulouse,",
            "duplicate layout 'spot' origin id 'toulouse'",
        ),
        ("      sort: drive\n", "      sort: distance\n", "sort"),
        (
            "  radius_options: [60, 120, 180,",
            "  radius_options: [120, 60, 180,",
            "`radius_options` must increase",
        ),
        (
            "  radius_options: [60, 120, 180,",
            "  radius_options: [60, 120, 150,",
            "`radius_min` must be one of `radius_options`",
        ),
    ],
)
def test_invalid_spot_pages_are_rejected(tmp_path: Path, old: str, new: str, message: str) -> None:
    config_dir = tiny_config_dir(tmp_path)
    _edit(config_dir, "layout.yaml", old, new)
    with pytest.raises(ConfigError, match=message):
        load_config(config_dir)


@pytest.mark.parametrize(
    ("old", "new", "message"),
    [
        ("      kpi: lift_wind_chance\n", "      kpi: lift_wind\n", "unknown KPI 'lift_wind'"),
        (
            "      kpi: whiteout_chance\n",
            "      kpi: season_white_days\n",
            "KPI 'season_white_days' is not a live KPI",
        ),
        (
            "      kpi: wind_chill_chance\n",
            "      kpi: snowmaking_chance\n",
            "KPI 'snowmaking_chance' has no period 'day'",
        ),
        ("      warning: 3   ", "      warning: 2.5   ", r"thresholds \[2.5\] are not steps"),
        ("      warning: 0.5\n", "      warning: 50\n", r"thresholds must be in \(0, 1\]"),
        ("      danger: -28\n", "      danger: -15\n", "`warning` and `danger` must differ"),
        (
            "    - id: wind\n",
            "    - id: avalanche\n",
            "duplicate layout 'alerts' family id 'avalanche'",
        ),
        (
            "      kpi: whiteout_chance\n",
            "      kpi: chains_chance\n",
            "duplicate layout 'alerts' family KPI 'chains_chance'",
        ),
    ],
)
def test_invalid_alert_families_are_rejected(
    tmp_path: Path, old: str, new: str, message: str
) -> None:
    config_dir = tiny_config_dir(tmp_path)
    _edit(config_dir, "layout.yaml", old, new)
    with pytest.raises(ConfigError, match=message):
        load_config(config_dir)


def test_five_alert_families_compare_what_their_tiles_show(repo_config: Config) -> None:
    alerts = repo_config.layout.alerts
    assert alerts is not None
    families = {f.id: f for f in alerts.families}
    assert list(families) == ["avalanche", "wind", "access", "visibility", "cold"]
    assert (families["avalanche"].warning, families["avalanche"].danger) == (3, 4)
    assert (families["wind"].warning, families["wind"].danger) == (45, 70)
    assert (families["access"].warning, families["access"].danger) == (0.25, 0.6)
    assert (families["visibility"].warning, families["visibility"].danger) == (0.5, 0.75)
    assert families["cold"].danger < families["cold"].warning  # the lower the worse
    assert "wind_slab_chance" not in {f.kpi for f in alerts.families}


def test_the_spot_page_ranks_resorts_within_three_hours(repo_config: Config) -> None:
    spot = repo_config.layout.spot
    assert spot is not None
    assert spot.radius_min == 180
    assert spot.radius_options == [60, 120, 180, 240, 300, 360, 420, 480]
    assert spot.hero.kpi == "millesime"
    assert [s.id for s in spot.sections] == [
        "best",
        "nearest",
        "snowiest",
        "powder",
        "offpiste",
        "sunny",
    ]
    assert [s.sort for s in spot.sections].count("drive") == 1
