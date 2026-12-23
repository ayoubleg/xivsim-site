// Optional offline integration check. Run after site/build.py with:
//   node site/tests/browser/dsr.mjs [path-to-frozen-site]
// Uses the simulator's existing Playwright installation, a new headless profile
// and only local site assets. Every browser request is intercepted.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { toolsRoot } from '../lib/simroot.mjs';
import { checkReport } from './fflogs.mjs';

const deps = process.env.PLAYWRIGHT_DIR || path.join(toolsRoot(), 'tools', 'multi');
const { chromium } = createRequire(path.resolve(deps, 'package.json'))('playwright-core');
const root = path.resolve(process.argv[2] || fileURLToPath(new URL('../..', import.meta.url)));
const origin = 'https://xivsim.test';
const failures = [];
const packs = ['tea', 'dsr'].map((fight) => ({ fight, public: true, url: '/files/' + fight + '-public.xpk' }));

async function serve(route) {
  const request = route.request(), url = new URL(request.url());
  if (url.origin === origin && request.method() === 'GET') {
    if (url.pathname === '/api/site') return route.fulfill({ json: { profile: 'public', packs, fflogs_server_key: false } });
    const base = url.pathname.startsWith('/data/') ? root : path.join(root, 'public');
    const file = path.resolve(base, '.' + url.pathname);
    if (file.startsWith(base + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()) {
      return route.fulfill({ path: file, headers: {
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'",
      } });
    }
  }
  failures.push('unexpected request ' + url.pathname);
  return route.abort();
}

async function hoverPlayers(page, mech, index = 0) {
  const figure = page.locator('#m-' + mech + ' .sv-step figure').nth(index);
  const arena = figure.locator('svg').first();
  await arena.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const roles = arena.locator('[data-role]');
  assert.equal(await roles.count(), 8);
  const tips = new Set();
  for (let i = 0; i < 8; i++) {
    const role = roles.nth(i);
    const [x, y] = await role.evaluate((el) => {
      const box = el.querySelector('circle').getBoundingClientRect();
      const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
      if (!el.dataset.pile || el.classList.contains('sv-top')) return [cx, cy];
      // Approach a covered disc from its exposed rim, as an actual user does.
      for (const fraction of [0.86, 0.97, 1, 1.14]) for (let i = 0; i < 48; i++) {
        const angle = i * Math.PI / 24;
        const x = Math.round(cx + box.width * fraction / 2 * Math.cos(angle));
        const y = Math.round(cy + box.height * fraction / 2 * Math.sin(angle));
        if (el.contains(document.elementFromPoint(x, y))) return [x, y];
      }
      throw Error('unreachable rim ' + el.dataset.role);
    });
    await page.mouse.move(x, y);
    const expected = await role.getAttribute('aria-label');
    assert.ok(expected);
    assert.equal(await figure.locator('.sv-tip').textContent({ timeout: 2000 }), expected);
    assert.equal(await arena.locator('.sv-hover').getAttribute('data-role'), await role.getAttribute('data-role'));
    if (await role.getAttribute('data-pile')) {
      assert.equal(await arena.locator('.sv-raised .sv-role').textContent(), await role.locator('text').textContent());
    }
    tips.add(expected);
  }
  assert.equal(tips.size, 8);
  if (mech === 'heavensflame') for (const mark of ['○', '△', '□', '×']) {
    assert.equal([...tips].filter((s) => s.includes(mark)).length, 2);
  }
  if (mech === 'wormhole') assert.ok([...tips].some((s) => s.includes('\n')));
  await page.mouse.move(0, 0);
  assert.equal(await figure.locator('.sv-tip, .sv-raised, .sv-covered').count(), 0);
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
    // At phone widths no one should have to aim for the slivers by touch.
    for (const marker of await arena.locator('.sv-top, [data-role]:not([data-pile])').all()) {
      const members = (await marker.getAttribute('data-pile') || await marker.getAttribute('data-role')).split(' ');
      const rect = await marker.locator('circle').boundingBox();
      const visited = new Set();
      for (let j = 0; j < members.length; j++) {
        await page.touchscreen.tap(rect.x + rect.width / 2, rect.y + rect.height / 2);
        const active = arena.locator('.sv-hover');
        visited.add(await active.getAttribute('data-role'));
        const tip = figure.locator('.sv-tip');
        assert.equal(await tip.textContent({ timeout: 2000 }), await active.getAttribute('aria-label'));
        const box = await tip.boundingBox();
        assert.ok(box.x >= 0 && box.x + box.width <= page.viewportSize().width);
      }
      assert.deepEqual([...visited].sort(), members.sort());
    }
    await page.touchscreen.tap(4, 4);
    assert.equal(await figure.locator('.sv-tip, .sv-raised, .sv-covered').count(), 0);
  }
}

// Runs in the page for both fights. Check the actual hit targets, including
// the centres of eight-player stacks and the symbols on draw-dependent cards.
function inspectGuide(fight) {
  const expected = {
    'm-pure_of_heart': { 0: [[8, 89, 101]], 1: [[6, 89, 101]], 2: [[4, 89, 101], [2, 95, 100]] },
    'm-rewind': { 0: [[8, 89, 101]] }, 'm-mercy': { 0: [[7, 100, 105.7]] },
    'm-protean_1': { 0: [[2, 97.6, 102.95], [6, 103.17, 96.68]], 1: [] },
    'm-protean_2': { 0: [[3, 105.2, 104.3], [5, 97.36, 97.42]], 1: [] },
    'm-wormhole': { 10: [[8, 100, 100]], 11: [[3, 106, 100], [3, 95.5, 100], [2, 100, 93]] },
    'm-final_word': { 3: [[4, 93, 100], [4, 107, 100]] },
    'm-fate_calibration_beta': { 2: [[4, 96.6, 86.4], [4, 100.2, 100.4]], 3: [[8, 87.2, 105.25]] },
  };
  let steps = 0, mechs = 0, checked = 0, hits = 0;
  const replays = [];
  for (const phase of [...document.querySelectorAll('[data-act=phase]')].map((e) => e.dataset.v)) {
    document.querySelector(`[data-act=phase][data-v="${phase}"]`).click();
    if (document.querySelector('.sv-step .warn, .sv-stacks, [data-stack]') ||
        document.documentElement.scrollWidth > innerWidth + 1) throw Error(phase);
    for (const m of document.querySelectorAll('.sv-mech')) {
      const cards = [...m.querySelectorAll('.sv-step')];
      if (m.id === 'm-limit_cut' && cards.length !== 9) throw Error('Limit Cut');
      for (const [index, card] of cards.entries()) {
        const arena = card.querySelector('.sv-arena');
        const where = m.id + ' ' + index;
        steps++;
        for (const svg of card.querySelectorAll('.sv-arena')) {
          const seats = [...svg.querySelectorAll('[data-role]')].map((e) => e.dataset.role).sort();
          if (seats.join() !== 'h1,h2,m1,m2,r1,r2,t1,t2') throw Error(where + ' seats');
          if ([...svg.querySelectorAll('.sv-role')].some((e) => /^×[2-8]$/.test(e.textContent))) throw Error(where + ' count');
        }
        const rect = arena.getBoundingClientRect();
        // Keep the whole diagram below the sticky controls on desktop.
        const header = document.querySelector('.sv-controls');
        const top = getComputedStyle(header).position === 'sticky' ? header.offsetHeight : 0;
        window.scrollBy({ top: rect.top + (rect.height - innerHeight - top) / 2, behavior: 'instant' });
        const dots = [...arena.querySelectorAll('[data-role] circle')];
        const points = dots.map((dot) => {
          const marker = dot.parentNode;
          const box = dot.getBoundingClientRect();
          const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
          const at = (x, y) => document.elementFromPoint(x, y)?.closest('[data-role]');
          const front = at(cx, cy);
          if (marker.dataset.pile) {
            const members = marker.dataset.pile.split(' ');
            const peers = dots.filter((p) => members.includes(p.parentNode.dataset.role));
            // Every disc must cover every other centre, with a single label
            // on top. Never turn a stack into a formation of adjacent icons.
            if (peers.length !== members.length || !front?.classList.contains('sv-top') ||
                front.dataset.pile !== marker.dataset.pile || (members.includes('h2') && arena.querySelector('.sv-me') && front.dataset.role !== 'h2')) throw Error(where + ' stack order');
            for (const p of peers) if (p !== dot) {
              const d = Math.hypot(p.cx.baseVal.value - dot.cx.baseVal.value, p.cy.baseVal.value - dot.cy.baseVal.value);
              if (d < 0.1 || d >= dot.r.baseVal.value) throw Error(where + ' overlap');
            }
          }
          let hit = front === marker;
          for (const scale of [0.95, 1, 1.17]) {
            if (hit) break;
            for (let j = 0; j < 32; j++) {
              const a = j * Math.PI / 16;
              const x = Math.round(cx + box.width / 2 * scale * Math.cos(a));
              const y = Math.round(cy + box.height / 2 * scale * Math.sin(a));
              if (at(x, y) === marker) { hit = true; break; }
            }
          }
          if (!hit) throw Error(where + ' hidden ' + marker.dataset.role);
          hits++;
          return [dot.cx.baseVal.value, dot.cy.baseVal.value, dot.nextElementSibling.textContent];
        });
        if (m.id === 'm-heavensflame' && !index) {
          const grid = [...points].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
          const slots = ['△', '×', '□', '○', null, '○', '□', '×', '△'];
          for (const [i, symbol] of slots.entries()) {
            if (!symbol) continue;
            const [x, y, label] = grid.shift();
            if (label !== symbol || x !== 97.5 + (i % 3) * 2.5 || y !== 97.5 + Math.floor(i / 3) * 2.5) throw Error('Heavensflame square');
          }
        }
        const groups = expected[m.id]?.[index];
        if (groups) {
          if (!groups.length && arena.querySelector('[data-pile]')) throw Error(where + ' players still grouped after bait');
          for (const [count, x, y] of groups) {
            const members = points.filter(([u, v]) => Math.hypot(u - x, v - y) < 2.8);
            const mean = (axis) => members.reduce((sum, p) => sum + p[axis], 0) / count;
            if (members.length !== count || Math.abs(mean(0) - x) > 0.015 || Math.abs(mean(1) - y) > 0.015) throw Error(where + ' stack centre');
          }
          if (fight === 'dsr' && !arena.querySelector('[data-role=h2] .sv-me')) throw Error(where + ' selected role');
          checked++;
        }
      }
      const practice = new URL(m.querySelector('a[href^="/play/"]').href);
      if (practice.searchParams.get('seat') !== 'h2' || practice.searchParams.get('mech') !== m.id.slice(2)) throw Error(m.id);
      for (const a of m.querySelectorAll('a[href^="/analyze.html"]')) replays.push(a.getAttribute('href'));
      mechs++;
    }
  }
  return { mechs, steps, checked, hits, replays };
}

async function check(browser, lang, width, theme) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch: width <= 390, locale: lang, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await page.route('**/*', serve);
  await page.addInitScript(([locale, skin]) => {
    localStorage.setItem('xivsim.site.lang', locale);
    localStorage.setItem('xivsim.site.theme', skin);
  }, [lang, theme]);
  page.on('pageerror', (err) => failures.push(err.message));
  page.on('console', (m) => { if (m.type() === 'error') failures.push(m.text()); });
  const click = (css) => page.locator(css).first().click();
  const link = (css) => page.locator(css).first().getAttribute('href');
  async function visit(url, ready) {
    await page.goto(new URL(url, origin).href);
    await page.waitForSelector(ready);
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), url);
    assert.doesNotMatch(await page.locator('main').innerText(), /undefined|NaN|\[object Object\]|@pack:|@Action:|(?:dsr|sv|pv)\.[a-z]+/);
  }
  await visit('/docs.html#keys', '[data-act=fly_ctrl]');
  const keys = await page.locator('tr:has([data-act=fly_ctrl]) kbd').allTextContents();
  assert.deepEqual(keys, Array(3).fill([lang === 'de' ? 'Strg' : 'Ctrl', 'X']).flat());
  // Also exercise a deep link that made it through the password gate with no fragment.
  await visit('/strats.html?fight=dsr&phase=p3&mech=dive&role=h2&at=30.30', '.sv-current');
  assert.match(page.url(), /#fight=dsr/);
  assert.match(await link('a[data-nav=analyze]'), /encounter=dsr/);
  const links = await page.evaluate(inspectGuide, 'dsr');
  assert.equal(links.hits, 180 * 8);
  assert.equal(links.checked, 5);
  await click('[data-act=phase][data-v=p1]');
  await hoverPlayers(page, 'heavensflame');
  await hoverPlayers(page, 'pure_of_heart');
  await hoverPlayers(page, 'pure_of_heart', 2);
  assert.equal(links.mechs, 45);
  assert.equal(links.steps, 180);
  assert.equal(links.replays.length, 47);
  if (lang === 'fr') {
    for (const href of links.replays) {
      const want = new URL(href, origin).searchParams;
      await visit(href, '#p4 [data-ph]');
      assert.equal(await page.inputValue('#sample-pick'), want.get('sample'));
      const back = new URL(await link('#p4 a[href*="strats"]'), origin);
      const hash = new URLSearchParams(back.hash.slice(1));
      for (const key of ['phase', 'mech', 'role']) assert.equal(hash.get(key), want.get(key), href);
      assert.equal(hash.get('role'), 'h2');
    }
  }
  for (const [phase, event, time] of [['p3', '26395', '46.96'], ['p6', '27974', null], ['p7', '28209', '221.40']]) {
    const wipe = links.replays.find((href) => (href.includes('wipe') || href.includes('enrage')) && href.includes('phase=' + phase));
    await visit(wipe, '#p4 [data-ph]');
    const guide = await link('#p4 a[href*="strats"]');
    for (const term of ['event=' + event, 'phase=' + phase, 'role=h2']) assert.ok(guide.includes(term), guide);
    assert.equal(await page.locator('#p4 tr[aria-selected=true]').count(), 1);
    await click('#p4 tr[aria-selected=true]');
    const id = await page.locator('#p4 g[data-actor]').first().getAttribute('data-actor');
    await click('#p4 g[data-actor] text');
    assert.equal(await page.locator('#p4 tr[aria-selected=true]').getAttribute('data-p'), id);
    if (time) {
      await visit(guide, '.sv-current');
      assert.ok(page.url().includes('at=' + time));
      await click('[data-act=role][data-v=m2]');
      assert.equal(await page.locator('.sv-current').count(), 1);
      assert.ok(page.url().includes('at=' + time));
    }
  }
  await visit('/analyze.html?sample=dsr', '#p4 [data-ph]');
  assert.equal(await page.locator('#p4 [data-ph]').count(), 8);
  await click('#seat-box summary');
  const seats = page.locator('#seats select');
  const before = await seats.evaluateAll((list) => list.map((el) => el.value));
  await seats.nth(before.indexOf('m1')).selectOption('m2');
  assert.equal(await seats.nth(before.indexOf('m2')).inputValue(), 'm1');
  for (const sample of ['dsr-sample-clean', 'tea-sample']) {
    await page.selectOption('#sample-pick', sample);
    await page.waitForFunction((id) => new URL(location.href).searchParams.get('sample') === id, sample);
    assert.equal(await page.locator('#seat-box').isHidden(), sample === 'tea-sample');
    if (sample === 'dsr-sample-clean') assert.equal(await page.locator('#findings tr.pick').count(), 0);
  }
  if (lang === 'fr') {
    // All eight logged players must remain selectable even when their bot hints coincide.
    await click('#p4 [data-ph="3"]');
    await page.locator('#p4-bots').check();
    const merged = await page.evaluate(() => {
      let count = 0;
      const root = document.querySelector('#p4');
      const select = (attr, key) => root.querySelector(`[data-${attr}="${key}"]`).click();
      const keys = (attr) => [...new Set([...root.querySelectorAll(`[data-${attr}]`)].map((e) => e.dataset[attr]))];
      for (const phase of [3, 4]) {
        select('ph', phase);
        for (const mechanic of keys('m')) {
          select('m', mechanic);
          for (const step of keys('s')) {
            select('s', step);
            if (![...root.querySelectorAll('svg [data-bots]')].some((e) => Number(e.dataset.bots) > 1)) continue;
            const actors = keys('p');
            if (actors.length !== 8) throw Error(mechanic + ' missing logged players');
            select('p', actors[0]);
            if (root.querySelector('tr[aria-selected="true"]')?.dataset.p !== actors[0]) throw Error('TEA selection');
            select('p', actors[0]);
            count++;
          }
        }
      }
      return count;
    });
    assert.ok(merged > 0);
    console.log('TEA moments with grouped hints and eight individual players', merged);
    await checkReport(page, root, origin);
  }
  await visit('/strats.html?fight=tea&phase=p1&mech=protean_1&role=h2', '#m-protean_1');
  const { mechs, steps, checked, hits } = await page.evaluate(inspectGuide, 'tea');
  assert.deepEqual({ mechs, steps, checked, hits }, { mechs: 17, steps: 67, checked: 9, hits: 67 * 8 });
  await click('[data-act=phase][data-v=p1]');
  await hoverPlayers(page, 'protean_1');
  await click('[data-act=phase][data-v=p3]');
  await hoverPlayers(page, 'wormhole', 10);
  await page.close();
  console.log(lang, width, theme, 'OK');
}

const server = await chromium.launchServer({ headless: true, args: ['--disable-background-networking'] });
console.log('isolated Chromium PID', server.process().pid);
try {
  const browser = await chromium.connect(server.wsEndpoint());
  for (const [lang, width, theme] of [['fr', 1440, 'strike'], ['en', 390, 'ffxiv'], ['de', 320, 'strike'], ['ja', 1000, 'ffxiv']]) {
    await check(browser, lang, width, theme);
  }
  assert.deepEqual(failures, []);
  await browser.close();
} finally {
  await server.close();
  console.log('closed PID', server.process().pid);
}
