// FF Logs v2 client of the analysis page. The browser never talks to fflogs.com: the token endpoint refuses browser
// calls (CORS, https://www.fflogs.com/api/docs), so every query goes to this site's relay (POST /api/fflogs) with the
// user's own client id and secret in two headers. They are kept in this browser only (localStorage, or sessionStorage
// when "remember" is off), never in the page address, never in the repository. Without them the relay uses the
// server's key when it has one (local tests).
//
// Only the public API (/api/v2/client, client credentials) is used: private reports and archived reports are not
// readable this way (FF Logs answers "This report has been archived" for old reports).

const KEY_ID = 'xivsim.fflogs.clientId';
const KEY_SECRET = 'xivsim.fflogs.clientSecret';
const CACHE = 'xivsim-fflogs-6';

/** { code, fight } from a report link or a bare code; fight = a number, 'last' or null. null when it is not one. */
export function parseReportLink(text) {
  const s = String(text || '').trim();
  let code = null;
  let rest = '';
  const bare = s.match(/^(a:)?[A-Za-z0-9]{16}$/);
  if (bare) code = s;
  else {
    const m = s.match(/^https?:\/\/(?:[a-z]{2}\.|www\.)?fflogs\.com\/reports\/((?:a:)?[A-Za-z0-9]{16})\/?(.*)$/i);
    if (!m) return null;
    code = m[1];
    rest = m[2];
  }
  const f = rest.match(/[#?&]fight=(\d+|last)/);
  return { code, fight: f ? (f[1] === 'last' ? 'last' : parseInt(f[1], 10)) : null };
}

const hasStorage = typeof localStorage !== 'undefined';
export function storedKey() {
  if (!hasStorage) return null;
  const id = localStorage.getItem(KEY_ID) || sessionStorage.getItem(KEY_ID);
  const secret = localStorage.getItem(KEY_SECRET) || sessionStorage.getItem(KEY_SECRET);
  return id && secret ? { id, secret, remembered: !!localStorage.getItem(KEY_ID) } : null;
}
export function saveKey(id, secret, remember) {
  forgetKey();
  const s = remember ? localStorage : sessionStorage;
  s.setItem(KEY_ID, id.trim());
  s.setItem(KEY_SECRET, secret.trim());
}
export function forgetKey() {
  for (const s of [localStorage, sessionStorage]) { s.removeItem(KEY_ID); s.removeItem(KEY_SECRET); }
}

export class FFLogsError extends Error {
  constructor(kind, detail) { super(detail || kind); this.kind = kind; }
}

/** One GraphQL query through the relay. Throws FFLogsError: no_key | auth | rate | archived | not_found | network | api. */
export async function query(q, variables) {
  const headers = { 'Content-Type': 'application/json' };
  const key = storedKey();
  if (key) { headers['X-FFLogs-Client-Id'] = key.id; headers['X-FFLogs-Client-Secret'] = key.secret; }
  let r;
  try {
    r = await fetch('/api/fflogs', { method: 'POST', headers, body: JSON.stringify({ query: q, variables }) });
  } catch (e) { throw new FFLogsError('network', String(e)); }
  let doc = null;
  try { doc = await r.json(); } catch (_) { /* handled below */ }
  if (r.status === 400 && doc?.error === 'no_key') throw new FFLogsError('no_key');
  if (r.status === 401) throw new FFLogsError('auth');
  if (r.status === 429) throw new FFLogsError('rate');
  if (!r.ok || !doc) throw new FFLogsError('network', `HTTP ${r.status}`);
  if (doc.errors?.length) {
    const msg = doc.errors.map((e) => e.message).join(' ');
    if (/archived/i.test(msg)) throw new FFLogsError('archived', msg);
    if (/does not exist|not found|permission/i.test(msg)) throw new FFLogsError('not_found', msg);
    if (/too many|rate limit|points/i.test(msg)) throw new FFLogsError('rate', msg);
    throw new FFLogsError('api', msg);
  }
  return doc.data;
}

/** Points of the key: { limitPerHour, pointsSpentThisHour, pointsResetIn } (also proves the key works). */
export async function rateLimit() {
  return (await query('{ rateLimitData { limitPerHour pointsSpentThisHour pointsResetIn } }')).rateLimitData;
}

/** The fights of a report (boss pulls only) and its title. */
export async function reportFights(code) {
  const d = await query(`query($c:String!){ reportData { report(code:$c) { title startTime
    fights { id name encounterID startTime endTime kill fightPercentage lastPhase inProgress friendlyPlayers }
    masterData { actors { id type subType } } } } }`, { c: code });
  const rep = d.reportData?.report;
  if (!rep) throw new FFLogsError('not_found');
  const players = new Set(rep.masterData?.actors?.filter((p) => p.type === 'Player' && p.subType
    && !['Unknown', 'LimitBreak'].includes(p.subType)).map((p) => p.id));
  const fights = (rep.fights || []).filter((f) => f.encounterID).map((f) => ({
    ...f, partySize: players.size && f.friendlyPlayers?.length
      ? new Set(f.friendlyPlayers.filter((id) => players.has(id))).size : null,
  }));
  return { title: rep.title, startTime: rep.startTime, fights };
}

// `own` = the players' casts: they carry the position of the caster, the best track of where somebody stood
const EVENT_SETS = [['casts', 'Casts', 'Enemies'], ['own', 'Casts', 'Friendlies'], ['heals', 'Healing', 'Friendlies'], ['damage', 'DamageTaken', 'Friendlies'], ['debuffs', 'Debuffs', 'Friendlies'], ['deaths', 'Deaths', 'Friendlies'], ['edmg', 'DamageDone', 'Friendlies']];

/**
 * One pull in the shape analysis.js reads. A finished fight never changes, so it is kept in the browser's Cache API
 * (FF Logs asks API users to cache finished fights): a second analysis of the same pull costs no point.
 * `progress(done, total)` is called as the pages arrive. Cost seen on a 14 min kill: about 12 points of 3600 an hour.
 */
export async function fetchPull(code, fightId, progress = () => {}) {
  const cacheUrl = `/__fflogs/${encodeURIComponent(code)}/${fightId}`;
  const cache = typeof caches !== 'undefined' ? await caches.open(CACHE).catch(() => null) : null;
  if (cache) {
    const hit = await cache.match(cacheUrl);
    if (hit) return { ...(await hit.json()), cached: true };
  }
  const total = EVENT_SETS.length + 1;
  const d = await query(`query($c:String!,$f:[Int]){ reportData { report(code:$c) { title
    fights(fightIDs:$f){ id name encounterID startTime endTime kill fightPercentage lastPhase inProgress friendlyPlayers phaseTransitions { id startTime } }
    masterData { actors { id gameID name type subType petOwner } abilities { gameID name } } } } }`, { c: code, f: [fightId] });
  const rep = d.reportData?.report;
  const fight = rep?.fights?.[0];
  if (!fight) throw new FFLogsError('not_found');
  progress(1, total);
  const events = {};
  let done = 1;
  for (const [key, dataType, hostility] of EVENT_SETS) {
    const list = [];
    let start = fight.startTime;
    for (let page = 0; start !== null && start !== undefined && page < 40; page++) {
      const r = await query(`query($c:String!,$f:[Int],$s:Float,$e:Float,$dt:EventDataType,$h:HostilityType){ reportData { report(code:$c) {
        events(fightIDs:$f,startTime:$s,endTime:$e,dataType:$dt,hostilityType:$h,includeResources:true,limit:10000){ data nextPageTimestamp } } } }`,
        { c: code, f: [fightId], s: start, e: fight.endTime, dt: dataType, h: hostility });
      const ev = r.reportData.report.events;
      list.push(...(ev.data || []));
      start = ev.nextPageTimestamp;
    }
    events[key] = list;
    progress(++done, total);
  }
  // TEA P3: FF Logs leaves the Steam Chakrams' casts (18517) out of the enemy casts; they are only in "All", asked for
  // the few seconds after the Void of Repentance (18534) of the Wormhole
  const hole = events.casts.find((e) => e.abilityGameID === 18534 && e.type === 'cast');
  if (hole) {
    const r = await query(`query($c:String!,$f:[Int],$s:Float,$e:Float){ reportData { report(code:$c) {
      events(fightIDs:$f,startTime:$s,endTime:$e,dataType:All,hostilityType:Enemies,includeResources:true,limit:10000){ data } } } }`,
      { c: code, f: [fightId], s: hole.timestamp, e: Math.min(hole.timestamp + 12000, fight.endTime) });
    events.chakrams = (r.reportData.report.events.data || []).filter((e) => e.abilityGameID === 18517);
  }
  const pull = {
    format: 'xivsim-fflogs-pull-1',
    meta: { sample: false, code, fightId, title: rep.title },
    fight,
    actors: rep.masterData.actors,
    players: fight.friendlyPlayers || [],
    abilities: rep.masterData.abilities,
    events,
  };
  if (cache && !fight.inProgress) {
    cache.put(cacheUrl, new Response(JSON.stringify(pull), { headers: { 'Content-Type': 'application/json' } })).catch(() => {});
  }
  return pull;
}

/** Forgets every cached pull of this browser. */
export async function clearCache() {
  if (typeof caches !== 'undefined') await caches.delete(CACHE);
}
