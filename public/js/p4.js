// The P4 mechanics a pull is judged on (Final Word, Fate Calibration alpha and beta, the two Almighty Judgment trine
// sets), read from the log alone: who had what, where everybody stood, faced and moved at each resolution, the areas
// that went off, who got something wrong. Contract of a view: core.js.
//
// Sizes of the areas are the ones of the pack (phases/p4/params.toml); their centres and directions come from the log.
import { at } from './core.js';

const A = {
  FINAL_WORD: 18557, FC_ALPHA: 18556, FC_BETA: 19220,
  MOTION_OK: 19039, STILL_OK: 19040, MOTION_FAIL: 18560, STILL_FAIL: 18561,
  OPT_SPREAD: 18572, OPT_STACK: 18573, OBLOQUY: 18528, SEVERITY: 18529, SOLIDARITY: 18530, SURETY: 18531,
  SACRAMENT: 18569, JJUMP: 18565, RADIANT: 18566,
  AJ: 18574, AJ_SHOW: 18575, AJ_HIT: 18576, GRACE: 18580,
};
const S = {
  LB: 2153, LF: 2152, DB: 2155, DF: 2154, LB_ORD: 3056, LF_ORD: 3055, DB_ORD: 3058, DF_ORD: 3057,
  HOUSE_ARREST: 1123, RESTRAINING: 1124,
};
const ORDAINED = [A.MOTION_OK, A.STILL_OK, A.MOTION_FAIL, A.STILL_FAIL];
const MOTION = [A.MOTION_OK, A.MOTION_FAIL];
export const SIZE = { OPT: 6, OBLOQUY: 30, SOLIDARITY: 4, SEVERITY: 1.5, CROSS_HALF_W: 8, JJUMP: 10, DONUT_IN: 8, HOUSE_ARREST: 5, TRINE: 6, GRACE: 6 };

export const TEXTS = {
  en: {
    'p4.m.final_word': 'Final Word', 'p4.m.fate_alpha': 'Fate Calibration α', 'p4.m.fate_beta': 'Fate Calibration β', 'p4.m.trines1': 'Trines 1', 'p4.m.trines2': 'Trines 2',
    'p4.s.motion': 'Motion', 'p4.s.stillness': 'Stillness', 'p4.s.plaints': 'Defamation + stack', 'p4.s.sacraments': 'Sacraments',
    'p4.s.start': '0 · Start', 'p4.s.march': '1 · After the march', 'p4.s.resolve': 'Tethers + stack', 'p4.s.jump': 'J Jump', 'p4.s.spreads': 'Optical Sight: spread', 'p4.s.stacks': 'Optical Sight: stacks', 'p4.s.radiant': 'Radiant Sacrament: under the safe clone',
    'p4.s.wave': 'Wave {n}', 'p4.s.grace': 'Irresistible Grace',
    'p4.v.motion': 'Motion', 'p4.v.stillness': 'Stillness', 'p4.v.spread': 'spread', 'p4.v.stack': 'stacks',
    'p4.c.motion': 'Ordained {n}', 'p4.c.stillness': 'Ordained {n}', 'p4.c.optical': 'Optical Sight',
    'p4.t.def': 'Defamation', 'p4.t.aa': 'Aggravated', 'p4.t.stack': 'Stack', 'p4.t.unknown': '?', 'p4.t.jump': 'J Jump', 'p4.t.grace': 'Grace target',
    'p4.n.nomove': 'did not move', 'p4.n.moved': 'moved', 'p4.n.def': 'Defamation', 'p4.n.indef': 'caught in the Defamation', 'p4.n.aa': 'Aggravated Assault',
    'p4.n.stack': 'in a stack of {n}', 'p4.n.nostack': 'outside both stacks', 'p4.n.overlap': 'caught {n} circles', 'p4.n.sacrament': 'hit by a Sacrament',
    'p4.n.jump': 'J Jump on them', 'p4.n.surety': 'link resolved', 'p4.n.apart': 'House Arrest pair {d} y apart', 'p4.n.radiant': 'hit by Radiant Sacrament',
    'p4.n.trine': 'hit by a trine', 'p4.n.nograce': 'outside the stack',
    'p4.l.safe': 'safe clone',
  },
  fr: {
    'p4.m.final_word': 'Prononcé du jugement', 'p4.m.fate_alpha': 'Fate Calibration α', 'p4.m.fate_beta': 'Fate Calibration β', 'p4.m.trines1': 'Triangles 1', 'p4.m.trines2': 'Triangles 2',
    'p4.s.motion': 'Mouvement', 'p4.s.stillness': 'Immobilité', 'p4.s.plaints': 'Diffamation + stack', 'p4.s.sacraments': 'Sacrements',
    'p4.s.start': '0 · Départ', 'p4.s.march': '1 · Après la marche', 'p4.s.resolve': 'Liens + stack', 'p4.s.jump': 'Saut J', 'p4.s.spreads': 'Visée optique : écartés', 'p4.s.stacks': 'Visée optique : stacks', 'p4.s.radiant': 'Sacrement radieux : sous le clone safe',
    'p4.s.wave': 'Vague {n}', 'p4.s.grace': 'Grâce irrésistible',
    'p4.v.motion': 'Mouvement', 'p4.v.stillness': 'Immobilité', 'p4.v.spread': 'écartés', 'p4.v.stack': 'stacks',
    'p4.c.motion': 'Défense {n}', 'p4.c.stillness': 'Défense {n}', 'p4.c.optical': 'Visée optique',
    'p4.t.def': 'Diffamation', 'p4.t.aa': 'Aggravée', 'p4.t.stack': 'Stack', 'p4.t.unknown': '?', 'p4.t.jump': 'Saut J', 'p4.t.grace': 'Cible de la Grâce',
    'p4.n.nomove': 'n\'a pas bougé', 'p4.n.moved': 'a bougé', 'p4.n.def': 'Diffamation', 'p4.n.indef': 'pris dans la Diffamation', 'p4.n.aa': 'Agression aggravée',
    'p4.n.stack': 'dans un stack à {n}', 'p4.n.nostack': 'hors des deux stacks', 'p4.n.overlap': 'a pris {n} cercles', 'p4.n.sacrament': 'touché par un Sacrement',
    'p4.n.jump': 'Saut J sur lui/elle', 'p4.n.surety': 'lien résolu', 'p4.n.apart': 'paire Assignation à {d} y', 'p4.n.radiant': 'touché par le Sacrement radieux',
    'p4.n.trine': 'touché par un triangle', 'p4.n.nograce': 'hors du stack',
    'p4.l.safe': 'clone safe',
  },
  de: {
    'p4.m.final_word': '@Action:18557', 'p4.m.fate_alpha': 'Fate Calibration α', 'p4.m.fate_beta': 'Fate Calibration β', 'p4.m.trines1': '@pack:tea-choice-p4-aj1-order', 'p4.m.trines2': '@pack:tea-choice-p4-aj2-order',
    'p4.s.motion': '@Action:19039', 'p4.s.stillness': '@Action:19040', 'p4.s.plaints': '@pack:tea-p4-word-defamation + @pack:tea-opt-p4-stack', 'p4.s.sacraments': 'Sakramente',
    'p4.s.start': '0 · Start', 'p4.s.march': '1 · Nach dem Marsch', 'p4.s.resolve': 'Tethers + Stack', 'p4.s.jump': 'J Jump', 'p4.s.spreads': 'Visier: verteilen', 'p4.s.stacks': 'Visier: @pack:tea-opt-p4-stack', 'p4.s.radiant': 'Brennendes Sakrament: unter dem sicheren Klon',
    'p4.s.wave': 'Welle {n}', 'p4.s.grace': 'Sammelurteil',
    'p4.v.motion': '@Action:19039', 'p4.v.stillness': '@Action:19040', 'p4.v.spread': 'verteilt', 'p4.v.stack': '@pack:tea-opt-p4-stack',
    'p4.c.motion': '@Action:19039 {n}', 'p4.c.stillness': '@Action:19040 {n}', 'p4.c.optical': 'Visier',
    'p4.t.def': '@pack:tea-p4-word-defamation', 'p4.t.aa': 'Urteil: Erschwerte Strafe', 'p4.t.stack': '@pack:tea-opt-p4-stack', 'p4.t.unknown': '?', 'p4.t.jump': 'J Jump', 'p4.t.grace': 'Ziel von Sammelurteil',
    'p4.n.nomove': 'hat sich nicht bewegt', 'p4.n.moved': 'hat sich bewegt', 'p4.n.def': '@pack:tea-p4-word-defamation','p4.n.indef': 'in der Defamation gefangen', 'p4.n.aa': 'Urteil: Erschwerte Strafe',
    'p4.n.stack': 'in einem Stack von {n}', 'p4.n.nostack': 'außerhalb beider Stacks', 'p4.n.overlap': '{n} Kreise getroffen', 'p4.n.sacrament': 'von einem Sakrament getroffen',
    'p4.n.jump': 'J Jump auf ihn/sie', 'p4.n.surety': 'Verbindung aufgelöst', 'p4.n.apart': 'Urteil: Freiheitsstrafe-Paar {d} y auseinander', 'p4.n.radiant': 'vom Brennenden Sakrament getroffen',
    'p4.n.trine': 'von einer Trine getroffen', 'p4.n.nograce': 'außerhalb des Stacks',
    'p4.l.safe': 'sicherer Klon',
  },
  ja: {
    'p4.m.final_word': '@Action:18557', 'p4.m.fate_alpha': 'Fate Calibration α', 'p4.m.fate_beta': 'Fate Calibration β', 'p4.m.trines1': '@pack:tea-choice-p4-aj1-order', 'p4.m.trines2': '@pack:tea-choice-p4-aj2-order',
    'p4.s.motion': '@Action:19039', 'p4.s.stillness': '@Action:19040','p4.s.plaints': '@pack:tea-p4-word-defamation + @pack:tea-opt-p4-stack', 'p4.s.sacraments': '十字の秘蹟',
    'p4.s.start': '0 · 開始', 'p4.s.march': '1 · 行進の後', 'p4.s.resolve': 'Tethers + スタック', 'p4.s.jump': 'J Jump', 'p4.s.spreads': '照準：散開', 'p4.s.stacks': '照準：スタック', 'p4.s.radiant': '拝火の秘蹟：安全なクローンの下',
    'p4.s.wave': 'ウェーブ {n}', 'p4.s.grace': '連帯刑',
    'p4.v.motion': '@Action:19039', 'p4.v.stillness': '@Action:19040', 'p4.v.spread': '散開', 'p4.v.stack': 'スタック',
    'p4.c.motion': '@Action:19039 {n}', 'p4.c.stillness': '@Action:19040 {n}', 'p4.c.optical': '照準',
    'p4.t.def': '@pack:tea-p4-word-defamation','p4.t.aa': '確定判決：加重罰', 'p4.t.stack': 'スタック', 'p4.t.unknown': '?', 'p4.t.jump': 'J Jump', 'p4.t.grace': '連帯刑の対象',
    'p4.n.nomove': '動かなかった', 'p4.n.moved': '動いた', 'p4.n.def': '@pack:tea-p4-word-defamation','p4.n.indef': 'Defamation に捕まった', 'p4.n.aa': '確定判決：加重罰',
    'p4.n.stack': '{n} 人のスタックの中', 'p4.n.nostack': '両方のスタックの外', 'p4.n.overlap': '{n} 個の円に入った', 'p4.n.sacrament': '十字の秘蹟を受けた',
    'p4.n.jump': 'J Jump を受けた', 'p4.n.surety': 'リンク解決', 'p4.n.apart': '確定判決：接近強制命令のペアが {d} y 離れている', 'p4.n.radiant': '拝火の秘蹟を受けた',
    'p4.n.trine': 'Trine を受けた', 'p4.n.nograce': 'スタックの外',
    'p4.l.safe': '安全なクローン',
  },
};

export function analyses(ctx) {
  const { players, mine, ev, bossCasts, taken, debuffs, where, anchor, between, groups, targetsOf, hitsOn, casters, status, centre, view, step, row, note, player, tag } = ctx;
  const out = [];

  /** The Ordained checks of a window: one step each, a column and a tick per player. */
  const ordained = (v, from, to) => {
    groups(ORDAINED, from, to).slice(0, 2).forEach((g, i) => {
      const motion = g.events.some((e) => MOTION.includes(e.abilityGameID));
      const kind = motion ? 'motion' : 'stillness';
      const s = step(`p4.s.${kind}`, g.ts, { from: i ? v.steps.at(-1)?.ts : from });
      for (const id of players) {
        const got = g.events.filter((e) => e.targetID === id).map((e) => e.abilityGameID);
        const failed = got.includes(A.MOTION_FAIL) || got.includes(A.STILL_FAIL);
        player(v, id).checks[i] = failed ? false : got.length ? true : null;
        if (failed) note(s, id, motion ? 'p4.n.nomove' : 'p4.n.moved', true);
      }
      v.cols[i] = { label: `p4.c.${kind}`, vars: { n: i + 1 }, title: `p4.s.${kind}` };
      v.chips.push({ label: `p4.c.${kind}`, vars: { n: i + 1 }, values: [`p4.v.${kind}`] });
      v.steps.push(s);
    });
  };

  /** Optical Sight: spread (a circle on everybody) or stacks (two shared circles). */
  const optical = (v, from, to) => {
    const shown = [];
    groups([A.OPT_SPREAD, A.OPT_STACK], from, to).slice(0, 2).forEach((g) => {
      const stacks = g.events.some((e) => e.abilityGameID === A.OPT_STACK);
      const s = step(stacks ? 'p4.s.stacks' : 'p4.s.spreads', g.ts, { from: v.steps.at(-1)?.ts });
      shown.push(stacks ? 'p4.v.stack' : 'p4.v.spread');
      if (stacks) {
        // one packet per stack: the players of a packet were in the same circle
        const hit = targetsOf(g, A.OPT_STACK);
        const bunches = new Map();
        for (const e of g.events) {
          if (e.abilityGameID !== A.OPT_STACK || e.type !== 'calculateddamage' || !mine.has(e.targetID)) continue;
          const key = e.packetID ?? e.sourceInstance ?? 0;
          if (!bunches.has(key)) bunches.set(key, new Set());
          bunches.get(key).add(e.targetID);
        }
        for (const b of bunches.values()) {
          const ids = [...b];
          s.areas.push({ shape: 'circle', at: centre(ids, g.ts), r: SIZE.OPT, tone: 'stack' });
          for (const id of ids) note(s, id, 'p4.n.stack', ids.length < 3, { n: ids.length });
        }
        for (const id of players) if (hit.length && !hit.includes(id)) note(s, id, 'p4.n.nostack', true);
      } else {
        for (const id of players) {
          const p = where(id, g.ts)?.at;
          if (p) s.areas.push({ shape: 'circle', at: p, r: SIZE.OPT, tone: 'spread' });
          const n = g.events.filter((e) => e.targetID === id && e.type === 'calculateddamage' && e.abilityGameID === A.OPT_SPREAD).length;
          if (n > 1) note(s, id, 'p4.n.overlap', true, { n });
        }
      }
      v.steps.push(s);
    });
    if (shown.length) v.chips.push({ label: 'p4.c.optical', values: shown });
  };

  // --- the Final Word ---
  const fw = anchor(A.FINAL_WORD);
  if (fw !== null) {
    const v = view(4, 'final_word', 'p4.m.final_word', fw);
    const to = fw + 40000;
    for (const id of players) {
      for (const [sid, tone] of [[S.LB, 'light beacon'], [S.DB, 'dark beacon'], [S.LF, 'light'], [S.DF, 'dark']]) {
        if (status(id, sid, fw - 1000, to)) tag(v, id, { sid }, tone);
      }
    }
    ordained(v, fw, to);
    if (v.steps[0]) v.steps[0].opt = true; // the starting placement: everybody is on their spot for the first Ordained
    optical(v, fw + 20000, fw + 48000);
    out.push(v);
  }

  // --- Fate Calibration alpha ---
  const fa = anchor(A.FC_ALPHA);
  if (fa !== null) {
    const v = view(4, 'fate_alpha', 'p4.m.fate_alpha', fa);
    const to = fa + 24000;
    const g = groups([A.OBLOQUY, A.SEVERITY, A.SOLIDARITY], fa, to)[0];
    let def = [], aa = [], stack = [];
    if (g) {
      def = bossCasts.filter((e) => e.abilityGameID === A.OBLOQUY && e.timestamp >= fa && mine.has(e.targetID)).slice(0, 1).map((e) => e.targetID);
      if (!def.length) def = targetsOf(g, A.OBLOQUY).slice(0, 1);
      aa = targetsOf(g, A.SEVERITY);
      stack = targetsOf(g, A.SOLIDARITY).filter((id) => !def.includes(id));
      for (const id of players) {
        if (def.includes(id)) tag(v, id, { key: 'p4.t.def' }, 'def');
        else if (aa.includes(id)) tag(v, id, { key: 'p4.t.aa' }, 'aa');
        else if (stack.includes(id)) tag(v, id, { key: 'p4.t.stack' }, 'stack');
        else tag(v, id, { key: 'p4.t.unknown' }, 'none');
      }
    }
    ordained(v, fa, to);
    if (g) {
      const s = step('p4.s.plaints', g.ts, { from: v.steps[0]?.ts });
      const c = def[0] && where(def[0], g.ts)?.at;
      if (c) s.areas.push({ shape: 'circle', at: c, r: SIZE.OBLOQUY, tone: 'def' });
      const sc = centre(stack, g.ts);
      if (sc) s.areas.push({ shape: 'circle', at: sc, r: SIZE.SOLIDARITY, tone: 'stack' });
      for (const id of aa) { const p = where(id, g.ts)?.at; if (p) s.areas.push({ shape: 'circle', at: p, r: SIZE.SEVERITY, tone: 'aa' }); }
      for (const id of players) {
        const got = hitsOn(g, id);
        if (got.includes(A.OBLOQUY)) note(s, id, def.includes(id) ? 'p4.n.def' : 'p4.n.indef', !def.includes(id));
        if (got.includes(A.SOLIDARITY)) note(s, id, 'p4.n.stack', stack.length < 3, { n: stack.length });
        if (got.includes(A.SEVERITY)) note(s, id, 'p4.n.aa', def.includes(id));
      }
      v.steps.splice(1, 0, s);
    }
    const sg = groups([A.SACRAMENT], fa, to + 4000)[0];
    if (sg) {
      const s = step('p4.s.sacraments', sg.ts, { from: g?.ts });
      for (const id of players) if (hitsOn(sg, id).includes(A.SACRAMENT)) note(s, id, 'p4.n.sacrament', true);
      v.steps.push(s);
      // the lines of the clones are what every spot of the resolution is chosen against: drawn on every moment of it
      const clones = casters(sg);
      for (const x of v.steps) {
        for (const c of clones) {
          x.areas.push({ shape: 'cross', at: c.at, angle: c.facing || 0, w: SIZE.CROSS_HALF_W, tone: 'unsafe' });
          x.npcs.push({ at: c.at, facing: c.facing, tone: 'unsafe' });
        }
      }
    }
    v.steps.sort((a, b) => a.ts - b.ts);
    for (const x of v.steps) if (x === v.steps[0] || x.key === 'p4.s.plaints') x.opt = true;
    out.push(v);
  }

  // --- Fate Calibration beta ---
  const fb = anchor(A.FC_BETA);
  if (fb !== null) {
    const v = view(4, 'fate_beta', 'p4.m.fate_beta', fb);
    const to = fb + 32000;
    const marks = [[S.LB_ORD, 'light beacon'], [S.DB_ORD, 'dark beacon'], [S.LF_ORD, 'light'], [S.DF_ORD, 'dark'], [S.HOUSE_ARREST, 'arrest'], [S.RESTRAINING, 'restrain']];
    const pairs = { [S.HOUSE_ARREST]: [], [S.RESTRAINING]: [] };
    let start = null;
    for (const id of players) {
      for (const [sid, tone] of marks) {
        const e = status(id, sid, fb - 1000, to);
        if (!e) continue;
        tag(v, id, { sid }, tone);
        if (pairs[sid]) pairs[sid].push(id);
        if (start === null || e.timestamp < start) start = e.timestamp;
      }
    }
    // the march resolves when the Ordained statuses run out
    const ordIds = [S.LB_ORD, S.LF_ORD, S.DB_ORD, S.DF_ORD].map((s) => 1000000 + s);
    const end = start === null ? null : debuffs.find((e) => e.type === 'removedebuff' && ordIds.includes(e.abilityGameID) && e.timestamp > start && e.timestamp < to)?.timestamp ?? null;
    const g = groups([A.SOLIDARITY, A.SURETY], fb, to, 600)[0];
    const jg = groups([A.JJUMP], fb, to)[0];
    const jumped = jg ? targetsOf(jg, A.JJUMP) : [];
    const shared = g ? targetsOf(g, A.SOLIDARITY) : [];
    for (const id of jumped) tag(v, id, { key: 'p4.t.jump' }, 'jump');
    const links = (s) => {
      for (const [sid, ids] of Object.entries(pairs)) {
        if (ids.length !== 2) continue;
        const [a, b] = ids.map((id) => row(s, id)?.at);
        if (a && b) s.lines.push({ from: a, to: b, tone: Number(sid) === S.HOUSE_ARREST ? 'arrest' : 'restrain', dashed: Number(sid) === S.RESTRAINING, d: Math.hypot(a[0] - b[0], a[1] - b[1]) });
      }
      for (const l of s.lines) l.label = `${l.d.toFixed(0)} y`;
    };
    if (start !== null) { const s = step('p4.s.start', start, { facings: true, opt: true, zoom: 'Two' }); links(s); v.steps.push(s); }
    if (end !== null) { const s = step('p4.s.march', end, { from: start, moves: true, facings: true, opt: true }); links(s); v.steps.push(s); }
    if (g) {
      const s = step('p4.s.resolve', g.ts, { from: end ?? start ?? fb });
      links(s);
      const c = centre(shared, g.ts);
      if (c) s.areas.push({ shape: 'circle', at: c, r: SIZE.SOLIDARITY, tone: 'stack' });
      for (const id of players) {
        if (shared.includes(id)) note(s, id, 'p4.n.stack', shared.length < 3, { n: shared.length });
        if (hitsOn(g, id).includes(A.SURETY)) note(s, id, 'p4.n.surety', false);
      }
      for (const l of s.lines) if (l.tone === 'arrest' && l.d > SIZE.HOUSE_ARREST + 1) for (const id of pairs[S.HOUSE_ARREST]) note(s, id, 'p4.n.apart', true, { d: l.d.toFixed(1) });
      v.steps.push(s);
    }
    if (jg) {
      const s = step('p4.s.jump', jg.ts, { from: g?.ts });
      for (const id of jumped) { const p = where(id, jg.ts)?.at; if (p) s.areas.push({ shape: 'circle', at: p, r: SIZE.JJUMP, tone: 'jump' }); note(s, id, 'p4.n.jump', false); }
      for (const c of casters(jg)) s.npcs.push({ at: c.at, facing: c.facing, tone: 'jump' });
      v.steps.push(s);
    }
    optical(v, (jg?.ts ?? g?.ts ?? fb) + 1000, to + 4000);
    const rg = groups([A.RADIANT], fb, to + 8000)[0];
    if (rg) {
      const s = step('p4.s.radiant', rg.ts, { from: v.steps.at(-1)?.ts });
      const c = casters(rg)[0];
      if (c) {
        s.areas.push({ shape: 'donut', at: c.at, r: SIZE.DONUT_IN, tone: 'unsafe' });
        s.npcs.push({ at: c.at, facing: c.facing, tone: 'safe', label: 'p4.l.safe' });
      }
      for (const id of players) if (hitsOn(rg, id).includes(A.RADIANT)) note(s, id, 'p4.n.radiant', true);
      v.steps.push(s);
    }
    out.push(v);
  }

  // --- Almighty Judgment (the trines), twice ---
  let after = -Infinity;
  for (const n of [1, 2]) {
    const aj = anchor(A.AJ, after);
    if (aj === null) break;
    after = aj + 15000;
    const v = view(4, `trines${n}`, `p4.m.trines${n}`, aj);
    const shows = groups([A.AJ_SHOW], aj, aj + 14000, 800).slice(0, 3);
    const hits = groups([A.AJ_HIT], aj, aj + 20000, 800).slice(0, 3);
    // the circles of a wave are where its visual was cast (the hit's own caster position can be a stale one)
    const circles = (i, tone) => (shows[i] ? casters(shows[i]).map((c) => ({ shape: 'circle', at: c.at, r: SIZE.TRINE, tone })) : []);
    hits.forEach((g, i) => {
      const s = step('p4.s.wave', g.ts, { vars: { n: i + 1 }, from: i ? hits[i - 1].ts : aj, opt: true });
      s.areas.push(...circles(i, 'unsafe'), ...circles(i + 1, 'next'));
      for (const id of players) if (hitsOn(g, id).includes(A.AJ_HIT)) note(s, id, 'p4.n.trine', true);
      v.steps.push(s);
    });
    const gg = groups([A.GRACE], aj, aj + 30000)[0];
    if (gg) {
      const s = step('p4.s.grace', gg.ts, { from: hits.at(-1)?.ts, opt: true });
      const hit = targetsOf(gg, A.GRACE);
      const target = bossCasts.find((e) => e.abilityGameID === 18580 && e.timestamp >= aj && mine.has(e.targetID))?.targetID;
      const c = (target && where(target, gg.ts)?.at) || centre(hit, gg.ts);
      if (target) tag(v, target, { key: 'p4.t.grace' }, 'stack');
      if (c) s.areas.push({ shape: 'circle', at: c, r: SIZE.GRACE, tone: 'stack' });
      for (const id of players) {
        if (hit.includes(id)) note(s, id, 'p4.n.stack', false, { n: hit.length });
        else if (hit.length && !row(s, id).died) note(s, id, 'p4.n.nograce', true);
      }
      v.steps.push(s);
    }
    if (v.steps.length) out.push(v);
  }
  return out;
}
