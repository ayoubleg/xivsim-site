import { at, dist } from './core.js';

// Holy Comet locks its centre before its damage. Record the centre from
// the helper, never from a player's later position. The pack clears the
// comets on Thordan's return (after the knockback and the second towers).
export const COMET_SPACING = 5;
const centre = [100, 100];
export function cometPoints(events) {
  return events.filter((e) => e.type === 'cast').map((e) => ({
    at: at(e.sourceResources),
    source: e.sourceInstance == null ? null : `${e.sourceID}/${e.sourceInstance}`,
  })).filter(({ at: p }) => p?.every(Number.isFinite) && dist(centre, p) > 0.1 && dist(centre, p) <= 22);
}

export function traceComets(steps, towers, picks) {
  const drops = [], impacts = [];
  const carriers = picks.map(({ id }) => ({ id, at: towers.find((t) => t.players.includes(id))?.at }));
  const first = steps.find((x) => x.aid === 29564);
  const paths = new Map();
  for (const s of steps) {
    if (s.aid === 25577) {
      const n = Math.round((s.ts - first.ts) / 1420);
      const wave = [];
      for (const { at: p, source } of s.cometPoints) {
        const near = carriers.filter((c) => c.at && dist(c.at, p) < (n === 1 ? 6 : 12));
        const owner = near.length === 1 ? near[0] : null;
        wave.push({ at: p, source, n, step: s, player: owner?.id });
      }
      for (const drop of wave) {
        if (drop.player && wave.filter((d) => d.player === drop.player).length === 1) {
          const last = paths.get(drop.player);
          if (last && last.n === n - 1) drop.previous = last;
          paths.set(drop.player, drop);
        }
      }
      drops.push(...wave.map((d) => paths.get(d.player) === d ? d : { ...d, player: null }));
      for (const c of carriers) c.at = paths.get(c.id)?.step === s ? paths.get(c.id).at : null;
    }
    if (s.aid === 25578) {
      // Only pair two distinct, observed drops if both origins reappear
      // in the actual Holy Impact. A placeholder at 100,100 is common on wipes.
      const observed = [];
      for (const p of s.cometPoints) {
        const found = drops.filter((d) => (!p.source || !d.source || p.source === d.source) && dist(p.at, d.at) < 0.4);
        if (found.length === 1 && !observed.includes(found[0])) observed.push(found[0]);
      }
      observed.sort((a, b) => a.n - b.n);
      const pairs = [];
      for (const [i, a] of observed.entries()) for (const b of observed.slice(i + 1)) {
        const gap = dist(a.at, b.at);
        // After a KO the log can repeat exactly the same coordinates on
        // multiple helpers. Keep real stationary runs, not a guessed 0→0 pair.
        if (gap < 0.01 && (!a.player || !b.player)) continue;
        if (gap < COMET_SPACING && Math.abs(s.ts - b.step.ts - 2100) < 450) {
          pairs.push({ a, b, gap, step: s });
        }
      }
      // Several helpers may report the same position after a wipe. Do not
      // expand an ambiguous multi-hit into every mathematical combination.
      for (const pair of pairs) if (!pairs.some((o) => o !== pair &&
        [o.a, o.b].some((d) => d === pair.a || d === pair.b))) impacts.push(pair);
    }
  }
  return { drops, impacts };
}
