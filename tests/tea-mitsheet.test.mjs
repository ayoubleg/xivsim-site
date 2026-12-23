import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BASE, available, readTea, swapJob, teaFormatted, teaParams, teaPlan, teaSettings } from '../public/js/strats/mitsheet/tea.js';
import { ROWS, NOTES, SKILLS, TANK_NOTES } from '../public/js/strats/mitsheet/tea-data.js';
import { SLOTS } from '../public/js/strats/mitsheet/party.js';

const fight = JSON.parse(fs.readFileSync(new URL('../data/tea.json', import.meta.url), 'utf8'));
const LANGS = ['fr', 'en', 'de', 'ja'];
const plan = (slot, party) => teaPlan({ slot, party });
const cell = (p, phase, at) => teaFormatted(fight, 'en', p).filter((r, i) => p.visible[i].phase === phase && p.visible[i].at === at)
  .flatMap((r) => r.actions.map((a) => [a.skills.join(' + '), a.target, a.note].filter(Boolean).join(' | '))).join(' ; ');

test('every skill and note exists in the four languages', () => {
  for (const l of LANGS) {
    for (const [key, id] of Object.entries(SKILLS)) assert.ok(fight.game_names[l].Action[id], `${l} ${key} ${id}`);
    for (const n of [...Object.values(NOTES), ...TANK_NOTES]) assert.ok(n[l]);
  }
});

test('every job at every seat gives readable cues in time order', () => {
  for (const [i, slot] of SLOTS.entries()) for (const job of available(i)) {
    const p = plan(slot, swapJob(BASE, i, job));
    assert.equal(p.job, job);
    assert.deepEqual(p.phases, ['p1', 'p2', 'p3', 'p4'], slot + job);
    for (const l of LANGS) for (const r of teaFormatted(fight, l, p)) {
      assert.ok(r.title && r.time && r.actions.every((a) => a.skills.length || a.note));
      assert.doesNotMatch(JSON.stringify(r), /undefined|NaN|#\d{2,}/);
    }
  }
  for (const [j, r] of ROWS.entries()) if (j && ROWS[j - 1].p === r.p) assert.ok(ROWS[j - 1].at < r.at);
});

test('the tank cells follow the sheets, including the first P3 buster', () => {
  assert.equal(cell(plan('t1'), 'p1', 37), 'Holmgang');
  assert.equal(cell(plan('t1'), 'p3', 37), 'Holmgang');
  assert.equal(cell(plan('t2'), 'p3', 37), '');
  assert.equal(cell(plan('t2'), 'p3', 126), 'Superbolide');
  assert.equal(cell(plan('t2'), 'p4', 218), 'Superbolide');
  const pld = ['PLD', 'GNB', ...BASE.slice(2)];
  assert.match(cell(plan('t1', pld), 'p3', 37), /OT takes the hit/);
  assert.equal(cell(plan('t2', pld), 'p3', 37), 'Superbolide');
  assert.match(cell(plan('t1', pld), 'p3', 126), /^Hallowed Ground/);
  const warOt = ['GNB', 'WAR', ...BASE.slice(2)];
  assert.equal(cell(plan('t1', warOt), 'p3', 37), '');
  assert.equal(cell(plan('t2', warOt), 'p3', 37), 'Holmgang');
  assert.equal(cell(plan('t1', warOt), 'p3', 126), 'Superbolide');
  // Dark Missionary / Heart of Light on J Kick, Shake It Off / Divine Veil on Photon
  assert.equal(cell(plan('t1'), 'p2', 30), '');
  assert.equal(cell(plan('t2'), 'p2', 30), 'Heart of Light');
  assert.equal(cell(plan('t1'), 'p2', 67), 'Shake It Off');
});

test('party cells follow the sheet and links keep only the assignment', () => {
  assert.equal(cell(plan('r1'), 'p1', 50), 'Tactician');
  assert.equal(cell(plan('r1', swapJob(BASE, 6, 'BRD')), 'p1', 50), '');
  assert.equal(cell(plan('r2'), 'p2', 111), 'Addle | on Brute Justice');
  assert.match(cell(plan('h1'), 'p1', 50), /Neutral Sect ; ranged players \| Defensive cards/);
  const s = teaSettings({ slot: 'h2', phase: 'p3', party: swapJob(BASE, 0, 'PLD'), token: 'secret' });
  assert.deepEqual(readTea(teaParams(s)), s);
  assert.doesNotMatch(String(teaParams(s)), /secret/);
  assert.deepEqual(readTea(new URLSearchParams('party=WAR.WAR&role=x&focus=p9')), teaSettings());
});
