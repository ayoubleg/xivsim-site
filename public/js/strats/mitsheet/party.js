// The same role keys as DSR in the pack. M2 can, for example, be the second
// caster. Never infer a job from a character's appearance or an FF Logs report.
export const SLOTS = ['t1', 't2', 'h1', 'h2', 'm1', 'm2', 'r1', 'r2'];
export const ROLES = ['MT', 'OT', 'H1', 'H2', 'M1', 'M2', 'R1', 'R2'];
export const JOBS = {
  WAR: 21, PLD: 19, DRK: 32, GNB: 37, WHM: 24, AST: 33, SCH: 28, SGE: 40,
  MNK: 20, DRG: 22, NIN: 30, SAM: 34, RPR: 39, VPR: 41,
  BRD: 23, MCH: 31, DNC: 38, BLM: 25, SMN: 27, RDM: 35, PCT: 42,
};
export const TANKS = Object.keys(JOBS).slice(0, 4);
export const HEALS = Object.keys(JOBS).slice(4, 8);
export const MELEE = Object.keys(JOBS).slice(8, 14);
export const RANGED = ['BRD', 'MCH', 'DNC'];
export const MAGIC = ['BLM', 'SMN', 'RDM', 'PCT'];
export const DPS = [...MELEE, ...RANGED, ...MAGIC];
export const BASE = ['WAR', 'GNB', 'AST', 'SGE', 'DRG', 'VPR', 'MCH', 'PCT'];
export const available = i => i < 2 ? TANKS : i < 4 ? HEALS : DPS;
export const kind = i => i < 2 ? 'tank' : i < 4 ? 'healer' : 'dps';
export const partyOK = p => Array.isArray(p) && p.length === 8 && new Set(p).size === 8 && p.every((job, i) => available(i).includes(job));
export const PHASES = ['p1', 'p2', 'p3', 'p4', 'intermission', 'p5', 'p6', 'p7'];
export const tag = p => p === 'intermission' ? 'P4.5' : p.toUpperCase();

// Exchanging two jobs should never require a throwaway third choice.
export function changeJob(party, i, job) {
  if (!SLOTS[i] || !available(i).includes(job)) return party;
  const next = [...party], previous = next.indexOf(job);
  if (previous !== -1) next[previous] = next[i];
  next[i] = job;
  return next;
}

const variants = {
  rep: ['auto', 't1', 't2'], sch: ['tamir', 'compact'], ast: ['late', 'early'],
  ranged: ['am1', 'giga1'], dismantle: ['am2', 'am1', 'giga1'], stack: ['stack2', 'autos'],
};
export function settings(input = {}) {
  const options = { party: [...(partyOK(input.party) ? input.party : BASE)] };
  options.slot = SLOTS.includes(input.slot) ? input.slot : 't1';
  options.phase = PHASES.includes(input.phase) ? input.phase : 'all';
  for (const [k, vs] of Object.entries(variants)) options[k] = vs.includes(input[k]) ? input[k] : vs[0];
  return options;
}

export function readSheet(params, saved = {}) {
  const q = { ...saved };
  if (params.has('party')) q.party = params.get('party').split('.').map(j => j.toUpperCase());
  if (params.has('role')) q.slot = params.get('role');
  q.phase = params.get('focus');
  for (const k of Object.keys(variants)) {
    if (params.has(k) || params.has('party')) q[k] = params.get(k);
  }
  return settings(q);
}

export function sheetParams(state) {
  const s = settings(state);
  const p = new URLSearchParams({ fight: 'dsr', strat: 'lpdu', view: 'mitsheet', role: s.slot, party: s.party.join('.') });
  if (s.phase !== 'all') p.set('focus', s.phase);
  for (const [k, vs] of Object.entries(variants)) if (s[k] !== vs[0]) p.set(k, s[k]);
  return p;
}

// Tanks agree on their Reprisal tracks. Auto is a suggestion, not a rule
// about which of MT / OT owns a raidwide.
export const lbPriority = ['WAR', 'DRK', 'PLD', 'GNB'];
export const plumePriority = ['GNB', 'DRK', 'WAR', 'PLD'];
export const tankBy = (party, order) => order.indexOf(party[0]) < order.indexOf(party[1]) ? 0 : 1;
export const reprisalA = s => s.rep === 'auto' ? tankBy(s.party, lbPriority) : SLOTS.indexOf(s.rep);

export function assignments(party) {
  const war = party.slice(0, 2).indexOf('WAR');
  const first = tankBy(party, lbPriority);
  const second = party[first] === 'DRK' ? first : 1 - first;
  return {
    war, opener: war < 0 ? 0 : war, p2Heel: war < 0 ? 0 : 1 - war,
    first, firstSlashes: war < 0 ? 1 - first : first, second, secondSlashes: 1 - second,
    lb: tankBy(party, lbPriority), middle: tankBy(party, plumePriority),
  };
}
