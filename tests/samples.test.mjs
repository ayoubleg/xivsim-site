// The list of sample pulls of the analysis page: every listed file exists and belongs to its fight.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SAMPLES, sampleGroups } from '../public/js/samples.js';

test('every listed sample exists, is anonymized and names its fight', () => {
  for (const [fight, list] of Object.entries(SAMPLES)) {
    for (const [file] of list) {
      const pull = JSON.parse(fs.readFileSync(new URL(`../public/sample/${file}.json`, import.meta.url), 'utf8'));
      assert.equal(pull.meta.sample, true, file);
      assert.equal(pull.meta.fightKey, fight, file);
    }
  }
});

test('sample groups follow the fight list, including fights with no samples', () => {
  const groups = sampleGroups([{ id: 'dsr' }, { id: 'other' }, { id: 'tea' }]);
  assert.deepEqual(groups.map((g) => [g.id, g.samples.length]), [['dsr', SAMPLES.dsr.length], ['other', 0], ['tea', SAMPLES.tea.length]]);
});
