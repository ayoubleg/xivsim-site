// TEA Mitsheet: the seat and the jobs pick the cells of tea-data.js. Same page parts and styles as the DSR sheet (view.js).
import { esc } from '../../common.js';
import { T } from '../text.js';
import { SLOTS, ROLES, TANKS, HEALS, MELEE, RANGED, MAGIC, kind } from './party.js';
import { local, jobName, clock } from './plan.js';
import { LABELS } from './labels.js';
import { ROWS, SKILLS, PARTY, INVULN, NOTES, TANK_NOTES, SOURCES } from './tea-data.js';

const STORE = 'xivsim.tea.mitsheet.1';
export const BASE = ['WAR', 'GNB', 'AST', 'SGE', 'DRG', 'MNK', 'MCH', 'PCT'];
export const PHASES = ['p1', 'p2', 'p3', 'p4'];
const TITLES = ['Living Liquid', 'Brute Justice', 'Alexander Prime', 'Perfect Alexander'];
const TARGETS = {
  tank: T('le tank', 'tank', 'Tank', 'タンク'), ranged: T('les distants', 'ranged players', 'Fernkämpfer', '遠隔'), mt: 'MT', ot: 'OT',
};
const TEXT = {
  invuln: T('Invu', 'Invuln', 'Unverw.', '無敵'),
  legend: T('Les temps partent du début de la phase et indiquent l’impact dans le simulateur. En jeu, suis les incantations.',
    'Times start with the phase and give the hit in the simulator. In game, follow the casts.',
    'Die Zeiten beginnen mit der Phase und zeigen den Treffer im Simulator. Achte im Spiel auf die Zauber.',
    '時間はフェーズ開始からで、シミュレーターでの着弾です。実戦では詠唱に合わせてください。'),
  notes: T('Répartition LPDU au niveau 80, d’après les feuilles de sounox.', 'LPDU assignments at level 80, from the sheets by sounox.',
    'LPDU-Einteilung auf Stufe 80 nach den Tabellen von sounox.', 'レベル80のLPDU分担。sounox氏のシートに基づく。'),
};

export const available = (i) => (i < 2 ? TANKS : i < 4 ? HEALS : i < 6 ? MELEE : i === 6 ? RANGED : MAGIC);
const partyOK = (p) => Array.isArray(p) && p.length === 8 && new Set(p).size === 8 && p.every((job, i) => available(i).includes(job));
export function teaSettings(input = {}) {
  return {
    party: [...(partyOK(input.party) ? input.party : BASE)],
    slot: SLOTS.includes(input.slot) ? input.slot : 't1',
    phase: PHASES.includes(input.phase) ? input.phase : 'all',
  };
}
export function readTea(params, saved = {}) {
  const q = { ...saved, phase: params.get('focus') };
  if (params.has('party')) q.party = params.get('party').split('.').map((j) => j.toUpperCase());
  if (params.has('role')) q.slot = params.get('role');
  return teaSettings(q);
}
export function loadTea(params) {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(STORE)) || {}; } catch { saved = {}; }
  return readTea(params, saved);
}
export function teaParams(state) {
  const s = teaSettings(state);
  const p = new URLSearchParams({ fight: 'tea', strat: 'lpdu', view: 'mitsheet', role: s.slot, party: s.party.join('.') });
  if (s.phase !== 'all') p.set('focus', s.phase);
  return p;
}
export function swapJob(party, i, job) {
  if (!available(i).includes(job)) return party;
  const next = [...party], old = next.indexOf(job);
  if (old !== -1) next[old] = next[i];
  next[i] = job;
  return next;
}

/** "a b>ot@note;c" -> calls with skill ids, target and note keys. */
function parse(cell, job) {
  return cell.split(';').filter(Boolean).map((call) => {
    const [head, note = ''] = call.split('@');
    const [names, target = ''] = head.split('>');
    const out = { skills: [], notes: [], target, kind: 'skill' };
    for (const name of names.split(' ').filter(Boolean)) {
      if (name === 'cards') { out.notes.push('cards'); continue; }
      if (name === 'invuln') out.kind = 'invuln';
      if (name === 'voke' || name === 'shirk') out.kind = 'swap';
      const id = SKILLS[name === 'party' ? PARTY[job] : name === 'invuln' ? INVULN[job] : name];
      if (!id) throw new Error('Unknown TEA skill ' + name + ' for ' + job);
      out.skills.push(id);
    }
    if (note) {
      if (!NOTES[note]) throw new Error('Unknown TEA note ' + note);
      out.notes.push(note);
    }
    return out;
  });
}

export function teaPlan(input) {
  const s = teaSettings(input), i = SLOTS.indexOf(s.slot), job = s.party[i];
  const [mt, ot] = s.party;
  const rows = [];
  for (const row of ROWS) {
    const cells = [];
    if (i === 0) cells.push(ot === 'WAR' && row.warOt != null ? row.warOt : row.mt?.[job]);
    if (i === 1) cells.push(mt === 'PLD' && row.pldMt != null ? row.pldMt : row.ot?.[job]);
    if (i < 2) { const shared = row[s.slot]; cells.push(typeof shared === 'object' ? shared[job] : shared); }
    else if (i < 4) cells.push(row[job]);
    else cells.push(row[s.slot]);
    cells.push(row.extra?.[job], row.everyone);
    if (row.tip && ['SCH', 'SGE'].includes(job)) cells.push('@' + row.tip);
    const actions = cells.filter(Boolean).flatMap((c) => parse(c, job));
    if (actions.length) rows.push({ phase: row.p, at: row.at, title: row.title, n: row.n, actions });
  }
  const phases = PHASES.filter((p) => rows.some((r) => r.phase === p));
  const phase = phases.includes(s.phase) ? s.phase : 'all';
  return { s: { ...s, phase }, i, job, rows, phases, visible: rows.filter((r) => phase === 'all' || r.phase === phase) };
}

export function teaFormatted(f, l, p) {
  const name = (id) => f.game_names[l]?.Action?.[id] || f.game_names.en?.Action?.[id] || '#' + id;
  const title = (v) => (Array.isArray(v) ? v.map(name).join(' / ') : typeof v === 'number' ? name(v) : local(v, l));
  return p.visible.map((r) => ({
    phase: r.phase, time: clock(r.at), title: [title(r.title), r.n].filter((v) => v != null).join(' '),
    actions: r.actions.map((a) => ({
      kind: a.kind, badge: a.kind === 'invuln' ? local(TEXT.invuln, l) : '', skills: a.skills.map(name),
      target: a.target ? local(TARGETS[a.target], l) : '', note: a.notes.map((k) => local(NOTES[k], l)).join(' '),
    })),
  }));
}

function markup(f, l, p) {
  const { s, i, job, phases, visible } = p;
  const text = (k) => esc(local(TEXT[k] || LABELS[k], l));
  const seats = s.party.map((j, k) => `<div class="ms-member ms-${kind(k)}${k === i ? ' ms-me' : ''}">
    <button type="button" aria-pressed="${k === i}" data-ms-slot="${SLOTS[k]}" aria-label="${text('role')} · ${ROLES[k]}">${ROLES[k]}</button>
    <div class="ms-job"><select aria-label="${text('jobs')} · ${ROLES[k]}" data-ms-job="${k}">${available(k).map((v) =>
    `<option value="${v}"${v === j ? ' selected' : ''}>${v} · ${esc(jobName(f, l, v))}</option>`).join('')}</select><span aria-hidden="true">${j}</span></div>
  </div>`).join('');
  const rows = teaFormatted(f, l, p);
  const boss = (id) => {
    const k = Object.entries(f.game_names.en?.BNpcName || {}).find(([, n]) => n === TITLES[PHASES.indexOf(id)])?.[0];
    return f.game_names[l]?.BNpcName?.[k] || TITLES[PHASES.indexOf(id)];
  };
  const call = (a) => `<div class="ms-call ms-${a.kind}">${a.badge ? `<span class="ms-badge">${esc(a.badge)}</span>` : ''}
    ${a.skills.map((n) => `<b>${esc(n)}</b>`).join('<span class="ms-plus"> + </span>')}
    ${a.target && a.skills.length ? `<span class="ms-target">→ ${esc(a.target)}</span>` : ''}
    ${a.note ? `<span class="ms-note">${esc(a.note + (a.target && !a.skills.length ? ' → ' + a.target : ''))}</span>` : ''}</div>`;
  const sections = phases.filter((id) => rows.some((r) => r.phase === id)).map((id) => `<section class="ms-phase" data-ms-section="${id}">
    <h3><span>${id.toUpperCase()}</span>${esc(boss(id))}</h3>
    <ol>${rows.filter((r) => r.phase === id).map((r) => `<li><span class="ms-time">${r.time}</span><div class="ms-attack">${esc(r.title)}</div>
      <div class="ms-instructions">${r.actions.map(call).join('')}</div></li>`).join('')}</ol></section>`).join('');
  return `<div class="ms-layout">
    <aside class="ms-party panel">
      <div class="ms-between"><h2>${text('party')}</h2><button type="button" data-ms-action="reset">${text('reset')}</button></div>
      <p class="muted small">${text('hint')}</p>
      <div class="ms-members" role="group" aria-label="${text('role')}">${seats}</div>
    </aside>
    <div class="ms-plan ms-${kind(i)}">
      <div class="ms-head">
        <div class="ms-between">
          <div class="ms-profile"><span class="ms-mark">${ROLES[i]}</span><div><h2>${esc(jobName(f, l, job))}</h2>
            <div class="small muted" aria-live="polite">TEA · LPDU · ${visible.length} ${l === 'ja' || visible.length === 1 ? text('single') : l === 'de' ? text('times') : text('times').toLowerCase()}</div></div></div>
          <div class="ms-actions"><button type="button" data-ms-action="link">${text('link')}</button><button type="button" data-ms-action="print">${text('print')}</button></div>
        </div>
        <div class="ms-filters seg" role="group" aria-label="${text('phase')}">${['all', ...phases].map((k) =>
    `<button type="button" aria-pressed="${k === s.phase}" data-ms-phase="${k}">${k === 'all' ? text('all') : k.toUpperCase()}</button>`).join('')}</div>
        <div class="ms-notice" role="status"></div>
        ${i < 2 ? TANK_NOTES.map((n) => `<p class="ms-warn">${esc(local(n, l))}</p>`).join('') : ''}
        <p class="small muted">${text('legend')}</p>
        <p class="ms-print-party">${s.party.map((j, k) => ROLES[k] + ' ' + j).join(' · ')}</p>
      </div>
      <div class="ms-cols"><span>${text('times')}</span><span>${text('actions')}</span></div>
      ${sections}
      <details class="ms-sources" open><summary>${text('sources')}</summary><p>${text('notes')}</p>
        <div>${SOURCES.map(([n, url]) => `<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(n)} ↗</a>`).join('')}</div>
      </details>
    </div>
  </div>`;
}

export function mountTea(root, f, l, initial, changed) {
  function draw(state, focus) {
    const p = teaPlan(state), { s } = p;
    root.innerHTML = markup(f, l, p);
    changed(s);
    if (focus) root.querySelector(focus)?.focus({ preventScroll: true });
    const redraw = (next, selector) => {
      try { localStorage.setItem(STORE, JSON.stringify(next)); } catch { /* still usable in private browsing */ }
      draw(next, selector);
    };
    for (const b of root.querySelectorAll('[data-ms-slot]')) b.onclick = () => redraw({ ...s, slot: b.dataset.msSlot }, `[data-ms-slot="${b.dataset.msSlot}"]`);
    for (const b of root.querySelectorAll('[data-ms-phase]')) b.onclick = () => redraw({ ...s, phase: b.dataset.msPhase }, `[data-ms-phase="${b.dataset.msPhase}"]`);
    for (const el of root.querySelectorAll('[data-ms-job]')) {
      const k = Number(el.dataset.msJob);
      el.onchange = () => redraw({ ...s, party: swapJob(s.party, k, el.value) }, `[data-ms-job="${k}"]`);
    }
    const act = (k) => root.querySelector(`[data-ms-action="${k}"]`);
    act('reset').onclick = () => redraw(teaSettings({ slot: s.slot }), '[data-ms-action="reset"]');
    act('print').onclick = () => window.print();
    act('link').onclick = async () => {
      const url = new URL(location.pathname, location.origin);
      url.hash = teaParams(s);
      const notice = root.querySelector('.ms-notice');
      try { await navigator.clipboard.writeText(url.href); notice.textContent = local(LABELS.copied, l); } catch { notice.textContent = url.href; }
    };
  }
  draw(initial);
}
