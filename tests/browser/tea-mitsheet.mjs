// TEA Mitsheet in a headless browser: every seat, four languages, narrow and wide. Run after site/build.py. MS_SHOTS saves screenshots.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { toolsRoot } from '../lib/simroot.mjs';
const deps = process.env.PLAYWRIGHT_DIR || path.join(toolsRoot(), 'tools', 'multi');
const { chromium } = createRequire(path.resolve(deps, 'package.json'))('playwright-core');
const root = fileURLToPath(new URL('../..', import.meta.url));
const origin = 'https://xivsim.test';
const failures = [];
const browser = await chromium.launch({ headless: true, args: ['--disable-background-networking'] });
try {
  for (const [lang, width, theme] of [['en', 1440, 'strike'], ['fr', 1440, 'ffxiv'], ['de', 900, 'strike'], ['ja', 390, 'ffxiv']]) {
    const page = await browser.newPage({ locale: lang, viewport: { width, height: 960 } });
    page.on('pageerror', (e) => failures.push(String(e)));
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.pathname === '/api/site') return route.fulfill({ json: { profile: 'public', packs: [] } });
      const base = path.resolve(root, url.pathname.startsWith('/data/') ? '.' : 'public');
      const file = path.resolve(base, '.' + url.pathname);
      if (url.origin === origin && file.startsWith(base + path.sep) && fs.existsSync(file)) return route.fulfill({ path: file });
      failures.push('Unexpected request ' + url.href);
      return route.abort();
    });
    await page.addInitScript(([l, t]) => { localStorage.setItem('xivsim.site.lang', l); localStorage.setItem('xivsim.site.theme', t); }, [lang, theme]);
    await page.goto(origin + '/strats.html?fight=tea&role=t2');
    await page.click('[data-act="view"][data-v="mitsheet"]');
    for (const slot of ['t1', 't2', 'h1', 'h2', 'm1', 'm2', 'r1', 'r2']) {
      await page.click(`[data-ms-slot="${slot}"]`);
      const r = await page.evaluate(() => ({
        rows: document.querySelectorAll('.ms-phase li').length, bad: /undefined|NaN|\[object|#\d{3,}/.test(document.querySelector('#ms-root').innerText),
        over: document.documentElement.scrollWidth - innerWidth,
        cut: [...document.querySelectorAll('.ms-phase li, .ms-call, .ms-attack, .ms-head')].filter((e) => e.scrollWidth > e.clientWidth + 1).length,
      }));
      assert.ok(r.rows > 3 && !r.bad && r.over <= 1 && !r.cut, `${lang} ${slot} ${JSON.stringify(r)}`);
      if (process.env.MS_SHOTS && slot === 't2') await page.screenshot({ path: path.join(process.env.MS_SHOTS, `tea-mits-${lang}.png`) });
    }
    await page.selectOption('[data-ms-job="0"]', 'GNB');
    assert.match(page.url(), /party=GNB\.WAR/);
    await page.reload();
    assert.equal(await page.inputValue('[data-ms-job="1"]'), 'WAR');
    // the DSR sheet still opens after TEA
    await page.click('[data-act="fight"][data-v="dsr"]');
    await page.waitForFunction(() => /DSR · LPDU/.test(document.querySelector('#ms-root')?.innerText || ''));
    await page.close();
  }
} finally { await browser.close(); }
assert.deepEqual(failures, []);
console.log('TEA Mitsheet: ok');
