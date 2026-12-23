// Strat page: by phase, one section per mechanic, one card per step (arena with zones, movements and debuffs on the
// players; what to do, why, and what my role does). Guides: js/strats/index.js. Data: js/strats/lib.js.
import { practiceLink as guideLink } from './play-link.js';
import { analysisLink } from './analysis-source.js';
import { dsrReplays } from './samples.js';
import { header, site, addTexts, t, applyTexts, fights, fight, packText, phaseLabel, gameName, fmtTime, ROLES, ROLE_KIND, esc, showError, lang, loc } from './common.js';
import { arenaViewBox, waymarksFor, waymarkSvg } from './arena.js';
import { STRATS } from './strats/index.js';
import { context, buildStep, nearestStep } from './strats/lib.js';
import { UI } from './strats/ui.js';
import { loadSheet, mountSheet } from './strats/mitsheet/view.js';
import { sheetParams } from './strats/mitsheet/party.js';
import { LABELS } from './strats/mitsheet/labels.js';
import { loadTea, mountTea, teaParams } from './strats/mitsheet/tea.js';

addTexts(UI);

const root = document.getElementById('sv-root');
const S = { fights: [], fid: '', f: null, ctx: null, strat: '', phase: 'p1', role: '', sheet: null, tea: null, view: 'guide' };

/** Localize the written guide and its game names. */
const tx = (v) => (v ? loc(v[lang()] ?? v.en) : '');
const TONE = { danger: '#e5484d', next: '#e8a33d', safe: '#3fb868', stack: '#4da3ff', bait: '#f5c542', water: '#38bdf8', bolt: '#b07cf0', void: '#8a6bd1', tether: '#e07ad8', move: '#d6dce8', split: '#f6f2e9' };
const BADGE = { water: '#1f7fb5', bolt: '#7d4fc0', bad: '#b8393d', nisi: '#9a6b00', judg: '#5b4bc4', stack: '#2f62c9', info: '#4a5568', tether: '#a2399b', light: '#8f7a12', dark: '#3d2a66', num: '#111827' };
const ROLE_COL = { tank: 'var(--tank)', healer: 'var(--healer)', dps: 'var(--dps)' };
const roleCol = (r) => ROLE_COL[ROLE_KIND[r]];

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
  if (a.shape === 'circle' && a.outline) return `<circle cx="${x}" cy="${y}" r="${a.r}" fill="none" stroke="${col}" stroke-width="0.28" stroke-dasharray="0.8 0.6">${title}</circle>`;
  if (a.shape === 'circle') return `<circle cx="${x}" cy="${y}" r="${a.r}" ${style}>${title}</circle>`;
  if (a.shape === 'hole') return `<circle cx="${x}" cy="${y}" r="1.7" fill="#000" stroke="${TONE.bolt}" stroke-width="0.45">${title}</circle>`;
  if (a.shape === 'path') return `<g>${title}<line x1="${x}" y1="${y}" x2="${f2(a.to[0])}" y2="${f2(a.to[1])}" stroke="${col}" stroke-width="${2 * a.r}" stroke-linecap="round" opacity="0.3"/>${arrow(a.at, a.to, col, true, 0.25)}</g>`;
  if (a.shape === 'donut') {
    // Heavy Impact is a travelling annulus centred on the knight. Its centre
    // may still be hit by a different attack, so only outline the two edges.
    if (a.outer != null) return `<path d="${ring(x, y, a.outer)}${ring(x, y, a.r)}" fill-rule="evenodd" ${style}>${title}</path>`;
    return `<path d="${ring(100, 100, 45)}${ring(x, y, a.r)}" fill-rule="evenodd" fill="${col}" fill-opacity="0.22">${title}</path><circle cx="${x}" cy="${y}" r="${a.r}" fill="${TONE.safe}" fill-opacity="0.12" stroke="${TONE.safe}" stroke-width="0.25"/>`;
  }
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

function npcSvg(npcs, spots) {
  const seen = new Set();
  const names = [];
  let s = '';
  for (const n of npcs) {
    if (n.id.startsWith('1EA1C9')) continue; // orb puddles: drawn as zones
    const [x, y] = n.at.map(f2);
    const name = n.nameId ? gameName(S.f, 'BNpcName', n.nameId, n.name) : n.name;
    if (/^1EA1(DF|E0|E1)/.test(n.id)) { s += `<circle cx="${x}" cy="${y}" r="1.5" fill="#000" stroke="${TONE.bolt}" stroke-width="0.35"><title>${esc(name)}</title></circle>`; continue; }
    const r = Math.min(3.2, Math.max(0.7, n.hitbox || 0));
    const tip = ahead(n.at, n.face, r + 0.9);
    s += `<g><title>${esc(name)}</title><circle cx="${x}" cy="${y}" r="${r}" class="sv-npc"/><path d="M${x} ${y}L${tip[0]} ${tip[1]}" class="sv-npc-face"/><circle cx="${x}" cy="${y}" r="0.35" class="sv-npc-dot"/></g>`;
    if (!seen.has(name)) {
      seen.add(name);
      const label = name.slice(0, 22);
      const w = label.length * (lang() === 'ja' ? 0.52 : 0.29);
      const top = y - r - 0.35, bottom = y + r + 1.9;
      const candidates = [[x, top], [x, top - 1.2], [x, bottom], [x - r - w - 0.4, y + 0.4], [x + r + w + 0.4, y + 0.4]];
      const free = ([a, b]) => !spots.some(({ at }) => Math.abs(at[1] - (b - 0.4)) < 1.85 && Math.abs(at[0] - a) < 1.35 + w)
        && !names.some(([u, v, half]) => Math.abs(v - b) < 1.4 && Math.abs(u - a) < half + w);
      const [tx, ty] = candidates.find(free) || [x, top - 1.4];
      names.push([tx, ty, w]);
      s += `<text x="${f2(tx)}" y="${f2(ty)}" font-size="1.05" text-anchor="middle" class="sv-npc-name">${esc(label)}</text>`;
    }
  }
  return s;
}

// A stack is a pile of overlapping markers. Bias the offsets along a short
// diagonal, leaving a visible edge for each member and their mean on target.
function playerSpots(view, k = 1) {
  const spots = Object.fromEntries(ROLES.map((r) => [r, { at: [...view.players[r].at] }]));
  const focus = focusOf(view);
  for (const pile of view.stacks) {
    const { roles, at } = pile;
    const front = roles.includes(focus) ? focus : roles.at(-1);
    const scale = (roles.length === 2 ? 0.78 : 1) * k;
    roles.forEach((role, i) => {
      const angle = 2.4 + (i + 1) * 2 * Math.PI / roles.length;
      const dx = 0.5 * Math.cos(angle) - 0.17 * Math.sin(angle), dy = 0.43 * Math.sin(angle);
      spots[role] = { at: [at[0] + dx * scale, at[1] + dy * scale], pile, front: role === front, angle };
    });
  }

  // Nudge only independent players away from their neighbours. A zoom
  // already has room for the original positions of the individual players.
  const all = Object.values(spots).sort((a, b) => !!a.pile - !!b.pile);
  for (let it = 0; k === 1 && it < 30; it++) {
    let moved = false;
    for (let i = 0; i < all.length && !all[i].pile; i++) {
      for (let j = i + 1; j < all.length; j++) {
        const a = all[i].at, b = all[j].at, pinned = all[j].pile, gap = 2.3;
        let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy);
        if (d >= gap - 0.001) continue;
        if (d < 0.01) { dx = Math.cos(i + j); dy = Math.sin(i + j); d = 1; }
        const push = (gap - d) / d * (pinned ? 0.5 : 0.25);
        a[0] -= dx * push;
        a[1] -= dy * push;
        if (!pinned) { b[0] += dx * push; b[1] += dy * push; }
        moved = true;
      }
    }
    if (!moved) break;
  }
  for (const r of ROLES) {
    const spot = spots[r];
    spot.at = spot.at.map(f2);
    spot.radius = r === focus && !spot.pile ? 1.55 : 1.15;
  }
  return spots;
}

const PAIR_COLORS = { 'mark:circle': '#bb363b', 'mark:triangle': '#177653', 'mark:square': '#903a8f', 'mark:cross': '#2759ac' };
const badgeCount = (b) => b.stacks > 1 ? ' ×' + b.stacks : '';
const badgeName = (b) => (b.sid ? gameName(S.f, 'Status', b.sid, tx(b.short)) : tx(b.short)) + badgeCount(b);
const badgeShort = (b) => tx(b.short) + badgeCount(b);

/** The role brought forward on a card: none when the draw decides who stands where. */
const focusOf = (view) => (view.draw ? '' : S.role);

// A label pointing out of one group can land on the next. Try positions
// touching its owner before drawing it over a neighbour or another label.
function badgePlacer(spots, bounds) {
  const [left, top, width, height] = bounds.split(' ').map(Number);
  const placed = [];
  return (role, bx, by, w, h) => {
    const { at: [x, y], radius } = spots[role];
    const d = radius + 0.1;
    const free = ([u, v]) => u >= left && v >= top && u + w <= left + width && v + h <= top + height
      && !placed.some(([a, b, aw, ah]) => u < a + aw && u + w > a && v < b + ah && v + h > b)
      && !ROLES.some((r) => {
        const { at: [a, b], radius } = spots[r];
        return Math.hypot(Math.max(u - a, 0, a - u - w), Math.max(v - b, 0, b - v - h)) < radius - 0.16;
      });
    const options = [[bx, by], [x - w / 2, y - d - h], [x - w / 2, y + d]];
    for (const u of [x - d - w, x + d]) {
      for (const v of [by, y - h / 2, y - h - 0.6, y + 0.6]) options.push([u, v]);
    }
    // A row of adjacent players can only show multiple badges vertically.
    for (let i = 1; i < 4; i++) {
      const step = d + i * (h + 0.08);
      options.push([x - w / 2, y - step - h], [x - w / 2, y + step]);
    }
    const pos = (options.find(free) || options[0]).map(f2);
    placed.push([...pos, w, h]);
    return pos;
  };
}

/** Players at size k (the zoom draws them smaller, hence closer to their true places). */
function playersSvg(view, spots, k, box) {
  const place = badgePlacer(spots, box);
  const focus = focusOf(view);
  const order = [...ROLES].sort((a, b) => (a === focus) - (b === focus));
  const shown = new Map();
  const scaled = (x, y, body) => (k === 1 ? body : `<g transform="translate(${x} ${y}) scale(${k}) translate(${-x} ${-y})">${body}</g>`);
  let discs = '', badges = '';
  for (const r of order) {
    const { at: [x, y], pile, front, angle, radius: rad } = spots[r];
    const sel = focus === r, dim = focus && !sel;
    const pair = view.draw && view.badges[r].find((b) => PAIR_COLORS[b.id]);
    const disc = pair ? { text: tx(pair.short), col: PAIR_COLORS[pair.id] } : view.discs[r];
    // Keep dense diagrams legible. The legend and the player's tooltip
    // retain shared statuses, including the chain linking all four pairs.
    const list = view.badges[r].filter((b) => {
      if (b === pair || (disc && (b.tone === 'num' || b.id === 'jump' + disc.text))) return false;
      if (S.fid !== 'dsr') return true;
      if (b.id === 'burning_chains' && ROLES.every((r) => view.badges[r].some((x) => x.id === b.id))) return false;
      if (b.id === 'trinity_dark' || b.id === 'trinity_light') return ROLE_KIND[r] === 'tank';
      return true;
    });
    const tip = `${t('role.' + r)}${view.players[r].alive ? '' : ` (${t('sv.down')})`}${view.badges[r].map((b) => `${b === pair ? ' · ' : '\n'}${badgeName(b)}`).join('')}`;
    const font = disc ? 1.5 : sel && !pile ? 1.3 : 1.02;
    const group = pile ? ` data-pile="${pile.roles.join(' ')}"` : '';
    // Give each thin exposed rim a few extra pixels of reach on the outside.
    // The invisible arc stays in the same hit group as its own disc.
    let rim = '';
    if (pile && pile.roles.length >= 4) {
      const half = 1.9 / pile.roles.length;
      const a = ahead([x, y], angle - half, 1.37), b = ahead([x, y], angle + half, 1.37);
      rim = `<path d="M${a}A1.37 1.37 0 0 1 ${b}" fill="none" stroke="transparent" stroke-width="0.44"/>`;
    }
    discs += scaled(x, y, `<g data-role="${r}"${group} aria-label="${esc(tip)}" class="${dim ? 'sv-dim' : ''}${front ? ' sv-top' : ''}"><circle cx="${x}" cy="${y}" r="${rad}" fill="${disc ? disc.col : roleCol(r)}" class="${sel ? 'sv-me' : 'sv-pl'}"/>`
      + `<text x="${x}" y="${f2(y + font * 0.35)}" font-size="${font}" text-anchor="middle" class="sv-role">${esc(disc ? disc.text : t('role.' + r))}${view.players[r].alive ? '' : '×'}</text>${rim}</g>`);
    // Shared effects need just one label beside the pile. Each player's
    // tooltip retains their complete list, including any differing counts.
    const side = (pile?.at[0] ?? x) < 99.5 ? -1 : 1;
    list.slice(0, 4).forEach((b, i) => {
      const label = badgeShort(b);
      const arrow = b.id === 'jump_forward' || b.id === 'jump_backward';
      const w = arrow ? 1.65 : f2(label.length * (lang() === 'ja' ? 0.87 : 0.54) + 0.45);
      // Doom sits outside the ring of partners and points toward the
      // player's cleansing puddle. A horizontal badge would cover a neighbour.
      const outward = pair && b.id === 'doom';
      const dir = Math.atan2(y - 100, x - 100);
      let bx = side > 0 ? x + rad - 0.15 : x - rad + 0.15 - w;
      let by = y - 1.55 + i * 1.12 - (list.length > 2 ? 0.45 : 0);
      if (outward) {
        bx = x + Math.cos(dir) * (1.55 + w / 2) - w / 2;
        by = y + Math.sin(dir) * 2.1 - 0.52;
      } else if (pile) {
        if (!shown.has(pile)) shown.set(pile, new Set());
        const labels = shown.get(pile), key = b.id + ':' + label;
        if (labels.has(key)) return;
        bx = pile.at[0] + side * (rad + 0.55 + w / 2) - w / 2;
        by = pile.at[1] - 0.52 + (labels.size % 2 ? -1 : 1) * Math.ceil(labels.size / 2) * 1.12;
        labels.add(key);
      }
      [bx, by] = k === 1 ? place(r, bx, by, w, arrow ? 1.55 : 1.05) : [f2(bx), f2(by)];
      const holders = pile ? pile.roles.filter((role) => view.badges[role].some((other) =>
        other.id === b.id && badgeShort(other) === label)) : [r];
      const names = holders.map((role) => t('role.' + role)).join(', ');
      badges += scaled(x, y, `<g class="${focus && !holders.includes(focus) ? 'sv-dim' : ''}"><title>${esc(`${names} : ${badgeName(b)} - ${tx(b.desc)}`)}</title><rect x="${bx}" y="${by}" width="${w}" height="${arrow ? 1.55 : 1.05}" rx="0.3" fill="${BADGE[b.tone] || BADGE.info}" class="sv-badge"/>`
        + `<text x="${f2(bx + w / 2)}" y="${f2(by + (arrow ? 1.25 : 0.8))}" font-size="${arrow ? 1.4 : 0.85}" text-anchor="middle" class="sv-badge-text">${esc(label)}</text></g>`);
    });
  }
  return badges + discs;
}

const word = (at, text, col = '#fff', size = 1.4) => `<text x="${f2(at[0])}" y="${f2(at[1])}" font-size="${size}" font-weight="700" text-anchor="middle" fill="${col}" stroke="#000" stroke-width="0.35" paint-order="stroke">${esc(text)}</text>`;

/** The new relative north: an arrow from the centre to the edge, named. */
function northSvg(angle) {
  const to = ahead([100, 100], angle, 19.5);
  const horizontal = Math.abs(Math.cos(angle)) > 0.99;
  const label = ahead([100, horizontal ? 98 : 100], angle, horizontal ? 19 : 21.5);
  return `<g>${arrow(ahead([100, 100], angle, 6), to, TONE.safe, false, 0.4, t('sv.north'))}${word(label, t('sv.north.short'), TONE.safe, 1.6)}</g>`;
}

function stepSvg(view, label) {
  const many = view.areas.length;
  const focus = focusOf(view);
  const phase = phaseData();
  const showNorth = !view.labels.some((x) => x.atNorth);
  const areas = view.areas.map((a) => areaSvg(a, many));
  // Identical cones and puddles should not look more dangerous simply
  // because multiple players correctly aimed at the same spot.
  const zones = S.fid === 'dsr' ? [...new Set(areas)] : areas;
  const spots = playerSpots(view);
  let s = waymarkSvg(S.f, phase, S.strat, showNorth) + zones.join('') + npcSvg(view.npcs, Object.values(spots));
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
  const north = view.north === null ? '' : northSvg(view.north);
  const words = view.labels.map((x) => word(x.at, (x.atNorth ? 'N · ' : '') + tx(x.text), x.col)).join('');
  // Paint relative north behind the markers, even when a stack is on that axis.
  const svg = (box, k, extra, aria) => `<svg class="sv-arena" viewBox="${box}" role="img" aria-label="${esc(aria)}">${s}${k === 1 ? north : ''}${playersSvg(view, k === 1 ? spots : playerSpots(view, k), k, box)}${extra}</svg>`;
  let out = svg(arenaViewBox(phase.arena), 1, words, `${t('sv.arena')} : ${label}`);
  const centre = view.zoom === 'Center';
  const mark = centre ? (phase.arena?.center ?? [100, 100]) : view.zoom && waymarksFor(S.f, phase, S.strat)[view.zoom];
  if (mark) {
    // centred on whoever stands around the mark, which is not exactly on it
    const near = ROLES.map((r) => view.players[r].at).filter((p) => Math.hypot(p[0] - mark[0], p[1] - mark[1]) <= 8);
    const c = !centre && near.length ? [0, 1].map((i) => near.reduce((a, p) => a + p[i], 0) / near.length) : mark;
    const title = centre ? t('sv.center') : t('sv.zoom', { mark: view.zoom === 'Two' ? '2' : view.zoom });
    out += `<p class="small muted">${esc(title)}</p>${svg(`${f2(c[0] - 6)} ${f2(c[1] - 6)} 12 12`, 0.35, '', title)}`;
  }
  return out;
}

// ---- text of a step ----
const roleChip = (r) => `<span class="sv-chip ${ROLE_KIND[r]}${S.role === r ? ' me' : ''}">${esc(t('role.' + r))}</span>`;
const whoRow = (w) => `<li${w.roles.includes(S.role) ? ' class="me"' : ''}><span class="sv-chips">${w.roles.map(roleChip).join('')}</span><span>${esc(tx(w.text))}</span></li>`;


function legendHtml(view) {
  const zones = new Map();
  for (const a of [...view.areas, ...view.lines]) zones.set(`${a.tone}|${tx(a.name)}`, a);
  const badges = new Map();
  // The discs already distinguish each Limit Cut number and each pair of symbols.
  for (const r of ROLES) for (const b of view.badges[r]) {
    const num = b.tone === 'num', pair = !!PAIR_COLORS[b.id];
    const key = num ? '#' : pair ? 'pairs' : badgeShort(b);
    if (!badges.has(key)) badges.set(key, {
      b, short: num ? '#1-8' : pair ? '○ △ □ ×' : badgeShort(b),
      name: num ? t('sv.limitcut') : pair ? t('sv.pair') : badgeName(b), roles: [],
    });
    if (!view.draw && (!num || r === S.role)) badges.get(key).roles.push(r);
  }
  let s = '';
  const north = view.north === null ? '' : `<li><i class="sv-swatch line" style="--c:${TONE.safe}"></i>${esc(t('sv.north'))}</li>`;
  if (zones.size || north) s += `<div><h4>${esc(t('sv.zones'))}</h4><ul class="sv-legend">${north}${[...zones.values()].map((a) => `<li><i class="sv-swatch ${a.line ? 'line' : ''}${a.tone === 'next' || a.tone === 'split' ? ' dashed' : ''}" style="--c:${TONE[a.tone] || TONE.danger}"></i>${esc(tx(a.name))}</li>`).join('')}</ul></div>`;
  if (badges.size) s += `<div><h4>${esc(t('sv.debuffs'))}</h4><ul class="sv-legend">${[...badges.values()].map(({ b, roles, short, name }) => `<li><i class="sv-pill" style="--c:${BADGE[b.tone] || BADGE.info}">${esc(short)}</i><span><b>${esc(name)}</b> <span class="sv-chips">${roles.map(roleChip).join('')}</span><br><span class="muted">${esc(tx(b.desc))}</span></span></li>`).join('')}</ul></div>`;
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

// The tooltip belongs to the figure, so it follows scrolling and never
// intercepts the pointer on its way from one player to the next.
const tip = document.createElement('div');
tip.className = 'sv-tip';
let hovered, raised, covered, pressed;
function playerTip(marker) {
  hovered?.classList.remove('sv-hover');
  covered?.classList.remove('sv-covered');
  raised?.remove();
  covered = raised = null;
  tip.remove();
  hovered = marker;
  if (!marker) { pressed = null; return; }
  if (marker.dataset.pile) {
    // Draw the hovered disc over its neighbours without changing their hit
    // order. Moving around a stack must never shift the edge under the mouse.
    const svg = marker.ownerSVGElement;
    covered = svg.querySelector(`[data-pile="${marker.dataset.pile}"].sv-top`);
    covered.classList.add('sv-covered');
    raised = marker.cloneNode(true);
    raised.removeAttribute('data-role');
    raised.removeAttribute('data-pile');
    raised.setAttribute('class', 'sv-raised');
    raised.setAttribute('aria-hidden', 'true');
    if (marker.parentNode !== svg) raised.setAttribute('transform', marker.parentNode.getAttribute('transform'));
    svg.append(raised);
  }
  marker.classList.add('sv-hover');
  const figure = marker.closest('figure');
  const frame = figure.getBoundingClientRect();
  const box = marker.querySelector('circle').getBoundingClientRect();
  tip.textContent = marker.getAttribute('aria-label');
  figure.append(tip);
  const w = tip.offsetWidth, h = tip.offsetHeight;
  const x = Math.max(frame.left, Math.min(box.left + (box.width - w) / 2, frame.right - w));
  // Try above and below, skipping adjacent bubbles on the way out of a stack.
  const neighbours = [...marker.closest('svg').querySelectorAll('[data-role] circle, .sv-badge')]
    .map((el) => el.getBoundingClientRect()).filter((r) => r.right > x && r.left < x + w)
    .sort((a, b) => a.top - b.top);
  let above = box.top - h - 6, below = box.bottom + 6;
  for (const r of neighbours) if (r.top < below + h && r.bottom > below) below = r.bottom + 6;
  for (const r of neighbours.reverse()) if (r.top < above + h && r.bottom > above) above = r.top - h - 6;
  const top = Math.max(frame.top, root.querySelector('.sv-controls').getBoundingClientRect().bottom);
  const y = above >= top && (below + h > Math.min(innerHeight, frame.bottom) || box.top - above <= below + h - box.bottom) ? above : below;
  tip.style.left = (x - frame.left) + 'px';
  tip.style.top = (y - frame.top) + 'px';
}
root.addEventListener('pointerover', (e) => {
  const marker = e.target.closest('[data-role]');
  if (marker && e.pointerType !== 'touch' && !marker.contains(e.relatedTarget)) playerTip(marker);
});
root.addEventListener('pointerout', (e) => {
  const marker = e.target.closest('[data-role]');
  if (marker && e.pointerType !== 'touch' && !marker.contains(e.relatedTarget)) playerTip(null);
});
document.addEventListener('pointerdown', (e) => {
  const marker = e.target.closest('.sv-arena [data-role]');
  // Tapping the same part of a stack again cycles through its members.
  if (marker?.dataset.pile && pressed === marker && hovered) {
    const roles = marker.dataset.pile.split(' ');
    const next = roles[(roles.indexOf(hovered.dataset.role) + 1) % roles.length];
    playerTip(marker.ownerSVGElement.querySelector(`[data-role="${next}"]`));
  } else if (e.pointerType === 'touch') playerTip(marker);
  pressed = marker;
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') playerTip(null);
});

// ---- page ----
const phaseData = () => S.f.phases.find((p) => p.id === S.phase) || S.f.phases[0];
/** The strats group the mechanics as the analyzer does: their own title, else the pack's name. */
const mechLabel = (mech) => (mech.title ? tx(mech.title) : packText(S.f, phaseData().mechanics.find((m) => m.key === mech.key)?.label || mech.key));
const seg = (act, items, cur, cls = () => '') => `<div class="seg" role="group">${items.map(([v, l, title]) => `<button type="button" class="${cls(v)}" data-act="${act}" data-v="${esc(v)}" aria-pressed="${String(v) === String(cur)}"${title ? ` title="${esc(title)}"` : ''}>${l}</button>`).join('')}</div>`;
const field = (label, body) => `<div><div class="sv-lab">${esc(label)}</div>${body}</div>`;

let catalog;
function practiceLink(mech) {
  return guideLink(location, lang(), catalog?.packs, {
    loose: catalog?.profile === 'public',
    fight: S.fid, phase: phaseData().id, mech: mech.key, strat: S.strat, seat: S.role,
    jobs: S.sheet?.party,
  });
}

function replayLinks(mech) {
  if (S.fid !== 'dsr') return '';
  return dsrReplays(S.phase, mech.key).map(({ sample, label }) => {
    const url = analysisLink(location, { sample, phase: S.phase, mech: mech.key, role: S.role });
    return ` · <a href="${esc(url)}" target="_blank" rel="noopener">${esc(t(label))} ↗</a>`;
  }).join('');
}

// The selector can wrap to an extra row in DSR, especially with longer translations.
function measureControls() {
  const controls = root.querySelector('.sv-controls');
  if (controls) root.style.setProperty('--sv-controls', controls.offsetHeight + 'px');
}
const controlsSize = new ResizeObserver(measureControls);

function render() {
  playerTip(null);
  const f = S.f, fs = S.fights.find((x) => x.id === S.fid), doc = STRATS[S.fid];
  const phase = phaseData();
  S.phase = phase.id;
  const roles = [['', esc(t('sv.all'))], ...ROLES.map((r) => [r, `<b>${esc(t('role.' + r))}</b>`])];
  const canPlan = ['dsr', 'tea'].includes(S.fid) && S.strat === 'lpdu';
  if (!canPlan) S.view = 'guide';
  const mitsheet = S.view === 'mitsheet';
  const tabs = canPlan ? field(tx(LABELS.section), seg('view', [['guide', esc(tx(LABELS.guide))], ['mitsheet', 'Mitsheet']], S.view)) : '';
  const controls = `<div class="panel sv-controls">
    <div class="sv-row">${S.fights.length > 1 ? field(t('sv.fight'), seg('fight', S.fights.map((x) => [x.id, esc(x.names?.[lang()] || x.names?.en || x.id)]), S.fid)) : ''}
    ${field(t('sv.strat'), seg('strat', (fs?.strats || []).map((x) => [x.key, esc(packText(f, x.label))]), S.strat))}${tabs}</div>
    ${mitsheet ? '' : field(t('sv.phase'), seg('phase', f.phases.map((p) => [p.id, esc(phaseLabel(f, p))]), S.phase))}
    ${mitsheet ? '' : field(t('sv.role'), seg('role', roles, S.role, (v) => ROLE_KIND[v] || ''))}
  </div>`;
  root.classList.toggle('ms-active', mitsheet);
  if (mitsheet) {
    controlsSize.disconnect();
    root.innerHTML = controls + '<div id="ms-root"></div>';
    const tea = S.fid === 'tea', key = tea ? 'tea' : 'sheet';
    S[key] ??= (tea ? loadTea : loadSheet)(new URLSearchParams());
    if (S.role) S[key].slot = S.role;
    (tea ? mountTea : mountSheet)(root.querySelector('#ms-root'), f, lang(), S[key], (s) => {
      S[key] = s;
      S.role = s.slot;
      if (s.phase !== 'all') S.phase = s.phase;
      writeHash();
    });
    measureControls();
    controlsSize.observe(root.querySelector('.sv-controls'));
    return;
  }
  const mechs = doc?.mechanics.filter((m) => m.phase === (phase.journal_phase ?? phase.number)) || [];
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
    if (S.phase === 'p1') body += `<details class="small"><summary>${esc(t('sv.draws'))}</summary><ul>${(f.reference.choices || []).map((c) => `<li>${esc(c.label)} : <b>${esc(c.option)}</b></li>`).join('')}</ul></details>`;
    body += `<nav class="sv-toc" aria-label="${esc(t('sv.mechs'))}">${mechs.map((m) => `<button type="button" data-act="jump" data-v="${esc(m.key)}">${esc(mechLabel(m))}</button>`).join('')}</nav>`;
    body += mechs.map((m) => `<section class="sv-mech" id="m-${esc(m.key)}">
      <h2>${esc(mechLabel(m))}</h2>
      <p class="sv-intro">${esc(tx(m.intro))}</p>
      <p class="small muted">${esc(t('sv.source', { src: m.slides }))}${m.toolbox ? ` · <a href="${esc(m.toolbox)}" target="_blank" rel="noopener noreferrer">Toolbox ↗</a>` : ''}
        · <a href="${esc(practiceLink(m))}" target="_blank" rel="noopener">${esc(t('sv.practice'))}</a>${replayLinks(m)}</p>
      ${m.steps.map((s, i) => stepHtml(m, s, i, m.steps[i - 1])).join('')}
    </section>`).join('');
  }
  controlsSize.disconnect();
  root.innerHTML = controls + body;
  measureControls();
  controlsSize.observe(root.querySelector('.sv-controls'));
  writeHash();
}

function readHash() {
  // A fresh login preserves the query string but may lose a URL fragment.
  const p = new URLSearchParams(location.hash ? location.hash.slice(1) : location.search);
  if (p.has('fight')) S.fid = p.get('fight');
  if (p.has('strat')) S.strat = p.get('strat');
  if (p.has('phase')) {
    const phase = p.get('phase');
    S.phase = /^\d+$/.test(phase) ? `p${phase}` : phase;
  }
  S.role = ROLES.includes(p.get('role')) ? p.get('role') : '';
  S.view = p.get('view') === 'mitsheet' ? 'mitsheet' : 'guide';
  if (S.fid === 'tea') { if (S.view === 'mitsheet') S.tea = loadTea(p); }
  else if (S.view === 'mitsheet' || (S.fid === 'dsr' && p.has('party'))) S.sheet = loadSheet(p);
  return { mech: p.get('mech'), at: p.get('at'), event: p.get('event') };
}
function writeHash(mech, at) {
  const p = S.view === 'mitsheet' ? (S.fid === 'tea' ? teaParams(S.tea) : sheetParams(S.sheet)) : new URLSearchParams({ fight: S.fid, strat: S.strat, phase: S.phase });
  if (S.view === 'guide' && S.fid === 'dsr' && S.strat === 'lpdu' && S.sheet) {
    for (const [key, value] of sheetParams(S.sheet)) {
      if (!['view', 'role'].includes(key)) p.set(key, value);
    }
  }
  if (S.role) p.set('role', S.role);
  if (mech) p.set('mech', mech);
  if (at != null) p.set('at', at);
  const url = new URL(location.href);
  for (const key of ['fight', 'strat', 'phase', 'role', 'mech', 'at', 'event', 'view', 'party', 'focus', 'rep', 'sch', 'ast', 'ranged', 'dismantle', 'stack']) url.searchParams.delete(key);
  url.hash = p.toString();
  history.replaceState(null, '', url);
}
function jump(key, at, event, scroll = true) {
  const el = document.getElementById('m-' + key);
  if (!el) return;
  const section = STRATS[S.fid]?.mechanics.find((m) => m.phase === phaseData().journal_phase && m.key === key);
  const i = section ? nearestStep(section, at, event) : -1;
  const step = el.querySelectorAll('.sv-step')[i];
  root.querySelector('.sv-current')?.classList.remove('sv-current');
  step?.classList.add('sv-current');
  if (scroll) (step || el).scrollIntoView();
  writeHash(key, step ? section.steps[i].t.toFixed(2) : null);
}

async function load(id) {
  S.fid = id;
  S.f = await fight(id);
  const fs = S.fights.find((x) => x.id === id);
  if (!S.f.strats[S.strat]) S.strat = fs?.default_strat || S.f.default_strat || Object.keys(S.f.strats)[0];
  S.ctx = STRATS[id] && S.f.reference ? context(S.f) : null;
  const analyze = document.querySelector('a[data-nav="analyze"]');
  if (analyze) {
    const url = new URL(analyze.href);
    url.searchParams.set('encounter', id);
    analyze.href = url;
  }
  render();
}

root.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const v = b.dataset.v, act = b.dataset.act;
  try {
    if (act === 'jump') return jump(v);
    if (act === 'view') {
      S.view = v;
      render();
      root.querySelector('[data-act="view"][aria-pressed="true"]')?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
      return;
    }
    if (act === 'fight') { S.strat = ''; S.phase = 'p1'; return await load(v); }
    // changing role or strat keeps the step being read where it is on screen
    const steps = [...root.querySelectorAll('.sv-step')];
    const bottom = root.querySelector('.sv-controls').getBoundingClientRect().bottom;
    const index = steps.findIndex((el) => el.getBoundingClientRect().bottom > bottom);
    const top = index >= 0 ? steps[index].getBoundingClientRect().top : 0;
    if (act === 'strat') S.strat = v;
    if (act === 'role') S.role = v;
    if (act === 'phase') S.phase = v;
    const anchor = new URLSearchParams(location.hash.slice(1));
    render();
    if (act !== 'phase' && anchor.has('mech')) jump(anchor.get('mech'), anchor.get('at'), null, false);
    if (act !== 'phase' && window.scrollY > 200 && index >= 0) window.scrollBy(0, root.querySelectorAll('.sv-step')[index].getBoundingClientRect().top - top);
    root.querySelector(`[data-act="${act}"][data-v="${CSS.escape(v)}"]`)?.focus({ preventScroll: true });
  } catch (err) { showError(root, err); }
});

// a hash typed or followed on the page already open (writeHash replaces the entry and fires nothing)
window.addEventListener('hashchange', async () => {
  const before = S.fid;
  const { mech, at, event } = readHash();
  if (!S.fights.some((x) => x.id === S.fid)) S.fid = before;
  try {
    if (S.fid === before) render(); else await load(S.fid);
    if (mech) jump(mech, at, event);
  } catch (err) { showError(root, err); }
});

(async function init() {
  await header('strats');
  catalog = await site().catch(() => null);
  applyTexts();
  document.title = 'xivsim - ' + t('sv.title');
  try {
    S.fights = await fights();
    if (!S.fights.length) throw new Error(t('common.nodata'));
    const { mech, at, event } = readHash();
    if (!S.fights.some((x) => x.id === S.fid)) S.fid = S.fights.find((x) => STRATS[x.id])?.id || S.fights[0].id;
    await load(S.fid);
    if (mech) {
      await document.fonts.ready;
      measureControls();
      jump(mech, at, event);
    }
  } catch (err) { showError(root, err); }
})();
