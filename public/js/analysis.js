// FF Logs pull analysis: compares the events of one pull with the fight pack (timeline, ids, rules) and with the
// reference run of the sim. Pure functions, no DOM and no network: the same file runs in the page and under Node
// (site/tests/analysis.test.mjs).
//
// Input `pull` (built by fflogs.js from the API, or read from a sample file):
//   { meta: {code, fightId, title, sample},
//     fight: {startTime, endTime, kill, name, phaseTransitions},
//     actors: [{id, name, type, subType, gameID}], players: [actor ids], abilities: [{gameID, name}],
//     events: { casts: [], own: [], damage: [], debuffs: [], deaths: [] } } // raw FF Logs events, timestamps in ms
// FF Logs facts used (checked on a public report, 2026-12-04): a status is `1000000 + status id`; positions exist
// only as `sourceResources` / `targetResources` {x, y} in hundredths of a yalm on cast and damage events (asked with
// includeResources), never as a continuous track; `calculateddamage` is the moment a hit is decided, `damage` when
// it lands.

import { divePlacements } from './dsr-placement.js';

export const ROLES = ['t1', 't2', 'h1', 'h2', 'm1', 'm2', 'r1', 'r2'];
const STATUS_OFFSET = 1000000;
const TANKS = ['Paladin', 'Warrior', 'DarkKnight', 'Gunbreaker'];
const REGEN_HEALERS = ['WhiteMage', 'Astrologian'];
const SHIELD_HEALERS = ['Scholar', 'Sage'];
const MELEE = ['Monk', 'Dragoon', 'Ninja', 'Samurai', 'Reaper', 'Viper'];
const PHYS_RANGED = ['Bard', 'Machinist', 'Dancer'];
const CASTERS = ['BlackMage', 'Summoner', 'RedMage', 'Pictomancer', 'BlueMage'];

const median = (a) => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const round = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;

/** The 8 players of the pull (actors of type Player with a real job), in a stable order. */
export function playersOf(pull) {
  const ids = new Set(pull.players || []);
  return (pull.actors || [])
    .filter((a) => a.type === 'Player' && (!ids.size || ids.has(a.id)) && a.subType && !['Unknown', 'LimitBreak'].includes(a.subType))
    .sort((a, b) => a.id - b.id);
}

/**
 * A first seat for each player from the jobs: tanks t1/t2 (t1 = the target of the first boss action with one
 * target), regen healer h1 / shield healer h2, melee m1/m2, physical ranged r1, caster r2; leftovers fill the free
 * seats. In DSR the P2 spread can identify the two light parties. Seats affect the guide,
 * the turn hints and position comparisons, never the verdicts.
 */
export function guessRoles(pull) {
  const players = playersOf(pull);
  const out = {};
  const free = new Set(ROLES);
  const give = (p, role) => { if (p && free.has(role) && !(p.id in out)) { out[p.id] = role; free.delete(role); } };
  const of = (jobs) => players.filter((p) => jobs.includes(p.subType));
  const tanks = of(TANKS);
  const firstHit = (pull.events.casts || []).find((e) => e.type === 'cast' && tanks.some((p) => p.id === e.targetID));
  const mt = firstHit ? tanks.find((p) => p.id === firstHit.targetID) : tanks[0];
  give(mt, 't1');
  for (const p of tanks) give(p, 't2');
  for (const p of of(REGEN_HEALERS)) give(p, 'h1');
  for (const p of of(SHIELD_HEALERS)) give(p, 'h2');
  for (const p of [...of(REGEN_HEALERS), ...of(SHIELD_HEALERS)]) { give(p, 'h1'); give(p, 'h2'); }
  for (const p of of(MELEE)) { give(p, 'm1'); give(p, 'm2'); }
  for (const p of of(PHYS_RANGED)) give(p, 'r1');
  const casters = of(CASTERS);
  // The DSR preset uses PCT as its second melee and BLM as R2. The two
  // share a light party. Their FF Logs actor IDs can change between raids.
  if (pull.fight?.encounterID === 1076 && free.has('m2') && !free.has('m1') && !free.has('r1')
    && casters.length === 2 && casters.some((p) => p.subType === 'Pictomancer')) {
    give(casters.find((p) => p.subType === 'BlackMage'), 'r2');
  }
  for (const p of casters) give(p, 'r2');
  for (const p of players) for (const r of ROLES) give(p, r);
  return players.length === 8 ? strengthSeats(pull, out) : out;
}

// In LPDU, G1 (T1 H1 M1 R1) spreads by a number, G2 by the opposite
// letter. Do not infer seats from an incomplete spread, a double hit, a
// central position, or Lightning Storm when it returns in P5.
function strengthSeats(pull, fallback) {
  const transitions = pull.fight?.phaseTransitions || [];
  const start = transitions.find((p) => p.id === 2)?.startTime;
  const end = transitions.find((p) => p.id > 2)?.startTime;
  const storm = (pull.events.damage || []).filter((e) => e.abilityGameID === 25549
    && fallback[e.targetID] && e.type === 'calculateddamage'
    && (start == null || e.timestamp >= start) && (end == null || e.timestamp < end));
  if (!storm.length) return fallback;
  const wave = storm.filter((e) => Math.abs(e.timestamp - storm[0].timestamp) < 500);
  if (wave.length !== 8 || new Set(wave.map((e) => e.targetID)).size !== 8) return fallback;
  const sides = new Set(), seats = {};
  for (const { targetID, targetResources: pos } of wave) {
    const x = pos?.x - 10000, north = 10000 - pos?.y;
    if (!(Math.hypot(x, north) >= 900)) return fallback;
    // A, B, C, D clockwise from north, then 1, 2, 3, 4.
    const mark = (Math.round(Math.atan2(x, north) * 4 / Math.PI) + 8) % 8;
    sides.add(mark);
    seats[targetID] = fallback[targetID][0] + (mark >= 4 ? '1' : '2');
  }
  const [a, b] = sides;
  return sides.size === 2 && Math.abs(a - b) === 4 && new Set(Object.values(seats)).size === 8 ? seats : fallback;
}

/** Reassign a seat atomically, retaining one player per role even with a non-standard party. */
export function swapSeat(roles, player, next) {
  const prev = roles[player];
  if (!prev || prev === next || !ROLES.includes(next)) return roles;
  const other = Object.keys(roles).find((id) => roles[id] === next);
  const out = { ...roles, [player]: next };
  if (other !== undefined) out[other] = prev;
  return out;
}

/** Same action started within a second = one cast (several NPCs cast the same thing together). */
function dedupe(list, timeOf, window = 1.0) {
  const out = [];
  const last = new Map();
  for (const e of list) {
    const t = timeOf(e);
    const prev = last.get(e.aid);
    if (prev !== undefined && t - prev < window) continue;
    last.set(e.aid, t);
    out.push({ aid: e.aid, t });
  }
  return out;
}

/**
 * Where each sim phase sits in the log: `offset` = seconds of the pull at which the phase clock of the pack reads 0.
 * The boss casts of the reference run are matched with the `begincast` events of the same action; the offset is the
 * median of the differences, so one early or late cast does not move it.
 */
export function syncPhases(pull, fight) {
  const ref = fight.reference;
  const t0 = pull.fight.startTime;
  const logCasts = dedupe(
    (pull.events.casts || []).filter((e) => e.type === 'begincast').map((e) => ({ aid: e.abilityGameID, ts: (e.timestamp - t0) / 1000 })).sort((a, b) => a.ts - b.ts),
    (e) => e.ts);
  if (fight.id === 'dsr') return syncDsr(pull, fight, logCasts);
  const byAid = new Map();
  for (const c of logCasts) { if (!byAid.has(c.aid)) byAid.set(c.aid, []); byAid.get(c.aid).push(c.t); }
  const phases = [];
  const timing = [];
  let floor = -5;
  for (const ph of ref.phases) {
    const refCasts = dedupe(ref.casts.filter((c) => c.phase === ph.phase && c.aid > 10000).sort((a, b) => a.t - b.t), (c) => c.t);
    // first guess: the earliest reference cast found in the log after the previous phase
    let offset = null;
    for (const rc of refCasts) {
      const cand = (byAid.get(rc.aid) || []).find((t) => t - rc.t >= floor);
      if (cand !== undefined) { offset = cand - rc.t; break; }
    }
    if (offset === null) { phases.push({ phase: ph.phase, offset: null, matched: 0, casts: refCasts.length }); continue; }
    let pairs = [];
    for (let pass = 0; pass < 2; pass++) {
      pairs = [];
      for (const rc of refCasts) {
        const want = offset + rc.t;
        let best = null;
        for (const t of byAid.get(rc.aid) || []) if (Math.abs(t - want) <= 8 && (best === null || Math.abs(t - want) < Math.abs(best - want))) best = t;
        if (best !== null) pairs.push({ aid: rc.aid, refT: rc.t, logT: best });
      }
      if (pairs.length) offset = median(pairs.map((p) => p.logT - p.refT));
    }
    phases.push({ phase: ph.phase, offset: round(offset, 2), matched: pairs.length, casts: refCasts.length });
    for (const p of pairs) timing.push({ phase: ph.phase, aid: p.aid, refT: p.refT, logT: round(p.logT, 2), drift: round(p.logT - p.refT - offset, 2) });
    floor = offset;
  }
  return { phases, timing };
}

/**
 * DSR uses the same eight phase slots in FF Logs and the sim journal, including Rewind at 5. The
 * report's lastPhase, on the other hand, is a display number. Keep the actual transition for
 * event ownership and fit the local clock independently, even across a long pause before P5.
 */
function syncDsr(pull, fight, logCasts) {
  const { startTime, endTime, phaseTransitions } = pull.fight;
  const ref = fight.reference;
  const starts = new Map();
  for (const { id, startTime: ms } of phaseTransitions || []) {
    if (Number.isFinite(ms) && ms >= startTime && ms <= endTime) starts.set(id, (ms - startTime) / 1000);
  }
  // A checkpoint pull often has a synthetic, zero-length P1 before P2.
  if (starts.get(2) === 0) starts.delete(1);
  const phases = [], timing = [];
  const owners = new Map();
  for (const c of ref.casts) {
    if (!owners.has(c.aid)) owners.set(c.aid, new Set());
    owners.get(c.aid).add(c.phase);
  }
  let floor = -5;
  for (const { phase } of ref.phases) {
    const rc = dedupe(ref.casts.filter((c) => c.phase === phase && c.aid > 10000).sort((a, b) => a.t - b.t), (c) => c.t);
    const start = starts.get(phase);
    const end = Math.min(...[...starts].filter(([id]) => id > phase).map(([, t]) => t));
    const local = logCasts.filter((c) => c.t >= (start === undefined ? floor : start - 0.5) && c.t < end);
    // Missing transition data: seed only with a phase-exclusive action. Empty Dimension, the
    // prison casts and Thordan's attacks repeat in later phases, even when P1 was skipped.
    const seeds = start === undefined ? [] : [start];
    if (start === undefined) {
      for (const r of rc) {
        if (owners.get(r.aid).size !== 1) continue;
        for (const c of local) if (c.aid === r.aid && c.t - r.t >= floor) seeds.push(c.t - r.t);
      }
    }
    const row = { phase, offset: null, matched: 0, casts: rc.length };
    phases.push(row);
    if (!seeds.length) continue;
    // P1's first two bosses can die well ahead of enrage. Treat the prison as a separate
    // segment, so its repeated Skyblind casts cannot drag the opening clock forward.
    const pure = fight.ids.action.AID_PURE_OF_HEART;
    const prison = phase === 1 && rc.find((r) => r.aid === pure);
    const begin = prison && local.find((c) => c.aid === pure);
    if (begin) row.pure = { start: round(begin.t - 2, 3), offset: round(begin.t - prison.t, 3) };
    const match = (offset) => {
      const available = new Set(local);
      const pairs = [];
      for (const r of rc) {
        const late = !!row.pure && r.t >= prison.t - 2;
        const want = r.t + (late ? row.pure.offset : offset);
        let best;
        for (const c of available) {
          if (c.aid !== r.aid || Math.abs(c.t - want) > 6) continue;
          if (!best || Math.abs(c.t - want) < Math.abs(best.t - want)) best = c;
        }
        if (!best) continue;
        available.delete(best);
        pairs.push({ aid: r.aid, refT: r.t, logT: best.t, late });
      }
      return pairs;
    };
    let pairs = [], offset = seeds[0];
    for (const seed of seeds) {
      const hits = match(seed);
      if (hits.length > pairs.length) { offset = seed; pairs = hits; }
    }
    const base = pairs.filter((p) => !p.late);
    if (base.length) offset = median(base.map((p) => p.logT - p.refT));
    row.offset = round(offset, 3);
    row.start = start ?? Math.max(0, row.offset);
    row.matched = pairs.length;
    for (const p of pairs) timing.push({ phase, aid: p.aid, refT: p.refT, logT: round(p.logT, 2),
      drift: round(p.logT - p.refT - (p.late ? row.pure.offset : offset), 2) });
    floor = row.start;
  }
  return { phases, timing };
}

export function journalPhase(fight, phaseNumber) {
  return fight.phases.find((p) => (p.journal_phase ?? p.number) === phaseNumber);
}

function mechanicAt(fight, phaseNumber, pt) {
  const ph = journalPhase(fight, phaseNumber);
  if (!ph) return null;
  let best = null;
  for (const m of ph.mechanics) if (pt >= m.start - 0.01 && pt < m.end) best = m;
  if (!best && fight.id === 'dsr') {
    // A gap (e.g. after the four P3 towers) belongs to the preceding checkpoint.
    for (const m of ph.mechanics) if (pt >= m.start) best = m;
  }
  if (!best && ph.mechanics.length) best = pt < ph.mechanics[0].start ? ph.mechanics[0] : ph.mechanics[ph.mechanics.length - 1];
  return best;
}

/** One entry per (action use, target): `calculateddamage` when it exists (the moment the hit is decided), else `damage`. */
export function hits(pull) {
  const seen = new Set();
  const out = [];
  const sorted = [...(pull.events.damage || [])].sort((a, b) => (a.type === b.type ? a.timestamp - b.timestamp : a.type === 'calculateddamage' ? -1 : 1));
  for (const e of sorted) {
    if (e.type !== 'calculateddamage' && e.type !== 'damage') continue;
    if (e.tick) continue; // damage over time
    const packet = e.packetID ?? `t${e.timestamp}:${e.sourceID}:${e.sourceInstance || 0}`;
    const key = `${packet}:${e.targetID}:${e.abilityGameID}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(e);
  }
  return out.sort((a, b) => a.timestamp - b.timestamp);
}

/** Place a pull-relative time (seconds) on the same timeline as the findings and bot views. */
export function locateEvent(fight, phases, t) {
  let ph = null;
  for (const p of phases) if (p.offset !== null && t >= (p.start ?? p.offset - 0.5)) ph = p;
  ph ??= phases.find((p) => p.offset !== null);
  const pt = ph ? t - (ph.pure && t >= ph.pure.start ? ph.pure.offset : ph.offset) : t;
  const mech = ph ? mechanicAt(fight, ph.phase, pt) : null;
  return { t: round(t, 2), phase: ph?.phase ?? null, pt: round(pt, 2), mech: mech?.key ?? null, mechLabel: mech?.label ?? null };
}

/** Hits of one use of an action: same action and packet (or within half a second when the packet is unknown). */
function groupUses(list) {
  const groups = [];
  const open = new Map();
  for (const e of list) {
    const key = `${e.abilityGameID}:${e.sourceID}:${e.sourceInstance || 0}`;
    const g = open.get(key);
    if (g && ((e.packetID != null && g.packetID === e.packetID) || (e.timestamp - g.ts <= 500 && (e.packetID == null || g.packetID == null)))) {
      g.events.push(e);
    } else {
      const ng = { aid: e.abilityGameID, ts: e.timestamp, packetID: e.packetID, sourceID: e.sourceID, events: [e] };
      open.set(key, ng);
      groups.push(ng);
    }
  }
  return groups;
}

/**
 * The analysis. `roleOf` = {player actor id: seat} (default: guessRoles). Returns
 *   { players, roles, sync, timing, findings, unmodelled, positions, summary }
 * A finding: { sev: 'death' | 'fail' | 'check', kind, t (pull s), phase, pt (phase s), mech, mechLabel, player (actor
 * id or null), aid | sid, ... }. `fail` = a rule of the pack is broken; `check` = something the clean reference run
 * of the sim does not contain (to look at, not a verdict).
 */
export function analyze(pull, fight, roleOf) {
  const ref = fight.reference;
  if (!ref) throw new Error('no reference run in the fight data (run site/build.py with xivsim-cli available)');
  const t0 = pull.fight.startTime;
  const players = playersOf(pull);
  const playerIds = new Set(players.map((p) => p.id));
  const roles = roleOf || guessRoles(pull);
  const actors = new Map((pull.actors || []).map((a) => [a.id, a]));
  const abilityName = new Map((pull.abilities || []).map((a) => [a.gameID, a.name]));
  const sync = syncPhases(pull, fight);
  const actionId = fight.ids.action || {};
  const rules = fight.rules?.rule || [];
  const ignore = fight.rules?.ignore || {};
  const ignoredActions = new Set(ignore.actions || []);
  const ignoredNames = new Set(ignore.action_names || []);
  const ignoredStatuses = new Set(ignore.statuses || []);
  const refActions = new Set([...ref.effects.map((e) => e.aid), ...ref.casts.map((c) => c.aid)]);
  const refStatuses = new Set(ref.statuses.map((s) => s.sid));
  const findings = [];

  const place = (ts) => locateEvent(fight, sync.phases, (ts - t0) / 1000);
  const pos = (res) => (Number.isFinite(res?.x) && Number.isFinite(res?.y) ? [round(res.x / 100, 2), round(res.y / 100, 2)] : null);

  // --- who is alive when (for the rules that count the players of a stack) ---
  const deaths = [...(pull.events.deaths || [])].filter((e) => e.type === 'death' && playerIds.has(e.targetID)).sort((a, b) => a.timestamp - b.timestamp);
  const allHits = hits(pull);
  const aliveAt = (ts) => players.filter((p) => {
    const d = deaths.findLast((e) => e.targetID === p.id && e.timestamp <= ts);
    return !d || allHits.some((e) => e.targetID === p.id && e.timestamp > d.timestamp + 3000 && e.timestamp <= ts && (e.targetResources?.hitPoints ?? 1) > 0);
  });

  // --- deaths ---
  for (const d of deaths) {
    let aid = d.killingAbilityGameID || 0;
    let last = null;
    for (const e of allHits) {
      if (e.targetID !== d.targetID || e.timestamp > d.timestamp || e.timestamp < d.timestamp - 6000) continue;
      if (fight.id !== 'dsr' || !aid || e.abilityGameID === aid) last = e;
    }
    // DSR: a death several seconds after the last damage may be Doom or the arena wall.
    // Keep an unknown cause unknown. A named fatal snapshot may precede the next checkpoint.
    if (!aid && last && fight.id !== 'dsr') aid = last.abilityGameID;
    const where = place(d.timestamp);
    if (fight.id === 'dsr' && aid && last) {
      const snap = place(last.timestamp);
      if (snap.phase === where.phase) { where.mech = snap.mech; where.mechLabel = snap.mechLabel; }
    }
    findings.push({ sev: 'death', kind: 'death', ...where, player: d.targetID, aid, at: pos(last?.targetResources),
      source: actors.get(d.killerID ?? d.sourceID)?.name || null });
  }

  // Debuffs are sampled just before an impact. An application caused by the hit itself
  // must never turn a valid first hit into a failure.
  const debuffs = [...(pull.events.debuffs || [])].filter((e) => playerIds.has(e.targetID)).sort((a, b) => a.timestamp - b.timestamp);
  const held = (playerId, sid, ts) => {
    let active = null;
    for (const e of debuffs) {
      if (e.timestamp > ts) break;
      if (e.targetID !== playerId || e.abilityGameID !== STATUS_OFFSET + sid) continue;
      if (e.type === 'applydebuff' || e.type === 'refreshdebuff' || e.type === 'applydebuffstack') active = e;
      else if (e.type === 'removedebuff') active = null;
    }
    if (!active || (active.duration > 0 && active.timestamp + active.duration <= ts)) return false;
    return !deaths.some((e) => e.targetID === playerId && e.timestamp > active.timestamp && e.timestamp <= ts);
  };

  // --- rules of the pack ---
  const enemyHits = allHits.filter((e) => playerIds.has(e.targetID) && !playerIds.has(e.sourceID) && actors.get(e.sourceID)?.type !== 'Pet');
  const uses = groupUses(enemyHits);
  const ruledActions = new Set();
  const invulns = new Set(fight.rules?.fflogs?.invulnerabilities || []);
  const immunity = (pull.events.own || []).filter((e) => e.type === 'cast' && invulns.has(e.abilityGameID));
  // The damage packet can land after the calculated snapshot. Holmgang used in between
  // can still keep the tank alive through both Soul Tethers. Match the actual packet,
  // never a neighbouring swing or another player's immunity.
  const protectedTank = (e) => {
    if (!TANKS.includes(actors.get(e.targetID)?.subType)) return false;
    const damage = e.type === 'calculateddamage' && e.packetID != null && pull.events.damage.find((x) =>
      x.type === 'damage' && x.packetID === e.packetID && x.targetID === e.targetID && x.abilityGameID === e.abilityGameID);
    const ts = damage ? damage.timestamp : e.timestamp;
    return immunity.some((c) => c.sourceID === e.targetID && c.timestamp <= ts && ts - c.timestamp < 10000);
  };
  for (const rule of rules) {
    if (rule.kind === 'expiry') {
      // Doom cleansed early and Doom running out both appear as removedebuff. Require the
      // full recorded duration and a matching KO without a competing killing action.
      for (const sid of fight.ids.status[rule.status] || []) {
        const events = debuffs.filter((e) => e.abilityGameID === STATUS_OFFSET + sid);
        for (const applied of events) {
          if (applied.type !== 'applydebuff' || !(applied.duration > 0)) continue;
          const end = events.find((e) => e.targetID === applied.targetID && e.timestamp > applied.timestamp && e.type === 'removedebuff');
          if (!end || Math.abs(end.timestamp - applied.timestamp - applied.duration) > 250) continue;
          if (deaths.some((d) => !d.killingAbilityGameID && d.targetID === applied.targetID && d.timestamp >= end.timestamp && d.timestamp <= end.timestamp + 3000)) {
            findings.push({ sev: 'fail', kind: 'status', ...place(end.timestamp), player: applied.targetID, sid, expired: true, rule: rule.pack_text });
          }
        }
      }
      continue;
    }
    const aid = actionId[rule.action];
    if (rule.kind !== 'status_pair' && !aid) continue;
    // `also`: other ids the game uses for the same action (the id of the hit next to the id of the cast)
    const aids = new Set([aid, ...(rule.also || [])]);
    for (const a of aids) if (a) ruledActions.add(a);
    const matches = (id, ts) => aids.has(id) && (!rule.phases || rule.phases.includes(place(ts).phase));
    if (rule.kind === 'status_cap') {
      const statuses = new Set(rule.statuses.flatMap((s) => fight.ids.status[s]));
      const reported = new Set();
      for (const e of debuffs) {
        const sid = e.abilityGameID - STATUS_OFFSET;
        if (e.type !== 'applydebuffstack' || !(e.stack > rule.max) || !statuses.has(sid)) continue;
        if (!matches(e.extraAbilityGameID, e.timestamp)) continue;
        // The middle Trinity impact gives both colours. Count one mistake per hit.
        const key = `${e.targetID}:${e.extraAbilityGameID}:${e.timestamp}`;
        if (reported.has(key)) continue;
        reported.add(key);
        findings.push({ sev: 'fail', kind: 'status_hit', ...place(e.timestamp), player: e.targetID,
          aid: e.extraAbilityGameID, sid, count: e.stack, max: rule.max, rule: rule.pack_text });
      }
    } else if (rule.kind === 'fail_action') {
      const seen = new Map();
      for (const g of uses) if (matches(g.aid, g.ts)) seen.set(g.ts, g);
      for (const e of pull.events.casts || []) if (matches(e.abilityGameID, e.timestamp) && e.type === 'cast' && ![...seen.keys()].some((ts) => Math.abs(ts - e.timestamp) < 1500)) seen.set(e.timestamp, { ts: e.timestamp, events: [] });
      for (const g of seen.values()) {
        if (rule.alive && !g.events.length && !aliveAt(g.ts).length) continue;
        findings.push({ sev: 'fail', kind: 'fail_action', ...place(g.ts), player: null, aid, targets: g.events.map((e) => e.targetID), rule: rule.pack_text || null });
      }
    } else if (rule.kind === 'no_hit') {
      for (const e of enemyHits) {
        if (!matches(e.abilityGameID, e.timestamp)) continue;
        // Gaze produces a packet-less, zero-damage record even when looking away.
        if (rule.packet && e.packetID == null && e.type !== 'calculateddamage' && !(e.amount > 0)) continue;
        if (rule.before !== undefined && place(e.timestamp).pt >= rule.before) continue;
        if (rule.non_tank && TANKS.includes(actors.get(e.targetID)?.subType)) continue;
        if (rule.allow_invuln && protectedTank(e)) continue;
        const sid = rule.when_status && fight.ids.status[rule.when_status]?.find((id) => held(e.targetID, id, e.timestamp - (rule.lookback_ms ?? 100)));
        if (rule.when_status && !sid) continue;
        findings.push({ sev: 'fail', kind: sid ? 'status_hit' : 'hit', ...place(e.timestamp), player: e.targetID,
          aid: e.abilityGameID, ...(sid ? { sid } : {}), at: pos(e.targetResources), rule: rule.pack_text || null });
      }
    } else if (rule.kind === 'repeat_hit') {
      // Separate helper packets hitting the same player in one wave, e.g. two simultaneous
      // jumps. Never count calculateddamage and the ensuing damage as two impacts.
      const last = new Map();
      for (const e of enemyHits) {
        if (!matches(e.abilityGameID, e.timestamp)) continue;
        if (rule.allow_invuln && protectedTank(e)) continue;
        const key = `${e.targetID}:${e.type}`;
        const first = last.get(key);
        if (!first || e.timestamp - first.timestamp > rule.window_ms) {
          last.set(key, { timestamp: e.timestamp, reported: false });
        } else if (!first.reported) {
          first.reported = true;
          findings.push({ sev: 'fail', kind: 'repeat_hit', ...place(e.timestamp), player: e.targetID,
            aid: e.abilityGameID, at: pos(e.targetResources), rule: rule.pack_text || null });
        }
      }
    } else if (rule.kind === 'targets') {
      for (const g of uses) {
        if (!matches(g.aid, g.ts) || (rule.packet && g.packetID == null)) continue;
        const n = new Set(g.events.map((e) => e.targetID)).size;
        const alive = rule.alive ? aliveAt(g.ts) : null;
        const min = rule.min === undefined ? null : (alive ? Math.min(rule.min, alive.length) : rule.min);
        const max = rule.max === undefined ? null : rule.max;
        if ((min !== null && n < min) || (max !== null && n > max)) {
          const inStack = new Set(g.events.map((e) => e.targetID));
          const missing = min !== null && n < min && alive ? alive.filter((p) => !inStack.has(p.id)).map((p) => p.id) : [];
          findings.push({ sev: 'fail', kind: 'targets', ...place(g.ts), player: null, aid: g.aid, count: n, min, max, targets: [...inStack], missing, rule: rule.pack_text || null });
        }
      }
    }
  }

  // --- status pairs and what the clean run does not have ---
  for (const rule of rules) {
    if (rule.kind !== 'status_pair') continue;
    const at = actionId[rule.at];
    const hold = fight.ids.status?.[rule.hold] || [];
    const need = fight.ids.status?.[rule.need] || [];
    // judged when the cast resolves, not when it starts: the Nisi is still being passed during the cast bar. A cast
    // that never ends (wipe) is not judged.
    const casts = (pull.events.casts || []).filter((e) => e.abilityGameID === at && e.type === 'cast');
    for (const c of dedupe(casts.map((e) => ({ aid: at, ts: e.timestamp })), (e) => e.ts / 1000)) {
      const ts = c.t * 1000 - 100;
      for (const p of players) {
        // the asked-for debuff may run out during the cast bar (the sim's does): the start of the cast counts too
        let wanted = need.findIndex((sid) => held(p.id, sid, ts));
        if (wanted < 0) wanted = need.findIndex((sid) => held(p.id, sid, ts - (c.cast || 5000)));
        if (wanted < 0) continue;
        const has = hold.findIndex((sid) => held(p.id, sid, ts));
        if (has !== wanted) findings.push({ sev: 'fail', kind: 'status_pair', ...place(ts), player: p.id, aid: at, need: need[wanted], has: has < 0 ? null : hold[has], rule: rule.pack_text || null });
      }
    }
  }
  const applied = debuffs.filter((e) => e.type === 'applydebuff' && !playerIds.has(e.sourceID));
  for (let i = 0; i < applied.length; i++) {
    const e = applied[i];
    const sid = e.abilityGameID - STATUS_OFFSET;
    if (sid <= 0 || refStatuses.has(sid) || ignoredStatuses.has(sid)) continue;
    // the whole party at once is a mechanic the sim does not model, not somebody's mistake
    const together = new Set(applied.filter((o) => o.abilityGameID === e.abilityGameID && Math.abs(o.timestamp - e.timestamp) <= 1500).map((o) => o.targetID)).size;
    if (together >= Math.max(6, players.length - 1)) continue;
    findings.push({ sev: 'check', kind: 'status', ...place(e.timestamp), player: e.targetID, sid, from: e.extraAbilityGameID || null });
  }

  // --- damage from actions the clean reference run never uses ---
  for (const g of uses) {
    if (refActions.has(g.aid) || ruledActions.has(g.aid) || ignoredActions.has(g.aid) || ignoredNames.has(abilityName.get(g.aid))) continue;
    const targets = new Set(g.events.map((e) => e.targetID));
    const sameTime = new Set(enemyHits.filter((e) => e.abilityGameID === g.aid && Math.abs(e.timestamp - g.ts) <= 1500).map((e) => e.targetID)).size;
    if (sameTime >= Math.max(6, players.length - 1)) continue;
    for (const e of g.events) if (targets.has(e.targetID)) { targets.delete(e.targetID); findings.push({ sev: 'check', kind: 'damage', ...place(e.timestamp), player: e.targetID, aid: g.aid, amount: e.amount ?? null, at: pos(e.targetResources) }); }
  }

  // --- timing of the boss casts against the timeline of the pack ---
  const timing = sync.timing.map((x) => {
    const m = mechanicAt(fight, x.phase, x.refT);
    return { ...x, mech: m ? m.key : null, mechLabel: m ? m.label : null };
  });

  // --- positions: the player against the bot of the same seat, at the same moment of the phase ---
  const frames = ref.frames;
  const frameAt = (phase, pt) => {
    const rp = ref.phases.find((p) => p.phase === phase);
    if (!rp || pt < 0 || pt > rp.end) return null;
    const want = rp.pt0 + pt;
    let lo = 0, hi = frames.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (frames[mid][0] < want) lo = mid + 1; else hi = mid; }
    const f = frames[lo];
    return f && f[1] === phase && Math.abs(f[0] - want) <= 1 ? f : null;
  };
  const samples = new Map();
  for (const e of enemyHits) {
    const p = pos(e.targetResources);
    const role = roles[e.targetID];
    if (!p || !role || !refActions.has(e.abilityGameID)) continue;
    const w = place(e.timestamp);
    if (w.phase === null) continue;
    const f = frameAt(w.phase, w.pt);
    if (!f) continue;
    const i = ROLES.indexOf(role) * 3;
    if (!f[2][i + 2]) continue;
    const d = Math.hypot(p[0] - f[2][i], p[1] - f[2][i + 1]);
    const key = `${e.targetID}|${w.phase}|${w.mech}`;
    if (!samples.has(key)) samples.set(key, { player: e.targetID, role, phase: w.phase, mech: w.mech, mechLabel: w.mechLabel, d: [], worst: null });
    const s = samples.get(key);
    s.d.push(d);
    if (!s.worst || d > s.worst.d) s.worst = { d: round(d, 1), t: w.t, pt: w.pt, aid: e.abilityGameID, at: p, bot: [f[2][i], f[2][i + 1]] };
  }
  const positions = [...samples.values()].map((s) => ({ player: s.player, role: s.role, phase: s.phase, mech: s.mech, mechLabel: s.mechLabel, n: s.d.length, median: round(median(s.d), 1), worst: s.worst }))
    .sort((a, b) => a.phase - b.phase || b.median - a.median);

  // What the clean run does not contain is mostly what the sim does not model (a vulnerability every mechanic gives,
  // an extra hit of a raidwide): it is summed up per status / action in `unmodelled`. Only the rare ones (3 players
  // or fewer over the whole pull) stay as individual findings to look at.
  const groups = new Map();
  for (const f of findings) {
    if (f.sev !== 'check') continue;
    const key = f.kind === 'status' ? `s${f.sid}` : `a${f.aid}`;
    if (!groups.has(key)) groups.set(key, { kind: f.kind, sid: f.sid ?? null, aid: f.aid ?? null, count: 0, players: new Set(), phases: new Set(), first: f.t });
    const g = groups.get(key);
    g.count++;
    g.players.add(f.player);
    if (f.phase !== null) g.phases.add(f.phase);
  }
  const common = new Set([...groups.entries()].filter(([, g]) => g.players.size > 3).map(([k]) => k));
  for (let i = findings.length - 1; i >= 0; i--) {
    const f = findings[i];
    if (f.sev === 'check' && common.has(f.kind === 'status' ? `s${f.sid}` : `a${f.aid}`)) findings.splice(i, 1);
  }
  const unmodelled = [...groups.values()].map((g) => ({ kind: g.kind, sid: g.sid, aid: g.aid, count: g.count, players: [...g.players], phases: [...g.phases].sort(), first: g.first, rare: g.players.size <= 3 }))
    .sort((a, b) => a.players.length - b.players.length || a.first - b.first);

  // Grade each observed P3 drop at the jump, even when its tower was
  // subsequently taken. The actual soak and the wheel hit are separate.
  const placements = fight.id === 'dsr' ? divePlacements(pull.events, playerIds, place, pos) : [];
  for (const p of placements) if (p.failed) {
    findings.push({ sev: 'fail', kind: 'tower_placement', ...place(p.ts), player: p.player,
      aid: p.aid, at: p.at, placement: p });
  }

  // where the party stood around a death or a failure (last known position of each player within 3 s before it)
  const located = new Map(players.map((p) => [p.id, []]));
  const track = (id, ts, resources) => {
    if (!resources || !located.has(id)) return;
    const at = pos(resources);
    if (at) located.get(id).push({ ts, at });
  };
  if (fight.id === 'dsr') {
    for (const e of pull.events.own || []) track(e.sourceID, e.timestamp, e.sourceResources);
    for (const e of pull.events.heals || []) track(e.targetID, e.timestamp, e.targetResources);
  }
  for (const e of [...allHits, ...(pull.events.casts || [])]) track(e.targetID, e.timestamp, e.targetResources);
  for (const points of located.values()) points.sort((a, b) => a.ts - b.ts);
  for (const f of findings) {
    if (f.sev === 'check') continue;
    const ts = t0 + f.t * 1000;
    const party = [];
    for (const p of players) {
      const points = located.get(p.id);
      // The finding is rounded to a hundredth. Keep the actual snapshot
      // over a later heal or cast made during movement.
      const until = ts + (fight.id === 'dsr' ? 5 : 300);
      const point = points.findLast((e) => e.ts <= until);
      if (point && point.ts >= ts - 3000) party.push({ player: p.id, at: point.at });
    }
    f.party = party;
  }

  findings.sort((a, b) => a.t - b.t);
  const per = {};
  for (const p of players) per[p.id] = { death: 0, fail: 0, check: 0 };
  for (const f of findings) {
    const who = f.player !== null && f.player !== undefined ? [f.player] : (f.missing?.length ? f.missing : []);
    for (const id of who) if (per[id]) per[id][f.sev]++;
  }
  const last = [...sync.phases].reverse().find((p) => p.offset !== null);
  return {
    players: players.map((p) => ({ id: p.id, name: p.name, job: p.subType, role: roles[p.id] || null })),
    roles,
    sync: sync.phases,
    timing,
    placements,
    findings,
    unmodelled,
    positions,
    summary: {
      duration: round((pull.fight.endTime - t0) / 1000, 1), kill: !!pull.fight.kill, lastPhase: last ? last.phase : null,
      deaths: findings.filter((f) => f.sev === 'death').length, fails: findings.filter((f) => f.sev === 'fail').length, checks: findings.filter((f) => f.sev === 'check').length,
      hasPositions: allHits.some((e) => e.targetResources && typeof e.targetResources.x === 'number'), perPlayer: per,
    },
  };
}
