import { esc, fmtTime, lang, t } from './common.js';
import { dist } from './core.js';
import { COMET_SPACING } from './dsr-comets.js';
import { wallHour } from './dsr-towers.js';
import { sector, TOWER_RADIUS, WHEEL_RADIUS } from './dsr-placement.js';
import { statusBadge } from './status-badge.js';

const label = (key) => esc(t('dsr.' + key));
const directions = (at) => t('dsr.directions').split(' ')[(Math.round(Math.atan2(at[0] - 100, 100 - at[1]) * 4 / Math.PI) + 8) % 8];
const yalm = (v) => v.toFixed(2) + ' y';
const time = (s) => fmtTime(s.pt, 1);
const dim = ' <span class="muted">·</span> ';
const unknown = '<span class="muted">?</span>';
const table = (heads, rows) => `<div class="table-wrap"><table class="audit-table"><thead><tr>${heads.map((h) => '<th>' + h + '</th>').join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
const tr = (cells, active = false) => `<tr${active ? ' class="current"' : ''}>${cells.map((c) => '<td>' + c + '</td>').join('')}</tr>`;
const chip = (html, tone = 'muted') => `<span class="${tone}">${html}</span>`;
const place = (p) => wallHour(p) ? wallHour(p) + 'h' : (dist(p, [100, 100]) < 1 ? '◎' : directions(p));
const pathColor = (index) => index === 0 ? '#f5cc70' : '#75dcff';

const dropAt = (p) => p.actual === 'C' ? t('dsr.centre') : p.actual;
export const dropDistance = (d) => d.toLocaleString(lang(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' y';
export function dropText(p) {
  const reason = p.outside === false ? t('dsr.noOutside', { edge: dropDistance(p.radius + TOWER_RADIUS) })
    : p.inside === false ? t('dsr.noInside', { edge: dropDistance(p.radius - TOWER_RADIUS) }) : '';
  return [(p.estimated ? '≈ ' : '') + t('dsr.misplaced') + ' (' + p.number + ')',
    dropAt(p) === p.expected ? p.expected : dropAt(p) + ' → ' + p.expected,
    'Δ ' + dropDistance(p.gap), reason].filter(Boolean).join(' · ');
}
export function dropWave(review, moment) {
  if (review?.type !== 'dive') return null;
  return review.waves.find((w) => w.towers?.length && [w.jump, w.step].some((s) => moment.parts.includes(s)));
}

export function reviewTable(review, { moments, current, job, kind, status, selected }) {
  if (!review) return '';
  const isNow = (s) => current.parts.includes(s);
  const seek = (s, body) => {
    const i = moments.findIndex((m) => m.parts.includes(s));
    if (i < 0) return body;
    return `<button type="button" class="rewatch" data-s="${i}" aria-pressed="${isNow(s)}" title="${time(s)}">${body}</button>`;
  };
  const idTag = (id) => `<button type="button" class="job-link role-${kind(id)}" data-actor="${id}" aria-pressed="${selected === id}">${esc(job(id))}</button>`;
  const list = (ids) => ids?.length ? ids.map(idTag).join(' ') : unknown;
  const actual = (tower) => {
    if (tower.empty) return chip('× ' + label('towerEmpty'), 'error');
    if (!tower.players.length) return unknown;
    const assigned = tower.expected || (tower.planned?.id ? [tower.planned.id] : null);
    const matches = tower.group ? tower.group.includes(tower.players[0]) :
      assigned && assigned.length === tower.players.length && assigned.every((id) => tower.players.includes(id));
    const mark = tower.players.length !== tower.need ? chip('× ' + tower.players.length + '/' + tower.need, 'error')
      : !assigned && !tower.group ? '' : matches ? chip('✓', 'ok') : chip('↔', 'review-alt');
    return list(tower.players) + ' ' + mark;
  };
  const expected = (tower) => {
    if (tower.group) return list(tower.group);
    if (tower.planned) return tower.planned.id ? (tower.claim ? '≈' : '') + idTag(tower.planned.id) : unknown;
    if (!tower.expected) return tower.line ? statusBadge(3003 + tower.line, status(3003 + tower.line)) + unknown : unknown;
    return (tower.claim ? `<span class="muted" title="${label('claim')}">≈</span>` : '') + list(tower.expected);
  };
  const beamCell = (tower) => {
    const b = tower.beam;
    if (!b) return '—';
    // At enumeration the anchor can pass the line to a melee when tethered.
    // Only flag a different bait if the candidate is outside the soak group.
    const diff = b.bait && tower.players.length === tower.need && !tower.players.includes(b.bait.id);
    const name = b.bait ? (b.bait.direct ? '' : '≈') + idTag(b.bait.id) + (diff ? chip(' ↔', 'review-alt') : '') : unknown;
    const out = b.deviation != null && b.deviation < 90;
    const aim = b.deviation == null ? unknown : chip((out ? '↗ ' + label('outward') : '↘ ' + label('inward')) + ' ' + b.deviation + '°', out ? 'muted' : 'error');
    const hit = b.hits.length ? chip('× ' + label('hit'), 'error') + ' ' + list(b.hits)
      : out && !diff ? chip('✓ ' + label('noHit'), 'ok') : chip(label('noHit'));
    return name + ' ' + aim + '<br>' + hit;
  };
  const affected = (w) => w.blast ? seek(w.blast, chip(label('missed') + ' ' + time(w.blast), 'error')) : '';
  const header = (body) => `<div class="audit-head">${body}</div>`;
  const help = (key) => `<div class="small muted">${label(key)}</div>`;
  const wheel = (p) => {
    if (!p) return unknown;
    const side = (name, ok) => chip(label(name) + (ok ? ' ✓' : ' ×'), ok ? 'ok' : 'error');
    return side('in', p.inside) + '<br>' + side('out', p.outside);
  };
  const dropCell = (tower) => {
    const p = tower.placement;
    if (!p) return esc(place(tower.at)) + ' · ' + unknown;
    const route = p.actual === p.expected ? p.expected : dropAt(p) + ' → ' + p.expected;
    return chip((p.failed ? '× ' : '✓ ') + esc(route), p.failed ? 'error' : 'ok') + '<br>' + esc(dropDistance(p.gap));
  };
  const towers = (w, isMeteor = false) => {
    if (!w?.towers?.length) return '';
    const slots = [...w.towers].sort((a, b) => ((wallHour(a.at) || 24) % 12 + (wallHour(a.at) ? 0 : 13))
      - ((wallHour(b.at) || 24) % 12 + (wallHour(b.at) ? 0 : 13)) || a.at[0] - b.at[0] || a.at[1] - b.at[1]);
    const dive = review.type === 'dive';
    const hasWheel = dive && w.number !== 2;
    if (dive) slots.sort((a, b) => ['W','E','S'].indexOf(a.placement?.side) - ['W','E','S'].indexOf(b.placement?.side));
    return table([...(dive ? [label('placed'), label('dropRoute')] : [label('position')]), ...(hasWheel ? [label('wheel')] : []),
      label('assignment'), label('actual'), ...(isMeteor ? [] : [label('beam')])],
      slots.map((tower) => tr([
        ...(dive ? [tower.dropper ? (tower.estimated ? '≈' : '') + idTag(tower.dropper) : unknown, dropCell(tower)]
          : [`<b>${esc(place(tower.at))}</b>` + (review.type === 'four' ? ' ×' + tower.need : '')]),
        ...(hasWheel ? [wheel(tower.placement)] : []),
        expected(tower), actual(tower), ...(isMeteor ? [] : [beamCell(tower)])],
      selected != null && (tower.dropper === selected || tower.planned?.id === selected || tower.players.includes(selected)
        || tower.expected?.includes(selected) || tower.beam?.bait?.id === selected))).join(''));
  };
  let body = '';
  if (review.type === 'strength') {
    const { wave, jump } = review;
    body = header((jump ? seek(jump, label('jump')) : '') + seek(wave.step, label('soaks') + ' ' + wave.correctCount + '/6') + affected(wave))
      + towers(wave, true) + help('flex') + help('soakHint');
  } else if (review.type === 'meteors') {
    const { wave, second, best, actual: picked, picks, north, south, drops, impacts } = review;
    const pair = (p) => p ? `${p.n}h / ${p.s}h · ${p.gap}°` : '?';
    const alt = picked && best && best.gap > picked.gap;
    const secondNow = second && current.ts >= second.step.ts - 450;
    const w = secondNow ? second : wave;
    body += header(seek(wave.step, label('firstTower') + ' ' + wave.correctCount + '/8') +
      (second ? seek(second.step, label('nextTower') + ' ' + second.correctCount + '/8') : '') + affected(w));
    if (!wave.towers.some((t) => t.expected)) body += help('partialPrey');
    body += header(statusBadge(562, status(562)) + picks.map((p) => idTag(p.id) + ' ' + (p.hour ? p.hour + 'h' : '?')).join(dim)
      + `<span class="muted">N [${north.join(' · ')}] / S [${south.join(' · ')}]</span>`);
    body += header(`<span>${label('take')} <b>${pair(picked)}</b></span><span class="${alt ? 'review-alt' : 'muted'}">${label('max')} <b>${pair(best)}</b></span>`);
    if (impacts.length) body += header(impacts.map(({ a, b, step, gap }) => {
      const owner = (d) => d.player ? esc(job(d.player)) + ' ' : '';
      return seek(step, chip(label('flare') + ' ' + owner(a) + a.n + '–' +
        (a.player !== b.player ? owner(b) : '') + b.n + ' · ' + yalm(gap), 'error'));
    }).join(''));
    if (drops.length) {
      body += table([label('drops'), ...picks.map((p, i) =>
        `<span class="comet-path" style="background:${pathColor(i)}"></span>` + idTag(p.id))],
        [...new Set(drops.map((d) => d.step))].map((step) => {
          const pair = drops.filter((d) => d.step === step);
          return tr([seek(step, '№' + pair[0].n + ' · ' + time(step)), ...picks.map(({ id }) => {
            const drop = pair.find((d) => d.player === id);
            if (!drop) return unknown;
            if (!drop.previous) return esc(place(drop.at));
            const delta = dist(drop.at, drop.previous.at);
            return chip(yalm(delta), delta < COMET_SPACING ? 'error' : '');
          })], isNow(step));
        }).join(''));
      body += help('spacing');
    }
    body += towers(w, true) + help('soakHint') + help('check');
  } else {
    const waves = review.type === 'four' ? [review.wave] : review.waves;
    const w = waves.find((x) => [x.step, x.blast, x.jump, x.line].some(isNow))
      || waves.findLast((x) => x.jump && x.jump.ts <= current.ts + 450) || waves[0];
    for (const x of waves) {
      if (!x.jump && !x.step && !x.divers?.length) continue;
      const number = x.number ? statusBadge(3003 + x.number, status(3003 + x.number)) : '';
      const divers = (x.divers || []).map((p) => {
        const angle = p.angle ?? p.recorded;
        const arrow = p.arrow ? statusBadge(p.arrow, status(p.arrow)) : '';
        const mark = p.facingOk == null ? '≈' : p.facingOk ? '✓ ' : '× ';
        const value = angle == null ? '' : chip(mark + angle + '°', p.facingOk == null ? 'muted' : p.facingOk ? 'ok' : 'error');
        const from = p.arrow !== 2755 && p.from ? sector(p.from) + '→' : '';
        const route = p.placement ? esc(from + dropAt(p.placement)) : p.to ? esc(from + place(p.to)) : '';
        const move = p.misplaced ? `<span class="error" title="${esc(dropText(p.placement))}">${route} ×</span>` : chip(route, p.off ? 'review-alt' : 'muted');
        return `<span class="review-diver">${arrow}${idTag(p.id)} ${move} ${value}</span>`;
      }).join('');
      const placements = x.towers?.filter((t) => t.placement) || [];
      const correct = placements.filter((t) => !t.placement.failed).length;
      const placementCount = !placements.length ? label('jump') : chip(label('dropCount') + ' ' +
        correct + '/' + x.total, correct < placements.length ? 'error' : correct === x.total ? 'ok' : 'muted');
      body += `<div class="review-wave${x === w ? ' current' : ''}">${header(number + divers + (x.jump ? seek(x.jump, placementCount) : '')
        + (x.step ? seek(x.step, label(x.number ? 'soakCount' : 'soaks') + ' ' + x.correctCount + '/' + x.total) : '')
        + (x.line ? seek(x.line, label('beam') + (x.line.hit.length ? ' ×' + x.line.hit.length : '')) : '') + affected(x))}</div>`;
    }
    if (review.type === 'dive') body += help('aim');
    for (const tower of w.towers || []) if (tower.placement?.failed) {
      body += `<div class="drop-alert">${tower.dropper ? idTag(tower.dropper) : unknown} ${esc(dropText(tower.placement))}</div>`;
    }
    if (w.number && w.towers?.length) body += help(w.number === 2 ? 'northHint' : 'wheelHint') + help('dropHint');
    body += towers(w) + help('soakHint') + help('baitHint');
  }
  return `<section class="review" data-review="${review.type}">${body}</section>`;
}

// Draw a drop once, and keep it through Faith Unmoving and Conviction II.
// The spacing test is centre-to-centre. The rings are not damage areas.
export function cometMap(review, moment, rings) {
  if (review?.type !== 'meteors') return '';
  const end = Math.max(...moment.parts.filter((s) => s.aid !== 'death').map((s) => s.ts));
  const seen = review.drops.filter((d) => d.step.ts <= end);
  if (!seen.length) return '';
  const active = review.impacts.filter((hit) => hit.step.ts <= end);
  const pair = (a, b) => active.some((hit) => (hit.a === a && hit.b === b) || (hit.a === b && hit.b === a));
  const line = (a, b, danger) => {
    const [x, y] = a.at, [u, v] = b.at;
    const gap = dist(a.at, b.at);
    const color = danger ? '#ff6363' : '#cdd9e7';
    const r = Math.hypot(x + u - 200, y + v - 200) || 1;
    const tx = (x + u) / 2 - 1.6 * (x + u - 200) / r;
    const ty = (y + v) / 2 - 1.6 * (y + v - 200) / r;
    return `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${color}" stroke-width="${danger ? .44 : .15}"/><text x="${tx}" y="${ty}" fill="${color}">${gap.toFixed(2)}</text>`;
  };
  let zones = '', links = '', dots = '';
  for (const [i, d] of seen.entries()) {
    const [x, y] = d.at;
    const bad = active.some((hit) => hit.a === d || hit.b === d);
    const color = bad ? '#ff6363' : d.player ? pathColor(review.picks.findIndex((p) => p.id === d.player)) : '#dddfed';
    if (rings) zones += `<circle cx="${x}" cy="${y}" r="${COMET_SPACING}" fill="${color}" fill-opacity=".06" stroke="${color}" stroke-width=".12" stroke-dasharray=".46 .26" stroke-opacity=".85"/>`;
    if (d.previous && !pair(d.previous, d)) links += line(d.previous, d, dist(d.previous.at, d.at) < COMET_SPACING);
    // At the end of the run the other player's first comet may be closer
    // than the previous one. Show the distance before the delayed impact.
    for (const other of seen.slice(0, i)) {
      if (other === d.previous || !other.player || !d.player || pair(other, d)) continue;
      if (dist(other.at, d.at) < COMET_SPACING) links += line(other, d, true);
    }
    dots += `<circle data-drop="${d.n}" cx="${x}" cy="${y}" r="1.08" fill="#141619" stroke="${color}" stroke-width="${moment.parts.includes(d.step) ? .45 : .21}"/><text x="${x}" y="${y}" fill="${color}">${d.n}</text>`;
  }
  for (const hit of active) links += line(hit.a, hit.b, true);
  return `<g class="comet-map"><g clip-path="url(#p4clip)">${zones}</g>${links}${dots}</g>`;
}

export function towerMap(review, moment) {
  if (!review) return '';
  const isNow = (s) => moment.parts.includes(s);
  let out = '';
  for (const w of review.waves || [review.wave, review.second].filter(Boolean)) {
    if (isNow(w.jump)) for (const p of w.divers) {
      if (!p.from || !p.to || p.arrow === 2755) continue;
      const [x, y] = p.from, [u, v] = p.to;
      out += `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="#f3cf72" stroke-dasharray=".7 .35" stroke-width=".2"/><circle cx="${u}" cy="${v}" r="1.65" fill="none" stroke="#f3cf72" stroke-width=".26"/>`;
    }
    if (isNow(w.line) && moment.showLock) for (const b of w.line.beams) {
      if (!b.bait?.at) continue;
      out += `<circle cx="${b.bait.at[0]}" cy="${b.bait.at[1]}" r="1.8" fill="none" stroke="#f3cf72" stroke-width=".24" stroke-dasharray=".6 .3"/>`;
    }
    if (!isNow(w.step) && !isNow(w.blast)) continue;
    for (const t of w.towers || []) {
      const [x, y] = t.at;
      const match = t.group ? t.group.includes(t.players[0]) :
        t.expected?.length === t.players.length && t.players.every((id) => t.expected.includes(id));
      const tone = t.placement?.failed || t.empty || (t.players.length && t.players.length !== t.need) ? '#ff6a66'
        : !t.players.length || !(t.expected || t.group) ? '#b7cde3' : match ? '#68dfac' : '#f3cf72';
      out += `<circle cx="${x}" cy="${y}" r="${['meteors', 'strength'].includes(review.type) ? 3 : 5}" stroke="${tone}" fill="none" stroke-width=".28"/>`;
    }
  }
  return out;
}

// Separate from the jump AoEs: an arrow can move the tower to the other side.
export function placementMap(wave) {
  const wheel = wave.number !== 2;
  const markers = [], zones = [];
  for (const { placement: p } of wave.towers) {
    if (!p) continue;
    const [x, y] = p.at, [u, v] = p.ideal;
    const c = p.failed ? '#ff7066' : '#6fe0b0';
    zones.push(`<circle data-drop-slot="${p.expected}" cx="${x}" cy="${y}" r="${TOWER_RADIUS}" fill="${c}" fill-opacity="${p.failed ? .19 : .06}" stroke="${c}" stroke-width="${p.failed ? .32 : .2}"/>`);
    if (p.gap > .4) markers.push(`<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${c}" stroke-width=".28" stroke-dasharray=".46 .21"/>`);
    markers.push(`<circle cx="${x}" cy="${y}" r=".42" fill="${c}"/>`);
    markers.push(`<path d="M${u-.9} ${v}h1.8 M${u} ${v-.9}v1.8" fill="none" stroke="#ffe592" stroke-width=".32"/>`);
    const k = (wheel ? 15.1 : 16) / Math.hypot(u - 100, v - 100);
    const tx = 100 + (u - 100) * k, ty = 100 + (v - 100) * k;
    markers.push(`<text x="${tx}" y="${ty - .6}" fill="#ffe592">${p.expected}</text><text x="${tx}" y="${ty + 1.15}" fill="${c}">${esc(dropDistance(p.gap))}</text>`);
  }
  const ring = wheel ? `<circle data-wheel="true" cx="100" cy="100" r="${WHEEL_RADIUS}" fill="none" stroke="#f8f6e8" stroke-width=".18" stroke-dasharray=".6 .32"/>` : '';
  return `<g class="drop-map">${zones.join('')}${ring}${markers.join('')}</g>`;
}
