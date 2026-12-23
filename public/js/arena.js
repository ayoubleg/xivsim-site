// The phase arena, north, and the selected strat's waymarks.
const COLORS = { A: '#e0625c', One: '#e0625c', B: '#e8c552', Two: '#e8c552', C: '#5b8def', Three: '#5b8def', D: '#b06fd8', Four: '#b06fd8' };
const SHORT = { One: '1', Two: '2', Three: '3', Four: '4' };

const arenaExtent = (arena) => (arena?.shape === 'square' ? arena.half_width : arena?.radius) ?? 20;

/** Group only the simulated destinations. Each bot may stop 0.14 y short,
 * and the reference rounds to tenths of a yalm. Check every pair to avoid
 * turning a line of neighbours into one stack. Keep the individual actors. */
export function groupBotSpots(spots) {
  const groups = [];
  for (const spot of spots) {
    const same = groups.find((list) => list.every(({ at }) =>
      Math.hypot(at[0] - spot.at[0], at[1] - spot.at[1]) <= 0.400001));
    if (same) same.push(spot);
    else groups.push([spot]);
  }
  return groups.map((members) => ({
    members,
    at: [0, 1].map((i) => members.reduce((sum, p) => sum + p.at[i], 0) / members.length),
  }));
}

export function arenaViewBox(arena) {
  const [x, z] = arena?.center ?? [100, 100];
  const extent = arenaExtent(arena) + 4;
  return `${x - extent} ${z - extent} ${2 * extent} ${2 * extent}`;
}

// Job names may move, but never move the logged points. Reserve the dots
// and the north label, then take the nearest free space around each player.
/** Places for the job names, clear of the dots and of each other. `k`: scale of the drawing, `avoid`: other texts already placed. */
export function jobLabels(rows, arena, k = 1, avoid = []) {
  const [cx, cy] = arena?.center ?? [100, 100];
  const limit = arenaExtent(arena) + 4;
  const dots = rows.filter((r) => r.at?.every(Number.isFinite));
  const labels = new Map();
  const blocked = [[cx, cy - limit + 2.6], ...avoid];
  const free = (x, y) => Math.abs(x - cx) < limit - 1.9 && Math.abs(y - cy) < limit - 1
    && !dots.some(({ at }) => Math.abs(at[0] - x) < 3.05 * k && Math.abs(at[1] - y) < 2.15 * k)
    && !blocked.some(([u, v]) => Math.abs(u - x) < 3.95 * k && Math.abs(v - y) < 1.9 * k);
  for (const { id, at: [x, y] } of dots) {
    // Alternate right/left starting just above the dot. Leave an off-map
    // player's label out if no nearby space remains in the view box.
    search: for (let d = 2.25 * k; d <= 12 * k; d += 0.8 * k) {
      for (let i = 0; i < 16; i++) {
        const a = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8;
        const u = x + d * Math.sin(a), v = y - d * Math.cos(a);
        if (!free(u, v)) continue;
        labels.set(id, [u, v]);
        blocked.push([u, v]);
        break search;
      }
    }
  }
  return labels;
}

export function waymarksFor(fight, phase, strat = fight.default_strat) {
  let preset = fight.waymarks?.[strat];
  if (phase) {
    for (const p of fight.phases) {
      preset = fight.waymarks?.[`${strat}_${p.id}`] ?? preset;
      if (p.id === phase.id) break;
    }
  }
  return preset?.marks ?? {};
}

export function waymarkSvg(fight, phase, strat, showNorth = true) {
  const marks = waymarksFor(fight, phase, strat);
  const arena = phase?.arena;
  const [x, z] = arena?.center ?? [100, 100];
  const extent = arenaExtent(arena);
  const left = x - extent, top = z - extent;
  const style = 'fill="var(--panel-2)" stroke="var(--line)" stroke-width="0.3"';
  let s = arena?.shape === 'square'
    ? `<rect x="${left}" y="${top}" width="${2 * extent}" height="${2 * extent}" ${style}/>`
    : `<circle cx="${x}" cy="${z}" r="${extent}" ${style}/>`;
  s += `<path d="M${x} ${top}V${z + extent}M${left} ${z}H${x + extent}" stroke="var(--line)" stroke-width="0.15"/>`;
  if (showNorth) s += `<text x="${x}" y="${top - 1.4}" text-anchor="middle" font-size="2" fill="var(--muted)">N</text>`;
  for (const [k, [x, z]] of Object.entries(marks)) {
    s += (SHORT[k] ? `<rect x="${x - 1.1}" y="${z - 1.1}" width="2.2" height="2.2" rx="0.3" fill="none" stroke="${COLORS[k]}" stroke-width="0.3" opacity="0.6"/>` : `<circle cx="${x}" cy="${z}" r="1.2" fill="none" stroke="${COLORS[k]}" stroke-width="0.3" opacity="0.6"/>`)
      + `<text x="${x}" y="${z + 0.6}" text-anchor="middle" font-size="1.7" fill="${COLORS[k]}" opacity="0.7">${SHORT[k] || k}</text>`;
  }
  return s;
}

