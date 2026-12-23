import { SLOTS, ROLES, JOBS, PHASES, settings, assignments, tag } from './party.js';
import { EVENTS, SKILLS } from './events.js';
import { tanks } from './tanks.js';
import { dps } from './dps.js';
import { whm } from './whm.js';
import { sch } from './sch.js';
import { ast } from './ast.js';
import { sge } from './sge.js';
import { T } from '../text.js';

const markers = {
  invuln: T('Invu', 'Invuln', 'Unverw.', '無敵'),
  swap: T('Swap', 'Swap', 'Wechsel', '交代'),
  aggro: T('Aggro', 'Aggro', 'Aggro', '敵視'),
  lb: T('LB3', 'LB3', 'LB3', 'LB3'),
  agree: T('À décider', 'Discuss', 'Absprechen', '相談'),
};
const phaseIndex = p => PHASES.indexOf(p);
const byTime = (a, b) => phaseIndex(a.phase) - phaseIndex(b.phase) || a.at - b.at;

// Each row is a time cue with a list of instructions. Group actions that
// happen together without losing the target of an individual ability.
export function plan(input) {
  const s = settings(input), i = SLOTS.indexOf(s.slot), job = s.party[i];
  const a = assignments(s.party), partner = s.party[i === 2 ? 3 : 2];
  const rows = [];
  function put(key, names, note = null, target = null, kind = 'skill', at = EVENTS[key]?.at) {
    const event = EVENTS[key];
    if (!event) throw new Error('Unknown DSR cue ' + key);
    const skills = names ? names.split(' ') : [];
    for (const id of skills) if (!SKILLS[id]) throw new Error('Unknown DSR skill ' + id);
    if (!skills.length && !note) throw new Error('Empty DSR cue ' + key);
    let row = rows.find(r => r.key === key && r.at === at);
    if (!row) {
      row = { ...event, at, actions: [] };
      rows.push(row);
    }
    row.actions.push({ skills, note, target, kind });
  }
  const fill = i < 2 ? tanks : i < 4 ? ({ AST: ast, WHM: whm, SCH: sch, SGE: sge })[job] : dps;
  fill({ i, job, s, a, partner, put });
  rows.sort(byTime);
  const phases = PHASES.filter(p => rows.some(r => r.phase === p));
  const phase = phases.includes(s.phase) ? s.phase : 'all';
  const visible = rows.filter(r => phase === 'all' || phase === r.phase);
  return { s: { ...s, phase }, i, job, partner, rows, visible, phases };
}

export const local = (value, l) => typeof value === 'string' ? value : value?.[l] ?? value?.en ?? '';
export const jobName = (f, l, job) => f.game_names[l]?.ClassJob?.[JOBS[job]] || job;
export const slotText = (party, i) => ROLES[i] + ' · ' + party[i];
export function clock(t) {
  if (t == null) return '—';
  const n = Math.round(Math.abs(t) * 10);
  return (t < 0 ? '−' : '') + Math.floor(n / 600) + ':' + String(Math.floor(n / 10) % 60).padStart(2, '0') + (n % 10 ? '.' + n % 10 : '');
}

export function formatted(f, l, { visible, s }) {
  const name = id => f.game_names[l]?.Action?.[id] || f.game_names.en?.Action?.[id] || '#' + id;
  return visible.map(r => ({
    ...r, time: clock(r.at),
    title: [typeof r.title === 'number' ? name(r.title) : local(r.title, l), r.n].filter(Boolean).join(' '),
    actions: r.actions.map(a => ({
      kind: a.kind, badge: local(markers[a.kind], l), skills: a.skills.map(k => name(SKILLS[k])),
      note: local(a.note, l), target: Number.isInteger(a.target) ? slotText(s.party, a.target) : local(a.target, l),
    })),
  }));
}

export function plainText(f, l, p) {
  const lines = ['DSR · LPDU · ' + slotText(p.s.party, p.i), p.s.party.join(' / ')];
  let last;
  for (const r of formatted(f, l, p)) {
    if (r.phase !== last) lines.push('', tag(r.phase));
    last = r.phase;
    const calls = r.actions.map(a => [
      a.badge && '[' + a.badge + ']', a.skills.join(' + '), a.target && '→ ' + a.target, a.note,
    ].filter(Boolean).join(' '));
    lines.push(r.time + '  ' + r.title + '  ·  ' + calls.join(' / '));
  }
  return lines.join('\n');
}
