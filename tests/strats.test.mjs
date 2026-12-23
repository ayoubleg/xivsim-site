// The written strats against the data of the site: the mechanics a pull is judged on are explained, every step builds
// on the bots' reference run, every text exists in English, French, German and Japanese, every role is told what to do (or every case of
// the draw is listed), in English, French, German and Japanese.
// Run (after `python -I site/build.py`): node --test site/tests/*.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { STRATS } from '../public/js/strats/index.js';
import { context, buildStep, bearing, ROLES, DEBUFFS, MARKS } from '../public/js/strats/lib.js';
import { UI } from '../public/js/strats/ui.js';
import { groupBotSpots } from '../public/js/arena.js';

const fight = JSON.parse(fs.readFileSync(new URL('../data/tea.json', import.meta.url), 'utf8'));
const strat = STRATS.tea;
const text = (v, where) => {
  for (const l of ['en', 'fr', 'de', 'ja']) assert.ok(typeof v?.[l] === 'string' && v[l].trim(), `${where}: no ${l} text`);
};
const finite = (p, where) => assert.ok(Array.isArray(p) && p.length === 2 && p.every(Number.isFinite), `${where}: bad point ${p}`);
const mech = (key) => strat.mechanics.find((m) => m.key === key);
/** The views of every step of a mechanic. */
const views = (key) => {
  const ctx = context(fight), m = mech(key);
  return m.steps.map((s, i) => buildStep(ctx, m, s, m.steps[i - 1]));
};

test('only the judged mechanics are written, in the order of the pack', () => {
  const kept = [
    '1:opening_tornadoes_1', '1:dolls_exhaust', '1:protean_1', '1:protean_2',
    '2:limit_cut', '2:nisi_chakrams_water_lightning_1', '2:missiles_enumeration', '2:verdict_water_lightning_2', '2:third_pass_water_lightning_3_gavel',
    '3:temporal_stasis', '3:inception', '3:wormhole',
    '4:final_word', '4:fate_calibration_alpha', '4:fate_calibration_beta', '4:almighty_judgment_1', '4:almighty_judgment_2',
  ];
  assert.deepEqual(strat.mechanics.map((m) => `${m.phase}:${m.key}`), kept);
  const pack = fight.phases.flatMap((p) => p.mechanics.map((m) => `${p.number}:${m.key}`));
  assert.deepEqual(pack.filter((k) => kept.includes(k)), kept);
});

test('every step builds on the reference run, with its texts and a task or a case for everybody', () => {
  const ctx = context(fight);
  let steps = 0;
  for (const m of strat.mechanics) {
    text(m.intro, m.key);
    text(m.title, m.key);
    assert.ok(m.steps.length, m.key);
    let previous = null;
    for (const step of m.steps) {
      const where = `P${m.phase} ${m.key} ${step.t}s`;
      const view = buildStep(ctx, m, step, previous);
      previous = step;
      steps += 1;
      text(step.title, where);
      text(step.what, where);
      if (step.why) text(step.why, where);
      assert.ok(step.who?.length, `${where}: nobody is told what to do`);
      for (const w of view.who) text(w.text, where);
      for (const x of view.cases) { text(x.label, `${where} case`); text(x.text, `${where} case`); }
      if (!view.cases.length) {
        const told = new Set(view.who.flatMap((w) => w.roles));
        for (const r of ROLES) assert.ok(told.has(r), `${where}: nothing for ${r}`);
      }
      for (const r of ROLES) finite(view.players[r].at, where);
      for (const a of view.areas) {
        finite(a.at, where);
        if (a.shape === 'path') finite(a.to, where);
        text(a.name, `${where} zone`);
        for (const k of ['r', 'angle', 'len', 'w', 'half']) if (k in a && a[k] !== undefined) assert.ok(Number.isFinite(a[k]), `${where}: zone ${k}`);
      }
      for (const l of view.lines) { finite(l.from, where); finite(l.to, where); text(l.name, `${where} line`); }
      for (const l of view.labels) { finite(l.at, where); text(l.text, `${where} label`); }
      if (view.north !== null) assert.ok(Number.isFinite(view.north), `${where}: north`);
      for (const list of Object.values(view.badges)) for (const b of list) { text(b.short, where); text(b.desc, where); }
    }
  }
  assert.ok(steps > 40, `only ${steps} steps`);
});

test('P1 shows the new north: the side without a tornado', () => {
  const first = views('opening_tornadoes_1')[0];
  assert.equal(Math.round(bearing([100 + Math.cos(first.north) * 10, 100 + Math.sin(first.north) * 10])), 45);
  const second = views('protean_2')[0];
  assert.equal(Math.round(bearing([100 + Math.cos(second.north) * 10, 100 + Math.sin(second.north) * 10])), 135);
});

test('Limit Cut: the G1 / G2 split is on the first card, and every number has its line on every card', () => {
  const cards = views('limit_cut');
  assert.equal(cards.length, 9);
  const [g1, g2] = cards[0].labels;
  assert.match(g1.text.en, /^1256: W/);
  assert.match(g2.text.en, /^3478: E/);
  const split = cards[0].lines.find((l) => l.tone === 'split');
  assert.equal(Math.round(bearing(split.from) * 10) / 10, 67.5);
  assert.ok(g1.at[0] < 100 && g2.at[0] > 100, 'G1 on the west to north-east side, G2 on the other');
  for (const v of cards) {
    assert.ok(v.draw);
    assert.equal(v.cases.length, 8);
    assert.deepEqual(Object.values(v.discs).map((d) => d.text).sort(), ['1', '2', '3', '4', '5', '6', '7', '8']);
  }
});

test('a chain of neighbours does not become an artificial stack', () => {
  const bots = [0, 0.3, 0.6, 0.9].map((x, player) => ({ player, at: [100 + x, 98] }));
  const before = structuredClone(bots);
  const grouped = groupBotSpots(bots.values());
  assert.deepEqual(grouped.map((g) => g.members.map((b) => b.player)), [[0, 1], [2, 3]]);
  assert.deepEqual(bots, before);
});

test('TEA stacks bait both visible Protean waves, then move out', () => {
  for (const [key, parties] of [
    ['protean_1', [['t1', 't2'], ['h1', 'h2', 'm1', 'm2', 'r1', 'r2']]],
    ['protean_2', [['t1', 'h1', 'r2'], ['t2', 'h2', 'm1', 'm2', 'r1']]],
  ]) {
    const [bait, dodge] = views(key);
    assert.deepEqual(bait.stacks.map((g) => g.roles), parties);
    assert.equal(bait.areas.filter((a) => a.shape === 'cone').length, 8);
    assert.equal(dodge.stacks.length, 0);
    for (const group of bait.stacks) {
      for (const r of group.roles) {
        const [x, z] = bait.players[r].at;
        assert.ok(Math.hypot(group.at[0] - x, group.at[1] - z) < 0.25);
      }
    }
  }
});

test('TEA keeps Limit Cut numbers and the Nisi assignments distinct', () => {
  for (const m of strat.mechanics.filter((m) => m.phase === 2)) {
    for (const card of views(m.key)) assert.deepEqual(card.stacks, []);
  }
  for (const card of views('wormhole').filter((v) => Object.keys(v.discs).length)) {
    assert.equal(Object.keys(card.discs).length, 8);
    assert.deepEqual(card.stacks, []);
  }
});

test('TEA post-Gavel Water uses one point, leaving the other stack to the tanks', () => {
  const pos = context(fight).at(2, 170.4);
  const hits = fight.reference.effects.find((e) => e.phase === 2 && e.aid === 18496 && e.t > 164);
  assert.equal(hits.targets.length, 5);
  for (const r of hits.targets) {
    const [x, z] = pos.p(r);
    assert.ok(Math.hypot(x - 91.5, z - 103) < 0.21, r);
  }
  const [x, z] = pos.p('t1');
  assert.ok(Math.hypot(x - pos.p('t2')[0], z - pos.p('t2')[1]) < 0.28);
  assert.ok(Math.hypot(x - 91.5, z - 103) > 10);
});

test('TEA keeps shared destinations for Heat, Enumerations, Optical Sight and Grace', () => {
  const sizes = (v) => v.stacks.map((g) => g.roles.length).sort();
  const inc = views('inception');
  assert.deepEqual(inc.slice(2).map(sizes), [[6], [3, 5], [4]]);
  const [heat, enums] = views('wormhole').slice(-2);
  assert.deepEqual(sizes(heat), [8]);
  assert.deepEqual(heat.stacks[0].at, [100, 100]);
  assert.deepEqual(sizes(enums), [2, 3, 3]);
  assert.deepEqual(enums.stacks.map((g) => g.at), [[106, 100], [95.5, 100], [100, 93]]);
  assert.deepEqual(views('final_word').map(sizes), [[6], [6], [], [4, 4], []]);
  assert.deepEqual(sizes(views('fate_calibration_alpha')[1]), [3, 4]);
  assert.deepEqual(views('fate_calibration_beta').map(sizes), [[4], [5], [4, 4], [8]]);
  for (const n of [1, 2]) {
    for (const v of views('almighty_judgment_' + n)) assert.deepEqual(sizes(v), [8]);
  }
});

test('Temporal Stasis is one card without movements', () => {
  const [v, ...rest] = views('temporal_stasis');
  assert.equal(rest.length, 0);
  assert.equal(v.moves.length, 0);
  assert.ok(v.badges.m1 && Object.values(v.badges).flat().some((b) => b.id === 'house_arrest'));
});

test('Inception: the Heart has its width and the tanks bait away from the party', () => {
  const cards = views('inception');
  assert.equal(cards.length, 5);
  const path = cards[0].areas.find((a) => a.shape === 'path');
  assert.equal(path.r, 3.5);
  // every Crystal of the run is within reach of the Heart's way (circle 5 + Heart 3.5)
  for (const a of cards[0].areas.filter((x) => x.shape === 'circle')) assert.ok(Math.abs(a.at[0] - path.at[0]) <= 8.5);
  const flare = cards[2];
  assert.deepEqual(flare.moves.map((m) => m.role).sort(), ['t1', 't2']);
  const cones = flare.areas.filter((a) => a.shape === 'cone');
  const inside = (cone, p) => Math.abs(Math.atan2(Math.sin(Math.atan2(p[1] - cone.at[1], p[0] - cone.at[0]) - cone.angle), Math.cos(Math.atan2(p[1] - cone.at[1], p[0] - cone.at[0]) - cone.angle))) < cone.half;
  for (const r of ['h1', 'h2', 'm1', 'm2', 'r1', 'r2']) assert.ok(!inside(cones[0], flare.players[r].at) && !inside(cones[1], flare.players[r].at), `${r} in a tank cone`);
  assert.ok(!inside(cones[1], flare.players.t2.at), 'OT in the 2nd cone');
});

test('the Wormhole keeps its black holes on every card and shows the chakram lines', () => {
  const cards = views('wormhole');
  for (const v of cards) assert.equal(v.areas.filter((a) => a.shape === 'hole').length, 2);
  assert.equal(cards[0].areas.filter((a) => a.shape === 'rect').length, 2);
});

test('the run shows the debuffs the mechanics are about', () => {
  const ctx = context(fight);
  assert.equal(ctx.at(2, 46.2).has('nisi').length, 4);
  assert.equal(ctx.at(2, 113.6).has('judgment').length, 8);
  assert.equal(ctx.at(3, 15.4).has('house_arrest').length, 2);
  assert.equal(ctx.at(3, 20).has('house_arrest').length, 0);
  assert.equal(ctx.at(4, 25.5).has('contact_prohibition_ordained').length + ctx.at(4, 25.5).has('contact_prohibition').length, 3);
});

test('every debuff, marker and page text exists in en, fr, de and ja', () => {
  for (const d of [...Object.values(DEBUFFS), ...Object.values(MARKS)]) {
    text(d.d, 'debuff');
    // a short label that is a function of the variant (N α, J β, #3) is the same letter in every language
    if (typeof d.s !== 'function') text(d.s, 'debuff short');
  }
  text(strat.note, 'strat note');
  const keys = Object.keys(UI.en).sort();
  for (const l of ['fr', 'de', 'ja']) {
    assert.deepEqual(Object.keys(UI[l]).sort(), keys, `UI ${l}: keys differ from en`);
    for (const k of keys) assert.ok(String(UI[l][k] ?? '').trim(), `UI ${l}: ${k} empty`);
  }
});

test('the steps of the strats have their titles and texts in four languages, no "undefined" in any of them', () => {
  for (const m of strat.mechanics) {
    text(m.title, m.key);
    text(m.intro, m.key);
    for (const s of m.steps) {
      for (const k of ['title', 'what', 'why']) if (s[k]) for (const l of ['fr', 'en', 'de', 'ja']) assert.ok(!String(s[k][l]).includes('undefined'), `${m.key} ${k} ${l}`);
    }
  }
});
