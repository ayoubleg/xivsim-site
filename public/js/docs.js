// Help page: renders the structure of docs/layout.js with the texts of docs/<lang>.js. The key bindings, the key names
// and the labels of the sim and of the extractor come from data/help.json (site/tools/export_help.py reads the sources).
import { addTexts, t, header, fight, lang, esc, showError } from './common.js';
import { TEXTS, contentLang } from './docs/texts.js';
import { SECTIONS, FIXED, keyGroups } from './docs/layout.js';

addTexts(Object.fromEntries(Object.entries(TEXTS).map(([l, texts]) => [l, Object.fromEntries(Object.entries(texts).map(([k, v]) => ['docs.' + k, v]))])));

const cl = contentLang(lang());
let help = null;

/** A label of the sim or of the extractor, as exported. */
const label = (key) => help?.labels?.[key]?.[cl] ?? help?.labels?.[key]?.en ?? '…';

/** The plain text of a key of the page, its quoted labels filled in. */
const plain = (key, vars) => t('docs.' + key, vars).replace(/\{((?:ui|x)-[a-z0-9-]+)\}/g, (m, k) => label(k));

/** The same as HTML: **bold**, `code` and [text](link) to a page or a section of this site. */
const rich = (key, vars) => esc(plain(key, vars))
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/\[([^\]]+)\]\(([/#][^)\s]*)\)/g, '<a href="$2">$1</a>');

/** A table that turns into labelled blocks on a narrow screen; `cells` are HTML. */
function table(head, rows, cls = '') {
  return `<div class="table-wrap"><table class="doc ${cls}"><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${
    rows.map((r) => `<tr>${r.map((c, i) => `<td data-th="${esc(head[i])}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

const kbd = (s) => `<kbd>${esc(s)}</kbd>`;

function binding(action, layout) {
  const key = (keys) => kbd(keys[layout][cl] ?? keys[layout].en);
  if (!action.webKeys) return key(action.keys);
  return `${esc(plain('layout.desktop'))} ${key(action.keys)}<br>${esc(plain('layout.web'))} ${key(action.webKeys)}`;
}

function keyTables() {
  const layouts = help.layouts;
  const notes = layouts.filter((l) => l.lang).map((l) => plain('layout.note', { layout: l.id.toUpperCase(), language: label(`ui-lang-${l.lang}`) }));
  const head = [plain('col.action'), plain('col.what'), ...layouts.map((l) => plain('col.layout', { layout: l.id.toUpperCase() })), plain('col.rebind')];
  return `<p class="small muted">${esc([...notes, plain('layout.other')].join(' '))}</p>` + keyGroups(help).map((g) => `<h3>${esc(g.label[cl] ?? g.label.en ?? g.id)}</h3>${
    table(head, g.actions.map((a) => [
      `<strong data-act="${esc(a.id)}">${esc(a.label[cl] ?? a.label.en)}</strong>`, rich(`act.${a.id}`),
      ...layouts.map((l) => binding(a, l.id)),
      esc(plain(a.rebind ? 'rebind.yes' : 'rebind.no')),
    ]), 'keys')}`).join('');
}

const padName = (b) => (['LS', 'RS', 'DPAD'].includes(b) ? plain(`pad.${b}`) : b);

const block = ([kind, arg, id]) => {
  switch (kind) {
    case 'h3': return `<h3${id ? ` id="${esc(id)}"` : ''}>${rich(arg)}</h3>`;
    case 'p': return `<p>${rich(arg)}</p>`;
    case 'note': return `<p class="note">${rich(arg)}</p>`;
    case 'warn': return `<p class="note warn">${rich(arg)}</p>`;
    case 'settings': return table([plain('col.option'), plain('col.use')], arg.map((key) => [
      `<strong data-setting="${esc(key)}">${esc(label(key))}</strong>`, rich(`setting.${key}`),
    ]));
    case 'ul': case 'ol': return `<${kind} class="steps">${arg.map((k) => `<li>${rich(k)}</li>`).join('')}</${kind}>`;
    case 'table': return table(arg.head.map((k) => plain(k)), arg.rows.map((r) => r.map((c) => (c.startsWith('=') ? `<code>${esc(c.slice(1))}</code>` : rich(c)))));
    case 'keys': return help ? keyTables() : `<p class="note warn">${esc(plain('nodata'))}</p>`;
    case 'fixed': return table([plain('col.keys'), plain('col.what')], FIXED.map(([k, keys]) => [keys.map((x) => kbd(x.startsWith('=') ? x.slice(1) : label(x))).join(' '), rich(k)]));
    case 'pad': return help ? table([plain('col.pad'), plain('col.what')], help.pad.map((r) => [r.buttons.map((b) => kbd(padName(b))).join(' '), rich(`padrow.${r.id}`)])) : '';
    default: return '';
  }
};

async function main() {
  const main = document.querySelector('main');
  try {
    const [r] = await Promise.all([
      fetch('/data/help.json'),
      fight('tea').catch(() => null), // the game names by id
    ]);
    if (r.ok) help = await r.json();
  } catch (e) { showError(document.getElementById('problem'), e); }
  await header('docs');
  document.documentElement.lang = lang();
  main.lang = cl;
  document.title = plain('pagetitle');
  document.getElementById('title').textContent = plain('title');
  document.getElementById('lead').textContent = plain('lead');
  document.getElementById('toc').setAttribute('aria-label', plain('toc'));
  document.getElementById('toc').innerHTML = SECTIONS.map((s) => `<a class="button" href="#${s.id}">${esc(plain(`sec.${s.id}`))}</a>`).join('');
  document.getElementById('sections').innerHTML = SECTIONS.map((s) => `<section class="panel doc-section" id="${s.id}" aria-labelledby="h-${s.id}"><h2 id="h-${s.id}">${esc(plain(`sec.${s.id}`))}</h2>${s.blocks.map(block).join('')}</section>`).join('');
  for (const link of main.querySelectorAll('a[href="/play/"]')) {
    link.href = document.querySelector('[data-nav=play]').getAttribute('href');
  }
  // the sections exist only now: follow the address (docs.html#keys)
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

main();
