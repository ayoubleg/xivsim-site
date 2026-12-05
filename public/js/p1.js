// The P1 mechanics of a pull (Living Liquid): the Liquid Rage cone baits, the Protean Waves of the boss and the Jagd
// Dolls, read from the log alone. Contract of a view: core.js.
//
// Sizes of the areas are the ones of the pack (phases/p1/params.toml); their centres and directions come from the log.
// A fast group ends the phase before most of this: a mechanic the log does not show has no view, and dolls nobody fed
// (doll skip) are no mistake.
import { at, facingOf, dist } from './core.js';

const A = {
  EXHAUST: 18462, REDUCIBLE: 18464, REDUCIBLE_ALT: 18465, PROTEAN: 18466, PROTEAN_INVIS: 18467,
  TORNADO: 18869, TORNADO_INVIS: 18870, SLUICE: 18865,
};
const DOLL_GAME_ID = 11338;
export const SIZE = { CONE_R: 40, CONE_HALF: Math.PI / 12, EXHAUST: 8.8, SLUICE: 5 };
const FEED_HP = 0.25;

export const TEXTS = {
  en: {
    'p1.m.tornado1': 'Liquid Rage: cone baits', 'p1.m.tornado2': 'Liquid Rage: cone baits 2', 'p1.m.tornado3': 'Liquid Rage: cone baits 3',
    'p1.m.protean1': 'Protean Wave', 'p1.m.protean2': 'Protean Wave 2', 'p1.m.dolls': 'Jagd Dolls',
    'p1.s.visible': 'Visible cones', 'p1.s.invisible': 'Invisible cones', 'p1.s.protean': 'Visible Protean Wave', 'p1.s.protean_invis': 'Invisible Protean Wave {n}',
    'p1.s.sluice': 'Sluice puddles', 'p1.s.exhaust': 'Exhaust {n}', 'p1.s.feed': 'Doll fed {n}',
    'p1.c.visible': 'Visible', 'p1.c.invisible': 'Invisible', 'p1.c.dolls': 'Dolls', 'p1.c.fed': 'Dolls fed: {n}',
    'p1.v.skip': 'doll skip (none fed)', 'p1.v.fed': 'fed',
    'p1.t.bait': 'Cone bait',
    'p1.n.bait': 'baited a cone', 'p1.n.clipped': 'caught in someone else\'s cone', 'p1.n.cones': 'hit by {n} cones', 'p1.n.puddles': 'hit by {n} puddles',
    'p1.n.exhaust': 'in an Exhaust', 'p1.n.exhausts': 'caught {n} Exhausts', 'p1.n.early': 'doll fed above 25 % ({hp} %)', 'p1.n.fed': 'next to the doll fed',
    'p1.l.hp': '{hp} % HP',
  },
  fr: {
    'p1.m.tornado1': 'Furie liquide : bait des cônes', 'p1.m.tornado2': 'Furie liquide : bait des cônes 2', 'p1.m.tornado3': 'Furie liquide : bait des cônes 3',
    'p1.m.protean1': 'Vague inconstante', 'p1.m.protean2': 'Vague inconstante 2', 'p1.m.dolls': 'Dolls',
    'p1.s.visible': 'Cônes visibles', 'p1.s.invisible': 'Cônes invisibles', 'p1.s.protean': 'Vague inconstante visible', 'p1.s.protean_invis': 'Vague inconstante invisible {n}',
    'p1.s.sluice': 'Flaques d\'Éclusage', 'p1.s.exhaust': 'Échappement {n}', 'p1.s.feed': 'Doll donnée {n}',
    'p1.c.visible': 'Visibles', 'p1.c.invisible': 'Invisibles', 'p1.c.dolls': 'Dolls', 'p1.c.fed': 'Dolls données : {n}',
    'p1.v.skip': 'doll skip (aucune donnée)', 'p1.v.fed': 'données',
    'p1.t.bait': 'Bait de cône',
    'p1.n.bait': 'a baité un cône', 'p1.n.clipped': 'pris dans le cône d\'un autre', 'p1.n.cones': 'touché par {n} cônes', 'p1.n.puddles': 'touché par {n} flaques',
    'p1.n.exhaust': 'dans un Échappement', 'p1.n.exhausts': 'a pris {n} Échappements', 'p1.n.early': 'doll donnée au-dessus de 25 % ({hp} %)', 'p1.n.fed': 'à côté de la doll donnée',
    'p1.l.hp': '{hp} % PV',
  },
  de: {
    'p1.m.tornado1': 'Levitiert Rage: Kegel ködern', 'p1.m.tornado2': 'Levitiert Rage: Kegel ködern 2', 'p1.m.tornado3': 'Levitiert Rage: Kegel ködern 3',
    'p1.m.protean1': 'Proteische Welle', 'p1.m.protean2': 'Proteische Welle 2', 'p1.m.dolls': 'Jagdpuppen',
    'p1.s.visible': 'Sichtbare Kegel', 'p1.s.invisible': 'Unsichtbare Kegel', 'p1.s.protean': 'Sichtbare Proteische Welle', 'p1.s.protean_invis': 'Unsichtbare Proteische Welle {n}',
    'p1.s.sluice': 'Schleusenöffnung-Pfützen', 'p1.s.exhaust': 'Abgase {n}', 'p1.s.feed': 'Puppe gefüttert {n}',
    'p1.c.visible': 'Sichtbar', 'p1.c.invisible': 'Unsichtbar', 'p1.c.dolls': 'Puppen', 'p1.c.fed': 'Gefütterte Puppen: {n}',
    'p1.v.skip': 'Puppen-Skip (keine gefüttert)', 'p1.v.fed': 'gefüttert',
    'p1.t.bait': 'Kegel-Köder',
    'p1.n.bait': 'hat einen Kegel geködert', 'p1.n.clipped': 'im Kegel eines anderen gefangen', 'p1.n.cones': 'von {n} Kegeln getroffen', 'p1.n.puddles': 'von {n} Pfützen getroffen',
    'p1.n.exhaust': 'in einem Abgas gefangen', 'p1.n.exhausts': 'hat {n} Abgase abbekommen', 'p1.n.early': 'Puppe über 25 % gefüttert ({hp} %)', 'p1.n.fed': 'neben der gefütterten Puppe',
    'p1.l.hp': '{hp} % LP',
  },
  ja: {
    'p1.m.tornado1': 'リキッドレイジ：コーン誘導', 'p1.m.tornado2': 'リキッドレイジ：コーン誘導 2', 'p1.m.tornado3': 'リキッドレイジ：コーン誘導 3',
    'p1.m.protean1': 'プロティアンウェイブ', 'p1.m.protean2': 'プロティアンウェイブ 2', 'p1.m.dolls': 'ヤークトドール',
    'p1.s.visible': '見えるコーン', 'p1.s.invisible': '見えないコーン', 'p1.s.protean': '見えるプロティアンウェイブ', 'p1.s.protean_invis': '見えないプロティアンウェイブ {n}',
    'p1.s.sluice': 'スルースの水たまり', 'p1.s.exhaust': '汚染蒸気 {n}', 'p1.s.feed': 'ドールに供給 {n}',
    'p1.c.visible': '見える', 'p1.c.invisible': '見えない', 'p1.c.dolls': 'ドール', 'p1.c.fed': '供給したドール: {n}',
    'p1.v.skip': 'ドールスキップ（供給なし）', 'p1.v.fed': '供給済み',
    'p1.t.bait': 'コーン誘導',
    'p1.n.bait': 'コーンを誘導した', 'p1.n.clipped': '他人のコーンに入った', 'p1.n.cones': '{n} 個のコーンに当たった', 'p1.n.puddles': '{n} 個の水たまりに当たった',
    'p1.n.exhaust': '汚染蒸気の中にいた', 'p1.n.exhausts': '汚染蒸気を {n} 回受けた', 'p1.n.early': 'ドールを25%より上で供給（{hp}%）', 'p1.n.fed': '供給したドールの隣',
    'p1.l.hp': 'HP {hp}%',
  },
};

export function analyses(ctx) {
  const { pull, players, mine, ev, bossCasts, where, between, groups, casters, view, step, row, note, player, tag } = ctx;
  const out = [];
  const keyOf = (e) => `${e.sourceID}:${e.sourceInstance}`;
  /** The groups holding a cast: the late 'damage' echo of a hit would otherwise make a group of its own. */
  const volleys = (aids, from, to) => groups(aids, from, to, 700).filter((g) => g.events.some((e) => e.type === 'cast'));
  /** Groups closer than 10 s belong to one series. */
  const series = (list) => list.reduce((acc, g) => {
    const s = acc[acc.length - 1];
    if (s && g.ts - s[s.length - 1].ts <= 10000) s.push(g); else acc.push([g]);
    return acc;
  }, []);
  const hitsOf = (g, aids) => g.events.filter((e) => e.type === 'calculateddamage' && mine.has(e.targetID) && aids.includes(e.abilityGameID));

  // --- Liquid Rage: each tornado's cone has one bait (the target of its cast); anybody else in it was clipped ---
  series(volleys([A.TORNADO, A.TORNADO_INVIS], -Infinity, Infinity)).slice(0, 3).forEach((list, n) => {
    const v = view(1, `tornado${n + 1}`, `p1.m.tornado${n + 1}`, list[0].ts);
    const baits = new Set();
    list.slice(0, 2).forEach((g, i) => {
      const invisible = g.events.some((e) => e.abilityGameID === A.TORNADO_INVIS);
      const kind = invisible ? 'invisible' : 'visible';
      const s = step(`p1.s.${kind}`, g.ts, { from: v.steps.at(-1)?.ts, facings: true });
      v.cols[i] = { label: `p1.c.${kind}` };
      for (const p of v.players) p.checks[i] = null;
      for (const c of casters(g)) {
        const cast = g.events.find((e) => e.type === 'cast' && keyOf(e) === c.key);
        const target = mine.has(cast?.targetID) ? cast.targetID : null;
        const hit = [...new Set(g.events.filter((e) => e.type !== 'cast' && keyOf(e) === c.key && mine.has(e.targetID)).map((e) => e.targetID))];
        const aim = target && where(target, g.ts)?.at;
        const angle = c.facing ?? (aim ? Math.atan2(aim[1] - c.at[1], aim[0] - c.at[0]) : null);
        if (angle !== null) s.areas.push({ shape: 'cone', at: c.at, angle, half: SIZE.CONE_HALF, r: SIZE.CONE_R, tone: invisible ? 'next' : 'unsafe' });
        s.npcs.push({ at: c.at, facing: angle ?? undefined, tone: 'water' });
        if (target === null) continue;
        baits.add(target);
        if (aim) s.lines.push({ from: c.at, to: aim, tone: 'water', dashed: true });
        for (const id of hit) {
          const clipped = id !== target;
          note(s, id, clipped ? 'p1.n.clipped' : 'p1.n.bait', clipped);
          const p = player(v, id);
          if (clipped) p.checks[i] = false; else if (p.checks[i] !== false) p.checks[i] = true;
        }
      }
      v.steps.push(s);
    });
    for (const id of baits) tag(v, id, { key: 'p1.t.bait' }, 'jump');
    out.push(v);
  });

  // --- Protean Waves of Living Liquid and the Sluice puddles: one shape per player at most ---
  series(volleys([A.PROTEAN, A.PROTEAN_INVIS], -Infinity, Infinity)).slice(0, 2).forEach((list, n) => {
    const v = view(1, `protean${n + 1}`, `p1.m.protean${n + 1}`, list[0].ts);
    let invis = 0;
    for (const g of list) {
      const visible = g.events.some((e) => e.abilityGameID === A.PROTEAN);
      const s = step(visible ? 'p1.s.protean' : 'p1.s.protean_invis', g.ts, { vars: visible ? undefined : { n: ++invis }, from: v.steps.at(-1)?.ts, facings: true });
      for (const c of casters(g)) {
        if (c.facing !== null) s.areas.push({ shape: 'cone', at: c.at, angle: c.facing, half: SIZE.CONE_HALF, r: SIZE.CONE_R, tone: visible ? 'unsafe' : 'next' });
      }
      const hits = hitsOf(g, [A.PROTEAN, A.PROTEAN_INVIS]);
      for (const id of players) {
        const count = hits.filter((e) => e.targetID === id).length;
        if (count > 1) note(s, id, 'p1.n.cones', true, { n: count });
      }
      v.steps.push(s);
    }
    for (const g of volleys([A.SLUICE], list[0].ts, list.at(-1).ts + 6000)) {
      const s = step('p1.s.sluice', g.ts, { from: list[0].ts });
      const hits = hitsOf(g, [A.SLUICE]);
      for (const id of players) {
        const mineHits = hits.filter((e) => e.targetID === id);
        if (!mineHits.length) continue;
        const p = at(mineHits[0].targetResources) || where(id, g.ts)?.at;
        if (p) s.areas.push({ shape: 'circle', at: p, r: SIZE.SLUICE, tone: 'water' });
        if (mineHits.length > 1) note(s, id, 'p1.n.puddles', true, { n: mineHits.length });
      }
      v.steps.push(s);
    }
    v.steps.sort((a, b) => a.ts - b.ts);
    out.push(v);
  });

  // --- Jagd Dolls ---
  const exhausts = groups([A.EXHAUST], -Infinity, Infinity, 1500);
  const feeds = bossCasts.filter((e) => e.abilityGameID === A.REDUCIBLE || e.abilityGameID === A.REDUCIBLE_ALT)
    .filter((e, i, list) => !i || e.timestamp - list[i - 1].timestamp > 300);
  if (exhausts.length || feeds.length) {
    const first = Math.min(exhausts[0]?.ts ?? Infinity, feeds[0]?.timestamp ?? Infinity);
    const v = view(1, 'dolls', 'p1.m.dolls', first);
    const dolls = new Set([...pull.actors.filter((a) => a.gameID === DOLL_GAME_ID).map((a) => a.id), ...exhausts.flatMap((g) => casters(g).map((c) => Number(c.key.split(':')[0])))]);
    /** Last known HP and place of every doll at a time (edmg: the hits on the enemies, when the pull has them). */
    const dollsAt = (ts) => {
      const seen = new Map();
      for (const e of between(ev.edmg || [], -Infinity, ts)) {
        const r = e.targetResources;
        if (dolls.has(e.targetID) && at(r) && r.maxHitPoints) seen.set(`${e.targetID}:${e.targetInstance}`, { at: at(r), hp: r.hitPoints / r.maxHitPoints });
      }
      return seen;
    };
    const draw = (s, places) => {
      const known = dollsAt(s.ts);
      for (const [key, p] of places) {
        const k = known.get(key);
        s.npcs.push({ at: p, tone: 'none', ...(k ? { label: 'p1.l.hp', vars: { hp: Math.round(k.hp * 100) } } : {}) });
      }
    };
    const places = new Map();
    exhausts.forEach((g, i) => {
      const s = step('p1.s.exhaust', g.ts, { vars: { n: i + 1 }, from: v.steps.at(-1)?.ts });
      const here = casters(g);
      for (const c of here) {
        places.set(c.key, c.at);
        s.areas.push({ shape: 'circle', at: c.at, r: SIZE.EXHAUST, tone: 'unsafe' });
      }
      draw(s, here.map((c) => [c.key, c.at]));
      const hits = hitsOf(g, [A.EXHAUST]);
      for (const id of players) {
        const count = hits.filter((e) => e.targetID === id).length;
        if (count > 1) note(s, id, 'p1.n.exhausts', true, { n: count });
        else if (count) note(s, id, 'p1.n.exhaust', false);
      }
      v.steps.push(s);
    });
    feeds.forEach((e, i) => {
      const s = step('p1.s.feed', e.timestamp, { vars: { n: i + 1 } });
      // only a cast of the doll itself says which doll it was and what it had left
      const doll = dolls.has(e.sourceID) ? at(e.sourceResources) : null;
      draw(s, places);
      if (doll) {
        const r = e.sourceResources;
        const hp = r.maxHitPoints ? r.hitPoints / r.maxHitPoints : null;
        s.npcs.push({ at: doll, facing: facingOf(r) ?? undefined, tone: hp > FEED_HP ? 'unsafe' : 'safe' });
        const near = players.map((id) => ({ id, p: row(s, id)?.at })).filter((x) => x.p).sort((a, b) => dist(a.p, doll) - dist(b.p, doll))[0];
        if (near && hp !== null) note(s, near.id, hp > FEED_HP ? 'p1.n.early' : 'p1.n.fed', hp > FEED_HP, { hp: Math.round(hp * 100) });
      }
      v.steps.push(s);
    });
    v.chips.push(feeds.length ? { label: 'p1.c.fed', vars: { n: feeds.length }, values: ['p1.v.fed'] } : { label: 'p1.c.dolls', values: ['p1.v.skip'] });
    v.steps.sort((a, b) => a.ts - b.ts);
    out.push(v);
  }
  return out.sort((a, b) => a.anchor - b.anchor);
}
