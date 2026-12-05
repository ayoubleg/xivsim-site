// The game names shown by the site in fr, de and ja are the official ones of their id (game.<lang>.toml, copied into
// site/data by build.py). A text of the site that names a game object in English (pack texts, phrases of the analysis
// and of the strats) must come out with the name of its id in the language whenever the sheets have another name.
// Run: node --test site/tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { nameIndex, localizeNames } from '../public/js/names.js';
import { TEXTS as ANALYSIS_TEXTS } from '../public/js/phases.js';
import { UI as STRAT_UI } from '../public/js/strats/ui.js';
import { STRATS } from '../public/js/strats/index.js';

const fight = JSON.parse(fs.readFileSync(new URL('../data/tea.json', import.meta.url), 'utf8'));
const gn = fight.game_names;
const index = nameIndex(gn);
const LANGS = ['fr', 'de', 'ja'];

/** The texts of the site in one language: the tables {lang: {key: text}} and the T objects {fr, en, de, ja} of the strats. */
function textsIn(lang) {
  const out = [];
  for (const table of [fight.texts, ANALYSIS_TEXTS, STRAT_UI]) out.push(...Object.values(table[lang] || {}));
  const walk = (v, seen = new Set()) => {
    if (!v || typeof v !== 'object' || seen.has(v)) return;
    seen.add(v);
    if (typeof v[lang] === 'string' && 'en' in v) out.push(v[lang]);
    for (const x of Object.values(v)) walk(x, seen);
  };
  walk(STRATS);
  return out.filter((s) => typeof s === 'string');
}

/** English game names of the texts that stay English while the sheets have another name for their id. */
function untranslated(text, lang) {
  const left = [];
  for (const m of text.matchAll(index.regex)) {
    const ids = index.byName.get(m[1]) || [];
    if (ids.some(([sheet, id]) => gn[lang]?.[sheet]?.[id] && gn[lang][sheet][id] !== m[1])) left.push(m[1]);
  }
  return left;
}

test('no game name shown in fr, de or ja stays English while the game sheets have another name for its id', () => {
  const bad = [];
  for (const lang of LANGS) {
    for (const s of textsIn(lang)) {
      const shown = localizeNames(s, lang, gn, index);
      for (const name of untranslated(shown, lang)) bad.push(`${lang}: "${name}" in "${shown.slice(0, 80)}"`);
    }
  }
  assert.deepEqual(bad, []);
});

test('an English game name is replaced by the name of its id; English stays for an id with no name', () => {
  const entry = Object.entries(gn.en.Action).find(([id, v]) => v === 'Limit Cut' && gn.de.Action[id]);
  assert.ok(entry, 'Limit Cut has an id with a German name');
  assert.equal(localizeNames('Limit Cut', 'de', gn, index), gn.de.Action[entry[0]]);
  assert.equal(localizeNames('Limit Cut', 'en', gn, index), 'Limit Cut');
  assert.equal(localizeNames('Nothing English here', 'ja', gn, index), 'Nothing English here');
});
