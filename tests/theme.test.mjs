import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { simRoot } from './lib/simroot.mjs';

const source = path.join(simRoot(), 'crates/app/src/ui/kit/theme.rs');
for (const [name, method, file] of [['Strike','strike_xiv_dark','site'],['FFXIV','ffxiv','theme-ffxiv']]) {
  test(name + ' uses the simulator palette', {skip:!fs.existsSync(source)}, () => {
    const rust = fs.readFileSync(source, 'utf8').split('pub fn ' + method + '() -> Theme {')[1].split('\n    }')[0];
    const css = fs.readFileSync(new URL('../public/css/' + file + '.css', import.meta.url), 'utf8');
    const pairs = { bg:'bg', panel:'surface', text:'ink', muted:'ink_2', 'accent-text':'accent_text', head:'head_ink' };
    if (name === 'Strike') Object.assign(pairs, { line:'rule', 'panel-2':'surface_2', 'panel-3':'surface_3' });
    for (const [key, field] of Object.entries(pairs)) {
      const color = rust.match(new RegExp(field + ': hex[(]0x([a-f0-9]{6})[)]'))?.[1];
      assert.ok(color, field);
      assert.ok(css.includes('--' + key + ': #' + color + ';'), key + ' = #' + color);
    }
    const gold = rust.match(/let gold = hex\(0x([a-f0-9]{6})\)/)[1];
    assert.ok(css.includes('--accent: #' + gold + ';'));
  });
}
