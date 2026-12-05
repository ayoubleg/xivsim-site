// The mechanic labels of the analysis (phases.js TEXTS) in de and ja: a label that is the English name of a game object
// (action, status, enemy) or of a pack text must come out with the official name of its id (or the translated key of
// the pack) in the language, not stay English. A label refers to a name by "@Action:<id>", "@Status:<id>",
// "@BNpcName:<id>" or "@pack:<key>" (common.js fillRefs). Run: node --test site/tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { TEXTS as ANALYSIS_TEXTS } from '../public/js/phases.js';
import { nameIndex, localizeNames } from '../public/js/names.js';

const fight = JSON.parse(fs.readFileSync(new URL('../data/tea.json', import.meta.url), 'utf8'));
const gn = fight.game_names;
const SHEETS = ['Action', 'Status', 'BNpcName'];
const LANGS = ['de', 'ja'];

/** The name a reference stands for in a language, or undefined (same rule as common.js fillRefs). */
function nameOf(lang, ref) {
  const m = /^@(Action|Status|BNpcName|pack):([\w-]+)$/.exec(ref);
  if (!m) return undefined;
  const [, sheet, id] = m;
  if (sheet === 'pack') return fight.texts?.[lang]?.[id] ?? fight.texts?.en?.[id];
  return gn?.[lang]?.[sheet]?.[id] ?? gn?.en?.[sheet]?.[id];
}

/** The English texts of the analysis that are the exact English name of a game object or of a pack text. */
function englishNames() {
  const out = new Map();
  for (const sheet of SHEETS) {
    for (const [id, name] of Object.entries(gn?.en?.[sheet] || {})) if (name) out.set(name, `@${sheet}:${id}`);
  }
  for (const [id, text] of Object.entries(fight.texts?.en || {})) if (text && !out.has(text)) out.set(text, `@pack:${id}`);
  return out;
}

// The labels that the analysis shows in English in de or ja while a name of the game (an exact English name of an
// action, status or enemy, or a text of the pack) exists for them: their shown text (names.js localizeNames, as t() does)
// must not stay the English one.
test('a label that is a game name or a pack text is not shown in English in de and ja', () => {
  const index = nameIndex(gn);
  const names = englishNames();
  const bad = [];
  for (const [key, en] of Object.entries(ANALYSIS_TEXTS.en)) {
    if (!names.has(en)) continue;
    for (const l of LANGS) {
      const shown = localizeNames(ANALYSIS_TEXTS[l][key], l, gn, index);
      const translated = nameOf(l, names.get(en));
      if (shown === en && translated !== undefined && translated !== en) bad.push(`${l} ${key}: "${en}" stays English (${names.get(en)} is "${translated}")`);
    }
  }
  assert.deepEqual(bad, []);
});

// The labels of the sample pulls that were English in de or ja and are now linked by their id or pack key.
const LINKED = {
  de: ['p2.c.propeller', 'p2.m.enum', 'p2.s.enum', 'p3.c.alex', 'p3.l.alex', 'p3.s.crystals', 'p3.s.enum',
    'p4.m.final_word', 'p4.m.trines1', 'p4.m.trines2', 'p4.s.motion', 'p4.s.stillness', 'p4.v.motion', 'p4.v.stillness',
    'p4.c.motion', 'p4.c.stillness', 'p4.t.def', 'p4.t.stack', 'p4.n.def', 'p4.v.stack', 'p4.s.stacks', 'p4.s.plaints'],
  ja: ['p3.s.crystals', 'p4.m.final_word', 'p4.m.trines1', 'p4.m.trines2', 'p4.s.motion', 'p4.s.stillness', 'p4.v.motion',
    'p4.v.stillness', 'p4.c.motion', 'p4.c.stillness', 'p4.t.def', 'p4.n.def', 'p4.s.plaints'],
};

test('the labels linked by id or pack key stay linked, and resolve in de and ja', () => {
  const bad = [];
  for (const l of LANGS) {
    for (const key of LINKED[l]) {
      const raw = ANALYSIS_TEXTS[l][key];
      if (!raw) { bad.push(`${l} ${key}: missing`); continue; }
      const refs = raw.match(/@(?:Action|Status|BNpcName|pack):[\w-]+/g) || [];
      if (!refs.length) { bad.push(`${l} ${key}: "${raw}" is not linked`); continue; }
      for (const r of refs) if (nameOf(l, r) === undefined) bad.push(`${l} ${key}: ${r} has no name`);
    }
  }
  assert.deepEqual(bad, []);
});

test('every reference of the analysis texts has a name in de and ja', () => {
  const bad = [];
  for (const l of LANGS) {
    for (const [key, raw] of Object.entries(ANALYSIS_TEXTS[l])) {
      for (const r of raw.match(/@(?:Action|Status|BNpcName|pack):[\w-]+/g) || []) {
        if (nameOf(l, r) === undefined) bad.push(`${l} ${key}: ${r}`);
      }
    }
  }
  assert.deepEqual(bad, []);
});
