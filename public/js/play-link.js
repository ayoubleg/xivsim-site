import { partyOK, TANKS } from './strats/mitsheet/party.js';

// Only forward session details. Analysis parameters and fragments can contain private data.
export function relayFor(page, server) {
  const secure = page.protocol === 'https:';
  if (server) {
    try {
      const relay = new URL(server.includes('://') ? server : (secure ? 'wss://' : 'ws://') + server);
      if ((relay.protocol === 'wss:' || (!secure && relay.protocol === 'ws:')) &&
          !relay.username && !relay.password && !relay.search && !relay.hash && relay.pathname === '/') {
        return relay.origin;
      }
    } catch { /* use the same default as the simulator */ }
  }
  return secure ? 'wss://' + page.host : 'ws://' + page.hostname + ':8787';
}

export function codeOf(text) {
  const s = String(text || '').trim();
  const match = /[?&#](?:join|session|code)=([^&#]*)/i.exec(s);
  const raw = (match ? match[1] : s).replaceAll('-', '');
  return /^[a-z0-9]{4,16}$/i.test(raw) ? raw.toUpperCase() : '';
}

export function playLink(page, language, source = page.search) {
  const input = new URLSearchParams(source);
  const out = new URLSearchParams({ lang: language, server: relayFor(page, input.get('server')) });
  const code = codeOf(input.get('join') || input.get('session') || input.get('code'));
  if (code) out.set('join', code);
  else if (['', '1', 'true'].includes(input.get('host'))) out.set('host', '1');
  // A prepared host link can select the first attempt. A guest always takes
  // the fight and starting point announced by the host.
  if (out.has('host')) {
    for (const key of ['phase', 'mech', 'strat', 'seat', 'start']) {
      const value = input.get(key);
      if (value && /^[a-z0-9_][a-z0-9_.-]{0,63}$/i.test(value)) out.set(key, value);
    }
  }
  const nick = input.get('nick')?.trim();
  if (nick && nick.length <= 20 && !nick.startsWith('--')) out.set('nick', nick);
  if (['public', 'full'].includes(input.get('packs'))) out.set('packs', input.get('packs'));
  if (input.has('pack')) {
    try {
      const pack = new URL(input.get('pack'), page.origin);
      if (pack.origin === page.origin && /^\/files\/[^/]+\.xpk$/i.test(pack.pathname)) out.set('pack', pack.pathname);
    } catch { /* let the lobby choose the archive */ }
  }
  if (input.get('local') === '1') out.set('local', '1');
  return '/play/?' + out;
}

// A guide can be opened on a public server or a private mirror. Resolve its
// own combat archive even if the first catalog entry is the audio add-on.
export function practiceLink(page, language, packs, { fight, phase, mech, strat, seat, tanks, jobs, loose = false }) {
  const source = new URLSearchParams(page.search);
  const links = (packs ?? []).filter(p => !p.audio && p.fight === fight &&
    typeof p.url === 'string' && /^\/files\/[\w.-]+\.xpk$/i.test(p.url));
  const preferPublic = source.get('packs') === 'public';
  const selected = links.find(p => !!p.public === preferPublic) || links[0];
  const q = new URLSearchParams({ lang: language, server: relayFor(page, source.get('server')) });
  if (loose) {
    if (!['dsr', 'tea'].includes(fight)) return playLink(page, language, q);
    q.set('pack', '/packs/' + fight);
  } else if (selected) {
    q.set('pack', selected.url);
    q.set('packs', selected.public ? 'public' : 'full');
  } else if (packs == null && /^[\w-]+$/.test(fight)) {
    // Older development servers can serve files without a catalog.
    q.set('pack', '/files/' + fight + (preferPublic ? '-public' : '') + '.xpk');
  } else {
    return playLink(page, language, q);
  }
  for (const [k,v] of Object.entries({phase, mech, strat, seat})) {
    if (v && /^[\w.-]+$/.test(v) && !v.startsWith('--')) q.set(k, v);
  }
  // Forward only validated job abbreviations from the guide, never URL data.
  if (fight === 'dsr') {
    if (partyOK(jobs)) {
      q.set('jobs', jobs.join('.'));
      q.set('tanks', jobs.slice(0, 2).join('.'));
    } else if (Array.isArray(tanks) && tanks.length === 2 && tanks[0] !== tanks[1] &&
               tanks.every(j => TANKS.includes(j))) q.set('tanks', tanks.join('.'));
  }
  if (source.get('local') === '1') q.set('local', '1');
  return '/play/?' + q;
}

// Only carry a relay override and archive preference when browsing the site.
// A party code, nickname, analysis report or authentication token stays here.
export function siteLink(page, path) {
  const source = new URLSearchParams(page.search);
  const q = new URLSearchParams();
  if (source.has('server')) q.set('server', relayFor(page, source.get('server')));
  if (['public', 'full'].includes(source.get('packs'))) q.set('packs', source.get('packs'));
  return q.size ? path + '?' + q : path;
}
