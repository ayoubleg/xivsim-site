"""The game names in site/data are the ones of the game.<lang>.toml files, by id (no name typed by hand in the site).

Layers as site/build.py reads them: packs/common, then the pack (its names win), then site/analysis for the ids the packs
do not use. Run: python -I -m unittest discover -s site/tests
"""
import json
import sys
import tomllib
import unittest
from pathlib import Path

SITE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SITE))
import xenv  # noqa: E402

ROOT = xenv.sim_root()  # packs/
DATA = SITE / "data" / "tea.json"
LANGS = ["en", "fr", "de", "ja"]


def toml_names(d: Path, lang: str) -> dict:
    f = d / f"game.{lang}.toml"
    if not f.is_file():
        return {}
    doc = tomllib.loads(f.read_text(encoding="utf-8"))
    return {sheet: {str(k): v for k, v in rows.items()} for sheet, rows in doc.items() if sheet != "meta" and isinstance(rows, dict)}


def expected(lang: str) -> dict:
    out: dict = {}
    for d in [ROOT / "packs" / "common" / "locales", ROOT / "packs" / "tea" / "locales", SITE / "analysis" / "locales"]:
        for sheet, rows in toml_names(d, lang).items():
            # the first layer that names an id wins for the packs, the analysis names only the ids they miss
            for k, v in rows.items():
                out.setdefault(sheet, {}).setdefault(k, v)
    return out


@unittest.skipUnless(DATA.is_file(), "site/data/tea.json is not built (python -I site/build.py)")
class DisplayedNames(unittest.TestCase):
    def test_every_name_of_the_data_is_the_one_of_its_toml(self):
        game_names = json.loads(DATA.read_text(encoding="utf-8"))["game_names"]
        bad = []
        for lang in LANGS:
            want = expected(lang)
            for sheet, rows in game_names.get(lang, {}).items():
                for k, v in rows.items():
                    if want.get(sheet, {}).get(k) != v:
                        bad.append(f"{lang} {sheet}#{k}: {v!r} is not the toml name {want.get(sheet, {}).get(k)!r}")
        self.assertEqual(bad, [], "\n".join(bad[:20]))

    def test_no_id_with_a_name_in_a_language_is_missing_from_the_data(self):
        game_names = json.loads(DATA.read_text(encoding="utf-8"))["game_names"]
        missing = []
        for lang in ["de", "ja", "fr"]:
            for sheet, rows in expected(lang).items():
                for k in rows:
                    if k not in game_names.get(lang, {}).get(sheet, {}) and k in game_names.get("en", {}).get(sheet, {}):
                        missing.append(f"{lang} {sheet}#{k}")
        self.assertEqual(missing, [])


if __name__ == "__main__":
    unittest.main()
