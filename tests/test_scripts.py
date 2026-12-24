from __future__ import annotations

from pathlib import Path

import pytest

from sitegen import scripts
from sitegen.models import ContentError, Site
from sitegen.render import Builder

REPO = Path(__file__).resolve().parents[1]


def make_site(root: Path, script: str) -> Site:
    for template in (REPO / "templates").glob("*.mako"):
        target = root / "templates" / template.name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(template.read_text(encoding="utf-8"), encoding="utf-8")
    note = root / "content" / "notes" / "a"
    note.mkdir(parents=True)
    (note / "en.md").write_text('---\ntitle: A\n---\n<p id="out"></p>', encoding="utf-8")
    (note / "figures.ts").write_text(script, encoding="utf-8")
    return Site(root=root, url="https://example.test")


@pytest.fixture(name="repo_esbuild")
def fixture_repo_esbuild(monkeypatch: pytest.MonkeyPatch) -> None:
    """Test sites have no node_modules: use the repository's esbuild (npm ci)."""
    found = scripts.esbuild(Site(root=REPO, url="https://example.test"))
    monkeypatch.setattr(scripts, "esbuild", lambda _site: found)


@pytest.mark.usefixtures("repo_esbuild")
def test_script_is_bundled_and_loaded(tmp_path: Path) -> None:
    script = (
        'const out: HTMLElement | null = document.getElementById("out");\n'
        'if (out) out.textContent = "ready";\n'
    )
    Builder(make_site(tmp_path, script)).build()
    page = tmp_path / "dist" / "notes" / "a"
    bundled = (page / "figures.js").read_text(encoding="utf-8")
    assert '"ready"' in bundled
    assert "HTMLElement" not in bundled
    html = (page / "index.html").read_text(encoding="utf-8")
    assert '<script type="module" src="/notes/a/figures.js"></script>' in html


@pytest.mark.usefixtures("repo_esbuild")
def test_script_error_stops_the_build(tmp_path: Path) -> None:
    with pytest.raises(ContentError, match="esbuild failed"):
        Builder(make_site(tmp_path, "const = ;\n")).build()


def test_missing_esbuild_is_reported(tmp_path: Path) -> None:
    with pytest.raises(ContentError, match="npm ci"):
        Builder(make_site(tmp_path, "export {};\n")).build()
