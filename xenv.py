"""Where the other trees are: the sim checkout (XIVSIM_ROOT) and the extractor checkout (XIVSIM_EXTRACT_ROOT).

Read from the process environment, then from a `.env` file (KEY=VALUE lines, '#' comments, optional quotes; same format
as tools/env.py of the sim; an already-set variable always wins). The `.env` is looked up next to this file's folder
(xivsim-site checkout) and, in the monorepo layout (site/ inside the sim checkout), at the monorepo root.
Without a variable, the monorepo layout is the default, so nothing has to be set there.
"""
import os
import re
from pathlib import Path

SITE = Path(__file__).resolve().parent  # the site folder: site/ in the monorepo, the repository root in xivsim-site


def load_env(path):
    f = Path(path)
    if not f.is_file():
        return
    for line in f.read_text(encoding="utf-8").splitlines():
        m = re.match(r"^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$", line)
        if not m:
            continue
        k, v = m.groups()
        if len(v) >= 2 and v[0] == v[-1] and v[0] in "\"'":
            v = v[1:-1]
        if v and not os.environ.get(k):
            os.environ[k] = v


def _monorepo():
    p = SITE.parent
    return p if (p / "packs").is_dir() and (p / "crates").is_dir() else None


load_env(SITE / ".env")
if _monorepo():
    load_env(_monorepo() / ".env")


def sim_root():
    """Checkout of the xivsim repository (packs/ and crates/app)."""
    v = os.environ.get("XIVSIM_ROOT")
    if v:
        return Path(v)
    if _monorepo():
        return _monorepo()
    raise SystemExit("XIVSIM_ROOT is not set (checkout of the xivsim repository). Copy .env.example to .env and fill it in.")


def tools_root():
    v = os.environ.get("XIVSIM_TOOLS_ROOT")
    return Path(v) if v else _monorepo() or sim_root().parent / "xivsim-tools"


def extract_root():
    """Checkout of the xivsim-extract repository (crates/extract/locales); the sim checkout in the monorepo layout."""
    v = os.environ.get("XIVSIM_EXTRACT_ROOT")
    return Path(v) if v else sim_root()
