// FF Logs reuses the same helper ID across a whole set of towers. Join a
// cast to its own damage packet, never to the nearest interpolated player.
import { at, dist } from './core.js';
import { assignFour, assignMeteors, assignStrength, meteorSeats } from './dsr-lpdu.js';
import { assignDives, attachBeams } from './dsr-dive.js';
import { waveTimes, diveIndex } from './dsr-placement.js';
export { diveIndex } from './dsr-placement.js';
import { traceComets } from './dsr-comets.js';

const point = (r) => {
  const p = at(r);
  return p?.every(Number.isFinite) && dist(p, [100, 100]) <= 26 ? p : null;
};

export function towerPackets(events) {
  const towers = [];
  for (const e of events) {
    if (e.type !== 'cast') continue;
    const pos = point(e.sourceResources);
    if (!pos || towers.some((t) => e.packetID != null && t.packet === e.packetID)) continue;
    const need = e.abilityGameID >= 26391 && e.abilityGameID <= 26394 ? e.abilityGameID - 26390 : 1;
    towers.push({ at: pos, packet: e.packetID, players: [], need });
  }
  for (const e of events) {
    if (!['calculateddamage', 'damage'].includes(e.type)) continue;
    const pos = point(e.sourceResources);
    const match = towers.filter((t) => e.packetID != null && t.packet != null
      ? t.packet === e.packetID : pos && dist(pos, t.at) < 0.3);
    if (match.length === 1 && !match[0].players.includes(e.targetID)) match[0].players.push(e.targetID);
  }
  return towers;
}

// Twelve o'clock is true north. Inner towers do not count as Prey choices.
export function wallHour([x, y]) {
  if (Math.abs(Math.hypot(x - 100, y - 100) - 18) > 0.8) return null;
  const hour = Math.atan2(x - 100, 100 - y) * 6 / Math.PI;
  if (Math.abs(hour - Math.round(hour)) > 0.12) return null;
  return (Math.round(hour) + 12) % 12 || 12;
}

const separation = (n, s) => 30 * Math.min(Math.abs(n - s), 12 - Math.abs(n - s));

export function meteorChoice(towers, prey) {
  const wall = towers.map((t) => ({ ...t, hour: wallHour(t.at) })).filter((t) => t.hour);
  const options = (order) => order.filter((h) => wall.some((t) => t.hour === h));
  const north = options([12, 1, 11]), south = options([6, 7, 5]);
  // An incomplete snapshot is not sufficient evidence for a forced route.
  const complete = towers.length === 8 && new Set(wall.map((t) => t.hour)).size === wall.length
    && towers.every((t) => wallHour(t.at) || Math.abs(dist(t.at, [100, 100]) - 6) < 0.8)
    && towers.every((t, i) => towers.slice(i + 1).every((u) => dist(t.at, u.at) > 1));
  const pairs = complete ? north.flatMap((n) => south.map((s) => ({ n, s, gap: separation(n, s) }))) : [];
  const best = pairs.sort((a, b) => b.gap - a.gap)[0] ?? null;
  const carriers = [...new Set(prey)];
  const picks = carriers.map((id) => {
    const matches = towers.filter((t) => t.players.includes(id));
    return { id, hour: matches.length === 1 ? wallHour(matches[0].at) : null };
  });
  const n = picks.find((p) => north.includes(p.hour)), s = picks.find((p) => south.includes(p.hour));
  const actual = carriers.length === 2 && n && s ? { n: n.hour, s: s.hour, gap: separation(n.hour, s.hour) } : null;
  return { north, south, picks, actual, best };
}

function summarize(steps, step, failureId, total, casts = step.towers) {
  // An unlogged hit does not prove a miss. An empty tower emits a separate
  // party-wide explosion at the same spot, delayed by ~1.6s or ~2.1s.
  const blast = steps.find((s) => s.aid === failureId && s.ts > step.ts && s.ts - step.ts < 2600);
  const missing = casts.filter((t) => t.players.length < t.need);
  // Some FF Logs helpers reset to the centre before the failure packet.
  // Count reconciliation is only valid for a complete set of tower casts.
  const matched = casts.length === total && blast?.towers.length === missing.length;
  const towers = casts.map((t) => ({ ...t,
    empty: !t.players.length && (matched || !!blast?.towers.some((b) => dist(t.at, b.at) < 0.8)),
  }));
  const death = blast && steps.find((s) => s.ts >= blast.ts && s.ts - blast.ts < 5000
    && s.findings.some((f) => f.sev === 'death' && f.aid === failureId));
  return { step, towers, blast, death, total, occupied: towers.filter((t) => t.players.length).length,
    correctCount: towers.filter((t) => t.players.length === t.need).length };
}

export function towerReview(view, roles, placements = []) {
  const { phase, mech, steps } = view;
  if (phase === 2 && mech === 'strength') {
    const step = steps.find((s) => s.aid === 25567 && s.towers.length);
    if (!step) return null;
    const jump = steps.find((s) => s.aid === 25565);
    const wave = summarize(steps, step, 25568, 6);
    assignStrength(wave.towers, jump?.jumps || [], roles);
    return { type: 'strength', wave, jump };
  }
  if (phase === 2 && mech === 'meteors') {
    const step = steps.find((s) => s.aid === 29564 && s.towers.length);
    if (!step) return null;
    const prey = steps.filter((s) => s.aid === 'draw' || s === step)
      .flatMap((s) => s.rows.filter((r) => r.tags.some((t) => t.sid === 562)).map((r) => r.id));
    const wave = summarize(steps, step, 25568, 8);
    const choice = meteorChoice(wave.towers, prey);
    const team = meteorSeats(roles, [...new Set(prey)]);
    assignMeteors(wave.towers, team, choice.best);
    const next = steps.find((s) => s.aid === 28651 && s.towers.length);
    const second = next && summarize(steps, next, 25568, 8);
    if (second) assignMeteors(second.towers, team, null, true);
    return { type: 'meteors', wave, second, ...choice, ...traceComets(steps, wave.towers, choice.picks) };
  }
  if (phase === 3 && mech === 'towers4') {
    const sets = steps.filter((s) => s.aid >= 26391 && s.aid <= 26394);
    if (!sets.length) return null;
    const towers = sets.flatMap((s) => s.towers);
    assignFour(towers, roles);
    const wave = summarize(steps, sets[0], 26395, 4, towers);
    wave.line = steps.find((s) => s.aid === 26378);
    attachBeams(wave);
    return { type: 'four', wave };
  }
  if (phase !== 3 || mech !== 'dive') return null;
  const draws = steps.filter((s) => s.aid === 'draw');
  const assigned = view.players.map(({ id }) => {
    const tags = draws.flatMap((s) => s.rows.find((r) => r.id === id)?.tags.map((t) => t.sid) || []);
    const number = tags.find((sid) => sid >= 3004 && sid <= 3006);
    const arrow = tags.find((sid) => sid >= 2755 && sid <= 2757);
    return { id, number: number && number - 3003, arrow };
  });
  const waves = waveTimes.map((pt, index) => {
    const step = steps.find((s) => s.aid === 26385 && diveIndex(s.pt) === index);
    const jump = steps.find((s) => [26382, 26383, 26384].includes(s.aid) && Math.abs(pt - s.pt - 6.6) < 1.5);
    const line = steps.find((s) => s.aid === 26378 && !s.casting && Math.abs(s.pt - pt - 7.1) < 1.5);
    return { number: index + 1, divers: assigned.filter((p) => p.number === index + 1),
      jump, line, ...(step && summarize(steps, step, 26395, index === 1 ? 2 : 3)) };
  });
  assignDives(waves, steps, placements);
  for (const w of waves) attachBeams(w);
  return waves.some((w) => w.divers.length || w.step || w.jump) ? { type: 'dive', waves } : null;
}
