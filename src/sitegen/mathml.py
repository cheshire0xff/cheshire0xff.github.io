"""TeX math in Markdown, rendered as MathML when the site is built, so pages need no script.

pymdownx.arithmatex (generic mode) finds the math: ``$...$`` becomes a span holding
``\\(...\\)`` and ``$$...$$`` a div holding ``\\[...\\]``. Each is then replaced with the
MathML that latex2mathml makes from it.
"""

from __future__ import annotations

import html
import re
from collections.abc import Callable

from latex2mathml.converter import convert

from .models import ContentError

# With the characters that touch it, such as a bracket before it or a comma after it.
_INLINE = re.compile(
    r'([^\s<>]*)<span class="arithmatex">\\\((.*?)\\\)</span>([^\s<>]*)', re.DOTALL
)
_BLOCK = re.compile(r'<div class="arithmatex">\\\[(.*?)\\\]</div>', re.DOTALL)
# The table of contents copies a heading's text, so math in a heading appears there as \(...\).
_TOC = re.compile(r'<div class="toc">.*?</div>', re.DOTALL)
_TOC_MATH = re.compile(r"\\\((.*?)\\\)", re.DOTALL)
# latex2mathml has no aligned environment; split lines up rows on & in the same way.
_ALIASES = (("{aligned}", "{split}"),)
# What latex2mathml leaves when it doesn't understand the TeX.
_FAILURES = ("<merror", "<mi>&</mi>", 'linebreak="newline"')


def to_mathml(tex: str, display: str) -> str:
    for old, new in _ALIASES:
        tex = tex.replace(old, new)
    try:
        result: str = convert(tex, display=display)
    except Exception as error:  # latex2mathml raises many different exceptions
        raise ContentError(f"cannot render math {tex!r}: {error}") from error
    if any(failure in result for failure in _FAILURES):
        raise ContentError(f"cannot render math {tex!r}")
    return result


def _replace(display: str) -> Callable[[re.Match[str]], str]:
    def replace(match: re.Match[str]) -> str:
        return to_mathml(html.unescape(match.group(1)), display)

    return replace


def _replace_block(match: re.Match[str]) -> str:
    # The div lets a wide equation scroll on a narrow screen instead of widening the page.
    return f'<div class="math">{_replace("block")(match)}</div>'


def _replace_inline(match: re.Match[str]) -> str:
    before, tex, after = match.groups()
    formula = to_mathml(html.unescape(tex), "inline")
    # Browsers may break a line on either side of a formula, even before a comma.
    if before or after:
        return f'<span class="math-inline">{before}{formula}{after}</span>'
    return formula


def _replace_toc(match: re.Match[str]) -> str:
    return _TOC_MATH.sub(_replace("inline"), match.group(0))


def render(text: str) -> str:
    text = _BLOCK.sub(_replace_block, text)
    text = _INLINE.sub(_replace_inline, text)
    return _TOC.sub(_replace_toc, text)
