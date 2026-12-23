"""Tests of site/tools/export_help.py: it reads the sources of the sim as they are, and stops on a format it does not
know. Run: python -I -m unittest discover -s site/tests"""
import importlib.util
import sys
import shutil
import tempfile
import unittest
from pathlib import Path

SITE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SITE))
import xenv  # noqa: E402

ROOT = xenv.sim_root()
EXTRACT = xenv.extract_root()
spec = importlib.util.spec_from_file_location("export_help", SITE / "tools" / "export_help.py")
export_help = importlib.util.module_from_spec(spec)
spec.loader.exec_module(export_help)


class ExportHelp(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.site = self.root / "site"
        for folder in (export_help.APP_SRC, export_help.APP_LOCALES):
            shutil.copytree(ROOT / folder, self.root / folder)
        shutil.copytree(EXTRACT / export_help.EXTRACT_LOCALES, self.root / export_help.EXTRACT_LOCALES)
        (self.site / export_help.PAGE_TEXTS).parent.mkdir(parents=True)
        shutil.copy(SITE / export_help.PAGE_TEXTS, self.site / export_help.PAGE_TEXTS)

    def change(self, rel, old, new):
        path = self.root / rel
        text = path.read_text(encoding="utf-8")
        self.assertIn(old, text)
        path.write_text(text.replace(old, new, 1), encoding="utf-8")

    def fails(self, words):
        with self.assertRaises(export_help.FormatError) as e:
            export_help.export(self.root, site=self.site)
        self.assertIn(words, str(e.exception))

    def test_the_sources_export(self):
        doc = export_help.export(self.root, site=self.site)
        by_id = {a["id"]: a for a in doc["actions"]}
        self.assertEqual(by_id["move_forward"]["keys"]["qwerty"]["en"], "W")
        self.assertEqual(by_id["move_forward"]["keys"]["azerty"]["fr"], "Z")
        self.assertTrue(by_id["target_prev"]["keys"]["qwerty"]["en"].endswith("+Tab"))
        self.assertTrue(by_id["select"]["mouse"])
        self.assertNotIn("webKeys", by_id["move_forward"])
        for layout in doc["layouts"]:
            keys = by_id["fly_ctrl"]
            self.assertEqual(keys["keys"][layout["id"]], {"en": "Ctrl", "fr": "Ctrl", "de": "Strg", "ja": "Ctrl"})
            self.assertEqual(keys["webKeys"][layout["id"]], dict.fromkeys(export_help.LANGS, "X"))

    def test_a_conditional_binding_requires_two_known_keys(self):
        self.change(export_help.KEYS_RS, "{ KeyCode::KeyX } else", "{ KeyCode::UnknownKey } else")
        self.fails("no name for the default key UnknownKey")

    def test_a_different_conditional_stops_the_export(self):
        self.change(export_help.KEYS_RS, 'k(if cfg!(target_arch = "wasm32")', 'k(if cfg!(target_os = "linux")')
        self.fails("default binding not understood")

    def test_a_table_line_of_another_shape_stops_it(self):
        self.change(export_help.KEYS_RS, "k(KeyCode::KeyW), true;", "k(KeyCode::KeyW), k(KeyCode::KeyZ), true;")
        self.fails("default binding not understood")

    def test_a_layout_written_another_way_stops_it(self):
        self.change(export_help.KEYS_RS, "KeyCode::KeyA if azerty", "KeyCode::KeyA if tr.lang == \"de\"")
        self.fails("layout")

    def test_a_new_pad_button_stops_it(self):
        self.change(f"{export_help.APP_SRC}/ui/fight/hud.rs", "GamepadButton::North", "GamepadButton::Select")
        self.fails("pad buttons")

    def test_a_missing_label_stops_it(self):
        self.change(f"{export_help.APP_LOCALES}/en.ftl", "ui-ka-jump = ", "ui-ka-leap = ")
        self.fails("ui-ka-jump")


if __name__ == "__main__":
    unittest.main()
