// Reads the reference run of the bots (site/data/<fight>.json) for the strat page: where everybody is at a time, which
// debuffs and head markers each player carries, and the ground zones (sizes of the pack, phases/pN/params.toml).
// Pure (no DOM), tested under Node. Step times are local to the journal phase, including DSR's intermission.
import { T } from './text.js';
import { groupBotSpots } from '../arena.js';
import { DSR_DEBUFFS, DSR_MARKS, dsrMarker } from './dsr/badges.js';
export { T };

export const ROLES = ['t1', 't2', 'h1', 'h2', 'm1', 'm2', 'r1', 'r2'];
export const GROUPS = { tanks: ['t1', 't2'], healers: ['h1', 'h2'], sup: ['t1', 't2', 'h1', 'h2'], melee: ['m1', 'm2'], ranged: ['r1', 'r2'], dps: ['m1', 'm2', 'r1', 'r2'] };

const rad = (compassDeg) => ((compassDeg - 90) * Math.PI) / 180;
/** Angle (radians, atan2(south, east)) from a to b. */
export const toward = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Match a replay moment within its mechanic. Missing time opens the section heading. */
export function nearestStep(mech, at, event) {
  if (at == null || at === '' || !Number.isFinite(Number(at))) return -1;
  const match = (s) => s.events?.includes(Number(event));
  const specific = event && mech.steps.some(match);
  let best = -1;
  for (const [i, step] of mech.steps.entries()) {
    if (specific && !match(step)) continue;
    if (best < 0 || Math.abs(step.t - at) < Math.abs(mech.steps[best].t - at)) best = i;
  }
  return best;
}

// Debuffs of the pack (logical names of ids.toml): short label drawn on the player, tone, and what it asks.
const NISI = ['α', 'β', 'γ', 'δ'];
export const DEBUFFS = {
  water_res_down: { s: T('Eau−', 'Water−', 'Wass−', '水−'), tone: 'water', d: T('Résistance à l’eau réduite : un second coup d’eau tant qu’elle dure tue.', 'Water Resistance Down: a second water hit while it lasts kills.', 'Wasserresistenz verringert: ein zweiter Wassertreffer, solange sie anhält, tötet.', '水属性耐性低下：効果中にもう一度水の攻撃を受けると死亡する。') },
  throttle: { s: T('Suff', 'Thr', 'Ersti', '窒息'), tone: 'bad', d: T('Suffocation : doit être purgée (Esuna) avant son expiration, sinon mort.', 'Throttle: must be Esuna’d before it expires, or the player dies.', 'Erstickung: muss vor Ablauf mit Esuna entfernt werden, sonst stirbt der Spieler.', '窒息：期限切れの前にエスナで解除しなければ死亡する。') },
  phys_vuln: { s: T('Vphy', 'Phys', 'Vphy', '物理弱'), tone: 'bad', d: T('Vulnérabilité physique augmentée (après un coup).', 'Physical Vulnerability Up (after a hit).', 'Erhöhte physische Verwundbarkeit (nach einem Treffer).', '被物理ダメージ増加（攻撃を受けた後）。') },
  fire_vuln: { s: T('Vfeu', 'Fire', 'Vfeu', '火弱'), tone: 'bad', d: T('Résistance au feu réduite (après un Lance-brasiers).', 'Fire Resistance Down (after a Flarethrower).', 'Feuerresistenz verringert (nach einem Großflammenwerfer).', '火属性耐性低下（大火炎放射の後）。') },
  nisi: { s: (v) => 'N' + NISI[v], tone: 'nisi', d: T('Peine provisoire (Nisi) : se passe au contact. Une seconde lettre différente = mort.', 'Nisi: passed on contact. A second, different letter = death.', 'Vorläufiges Urteil (Nisi): wird bei Berührung weitergegeben. Ein zweiter, anderer Buchstabe = Tod.', '仮判決（ナイサイ）：接触で受け渡される。別の文字を2つ受けると死亡。') },
  judgment: { s: (v) => 'J' + NISI[v], tone: 'judg', d: T('Injonction : à la Conclusion de procès, il faut porter le Nisi de cette lettre.', 'Judgment: at the Gavel you must hold the Nisi of this letter.', 'Anordnung: beim Prozessende muss man das Vorläufige Urteil mit diesem Buchstaben tragen.', '指示：結審の時、このギリシャ文字の仮判決を持っていなければならない。') },
  water: { s: T('Eau', 'Water', 'Wasser', '水'), tone: 'water', d: T('Compression aqueuse : stack de 3 à 6 joueurs à l’expiration.', 'Compressed Water: stack of 3 to 6 players when it expires.', 'Wasserkompression: Stack von 3 bis 6 Spielern beim Ablauf.', '水属性圧縮：効果が切れる時に3～6人でスタックする。') },
  lightning: { s: T('Fdre', 'Ltng', 'Blitz', '雷'), tone: 'bolt', d: T('Compression électrique : exactement 2 joueurs dans le stack à l’expiration.', 'Compressed Lightning: exactly 2 players in the stack when it expires.', 'Blitzkompression: genau 2 Spieler im Stack beim Ablauf.', '雷属性圧縮：効果が切れる時、スタックはちょうど2人。') },
  water_vuln: { s: T('V.eau', 'V.wat', 'V.Was', '水弱'), tone: 'water', d: T('Vulnérabilité à l’eau : ne pas reprendre de stack d’eau.', 'Water vulnerability: stay out of the next water stack.', 'Wasserverwundbarkeit: nicht in den nächsten Wasserstack gehen.', '水属性弱点：次の水のスタックに入らない。') },
  lightning_vuln: { s: T('V.fdre', 'V.ltn', 'V.Blitz', '雷弱'), tone: 'bolt', d: T('Vulnérabilité à la foudre : ne pas reprendre de foudre.', 'Lightning vulnerability: do not take lightning again.', 'Blitzverwundbarkeit: keinen Blitz mehr nehmen.', '雷属性弱点：雷を再び受けない。') },
  temporal_displacement: { s: T('Gelé', 'Froz', 'Starr', '停止'), tone: 'info', d: T('Stase temporelle : le joueur est figé.', 'Temporal Stasis: the player is frozen.', 'Zeitstillstand: der Spieler ist starr.', '時間停止：プレイヤーは動けない。') },
  aggravated_assault: { s: T('Sév', 'AA', 'Streng', '重罰'), tone: 'bad', d: T('Peine sévère (Aggravated Assault).', 'Aggravated Assault.', 'Urteil: Erschwerte Strafe.', '確定判決：加重罰。') },
  shared_sentence: { s: T('Coll', 'SS', 'Koll', '集団'), tone: 'stack', d: T('Peine collective : le coup doit être partagé.', 'Shared Sentence: the hit must be shared.', 'Urteil: Kollektivstrafe: der Treffer muss geteilt werden.', '確定判決：集団罰：攻撃は分担しなければならない。') },
  house_arrest: { s: T('Près', 'Near', 'Nah', '接近'), tone: 'tether', d: T('Rapprochement (lien) : rester près de son partenaire (5 y au plus).', 'House Arrest (tether): stay close to the partner (5 y at most).', 'Urteil: Freiheitsstrafe (Verbindung): in der Nähe des Partners bleiben (höchstens 5 Yalm).', '確定判決：接近強制命令（繋がり）：パートナーの近く（5ヤルム以内）にいる。') },
  restraining_order: { s: T('Loin', 'Far', 'Fern', '遠'), tone: 'tether', d: T('Éloignement (lien) : rester loin de son partenaire (30 y au moins).', 'Restraining Order (tether): stay far from the partner (30 y at least).', 'Urteil: Näherungsverbot (Verbindung): mindestens 30 Yalm vom Partner entfernt bleiben.', '確定判決：接近禁止命令（繋がり）：パートナーから30ヤルム以上離れる。') },
  contact_regulation: { s: T('Bal.L', 'L.bcn', 'Lich.B', '光標'), tone: 'light', d: T('Contact forcé : balise lumineuse (elle attire les lumières).', 'Contact Regulation: light beacon (attracts the lights).', 'Urteil: Kontakt-Order: Lichtbake (zieht die Lichter an).', '確定判決：接触保護命令：光のビーコン（光を引き寄せる）。') },
  contact_prohibition: { s: T('Lum', 'Light', 'Licht', '光'), tone: 'light', d: T('Contact prohibé : suiveur lumière, marche vers la balise lumineuse.', 'Contact Prohibition: light follower, marches to the light beacon.', 'Urteil: Kontaktverbot: Lichtfolger, läuft zur Lichtbake.', '確定判決：接触禁止命令：光の追従者、光のビーコンへ向かう。') },
  escape_detection: { s: T('Bal.T', 'D.bcn', 'Dunk.B', '闇標'), tone: 'dark', d: T('Fuite forcée : balise sombre (elle repousse les ténèbres).', 'Escape Detection: dark beacon (repels the darks).', 'Urteil: Fluchtbeobachtung: Dunkelbake (stößt die Dunkelheit ab).', '確定判決：逃亡監察命令：闇のビーコン（闇を退ける）。') },
  escape_prohibition: { s: T('Tén', 'Dark', 'Dunkel', '闇'), tone: 'dark', d: T('Fuite prohibée : suiveur ténèbres, marche à l’opposé de la balise sombre.', 'Escape Prohibition: dark follower, marches away from the dark beacon.', 'Urteil: Fluchtverbot: Dunkelfolger, läuft von der Dunkelbake weg.', '確定判決：逃亡禁止命令：闇の追従者、闇のビーコンから遠ざかる。') },
  temporal_prison: { s: T('Geôle', 'Pris', 'Kerker', '牢獄'), tone: 'info', d: T('Geôle temporelle : le joueur reste dans sa cage.', 'Temporal Prison: the player stays caged.', 'Zeitgefängnis: der Spieler bleibt in seinem Käfig.', '時間牢獄：プレイヤーは自分の檻の中に留まる。') },
};
// the "ordained" versions are the forced march of the same role
for (const k of ['contact_regulation', 'contact_prohibition', 'escape_detection', 'escape_prohibition']) {
  DEBUFFS[k + '_ordained'] = { s: DEBUFFS[k].s, tone: DEBUFFS[k].tone, d: T('Marche forcée de 20 y en cours (' + DEBUFFS[k].d.fr + ')', '20 y forced march running (' + DEBUFFS[k].d.en + ')', '20-Yalm-Zwangsmarsch läuft (' + DEBUFFS[k].d.de + ')', '20ヤルムの強制行進中（' + DEBUFFS[k].d.ja + '）') };
}

// Head markers (ids.toml [icon], and P3 Limit Cut = 78 + number): [badge key, seconds shown].
const ICONS = { 96: ['crystal', 5.2], 93: ['heat', 5.1], 65: ['enum', 5.1], 67: ['ice', 5.1], 62: ['stack', 5.2], 139: ['spread', 5.2] };
export const MARKS = {
  crystal: { s: T('Crist', 'Crys', 'Kristall', '結晶'), tone: 'info', d: T('Marqueur Cristal du jugement : une zone tombera sous ce joueur.', 'Judgment Crystal marker: a puddle drops under this player.', 'Urteilskristall-Marker: unter diesem Spieler fällt eine Zone herab.', '審判の結晶マーカー：このプレイヤーの下に範囲が落ちる。') },
  heat: { s: T('Chal', 'Heat', 'Hitze', '熱'), tone: 'stack', d: T('Chaleur purifiante : stack à 8.', 'Incinerating Heat: 8-player stack.', 'Sengende Hitze: Stack mit 8 Spielern.', '浄化の熱線：8人スタック。') },
  enum: { s: T('Compte', 'Enum', 'Enum', 'カウント'), tone: 'stack', d: T('Compte : exactement 3 joueurs dans la zone.', 'Enumeration: exactly 3 players in the circle.', 'Enumeration: genau 3 Spieler im Bereich.', 'カウント：範囲内にちょうど3人。') },
  ice: { s: T('Glace', 'Ice', 'Eis', 'Ice'), tone: 'water', d: T('Missile de glace : grande zone autour du porteur.', 'Ice Missile: large circle around the holder.', 'Ice Missile: großer Bereich um den Träger.', 'Ice Missile：持ち主の周りの広い範囲。') },
  stack: { s: T('Stack', 'Stack', 'Stack', 'スタック'), tone: 'stack', d: T('Réprobation collective : 4 joueurs au moins dans la zone.', 'Collective Reprobation: 4 players at least in the circle.', 'Kollektivstrafe: mindestens 4 Spieler im Bereich.', '群の断罪：範囲内に少なくとも4人。') },
  spread: { s: T('Écart', 'Spread', 'Abstand', '散開'), tone: 'bad', d: T('Réprobation individuelle : personne d’autre dans sa zone.', 'Individual Reprobation: nobody else in your circle.', 'Einzelstrafe: niemand sonst im eigenen Bereich.', '個の断罪：自分の範囲に他の誰もいない。') },
  lc: { s: (n) => '#' + n, tone: 'num', d: T('Numéro de Dépassement de limites : ordre de passage.', 'Limit Cut number: the order of the turns.', 'Grenzwertüberschreitung-Nummer: Reihenfolge der Durchgänge.', 'リミッターカットの番号：順番。') },
};

// Debuffs the run gives without a duration (9999 s): they end when the mechanic resolves (seconds in the phase).
const ENDS = { 3: [[7.42, 18.52], [91.52, 104.72]] };
const CAPS = { 2: { nisi: 161.1, judgment: 161.1 }, 1: { throttle: 99.5 } };

export function context(fight) {
  const run = fight.reference;
  const dsr = fight.id === 'dsr';
  const debuffs = dsr ? DSR_DEBUFFS : DEBUFFS;
  const markers = dsr ? DSR_MARKS : MARKS;
  const statusKey = new Map();
  for (const [key, ids] of Object.entries(fight.ids.status)) ids.forEach((id, i) => { if (id && debuffs[key] && !statusKey.has(id)) statusKey.set(id, [key, i]); });
  if (statusKey.get(695)) statusKey.set(695, ['phys_vuln', 0]);
  const aid = fight.ids.action;
  const phaseOf = new Map(run.phases.map((p) => [p.phase, p]));
  const frames = new Map(run.phases.map((p) => [p.phase, run.frames.filter((f) => f[1] === p.phase).map((f) => ({ t: f[0] - p.pt0, seats: f[2], others: f[3] }))]));

  /** Everything at time t (seconds in the phase). */
  function at(phase, t) {
    const list = frames.get(phase);
    if (!list?.length) throw new Error(`no frames for phase ${phase}`);
    const frameAt = (tm) => {
      let lo = 0, hi = list.length - 1;
      while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (list[mid].t <= tm + 1e-6) lo = mid; else hi = mid - 1; }
      const a = list[lo], b = list[lo + 1];
      return { a, b, k: b && tm > a.t ? Math.min(1, (tm - a.t) / (b.t - a.t)) : 0 };
    };
    const players = (tm) => {
      const { a, b, k } = frameAt(tm);
      return Object.fromEntries(ROLES.map((r, i) => {
        const x = a.seats[i * 3], z = a.seats[i * 3 + 1];
        return [r, { at: k ? [x + (b.seats[i * 3] - x) * k, z + (b.seats[i * 3 + 1] - z) * k] : [x, z], alive: !!a.seats[i * 3 + 2] }];
      }));
    };
    const npcs = (tm) => {
      const { a, b, k } = frameAt(tm);
      const near = k > 0.5 && b ? b : a;
      const out = [];
      for (let j = 0; j + 3 < near.others.length; j += 4) {
        const [idx, x, z, face] = near.others.slice(j, j + 4);
        const n = run.npcs[idx];
        out.push({ id: n.id, name: n.name, nameId: n.name_id, hitbox: n.hitbox || 0, at: [x, z], face: rad(face) });
      }
      return out;
    };
    const c = {
      phase, t, fight,
      players: players(t),
      npcs: npcs(t),
      /** Position of a player (now, or at another time of the phase). */
      p: (role, tm = t) => players(tm)[role].at,
      /** An enemy or object by its id in the run ("2C4C#0"), now or at another time. */
      n(id, tm = t) {
        const n = npcs(tm).find((x) => x.id === id);
        if (!n) throw new Error(`P${phase} ${tm}s: ${id} is not in the run`);
        return n;
      },
      /** Resolved enemy actions of the phase, by logical name (ids.toml [action]), between two times. */
      fx(name, from = t - 0.15, to = t + 0.15) {
        const id = aid['AID_' + name];
        if (id === undefined) throw new Error(`unknown action ${name}`);
        const out = run.effects.filter((e) => e.phase === phase && e.aid === id && e.t >= from && e.t <= to);
        if (!out.length) throw new Error(`P${phase}: no ${name} between ${from} and ${to}`);
        return out;
      },
      /** Roles by distance to a point, nearest first. */
      near: (pt, tm = t) => { const ps = players(tm); return [...ROLES].sort((a, b) => dist(ps[a].at, pt) - dist(ps[b].at, pt)); },
      /** Roles carrying a debuff (logical name) now, or at another time. */
      has(key, tm = t) { return ROLES.filter((r) => debuffsAt(phase, tm)[r].some((d) => d.key === key)); },
      /** Roles with this head marker now, or at another time. */
      marked(key, tm = t) { return ROLES.filter((r) => marksAt(phase, tm)[r].some((m) => m.key === key)); },
      /** The role with Limit Cut number n of the Wormhole (head markers of P3). */
      lc(n) {
        const m = run.headmarkers.find((h) => h.phase === phase && h.icon === 78 + n);
        if (!m) throw new Error(`P${phase}: no Limit Cut number ${n}`);
        return m.tgt;
      },
      debuffs: debuffsAt(phase, t),
      marks: marksAt(phase, t),
      // ground zones
      circle: (pos, r, tone, name) => ({ shape: 'circle', at: pos, r, tone, name }),
      /** deg = total angle; dir = a point or an angle in radians. */
      cone: (from, dir, deg, r, tone, name) => ({ shape: 'cone', at: from, angle: Array.isArray(dir) ? toward(from, dir) : dir, half: (deg * Math.PI) / 360, r, tone, name }),
      /** width = total width. */
      rect: (from, dir, len, width, tone, name) => ({ shape: 'rect', at: from, angle: Array.isArray(dir) ? toward(from, dir) : dir, len, w: width / 2, tone, name }),
      donut: (pos, inner, tone, name) => ({ shape: 'donut', at: pos, r: inner, tone, name }),
      cross: (pos, face, width, tone, name) => ({ shape: 'cross', at: pos, angle: face, w: width / 2, tone, name }),
      link: (from, to, tone, name) => ({ line: true, from, to, tone, name }),
      /** The way of a body of radius r from one point to another: the band it sweeps. */
      path: (from, to, r, tone, name) => ({ shape: 'path', at: from, to, r, tone, name }),
      /** A black wormhole. */
      hole: (pos, name) => ({ shape: 'hole', at: pos, tone: 'void', name }),
    };
    return c;
  }

  const statusCache = new Map();
  function debuffsAt(phase, t) {
    const key = phase + ':' + t;
    if (statusCache.has(key)) return statusCache.get(key);
    const out = Object.fromEntries(ROLES.map((r) => [r, new Map()]));
    for (const s of run.statuses) {
      if (s.phase !== phase || s.t > t + (dsr ? 0 : 0.06) || !out[s.tgt]) continue;
      const k = statusKey.get(s.sid);
      if (!k) continue;
      let [name, variant] = k;
      // Physical Vulnerability Up is shared by the dive towers and the third Trinity hit.
      if (dsr && s.sid === 2940) name = phase === 8 ? 'trinity_vuln' : 'physical_vulnerability_up';
      let end = s.t + (s.dur || 0);
      if (dsr) {
        // The journal records removals (eye swaps, cleanses) in pull time. Trinity
        // resistance stacks have separate timers, even when the first one drops.
        if (s.end != null && s.sid !== 3135 && s.sid !== 3136) end = s.end - phaseOf.get(phase).pt0;
      } else {
        if ((s.dur || 0) > 9000) end = ENDS[phase]?.find(([a]) => Math.abs(a - s.t) < 0.2)?.[1] ?? s.t;
        end = Math.min(end, CAPS[phase]?.[name] ?? Infinity);
      }
      if (t < end - (dsr ? 0.005 : 0.01)) {
        const stacks = dsr && (s.sid === 3135 || s.sid === 3136) ? (out[s.tgt].get(name)?.stacks || 0) + 1 : 1;
        out[s.tgt].set(name, { key: name, variant, sid: s.sid, stacks });
      } else out[s.tgt].delete(name);
    }
    const res = Object.fromEntries(ROLES.map((r) => [r, [...out[r].values()]]));
    statusCache.set(key, res);
    return res;
  }

  function marksAt(phase, t) {
    const out = Object.fromEntries(ROLES.map((r) => [r, []]));
    for (const m of run.headmarkers) {
      if (m.phase !== phase || m.t > t + 0.06 || !out[m.tgt]) continue;
      if (dsr) {
        const key = dsrMarker(m, t);
        if (key) out[m.tgt].push({ key, variant: 0 });
        continue;
      }
      if (m.icon >= 79 && m.icon <= 86) { if (t < 181) out[m.tgt].push({ key: 'lc', variant: m.icon - 78 }); continue; }
      const k = ICONS[m.icon];
      if (k && t < m.t + k[1]) out[m.tgt].push({ key: k[0], variant: 0 });
    }
    return out;
  }

  return { at, phaseOf, debuffs, markers };
}

/** The roles a "who" entry of a step designates: a list, a group name, a function of the context, or null (the rest). */
export function rolesOf(sel, c) {
  if (sel === null) return null;
  if (typeof sel === 'function') return sel(c);
  if (typeof sel === 'string') return GROUPS[sel] || [sel];
  return sel.flatMap((s) => GROUPS[s] || [s]);
}

/** Compass bearing (degrees, 0 = north, clockwise) of the point seen from the centre of the arena. */
export const bearing = (pt) => ((Math.atan2(pt[0] - 100, 100 - pt[1]) * 180) / Math.PI + 360) % 360;

/** Keep the individual coordinates for zones and arrows. Prefer the actual
 * LPDU point if it is unambiguous after rounding the reference positions. */
export function stackGroups(players, targets = []) {
  const spots = ROLES.filter((r) => players[r].alive).map((r) => ({ role: r, at: players[r].at }));
  return groupBotSpots(spots).filter((g) => g.members.length > 1).map(({ members, at }) => {
    const known = targets.filter((p) => members.every((q) => dist(p, q.at) <= 0.21));
    const target = known.length && known.every((p) => dist(p, known[0]) === 0) ? known[0] : at;
    return { roles: members.map((b) => b.role), at: target };
  });
}

/**
 * Everything one step of a mechanic shows. Optional fields of a step, besides its texts, zones and who:
 * - draw: the draw of the pull decides who stands where: no role is brought forward, and `cases` (a list of
 *   [label, text], or a function of the context) says what each possible case does;
 * - statusAt: time of the debuffs and markers shown; put(c): positions shown instead of the run's;
 * - movers: the only roles whose movement is drawn; north(c): angle of the new relative north;
 * - labels(c): words on the arena; disc(c): text and colour of a player's disc; zoom: waymark or 'Center';
 * - npcs(c): override live facings when a hit uses the direction locked at cast start.
 * - individual: keep all players distinct when they are moving independently.
 */
export function buildStep(ctx, mech, step, previous) {
  const base = ctx.at(mech.phase, step.t);
  const put = step.put ? step.put(base) : {};
  const players = Object.fromEntries(ROLES.map((r) => [r, put[r] ? { ...base.players[r], at: put[r] } : base.players[r]]));
  const c = { ...base, players, p: (role, tm = step.t) => (tm === step.t ? players[role].at : base.p(role, tm)) };
  let stacks = [];
  // Keep the Nisi assignments and numbered waiting pairs individually
  // readable. The TEA guide's P2 stops at Gavel.
  if (!step.individual && (c.fight.id === 'dsr' || (c.fight.id === 'tea' && mech.phase !== 2 && !step.disc))) {
    const phase = c.fight.phases.find((p) => p.journal_phase === mech.phase);
    const points = c.fight.strats.lpdu.phases[phase.id].points || {};
    const targets = Object.values(points).filter((p) => p.frame === 'xiv').map((p) => p.at);
    stacks = stackGroups(players, [phase.arena?.center ?? [100, 100], ...targets]);
  }
  const shownAt = step.statusAt === undefined ? c : ctx.at(mech.phase, step.statusAt);
  const taken = new Set();
  const who = (step.who || []).map(([sel, text]) => {
    let roles = rolesOf(sel, c);
    if (roles === null) roles = ROLES.filter((r) => !taken.has(r));
    roles.forEach((r) => taken.add(r));
    return { roles, text };
  }).filter((w) => w.roles.length);
  const items = step.zones ? step.zones(c).filter(Boolean) : [];
  const areas = items.filter((x) => !x.line);
  const lines = items.filter((x) => x.line);
  const badges = {};
  const extra = step.badges ? step.badges(c) : {};
  for (const r of ROLES) {
    badges[r] = [
      ...shownAt.marks[r].filter((m) => !(extra[r] || []).some((x) => x[0] === m.key)).map((m) => badge(ctx.markers[m.key], 'mark:' + m.key, m.variant, null)),
      ...(extra[r] || []).map((x) => badge(ctx.markers[x[0]], 'mark:' + x[0], x[1], null)),
      ...shownAt.debuffs[r].filter((d) => !ctx.debuffs[d.key].until || shownAt.t < ctx.debuffs[d.key].until)
        .map((d) => badge(ctx.debuffs[d.key], d.key, d.variant, d.sid, d.stacks)),
    ];
  }
  const from = step.from === undefined ? previous?.t : step.from;
  const moves = [];
  if (from !== undefined && from !== null && from < step.t) {
    for (const r of step.movers || ROLES) {
      const a = c.p(r, from), b = c.players[r].at;
      if (c.players[r].alive && dist(a, b) > 2) moves.push({ role: r, from: a, to: b });
    }
  }
  const hide = step.hide || [];
  const npcs = (step.npcs ? step.npcs(c) : c.npcs).filter((n) => !hide.includes(n.id.split('#')[0]));
  const cases = (typeof step.cases === 'function' ? step.cases(c) : step.cases || []).map(([label, text]) => ({ label, text }));
  return {
    t: step.t, players, stacks, npcs, areas, lines, badges, moves, who, cases, draw: !!step.draw, zoom: step.zoom || null,
    north: step.north ? step.north(c) : null,
    labels: step.labels ? step.labels(c) : [],
    discs: step.disc ? step.disc(c) : {},
  };
}

function badge(def, id, variant, sid, stacks = 1) {
  const short = typeof def.s === 'function' ? T(def.s(variant), def.s(variant), def.s(variant), def.s(variant)) : def.s;
  return { id: typeof def.s === 'function' ? `${id}:${variant}` : id, short, tone: def.tone, desc: def.d, sid, stacks };
}
