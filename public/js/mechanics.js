// The "optimal spot" of a pull: where the bot of the strat that had the same job in the mechanic stood, for the draws
// of this pull. Pure functions (no DOM), tested under Node.
//
// fight.bots holds runs of the sim, one mechanic each (`[[bots]]` of site/analysis/<fight>.toml, written by
// site/build.py). For a view of js/phases.js, the run is picked from the draws the view read in the log; a draw the
// log does not show is the value whose bots come closest. A player is paired with the bot seat that had the same role
// in the mechanic (Limit Cut number, debuffs, who was targeted); only between seats of the same role is the closest
// one taken. A moment or a player whose role cannot be told gets no spot.
import { ROLES } from './analysis.js';

const CENTRE = [100, 100];
/** A player further than this from a spot weighs no more: one lost player must not choose the run. */
const FAR = 15;
const ORD = [3055, 3056, 3057, 3058];

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const seatKind = (seat) => (seat[0] === 't' ? 'tank' : seat[0] === 'h' ? 'healer' : 'dps');
const sidsOf = (p, among) => p.tags.map((t) => t.sid).filter((s) => among.includes(s)).sort();
const hasTag = (p, key) => p.tags.some((t) => t.key === key);
const chip = (view, label, n) => view.chips.find((c) => c.label === label && (n === undefined || c.vars?.n === n))?.values;
/** The chip of the Ordained check n of a window: its label is the kind of the check (p4.c.motion | p4.c.stillness). */
const ordainedChip = (view, n) => view.chips.find((c) => /^p4\.c\.(motion|stillness)$/.test(c.label) && c.vars?.n === n)?.values;

/** What a run did, read by action names of the pack. */
function reader(run, ids) {
  const aidsOf = (names) => names.map((n) => ids.action[n]);
  /** Times at which one of these actions was used (one entry per instant). */
  const times = (...names) => {
    const aids = aidsOf(names);
    const out = [];
    for (const [t, aid] of run.effects) if (aids.includes(aid) && !(out.length && t - out[out.length - 1] < 0.05)) out.push(t);
    return out;
  };
  const targets = (...names) => {
    const aids = aidsOf(names);
    return new Set(run.effects.filter((e) => aids.includes(e[1])).flatMap((e) => e[2]));
  };
  const statuses = (seat, among) => [...new Set(run.statuses.filter((s) => s[1] === 1 && s[2] === seat && among.includes(s[3])).map((s) => s[3]))].sort();
  const statusTime = (added, among) => run.statuses.find((s) => s[1] === (added ? 1 : 0) && among.includes(s[3]))?.[0];
  /** The moment of a step: { time, of(seat) } where of(seat) is the first of these uses that hit the seat. */
  const moment = (list) => {
    const wanted = list.filter(([t]) => t !== undefined);
    if (!wanted.length) return null;
    const first = Math.min(...wanted.map(([t]) => t));
    const of = (seat) => {
      const own = wanted.filter(([, who]) => who?.includes(seat)).map(([t]) => t);
      return own.length ? Math.min(...own) : first;
    };
    return { time: first, of };
  };
  /** The n-th use of each of these actions (n undefined: every use). */
  const uses = (names, n) => moment(names.flatMap((name) => {
    const all = times(name);
    const picked = n === undefined ? all : all.slice(n, n + 1);
    const aid = ids.action[name];
    return picked.map((t) => [t, run.effects.filter((e) => e[1] === aid && Math.abs(e[0] - t) < 0.05).flatMap((e) => e[2])]);
  }));
  const frame = (t) => run.frames.reduce((best, f) => (!best || Math.abs(f[0] - t) < Math.abs(best[0] - t) ? f : best), null);
  const spot = (t, seat) => {
    const f = frame(t)[1];
    return { at: [f[seat * 3], f[seat * 3 + 1]], facing: ((f[seat * 3 + 2] - 90) * Math.PI) / 180 };
  };
  const aid = (name) => ids.action[name];
  return { run, aid, times, targets, statuses, statusTime, moment, uses, spot };
}

function rotate(spot, k) {
  if (!k) return spot;
  const a = (k * Math.PI) / 4;
  const dx = spot.at[0] - CENTRE[0], dz = spot.at[1] - CENTRE[1];
  return { at: [CENTRE[0] + dx * Math.cos(a) - dz * Math.sin(a), CENTRE[1] + dx * Math.sin(a) + dz * Math.cos(a)], facing: spot.facing + a };
}

/** Cheapest pairing of players with seats: as many pairs as possible, then the lowest total cost. */
function pair(players, seats, cost) {
  const table = players.map((p) => seats.map((s) => cost(p, s)));
  let best = null, bestCost = Infinity;
  const used = seats.map(() => false);
  const cur = [];
  let skips = Math.max(0, players.length - seats.length);
  const walk = (i, total) => {
    if (total >= bestCost) return;
    if (i === players.length) { best = cur.slice(); bestCost = total; return; }
    for (let k = 0; k < seats.length; k++) {
      if (used[k]) continue;
      used[k] = true; cur.push(seats[k]);
      walk(i + 1, total + table[i][k]);
      used[k] = false; cur.pop();
    }
    if (skips) { skips--; cur.push(null); walk(i + 1, total); cur.pop(); skips++; }
  };
  walk(0, 0);
  return { seats: best || [], cost: best ? bestCost : 0 };
}

/** Players numbered by Limit Cut (tag of the view); a single untagged one gets the single missing number. */
function numbered(view, key) {
  const out = new Map();
  for (const p of view.players) {
    const n = p.tags.find((t) => t.key === key)?.vars?.n;
    if (n) out.set(p.id, n);
  }
  const rest = view.players.filter((p) => !out.has(p.id));
  const missing = [1, 2, 3, 4, 5, 6, 7, 8].filter((n) => ![...out.values()].includes(n));
  if (rest.length === 1 && missing.length === 1) out.set(rest[0].id, missing[0]);
  return out;
}
const seatNumbers = (r, odd, even) => {
  const out = new Map();
  for (const [name, first] of [[odd, 1], [even, 2]]) {
    r.times(name).forEach((t, i) => {
      const hit = r.run.effects.find((e) => e[1] === r.aid(name) && Math.abs(e[0] - t) < 0.05);
      if (hit?.[2].length) out.set(hit[2][0], first + 2 * i);
    });
  }
  return out;
};

// One plan per view: `draws` = the choices read in the log, and for every step of the view a part:
//   { group, player(p, role) -> role key | null, seat(reader, seat index) -> role key, at(reader) -> moment | null }
// Steps of one group share one pairing of players and seats.
function plans(view, ids, jobs) {
  const all = () => 'all';
  const byNumber = (key, odd, even) => {
    const mine = numbered(view, key);
    return { player: (p) => (mine.has(p.id) ? `n${mine.get(p.id)}` : null), seat: (r, i) => `n${seatNumbers(r, odd, even).get(i)}` };
  };
  const pick = (values, table) => (values ? table[values[0]] : undefined);
  const part = (group, roles, at, extra) => ({ group, ...roles, at, ...extra });
  const ordinal = (s, same) => view.steps.filter(same).indexOf(s);

  switch (view.key) {
    case 'limit_cut': {
      const roles = byNumber('p2.t.number', 'AID_ALPHA_SWORD', 'AID_BLASSTY');
      return {
        turns: 8,
        part: (s) => {
          const n = s.vars?.n;
          return n ? part('all', roles, (r) => r.uses([n % 2 ? 'AID_ALPHA_SWORD' : 'AID_BLASSTY'], Math.ceil(n / 2) - 1), { boss: 'cc' }) : null;
        },
      };
    }
    case 'stasis': {
      const kinds = [1121, 1123, 1124];
      const roles = {
        player: (p, role) => {
          const k = sidsOf(p, kinds);
          return k.length || hasTag(p, 'p3.t.nothing') ? `${seatKind(role) === 'dps' ? 'd' : 's'}:${k}` : null;
        },
        seat: (r, i) => `${i < 4 ? 's' : 'd'}:${r.statuses(i, kinds)}`,
      };
      return {
        draws: { p3_stasis_cc: pick(chip(view, 'p3.c.cc'), { 'p3.v.e': 0, 'p3.v.w': 1 }) },
        part: (s) => (s.key === 'p3.s.stasis' ? part('all', roles, (r) => r.uses(['AID_SURETY'], 0)) : null),
      };
    }
    case 'inception': {
      const debuffs = [1121, 1122, 1124];
      const known = view.players.some((p) => sidsOf(p, debuffs).length);
      const carry = {
        player: (p) => (hasTag(p, 'p3.t.crystal') ? 'crystal' : hasTag(p, 'p3.t.orb') ? 'orb' : null),
        seat: (r, i) => (r.targets('AID_JUDGMENT_CRYSTAL_AOE').has(i) ? 'crystal' : 'orb'),
      };
      const flared = offTank(view, jobs, 'p3.s.flare', (x) => x.key.startsWith('p3.n.flare') && x.vars?.n === 1);
      const jumped = offTank(view, jobs, 'p3.s.swords', (x) => x.key === 'p3.n.jump');
      const tanks = { player: (p, role) => (seatKind(role) === 'tank' ? flared(p.id, role) : 'party'), seat: (r, i) => (i < 2 ? ROLES[i] : 'party') };
      const split = {
        player: (p, role) => (known ? `${seatKind(role)}:${sidsOf(p, debuffs)}` : null),
        seat: (r, i) => `${seatKind(ROLES[i])}:${r.statuses(i, debuffs)}`,
      };
      const after = (role, ro) => (seatKind(role) !== 'dps' ? role : ro ? 'tether' : 'dps');
      const baits = {
        player: (p, role) => (known ? after(seatKind(role) === 'tank' ? jumped(p.id, role) : role, sidsOf(p, [1124]).length) : null),
        seat: (r, i) => after(ROLES[i], r.statuses(i, [1124]).length),
      };
      return {
        draws: {
          p3_inc_alex: pick(chip(view, 'p3.c.alex'), { 'p3.v.n': 0, 'p3.v.s': 1 }),
          p3_inc_bj: pick(chip(view, 'p3.c.bj'), { 'p3.v.w': 0, 'p3.v.e': 1 }),
        },
        part: (s) => ({
          'p3.s.crystals': part('carry', carry, (r) => r.uses(['AID_JUDGMENT_CRYSTAL_AOE'], 0)),
          'p3.s.orbs': part('carry', carry, (r) => r.uses(['AID_AETHEROPLASM'])),
          'p3.s.flare': part('flare', tanks, (r) => r.uses(['AID_FLARETHROWER_P3'])),
          'p3.s.resolve': part('resolve', split, (r) => r.uses(['AID_SURETY', 'AID_SOLIDARITY', 'AID_SEVERITY'], 0)),
          'p3.s.swords': part('swords', baits, (r) => r.uses(['AID_ALPHA_P3', 'AID_SUPER_JUMP_AOE'])),
        })[s.key] || null,
      };
    }
    case 'wormhole': {
      const roles = byNumber('p3.t.lc', 'AID_ALPHA_SWORD', 'AID_BLASSTY_P3');
      const when = {
        'p3.s.chakrams': () => [['AID_EYE_CHAKRAM'], 0],
        'p3.s.jump': () => [['AID_SUPER_JUMP_AOE'], 0],
        'p3.s.jumpAlpha': () => [['AID_ALPHA_SWORD', 'AID_SUPER_JUMP_AOE'], 0],
        'p3.s.lcAlpha': (s) => [['AID_ALPHA_SWORD'], (s.vars.n - 1) / 2],
        'p3.s.blassty': (s) => [['AID_BLASSTY_P3'], s.vars.n / 2 - 1],
        'p3.s.apoc': () => [['AID_APOC_RAY_AOE'], 0],
        'p3.s.repentance': (s) => [[`AID_REPENTANCE_${s.vars.n}`], 0],
        'p3.s.sacrament': () => [['AID_SACRAMENT_WORMHOLE'], 0],
      };
      return {
        draws: {
          p3_wh_bj: pick(chip(view, 'p3.c.bj'), { 'p3.v.nw': 0, 'p3.v.ne': 1 }),
          p3_wh_layout: pick(chip(view, 'p3.c.holes'), { 'p3.v.nwse': 0, 'p3.v.swne': 1 }),
        },
        part: (s) => (when[s.key] ? part('all', roles, (r) => r.uses(...when[s.key](s))) : null),
      };
    }
    case 'final_word': {
      const sids = [2152, 2153, 2154, 2155];
      const roles = { player: (p) => sidsOf(p, sids)[0] ?? null, seat: (r, i) => r.statuses(i, sids)[0] };
      // the Optical Sight that ends this view is not placed: its stacks depend on two marked players, no run has them
      return {
        draws: { p4_fw_ordained: pick(ordainedChip(view, 1),{ 'p4.v.stillness': 0, 'p4.v.motion': 1 }) },
        part: (s) => (s.key === 'p4.s.motion' ? part('all', roles, (r) => r.uses(['AID_MOTION_OK'], 0))
          : s.key === 'p4.s.stillness' ? part('all', roles, (r) => r.uses(['AID_STILL_OK'], 0)) : null),
      };
    }
    case 'fate_alpha': {
      const roles = {
        player: (p) => (hasTag(p, 'p4.t.def') ? 'def' : hasTag(p, 'p4.t.aa') ? 'aa' : hasTag(p, 'p4.t.stack') ? 'stack' : null),
        seat: (r, i) => (r.targets('AID_OBLOQUY').has(i) ? 'def' : r.targets('AID_SEVERITY').has(i) ? 'aa' : 'stack'),
      };
      const ordained = (s) => s.key === 'p4.s.motion' || s.key === 'p4.s.stillness';
      const value = { 'p4.v.motion': 0, 'p4.v.stillness': 1 };
      return {
        draws: { p4_alpha_ord1: pick(ordainedChip(view, 1), value), p4_alpha_ord2: pick(ordainedChip(view, 2), value) },
        part: (s) => {
          if (ordained(s)) return part('all', roles, (r) => r.moment([[r.times('AID_MOTION_OK', 'AID_STILL_OK')[ordinal(s, ordained)]]]));
          if (s.key === 'p4.s.plaints') return part('all', roles, (r) => r.uses(['AID_OBLOQUY', 'AID_SOLIDARITY', 'AID_SEVERITY'], 0));
          if (s.key === 'p4.s.sacraments') return part('all', roles, (r) => r.uses(['AID_FCA_RES_SACRAMENT'], 0));
          return null;
        },
      };
    }
    case 'fate_beta': {
      const sids = [...ORD, 1123, 1124];
      const roles = {
        player: (p) => { const k = sidsOf(p, sids); return k.some((x) => ORD.includes(x)) ? `${k}` : null; },
        seat: (r, i) => `${r.statuses(i, sids)}`,
      };
      const when = {
        'p4.s.start': (r) => r.moment([[r.statusTime(true, ORD)]]),
        'p4.s.march': (r) => r.moment([[r.statusTime(false, ORD)]]),
        'p4.s.resolve': (r) => r.uses(['AID_SOLIDARITY', 'AID_SURETY'], 0),
        'p4.s.jump': (r) => r.uses(['AID_FCB_JJUMP'], 0),
        'p4.s.stacks': (r) => r.uses(['AID_COL_REPRO'], 0),
        'p4.s.spreads': (r) => r.uses(['AID_IND_REPRO'], 0),
        'p4.s.radiant': (r) => r.uses(['AID_RADIANT'], 0),
      };
      return {
        draws: { p4_beta_mech: pick(chip(view, 'p4.c.optical'), { 'p4.v.spread': 0, 'p4.v.stack': 1 }) },
        part: (s) => (when[s.key] ? part('all', roles, when[s.key]) : null),
      };
    }
    case 'trines1':
    case 'trines2': {
      const roles = { player: all, seat: all };
      return {
        circles: true,
        part: (s) => (s.key === 'p4.s.wave' ? part(`wave${s.vars.n}`, roles, (r) => r.uses(['AID_AJ_AOE'], s.vars.n - 1), { wave: s.vars.n })
          : s.key === 'p4.s.grace' ? part('grace', roles, (r) => r.uses(['AID_IG'], 0)) : null),
      };
    }
    default:
      return null;
  }
}

/** How badly a run misses what the log shows of the boss (Cruise Chaser at its strikes, the circles of the trines). */
function bossGap(view, plan, r, turn) {
  let gap = 0;
  view.steps.forEach((s) => {
    const p = plan.part(s);
    if (!p) return;
    if (p.boss === 'cc') {
      const seen = s.npcs[0]?.at;
      const m = p.at(r);
      const src = m && r.run.effects.find((e) => Math.abs(e[0] - m.time) < 0.05 && e[3])?.[3];
      if (seen && src) gap += Math.min(FAR, dist(seen, rotate({ at: src, facing: 0 }, turn).at));
    }
    if (plan.circles && p.wave) {
      const shown = s.areas.filter((a) => a.shape === 'circle' && a.tone === 'unsafe').map((a) => a.at);
      const t = r.times('AID_AJ_VISUAL')[p.wave - 1];
      const aid = r.aid('AID_AJ_VISUAL');
      const mine = r.run.effects.filter((e) => e[1] === aid && Math.abs(e[0] - t) < 0.05 && e[3]).map((e) => e[3]);
      for (const c of shown) gap += 100 * Math.min(FAR, ...mine.map((q) => dist(c, q)));
    }
  });
  return gap;
}

/** The pairing of one group of steps in one run: { cost, seats: Map(player id -> seat), missing } */
function pairing(view, steps, r, roles, turn) {
  const moments = steps.map(({ step, part }) => ({ step, m: part.at(r) })).filter((x) => x.m);
  const { player, seat } = steps[0].part;
  const mine = view.players.filter((p) => roles[p.id]).map((p) => ({ id: p.id, key: player(p, roles[p.id]) })).filter((p) => p.key !== null);
  const seats = ROLES.map((_, i) => ({ i, key: seat(r, i) }));
  const cost = (p, s) => moments.reduce((sum, { step, m }) => {
    const seen = step.rows.find((row) => row.id === p.id)?.at;
    return sum + (seen ? Math.min(FAR, dist(seen, rotate(r.spot(m.of(s.i), s.i), turn).at)) : 0);
  }, 0);
  const out = new Map();
  let total = 0, missing = 0;
  for (const key of new Set(mine.map((p) => p.key))) {
    const who = mine.filter((p) => p.key === key);
    const where = seats.filter((s) => s.key === key);
    const best = pair(who, where, cost);
    total += best.cost;
    who.forEach((p, n) => { if (best.seats[n]) out.set(p.id, best.seats[n].i); else missing++; });
  }
  return { cost: total, seats: out, missing };
}

/** The tank that took a hit of a step plays the off tank's part of it (seat t2 in the strat), the other one the main
 *  tank's: jobs do not tell which is which, and a group may share the parts differently from one hit to the next.
 *  Without that hit in the log, the seats of the page decide. */
function offTank(view, roles, key, took) {
  const row = view.steps.find((s) => s.key === key)?.rows.find((r) => seatKind(roles[r.id] || '') === 'tank' && r.notes.some(took));
  return (id, role) => (row ? (id === row.id ? 't2' : 't1') : role);
}

/** The spots of every step of a view: [[{ player, at, facing }]], an empty list for a step that cannot be placed. */
function solve(view, fight, roles) {
  const out = view.steps.map(() => []);
  const plan = plans(view, fight.ids, roles);
  if (!plan) return out;
  const parts = view.steps.map((step, n) => ({ step, n, part: plan.part(step) })).filter((x) => x.part);
  // one run (and one turn) for all the steps of the view
  const runs = (fight.bots?.[view.key] || []).filter((run) => Object.entries(plan.draws || {}).every(([k, v]) => v === undefined || run.values[k] === v));
  const groups = [...new Set(parts.map((x) => x.part.group))].map((g) => parts.filter((x) => x.part.group === g));
  let best = null;
  for (const run of runs) {
    const r = reader(run, fight.ids);
    for (let turn = 0; turn < (plan.turns || 1); turn++) {
      const solved = groups.map((g) => pairing(view, g, r, roles, turn));
      const cost = solved.reduce((s, x) => s + x.cost + 1000 * x.missing, 0) + bossGap(view, plan, r, turn);
      if (!best || cost < best.cost) best = { cost, r, turn, solved };
    }
  }
  if (!best) return out;
  groups.forEach((g, k) => {
    for (const { n, part } of g) {
      const m = part.at(best.r);
      if (m) out[n] = [...best.solved[k].seats].map(([player, seat]) => ({ player, ...rotate(best.r.spot(m.of(seat), seat), best.turn) }));
    }
  });
  return out;
}

// DSR has one full LPDU reference. Its effect snapshots give the exact impact
// positions, without interpolating across a jump or knockback. Match on the
// observed assignment, never on a player's proximity to a random bot.
const DSR_COMPARABLE = new Set([
  25369, 25543, 25549, 26388, 26385, 26391, 26392, 26393, 26394, 26817, 26815,
  27953, 27970, 27972, 28065, 29452, 29453, 29454,
]);

// In Strength the three knights each strike through the centre. The unused
// diameter is safe. Its letter end is G2's side, the opposite end is G1's.
// Establish the axis from the knights, independently of where players stood.
function strengthAxis(dashes) {
  if (dashes?.length !== 3) return null;
  const free = new Set([0, 1, 2, 3]);
  for (const point of dashes) {
    if (!point?.every(Number.isFinite) || Math.abs(dist(point, CENTRE) - 23) > 1) return null;
    const slot = Math.atan2(point[0] - 100, 100 - point[1]) * 4 / Math.PI;
    if (Math.abs(slot - Math.round(slot)) > 0.1) return null;
    free.delete((Math.round(slot) + 4) % 4);
  }
  return free.size === 1 ? [...free][0] : null;
}

export function dsrSpots(fight, roles) {
  const run = fight.reference;
  const effects = (run?.effects || []).filter((e) => DSR_COMPARABLE.has(e.aid));
  return (phase, s) => {
    const { aid, pt, hit } = s;
    if (!DSR_COMPARABLE.has(aid) || !hit.length || run?.strat !== 'lpdu') return [];
    const fx = effects.filter((e) => e.phase === phase && e.aid === aid && Math.abs(e.t - pt) < 1.5);
    if (!fx.length) return [];
    let turn = 0;
    if (aid === 25549) {
      const axis = strengthAxis(s.dashes);
      if (phase !== 2 || axis === null || !Number.isInteger(run.draws?.p2_safe_line)) return [];
      turn = axis - run.draws.p2_safe_line;
    }
    // Both Rewind and P1 have four waves of Brightwing. Only a complete
    // pair of the right role can be compared to its LPDU bait positions.
    if (aid === 25369 && (fx.length !== 2 || hit.length !== 2 || !hit.every((id) => fx.some((e) => e.targets.includes(roles[id]))))) return [];
    if ([25543, 27953, 28065].includes(aid) && hit.length !== 1) return [];
    // Compare Akh Afah by the dragon that actually hit the player. A party
    // can label its two groups differently from the guessed seats.
    const split = aid === 27970 || aid === 27972;
    if (split && (hit.length !== 4 || new Set(hit.map((id) => roles[id]?.[0]).filter(Boolean)).size !== 4)) return [];
    // P7: the three towers turn with the boss and the sword changes the
    // required distance from centre. Skip 6/1/1 and mismatched swords.
    const edge = aid >= 29452 && aid <= 29454;
    if (edge && (hit.length !== (aid === 29454 ? 2 : 3) || !s.sword ||
        !run.effects.some((e) => e.phase === phase && e.aid === s.sword && Math.abs(e.t - pt) < 1.5))) return [];
    const seats = fx.flatMap((e) => e.targets.map((role, i) => ({ role, origin: e.from, place: e.at?.[i] })));
    const out = [];
    for (const player of hit) {
      const role = roles[player];
      if (!role) continue;
      const candidate = seats.find((b) => (split || aid === 25543 || aid === 27953)
        ? b.role[0] === role[0] : b.role === role);
      if (!candidate?.place) continue;
      const { origin, place } = candidate;
      // Tower and orb assignments depend on the draw. Require the report
      // and the reference to agree on their physical origin too.
      if (edge || [26385, 26391, 26392, 26393, 26394, 26815, 26817].includes(aid)) {
        const source = s.origins.get(player);
        if (!source?.every(Number.isFinite) || !origin || dist(source, origin) > 1.5) continue;
      }
      out.push({ player, ...rotate({ at: place.slice(0, 2), facing: (place[2] - 90) * Math.PI / 180 }, turn) });
    }
    return out;
  };
}

/** (view of js/phases.js, t: seconds of the pull) -> [{ player, at: [x, y], facing (radians) }] for the moment of the
 *  view at that time; empty when the strat's spots for it cannot be reproduced. */
export function botPlaces(pull, fight, result) {
  const done = new WeakMap();
  return (view, t) => {
    if (!view?.steps?.length) return [];
    if (fight.id === 'dsr') return view.steps.filter((s) => s.t === t).flatMap((s) => s.spots || []);
    if (!done.has(view)) done.set(view, solve(view, fight, result.roles));
    let n = 0;
    view.steps.forEach((s, i) => { if (Math.abs(s.t - t) < Math.abs(view.steps[n].t - t)) n = i; });
    return Math.abs(view.steps[n].t - t) <= 1 ? done.get(view)[n] : [];
  };
}
