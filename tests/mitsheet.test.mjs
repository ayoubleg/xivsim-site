import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { assignments, BASE, JOBS, SLOTS, TANKS, available, changeJob, partyOK, PHASES, settings, sheetParams, readSheet } from '../public/js/strats/mitsheet/party.js';
import { plan, formatted, plainText, clock } from '../public/js/strats/mitsheet/plan.js';
import { EVENTS, SKILLS } from '../public/js/strats/mitsheet/events.js';
import { LABELS, SOURCES } from '../public/js/strats/mitsheet/labels.js';

const fight = JSON.parse(fs.readFileSync(new URL('../data/dsr.json', import.meta.url), 'utf8'));
const actions = p => p.rows.flatMap(row => row.actions.map(a => ({ ...a, key: row.key, phase: row.phase, at: row.at })));
const has = (p, key, skill) => actions(p).some(a => a.key === key && a.skills.includes(skill));
const keys = (p, skill) => actions(p).filter(a => a.skills.includes(skill)).map(a => a.key);
const pair = (a,b) => [a,b,...BASE.slice(2)];
const heals = (a,b) => ['WAR','GNB',a,b,...BASE.slice(4)];
const withSlot = (i, job, opts) => plan({slot: SLOTS[i], party: changeJob(BASE, i, job), ...opts});

test('share links restore only the DSR assignment, reject malformed compositions and exchange occupied jobs', () => {
  const party = changeJob(BASE, 0, 'GNB');
  assert.deepEqual(party.slice(0, 2), ['GNB','WAR']);
  assert.deepEqual(changeJob(party, 0, 'WHM'), party);
  const s = settings({ party, slot:'r2', phase:'p6', sch:'compact', rep:'t2', stack:'autos', token:'secret', report:'private' });
  assert.deepEqual(readSheet(sheetParams(s)), s);
  assert.doesNotMatch(String(sheetParams(s)), /secret|report|private/);
  assert.deepEqual(readSheet(new URLSearchParams('party=WAR.WAR.WHM.SGE.DRG.VPR.MCH.PCT&role=h9&focus=p40&sch=bad')), settings());
  assert.equal(SOURCES.find(([k]) => k.includes('Pijou'))[1], 'https://pastebin.com/vMrQsfpS');
  assert.equal(clock(82.01), '1:22');
  assert.equal(clock(59.96), '1:00');
  assert.equal(clock(-4), '−0:04');
});

test('all supported jobs at every eligible seat have ordered, nonempty localized cues and valid targets', () => {
  const jobs = new Set();
  for (const [i, slot] of SLOTS.entries()) for (const job of available(i)) {
    const p = withSlot(i, job);
    jobs.add(job);
    assert.ok(partyOK(p.s.party));
    assert.equal(p.s.slot, slot);
    assert.equal(p.job, job);
    assert.ok(p.rows.length > 0);
    for (const [j, r] of p.rows.entries()) {
      if (j) {
        const last = p.rows[j-1];
        assert.ok(last.phase === r.phase ? last.at <= r.at : PHASES.indexOf(last.phase) < PHASES.indexOf(r.phase));
      }
      const ph = fight.phases.find(x => x.id === r.phase);
      assert.ok(Number.isFinite(r.at) && r.at <= ph.mechanics.at(-1).end, r.key);
      assert.ok(r.actions.length);
      for (const a of r.actions) {
        assert.ok(a.note || a.skills.length, r.key);
        if (Number.isInteger(a.target)) assert.ok(SLOTS[a.target]);
      }
    }
    for (const lang of ['fr','en','de','ja']) {
      const shown = formatted(fight, lang, p);
      assert.ok(shown.every(r => r.title && r.time));
      assert.doesNotMatch(plainText(fight, lang, p), /undefined|NaN|\[object Object\]|#\d{2,}/);
      assert.ok(fight.game_names[lang].ClassJob[JOBS[job]]);
    }
  }
  assert.equal(jobs.size, 21);
  for (const lang of ['fr','en','de','ja']) {
    for (const v of Object.values(LABELS)) assert.ok(v[lang]?.length);
    for (const id of [...Object.values(SKILLS), ...Object.values(EVENTS).map(e => e.title).filter(Number.isInteger)]) {
      assert.ok(fight.game_names[lang].Action[id], lang + ' ' + id);
    }
  }
});

test('all 12 tank orders match the invulns, handovers, LB, Plume and seven Edge swaps', () => {
  const inv = { WAR:'holm', PLD:'hallowed', DRK:'living', GNB:'bolide' };
  const deadlines = { WAR:240, DRK:300, GNB:360, PLD:420 };
  for (const mt of TANKS) for (const ot of TANKS) {
    if (mt === ot) continue;
    const party = pair(mt,ot), a = assignments(party);
    const plans = ['t1','t2'].map(slot => plan({ slot, party }));
    assert.equal(plans.flatMap(actions).filter(a => a.kind === 'lb').length,1);
    assert.ok(actions(plans[a.lb]).some(a => a.kind === 'lb'));
    const pris = ['GNB','DRK','WAR','PLD'];
    assert.equal(a.middle, Number(pris.indexOf(mt) > pris.indexOf(ot)));
    for (const [i, p] of plans.entries()) {
      const used = actions(p).filter(x => x.kind === 'invuln');
      assert.ok(used.every(x => x.skills.includes(inv[p.job])));
      let last = -Infinity;
      for (const row of used.filter(e => e.phase !== 'p1')) {
        const t = fight.reference.phases[PHASES.indexOf(row.phase)].pt0 + row.at;
        assert.ok(t - last >= deadlines[p.job], [mt, ot, row.key].join('/'));
        last = t;
      }
      assert.equal(has(p, 'mercy','holm'), p.job === 'WAR');
      assert.equal(has(p, 'heel',inv[p.job]), a.war < 0 && i === 0);
      assert.equal(has(p, 'soul',inv[p.job]), a.war >= 0 || i === 1);
      assert.equal(has(p, 'heel1','holm'), p.job === 'WAR');
      assert.equal(has(p, 'swap51','voke'), a.war < 0 && i === a.firstSlashes);
      assert.equal(has(p, 'swap52','voke'), i === a.secondSlashes);
      assert.ok(has(p, 'caut',inv[p.job]));
      assert.equal(has(p, 'holm','holm'), p.job === 'WAR');
      assert.equal(actions(p).filter(x => x.phase === 'p7' && x.kind === 'swap').length, 7);
      assert.equal(has(p, 'pull7',i ? 'shirk':'voke'), true);
      assert.equal(has(p, 'edge1','voke'), i === 1);
    }
    assert.notEqual(party[a.secondSlashes], 'DRK');
    assert.notEqual(party[a.firstSlashes], 'DRK');
    const aKeys = keys(plans[0], 'rep'), bKeys = keys(plans[1], 'rep');
    assert.ok(!aKeys.some(k=>bKeys.includes(k)));
    assert.deepEqual(new Set([...aKeys, ...bKeys]), new Set([
      'mercy','quaga','heel','ultimate','stack1','stack2','soul','rage','melees','pure',
      'quaga1','heel1','quaga2','heel2','aa1','morn','aa2','caut','am1','giga1','am2','giga2','am3',
    ]));
  }
  assert.ok(has(plan({slot:'t2',rep:'t2'}), 'quaga', 'rep'));
});

test('only assigned DPS events remain, independently for Feint, Addle and physical ranged pairs', () => {
  const first = plan({slot:'m1'}), second = plan({slot:'m2'});
  assert.equal(first.rows.length, 9);
  assert.ok(!first.phases.includes('p1') && !first.phases.includes('p4'));
  assert.ok(has(first,'am1','feint') && has(second,'am3','feint'));
  assert.ok(!has(plan({slot:'m2',party:pair('PLD','DRK')}),'heel','feint'));
  assert.ok(has(plan({slot:'r2'}),'am3','addle'));
  assert.ok(has(plan({slot:'r2',party:heals('WHM','SCH')}),'am1','addle'));
  const two = changeJob(BASE,5,'RDM');
  assert.ok(has(plan({slot:'m2',party:two}),'stack1','addle'));
  assert.ok(has(plan({slot:'r2',party:two}),'stack2','addle'));
  assert.ok(has(plan({slot:'m2',party:two}),'am3','barrier'));
  const phys = changeJob(BASE,5,'BRD');
  assert.ok(has(plan({slot:'m2',party:phys}),'wb2','troub'));
  assert.ok(has(plan({slot:'r1',party:phys}),'quaga','tact'));
  assert.ok(has(plan({slot:'r1'}),'am2','dismantle'));
  assert.equal(plan({slot:'m1',phase:'p1'}).s.phase,'all');
  assert.ok(plan({slot:'m1',phase:'p3'}).visible.every(r=>r.phase === 'p3'));
});

test('healing targets, shield partners and optional plans follow the selected party', () => {
  const sage = plan({slot:'h2'});
  assert.deepEqual(actions(sage).filter(e=>e.skills.includes('kardia')).map(e=>e.target), [1,0]);
  assert.ok(has(sage,'am2','holos') && !has(sage,'giga2heal','holos'));
  const white = plan({slot:'h2',party:heals('WHM','SGE')});
  assert.ok(!has(white,'am2','holos') && has(white,'giga2heal','holos'));
  assert.ok(!has(white,'save','diagnosis') && has(sage,'save','diagnosis'));
  assert.ok(has(plan({slot:'h1',party:heals('WHM','SGE')}),'last','bene'));
  assert.ok(has(plan({slot:'h1',ast:'early'}),'am2','macro'));
  assert.ok(has(plan({slot:'h1'}),'edge5','macro'));
  const sch = {slot:'h2',party:heals('AST','SCH')};
  assert.ok(has(plan(sch),'am2','spread'));
  assert.ok(!has(plan({...sch,sch:'compact'}),'am2','spread'));
  assert.ok(has(plan({...sch,party:heals('WHM','SCH')}),'giga2','spread'));
  assert.equal(EVENTS.transition.phase,'p6');
  assert.ok(EVENTS.transition.at < fight.reference.effects.find(e => e.aid === 29752).t);
});
