"""Prove the published DSR fixtures can be regenerated without real identities or a network call."""
import json
from pathlib import Path
import sys
import unittest

SITE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SITE / "tools"))
from anonymize_pull import anonymize


class DsrPrivacy(unittest.TestCase):
    def test_strip_report_fields_and_keep_replay_evidence(self):
        # Reconstruct a mock raw pull from each fixture with new IDs, times, names and
        # irrelevant private fields. Passing it through the real exporter must restore
        # every anonymised event, including positions, invulns and lethal tower packets.
        files = sorted((SITE / "public" / "sample").glob("dsr-sample*.json"))
        self.assertTrue(files)
        private = "private-test-value"
        offset = 12345678

        def renumber(actor_id):
            return actor_id + 500 if actor_id is not None and actor_id >= 0 else actor_id

        for file in files:
            with self.subTest(sample=file.name):
                original = file.read_bytes()
                raw = json.loads(original)
                raw["meta"].update(code=private, title=private, fightId=75, sample=False)
                fight = raw["fight"]
                fight.update(id=75, startTime=offset, endTime=fight["endTime"] + offset, guild=private)
                for transition in fight["phaseTransitions"]:
                    transition["startTime"] += offset
                ids = set(raw["players"])
                raw["players"] = [renumber(i) for i in raw["players"]]
                for actor in raw["actors"]:
                    if actor["id"] in ids:
                        actor.update(name=private, gameID=333000 + actor["id"], server=private, gear=[private])
                    if actor.get("petOwner") in ids:
                        actor["name"] = private
                    actor["id"] = renumber(actor["id"])
                    actor["petOwner"] = renumber(actor.get("petOwner"))
                raw["events"]["edmg"] = [{"timestamp": offset, "amount": 55, "type": private}]
                for kind, events in raw["events"].items():
                    for event in events:
                        event["timestamp"] += offset
                        event.update(fight=75, amount=555, sourceName=private)
                        if "packetID" in event:
                            event["packetID"] += 200000
                        for side in ("target", "source", "killer"):
                            key = side + "ID"
                            if key not in event:
                                continue
                            if event[key] in ids and side + "Resources" in event:
                                event[side + "Resources"].update(hitPoints=55555, maxHitPoints=99999, gear=private)
                            event[key] = renumber(event[key])
                        if kind in ("own", "heals") and "abilityGameID" not in event:
                            event.update(abilityGameID=999999, type="cast" if kind == "own" else "heal")
                clean = anonymize(raw, "dsr")
                self.assertNotIn(private, json.dumps(clean))
                expected = json.loads(original)
                self.assertEqual(set(clean), set(expected))
                for key in expected:
                    self.assertTrue(clean[key] == expected[key], f"{file.name}: changed {key}")


if __name__ == "__main__":
    unittest.main()
