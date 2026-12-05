// What every phase analysis (p1.js .. p4.js) reads a pull with. Pure functions (no DOM), tested under Node.
//
// A position is known at a hit, at a heal or at a player's own cast; between two of them it is interpolated and marked
// `est`. Facing comes with the same events (radians, atan2(y south, x east)).
//
// The point of a view is to say who faulted: read docs/tech/site.md, « Règles pour écrire une analyse », before adding
// or changing one.
//
// A phase module exports TEXTS ({ en: {}, fr: {}, de: {}, ja: {} }, keys prefixed by the module: 'p2.…') and analyses(ctx) -> views:
//   view    { phase, key, title, anchor (s), chips, cols, players: [{ id, tags: [], checks: [ok | null] }], steps }
//   title   text key of the mechanic
//   chips   draws of the pull: [{ label, vars?, values: [text keys] }]
//   cols    check columns of the table: [{ label, vars?, title? (text key) }]
//   tags    { key (text key) | sid (status id), tone }
//   step    { key (text key), vars?, ts, t (s), rows: [{ id, at, est, facing, trail, notes: [{ key, vars, bad }], bad,
//             died }], areas, lines, npcs }
//   areas   { shape: 'circle', at, r, tone } | { shape: 'donut', at, r (safe radius), tone }
//           | { shape: 'cross', at, angle, w (half width), tone } | { shape: 'rect', at (start), angle, w, len, tone }
//           | { shape: 'cone', at, angle, half (rad), r, tone }
//   lines   { from, to, tone, dashed?, label? }
//   npcs    { at, facing?, label? (text), tone }   enemies, clones, objects
import { playersOf } from './analysis.js';

export const STATUS = 1000000;
/** The short name of a job (FF Logs subType), for naming a player inside a note. */
export const JOBS = { Paladin: 'PLD', Warrior: 'WAR', DarkKnight: 'DRK', Gunbreaker: 'GNB', WhiteMage: 'WHM', Scholar: 'SCH', Astrologian: 'AST', Sage: 'SGE', Monk: 'MNK', Dragoon: 'DRG', Ninja: 'NIN', Samurai: 'SAM', Reaper: 'RPR', Viper: 'VPR', Bard: 'BRD', Machinist: 'MCH', Dancer: 'DNC', BlackMage: 'BLM', Summoner: 'SMN', RedMage: 'RDM', Pictomancer: 'PCT', BlueMage: 'BLU' };
/** x, y (yalms) of the resources of an event, or null. */
export const at = (r) => (r && typeof r.x === 'number' ? [r.x / 100, r.y / 100] : null);
export const facingOf = (r) => (r && typeof r.facing === 'number' ? r.facing / 100 : null);
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function context(pull) {
  const t0 = pull.fight.startTime;
  const players = playersOf(pull).map((p) => p.id);
  const mine = new Set(players);
  const ev = pull.events;
  /** Resolved casts of everybody who is not a player. */
  const bossCasts = (ev.casts || []).filter((e) => e.type === 'cast');
  /** Hits of the enemies on the players (damage over time left out). */
  const taken = (ev.damage || []).filter((e) => mine.has(e.targetID) && !mine.has(e.sourceID) && !e.tick);
  const deaths = (ev.deaths || []).filter((e) => mine.has(e.targetID));
  const debuffs = ev.debuffs || [];

  const tracks = new Map(players.map((id) => [id, []]));
  const seen = (id, ts, r) => { const p = at(r); if (p && mine.has(id)) tracks.get(id).push({ ts, at: p, facing: facingOf(r) }); };
  for (const e of taken) seen(e.targetID, e.timestamp, e.targetResources);
  for (const e of ev.own || []) seen(e.sourceID, e.timestamp, e.sourceResources);
  // heals (every regen tick) carry where their target stands: the densest track of the log
  for (const e of ev.heals || []) seen(e.targetID, e.timestamp, e.targetResources);
  for (const list of tracks.values()) list.sort((a, b) => a.ts - b.ts);

  /** { at, facing, est } of a player at a time, or null. */
  const where = (id, ts) => {
    const list = tracks.get(id);
    if (!list) return null;
    let lo = 0, hi = list.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (list[m].ts <= ts) lo = m + 1; else hi = m; }
    const a = list[lo - 1], b = list[lo];
    const byGap = (x, y) => Math.abs(x.ts - ts) - Math.abs(y.ts - ts);
    const close = [a, b].filter((e) => e && Math.abs(e.ts - ts) <= 600).sort(byGap)[0];
    if (close) return { at: close.at, facing: close.facing, est: false };
    if (a && b && ts - a.ts <= 8000 && b.ts - ts <= 8000) {
      const k = (ts - a.ts) / (b.ts - a.ts);
      return { at: [a.at[0] + (b.at[0] - a.at[0]) * k, a.at[1] + (b.at[1] - a.at[1]) * k], facing: (k < 0.5 ? a : b).facing, est: true };
    }
    const n = [a, b].filter((e) => e && Math.abs(e.ts - ts) <= 5000).sort(byGap)[0];
    return n ? { at: n.at, facing: n.facing, est: true } : null;
  };
  const trail = (id, from, to) => {
    const pts = (tracks.get(id) || []).filter((e) => e.ts > from && e.ts < to).map((e) => e.at);
    return [where(id, from)?.at, ...pts, where(id, to)?.at].filter(Boolean);
  };

  /** Time of the first resolved enemy cast of this action (from `after`), or null. */
  const anchor = (aid, after = -Infinity) => bossCasts.find((e) => e.abilityGameID === aid && e.timestamp >= after)?.timestamp ?? null;
  const between = (list, from, to) => list.filter((e) => e.timestamp >= from && e.timestamp <= to);
  /** Enemy casts and hits of these actions in a window, grouped: a new group after `gap` ms of silence. */
  const groups = (aids, from, to, gap = 1500) => {
    const all = [...between(bossCasts, from, to), ...between(taken, from, to)].filter((e) => aids.includes(e.abilityGameID)).sort((a, b) => a.timestamp - b.timestamp);
    const out = [];
    for (const e of all) {
      const g = out[out.length - 1];
      if (g && e.timestamp - g.last <= gap) { g.events.push(e); g.last = e.timestamp; } else out.push({ ts: e.timestamp, last: e.timestamp, events: [e] });
    }
    return out;
  };
  /** Players hit by this action in a group. */
  const targetsOf = (g, aid) => [...new Set(g.events.filter((e) => e.abilityGameID === aid && e.type !== 'cast' && mine.has(e.targetID)).map((e) => e.targetID))];
  const hitsOn = (g, id) => g.events.filter((e) => e.targetID === id && e.type !== 'cast').map((e) => e.abilityGameID);
  /** The enemies casting in a group: [{ at, facing, aid, key }], one per instance. */
  const casters = (g) => {
    const out = new Map();
    for (const e of g.events) {
      const p = at(e.sourceResources);
      const key = `${e.sourceID}:${e.sourceInstance}`;
      if (e.type === 'cast' && p && !out.has(key)) out.set(key, { at: p, facing: facingOf(e.sourceResources), aid: e.abilityGameID, key, ts: e.timestamp });
    }
    return [...out.values()];
  };
  /** First application of a status (game id) on a player in a window, or undefined. */
  const status = (id, sid, from, to) => debuffs.find((e) => e.targetID === id && e.type === 'applydebuff' && e.abilityGameID === STATUS + sid && e.timestamp >= from && e.timestamp <= to);
  /** Does the player hold the status at that time? */
  const holds = (id, sid, ts) => {
    let on = false;
    for (const e of debuffs) {
      if (e.timestamp > ts) break;
      if (e.targetID !== id || e.abilityGameID !== STATUS + sid) continue;
      if (e.type === 'applydebuff' || e.type === 'refreshdebuff') on = true;
      else if (e.type === 'removedebuff') on = false;
    }
    return on;
  };
  const centre = (ids, ts) => {
    const p = ids.map((id) => where(id, ts)?.at).filter(Boolean);
    return p.length ? [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length] : null;
  };

  const view = (phase, key, title, anchorTs) => ({ phase, key, title, anchor: (anchorTs - t0) / 1000, chips: [], cols: [], players: players.map((id) => ({ id, tags: [], checks: [] })), steps: [] });
  /** A moment: every player's place at `ts`; extra.from adds the movement since that time (drawn when extra.moves),
   *  extra.until makes the moment cover a span (deaths up to then belong to it). */
  const step = (key, ts, extra = {}) => {
    const rows = players.map((id) => {
      const w = where(id, ts);
      const died = deaths.some((d) => d.targetID === id && d.timestamp >= ts - 800 && d.timestamp <= (extra.until ?? ts) + 3500);
      return { id, at: w?.at || null, facing: w?.facing ?? null, est: w?.est ?? false, trail: extra.from ? trail(id, extra.from, ts) : null, notes: [], bad: died, died };
    });
    return { key, ts, t: (ts - t0) / 1000, rows, areas: [], lines: [], npcs: [], ...extra };
  };
  const row = (s, id) => s.rows.find((r) => r.id === id);
  const note = (s, id, key, bad = false, vars) => { const r = row(s, id); if (r) { r.notes.push({ key, bad, vars }); if (bad) r.bad = true; } };
  const player = (v, id) => v.players.find((p) => p.id === id);
  const tag = (v, id, what, tone) => player(v, id)?.tags.push({ ...what, tone });
  const jobOf = (id) => JOBS[pull.actors.find((a) => a.id === id)?.subType] || '?';

  return { jobOf, pull, t0, players, mine, ev, bossCasts, taken, deaths, debuffs, where, trail, anchor, between, groups, targetsOf, hitsOn, casters, status, holds, centre, view, step, row, note, player, tag };
}

export const TEXTS = {
  en: {
    'pv.c.enum': 'Enumeration', 'pv.c.enumGroups': 'Enumerations', 'pv.v.enumOk': 'two groups of 3', 'pv.v.enumKo': 'groups to check',
    'pv.n.enum': 'in a group of {n}', 'pv.n.enumOut': 'outside both groups', 'pv.n.enumDead': 'died: group of {n} instead of 3',
  },
  fr: {
    'pv.c.enum': 'Énum.', 'pv.c.enumGroups': 'Énumérations', 'pv.v.enumOk': 'deux groupes de 3', 'pv.v.enumKo': 'groupes à vérifier',
    'pv.n.enum': 'dans un groupe de {n}', 'pv.n.enumOut': 'hors des deux groupes', 'pv.n.enumDead': 'mort : groupe de {n} au lieu de 3',
  },
  de: {
    'pv.c.enum': 'Enumeration', 'pv.c.enumGroups': 'Enumerations', 'pv.v.enumOk': 'zwei Gruppen zu 3', 'pv.v.enumKo': 'Gruppen zu prüfen',
    'pv.n.enum': 'in einer Gruppe von {n}', 'pv.n.enumOut': 'außerhalb beider Gruppen', 'pv.n.enumDead': 'gestorben: Gruppe von {n} statt 3',
  },
  ja: {
    'pv.c.enum': 'カウント', 'pv.c.enumGroups': 'カウント', 'pv.v.enumOk': '3人ずつの2グループ', 'pv.v.enumKo': '確認が必要なグループ',
    'pv.n.enum': '{n} 人のグループの中', 'pv.n.enumOut': '両方のグループの外', 'pv.n.enumDead': '死亡: 3 人の代わりに {n} 人のグループ',
  },
};

/**
 * The two Enumerations of a moment. The log has neither their hits nor their head markers: the two circles are the
 * pair, centred on two players, that comes closest to two separate groups of `need`. Only a death makes it a mistake.
 */
export function enumeration(ctx, v, s, r, need = 3) {
  const list = s.rows.filter((x) => x.at);
  const around = (c) => list.filter((x) => dist(x.at, c.at) <= r + 0.5);
  let best = null;
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = around(list[i]), b = around(list[j]);
      const both = a.filter((x) => b.includes(x)).length;
      const spread = a.reduce((n, x) => n + dist(x.at, list[i].at), 0) + b.reduce((n, x) => n + dist(x.at, list[j].at), 0);
      const score = (Math.abs(a.length - need) + Math.abs(b.length - need) + both * 3) * 1000 + spread;
      if (!best || score < best.score) best = { score, groups: [[list[i], a], [list[j], b]] };
    }
  }
  if (!best) return;
  const ok = best.score < 1000;
  const col = v.cols.push({ label: 'pv.c.enum' }) - 1;
  for (const p of v.players) p.checks[col] = null;
  const grouped = new Set();
  for (const [holder, members] of best.groups) {
    s.areas.push({ shape: 'circle', at: holder.at, r, tone: 'stack' });
    for (const x of members) {
      grouped.add(x.id);
      const dead = x.died && members.length !== need;
      ctx.note(s, x.id, dead ? 'pv.n.enumDead' : 'pv.n.enum', dead, { n: members.length });
      ctx.player(v, x.id).checks[col] = members.length === need;
    }
  }
  for (const x of list) if (!grouped.has(x.id)) ctx.note(s, x.id, 'pv.n.enumOut', false);
  v.chips.push({ label: 'pv.c.enumGroups', values: [ok ? 'pv.v.enumOk' : 'pv.v.enumKo'] });
}

/** What the page shows as one moment: the steps of a view that happen within the same second, [{ ..., parts: [steps] }].
 *  The view keeps its steps apart (the sim bots are placed step by step). A player's place is read from the part that
 *  judges them, else from the first one. */
export function sameSecond(steps) {
  const groups = [];
  for (const s of steps) {
    const g = groups[groups.length - 1];
    if (g && s.ts - g[0].ts <= 1000) g.push(s); else groups.push([s]);
  }
  const once = (list, of) => [...new Map(list.map((x) => [of(x), x])).values()];
  const concerned = (s, id) => (Array.isArray(s.opt) && s.opt.includes(id)) || !!s.watch?.includes(id);
  return groups.map((parts) => {
    const all = (field) => parts.flatMap((s) => s[field] || []);
    const rows = parts[0].rows.map((first) => {
      const mine = parts.map((s) => s.rows.find((r) => r.id === first.id));
      const from = mine[parts.findIndex((s) => concerned(s, first.id))] || first;
      return { ...from, trail: mine.find((r) => r.trail)?.trail || null, notes: once(mine.flatMap((r) => r.notes), (n) => `${n.key}${JSON.stringify(n.vars)}`), bad: mine.some((r) => r.bad), died: mine.some((r) => r.died) };
    });
    return {
      ...parts[0], parts, rows,
      areas: once(all('areas'), (a) => JSON.stringify(a)),
      npcs: once(all('npcs'), (n) => `${n.label}${n.tone}${n.at?.map((x) => x.toFixed(0))}`),
      lines: once(all('lines'), (l) => JSON.stringify(l)),
      opt: parts.some((s) => s.opt === true) || (parts.some((s) => s.opt) ? [...new Set(all('opt'))] : false),
      watch: [...new Set(all('watch'))],
      facings: parts.some((s) => s.facings), moves: parts.some((s) => s.moves), zoom: parts.find((s) => s.zoom)?.zoom,
    };
  });
}

/** The first moment where somebody faulted: { step (index), rows: [{ id, notes (bad ones), died }] }, or null. A
 *  broken rule comes before bare deaths: a death without one only counts when no rule is broken at all, or when it
 *  happens more than 5 s before the first of them. */
function firstFault(v) {
  const broken = v.steps.findIndex((s) => s.rows.some((r) => r.notes.some((n) => n.bad)));
  const dead = v.steps.findIndex((s) => s.rows.some((r) => r.died));
  const i = dead >= 0 && (broken < 0 || v.steps[broken].ts - v.steps[dead].ts > 5000) ? dead : broken;
  if (i < 0) return null;
  const faulted = v.steps[i].rows.filter((r) => (i === broken ? r.notes.some((n) => n.bad) : r.died));
  return { step: i, rows: faulted.map((r) => ({ id: r.id, notes: r.notes.filter((n) => n.bad), died: i !== broken })) };
}

/** Counts the players with a mistake in each view and finds who faulted first. */
export function finish(views) {
  for (const v of views) {
    v.mistakes = new Set(v.steps.flatMap((s) => s.rows.filter((r) => r.bad).map((r) => r.id))).size;
    v.first = firstFault(v);
  }
  return views;
}
