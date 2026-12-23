// Easthogg. The facing stored with a jump can lag a last-second turn.
// The vector between the jump and its tower gives the resolved direction.
import { at, dist, facingOf } from './core.js';
import { DIVE_OFFSET, TOWER_RADIUS, towerSpot, measureDrop, jumpVictim, diveFacingOk } from './dsr-placement.js';
export { DIVE_OFFSET, TOWER_RADIUS } from './dsr-placement.js';

const centre = [100, 100];
const degrees = (a) => Math.round(Math.acos(Math.cos(a)) * 180 / Math.PI);
const direction = (from, to) => Math.atan2(to[1] - from[1], to[0] - from[0]);
const sideOf = ([x, y]) => Math.abs(x - 100) >= 4 ? (x < 100 ? 'W' : 'E') : y > 100 ? 'S' : null;
const flank = (arrow) => ({ 2756: 'W', 2757: 'E', 2755: 'S' })[arrow];
export function diveCasts(events, mine, candidates, placements = []) {
  const result = [];
  for (const cast of events.filter((e) => e.type === 'cast')) {
    const plant = cast.abilityGameID === 26382 && cast.packetID != null &&
      placements.find((p) => p.jumpPacket === cast.packetID && p.player);
    const hit = jumpVictim(cast, events, mine, candidates, plant?.at);
    if (!hit) continue;
    const point = at(hit.targetResources);
    if (point?.every(Number.isFinite)) result.push({
      id: hit.targetID, at: point, facing: facingOf(hit.targetResources), estimated: hit !== cast,
    });
  }
  return result.filter((p) => !p.estimated || result.filter((q) => q.id === p.id).length === 1);
}

export function assignDives(waves, steps, placements = []) {
  const flags = steps.find((s) => s.aid === 'draw' && s.rows.some((r) =>
    r.tags.some((t) => [2755, 2756, 2757].includes(t.sid))));
  for (const w of waves) {
    for (const tower of w.towers || []) {
      tower.placement = placements.find((p) => p.number === w.number &&
        (tower.packet != null ? p.packet === tower.packet : dist(tower.at, p.at) < 0.01));
    }
    const arrows = w.divers.some((p) => p.arrow === 2756 || p.arrow === 2757);
    const jumps = steps.filter((s) => s.jumps && w.jump && Math.abs(s.ts - w.jump.ts) < 500)
      .flatMap((s) => s.jumps);
    for (const p of w.divers) {
      const jump = jumps.find((j) => j.id === p.id);
      p.from = jump?.at;
      p.estimated = jump?.estimated;
      const flag = flags?.rows.find((r) => r.id === p.id)?.at;
      const side = flag && sideOf(flag);
      // Re-read the free claims at arrow assignment. This is especially
      // important for the 3s when the pull ends before their jump.
      const claimed = side && (w.number !== 2 || side !== 'S') &&
        (dist(flag, towerSpot(w.number, side)) <= 2 || (w.number === 3 && dist(flag, towerSpot(w.number, side, 10)) <= 2));
      p.side = arrows ? flank(p.arrow) : p.arrow === 2755 ? (claimed && w.number === 3 ? side :
        (jump && sideOf(jump.at)) || (claimed && side) || null) : null;
      if (!jump || !p.arrow) continue;
      const offset = p.arrow === 2755 ? 0 : DIVE_OFFSET;
      const choices = (w.towers || []).filter((t) => t.placement?.player != null ?
        t.placement.player === p.id : Math.abs(dist(t.at, jump.at) - offset) <= 1.2);
      if (choices.length === 1) p.to = choices[0].at;
      if (offset) {
        p.recorded = jump.facing == null ? null : degrees(jump.facing);
        const yaw = p.to ? direction(jump.at, p.to) + (p.arrow === 2757 ? Math.PI : 0) : null;
        p.angle = yaw == null ? null : degrees(yaw);
        p.facingOk = diveFacingOk(w.number, p.arrow, yaw);
      }
    }
    // A flex diver who stayed in the stack can be assigned by exclusion
    // only when the rest of the group has distinct, unambiguous claims.
    const slots = w.number === 2 ? ['E', 'W'] : ['E', 'S', 'W'];
    const unplaced = w.divers.filter((p) => !p.side);
    const open = slots.filter((side) => !w.divers.some((p) => p.side === side));
    if (w.divers.length === slots.length && w.divers.every((p) => p.arrow === 2755)
        && unplaced.length === 1 && open.length === 1) unplaced[0].side = open[0];
    for (const p of w.divers) {
      // The tower covering its LPDU spot is a hint, not a damage rule.
      if (p.side && p.from) p.off = dist(towerSpot(w.number, p.side), p.from) > TOWER_RADIUS;
      if (p.to && w.divers.some((other) => other !== p && other.to === p.to)) {
        for (const other of w.divers.filter((x) => x.to === p.to)) other.to = other.angle = other.facingOk = null;
      }
    }
  }
  for (const w of waves) for (const tower of w.towers || []) {
    const dropper = w.divers.find((p) => p.id === tower.placement?.player || p.to === tower.at);
    if (dropper) {
      tower.dropper = dropper.id;
      tower.estimated = tower.placement?.estimated ?? dropper.estimated;
      const target = ({ 2756: 'E', 2757: 'W' })[dropper.arrow] || dropper.side;
      if (!tower.placement && target) tower.placement = measureDrop(w.number, tower.at, target, dropper.arrow);
      dropper.placement = tower.placement;
      dropper.misplaced = !!tower.placement?.failed;
    }
    if (tower.placement?.failed) {
      // Score the dropper independently of the person covering the tower.
      const target = tower.placement.side;
      const n = w.number === 1 ? 3 : w.number === 2 || target === 'S' ? 1 : 2;
      const group = waves[n - 1].divers;
      const candidates = group.filter((p) => p.side === target);
      tower.claim = group.every((p) => p.arrow === 2755);
      tower.planned = { at: tower.placement.ideal, id: candidates.length === 1 ? candidates[0].id : null };
      continue;
    }
    // Never assign a single soaker to two towers, or ask them to chase a
    // misplaced tower out of bounds. Show the real soak independently.
    const side = tower.placement?.side || sideOf(tower.at);
    if (!side || (w.number === 2 && side === 'S') || (!tower.placement &&
      (dist(tower.at, towerSpot(w.number, side)) > TOWER_RADIUS ||
        w.towers.some((t) => t !== tower && sideOf(t.at) === side && dist(t.at, towerSpot(w.number, side)) <= TOWER_RADIUS)))) continue;
    const line = w.number === 1 ? 3 : w.number === 2 || side === 'S' ? 1 : 2;
    const group = waves[line - 1].divers;
    const owners = group.filter((p) => p.side === side);
    tower.line = line;
    if (owners.length === 1 && group.length === (line === 2 ? 2 : 3)
      && group.every((p) => p.arrow)) {
      tower.expected = [owners[0].id];
      tower.claim = !group.some((p) => p.arrow !== 2755);
    }
  }
}

// Geirskogul locks the closest player as the cast starts. A damage victim
// is never evidence of a bait. If FF Logs targets the helper itself, require
// the closest person to be distinct and aligned with the actual beam.
export function baitAt(ctx, source, angle, start) {
  if (!start) return null;
  if (ctx.mine.has(start.targetID)) return { id: start.targetID, direct: true };
  const people = [];
  for (const id of ctx.players) {
    const w = ctx.where(id, start.timestamp);
    if (!w?.at?.every(Number.isFinite)) continue;
    const death = ctx.deaths.findLast((e) => e.targetID === id && e.timestamp <= start.timestamp);
    if (death && !ctx.taken.some((e) => e.targetID === id && e.timestamp > death.timestamp + 3000
      && e.timestamp <= start.timestamp && e.targetResources?.hitPoints > 0)) continue;
    people.push({ id, at: w.at, distance: dist(source, w.at), est: w.est,
      delta: degrees(direction(source, w.at) - angle) });
  }
  const [first, next] = people.sort((a, b) => a.distance - b.distance);
  if (!first || !next || first.distance > 10 || first.distance < 0.1 ||
    first.delta > (first.est ? 12 : 20) || next.distance - first.distance < 0.5) return null;
  return first;
}

export function beams(ctx, events) {
  const lines = [];
  for (const e of events) {
    if (e.type !== 'cast') continue;
    const from = at(e.sourceResources), angle = facingOf(e.sourceResources);
    if (!from?.every(Number.isFinite) || !Number.isFinite(angle)) continue;
    const start = ctx.ev.casts.find((b) => b.type === 'begincast' && b.abilityGameID === 26378
      && b.sourceID === e.sourceID && (b.sourceInstance ?? 0) === (e.sourceInstance ?? 0)
      && Math.abs(e.timestamp - b.timestamp - 4400) < 500);
    const hits = [...new Set(events.filter((h) => ['damage', 'calculateddamage'].includes(h.type)
      && (e.packetID != null && h.packetID != null ? h.packetID === e.packetID
        : at(h.sourceResources) && dist(at(h.sourceResources), from) < 0.8)).map((h) => h.targetID))];
    lines.push({ from, angle, bait: baitAt(ctx, from, angle, start), start: start?.timestamp, hits,
      deviation: dist(centre, from) < 1 ? null : degrees(direction(centre, from) - angle) });
  }
  return lines;
}

export function attachBeams(wave) {
  for (const beam of wave.line?.beams || []) {
    const match = (wave.towers || []).filter((t) => dist(t.at, beam.from) < 0.8);
    if (match.length === 1) match[0].beam = beam;
  }
}
