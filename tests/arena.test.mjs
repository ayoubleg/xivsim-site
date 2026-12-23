import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze, journalPhase } from '../public/js/analysis.js';
import { arenaViewBox, waymarksFor, waymarkSvg } from '../public/js/arena.js';

const phases = ['p1', 'p2', 'p3', 'p4', 'intermission', 'p5', 'p6', 'p7'].map((id, i) => ({
  id, journal_phase: i + 1, number: Number(id.slice(1)) || null,
  mechanics: [{ key: id, label: `${id}-mechanic`, start: 0, end: 5 }],
}));

test('DSR phase overrides persist in manifest order, including intermission', () => {
  const first = { A: [78, 78] }, second = { A: [100, 81] };
  const fight = { phases, default_strat: 'lpdu', waymarks: { lpdu: { marks: first }, lpdu_p2: { marks: second } } };
  assert.equal(waymarksFor(fight, phases[0]), first);
  for (const phase of [phases[1], phases[4], phases[7]]) assert.equal(waymarksFor(fight, phase), second);
  assert.deepEqual(waymarksFor(fight, phases[0], 'another-strat'), {});
});

test('square view includes its corners and north label around a shifted center', () => {
  const arena = { shape: 'square', half_width: 22, center: [103, 95] };
  const phase = { id: 'p7', arena };
  const fight = { phases: [phase] };
  assert.equal(arenaViewBox(arena), '77 69 52 52');
  const svg = waymarkSvg(fight, phase);
  assert.match(svg, /<rect x="81" y="73" width="44" height="44"/);
  assert.match(svg, /<text x="103" y="71.6"[^>]+>N<\/text>/);
  assert.match(waymarkSvg({}), /^<circle cx="100" cy="100" r="20"/);
});

test('log findings use journal positions after P4 while preserving the displayed phase numbers', () => {
  const ref = {
    phases: [5, 6, 8].map((phase) => ({ phase, pt0: phase * 10, end: 5 })),
    casts: [5, 6, 8].map((phase) => ({ phase, aid: 10000 + phase, t: 1 })),
    effects: [], statuses: [], frames: [],
  };
  const pull = {
    fight: { startTime: 0, endTime: 90000 }, actors: [{ id: 1, type: 'Player', subType: 'Paladin' }], players: [1],
    events: {
      casts: ref.casts.map((cast) => ({ type: 'begincast', abilityGameID: cast.aid, timestamp: (cast.phase * 10 + 1) * 1000 })),
      deaths: [5, 6, 8].map((phase) => ({ type: 'death', targetID: 1, timestamp: (phase * 10 + 2) * 1000 })),
    },
  };
  const fight = { phases, ids: {}, reference: ref };
  assert.deepEqual(analyze(pull, fight, {}).findings.map((f) => [f.phase, f.mech]), [[5, 'intermission'], [6, 'p5'], [8, 'p7']]);
  assert.deepEqual([5, 6, 8].map((p) => journalPhase(fight, p).number), [null, 5, 7]);
  assert.equal(journalPhase({ phases: [{ number: 4, id: 'p4' }] }, 4).id, 'p4');
});
