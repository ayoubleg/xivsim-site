// Selection for the analysis page. Report numbers identify pulls only within a report;
// the FF Logs encounter ID determines which pack and reference timeline to use.
import { siteLink } from './play-link.js';

export function supportedPulls(index, pulls) {
  const packs = new Map(index.flatMap((f) => (f.encounters || []).map((id) => [id, f])));
  return pulls.filter((p) => packs.has(p.encounterID)).map((p) => ({ ...p, pack: packs.get(p.encounterID) }));
}

/** Counts by final journal phase. No event fetches and no assumption that a
 * report starting at the checkpoint also played through P1. */
export function reportGroups(fights) {
  const by = new Map([['all', fights]]);
  for (const f of fights) {
    const outcome = f.partySize != null && f.partySize < 8 ? 'partial'
      : f.kill ? 'kill' : f.lastPhase ? String(f.lastPhase) : 'unknown';
    const key = f.pack.id + '/' + outcome;
    if (!by.has(key)) by.set(key, []);
    by.get(key).push(f);
  }
  return by;
}

/** A bare report with several pulls needs a choice. An explicit number must never
 * silently fall back to another pull, even if only one supported fight remains. */
export function selectPull(pulls, requested, selected = null) {
  if (!pulls.length) return { error: 'an.err.nofight' };
  if (requested === 'last') return { pull: pulls.at(-1) };
  const id = requested ?? selected;
  if (id == null) return pulls.length === 1 ? { pull: pulls[0] } : { pick: true };
  const pull = pulls.find((p) => p.id === id);
  return pull ? { pull } : { error: 'an.err.unsupported' };
}

/** Only registered examples may be fetched. Preserve old ?sample=1 links, and
 * accept both ?sample=dsr and the file stem of one particular sample. */
export function selectSample(groups, requested) {
  if (!requested || requested === '1' || requested === 'true') return groups.find((g) => g.samples.length)?.samples[0];
  return groups.find((g) => g.id === requested)?.samples[0]
    || groups.flatMap((g) => g.samples).find((s) => s.file === requested);
}

export function analysisLink(page, source) {
  const url = new URL(siteLink(page, '/analyze.html'), page.origin);
  if (source.sample) {
    url.searchParams.set('sample', source.sample);
    for (const key of ['phase', 'mech', 'role']) if (source[key]) url.searchParams.set(key, source[key]);
  } else {
    url.searchParams.set('report', source.report);
    if (source.fight != null) url.searchParams.set('fight', source.fight);
  }
  return url.pathname + url.search;
}

/** Only send pack keys, role, clock and event. Never include report or player identifiers. */
export function guideLink(page, fight, phase, mech, role, moment) {
  const params = new URLSearchParams({ fight: fight.id, strat: fight.reference.strat, phase: phase.id });
  if (mech) params.set('mech', mech);
  if (role) params.set('role', role);
  if (fight.id === 'dsr' && mech && moment) {
    // An empty tower or an expired Doom is reported after the position was decided.
    // Use the triggering action/status when the guide has a more specific card.
    const target = moment.parts?.flatMap((s) => s.findings || [])[0] ?? moment;
    const id = target.sid && target.expired ? 1000000 + target.sid : target.aid;
    if (Number.isFinite(target.pt)) params.set('at', Math.max(0, target.pt));
    if (Number.isInteger(id) && id > 0) params.set('event', id);
  }
  return siteLink(page, '/strats.html') + '#' + params;
}
