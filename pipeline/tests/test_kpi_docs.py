"""Every KPI has its page in docs/kpi/ and a row in the index (AGENTS.md §1)."""

from pathlib import Path

import pytest

from bluebird_pipeline.config import load_config

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs" / "kpi"
KPI_IDS = [kpi.id for kpi in load_config(ROOT / "config").kpis]


@pytest.mark.parametrize("kpi_id", KPI_IDS)
def test_every_kpi_has_its_page(kpi_id: str) -> None:
    page = DOCS / kpi_id / f"{kpi_id}.md"
    assert page.is_file(), f"missing {page.relative_to(ROOT)}"
    assert page.read_text(encoding="utf-8").startswith(f"# KPI `{kpi_id}`")


def test_index_lists_every_kpi() -> None:
    index = (DOCS / "README.md").read_text(encoding="utf-8")
    missing = [k for k in KPI_IDS if f"({k}/{k}.md)" not in index]
    assert not missing, f"docs/kpi/README.md lacks {missing}"


@pytest.mark.parametrize("page", sorted(DOCS.glob("*/*.md")), ids=lambda p: p.parent.name)
def test_pictures_of_a_page_exist(page: Path) -> None:
    text = page.read_text(encoding="utf-8")
    for part in text.split('src="screenshots/')[1:]:
        name = part.split('"', 1)[0]
        assert (page.parent / "screenshots" / name).is_file(), f"{page.name}: {name}"
