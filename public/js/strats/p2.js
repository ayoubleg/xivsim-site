// P2 Brute Justice + Cruise Chaser: Limit Cut, the Nisi (with the two tornadoes and the lightning that is passed on),
// the first two Waters and the Enumeration. Sources: LPDU toolboxes "Tea Limit Cut LPDU" (slides 2-14) and
// "Tea P2 LPDU" (slides 2-18), packs/tea/phases/p2 (rules, sizes of params.toml, AXIS_BEARING) and strats/lpdu.
// Times: seconds in the phase, of the reference run.
// Game names (Action, Status, BNpcName) in each language: the official ones of the game sheets (site/data game_names).
import { T, ROLES, dist } from './lib.js';

const BJ = '2C4C#0', CC = '2C4E#0';
const GAOL = '2C81#0', SHIELD = '2C4F#0';

const stack = (c, role, tone, name) => c.circle(c.p(role), 8, tone, name);
const waterName = T('Stack d’eau (8 y, 3 à 6 joueurs)', 'Water stack (8 y, 3 to 6 players)', 'Wasserstack (8 Yalm, 3 bis 6 Spieler)', '水のスタック（8ヤルム、3～6人）');
const boltName = T('Stack de foudre (8 y, exactement 2)', 'Lightning stack (8 y, exactly 2)', 'Blitzstack (8 Yalm, genau 2)', '雷のスタック（8ヤルム、ちょうど2人）');
const passName = T('Foudre transmise (porteur → receveur)', 'Lightning passed on (holder → receiver)', 'Weitergegebener Blitz (Träger → Empfänger)', '雷の受け渡し（持ち主 → 受け手）');
/** One Compressed Water + Lightning explosion, and where the lightning goes: both holders are the sources of the effects. */
const waterBolt = (c, from, to) => {
  const bolt = c.fx('CRASHING_THUNDER', from, to)[0];
  const other = bolt.targets.find((r) => r !== bolt.src);
  return [
    stack(c, c.fx('CRASHING_WAVE', from, to)[0].src, 'water', waterName),
    stack(c, bolt.src, 'bolt', boltName),
    ...(other ? [c.link(c.p(bolt.src), c.p(other), 'move', passName)] : []),
  ];
};

// ---- Limit Cut ----
/** Limit Cut hit k (1..8) of the run: odd numbers take the Alpha Sword cone, even numbers the Super Blassty Charge line. */
const LC = [[11.6, 'm1'], [13.1, 'r2'], [16.3, 'r1'], [17.8, 'h2'], [20.9, 'm2'], [22.4, 't1'], [25.6, 't2'], [27.1, 'h1']];
const G1 = [1, 2, 5, 6];
const groupOf = (n) => (G1.includes(n) ? 1 : 2);
const GROUP_COL = { 1: '#c2410c', 2: '#0f766e' };
const lcBadges = () => Object.fromEntries(LC.map(([, r], i) => [r, [['lc', i + 1]]]));
/** On the Limit Cut the number, not the role, says who stands where: the discs carry it, coloured by group. */
const lcDiscs = () => Object.fromEntries(LC.map(([, r], i) => [r, { text: String(i + 1), col: GROUP_COL[groupOf(i + 1)] }]));
/** Of the two sides of the first salvo, G1 takes the one from west clockwise to north-east, G2 the one from east to
 *  south-west: the dashed line separates these two arcs (halfway between north-east and east, and opposite). */
const onBearing = (deg, r) => [100 + r * Math.sin((deg * Math.PI) / 180), 100 - r * Math.cos((deg * Math.PI) / 180)];
const SPLIT = 67.5;
const splitLine = (c) => c.link(onBearing(SPLIT, 20), onBearing(SPLIT + 180, 20), 'split', T('Séparation G1 / G2', 'G1 / G2 split', 'Trennung G1 / G2', 'G1 / G2の境界'));
const groupLabels = () => [
  { at: onBearing(SPLIT - 90, 11.5), col: '#fb923c', text: T('1256 : O → NE', '1256: W → NE', '1256: W → NO', '1256：西 → 北東') },
  { at: onBearing(SPLIT + 90, 11.5), col: '#2dd4bf', text: T('3478 : E → SO', '3478: E → SW', '3478: O → SW', '3478：東 → 南西') },
];
const sword = (n) => (n % 2 ? T('Épée alpha', 'Alpha Sword', 'Alpha-Schwert', 'アルファソード') : T('Super charge', 'Super Blassty Charge', 'Super-Blassty-Ladung', 'スーパーブラスティ・チャージ'));
const SIDE = {
  1: T('du côté ouest → nord-est', 'west → north-east', 'von der Westseite → Nordost', '西側から北東へ'),
  2: T('du côté est → sud-ouest', 'east → south-west', 'von der Ostseite → Südwest', '東側から南西へ'),
};
const numberCases = () => [1, 2, 3, 4, 5, 6, 7, 8].map((n) => [
  T(`n° ${n} (G${groupOf(n)})`, `#${n} (G${groupOf(n)})`, `Nr. ${n} (G${groupOf(n)})`, `${n}番（G${groupOf(n)}）`),
  T(`Coup ${n} : ${sword(n).fr}. Avec G${groupOf(n)}, qui part ${SIDE[groupOf(n)].fr} de la première salve.`,
    `Hit ${n}: ${sword(n).en}. With G${groupOf(n)}, which starts on the ${SIDE[groupOf(n)].en} side of the first salvo.`,
    `Treffer ${n}: ${sword(n).de}. Mit G${groupOf(n)}, die ${SIDE[groupOf(n)].de} am ersten Salvenfeld starten.`,
    `攻撃${n}：${sword(n).ja}。G${groupOf(n)}は最初の斉射の${SIDE[groupOf(n)].ja}進む。`),
]);
/** What each number does on hit k, read off the run: on the hit, back at the wall, or with its group. */
const hitCases = (k) => (c) => LC.map(([, role], i) => {
  const n = i + 1;
  const wall = dist(c.p(role), [100, 100]) > 16.5;
  const where = wall
    ? T('au mur', 'at the wall', 'an der Wand', '壁際')
    : T('sur l’anneau intérieur avec son groupe', 'on the inner ring with its group', 'auf dem inneren Ring bei seiner Gruppe', '内側のリングで自分のグループと一緒');
  const text = n === k
    ? (n % 2
      ? T('Prend l’épée : regard vers l’avant, dans le sens horaire de la course.', 'Takes the sword: looks ahead, along the clockwise run.', 'Nimmt das Schwert: Blick nach vorn, im Uhrzeigersinn der Bahn.', '剣を受ける：前を向き、時計回りの進路に沿う。')
      : T('Prend la charge : anti-recul, ou face au Croiseur-chasseur.', 'Takes the charge: anti-knockback, or face Cruise Chaser.', 'Nimmt den Ansturm: Rückstoßschutz, oder dem Chaser-Mecha zugewandt.', '突撃を受ける：ノックバック対策、またはクルーズチェイサーに正面を向ける。'))
    : n < k ? T(`Coup passé : ${where.fr}, hors de l’attaque.`, `Hit done: ${where.en}, out of the attack.`, `Treffer vorbei: ${where.de}, außerhalb des Angriffs.`, `攻撃済み：${where.ja}、攻撃の範囲外。`)
      : n === k + 1 ? T(`Prochain : ${where.fr}, prêt pour le coup ${n}.`, `Next: ${where.en}, ready for hit ${n}.`, `Als Nächster: ${where.de}, bereit für Treffer ${n}.`, `次：${where.ja}、攻撃${n}に備える。`)
        : T(`Attend le coup ${n} : ${where.fr}, hors de l’attaque.`, `Waits for hit ${n}: ${where.en}, out of the attack.`, `Wartet auf Treffer ${n}: ${where.de}, außerhalb des Angriffs.`, `攻撃${n}を待つ：${where.ja}、攻撃の範囲外。`);
  return [T(`n° ${n} (G${groupOf(n)})`, `#${n} (G${groupOf(n)})`, `Nr. ${n} (G${groupOf(n)})`, `${n}番（G${groupOf(n)}）`), text];
});
const lcStep = ([t, role], i) => {
  const odd = i % 2 === 0;
  return {
    t, from: i ? LC[i - 1][0] : 4.5, draw: true,
    badges: lcBadges, disc: lcDiscs,
    title: T(`Coup ${i + 1} : ${sword(i + 1).fr} sur le n° ${i + 1}`, `Hit ${i + 1}: ${sword(i + 1).en} on #${i + 1}`, `Treffer ${i + 1}: ${sword(i + 1).de} auf Nr. ${i + 1}`, `攻撃${i + 1}：${sword(i + 1).ja}（${i + 1}番）`),
    what: odd
      ? T('Le numéro impair prend l’Épée alpha (cône 90° depuis le Croiseur-chasseur, recul 5 y). Il regarde droit devant, dans le sens horaire de sa course, pour que le cône ne touche personne d’autre.', 'The odd number takes Alpha Sword (90° cone from Cruise Chaser, 5 y knockback). He looks straight ahead, along his clockwise run, so the cone hits nobody else.', 'Die ungerade Nummer nimmt das Alpha-Schwert (90°-Kegel vom Chaser-Mecha, 5 Yalm Rückstoß). Sie blickt geradeaus, im Uhrzeigersinn ihrer Bahn, damit der Kegel niemanden sonst trifft.', '奇数の番号はアルファソードを受ける（クルーズチェイサーからの90°の扇形、5ヤルムのノックバック）。時計回りの進路に沿って真っ直ぐ前を向くので、扇形は他の誰にも当たらない。')
      : T('Le numéro pair prend la Super charge (ligne de 55 y, recul 20 y). Anti-recul, ou regard vers le Croiseur-chasseur ; les autres restent hors de la ligne.', 'The even number takes Super Blassty Charge (55 y line, 20 y knockback). Anti-knockback, or face Cruise Chaser; the others stay out of the line.', 'Die gerade Nummer nimmt die Super-Blassty-Ladung (55-Yalm-Linie, 20 Yalm Rückstoß). Rückstoßschutz, oder dem Chaser-Mecha zugewandt; die anderen bleiben außerhalb der Linie.', '偶数の番号はスーパーブラスティ・チャージを受ける（55ヤルムの直線、20ヤルムのノックバック）。ノックバック対策、またはクルーズチェイサーに正面を向ける。他の者は直線の外にいる。'),
    zones: (c) => {
      const cc = c.n(CC).at;
      // the salvos stop before the last hits
      const next = c.fx('HAWK_INTER', 4, 40).filter((e) => e.t > c.t && e.t <= c.t + 2.3).slice(0, 2);
      return [odd
        ? c.cone(cc, c.p(role), 90, 30, 'danger', T('Épée alpha (cône 90°, 30 y)', 'Alpha Sword (90° cone, 30 y)', 'Alpha-Schwert (90°-Kegel, 30 Yalm)', 'アルファソード（90°の扇形、30ヤルム）'))
        : c.rect(cc, c.p(role), 55, 10, 'danger', T('Super charge (ligne 55 × 10 y)', 'Super Blassty Charge (55 × 10 y line)', 'Super-Blassty-Ladung (Linie 55 × 10 Yalm)', 'スーパーブラスティ・チャージ（55 × 10ヤルムの直線）')),
      ...next.map((e) => c.circle(e.pos, 10, 'next', T('Prochain Canon faucon (10 y)', 'Next Hawk Blaster (10 y)', 'Nächster Jagdfalke (10 Yalm)', '次のホークブラスター（10ヤルム）')))];
    },
    cases: hitCases(i + 1),
    who: [[null, T('Suis ton groupe d’un cran (45° horaire) après chaque salve ; ne marche que sur un emplacement déjà explosé.', 'Move one step (45° clockwise) with your group after each salvo; only step on a spot that already exploded.', 'Folge deiner Gruppe nach jeder Salve um einen Schritt (45° im Uhrzeigersinn); nur auf ein Feld treten, das schon explodiert ist.', '斉射のたびに、グループと一緒に一段階（時計回りに45°）移動する。すでに爆発した場所にだけ踏み込む。')]],
  };
};

// ---- Nisi ----
const LETTERS = ['α', 'β', 'γ', 'δ'];
const ROLE_SHORT = { t1: 'MT', t2: 'OT', h1: 'H1', h2: 'H2' };
/** The pass partners, fixed by the spread spots: each DPS goes to the support counter-clockwise of him. */
const PAIRS = [['m1', 't1'], ['r2', 'h2'], ['r1', 't2'], ['m2', 'h1']];
const pairWho = PAIRS.map(([d, s]) => [[d, s], T(`Paire ${d.toUpperCase()} ↔ ${ROLE_SHORT[s]} : le DPS marche jusqu’au support.`, `Pair ${d.toUpperCase()} ↔ ${ROLE_SHORT[s]}: the DPS walks to the support.`, `Paar ${d.toUpperCase()} ↔ ${ROLE_SHORT[s]}: der DPS geht zum Unterstützer.`, `ペア ${d.toUpperCase()} ↔ ${ROLE_SHORT[s]}：DPSがサポートのもとへ歩く。`)]);
const passLinks = (c, from) => ['m1', 'm2', 'r1', 'r2'].map((r) => c.link(c.p(r, from), c.p(r), 'move', T('Trajet du passage', 'Pass walk', 'Weg der Weitergabe', '受け渡しの移動')));
// A contact gives the other a copy of the Nisi (36 s): the passes go one way, then back (packs/tea P2 nisi.rhai).
const take = T('Le DPS va le prendre à son support, au contact, puis revient.', 'The DPS takes it from his support, on contact, then walks back.', 'Der DPS holt es sich bei seinem Unterstützer durch Berührung und geht dann zurück.', 'DPSはサポートから接触して受け取り、そのまま戻る。');
const give = T('Le DPS va le donner à son support, au contact, puis revient.', 'The DPS gives it to his support, on contact, then walks back.', 'Der DPS gibt es seinem Unterstützer durch Berührung und geht dann zurück.', 'DPSはサポートに接触して渡し、そのまま戻る。');
const bySupports = T('1re distribution sur les supports', 'First Nisi on the supports', 'Erste Verteilung auf die Unterstützer', '1回目の配布はサポートへ');
const byDps = T('1re distribution sur les DPS', 'First Nisi on the DPS', 'Erste Verteilung auf die DPS', '1回目の配布はDPSへ');
const pass1Cases = [[bySupports, take], [byDps, give]];
const pass2Cases = [[bySupports, give], [byDps, take]];
/** The BPOG slots from west to east: letter, colour, rank. */
const SLOTS = [
  [0, T('Bleu', 'Blue', 'Blau', '青'), T('1re', '1st', '1.', '1番目')], [2, T('Violet', 'Purple', 'Violett', '紫'), T('2e', '2nd', '2.', '2番目')],
  [1, T('Orange', 'Orange', 'Orange', '橙'), T('3e', '3rd', '3.', '3番目')], [3, T('Vert', 'Green', 'Grün', '緑'), T('4e', '4th', '4.', '4番目')],
];

export default [
  {
    key: 'limit_cut', phase: 2, slides: 'Limit Cut 2-14',
    title: T('Limit Cut', 'Limit Cut', 'Grenzwertüberschreitung', 'リミッターカット'),
    intro: T('Chacun a un numéro de 1 à 8. G1 = 1, 2, 5, 6 ; G2 = 3, 4, 7, 8. Les Canons faucon explosent par paires en tournant de 45° (puis au centre) pendant que le Croiseur-chasseur frappe les numéros dans l’ordre : impairs à l’épée, pairs à la charge.', 'Everyone gets a number 1 to 8. G1 = 1, 2, 5, 6; G2 = 3, 4, 7, 8. Hawk Blasters explode in pairs rotating 45° (then in the centre) while Cruise Chaser hits the numbers in order: sword on odds, charge on evens.', 'Jeder erhält eine Nummer von 1 bis 8. G1 = 1, 2, 5, 6; G2 = 3, 4, 7, 8. Die Jagdfalken explodieren paarweise und drehen sich dabei um 45° (dann in der Mitte), während der Chaser-Mecha die Nummern der Reihe nach trifft: Schwert bei ungeraden, Ladung bei geraden.', '全員に1～8の番号が割り当てられる。G1 = 1・2・5・6、G2 = 3・4・7・8。ホークブラスターは45°ずつ回転しながら2体ずつ爆発し（その後は中央で）、クルーズチェイサーは番号順に攻撃する。奇数は剣、偶数は突撃。'),
    steps: [
      {
        t: 4.5, from: null, draw: true,
        badges: lcBadges, disc: lcDiscs, labels: groupLabels,
        title: T('Numéros, séparation G1 / G2 et première salve', 'Numbers, G1 / G2 split and first salvo', 'Nummern, Trennung G1 / G2 und erste Salve', '番号、G1 / G2の境界と最初の斉射'),
        what: T('Repérez-vous sur le nord réel (repère A). G1 (1, 2, 5, 6) part du côté de la première salve compris entre l’ouest et le nord-est ; G2 (3, 4, 7, 8) de l’autre, entre l’est et le sud-ouest. Les deux groupes tournent ensuite dans le sens horaire. Axe nord-sud : G1 au nord, G2 au sud. Axe NE-SO : G1 au NE, G2 au SO. Axe est-ouest (ce run) : G1 à l’ouest, G2 à l’est. Axe NO-SE : G1 au NO, G2 au SE.', 'Orient on true north (marker A). G1 (1, 2, 5, 6) starts on the side of the first salvo between west and north-east; G2 (3, 4, 7, 8) on the other, between east and south-west. Both groups then rotate clockwise. North-south axis: G1 north, G2 south. NE-SW axis: G1 NE, G2 SW. East-west axis (this run): G1 west, G2 east. NW-SE axis: G1 NW, G2 SE.', 'Richte dich nach dem echten Norden aus (Markierung A). G1 (1, 2, 5, 6) startet auf der Seite der ersten Salve zwischen Westen und Nordost; G2 (3, 4, 7, 8) auf der anderen, zwischen Osten und Südwest. Beide Gruppen drehen sich danach im Uhrzeigersinn. Nord-Süd-Achse: G1 im Norden, G2 im Süden. NO-SW-Achse: G1 im NO, G2 im SW. Ost-West-Achse (dieser Lauf): G1 im Westen, G2 im Osten. NW-SO-Achse: G1 im NW, G2 im SO.', '真北を基準にする（マーカーA）。G1（1・2・5・6）は最初の斉射のうち西から北東の側で始まり、G2（3・4・7・8）は東から南西の側で始まる。その後、両グループは時計回りに回る。南北軸：G1が北、G2が南。北東-南西軸：G1が北東、G2が南西。東西軸（このラン）：G1が西、G2が東。北西-南東軸：G1が北西、G2が南東。'),
        why: T('Canon faucon tue toute personne dans son cercle (10 y) : on attend l’explosion avant d’y entrer.', 'A Hawk Blaster kills anyone in its 10 y circle: wait for the blast before stepping in.', 'Ein Jagdfalke tötet jeden in seinem 10-Yalm-Kreis: vor dem Betreten auf die Explosion warten.', 'ホークブラスターは10ヤルムの範囲内の全員を倒す。入る前に爆発を待つ。'),
        zones: (c) => [...c.fx('HAWK_INTER', 4, 4.3).map((e) => c.circle(e.pos, 10, 'danger', T('Canon faucon (10 y)', 'Hawk Blaster (10 y)', 'Jagdfalke (10 Yalm)', 'ホークブラスター（10ヤルム）'))), splitLine(c)],
        cases: numberCases,
        who: [[null, T('Lisez votre numéro, puis rejoignez le côté de votre groupe une fois la salve passée (Sprint au départ).', 'Read your number, then go to your group’s side once the salvo is gone (Sprint as you leave).', 'Lies deine Nummer, dann geh auf die Seite deiner Gruppe, sobald die Salve vorbei ist (Sprint beim Losgehen).', '自分の番号を確認し、斉射が過ぎたら自分のグループの側へ行く（出発時にスプリント）。')]],
      },
      ...LC.map(lcStep),
    ],
  },
  {
    key: 'nisi_chakrams_water_lightning_1', phase: 2, slides: 'P2 2, 6-7',
    title: T('Nisi : distribution, 1er passage, Eau 1', 'Nisi: distribution, first pass, Water 1', 'Nisi: Verteilung, erste Weitergabe, Wasser 1', 'ナイサイ：配布、1回目の受け渡し、水1'),
    intro: T('Distribution des Peines provisoires (Nisi), premier passage, puis la première Eau (pose de la 1re tornade) et la Foudre transmise.', 'Nisi distribution, first pass, then the first Water (drops the first tornado) and the lightning passed on.', 'Verteilung der Vorläufigen Urteile (Nisi), erste Weitergabe, danach das erste Wasser (setzt den ersten Wirbelwind ab) und der weitergegebene Blitz.', 'ナイサイの配布、1回目の受け渡しの後、1回目の水（1体目の竜巻を置く）と雷の受け渡し。'),
    steps: [
      {
        t: 46.2, from: 33, draw: true,
        title: T('Distribution des Nisi', 'Nisi distribution', 'Verteilung der Nisi', 'ナイサイの配布'),
        what: T('Chacun tient sa place d’écartement sur l’anneau intérieur (la même pour tous les passages). Les 4 supports ou les 4 DPS reçoivent un Nisi α, β, γ ou δ.', 'Everyone holds their spread spot on the inner ring (the same for every pass). The 4 supports or the 4 DPS get a Nisi α, β, γ or δ.', 'Jeder hält seine Verteilungsposition auf dem inneren Ring (für jede Weitergabe dieselbe). Die 4 Unterstützer oder die 4 DPS erhalten ein Nisi α, β, γ oder δ.', '全員が内側のリング上の散開位置を保つ（どの受け渡しでも同じ）。4人のサポートか4人のDPSがナイサイα・β・γ・δのいずれかを受け取る。'),
        why: T('Un Nisi se passe au contact et tue si on touche une lettre différente.', 'A Nisi passes on contact and kills if you touch a different letter.', 'Ein Nisi wird durch Berührung weitergegeben und tötet, wenn man einen anderen Buchstaben berührt.', 'ナイサイは接触で受け渡され、別の文字に触れると死亡する。'),
        cases: [
          ...LETTERS.map((l) => [T(`Nisi ${l}`, `Nisi ${l}`, `Nisi ${l}`, `ナイサイ${l}`), T('Tu le portes : ne touche que ton partenaire de passage.', 'You hold it: touch only your pass partner.', 'Du trägst es: berühre nur deinen Weitergabe-Partner.', 'あなたが持つ：受け渡しの相手にだけ触れる。')]),
          [T('Pas de Nisi', 'No Nisi', 'Kein Nisi', 'ナイサイなし'), T('Ton partenaire en a un : tu iras (DPS) ou tu l’attendras (support).', 'Your partner has one: you will go (DPS) or wait (support).', 'Dein Partner hat eins: Du gehst (DPS) oder wartest (Unterstützer).', '相手が持っている：DPSなら取りに行き、サポートなら待つ。')],
        ],
        who: [[null, T('Reste à ta place, sans toucher personne.', 'Stay on your spot, touching nobody.', 'Bleib auf deinem Platz und berühre niemanden.', '自分の位置に留まり、誰にも触れない。')]],
      },
      {
        t: 69.4, from: 67, draw: true,
        title: T('1er passage de Nisi', 'First Nisi pass', 'Erste Weitergabe der Nisi', '1回目のナイサイの受け渡し'),
        what: T('Chaque DPS prend ou donne le Nisi avec le support à son côté anti-horaire (M1 ↔ MT, R2 ↔ H2, R1 ↔ OT, M2 ↔ H1), au contact, puis revient.', 'Each DPS takes or passes the Nisi with the support counter-clockwise of him (M1 ↔ MT, R2 ↔ H2, R1 ↔ OT, M2 ↔ H1), on contact, then walks back.', 'Jeder DPS nimmt das Nisi vom Unterstützer gegen den Uhrzeigersinn neben ihm oder gibt es ihm, durch Berührung, und geht dann zurück (M1 ↔ MT, R2 ↔ H2, R1 ↔ OT, M2 ↔ H1).', '各DPSは、反時計回りに隣にいるサポートとナイサイを受け取る、または渡す（M1 ↔ MT、R2 ↔ H2、R1 ↔ OT、M2 ↔ H1）。接触して、そのまま戻る。'),
        zones: (c) => passLinks(c, 67),
        cases: pass1Cases,
        who: pairWho,
      },
      {
        t: 81.3, from: 69.4, draw: true,
        title: T('Eau 1 : pose de la 1re tornade, Foudre au MT', 'Water 1: first tornado drop, lightning to the MT', 'Wasser 1: erster Wirbelwind, Blitz zum MT', '水1：1体目の竜巻の設置、雷をMTへ'),
        what: T('Le soigneur qui a l’Eau la pose sur le repère D ; soigneur et distants sans Foudre s’y empilent (3 minimum, avec boucliers). Le DPS qui a la Foudre la partage avec le MT, au nord : elle passe au MT. La 1re tornade apparaît à l’endroit de l’Eau.', 'The healer with Water drops it on marker D; healer and ranged without Lightning stack in it (3 minimum, shielded). The DPS with Lightning shares it with the MT, north: it passes to the MT. The first tornado appears where the Water was.', 'Der Heiler mit dem Wasser setzt es auf Markierung D; Heiler und Fernkämpfer ohne Blitz stapeln sich darin (mindestens 3, mit Schilden). Der DPS mit dem Blitz teilt ihn im Norden mit dem MT: Er geht an den MT. Der erste Wirbelwind erscheint dort, wo das Wasser war.', '水を持つヒーラーがマーカーDに置く。雷を持たないヒーラーと遠距離がそこにスタックする（最低3人、シールドを使う）。雷を持つDPSは北でMTと分け合い、雷はMTに渡る。1体目の竜巻は水があった場所に現れる。'),
        why: T('Eau : 3 à 6 joueurs. Foudre : exactement 2. Un joueur déjà vulnérable au même élément meurt.', 'Water: 3 to 6 players. Lightning: exactly 2. A player already vulnerable to that element dies.', 'Wasser: 3 bis 6 Spieler. Blitz: genau 2. Ein Spieler, der für dieses Element bereits verwundbar ist, stirbt.', '水：3～6人。雷：ちょうど2人。その属性に既に弱点を持つプレイヤーは死亡する。'),
        statusAt: 78,
        zones: (c) => waterBolt(c, 81, 81.6),
        cases: [
          [T('Soigneur avec l’Eau (H1 ou H2)', 'Healer with Water (H1 or H2)', 'Heiler mit Wasser (H1 oder H2)', '水を持つヒーラー（H1またはH2）'), T('Pose-la sur le repère D.', 'Drop it on marker D.', 'Setze es auf Markierung D.', 'マーカーDに置く。')],
          [T('DPS avec la Foudre', 'DPS with Lightning', 'DPS mit Blitz', '雷を持つDPS'), T('Va au nord la partager avec le MT : il la reprend.', 'Go north and share it with the MT: he takes it over.', 'Geh nach Norden und teile sie mit dem MT: Er übernimmt sie.', '北へ行ってMTと分け合う：MTが引き継ぐ。')],
          [T('Autre soigneur, distants sans Foudre', 'Other healer, ranged without Lightning', 'Anderer Heiler, Fernkämpfer ohne Blitz', 'もう一人のヒーラーと、雷を持たない遠距離'), T('Dans le stack d’eau sur D.', 'In the water stack on D.', 'Im Wasserstack auf D.', 'Dの水のスタックの中。')],
          [T('Les autres', 'Everyone else', 'Alle anderen', 'その他の全員'), T('Hors des deux stacks, sans toucher de Nisi.', 'Out of both stacks, without touching a Nisi.', 'Außerhalb beider Stacks, ohne ein Nisi zu berühren.', '両方のスタックの外で、ナイサイには触れない。')],
        ],
        who: [['t1', T('Au nord : tu prends la Foudre du DPS.', 'North: you take the DPS’s Lightning.', 'Im Norden: Du nimmst den Blitz vom DPS.', '北：DPSの雷を受け取る。')], [null, T('Eau ou Foudre selon le tirage : voir les cas.', 'Water or Lightning by the draw: see the cases.', 'Wasser oder Blitz je nach Auslosung: siehe die Fälle.', '抽選により水か雷：ケースを参照。')]],
      },
    ],
  },
  {
    key: 'missiles_enumeration', phase: 2, slides: 'P2 9-11',
    title: T('Énumération, gel de la 1re tornade, 2e passage', 'Enumeration, freezing the first tornado, second pass', 'Enumeration, Einfrieren des ersten Wirbelwinds, zweite Weitergabe', 'カウント、1体目の竜巻の凍結、2回目の受け渡し'),
    intro: T('Deux Comptes sur des DPS en même temps que le Missile de glace sur un tank (qui gèle la 1re tornade), puis le 2e passage de Nisi.', 'Two Enumerations on DPS while an Ice Missile lands on a tank (freezing the first tornado), then the second Nisi pass.', 'Zwei Enumerations auf DPS, während ein Ice Missile auf einem Tank einschlägt (es friert den ersten Wirbelwind ein), danach die zweite Nisi-Weitergabe.', 'DPSに2つのカウントを置くと同時に、タンクにIce Missileが落ちる（1体目の竜巻を凍結する）。その後、2回目のナイサイの受け渡し。'),
    steps: [
      {
        t: 96.8, from: 85.6, draw: true,
        title: T('Énumération + Missile de glace', 'Enumeration + Ice Missile', 'Enumeration + Ice Missile', 'カウント + Ice Missile'),
        what: T('Vu vers le nord : à gauche M2, H1 (et M1 en flex) ; à droite R2, H2 (et R1 en flex). Le tank qui a la Glace (tirage entre les deux) la pose assez près de la 1re tornade pour la geler, sans trop s’en approcher. La glace s’étend : tanks et mêlées, attention.', 'Looking north: left M2, H1 (M1 flex); right R2, H2 (R1 flex). The tank with the Ice (drawn between the two) drops it close enough to the first tornado to freeze it, without getting too close. The ice grows: tanks and melees beware.', 'Aus Norden gesehen: links M2, H1 (M1 flexibel); rechts R2, H2 (R1 flexibel). Der Tank mit dem Eis (durch Auslosung zwischen beiden) setzt es nah genug an den ersten Wirbelwind, um ihn einzufrieren, ohne zu nah heranzugehen. Das Eis wächst: Tanks und Nahkämpfer aufgepasst.', '北を向いて見ると：左はM2・H1（M1は流動）、右はR2・H2（R1は流動）。氷を持つタンク（抽選で二人のどちらか）は、1体目の竜巻を凍らせられる程度に近く、ただし近づきすぎずに置く。氷は広がる：タンクと近接は注意。'),
        why: T('Compte : exactement 3 joueurs. Sans gel de la 1re tornade, pas d’abri pour le Vent turbine.', 'Enumeration: exactly 3 players. Without freezing the first tornado there is no shelter from Propeller Wind.', 'Enumeration: genau 3 Spieler. Ohne Einfrieren des ersten Wirbelwinds gibt es keinen Schutz vor der Luftschraube.', 'カウント：ちょうど3人。1体目の竜巻を凍らせなければ、プロペラウィンドから身を守る場所がない。'),
        zones: (c) => [...c.fx('ENUMERATION', 96.7, 96.9).map((e) => c.circle(c.p(e.src), 5, 'stack', T('Compte (5 y, exactement 3)', 'Enumeration (5 y, exactly 3)', 'Enumeration (5 Yalm, genau 3)', 'カウント（5ヤルム、ちょうど3人）'))),
          c.circle(c.p('t2'), 6, 'water', T('Missile de glace (6 y)', 'Ice Missile (6 y)', 'Ice Missile (6 Yalm)', 'Ice Missile（6ヤルム）'))],
        badges: () => ({ m2: [['enum', 0]], r2: [['enum', 0]], t2: [['ice', 0]] }),
        cases: [
          [T('Comptes sur un DPS de chaque côté', 'Enumerations on one DPS of each side', 'Enumerations auf je einem DPS jeder Seite', 'それぞれの側のDPS1人ずつにカウント'), T('Personne ne change : gauche M2, H1, M1 ; droite R2, H2, R1.', 'Nobody swaps: left M2, H1, M1; right R2, H2, R1.', 'Niemand tauscht: links M2, H1, M1; rechts R2, H2, R1.', '誰も入れ替わらない：左はM2・H1・M1、右はR2・H2・R1。')],
          [T('Comptes sur M1 et M2', 'Enumerations on M1 and M2', 'Enumerations auf M1 und M2', 'M1とM2にカウント'), T('M1 (flex) emporte son Compte à droite, R1 (flex) passe à gauche.', 'M1 (flex) carries his Enumeration right, R1 (flex) moves left.', 'M1 (flexibel) nimmt seine Enumeration nach rechts mit, R1 (flexibel) wechselt nach links.', 'M1（流動）はカウントを持って右へ、R1（流動）は左へ移る。')],
          [T('Comptes sur R1 et R2', 'Enumerations on R1 and R2', 'Enumerations auf R1 und R2', 'R1とR2にカウント'), T('R1 (flex) emporte son Compte à gauche, M1 (flex) passe à droite.', 'R1 (flex) carries his Enumeration left, M1 (flex) moves right.', 'R1 (flexibel) nimmt seine Enumeration nach links mit, M1 (flexibel) wechselt nach rechts.', 'R1（流動）はカウントを持って左へ、M1（流動）は右へ移る。')],
          [T('Glace sur l’OT (ce run)', 'Ice on the OT (this run)', 'Eis auf dem OT (dieser Lauf)', 'OTに氷（このラン）'), T('L’OT la pose près de la 1re tornade.', 'The OT drops it close to the first tornado.', 'Der OT setzt es nah an den ersten Wirbelwind.', 'OTが1体目の竜巻の近くに置く。')],
          [T('Glace sur le MT', 'Ice on the MT', 'Eis auf dem MT', 'MTに氷'), T('Le MT la pose près de la 1re tornade.', 'The MT drops it close to the first tornado.', 'Der MT setzt es nah an den ersten Wirbelwind.', 'MTが1体目の竜巻の近くに置く。')],
        ],
        who: [
          [['m2', 'h1'], T('Compte de gauche.', 'Left Enumeration.', 'Linke Enumeration.', '左側のカウント。')],
          [['r2', 'h2'], T('Compte de droite.', 'Right Enumeration.', 'Rechte Enumeration.', '右側のカウント。')],
          [['m1', 'r1'], T('Flex : M1 à gauche, R1 à droite, sauf échange (voir les cas).', 'Flex: M1 left, R1 right, unless swapped (see the cases).', 'Flexibel: M1 links, R1 rechts, außer bei einem Tausch (siehe die Fälle).', '流動：M1は左、R1は右。入れ替えがない限り（ケースを参照）。')],
          ['tanks', T('Hors des Comptes ; celui qui a la Glace gèle la tornade.', 'Out of the Enumerations; the one with the Ice freezes the tornado.', 'Außerhalb der Enumerations; wer das Eis hat, friert den Wirbelwind ein.', 'カウントの外；氷を持つ者が竜巻を凍らせる。')],
        ],
      },
      {
        t: 101.6, from: 96.8, draw: true,
        title: T('2e passage de Nisi', 'Second Nisi pass', 'Zweite Nisi-Weitergabe', '2回目のナイサイの受け渡し'),
        what: T('Chaque DPS refait le passage avec le même partenaire qu’au 1er. Le distant physique ne passe qu’une fois la zone autour de lui et de l’OT dégagée (après les mines).', 'Every DPS passes with the same partner as the first time. The physical ranged only passes once the ground around him and the OT is clear (after the mines).', 'Jeder DPS gibt das Nisi wieder an denselben Partner wie beim ersten Mal weiter. Der physische Fernkämpfer gibt erst weiter, wenn der Boden um ihn und den OT frei ist (nach den Minen).', '各DPSは1回目と同じパートナーと受け渡しを行う。物理の遠距離は、自分とOTの周りの床が空いてから（地雷の後に）受け渡す。'),
        zones: (c) => passLinks(c, 99),
        cases: pass2Cases,
        who: pairWho,
      },
    ],
  },
  {
    key: 'verdict_water_lightning_2', phase: 2, slides: 'P2 12-14',
    title: T('Eau 2, Jugement, Lance-brasiers sur la 2e tornade', 'Water 2, Verdict, Flarethrower on the second tornado', 'Wasser 2, Urteil, Großflammenwerfer auf den zweiten Wirbelwind', '水2、判決、2体目の竜巻への大火炎放射'),
    intro: T('Deuxième Eau (pose de la 2e tornade) et Foudre transmise, Ouverture de procès (les Injonctions), puis le Lance-brasiers de Brute Justice qui détruit la 2e tornade.', 'Second Water (drops the second tornado) and lightning passed on, Verdict (the Judgments), then Brute Justice’s Flarethrower that removes the second tornado.', 'Zweites Wasser (setzt den zweiten Wirbelwind ab) und weitergegebener Blitz, Prozesseröffnung (die Anordnungen), danach der Großflammenwerfer von Brutalus, der den zweiten Wirbelwind entfernt.', '2回目の水（2体目の竜巻を置く）と雷の受け渡し、開廷（ジャッジメント）、その後ブルートジャスティスの大火炎放射が2体目の竜巻を消す。'),
    steps: [
      {
        t: 111.07, from: 104, draw: true,
        title: T('Eau 2 : pose sur B, Foudre au soigneur', 'Water 2: drop on B, lightning to a healer', 'Wasser 2: Ablage auf B, Blitz zum Heiler', '水2：Bに置く、雷をヒーラーへ'),
        what: T('L’Eau tombe sur le repère B (2e tornade). Le soigneur vulnérable à l’eau (celui de l’Eau 1 ou de son stack) prend la Foudre du MT.', 'Water drops on marker B (second tornado). The healer with water vulnerability (from Water 1 or its stack) takes the Lightning from the MT.', 'Das Wasser fällt auf Markierung B (zweiter Wirbelwind). Der Heiler mit Wasserverwundbarkeit (aus Wasser 1 oder dessen Stack) nimmt den Blitz vom MT.', '水がマーカーB（2体目の竜巻）に落ちる。水属性に弱点を持つヒーラー（水1、またはそのスタックにいた者）がMTから雷を受け取る。'),
        statusAt: 108,
        zones: (c) => waterBolt(c, 110.9, 111.2),
        cases: [
          [T('Porteur de l’Eau', 'Water holder', 'Träger des Wassers', '水の持ち主'), T('Pose-la sur le repère B.', 'Drop it on marker B.', 'Setze es auf Markierung B.', 'マーカーBに置く。')],
          [T('Soigneur vulnérable à l’eau (H1 ou H2)', 'Healer with water vulnerability (H1 or H2)', 'Heiler mit Wasserverwundbarkeit (H1 oder H2)', '水属性に弱点を持つヒーラー（H1またはH2）'), T('Reçoit la Foudre du MT, à deux.', 'Receives the Lightning from the MT, as a pair.', 'Empfängt den Blitz vom MT, zu zweit.', 'MTから雷を受け取る。2人で。')],
          [T('Sans vulnérabilité à l’eau', 'No water vulnerability', 'Ohne Wasserverwundbarkeit', '水属性の弱点なし'), T('Dans le stack d’eau sur B (3 à 6).', 'In the water stack on B (3 to 6).', 'Im Wasserstack auf B (3 bis 6).', 'Bの水のスタックの中（3～6人）。')],
          [T('Vulnérables, hors Foudre', 'Vulnerable, not in the lightning', 'Verwundbar, nicht im Blitz', '弱点を持ち、雷の対象ではない'), T('Hors des deux stacks.', 'Out of both stacks.', 'Außerhalb beider Stacks.', '両方のスタックの外。')],
        ],
        who: [['t1', T('Passe la Foudre au soigneur vulnérable à l’eau.', 'Pass the Lightning to the healer with water vulnerability.', 'Gib den Blitz an den Heiler mit Wasserverwundbarkeit weiter.', '水属性に弱点を持つヒーラーへ雷を渡す。')], [null, T('Eau selon ta vulnérabilité : voir les cas.', 'Water by your vulnerability: see the cases.', 'Wasser je nach deiner Verwundbarkeit: siehe die Fälle.', 'あなたの弱点により水：ケースを参照。')]],
      },
      {
        t: 113.6, draw: true,
        title: T('Jugement : les Injonctions', 'Verdict: the Judgments', 'Urteil: die Anordnungen', '判決：ジャッジメント'),
        what: T('Chaque lettre est donnée à un DPS et un support. Comparez la lettre de votre Injonction (J) au Nisi (N) : vous devrez porter ce Nisi à la Conclusion de procès.', 'Each letter goes to one DPS and one support. Compare your Judgment letter (J) with the Nisi (N): you must hold that Nisi at the Gavel.', 'Jeder Buchstabe geht an einen DPS und einen Unterstützer. Vergleiche den Buchstaben deiner Anordnung (J) mit dem Nisi (N): Du musst dieses Nisi beim Prozessende tragen.', '各文字はDPS1人とサポート1人に渡される。自分のジャッジメントの文字（J）と、ナイサイ（N）を比べる。その文字のナイサイを結審の時に持つこと。'),
        cases: LETTERS.map((l) => [T(`Injonction ${l} (1 DPS + 1 support)`, `Judgment ${l} (1 DPS + 1 support)`, `Anordnung ${l} (1 DPS + 1 Unterstützer)`, `ジャッジメント${l}（DPS 1人＋サポート1人）`), T(`Les deux devront porter le Nisi ${l} à la Conclusion de procès : le DPS le règle au 3e passage, le support au 4e.`, `Both must hold Nisi ${l} at the Gavel: the DPS settles it on the third pass, the support on the fourth.`, `Beide müssen beim Prozessende das Nisi ${l} tragen: Der DPS erledigt es bei der dritten Weitergabe, der Unterstützer bei der vierten.`, `二人とも結審の時にナイサイ${l}を持つこと：DPSは3回目の受け渡しで、サポートは4回目で処理する。`)]),
        who: [[null, T('Repère qui porte le Nisi de ta lettre.', 'Find who holds the Nisi of your letter.', 'Finde heraus, wer das Nisi deines Buchstabens trägt.', '自分の文字のナイサイを持つ者を見つける。')]],
      },
      {
        t: 120, from: 113.6, movers: ['t1'],
        title: T('Lance-brasiers sur la 2e tornade', 'Flarethrower on the second tornado', 'Großflammenwerfer auf den zweiten Wirbelwind', '2体目の竜巻への大火炎放射'),
        what: T('Le MT entre dans la hitbox de Brute Justice pour appâter le Lance-brasiers (il vise le plus proche) sur la tornade d’eau et la détruire. H1/H2 peuvent déjà s’aligner pour le 3e passage.', 'The MT steps into Brute Justice’s hitbox to bait the Flarethrower (it fires on the closest) onto the water tornado to remove it. H1/H2 can already line up for the 3rd pass.', 'Der MT tritt in die Hitbox von Brutalus, um den Großflammenwerfer (er feuert auf den Nächsten) auf den Wasser-Wirbelwind zu locken und ihn zu entfernen. H1/H2 können sich schon für die dritte Weitergabe aufstellen.', 'MTがブルートジャスティスの当たり判定に入り、大火炎放射（最寄りを狙う）を水の竜巻へ誘導して消す。H1・H2は3回目の受け渡しに向けて既に並べる。'),
        why: T('Si le Lance-brasiers rate la 2e tornade, elle reste et provoque un wipe plus tard.', 'If the Flarethrower misses the second tornado, it stays and wipes later.', 'Verfehlt der Großflammenwerfer den zweiten Wirbelwind, bleibt er und führt später zum Wipe.', '大火炎放射が2体目の竜巻を外すと、竜巻は残り、後で全滅を招く。'),
        zones: (c) => {
          const target = c.fx('FLARETHROWER_HIT')[0].targets[0];
          return [c.cone(c.n(BJ).at, c.p(target), 90, 40, 'danger', T('Lance-brasiers (cône 90°)', 'Flarethrower (90° cone)', 'Großflammenwerfer (90°-Kegel)', '大火炎放射（90°の扇形）')),
            c.circle(c.n(SHIELD, 121.5).at, 1.2, 'safe', T('Bouclier plasma', 'Plasma Shield', 'Plasmaschild', 'プラズマシールド'))];
        },
        who: [
          ['t1', T('Entre dans la hitbox de Brute Justice, côté tornade.', 'Step into Brute Justice’s hitbox, on the tornado side.', 'Tritt in die Hitbox von Brutalus, auf der Wirbelwind-Seite.', 'ブルートジャスティスの当たり判定に、竜巻の側から入る。')],
          ['melee', T('Laisse passer les soigneurs, loin du MT.', 'Give the healers room, away from the MT.', 'Mach den Heilern Platz, weit weg vom MT.', 'ヒーラーに道を空ける。MTからは離れる。')],
          [null, T('Hors du cône.', 'Out of the cone.', 'Außerhalb des Kegels.', '扇形の外。')],
        ],
      },
    ],
  },
  {
    key: 'third_pass_water_lightning_3_gavel', phase: 2, slides: 'P2 15-18',
    title: T('3e et 4e passages, Conclusion de procès', 'Third and fourth passes, Gavel', 'Dritte und vierte Weitergabe, Prozessende', '3回目と4回目の受け渡し、結審'),
    intro: T('3e passage de Nisi selon les Injonctions, puis l’alignement BPOG derrière la glace pour le dernier passage et la Conclusion de procès.', '3rd Nisi pass following the Judgments, then the BPOG line-up behind the ice for the last pass and the Gavel.', 'Dritte Nisi-Weitergabe gemäß den Anordnungen, danach die BPOG-Aufstellung hinter dem Eis für die letzte Weitergabe und das Prozessende.', 'ジャッジメントに従った3回目のナイサイの受け渡し。その後、最後の受け渡しと結審のため、氷の後ろでBPOGの並びを作る。'),
    steps: [
      {
        t: 126.6, from: 120, draw: true,
        title: T('3e passage de Nisi', 'Third Nisi pass', 'Dritte Nisi-Weitergabe', '3回目のナイサイの受け渡し'),
        what: T('Chaque DPS prend le Nisi du support, ou le lui donne, selon la lettre reçue à l’Ouverture de procès, puis revient. Ensuite, le soigneur qui a la Foudre la passe à l’OT (3e Eau/Foudre).', 'Each DPS takes the Nisi from a support or passes it, according to the Judgment received at Verdict, then walks back. Afterwards the healer with Lightning passes it to the OT (3rd Water/Lightning).', 'Jeder DPS nimmt das Nisi vom Unterstützer oder gibt es ihm, je nach der Anordnung aus der Prozesseröffnung, und geht dann zurück. Danach gibt der Heiler mit dem Blitz es an den OT weiter (dritte Wasser-/Blitz-Runde).', '各DPSは開廷で受けた文字に応じて、サポートからナイサイを受け取る、またはサポートへ渡し、そのまま戻る。その後、雷を持つヒーラーがOTへ渡す（3回目の水・雷）。'),
        cases: LETTERS.map((l) => [T(`DPS avec l’Injonction ${l}`, `DPS with Judgment ${l}`, `DPS mit Anordnung ${l}`, `ジャッジメント${l}を持つDPS`), T(`Si le support qui porte le N${l} le tient encore, va le prendre ; si c’est toi qui le portes, va le donner au support qui doit l’avoir ensuite (J${l}).`, `If a support holds N${l}, go and take it; if you already hold it, take it to the support who needs it later (J${l}).`, `Trägt ein Unterstützer noch das N${l}, geh und hol es; trägst du es selbst, bring es zu dem Unterstützer, der es danach braucht (J${l}).`, `サポートがN${l}をまだ持っていれば取りに行く。自分が持っていれば、後で必要なサポートへ渡す（J${l}）。`)]),
        who: [
          ['dps', T('Va au support qu’il te faut, reviens aussitôt.', 'Go to the support you need, come back at once.', 'Geh zu dem Unterstützer, den du brauchst, und komm sofort zurück.', '必要なサポートのもとへ行き、すぐ戻る。')],
          ['sup', T('Attends sur ton point d’alignement.', 'Wait on your line-up spot.', 'Warte auf deiner Aufstellungsposition.', '自分の並びの位置で待つ。')],
        ],
      },
      {
        t: 153, from: 126.6, draw: true,
        title: T('4e passage (BPOG) + Conclusion de procès', 'Fourth pass (BPOG) + Gavel', 'Vierte Weitergabe (BPOG) + Prozessende', '4回目の受け渡し（BPOG）＋結審'),
        what: T('Alignement derrière la Geôle de glace (le Vent turbine passe juste avant la Conclusion), d’ouest en est : Bleu (α), Violet (γ), Orange (β), Vert (δ). Ceux qui tiennent le Nisi arrivent en premier ; les receveurs viennent au contact. À la Conclusion, chacun porte le Nisi de la lettre de son Injonction.', 'Line up behind the Gelid Gaol (Propeller Wind lands just before the Gavel), west to east: Blue (α), Purple (γ), Orange (β), Green (δ). Holders arrive first; receivers step into contact. At the Gavel everyone holds the Nisi of their Judgment letter.', 'Aufstellung hinter dem Froren Fängnis (die Luftschraube kommt kurz vor dem Prozessende), von West nach Ost: Blau (α), Violett (γ), Orange (β), Grün (δ). Die Träger kommen zuerst; die Empfänger treten in Berührung. Beim Prozessende trägt jeder das Nisi des Buchstabens seiner Anordnung.', 'アイスジェイルの後ろに並ぶ（プロペラウィンドは結審の直前に来る）。西から東へ：青（α）、紫（γ）、橙（β）、緑（δ）。持ち主が先に来て、受け手は接触しにいく。結審の時、全員が自分のジャッジメントの文字のナイサイを持つ。'),
        why: T('Seul le contact avec la bonne lettre est permis.', 'Only the right letter may be touched.', 'Nur die Berührung des richtigen Buchstabens ist erlaubt.', '正しい文字の接触だけが許される。'),
        zones: (c) => [c.circle(c.n(GAOL).at, 2.88, 'water', T('Geôle de glace (abri)', 'Gelid Gaol (shelter)', 'Froren Fängnis (Schutz)', 'アイスジェイル（シェルター）'))],
        cases: SLOTS.map(([i, colour, rank]) => [T(`${colour.fr} (${LETTERS[i]})`, `${colour.en} (${LETTERS[i]})`, `${colour.de} (${LETTERS[i]})`, `${colour.ja}（${LETTERS[i]}）`), T(`${rank.fr} case depuis l’ouest : le porteur du N${LETTERS[i]} d’abord, puis le J${LETTERS[i]} qui doit le recevoir.`, `${rank.en} slot from the west: the holder of N${LETTERS[i]} first, then the J${LETTERS[i]} who must receive it.`, `${rank.de} Feld von Westen: zuerst der Träger des N${LETTERS[i]}, dann das J${LETTERS[i]}, das es empfangen muss.`, `西から${rank.ja}の位置：まずN${LETTERS[i]}の持ち主、その後にそれを受け取るJ${LETTERS[i]}。`)]),
        who: [[null, T('Rejoins la case de ta lettre, sans toucher un Nisi différent.', 'Walk to the slot of your letter without touching a different Nisi.', 'Geh zum Feld deines Buchstabens, ohne ein anderes Nisi zu berühren.', '自分の文字の位置へ行き、別のナイサイには触れない。')]],
      },
    ],
  },
];
