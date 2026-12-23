// The site samples are anonymised LPDU reports. No network or browser needed.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { analyze, journalPhase, swapSeat } from '../public/js/analysis.js';
import { analysisLink, guideLink } from '../public/js/analysis-source.js';
import { dsrReplays } from '../public/js/samples.js';
import { STRATS } from '../public/js/strats/index.js';
import { nearestStep } from '../public/js/strats/lib.js';
import { sameSecond } from '../public/js/core.js';
import { analyse, TEXTS } from '../public/js/phases.js';
import { botPlaces, dsrSpots } from '../public/js/mechanics.js';
import { jobLabels } from '../public/js/arena.js';

const read = (file) => JSON.parse(fs.readFileSync(new URL(file, import.meta.url), 'utf8'));
const fight = read('../data/dsr.json');
function replay(suffix) {
  const pull = read('../public/sample/dsr-sample' + suffix + '.json');
  const result = analyze(pull, fight);
  const views = analyse(pull, fight, result);
  const steps = views.flatMap((v) => v.steps);
  return { pull, result, views, steps };
}
const clear = replay(''), towers = replay('-wipe-1'), wroth = replay('-wipe-2'), clean = replay('-clean'), enrage = replay('-enrage');
const phases = (views) => [...new Set(views.map((v) => v.phase))];
const point = (p) => assert.ok(p.length === 2 && p.every(Number.isFinite), 'bad point ' + JSON.stringify(p));

test('DSR views use journal order, including Rewind and checkpoint pulls', () => {
  assert.deepEqual(phases(clear.views), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(phases(towers.views), [2, 3]);
  assert.deepEqual(phases(wroth.views), [2, 3, 4, 5, 6, 7]);
  assert.equal(clear.views.find((v) => v.phase === 5).mech, 'rewind');
  assert.equal(clear.views.filter((v) => v.mech === 'opening').length, 2);
  assert.equal(new Set(clear.views.map((v) => v.key)).size, clear.views.length);
  assert.deepEqual(phases(clean.views), [2, 3, 4, 5, 6, 7, 8]);
  for (const { views, steps, result } of [clear, towers, wroth, clean, enrage]) {
    assert.ok(views.every((v, i) => !i || v.anchor >= views[i - 1].anchor));
    assert.equal(views.reduce((n, v) => n + v.findingCount, 0), result.summary.deaths + result.summary.fails);
    assert.deepEqual(steps.flatMap((s) => s.findings).sort((a, b) => a.t - b.t), result.findings.filter((f) => f.sev !== 'check'));
    assert.equal(steps.flatMap((s) => s.rows).filter((r) => r.died).length, result.summary.deaths);
    for (const v of views) {
      const ph = journalPhase(fight, v.phase);
      const mech = ph.mechanics.find((m) => m.key === v.mech);
      assert.equal(v.title, '@pack:' + mech.label);
      const moments = sameSecond(v.steps);
      assert.ok(moments.length);
      assert.ok(moments.every((s, i) => !i || s.ts - moments[i - 1].ts > 1000));
      for (const s of moments) {
        assert.equal(s.rows.length, 8);
        for (const row of s.rows) if (row.at) point(row.at);
        for (const item of [...s.areas, ...s.npcs]) {
          point(item.at);
          for (const k of ['angle', 'half', 'r', 'inner', 'len', 'w']) if (k in item) assert.ok(Number.isFinite(item[k]), k);
        }
        for (const l of s.lines) { point(l.from); point(l.to); }
      }
    }
  }
});

test('every guide replay opens an observed mechanic and preserves the seat without carrying report details', () => {
  const page = new URL('https://site.test/strats.html?report=private&nick=Name#token=private');
  const examples = { 'dsr-sample': clear, 'dsr-sample-clean': clean, 'dsr-sample-wipe-1': towers, 'dsr-sample-wipe-2': wroth, 'dsr-sample-enrage': enrage };
  let count = 0;
  for (const m of STRATS.dsr.mechanics) {
    const phase = journalPhase(fight, m.phase).id;
    const links = dsrReplays(phase, m.key);
    assert.ok(links.length, m.key);
    for (const { sample, label } of links) {
      const { result, views } = examples[sample];
      const view = views.find((v) => v.phase === m.phase && v.mech === m.key);
      assert.ok(view?.steps.length);
      assert.equal(result.summary.kill, label === 'sv.clear');
      if (!result.summary.kill) assert.ok(view.findingCount);
      const url = new URL(analysisLink(page, { sample, phase, mech: m.key, role: 'h2' }), page);
      assert.deepEqual(Object.fromEntries(url.searchParams), { sample, phase, mech: m.key, role: 'h2' });
      assert.equal(url.hash, '');
      count++;
    }
  }
  assert.equal(count, 47);
  assert.deepEqual([...new Set(clean.views.find(v => v.mech === 'alternative').steps.map(s => s.aid))], [26810, 29156, 29752]);
});

test('P7 Morn Afah uses observed tower positions and separates sacrifices from unfilled towers', () => {
  const v = enrage.views.at(-1);
  assert.equal(v.mech, 'morn');
  const first = v.steps.filter((s) => [29455, 29456, 29457].includes(s.aid));
  assert.deepEqual(first.map((s) => s.hit.length).sort(), [1, 1, 2]);
  const areas = first.flatMap((s) => s.areas);
  assert.deepEqual(areas.map((a) => a.at), [[106.89, 104.07], [100.08, 92], [93.03, 103.93]]);
  assert.ok(areas.every((a) => a.r === 4 && a.tone === 'stack'));
  const repeats = v.steps.filter((s) => s.aid === 28208);
  assert.deepEqual(repeats.map((s) => s.areas), [areas, areas]);
  const missed = v.steps.filter((s) => s.aid === 28209);
  assert.deepEqual(missed.map((s) => s.areas.length), [2, 3]);
  assert.deepEqual(missed.flatMap((s) => s.group.map((g) => g.empty)), [2]);
  assert.ok(missed.every((s) => s.rows.every((r) => !r.bad)));
  const deaths = v.steps.flatMap((s) => s.rows.filter((r) => r.died));
  assert.equal(deaths.length, 8);
  assert.equal(deaths.filter((r) => !r.bad && r.notes.some((n) => n.key === 'dsr.soak')).length, 6);
  assert.ok(v.steps[v.first.step].ts > missed[0].ts);
  const findings = enrage.result.findings.filter((f) => [29455, 29456, 29457, 28208, 28209].includes(f.aid));
  assert.deepEqual(findings.filter((f) => f.sev !== 'death').map((f) => f.aid), [28209]);
});

test('DSR step, mechanic and status labels exist in all four languages', () => {
  for (const lang of ['en', 'fr', 'de', 'ja']) {
    const label = (key) => {
      if (key.startsWith('@Action:')) return fight.game_names[lang].Action[key.slice(8)];
      if (key.startsWith('@Status:')) return fight.game_names[lang].Status[key.slice(8)];
      if (key.startsWith('@pack:')) return fight.texts[lang][key.slice(6)];
      return TEXTS[lang][key];
    };
    for (const { views, steps } of [clear, towers, wroth, clean, enrage]) {
      for (const v of views) assert.ok(label(v.title), lang + ' ' + v.title);
      for (const s of steps) {
        assert.ok(label(s.key), lang + ' ' + s.key);
        for (const r of s.rows) {
          for (const n of r.notes) assert.ok(label(n.key), lang + ' ' + n.key);
          for (const tag of r.tags) assert.ok(fight.game_names[lang].Status[tag.sid], lang + ' ' + tag.sid);
        }
      }
    }
  }
});

test('stacked job labels stay separate without moving any FF Logs point', () => {
  const check = (rows, arena) => {
    const points = rows.filter((r) => r.at).map((r) => [...r.at]);
    const placed = [...jobLabels(rows, arena).values()];
    assert.equal(placed.length, points.length);
    assert.deepEqual(rows.filter((r) => r.at).map((r) => r.at), points);
    for (const [i, [x, y]] of placed.entries()) {
      assert.ok(points.every(([u, v]) => Math.abs(x - u) >= 3 || Math.abs(y - v) >= 2.1));
      assert.ok(placed.slice(i + 1).every(([u, v]) => Math.abs(x - u) >= 3.9 || Math.abs(y - v) >= 1.85));
    }
  };
  check(Array.from({ length: 8 }, (_, id) => ({ id, at: [100, 100] })));
  for (const { views } of [clear, towers, wroth, clean, enrage]) {
    for (const view of views) {
      const { arena } = journalPhase(fight, view.phase);
      for (const step of sameSecond(view.steps)) check(step.rows, arena);
    }
  }
});

test('DSR overlays only pair observed targets and comparable LPDU seats', () => {
  const { pull, result, views } = clear;
  const places = botPlaces(pull, fight, result);
  assert.deepEqual(phases(views.filter((v) => v.steps.some((s) => s.spots.length))), [1, 2, 3, 4, 5, 6, 7, 8]);
  for (const view of views) {
    for (const s of view.steps) {
      for (const b of s.spots) {
        point(b.at);
        assert.ok(s.hit.includes(b.player));
        assert.ok(places(view, s.t).some((spot) => spot.player === b.player));
      }
    }
  }
  const first = clear.steps.find((s) => s.aid === 25369);
  assert.equal(first.spots.length, 2);
  assert.ok(first.spots.every((b) => result.roles[b.player].startsWith('h')));
  const matcher = dsrSpots(fight, result.roles);
  assert.deepEqual(matcher(1, { ...first, hit: first.hit.slice(1) }), []);
  assert.deepEqual(matcher(1, { ...first, pt: first.pt + 2.5 }), []);
  const tower = clear.steps.find((s) => s.aid === 29452 && s.spots.length);
  assert.deepEqual(matcher(8, { ...tower, sword: tower.sword === 28049 ? 28050 : 28049 }), []);
  assert.deepEqual(matcher(8, { ...tower, origins: new Map() }), []);
  assert.deepEqual(matcher(8, { ...tower, hit: tower.hit.slice(1) }), []);
});

test('Strength uses the three logged knight axes for the LPDU spread, never the positions of players', () => {
  for (const { result, steps } of [clear, towers, wroth, clean, enrage]) {
    const [storm, later] = steps.filter((s) => s.aid === 25549);
    assert.equal(storm.spots.length, 8);
    if (later) assert.deepEqual(later.spots, []); // P5 reuses Lightning Storm
    for (const { player, at } of storm.spots) {
      const observed = storm.rows.find((row) => row.id === player).at;
      // Real spreads have some leeway. R1 on the enrage pull is 2.006 yalms off the ideal spot.
      assert.ok(Math.hypot(at[0] - observed[0], at[1] - observed[1]) < 2.1);
      assert.equal(at[0] < 100 && at[1] < 100, result.roles[player].endsWith('1'));
    }
    const matcher = dsrSpots(fight, result.roles);
    const [a, b, c] = storm.dashes;
    for (const dashes of [null, [b, c], [a, b, b], [a, b, null], [a, b, [100, 100]]]) {
      assert.deepEqual(matcher(2, { ...storm, dashes }), []);
    }
    const north = matcher(2, { ...storm, rows: [], dashes: [[77, 100], [83.74, 116.26], [116.26, 116.26]] });
    assert.equal(north.length, 8);
    for (const spot of north) assert.equal(spot.at[1] < 100, result.roles[spot.player].endsWith('2'));
  }
});

test('DSR replay shows both Slash waves, P4 tether colours, passing Vow and Trinity turns', () => {
  assert.deepEqual(clear.steps.filter((s) => s.aid === 25303).map((s) => s.areas.length), [4, 4]);
  const dives = clear.steps.filter((s) => s.aid === 26820);
  assert.equal(dives.length, 4);
  for (const s of dives) {
    assert.equal(s.lines.filter((l) => l.tone === 'fire').length, 4);
    assert.equal(s.lines.filter((l) => l.tone === 'water').length, 4);
    assert.equal(s.areas.length, 2);
  }
  for (const s of clear.steps.filter((s) => s.aid === 27953)) {
    assert.equal(s.rows.filter((r) => r.notes.some((n) => n.key === 'dsr.passed')).length, 1);
    assert.equal(s.rows.find((r) => r.notes.some((n) => n.key === 'dsr.received')).id, s.hit[0]);
  }
  const turns = clear.steps.filter((s) => s.aid === 28065).slice(0, 6);
  assert.deepEqual(turns.map((s) => clear.result.roles[s.rows.find((r) => r.notes.some((n) => n.key === 'dsr.turn')).id]), ['m1', 'm2', 'r1', 'r2', 'h1', 'h2']);
  const exa = clear.steps.find((s) => s.aid === 28061);
  assert.equal(exa.areas.length, 9);
  assert.ok(exa.areas.every((a) => a.r === 6));
});

test('the P3 wipe identifies the expected NE tower without marking everyone who took the party hit', () => {
  const failure = towers.steps.find((s) => s.aid === 26395);
  assert.equal(failure.group[0].expected, 4);
  assert.equal(failure.rows.filter((r) => r.bad).length, 0);
  assert.equal(failure.areas[0].r, 5);
  assert.ok(failure.areas[0].at[0] > 100 && failure.areas[0].at[1] < 100);
  assert.deepEqual(failure.lines[0].to, failure.areas[0].at);
  const events = towers.pull.events;
  const withoutArrows = { ...towers.pull, events: { ...events, debuffs: events.debuffs.filter((e) => ![1002755, 1002756, 1002757].includes(e.abilityGameID)) } };
  const views = analyse(withoutArrows, fight, towers.result);
  const ambiguous = views.flatMap((v) => v.steps).find((s) => s.aid === 26395);
  assert.equal(ambiguous.group[0].expected, undefined);
});

test('all five Liquid Heaven packets identify the bait and the extra target without blaming either player', () => {
  for (const { steps } of [wroth, clean, clear, enrage]) {
    const drops = steps.filter((s) => s.aid === 27537);
    assert.deepEqual(drops.map((s) => s.areas.length), [1, 2, 3, 4, 5]);
    const [bait] = drops.at(-1).hit;
    for (const drop of drops) {
      const owner = drop.rows.find((r) => r.notes.some((n) => n.key === 'dsr.liquid'));
      assert.equal(owner.id, bait);
      assert.deepEqual(drop.areas.find((a) => a.tone === 'fire').at, owner.at);
    }
  }
  const clip = wroth.steps.find((s) => s.aid === 27537);
  assert.equal(clip.group.length, 1);
  assert.ok(clip.rows.every((r) => !r.bad));
  assert.equal(clip.rows.find((r) => r.notes.some((n) => n.key === 'dsr.clipped')).id, 6);
  const incomplete = structuredClone(wroth.pull);
  for (const kind of ['casts', 'damage']) {
    incomplete.events[kind] = incomplete.events[kind].filter((e) => e.abilityGameID !== 27537 || e.timestamp < clip.ts + 4000);
  }
  const first = analyse(incomplete, fight, wroth.result).flatMap((v) => v.steps).find((s) => s.aid === 27537);
  assert.equal(first.areas.length, 0);
  assert.ok(first.rows.every((r) => r.notes.every((n) => !['dsr.clipped', 'dsr.liquid'].includes(n.key))));
});

test('the P6 wipe uses the actual centre Cauterize lane at Wroth', () => {
  const stack = wroth.steps.find((s) => s.aid === 27974);
  assert.deepEqual(stack.group[0].missing, [4, 6]);
  assert.deepEqual(stack.rows.filter((r) => r.notes.some((n) => n.key === 'dsr.outside')).map((r) => r.id).sort(), [4, 6]);
  const caut = wroth.steps.find((s) => s.aid === 27967);
  assert.equal(caut.areas[0].shape, 'rect');
  assert.deepEqual(caut.areas[0].at, [100, 134]);
  assert.equal(caut.areas[0].w, 11);
  assert.ok(caut.rows.some((r) => r.bad));
  assert.equal(wroth.views.at(-1).mech, 'wroth');
});

test('a late tower failure, expired Doom and Wroth failures link to the assignment that caused them', () => {
  const page = new URL('https://site.test/analyze.html?report=private');
  for (const [run, aid, time] of [[towers, 26395, 46.96], [wroth, 1002976, 121.98], [wroth, 29739, 88.8], [clear, 25553, 119.62]]) {
    const f = run.result.findings.find((x) => x.sev === 'fail' && (x.aid || 1000000 + x.sid) === aid);
    const m = STRATS.dsr.mechanics.find((m) => m.phase === f.phase && m.key === f.mech);
    const phase = journalPhase(fight, f.phase);
    const view = run.views.find((v) => v.phase === f.phase && v.mech === f.mech);
    const moment = sameSecond(view.steps).find((s) => s.parts.some((p) => p.findings.includes(f)));
    for (const event of [f, moment]) {
      const link = guideLink(page, fight, phase, f.mech, run.result.roles[f.player], event);
      assert.doesNotMatch(link, /report|private/);
      const params = new URLSearchParams(new URL(link, page).hash.slice(1));
      const i = nearestStep(m, params.get('at'), params.get('event'));
      assert.equal(m.steps[i].t, time, link);
    }
  }
});

test('P4 records the enrage tell, and averted gazes show facings without claiming eight hits', () => {
  const steep = clear.views.find((v) => v.phase === 4 && v.mech === 'steep');
  assert.equal(steep.steps.length, 1);
  assert.ok(steep.steps[0].casting);
  assert.deepEqual(steep.steps[0].hit, []);
  const gaze = clear.steps.filter((s) => s.aid === 25553 || s.aid === 25554);
  assert.equal(gaze.length, 4);
  assert.ok(gaze.every((s) => s.facings));
  assert.deepEqual(gaze.flatMap((s) => s.hit), [5]);
  assert.deepEqual(gaze.flatMap((s) => s.watch), [5]);
});

test('Trinity turn hints extend past Akh Morn 3 and identify both sides of a swapped turn', () => {
  const last = clean.steps.findLast((s) => s.aid === 28065);
  assert.ok(last.pt > 204);
  assert.equal(clean.result.roles[last.rows.find((r) => r.notes.some((n) => n.key === 'dsr.turn')).id], 'r1');
  const roles = swapSeat(clean.result.roles, last.hit[0], 'r2');
  const changed = analyse(clean.pull, fight, { ...clean.result, roles }).flatMap((v) => v.steps).findLast((s) => s.aid === 28065);
  assert.equal(roles[changed.rows.find((r) => r.notes.some((n) => n.key === 'dsr.expected')).id], 'r1');
  assert.equal(roles[changed.rows.find((r) => r.notes.some((n) => n.key === 'dsr.other')).id], 'r2');
  assert.ok(changed.rows.every((r) => !r.bad));
});
