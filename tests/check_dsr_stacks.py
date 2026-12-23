"""Check simulator coordinates before guide rounding, interpolation or icon placement.

From the xivsim root, run
python -IB site/tests/check_dsr_stacks.py --cli target-review/debug/xivsim-cli.exe
or pass one or more previously recorded full-pull journals as positional arguments.
"""
import argparse
import json
import math
from pathlib import Path
import subprocess
import tempfile


ROLES = "t1 t2 h1 h2 m1 m2 r1 r2".split()
# Journal phase, expected sizes of distinct stacks, phase-local seconds.
# Single players are omitted from the sizes. Segment 5 is the rewind.
CASES = {
    1: {(7,): [18.9, 24.2, 64.7], (4,): [40.5, 47.5],
        (8,): [55, 59.1, 61.9, 131, 139, 165], (6,): [142.6],
        (2, 4): [147.6, 152.6, 157.7], (2, 6): [162.7]},
    2: {(7,): [12.5], (4, 4): [47.8, 49.3, 109, 111.9, 114.2, 117.3],
        (3,): [59.15], (6,): [70.3, 83.7], (2, 2, 2, 2): [125],
        (8,): [164.5, 178.55, 180.4, 187.2, 189.1]},
    3: {(5,): [30.3, 36.93, 51.9, 55.41, 57.95], (6,): [46.96], (8,): [70.55, 108.45]},
    4: {(8,): [2.95], (4,): [41.75, 45.52, 50.63, 55.77, 60.9]},
    5: {(8,): [21, 25, 56.2, 58.4], (6,): [33.3], (2, 4): [38.3, 43.3, 48.4], (2, 6): [53.4]},
    6: {(6,): [14.31, 51.8, 54.1, 61.15, 71.68, 74.77, 144.23, 154.55, 157.48, 164.7]},
    7: {(4, 4): [36.9, 106.1], (6,): [50.85, 119.1], (2, 6): [59.45, 93.5, 127.6, 161.65],
        (8,): [72.35, 75.9, 77.55, 79.11, 80.67, 84.1, 158.1], (2, 2): [88.8], (3, 3): [150.15, 151.2]},
    8: {(6,): [4.1], (2, 3, 3): [31.95, 37.34, 110.85, 117.32, 190.8, 198.33],
        (5,): [19.26, 23.32, 43.73, 47.75, 76.94, 81, 98.16, 102.22, 123.69, 127.75, 156.9, 160.96, 178.12, 182.17],
        (8,): [10.93, 12.87, 14.74, 16.62, 58.7, 62.7, 66.7, 89.82, 91.76, 93.63, 95.51,
               138.67, 142.67, 146.67, 169.8, 171.74, 173.61, 175.49]},
}


def check(journal):
    samples = sorted((p, t, sizes) for p, cases in CASES.items() for sizes, times in cases.items() for t in times)
    worst = 0.0
    with journal.open("rb") as stream:
        ticks = (d for line in stream if (d := json.loads(line))["type"] == "tick")
        for phase, time, sizes in samples:
            label = f"{journal.name} segment {phase} at {time} s"
            d = next((tick for tick in ticks if tick["phase"] == phase and tick["t"] >= time), None)
            if d is None or d["t"] - time > 0.017:
                raise ValueError(f"{label} missing tick")
            xy = {e["id"]: (e["x"], e["z"]) for e in d["ents"] if e["id"] in ROLES and e["alive"]}
            if set(xy) != set(ROLES):
                raise ValueError(f"{label} missing living seat")
            # A bot can stop 0.14 y short of its target. Every pair in a
            # stack must be within twice that distance, even at opposite edges.
            groups = []
            for r in ROLES:
                for group in groups:
                    if all(math.dist(xy[r], xy[q]) <= 0.28 for q in group):
                        group.append(r)
                        break
                else:
                    groups.append([r])
            actual = tuple(sorted(len(g) for g in groups if len(g) > 1))
            if actual != sizes:
                raise ValueError(f"{label} expected {sizes}, got {groups} at {xy}")
            if (phase, time) in {(1, 131), (1, 139), (5, 21), (5, 25)}:
                if any(math.dist(p, (89, 101)) > 0.14 for p in xy.values()):
                    raise ValueError(f"{label} prison stack is off target")
            if phase == 2 and time == 12.5:
                if xy["t1"] != (100, 94) or any(xy[r] != (100, 105.7) for r in ROLES[1:]):
                    raise ValueError(f"{label} Mercy cones are misaligned")
            worst = max(worst, max(math.dist(xy[a], xy[b]) for g in groups for a in g for b in g))
    print(f"{journal.name}  {len(samples)} checks passed  maximum stack diameter {worst:.4f} y")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("journals", nargs="*", type=Path)
    parser.add_argument("--cli", type=Path)
    parser.add_argument("--pack", type=Path, default=Path("packs/dsr"))
    args = parser.parse_args()
    if not args.journals and not args.cli:
        parser.error("provide a simulator executable with --cli or supply full-pull journals")
    for journal in args.journals:
        check(journal)
    if args.cli:
        with tempfile.TemporaryDirectory(prefix="xivsim-dsr-stacks-") as tmp:
            for seed in [0, 42, 923, 1234567]:
                journal = Path(tmp) / f"dsr-{seed}.jsonl"
                subprocess.run([args.cli.resolve(), "run", args.pack, "--full-pull", "--strat", "lpdu",
                                "--seed", str(seed), "--journal", journal, "--quiet"], check=True)
                check(journal)
                journal.unlink()


if __name__ == "__main__":
    main()
