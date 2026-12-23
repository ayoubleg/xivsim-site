import sys
import unittest
from pathlib import Path

SITE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SITE))

from build import ROOT, before_moves, build_phases, load_toml


class BuildPhasesTest(unittest.TestCase):
    def phases(self, fight):
        path = ROOT / "packs" / fight
        return build_phases(path, load_toml(path / "pack.toml"))

    def test_dsr_manifest_order_and_arena(self):
        phases = self.phases("dsr")
        self.assertEqual([p["id"] for p in phases], ["p1", "p2", "p3", "p4", "intermission", "p5", "p6", "p7"])
        self.assertEqual([p["number"] for p in phases], [1, 2, 3, 4, None, 5, 6, 7])
        self.assertEqual([p["journal_phase"] for p in phases], list(range(1, 9)))
        self.assertEqual([p["arena"]["shape"] for p in phases],
                         ["square", "circle", "square", "square", "square", "circle", "square", "circle"])
        self.assertEqual(phases[4]["label"], "dsr-inter-name")
        self.assertEqual(phases[4]["arena"]["half_width"], 22)
        self.assertEqual(phases[7]["arena"]["radius"], 21.5)

    def test_dsr_keeps_the_stack_before_the_bots_leave(self):
        samples = before_moves(ROOT / "packs" / "dsr", "lpdu", self.phases("dsr"))
        for segment, departure in [(2, 12.58), (2, 47.88), (3, 47.02), (6, 51.84), (7, 84.2)]:
            self.assertIn((segment, round(departure * 60) - 1), samples)

    def test_tea_keeps_its_numbering_and_circle(self):
        phases = self.phases("tea")
        self.assertEqual([(p["number"], p["journal_phase"]) for p in phases], [(1, 1), (2, 2), (3, 3), (4, 4)])
        self.assertEqual([p["arena"]["radius"] for p in phases], [20] * 4)
        samples = before_moves(ROOT / "packs" / "tea", "lpdu", phases)
        self.assertIn((3, round(185.6 * 60) - 1), samples)
        self.assertIn((4, round(196.9 * 60) - 1), samples)
        self.assertFalse(any(phase == 2 for phase, _ in samples))


if __name__ == "__main__":
    unittest.main()
