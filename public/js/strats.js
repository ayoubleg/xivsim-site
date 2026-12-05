// Strat page: by phase, one section per mechanic, one card per step (arena with zones, movements and debuffs on the
// players; what to do, why, and what my role does). Texts and steps: js/strats/p1.js .. p4.js; data: js/strats/lib.js.
import { header, addTexts, t, applyTexts, fights, fight, packText, gameName, jobName, fmtTime, ROLES, ROLE_KIND, esc, showError, lang, loc } from './common.js';
import { waymarkSvg } from './arena.js';
import { STRATS } from './strats/index.js';
import { context, buildStep } from './strats/lib.js';
import { UI } from './strats/ui.js';

addTexts(UI);

const root = document.getElementById('sv-root');
const S = { fights: [], fid: '', f: null, ctx: null, strat: '', phase: 1, role: '' };

/** Text of a {en, fr} pair in the current language (German and Japanese fall back to English). */
const tx = (v) => (v ? loc(v[lang()] ?? v.en) : '');
const TONE = { danger: '#e5484d', next: '#e8a33d', safe: '#3fb868', stack: '#4da3ff', bait: '#f5c542', water: '#38bdf8', bolt: '#b07cf0', void: '#8a6bd1', tether: '#e07ad8', move: '#d6dce8', split: '#f6f2e9' };
const BADGE = { water: '#1f7fb5', bolt: '#7d4fc0', bad: '#b8393d', nisi: '#9a6b00', judg: '#5b4bc4', stack: '#2f62c9', info: '#4a5568', tether: '#a2399b', light: '#8f7a12', dark: '#3d2a66', num: '#111827' };
const ROLE_COL = { tank: 'var(--tank)', healer: 'var(--healer)', dps: 'var(--dps)' };
const roleCol = (r) => ROLE_COL[ROLE_KIND[r]];
const jobOf = (r) => { const j = S.f.party?.[r]?.job; return j ? jobName(S.f, j) : ''; };

// ---- SVG of a step ----
const f2 = (n) => Math.round(n * 100) / 100;
const ahead = (p, angle, d) => [f2(p[0] + Math.cos(angle) * d), f2(p[1] + Math.sin(angle) * d)];
const ring = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

function areaSvg(a, many) {
  const col = TONE[a.tone] || TONE.danger;
  const [x, y] = a.at.map(f2);
  const soft = a.tone === 'next';
  const fill = soft ? 0.05 : many > 5 ? 0.07 : 0.17;
  const style = `fill="${col}" fill-opacity="${fill}" stroke="${col}" stroke-opacity="0.9" stroke-width="0.18"${soft ? ' stroke-dasharray="0.8 0.6"' : ''}`;
  const title = `<title>${esc(tx(a.name))}</title>`;
  if (a.shape === 'circle') return `<circle cx="${x}" cy="${y}" r="${a.r}" ${style}>${title}</circle>`;
  if (a.shape === 'hole') return `<circle cx="${x}" cy="${y}" r="1.7" fill="#000" stroke="${TONE.bolt}" stroke-width="0.45">${title}</circle>`;
  if (a.shape === 'path') return `<g>${title}<line x1="${x}" y1="${y}" x2="${f2(a.to[0])}" y2="${f2(a.to[1])}" stroke="${col}" stroke-width="${2 * a.r}" stroke-linecap="round" opacity="0.3"/>${arrow(a.at, a.to, col, true, 0.25)}</g>`;
  if (a.shape === 'donut') return `<path d="${ring(100, 100, 24)}${ring(x, y, a.r)}" fill-rule="evenodd" fill="${col}" fill-opacity="0.22">${title}</path><circle cx="${x}" cy="${y}" r="${a.r}" fill="${TONE.safe}" fill-opacity="0.12" stroke="${TONE.safe}" stroke-width="0.25"/>`;
  const deg = f2(((a.angle || 0) * 180) / Math.PI);
  if (a.shape === 'rect') return `<g transform="rotate(${deg} ${x} ${y})"><rect x="${x}" y="${y - a.w}" width="${a.len}" height="${2 * a.w}" ${style}>${title}</rect></g>`;
  if (a.shape === 'cone') {
    const p = ahead(a.at, a.angle - a.half, a.r), q = ahead(a.at, a.angle + a.half, a.r);
    return `<path d="M${x} ${y}L${p[0]} ${p[1]}A${a.r} ${a.r} 0 ${a.half > Math.PI / 2 ? 1 : 0} 1 ${q[0]} ${q[1]}Z" ${style}>${title}</path>`;
  }
  const band = `M${x - 45} ${y - a.w}h90v${2 * a.w}h-90ZM${x - a.w} ${y - 45}h${2 * a.w}v90h${-2 * a.w}Z`;
  return `<g transform="rotate(${deg} ${x} ${y})"><path d="${band}" fill="${col}" fill-opacity="0.16" stroke="${col}" stroke-opacity="0.5" stroke-width="0.12">${title}</path></g>`;
}

function arrow(from, to, col, dashed, width, title) {
  const ang = Math.atan2(to[1] - from[1], to[0] - from[0]);
  const tip = ahead(to, ang + Math.PI, 1.2);
  const a = ahead(tip, ang + 2.6, 1), b = ahead(tip, ang - 2.6, 1);
  return `<g stroke="${col}" fill="${col}"><line x1="${f2(from[0])}" y1="${f2(from[1])}" x2="${tip[0]}" y2="${tip[1]}" stroke-width="${width}"${dashed ? ' stroke-dasharray="0.7 0.5"' : ''}>${title ? `<title>${esc(title)}</title>` : ''}</line><path d="M${tip[0]} ${tip[1]}L${a[0]} ${a[1]}L${b[0]} ${b[1]}Z" stroke="none"/></g>`;
}

function npcSvg(npcs) {
  const seen = new Set();
  let s = '';
  for (const n of npcs) {
    if (n.id.startsWith('1EA1C9')) continue; // orb puddles: drawn as zones
    const [x, y] = n.at.map(f2);
    const name = n.nameId ? gameName(S.f, 'BNpcName', n.nameId, n.name) : n.name;
    if (/^1EA1(DF|E0|E1)/.test(n.id)) { s += `<circle cx="${x}" cy="${y}" r="1.5" fill="#000" stroke="${TONE.bolt}" stroke-width="0.35"><title>${esc(name)}</title></circle>`; continue; }
    const r = Math.min(3.2, Math.max(0.7, n.hitbox || 0));
    const tip = ahead(n.at, n.face, r + 0.9);
    s += `<g><title>${esc(name)}</title><circle cx="${x}" cy="${y}" r="${r}" class="sv-npc"/><path d="M${x} ${y}L${tip[0]} ${tip[1]}" class="sv-npc-face"/><circle cx="${x}" cy="${y}" r="0.35" class="sv-npc-dot"/></g>`;
    if (!seen.has(name)) { seen.add(name); s += `<text x="${x}" y="${f2(y - r - 0.35)}" font-size="1.05" text-anchor="middle" class="sv-npc-name">${esc(name.slice(0, 22))}</text>`; }
  }
  return s;
}

/** Stacked players are drawn a little apart so that every icon and debuff stays readable. */
function declutter(players) {
  const pts = ROLES.map((r) => [...players[r].at]);
  for (let it = 0; it < 30; it++) {
    for (let i = 0; i < 8; i++) {
      for (let j = i + 1; j < 8; j++) {
        let dx = pts[j][0] - pts[i][0], dy = pts[j][1] - pts[i][1], d = Math.hypot(dx, dy);
        if (d >= 2.3) continue;
        if (d < 0.01) { dx = Math.cos(i + j); dy = Math.sin(i + j); d = 1; }
        const push = ((2.3 - d) / 2) * 0.5;
        pts[i] = [pts[i][0] - (dx / d) * push, pts[i][1] - (dy / d) * push];
        pts[j] = [pts[j][0] + (dx / d) * push, pts[j][1] + (dy / d) * push];
      }
    }
  }
  return Object.fromEntries(ROLES.map((r, i) => [r, pts[i].map(f2)]));
}

const badgeName = (b) => (b.sid ? gameName(S.f, 'Status', b.sid, tx(b.short)) : tx(b.short));

/** The role brought forward on a card: none when the draw decides who stands where. */
const focusOf = (view) => (view.draw ? '' : S.role);

/** Players at size k (the zoom draws them smaller, hence closer to their true places). */
function playersSvg(view, k = 1) {
  const pts = k === 1 ? declutter(view.players) : Object.fromEntries(ROLES.map((r) => [r, view.players[r].at.map(f2)]));
  const focus = focusOf(view);
  const order = [...ROLES].sort((a, b) => (a === focus) - (b === focus));
  const scaled = (x, y, body) => (k === 1 ? body : `<g transform="translate(${x} ${y}) scale(${k}) translate(${-x} ${-y})">${body}</g>`);
  let discs = '', badges = '';
  for (const r of order) {
    const [x, y] = pts[r];
    const sel = focus === r, dim = focus && !sel;
    const disc = view.discs[r];
    // a number written on the disc needs no badge repeating it
    const list = view.badges[r].filter((b) => !(disc && b.tone === 'num'));
    const tip = `${t('role.' + r)} ${jobOf(r)}${view.players[r].alive ? '' : ` (${t('sv.down')})`}${view.badges[r].map((b) => `\n${badgeName(b)}`).join('')}`;
    const rad = sel ? 1.55 : 1.15;
    discs += scaled(x, y, `<g class="${dim ? 'sv-dim' : ''}"><title>${esc(tip)}</title><circle cx="${x}" cy="${y}" r="${rad}" fill="${disc ? disc.col : roleCol(r)}" class="${sel ? 'sv-me' : 'sv-pl'}"/>`
      + `<text x="${x}" y="${f2(y + (disc ? 0.5 : 0.38))}" font-size="${disc ? 1.5 : sel ? 1.3 : 1.02}" text-anchor="middle" class="sv-role">${esc(disc ? disc.text : t('role.' + r))}${view.players[r].alive ? '' : '×'}</text></g>`);
    // debuffs fan away from the centre of the arena
    const side = x < 99.5 ? -1 : 1;
    list.slice(0, 4).forEach((b, i) => {
      const label = tx(b.short);
      const w = f2(label.length * 0.54 + 0.45);
      const bx = f2(side > 0 ? x + rad - 0.15 : x - rad + 0.15 - w);
      const by = f2(y - 1.55 + i * 1.12 - (list.length > 2 ? 0.45 : 0));
      badges += scaled(x, y, `<g class="${dim ? 'sv-dim' : ''}"><title>${esc(`${t('role.' + r)} : ${badgeName(b)} - ${tx(b.desc)}`)}</title><rect x="${bx}" y="${by}" width="${w}" height="1.05" rx="0.3" fill="${BADGE[b.tone] || BADGE.info}" class="sv-badge"/>`
        + `<text x="${f2(bx + w / 2)}" y="${f2(by + 0.8)}" font-size="0.85" text-anchor="middle" class="sv-badge-text">${esc(label)}</text></g>`);
    });
  }
  return discs + badges;
}

const word = (at, text, col, size = 1.4) => `<text x="${f2(at[0])}" y="${f2(at[1])}" font-size="${size}" font-weight="700" text-anchor="middle" fill="${col}" stroke="#000" stroke-width="0.35" paint-order="stroke">${esc(text)}</text>`;

/** The new relative north: an arrow from the centre to the edge, named. */
function northSvg(angle) {
  const to = ahead([100, 100], angle, 19.5);
  return `<g>${arrow(ahead([100, 100], angle, 6), to, TONE.safe, false, 0.4, t('sv.north'))}${word(ahead([100, 100], angle, 21.5), t('sv.north.short'), TONE.safe, 1.6)}</g>`;
}

function stepSvg(view, label) {
  const many = view.areas.length;
  const focus = focusOf(view);
  let s = waymarkSvg(S.f) + view.areas.map((a) => areaSvg(a, many)).join('') + npcSvg(view.npcs);
  for (const m of view.moves) {
    if (focus && m.role !== focus) s += `<g class="sv-dim">${arrow(m.from, m.to, roleCol(m.role), true, 0.18)}</g>`;
    else s += arrow(m.from, m.to, roleCol(m.role), true, focus ? 0.4 : 0.22);
  }
  for (const l of view.lines) {
    const col = TONE[l.tone] || TONE.tether;
    const look = l.tone === 'split' ? 'stroke-width="0.4" stroke-dasharray="1.2 0.8"' : 'stroke-width="0.28" opacity="0.9"';
    s += l.tone === 'move' ? arrow(l.from, l.to, col, false, 0.22, tx(l.name))
      : `<line x1="${f2(l.from[0])}" y1="${f2(l.from[1])}" x2="${f2(l.to[0])}" y2="${f2(l.to[1])}" stroke="${col}" ${look}><title>${esc(tx(l.name))}</title></line>`;
  }
  const words = (view.north === null ? '' : northSvg(view.north)) + view.labels.map((x) => word(x.at, tx(x.text), x.col)).join('');
  const svg = (box, k, extra, aria) => `<svg class="sv-arena" viewBox="${box}" role="img" aria-label="${esc(aria)}">${s}${playersSvg(view, k)}${extra}</svg>`;
  let out = svg('76 76 48 48', 1, words, `${t('sv.arena')} : ${label}`);
  const mark = view.zoom && S.f.waymarks?.[S.strat]?.marks?.[view.zoom] || view.zoom && Object.values(S.f.waymarks || {})[0]?.marks?.[view.zoom];
  if (mark) {
    // centred on whoever stands around the mark, which is not exactly on it
    const near = ROLES.map((r) => view.players[r].at).filter((p) => Math.hypot(p[0] - mark[0], p[1] - mark[1]) <= 8);
    const c = near.length ? [0, 1].map((i) => near.reduce((a, p) => a + p[i], 0) / near.length) : mark;
    const title = t('sv.zoom', { mark: view.zoom === 'Two' ? '2' : view.zoom });
    out += `<p class="small muted">${esc(title)}</p>${svg(`${f2(c[0] - 6)} ${f2(c[1] - 6)} 12 12`, 0.35, '', title)}`;
  }
  return out;
}

// ---- text of a step ----
const roleChip = (r) => `<span class="sv-chip ${ROLE_KIND[r]}${S.role === r ? ' me' : ''}" title="${esc(jobOf(r))}">${esc(t('role.' + r))}</span>`;
const whoRow = (w) => `<li${w.roles.includes(S.role) ? ' class="me"' : ''}><span class="sv-chips">${w.roles.map(roleChip).join('')}</span><span>${esc(tx(w.text))}</span></li>`;

function legendHtml(view) {
  const zones = new Map();
  for (const a of [...view.areas, ...view.lines]) zones.set(`${a.tone}|${tx(a.name)}`, a);
  const badges = new Map();
  // the eight Limit Cut numbers share one line: the arena already shows who has which
  for (const r of ROLES) for (const b of view.badges[r]) { const num = b.tone === 'num', k = num ? '#' : tx(b.short); if (!badges.has(k)) badges.set(k, { b: num ? { ...b, short: { en: '#1-8', fr: '#1-8', de: '#1-8', ja: '#1-8' } } : b, roles: [] }); if (!num || r === S.role) badges.get(k).roles.push(r); }
  // when the draw decides, who carries what in this run says nothing about a role
  if (view.draw) for (const x of badges.values()) x.roles = [];
  let s = '';
  const north = view.north === null ? '' : `<li><i class="sv-swatch line" style="--c:${TONE.safe}"></i>${esc(t('sv.north'))}</li>`;
  if (zones.size || north) s += `<div><h4>${esc(t('sv.zones'))}</h4><ul class="sv-legend">${north}${[...zones.values()].map((a) => `<li><i class="sv-swatch ${a.line ? 'line' : ''}${a.tone === 'next' || a.tone === 'split' ? ' dashed' : ''}" style="--c:${TONE[a.tone] || TONE.danger}"></i>${esc(tx(a.name))}</li>`).join('')}</ul></div>`;
  if (badges.size) s += `<div><h4>${esc(t('sv.debuffs'))}</h4><ul class="sv-legend">${[...badges.values()].map(({ b, roles }) => `<li><i class="sv-pill" style="--c:${BADGE[b.tone] || BADGE.info}">${esc(tx(b.short))}</i><span><b>${esc(b.tone === 'num' ? t('sv.limitcut') : badgeName(b))}</b> <span class="sv-chips">${roles.map(roleChip).join('')}</span><br><span class="muted">${esc(tx(b.desc))}</span></span></li>`).join('')}</ul></div>`;
  return s;
}

function stepHtml(mech, step, i, previous) {
  let view;
  try { view = buildStep(S.ctx, mech, step, previous); } catch (e) { return `<article class="panel sv-step"><p class="warn">${esc(t('sv.broken', { why: e.message }))}</p></article>`; }
  const mine = S.role ? view.who.filter((w) => w.roles.includes(S.role)) : [];
  const everyone = `<ul class="sv-who">${view.who.map(whoRow).join('')}</ul>`;
  return `<article class="panel sv-step">
    <header><span class="sv-num">${i + 1}</span><h3>${esc(tx(step.title))}</h3><span class="muted small">${fmtTime(step.t)}</span></header>
    <div class="sv-body">
      <figure>${stepSvg(view, tx(step.title))}</figure>
      <div class="sv-text">
        ${S.role && mine.length ? `<div class="sv-mine ${ROLE_KIND[S.role]}"><h4>${esc(t('sv.mine'))} (${esc(t('role.' + S.role))})</h4>${mine.map((w) => `<p>${esc(tx(w.text))}</p>`).join('')}</div>` : ''}
        <div><h4>${esc(t('sv.what'))}</h4><p>${esc(tx(step.what))}</p></div>
        ${view.cases.length ? `<div><h4>${esc(t('sv.cases'))}</h4><ul class="sv-cases">${view.cases.map((x) => `<li><b>${esc(tx(x.label))}</b><span>${esc(tx(x.text))}</span></li>`).join('')}</ul></div>` : ''}
        ${view.draw ? `<p class="small muted">${esc(t('sv.drawn'))}</p>` : ''}
        ${step.why ? `<div><h4>${esc(t('sv.why'))}</h4><p>${esc(tx(step.why))}</p></div>` : ''}
        ${S.role && mine.length ? `<details><summary>${esc(t('sv.everyone'))}</summary>${everyone}</details>` : `<div><h4>${esc(t('sv.everyone'))}</h4>${everyone}</div>`}
        ${legendHtml(view)}
      </div>
    </div>
  </article>`;
}

// ---- page ----
const phaseData = () => S.f.phases.find((p) => p.number === S.phase) || S.f.phases[0];
/** The strats group the mechanics as the analyzer does: their own title, else the pack's name. */
const mechLabel = (mech) => (mech.title ? tx(mech.title) : packText(S.f, phaseData().mechanics.find((m) => m.key === mech.key)?.label || mech.key));
const seg = (act, items, cur, cls = () => '') => `<div class="seg" role="group">${items.map(([v, l, title]) => `<button type="button" class="${cls(v)}" data-act="${act}" data-v="${esc(v)}" aria-pressed="${String(v) === String(cur)}"${title ? ` title="${esc(title)}"` : ''}>${l}</button>`).join('')}</div>`;
const field = (label, body) => `<div><div class="sv-lab">${esc(label)}</div>${body}</div>`;

function practiceLink(mech) {
  const q = new URLSearchParams({ pack: `/files/${S.fid}.xpk`, lang: lang(), phase: phaseData().id, mech: mech.key, strat: S.strat });
  if (S.role) q.set('seat', S.role);
  return `/play/?${q}`;
}

function render() {
  const f = S.f, fs = S.fights.find((x) => x.id === S.fid), doc = STRATS[S.fid];
  if (!f.phases.some((p) => p.number === S.phase)) S.phase = f.phases[0].number;
  const roles = [['', esc(t('sv.all'))], ...ROLES.map((r) => [r, `<b>${esc(t('role.' + r))}</b> <span class="muted small">${esc(jobOf(r))}</span>`])];
  const controls = `<div class="panel sv-controls">
    <div class="sv-row">${S.fights.length > 1 ? field(t('sv.fight'), seg('fight', S.fights.map((x) => [x.id, esc(x.names?.[lang()] || x.names?.en || x.id)]), S.fid)) : ''}
    ${field(t('sv.strat'), seg('strat', (fs?.strats || []).map((x) => [x.key, esc(packText(f, x.label))]), S.strat))}
    ${field(t('sv.phase'), seg('phase', f.phases.map((p) => [p.number, 'P' + p.number]), S.phase))}</div>
    ${field(t('sv.role'), seg('role', roles, S.role, (v) => ROLE_KIND[v] || ''))}
  </div>`;
  const mechs = doc?.mechanics.filter((m) => m.phase === S.phase) || [];
  let body = '';
  // a fight without a written strat yet (work in progress): its mechanics, each with its practice link
  if (!doc) {
    body = `<p class="note">${esc(t('sv.nofight'))}</p>` + phaseData().mechanics.map((m) => `<section class="sv-mech">
      <h2>${esc(mechLabel(m))}</h2>
      <p class="small muted">${esc(t('sv.soon'))} · <a href="${esc(practiceLink(m))}" target="_blank">${esc(t('sv.practice'))}</a></p>
    </section>`).join('');
  }
  else if (!S.ctx) body = `<p class="note warn">${esc(t('sv.norun'))}</p>`;
  else {
    if (S.strat !== doc.written) body += `<p class="note warn">${esc(t('sv.inherit', { sel: packText(f, f.strats[S.strat]?.label) }))}</p>`;
    body += `<p class="note">${esc(tx(doc.note))} ${esc(t('sv.moves'))}</p>`;
    if (S.phase === 1) body += `<details class="small"><summary>${esc(t('sv.draws'))}</summary><ul>${(f.reference.choices || []).map((c) => `<li>${esc(c.label)} : <b>${esc(c.option)}</b></li>`).join('')}</ul></details>`;
    body += `<nav class="sv-toc" aria-label="${esc(t('sv.mechs'))}">${mechs.map((m) => `<button type="button" data-act="jump" data-v="${esc(m.key)}">${esc(mechLabel(m))}</button>`).join('')}</nav>`;
    body += mechs.map((m) => `<section class="sv-mech" id="m-${esc(m.key)}">
      <h2>${esc(mechLabel(m))}</h2>
      <p class="sv-intro">${esc(tx(m.intro))}</p>
      <p class="small muted">${esc(t('sv.source', { src: m.slides }))} · <a href="${esc(practiceLink(m))}" target="_blank">${esc(t('sv.practice'))}</a></p>
      ${m.steps.map((s, i) => stepHtml(m, s, i, m.steps[i - 1])).join('')}
    </section>`).join('');
  }
  root.innerHTML = controls + body;
  writeHash();
}

function readHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  if (p.has('fight')) S.fid = p.get('fight');
  if (p.has('strat')) S.strat = p.get('strat');
  if (p.has('phase')) S.phase = Number(p.get('phase').replace(/\D/g, '')) || 1;
  if (ROLES.includes(p.get('role'))) S.role = p.get('role');
  return p.get('mech');
}
function writeHash(mech) {
  const p = new URLSearchParams({ fight: S.fid, strat: S.strat, phase: 'p' + S.phase });
  if (S.role) p.set('role', S.role);
  if (mech) p.set('mech', mech);
  history.replaceState(null, '', '#' + p);
}
function jump(key) {
  const el = document.getElementById('m-' + key);
  if (el) { el.scrollIntoView(); writeHash(key); }
}

async function load(id) {
  S.fid = id;
  S.f = await fight(id);
  const fs = S.fights.find((x) => x.id === id);
  if (!S.f.strats[S.strat]) S.strat = fs?.default_strat || S.f.default_strat || Object.keys(S.f.strats)[0];
  S.ctx = STRATS[id] && S.f.reference ? context(S.f) : null;
  render();
}

root.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const v = b.dataset.v, act = b.dataset.act;
  try {
    if (act === 'jump') return jump(v);
    if (act === 'fight') { S.strat = ''; S.phase = 1; return await load(v); }
    // changing role or strat keeps the step being read where it is on screen
    const steps = [...root.querySelectorAll('.sv-step')];
    const index = steps.findIndex((el) => el.getBoundingClientRect().bottom > 80);
    const top = index >= 0 ? steps[index].getBoundingClientRect().top : 0;
    if (act === 'strat') S.strat = v;
    if (act === 'role') S.role = v;
    if (act === 'phase') S.phase = Number(v);
    render();
    if (act !== 'phase' && window.scrollY > 200 && index >= 0) window.scrollBy(0, root.querySelectorAll('.sv-step')[index].getBoundingClientRect().top - top);
    root.querySelector(`[data-act="${act}"][data-v="${CSS.escape(v)}"]`)?.focus({ preventScroll: true });
  } catch (err) { showError(root, err); }
});

// a hash typed or followed on the page already open (writeHash replaces the entry and fires nothing)
window.addEventListener('hashchange', async () => {
  const before = S.fid;
  const mech = readHash();
  if (!S.fights.some((x) => x.id === S.fid)) S.fid = before;
  try {
    if (S.fid === before) render(); else await load(S.fid);
    if (mech) jump(mech);
  } catch (err) { showError(root, err); }
});

(async function init() {
  await header('strats');
  applyTexts();
  document.title = 'xivsim - ' + t('sv.title');
  try {
    S.fights = await fights();
    if (!S.fights.length) throw new Error(t('common.nodata'));
    const mech = readHash();
    if (!S.fights.some((x) => x.id === S.fid)) S.fid = S.fights.find((x) => STRATS[x.id])?.id || S.fights[0].id;
    await load(S.fid);
    if (mech) jump(mech);
  } catch (err) { showError(root, err); }
})();
