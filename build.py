"""Site data builder: turns the logic of a fight pack into one JSON file the pages read.

Usage: python -I site/build.py [--fights tea] [--packs packs] [--out site/data] [--cli path\\to\\xivsim-cli.exe]
                               [--no-reference] [--journal existing.jsonl]

Reads only committed logic files (pack.toml, ids.toml, phases/*/timeline.toml, strats/*/strat.toml, waymarks/*.json,
locales): never `game/` nor `players/`. With `xivsim-cli` available (newest `target*/release/xivsim-cli.exe`, or
`--cli`), it also runs one clean full pull of the default strat and keeps a reduced reference of the journal: boss
casts, action effects, statuses and positions twice a second, plus the frames just before LPDU bot moves.
The strat viewer plays that reference
mechanic by mechanic and the FF Logs analysis compares a pull with it.

Output: <out>/index.json (the fights), <out>/<fight>.json and <out>/help.json (site/tools/export_help.py: the key
bindings of the sim for the Help page). `site/data/` is generated and not committed. A failed reference run never
replaces data that has one: the files stay and the script exits with an error.
"""
import argparse
import importlib.util
import itertools
import json
import os
import re
import subprocess
import sys
import tempfile
import tomllib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

SITE = Path(__file__).resolve().parent
sys.path.insert(0, str(SITE))
import xenv  # noqa: E402  (XIVSIM_ROOT: the sim checkout; default = the monorepo layout)

ROOT = xenv.sim_root()  # packs/, xivsim-cli (target*/): the sim checkout


def shown(p):
    """A path as printed: relative to the folder above the site (site/data/...) when it is under it."""
    try:
        return Path(p).resolve().relative_to(SITE.parent)
    except ValueError:
        return Path(p)


ROLES = ["t1", "t2", "h1", "h2", "m1", "m2", "r1", "r2"]
FRAME_EVERY = 30  # journal ticks between two kept frames (60 ticks per second: 0.5 s)


def load_toml(path):
    with open(path, "rb") as f:
        return tomllib.load(f)


def load_ftl(path):
    """`key = value` messages of a Fluent file (continuation lines are joined; no selectors are used by the pages)."""
    out = {}
    key = None
    if not path.is_file():
        return out
    for line in path.read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        m = re.match(r"^([A-Za-z0-9_-]+)\s*=\s*(.*)$", line)
        if m:
            key = m.group(1)
            out[key] = m.group(2).strip()
        elif key and line[:1] in " \t":
            out[key] = (out[key] + " " + line.strip()).strip()
    return out


def locales(layers):
    """{lang: {key: text}} of the layers (later layers win) and {lang: {sheet: {id: name}}} of the game names."""
    texts, names = {}, {}
    for layer in layers:
        d = layer / "locales"
        if not d.is_dir():
            continue
        for f in sorted(d.glob("*.ftl")):
            texts.setdefault(f.stem, {}).update(load_ftl(f))
        for f in sorted(d.glob("game.*.toml")):
            lang = f.name.split(".")[1]
            doc = load_toml(f)
            for sheet, rows in doc.items():
                if sheet != "meta" and isinstance(rows, dict):
                    names.setdefault(lang, {}).setdefault(sheet, {}).update({str(k): v for k, v in rows.items()})
    return texts, names


def strat_chain(fight_dir, key):
    """[base ... key] strat documents (strats/<key>/strat.toml with `[strat].base`)."""
    chain, seen = [], set()
    while key and key not in seen:
        seen.add(key)
        p = fight_dir / "strats" / key / "strat.toml"
        if not p.is_file():
            break
        doc = load_toml(p)
        chain.insert(0, doc)
        key = doc.get("strat", {}).get("base")
    return chain


def merged_strat(fight_dir, key, phases):
    """Points, tables and steps per phase after inheritance: a key of the child replaces the whole key of its base,
    read in the frame of the section that wrote it (docs/tech/strats-and-names.md 1.1)."""
    chain = strat_chain(fight_dir, key)
    if not chain:
        return None
    head = chain[-1].get("strat", {})
    # the pack's `source` note (where the strat was transcribed from) is for its maintainers: no page shows it
    out = {"key": key, "label": head.get("label", key), "base": head.get("base"), "phases": {}}
    for ph in phases:
        points, tables, lists, steps, frame = {}, {}, {}, [], "xiv"
        for doc in chain:
            sec = doc.get(ph)
            if not isinstance(sec, dict):
                continue
            fr = sec.get("frame", frame)
            frame = fr
            for k, v in sec.get("points", {}).items():
                points[k] = {"frame": fr, "at": v}
            for k, v in sec.get("tables", {}).items():
                tables[k] = {"frame": fr, "rows": v}
            for k, v in sec.get("lists", {}).items():
                lists[k] = {"frame": fr, "items": v}
            if sec.get("step"):
                by_on = {(s.get("on"), json.dumps(s.get("when"), sort_keys=True)): s for s in steps}
                for s in sec["step"]:
                    by_on[(s.get("on"), json.dumps(s.get("when"), sort_keys=True))] = s
                steps = list(by_on.values())
        out["phases"][ph] = {"frame": frame, "points": points, "tables": tables, "lists": lists, "steps": steps}
    return out


def find_cli(explicit):
    if explicit:
        return Path(explicit)
    # the newest build of any profile: an older release build may not know a field the pack gained since
    found = [p for kind in ("release", "debug") for name in ("xivsim-cli.exe", "xivsim-cli")
             for p in ROOT.glob(f"target*/{kind}/{name}")]
    return max(found, key=lambda p: p.stat().st_mtime) if found else None


def run_reference(cli, pack_dir, strat, journal):
    """One clean full pull of the bots, journal written to `journal` (about 100 MB, removed by the caller)."""
    cmd = [str(cli), "run", str(pack_dir), "--full-pull", "--strat", strat, "--journal", str(journal), "--quiet"]
    r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, timeout=600)
    if r.returncode != 0 or not Path(journal).is_file():
        print(f"  reference run failed (exit {r.returncode}): {r.stderr.strip()[:300]}", file=sys.stderr)
        return False
    return True


def before_moves(fight_dir, strat, phases):
    """Keep the last frame before each LPDU move. Interpolating across a
    departure would show the party spreading before the stack resolves."""
    ticks = set()
    for phase in phases:
        path = fight_dir / "strats" / strat / "phases" / phase["id"] / "timeline.toml"
        # TEA schedules bot callbacks alongside the fight events. Keep its
        # Limit Cut and Nisi samples exactly as recorded by the old guide.
        if fight_dir.name == "tea" and phase["id"] != "p2":
            path = fight_dir / "phases" / phase["id"] / "timeline.toml"
        if path.is_file():
            for entry in load_toml(path).get("entry", []):
                if "t" in entry and entry["t"] > 0:
                    ticks.add((phase["journal_phase"], round(entry["t"] * 60) - 1))
    return ticks


def reduce_journal(path, strat, extra_ticks=()):
    """The journal of a full pull, reduced to what the pages use. Times: `t` = seconds in the phase, `pt` = seconds of
    the pull. Positions in game coordinates (x east, z south, centre of TEA (100, 100)), rounded to 0.1 y."""
    npcs, phases, casts, effects, statuses, marks, tethers, frames = {}, {}, [], [], [], [], [], []
    header, verdict, draws = {}, {}, {}
    npc_order = []
    # where everybody is as the journal goes: {id: [x, z, facing in compass degrees]}
    now, faces, npc_hp, open_status = {}, [], [], {}

    def spot(i):
        p = now.get(i)
        return [round(p[0], 2), round(p[1], 2), round(p[2])] if p else None

    def npc_index(i):
        if i not in npcs:
            npcs[i] = {"id": i, "name": i, "oid": None, "name_id": None, "hitbox": None}
        if i not in npc_order:
            npc_order.append(i)
        return npc_order.index(i)

    with open(path, encoding="utf-8") as f:
        for line in f:
            d = json.loads(line)
            ty = d.get("type")
            if ty == "tick":
                for e in d["ents"]:
                    now[e["id"]] = [e["x"], e["z"], e.get("face", 0)]
                ph = d.get("phase")
                if ph is not None:
                    p = phases.setdefault(ph, {"phase": ph, "pt0": round(d["pt"] - d["t"], 3), "end": d["t"]})
                    p["end"] = round(d["t"], 3)
                if d["f"] % FRAME_EVERY == 0 or (extra_ticks and (ph, round(d["t"] * 60)) in extra_ticks):
                    seats = {e["id"]: e for e in d["ents"]}
                    row = []
                    for r in ROLES:
                        e = seats.get(r)
                        row += [round(e["x"], 1), round(e["z"], 1), 1 if e.get("alive", True) else 0] if e else [0, 0, 0]
                    others = []
                    for e in d["ents"]:
                        if e["id"] in ROLES or not e.get("visible", True) or not e.get("alive", True):
                            continue
                        others += [npc_index(e["id"]), round(e["x"], 1), round(e["z"], 1), round(e.get("face", 0))]
                    frames.append([round(d["pt"], 2), ph, row, others])
                    faces.append([round(seats[r].get("face", 0)) if r in seats else 0 for r in ROLES])
            elif ty == "event":
                ev = d.get("ev")
                base = {"t": round(d["t"], 2), "pt": round(d["pt"], 2)}
                if ev == "rng_draw" and d.get("kind") == "choice":
                    # The full-pull header only lists P1. Later draws locate map effects
                    # that are absent from the NPC track, such as DSR's gaze on the wall.
                    draws[d["key"]] = d["result"]
                elif ev == "npc_spawned":
                    npcs[d["id"]] = {"id": d["id"], "name": d.get("name"), "oid": d.get("oid"), "name_id": d.get("name_id"), "hitbox": d.get("hitbox")}
                    now[d["id"]] = [d.get("x", 100.0), d.get("z", 100.0), d.get("face", 0)]
                elif ev == "npc_teleport":
                    now[d["id"]] = [d["x"], d["z"], d.get("face", now.get(d["id"], [0, 0, 0])[2])]
                elif ev == "hp":
                    npc_hp.append({**base, "id": d.get("id"), "pct": d.get("pct")})
                elif ev == "cast_started":
                    casts.append({**base, "src": d.get("src"), "aid": d.get("aid"), "cast": d.get("cast"), "tgt": d.get("tgt"), "from": spot(d.get("src"))})
                elif ev == "action_effect":
                    targets = d.get("targets", [])
                    effects.append({**base, "src": d.get("src"), "aid": d.get("aid"), "targets": targets, "pos": d.get("pos"),
                                    "from": spot(d.get("src")), "at": [spot(t) for t in targets]})
                elif ev == "status_added":
                    statuses.append({**base, "tgt": d.get("tgt"), "sid": d.get("sid"), "dur": d.get("dur")})
                    open_status[(d.get("tgt"), d.get("sid"))] = statuses[-1]
                elif ev in ("status_removed", "status_expired"):
                    s = open_status.pop((d.get("tgt"), d.get("sid")), None)
                    if s:
                        s["end"] = base["pt"]
                elif ev == "headmarker":
                    marks.append({**base, "tgt": d.get("tgt"), "icon": d.get("icon")})
                elif ev == "tether_created":
                    tethers.append({**base, "src": d.get("src"), "tgt": d.get("tgt"), "tether": d.get("tether")})
            elif ty == "header":
                header = d
            elif ty == "verdict":
                verdict = d
    # the phase of an event = the last phase started at or before its pull time
    order = sorted(phases.values(), key=lambda p: p["pt0"])
    def phase_of(pt):
        cur = order[0]["phase"] if order else None
        for p in order:
            if pt >= p["pt0"] - 0.01:
                cur = p["phase"]
        return cur
    for lst in (casts, effects, statuses, marks, tethers):
        for e in lst:
            e["phase"] = phase_of(e["pt"])
    return {
        "strat": strat,
        "draws": draws,
        "choices": [{"key": c.get("key"), "label": c.get("label"), "option": c.get("option"), "value": c.get("value")} for c in header.get("choices", [])],
        "clean": bool(verdict.get("clean")),
        "duration": verdict.get("pt"),
        "phases": order,
        "npcs": [npcs[i] for i in npc_order],
        "npc_names": {i: v for i, v in npcs.items()},
        "casts": casts,
        "effects": effects,
        "statuses": statuses,
        "headmarkers": marks,
        "tethers": tethers,
        "frame_dt": FRAME_EVERY / 60.0,
        "frames": frames,
        # facing of the 8 seats on each frame (compass degrees), and the HP changes of the enemies
        "faces": faces,
        "npc_hp": npc_hp,
    }


def run_bots(cli, pack_dir, strat, specs):
    """{view: [run, ...]} for the "optimal spot" of the analysis (`[[bots]]` of `analysis/<fight>.toml`): one run of
    `mech` per combination of the choices in `vary` (key = number of options). A run is a reduced journal of the
    mechanic (reduce_mechanic) plus the `values` it was forced to."""
    jobs = []
    for spec in specs:
        vary = spec.get("vary", {})
        for values in itertools.product(*[range(n) for n in vary.values()]):
            jobs.append((spec, dict(zip(vary, values))))

    def one(job):
        spec, forced = job
        with tempfile.TemporaryDirectory() as tmp:
            j = Path(tmp) / "mech.jsonl"
            cmd = [str(cli), "run", str(pack_dir), "--phase", f"p{spec['phase']}", "--mech", spec["mech"], "--strat", strat, "--journal", str(j), "--quiet"]
            for k, v in forced.items():
                cmd += ["--choice", f"{k}={v}"]
            r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, timeout=600)
            if not j.is_file():
                print(f"  bots {spec['view']} {forced} failed (exit {r.returncode}): {r.stderr.strip()[:200]}", file=sys.stderr)
                return None
            return {"values": forced, **reduce_mechanic(j)}

    out = {spec["view"]: [] for spec in specs}
    with ThreadPoolExecutor(max_workers=max(1, (os.cpu_count() or 2) // 2)) as pool:
        for (spec, forced), run in zip(jobs, pool.map(one, jobs)):
            if run is None:
                continue
            if not run["clean"]:
                print(f"  bots {spec['view']} {forced}: the run is NOT clean (dead: {run['dead']})", file=sys.stderr)
            out[spec["view"]].append(run)
    for view, runs in out.items():
        print(f"  bots {view}: {len(runs)} run(s), {sum(r['clean'] for r in runs)} clean")
    return out


def reduce_mechanic(path):
    """The journal of one mechanic, reduced: `effects` [t, action id, [seat index], source [x, z] | null], `statuses`
    [t, 1 added / 0 expired, seat index, status id], `frames` [t, [x, z, facing] x 8] on the tick before each of them
    (the places the hit was resolved from). t = seconds in the phase, facing in compass degrees."""
    seats = {r: i for i, r in enumerate(ROLES)}
    effects, statuses, frames, verdict = [], [], [], {}
    last = None
    with open(path, encoding="utf-8") as f:
        for line in f:
            if line.startswith('{"type":"tick"'):
                last = line
                continue
            d = json.loads(line)
            if d.get("type") == "verdict":
                verdict = d
            if d.get("type") != "event" or last is None:
                continue
            ev = d.get("ev")
            t = round(d.get("t", 0), 2)
            if ev == "action_effect" and d.get("src") not in seats:
                tick = json.loads(last)
                src = next(([round(e["x"], 2), round(e["z"], 2)] for e in tick["ents"] if e["id"] == d.get("src")), None)
                effects.append([t, d.get("aid"), [seats[s] for s in d.get("targets", []) if s in seats], src])
            elif ev in ("status_added", "status_expired") and d.get("tgt") in seats:
                tick = json.loads(last)
                statuses.append([t, 1 if ev == "status_added" else 0, seats[d["tgt"]], d.get("sid")])
            else:
                continue
            if frames and frames[-1][0] == t:
                continue
            ents = {e["id"]: e for e in tick["ents"]}
            row = []
            for r in ROLES:
                e = ents.get(r, {})
                row += [round(e.get("x", 0), 2), round(e.get("z", 0), 2), round(e.get("face", 0))]
            frames.append([t, row])
    return {"clean": bool(verdict.get("clean")), "dead": verdict.get("dead", []), "effects": effects, "statuses": statuses, "frames": frames}


def has_reference(path):
    """Does the data already written for a fight carry a reference run?"""
    try:
        return bool(json.loads(path.read_text(encoding="utf-8")).get("reference"))
    except (OSError, ValueError):
        return False


def build_phases(fight_dir, pack):
    phases = []
    for journal_phase, phase in enumerate(pack.get("phase", []), start=1):
        phase_id = phase["id"]
        number = re.fullmatch(r"p(\d+)", phase_id)
        doc = load_toml(fight_dir / phase["dir"] / "timeline.toml")
        starts = {s["key"]: s for s in doc.get("start", [])}
        entries = [{"t": e.get("t"), "call": e.get("call")} for e in doc.get("entry", []) if isinstance(e.get("t"), (int, float))]
        last = max([e["t"] for e in entries], default=0.0)
        mechs = []
        for m in doc.get("mechanic", []):
            st = starts.get(m.get("start"), {})
            mechs.append({"key": m["key"], "label": m.get("label", m["key"]), "start_key": m.get("start"),
                          "start": st.get("t", 0.0), "end": m.get("end", last + 0.5), "choices": m.get("choices", [])})
        phases.append({
            "id": phase_id,
            "number": int(number[1]) if number else None,
            "journal_phase": journal_phase,
            "label": phase["label"],
            "arena": phase.get("arena"),
            "starts": [{"key": s["key"], "label": s.get("label", s["key"]), "t": s.get("t", 0.0)} for s in doc.get("start", [])],
            "mechanics": mechs,
            "entries": entries,
        })
    return phases


def build_fight(packs, fight, out, cli, journal, want_reference):
    fight_dir = packs / fight
    pack = load_toml(fight_dir / "pack.toml")
    meta = pack.get("pack", {})
    layers = [packs / meta["base"]] if meta.get("base") else []
    layers.append(fight_dir)
    texts, names = locales(layers)
    # names of game ids real logs contain and the pack does not use (site/tools/gen_names.py); the pack's names win
    _, extra = locales([SITE / "analysis"])
    for lang, sheets in extra.items():
        for sheet, rows in sheets.items():
            names.setdefault(lang, {}).setdefault(sheet, {}).update({k: v for k, v in rows.items() if k not in names[lang][sheet]})
    ids = load_toml(fight_dir / "ids.toml") if (fight_dir / "ids.toml").is_file() else {}
    party = {}
    for layer in layers:
        p = layer / "party.toml"
        if p.is_file():
            for role, v in load_toml(p).get("role", {}).items():
                party.setdefault(role, {}).update({"job": v.get("job")})

    phases = build_phases(fight_dir, pack)
    phase_ids = [p["id"] for p in phases]

    strats = {}
    for key in meta.get("strats", []):
        # a strat that only inherits (a skeleton: nothing but its `[strat]` header) has no content of its own: the pages list
        # only the strats somebody really described
        chain = strat_chain(fight_dir, key)
        if chain and chain[-1].get("strat", {}).get("base") and not [k for k in chain[-1] if k != "strat"]:
            continue
        s = merged_strat(fight_dir, key, phase_ids)
        if s:
            strats[key] = s
    waymarks = {}
    wdir = fight_dir / "waymarks"
    if wdir.is_dir():
        for f in sorted(wdir.glob("*.json")):
            doc = json.loads(f.read_text(encoding="utf-8"))
            waymarks[f.stem] = {"name": doc.get("Name", f.stem),
                                "marks": {k: [v["X"], v["Z"]] for k, v in doc.items() if isinstance(v, dict) and v.get("Active", True)}}
    choices = load_toml(fight_dir / "choices.toml").get("choice", []) if (fight_dir / "choices.toml").is_file() else []
    rules_path = SITE / "analysis" / f"{fight}.toml"
    rules = load_toml(rules_path) if rules_path.is_file() else {}

    reference = None
    default_strat = meta.get("default_strat") or (meta.get("strats") or [None])[0]
    extra_ticks = before_moves(fight_dir, default_strat, phases) if default_strat else ()
    if journal:
        reference = reduce_journal(journal, default_strat, extra_ticks)
    elif want_reference and cli:
        with tempfile.TemporaryDirectory() as tmp:
            j = Path(tmp) / "reference.jsonl"
            print(f"  reference run: {cli.name} run {fight_dir.name} --full-pull --strat {default_strat}")
            if run_reference(cli, fight_dir, default_strat, j):
                reference = reduce_journal(j, default_strat, extra_ticks)
    elif want_reference:
        print("  no xivsim-cli found: no reference run (the strat viewer shows the tables only, the analysis has no timeline of casts)", file=sys.stderr)
    bots = run_bots(cli, fight_dir, default_strat, rules.get("bots", [])) if reference and cli else {}
    target = out / f"{fight}.json"
    if want_reference and not reference and has_reference(target):
        print(f"  {target.name} kept as it was: no new reference run (is xivsim-cli older than the pack? rebuild it, or "
              "pass --no-reference to write the data without one)", file=sys.stderr)
        return None

    doc = {
        "format": 1,
        "id": meta.get("id", fight),
        "name": meta.get("name", fight),
        "version": meta.get("version"),
        "territory": meta.get("territory"),
        "default_strat": default_strat,
        "roles": ROLES,
        "party": party,
        "phases": phases,
        "choices": [{"key": c["key"], "label": c.get("label"), "options": c.get("options", []), "default": c.get("default")} for c in choices],
        "strats": strats,
        "waymarks": waymarks,
        "ids": {"action": ids.get("action", {}), "status": {k: (v.get("ids") or [v.get("id")]) for k, v in ids.get("status", {}).items()},
                "npc": {k: {kk: vv for kk, vv in v.items() if kk in ("oid", "name_id", "name")} for k, v in ids.get("npc", {}).items()}},
        "texts": texts,
        "game_names": names,
        "rules": rules,
        "reference": reference,
        "bots": bots,
    }
    out.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"  {shown(target)}: {target.stat().st_size / 1e6:.2f} MB, {len(phases)} phases, {len(strats)} strats, reference: {'yes' if reference else 'no'}")
    return {"id": doc["id"], "name": doc["name"], "version": doc["version"], "default_strat": default_strat,
            "encounters": rules.get("fflogs", {}).get("encounters", []),
            "strats": [{"key": k, "label": v["label"]} for k, v in strats.items()],
            "phases": [{"id": p["id"], "number": p["number"], "journal_phase": p["journal_phase"],
                        "label": p["label"], "starts": p["starts"],
                        "mechanics": [{"key": m["key"], "label": m["label"]} for m in p["mechanics"]]} for p in phases],
            "names": {lang: t.get(doc["name"], doc["name"]) for lang, t in texts.items()},
            "reference": bool(reference)}


def export_help(out):
    """site/data/help.json (the key bindings and quoted labels of the Help page), read from the sources of the sim."""
    spec = importlib.util.spec_from_file_location("export_help", SITE / "tools" / "export_help.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    module.main(out)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--fights", default="tea,dsr", help="comma-separated pack ids (default: tea,dsr)")
    ap.add_argument("--packs", default=str(ROOT / "packs"))
    ap.add_argument("--out", default=str(SITE / "data"))
    ap.add_argument("--cli", default=os.environ.get("XIVSIM_CLI", ""))
    ap.add_argument("--journal", default="", help="use this full-pull journal instead of running the CLI (one fight)")
    ap.add_argument("--no-reference", action="store_true")
    a = ap.parse_args()
    packs, out = Path(a.packs), Path(a.out)
    export_help(out)
    cli = None if a.no_reference else find_cli(a.cli)
    index = []
    for fight in [f for f in a.fights.split(",") if f]:
        print(f"{fight}:")
        index.append(build_fight(packs, fight, out, cli, a.journal, not a.no_reference))
    if None in index:
        sys.exit("index.json left as it was: a fight could not be rebuilt")
    (out / "index.json").write_text(json.dumps({"format": 1, "fights": index}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{shown(out / 'index.json')} written")


if __name__ == "__main__":
    main()
