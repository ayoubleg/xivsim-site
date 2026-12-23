// Shared helpers of the site pages: language (English base, French beside it), header, pack data.
// Pages are plain ES modules, no build step.
import { nameIndex, localizeNames } from './names.js';
import { playLink, siteLink } from './play-link.js';

const LANG_KEY = 'xivsim.site.lang';
// Look of the site (js/theme.js applies it before the first paint); separate from the sim's own "Interface" setting.
const THEME_KEY = 'xivsim.site.theme';
const THEMES = [['strike', 'Strike'], ['ffxiv', 'FFXIV']];
// The names of the game (actions, statuses, jobs, enemies) exist in the four languages of the game client (the official
// names by id, from the game data); the texts of the site are written in the four languages, and a key missing in one
// falls back to English. The texts of a pack exist in English and French (locales/*.ftl), the other two fall back to English.
export const LANGS = ['en', 'fr', 'de', 'ja'];
export const ROLES = ['t1', 't2', 'h1', 'h2', 'm1', 'm2', 'r1', 'r2'];
export const ROLE_KIND = { t1: 'tank', t2: 'tank', h1: 'healer', h2: 'healer', m1: 'dps', m2: 'dps', r1: 'dps', r2: 'dps' };

export function lang() {
  const saved = localStorage.getItem(LANG_KEY);
  if (LANGS.includes(saved)) return saved;
  const nav = (navigator.language || 'en').toLowerCase().slice(0, 2);
  return LANGS.includes(nav) ? nav : 'en';
}

const COMMON = {
  en: {
    'nav.play': 'Play', 'nav.strats': 'Strats', 'nav.analyze': 'Log analysis', 'nav.download': 'Download', 'nav.docs': 'Help',
    'nav.login': 'Log in', 'nav.logout': 'Log out', 'nav.private': 'Private build', 'nav.public': 'Public build', 'nav.theme': 'Site theme', 'nav.lang': 'Language',
    'role.t1': 'MT', 'role.t2': 'OT', 'role.h1': 'H1', 'role.h2': 'H2', 'role.m1': 'M1', 'role.m2': 'M2', 'role.r1': 'R1', 'role.r2': 'R2',
    'common.loading': 'Loading…', 'common.error': 'Something went wrong: ', 'common.nodata': 'The site data is missing. Run python -I site/build.py, then reload.',
    'unit.mb': 'MB', 'unit.kb': 'kB',
  },
  fr: {
    'nav.play': 'Jouer', 'nav.strats': 'Strats', 'nav.analyze': 'Analyse de log', 'nav.download': 'Télécharger', 'nav.docs': 'Aide',
    'nav.login': 'Connexion', 'nav.logout': 'Déconnexion', 'nav.private': 'Version privée', 'nav.public': 'Version publique', 'nav.theme': 'Thème du site', 'nav.lang': 'Langue',
    'role.t1': 'MT', 'role.t2': 'OT', 'role.h1': 'H1', 'role.h2': 'H2', 'role.m1': 'M1', 'role.m2': 'M2', 'role.r1': 'R1', 'role.r2': 'R2',
    'common.loading': 'Chargement…', 'common.error': 'Un problème est survenu : ', 'common.nodata': 'Les données du site manquent. Lance python -I site/build.py, puis recharge.',
    'unit.mb': 'Mo', 'unit.kb': 'ko',
  },
  de: {
    'nav.play': 'Spielen', 'nav.strats': 'Strategien', 'nav.analyze': 'Loganalyse', 'nav.download': 'Herunterladen', 'nav.docs': 'Hilfe',
    'nav.login': 'Anmelden', 'nav.logout': 'Abmelden', 'nav.private': 'Private Version', 'nav.public': 'Öffentliche Version', 'nav.theme': 'Design der Website', 'nav.lang': 'Sprache',
    'role.t1': 'MT', 'role.t2': 'OT', 'role.h1': 'H1', 'role.h2': 'H2', 'role.m1': 'M1', 'role.m2': 'M2', 'role.r1': 'R1', 'role.r2': 'R2',
    'common.loading': 'Wird geladen…', 'common.error': 'Etwas ist schiefgelaufen: ', 'common.nodata': 'Die Daten der Website fehlen. Führe python -I site/build.py aus und lade die Seite neu.',
    'unit.mb': 'MB', 'unit.kb': 'kB',
  },
  ja: {
    'nav.play': 'プレイ', 'nav.strats': '攻略', 'nav.analyze': 'ログ分析', 'nav.download': 'ダウンロード', 'nav.docs': 'ヘルプ',
    'nav.login': 'ログイン', 'nav.logout': 'ログアウト', 'nav.private': 'プライベート版', 'nav.public': '公開版', 'nav.theme': 'サイトのテーマ', 'nav.lang': '言語',
    'role.t1': 'MT', 'role.t2': 'ST', 'role.h1': 'H1', 'role.h2': 'H2', 'role.m1': 'D1', 'role.m2': 'D2', 'role.r1': 'D3', 'role.r2': 'D4',
    'common.loading': '読み込み中…', 'common.error': 'エラーが発生しました: ', 'common.nodata': 'サイトのデータがありません。python -I site/build.py を実行してから、再読み込みしてください。',
    'unit.mb': 'MB', 'unit.kb': 'kB',
  },
};

let dict = Object.fromEntries(LANGS.map((l) => [l, { ...(COMMON[l] || {}) }]));

/** Adds the texts of a page: { en: {key: text}, fr: {key: text} }. */
export function addTexts(pageTexts) {
  for (const l of LANGS) Object.assign(dict[l], pageTexts[l] || {});
}

/**
 * Text of a key in the current language (English when the French one is missing), with {name} placeholders.
 * A text may name a game object by its sheet and id ("@Action:18557", "@Status:2153", "@BNpcName:9220") or a key of
 * the pack ("@pack:tea-p4-word-defamation"): each reference becomes the official name of the current language.
 * When one of them has no name in the data, the English text of the key is shown.
 */
export function t(key, vars) {
  let s = dict[lang()][key] ?? dict.en[key] ?? key;
  if (s.includes('@')) s = fillRefs(s) ?? dict.en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return loc(s);
}

/** The text with its references replaced by names (null when one has no name in the data). */
export function fillRefs(s) {
  let missing = false;
  const out = s.replace(/@(Action|Status|BNpcName|pack):([\w-]+)/g, (m, sheet, id) => {
    const name = sheet === 'pack'
      ? packTexts?.[lang()]?.[id] ?? packTexts?.en?.[id]
      : gameNames?.[lang()]?.[sheet]?.[id] ?? gameNames?.en?.[sheet]?.[id];
    if (name === undefined) missing = true;
    return name ?? m;
  });
  return missing ? null : out;
}

/** Fills every [data-i18n] (text), [data-i18n-placeholder], [data-i18n-title] and [data-i18n-aria] (aria-label) of the page. */
export function applyTexts(root = document) {
  document.documentElement.lang = lang();
  for (const e of root.querySelectorAll('[data-i18n]')) e.textContent = t(e.dataset.i18n);
  for (const e of root.querySelectorAll('[data-i18n-placeholder]')) e.placeholder = t(e.dataset.i18nPlaceholder);
  for (const e of root.querySelectorAll('[data-i18n-title]')) e.title = t(e.dataset.i18nTitle);
  for (const e of root.querySelectorAll('[data-i18n-aria]')) e.setAttribute('aria-label', t(e.dataset.i18nAria));
}

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function fmtSize(bytes) {
  return bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} ${t('unit.mb')}` : `${Math.max(1, Math.round(bytes / 1e3))} ${t('unit.kb')}`;
}

/** mm:ss(.d) of a number of seconds. */
export function fmtTime(s, decimals = 0) {
  const neg = s < 0;
  s = Math.abs(s);
  const m = Math.floor(s / 60);
  const r = s - m * 60;
  const sec = decimals ? r.toFixed(decimals).padStart(3 + decimals, '0') : String(Math.floor(r)).padStart(2, '0');
  return `${neg ? '-' : ''}${m}:${sec}`;
}

let siteInfo = null;
/** /api/site: profile, served archives and programs, default relay, whether the server holds an FF Logs key. */
export async function site() {
  if (!siteInfo) siteInfo = fetch('/api/site').then((r) => (r.ok ? r.json() : Promise.reject(new Error(`/api/site ${r.status}`))));
  return siteInfo;
}

const theme = () => (document.documentElement.dataset.theme === 'ffxiv' ? 'ffxiv' : 'strike');

/** Applies and remembers a theme: CSS only, so no reload. */
function setTheme(id) {
  if (id === 'ffxiv') document.documentElement.dataset.theme = id;
  else delete document.documentElement.dataset.theme;
  localStorage.setItem(THEME_KEY, id);
}

/** Header with the navigation, the theme and language switches and the lock button. `page` = home | strats | analyze | download | docs. */
export async function header(page) {
  const el = document.querySelector('header.site');
  if (!el) return;
  const links = [['play', playLink(location, lang())], ['strats', '/strats.html'], ['analyze', '/analyze.html'], ['download', '/download.html'], ['docs', '/docs.html']];
  el.innerHTML = `
    <a class="brand" href="${esc(siteLink(location, '/'))}"><img src="/replay.svg" width="32" height="32" alt="">xivsim</a>
    <nav aria-label="Site">${links.map(([k, href]) => `<a data-nav="${k}" href="${esc(k === 'play' ? href : siteLink(location, href))}"${k === page ? ' aria-current="page"' : ''}>${esc(t('nav.' + k))}</a>`).join('')}</nav>
    <span class="grow"></span>
    <span class="badge" id="profile-badge"></span>
    <div class="langs themes" role="group" aria-label="${esc(t('nav.theme'))}" title="${esc(t('nav.theme'))}">${THEMES.map(([id, name]) => `<button type="button" data-theme-pick="${id}" aria-pressed="${id === theme()}">${name}</button>`).join('')}</div>
    <div class="langs" role="group" aria-label="${esc(t('nav.lang'))}">${LANGS.map((l) => `<button type="button" data-lang="${l}"${l === lang() ? ' aria-pressed="true"' : ' aria-pressed="false"'}>${l.toUpperCase()}</button>`).join('')}</div>
    <a class="button" id="login-link" hidden href="/login?next=${encodeURIComponent(location.pathname)}">${esc(t('nav.login'))}</a>
    <form method="post" action="/logout" id="logout-form" hidden><input type="hidden" name="next" value="${esc(location.pathname)}"><button type="submit">${esc(t('nav.logout'))}</button></form>`;
  const picks = el.querySelectorAll('[data-theme-pick]');
  for (const b of picks) {
    b.addEventListener('click', () => {
      setTheme(b.dataset.themePick);
      for (const other of picks) other.setAttribute('aria-pressed', String(other === b));
    });
  }
  for (const b of el.querySelectorAll('[data-lang]')) {
    b.addEventListener('click', () => {
      localStorage.setItem(LANG_KEY, b.dataset.lang);
      location.reload();
    });
  }
  try {
    const info = await site();
    el.dataset.profile = info.profile;
    el.querySelector('#profile-badge').textContent = t(info.profile === 'private' ? 'nav.private' : 'nav.public');
    el.querySelector('#login-link').hidden = info.profile !== 'public' || !info.login;
    el.querySelector('#logout-form').hidden = info.profile !== 'private';
    // Login and logout can change the download catalog while a page is in the back-forward cache.
    window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
  } catch (_) { /* the page reports its own loading errors */ }
}

/** site/data/index.json: the fights the site knows. */
export async function fights() {
  const r = await fetch('/data/index.json');
  if (!r.ok) throw new Error(t('common.nodata'));
  return (await r.json()).fights;
}

const fightCache = new Map();
// Game names of the last fight asked for (site/data game_names, from the game.<lang>.toml of the packs): the texts in
// another language take their game names from it by id, see names.js.
let gameNames = null, nameIdx = null, packTexts = null;
/** Text with the English game names replaced by the official names of the current language. */
export function loc(s) {
  return localizeNames(s, lang(), gameNames, nameIdx);
}
/** site/data/<id>.json: timeline, strats, waymarks, ids, texts, rules and the reference run of a fight. */
export function fight(id) {
  if (!fightCache.has(id)) {
    fightCache.set(id, fetch(`/data/${encodeURIComponent(id)}.json`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(t('common.nodata'))))));
  }
  // also for a fight already read: the pages switch back and forth between fights
  return fightCache.get(id).then((f) => {
    gameNames = f.game_names || null;
    packTexts = f.texts || null;
    nameIdx = nameIndex(gameNames);
    return f;
  });
}

/** A text of the pack (Fluent key of its locales) in the current language; placeholders are left as they are. */
export function packText(f, key) {
  if (!key) return '';
  return loc(f.texts?.[lang()]?.[key] ?? f.texts?.en?.[key] ?? key);
}

export function phaseLabel(fight, phase) {
  if (!phase) return '';
  if (phase.number) return `P${phase.number}`;
  return phase.label && fight ? packText(fight, phase.label) : phase.id;
}

/** Name of a job in the current language from the English name FF Logs gives ("DarkKnight"), else that name. */
export function jobName(f, english) {
  const key = String(english || '').replace(/\s+/g, '').toLowerCase();
  const en = f.game_names?.en?.ClassJob || {};
  const id = Object.keys(en).find((k) => en[k].replace(/\s+/g, '').toLowerCase() === key);
  const name = id && (f.game_names?.[lang()]?.ClassJob?.[id] ?? en[id]);
  if (!name) return english || '';
  // the sheet stores job names in lower case; shown with a capital on each word in English, on the first elsewhere
  return name.replace(lang() === 'en' ? /(^|\s)(\p{Ll})/gu : /(^)(\p{Ll})/u, (m, sep, c) => sep + c.toUpperCase());
}

/** Name of the game by id (sheet = Action | Status | BNpcName ...), current language then English, else `fallback`. */
export function gameName(f, sheet, id, fallback) {
  const k = String(id);
  return f.game_names?.[lang()]?.[sheet]?.[k] ?? f.game_names?.en?.[sheet]?.[k] ?? fallback ?? `${sheet}#${id}`;
}

export function showError(el, e) {
  el.innerHTML = `<p class="error" role="alert">${esc(t('common.error'))}${esc(e?.message || e)}</p>`;
}
