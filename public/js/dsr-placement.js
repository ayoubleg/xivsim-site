// Dive from Grace. A tower can be occupied and still be a bad drop.
// Use resolved Darkdragon Dive centres. Helper positions at the jump can
// still be off the arena. Only the jump's target identifies the dropper.
export const TOWER_RADIUS = 5, DIVE_OFFSET = 14, WHEEL_RADIUS = 8;
export const ODD_RADIUS = 6.7, EVEN_RADIUS = 10;
export const waveTimes = [36.93, 46.97, 57.95];
export const diveIndex = (pt) => waveTimes.findIndex((t) => Math.abs(pt - t) < 1.5);
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const sides = (number) => number === 2 ? ['W', 'E'] : ['W', 'E', 'S'];
const compass = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export const sector = ([x, y]) => Math.hypot(x - 100, y - 100) < 1 ? 'C'
  : compass[(Math.round(Math.atan2(x - 100, 100 - y) * 4 / Math.PI) + 8) % 8];

export function towerSpot(number, side, radius = number === 2 ? Math.SQRT1_2 * EVEN_RADIUS : ODD_RADIUS) {
  return [100 + ({ E: radius, W: -radius, S: 0 })[side],
    number === 2 ? 100 - radius : side === 'S' ? 100 + radius : 100];
}

export function measureDrop(number, at, side, arrow) {
  const ideal = towerSpot(number, side);
  // A forward jump from W and a backward jump from E shift 14 y along X.
  // This is the landing point, not the initial position of the jumper.
  if (arrow === 2756 || arrow === 2757) {
    ideal[0] = 200 - ideal[0] + (arrow === 2756 ? DIVE_OFFSET : -DIVE_OFFSET);
  }
  const expected = number === 2 ? 'N' + side : side;
  const actual = sector(at), gap = distance(at, ideal), radius = distance(at, [100, 100]);
  // At tangency there is no usable area on the far side of the wheel.
  const inside = number === 2 ? null : radius - TOWER_RADIUS < WHEEL_RADIUS;
  const outside = number === 2 ? null : radius + TOWER_RADIUS > WHEEL_RADIUS;
  const failed = actual !== expected || gap > TOWER_RADIUS || inside === false || outside === false;
  return { number, at, side, ideal, expected, actual, gap, radius, inside, outside, failed };
}

// Isolate facing from positioning. Project the player's direction from the
// correct jump spot. The actual tower is still scored at its logged location.
export function diveFacingOk(number, arrow, angle) {
  if ((arrow !== 2756 && arrow !== 2757) || !Number.isFinite(angle)) return null;
  const forward = arrow === 2756, shift = forward ? DIVE_OFFSET : -DIVE_OFFSET;
  const [x, z] = towerSpot(number, forward ? 'W' : 'E');
  const projected = [x + shift * Math.cos(angle), z + shift * Math.sin(angle)];
  return !measureDrop(number, projected, forward ? 'E' : 'W', arrow).failed;
}

// Unmarked groups claim their sides freely. Match the set once so two
// drops in one lane cannot both get credit for that lane. Never manufacture
// a missing tower if the pull stopped early.
export function gradeDrops(number, drops, arrows = drops.some((d) => [2756, 2757].includes(d.arrow))) {
  let best;
  const place = (open, plan, misses, gap) => {
    const d = drops[plan.length];
    if (!d) {
      if (!best || misses < best.misses || (misses === best.misses && gap < best.gap)) best = { plan, misses, gap };
      return;
    }
    const forced = arrows && ({ 2756: 'E', 2757: 'W', 2755: 'S' })[d.arrow];
    for (const side of open) {
      if (forced && forced !== side) continue;
      const p = measureDrop(number, d.at, side, d.arrow);
      place(open.filter((s) => s !== side), [...plan, p], misses + Number(p.failed), gap + p.gap);
    }
  };
  place(sides(number), [], 0, 0);
  return best?.plan || [];
}

export function jumpVictim(cast, events, mine, candidates, plantedAt = null) {
  if (mine.has(cast.targetID)) return cast;
  if (cast.packetID == null || !candidates?.size) return null;
  let possible = events.filter((e) => e.packetID === cast.packetID && candidates.has(e.targetID)
    && (e.type === 'damage' || e.type === 'calculateddamage'));
  // With no directional arrow the tower stays at the jump. A multi-hit
  // packet can still identify it when one marked target is at that point
  // and every other marked target is clearly farther away at the snapshot.
  if (plantedAt && new Set(possible.map((e) => e.targetID)).size > 1) {
    const snapshot = possible.filter((e) => e.type === 'calculateddamage');
    if (new Set(snapshot.map((e) => e.targetID)).size !== new Set(possible.map((e) => e.targetID)).size) return null;
    const gaps = snapshot.map((e) => Math.hypot(e.targetResources?.x / 100 - plantedAt[0],
      e.targetResources?.y / 100 - plantedAt[1]));
    if (gaps.some((d) => !Number.isFinite(d) || (d > 1.2 && d < 2))) return null;
    possible = snapshot.filter((e, i) => gaps[i] <= 1.2);
  }
  if (new Set(possible.map((e) => e.targetID)).size !== 1) return null;
  return possible.find((e) => e.type === 'calculateddamage') || possible[0];
}

export function divePlacements(events, mine, locate, pos) {
  const casts = (events.casts || []).filter((e) => e.type === 'cast' && e.abilityGameID >= 26382 && e.abilityGameID <= 26385);
  if (!casts.length) return [];
  const checks = [];
  for (const index of waveTimes.keys()) {
    const towers = casts.filter((e) => {
      if (e.abilityGameID !== 26385) return false;
      const where = locate(e.timestamp);
      return where.phase === 3 && diveIndex(where.pt) === index;
    });
    if (!towers.length) continue;
    const jumps = casts.filter((e) => e.abilityGameID !== 26385
      && Math.abs(towers[0].timestamp - e.timestamp - 6600) < 600);
    const candidates = new Set((events.debuffs || []).filter((e) => e.type === 'applydebuff'
      && e.abilityGameID === 1003004 + index && mine.has(e.targetID)).map((e) => e.targetID));
    const drops = [];
    for (const tower of towers) {
      const at = pos(tower.sourceResources);
      if (!at || distance(at, [100, 100]) > 26 ||
        (tower.packetID != null && drops.some((d) => d.packet === tower.packetID))) continue;
      const linked = jumps.filter((j) => j.sourceID === tower.sourceID &&
        (j.sourceInstance ?? 0) === (tower.sourceInstance ?? 0));
      const jump = linked.length === 1 ? linked[0] : null;
      const arrow = jump && jump.abilityGameID - 26382 + 2755;
      const victim = jump && jumpVictim(jump, events.damage || [], mine, candidates, arrow === 2755 ? at : null);
      const from = pos(victim?.targetResources);
      const consistent = !from || Math.abs(distance(from, at) - (arrow === 2755 ? 0 : DIVE_OFFSET)) <= 1.2;
      drops.push({ at, arrow, packet: tower.packetID, jumpPacket: jump?.packetID, ts: jump?.timestamp ?? tower.timestamp,
        aid: jump?.abilityGameID ?? 26385, player: consistent ? victim?.targetID ?? null : null,
        estimated: !!victim && victim !== jump });
    }
    const ambiguous = new Set(drops.filter((d) => d.player && drops.some((o) => d !== o && d.player === o.player))
      .map((d) => d.player));
    for (const d of drops) if (ambiguous.has(d.player)) d.player = null;
    const plan = gradeDrops(index + 1, drops, jumps.some((j) => j.abilityGameID !== 26382));
    plan.forEach((p, i) => checks.push({ ...drops[i], ...p }));
  }
  return checks;
}
