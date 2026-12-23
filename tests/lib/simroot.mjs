// Where the sim checkout is: XIVSIM_ROOT (environment, then a `.env` in the site folder, then one in the monorepo root);
// without it, the monorepo layout (site/ inside the sim checkout). Same .env format as tools/env.py.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const mono = path.resolve(site, '..');
const isMono = fs.existsSync(path.join(mono, 'packs')) && fs.existsSync(path.join(mono, 'crates'));

function dotenv(file) {
  if (!fs.existsSync(file)) return {};
  const out = {};
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (!m) continue;
    let v = m[2];
    if (v.length >= 2 && v[0] === v[v.length - 1] && '"\''.includes(v[0])) v = v.slice(1, -1);
    if (v) out[m[1]] = v;
  }
  return out;
}

export function simRoot() {
  const v = process.env.XIVSIM_ROOT || dotenv(path.join(site, '.env')).XIVSIM_ROOT || (isMono && dotenv(path.join(mono, '.env')).XIVSIM_ROOT);
  if (v) return v;
  if (isMono) return mono;
  throw new Error('XIVSIM_ROOT is not set (checkout of the xivsim repository). Copy .env.example to .env and fill it in.');
}

export function toolsRoot() {
  return process.env.XIVSIM_TOOLS_ROOT || dotenv(path.join(site, '.env')).XIVSIM_TOOLS_ROOT ||
    (isMono ? mono : path.resolve(simRoot(), '..', 'xivsim-tools'));
}
