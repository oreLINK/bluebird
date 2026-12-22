"""Every KPI has its page in docs/kpi/ and a row in its index (AGENTS.md §1)."""

import re
from pathlib import Path

import pytest

from bluebird_pipeline.config import load_config

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs" / "kpi"
CONFIG = load_config(ROOT / "config")
KPI_IDS = [kpi.id for kpi in CONFIG.kpis]
SHOWN_FILTERS = {f.id for f in CONFIG.filters if f.enabled}

STATES = {
    "current": ["published", "in-test", "in-development"],
    "future": ["specification", "framing", "idea"],
}
ROW = re.compile(
    r"^\| \[[^\]]+\]\((current|future)/([a-z0-9_]+)/\2\.md\)[^|]* \| "
    r"!\[[^\]]+\]\(\.\./features/badges/([a-z-]+)\.svg\) \|",
    re.M,
)
PILL = re.compile(r"^> !\[[^\]]+\]\(\.\./\.\./\.\./features/badges/([a-z-]+)\.svg\)", re.M)
PICTURE = re.compile(r'src="([^"]+)"')


def _rows(kind: str) -> dict[str, str]:
    text = (DOCS / f"{kind}.md").read_text(encoding="utf-8")
    found = [(kpi, state) for folder, kpi, state in ROW.findall(text) if folder == kind]
    assert len(found) == len({kpi for kpi, _ in found}), f"{kind}.md lists a KPI twice"
    return dict(found)


def _folders(kind: str) -> list[str]:
    return sorted(p.name for p in (DOCS / kind).iterdir() if p.is_dir())


def _expected_state(kpi_id: str) -> str:
    """Published when its tiles can be shown: enabled, in a shown filter or pinned."""
    kpi = next(k for k in CONFIG.kpis if k.id == kpi_id)
    shown = kpi.enabled and (not kpi.filters or bool(SHOWN_FILTERS & set(kpi.filters)))
    return "published" if shown else "in-test"


@pytest.mark.parametrize("kpi_id", KPI_IDS)
def test_every_kpi_has_its_page(kpi_id: str) -> None:
    page = DOCS / "current" / kpi_id / f"{kpi_id}.md"
    assert page.is_file(), f"missing {page.relative_to(ROOT)}"
    assert page.read_text(encoding="utf-8").startswith(f"# KPI `{kpi_id}`")


def test_current_holds_the_configured_kpis_only() -> None:
    assert _folders("current") == sorted(KPI_IDS)
    assert sorted(_rows("current")) == sorted(KPI_IDS), "docs/kpi/current.md rows differ"


def test_current_states_follow_the_config() -> None:
    rows = _rows("current")
    wrong = {k: s for k, s in rows.items() if s != _expected_state(k)}
    assert not wrong, f"docs/kpi/current.md states to update: {wrong}"


def test_future_pages_are_listed_and_not_built() -> None:
    folders = _folders("future")
    assert sorted(_rows("future")) == folders, "docs/kpi/future.md rows differ from future/"
    built = set(folders) & set(KPI_IDS)
    assert not built, f"move to docs/kpi/current/: {built}"
    for kpi_id in folders:
        page = DOCS / "future" / kpi_id / f"{kpi_id}.md"
        assert page.is_file(), f"missing {page.relative_to(ROOT)}"
        assert page.read_text(encoding="utf-8").startswith(f"# KPI `{kpi_id}`")


@pytest.mark.parametrize("kind", sorted(STATES))
def test_index_is_sorted_by_state_and_pills_match(kind: str) -> None:
    rows = _rows(kind)
    ranks = [STATES[kind].index(state) for state in rows.values()]
    assert ranks == sorted(ranks), f"{kind}.md rows are not sorted by state"
    for kpi_id, state in rows.items():
        text = (DOCS / kind / kpi_id / f"{kpi_id}.md").read_text(encoding="utf-8")
        pill = PILL.search(text)
        assert pill, f"{kpi_id}: no state pill under the title"
        assert pill.group(1) == state, f"{kpi_id}: page says {pill.group(1)}, index {state}"


@pytest.mark.parametrize(
    "page",
    sorted(DOCS.glob("*/*/*.md")),
    ids=lambda p: f"{p.parent.parent.name}/{p.parent.name}",
)
def test_pictures_of_a_page_exist(page: Path) -> None:
    for src in PICTURE.findall(page.read_text(encoding="utf-8")):
        if not src.startswith("http"):
            assert (page.parent / src).resolve().is_file(), f"{page.name}: {src}"
