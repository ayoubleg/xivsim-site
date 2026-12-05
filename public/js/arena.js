// The arena of the log views: the circle, north, and the waymarks of the default strat.
const COLORS = { A: '#e0625c', One: '#e0625c', B: '#e8c552', Two: '#e8c552', C: '#5b8def', Three: '#5b8def', D: '#b06fd8', Four: '#b06fd8' };
const SHORT = { One: '1', Two: '2', Three: '3', Four: '4' };

export function waymarkSvg(fight) {
  const marks = fight.waymarks?.[fight.default_strat]?.marks || Object.values(fight.waymarks || {})[0]?.marks || {};
  let s = '<circle cx="100" cy="100" r="20" fill="var(--panel-2)" stroke="var(--line)" stroke-width="0.3"/>'
    + '<path d="M100 80V120M80 100H120" stroke="var(--line)" stroke-width="0.15"/><text x="100" y="78.6" text-anchor="middle" font-size="2" fill="var(--muted)">N</text>';
  for (const [k, [x, z]] of Object.entries(marks)) {
    s += (SHORT[k] ? `<rect x="${x - 1.1}" y="${z - 1.1}" width="2.2" height="2.2" rx="0.3" fill="none" stroke="${COLORS[k]}" stroke-width="0.3" opacity="0.6"/>` : `<circle cx="${x}" cy="${z}" r="1.2" fill="none" stroke="${COLORS[k]}" stroke-width="0.3" opacity="0.6"/>`)
      + `<text x="${x}" y="${z + 0.6}" text-anchor="middle" font-size="1.7" fill="${COLORS[k]}" opacity="0.7">${SHORT[k] || k}</text>`;
  }
  return s;
}

