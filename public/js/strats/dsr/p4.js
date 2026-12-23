// LPDU Eyes. Chain colour, the two impact locations and the first pair to
// revisit the corners all come from the reference pull, not fixed role picks.
import { ROLES, T } from '../lib.js';

const west = [90, 100], east = [110, 100], middle = [100, 100];
const off = ['35C9']; // Alphinaud is only needed for the opening stack.
const afterOrbs = [...off, '333F', '313E'];
const pairs = [['t1', 'h1'], ['t2', 'h2'], ['m1', 'r1'], ['m2', 'r2']];
const lanes = T('G1 au nord, G2 au sud', 'G1 north, G2 south', 'G1 Norden, G2 Süden', 'G1北、G2南');
const yellow = T('Orbe jaune à deux (6 y)', 'Yellow orb in pairs (6y)', 'Gelbe Kugel zu zweit (6 Yalm)', '黄玉は2人で受ける（半径6）');
const blue = T('Orbe bleu en solo (6 y)', 'Blue orb solo (6y)', 'Blaue Kugel allein (6 Yalm)', '青玉は1人で受ける（半径6）');
const redChain = T('Lien rouge · œil est', 'Red tether · east eye', 'Rote Verbindung · östliches Auge', '赤線・東の眼');
const blueChain = T('Lien bleu · œil ouest', 'Blue tether · west eye', 'Blaue Verbindung · westliches Auge', '青線・西の眼');
const giveRed = T('Donne le rouge à ton partenaire', 'Pass red to your partner', 'Rot an den Partner abgeben', '相方に赤線を渡す');
const switchHere = T('Échange sur Estinien', 'Trade on Estinien', 'Tausch bei Estinien', 'エスティニアンの位置で交換');

function soulsAt(c) {
  const marks = c.fight.reference.headmarkers.filter((m) => m.phase === c.phase && m.t < 3);
  const player = marks.find((m) => ROLES.includes(m.tgt));
  const npc = marks.find((m) => !ROLES.includes(m.tgt));
  return [
    c.circle(c.p(player.tgt), 5, 'stack', T('Amitié éternelle sur le joueur marqué', 'Soul of Friendship on the marked player', 'Essenz der Freundschaft auf dem markierten Spieler', '盟友の想い・マーカー対象中心')),
    c.circle(c.n(npc.tgt).at, 5, 'safe', T('Dévotion éternelle sur Alphinaud', 'Soul of Devotion on Alphinaud', 'Essenz der Tugend auf Alphinaud', '巫女の想い・アルフィノ中心')),
  ];
}
const onTanks = (c) => c.fx('AUTO_ATTACK_EYE', 10.2, 10.5).map((e) =>
  c.link(e.from.slice(0, 2), c.p(e.targets[0]), 'danger', T('Auto sur le tank', 'Tank auto', 'Autoangriff auf Tank', 'タンクへのAA')));
const divider = (c) => c.link([79, 100], [121, 100], 'split', lanes);
const chainLinks = (c) => [
  ...c.has('clawbound').map((r) => c.link(c.p(r), east, 'danger', redChain)),
  ...c.has('fangbound').map((r) => c.link(c.p(r), west, 'water', blueChain)),
];
// Orbs can disappear between two position samples. Use the actual blast origin.
const orbs = (c, isYellow, full) => c.fx(isYellow ? 'FLARE_NOVA' : 'FLARE_STAR', 19, 35).map((e) =>
  c.circle(e.from.slice(0, 2), full ? 6 : 1, isYellow ? 'bait' : 'water', isYellow ? yellow : blue));

const souls = {
  phase: 4, key: 'souls',
  title: T('Les deux âmes et Râle d’agonie', 'Both souls and Resentment', 'Beide Essenzen und Bitterer Groll', '2つの想いと苦悶の咆哮'),
  intro: T('Les huit joueurs prennent les deux bonus au sud avant de se répartir sur les yeux. L’œil bleu est à l’ouest et le rouge à l’est.',
    'All eight players take both buffs south before splitting between the eyes. The blue eye is west and the red eye east.',
    'Alle acht holen im Süden beide Buffs und verteilen sich dann auf die Augen. Das blaue Auge ist im Westen, das rote im Osten.',
    'まず南で8人全員が2つのバフを受けてから左右に分かれる。西が青い眼、東が赤い眼。'),
  steps: [
    {
      t: 2.95, draw: true, from: 0.1,
      title: T('Les huit sur Alphinaud', 'All eight on Alphinaud', 'Alle acht zu Alphinaud', '8人全員でアルフィノに集合'),
      what: T('Superpose les deux cercles au sud. Attends que les deux bonus apparaissent avant de quitter le groupe.',
        'Overlap both circles south. Wait for both buffs before leaving the stack.',
        'Legt beide Kreise im Süden übereinander. Warte vor dem Aufteilen auf beide Buffs.',
        '南で2つの円を重ね、両方のバフが付くまで離れない。'),
      why: T('Les deux bonus permettent de blesser les yeux.', 'You need both buffs to damage the eyes.', 'Du brauchst beide Buffs, um den Augen Schaden zuzufügen.', '眼にダメージを与えるには両方のバフが必要。'),
      who: [[null, T('Reste à moins de 5 yalms des deux centres.', 'Stay within 5y of both centres.', 'Bleib in beiden 5-Yalm-Kreisen.', '両方の中心から5以内に立つ。')]],
      cases: [
        [T('Marqué', 'Marked', 'Markiert', 'マーカーあり'), T('Amène le cercle d’Haurchefant sur Alphinaud.', 'Bring Haurchefant’s circle to Alphinaud.', 'Bring Haurchefants Kreis zu Alphinaud.', 'オルシュファンの円をアルフィノに重ねる。')],
        [T('Sans marque', 'Unmarked', 'Ohne Markierung', 'マーカーなし'), T('Rejoins le porteur sur Alphinaud.', 'Join the marked player on Alphinaud.', 'Stell dich mit dem markierten Spieler zu Alphinaud.', 'アルフィノの上で対象者と重なる。')],
      ],
      zones: soulsAt,
    },
    {
      t: 10.35, hide: off,
      title: T('Un tank par œil', 'One tank per eye', 'Ein Tank pro Auge', '各眼にタンク1人'),
      what: T('Les deux yeux attaquent chacun leur tank. Râle d’agonie touche tout le groupe puis inflige un saignement de six secondes.',
        'Each eye attacks its own tank. Resentment hits the party and applies a six-second bleed.',
        'Jedes Auge greift seinen Tank an. Bitterer Groll trifft die Gruppe und verursacht sechs Sekunden Blutung.',
        '左右の眼がそれぞれタンクにAA。苦悶の咆哮は全体攻撃の後に6秒の継続ダメージ。'),
      who: [
        ['t1', T('Prends l’œil ouest. Traverse vers l’est pendant le prochain cast.', 'Pick up the west eye. Cross east during the next cast.', 'Nimm das Westauge. Wechsle beim nächsten Zauber nach Osten.', '西の眼を取り、次の詠唱中に東へ移動。')],
        ['t2', T('Prends l’œil est et reste de ce côté.', 'Pick up the east eye and stay there.', 'Nimm das Ostauge und bleib dort.', '東の眼を取り、東で待機。')],
        ['healers', T('Soigne le saignement depuis l’est. H1 au nord et H2 au sud.', 'Heal the bleed from east. H1 north and H2 south.', 'Heile die Blutung von Osten aus. H1 im Norden und H2 im Süden.', '東で継続ダメージを回復。H1は北、H2は南。')],
        ['dps', T('Place-toi à l’ouest, G1 au nord et G2 au sud.', 'Set up west, G1 north and G2 south.', 'Geh nach Westen, G1 nach Norden und G2 nach Süden.', '西へ移動。G1は北、G2は南。')],
      ],
      zones: onTanks,
    },
  ],
};

const orbsGuide = {
  phase: 4, key: 'orbs',
  title: T('Lacération de Nidhogg · liens et orbes', 'Hatebound · chains and orbs', 'Nidhoggs Hass · Verbindungen und Kugeln', '邪竜爪牙・線と玉'),
  intro: T('Les deux couleurs d’orbe se prennent avec un lien rouge. Les tanks et mêlées prennent les jaunes, puis passent le rouge aux soigneurs et distants pour les bleus.',
    'Both orb colours require a red tether. Tanks and melee take yellow, then pass red to healers and ranged for blue.',
    'Beide Kugelfarben erfordern eine rote Verbindung. Tanks und Nahkämpfer nehmen Gelb und geben dann Rot für Blau an Heiler und Fernkämpfer weiter.',
    '黄玉も青玉も赤線で取る。タンク・近接が黄玉を受けた後、ヒーラー・遠隔に赤線を渡して青玉を任せる。'),
  steps: [
    {
      t: 18.55, from: 15.6, hide: off,
      title: T('Choisis ton côté avant les liens', 'Get to your side before tethers', 'Vor den Verbindungen auf Position', '線が付く前に左右へ'),
      what: T('Pendant Lacération de Nidhogg, les tanks et soigneurs se placent à l’est, les DPS à l’ouest. Garde G1 au nord et G2 au sud pour chaque échange.',
        'During Hatebound, tanks and healers go east, DPS west. Keep G1 north and G2 south for every handoff.',
        'Während Nidhoggs Hass gehen Tanks und Heiler nach Osten und DPS nach Westen. G1 bleibt bei jeder Übergabe nördlich, G2 südlich.',
        '邪竜爪牙の詠唱中にタンク・ヒーラーは東、DPSは西へ。受け渡しはG1が北、G2が南。'),
      who: [
        [['t1', 'h1'], T('Nord-est, MT à côté de H1.', 'Northeast, MT beside H1.', 'Nordosten, MT neben H1.', '北東にMTとH1。')],
        [['t2', 'h2'], T('Sud-est, OT à côté de H2.', 'Southeast, OT beside H2.', 'Südosten, OT neben H2.', '南東にSTとH2。')],
        [['m1', 'r1'], T('Nord-ouest, M1 avec R1.', 'Northwest, M1 with R1.', 'Nordwesten, M1 mit R1.', '北西にM1とR1。')],
        [['m2', 'r2'], T('Sud-ouest, M2 avec R2.', 'Southwest, M2 with R2.', 'Südwesten, M2 mit R2.', '南西にM2とR2。')],
      ],
      zones: (c) => [divider(c), c.link([100, 79], [100, 121], 'split', T('DPS à l’ouest · supports à l’est', 'DPS west · supports east', 'DPS Westen · Support Osten', 'DPS西・タンクとヒーラー東'))],
    },
    {
      t: 19.5, draw: true, hide: off,
      title: T('Vérifie ta couleur', 'Check your colour', 'Farbe prüfen', '線の色を確認'),
      what: T('Le lien rouge vient de l’œil est, le bleu de l’œil ouest. Seuls les joueurs de la mauvaise couleur vont échanger au centre.',
        'Red comes from the east eye and blue from the west eye. Only players with the wrong colour go to trade at centre.',
        'Rot kommt vom Ostauge, Blau vom Westauge. Nur Spieler mit der falschen Farbe gehen zum Tausch in die Mitte.',
        '東の眼から赤線、西の眼から青線が付く。担当と色が違う人だけ中央で交換する。'),
      cases: [
        [redChain, T('En raid, les dégâts que tu reçois blessent l’œil est.', 'In the raid, damage you take hurts the east eye.', 'Im Raid schädigen erlittene Treffer das Ostauge.', '実戦では受けたダメージが東の眼に入る。')],
        [blueChain, T('En raid, les dégâts que tu reçois soignent l’œil ouest.', 'In the raid, damage you take heals the west eye.', 'Im Raid heilen erlittene Treffer das Westauge.', '実戦では受けたダメージで西の眼が回復する。')],
      ],
      who: [
        [['tanks', 'melee'], T('Il te faut le rouge. Va au centre si tu es bleu.', 'You need red. Go centre if blue.', 'Du brauchst Rot. Geh mit Blau in die Mitte.', '赤線が必要。青なら中央へ。')],
        [['healers', 'ranged'], T('Il te faut le bleu. Va au centre si tu es rouge.', 'You need blue. Go centre if red.', 'Du brauchst Blau. Geh mit Rot in die Mitte.', '青線が必要。赤なら中央へ。')],
      ],
      zones: chainLinks,
    },
    {
      t: 20.2, draw: true, hide: off,
      title: T('Correction des couleurs au centre', 'Fix colours at centre', 'Farben in der Mitte tauschen', '中央で線を交換'),
      what: T('Un rouge et un bleu échangent au contact sur Estinien. Quitte le centre dès que ton lien change.',
        'Red and blue swap on contact at Estinien. Leave the centre as soon as your tether changes.',
        'Rot und Blau tauschen bei Kontakt auf Estinien. Geh direkt nach dem Tausch wieder aus der Mitte.',
        'エスティニアンの位置で赤と青が接触して交換。線が変わったらすぐ中央を離れる。'),
      why: T('Après un échange, le lien reste verrouillé deux secondes en entraînement et trois secondes en raid.', 'After a swap, the tether locks for two seconds in practice and three in the raid.', 'Nach dem Tausch ist die Verbindung im Training zwei Sekunden und im Raid drei Sekunden gesperrt.', '交換後、練習では2秒間、実戦では3秒間は再交換できない。'),
      who: [
        [['tanks', 'melee'], T('Une fois rouge, attends devant l’orbe jaune de ton côté.', 'Once red, wait by the yellow orb on your side.', 'Warte mit Rot vor der gelben Kugel auf deiner Seite.', '赤線になったら担当の黄玉の手前へ。')],
        [['healers', 'ranged'], T('Une fois bleu, attends devant ton orbe bleu.', 'Once blue, wait short of your blue orb.', 'Warte mit Blau vor deiner blauen Kugel.', '青線になったら担当の青玉の手前へ。')],
      ],
      cases: [
        [T('Bonne couleur', 'Correct colour', 'Richtige Farbe', '正しい色'), T('Va directement attendre devant ton orbe. Évite de frôler les autres.', 'Wait by your orb right away. Avoid brushing past others.', 'Warte direkt vor deiner Kugel. Meide Kontakt mit anderen.', '直接担当の玉の手前へ。ほかの人に触れない。')],
        [T('Mauvaise couleur', 'Wrong colour', 'Falsche Farbe', '違う色'), T('Cherche au centre un partenaire de couleur opposée à moins de 1,5 yalm.', 'Meet someone of the opposite colour within 1.5y at centre.', 'Such in der Mitte die Gegenfarbe in 1,5 Yalm Abstand oder näher.', '中央で反対色の人に1.5以内まで近づく。')],
      ],
      zones: (c) => [c.circle(middle, 1.5, 'safe', switchHere), ...orbs(c, true, false), ...orbs(c, false, false)],
    },
    {
      t: 26.5, hide: off,
      title: T('Jaunes par deux', 'Take yellow in pairs', 'Gelb zu zweit nehmen', '黄玉は2人ずつ'),
      what: T('Attends que les orbes jaunes grossissent. Les deux joueurs rouges de chaque côté entrent ensemble dans leur explosion. Les bleus attendent devant leurs orbes.',
        'Let the yellow orbs grow. Both red players on each side share their blast. Blue players wait short of their orbs.',
        'Wartet, bis die gelben Kugeln wachsen. Beide Roten jeder Seite teilen die Explosion. Blaue warten vor ihren Kugeln.',
        '黄玉が大きくなるまで待ち、各側の赤線2人で爆発を受ける。青線は自分の玉の手前で待機。'),
      why: T('Toucher trop tôt, subir deux explosions ou en prendre une avec un lien bleu est fatal.',
        'Touching too early, taking a second blast or getting hit with a blue tether is lethal.',
        'Zu frühes Berühren, ein zweiter Treffer oder ein Treffer mit blauer Verbindung ist tödlich.',
        '早取り、2発被弾、青線での被弾は致命傷。'),
      who: [
        ['tanks', T('Orbe est, MT au nord et OT au sud.', 'East orb, MT north and OT south.', 'Ostkugel, MT nördlich und OT südlich.', '東の黄玉。MTが北、STが南。')],
        ['melee', T('Orbe ouest, M1 au nord et M2 au sud.', 'West orb, M1 north and M2 south.', 'Westkugel, M1 nördlich und M2 südlich.', '西の黄玉。M1が北、M2が南。')],
        [['healers', 'ranged'], T('Reste à plus de 3 yalms de ton orbe bleu, hors du rayon du jaune.', 'Stay over 3y from your blue orb and clear of yellow’s blast.', 'Halte über 3 Yalm Abstand zur blauen Kugel und meide die gelbe Explosion.', '青玉から3以上離れ、黄玉の爆発範囲の外で待つ。')],
      ],
      zones: (c) => [...orbs(c, true, true), ...orbs(c, false, false)],
    },
    {
      t: 27.42, hide: off,
      title: T('Passe le rouge après le jaune', 'Pass red after yellow', 'Nach Gelb Rot weitergeben', '黄玉の後に赤線を渡す'),
      what: T('Après l’explosion, chaque porteur rouge touche son partenaire devant l’orbe bleu. Vérifie la nouvelle couleur avant de repartir.',
        'After the blast, each red holder touches their partner in front of the blue orb. Check the new colour before moving away.',
        'Nach der Explosion berührt jeder Rote den Partner vor der blauen Kugel. Prüfe vor dem Weggehen die neue Farbe.',
        '黄玉の爆発後、赤線の人が青玉の手前で相方に触れる。線の色が変わってから離れる。'),
      who: [
        ['tanks', T('MT donne à H1, OT à H2. Une fois bleu, file à l’œil ouest.', 'MT hands off to H1, OT to H2. Once blue, head to the west eye.', 'MT gibt an H1, OT an H2. Mit Blau zum Westauge.', 'MTからH1、STからH2へ。青になったら西の眼へ。')],
        ['melee', T('M1 donne à R1, M2 à R2. Une fois bleu, rentre sur l’œil ouest.', 'M1 hands off to R1, M2 to R2. Once blue, move onto the west eye.', 'M1 gibt an R1, M2 an R2. Mit Blau aufs Westauge.', 'M1からR1、M2からR2へ。青になったら西の眼へ。')],
        [['healers', 'ranged'], T('Attends sur place. N’avance sur ton orbe qu’une fois le rouge reçu.', 'Wait in place. Only step towards your orb once you have red.', 'Warte auf deinem Platz. Geh erst mit Rot zur Kugel.', 'その場で待ち、赤線を受け取ってから玉に近づく。')],
      ],
      zones: (c) => [...orbs(c, false, false), ...pairs.map(([give, take]) => c.link(c.p(give), c.p(take), 'tether', giveRed))],
    },
    {
      t: 32.5, hide: off,
      title: T('Bleus en solo, avec le lien rouge', 'Blue orbs solo, with red tethers', 'Blaue Kugeln allein mit Rot', '赤線で青玉を1人ずつ取る'),
      what: T('Quand les orbes bleus ont grossi, un seul joueur rouge prend chaque explosion. Rejoins ensuite l’œil bleu à l’ouest.',
        'Once the blue orbs have grown, each blast goes to one red holder. Then regroup at the blue eye west.',
        'Wenn die blauen Kugeln groß sind, nimmt je ein Roter die Explosion. Sammelt euch dann am blauen Auge im Westen.',
        '青玉が大きくなったら、赤線の人が1人1個ずつ受ける。その後は西の青い眼に集合。'),
      who: [
        ['healers', T('H1 au nord-est, H2 au sud-est.', 'H1 northeast, H2 southeast.', 'H1 Nordosten, H2 Südosten.', 'H1は北東、H2は南東。')],
        ['ranged', T('R1 au nord-ouest, R2 au sud-ouest.', 'R1 northwest, R2 southwest.', 'R1 Nordwesten, R2 Südwesten.', 'R1は北西、R2は南西。')],
        [['tanks', 'melee'], T('Serre-toi sur l’œil ouest, à mi-chemin entre les deux explosions.', 'Stack tightly on the west eye, halfway between the two blasts.', 'Steh dicht auf dem Westauge, genau zwischen den Explosionen.', '西の眼の中心に重なり、南北の爆発を避ける。')],
      ],
      zones: (c) => orbs(c, false, true),
    },
  ],
};

const diveName = T('Piqué mirage (4 y)', 'Mirage Dive (4y)', 'Illusionssprung (4 Yalm)', 'ミラージュダイブ（半径4）');
const takeRed = T('Viens prendre le rouge après l’impact', 'Take red after the hit', 'Nach dem Treffer Rot übernehmen', '着弾後に赤線を取りに行く');
const waitBlue = T('Attends au centre de l’œil ouest, hors des quatre zones.', 'Wait on the west eye, clear of all four circles.', 'Warte auf dem Westauge außerhalb der vier Kreise.', '西の眼の中央で4つの円範囲を避ける。');
const redCases = [
  [T('Rouge touché', 'Hit red holder', 'Rot, getroffen', '赤線で被弾'), T('Attends le relais dans ton coin, puis rentre au centre de l’œil dès que tu es bleu.', 'Hold your corner for the handoff. Return to the middle of the eye once blue.', 'Warte in deiner Ecke auf die Übergabe. Geh mit Blau in die Augenmitte zurück.', '担当位置で交代を待ち、青になったら眼の中心へ戻る。')],
  [T('Rouge épargné', 'Unhit red holder', 'Rot, nicht getroffen', '赤線で被弾なし'), T('Reste dans ton coin. Tu peux être ciblé au prochain piqué.', 'Hold your corner. The next dive can target you.', 'Bleib in deiner Ecke. Der nächste Sprung kann dich treffen.', 'そのまま待機。次に狙われる可能性がある。')],
];
const redOrBlue = T('Si tu es rouge, suis la consigne de ton impact. Si tu es bleu, reste au centre de l’œil.',
  'If red, follow the instructions for your hit. If blue, stay in the middle of the eye.',
  'Mit Rot folge der Anweisung für deinen Treffer. Mit Blau bleib in der Augenmitte.',
  '赤線なら被弾の有無で判断し、青線なら眼の中央で待つ。');
const times = [45.52, 50.63, 55.77, 60.9];
// North-to-south priority depends on the impacts, even for two players
// of one light party. The third handoff reuses the *first* hit order.
const hits = (c, i) => c.fx('MIRAGE_DIVE_AOE', times[i] - 0.2, times[i] + 0.2)
  .sort((a, b) => a.from[1] - b.from[1]);
const diveZones = (i) => (c) => {
  const events = hits(c, i);
  const takers = [['t1', 't2'], ['m1', 'm2'], hits(c, 0).map((e) => e.targets[0])][i];
  const zones = events.map((e) => c.circle(e.from.slice(0, 2), 4, 'danger', diveName));
  if (takers) events.forEach((e, j) => zones.push(c.link(c.p(takers[j]), e.from.slice(0, 2), 'move', takeRed)));
  return zones;
};
const swap = (i, title, what, who) => ({
  t: times[i], from: null, hide: afterOrbs, draw: true, title, what, who,
  cases: redCases, zones: diveZones(i),
});

const dives = {
  phase: 4, key: 'dives',
  title: T('Piqué mirage · Tenstrike Eyes', 'Mirage Dive · Tenstrike Eyes', 'Illusionssprung · Tenstrike Eyes', 'ミラージュダイブ・Tenstrike Eyes'),
  intro: T('Quatre vagues visent chacune deux des quatre liens rouges. Les tanks prennent le premier relais, les mêlées le deuxième, les deux premières victimes le troisième. Classe toujours les deux impacts du nord au sud.',
    'Each of four waves targets two of the four red tethers. Tanks take over first, melee second and the first two players hit third. Always rank the two hits north to south.',
    'Jede der vier Wellen zielt auf zwei der vier Roten. Zuerst übernehmen die Tanks, dann die Nahkämpfer und zuletzt die beiden zuerst Getroffenen. Ordne beide Treffer immer von Norden nach Süden.',
    '4回とも赤線4人のうち2人が対象。交代順はタンク、近接、1回目の被弾者。毎回2か所の着弾を北から南に並べる。'),
  steps: [
    {
      t: 41.75, from: 32.65, hide: afterOrbs,
      title: T('Quatre coins autour de l’œil bleu', 'Four corners around the blue eye', 'Vier Ecken um das blaue Auge', '青い眼の周囲4か所へ'),
      what: T('Du nord au sud, les rouges se placent dans l’ordre R1, H1, H2, R2. Les quatre bleus se serrent au centre de l’œil, à l’ouest de l’arène.',
        'From north to south, red holders stand in the order R1, H1, H2, R2. All four blues stack on the eye at the west of the arena.',
        'Von Norden nach Süden stehen die Roten in der Reihenfolge R1, H1, H2, R2. Alle vier Blauen sammeln sich auf dem Auge im Westen.',
        '赤線は北からR1、H1、H2、R2。青線4人はフィールド西側にある眼の中央に重なる。'),
      why: T('Un piqué donne environ 13 secondes de vulnérabilité perforante. Deux piqués pendant cette fenêtre tuent.',
        'One dive inflicts about 13 seconds of piercing vulnerability. A second dive during that window kills.',
        'Ein Sprung senkt die Stichresistenz etwa 13 Sekunden lang. Ein zweiter in dieser Zeit ist tödlich.',
        '被弾すると約13秒間、突耐性が低下する。効果中に再び被弾すると死亡する。'),
      who: [
        ['r1', T('Coin le plus au nord.', 'Northernmost corner.', 'Nördlichste Ecke.', '一番北。')],
        ['h1', T('Au nord-est de l’œil, plus au sud que R1.', 'Northeast of the eye, south of R1.', 'Nordöstlich vom Auge, südlicher als R1.', '眼の北東、R1より南。')],
        ['h2', T('Au sud-est de l’œil, plus au nord que R2.', 'Southeast of the eye, north of R2.', 'Südöstlich vom Auge, nördlicher als R2.', '眼の南東、R2より北。')],
        ['r2', T('Coin le plus au sud.', 'Southernmost corner.', 'Südlichste Ecke.', '一番南。')],
        [['tanks', 'melee'], waitBlue],
      ],
      zones: (c) => ['r1', 'h1', 'h2', 'r2'].map((r) => c.circle(c.p(r), 4, 'next', diveName)),
    },
    swap(0, T('Piqué 1 · les tanks prennent le relais', 'Dive 1 · tanks take over', 'Sprung 1 · Tanks übernehmen', '1回目・タンクが交代'),
      T('Après les deux impacts, les tanks prennent les deux liens et restent dans les coins libérés. Les deux joueurs touchés mémorisent leur ordre pour le troisième échange.',
        'After both hits, tanks take the two tethers and stay in the vacated corners. The two players hit remember their order for the third swap.',
        'Nach beiden Treffern übernehmen die Tanks die Verbindungen und bleiben in den freien Ecken. Die beiden Getroffenen merken sich ihre Reihenfolge für den dritten Tausch.',
        '着弾後、タンクが線を取って同じ位置に残る。被弾した2人は3回目の交代用に南北の順を覚える。'), [
        ['t1', T('Prends le plus au nord des deux.', 'Take the more northern hit.', 'Übernimm den nördlicheren Treffer.', '着弾した2人のうち北側へ。')],
        ['t2', T('Prends le plus au sud des deux.', 'Take the more southern hit.', 'Übernimm den südlicheren Treffer.', '着弾した2人のうち南側へ。')],
        ['melee', waitBlue],
        [['healers', 'ranged'], redOrBlue],
      ]),
    swap(1, T('Piqué 2 · les mêlées prennent le relais', 'Dive 2 · melee take over', 'Sprung 2 · Nahkämpfer übernehmen', '2回目・近接が交代'),
      T('Les mêlées remplacent les deux nouvelles cibles, même si un tank vient d’être touché. Si les deux impacts sont du même côté, compare leurs positions exactes.',
        'Melee replace the two new targets, including a tank if hit. If both hits are on the same side, compare their exact positions.',
        'Die Nahkämpfer ersetzen die beiden neuen Ziele, gegebenenfalls auch einen Tank. Liegen beide Treffer auf derselben Seite, vergleicht ihre genauen Positionen.',
        'タンクが被弾した場合も近接が交代。着弾が両方とも北側または南側なら、2人の位置を直接比べる。'), [
        ['m1', T('Prends la cible la plus au nord.', 'Take the northern target.', 'Übernimm das nördlichere Ziel.', '北側の対象者へ。')],
        ['m2', T('Prends la cible la plus au sud.', 'Take the southern target.', 'Übernimm das südlichere Ziel.', '南側の対象者へ。')],
        [null, redOrBlue],
      ]),
    swap(2, T('Piqué 3 · retour des deux premiers', 'Dive 3 · first pair returns', 'Sprung 3 · erstes Paar kehrt zurück', '3回目・最初の被弾者が交代'),
      T('Les deux joueurs touchés au premier piqué reprennent le rouge. Le plus au nord du premier duo va au plus au nord du troisième, l’autre prend le sud.',
        'The first dive pair takes red again. The more northern player from dive one takes the more northern hit of dive three. The other takes south.',
        'Die beiden zuerst Getroffenen nehmen wieder Rot. Wer beim ersten Sprung nördlicher stand, übernimmt jetzt den nördlicheren Treffer. Der andere übernimmt Süden.',
        '1回目の被弾者2人が再び赤線を取る。1回目で北だった人が今回の北、南だった人が今回の南を担当。'), [
        [['healers', 'ranged'], T('Si tu as pris le premier piqué, reprends un coin selon ton ordre initial. Sinon, applique la règle de ta couleur.',
          'If you took the first dive, reclaim a corner in your original order. Otherwise follow your current colour.',
          'Hattest du den ersten Sprung, übernimm eine Ecke nach deiner ursprünglichen Reihenfolge. Sonst folge deiner aktuellen Farbe.',
          '1回目の被弾者なら最初の南北順で交代。それ以外は現在の線の色に従う。')],
        [['tanks', 'melee'], redOrBlue],
      ]),
    {
      t: times[3], draw: true, hide: afterOrbs,
      title: T('Piqué 4 · fin des échanges', 'Dive 4 · no more swaps', 'Sprung 4 · kein weiterer Tausch', '4回目・交代なし'),
      what: T('Attends le quatrième double impact. Personne ne vient reprendre les deux liens. Termine les yeux.',
        'Wait for the fourth double hit. Nobody takes the two tethers now. Finish the eyes.',
        'Warte beide Treffer der vierten Welle ab. Niemand übernimmt die Verbindungen. Besiegt die Augen.',
        '4回目の2発を待つ。今回は線を取りに行かず、眼を倒し切る。'),
      who: [[null, T('Conserve ta couleur et ta place jusqu’aux deux impacts.', 'Keep your colour and position through both hits.', 'Halte Farbe und Position bis zu beiden Treffern.', '両方の着弾まで線の色と位置を維持。')]],
      cases: [
        [T('Rouge', 'Red', 'Rot', '赤線'), T('Reste isolé dans ton coin.', 'Stay alone in your corner.', 'Bleib allein in deiner Ecke.', '自分の位置で単独受け。')],
        [T('Bleu', 'Blue', 'Blau', '青線'), waitBlue],
      ],
      zones: diveZones(3),
    },
  ],
};

const steep = {
  phase: 4, key: 'steep',
  title: T('Onde de fureur', 'Steep in Rage', 'Welle des Zorns', '憤怒の波動'),
  intro: T('Les yeux commencent leur dernière incantation ensemble. Sur ce parcours, ils meurent avant l’impact.',
    'Both eyes start their last cast together. In this run they die before it lands.',
    'Beide Augen beginnen ihren letzten Zauber gleichzeitig. In diesem Lauf sterben sie vor dem Treffer.',
    '両方の眼が同時に最後の詠唱を始める。この例では着弾前に倒している。'),
  steps: [{
    t: 64.75, hide: afterOrbs,
    title: T('Termine les deux yeux', 'Finish both eyes', 'Beide Augen besiegen', '両眼を倒し切る'),
    what: T('Vérifie les deux barres de vie pendant le cast de six secondes. Concentre les attaques sur l’œil qui reste à finir.',
      'Check both health bars during the six-second cast. Focus attacks on whichever eye still needs damage.',
      'Prüfe während des sechssekündigen Zaubers beide Lebensbalken. Konzentriere die Angriffe auf das Auge mit mehr Restleben.',
      '6秒の詠唱中に両眼の残りHPを確認。削りが足りない眼へ攻撃を集中する。'),
    who: [
      [['tanks', 'dps'], T('Continue à attaquer jusqu’à la disparition des deux yeux.', 'Keep attacking until both eyes disappear.', 'Greif weiter an, bis beide Augen verschwinden.', '両眼が消えるまで攻撃を続ける。')],
      ['healers', T('Remonte le groupe. Vous serez les premiers à attirer les cônes après le retour en arrière.', 'Top the party. Healers bait the first cones after Rewind.', 'Heile die Gruppe hoch. Heiler lenken nach dem Zeitsprung die ersten Kegel.', '全員を回復。時間逆行後、最初の扇範囲の誘導はヒーラーが担当。')],
    ],
    zones: (c) => [west, east].map((p) => c.circle(p, 4, 'bait', T('Œil à finir', 'Eye to finish', 'Angriffsziel', '攻撃対象の眼'))),
  }],
};

export default [souls, orbsGuide, dives, steep];
