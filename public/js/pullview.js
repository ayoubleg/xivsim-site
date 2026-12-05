// Display of the mechanic views (phases.js): phase and mechanic tabs, the draws of the pull, the moments, the arena
// with areas, enemies, facings and movements, and the table of who had what and who got something wrong.
import { addTexts, t, gameName, fmtTime, esc } from './common.js';
import { analyse, TEXTS } from './phases.js';
import { botPlaces } from './mechanics.js';
import { JOBS, sameSecond } from './core.js';
import { waymarkSvg } from './arena.js';

addTexts(TEXTS);
addTexts({
  en: {
    'pv.gap': 'Off spot', 'pv.gapHelp': 'Distance to where the sim bot with the same part stands (pack strat)', 'pv.zoom': 'Zoom on marker {mark}',
    'pv.zoomlabel': 'Zoom on the arena', 'pv.arena': 'Arena',
    'pv.first': 'First fault:', 'pv.died': 'dies', 'pv.job': 'Job', 'pv.debuff': 'Mechanic / debuff', 'pv.now': 'This moment', 'pv.bots': 'Show the sim bots (a hint, not the rule)',
    'pv.none': 'This pull reaches none of the mechanics shown here. Deaths and broken rules are listed below.',
    'pv.help': 'Positions are read at hits, heals and the players\' own casts; a hollow dot is interpolated. A short stroke is the facing. Area sizes come from the sim pack. The bots come from a run of the sim: its draws can differ from this pull.',
  },
  fr: {
    'pv.gap': 'Écart', 'pv.gapHelp': 'Distance à la place du bot du sim qui a le même rôle (strat du pack)', 'pv.zoom': 'Zoom sur le marqueur {mark}',
    'pv.zoomlabel': 'Zoom sur l’arène', 'pv.arena': 'Arène',
    'pv.first': 'Première faute :', 'pv.died': 'meurt','pv.job': 'Job', 'pv.debuff': 'Mécanique / debuff', 'pv.now': 'À ce moment', 'pv.bots': 'Montrer les bots du sim (une indication, pas la règle)',
    'pv.none': 'Ce pull n\'atteint aucune des mécaniques montrées ici. Les morts et règles enfreintes sont listées plus bas.',
    'pv.help': 'Les positions sont lues aux coups, aux soins et aux sorts des joueurs ; un point creux est interpolé. Le petit trait est la direction du regard. La taille des zones vient du pack du sim. Les bots viennent d\'un run du sim : ses tirages peuvent différer de ceux du pull.',
  },
});

addTexts({
  de: {
    'pv.gap': 'Abweichung', 'pv.gapHelp': 'Abstand zum Platz des Sim-Bots mit gleicher Rolle (Strategie des Packs)', 'pv.zoom': 'Zoom auf Markierung {mark}',
    'pv.zoomlabel': 'Zoom auf die Arena', 'pv.arena': 'Arena',
    'pv.first': 'Erster Fehler:', 'pv.died': 'stirbt', 'pv.job': 'Job', 'pv.debuff': 'Mechanik / Debuff', 'pv.now': 'In diesem Moment', 'pv.bots': 'Die Sim-Bots zeigen (ein Hinweis, nicht die Regel)',
    'pv.none': 'Dieser Pull erreicht keine der hier gezeigten Mechaniken. Tode und verletzte Regeln stehen unten.',
    'pv.help': 'Positionen werden bei Treffern, Heilungen und eigenen Casts der Spieler gelesen; ein hohler Punkt ist interpoliert. Der kurze Strich ist die Blickrichtung. Die Größe der Zonen stammt aus dem Sim-Pack. Die Bots stammen aus einem Lauf des Sims: Seine Auslosungen können von denen dieses Pulls abweichen.',
  },
  ja: {
    'pv.gap': 'ずれ', 'pv.gapHelp': '同じ担当のシミュレーターのボットの位置までの距離（パックの攻略）', 'pv.zoom': 'マーカー {mark} を拡大',
    'pv.zoomlabel': 'アリーナを拡大', 'pv.arena': 'アリーナ',
    'pv.first': '最初のミス:', 'pv.died': '死亡', 'pv.job': 'ジョブ', 'pv.debuff': 'メカニクス / デバフ', 'pv.now': 'この瞬間', 'pv.bots': 'シミュレーターのボットを表示（目安であり、ルールではない）',
    'pv.none': 'このプルはここに示すメカニクスのどれにも到達していません。死亡とルール違反は下に一覧されています。',
    'pv.help': '位置は、被弾、回復、プレイヤー自身の詠唱の時点で読み取られます。白抜きの点は補間されたものです。短い線は向きです。ゾーンの大きさはシミュレーターのパックによるものです。ボットはシミュレーターの実行によるもので、その抽選はこのプルと異なる場合があります。',
  },
});

const KIND = { PLD: 'tank', WAR: 'tank', DRK: 'tank', GNB: 'tank', WHM: 'healer', SCH: 'healer', AST: 'healer', SGE: 'healer' };
const TONE = { def: '#e06fb0', aa: '#e8a14a', stack: '#4fc3e8', spread: '#b06fd8', jump: '#e8a14a', unsafe: '#e0625c', safe: '#5fd68a', next: '#e8c552', water: '#4f8fe8', lightning: '#b06fd8', fire: '#ff8a3d', ice: '#9fe0ff', light: '#e8c552', dark: '#b06fd8', 'light beacon': '#ffe27a', 'dark beacon': '#d48bff', arrest: '#5fd68a', restrain: '#4fc3e8', boss: '#e0625c', none: '#8a93a6' };
const color = (tone) => TONE[tone] || '#8a93a6';
const sel = { mech: null, step: 0, player: null, bots: false };
let ctx = null;

export function renderPull(root, { pull, fight, result }) {
  const views = analyse(pull);
  let bots = null;
  try { bots = botPlaces(pull, fight, result); } catch (e) { console.error('sim bots', e); }
  ctx = { root, pull, fight, views, bots };
  if (!views.some((v) => v.key === sel.mech)) { sel.mech = (views.find((v) => v.mistakes) || views[0])?.key ?? null; sel.step = 0; }
  draw();
}

/** A point `d` yalms from `p` towards `angle` (radians, atan2(y south, x east)). */
const ahead = (p, angle, d) => [p[0] + Math.cos(angle) * d, p[1] + Math.sin(angle) * d];
const ring = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

function areaSvg(a) {
  const c = color(a.tone);
  const [x, y] = a.at;
  const soft = a.tone === 'next';
  const style = `fill="${c}" fill-opacity="${soft || a.r > 20 ? 0.04 : 0.15}" stroke="${c}" stroke-opacity="${soft ? 0.6 : 0.85}" stroke-width="0.18"${soft ? ' stroke-dasharray="0.8 0.6"' : ''}`;
  if (a.shape === 'circle') return `<circle cx="${x}" cy="${y}" r="${a.r}" ${style}/>`;
  // path: what something of radius r sweeps on its way from `at` to `to`, with the way of its centre
  if (a.shape === 'path') return `<line x1="${x}" y1="${y}" x2="${a.to[0]}" y2="${a.to[1]}" stroke="${c}" stroke-width="${2 * a.r}" stroke-linecap="round" stroke-opacity="0.22"/><line x1="${x}" y1="${y}" x2="${a.to[0]}" y2="${a.to[1]}" stroke="${c}" stroke-opacity="0.85" stroke-width="0.18" stroke-dasharray="0.9 0.5"/>`;
  if (a.shape === 'donut') return `<path d="${ring(100, 100, 24)}${ring(x, y, a.r)}" fill-rule="evenodd" fill="${c}" fill-opacity="0.22"/><circle cx="${x}" cy="${y}" r="${a.r}" fill="${TONE.safe}" fill-opacity="0.1" stroke="${TONE.safe}" stroke-width="0.25"/>`;
  const deg = ((a.angle || 0) * 180) / Math.PI;
  if (a.shape === 'rect') return `<g transform="rotate(${deg} ${x} ${y})"><rect x="${x}" y="${y - a.w}" width="${a.len}" height="${2 * a.w}" ${style}/></g>`;
  if (a.shape === 'cone') {
    const p = ahead(a.at, a.angle - a.half, a.r), q = ahead(a.at, a.angle + a.half, a.r);
    return `<path d="M${x} ${y}L${p[0]} ${p[1]}A${a.r} ${a.r} 0 ${a.half > Math.PI / 2 ? 1 : 0} 1 ${q[0]} ${q[1]}Z" ${style}/>`;
  }
  // cross: two bands through the caster, along its facing and across it; one path so the middle is not painted twice
  const band = `M${x - 45} ${y - a.w}h90v${2 * a.w}h-90ZM${x - a.w} ${y - 45}h${2 * a.w}v90h${-2 * a.w}Z`;
  return `<g transform="rotate(${deg} ${x} ${y})"><path d="${band}" fill="${c}" fill-opacity="0.13"/><path d="M${x - 45} ${y - a.w}h90M${x - 45} ${y + a.w}h90M${x - a.w} ${y - 45}v90M${x + a.w} ${y - 45}v90" fill="none" stroke="${c}" stroke-opacity="0.75" stroke-width="0.16" stroke-dasharray="0.9 0.5"/></g>`;
}

function npcSvg(n) {
  const c = color(n.tone);
  const [x, y] = n.at;
  if (n.tone === 'hole') return `<circle cx="${x}" cy="${y}" r="1.7" fill="#000" stroke="#b06fd8" stroke-width="0.45"/>`;
  let out = '';
  if (typeof n.facing === 'number') { const p = ahead(n.at, n.facing, 2.2); out += `<line x1="${x}" y1="${y}" x2="${p[0]}" y2="${p[1]}" stroke="${c}" stroke-width="0.3"/>`; }
  out += `<rect x="${x - 0.8}" y="${y - 0.8}" width="1.6" height="1.6" transform="rotate(45 ${x} ${y})" fill="${c}"/>`;
  if (n.label) out += `<text x="${x}" y="${y + 2.6}" text-anchor="middle" font-size="1.3" fill="${c}" stroke="var(--panel)" stroke-width="0.35" paint-order="stroke">${esc(t(n.label, n.vars))}</text>`;
  return out;
}

function draw() {
  const { root, pull, fight, views, bots } = ctx;
  if (!views.length) { root.innerHTML = `<p class="note">${esc(t('pv.none'))}</p>`; return; }
  const v = views.find((x) => x.key === sel.mech) || views[0];
  const moments = sameSecond(v.steps);
  sel.step = Math.max(0, Math.min(sel.step, moments.length - 1));
  const s = moments[sel.step];
  const title = (m) => m.parts.map((p) => t(p.key, p.vars)).join(' + ');
  const actor = (id) => pull.actors.find((a) => a.id === id);
  const job = (id) => JOBS[actor(id)?.subType] || '?';
  const kind = (id) => KIND[job(id)] || 'dps';
  const status = (sid) => gameName(fight, 'Status', sid, pull.abilities?.find((a) => a.gameID === 1000000 + sid)?.name || `#${sid}`).replace(/^[^:]+:\s*/, '');
  const button = (attr, val, on, html) => `<button type="button" ${attr}="${esc(val)}" aria-pressed="${on}">${html}</button>`;
  const badge = (list) => { const n = list.reduce((a, x) => a + x.mistakes, 0); return n ? `<span class="tag fail">✕ ${n}</span>` : '<span class="tag ok">✓</span>'; };

  const phases = [...new Set(views.map((x) => x.phase))].sort();
  let html = `<div class="seg" role="group">${phases.map((p) => button('data-ph', p, p === v.phase, `P${p} ${badge(views.filter((x) => x.phase === p))}`)).join('')}</div>`
    + `<div class="seg" role="group">${views.filter((x) => x.phase === v.phase).map((x) => button('data-m', x.key, x === v, `${esc(t(x.title))} ${badge([x])}`)).join('')}</div>`
    + `<div class="p4-chips"><span class="muted mono">@ ${fmtTime(v.anchor)}</span>${v.chips.map((c) => `<span><span class="muted">${esc(t(c.label, c.vars))}</span> <b>${esc(c.values.map((k) => t(k)).join(' → '))}</b></span>`).join('')}</div>`;
  if (v.first) {
    const at = moments.findIndex((m) => m.parts.includes(v.steps[v.first.step]));
    const f = moments[at];
    const who = v.first.rows.map((r) => `<li><b class="role-${kind(r.id)}">${job(r.id)}</b> ${esc(r.died ? t('pv.died') : r.notes.map((n) => t(n.key, n.vars)).join(', '))}</li>`).join('');
    html += `<div class="pv-first"><p><b class="error">${esc(t('pv.first'))}</b> ${button('data-s', at, at === sel.step, `${esc(title(f))}<span class="muted mono small">+${Math.round(f.t - v.anchor)}s</span>`)}</p><ul class="small">${who}</ul></div>`;
  }
  if (!s) { root.innerHTML = html; wire(); return; }
  html += `<div class="seg" role="group">${moments.map((x, i) => button('data-s', i, i === sel.step, `${esc(title(x))}<span class="muted mono small">+${Math.round(x.t - v.anchor)}s</span>${x.rows.some((r) => r.bad) ? ' <span class="error">✕</span>' : ''}`)).join('')}</div>`;

  let svg = waymarkSvg(fight) + `<g clip-path="url(#p4clip)">${s.areas.filter((a) => a.at).map(areaSvg).join('')}</g>`;
  svg += s.npcs.filter((n) => n.at).map(npcSvg).join('');
  for (const l of s.lines) {
    svg += `<line x1="${l.from[0]}" y1="${l.from[1]}" x2="${l.to[0]}" y2="${l.to[1]}" stroke="${color(l.tone)}" stroke-width="0.25"${l.dashed ? ' stroke-dasharray="0.9 0.5"' : ''}/>`;
    if (l.label) svg += `<text class="ln" x="${(l.from[0] + l.to[0]) / 2}" y="${(l.from[1] + l.to[1]) / 2 - 0.4}" font-size="1.2" text-anchor="middle" fill="${color(l.tone)}">${esc(l.label)}</text>`;
  }
  // the optimal spots: the sim bot holding each player's part, on the moments that ask for it
  const spots = new Map();
  for (const p of s.parts) {
    for (const b of bots && (p.opt || sel.bots) ? bots(v, p.t) : []) {
      // of a merged moment, the part that judges a player gives their spot
      if (!spots.has(b.player) || (Array.isArray(p.opt) && p.opt.includes(b.player))) spots.set(b.player, b);
    }
  }
  const judged = (id) => (s.opt === true || (Array.isArray(s.opt) && s.opt.includes(id)));
  const gap = (r) => { const b = spots.get(r.id); return b && r.at && judged(r.id) ? Math.hypot(r.at[0] - b.at[0], r.at[1] - b.at[1]) : null; };
  /** Bots and players, their sizes times `k` (the zoom draws them smaller). */
  const people = (k) => {
    let out = '';
    if (sel.bots) {
      for (const b of spots.values()) {
        const r = s.rows.find((x) => x.id === b.player);
        const op = sel.player === null || sel.player === b.player ? 0.95 : 0.15;
        const col = `var(--${kind(b.player)})`;
        out += `<g opacity="${op}">${r?.at ? `<line x1="${r.at[0]}" y1="${r.at[1]}" x2="${b.at[0]}" y2="${b.at[1]}" stroke="${col}" stroke-width="${0.15 * k}" stroke-dasharray="${0.4 * k} ${0.3 * k}"/>` : ''}<circle cx="${b.at[0]}" cy="${b.at[1]}" r="${1.25 * k}" fill="none" stroke="${col}" stroke-width="${0.25 * k}" stroke-dasharray="${0.6 * k} ${0.4 * k}"/><text x="${b.at[0]}" y="${b.at[1] + 2.5 * k}" text-anchor="middle" font-size="${k}" fill="${col}">bot ${job(b.player)}</text></g>`;
      }
    }
    for (const r of s.rows) {
      if (!r.at) continue;
      const op = sel.player === null || sel.player === r.id ? 1 : 0.15;
      const col = `var(--${kind(r.id)})`;
      if (s.moves && r.trail && r.trail.length > 1) out += `<polyline points="${r.trail.map((p) => p.join(',')).join(' ')}" fill="none" stroke="${col}" stroke-width="${0.18 * k}" stroke-dasharray="${0.5 * k} ${0.35 * k}" opacity="${0.75 * op}"/><circle cx="${r.trail[0][0]}" cy="${r.trail[0][1]}" r="${0.3 * k}" fill="${col}" opacity="${op}"/>`;
      out += `<g opacity="${op}">`;
      if (typeof r.facing === 'number') {
        const watched = s.watch?.includes(r.id);
        if (watched) { const p = ahead(r.at, r.facing, 12); out += `<line x1="${r.at[0]}" y1="${r.at[1]}" x2="${p[0]}" y2="${p[1]}" stroke="${col}" stroke-width="${0.3 * k}"/>`; }
        const a = ahead(r.at, r.facing - 0.5, 1.2 * k), tip = ahead(r.at, r.facing, (s.facings || watched ? 3 : 2) * k), b = ahead(r.at, r.facing + 0.5, 1.2 * k);
        out += `<path d="M${a.join(' ')}L${tip.join(' ')}L${b.join(' ')}Z" fill="${col}"/>`;
      }
      out += `<circle cx="${r.at[0]}" cy="${r.at[1]}" r="${1.15 * k}" fill="${r.est ? 'var(--panel)' : col}" stroke="${r.bad ? '#ff4d4d' : col}" stroke-width="${(r.bad ? 0.45 : 0.25) * k}"/>`
        + `<text x="${r.at[0]}" y="${r.at[1] - 1.7 * k}" text-anchor="middle" font-size="${1.45 * k}" fill="var(--text)" stroke="var(--panel)" stroke-width="${0.35 * k}" paint-order="stroke">${job(r.id)}</text></g>`;
    }
    return out;
  };
  const scenery = svg;
  svg += people(1);
  let zoom = '';
  if (s.zoom) {
    const mark = (fight.waymarks?.[fight.default_strat]?.marks || Object.values(fight.waymarks || {})[0]?.marks || {})[s.zoom];
    if (mark) {
      // centred on whoever stands around the mark, which is not exactly on it
      const near = s.rows.filter((r) => r.at && Math.hypot(r.at[0] - mark[0], r.at[1] - mark[1]) <= 8);
      const c = near.length ? [0, 1].map((i) => near.reduce((a, r) => a + r.at[i], 0) / near.length) : mark;
      zoom = `<p class="small muted">${esc(t('pv.zoom', { mark: s.zoom === 'Two' ? '2' : s.zoom }))}</p><svg class="p4-arena" viewBox="${c[0] - 5} ${c[1] - 5} 10 10" role="img" aria-label="${esc(t('pv.zoomlabel'))}">${scenery.replace(/<text class="ln"[^<]*<\/text>/g, '')}${people(0.25)}</svg>`;
    }
  }

  const tick = (ok) => (ok === true ? '<span class="ok">✓</span>' : ok === false ? '<span class="error">✕</span>' : '<span class="muted">·</span>');
  const distance = (r) => { const d = r ? gap(r) : null; return d === null ? '<span class="muted">·</span>' : `<span class="${d > 3 ? 'error' : d > 1.5 ? '' : 'ok'}">${d.toFixed(1)} y</span>`; };
  const rows = v.players.map((p) => {
    const r = s.rows.find((x) => x.id === p.id);
    const tags = p.tags.map((g) => `<span class="p4-tag" style="--c:${color(g.tone)}">${esc(g.sid ? status(g.sid) : t(g.key, g.vars))}</span>`).join(' ');
    const now = [...(r?.notes || []).map((n) => `<span class="${n.bad ? 'error' : ''}">${esc(t(n.key, n.vars))}</span>`), r?.died ? `<span class="tag death">${esc(t('pv.died'))}</span>` : ''].filter(Boolean).join(', ');
    return `<tr class="pick" tabindex="0" data-p="${p.id}" aria-selected="${sel.player === p.id}"${r?.bad ? ' data-bad' : ''}><td title="${esc(actor(p.id)?.name || '')}"><b class="role-${kind(p.id)}">${job(p.id)}</b><br><span class="small muted">${esc((actor(p.id)?.name || '').split(' ')[0])}</span></td>`
      + `<td>${tags || '<span class="muted">—</span>'}</td>${v.cols.map((_, i) => `<td class="num">${tick(p.checks[i])}</td>`).join('')}${s.opt ? `<td class="num mono">${distance(r)}</td>` : ''}<td class="small">${now}</td></tr>`;
  }).join('');

  html += `<div class="split p4-split"><div><svg class="p4-arena" viewBox="76 76 48 48" role="img" aria-label="${esc(t('pv.arena'))}"><defs><clipPath id="p4clip"><circle cx="100" cy="100" r="22"/></clipPath></defs>${svg}</svg>`
    + `<label class="small row p4-bots"><input type="checkbox" id="p4-bots"${sel.bots ? ' checked' : ''}> <span>${esc(t('pv.bots'))}</span></label>${zoom}</div>`
    + `<div class="table-wrap"><table><thead><tr><th>${esc(t('pv.job'))}</th><th>${esc(t('pv.debuff'))}</th>${v.cols.map((c) => `<th class="num"${c.title ? ` title="${esc(t(c.title))}"` : ''}>${esc(t(c.label, c.vars))}</th>`).join('')}${s.opt ? `<th class="num" title="${esc(t('pv.gapHelp'))}">${esc(t('pv.gap'))}</th>` : ''}<th>${esc(t('pv.now'))}</th></tr></thead><tbody>${rows}</tbody></table></div></div>`
    + `<p class="small muted">${esc(t('pv.help'))}</p>`;
  root.innerHTML = html;
  wire();
}

function wire() {
  const { root, views } = ctx;
  const on = (selector, fn) => { for (const el of root.querySelectorAll(selector)) el.addEventListener('click', () => { fn(el); draw(); }); };
  on('[data-ph]', (el) => { const list = views.filter((x) => x.phase === +el.dataset.ph); sel.mech = (list.find((x) => x.mistakes) || list[0]).key; sel.step = 0; });
  on('[data-m]', (el) => { sel.mech = el.dataset.m; sel.step = 0; });
  on('[data-s]', (el) => { sel.step = +el.dataset.s; });
  on('[data-p]', (el) => { sel.player = sel.player === +el.dataset.p ? null : +el.dataset.p; });
  root.querySelector('#p4-bots')?.addEventListener('change', (e) => { sel.bots = e.target.checked; draw(); });
}
