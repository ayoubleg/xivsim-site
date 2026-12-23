import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { analysisLink, guideLink, selectPull, selectSample, supportedPulls } from '../public/js/analysis-source.js';
import { sampleGroups } from '../public/js/samples.js';
import { parseReportLink } from '../public/js/fflogs.js';

const index = [{ id: 'future' }, { id: 'tea', encounters: [1050, 1062, 1075] }, { id: 'dsr', encounters: [1065, 1076] }];
const pulls = supportedPulls(index, [
  { id: 2, encounterID: 1065 }, { id: 4, encounterID: 0 }, { id: 5, encounterID: 1075 },
  { id: 6, encounterID: 1076 }, { id: 7, encounterID: 9999 },
]);

test('the generated index routes the legacy and current FF Logs encounters to their own LPDU pack', () => {
  const built = JSON.parse(fs.readFileSync(new URL('../data/index.json', import.meta.url), 'utf8')).fights;
  for (const f of index.filter((p) => p.encounters)) {
    for (const encounterID of f.encounters) {
      const [entry] = supportedPulls(built, [{ encounterID }]);
      assert.equal(entry?.pack.id, f.id, String(encounterID));
      assert.equal(entry.pack.default_strat, 'lpdu');
    }
  }
});

test('a report keeps supported pulls in order and selects the right pack for each encounter', () => {
  assert.deepEqual(pulls.map((p) => [p.id, p.pack.id]), [[2, 'dsr'], [5, 'tea'], [6, 'dsr']]);
  assert.equal(selectPull(pulls, 2).pull.pack.id, 'dsr');
  assert.equal(selectPull(pulls, null, 5).pull.pack.id, 'tea');
  assert.equal(selectPull(pulls, 'last').pull.id, 6);
  assert.equal(selectPull(pulls, null).pick, true);
  assert.equal(selectPull(pulls.slice(0, 1), null).pull.id, 2);
});

test('an explicit unsupported pull cannot fall through to a different encounter or consume event requests', () => {
  assert.equal(selectPull(pulls, 4, 5).error, 'an.err.unsupported');
  assert.equal(selectPull(pulls.slice(0, 1), 6).error, 'an.err.unsupported');
  assert.equal(selectPull([], 'last').error, 'an.err.nofight');
  assert.deepEqual(supportedPulls([{ id: 'future' }], [{ id: 1, encounterID: 1076 }]), []);
});

test('a sample link selects an existing file or the first sample of its fight', () => {
  const groups = sampleGroups(index);
  assert.equal(selectSample(groups, '1').file, 'tea-sample');
  assert.equal(selectSample(groups, 'tea').file, 'tea-sample');
  assert.equal(selectSample(groups, 'dsr').file, 'dsr-sample');
  assert.equal(selectSample(groups, 'dsr-sample-wipe-2').file, 'dsr-sample-wipe-2');
  assert.equal(selectSample(groups, 'future'), undefined);
  assert.equal(selectSample(groups, '../sample/dsr-sample'), undefined);
});

test('switching a report, a sample or a guide keeps the relay and drops any previous private parameters', () => {
  const page = new URL('https://site.test/analyze.html?server=wss://relay.test&packs=public&report=private&fight=7&nick=Name#token=private');
  const sample = new URL(analysisLink(page, { sample: 'dsr-sample' }), page);
  assert.equal(sample.search, '?server=wss%3A%2F%2Frelay.test&packs=public&sample=dsr-sample');
  const link = parseReportLink('https://www.fflogs.com/reports/a:AbCdEfGh12345678#fight=6');
  assert.equal(analysisLink(sample, { report: link.code }), '/analyze.html?server=wss%3A%2F%2Frelay.test&packs=public&report=a%3AAbCdEfGh12345678');
  const report = new URL(analysisLink(sample, { report: link.code, fight: link.fight }), page);
  assert.equal(report.search, '?server=wss%3A%2F%2Frelay.test&packs=public&report=a%3AAbCdEfGh12345678&fight=6');
  const fight = { id: 'dsr', reference: { strat: 'lpdu' } };
  assert.equal(guideLink(new URL('https://site.test/?report=private'), fight, { id: 'p5' }, 'death', 'h2', { pt: 119.62, aid: 25553 }),
    '/strats.html#fight=dsr&strat=lpdu&phase=p5&mech=death&role=h2&at=119.62&event=25553');
  assert.equal(guideLink(report, fight, { id: 'intermission' }, 'rewind', 'r2'),
    '/strats.html?server=wss%3A%2F%2Frelay.test&packs=public#fight=dsr&strat=lpdu&phase=intermission&mech=rewind&role=r2');
  assert.equal(guideLink(new URL('https://site.test/'), fight, { id: 'p7' }), '/strats.html#fight=dsr&strat=lpdu&phase=p7');
});
