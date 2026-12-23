import test from 'node:test';
import assert from 'node:assert/strict';
import { codeOf, playLink, practiceLink, siteLink } from '../public/js/play-link.js';

test('pasted invitations and navigation use the same normalized session code', () => {
  for (const key of ['join', 'session', 'code']) {
    const url = new URL('https://site.test/play/?' + key + '=ab12-cd34&lang=en');
    assert.equal(codeOf(url.href), 'AB12CD34');
    assert.equal(new URL(playLink(url, 'en'), url).searchParams.get('join'), codeOf(url.href));
  }
  for (const value of ['----', 'a--b', 'ABCD!', 'ABCD E']) {
    const page = new URL('https://site.test/?join=' + encodeURIComponent(value));
    assert.equal(codeOf(page.href), '');
    assert.ok(!playLink(page, 'en').includes('join='));
  }
});

test('Play goes straight to the lobby with the page relay and language', () => {
  const page = new URL('https://sim.test:8443/docs.html?report=private#token=private');
  assert.equal(playLink(page, 'fr'), '/play/?lang=fr&server=wss%3A%2F%2Fsim.test%3A8443');
  assert.equal(playLink(new URL('http://localhost:9000/?host=1'), 'en'), '/play/?lang=en&server=ws%3A%2F%2Flocalhost%3A8787&host=1');
});

test('invitation wins over host and preserves server, nickname and same-site pack', () => {
  const page = new URL('https://site.test/?host=1&session=ab12-cd34&server=wss%3A%2F%2Frelay.test&pack=%2Ffiles%2Ftea.xpk&nick=Le+Chat&local=1');
  const q = new URL(playLink(page, 'fr'), page).searchParams;
  assert.deepEqual(Object.fromEntries(q), { lang:'fr', server:'wss://relay.test', join:'AB12CD34', nick:'Le Chat', pack:'/files/tea.xpk', local:'1' });
});

test('links never carry credentials, foreign packs or insecure relays on HTTPS', () => {
  for (const server of ['ws://relay.test','wss://me:password@relay.test', 'https://other.test','wss://relay.test/?token=secret']) {
    const page = new URL('https://site.test/?pack=//other.test/files/tea.xpk&server=' + encodeURIComponent(server));
    assert.equal(playLink(page, 'en'), '/play/?lang=en&server=wss%3A%2F%2Fsite.test');
  }
});

test('only an explicit host link can choose the starting fight and seat', () => {
  for (const who of ['host=1', 'join=abcd', 'report=abc']) {
    const page = new URL('https://site.test/?' + who + '&phase=p3&strat=lpdu&seat=h1&start=--help&mech=x%20y');
    const q = new URL(playLink(page, 'fr'), page).searchParams;
    for (const key of ['phase','strat','seat']) assert.equal(q.has(key), who === 'host=1');
    assert.ok(!q.has('mech') && !q.has('start'));
  }
});

const packs = [
  { fight: 'tea', url: '/files/tea-public.xpk', public: true },
  { fight: 'dsr', url: '/files/dsr-audio.xpk', public: false, audio: true },
  { fight: 'dsr', url: '/files/dsr-public.xpk', public: true },
  { fight: 'dsr', url: '/files/dsr.xpk', public: false },
];
const practice = {fight:'tea',phase:'p2',mech:'j_kick',strat:'lpdu',seat:'h2'};

test('public practice links keep the selected mechanic using the static fight directory', () => {
  const page = new URL('https://sim.test/strats.html?packs=full');
  for (const fight of ['tea', 'dsr']) {
    const url = new URL(practiceLink(page, 'fr', [], { ...practice, fight, loose:true }), page);
    assert.equal(url.searchParams.get('pack'), '/packs/' + fight);
    assert.equal(url.searchParams.get('mech'), practice.mech);
    assert.equal(url.searchParams.has('packs'), false);
  }
});

test('a practice link uses the public archive when it is the only one available', () => {
  const page = new URL('http://127.0.0.1:8183/strats.html?server=ws://127.0.0.1:9120&join=AAAA&local=1');
  const q = new URL(practiceLink(page, 'fr', packs, practice), page);
  assert.equal(q.pathname, '/play/');
  assert.deepEqual(Object.fromEntries(q.searchParams), {
    lang:'fr', server:'ws://127.0.0.1:9120', pack:'/files/tea-public.xpk', packs:'public',
    phase:'p2', mech:'j_kick', strat:'lpdu', seat:'h2', local:'1',
  });
});

test('practice uses this catalog’s combat archive and respects edition preference', () => {
  const forDsr = (params, catalog = packs) => {
    const page = new URL('https://sim.test/strats.html?' + params);
    return new URL(practiceLink(page, 'de', catalog, { ...practice, fight:'dsr' }), page).searchParams;
  };
  assert.equal(forDsr('').get('pack'), '/files/dsr.xpk');
  assert.equal(forDsr('packs=public').get('pack'), '/files/dsr-public.xpk');
  assert.equal(forDsr('packs=public', null).get('pack'), '/files/dsr-public.xpk');
  for (const url of ['//evil.test/files/dsr.xpk', '/files/a/../../data/tea.xpk', '/files/p.xpk?token=x']) {
    const q = forDsr('', [{fight:'dsr',url}]);
    assert.deepEqual([...q.keys()], ['lang','server']);
  }
});

test('DSR practice carries only a valid MT and OT pair from the selected sheet', () => {
  const page = new URL('https://sim.test/strats.html?party=private&tanks=bad');
  const query = (tanks, fight = 'dsr') => new URL(practiceLink(page, 'fr', packs, { ...practice, fight, tanks }), page).searchParams;
  assert.equal(query(['PLD', 'WAR']).get('tanks'), 'PLD.WAR');
  assert.equal(query(['PLD', 'WAR']).has('party'), false);
  assert.equal(query(['WAR', 'GNB'], 'tea').has('tanks'), false);
  for (const pair of [null, ['DRK'], ['WAR', 'WAR'], ['GNB','PCT'], ['DRK', 'PLD', 'SGE']]) {
    assert.equal(query(pair).has('tanks'), false);
  }
});

test('DSR practice keeps the flex jobs chosen on the sheet and ignores unvalidated URL fields', () => {
  const page = new URL('https://sim.test/strats.html?party=private&jobs=private');
  const query = jobs => new URL(practiceLink(page, 'fr', packs, { ...practice, fight:'dsr', jobs }), page).searchParams;
  const party = ['GNB','WAR','WHM','SCH','NIN','RDM','VPR','DNC'];
  assert.equal(query(party).get('jobs'), party.join('.'));
  assert.equal(query(party).get('tanks'), 'GNB.WAR');
  for (const jobs of [null, party.slice(2), [...party.slice(0,7),'WAR'], [...party.slice(0,7),'--seat']]) {
    assert.equal(query(jobs).has('jobs'), false);
  }
});

test('site navigation keeps the relay override without leaking a session or report', () => {
  const page = new URL('https://site.test/?server=wss://relay.test&packs=public&nick=Name&join=ABCD&report=private#token=private');
  assert.equal(siteLink(page, '/docs.html'), '/docs.html?server=wss%3A%2F%2Frelay.test&packs=public');
  assert.equal(siteLink(new URL('https://site.test/'), '/'), '/');
});
