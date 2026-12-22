"""Every feature has its page in docs/features/ and one row in its index (AGENTS.md §1)."""

import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs" / "features"

# Index file, its folder and the state pills it may use.
INDEXES = {
    "current": {"published", "in-test", "in-development"},
    "future": {"specification", "framing", "idea"},
}

ROW = re.compile(
    r"^\| \[[^\]]+\]\((current|future)/([a-z0-9-]+)/\2\.md\) \| "
    r"!\[[^\]]+\]\(badges/([a-z-]+)\.svg\) \|",
    re.M,
)
PILL = re.compile(r"^> !\[[^\]]+\]\(\.\./\.\./badges/([a-z-]+)\.svg\)", re.M)
PICTURE = re.compile(r'src="([^"]+)"')


def _rows(kind: str) -> list[tuple[str, str]]:
    text = (DOCS / f"{kind}.md").read_text(encoding="utf-8")
    return [(fid, state) for folder, fid, state in ROW.findall(text) if folder == kind]


def _pages() -> list[Path]:
    return sorted(p for kind in INDEXES for p in (DOCS / kind).glob("*/*.md"))


@pytest.mark.parametrize("kind", sorted(INDEXES))
def test_every_folder_has_its_page(kind: str) -> None:
    for folder in sorted(p for p in (DOCS / kind).iterdir() if p.is_dir()):
        page = folder / f"{folder.name}.md"
        assert page.is_file(), f"missing {page.relative_to(ROOT)}"
        first = page.read_text(encoding="utf-8").splitlines()[0]
        assert first.startswith(f"# Feature `{folder.name}` — "), page.relative_to(ROOT)


@pytest.mark.parametrize("kind", sorted(INDEXES))
def test_index_lists_every_page_once(kind: str) -> None:
    rows = [fid for fid, _ in _rows(kind)]
    folders = sorted(p.name for p in (DOCS / kind).iterdir() if p.is_dir())
    assert sorted(rows) == folders, f"{kind}.md rows differ from {kind}/ folders"
    assert len(rows) == len(set(rows)), f"{kind}.md lists a feature twice"


@pytest.mark.parametrize("kind", sorted(INDEXES))
def test_index_states_are_ordered_and_known(kind: str) -> None:
    order = {
        "current": ["published", "in-test", "in-development"],
        "future": ["specification", "framing", "idea"],
    }[kind]
    states = [state for _, state in _rows(kind)]
    assert set(states) <= INDEXES[kind], f"{kind}.md uses an unknown pill"
    ranks = [order.index(s) for s in states]
    assert ranks == sorted(ranks), f"{kind}.md rows are not sorted by state"


@pytest.mark.parametrize("kind", sorted(INDEXES))
def test_page_pill_matches_its_row(kind: str) -> None:
    for fid, state in _rows(kind):
        text = (DOCS / kind / fid / f"{fid}.md").read_text(encoding="utf-8")
        pill = PILL.search(text)
        assert pill, f"{fid}: no state pill under the title"
        assert pill.group(1) == state, f"{fid}: page says {pill.group(1)}, index says {state}"


def test_pills_exist() -> None:
    for state in set().union(*INDEXES.values()):
        assert (DOCS / "badges" / f"{state}.svg").is_file(), state


@pytest.mark.parametrize("page", _pages(), ids=lambda p: f"{p.parent.parent.name}/{p.parent.name}")
def test_pictures_of_a_page_exist(page: Path) -> None:
    text = page.read_text(encoding="utf-8")
    for src in PICTURE.findall(text):
        if src.startswith("http"):
            continue
        assert (page.parent / src).resolve().is_file(), f"{page.name}: {src}"
