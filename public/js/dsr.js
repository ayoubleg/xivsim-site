// DSR replay. Journal phases are 1..8 (5 = Rewind), not the P1..P7 labels.
// Only log events draw areas, mark players and advance the replay. A death is shown at
// its real time. The shared FF Logs rules own the verdicts, including incomplete pulls.
import { hits, locateEvent } from './analysis.js';
import { at, facingOf, sameSecond, STATUS } from './core.js';
import { dsrSpots } from './mechanics.js';
import { diveIndex, towerPackets, towerReview } from './dsr-towers.js';
import { beams, diveCasts } from './dsr-dive.js';
import { cometPoints } from './dsr-comets.js';

const labels = {
  'dsr.partial': ['Incomplete group · {n}/8 players recorded', 'Groupe incomplet · {n}/8 joueurs enregistrés', 'Unvollständige Gruppe · {n}/8 Spieler erfasst', '記録不足・{n}/8人'],
  'dsr.hide': ['Hide players', 'Masquer les joueurs', 'Spieler ausblenden', 'プレイヤーを非表示'],
  'dsr.rings': ['Failure radius · 5 y', 'Rayon d’échec · 5 y', 'Fehlerradius · 5 y', '失敗範囲・5y'],
  'dsr.assignment': ['LPDU assignment', 'Attendu LPDU', 'LPDU-Zuteilung', 'LPDU担当'],
  'dsr.actual': ['Soaked by', 'Prise par', 'Besetzt von', '実際の担当'],
  'dsr.placed': ['Dropped by', 'Posée par', 'Platziert von', '設置者'],
  'dsr.partialPrey': ['LPDU needs eight towers, eight roles and two marks on the same role group.', 'Pour attribuer les tours, il faut huit tours, huit rôles et deux marques sur les supports ou sur les DPS.', 'LPDU braucht acht Türme, acht Rollen und zwei Markierungen in derselben Rollengruppe.', 'LPDUの割り当てには塔8本、8人の担当、同じ組のマーカー2個が必要です。'],
  'dsr.misplaced': ['Bad tower drop', 'Tour mal posée', 'Turm falsch platziert', '塔の設置ミス'],
  'dsr.centre': ['Centre', 'Centre', 'Mitte', '中央'],
  'dsr.dropCount': ['Drops', 'Poses', 'Platziert', '設置'],
  'dsr.compareDrops': ['Compare tower drops · + LPDU', 'Comparer les poses · + point LPDU', 'Turmpositionen vergleichen · + LPDU', '設置位置を比較 · + LPDU'],
  'dsr.soakCount': ['Soaks', 'Prises', 'Besetzt', '処理'],
  'dsr.dropGap': ['Drop error', 'Écart de pose', 'Abweichung', '設置のズレ'],
  'dsr.dropRoute': ['Actual → LPDU', 'Pose → LPDU', 'Ist → LPDU', '実際 → LPDU'],
  'dsr.wheel': ['Wheel', 'Rouage', 'Rad', '車輪'],
  'dsr.in': ['In', 'Int.', 'Innen', '内'],
  'dsr.out': ['Out', 'Ext.', 'Außen', '外'],
  'dsr.noOutside': ['Cannot soak outside · outer edge {edge} ≤ 8 y', 'Extérieur impossible · bord externe à {edge} ≤ 8 y', 'Außen unmöglich · Außenkante bei {edge} ≤ 8 y', '外側で処理不可 · 外縁 {edge}（境界8y）'],
  'dsr.noInside': ['Cannot soak inside · inner edge {edge} ≥ 8 y', 'Intérieur impossible · bord interne à {edge} ≥ 8 y', 'Innen unmöglich · Innenkante bei {edge} ≥ 8 y', '内側で処理不可 · 内縁 {edge}（境界8y）'],
  'dsr.wheelHint': ['W / E / S · Each tower must cross the 8 y wheel so it can be taken from either side.', 'W / E / S · Chaque tour doit traverser le cercle de 8 y du Rouage pour être prise des deux côtés.', 'W / E / S · Jeder Turm muss die 8-y-Grenze schneiden, damit er von innen und außen erreichbar ist.', 'W / E / S · 塔は半径8yの境界をまたぎ、内外のどちらからでも踏める位置に置く。'],
  'dsr.northHint': ['NW / NE · No wheel check on the second pair.', 'NW / NE · Pas de Rouage pour ces deux tours.', 'NW / NE · Für das zweite Paar gilt keine Radprüfung.', 'NW / NE · 2番の塔は内外の判定なし。'],
  'dsr.dropHint': ['The centre must be in the correct sector and within 5 y of the LPDU cross. Soaks are scored separately.', 'Le centre doit être dans le bon secteur, à 5 y ou moins de la croix LPDU. La prise est jugée séparément.', 'Die Mitte muss im richtigen Sektor und höchstens 5 y vom LPDU-Kreuz liegen. Die Besetzung zählt separat.', '塔の中心は指定方角で、LPDUの十字から5y以内。設置と処理は別判定。'],
  'dsr.replay': ['Snapshot', 'Instantané', 'Momentaufnahme', '判定時'],
  'dsr.beam': ['Line bait', 'Bait du trait', 'Linienköder', '直線誘導'],
  'dsr.soaks': ['Towers', 'Tours', 'Türme', '塔'],
  'dsr.jump': ['Jump', 'Saut', 'Sprung', 'ジャンプ'],
  'dsr.drops': ['Comets', 'Comètes', 'Kometen', '彗星'],
  'dsr.take': ['Taken', 'Prises', 'Besetzt', '選択'],
  'dsr.max': ['Widest pair', 'Écart maximal', 'Größter Abstand', '最大間隔'],
  'dsr.spacing': ['Centre to centre. Below 5 y is unsafe, including across paths. A collision needs a logged impact.', 'De centre à centre. Garde 5 y minimum, y compris entre les deux parcours. Le log confirme les collisions.', 'Mindestens 5 y von Mitte zu Mitte, auch zwischen den beiden Laufwegen. Kollisionen sind im Log belegt.', '別の列も含めて中心間を5y以上離す。衝突はログで確認。'],
  'dsr.towerEmpty': ['Empty', 'Vide', 'Leer', '空き'],
  'dsr.flare': ['Collision', 'Collision', 'Kollision', '衝突'],
  'dsr.diff': ['Different seat', 'Autre rôle', 'Andere Position', '担当違い'],
  'dsr.check': ['Check seats above. An LPDU difference alone is not a failure.', 'Vérifie les rôles ci-dessus. Un écart LPDU seul ne compte pas comme un échec.', 'Prüfe die Rollen oben. Eine LPDU-Abweichung allein zählt nicht als Fehler.', '上の担当を確認。LPDUとの差だけでは失敗になりません。'],
  'dsr.mark': ['Prey', 'Proies', 'Markierung', 'マーカー'],
  'dsr.directions': ['N NE E SE S SW W NW', 'N NE E SE S SO O NO', 'N NO O SO S SW W NW', '北 北東 東 南東 南 南西 西 北西'],
  'dsr.angle': ['Angle from east', 'Écart à l’est', 'Winkel zu Osten', '東との角度差'],
  'dsr.aim': ['↑ and ↓ both face east (0°). ✓ / × checks the jump direction from the expected spot. ≈ is recorded facing only.', '↑ et ↓ regardent à l’est (0°). ✓ / × évalue la direction du saut depuis le point prévu. ≈ indique le regard enregistré seul.', 'Bei ↑ und ↓ nach Osten schauen (0°). ✓ / × prüft die Blickrichtung vom Sollpunkt aus. ≈ zeigt nur die protokollierte Blickrichtung.', '↑も↓も東向き（0°）。✓ / × は所定の位置から跳んだ場合の向きの判定。≈ はログの向きのみ。'],
  'dsr.baitHint': ['≈ estimated from proximity and direction at cast start. ? insufficient evidence. × players hit.', '≈ déduit de la proximité et de la direction au début du cast. ? données insuffisantes. × joueurs touchés.', '≈ aus Nähe und Richtung zu Zauberbeginn abgeleitet. ? unklar. × Getroffene.', '≈は詠唱開始時の距離と向きから推定。? は不明。×は被弾者。'],
  'dsr.inward': ['Inward', 'Vers le centre', 'Nach innen', '内向き'],
  'dsr.outward': ['Outward', 'Vers l’extérieur', 'Nach außen', '外向き'],
  'dsr.hit': ['Hit', 'Touchés', 'Getroffen', '被弾'],
  'dsr.claim': ['Free claim · inferred from jump side', 'Placement libre · déduit du côté du saut', 'Freie Wahl · aus Sprungseite abgeleitet', '自由配置・ジャンプ位置から推定'],
  'dsr.noHit': ['No one hit', 'Aucun joueur touché', 'Niemand getroffen', '被弾なし'],
  'dsr.position': ['Position', 'Position', 'Position', '位置'],
  'dsr.lock': ['At cast start', 'Au début du cast', 'Bei Zauberbeginn', '詠唱開始'],
  'dsr.impact': ['At impact', 'À l’impact', 'Beim Treffer', '着弾時'],
  'dsr.flex': ['Any of the three unmarked non-tanks can take a front tower.', 'Les trois non-tanks sans saut se répartissent librement les tours avant.', 'Die vorderen Türme werden unter den drei unmarkierten Nicht-Tanks aufgeteilt.', '前方の塔は無印の非タンク3名で分担。'],
  'dsr.missed': ['Missed tower', 'Tour manquée', 'Fehlender Turm', '塔失敗'],
  'dsr.nextTower': ['Second towers', 'Deuxièmes tours', 'Zweite Türme', '2回目の塔'],
  'dsr.firstTower': ['First towers', 'Premières tours', 'Erste Türme', '1回目の塔'],
  'dsr.soakHint': ['✓ correct seat · ↔ different seat · ? unknown', '✓ bon rôle · ↔ autre rôle · ? inconnu', '✓ richtig · ↔ andere Position · ? unklar', '✓ 一致・↔ 別担当・? 不明'],
  'dsr.draw': ['Assignments', 'Répartition', 'Verteilung', 'ギミック付与'],
  'dsr.death': ['Death', 'Mort', 'Tod', '死亡'],
  'dsr.ko': ['KO', 'KO', 'K. o.', '戦闘不能'],
  'dsr.firstDeath': ['First death', 'Première mort', 'Erster Tod', '最初の戦闘不能'],
  'dsr.pull': ['Pull', 'Pull', 'Pull', '戦闘開始から'],
  'dsr.counts': ['Recorded failures {fails} · Deaths {deaths}', 'Erreurs relevées {fails} · Morts {deaths}', 'Erkannte Fehler {fails} · Tode {deaths}', '検出ミス {fails}件 · 戦闘不能 {deaths}回'],
  'dsr.failed': ['Failed mechanic', 'Mécanique ratée', 'Mechanik fehlgeschlagen', 'ギミック失敗'],
  'dsr.group': ['Group failure', 'Échec du groupe', 'Gruppenfehler', 'パーティの失敗'],
  'dsr.empty': ['Empty Morn Afah towers', 'Tours de Morn Afah non prises', 'Unbesetzte Morn-Afah-Türme', 'モーン・アファーの未処理の塔'],
  'dsr.soak': ['Lethal tower soak', 'Tour prise, impact mortel', 'Turm besetzt, tödlicher Treffer', '塔を踏んで戦闘不能'],
  'dsr.turn': ['LPDU turn', 'Tour LPDU', 'LPDU-Reihenfolge', 'LPDUの順番'],
  'dsr.expected': ['Expected by LPDU', 'Attendu en LPDU', 'Laut LPDU vorgesehen', 'LPDUの担当'],
  'dsr.other': ['Taken out of order', 'Pris hors tour', 'Außer der Reihe übernommen', '担当順と異なる'],
  'dsr.cast': ['Cast start · {spell}', 'Début du cast · {spell}', 'Zauberbeginn · {spell}', '詠唱開始・{spell}'],
  'dsr.tower': ['LPDU tower', 'Tour à prendre en LPDU', 'LPDU-Turm', 'LPDUの塔担当'],
  'dsr.outside': ['Outside the stack', 'Hors du partage', 'Außerhalb der Gruppe', '頭割りの範囲外'],
  'dsr.liquid': ['Baiting all five drops', 'Cible des cinq flaques', 'Ziel aller fünf Pfützen', '5回の誘導対象'],
  'dsr.clipped': ['Also hit by {job}’s drop', 'Touché aussi par la flaque de {job}', 'Auch von der Pfütze von {job} getroffen', '{job}の範囲に巻き込まれた'],
  'dsr.passed': ['Passed to {job}', 'Transmis à {job}', 'Weitergegeben an {job}', '{job}に受け渡し'],
  'dsr.received': ['Received from {job}', 'Reçu de {job}', 'Übernommen von {job}', '{job}から受け取り'],
  'dsr.guide': ['LPDU guide', 'Strat LPDU', 'LPDU-Strategie', 'LPDU攻略'],
  'dsr.bots': ['Show matching LPDU positions', 'Afficher les positions LPDU correspondantes', 'Passende LPDU-Positionen anzeigen', '対応するLPDUの立ち位置を表示'],
  'dsr.help': [
    'Hollow dots are estimates. Areas follow the logged casts and the simulator’s dimensions. Dashed circles show matching LPDU positions.',
    'Les points creux sont des estimations. Les zones reprennent les attaques du log et les dimensions du simulateur. Les cercles en pointillés montrent les positions LPDU correspondantes.',
    'Hohle Punkte sind Schätzungen. Die Flächen beruhen auf den Angriffen im Log und den Maßen des Simulators. Gestrichelte Kreise zeigen passende LPDU-Positionen.',
    '白抜きの点は推定位置です。範囲はログの攻撃とシミュレーターの寸法から再現しています。担当が一致する場合のみ、LPDUの立ち位置を破線で表示します。',
  ],
};
export const TEXTS = Object.fromEntries(['en', 'fr', 'de', 'ja'].map((lang, i) =>
  [lang, Object.fromEntries(Object.entries(labels).map(([k, words]) => [k, words[i]]))]));

// Keep the raw KO timestamps in the findings. In the navigator attach each
// KO to its actual hit when available, without replacing the hit's positions.
export function replayMoments(steps) {
  // A collision can resolve between two drops. The last comet and the
  // knockback are also only ~400 ms apart. They need separate positions.
  const groups = [];
  for (const step of steps) {
    if (step.aid === 'death') continue;
    if (!groups.length || [25577, 25578, 25308].includes(step.aid)) groups.push([]);
    groups.at(-1).push(step);
  }
  const moments = groups.flatMap(sameSecond);
  if (!moments.length) return sameSecond(steps);
  for (const death of steps.filter((s) => s.aid === 'death')) {
    const prior = moments.filter((m) => m.ts <= death.ts);
    const related = prior.findLast((m) => death.ts - m.ts < 6000 &&
      m.parts.some((s) => death.findings.some((f) => f.aid === s.aid && s.hit.includes(f.player))));
    const moment = related || prior.at(-1) || moments[0];
    moment.parts.push(death);
    for (const row of moment.rows) {
      const ko = death.rows.find((r) => r.id === row.id && r.died);
      if (ko) { row.died = true; row.bad ||= ko.bad; row.koTime = death.pt ?? death.t; }
    }
  }
  return moments;
}

// Significant impacts and casts from packs/dsr/ids.toml. Skip visual duplicates,
// auto-attacks and repeated prison checks. Any actual violation is added separately.
const MOMENTS = {
  1: [25300, 25306, 25307, 25297, 25309, 25303, 25582, 25308, 25294, 25295, 25301, 25311, 25313, 25314, 25369, 25370, 25316],
  2: [25545, 25541, 25555, 25556, 25549, 25558, 25559, 25560, 25561, 25562, 25564, 25565, 25297, 25551, 25567, 25568, 25542, 25543, 25569, 25553, 25554, 25571, 25570, 28591, 28592, 25575, 29564, 25577, 25578, 25308, 28651, 25534, 25538],
  3: [26381, 26382, 26383, 26384, 26386, 26387, 26388, 26389, 26390, 26385, 26378, 26380, 26391, 26392, 26393, 26394, 26395, 26396],
  4: [26821, 26822, 26810, 26814, 26817, 26815, 26820, 26813],
  5: [25313, 25314, 25369, 25370, 25316, 26971],
  6: [27526, 27527, 27529, 27535, 27531, 27530, 29346, 25547, 27537, 25573, 27533, 27534, 25306, 27536, 25542, 25543, 25541, 27538, 27540, 25558, 25559, 25560, 25561, 25562, 27539, 25549, 27542, 25553, 25554, 25308, 25311, 27543],
  7: [27946, 27938, 27954, 27955, 27956, 27957, 27958, 27959, 27960, 27961, 27962, 27963, 27964, 27965, 27952, 27970, 27972, 27939, 27940, 27942, 27943, 27941, 27944, 27945, 27966, 27953, 27973, 27974, 27975, 27967, 26409, 27948, 27950, 29739, 29740, 28903, 26810, 29156, 29752],
  8: [28060, 28061, 28049, 28050, 28063, 28064, 28065, 29452, 29453, 29454, 28054, 28055, 28058, 28114, 28115, 29455, 29456, 29457, 28208, 28209],
};

// A snapshot on assignment, then the current statuses on every step, in particular
// the eye colours (which change several times) and the expiring Trinity stacks.
const DRAWS = new Set([562, 3004, 3005, 3006, 2755, 2756, 2757, 2748, 2749, 2833, 2976, 769, 2758, 2759, 2898, 2899]);
const TONES = {
  2661: 'unsafe', 562: 'jump', 2733: 'unsafe', 3004: 'jump', 3005: 'water', 3006: 'spread',
  2755: 'none', 2756: 'light', 2757: 'dark', 2748: 'water', 2749: 'fire',
  2775: 'fire', 2776: 'water', 2777: 'none', 3131: 'unsafe', 2833: 'lightning', 2976: 'dark',
  769: 'fire', 2896: 'spread', 2897: 'none', 2758: 'fire', 2759: 'stack', 2898: 'fire',
  2899: 'ice', 960: 'fire', 3135: 'light', 3136: 'dark', 2940: 'unsafe', 3130: 'unsafe', 2902: 'fire',
};
function statusTrack(ctx) {
  const events = ctx.debuffs.filter((e) => ctx.mine.has(e.targetID) && TONES[e.abilityGameID - STATUS])
    .sort((a, b) => a.timestamp - b.timestamp);
  const byPlayer = new Map(ctx.players.map((id) => [id, events.filter((e) => e.targetID === id)]));
  const tags = (id, ts, start) => {
    const active = new Map();
    for (const e of byPlayer.get(id)) {
      if (e.timestamp > ts) break;
      if (e.timestamp < start) continue;
      const sid = e.abilityGameID - STATUS;
      if (e.type === 'removedebuff') active.delete(sid);
      else if (['applydebuff', 'applydebuffstack', 'removedebuffstack', 'refreshdebuff'].includes(e.type)) {
        active.set(sid, { sid, tone: TONES[sid], stacks: e.stack });
      }
    }
    return [...active.values()];
  };
  return { events, tags };
}

// Shapes and sizes from phases/*/params.toml. The caster or the actual target
// must be in the report: a guessed bot position is never used to place a hazard.
const CIRCLES = {
  25307: 6, 25295: 9, 25370: 3, 25564: 9, 28591: 7, 26389: 8, 26817: 6, 26815: 6,
  26382: 5, 26383: 5, 26384: 5,
  25573: 8, 26409: 6, 28060: 6, 28049: 8, 28058: 20, 28114: 20, 28115: 20,
};
const DONUTS = { 25306: 6, 26390: 8, 27960: 20, 28050: 8, 28592: 15 };
const TOWERS = { 25567: 3, 29564: 3, 28651: 3, 26385: 5, 26391: 5, 26392: 5, 26393: 5, 26394: 5, 29452: 4, 29453: 4, 29454: 4 };
const CONES = {
  25369: [30, 18], 25545: [30, 50], 25541: [60, 50],
  25538: [120, 40], 26380: [90, 13],
};
const RECTS = {
  25314: [10, 22], 25556: [16, 52], 26378: [8, 62], 27530: [16, 50],
  27531: [10, 60], 27533: [20, 48], 27534: [20, 48], 27539: [10, 50],
  27948: [21, 50], 27950: [16, 50], 27966: [22, 80], 27967: [22, 80],
};

// Some helper casts report the helper's previous position. Use the main cast
// as the origin and a verified target for these baited hits. Never draw the
// north/south pattern from the reference when the log gives no direction.
function bait(ctx, s, events) {
  const aid = s.aid;
  const spell = aid === 25547 ? 25546 : 25302;
  const source = ctx.bossCasts.find((e) => e.abilityGameID === spell && s.ts >= e.timestamp && s.ts - e.timestamp < 9500);
  const pos = at(source?.sourceResources);
  if (!pos?.every(Number.isFinite)) return;
  const angleTo = (p) => Math.atan2(p[1] - pos[1], p[0] - pos[0]);
  const point = (id) => {
    const r = ctx.row(s, id);
    return r && !r.est ? r.at : null;
  };
  if (aid === 25582) {
    const targets = s.hit.map(point).filter(Boolean);
    if (!targets.length) return;
    const centre = [0, 1].map((i) => targets.reduce((n, p) => n + p[i], 0) / targets.length);
    s.areas.push({ shape: 'cone', at: pos, angle: angleTo(centre), half: Math.PI / 3, r: 40, tone: 'stack' });
    return;
  }
  const casts = events.filter((e) => e.type === 'cast');
  const targets = new Set(casts.map((e) => e.targetID).filter((id) => ctx.mine.has(id)));
  if (aid === 25303 && casts.length === 4 && targets.size === 3 && s.hit.length === 4) {
    // A clipped player can be present in two hit packets. Infer a missing
    // mark only if the matching packet has just one unassigned candidate.
    const unmarked = casts.find((e) => !targets.has(e.targetID));
    const other = events.filter((e) => e.type !== 'cast' && e.sourceID === unmarked?.sourceID &&
      e.sourceInstance === unmarked?.sourceInstance && !targets.has(e.targetID));
    if (other.length === 1) targets.add(other[0].targetID);
  }
  for (const id of targets) {
    const p = point(id);
    if (!p) continue;
    s.areas.push(aid === 25303
      ? { shape: 'rect', at: pos, angle: angleTo(p), w: 4, len: 70, tone: 'unsafe' }
      : { shape: 'cone', at: pos, angle: angleTo(p), half: Math.PI / 12, r: 50, tone: 'unsafe' });
  }
}

// Exaflare helpers reuse their last location between hits. Reconstruct the
// three branches per origin from this pull's first cast, with the pack's
// 7-yalm spacing and cadence. Only replay waves that the log actually reached.
function exaflares(ctx, s) {
  const starts = ctx.bossCasts.filter((e) => e.abilityGameID === 28060 && e.timestamp < s.ts && s.ts - e.timestamp < 10300);
  for (const e of starts) {
    const pos = at(e.sourceResources), a = facingOf(e.sourceResources);
    if (!pos || a === null || Math.abs(Math.hypot(pos[0] - 100, pos[1] - 100) - 8) > 0.6) continue;
    const i = [1940, 3810, 5690, 7550, 9420].findIndex((dt) => Math.abs(s.ts - e.timestamp - dt) < 550);
    if (i < 0) continue;
    const angle = Math.round(a / (Math.PI / 4)) * Math.PI / 4;
    for (const dir of [angle, angle - Math.PI / 2, angle + Math.PI / 2]) {
      const p = [pos[0] + 7 * (i + 1) * Math.cos(dir), pos[1] + 7 * (i + 1) * Math.sin(dir)];
      if (Math.hypot(p[0] - 100, p[1] - 100) <= 32) s.areas.push({ shape: 'circle', at: p, r: 6, tone: 'unsafe' });
    }
  }
}

function drawGeometry(ctx, s, events) {
  const aid = s.aid;
  if ([25303, 25582, 25547].includes(aid)) return bait(ctx, s, events);
  if (aid === 28061) return exaflares(ctx, s);
  const circle = (at, r, tone) => s.areas.push({ shape: 'circle', at, r, tone });
  if ([26382, 26383, 26384].includes(aid)) {
    // Jump helpers can still be parked off the map. Only draw a known
    // target position or a unique marked target from the same packet.
    for (const jump of s.jumps) circle(jump.at, CIRCLES[aid], 'unsafe');
    return;
  }
  if (aid === 25577 || aid === 25578) s.cometPoints = cometPoints(events);
  if (aid === 27958 || aid === 27959) {
    // The Wyrmsbreath cast reliably locates each dragon. Individual helper
    // facings can lag a cast, so connect the actual recipients instead.
    const parents = aid === 27958 ? [27954, 27955] : [27956, 27957];
    const dragon = ctx.bossCasts.find((e) => parents.includes(e.abilityGameID) && Math.abs(e.timestamp - s.ts) < 1500);
    const from = at(dragon?.sourceResources);
    if (from?.every(Number.isFinite)) {
      const tone = aid === 27958 ? 'fire' : 'ice';
      s.npcs.push({ at: from, tone });
      for (const id of s.hit) {
        const to = ctx.row(s, id)?.at;
        if (to) s.lines.push({ from, to, tone, dashed: true });
      }
    }
  }
  if (aid === 27941 || aid === 27944) {
    // Hraesvelgr faces west. Its left wing covers the southern half.
    s.areas.push({ shape: 'rect', at: [122, aid === 27941 ? 111 : 89], angle: Math.PI, len: 50, w: 11, tone: 'unsafe' });
  }
  for (const e of events) {
    if (e.type !== 'cast') continue;
    const pos = at(e.sourceResources), angle = facingOf(e.sourceResources);
    if (!pos || !pos.every(Number.isFinite)) continue;
    const distance = Math.hypot(pos[0] - 100, pos[1] - 100);
    if ([25545, 28049, 28050, 27960].includes(aid) && distance > 2) continue;
    if (aid === 27966 || aid === 27967) {
      if (Math.abs(pos[0] - 100) > 12 || Math.abs(Math.abs(pos[1] - 100) - 34) > 1) continue;
    } else if (distance > 27) continue;
    if ([29455, 29456, 29457, 28208, 28209].includes(aid)) {
      // The towers turn with Thordan. Each helper records its own centre,
      // even when a later wave has no living target.
      if (Math.abs(distance - 8) < 0.5) circle(pos, 4, aid === 28209 ? 'unsafe' : 'stack');
    } else if (aid >= 25558 && aid <= 25562) {
      const inner = (aid - 25558) * 6;
      s.areas.push({ shape: 'ring', at: pos, inner, r: inner + 6, tone: 'unsafe' });
    } else if (aid === 26395 || aid === 25568) {
      // Helpers often teleport to centre or a wall before the blast.
      // The review outlines missed towers at their original cast positions.
      continue;
    }
    else if (CIRCLES[aid]) circle(pos, CIRCLES[aid], 'unsafe');
    else if (DONUTS[aid]) s.areas.push({ shape: 'donut', at: pos, r: DONUTS[aid], tone: 'unsafe' });
    else if (TOWERS[aid]) circle(pos, TOWERS[aid], 'stack');
    else if (CONES[aid] && angle !== null) {
      const [degrees, r] = CONES[aid];
      s.areas.push({ shape: 'cone', at: pos, angle, r, half: degrees * Math.PI / 360, tone: 'unsafe' });
    } else if (RECTS[aid] && angle !== null) {
      const [width, len] = RECTS[aid];
      s.areas.push({ shape: 'rect', at: pos, angle, len, w: width / 2, tone: 'unsafe' });
    } else if ([25297, 25543, 25553, 25554, 26396, 26810, 27529, 27538, 27938, 27946, 27970, 27972].includes(aid)) {
      s.npcs.push({ at: pos, facing: angle ?? undefined, tone: 'boss' });
    }
    if (ctx.mine.has(e.targetID) && [25297, 27530, 26396].includes(aid)) {
      const to = ctx.row(s, e.targetID)?.at;
      if (to) s.lines.push({ from: pos, to, tone: 'jump' });
    }
  }

  for (const row of s.rows) {
    if (!row.at) continue;
    const has = (sid) => row.tags.some((tag) => tag.sid === sid);
    if ([26817, 26815, 26820].includes(aid) && (has(2775) || has(2776))) {
      s.lines.push({ from: row.at, to: [has(2775) ? 110 : 90, 100], tone: has(2775) ? 'fire' : 'water', dashed: true });
    }
    if (row.est) continue;
    if ((aid === 25311 || aid === 25549) && s.hit.includes(row.id)) circle(row.at, aid === 25311 ? 10 : 5, 'spread');
    if (aid === 27536 && has(2833)) circle(row.at, 5, 'lightning');
    if (aid === 29739 && has(2758)) circle(row.at, 5, 'fire');
    if (aid === 29740 && has(2759)) circle(row.at, 4, 'stack');
    if (aid === 26820 && events.some((e) => e.type === 'cast' && e.targetID === row.id)) circle(row.at, 4, 'jump');
    if (aid === 27537 && s.hit.length === 1 && s.hit[0] === row.id) circle(row.at, 6, 'fire');
    if (aid === 27945 && events.some((e) => e.type === 'cast' && e.targetID === row.id)) circle(row.at, 10, 'jump');
    if ([28063, 28064, 28065].includes(aid) && s.hit.length === 1 && s.hit[0] === row.id) circle(row.at, 3, 'spread');
  }
}

/** One log wave per action, coalescing casts and their impacts but never inventing
 * another tick for a death. A mechanic key only has meaning within its phase. */
function waves(ctx, fight, result, track) {
  const all = [], last = new Map();
  const locate = (ts) => locateEvent(fight, result.sync, (ts - ctx.t0) / 1000);
  const record = (ts, where, aid, event, finding) => {
    if (!where.mech) return;
    const key = [where.phase, where.mech, aid].join('/');
    let g = last.get(key);
    if (!g || Math.abs(ts - g.ts) > 450) {
      g = { ts, where, aid, events: [], findings: [] };
      last.set(key, g);
      all.push(g);
    }
    if (event) g.events.push(event);
    if (finding) g.findings.push(finding);
  };
  const damage = hits(ctx.pull).filter((e) => ctx.mine.has(e.targetID) && !ctx.mine.has(e.sourceID));
  const candidates = [
    ...ctx.bossCasts, ...damage,
    // These casts can be cut short by an early kill. Preserve the tell without
    // pretending that a swing, eye enrage or Morn Afah actually landed.
    ...(ctx.ev.casts || []).filter((e) => e.type === 'begincast' && [25536, 25537, 26813, 28206].includes(e.abilityGameID)),
    ...track.events.filter((e) => e.type === 'applydebuff' && DRAWS.has(e.abilityGameID - STATUS)),
    ...result.findings.filter((f) => f.sev === 'death' || f.sev === 'fail').map((f) => ({
      timestamp: ctx.t0 + Math.round(f.t * 1000), finding: f,
    })),
  ].sort((a, b) => a.timestamp - b.timestamp);
  for (const e of candidates) {
    const f = e.finding;
    const where = f || locate(e.timestamp);
    if (f) {
      record(e.timestamp, where, f.sev === 'death' ? 'death' : f.aid || 'failed', null, f);
    } else if (e.type === 'applydebuff') {
      record(e.timestamp, where, 'draw', e);
    } else if (e.type === 'begincast' || MOMENTS[where.phase]?.includes(e.abilityGameID)) {
      // The dragons' autos are useful only to show the opening tank assignments.
      if ([27938, 27946].includes(e.abilityGameID) && where.mech !== 'opening') continue;
      record(e.timestamp, where, e.abilityGameID, e);
    }
  }
  return all;
}

function title(fight, aid) {
  if (typeof aid === 'string') return 'dsr.' + aid;
  return fight.game_names?.en?.Action?.[aid] ? '@Action:' + aid : '#' + aid;
}

const lethalSoak = (aid) => [29455, 29456, 29457, 28208].includes(aid);

function verdict(ctx, s, f, fight) {
  if (f.kind === 'tower_placement') {
    const note = { key: 'dsr.misplaced', bad: true, placement: f.placement };
    if (ctx.mine.has(f.player)) {
      const row = ctx.row(s, f.player);
      row.bad = true;
      row.notes.push(note);
    } else s.group.push(note);
  } else if (f.sev === 'death') {
    const row = ctx.row(s, f.player);
    if (row) {
      row.died = true;
      if (!lethalSoak(f.aid)) row.bad = true;
      if (f.aid) ctx.note(s, f.player, lethalSoak(f.aid) ? 'dsr.soak' : title(fight, f.aid));
    }
  } else if (ctx.mine.has(f.player)) {
    const r = ctx.row(s, f.player);
    r.notes.push({
      key: f.aid ? title(fight, f.aid) : f.sid ? '@Status:' + f.sid : 'dsr.failed', bad: true, sid: f.sid,
      kind: f.expired ? 'expired' : ['hit', 'status_hit', 'repeat_hit'].includes(f.kind) ? f.kind : null,
    });
    r.bad = true;
  } else {
    // A group failure cannot be attributed to everyone hit. Keep the affected
    // players visible and report the group verdict outside the individual rows.
    s.group.push({ key: f.aid ? title(fight, f.aid) : 'dsr.failed', count: f.count, min: f.min, max: f.max, rule: f.rule, missing: f.missing });
    for (const id of f.missing || []) ctx.note(s, id, 'dsr.outside');
  }
}

// Preserve the group verdict. Only point to a specific player when their
// side is determined by the arrow draw and they were alive for this dive.
function towerAssignment(ctx, wave, view) {
  const s = wave.blast;
  if (!s) return;
  const empty = wave.towers.filter((t) => t.empty);
  if (empty.length === s.towers.length) {
    s.areas = empty.map((t) => ({ shape: 'circle', at: t.at, r: 5, tone: 'unsafe' }));
  }
  for (const t of empty) {
    const player = t.expected?.[0];
    if (!player || t.claim || ctx.deaths.some((e) => e.targetID === player &&
      e.timestamp >= view.steps[0].ts && e.timestamp < wave.step.ts)) continue;
    ctx.note(s, player, 'dsr.tower');
    const from = ctx.row(s, player).at;
    if (from) s.lines.push({ from, to: t.at, tone: 'stack', dashed: true });
    if (empty.length === 1 && s.group[0]) s.group[0].expected = player;
  }
}

function annotate(ctx, s, g, track, start, fight) {
  const direct = g.events.filter((e) => e.type === 'calculateddamage' || e.type === 'damage');
  s.casting = g.events.some((e) => e.type === 'begincast');
  // Looking away still records a zero-damage event with a useful facing.
  // Only confirmed gaze hits belong in the list of affected players.
  const gaze = s.aid === 25553 || s.aid === 25554;
  const impacts = gaze ? direct.filter((e) => e.packetID != null || e.type === 'calculateddamage' || e.amount > 0) : direct;
  s.hit = [...new Set(impacts.map((e) => e.targetID))];
  if (gaze) { s.facings = true; s.watch = s.hit; }
  s.origins = new Map(direct.map((e) => [e.targetID, at(e.sourceResources)]));
  if (s.aid === 25549) {
    s.dashes = ctx.bossCasts.filter((e) => e.abilityGameID === 25556 && Math.abs(e.timestamp - g.ts) < 1200)
      .map((e) => at(e.sourceResources));
  }
  if ([29452, 29453, 29454].includes(s.aid)) {
    s.sword = ctx.bossCasts.find((e) => [28049, 28050].includes(e.abilityGameID) && Math.abs(e.timestamp - g.ts) < 1000)?.abilityGameID;
  }
  s.group = [];
  // On expiry mechanics the status is often removed a few ms before the
  // damage packet. Show the assignment at the snapshot that produced it.
  let statusAt = g.ts;
  if (g.aid === 'draw') statusAt = g.events.at(-1).timestamp;
  if ([26382, 26383, 26384, 27536, 29739, 29740].includes(s.aid)) statusAt -= 500;
  for (const r of s.rows) {
    // The default TEA step associates nearby deaths with an impact. Here deaths
    // have a dedicated timestamp so one KO never taints several mechanics.
    r.bad = r.died = false;
    r.tags = track.tags(r.id, statusAt, start);
    const hit = impacts.find((e) => e.targetID === r.id) || direct.find((e) => e.targetID === r.id);
    if (hit) {
      // Prefer this exact packet over a neighbouring damage/heal sample.
      const point = at(hit.targetResources);
      if (point?.every(Number.isFinite)) {
        r.at = point;
        r.facing = facingOf(hit.targetResources);
        r.est = false;
      }
      if (s.hit.includes(r.id) && !g.findings.some((f) => f.player === r.id)) {
        ctx.note(s, r.id, lethalSoak(s.aid) ? 'dsr.soak' : s.key);
      }
    }
  }
  for (const f of g.findings) verdict(ctx, s, f, fight);

  if (s.aid === 27953 && s.hit.length === 1) {
    const senders = s.rows.filter((r) => track.tags(r.id, s.ts - 500, start).some((t) => t.sid === 2896));
    const sender = senders[0], receiver = ctx.row(s, s.hit[0]);
    if (senders.length === 1 && sender.id !== receiver.id) {
      ctx.note(s, sender.id, 'dsr.passed', false, { job: ctx.jobOf(receiver.id) });
      ctx.note(s, receiver.id, 'dsr.received', false, { job: ctx.jobOf(sender.id) });
      if (sender.at && receiver.at) s.lines.push({ from: sender.at, to: receiver.at, tone: 'spread' });
    }
  }
}

// Liquid Heaven follows one person for five drops. A hit on two people
// does not tell us which of them moved into the other's path. Locate the
// bait only when all five packets support the same single assignment.
function liquidHeaven(ctx, steps) {
  const drops = steps.filter((s) => s.aid === 27537);
  if (drops.length !== 5) return;
  const possible = drops[0].hit.filter((id) => drops.every((s) => s.hit.includes(id)));
  if (possible.length !== 1) return;
  const [bait] = possible;
  const pools = [];
  for (const s of drops) {
    ctx.note(s, bait, 'dsr.liquid');
    s.areas.push(...pools);
    const r = ctx.row(s, bait);
    if (r.at && !r.est) {
      if (s.hit.length > 1) s.areas.push({ shape: 'circle', at: r.at, r: 6, tone: 'fire' });
      pools.push({ shape: 'circle', at: r.at, r: 6, tone: 'water' });
    }
    for (const id of s.hit) {
      if (id !== bait) ctx.note(s, id, 'dsr.clipped', false, { job: ctx.jobOf(bait) });
    }
  }
}

// A covered turn can still differ from the LPDU order. Display both
// sides as a reminder, separate from the event-based failure verdicts.
function showTurn(ctx, s, phase, fight, roles) {
  if (s.aid !== 25369 && s.aid !== 28065) return;
  const expected = fight.reference.effects.filter((e) =>
    e.phase === phase && e.aid === s.aid && Math.abs(e.t - s.pt) < 1.5).flatMap((e) => e.targets);
  // The reference kills before the last ranged pair (P7 timeline).
  if (s.aid === 28065 && !expected.length) {
    if (Math.abs(s.pt - 204.73) < 1.5) expected.push('r1');
    if (Math.abs(s.pt - 208.78) < 1.5) expected.push('r2');
  }
  if (!expected.length) return;
  const complete = expected.length === s.hit.length;
  for (const id of ctx.players) {
    if (expected.includes(roles[id])) ctx.note(s, id, complete && !s.hit.includes(id) ? 'dsr.expected' : 'dsr.turn');
    else if (complete && s.hit.includes(id)) ctx.note(s, id, 'dsr.other');
  }
}

export function analyses(ctx, fight, result) {
  const track = statusTrack(ctx);
  const views = new Map();
  const spots = dsrSpots(fight, result.roles);
  for (const g of waves(ctx, fight, result, track)) {
    const { phase, mech, mechLabel, pt } = g.where;
    const id = 'dsr-' + phase + '-' + mech;
    if (!views.has(id)) views.set(id, {
      ...ctx.view(phase, id, '@pack:' + mechLabel, g.ts), mech, findingCount: 0,
    });
    const v = views.get(id);
    const prev = v.steps.at(-1);
    const from = prev && g.ts - prev.ts <= 10000 ? prev.ts : null;
    const s = ctx.step(title(fight, g.aid), g.ts, { aid: g.aid, pt, from, moves: !!from, findings: g.findings });
    const sync = result.sync.find((p) => p.phase === phase);
    const start = ctx.t0 + ((sync?.start ?? sync?.offset ?? 0) * 1000);
    annotate(ctx, s, g, track, start, fight);
    if ([25567, 29564, 28651, 25568, 26385, 26391, 26392, 26393, 26394, 26395].includes(s.aid)) s.towers = towerPackets(g.events);
    if ([25565, 26382, 26383, 26384].includes(s.aid)) {
      const index = diveIndex(s.pt + 6.6);
      const eligible = s.rows.filter((r) => s.aid === 25565 ? result.roles[r.id] && !result.roles[r.id].startsWith('t')
        : index >= 0 && r.tags.some((t) => t.sid === 3004 + index));
      s.jumps = diveCasts(g.events, ctx.mine, new Set(eligible.map((r) => r.id)), result.placements);
    }
    drawGeometry(ctx, s, g.events);
    if (s.aid === 28209 && s.group.length) {
      const empty = new Set(s.areas.map((a) => a.at.join(','))).size;
      if (empty) s.group[0].empty = empty;
    }
    if (s.aid === 26378) {
      s.beams = beams(ctx, g.events);
      const ts = Math.min(...s.beams.map((b) => b.start ?? Infinity));
      if (Number.isFinite(ts)) s.lock = { ts, rows: ctx.players.map((id) => ({ id, ...ctx.where(id, ts) })) };
    }
    showTurn(ctx, s, phase, fight, result.roles);
    v.findingCount += s.findings.length;
    s.spots = spots(phase, s);
    if (s.spots.length) s.opt = s.spots.map((b) => b.player);
    v.steps.push(s);
  }
  const wrath = views.get('dsr-6-wrath');
  if (wrath) liquidHeaven(ctx, wrath.steps);
  for (const view of views.values()) {
    view.review = towerReview(view, result.roles, result.placements);
    if (view.review?.type === 'dive') for (const wave of view.review.waves) towerAssignment(ctx, wave, view);
  }
  return [...views.values()];
}
