// Local, single-file DSR handout. Reuse the web renderer and the generated
// dictionaries. No game files, personal settings, player records or server.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { SKILLS, EVENTS } from '../public/js/strats/mitsheet/events.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
if (!process.argv[2]) throw Error('Usage: node site/tools/build_mitsheet.mjs <output.html>');
const file = path.resolve(process.argv[2]);
const fight = JSON.parse(read('data/dsr.json'));
const wanted = new Set([...Object.values(SKILLS), ...Object.values(EVENTS).map(e => e.title).filter(Number.isInteger)]);
const game_names = {};
for (const lang of ['fr','en','de','ja']) {
  const { Action, ClassJob } = fight.game_names[lang];
  for (const id of wanted) if (!Action[id]) throw Error('Missing ' + lang + ' Action ' + id + ', run site/build.py first');
  game_names[lang] = { ClassJob, Action: Object.fromEntries([...wanted].map(id => [id, Action[id]])) };
}
const shim = `import { loadSheet, mountSheet } from './public/js/strats/mitsheet/view.js';
const fight = ${JSON.stringify({ game_names })};
const root = document.querySelector('#ms-root');
const picker = document.querySelector('#lang');
let current;
function render() {
  const lang = picker.value;
  document.documentElement.lang = lang;
  mountSheet(root, fight, lang, current, (s, params) => {
    current = s;
    params.set("lang", lang);
    try { history.replaceState(null, '', '#' + params); } catch { /* local file host */ }
  }, true);
}
function init() {
  const params = new URLSearchParams(location.hash.slice(1));
  current = loadSheet(params);
  picker.value = ['fr', 'en', 'de', 'ja'].includes(params.get('lang')) ? params.get('lang') : 'fr';
  render();
}
picker.addEventListener('change', render);
window.addEventListener('hashchange', init);
init();`;
const bin = process.platform === 'win32' ? '@esbuild/win32-' + process.arch + '/esbuild.exe' : '.bin/esbuild';
const script = execFileSync(path.resolve(root, '../cloudflare/node_modules', bin),
  ['--bundle', '--format=iife', '--target=es2022', '--legal-comments=none', '--charset=utf8', '--minify'], {
    cwd: root, encoding: 'utf8', windowsHide: true, input: shim,
  });
const css = read('public/css/site.css').replace(/@font-face\s*\{[^}]*\}/g, '').replace(/url\([^)]+\)/g, 'none')
  + '\n' + read('public/css/mitsheet.css');
const html = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>XIVSim · DSR · Mitsheet LPDU</title><style>${css}</style></head>
<body><main><div class="ms-offline ms-between"><h1>DSR · Mitsheet LPDU</h1>
<select id="lang" aria-label="Langue / Language / Sprache / 言語"><option value="fr">Français</option><option value="en">English</option><option value="de">Deutsch</option><option value="ja">日本語</option></select></div>
<div id="ms-root"></div></main><script>${script.replace(/<\/script/gi, '<\\/script')}</script></body></html>\n`;
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, html, 'utf8');
console.log(path.basename(file), Buffer.byteLength(html), 'bytes');
