// Run after site/build.py. The five pulls are anonymised EU LPDU examples. Boundary
// cases below use artificial event fragments, never an additional unverified report.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { analyze, guessRoles, hits, journalPhase, locateEvent, swapSeat, syncPhases } from '../public/js/analysis.js';

const read = (file) => JSON.parse(fs.readFileSync(new URL(file, import.meta.url), 'utf8'));
const fight = read('../data/dsr.json');
const samples = ['', '-wipe-1', '-wipe-2', '-clean', '-enrage'].map((suffix) => read(`../public/sample/dsr-sample${suffix}.json`));
const [clear, dive, wroth, clean, enrage] = samples.map((s) => analyze(s, fight));
const fails = (r) => r.findings.filter((x) => x.sev === 'fail');
const entry = (r, aid) => fails(r).find((f) => f.aid === aid);
const phases = (rows) => rows.filter((x) => x.offset !== null).map((x) => journalPhase(fight, x.phase).id);

test('DSR rules reference pack actions, statuses and localised explanations', () => {
  assert.equal(fight.reference.strat, 'lpdu');
  assert.deepEqual(fight.rules.fflogs.encounters, [1065, 1076]);
  const ids = new Set(Object.values(fight.ids.action));
  for (const rule of fight.rules.rule) {
    assert.ok(['no_hit', 'targets', 'fail_action', 'repeat_hit', 'expiry', 'status_cap'].includes(rule.kind));
    if (rule.kind === 'repeat_hit') assert.ok(rule.window_ms > 0);
    if (rule.kind === 'targets') assert.ok(rule.min || rule.max);
    if (rule.kind === 'expiry' || rule.when_status) assert.ok(fight.ids.status[rule.status ?? rule.when_status]?.length);
    for (const s of rule.statuses || []) assert.ok(fight.ids.status[s]?.length);
    for (const l of ['en', 'fr', 'de', 'ja']) {
      if (rule.pack_text) assert.ok(fight.texts[l][rule.pack_text], `${l} ${rule.pack_text}`);
      if (rule.kind !== 'expiry') {
        for (const aid of [fight.ids.action[rule.action], ...(rule.also || [])]) {
          assert.ok(ids.has(aid), rule.action);
          assert.ok(fight.game_names[l].Action[aid], `${l} #${aid}`);
        }
      }
    }
  }
});

test('full LPDU pull: eight clocks, early prison, no false positives in the last two phases', () => {
  assert.deepEqual(phases(clear.sync), ['p1', 'p2', 'p3', 'p4', 'intermission', 'p5', 'p6', 'p7']);
  assert.ok(clear.sync.every((p) => p.matched >= 3 && p.matched <= p.casts));
  assert.equal(clear.summary.lastPhase, 8);
  assert.equal(clear.summary.deaths, 4);
  assert.equal(clear.summary.kill, true);
  assert.ok(clear.summary.hasPositions && clear.positions.length > 0);
  const local = (t) => locateEvent(fight, clear.sync, t);
  assert.equal(local(44.75).mech, 'slash');
  assert.equal(local(110).mech, 'pure_of_heart');
  assert.equal(local(151.25).phase, 1);
  assert.equal(local(151.26).phase, 2);
  assert.equal(local(341.411 + 95).mech, 'towers4');
  assert.equal(local(555).mech, 'rewind');
  assert.equal(entry(clear, 25303)?.kind, 'repeat_hit');
  assert.equal(entry(clear, 25304)?.phase, 1);
  assert.deepEqual(fails(clear).filter((x) => x.aid === 25553).map((x) => x.phase), [6]);
  assert.equal(fails(clear).filter((x) => x.aid === 25311).length, 2);
  assert.ok(!fails(clear).some((x) => x.phase >= 7 || [26971, 26396, 25541].includes(x.aid)));
  assert.equal(clear.findings.filter((x) => x.kind === 'death' && !x.aid).length, 1);
});

test('deathless EU LPDU checkpoint clear has no failed rules', () => {
  assert.deepEqual(phases(clean.sync), ['p2', 'p3', 'p4', 'intermission', 'p5', 'p6', 'p7']);
  assert.ok(clean.summary.kill && clean.summary.hasPositions);
  assert.equal(clean.summary.deaths, 0);
  assert.deepEqual(fails(clean), []);
});

test('LPDU parties inferred from P2 can be corrected without changing any verdict', () => {
  assert.equal(clear.roles[7], 't1'); // first P1 shield bash actually went to OT
  assert.deepEqual(clear.roles, dive.roles);
  assert.equal(wroth.roles[6], 'm1');
  const seats = swapSeat(wroth.roles, 6, 'm2');
  assert.equal(seats[5], 'm1');
  assert.equal(seats[6], 'm2');
  assert.equal(wroth.roles[6], 'm1');
  assert.deepEqual(analyze(samples[2], fight, seats).findings, wroth.findings);
  assert.deepEqual(swapSeat(seats, 6, 'm1'), wroth.roles);
  assert.equal(swapSeat(seats, 6, 'invalid'), seats);
  const [p] = samples;
  const without = (id) => ({ ...p, events: { ...p.events, damage: p.events.damage.filter((e) =>
    e.abilityGameID !== 25549 || (e.targetID !== id && e.timestamp < p.fight.phaseTransitions[2].startTime)) } });
  assert.equal(guessRoles(without(7))[7], 't2'); // incomplete wave, fall back to jobs
  const later = { ...p, events: { ...p.events, damage: p.events.damage.filter((e) => e.timestamp > 500000) } };
  assert.equal(guessRoles(later)[7], 't2');
});

test('P2 checkpoint through P3: one unsoaked tower, six KO, then an undersized Eye stack', () => {
  assert.deepEqual(phases(dive.sync), ['p2', 'p3']);
  assert.equal(dive.summary.deaths, 8);
  assert.deepEqual(fails(dive).map((x) => [x.phase, x.mech, x.kind, x.aid]), [
    [3, 'dive', 'fail_action', 26395], [3, 'dive', 'targets', 26388],
  ]);
  assert.equal(entry(dive, 26395).targets.length, 8);
  assert.equal(entry(dive, 26388).count, 2);
});

test('P6 wipe: distinguish Rewind, Wrath, uncleaned Doom and Wroth', () => {
  assert.deepEqual(phases(wroth.sync), ['p2', 'p3', 'p4', 'intermission', 'p5', 'p6']);
  assert.equal(wroth.summary.deaths, 11);
  assert.equal(entry(wroth, 25580)?.mech, 'rewind');
  assert.equal(entry(wroth, 25306)?.mech, 'wrath');
  assert.equal(wroth.findings.find((x) => x.kind === 'death' && x.aid === 25306)?.mech, 'wrath');
  assert.deepEqual(fails(wroth).filter((x) => x.expired).map((x) => [x.sid, x.phase, x.mech]), [[2976, 6, 'death']]);
  assert.equal(entry(wroth, 27967)?.mech, 'wroth');
  assert.equal(entry(wroth, 29739)?.phase, 7);
  assert.equal(entry(wroth, 29741)?.kind, 'fail_action');
  assert.ok(!fails(wroth).some((x) => x.aid === 25553 || x.aid === 25554));
});

test('P7 wipe: Morn Afah reports the missed wave once, with no individual fault on a lethal soak', () => {
  assert.deepEqual(phases(enrage.sync), phases(clean.sync));
  assert.equal(enrage.summary.kill, false);
  const last = enrage.findings.filter((x) => x.mech === 'morn');
  assert.deepEqual(last.filter((x) => x.sev !== 'death').map((x) => [x.pt, x.kind, x.player, x.aid]),
    [[225.79, 'fail_action', null, 28209]]);
  assert.equal(new Set(last.filter((x) => x.sev === 'death').map((x) => x.player)).size, 8);
});

test('phase-exclusive casts recover the checkpoints even without phaseTransitions', () => {
  for (const sample of samples) {
    const normal = syncPhases(sample, fight).phases;
    const fallback = syncPhases({ ...sample, fight: { ...sample.fight, phaseTransitions: [] } }, fight).phases;
    assert.deepEqual(phases(fallback), phases(normal));
    for (const [i, p] of normal.entries()) if (p.offset !== null) assert.ok(Math.abs(fallback[i].offset - p.offset) < 1);
  }
});

// All timestamps below are absolute report milliseconds with a non-zero report origin.
const origin = 128000;
const pull = (phase, events, transitions = [[phase, 0]]) => ({
  actors: ['Warrior', 'Paladin', 'Scholar', 'WhiteMage', 'Monk', 'Ninja', 'Bard', 'Summoner'].map((subType, i) => ({
    type: 'Player', id: i + 1, subType, name: `Player ${i + 1}`,
  })),
  fight: { startTime: origin, endTime: origin + 900000, phaseTransitions: transitions.map(([id, t]) => ({ id, startTime: origin + t })) },
  events,
});
const hit = (t, aid, targetID = 5, packetID, type = 'calculateddamage') => ({
  type, abilityGameID: aid, timestamp: origin + t, sourceID: 55, targetID, packetID,
});
const status = (t, sid, targetID = 5, type = 'applydebuff') => hit(t, 1000000 + sid, targetID, undefined, type);
const cast = (t, aid, type = 'begincast') => hit(t, aid, 55, undefined, type);
const probe = (phase, events) => fails(analyze(pull(phase, events), fight));

test('no cast data: keep the FF Logs boundary including a long pause and duplicate phase at zero', () => {
  const x = pull(2, {}, [[1, 0], [2, 0], [5, 300000], [6, 740000], [7, 890000]]);
  const rows = syncPhases(x, fight).phases;
  assert.deepEqual(phases(rows), ['p2', 'intermission', 'p5', 'p6']);
  assert.equal(locateEvent(fight, rows, 739.999).phase, 5);
  assert.equal(locateEvent(fight, rows, 740).phase, 6);
  assert.equal(locateEvent(fight, rows, 765).mech, 'wrath');
});

test('identical damage packets, safe gazes, an interrupted Pierce and unidentifiable concurrent towers do not fail', () => {
  const damage = [hit(12000, 25553, 5, null, 'damage'), hit(14000, 25554, 6, undefined, 'damage')];
  assert.deepEqual(probe(2, { damage }), []);
  assert.deepEqual(probe(5, { casts: [cast(58320, 26971)] }), []);
  assert.equal(probe(5, { casts: [cast(58320, 26971), cast(65000, 26971, 'cast')] })[0].aid, 26971);
  const echoes = [hit(1000, 25311, 5, 1), hit(1100, 25311, 5, 1, 'damage')];
  assert.equal(hits(pull(1, { damage: echoes })).length, 1);
  assert.deepEqual(probe(1, { damage: echoes }), []);
  assert.deepEqual(probe(3, { damage: [hit(77000, 26392)] }), []);
  assert.equal(probe(3, { damage: [hit(77000, 26392, 3, 10)] })[0].count, 1);
});

test('prior debuffs are required for conditional hits, including swaps and both Cauterize lanes', () => {
  assert.equal(probe(4, { damage: [hit(49000, 26820, 5, 1)], debuffs: [status(41000, 3131)] })[0].sid, 3131);
  const damage = [hit(151000, 27966), hit(151000, 27967, 6)];
  assert.deepEqual(probe(7, { damage, debuffs: [status(138000, 2899), status(138000, 2898, 6)] }), []);
  assert.deepEqual(probe(7, { damage, debuffs: [status(138000, 2898), status(138000, 2899, 6)] }).map((x) => x.sid), [2898, 2899]);
  assert.equal(probe(7, { damage: [hit(59000, 27953)], debuffs: [status(51000, 2897)] })[0].kind, 'status_hit');
  assert.deepEqual(probe(7, { damage: [hit(59000, 27953)], debuffs: [status(59000, 2897)] }), []);
  assert.equal(probe(8, { damage: [hit(40000, 28065)], debuffs: [status(19000, 2940)] })[0].sid, 2940);
  assert.deepEqual(probe(8, { damage: [hit(40000, 28065)], debuffs: [status(19000, 2940), status(35000, 2940, 5, 'removedebuff')] }), []);
});

test('invulnerability belongs to the tank who cast it and does not excuse a party member', () => {
  const damage = [hit(84000, 26396, 1, 10), hit(84000, 26396, 1, 11)];
  const immune = { ...cast(80000, 43, 'cast'), sourceID: 1 };
  assert.equal(probe(3, { damage })[0].kind, 'repeat_hit');
  assert.deepEqual(probe(3, { damage, own: [immune] }), []);
  assert.equal(probe(3, { damage, own: [{ ...immune, sourceID: 2 }] })[0].kind, 'repeat_hit');
  assert.equal(probe(3, { damage: [hit(84000, 26396, 5, 10)], own: [immune] })[0].kind, 'hit');
  const actual = [...damage, hit(85100, 26396, 1, 10, 'damage'), hit(85100, 26396, 1, 11, 'damage')];
  assert.deepEqual(probe(3, { damage: actual, own: [{ ...immune, timestamp: origin + 84500 }] }), []);
  assert.equal(probe(3, { damage: actual, own: [{ ...immune, timestamp: origin + 85200 }] })[0].kind, 'repeat_hit');
});

test('P7 resolves real Exaflare hits and failed towers, never ordinary Gigaflare proximity damage', () => {
  const damage = [hit(12000, 28060), hit(15000, 28061), hit(33000, 28056), hit(58000, 28058)];
  assert.deepEqual(probe(8, { damage }).map((x) => [x.mech, x.aid]), [['exa1', 28060], ['exa1', 28061], ['akh1', 28056]]);
});

test('a cast-only empty tower still counts if anyone is alive', () => {
  const casts = [cast(225000, 28209, 'cast'), cast(225010, 28209, 'cast')];
  const deaths = Array.from({ length: 8 }, (_, i) => hit(223000, 29455, i + 1, undefined, 'death'));
  assert.deepEqual(probe(8, { casts, deaths }), []);
  assert.deepEqual(probe(8, { casts, deaths: deaths.slice(1) }).map((q) => q.aid), [28209]);
});

test('only consecutive Sacred Severs within two seconds and an explicit third Trinity charge fail', () => {
  const severs = (gap) => probe(2, { damage: [0, gap].flatMap((t, i) => [1, 2, 3, 4].map((p) => hit(111000 + t, 25571, p, i + 1))) });
  assert.equal(severs(1999).length, 4);
  assert.deepEqual(severs(2000), []);
  const add = (t, stack) => ({ ...status(t, 3135, 1, 'applydebuffstack'), extraAbilityGameID: 28064, stack });
  const result = probe(8, { debuffs: [add(19000, 2), add(23000, 3)] });
  assert.deepEqual(result.map((x) => [x.aid, x.sid, x.count]), [[28064, 3135, 3]]);
  const both = { ...add(23000, 3), extraAbilityGameID: 28065 };
  assert.equal(probe(8, { debuffs: [both, { ...both, abilityGameID: 1003136 }] }).length, 1);
});
