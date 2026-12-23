// The Help page (docs.html): every action of the sim's key table is on it, with its name, its keys and a text, and every
// text and quoted label the page needs exists. Needs site/data (python -I site/build.py, or site/tools/export_help.py
// alone, and tea.json for the game names). Run: node --test site/tests/*.test.mjs  (XIVSIM_ROOT = the sim checkout, unless
// site/ sits inside it).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { simRoot } from './lib/simroot.mjs';
import { TEXTS, contentLang } from '../public/js/docs/texts.js';
import { SECTIONS, FIXED, ANCHORS, textKeys, keyGroups } from '../public/js/docs/layout.js';

const read = (path) => fs.readFileSync(new URL(path, import.meta.url), 'utf8');
const help = JSON.parse(read('../data/help.json'));
const fight = JSON.parse(read('../data/tea.json'));

// read from the source itself, not from the export: an action added to the table fails here until it is on the page
const table = /^acts! \{\r?\n([\s\S]*?)^\}/m.exec(fs.readFileSync(path.join(simRoot(), 'crates/app/src/ui/keys.rs'), 'utf8'))[1];
const ids = [...table.matchAll(/^\s*\w+, "(\w+)",/gm)].map((m) => m[1]);

test('every action of the key table of the sim is on the page, exported and described', () => {
  assert.ok(ids.length > 30, `only ${ids.length} actions read from keys.rs`);
  assert.deepEqual(help.actions.map((a) => a.id), ids, 'site/data/help.json is stale: python -I site/tools/export_help.py');
  assert.deepEqual(keyGroups(help).flatMap((g) => g.actions.map((a) => a.id)).sort(), [...ids].sort());
  assert.ok(SECTIONS.some((s) => s.blocks.some(([kind]) => kind === 'keys')), 'the page has no list of the bindings');
  for (const a of help.actions) {
    for (const l of ['en', 'fr']) assert.ok(TEXTS[l][`act.${a.id}`], `${l}: no text for the action ${a.id}`);
    for (const layout of help.layouts) for (const l of ['en', 'fr', 'de', 'ja']) assert.ok(a.keys[layout.id]?.[l], `${a.id}: no key for ${layout.id} / ${l}`);
    assert.ok(a.label.en && a.label.fr, `${a.id}: no name`);
  }
});

test('English and French have every text of the page; another language has all of them or none', () => {
  const need = textKeys(help);
  for (const l of Object.keys(TEXTS)) {
    if (contentLang(l) !== l) continue;
    assert.deepEqual([...need].filter((k) => !TEXTS[l][k]), [], `${l}: missing texts`);
    assert.deepEqual(Object.keys(TEXTS[l]).filter((k) => !need.has(k)), [], `${l}: texts the page never shows`);
  }
  assert.equal(contentLang('en'), 'en');
  assert.equal(contentLang('fr'), 'fr');
});

test('the four languages have exactly the same texts of the page (en, fr, de, ja)', () => {
  const en = Object.keys(TEXTS.en).sort();
  for (const l of ['fr', 'de', 'ja']) {
    const keys = Object.keys(TEXTS[l]).sort();
    assert.deepEqual(keys.filter((k) => !en.includes(k)), [], `${l}: texts that en does not have`);
    assert.deepEqual(en.filter((k) => !keys.includes(k)), [], `${l}: texts missing`);
    for (const k of en) assert.ok(TEXTS[l][k].trim().length > 0, `${l} ${k}: empty text`);
  }
});

test('every quoted label, game name and link of the texts resolves', () => {
  const sections = new Set([...SECTIONS.map((s) => s.id), ...ANCHORS]);
  const pages = new Set(fs.readdirSync(new URL('../public/', import.meta.url)).map((f) => `/${f}`).concat('/'));
  // /play/ is served from the separate WebGPU bundle.
  assert.ok(fs.existsSync(path.join(simRoot(), 'web/index.html')));
  pages.add('/play/');
  for (const [l, texts] of Object.entries(TEXTS)) {
    for (const [key, s] of Object.entries(texts)) {
      for (const [, k] of s.matchAll(/\{((?:ui|x)-[a-z0-9-]+)\}/g)) assert.ok(help.labels[k]?.[l], `${l} ${key}: label {${k}} not exported`);
      for (const [, sheet, id] of s.matchAll(/@(Action|Status|BNpcName):(\d+)/g)) assert.ok(fight.game_names.en[sheet]?.[id], `${l} ${key}: no game name for @${sheet}:${id}`);
      for (const [, href] of s.matchAll(/\]\(([^)]*)\)/g)) assert.ok(href.startsWith('#') ? sections.has(href.slice(1)) : pages.has(href), `${l} ${key}: link ${href} leads nowhere`);
      // names of the sim's controls are quoted by label, never typed
      assert.equal((s.match(/\{(?!layout\}|language\})[^}]*\}/g) || []).filter((m) => !/^\{(ui|x)-[a-z0-9-]+\}$/.test(m)).length, 0, `${l} ${key}: unknown placeholder`);
    }
  }
  for (const [, keys] of FIXED) for (const k of keys) if (!k.startsWith('=')) assert.ok(help.labels[k], `fixed key label ${k} not exported`);
});

test('settings cover the actual video and audio menus, including the camera tab', () => {
  const menu = SECTIONS.find(s => s.id === 'settings').blocks;
  const groups = menu.filter(([type]) => type === 'settings').map(([, keys]) => keys);
  const rows = groups.flat();
  assert.equal(new Set(rows).size, rows.length);
  const source = file => fs.readFileSync(path.join(simRoot(), 'crates/app/src/ui', file), 'utf8');
  for (const file of ['video.rs', 'audiomenu.rs']) {
    const labels = source(file).split('pub fn label(')[1].split('\n    }')[0];
    const ids = [...labels.matchAll(/=> "(ui-vid-[\w-]+)"/g)].map(m => m[1]);
    assert.ok(ids.length > 0);
    for (const id of ids) assert.ok(rows.includes(id), id);
  }
  for (const label of rows) {
    for (const lang of ['en', 'fr', 'de', 'ja']) assert.ok(help.labels[label]?.[lang], label);
  }
  const display = groups.find(g => g.includes('ui-vid-mode'));
  assert.ok(display.includes('ui-vid-zoom-limits') && display.includes('ui-vid-overview'));
});

test('the Help page is in the navigation', () => {
  assert.match(read('../public/js/common.js'), /\['docs', '\/docs\.html'\]/);
});
