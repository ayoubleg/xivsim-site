// Real European DSR pulls, anonymized by site/tools/anonymize_pull.py.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SAMPLES } from '../public/js/samples.js';
import { playersOf, guessRoles, ROLES } from '../public/js/analysis.js';

const pulls = SAMPLES.dsr.map(([file]) => JSON.parse(fs.readFileSync(new URL(`../public/sample/${file}.json`, import.meta.url), 'utf8')));
const [clear, clean, ...wipes] = pulls;
const hits = (p, id) => p.events.damage.filter((e) => e.type === 'damage' && e.abilityGameID === id && p.players.includes(e.targetID));

test('DSR offers a full clear, a deathless checkpoint clear and three distinct wipes', () => {
  assert.deepEqual(pulls.map((p) => p.fight.kill), [true, true, false, false, false]);
  assert.equal(clean.events.deaths.length, 0);
  assert.deepEqual(wipes.map((p) => p.fight.phaseTransitions.at(-1).id), [3, 7, 8]); // P3, P6 and P7 after the checkpoint
  for (const [i, id] of [26395, 29739, 28209].entries()) assert.ok(wipes[i].events.deaths.some((e) => e.killingAbilityGameID === id));
  for (const p of pulls) {
    assert.equal(p.format, 'xivsim-fflogs-pull-1');
    assert.equal(p.fight.encounterID, 1076);
    assert.equal(playersOf(p).length, 8);
    assert.deepEqual(Object.values(guessRoles(p)).sort(), [...ROLES].sort());
    for (const key of ['casts', 'own', 'heals', 'damage', 'debuffs']) assert.ok(p.events[key].length, key);
    const invulns = p.events.own.filter((e) => e.abilityGameID);
    assert.ok(invulns.length && invulns.every((e) => e.type === 'cast' && [30, 43, 3638, 16152].includes(e.abilityGameID)));
    if (!p.fight.kill) assert.ok(p.events.deaths.some((e) => e.type === 'death' && p.players.includes(e.targetID)));
  }
});

test('DSR sample events use local IDs and expose only positions, facing and NPC health', () => {
  const fields = new Set(['type', 'timestamp', 'fight', 'abilityGameID', 'sourceInstance', 'targetInstance', 'duration',
    'stack', 'extraAbilityGameID', 'killerInstance', 'killingAbilityGameID', 'tick', 'sourceID', 'targetID', 'killerID',
    'packetID', 'sourceResources', 'targetResources']);
  for (const p of pulls) {
    assert.deepEqual(p.meta, { sample: true, code: null, fightId: 1, title: 'Sample pull (anonymized)', fightKey: 'dsr' });
    assert.equal(p.fight.startTime, 0);
    assert.equal(p.fight.id, 1);
    const actors = new Map(p.actors.map((a) => [a.id, a]));
    for (const [i, a] of p.actors.entries()) {
      assert.equal(a.id, i + 1);
      if (a.type === 'Player') {
        assert.equal(a.name, `Player ${a.id}`);
        assert.equal(a.gameID, 1000000 + a.id);
      }
      if (actors.get(a.petOwner)?.type === 'Player') assert.equal(a.name, 'Pet');
    }
    for (const events of Object.values(p.events)) for (const e of events) {
      assert.equal(e.fight, 1);
      assert.ok(e.timestamp >= 0 && e.timestamp <= p.fight.endTime);
      for (const k of Object.keys(e)) assert.ok(fields.has(k), k);
      for (const side of ['source', 'target', 'killer']) {
        const id = e[side + 'ID'];
        if (id !== undefined && id !== -1) assert.ok(actors.has(id));
        const npc = actors.get(id)?.type === 'NPC';
        for (const k of Object.keys(e[side + 'Resources'] || {})) {
          assert.ok(['x', 'y', 'facing'].includes(k) || (npc && ['hitPoints', 'maxHitPoints'].includes(k)), k);
        }
      }
    }
  }
});

test('each DSR sample puts prey north/south in Sanctity and opens P3 with Easthogg', () => {
  for (const p of pulls) {
    const prey = p.events.debuffs.filter((e) => e.type === 'applydebuff' && e.abilityGameID === 1000562).map((e) => e.targetID);
    const meteors = hits(p, 25575).filter((e) => prey.includes(e.targetID));
    assert.deepEqual(meteors.map((e) => Math.sign(e.targetResources.y - 10000)).sort(), [-1, 1]);
    assert.ok(meteors.every((e) => Math.abs(e.targetResources.x - 10000) < 200));
    assert.ok(hits(p, 26383)[0].targetResources.x < 10000);
    assert.ok(hits(p, 26384)[0].targetResources.x > 10000);
    const first = hits(p, 26388).slice(0, 5);
    assert.equal(first.length, 5);
    assert.ok(first.every((e) => e.targetResources.y < 10000));
  }
});

test('the full clear places the first beams north and the next south', () => {
  // A beam can hit the same player twice. Check each player's first impact, as in tools/fflogs/proof.py.
  const beams = hits(clear, 25303);
  const first = beams.filter((e, i) => beams.findIndex((x) => x.targetID === e.targetID) === i);
  assert.deepEqual(first.map((e) => Math.sign(e.targetResources.y - 10000)), [-1, -1, -1, -1, 1, 1, 1, 1]);
});

test('P4 orbs, Rewind baits, Vow and north/south Akh Afah agree on the clears and both late wipes', () => {
  for (const p of [clear, clean, wipes[1], wipes[2]]) {
    const roles = guessRoles(p);
    const order = (events) => events.map((e) => roles[e.targetID]);
    assert.equal(order(hits(p, 25369)).map((r) => r[0]).join(''), 'hhmmrrtt'.repeat(p === clear ? 2 : 1));
    const orbs = [...hits(p, 26817), ...hits(p, 26815)];
    assert.equal(new Set(orbs.map((e) => e.targetID)).size, 8);
    for (const e of orbs) assert.equal(e.targetResources.x > 10000, 'th'.includes(roles[e.targetID][0]));
    const vow = order(p.events.debuffs.filter((e) => e.type === 'applydebuff' && e.abilityGameID === 1002896));
    assert.match(vow.join(''), p !== wipes[1] ? /^[mr][12]t1t2m[12]([mr][12])?$/ : /^[mr][12]t1$/);
    const stacks = [...hits(p, 27970), ...hits(p, 27972)];
    assert.equal(stacks.length, p !== wipes[1] ? 16 : 8);
    for (const e of stacks) assert.equal(e.targetResources.y < 10000, roles[e.targetID].endsWith('1'));
  }
});

test('the checkpoint clear hands the last Vow back to the caster after Atonement wears off', () => {
  const roles = guessRoles(clean);
  const vows = clean.events.debuffs.filter((e) => e.abilityGameID === 1002896 && e.type === 'applydebuff');
  assert.deepEqual(vows.map((e) => roles[e.targetID]), ['r2', 't1', 't2', 'm1', 'r2']);
  const expires = clean.events.debuffs.find((e) => e.abilityGameID === 1002897
    && e.type === 'removedebuff' && e.targetID === vows[0].targetID);
  assert.ok(expires.timestamp < vows.at(-1).timestamp && expires.timestamp > vows.at(-2).timestamp);
});

for (const p of [clear, clean, wipes[2]]) test(`P7 Trinity rotation and 3/3/2 split on the ${p === clear ? 'full clear' : p === clean ? 'checkpoint clear' : 'enrage wipe'}`, () => {
  const roles = guessRoles(p);
  assert.deepEqual(hits(p, 28065).slice(0, 6).map((e) => roles[e.targetID]), ['m1', 'm2', 'r1', 'r2', 'h1', 'h2']);
  for (const [id, size] of [[29452, 3], [29453, 3], [29454, 2]]) {
    const targets = hits(p, id);
    assert.equal(targets.length, 3 * size);
    for (let i = 0; i < 3; i++) {
      const group = targets.slice(i * size, (i + 1) * size);
      assert.ok(group.at(-1).timestamp - group[0].timestamp < 1000);
      assert.equal(new Set(group.map((e) => e.targetID)).size, size);
      assert.ok(group.every((e) => roles[e.targetID].startsWith('t') === (id === 29454)));
    }
  }
});
