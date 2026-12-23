import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { simRoot } from './lib/simroot.mjs';
import test from 'node:test';
import { analyze, guessRoles } from '../public/js/analysis.js';
import { reportGroups } from '../public/js/analysis-source.js';
import { analyse } from '../public/js/phases.js';
import { replayMoments } from '../public/js/dsr.js';
import { COMET_SPACING, traceComets } from '../public/js/dsr-comets.js';
import { assignDives, baitAt, diveCasts, DIVE_OFFSET, TOWER_RADIUS } from '../public/js/dsr-dive.js';
import { diveFacingOk, gradeDrops, measureDrop, WHEEL_RADIUS, ODD_RADIUS, EVEN_RADIUS } from '../public/js/dsr-placement.js';
import { assignMeteors, meteorSeats } from '../public/js/dsr-lpdu.js';
import { cometMap } from '../public/js/dsr-review.js';
import { meteorChoice, towerPackets } from '../public/js/dsr-towers.js';
import { statusBadge } from '../public/js/status-badge.js';

const read = (file) => fs.readFileSync(new URL(file, import.meta.url), 'utf8');
const pack = file => fs.readFileSync(path.join(simRoot(), 'packs/dsr', file), 'utf8');
const fight = JSON.parse(read('../data/dsr.json'));
const sample = (name) => {
  const p = JSON.parse(read(`../public/sample/dsr-sample${name}.json`));
  return analyse(p, fight, analyze(p, fight));
};
const clean = sample('-clean'), wipe = sample('-wipe-1');
const find = (views, type) => views.find((v) => v.review?.type === type);

test('DSR seats keep the pack’s caster split when PCT has the lower actor ID', () => {
  const actors = ['Pictomancer','BlackMage','Machinist','Viper','Warrior','Paladin','Astrologian','Sage']
    .map((subType, i) => ({ id: i + 1, type: 'Player', subType }));
  const roles = guessRoles({ fight: { encounterID: 1076 }, actors, events: {} });
  assert.equal(roles[1], 'm2');
  assert.equal(roles[2], 'r2');
});
const hour = (n, players = [], r = 18) => ({ at: [100 + r * Math.sin(n * Math.PI / 6),
  100 - r * Math.cos(n * Math.PI / 6)], players });

test('P2–3 use the pack distances and complete sets, with flexible front towers', () => {
  for (const [phase, key, value] of [[2, 'COMET_MIN_SPACING', COMET_SPACING], [3, 'DIVE_OFFSET', DIVE_OFFSET], [3, 'TOWER_R', TOWER_RADIUS], [3, 'WHEEL_R', WHEEL_RADIUS]]) {
    const source = pack(`phases/p${phase}/params.toml`);
    assert.equal(Number(source.match(new RegExp('^' + key + ' *= *([0-9.]+)', 'm'))[1]), value);
  }
  const strat = pack('strats/lpdu/strat.toml');
  for (const [key, radius] of [['EVEN_R', EVEN_RADIUS], ['ODD_R', ODD_RADIUS]]) {
    assert.equal(Number(strat.match(new RegExp('^' + key + ' *= *([0-9.]+)', 'm'))[1]), radius);
  }
  const strength = find(clean, 'strength').review.wave;
  assert.equal(strength.towers.filter((t) => t.expected?.length === 1).length, 3);
  assert.equal(strength.towers.filter((t) => t.group?.length === 3).length, 3);
  const review = find(clean, 'meteors').review;
  for (const wave of [review.wave, review.second]) {
    assert.equal(wave.occupied, 8);
    assert.equal(new Set(wave.towers.flatMap((t) => t.expected || [])).size, 8);
  }
  assert.equal(review.drops.length, 14);
  assert.equal(review.impacts.length, 0);
  const map = cometMap(review, { parts: [review.second.step] }, true);
  const timeline = replayMoments(find(clean, 'meteors').steps);
  assert.ok(timeline.filter((m) => m.parts.some((s) => s.aid === 25577))
    .every((m) => !m.parts.some((s) => s.aid === 25308 || s.aid === 25578)));
  assert.equal(map.match(/data-drop/g).length, 14);
  assert.equal(map.match(/r="5"/g).length, 14);
  assert.doesNotMatch(cometMap(review, { parts: [review.second.step] }, false), /r="5"/);
});

test('Opposite Prey pair takes precedence over a cardinal, incomplete casts stay undecided', () => {
  const ts = [hour(11, [1]), hour(7, [2]), hour(5, [8]), hour(2), hour(3), hour(10), hour(1.5, [], 6), hour(4.5, [], 6)];
  const pair = meteorChoice(ts, [1, 2]);
  assert.deepEqual(pair.actual, { n: 11, s: 7, gap: 120 });
  assert.deepEqual(pair.best, { n: 11, s: 5, gap: 180 });
  assert.equal(meteorChoice(ts.slice(0, 7), [1, 2]).best, null);
  const roles = { 1:'t1', 2:'t2', 3:'h1', 4:'h2', 5:'m1', 6:'m2', 7:'r1', 8:'r2' };
  assignMeteors(ts, meteorSeats(roles, [1,2]), pair.best);
  assert.deepEqual(ts.slice(0, 3).map((t) => t.expected[0]), [1, 8, 2]);
  assert.deepEqual(ts[1].players, [2]);
  const forced = [...ts.slice(0, 2), hour(8), ...ts.slice(3)];
  assert.equal(meteorChoice(forced, [1,2]).best.gap, 120);
  const card = [...ts.slice(0, 1), hour(6), ...ts.slice(2)];
  assert.equal(meteorChoice(card, [1,2]).best.s, 5);
  assert.deepEqual(meteorSeats(roles, [3,4]).filter((p) => p.prey).map((p) => p.card), [0,2]);
});

test('Tower occupants use packet IDs and do not duplicate damage events', () => {
  const cast = { type: 'cast', sourceID: 100, sourceResources: { x: 10000, y: 8200 }, packetID: 1 };
  const damage = { ...cast, type: 'damage', packetID: 2, targetID: 4 };
  const towers = towerPackets([cast, { ...cast, packetID: 2, sourceResources: { x: 10000, y: 11800 } },
    damage, { ...damage, type: 'calculateddamage' }]);
  assert.deepEqual(towers.map((t) => t.players), [[], [4]]);
});

test('A jump without a named target can use a unique marked victim, never another clipped player', () => {
  const cast = { type: 'cast', packetID: 8 };
  const hit = { type: 'calculateddamage', packetID: 8, targetID: 1, targetResources: { x: 9300, y: 10000 } };
  const events = [cast, hit, { ...hit, targetID: 2 }, { ...hit, targetID: 3, packetID: 9 }];
  const all = new Set([1, 2, 3]);
  assert.deepEqual(diveCasts(events, all, all), []);
  const [leap] = diveCasts(events, all, new Set([1, 3]));
  assert.equal(leap.id, 1);
  assert.equal(leap.estimated, true);
  const plant = [{ jumpPacket: 8, player: 1, at: [93,100] }];
  const centred = [{ ...cast, abilityGameID: 26382 }, hit, { ...hit, targetID: 2, targetResources: { x: 9700, y: 10000 } }];
  const [picked] = diveCasts(centred, all, all, plant);
  assert.equal(picked.id, 1);
  assert.equal(picked.estimated, true);
  centred[2].targetResources.x = 9350;
  assert.deepEqual(diveCasts(centred, all, all, plant), []);
});

test('A close pair alone cannot create a Holy Impact. The later cast identifies the two drops', () => {
  const a = { at: [100,82], source: '7/1' }, b = { at: [104,82], source: '7/2' };
  const start = { aid: 29564, ts: 0 };
  const steps = [start, { aid: 25577, ts: 1420, cometPoints: [a] }, { aid: 25577, ts: 2840, cometPoints: [b] }];
  const run = () => traceComets(steps, [hour(12,[1])], [{id:1}]);
  assert.equal(run().impacts.length, 0);
  const impact = { aid: 25578, ts: 4940, cometPoints: [a, b] };
  steps.push(impact);
  const result = run();
  assert.equal(result.impacts.length, 1);
  assert.equal(result.impacts[0].gap, 4);
  assert.equal(result.impacts[0].b.previous, result.impacts[0].a);
  b.at[0] = 105;
  assert.equal(run().impacts.length, 0);
});

test('Dive waves retain 3/2/3 owners and recorded soaks separately, including a delayed wipe', () => {
  const w = find(clean, 'dive').review.waves;
  assert.deepEqual(w.map((x) => x.towers.length), [3,2,3]);
  for (const wave of w) {
    assert.equal(new Set(wave.towers.map((t) => t.dropper)).size, wave.total);
    assert.equal(wave.line.beams.length, wave.total);
    assert.equal(wave.towers.filter((t) => t.beam).length, wave.total);
  }
  const v = find(wipe, 'dive'), missed = v.review.waves[1];
  assert.equal(missed.towers.filter((t) => t.empty).length, 1);
  assert.ok(missed.step.ts < missed.blast.ts && missed.blast.ts < missed.death.ts);
  const moments = replayMoments(v.steps);
  assert.ok(moments.every((s) => s.aid !== 'death'));
  assert.ok(moments.find((m) => m.parts.includes(missed.blast)).rows.some((r) => r.died));
  assert.equal(moments.flatMap((m) => m.parts).length, v.steps.length);
  assert.equal(find(clean, 'four').review.wave.correctCount, 4);
});

test('Arrow placement uses the resolved tower, even if the facing in the log was stale', () => {
  const jump = { ts: 1, jumps: [{ id: 1, at:[93,100], facing: Math.PI }, { id: 2, at:[107,100], facing:0 }] };
  const w = { number:1, jump, divers:[{id:1,arrow:2756},{id:2,arrow:2757}], towers:[{at:[107,100]},{at:[93,100]}] };
  const waves = [w, {number:2,divers:[]}, {number:3,divers:[]}];
  assignDives(waves, [jump]);
  assert.equal(w.divers[0].recorded, 180);
  assert.deepEqual(w.divers.map((p) => p.angle), [0,0]);
  assert.deepEqual(w.divers.map((p) => p.facingOk), [true,true]);
  w.towers[0].at = [79,100];
  assignDives(waves, [jump]);
  assert.equal(w.divers[0].angle, 180);
  assert.equal(w.divers[0].facingOk, false);
  assert.ok(w.divers[0].misplaced);
  assert.ok(w.towers[0].planned.at[0] > 100);
});

test('Facing is only rated on arrows, from the LPDU spot, for both jump directions', () => {
  for (const n of [1,2,3]) {
    assert.equal(diveFacingOk(n, 2755, 0), null);
    for (const arrow of [2756,2757]) {
      assert.equal(diveFacingOk(n, arrow, null), null);
      assert.equal(diveFacingOk(n, arrow, 0), true);
      assert.equal(diveFacingOk(n, arrow, Math.PI), false);
      for (const sign of [-1,1]) {
        assert.equal(diveFacingOk(n, arrow, sign * .1), true);
        assert.equal(diveFacingOk(n, arrow, sign * .4), false);
      }
    }
  }
});

test('Dive checks the actual sector, the landing point and both sides of the wheel independently', () => {
  for (const n of [1, 3]) {
    for (const [d, inside, outside] of [[2.9,true,false], [3,true,false], [3.1,true,true],
      [7,true,true], [12.9,true,true], [13,false,true], [13.1,false,true]]) {
      const p = measureDrop(n, [100, 100 + d], 'S', 2755);
      assert.equal(p.inside, inside);
      assert.equal(p.outside, outside);
      if (!inside || !outside) assert.ok(p.failed);
    }
    // Both sides are accessible but the centre is in the wrong octant.
    const diagonal = measureDrop(n, [106, 103], 'E', 2756);
    assert.ok(diagonal.inside && diagonal.outside && diagonal.gap < 5 && diagonal.failed);
    assert.equal(measureDrop(n, [107.3,100], 'E', 2756).gap, 0);
    const free = gradeDrops(n, [[93,100], [100,107], [94,100]].map((at) => ({ at, arrow: 2755 })));
    assert.equal(free.filter((p) => p.failed).length, 1);
    assert.equal(new Set(free.map((p) => p.expected)).size, 3);
  }
  const [nw, ne] = gradeDrops(2, [{at:[90,90]}, {at:[107,93]}]);
  assert.deepEqual([nw.expected, ne.expected], ['NW','NE']);
  assert.ok(!nw.failed && !ne.failed);
  assert.equal(nw.inside, null);
  assert.equal(nw.outside, null);
  assert.ok(measureDrop(2, [100,91], 'W', 2755).failed);
});

test('A covered centre drop counts once against its jumper at the jump, even with 3/3 soaks', () => {
  const pull = JSON.parse(read('../public/sample/dsr-sample-clean.json'));
  const cleanResult = analyze(pull, fight);
  assert.equal(cleanResult.placements.length, 8);
  assert.ok(cleanResult.placements.every((p) => !p.failed));
  const sample = cleanResult.placements.find((p) => p.number === 3 && p.expected === 'S');
  const tower = pull.events.casts.find((e) => e.packetID === sample.packet);
  const jump = pull.events.casts.find((e) => e.packetID === sample.jumpPacket);
  tower.sourceResources = { ...tower.sourceResources, x: 9967, y: 10075 };
  jump.targetResources = { ...jump.targetResources, x: 9967, y: 10089 };
  const result = analyze(pull, fight);
  const findings = result.findings.filter((f) => f.kind === 'tower_placement');
  assert.equal(result.summary.fails, cleanResult.summary.fails + 1);
  assert.equal(findings.length, 1);
  const [f] = findings;
  assert.equal(f.player, jump.targetID);
  assert.equal(f.aid, jump.abilityGameID);
  assert.equal(f.placement.gap.toFixed(2), '5.96');
  assert.equal(f.placement.actual, 'C');
  assert.equal(f.placement.outside, false);
  const v = find(analyse(pull, fight, result), 'dive');
  const wave = v.review.waves[2];
  assert.equal(wave.correctCount, 3);
  assert.equal(wave.towers.filter((t) => !t.placement.failed).length, 2);
  const t = wave.towers.find((t) => t.placement.failed);
  assert.equal(t.dropper, f.player);
  assert.ok(!t.players.includes(f.player));
  assert.ok(v.steps.some((s) => s.findings.includes(f) && s.rows.find((r) => r.id === f.player).bad));
});

test('Geirskogul needs a distinct aligned candidate at cast start, not a later victim', () => {
  const pts = [[107,100],[108,100]];
  const ctx = { mine:new Set([1,2]), players:[1,2], deaths:[], where:(id) => ({at:pts[id-1]}) };
  const pick = () => baitAt(ctx,[105,100],0,{timestamp:1});
  assert.equal(pick().id,1);
  pts[0] = [107.9,100];
  assert.equal(pick(),null);
  pts[0] = [104,100];
  assert.equal(pick(),null);
});

test('Report groups separate incomplete parties. Status labels are accessible and escaped', () => {
  const base = { pack:{id:'dsr'}, lastPhase:2, partySize:8 };
  const groups = reportGroups([base,{...base,partySize:2},{...base,lastPhase:3}]);
  assert.deepEqual([...groups.keys()], ['all','dsr/2','dsr/partial','dsr/3']);
  assert.match(statusBadge(3005,'<abc> "test"'), /aria-label="&lt;abc&gt; &quot;test&quot;"/);
  assert.equal(statusBadge(-1,'Unknown'), '');
});
