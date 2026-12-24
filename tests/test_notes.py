from __future__ import annotations

import datetime
from pathlib import Path

import pytest

from sitegen.content import count_words, newest_first, render_markdown
from sitegen.models import ContentError, Entry, Site
from sitegen.render import Builder


def write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def entry(slug: str, date: datetime.date | None) -> Entry:
    return Entry("notes", slug, date, (), "en", {}, Path(slug))


def test_inline_math_becomes_mathml() -> None:
    html = render_markdown(r"Let $x \in \mathbb F_{101}$ and $a<b$.")
    assert '<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline">' in html
    assert 'mathvariant="double-struck"' in html
    assert "arithmatex" not in html
    assert "&#x0003C;" in html


def test_punctuation_stays_with_inline_math() -> None:
    html = render_markdown("The constants ($a$, $b$) and $c$ are fixed.")
    assert html.count('<span class="math-inline">') == 2
    assert '<span class="math-inline">(<math' in html
    assert "</math>,</span> " in html
    assert "</math>)</span> and <math" in html


def test_display_math_is_a_block() -> None:
    html = render_markdown("$$x^3+x+5=35$$")
    assert html.startswith('<div class="math"><math')
    assert 'display="block"' in html


def test_aligned_rows_line_up() -> None:
    html = render_markdown("$$\\begin{aligned}\nA&=1,\\\\\nB&=2\n\\end{aligned}$$")
    assert "<mtable" in html
    assert 'columnalign="left"' in html


def test_dollar_amounts_stay_text() -> None:
    assert render_markdown("It costs $5 and $10.") == "<p>It costs $5 and $10.</p>"


def test_math_in_code_stays_code() -> None:
    assert "<code>$x$</code>" in render_markdown("Write `$x$` for math.")


def test_tags_are_not_words() -> None:
    figure = '<p class="demo-hint">Drag <b>me</b></p>\n<svg viewBox="0 0 9 9"></svg>'
    assert count_words(f"Two words, 3 < 4\n\n{figure}") == 6


def test_unknown_tex_fails() -> None:
    with pytest.raises(ContentError):
        render_markdown(r"$\begin{gathered}a\\b\end{gathered}$")


def test_toc_lists_headings_with_math() -> None:
    html = render_markdown("[toc]\n\n## Fields ($\\mathbb{F}_p$)\n\nText")
    toc = html.split('<div class="toc">')[1].split("</div>")[0]
    assert '<a href="#' in toc
    assert "<math" in toc
    assert "\\(" not in html


def test_same_day_entries_keep_slug_order() -> None:
    day = datetime.date(2026, 12, 23)
    entries = [
        entry("part-2", day),
        entry("older", datetime.date(2026, 1, 1)),
        entry("part-1", day),
        entry("undated", None),
    ]
    assert [e.slug for e in newest_first(entries)] == ["part-1", "part-2", "older", "undated"]


def test_notes_section_builds(tmp_path: Path) -> None:
    templates = Path(__file__).resolve().parents[1] / "templates"
    for template in templates.glob("*.mako"):
        write(tmp_path / "templates" / template.name, template.read_text(encoding="utf-8"))
    note = tmp_path / "content" / "notes" / "a"
    write(note / "en.md", "---\ntitle: A\ndate: 2026-12-23\n---\n![Diagram](assets/diagram.svg)")
    write(note / "assets" / "diagram.svg", "<svg xmlns=\"http://www.w3.org/2000/svg\"/>")
    Builder(Site(root=tmp_path, url="https://example.test")).build()
    dist = tmp_path / "dist"
    assert 'href="/notes/a/"' in (dist / "notes" / "index.html").read_text("utf-8")
    assert (dist / "notes" / "a" / "assets" / "diagram.svg").is_file()
    assert '<a href="/notes/">Notes</a>' in (dist / "index.html").read_text("utf-8")
