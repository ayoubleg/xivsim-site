// The P2 mechanics of a pull (Brute Justice and Cruise Chaser): the Limit Cut, the four Nisi passes up to the Gavel,
// the Water / Lightning sets and what becomes of the tornadoes the first two leave. Contract of a view: core.js.
//
// Sizes of the areas are the ones of the pack (phases/p2/params.toml); centres and directions come from the log. The
// casters of the Hawk Blasters and of the stacks report stale places: the stacks are drawn on their holders, the
// tornadoes where the Water holder stood when the Water went off.
import { at, facingOf, dist, enumeration } from './core.js';

const A = {
  HAWK: 18480, ALPHA: 18484, BLASSTY: 19279, PROPELLER: 18482, GAVEL: 18492, FLARE_HIT: 18502, WAVE: 18496,
  THUNDER: 18497, ICE: 18511, STASIS: 18522, ENUM: 18512,
};
const S = { WATER: 2142, LIGHTNING: 2143, WATER_VULN: 2144, LIGHTNING_VULN: 2145 };
const NISI = { 2222: 'α', 2223: 'β', 2137: 'γ', 2138: 'δ' };
const JUDGMENT = { 2224: 'α', 2225: 'β', 2139: 'γ', 2140: 'δ' };
const LETTER_TONE = { 'α': 'def', 'β': 'stack', 'γ': 'light', 'δ': 'dark' };
export const SIZE = {
  ALPHA_R: 30, ALPHA_HALF: Math.PI / 4, BLASSTY_LEN: 55, BLASSTY_HALF_W: 5, STACK: 8, ICE: 6, FREEZE: 11,
  FLARE_R: 40, FLARE_HALF: Math.PI / 4, WATER_MIN: 3, WATER_MAX: 6, LIGHTNING: 2, ENUM: 5,
};

export const TEXTS = {
  en: {
    'p2.m.limit_cut': 'Limit Cut', 'p2.m.nisi': 'Nisi and Gavel', 'p2.m.stacks': 'Water and Lightning', 'p2.m.tornadoes': 'Tornadoes: ice, flame, Propeller',
    'p2.s.alpha': '{n} · Alpha Sword', 'p2.s.blassty': '{n} · Super Blassty Charge',
    'p2.s.nisi': 'Nisi handed out', 'p2.s.pass': 'Pass {n}', 'p2.s.judgment': 'Final Judgment', 'p2.s.gavel': 'Pass 4 + Gavel (BPOG)', 'p2.m.enum': 'Enumeration', 'p2.s.enum': 'Enumerations',
    'p2.s.apply': 'Set {n}: debuffs', 'p2.s.resolve': 'Set {n}: stacks',
    'p2.s.water1': '1st Water: tornado dropped', 'p2.s.ice': 'Ice Missile: tornado frozen', 'p2.s.water2': '2nd Water: tornado dropped',
    'p2.s.flare': 'Flarethrower: 2nd tornado', 'p2.s.propeller': 'Propeller Wind: behind the Gaol',
    'p2.c.strike': 'Own hit', 'p2.c.clear': 'Others\' hits','p2.c.pass': 'Pass {n}', 'p2.c.gavel': 'Gavel', 'p2.c.set': 'Set {n}', 'p2.c.water1': 'Water 1', 'p2.c.ice': 'Ice', 'p2.c.water2': 'Water 2', 'p2.c.flare': 'Flames', 'p2.c.propeller': 'Wind',
    'p2.t.number': 'No. {n}', 'p2.t.ice': 'Ice Missile', 'p2.t.drop1': 'Water 1', 'p2.t.drop2': 'Water 2', 'p2.t.flare': 'Flarethrower tank',
    'p2.n.own': 'took No. {n}', 'p2.n.ownSpoilt': '{who} inside their No. {n}','p2.n.missed': 'their hit No. {n} missed them', 'p2.n.kept': 'kept Nisi {l}, needed by {who}', 'p2.n.neither': 'in neither stack','p2.n.caught': 'caught in No. {n}', 'p2.n.hawk': 'hit by a Hawk Blaster',
    'p2.n.given': 'receives Nisi {l}', 'p2.n.gives': 'passes Nisi {l}', 'p2.n.expired': 'Nisi {l} ran out, passed to nobody',
    'p2.n.verdict_ok': 'holds Nisi {need}, as asked', 'p2.n.verdict_bad': 'Judgment {need}, holds Nisi {have}', 'p2.n.verdict_none': 'Judgment {need}, no Nisi',
    'p2.n.water': 'gets the Water', 'p2.n.lightning': 'gets the Lightning', 'p2.n.lost_water': 'lost the Water early', 'p2.n.lost_lightning': 'lost the Lightning early',
    'p2.n.in_water': 'in the Water stack ({n})', 'p2.n.in_lightning': 'in the Lightning stack ({n})', 'p2.n.vuln': 'stacked again under Resistance Down',
    'p2.n.drop': 'leaves the tornado here', 'p2.n.ice': 'drops the ice {d} y from the tornado', 'p2.n.nofreeze': 'ice {d} y from the tornado: too far to freeze it',
    'p2.n.iced': 'caught in the ice', 'p2.n.flare': 'takes the Flarethrower', 'p2.n.flared': 'caught in the Flarethrower', 'p2.n.flaremiss': 'Flarethrower not aimed at the tornado',
    'p2.n.propeller': 'not hidden from Propeller Wind',
    'p2.l.tornado': 'tornado', 'p2.l.gaol': 'Gelid Gaol',
  },
  fr: {
    'p2.m.limit_cut': 'Dépassement de limites', 'p2.m.nisi': 'Nisi et Conclusion de procès', 'p2.m.stacks': 'Eau et Foudre', 'p2.m.tornadoes': 'Tornades : glace, flammes, Vent turbine',
    'p2.s.alpha': '{n} · Épée alpha', 'p2.s.blassty': '{n} · Super charge Blassty',
    'p2.s.nisi': 'Distribution des Nisi', 'p2.s.pass': 'Passe {n}', 'p2.s.judgment': 'Jugement définitif', 'p2.s.gavel': 'Passe 4 + Conclusion de procès (BPOG)', 'p2.m.enum': 'Énumération', 'p2.s.enum': 'Énumérations',
    'p2.s.apply': 'Série {n} : debuffs', 'p2.s.resolve': 'Série {n} : stacks',
    'p2.s.water1': '1re Eau : pose de la tornade', 'p2.s.ice': 'Missile de glace : tornade gelée', 'p2.s.water2': '2e Eau : pose de la tornade',
    'p2.s.flare': 'Lance-brasiers : 2e tornade', 'p2.s.propeller': 'Vent turbine : derrière la geôle',
    'p2.c.strike': 'Son coup', 'p2.c.clear': 'Coups des autres','p2.c.pass': 'Passe {n}', 'p2.c.gavel': 'Conclusion', 'p2.c.set': 'Série {n}', 'p2.c.water1': 'Eau 1', 'p2.c.ice': 'Glace', 'p2.c.water2': 'Eau 2', 'p2.c.flare': 'Flammes', 'p2.c.propeller': 'Vent',
    'p2.t.number': 'N° {n}', 'p2.t.ice': 'Missile de glace', 'p2.t.drop1': 'Eau 1', 'p2.t.drop2': 'Eau 2', 'p2.t.flare': 'Tank des flammes',
    'p2.n.own': 'a pris le n° {n}', 'p2.n.ownSpoilt': '{who} dans son n° {n}','p2.n.missed': 'son coup n° {n} ne l\'a pas touché', 'p2.n.kept': 'a gardé le Nisi {l} attendu par {who}', 'p2.n.neither': 'dans aucun des deux stacks', 'p2.n.caught': 'pris dans le n° {n}', 'p2.n.hawk': 'touché par un Canon faucon',
    'p2.n.given': 'reçoit le Nisi {l}', 'p2.n.gives': 'transmet le Nisi {l}', 'p2.n.expired': 'Nisi {l} expiré sans être transmis',
    'p2.n.verdict_ok': 'a le Nisi {need} demandé', 'p2.n.verdict_bad': 'Jugement {need}, a le Nisi {have}', 'p2.n.verdict_none': 'Jugement {need}, aucun Nisi',
    'p2.n.water': 'reçoit l\'Eau', 'p2.n.lightning': 'reçoit la Foudre', 'p2.n.lost_water': 'Eau perdue avant l\'heure', 'p2.n.lost_lightning': 'Foudre perdue avant l\'heure',
    'p2.n.in_water': 'dans le stack Eau ({n})', 'p2.n.in_lightning': 'dans le stack Foudre ({n})', 'p2.n.vuln': 'a restacké sous Résistance amoindrie',
    'p2.n.drop': 'pose la tornade ici', 'p2.n.ice': 'pose la glace à {d} y de la tornade', 'p2.n.nofreeze': 'glace à {d} y de la tornade : trop loin pour la geler',
    'p2.n.iced': 'pris dans la glace', 'p2.n.flare': 'prend le Lance-brasiers', 'p2.n.flared': 'pris dans le Lance-brasiers', 'p2.n.flaremiss': 'Lance-brasiers pas orienté vers la tornade',
    'p2.n.propeller': 'pas à l\'abri du Vent turbine',
    'p2.l.tornado': 'tornade', 'p2.l.gaol': 'geôle de glace',
  },
  de: {
    'p2.m.limit_cut': 'Grenzwertüberschreitung', 'p2.m.nisi': 'Nisi und Prozessende', 'p2.m.stacks': 'Water und Lightning', 'p2.m.tornadoes': 'Tornados: Eis, Flammen, Luftschraube',
    'p2.s.alpha': '{n} · Alpha Sword', 'p2.s.blassty': '{n} · Super Blassty Charge',
    'p2.s.nisi': 'Nisi verteilt', 'p2.s.pass': 'Weitergabe {n}', 'p2.s.judgment': 'Final Judgment', 'p2.s.gavel': 'Weitergabe 4 + Prozessende (BPOG)', 'p2.m.enum': '@Action:18512', 'p2.s.enum': '@Action:18512',
    'p2.s.apply': 'Satz {n}: Debuffs', 'p2.s.resolve': 'Satz {n}: Stacks',
    'p2.s.water1': '1. Water: Tornado abgelegt', 'p2.s.ice': 'Ice Missile: Tornado eingefroren', 'p2.s.water2': '2. Water: Tornado abgelegt',
    'p2.s.flare': 'Großflammenwerfer: 2. Tornado', 'p2.s.propeller': 'Luftschraube: hinter dem Gefängnis',
    'p2.c.strike': 'Eigener Treffer', 'p2.c.clear': 'Treffer der anderen', 'p2.c.pass': 'Weitergabe {n}', 'p2.c.gavel': 'Prozessende', 'p2.c.set': 'Satz {n}', 'p2.c.water1': 'Water 1', 'p2.c.ice': 'Eis', 'p2.c.water2': 'Water 2', 'p2.c.flare': 'Flammen', 'p2.c.propeller': '@Action:18482',
    'p2.t.number': 'Nr. {n}', 'p2.t.ice': 'Ice Missile', 'p2.t.drop1': 'Water 1', 'p2.t.drop2': 'Water 2', 'p2.t.flare': 'Tank des Großflammenwerfers',
    'p2.n.own': 'hat Nr. {n} genommen', 'p2.n.ownSpoilt': '{who} in ihrer Nr. {n}', 'p2.n.missed': 'sein Treffer Nr. {n} hat ihn verfehlt', 'p2.n.kept': 'hat Nisi {l} behalten, gebraucht von {who}', 'p2.n.neither': 'in keinem Stack', 'p2.n.caught': 'in Nr. {n} gefangen', 'p2.n.hawk': 'von einem Hawk Blaster getroffen',
    'p2.n.given': 'erhält Nisi {l}', 'p2.n.gives': 'gibt Nisi {l} weiter', 'p2.n.expired': 'Nisi {l} abgelaufen, an niemanden weitergegeben',
    'p2.n.verdict_ok': 'hält Nisi {need}, wie verlangt', 'p2.n.verdict_bad': 'Urteil {need}, hält Nisi {have}', 'p2.n.verdict_none': 'Urteil {need}, kein Nisi',
    'p2.n.water': 'erhält das Water', 'p2.n.lightning': 'erhält das Lightning', 'p2.n.lost_water': 'hat das Water vorzeitig verloren', 'p2.n.lost_lightning': 'hat das Lightning vorzeitig verloren',
    'p2.n.in_water': 'im Water-Stack ({n})', 'p2.n.in_lightning': 'im Lightning-Stack ({n})', 'p2.n.vuln': 'erneut gestackt unter Resistance Down',
    'p2.n.drop': 'legt den Tornado hier ab', 'p2.n.ice': 'legt das Eis {d} y vom Tornado ab', 'p2.n.nofreeze': 'Eis {d} y vom Tornado: zu weit, um es einzufrieren',
    'p2.n.iced': 'im Eis gefangen', 'p2.n.flare': 'übernimmt den Großflammenwerfer', 'p2.n.flared': 'im Großflammenwerfer gefangen', 'p2.n.flaremiss': 'Großflammenwerfer nicht auf den Tornado gerichtet',
    'p2.n.propeller': 'nicht vor der Luftschraube versteckt',
    'p2.l.tornado': 'Tornado', 'p2.l.gaol': 'Gelid Gaol',
  },
  ja: {
    'p2.m.limit_cut': 'リミッターカット', 'p2.m.nisi': 'Nisiと最後の審判', 'p2.m.stacks': 'Water と Lightning', 'p2.m.tornadoes': '竜巻：氷・炎・プロペラウィンド',
    'p2.s.alpha': '{n} · Alpha Sword', 'p2.s.blassty': '{n} · Super Blassty Charge',
    'p2.s.nisi': 'Nisi の配布', 'p2.s.pass': '{n} 回目の受け渡し', 'p2.s.judgment': 'Final Judgment', 'p2.s.gavel': '4回目の受け渡し + 最後の審判：結審 (BPOG)', 'p2.m.enum': 'カウント', 'p2.s.enum': 'カウント',
    'p2.s.apply': 'セット {n}: デバフ', 'p2.s.resolve': 'セット {n}: スタック',
    'p2.s.water1': '1回目の Water: 竜巻を置く', 'p2.s.ice': 'Ice Missile: 竜巻を凍らせる', 'p2.s.water2': '2回目の Water: 竜巻を置く',
    'p2.s.flare': '大火炎放射: 2つ目の竜巻', 'p2.s.propeller': 'プロペラウィンド: 監獄の裏',
    'p2.c.strike': '自分の攻撃', 'p2.c.clear': '他の人の攻撃', 'p2.c.pass': '{n} 回目の受け渡し', 'p2.c.gavel': '結審', 'p2.c.set': 'セット {n}', 'p2.c.water1': 'Water 1', 'p2.c.ice': '氷', 'p2.c.water2': 'Water 2', 'p2.c.flare': '炎', 'p2.c.propeller': '風',
    'p2.t.number': '番号 {n}', 'p2.t.ice': 'Ice Missile', 'p2.t.drop1': 'Water 1', 'p2.t.drop2': 'Water 2', 'p2.t.flare': '大火炎放射のタンク',
    'p2.n.own': '番号 {n} を取った', 'p2.n.ownSpoilt': '{who} が自分の番号 {n} の中にいる', 'p2.n.missed': '番号 {n} の攻撃が当たらなかった', 'p2.n.kept': 'Nisi {l} を保持、{who} が必要', 'p2.n.neither': 'どちらのスタックにもいない', 'p2.n.caught': '番号 {n} に捕まった', 'p2.n.hawk': 'Hawk Blaster を受けた',
    'p2.n.given': 'Nisi {l} を受け取る', 'p2.n.gives': 'Nisi {l} を渡す', 'p2.n.expired': 'Nisi {l} が切れ、誰にも渡されなかった',
    'p2.n.verdict_ok': '求められた Nisi {need} を保持', 'p2.n.verdict_bad': '判決 {need}、Nisi {have} を保持', 'p2.n.verdict_none': '判決 {need}、Nisi なし',
    'p2.n.water': 'Water を受け取る', 'p2.n.lightning': 'Lightning を受け取る', 'p2.n.lost_water': 'Water を早く失った', 'p2.n.lost_lightning': 'Lightning を早く失った',
    'p2.n.in_water': 'Water のスタックの中（{n}）', 'p2.n.in_lightning': 'Lightning のスタックの中（{n}）', 'p2.n.vuln': 'Resistance Down の下で再びスタック',
    'p2.n.drop': '竜巻をここに置く', 'p2.n.ice': '竜巻から {d} y の位置に氷を置く', 'p2.n.nofreeze': '竜巻から {d} y の氷: 凍らせるには遠すぎる',
    'p2.n.iced': '氷に捕まった', 'p2.n.flare': '大火炎放射を担当', 'p2.n.flared': '大火炎放射に捕まった', 'p2.n.flaremiss': '大火炎放射が竜巻に向いていない',
    'p2.n.propeller': 'プロペラウィンドから隠れていない',
    'p2.l.tornado': '竜巻', 'p2.l.gaol': 'Gelid Gaol',
  },
};

export function analyses(ctx) {
  const { jobOf, pull, players,mine, bossCasts, taken, deaths, debuffs, where, anchor, between, groups, targetsOf, casters, holds, view, step, row, note, player, tag } = ctx;
  const out = [];
  const first = anchor(A.ALPHA);
  if (first === null) return out;
  const start = first - 15000;
  const end = anchor(A.STASIS, first) ?? pull.fight.endTime;
  const gavel = anchor(A.GAVEL, first);
  const sidOf = (e) => e.abilityGameID - 1000000;
  const statusEvents = (sids, type) => debuffs.filter((e) => e.type === type && mine.has(e.targetID) && sids.includes(sidOf(e)) && e.timestamp >= start && e.timestamp <= end);
  /** Events closer than `gap` ms to the one before them form one wave. */
  const waves = (list, gap) => list.reduce((acc, e) => {
    const w = acc[acc.length - 1];
    if (w && e.timestamp - w[w.length - 1].timestamp <= gap) w.push(e); else acc.push([e]);
    return acc;
  }, []);
  /** Sets a column of the table, empty for everybody. */
  const column = (v, i, col) => { v.cols[i] = col; for (const p of v.players) p.checks[i] = null; };
  const mark = (v, id, i, ok) => { const p = player(v, id); if (p && p.checks[i] !== false) p.checks[i] = ok; };
  const diedNear = (id, ts, before = 1500, after = 600) => deaths.some((d) => d.targetID === id && d.timestamp >= ts - before && d.timestamp <= ts + after);

  // --- Limit Cut: the eight hits of Cruise Chaser, the n-th one aimed at number n ---
  const strikes = bossCasts.filter((e) => (e.abilityGameID === A.ALPHA || e.abilityGameID === A.BLASSTY) && e.timestamp >= start && e.timestamp <= first + 22000).slice(0, 8);
  {
    const v = view(2, 'limit_cut', 'p2.m.limit_cut', first);
    column(v, 0, { label: 'p2.c.strike' });
    column(v, 1, { label: 'p2.c.clear' });
    strikes.forEach((c, i) => {
      const n = i + 1;
      const alpha = c.abilityGameID === A.ALPHA;
      const s = step(alpha ? 'p2.s.alpha' : 'p2.s.blassty', c.timestamp, { vars: { n }, from: strikes[i - 1]?.timestamp ?? c.timestamp - 4000, facings: true, opt: true });
      const hits = between(taken, c.timestamp - 100, c.timestamp + 600).filter((e) => e.abilityGameID === c.abilityGameID);
      // some casts name no player: the number is then the one hit that no other strike is aimed at
      const spare = [...new Set(hits.map((e) => e.targetID))].filter((id) => !strikes.some((x) => x.targetID === id));
      const target = mine.has(c.targetID) ? c.targetID : spare.length === 1 ? spare[0] : null;
      const cc = at(c.sourceResources);
      const aim = target && (at(hits.find((e) => e.targetID === target)?.targetResources) || where(target, c.timestamp)?.at);
      if (cc) {
        s.npcs.push({ at: cc, tone: 'boss' });
        // without anybody to aim at, Cruise Chaser's own facing still tells where the sword went
        const angle = aim ? Math.atan2(aim[1] - cc[1], aim[0] - cc[0]) : alpha ? facingOf(c.sourceResources) : null;
        if (angle !== null) {
          s.areas.push(alpha ? { shape: 'cone', at: cc, angle, half: SIZE.ALPHA_HALF, r: SIZE.ALPHA_R, tone: 'unsafe' }
            : { shape: 'rect', at: cc, angle, w: SIZE.BLASSTY_HALF_W, len: SIZE.BLASSTY_LEN, tone: 'unsafe' });
        }
      }
      if (target) tag(v, target, { key: 'p2.t.number', vars: { n } }, n % 2 ? 'aa' : 'stack');
      s.opt = target ? [target] : false; // only whoever takes the hit has a spot to be judged against
      for (const id of new Set(hits.map((e) => e.targetID))) {
        note(s, id, id === target ? 'p2.n.own' : 'p2.n.caught', id !== target, { n });
        // somebody inside spoils the number's own hit; for whoever walked in, it counts against the others' hits only
        if (id !== target) { mark(v, id, 1, false); if (target) mark(v, target, 0, false); }
      }
      const inside = [...new Set(hits.map((e) => e.targetID))].filter((id) => target && id !== target);
      if (inside.length) note(s, target, 'p2.n.ownSpoilt', true, { n, who: inside.map(jobOf).join(', ') });
      if (hits.length) for (const id of players) if (!hits.some((e) => e.targetID === id) && !deaths.some((d) => d.targetID === id && d.timestamp < c.timestamp)) mark(v, id, 1, true);
      if (target && hits.some((e) => e.targetID === target)) mark(v, target, 0, true);
      else if (target && hits.length && !deaths.some((d) => d.targetID === target && d.timestamp < c.timestamp)) {
        note(s, target, 'p2.n.missed', true, { n });
        mark(v, target, 0, false);
      }
      v.steps.push(s);
    });
    // a Hawk Blaster hit goes with the hit of Cruise Chaser nearest in time
    for (const e of between(taken, start, first + 20000)) {
      if (e.abilityGameID !== A.HAWK || e.type !== 'calculateddamage') continue;
      const s = [...v.steps].sort((a, b) => Math.abs(a.ts - e.timestamp) - Math.abs(b.ts - e.timestamp))[0];
      if (s) note(s, e.targetID, 'p2.n.hawk', true);
    }
    if (v.steps.length) out.push(v);
  }

  // --- Nisi: handed out, passed on by contact, matched against the Final Judgment at the Gavel ---
  const nisiSids = Object.keys(NISI).map(Number);
  const nisiWaves = waves(statusEvents(nisiSids, 'applydebuff'), 8000);
  if (nisiWaves.length) {
    const v = view(2, 'nisi', 'p2.m.nisi', nisiWaves[0][0].timestamp);
    const nisiAt = (id, ts) => nisiSids.find((sid) => holds(id, sid, ts));
    nisiWaves.forEach((wave, i) => {
      const ts = wave[wave.length - 1].timestamp + 100;
      const s = step(i ? 'p2.s.pass' : 'p2.s.nisi', ts, { vars: i ? { n: i } : undefined, from: i ? wave[0].timestamp - 5000 : undefined });
      if (i && i < 4) column(v, i - 1, { label: 'p2.c.pass', vars: { n: i } });
      for (const e of wave) {
        const sid = sidOf(e);
        const l = NISI[sid];
        const id = e.targetID;
        if (!i) { tag(v, id, { sid }, LETTER_TONE[l]); note(s, id, 'p2.n.given', false, { l }); continue; }
        note(s, id, 'p2.n.given', false, { l });
        mark(v, id, i - 1, true);
        const to = where(id, e.timestamp)?.at;
        const giver = players.filter((p) => p !== id && holds(p, sid, e.timestamp - 50))
          .map((p) => ({ p, at: where(p, e.timestamp)?.at })).filter((x) => x.at && to).sort((a, b) => dist(a.at, to) - dist(b.at, to))[0];
        if (giver) { note(s, giver.p, 'p2.n.gives', false, { l }); mark(v, giver.p, i - 1, true); s.lines.push({ from: giver.at, to, tone: LETTER_TONE[l], label: l }); }
      }
      v.steps.push(s);
    });
    const judged = statusEvents(Object.keys(JUDGMENT).map(Number), 'applydebuff');
    if (judged.length) {
      const s = step('p2.s.judgment', judged[judged.length - 1].timestamp + 100);
      for (const e of judged) tag(v, e.targetID, { sid: sidOf(e) }, LETTER_TONE[JUDGMENT[sidOf(e)]]);
      v.steps.push(s);
    }
    if (gavel !== null && gavel <= end && judged.length) {
      const s = step('p2.s.gavel', gavel, { from: nisiWaves.at(-1).at(-1).timestamp });
      const i = Math.min(Math.max(nisiWaves.length - 1, 0), 3);
      column(v, i, { label: 'p2.c.gavel' });
      // the fourth pass is made for the Gavel: one moment
      const last = v.steps.findIndex((x) => x.key === 'p2.s.pass' && x.vars.n === 4);
      if (last >= 0) {
        const [p4] = v.steps.splice(last, 1);
        s.lines.push(...p4.lines);
        for (const r of p4.rows) for (const n of r.notes) note(s, r.id, n.key, n.bad, n.vars);
      }
      for (const e of judged) {
        const id = e.targetID;
        if (diedNear(id, gavel, gavel - e.timestamp, -500)) continue;
        const need = JUDGMENT[sidOf(e)];
        const have = NISI[nisiAt(id, gavel - 300)];
        const ok = have === need;
        note(s, id, ok ? 'p2.n.verdict_ok' : have ? 'p2.n.verdict_bad' : 'p2.n.verdict_none', !ok, { need, have });
        mark(v, id, i, ok);
        if (ok) continue;
        // the other end of the missing pass: who still holds the letter asked for without being asked for it
        const asked = (p) => JUDGMENT[sidOf(judged.find((x) => x.targetID === p) || { abilityGameID: 0 })];
        for (const p of players) {
          if (p !== id && NISI[nisiAt(p, gavel - 300)] === need && asked(p) !== need) note(s, p, 'p2.n.kept', false, { l: need, who: jobOf(id) });
        }
      }
      v.steps.push(s);
    }
    // a letter that runs out while nobody else holds it is lost for good
    for (const r of statusEvents(nisiSids, 'removedebuff')) {
      const ts = r.timestamp;
      if (ts >= (gavel ?? Infinity) - 1000 || ts >= pull.fight.endTime - 5000 || diedNear(r.targetID, ts)) continue;
      const sid = sidOf(r);
      if (players.some((id) => holds(id, sid, ts + 600))) continue;
      const s = [...v.steps].reverse().find((x) => x.ts <= ts + 600) || v.steps[0];
      note(s, r.targetID, 'p2.n.expired', true, { l: NISI[sid] });
      const i = v.steps.indexOf(s) - 1;
      if (i >= 0 && v.cols[i]) player(v, r.targetID).checks[i] = false;
    }
    v.steps.sort((a, b) => a.ts - b.ts);
    out.push(v);
  }

  // --- Compressed Water / Lightning: four sets, the Lightning going on to whoever shared the one before ---
  const sets = waves(statusEvents([S.WATER, S.LIGHTNING], 'applydebuff'), 4000).slice(0, 4).map((wave) => {
    const ts = wave[wave.length - 1].timestamp;
    const holder = (sid) => wave.find((e) => sidOf(e) === sid)?.targetID;
    const g = groups([A.WAVE, A.THUNDER], ts + 20000, Math.min(ts + 33000, end))[0] || null;
    return { wave, ts, water: holder(S.WATER), lightning: holder(S.LIGHTNING), g };
  });
  if (sets.length) {
    const v = view(2, 'stacks', 'p2.m.stacks', sets[0].ts);
    const tagged = new Set();
    sets.forEach((set, i) => {
      const n = i + 1;
      column(v, i, { label: 'p2.c.set', vars: { n } });
      const a = step('p2.s.apply', set.ts + 100, { vars: { n } });
      const r = set.g ? step('p2.s.resolve', set.g.ts, { vars: { n }, from: set.ts }) : null;
      for (const e of set.wave) {
        const sid = sidOf(e);
        const water = sid === S.WATER;
        note(a, e.targetID, water ? 'p2.n.water' : 'p2.n.lightning', false);
        if (!tagged.has(`${e.targetID}:${sid}`)) { tagged.add(`${e.targetID}:${sid}`); tag(v, e.targetID, { sid }, water ? 'water' : 'lightning'); }
        const gone = debuffs.find((x) => x.type === 'removedebuff' && x.targetID === e.targetID && x.abilityGameID === e.abilityGameID && x.timestamp > e.timestamp);
        const early = gone && gone.timestamp - e.timestamp < 27500 && gone.timestamp < Math.min(gavel ?? Infinity, pull.fight.endTime) - 1000;
        if (early) { note(r || a, e.targetID, water ? 'p2.n.lost_water' : 'p2.n.lost_lightning', true); mark(v, e.targetID, i, false); }
      }
      const from = sets[i - 1]?.lightning;
      const p = from && where(from, set.ts)?.at;
      const q = set.lightning && where(set.lightning, set.ts)?.at;
      if (p && q && from !== set.lightning) a.lines.push({ from: p, to: q, tone: 'lightning' });
      v.steps.push(a);
      if (!r) return;
      for (const [kind, aid, holder, sid, vuln] of [['water', A.WAVE, set.water, S.WATER, S.WATER_VULN], ['lightning', A.THUNDER, set.lightning, S.LIGHTNING, S.LIGHTNING_VULN]]) {
        const hit = targetsOf(set.g, aid);
        if (!hit.length) continue;
        const c = holder && where(holder, set.g.ts)?.at;
        if (c) r.areas.push({ shape: 'circle', at: c, r: SIZE.STACK, tone: kind });
        const wrong = sid === S.WATER ? hit.length < SIZE.WATER_MIN || hit.length > SIZE.WATER_MAX : hit.length !== SIZE.LIGHTNING;
        for (const id of hit) {
          note(r, id, `p2.n.in_${kind}`, wrong, { n: hit.length });
          const again = holds(id, vuln, set.g.ts - 700);
          if (again) note(r, id, 'p2.n.vuln', true);
          mark(v, id, i, !wrong && !again);
        }
      }
      // a stack that was short: name who stood in neither of the two
      if (r.rows.some((x) => x.notes.some((m) => m.bad && m.key.startsWith('p2.n.in_')))) {
        const inside = new Set([...targetsOf(set.g, A.WAVE), ...targetsOf(set.g, A.THUNDER)]);
        for (const x of r.rows) if (!inside.has(x.id) && !x.died) note(r, x.id, 'p2.n.neither', false);
      }
      v.steps.push(r);
    });
    v.steps.sort((a, b) => a.ts - b.ts);
    out.push(v);
  }

  // --- Enumeration (with the first Ice Missile) ---
  const en = anchor(A.ENUM, first);
  if (en !== null && en <= end) {
    const v = view(2, 'enumeration', 'p2.m.enum', en);
    const s = step('p2.s.enum', en);
    enumeration(ctx, v, s, SIZE.ENUM);
    v.steps.push(s);
    out.push(v);
  }

  // --- the tornadoes of the first two Waters: one frozen by the Ice Missile, one burnt by the Flarethrower ---
  const drops = sets.slice(0, 2).map((set) => (set.g && set.water ? { ts: set.g.ts, id: set.water, at: where(set.water, set.g.ts)?.at } : null));
  if (drops[0]?.at) {
    const v = view(2, 'tornadoes', 'p2.m.tornadoes', drops[0].ts);
    const [one, two] = drops;
    const tornado = (d, label = 'p2.l.tornado', tone = 'water') => ({ at: d.at, label, tone });
    tag(v, one.id, { key: 'p2.t.drop1' }, 'water');
    // the checks of the sequence: a column per step, a mark only for who had something to do (or got caught)
    ['p2.c.water1', 'p2.c.ice', 'p2.c.water2', 'p2.c.flare', 'p2.c.propeller'].forEach((label, i) => column(v, i, { label }));
    const checks = (s, i, doers = []) => { for (const r of s.rows) { if (r.bad) mark(v, r.id, i, false); else if (doers.includes(r.id)) mark(v, r.id, i, true); } };
    const w1 = step('p2.s.water1', one.ts, { npcs: [tornado(one)] });
    note(w1, one.id, 'p2.n.drop', false);
    checks(w1, 0, [one.id]);
    v.steps.push(w1);

    const ice = groups([A.ICE], one.ts, Math.min(one.ts + 30000, end))[0];
    if (ice) {
      const s = step('p2.s.ice', ice.ts, { from: one.ts, npcs: [tornado(one)] });
      const cast = ice.events.find((e) => e.type === 'cast' && mine.has(e.targetID));
      const tank = cast?.targetID ?? targetsOf(ice, A.ICE)[0];
      const c = tank && (at(ice.events.find((e) => e.type !== 'cast' && e.targetID === tank)?.targetResources) || where(tank, ice.ts)?.at);
      if (c) {
        s.areas.push({ shape: 'circle', at: c, r: SIZE.ICE, tone: 'ice' });
        const d = dist(c, one.at);
        s.lines.push({ from: c, to: one.at, tone: 'ice', dashed: true, label: `${d.toFixed(1)} y` });
        // the tornado's place is the holder's own at the stack: a yalm of margin before calling it a miss
        const far = d > SIZE.FREEZE + 1.5;
        tag(v, tank, { key: 'p2.t.ice' }, 'ice');
        note(s, tank, far ? 'p2.n.nofreeze' : 'p2.n.ice', far, { d: d.toFixed(1) });
      }
      for (const id of targetsOf(ice, A.ICE)) if (id !== tank) note(s, id, 'p2.n.iced', true);
      checks(s, 1, tank ? [tank] : []);
      v.steps.push(s);
    }

    if (two?.at) {
      tag(v, two.id, { key: 'p2.t.drop2' }, 'water');
      const s = step('p2.s.water2', two.ts, { from: ice?.ts, npcs: [tornado(two), tornado(one, 'p2.l.gaol', 'ice')] });
      note(s, two.id, 'p2.n.drop', false);
      checks(s, 2, [two.id]);
      v.steps.push(s);
    }

    const flare = groups([A.FLARE_HIT], two?.ts ?? one.ts, end)[0];
    if (flare) {
      const s = step('p2.s.flare', flare.ts, { from: two?.ts, npcs: [tornado(one, 'p2.l.gaol', 'ice'), ...(two?.at ? [tornado(two)] : [])], facings: true });
      const cast = flare.events.find((e) => e.type === 'cast');
      const tank = mine.has(cast?.targetID) ? cast.targetID : null;
      const bj = at(cast?.sourceResources);
      const angle = facingOf(cast?.sourceResources);
      if (bj && angle !== null) {
        s.areas.push({ shape: 'cone', at: bj, angle, half: SIZE.FLARE_HALF, r: SIZE.FLARE_R, tone: 'fire' });
        s.npcs.push({ at: bj, facing: angle, tone: 'boss' });
      }
      if (tank) { tag(v, tank, { key: 'p2.t.flare' }, 'fire'); note(s, tank, 'p2.n.flare', false); }
      for (const id of targetsOf(flare, A.FLARE_HIT)) if (tank && id !== tank) note(s, id, 'p2.n.flared', true);
      if (tank && bj && angle !== null && two?.at) {
        const off = Math.abs(Math.atan2(Math.sin(Math.atan2(two.at[1] - bj[1], two.at[0] - bj[0]) - angle), Math.cos(Math.atan2(two.at[1] - bj[1], two.at[0] - bj[0]) - angle)));
        if (off > SIZE.FLARE_HALF + 0.2) note(s, tank, 'p2.n.flaremiss', true);
      }
      checks(s, 3, tank ? [tank] : []);
      v.steps.push(s);
    }

    const prop = anchor(A.PROPELLER, one.ts);
    if (prop !== null && prop <= end) {
      const s = step('p2.s.propeller', prop, { from: flare?.ts, npcs: [tornado(one, 'p2.l.gaol', 'ice')] });
      const cc = casters(groups([A.PROPELLER], prop - 100, prop + 100)[0] || { events: [] })[0];
      if (cc) {
        s.npcs.push({ at: cc.at, tone: 'boss' });
        const dx = one.at[0] - cc.at[0], dy = one.at[1] - cc.at[1], len = Math.hypot(dx, dy) || 1;
        s.lines.push({ from: cc.at, to: [cc.at[0] + (dx / len) * 24, cc.at[1] + (dy / len) * 24], tone: 'safe', dashed: true });
      }
      for (const e of between(taken, prop - 200, prop + 1500)) if (e.abilityGameID === A.PROPELLER && e.type === 'calculateddamage') note(s, e.targetID, 'p2.n.propeller', true);
      checks(s, 4, s.rows.filter((r) => !r.died).map((r) => r.id));
      v.steps.push(s);
    }
    out.push(v);
  }
  return out;
}
