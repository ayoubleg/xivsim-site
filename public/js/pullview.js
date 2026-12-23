// Display of the mechanic views (phases.js): phase and mechanic tabs, the draws of the pull, the moments, the arena
// with areas, enemies, facings and movements, and the table of who had what and who got something wrong.
import { addTexts, t, phaseLabel, gameName, packText, fmtTime, esc } from './common.js';
import { journalPhase } from './analysis.js';
import { guideLink } from './analysis-source.js';
import { analyse, TEXTS } from './phases.js';
import { botPlaces } from './mechanics.js';
import { JOBS, sameSecond } from './core.js';
import { replayMoments } from './dsr.js';
import { cometMap, dropDistance, dropText, dropWave, placementMap, reviewTable, towerMap } from './dsr-review.js';
import { statusBadge, statusTips } from './status-badge.js';
import { arenaViewBox, groupBotSpots, jobLabels, waymarkSvg, waymarksFor } from './arena.js';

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
const sel = { mech: null, step: 0, player: null, bots: false, hidePlayers: false, rings: true, lock: true, drops: true };
let ctx = null;

export function renderPull(root, { pull, fight, result, focus }) {
  // Delayed wipe deaths can fall in the next mechanic's time slot before
  // anything actually happens there. Keep those KOs in the event journal.
  const views = analyse(pull, fight, result).filter((v) =>
    fight.id !== 'dsr' || v.steps.some((step) => step.aid !== 'death'));
  root.hidden = !views.length;
  if (ctx?.pull !== pull) { sel.mech = null; sel.player = null; sel.step = 0; }
  let bots = null;
  try { bots = botPlaces(pull, fight, result); } catch (e) { console.error('sim bots', e); }
  ctx = { root, pull, fight, views, bots, roles: result.roles };
  const requested = focus && views.find((v) => v.mech === focus.mech && journalPhase(fight, v.phase)?.id === focus.phase);
  if (requested) {
    openMechanic(requested);
    sel.player = result.players.find((p) => p.role === focus.role)?.id ?? null;
  } else if (!views.some((v) => v.key === sel.mech)) openMechanic(views.find(hasFailure) || views[0]);
  draw();
}

// Start on the cause if available. A tower failure can precede the first
// death by several seconds and concerns the group, not just the first KO.
function openMechanic(view) {
  sel.mech = view?.key ?? null;
  sel.step = 0;
  if (ctx.fight.id !== 'dsr' || !view?.findingCount) return;
  const first = view.steps.findIndex((s) => s.group.length);
  const index = Math.min(first >= 0 ? first : Infinity, view.first?.step ?? Infinity);
  if (!Number.isFinite(index)) return;
  const moments = replayMoments(view.steps);
  sel.step = moments.findIndex((m) => m.parts.includes(view.steps[index]));
}

/** Follow a row picked in the findings table. DSR carries the actual finding
 * on its step, so even two simultaneous failures select the right moment. */
export function focusFinding(finding) {
  if (!finding || ctx?.fight.id !== 'dsr') return;
  const view = ctx.views.find((v) => v.phase === finding.phase && v.mech === finding.mech);
  if (!view) return;
  const index = replayMoments(view.steps).findIndex((m) => m.parts.some((s) => s.findings.includes(finding)));
  if (index < 0) return;
  sel.mech = view.key;
  sel.player = finding.player ?? null;
  sel.step = index;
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
  if (a.shape === 'ring') return `<path d="${ring(x, y, a.r)}${a.inner ? ring(x, y, a.inner) : ''}" fill-rule="evenodd" ${style}/>`;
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

const hasFailure = (v) => v.findingCount ?? v.mistakes;

function draw() {
  const { root, pull, fight, views, bots } = ctx;
  if (!views.length) { root.innerHTML = `<p class="note">${esc(t('pv.none'))}</p>`; return; }
  const v = views.find((x) => x.key === sel.mech) || views[0];
  const dsr = fight.id === 'dsr';
  const phase = journalPhase(fight, v.phase);
  const moments = dsr ? replayMoments(v.steps) : sameSecond(v.steps);
  sel.step = Math.max(0, Math.min(sel.step, moments.length - 1));
  const s = moments[sel.step];
  const title = (m) => [...new Set(m.parts.filter((p) => p.aid !== 'death').map((p) => {
    const spell = t(p.key, p.vars);
    return p.casting ? t('dsr.cast', { spell }) : spell;
  }))].join(' + ') || fmtTime(m.t, 1);
  const actor = (id) => pull.actors.find((a) => a.id === id);
  const playerName = (id) => {
    const name = actor(id)?.name || '';
    return pull.meta?.sample ? name : name.split(' ')[0];
  };
  const job = (id) => JOBS[actor(id)?.subType] || '?';
  const kind = (id) => KIND[job(id)] || 'dps';
  const status = (sid) => gameName(fight, 'Status', sid, pull.abilities?.find((a) => a.gameID === 1000000 + sid)?.name || `#${sid}`);
  const button = (attr, val, on, html) => `<button type="button" ${attr}="${esc(val)}" aria-pressed="${on}">${html}</button>`;
  const badge = (list) => {
    const n = list.reduce((a, x) => a + hasFailure(x), 0);
    if (dsr && n) {
      const ko = list.reduce((count, v) => count + v.steps.reduce((k, s) => k + s.findings.filter((f) => f.sev === 'death').length, 0), 0);
      const counts = [n > ko && `✕ ${n - ko}`, ko && `${ko} ${t('dsr.ko')}`].filter(Boolean);
      return `<span class="tag fail">${esc(counts.join(' · '))}</span>`;
    }
    return n ? `<span class="tag fail">✕ ${n}</span>` : '<span class="tag ok">✓</span>';
  };
  const noteText = (n) => {
    if (n.placement) return dropText(n.placement);
    const what = t(n.key, n.vars);
    if (!n.kind) return what;
    const key = 'an.f.' + n.kind;
    const message = t(key, { what, status: n.sid ? status(n.sid) : '' });
    return message === key ? what : message;
  };
  const noteHtml = (n) => {
    const icon = n.sid && statusBadge(n.sid, status(n.sid));
    if (icon && n.kind === 'status_hit') {
      return esc(t('an.f.status_hit')).replace(/\{(what|status)\}/g,
        (_, field) => field === 'what' ? esc(t(n.key, n.vars)) : icon);
    }
    if (icon && n.key === '@Status:' + n.sid) {
      return n.kind === 'expired' ? esc(t('an.f.expired')).replace('{what}', () => icon) : icon;
    }
    return esc(noteText(n));
  };
  const groupWarning = (g) => {
    if (g.placement) return dropText(g.placement);
    if (g.empty) return t('dsr.empty') + ' × ' + g.empty;
    const { count, min, max, rule } = g;
    if (count != null) {
      const bounds = min != null && max != null && min !== max ? 'range' : min != null && count < min ? 'low' : 'high';
      const key = 'an.f.targets.' + bounds;
      const message = t(key, { what: t(g.key), n: count, min, max });
      if (message !== key) {
        const who = g.missing?.map((id) => job(id) + ' ' + playerName(id)).join(', ');
        return who ? message + ' · ' + t('an.f.missing', { who }) : message;
      }
    }
    const message = rule && packText(fight, rule);
    const reason = message && message !== rule && !message.includes('{') ? message : [t('dsr.group'), t(g.key)].join(' · ');
    return g.expected ? `${reason} · ${t('dsr.tower')} · ${job(g.expected)} ${playerName(g.expected)}` : reason;
  };

  const phases = [...new Set(views.map((x) => x.phase))].sort();
  const mechanicTitle = (x) => {
    const name = t(x.title);
    // P7 repeats three named sequences. Distinguish their tabs even if the
    // report ended before the next occurrence.
    const repeat = dsr && x.phase === 8 && /^(exa|akh|giga)(\d+)$/.exec(x.mech);
    return repeat ? `${name} · ${repeat[2]}` : name;
  };
  let html = `<div class="seg" role="group">${phases.map((p) => button('data-ph', p, p === v.phase, `${esc(phaseLabel(fight, journalPhase(fight, p)))} ${badge(views.filter((x) => x.phase === p))}`)).join('')}</div>`
    + `<div class="seg" role="group">${views.filter((x) => x.phase === v.phase).map((x) => button('data-m', x.key, x === v, `${esc(mechanicTitle(x))} ${badge([x])}`)).join('')}</div>`
    + `<div class="p4-chips"><span class="muted mono">${dsr && s ? `${t('dsr.pull')} ${fmtTime(s.t, 1)} · ${esc(phaseLabel(fight, phase))} ${fmtTime(Math.max(0, s.pt), 1)}` : '@ ' + fmtTime(v.anchor)}</span>${v.chips.map((c) => `<span><span class="muted">${esc(t(c.label, c.vars))}</span> <b>${esc(c.values.map((k) => t(k)).join(' → '))}</b></span>`).join('')}</div>`;
  if (dsr) {
    const url = guideLink(location, fight, phase, v.mech, ctx.roles[sel.player], s);
    html += `<p class="small"><a href="${esc(url)}" target="_blank" rel="noopener">${esc(t('dsr.guide'))} ↗</a></p>`;
  }
  const groupStep = v.steps.findIndex((part) => part.group?.length);
  const firstGroup = groupStep >= 0 && (!v.first || groupStep <= v.first.step) ? v.steps[groupStep].group[0] : null;
  if (firstGroup) {
    const at = moments.findIndex((m) => m.parts.includes(v.steps[groupStep]));
    html += `<div class="pv-first"><b class="error">${esc(groupWarning(firstGroup))}</b> ${button('data-s', at, at === sel.step, esc(title(moments[at])))}</div>`;
  } else if (v.first) {
    const at = moments.findIndex((m) => m.parts.includes(v.steps[v.first.step]));
    const f = moments[at];
    const who = v.first.rows.map((r) => `<li><b class="role-${kind(r.id)}">${job(r.id)}</b> ${esc(playerName(r.id))} · ${esc(r.died ? t('pv.died') : r.notes.map(noteText).join(', '))}</li>`).join('');
    const first = dsr && v.first.rows.every((r) => r.died) ? 'dsr.firstDeath' : 'pv.first';
    html += `<div class="pv-first"><p><b class="error">${esc(t(first))}</b> ${button('data-s', at, at === sel.step, `${esc(title(f))}<span class="muted mono small">+${Math.round(f.t - v.anchor)}s</span>`)}</p><ul class="small">${who}</ul></div>`;
  }
  if (!s) { root.innerHTML = html; wire(); return; }
  html += `<div class="seg" role="group">${moments.map((x, i) => {
    if (x.aid === 'death') return '';
    const drop = v.review?.drops?.find((d) => x.parts.includes(d.step));
    const bad = x.rows.some((r) => r.bad) || x.parts.some((p) => p.group?.length);
    const name = drop ? '№' + drop.n : title(x);
    return button('data-s', i, i === sel.step, `${esc(name)}<span class="muted mono small">+${Math.round(x.t - v.anchor)}s</span>${bad ? ' <span class="error">✕</span>' : ''}`);
  }).join('')}</div>`;
  for (const g of s.parts.flatMap((p) => p.group || [])) {
    if (g === firstGroup || (firstGroup && groupWarning(g) === groupWarning(firstGroup))) continue;
    html += `<p class="error small">${esc(groupWarning(g))}</p>`;
  }

  const wave = dropWave(v.review, s);
  const compare = sel.drops && wave?.towers.some((tower) => tower.placement);
  let svg = waymarkSvg(fight, phase, fight.reference?.strat) + `<g clip-path="url(#p4clip)">${compare ? '' : s.areas.filter((a) => a.at).map(areaSvg).join('')}</g>`;
  svg += s.npcs.filter((n) => n.at).map(npcSvg).join('');
  for (const l of s.lines) {
    svg += `<line x1="${l.from[0]}" y1="${l.from[1]}" x2="${l.to[0]}" y2="${l.to[1]}" stroke="${color(l.tone)}" stroke-width="0.25"${l.dashed ? ' stroke-dasharray="0.9 0.5"' : ''}/>`;
    if (l.label) svg += `<text class="ln" x="${(l.from[0] + l.to[0]) / 2}" y="${(l.from[1] + l.to[1]) / 2 - 0.4}" font-size="1.2" text-anchor="middle" fill="${color(l.tone)}">${esc(l.label)}</text>`;
  }
  const geir = s.parts.find((p) => p.lock);
  s.showLock = !!geir && sel.lock;
  const mapRows = s.showLock ? geir.lock.rows : s.rows;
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
    const botNames = [];
    let out = '', names = '';
    if (sel.bots && !s.showLock && !compare) {
      // Only group TEA hints after Gavel. Logged positions, selections and
      // per-player distance calculations always use the original rows.
      const hints = !dsr && v.phase >= 3 ? groupBotSpots(spots.values())
        : [...spots.values()].map((b) => ({ members: [b], at: b.at }));
      for (const { members, at: [x, y] } of hints) {
        if (!dsr) botNames.push([x, y + 2.2 * k]);
        const ids = members.map((b) => b.player);
        const focus = ids.includes(sel.player);
        const opacity = sel.player === null || focus ? 0.95 : 0.15;
        const col = focus || ids.length === 1 ? `var(--${kind(focus ? sel.player : ids[0])})` : '#e5e7eb';
        const label = ids.length > 1 ? `×${ids.length}` : job(ids[0]);
        for (const b of members) {
          const r = s.rows.find((row) => row.id === b.player);
          if (!r?.at) continue;
          const op = sel.player === null || sel.player === b.player ? 0.95 : 0.15;
          out += `<line opacity="${op}" x1="${r.at[0]}" y1="${r.at[1]}" x2="${b.at[0]}" y2="${b.at[1]}" stroke="var(--${kind(b.player)})" stroke-width="${0.15 * k}" stroke-dasharray="${0.4 * k} ${0.3 * k}"/>`;
        }
        out += `<g opacity="${opacity}" data-bots="${ids.length}"><title>LPDU · ${esc(ids.map(job).join(', '))}</title>`
          + `<circle cx="${x}" cy="${y}" r="${1.25 * k}" fill="none" stroke="${col}" stroke-width="${0.25 * k}" stroke-dasharray="${0.6 * k} ${0.4 * k}"/>`
          + (dsr ? '' : `<text x="${x}" y="${y + 2.5 * k}" text-anchor="middle" font-size="${k}" fill="${col}">bot ${esc(label)}</text>`) + '</g>';
      }
    }
    const labels = jobLabels(mapRows, phase.arena, k, botNames);
    // Draw the selected player last so they are visible even in a tight stack.
    const order = dsr && sel.player != null ? [...mapRows].sort((a, b) => (a.id === sel.player) - (b.id === sel.player)) : mapRows;
    for (const r of order) {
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
      const pick = dsr ? ` data-actor="${r.id}"` : '';
      out += `<circle${pick} cx="${r.at[0]}" cy="${r.at[1]}" r="${1.15 * k}" fill="${r.est ? 'var(--panel)' : col}" stroke="${r.bad ? '#ff4d4d' : col}" stroke-width="${(r.bad ? 0.45 : 0.25) * k}"/>`;
      const label = labels.get(r.id);
      if (label) {
        const [x, y] = label;
        if (Math.hypot(x - r.at[0], y - r.at[1]) > 2.5 * k) {
          out += `<line x1="${r.at[0]}" y1="${r.at[1]}" x2="${x}" y2="${y}" stroke="${col}" stroke-width="${0.13 * k}" pointer-events="none"/>`;
        }
        names += `<g${pick} opacity="${op}"><title>${esc(playerName(r.id))}</title><text x="${x}" y="${y + 0.5 * k}" text-anchor="middle" font-size="${1.45 * k}" fill="var(--text)" stroke="var(--panel)" stroke-width="${0.35 * k}" paint-order="stroke">${job(r.id)}</text></g>`;
      }
      out += '</g>';
    }
    return out + names;
  };
  const comets = cometMap(v.review, s, sel.rings);
  const scenery = svg + (compare ? placementMap(wave) : towerMap(v.review, s));
  svg = scenery + (comets && sel.hidePlayers ? '' : people(1)) + comets;
  let zoom = '';
  if (s.zoom) {
    const mark = waymarksFor(fight, phase, fight.reference?.strat)[s.zoom];
    if (mark) {
      // centred on whoever stands around the mark, which is not exactly on it
      const near = s.rows.filter((r) => r.at && Math.hypot(r.at[0] - mark[0], r.at[1] - mark[1]) <= 8);
      const c = near.length ? [0, 1].map((i) => near.reduce((a, r) => a + r.at[i], 0) / near.length) : mark;
      zoom = `<p class="small muted">${esc(t('pv.zoom', { mark: s.zoom === 'Two' ? '2' : s.zoom }))}</p><svg class="p4-arena" viewBox="${c[0] - 5} ${c[1] - 5} 10 10" role="img" aria-label="${esc(t('pv.zoomlabel'))}">${scenery.replace(/<text class="ln"[^<]*<\/text>/g, '')}${people(0.25)}</svg>`;
    }
  }

  const tick = (ok) => (ok === true ? '<span class="ok">✓</span>' : ok === false ? '<span class="error">✕</span>' : '<span class="muted">·</span>');
  const distance = (r) => {
    if (compare) {
      const p = wave.towers.find((t) => t.dropper === r?.id)?.placement;
      return p ? `<span class="${p.failed ? 'error' : 'ok'}">${esc(dropDistance(p.gap))}</span>` : '<span class="muted">·</span>';
    }
    const d = r ? gap(r) : null;
    if (d === null) return '<span class="muted">·</span>';
    if (dsr) return `${r.est ? '≈ ' : ''}${d.toFixed(1)} y`;
    return `<span class="${d > 3 ? 'error' : d > 1.5 ? '' : 'ok'}">${d.toFixed(1)} y</span>`;
  };
  const rows = v.players.map((p) => {
    const r = s.rows.find((x) => x.id === p.id);
    const currentTags = s.parts.find((part) => part.aid === 'draw')?.rows.find((x) => x.id === p.id)?.tags ?? r?.tags ?? p.tags;
    const tags = currentTags.map((g) => (g.sid && statusBadge(g.sid, status(g.sid), g.stacks)) ||
      `<span class="p4-tag" style="--c:${color(g.tone)}">${esc(g.sid ? status(g.sid) : t(g.key, g.vars))}${g.stacks > 1 ? ' ×' + esc(g.stacks) : ''}</span>`).join(' ');
    const now = [...(r?.notes || []).map((n) => `<span class="${n.bad ? 'error' : ''}">${noteHtml(n)}</span>`), r?.died ? `<span class="tag death">${esc(t('dsr.ko'))} ${fmtTime(r.koTime ?? (dsr ? s.pt : s.t), 1)}</span>` : ''].filter(Boolean).join(', ');
    const seat = dsr && ctx.roles[p.id] ? ' · ' + esc(t('role.' + ctx.roles[p.id])) : '';
    return `<tr class="pick" tabindex="0" data-p="${p.id}" aria-selected="${sel.player === p.id}"${r?.bad ? ' data-bad' : ''}><td title="${esc(actor(p.id)?.name || '')}"><b class="role-${kind(p.id)}">${job(p.id)}${seat}</b><br><span class="small muted">${esc(playerName(p.id))}</span></td>`
      + `<td>${tags || '<span class="muted">—</span>'}</td>${v.cols.map((_, i) => `<td class="num">${tick(p.checks[i])}</td>`).join('')}${compare || s.opt ? `<td class="num mono">${distance(r)}</td>` : ''}<td class="small">${now}</td></tr>`;
  }).join('');

  const arena = phase?.arena;
  const [cx, cy] = arena?.center || [100, 100];
  const w = arena?.half_width;
  const clip = arena?.shape === 'square'
    ? `<rect x="${cx-w}" y="${cy-w}" width="${2*w}" height="${2*w}"/>`
    : `<circle cx="${cx}" cy="${cy}" r="${arena?.radius ?? 22}"/>`;
  const toggle = compare || (dsr && !spots.size) || s.showLock || (comets && sel.hidePlayers) ? '' : `<label class="small row p4-bots"><input type="checkbox" id="p4-bots"${sel.bots ? ' checked' : ''}> <span>${esc(t(dsr ? 'dsr.bots' : 'pv.bots'))}</span></label>`;
  const track = geir ? `<div class="seg" role="group">${button('data-lock', 1, sel.lock, esc(t('dsr.lock')) + ' · ' + fmtTime(geir.pt - (geir.ts - geir.lock.ts) / 1000, 1))}${button('data-lock', 0, !sel.lock, esc(t('dsr.impact')) + ' · ' + fmtTime(geir.pt, 1))}</div>` : '';
  const review = reviewTable(v.review, { moments, current: s, job, kind, status, selected: sel.player });
  const cometOptions = comets ? `<div class="row small"><label class="row"><input id="hide-players" type="checkbox"${sel.hidePlayers ? ' checked' : ''}> ${esc(t('dsr.hide'))}</label><label class="row"><input id="comet-rings" type="checkbox"${sel.rings ? ' checked' : ''}> ${esc(t('dsr.rings'))}</label></div>` : '';
  const compareOption = wave?.towers.some((tower) => tower.placement) ? `<label class="row small"><input type="checkbox" id="compare-drops"${compare ? ' checked' : ''}> ${esc(t('dsr.compareDrops'))}</label>` : '';
  const gapHeading = compare ? `<th class="num">${esc(t('dsr.dropGap'))}</th>`
    : s.opt ? `<th class="num" title="${esc(t('pv.gapHelp'))}">${esc(t('pv.gap'))}</th>` : '';
  html += `<div class="split p4-split${comets ? ' with-comets' : ''}"><div>${track}${cometOptions}${compareOption}<svg class="p4-arena" viewBox="${arenaViewBox(arena)}" role="img" aria-label="${esc(t('pv.arena'))}"><defs><clipPath id="p4clip">${clip}</clipPath></defs>${svg}</svg>`
    + `${toggle}${zoom}</div>`
    + `<div>${review}`
    + `<div class="table-wrap"><table><thead><tr><th>${esc(t('pv.job'))}</th><th>${esc(t('pv.debuff'))}</th>${v.cols.map((c) => `<th class="num"${c.title ? ` title="${esc(t(c.title))}"` : ''}>${esc(t(c.label, c.vars))}</th>`).join('')}${gapHeading}<th>${esc(t('pv.now'))}</th></tr></thead><tbody>${rows}</tbody></table></div></div>`
    + `</div><p class="small muted">${esc(t(dsr ? 'dsr.help' : 'pv.help'))}</p>`;
  root.innerHTML = html;
  wire();
}

function wire() {
  const { root, views } = ctx;
  statusTips(root);
  const on = (selector, fn) => { for (const el of root.querySelectorAll(selector)) el.addEventListener('click', () => { fn(el); draw(); }); };
  on('[data-ph]', (el) => { const list = views.filter((x) => x.phase === +el.dataset.ph); openMechanic(list.find(hasFailure) || list[0]); });
  on('[data-m]', (el) => openMechanic(views.find((x) => x.key === el.dataset.m)));
  on('[data-s]', (el) => { sel.step = +el.dataset.s; });
  on('[data-lock]', (el) => { sel.lock = !!Number(el.dataset.lock); });
  on('[data-p]', (el) => { sel.player = sel.player === +el.dataset.p ? null : +el.dataset.p; });
  on('[data-actor]', (el) => { sel.player = sel.player === +el.dataset.actor ? null : +el.dataset.actor; });
  for (const el of root.querySelectorAll('tr[data-p]')) {
    el.addEventListener('keydown', (event) => {
      if (event.target !== el) return;
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      el.click();
      root.querySelector(`tr[data-p="${el.dataset.p}"]`)?.focus({ preventScroll: true });
    });
  }
  root.querySelector('#p4-bots')?.addEventListener('change', (e) => { sel.bots = e.target.checked; draw(); });
  for (const [id, key] of [['hide-players', 'hidePlayers'], ['comet-rings', 'rings'], ['compare-drops', 'drops']]) {
    root.querySelector('#' + id)?.addEventListener('change', (e) => {
      sel[key] = e.target.checked;
      draw();
      root.querySelector('#' + id)?.focus({ preventScroll: true });
    });
  }
}
