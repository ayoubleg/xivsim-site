// Each calculation is independent of who actually soaked. The seat picker can
// change the LPDU comparison without changing the combat log or its verdicts.
const home = { t1: 0, t2: 2, h1: 3, h2: 1, m1: 3, m2: 1, r1: 0, r2: 2 };
const support = (seat) => /^[th]/.test(seat);
const norm = (a) => (a % 360 + 360) % 360;
const bearing = ([x, y]) => norm(Math.atan2(x - 100, 100 - y) * 180 / Math.PI);
const difference = (a, b) => Math.abs(norm(a - b + 180) - 180);
const party = (roles) => Object.keys(home).map((seat) => ({
  seat, id: Number(Object.keys(roles).find((id) => roles[id] === seat)), card: home[seat],
}));

// The two missing diagonals identify the back of the Strength formation.
// The three leap targets take the nearest rear towers to their actual baits.
// The three unmarked non-tanks can flex among the front towers after the stack.
export function assignStrength(towers, leaps, roles) {
  if (towers.length !== 6 || leaps.length !== 3 || new Set(leaps.map((p) => p.id)).size !== 3) return;
  const centre = [100, 100].map((x, i) => x + towers.reduce((n, t) => n + t.at[i] - x, 0));
  const front = bearing(centre);
  const relative = (t) => difference(bearing(t.at), front);
  const near = towers.filter((t) => relative(t) < 60), back = towers.filter((t) => relative(t) > 75);
  const team = party(roles);
  const group = team.filter((p) => !p.seat.startsWith('t') && !leaps.some((l) => l.id === p.id));
  if (near.length !== 3 || back.length !== 3 || group.length !== 3 || team.some((p) => !Number.isInteger(p.id))) return;
  for (const t of near) t.group = group.map((p) => p.id);
  // Match closest player/spot first, removing both from contention.
  // A collision between two baits must not reserve the same tower twice.
  const taken = new Set();
  const distances = leaps.flatMap((p) => back.map((t) => ({ p, t,
    gap: Math.hypot(t.at[0] - p.at[0], t.at[1] - p.at[1]) })));
  for (const { p, t, gap } of distances.sort((a, b) => a.gap - b.gap || a.p.id - b.p.id)) {
    if (t.expected || taken.has(p.id)) continue;
    taken.add(p.id);
    t.expected = [p.id];
    t.claim = p.estimated || distances.some((d) => d.p.id === p.id && d.t !== t && d.gap < gap + 0.5);
  }
}

// Same homes, clockwise swaps and inner-tower pass as the P2 LPDU pack.
export function meteorSeats(roles, prey) {
  const team = party(roles);
  const marked = team.filter((p) => prey.includes(p.id));
  if (team.some((p) => !Number.isInteger(p.id)) || marked.length !== 2 ||
    support(marked[0].seat) !== support(marked[1].seat)) return [];
  for (const p of team) {
    p.prey = marked.includes(p);
    p.priority = support(p.seat) === support(marked[0].seat);
  }
  for (const p of marked) {
    if (p.card % 2 === 0) continue;
    let dest = (p.card + 1) % 4;
    if (marked.some((o) => o.card === dest)) dest = (dest + 2) % 4;
    const swap = team.find((o) => o.priority && o.card === dest);
    [swap.card, p.card] = [p.card, swap.card];
  }
  return team;
}

export function assignMeteors(towers, team, best, second = false) {
  if (team.length !== 8 || towers.length !== 8 || (!second && !best)) return;
  const inner = [], outer = [[], [], [], []], plan = new Map();
  for (const t of towers) {
    const radius = Math.hypot(t.at[0] - 100, t.at[1] - 100);
    const angle = norm(Math.round(bearing(t.at)));
    if (second) {
      if (Math.abs(radius - 18) > 1 || angle % 45) return;
      const owner = team.find((p) => norm(90 * p.card + (p.prey ? 180 : p.priority ? 0 : 45)) === angle);
      if (!owner) return;
      plan.set(t, owner.id);
    } else if (Math.abs(radius - 6) < 1 && angle % 90 === 45) inner.push({ t, angle });
    else if (Math.abs(radius - 18) < 1 && angle % 30 === 0) outer[Math.round(angle / 90) % 4].push({ t, angle });
    else return;
  }
  if (!second) {
    const free = [];
    for (const [card, list] of outer.entries()) {
      if (!list.length || list.length > 2) return;
      const axis = 90 * card;
      list.sort((a, b) => difference(a.angle, axis) - difference(b.angle, axis) ||
        norm(a.angle - axis) - norm(b.angle - axis));
      const main = card % 2 ? list[0] : list.find((x) => x.angle === norm((card ? best.s : best.n) * 30));
      if (!main) return;
      const members = team.filter((p) => p.card === card);
      plan.set(main.t, members.find((p) => p.priority).id);
      const other = members.find((p) => !p.priority);
      if (list.length === 2) plan.set(list.find((x) => x !== main).t, other.id);
      else free.push(other);
    }
    if (free.length !== inner.length) return;
    while (free.length) {
      const { p, slot } = free.flatMap((p) => inner.map((slot) => ({ p, slot,
        cw: norm(slot.angle - 90 * p.card) }))).sort((a, b) => a.cw - b.cw)[0];
      plan.set(slot.t, p.id);
      free.splice(free.indexOf(p), 1);
      inner.splice(inner.indexOf(slot), 1);
    }
  }
  if (new Set(plan.values()).size === 8) for (const [tower, id] of plan) tower.expected = [id];
}

// NE, SE, SW, NW. Ranged and healers hold. The partners of solo
// towers fill missing seats clockwise, counterclockwise, then across.
export function assignFour(towers, roles) {
  const seats = [['r1', 't1'], ['h2', 'm2'], ['r2', 't2'], ['h1', 'm1']];
  const team = party(roles);
  const indexed = seats.map((_, i) => towers.find((t) => difference(bearing(t.at), 45 + i * 90) < 12));
  if (team.some((p) => !Number.isInteger(p.id)) || towers.length !== 4 || indexed.some((t) => !t) ||
    towers.reduce((sum, t) => sum + t.need, 0) !== 8) return;
  const id = (seat) => team.find((p) => p.seat === seat).id;
  indexed.forEach((t, i) => {
    t.expected = seats[i].slice(0, t.need).map(id);
  });
  indexed.forEach((t, i) => {
    if (t.need !== 1) return;
    const next = [1, 3, 2].map((k) => indexed[(i + k) % 4]).find((u) => u.expected.length < u.need);
    next.expected.push(id(seats[i][1]));
  });
}
