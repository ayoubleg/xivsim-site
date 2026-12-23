"""LPDU stack regressions on native TEA journals, before any site rounding.

Run from the xivsim root with Python 3.11+:
python -IB site/tests/check_tea_stacks.py --cli target-review/debug/xivsim-cli.exe
Pass --pack to exercise a built XPK, --all-norths for the 64 Protean combinations.
"""
import argparse
from collections import Counter
import itertools
import json
import math
from pathlib import Path
import subprocess
import tempfile
import tomllib


TESTS = Path("packs/tea/tests")
ALL = "t1 t2 h1 h2 m1 m2 r1 r2"
PARTY = "h1 h2 m1 m2 r1 r2"
ROLES = set(ALL.split())
# Phase time, with the exact roles in each stack. An unlisted role stays out.
PROTEANS = {66.06: ("t1 t2", PARTY), 85: (PARTY,), 103.26: ("t1 h1 r2", "t2 h2 m1 m2 r1")}
JUDGMENT_1 = {t: (ALL,) for t in (245.6, 247.6, 249.6, 250.7)}
JUDGMENT_2 = {t: (ALL,) for t in (287.3, 289.3, 291.3, 292.4)}
INCEPTION = {60: (ALL,), 85.1: (PARTY,), 92.9: (ALL,)}
CASES = {
    "p2_after_gavel": {170.4: ("t1 t2", "h1 h2 m1 r2")},
    "p3_temporal_stasis": {20.5: ("h1 m1 r2",)},
    "p3_chastening_heat_divine_spear": {36.9: (PARTY,)},
    "p3_chastening_heat_2": {130: (PARTY,)},
    "p3_inception_alex_south": {**INCEPTION, 104.7: ("t1 t2 r1", "h1 h2 m1 m2 r2"), 111: ("t1 m1 r1 r2",)},
    "p3_inception_bj_east": {**INCEPTION, 104.7: ("t1 t2 m1", "h1 h2 m2 r1 r2"), 111: ("t1 m1 r1 r2",)},
    "p3_wormhole_chakram_clash": {159: (ALL,)},
    "p3_wormhole_layout_1": {159: (ALL,)},
    "p3_ih_enumeration": {185.6: (ALL,), 190.3: ("t1 t2 r2", "h1 h2 m2", "m1 r1")},
    "p3_mega_holy_j_storm": {194: (ALL,), 221: (ALL,)},
    "p3_phase": {20.5: ("t1 h1 r2",), 36.9: (PARTY,), **INCEPTION, 104.7: ("t1 t2 r1", "h1 h2 m1 m2 r2"),
                 111: ("t1 m1 m2 r1",), 130: (PARTY,), 159: (ALL,), 185.6: (ALL,),
                 190.3: ("t1 t2 r2", "h1 h2 m1", "m2 r1"), 194: (ALL,)},
    "p4_final_word": {21.3: (PARTY,)},
    "p4_final_word_stillness_first": {21.3: ("t1 h1 h2 m2 r1 r2",)},
    "p4_optical_sight_stack_first": {45.4: ("t1 t2 h1 m1", "h2 m2 r1 r2")},
    "p4_fate_alpha": {60: ("t1 t2 h1 m1", "h2 m2 r1 r2"), 100.3: ("t1 t2 r1 r2", "h1 h2 m2")},
    "p4_fate_beta": {180: ("t1 h1 h2 m1",), 190.8: ("t1 h1 h2 m1 r2",), 201.8: (ALL,)},
    "p4_fate_beta_long_holds": {180: ("t1 h1 h2 r2",), 190.8: ("t1 t2 h1 h2 r2",), 201.8: (ALL,)},
    "p4_ocp_2": {227.8: (ALL,)},
    "p4_aj_1_waypoint": JUDGMENT_1,
    "p4_aj_2_waypoint": JUDGMENT_2,
    "p4_phase": {21.3: ("t1 t2 h2 m1 m2 r1",), 45.4: ("t1 h1 m1 r1", "t2 h2 m2 r2"),
                 100.3: ("t1 t2 h2 r2", "h1 m1 r1"), 118: ("t1 t2",), 180: ("h1 m1 m2 r2",),
                 190.8: ("h1 m1 m2 r1 r2",), 196.9: ("t1 t2 h2 m1", "h1 m2 r1 r2"),
                 201.8: (ALL,), **JUDGMENT_1, **JUDGMENT_2},
}


def position(e):
    return e["x"], e["z"]


def check_oracle_scope():
    """Every affected recording needs a replacement position check here."""
    recordings = {}
    for name in CASES:
        case = tomllib.loads((TESTS / f"{name}.toml").read_text(encoding="utf-8"))
        recordings[name] = case["expect"]["oracle"].removesuffix(".jsonl")
    heavy = {path for name, path in recordings.items() if name.startswith("p3_inception_") or name == "p3_phase"}
    rules = tomllib.loads((TESTS / "oracle_divergences.toml").read_text(encoding="utf-8"))
    covered = set()
    for rule in rules["exception"]:
        if not rule["id"].startswith("lpdu-"):
            continue
        covered.update(rule["journals"])
        if rule.get("strip_sids") == [1796] and set(rule["journals"]) == heavy and not rule["categories"]:
            if not rule.get("strip_aids"):
                continue
        if rule.get("strip_sids") or rule.get("strip_aids") or not rule.get("entities") or not rule.get("frames"):
            raise ValueError(f"Unbounded placement exception {rule['id']}")
        if set(rule["events"]) - {"tick", "npc_spawned", "npc_removed", "tether_removed", "action_effect"}:
            raise ValueError(f"Unexpected event exception {rule['id']}")
        if set(rule.get("fields", [])) - {"x", "z", "pos", "face", "speed", "pt"}:
            raise ValueError(f"Unexpected field exception {rule['id']}")
        if "action_effect" in rule["events"] and set(rule.get("fields", [])) != {"pos", "pt"}:
            raise ValueError(f"Unexpected effect exception {rule['id']}")
    if covered != set(recordings.values()):
        raise ValueError("The LPDU recordings and the placement checks differ")


def check_stack(label, tick, groups):
    xy = {e["id"]: position(e) for e in tick["ents"] if e["id"] in ROLES and e["alive"]}
    if xy.keys() != ROLES:
        raise ValueError(f"{label}: missing living seat")
    members = [set(group.split()) for group in groups]
    worst = 0
    for a, b in itertools.combinations(sorted(ROLES), 2):
        distance = math.dist(xy[a], xy[b])
        together = any(a in g and b in g for g in members)
        # Each bot can stop 0.14 y short of the target at the end of a walk.
        if (distance <= 0.28) != together:
            raise ValueError(f"{label}: {a}/{b} are {distance:.4f} y apart, expected {groups}")
        if together:
            worst = max(worst, distance)
    return worst


def check_heavy(label, tick, current, circles):
    """The actual route determines contact, including a one-tick exit between circles."""
    zones = {e["id"]: position(e) for e in tick["ents"] if e["id"].startswith("1EA1C9#")}
    circles.update(zones.keys())
    for player in tick["ents"]:
        slot = player["id"]
        if slot not in ROLES:
            continue
        distance = min((math.dist(position(player), p) for p in zones.values()), default=math.inf)
        affected = any(s["sid"] == 1796 for s in player["st"])
        # Circle radius 6 + player radius 0.5. Journals round positions to four decimals.
        if abs(distance - 6.5) > 0.00015 and affected != (distance <= 6.5):
            raise ValueError(f"{label}: {slot} Heavy={affected} at {distance:.5f} y")
        if (slot in current) != affected:
            raise ValueError(f"{label}: {slot} Heavy event disagrees with the tick")
        if zones and abs(player["speed"] - (4.9739 if affected else 6.2174)) > 0.0001:
            raise ValueError(f"{label}: unexpected walking speed for {slot}")


def check_journal(path, name, samples):
    pending = iter(sorted(samples.items()))
    target = next(pending, None)
    verify_inception = name.startswith("p3_inception_") or name == "p3_phase"
    circles, heavy = Counter(), set()
    post_gavel, swords = [], []
    worst = 0
    with path.open("rb") as stream:
        for line in stream:
            d = json.loads(line)
            if d["type"] == "event":
                if d["ev"] == "fail":
                    raise ValueError(f"{name}: {d}")
                if (name.startswith("p2_") and d["ev"] == "action_effect"
                        and d["t"] >= 164 and d["aid"] in (18496, 18506)):
                    post_gavel.append((d["aid"], set(d["targets"])))
                if verify_inception and d["ev"] == "action_effect" and 110 <= d["t"] < 114 and d["aid"] == 18539:
                    swords.append(d["targets"])
                if verify_inception and d.get("sid") == 1796:
                    if d["ev"] == "status_added" and d["tgt"] not in heavy:
                        heavy.add(d["tgt"])
                    elif d["ev"] == "status_removed" and d["tgt"] in heavy:
                        heavy.remove(d["tgt"])
                    else:
                        raise ValueError(f"{name}: unexpected Heavy transition {d}")
                continue
            if d["type"] != "tick":
                continue
            if verify_inception:
                check_heavy(f"{name} {d['t']} s", d, heavy, circles)
            if target and d["t"] >= target[0]:
                if d["t"] - target[0] > 0.017:
                    raise ValueError(f"{name}: missing tick at {target[0]} s")
                worst = max(worst, check_stack(f"{name} {d['t']} s", d, target[1]))
                target = next(pending, None)
    if target or heavy:
        raise ValueError(f"{name}: unverified step {target}, active Heavy {heavy}")
    if verify_inception and sorted(circles.values()) != [1318] * 4:
        raise ValueError(f"{name}: expected four 21.95 s puddles, got {circles}")
    if verify_inception:
        # The nearest untargeted bait goes first. Only the membership is fixed.
        baits = ROLES - set(samples[111][0].split()) - {"t2"}
        if sorted(swords) != [[role] for role in sorted(baits)]:
            raise ValueError(f"{name}: expected one Alpha Sword per bait {baits}, got {swords}")
    if name.startswith("p2_") and post_gavel != [(18496, set(samples[170.4][1].split())), (18506, {"r1"})]:
        raise ValueError(f"{name}: unexpected Water or Super Jump targets {post_gavel}")
    return worst


def run(cli, pack, tmp, name, spec, samples):
    journal = tmp / f"{name}.jsonl"
    cmd = [cli, "run", pack, "--direct", "--phase", spec["phase"], "--strat", "lpdu", "--quiet",
           "--seed", str(spec.get("seed", 0)), "--focus", spec.get("focus", "t1"), "--journal", journal]
    if "mechanic" in spec:
        cmd.extend(["--mech", spec["mechanic"]])
    for key, value in spec.get("choices", {}).items():
        cmd.extend(["--choice", f"{key}={value}"])
    result = subprocess.run(cmd, capture_output=True, timeout=180)
    if result.returncode or b"result: clean;" not in result.stdout:
        raise ValueError(f"{name}: {result.stdout[-300:]} {result.stderr[-300:]}")
    worst = check_journal(journal, name, samples)
    journal.unlink()
    return worst


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cli", type=Path, required=True)
    parser.add_argument("--pack", type=Path, default=Path("packs/tea"))
    parser.add_argument("--all-norths", action="store_true")
    args = parser.parse_args()
    check_oracle_scope()
    jobs = []
    for case, samples in CASES.items():
        spec = tomllib.loads((TESTS / f"{case}.toml").read_text(encoding="utf-8"))["run"]
        jobs.append((case, spec, samples))
    orientations = itertools.product(range(8), repeat=2) if args.all_norths else [(0, 0), (3, 5)]
    for i, j in orientations:
        spec = {"phase": "p1", "choices": {"p1_tornado1": i, "p1_tornado2": j}}
        jobs.append((f"p1_{i}_{j}", spec, PROTEANS))
    jobs.append(("p2_full", {"phase": "p2", "seed": 42}, {170.4: ("t1 t2", "h1 h2 m1 m2 r2")}))
    with tempfile.TemporaryDirectory(prefix="xivsim-tea-stacks-") as tmp:
        worst = max(run(args.cli.resolve(), args.pack, Path(tmp), *job) for job in jobs)
    count = sum(len(samples) for _, _, samples in jobs)
    print(f"{len(jobs)} clean runs, {count} stack checks, maximum diameter {worst:.4f} y")


if __name__ == "__main__":
    main()
