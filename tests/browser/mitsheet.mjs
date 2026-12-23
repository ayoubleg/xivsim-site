// Run after site/build.py. No external traffic or persistent browser state.
// Optional: MS_FILE checks the standalone bundle, MS_SHOTS saves screenshots.
import test from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { toolsRoot } from '../lib/simroot.mjs';
const deps = process.env.PLAYWRIGHT_DIR || path.join(toolsRoot(), 'tools', 'multi');
const { chromium } = createRequire(path.resolve(deps, 'package.json'))('playwright-core');
const root = fileURLToPath(new URL('../..', import.meta.url));
const origin = 'https://xivsim.test';
const failures = [];
const shots = process.env.MS_SHOTS;
async function serve(route) {
  const url = new URL(route.request().url());
  if (url.protocol === 'file:' && process.env.MS_FILE && fileURLToPath(url) === path.resolve(process.env.MS_FILE)) return route.continue();
  if (url.origin === origin) {
    if (url.pathname === '/api/site') return route.fulfill({ json: { profile: 'public', packs: [{ fight: 'dsr', public: true, url: '/files/dsr-public.xpk' }] } });
    const base = path.resolve(root, url.pathname.startsWith('/data/') ? '.' : 'public');
    const file = path.resolve(base, '.' + url.pathname);
    if (file.startsWith(base + path.sep) && fs.existsSync(file)) return route.fulfill({ path: file, headers: {
      'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'",
    } });
  }
  failures.push('Unexpected request ' + url.pathname);
  return route.abort();
}
const shot = (page, name) => shots ? page.screenshot({path: path.join(shots, name + '.png')}) : undefined;
async function screen(page, label) {
  const result = await page.evaluate(() => {
    const ms = document.querySelector('#ms-root');
    return [document.documentElement.scrollWidth, window.innerWidth, /undefined|NaN|\[object Object\]|#\d{3,}/.test(ms.innerText),
      [...ms.querySelectorAll('.ms-phase li, .ms-call, .ms-attack, .ms-layout, .ms-party, .ms-head')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.className)];
  });
  test.ok(result[0] <= result[1] + 1, label + ': page overflow ' + result);
  test.deepEqual(result.slice(2), [false, []], label);
}

async function check(browser, lang, width, theme, standalone = false) {
  const page = await browser.newPage({ locale: lang, viewport: { width, height: width < 600 ? 850 : 960 } });
  page.setDefaultTimeout(7500);
  page.on('pageerror', e => failures.push(e.toString()));
  await page.route('**/*', serve);
  await page.addInitScript(([lang, theme]) => {
    localStorage.setItem('xivsim.site.lang', lang);
    localStorage.setItem('xivsim.site.theme', theme);
  }, [lang, theme]);
  const start = standalone ? pathToFileURL(path.resolve(process.env.MS_FILE)).href : origin + '/strats.html?fight=dsr&role=t1';
  await page.goto(start);
  if (!standalone) await page.locator('[data-act="view"][data-v="mitsheet"]').click();
  await page.waitForSelector('[data-ms-section]');
  await page.evaluate(() => document.fonts.ready);
  const which = (standalone ? 'local-' : 'site-') + lang + '-' + width;
  await screen(page, which);
  await shot(page, which + '-tank');
  const select = (i, job) => page.locator('[data-ms-job="' + i + '"]').selectOption(job);
  const role = r => page.locator('[data-ms-slot="' + r + '"]').click();
  const focus = phase => page.locator('[data-ms-phase="' + phase + '"]').click();
  await select(0, 'DRK');
  await select(1, 'PLD');
  await role('t2');
  await focus('p3');
  test.equal(await page.locator('.ms-invuln').count(), 1);
  await role('t1');
  test.equal(await page.locator('.ms-invuln').count(), 0);
  await select(0, 'PLD');
  test.equal(await page.locator('[data-ms-job="1"]').inputValue(), 'DRK');
  await role('h2');
  await select(3, 'SCH');
  await focus('p7');
  await page.locator('[data-ms-pick="sch"]').selectOption('compact');
  test.ok(page.url().includes('sch=compact'));
  await page.reload();
  await page.waitForSelector('[data-ms-section]');
  test.equal(await page.locator('[data-ms-pick="sch"]').inputValue(), 'compact');
  test.equal(await page.locator('[data-ms-section]').count(), 1);
  await role('m1');
  await focus('all');
  test.equal(await page.locator('[data-ms-event]').count(), 9);
  test.equal(await page.locator('[data-ms-section="p1"]').count(), 0);
  await screen(page, which + ' melee');
  await shot(page, which + '-dps');
  await select(5, 'RDM');
  await role('m2');
  test.equal(await page.locator('[data-ms-event="am3"]').count(), 1);
  const pending = page.waitForEvent('download');
  await page.locator('[data-ms-action="download"]').click();
  const download = await pending;
  test.ok(download.suggestedFilename().includes('M2-RDM'));
  const buffer = [];
  for await (const part of await download.createReadStream()) buffer.push(part);
  test.match(Buffer.concat(buffer).toString('utf8'), /M2 · RDM/);
  await download.delete();
  await role('h1');
  await screen(page, which + ' healer');
  await page.emulateMedia({media:'print'});
  test.ok(await page.locator('.ms-party').isHidden());
  test.ok(await page.locator('.ms-print-party').isVisible());
  await page.emulateMedia({media:'screen'});
  if (!standalone) {
    await select(0, 'PLD');
    await select(1, 'WAR');
    await page.locator('.ms-attack a').first().click();
    await page.waitForSelector('.sv-step');
    test.equal(await page.locator('[data-act="role"][aria-pressed=true]').getAttribute('data-v'), 'h1');
    const url = new URL(await page.locator('.sv-mech a[href^="/play/"]').first().getAttribute('href'), origin);
    test.equal(url.searchParams.get('seat'), 'h1');
    test.equal(url.searchParams.get('tanks'), 'PLD.WAR');
    test.equal(url.searchParams.get('jobs').split('.')[5], 'RDM');
    test.equal(url.searchParams.has('party'), false);
    await page.goBack();
    await page.waitForSelector('[data-ms-section]');
    test.equal(await page.locator('[data-ms-job="5"]').inputValue(), 'RDM');
    await page.locator('[data-act="fight"][data-v="tea"]').click();
    await page.waitForSelector('.sv-step');
    test.equal(await page.locator('[data-act="view"]').count(), 0);
  } else {
    await page.locator('#lang').selectOption('ja');
    test.equal(await page.locator('html').getAttribute('lang'), 'ja');
  }
  await page.close();
  console.log(which, 'OK');
}

const server = await chromium.launchServer({ headless: true, args: ['--disable-background-networking'] });
const pid = server.process().pid;
console.log('isolated Chromium PID', pid);
try {
  const browser = await chromium.connect(server.wsEndpoint());
  for (const [l,w,t] of [['fr',1440,'strike'],['en',390,'ffxiv'],['de',320,'strike'],['ja',1000,'ffxiv']]) await check(browser, l,w,t);
  if (process.env.MS_FILE) await check(browser, 'fr', 1280, 'strike', true);
  test.deepEqual(failures, []);
  await browser.close();
} finally {
  await server.close();
  console.log('closed PID', pid);
}
