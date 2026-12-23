import { test } from 'node:test';
import assert from 'node:assert/strict';
import { publicDownloads, downloadHref } from '../public/js/release-links.js';

const sim = 'https://github.com/ayoubleg/xivsim/releases';
const extract = 'https://github.com/ayoubleg/xivsim-extract/releases';
const releases = {
  sim, extract, packs: sim, tags: { sim: 'v0.1.29', extract: 'v0.1.0' },
  programs: [
    { role: 'sim', name: 'xivsim.exe' },
    { role: 'plugin', name: 'lemegeton.xivplugin.so' },
    { role: 'extract', name: 'xivsim-extract-gui-macos-arm64' },
  ],
  combatPacks: [{ fight: 'tea', name: 'tea-public.xpk', version: '0.1.14' }],
};

test('release tags and direct file paths stay separate from private downloads', () => {
  const { pages, programs, packs } = publicDownloads(releases);
  assert.deepEqual(pages, { sim: sim + '/tag/v0.1.29', extract: extract + '/tag/v0.1.0' });
  assert.deepEqual(programs.map(f => downloadHref(f.url)), [
    sim + '/download/v0.1.29/xivsim.exe',
    sim + '/download/v0.1.29/lemegeton.xivplugin.so',
    extract + '/download/v0.1.0/xivsim-extract-gui-macos-arm64',
  ]);
  assert.equal(packs[0].url, sim + '/download/v0.1.29/tea-public.xpk');
  assert.equal(packs[0].version, '0.1.14');
  assert.equal(downloadHref('/files/xivsim.exe'), '/files/xivsim.exe?dl=1');
});

test('rejects private packs and invalid asset paths', () => {
  assert.throws(() => publicDownloads({ ...releases, combatPacks: [{fight: 'tea', name: 'tea.xpk'}] }));
  assert.throws(() => publicDownloads({ ...releases, programs: [{role: 'sim', name: '../xivsim.exe'}] }));
  assert.throws(() => publicDownloads({ ...releases, sim: '/files' }));
});
