// The analysis on the sample pulls: real pulls of the fight, anonymized by site/tools/anonymize_pull.py.
// Run (after `python -I site/build.py`):
//   node --test site/tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { analyze, guessRoles, syncPhases, playersOf } from '../public/js/analysis.js';
import { parseReportLink } from '../public/js/fflogs.js';
import { analyse } from '../public/js/phases.js';

const read = (rel) => JSON.parse(fs.readFileSync(new URL(rel, import.meta.url), 'utf8'));
const fight = read('../data/tea.json');
const kill = read('../public/sample/tea-sample.json');
const wipe3 = read('../public/sample/tea-sample-wipe-p3.json');
const wipe4 = read('../public/sample/tea-sample-wipe-p4.json');
const SAMPLES = [kill, wipe3, wipe4];
const SEATS = ['h1', 'h2', 'm1', 'm2', 'r1', 'r2', 't1', 't2'];

test('the samples name no player and no report', () => {
  for (const p of SAMPLES) {
    assert.equal(p.meta.sample, true);
    assert.equal(p.meta.code, null);
    for (const a of p.actors.filter((x) => x.type === 'Player')) assert.match(a.name, /^Player \d+$/);
    for (const a of p.actors.filter((x) => x.type === 'Pet' && p.actors.find((o) => o.id === x.petOwner)?.type === 'Player')) assert.equal(a.name, 'Pet');
    assert.equal(p.fight.startTime, 0);
  }
});

test('the eight players of each sample are seated by job', () => {
  for (const p of SAMPLES) {
    assert.equal(playersOf(p).length, 8);
    assert.deepEqual(Object.values(guessRoles(p)).sort(), SEATS);
  }
});

test('the phases reached are found from the boss casts', () => {
  const reached = (p) => syncPhases(p, fight).phases.filter((x) => x.matched).map((x) => x.phase);
  assert.deepEqual(reached(kill), [1, 2, 3, 4]);
  assert.deepEqual(reached(wipe3), [1, 2, 3]);
  assert.deepEqual(reached(wipe4), [1, 2, 3, 4]);
});

test('the wipes show their real mistakes', () => {
  const deaths = (p) => analyze(p, fight).findings.filter((f) => f.sev === 'death');
  assert.ok(deaths(wipe3).some((f) => f.mech === 'wormhole'));
  assert.ok(deaths(wipe3).some((f) => f.mech === 'limit_cut'));
  assert.ok(deaths(wipe4).some((f) => f.mech === 'final_word'));
  assert.equal(deaths(kill).length, 1);
});

test('every mechanic of a pull is shown, with enemies, areas and the players placed', () => {
  const keys = (p) => analyse(p).map((v) => v.key);
  assert.deepEqual(keys(kill), ['tornado1', 'limit_cut', 'nisi', 'stacks', 'tornadoes', 'enumeration', 'stasis', 'inception', 'wormhole',
    'final_word', 'fate_alpha', 'fate_beta', 'trines1', 'trines2']);
  assert.equal(keys(wipe3).at(-1), 'wormhole');
  assert.equal(keys(wipe4).at(-1), 'final_word');
  for (const p of SAMPLES) {
    for (const v of analyse(p)) {
      assert.ok(v.steps.length, v.key);
      // the Nisi view shows who holds what and who passes it: it has no area
      if (v.key !== 'nisi') assert.ok(v.steps.some((s) => s.areas.length), `${v.key}: no area`);
    }
  }
});

test('positions are compared with the bots, and a changed seat only changes that comparison', () => {
  const roles = guessRoles(kill);
  const [a, b] = Object.keys(roles).filter((id) => roles[id][0] === 't');
  const swapped = { ...roles, [a]: roles[b], [b]: roles[a] };
  const x = analyze(kill, fight);
  const y = analyze(kill, fight, swapped);
  assert.ok(x.summary.hasPositions);
  assert.equal(x.findings.length, y.findings.length);
  assert.notDeepEqual(x.positions, y.positions);
});

test('report links', () => {
  assert.deepEqual(parseReportLink('https://www.fflogs.com/reports/AbCdEfGh12345678#fight=67&type=damage-done'), { code: 'AbCdEfGh12345678', fight: 67 });
  assert.deepEqual(parseReportLink('https://www.fflogs.com/reports/AbCdEfGh12345678?fight=last'), { code: 'AbCdEfGh12345678', fight: 'last' });
  assert.deepEqual(parseReportLink('https://fr.fflogs.com/reports/a:AbCd1234EfGh5678/'), { code: 'a:AbCd1234EfGh5678', fight: null });
  assert.deepEqual(parseReportLink('AbCdEfGh12345678'), { code: 'AbCdEfGh12345678', fight: null });
  assert.equal(parseReportLink('https://example.com/reports/AbCdEfGh12345678'), null);
  assert.equal(parseReportLink('hello'), null);
});
