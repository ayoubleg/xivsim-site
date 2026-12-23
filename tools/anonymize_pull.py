"""Turns a saved FF Logs pull into a sample pull of the analysis page, without anything that names its players.

Usage: python -I site/tools/anonymize_pull.py <pull.json> <out name>
       (<pull.json>: a pull as site/public/js/fflogs.js builds it; writes site/public/sample/<out name>.json)

Everything is rebuilt from an allow list: actors are renumbered, players become "Player N", their pets "Pet", the report
code and title are dropped, times start at 0 and event fields not listed here (gear, health pools of the players, damage
numbers) are not copied.
"""
import json
import sys
import tomllib
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent
KINDS = ("casts", "own", "heals", "damage", "debuffs", "deaths", "edmg", "chakrams")
COPIED = ("type", "abilityGameID", "sourceInstance", "targetInstance", "duration", "stack", "extraAbilityGameID",
          "killerInstance", "killingAbilityGameID", "tick")
ACTORS = ("sourceID", "targetID", "killerID")


def player_positions(rows, side, players, keep_casts=()):
    """Keep track samples in order, and any casts needed to interpret a hit (even without a position)."""
    actor, resources = side + "ID", side + "Resources"
    for e in rows:
        if e.get(actor) not in players:
            continue
        if e.get("abilityGameID") in keep_casts:
            yield e
        elif (e.get(resources) or {}).get("x") is not None:
            yield {"timestamp": e["timestamp"], actor: e[actor], resources: e[resources]}


def anonymize(pull, fight_id):
    fight = pull["fight"]
    t0 = fight["startTime"]
    by_id = {a["id"]: a for a in pull["actors"]}
    players = [i for i in pull["players"] if i in by_id and by_id[i]["type"] == "Player"]
    ids = {old: new for new, old in enumerate(players, 1)}
    events = {k: pull["events"].get(k, []) for k in KINDS if k in pull["events"]}
    if fight_id == "dsr":
        # Preserve evidence of intentional double soaks. Damage done by players is used
        # for TEA's doll HP, which has no equivalent in DSR.
        with (SITE / "analysis" / "dsr.toml").open("rb") as f:
            invulns = set(tomllib.load(f)["fflogs"]["invulnerabilities"])
        events.pop("edmg", None)
        for key, side in (("own", "source"), ("heals", "target")):
            if key in events:
                events[key] = player_positions(events[key], side, players, invulns if key == "own" else ())

    def actor(old):
        if old not in by_id:
            return -1
        a = by_id[old]
        # a player who is not of this fight does not appear in it
        if a["type"] == "Player" and old not in ids:
            return -1
        if old not in ids:
            ids[old] = len(ids) + 1
            if a.get("petOwner") is not None:
                actor(a["petOwner"])
        return ids[old]

    packets, out = {}, {}
    for kind, lst in events.items():
        rows = []
        for e in lst:
            r = {"timestamp": e["timestamp"] - t0, "fight": 1}
            r.update({k: e[k] for k in COPIED if k in e})
            r.update({k: actor(e[k]) for k in ACTORS if k in e})
            if "packetID" in e:
                r["packetID"] = packets.setdefault(e["packetID"], len(packets) + 1)
            for side, who in (("sourceResources", "sourceID"), ("targetResources", "targetID")):
                res = e.get(side)
                if res:
                    keep = ["x", "y", "facing"]
                    if by_id.get(e.get(who), {}).get("type") == "NPC":
                        keep += ["hitPoints", "maxHitPoints"]
                    r[side] = {k: res[k] for k in keep if k in res}
            rows.append(r)
        out[kind] = rows

    actors = []
    for old, new in sorted(ids.items(), key=lambda kv: kv[1]):
        a = by_id[old]
        owner = a.get("petOwner")
        if a["type"] == "Player":
            name, game = f"Player {new}", 1000000 + new
        elif owner is not None and by_id.get(owner, {}).get("type") == "Player":
            name, game = "Pet", a.get("gameID") or 0
        else:
            name, game = a.get("name"), a.get("gameID") or 0
        actors.append({"id": new, "gameID": game, "name": name, "type": a["type"], "subType": a.get("subType"),
                       "petOwner": ids.get(owner)})

    used = {e.get(k) for lst in out.values() for e in lst for k in ("abilityGameID", "extraAbilityGameID", "killingAbilityGameID")}
    return {
        "format": pull["format"],
        "meta": {"sample": True, "code": None, "fightId": 1, "title": "Sample pull (anonymized)", "fightKey": fight_id},
        "fight": {"id": 1, "name": fight.get("name"), "encounterID": fight.get("encounterID"), "startTime": 0,
                  "endTime": fight["endTime"] - t0, "kill": fight.get("kill"), "lastPhase": fight.get("lastPhase"),
                  "fightPercentage": fight.get("fightPercentage"),
                  "phaseTransitions": [{"id": p["id"], "startTime": p["startTime"] - t0} for p in fight.get("phaseTransitions") or []]},
        "actors": actors,
        "players": [ids[i] for i in players],
        "abilities": [{"gameID": a["gameID"], "name": a["name"]} for a in pull["abilities"] if a["gameID"] in used],
        "events": out,
    }


def main():
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    # the fight of a sample is the first word of its name: tea-sample-wipe-p3 -> tea (public/js/samples.js lists it)
    doc = anonymize(json.loads(Path(sys.argv[1]).read_text(encoding="utf-8")), sys.argv[2].split("-")[0])
    out = SITE / "public" / "sample" / f"{sys.argv[2]}.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{out.relative_to(SITE)}: {out.stat().st_size / 1e6:.1f} MB, {len(doc['actors'])} actors, {len(doc['players'])} players")


if __name__ == "__main__":
    main()
