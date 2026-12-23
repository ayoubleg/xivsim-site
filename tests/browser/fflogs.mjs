// Offline FF Logs relay for the browser test. The listing, IDs and report clock
// are synthetic. Pulls come from the site's anonymised examples.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const events = {
  'Casts/Enemies': 'casts', 'Casts/Friendlies': 'own', 'Healing/Friendlies': 'heals',
  'DamageTaken/Friendlies': 'damage', 'Debuffs/Friendlies': 'debuffs', 'Deaths/Friendlies': 'deaths',
  'DamageDone/Friendlies': 'edmg', 'All/Enemies': 'chakrams',
};

export async function checkReport(page, root, origin) {
  const code = 'example123456789';
  const read = (file) => JSON.parse(fs.readFileSync(path.join(root, 'public', 'sample', file + '.json'), 'utf8'));
  const samples = { 10: read('dsr-sample-wipe-1'), 20: read('dsr-sample'), 30: read('tea-sample') };
  const pulls = Object.entries(samples).map(([id, p]) => {
    const startTime = Number(id) * 150000;
    return { ...p.fight, id: Number(id), friendlyPlayers: p.players, startTime, endTime: startTime + p.fight.endTime,
      phaseTransitions: p.fight.phaseTransitions.map((t) => ({ ...t, startTime: t.startTime + startTime })) };
  });
  let calls = 0, pages = 0;
  await page.route(origin + '/api/fflogs', async (route) => {
    const request = route.request();
    assert.equal(request.method(), 'POST');
    assert.ok(!Object.keys(request.headers()).some((k) => k.startsWith('x-fflogs-')));
    const { query, variables: v } = request.postDataJSON();
    assert.equal(v.c, code);
    calls++;
    const report = { title: 'Offline test' };
    const id = v.f?.[0], p = samples[id];
    if (!id) report.fights = [...pulls, { id: 40, encounterID: 9999 }];
    else if (query.includes('masterData')) {
      report.fights = pulls.filter((f) => f.id === id);
      report.masterData = { actors: p.actors, abilities: p.abilities };
    } else {
      assert.ok(query.includes('events('));
      const key = events[(v.dt ?? 'All') + '/' + (v.h ?? 'Enemies')];
      assert.ok(key);
      const offset = pulls.find((f) => f.id === id).startTime;
      const batch = (p.events[key] || []).map((e) => ({ ...e, fight: id, timestamp: e.timestamp + offset }))
        .filter((e) => e.timestamp >= v.s && e.timestamp <= v.e);
      // Paginate on a timestamp boundary, preserving simultaneous packets.
      const next = batch.length > 2700 ? batch[2500].timestamp : null;
      if (next != null) pages++;
      report.events = { data: next == null ? batch : batch.filter((e) => e.timestamp < next), nextPageTimestamp: next };
    }
    await route.fulfill({ json: { data: { reportData: { report } } } });
  });

  const loaded = (id) => page.waitForFunction(([report, fight]) => {
    const params = new URLSearchParams(location.search);
    return !document.querySelector('#go').disabled && params.get('report') === report
      && params.get('fight') === String(fight) && !!document.querySelector('#status.ok');
  }, [code, id]);
  const pick = async (id) => { await page.selectOption('#pull', String(id)); await loaded(id); };
  await page.goto(origin + '/analyze.html?report=' + code);
  await page.waitForSelector('#fight-row');
  assert.equal(await page.locator('#pull option').count(), 3);
  assert.ok(await page.locator('#result').isHidden());
  await pick(10);
  assert.equal(await page.locator('#p4 [data-ph]').count(), 2);
  await page.locator('#findings tr.pick').first().click();
  const link = await page.locator('#arena-guide').getAttribute('href');
  assert.ok(link.includes('event=26395') && !link.includes(code));
  await page.click('#seat-box summary');
  const seat = page.locator('#seats select[data-player="2"]');
  assert.equal(await seat.inputValue(), 'm1');
  await seat.selectOption('m2');
  assert.equal(await page.locator('#arena-guide').getAttribute('href'), link);
  assert.equal(await page.locator('#findings [aria-selected=true]').count(), 1);
  await page.click('#next');
  await loaded(20);
  assert.equal(await page.locator('#p4 [data-ph]').count(), 8);
  assert.equal(await seat.inputValue(), 'm2');
  assert.ok(pages > 0);
  const used = calls;
  await page.click('#prev');
  await loaded(10);
  assert.equal(calls, used, 'finished pulls must be cached');
  await pick(30);
  assert.ok(await page.locator('#seat-box').isHidden());
  const submit = async (id) => {
    await page.fill('#link', 'https://www.fflogs.com/reports/' + code + '#fight=' + id);
    await page.click('#go');
  };
  await submit(40);
  await page.waitForSelector('#status.error');
  assert.ok(await page.locator('#result').isHidden());
  await submit('last');
  await loaded(30);
  assert.equal(await page.locator('#p4 [data-ph]').count(), 4);
  console.log('Offline report, pagination, role edits, cache and TEA switching OK');
}
