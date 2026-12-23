// Every mechanic view of a pull, phase by phase. Pure (no DOM), tested under Node. Contract of a view: core.js.
import { context, finish, TEXTS as SHARED } from './core.js';
import { analyze } from './analysis.js';
import * as p1 from './p1.js';
import * as p2 from './p2.js';
import * as p3 from './p3.js';
import * as p4 from './p4.js';
import * as dsr from './dsr.js';

const MODULES = [p1, p2, p3, p4];

/** Text tables of every phase module, merged per language. */
export const TEXTS = Object.fromEntries(['en', 'fr', 'de', 'ja'].map((l) => [l, Object.assign({}, SHARED[l], dsr.TEXTS[l], ...MODULES.map((m) => m.TEXTS[l]))]));

/** The views of the mechanics the pull reached, in fight order. */
export function analyse(pull, fight, result) {
  const ctx = context(pull);
  if (fight?.id === 'dsr') return finish(dsr.analyses(ctx, fight, result ?? analyze(pull, fight)));
  return finish(MODULES.flatMap((m) => m.analyses(ctx))).sort((a, b) => a.anchor - b.anchor);
}
