import { esc } from '../../common.js';
import { T } from '../text.js';
import { ROLES, SLOTS, BASE, PHASES, settings, changeJob, available, kind, tag, reprisalA, readSheet, sheetParams } from './party.js';
import { local, plan, formatted, plainText, jobName, slotText } from './plan.js';
import { ranged, casters, melee } from './dps.js';
import { LABELS, SOURCES } from './labels.js';

const STORE = 'xivsim.dsr.mitsheet.1';
const TITLES = [
  T('La Voûte', 'The Vault', 'Erzbasilika', 'イシュガルド教皇庁'),
  T('Le roi Thordan', 'King Thordan', 'König Thordan', '騎神トールダン'),
  T('Nidhogg', 'Nidhogg', 'Nidhogg', 'ニーズヘッグ'),
  T('Les yeux', 'The Eyes', 'Die Augen', '竜の眼'),
  T('Retour dans le temps', 'Rewind', 'Zeitrücklauf', '時間遡行'),
  T('Thordan II', 'Thordan II', 'Thordan II', '偽典トールダン'),
  T('Les deux dragons', 'Double Dragons', 'Zwei Drachen', '二天竜'),
  T('Le roi-dragon', 'Dragon King', 'Drachenkönig', '竜詩の騎士'),
];
const selected = v => v ? ' selected' : '';
const option = (key, name, on) => '<option value="' + esc(key) + '"' + selected(on) + '>' + esc(name) + '</option>';

export function loadSheet(params) {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(STORE)) || {}; } catch { saved = {}; }
  return readSheet(params, saved);
}

function assignmentOptions({ s, i, job }, text) {
  const options = [];
  function add(k, keys, label = text) {
    options.push('<label class="ms-setting"><span>' + text(k) + '</span><select data-ms-pick="' + k + '">' +
      keys.map(v => option(v, label(v), v === s[k])).join('') + '</select></label>');
  }
  if (i < 2) {
    add('rep', ['auto', 't1', 't2'], v => v === 'auto' ? text(v) + ' · ' + s.party[reprisalA({ ...s, rep: 'auto' })] : slotText(s.party, SLOTS.indexOf(v)));
    options.push('<p>' + text(i === reprisalA(s) ? 'trackA' : 'trackB') + '</p><p class="muted">' + text('pickRep') + '</p>');
  }
  if (job === 'SCH') add('sch', ['tamir', 'compact'], v => v === 'tamir' ? 'Tamir' : text(v));
  if (job === 'AST') add('ast', ['late', 'early']);
  if (i === ranged(s.party)[1]) add('ranged', ['am1', 'giga1']);
  if (i === ranged(s.party)[1] || i === casters(s.party)[0] || i === melee(s.party)[0]) add('stack', ['stack2', 'autos']);
  if (job === 'MCH') add('dismantle', ['am2', 'am1', 'giga1']);
  if (!options.length) return '';
  return '<section class="ms-opts"><h3>' + text('config') + '</h3>' + options.join('') + '</section>';
}

function composition(f, lang, p, text) {
  const { s } = p;
  const slots = s.party.map((job, i) => {
    const name = jobName(f, lang, job);
    return `<div class="ms-member ms-${kind(i)}${p.i === i ? ' ms-me' : ''}">
      <button type="button" aria-pressed="${p.i === i}" data-ms-slot="${SLOTS[i]}" aria-label="${text('role')} · ${ROLES[i]} · ${esc(name)}">${ROLES[i]}</button>
      <div class="ms-job"><select aria-label="${text('jobs')} · ${ROLES[i]}" data-ms-job="${i}">${available(i).map(j => option(j, j + ' · ' + jobName(f, lang, j), j === job)).join('')}</select><span aria-hidden="true">${job}</span></div>
    </div>`;
  }).join('');
  const healers = s.party.slice(2, 4);
  const unusual = [ranged, melee, casters].some(group => group(s.party).length > 2)
    || healers.every(j => ['WHM', 'AST'].includes(j));
  return `<aside class="ms-party panel">
    <div class="ms-between"><h2>${text('party')}</h2><button type="button" data-ms-action="reset">${text('reset')}</button></div>
    <p class="muted small">${text('hint')}</p>
    <div class="ms-members" role="group" aria-label="${text('role')}">${slots}</div>
    ${unusual ? '<p class="ms-warn">' + text('custom') + '</p>' : ''}
    ${assignmentOptions(p, text)}
  </aside>`;
}

function guideLink(f, row, state) {
  const phase = f.phases.find(p => p.id === row.phase);
  const at = Math.max(0, row.at ?? 0);
  const mech = phase?.mechanics.filter(m => m.start <= at).at(-1) || phase?.mechanics[0];
  const p = sheetParams(state);
  p.delete('view');
  p.set('phase', row.phase);
  if (mech) { p.set('mech', mech.key); p.set('at', at); }
  return '#' + p;
}
function timeline(f, lang, p, text, offline) {
  const rows = formatted(f, lang, p);
  return p.phases.filter(phase => rows.some(r => r.phase === phase)).map(phase => {
    const here = rows.filter(r => r.phase === phase);
    return `<section class="ms-phase" data-ms-section="${phase}">
      <h3><span>${tag(phase)}</span>${esc(local(TITLES[PHASES.indexOf(phase)], lang))}</h3>
      <ol>${here.map(row => {
        const title = offline ? esc(row.title) : `<a href="${esc(guideLink(f, row, p.s))}" title="${text('openGuide')}">${esc(row.title)}</a>`;
        return `<li data-ms-event="${row.key}"><span class="ms-time">${row.time}</span><div class="ms-attack">${title}</div>
          <div class="ms-instructions">${row.actions.map(a => `<div class="ms-call ms-${a.kind}">
            ${a.badge ? '<span class="ms-badge">' + esc(a.badge) + '</span>' : ''}
            ${a.skills.map(name => '<b>' + esc(name) + '</b>').join('<span class="ms-plus"> + </span>')}
            ${a.target ? '<span class="ms-target">→ ' + esc(a.target) + '</span>' : ''}
            ${a.note ? '<span class="ms-note">' + esc(a.note) + '</span>' : ''}
          </div>`).join('')}</div>
        </li>`;
      }).join('')}</ol>
    </section>`;
  }).join('');
}

function markup(f, lang, p, offline) {
  const { i, s, phases, visible, job } = p;
  const text = k => esc(local(LABELS[k], lang));
  const btn = k => '<button type="button" data-ms-action="' + k + '">' + text(k) + '</button>';
  const links = SOURCES.map(([name, url]) => '<a target="_blank" rel="noopener noreferrer" href="' + esc(url) + '">' + esc(name) + ' ↗</a>');
  const labels = ['all', ...phases].map(k => `<button type="button" aria-pressed="${k === s.phase}" data-ms-phase="${k}">${k === 'all' ? text('all') : tag(k)}</button>`);
  return `<div class="ms-layout">
    ${composition(f, lang, p, text)}
    <div class="ms-plan ms-${kind(i)}">
      <div class="ms-head">
        <div class="ms-between">
          <div class="ms-profile"><span class="ms-mark">${ROLES[i]}</span><div><h2>${esc(jobName(f, lang, job))}</h2>
            <div class="small muted" aria-live="polite">DSR · LPDU · ${visible.length} ${lang === 'ja' || visible.length === 1 ? text('single') : lang === 'de' ? text('times') : text('times').toLowerCase()}</div></div></div>
          <div class="ms-actions">${btn('copy')}${offline ? '' : btn('link')}${btn('download')}${btn('print')}</div>
        </div>
        <div class="ms-filters seg" role="group" aria-label="${text('phase')}">${labels.join('')}</div>
        <div class="ms-notice" role="status"></div>
        <p class="small muted">${text('legend')}</p>
        <p class="ms-print-party">${s.party.map((j, k) => ROLES[k] + ' ' + j).join(' · ')}</p>
      </div>
      <div class="ms-cols"><span>${text('times')}</span><span>${text('actions')}</span></div>
      ${timeline(f, lang, p, text, offline)}
      <details class="ms-sources"><summary>${text('sources')}</summary>
        <p>${text('notes')}</p><p>${text('prep')}</p><p>${text('assumptions')}</p>
        <div>${links.join('')}</div>
      </details>
    </div>
  </div>`;
}

// The clipboard may be unavailable on an offline file or an HTTP mirror.
async function copy(root, button, value, lang) {
  const feedback = root.querySelector('.ms-notice');
  try {
    await navigator.clipboard.writeText(value);
    const previous = button.textContent;
    button.textContent = local(LABELS.copied, lang);
    feedback.textContent = button.textContent;
    setTimeout(() => { button.textContent = previous; feedback.textContent = ''; }, 1800);
  } catch {
    const field = document.createElement('textarea');
    field.value = value;
    field.setAttribute('aria-label', local(LABELS.select, lang));
    field.readOnly = true;
    feedback.replaceChildren(field);
    field.focus();
    field.select();
    field.onblur = () => field.remove();
  }
}

export function mountSheet(root, f, lang, initial, changed, offline = false) {
  function draw(state, focus) {
    const p = plan(state), { s } = p;
    root.innerHTML = markup(f, lang, p, offline);
    changed(s, sheetParams(s));
    if (focus) root.querySelector(focus)?.focus({ preventScroll: true });
    const redraw = (next, selector) => {
      try { localStorage.setItem(STORE, JSON.stringify(next)); } catch { /* still usable in private browsing */ }
      draw(next, selector);
    };
    for (const b of root.querySelectorAll('[data-ms-slot]')) {
      const slot = b.dataset.msSlot;
      b.onclick = () => redraw({ ...s, slot }, '[data-ms-slot="' + slot + '"]');
    }
    for (const select of root.querySelectorAll('[data-ms-job]')) {
      const i = Number(select.dataset.msJob);
      select.onchange = () => redraw({ ...s, party: changeJob(s.party, i, select.value) }, '[data-ms-job="' + i + '"]');
    }
    for (const select of root.querySelectorAll('[data-ms-pick]')) {
      const key = select.dataset.msPick;
      select.onchange = () => redraw({ ...s, [key]: select.value }, '[data-ms-pick="' + key + '"]');
    }
    for (const b of root.querySelectorAll('[data-ms-phase]')) {
      const phase = b.dataset.msPhase;
      b.onclick = () => redraw({ ...s, phase }, '[data-ms-phase="' + phase + '"]');
    }
    for (const b of root.querySelectorAll('[data-ms-action]')) {
      b.onclick = () => {
        switch (b.dataset.msAction) {
          case 'reset': return redraw(settings({ slot: s.slot, party: BASE }), '[data-ms-action="reset"]');
          case 'print': return window.print();
          case 'link': {
            const url = new URL(location.pathname, location.origin);
            url.hash = sheetParams(s);
            return copy(root, b, url.href, lang);
          }
          case 'copy': return copy(root, b, plainText(f, lang, p), lang);
          case 'download': {
            const a = document.createElement('a');
            a.download = ['DSR', ROLES[p.i], p.job, s.phase, lang].join('-') + '.txt';
            a.href = URL.createObjectURL(new Blob(['\uFEFF', plainText(f, lang, p), '\n'], { type: 'text/plain;charset=utf-8' }));
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 500);
            break;
          }
        }
      };
    }
  }
  draw(initial);
}
