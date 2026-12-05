// FF Logs pull analysis: compares the events of one pull with the fight pack (timeline, ids, rules) and with the
// reference run of the sim. Pure functions, no DOM and no network: the same file runs in the page and under Node
// (site/tests/analysis.test.mjs).
//
// Input `pull` (built by fflogs.js from the API, or read from a sample file):
//   { meta: {code, fightId, title, sample},
//     fight: {startTime, endTime, kill, name, phaseTransitions},
//     actors: [{id, name, type, subType, gameID}], players: [actor ids], abilities: [{gameID, name}],
//     events: { casts: [], damage: [], debuffs: [], deaths: [] } }      // raw FF Logs events, timestamps in ms
// FF Logs facts used (checked on a public report, 2026-12-04): a status is `1000000 + status id`; positions exist
// only as `sourceResources` / `targetResources` {x, y} in hundredths of a yalm on cast and damage events (asked with
// includeResources), never as a continuous track; `calculateddamage` is the moment a hit is decided, `damage` when
// it lands.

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
 * seats. It is a guess: the page lets the user change it, and only the position comparison depends on it.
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
  for (const p of of(CASTERS)) give(p, 'r2');
  for (const p of players) for (const r of ROLES) give(p, r);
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

function phaseAt(sync, t) {
  let cur = null;
  for (const p of sync.phases) if (p.offset !== null && t >= p.offset - 0.5) cur = p;
  return cur || sync.phases.find((p) => p.offset !== null) || null;
}

function mechanicAt(fight, phaseNumber, pt) {
  const ph = fight.phases.find((p) => p.number === phaseNumber);
  if (!ph) return null;
  let best = null;
  for (const m of ph.mechanics) if (pt >= m.start - 0.01 && pt < m.end) best = m;
  if (!best && ph.mechanics.length) best = pt < ph.mechanics[0].start ? ph.mechanics[0] : ph.mechanics[ph.mechanics.length - 1];
  return best;
}

/** One entry per (action use, target): `calculateddamage` when it exists (the moment the hit is decided), else `damage`. */
function hits(pull) {
  const seen = new Set();
  const out = [];
  const sorted = [...(pull.events.damage || [])].sort((a, b) => (a.type === b.type ? a.timestamp - b.timestamp : a.type === 'calculateddamage' ? -1 : 1));
  for (const e of sorted) {
    if (e.type !== 'calculateddamage' && e.type !== 'damage') continue;
    if (e.tick) continue; // damage over time
    const key = e.packetID !== undefined ? `${e.packetID}:${e.targetID}:${e.abilityGameID}` : `${e.timestamp}:${e.targetID}:${e.abilityGameID}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(e);
  }
  return out.sort((a, b) => a.timestamp - b.timestamp);
}

/** Hits of one use of an action: same action and packet (or within half a second when the packet is unknown). */
function groupUses(list) {
  const groups = [];
  const open = new Map();
  for (const e of list) {
    const key = `${e.abilityGameID}:${e.sourceID}:${e.sourceInstance || 0}`;
    const g = open.get(key);
    if (g && ((e.packetID !== undefined && g.packetID === e.packetID) || (e.timestamp - g.ts <= 500 && (e.packetID === undefined || g.packetID === undefined)))) {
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

  const place = (ts) => {
    const t = (ts - t0) / 1000;
    const ph = phaseAt(sync, t);
    const pt = ph ? t - ph.offset : t;
    const mech = ph ? mechanicAt(fight, ph.phase, pt) : null;
    return { t: round(t, 2), phase: ph ? ph.phase : null, pt: round(pt, 2), mech: mech ? mech.key : null, mechLabel: mech ? mech.label : null };
  };
  const pos = (res) => (res && typeof res.x === 'number' ? [round(res.x / 100, 2), round(res.y / 100, 2)] : null);

  // --- who is alive when (for the rules that count the players of a stack) ---
  const deaths = [...(pull.events.deaths || [])].filter((e) => e.type === 'death' && playerIds.has(e.targetID)).sort((a, b) => a.timestamp - b.timestamp);
  const allHits = hits(pull);
  const aliveAt = (ts) => {
    let n = 0;
    for (const p of players) {
      const d = [...deaths].reverse().find((e) => e.targetID === p.id && e.timestamp <= ts);
      if (!d) { n++; continue; }
      const back = allHits.some((e) => e.targetID === p.id && e.timestamp > d.timestamp + 3000 && e.timestamp <= ts && (e.targetResources?.hitPoints ?? 1) > 0);
      if (back) n++;
    }
    return n;
  };

  // --- deaths ---
  for (const d of deaths) {
    let aid = d.killingAbilityGameID || 0;
    let last = null;
    for (const e of allHits) if (e.targetID === d.targetID && e.timestamp <= d.timestamp && e.timestamp >= d.timestamp - 6000) last = e;
    if (!aid && last) aid = last.abilityGameID;
    findings.push({ sev: 'death', kind: 'death', ...place(d.timestamp), player: d.targetID, aid, at: pos(last?.targetResources),
      source: actors.get(d.killerID ?? d.sourceID)?.name || null });
  }

  // --- rules of the pack ---
  const enemyHits = allHits.filter((e) => playerIds.has(e.targetID) && !playerIds.has(e.sourceID) && actors.get(e.sourceID)?.type !== 'Pet');
  const uses = groupUses(enemyHits);
  const ruledActions = new Set();
  for (const rule of rules) {
    const aid = actionId[rule.action];
    if (rule.kind !== 'status_pair' && !aid) continue;
    // `also`: other ids the game uses for the same action (the id of the hit next to the id of the cast)
    const aids = new Set([aid, ...(rule.also || [])]);
    for (const a of aids) if (a) ruledActions.add(a);
    if (rule.kind === 'fail_action') {
      const seen = new Map();
      for (const g of uses) if (aids.has(g.aid)) seen.set(g.ts, g);
      for (const e of pull.events.casts || []) if (aids.has(e.abilityGameID) && e.type === 'cast' && ![...seen.keys()].some((ts) => Math.abs(ts - e.timestamp) < 1500)) seen.set(e.timestamp, { ts: e.timestamp, events: [] });
      for (const g of seen.values()) findings.push({ sev: 'fail', kind: 'fail_action', ...place(g.ts), player: null, aid, targets: g.events.map((e) => e.targetID), rule: rule.pack_text || null });
    } else if (rule.kind === 'no_hit') {
      for (const g of uses) if (aids.has(g.aid)) for (const e of g.events) findings.push({ sev: 'fail', kind: 'hit', ...place(e.timestamp), player: e.targetID, aid, at: pos(e.targetResources), rule: rule.pack_text || null });
    } else if (rule.kind === 'targets') {
      for (const g of uses) {
        if (!aids.has(g.aid)) continue;
        const n = new Set(g.events.map((e) => e.targetID)).size;
        const min = rule.min === undefined ? null : (rule.alive ? Math.min(rule.min, aliveAt(g.ts)) : rule.min);
        const max = rule.max === undefined ? null : rule.max;
        if ((min !== null && n < min) || (max !== null && n > max)) {
          const inStack = new Set(g.events.map((e) => e.targetID));
          const missing = min !== null && n < min && rule.alive ? players.filter((p) => !inStack.has(p.id)).map((p) => p.id) : [];
          findings.push({ sev: 'fail', kind: 'targets', ...place(g.ts), player: null, aid, count: n, min, max, targets: [...inStack], missing, rule: rule.pack_text || null });
        }
      }
    }
  }

  // --- statuses: timeline of applications, then the pair rules and what the clean run does not have ---
  const debuffs = [...(pull.events.debuffs || [])].filter((e) => playerIds.has(e.targetID)).sort((a, b) => a.timestamp - b.timestamp);
  const held = (playerId, sid, ts) => {
    let on = false;
    for (const e of debuffs) {
      if (e.timestamp > ts) break;
      if (e.targetID !== playerId || e.abilityGameID !== STATUS_OFFSET + sid) continue;
      if (e.type === 'applydebuff' || e.type === 'refreshdebuff' || e.type === 'applydebuffstack') on = true;
      else if (e.type === 'removedebuff') on = false;
    }
    return on;
  };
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

  // where the party stood around a death or a failure (last known position of each player within 3 s before it)
  const located = [...allHits, ...(pull.events.casts || [])].filter((e) => e.targetResources && playerIds.has(e.targetID)).sort((a, b) => a.timestamp - b.timestamp);
  for (const f of findings) {
    if (f.sev === 'check') continue;
    const ts = t0 + f.t * 1000;
    const party = [];
    for (const p of players) {
      let lastSeen = null;
      for (const e of located) { if (e.timestamp > ts + 300) break; if (e.targetID === p.id && e.timestamp >= ts - 3000) lastSeen = e; }
      const at = pos(lastSeen?.targetResources);
      if (at) party.push({ player: p.id, at });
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
