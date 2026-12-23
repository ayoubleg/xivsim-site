// Run after site/build.py. The phase is the journal slot, not the number
// displayed in the game: slot 5 is Rewind, slots 6/7/8 are P5/P6/P7.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { STRATS } from '../public/js/strats/index.js';
import { gradeDrops, sector, TOWER_RADIUS, WHEEL_RADIUS } from '../public/js/dsr-placement.js';
import { context, buildStep, dist, nearestStep, ROLES, stackGroups } from '../public/js/strats/lib.js';

const fight = JSON.parse(fs.readFileSync(new URL('../data/dsr.json', import.meta.url), 'utf8'));
const ctx = context(fight);
const { mechanics, note } = STRATS.dsr;
const cards = (phase, key) => {
  const m = mechanics.find((m) => m.phase === phase && m.key === key);
  return m.steps.map((s, i) => buildStep(ctx, m, s, m.steps[i - 1]));
};
const zones = (v, shape, r) => v.areas.filter((a) => a.shape === shape && (r == null || a.r === r));
const inside = (v, a) => ROLES.filter((r) => dist(v.players[r].at, a.at) <= a.r);
const marked = (v, id) => ROLES.filter((r) => v.badges[r].some((b) => b.id === id));
function localized(obj, where) {
  for (const l of ['en', 'fr', 'de', 'ja']) {
    assert.ok(typeof obj?.[l] === 'string' && obj[l].trim(), where + ' ' + l);
    assert.doesNotMatch(obj[l], /undefined|NaN|\[object Object\]/, where);
  }
}

test('LPDU cites the eight DSR decks only for the relevant mechanics', () => {
  const links = mechanics.filter((m) => m.toolbox);
  assert.ok(mechanics.every((m) => m.slides?.includes('LPDU')));
  assert.equal(new Set(links.map((m) => m.toolbox)).size, 8);
  for (const m of links) assert.match(m.toolbox, /^https:\/\/ff14\.toolboxgaming\.space\/\?id=\d{15}&preview=1$/);
  assert.deepEqual(links.filter((m) => m.phase >= 4 && m.phase <= 6).map((m) => m.key), ['dives', 'wrath', 'death']);
});

test('DSR LPDU covers the entire pack in journal order, including repeated mechanic keys', () => {
  assert.ok(fight.reference.clean);
  assert.equal(fight.reference.strat, STRATS.dsr.written);
  assert.equal(STRATS.dsr.written, 'lpdu');
  assert.equal(mechanics.length, 45);
  assert.deepEqual(mechanics.map((m) => [m.phase, m.key]),
    fight.phases.flatMap((p) => p.mechanics.map((m) => [p.journal_phase, m.key])));
  localized(note, 'note');
  for (const badge of [...Object.values(ctx.markers), ...Object.values(ctx.debuffs)]) {
    if (typeof badge.s !== 'function') localized(badge.s, 'short label');
    localized(badge.d, 'description');
  }
});

test('each step is in time, has eight assignments, localized cases and finite geometry', () => {
  let total = 0;
  for (const m of mechanics) {
    const p = fight.phases.find((p) => p.journal_phase === m.phase);
    const ref = p.mechanics.find((r) => r.key === m.key);
    localized(m.title, m.key);
    localized(m.intro, m.key);
    assert.ok(m.steps.length);
    const views = cards(m.phase, m.key);
    for (const [i, s] of m.steps.entries()) {
      total++;
      const v = views[i], where = [p.id, m.key, s.t].join('/');
      const point = (p) => assert.ok(p?.length === 2 && p.every(Number.isFinite), where);
      const text = (t) => localized(t, where);
      assert.ok(s.t >= ref.start - 0.1 && s.t <= ref.end + 0.1, where);
      if (i) assert.ok(m.steps[i - 1].t < s.t, where);
      text(s.title);
      text(s.what);
      if (s.why) text(s.why);
      assert.deepEqual(v.who.flatMap((w) => w.roles).sort(), [...ROLES].sort(), where);
      for (const w of v.who) text(w.text);
      if (v.draw) assert.ok(v.cases.length >= 2, where);
      for (const c of v.cases) { text(c.label); text(c.text); }
      for (const r of ROLES) {
        point(v.players[r].at);
        for (const b of v.badges[r]) { text(b.short); text(b.desc); }
      }
      for (const n of v.npcs) { point(n.at); assert.ok(Number.isFinite(n.face), where); }
      for (const a of v.areas) {
        point(a.at);
        if (a.shape === 'path') point(a.to);
        text(a.name);
        for (const k of ['r', 'outer', 'angle', 'len', 'w', 'half']) {
          if (a[k] !== undefined) assert.ok(Number.isFinite(a[k]), where + ' ' + k);
        }
        if (a.outer != null) assert.ok(a.outer > a.r, where);
      }
      for (const l of [...v.lines, ...v.moves]) { point(l.from); point(l.to); }
      for (const l of v.lines) text(l.name);
      for (const l of v.labels) { point(l.at); text(l.text); }
      if (v.north !== null) assert.ok(Number.isFinite(v.north), where);
    }
  }
  assert.equal(total, 180);
});

test('stack groups include only living players at the same spot, without joining a chain', () => {
  const players = Object.fromEntries(ROLES.map((r, i) => [r, { at: [100 + i * 0.3, 100], alive: i !== 3 }]));
  const before = structuredClone(players);
  const stacks = stackGroups(players);
  assert.deepEqual(stacks.map((g) => g.roles), [['t1', 't2'], ['m1', 'm2'], ['r1', 'r2']]);
  assert.deepEqual(players, before);
  for (const r of ROLES) players[r].at = [100, 100];
  assert.deepEqual(stackGroups(players)[0].roles, ROLES.filter((r) => r !== 'h2'));
});

test('both prisons use one waiting point, separate cone baits and a single drop per pair', () => {
  const pairs = [['h1', 'h2'], ['m1', 'm2'], ['r1', 'r2'], ['t1', 't2']];
  for (const [phase, key] of [[1, 'pure_of_heart'], [5, 'rewind']]) {
    const steps = cards(phase, key);
    const first = steps.findIndex((v) => zones(v, 'cone', 18).length);
    for (const [i, v] of steps.entries()) {
      const current = i - first;
      const bait = pairs[current] || [], drop = pairs[current - 1] || [];
      const waiting = ROLES.filter((r) => !bait.includes(r) && !drop.includes(r));
      const raw = ctx.at(phase, v.t);
      const near = (r, target) => assert.ok(dist(raw.p(r), target) <= 0.21, key + ' ' + v.t + ' ' + r);
      assert.ok(v.stacks.some((g) => g.roles.join() === waiting.join() && dist(g.at, [89, 101]) === 0));
      for (const r of waiting) near(r, [89, 101]);
      if (bait.length) {
        // The bots claim either side. Each spot still needs exactly one member of this pair.
        const [left, right] = [...bait].sort((a, b) => raw.p(a)[0] - raw.p(b)[0]);
        near(left, [87.8, 107]);
        near(right, [90.2, 107]);
        assert.equal(zones(v, 'cone', 18).length, 2);
      }
      if (drop.length) {
        const point = current % 2 ? [95, 100] : [83.5, 102.5];
        for (const r of drop) near(r, point);
        assert.ok(v.stacks.some((g) => g.roles.join() === drop.join() && dist(g.at, point) === 0));
      }
    }
  }
});

test('Mercy has seven identical southern baits and two light parties after Lightning Storm', () => {
  const [mercy, dodge] = cards(2, 'mercy');
  const raw = ctx.at(2, mercy.t);
  assert.deepEqual(raw.p('t1'), [100, 94]);
  for (const r of ROLES.slice(1)) assert.deepEqual(raw.p(r), [100, 105.7]);
  assert.deepEqual(mercy.stacks, [{ roles: ROLES.slice(1), at: [100, 105.7] }]);
  assert.deepEqual(zones(mercy, 'cone').map((a) => Math.sign(a.angle)).sort(), [-1, 1, 1, 1, 1, 1, 1, 1]);
  assert.ok(zones(mercy, 'cone').every((a) => Math.abs(Math.abs(a.angle) - Math.PI / 2) < 1e-6));
  assert.equal(dodge.stacks.length, 0);
  const strength = cards(2, 'strength');
  for (const v of strength.slice(3, 5)) {
    assert.deepEqual(v.stacks.map((g) => g.roles), [['t1', 'h1', 'm1', 'r1'], ['t2', 'h2', 'm2', 'r2']]);
  }
  const rage = strength.at(-2);
  assert.deepEqual(rage.stacks.map((g) => g.roles.length), [3]);
  assert.equal(inside(rage, zones(rage, 'circle', 8)[0]).length, 5);
  assert.ok(dist(rage.players.t1.at, rage.players.t2.at) > 5);
});

test('DSR shares a single point per assigned group and keeps the required spreads', () => {
  const sizes = (p, key) => cards(p, key).map((v) => v.stacks.map((g) => g.roles.length).sort());
  assert.deepEqual(sizes(1, 'slash'), [[4], [4]]);
  assert.deepEqual(sizes(1, 'shining_blade'), [[8], [8], [8], [7]]);
  assert.deepEqual(sizes(1, 'heavensflame'), [[], [], []]);
  assert.deepEqual(sizes(2, 'sanctity'), Array(4).fill([4, 4]));
  assert.deepEqual(sizes(2, 'meteors').slice(0, 2), [[2, 2, 2, 2], [2, 2, 2, 2]]);
  assert.deepEqual(sizes(2, 'broad_swing'), Array(4).fill([8]));
  for (const i of [1, 7]) {
    const eye = cards(3, 'dive')[i];
    assert.deepEqual(eye.stacks[0].roles, inside(eye, zones(eye, 'circle', 6)[0]));
    assert.ok(dist(eye.stacks[0].at, [100, 92]) < 0.2);
  }
  assert.deepEqual(sizes(4, 'dives'), Array(5).fill([4]));
  assert.deepEqual(sizes(6, 'wrath').slice(-2), [[6], [6]]);
  assert.deepEqual(sizes(6, 'death').flat(), []);
  assert.deepEqual(sizes(7, 'wroth'), [...Array(6).fill([8]), [2, 2], [2, 6]]);
  assert.deepEqual(sizes(7, 'touchdown'), [[3, 3], [3, 3], [8], [2, 6]]);
  assert.deepEqual(sizes(7, 'wyrm2'), [[], []]);
  for (const n of [1, 2, 3]) {
    assert.deepEqual(sizes(8, 'akh' + n).slice(0, 2), [[2, 3, 3], [2, 3, 3]]);
    assert.equal(sizes(8, 'exa' + n).filter((groups) => groups[0] === 8).length, 4);
  }
});

test('P1 lasers north then south, four pairs, and the same Brightwing rotation after Rewind', () => {
  const beams = cards(1, 'slash');
  for (const [i, v] of beams.entries()) {
    assert.equal(zones(v, 'rect').length, 4);
    assert.ok(zones(v, 'rect').every((a) => Math.sign(Math.sin(a.angle)) === (i ? 1 : -1)));
    assert.equal(marked(v, 'mark:slash').length, 4);
  }
  assert.equal(new Set(beams.flatMap((v) => marked(v, 'mark:slash'))).size, 8);
  const [pairs] = cards(1, 'heavensflame');
  assert.equal(pairs.lines.length, 4);
  assert.equal(pairs.labels.length, 8);
  for (const id of ['circle', 'square', 'triangle', 'cross']) assert.equal(marked(pairs, 'mark:' + id).length, 2);
  for (const [p, k] of [[1, 'pure_of_heart'], [5, 'rewind']]) {
    const baits = cards(p, k).filter((v) => zones(v, 'cone', 18).length === 2);
    assert.deepEqual(baits.map((v) => v.who[0].roles), [['h1', 'h2'], ['m1', 'm2'], ['r1', 'r2'], ['t1', 't2']]);
  }
});

test('Heavensflame lines up at the corners and side midpoints before the knockback only', () => {
  const [lineup, landing] = cards(1, 'heavensflame');
  const symbols = [
    ['triangle', 'cross', 'square'],
    ['circle', null, 'circle'],
    ['square', 'cross', 'triangle'],
  ];
  const axes = [97.5, 100, 102.5];
  for (const [j, y] of axes.entries()) for (const [i, x] of axes.entries()) {
    const roles = ROLES.filter((r) => dist(lineup.players[r].at, [x, y]) < 0.001);
    if (symbols[j][i] === null) assert.deepEqual(roles, []);
    else {
      assert.equal(roles.length, 1);
      assert.ok(marked(lineup, 'mark:' + symbols[j][i]).includes(roles[0]));
    }
  }
  for (const { from, to } of lineup.lines) {
    assert.deepEqual([from[0] + to[0], from[1] + to[1]], [200, 200]);
  }
  const raw = ctx.at(1, landing.t);
  for (const r of ROLES) assert.deepEqual(landing.players[r].at, raw.players[r].at);
});

test('P2 finite Heavy Impact ring, 6 + 8 + 8 towers, double gaze and fourteen comets', () => {
  const strength = cards(2, 'strength'), meteors = cards(2, 'meteors');
  assert.equal(zones(strength[2], 'donut', 12)[0].outer, 18);
  assert.deepEqual([strength.at(-1), meteors[2], meteors.at(-1)].map((v) => zones(v, 'circle', 3).length), [6, 8, 8]);
  assert.equal(zones(meteors[3], 'circle', 0.9).length, 14);
  assert.equal(meteors[3].lines.length, 12);
  const gaze = cards(2, 'sanctity')[1];
  assert.equal(gaze.lines.length, 2);
  assert.equal(gaze.labels[0].text.en, 'Eye');
  const { p2_sanctity_thordan, p2_eye_offset } = fight.reference.draws;
  const a = (p2_sanctity_thordan + 1 + p2_eye_offset) * Math.PI / 4;
  assert.ok(dist(gaze.labels[0].at, [100 + 22.8 * Math.sin(a), 100.6 - 22.8 * Math.cos(a)]) < 0.01);
});

test('P3 Easthogg has the north stacks and the 3/2/3 sequence before the four towers', () => {
  const dive = cards(3, 'dive');
  assert.deepEqual(Object.values(dive[1].discs).map((d) => d.text).sort(), [...'11122333']);
  for (const i of [1, 7]) {
    const [stack] = zones(dive[i], 'circle', 6);
    assert.ok(stack.at[1] < 100);
    assert.equal(inside(dive[i], stack).length, 5);
  }
  assert.deepEqual([3, 5, 9].map((i) => zones(dive[i], 'circle', 5).length), [3, 2, 3]);
  const towers = cards(3, 'towers4')[1];
  assert.equal(zones(towers, 'circle', 5).length, 4);
  assert.equal(towers.labels.length, 4);
  assert.equal(towers.lines.length, 2);
});

test('Guide towers from the bot reference pass the same LPDU placement checks as combat logs', () => {
  const dive = cards(3, 'dive');
  for (const [wave, jump, soak] of [[1,1,3],[2,4,5],[3,7,9]]) {
    const towers = zones(dive[soak], 'circle', TOWER_RADIUS);
    const plan = gradeDrops(wave, towers);
    assert.deepEqual(plan.map(p => p.actual).sort(), wave === 2 ? ['NE','NW'] : ['E','S','W']);
    assert.ok(plan.every(p => !p.failed));
    for (const i of [jump, soak]) {
      assert.equal(zones(dive[i], 'circle', WHEEL_RADIUS).filter(a => a.outline).length, wave === 2 ? 0 : 1);
    }
    const jumpCard = dive[wave === 1 ? 7 : wave === 2 ? 1 : 4];
    for (const tower of towers) {
      const takers = inside(dive[soak], tower);
      assert.equal(takers.length, 1);
      const side = sector(tower.at);
      const prior = wave === 3 && side === 'S' ? dive[1] : jumpCard;
      assert.equal(sector(prior.players[takers[0]].at).replace(/^N/, ''), side.replace(/^N/, ''));
    }
  }
});

test('P4 eye swaps expire at removal in the log, including between two cards', () => {
  const swaps = fight.reference.statuses.filter(s => s.phase === 4 && s.sid === 2775 && s.t > 19.5 && s.t < 26.5);
  assert.equal(swaps.length, 2);
  for (const { t, tgt } of swaps) {
    assert.ok(ctx.at(4, t - 0.02).has('fangbound').includes(tgt));
    assert.ok(ctx.at(4, t).has('clawbound').includes(tgt));
  }
  for (const t of [19.5, 20.2, ...swaps.map(s => s.t), 26.5, 27.62, 32.5, 45.52, 50.63, 55.77, 60.9]) {
    const c = ctx.at(4, t), red = c.has('clawbound'), blue = c.has('fangbound');
    assert.equal(red.length, 4);
    assert.equal(blue.length, 4);
    assert.deepEqual([...red, ...blue].sort(), [...ROLES].sort());
  }
  assert.notDeepEqual(ctx.at(4, 20.2).has('clawbound'), ctx.at(4, 26.5).has('clawbound'));
  assert.deepEqual(ctx.at(4, 26.5).has('clawbound'), ['t1', 't2', 'm1', 'm2']);
  assert.deepEqual(cards(4, 'dives').slice(1).map((v) => v.lines.length), [2, 2, 2, 0]);
});

test('a replay links to the nearest local guide step, leaving ordinary section links alone', () => {
  const death = mechanics.find((m) => m.phase === 6 && m.key === 'death');
  assert.equal(nearestStep(death, null), -1);
  assert.equal(nearestStep(death, 'NaN'), -1);
  assert.equal(nearestStep(death, '119.63'), 8);
  assert.equal(nearestStep(death, '122'), 9);
  assert.equal(nearestStep(death, 0), 0);
});

test('P5 four Doom cleanses, eight 16y knockbacks and the wall gaze', () => {
  const death = cards(6, 'death');
  const pair = death[6], kb = death[7], gaze = death[8];
  assert.equal(pair.zoom, 'Center');
  assert.equal(pair.lines.length, 4);
  assert.equal(marked(pair, 'doom').length, 4);
  assert.equal(kb.lines.length, 8);
  for (const l of kb.lines) assert.ok(Math.abs(dist(l.from, l.to) - 16) < 0.01);
  assert.equal(zones(gaze, 'cone').length, 8);
  assert.equal(gaze.labels[0].text.en, 'Eye');
  assert.equal(marked(death[9], 'doom').length, 0);
  assert.equal(marked(death[9], 'burning_chains').length, 0);
});

test('P6 the only two in each pass are the outgoing and incoming Vow holders', () => {
  const passes = ['wings1', 'wroth', 'wings2', 'touchdown'].map((k) => cards(7, k).at(-1));
  const order = passes.map((v) => marked(v, 'mortal_vow')[0]);
  assert.match(order.join(''), /^[mr][12]t1t2m[12]$/);
  for (const [i, v] of passes.entries()) {
    assert.equal(marked(v, 'mortal_vow').length, 1);
    const pair = inside(v, zones(v, 'circle', 5)[0]);
    assert.equal(pair.length, 2);
    assert.ok(pair.includes(order[i]));
    if (i < 3) assert.ok(pair.includes(order[i + 1]));
  }
  for (const k of ['wyrm1', 'wyrm2']) {
    const [links, hits] = cards(7, k);
    assert.equal(links.lines.length, 6);
    assert.equal(zones(hits, 'cone', 100).length, 6);
  }
  const wroth = cards(7, 'wroth');
  assert.deepEqual(wroth.slice(3, 6).map((v) => zones(v, 'cross').length), [3, 3, 3]);
  const split = wroth[6];
  assert.deepEqual(zones(split, 'circle', 5).map((a) => inside(split, a).length), [1, 1, 1, 1]);
  assert.deepEqual(zones(split, 'circle', 4).map((a) => inside(split, a).length), [2, 2]);
});

test('P7 tank resistance stacks each last 37 seconds from their own hit', () => {
  const stacks = (t) => ctx.at(8, t).debuffs.t1.find((d) => d.key === 'trinity_dark')?.stacks || 0;
  assert.deepEqual([19, 20, 24, 56, 57, 61].map(stacks), [0, 1, 2, 2, 1, 0]);
  assert.equal(cards(8, 'akh1')[0].badges.t1.find((b) => b.id === 'trinity_dark').stacks, 2);
});

test('P7 Trinity rotation, three Akh Morn series and the hypothetical enrage', () => {
  const views = mechanics.filter((m) => m.phase === 8).flatMap((m) => cards(8, m.key));
  const trinity = views.filter((v) => zones(v, 'circle', 3).length === 3);
  assert.deepEqual(trinity.map((v) => ctx.at(8, v.t).near([100, 100])[0]),
    ['m1', 'm2', 'r1', 'r2', 'h1', 'h2', 'm1', 'm2', 'r1', 'r2', 'h1', 'h2', 'm1', 'm2']);
  for (const n of [1, 2, 3]) {
    const [first, last] = cards(8, 'akh' + n);
    for (const v of [first, last]) {
      assert.deepEqual(zones(v, 'circle', 4).map((a) => inside(v, a).length), [3, 3, 2]);
    }
    const tankHits = fight.reference.effects.filter((e) => e.phase === 8 && [29454, 28055].includes(e.aid)
      && e.t >= first.t - 0.1 && e.t <= last.t + 0.1);
    assert.equal(tankHits.length, 4 + n);
  }
  const [morn] = cards(8, 'morn');
  assert.deepEqual(zones(morn, 'circle', 4).map((a) => inside(morn, a).length), [1, 1, 1]);
  assert.match(mechanics.at(-1).intro.en, /enrage/);
});
