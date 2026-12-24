"""TypeScript in a post's folder, bundled by esbuild into the post's folder in dist.

esbuild comes from node_modules (npm ci). A site without TypeScript needs neither.
"""

from __future__ import annotations

import shutil
import subprocess
from collections.abc import Sequence
from pathlib import Path

from .models import ContentError, Site


def esbuild(site: Site) -> str:
    found = shutil.which("esbuild", path=site.root / "node_modules" / ".bin")
    if found is None:
        raise ContentError("esbuild is missing: run npm ci")
    return found


def bundle(site: Site, sources: Sequence[Path], out_dir: Path) -> None:
    command = [
        esbuild(site),
        *(str(source) for source in sources),
        "--bundle",
        "--format=esm",
        "--target=es2022",
        "--minify",
        "--log-level=warning",
        f"--outdir={out_dir}",
    ]
    result = subprocess.run(command, capture_output=True, text=True, check=False)
    if result.returncode != 0:
        raise ContentError(f"esbuild failed:\n{result.stderr.strip()}")
