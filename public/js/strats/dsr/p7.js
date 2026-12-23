// DSR P7 (journal phase 8). LPDU assignments and movement, pack timings in phase-local seconds.
// Each Edge fixes its own frame. Thordan can turn again while its attacks are still resolving.
import { T } from '../lib.js';

const centre = [100, 100];
const edgeNorth = (first) => (c) => c.n('3148#0', first).face;
const hit = (c, key, t) => c.fx(key, t - 0.1, t + 0.1)[0].pos;
const word = (at, text, col = '#fff') => ({ at, text: T(text, text, text, text), col });
const towardEdge = (pt, scale) => pt.map((v) => 100 + (v - 100) * scale);

// Sword and first hit are only a fraction of a second apart. Keep role highlighting active
// through either sword colour: the draw changes the distance, never the assigned group.
const fire = T('Flammes', 'Flames', 'Flammen', '炎');
const ice = T('Glace', 'Ice', 'Eis', '氷');
const sword = (c) => {
  const { action } = c.fight.ids;
  const e = c.fight.reference.effects.find((e) => e.phase === c.phase && Math.abs(e.t - c.t) < 0.4
    && (e.aid === action.AID_FLAMES_OF_ASCALON || e.aid === action.AID_ICE_OF_ASCALON));
  if (!e) throw new Error(`P7: no Ascalon at ${c.t}s`);
  return e.aid === action.AID_FLAMES_OF_ASCALON
    ? c.circle(centre, 8, 'danger', T('Flammes · sortir des 8 y', 'Flames · outside 8y', 'Flammen · außerhalb von 8 Yalm', '炎・8mの外へ'))
    : c.donut(centre, 8, 'water', T('Glace · entrer dans les 8 y', 'Ice · inside 8y', 'Eis · innerhalb von 8 Yalm', '氷・8mの中へ'));
};
const swap = T(
  'Le tank qui a l’aggro fixe l’axe. L’autre provoque dès que la barre de la Lame apparaît.',
  'The lead tank sets the facing. The other tank provokes as soon as the Edge cast bar appears.',
  'Der Tank mit Aggro legt die Blickrichtung fest. Der andere spottet, sobald der Klingen-Zauberbalken erscheint.',
  'ヘイト1位のタンクが向きを決める。騎竜剣の詠唱が見えたら、もう一人が挑発する。');

const dark = T('Ténèbres · 1er en aggro', 'Dark · first in enmity', 'Dunkelheit · Aggro 1', '闇・ヘイト1位');
const light = T('Lumière · 2e en aggro', 'Light · second in enmity', 'Licht · Aggro 2', '光・ヘイト2位');
const both = T('Les deux · joueur le plus proche', 'Both · closest player', 'Beides · nächste Person', '光と闇・最も近い人');
const trinityHits = (c) => [1, 2, 3].map((n) => c.fx('TRINITY_AOE' + n)[0]);
const trinity = (first, pair, times) => times.map((t, i) => {
  const [seat, ja] = pair[i];
  const id = seat.toUpperCase();
  return {
    t, north: edgeNorth(first),
    title: T(`Trinité · ${id} au centre`, `Trinity · ${id} in`, `Trinität · ${id} in die Mitte`, `トリニティ・${ja}が中央`),
    what: i === 0 ? T(
      'Le G1 commence. Les deux tanks et le joueur le plus proche du centre prennent chacun un cercle de 3 y. Gardez les côtés du début de la Lame même si le boss pivote.',
      'G1 goes first. Both tanks and the player closest to centre each take a 3y circle. Keep the sides set at the start of the Edge even if the boss turns.',
      'G1 beginnt. Beide Tanks und die Person, die der Mitte am nächsten ist, bekommen je einen Kreis von 3 Yalm. Die Seiten vom Beginn der Klinge gelten auch dann, wenn der Boss sich dreht.',
      'G1から。タンク2人と中央に最も近い1人に半径3mの円範囲。ボスが回っても騎竜剣の詠唱開始時の向きを基準にする。') : T(
      'Après le premier impact, le G1 ressort et le G2 prend sa place. Les tanks restent écartés pour le deuxième coup.',
      'Once the first hit lands, G1 leaves centre and G2 takes over. Tanks stay apart for the second hit.',
      'Nach dem ersten Treffer geht G1 hinaus und G2 übernimmt die Mitte. Die Tanks bleiben für den zweiten Treffer getrennt.',
      '1発目の着弾後、G1が下がりG2が中央に入る。タンクは2発目まで離れたまま。'),
    why: i === 0 ? T(
      'La cible du centre reçoit les deux malus et une vulnérabilité de 60 s. Une seule personne doit s’avancer.',
      'The centre target gets both debuffs and a 60s vulnerability. Only one person steps in.',
      'Das Ziel in der Mitte erhält beide Debuffs und 60 s Verwundbarkeit. Nur eine Person geht hinein.',
      '中央の人には光と闇の両方と60秒の被ダメージ上昇が付く。入るのは1人だけ。') : T(
      'Trois charges de la même couleur sont fatales. Échangez l’aggro à la prochaine barre de Lame.',
      'Three stacks of either colour are lethal. Swap enmity on the next Edge cast bar.',
      'Drei Stapel derselben Farbe sind tödlich. Beim nächsten Klingen-Zauber die Aggro wechseln.',
      '同じ色が3スタックになると致死。次の騎竜剣の詠唱でタンクスイッチ。'),
    // The tanks can still be moving on hit 1. Place the three targets at the actual snapshots.
    put: (c) => Object.fromEntries(trinityHits(c).map((e) => [e.targets[0], e.pos])),
    zones: (c) => trinityHits(c).map((e, j) => c.circle(e.pos, 3, ['void', 'bait', 'danger'][j], [dark, light, both][j])),
    who: [
      ['t1', T('Prends l’avant gauche, loin du centre et de l’OT.', 'Take front left, clear of centre and the OT.', 'Geh nach vorne links, weg von Mitte und OT.', '前方左へ。中央とSTから離れる。')],
      ['t2', T('Prends l’avant droit, loin du centre et du MT.', 'Take front right, clear of centre and the MT.', 'Geh nach vorne rechts, weg von Mitte und MT.', '前方右へ。中央とMTから離れる。')],
      [seat, T('Entre seul au centre et attends l’impact.', 'Stand alone at dead centre until the hit.', 'Steh bis zum Treffer allein genau in der Mitte.', '1人でど真ん中に入り、着弾を待つ。')],
      [null, T('Reste avec le groupe à l’arrière, hors des trois cercles.', 'Stay with the rear group outside all three circles.', 'Bleib hinten bei der Gruppe außerhalb der drei Kreise.', '後方の集合位置で3つの円を避ける。')],
    ],
  };
});

const melee = [['m1', 'D1'], ['m2', 'D2']];
const ranged = [['r1', 'D3'], ['r2', 'D4']];
const healers = [['h1', 'H1'], ['h2', 'H2']];
const opening = {
  t: 4.1,
  title: T('Fixer le nord', 'Set north', 'Norden festlegen', '北向きに固定'),
  what: T(
    'Le MT oriente Thordan vers A. Les deux tanks gardent les deux premières places d’aggro. Le premier échange se fait à la Lame Akh Morn.',
    'MT faces Thordan towards A. Tanks hold the top two enmity slots. The first swap is on Akh Morn’s Edge.',
    'MT richtet Thordan auf A aus. Die Tanks belegen die ersten beiden Aggroplätze. Der erste Wechsel erfolgt bei der Akh-Morn-Klinge.',
    'MTがトールダンをAに向け、タンク2人がヘイト1位と2位を維持する。最初のスイッチは騎竜剣アク・モーン。'),
  why: T(
    'Après chaque Lame, deux Trinités. Retenez la rotation du centre, M1 → M2, R1 → R2, H1 → H2, puis recommencez.',
    'Two Trinity hits follow each Edge. Rotate the centre bait through M1 → M2, R1 → R2, H1 → H2, then repeat.',
    'Nach jeder Klinge folgen zwei Treffer von Trinität. In der Mitte wechseln sich M1 → M2, R1 → R2, H1 → H2 ab, dann wieder von vorn.',
    '各騎竜剣の後にトリニティが2発。中央の担当はD1→D2、D3→D4、H1→H2の順に繰り返す。'),
  north: edgeNorth(4.1),
  who: [
    ['t1', T('Après le premier GCD, provoque Thordan et garde-le face à A.', 'Provoke after the first GCD and face Thordan towards A.', 'Nach dem ersten GCD spotten und Thordan auf A ausrichten.', '最初のGCD直後に挑発し、Aに向ける。')],
    ['t2', T('Après le premier GCD, utilise Dérobade sur le MT et reste deuxième en aggro.', 'Shirk MT after the first GCD. Stay second in enmity.', 'Nach dem ersten GCD Shirk auf MT nutzen und Zweiter bleiben.', '最初のGCD直後にMTへシャーク。ヘイト2位を維持。')],
    [null, T('Pars derrière le boss et repère son flanc gauche.', 'Start behind the boss and find his left flank.', 'Starte hinter dem Boss und suche seine linke Flanke.', 'ボス背面で待ち、左側を確認する。')],
  ],
};

const exaName = T('Exaflare · 6 y', 'Exaflare · 6y', 'Exaflare · 6 Yalm', 'エクサフレア・半径6m');
const afterFourth = T('Après la 4e vague', 'After wave four', 'Nach Welle vier', '4波目の後');
const exaWave = (c, initial = false) => c.fx(initial ? 'EXAFLARES_EDGE_FIRST' : 'EXAFLARES_EDGE_REST')
  .map((e) => c.circle(e.pos, 6, 'danger', exaName));
const exa = (n, first, swings) => ({
  phase: 8, key: 'exa' + n,
  title: T(`Lame Exaflare ${n}`, `Exaflare’s Edge ${n}`, `Exaflare-Klinge ${n}`, `騎竜剣エクサフレア（${n}回目）`),
  intro: T(
    'Repère les trois départs autour du boss. Le trajet LPDU reste le même quelles que soient les flèches. Les mêlées prennent les deux Trinités.',
    'Find the three starting circles around the boss. The LPDU route works for every arrow pattern. Melees take the two Trinity baits.',
    'Such die drei Startkreise um den Boss. Der LPDU-Weg funktioniert für jede Pfeilrichtung. Die Nahkämpfer übernehmen die beiden Treffer von Trinität.',
    'ボス周囲の3つの起点を確認。矢印の向きにかかわらずLPDUの移動ルートは同じ。トリニティは近接2人が担当する。'),
  steps: [
    ...(n === 1 ? [opening] : []),
    {
      t: first, from: first - 5.9, north: edgeNorth(first),
      title: T('Départ arrière gauche', 'Start back left', 'Hinten links starten', '左後ろから開始'),
      what: T(
        'Serrez-vous entre le départ gauche et celui de derrière. Lisez la couleur de l’épée. Attendez l’explosion et la résolution de l’épée avant de bouger.',
        'Stack in the gap between the left and rear starts. Read the sword colour. Wait for both the blast and the sword to resolve before moving.',
        'Sammelt euch zwischen dem linken und dem hinteren Startkreis. Achtet auf die Schwertfarbe. Wartet mit dem Loslaufen, bis Explosion und Schwert durch sind.',
        '左と背面の起点の隙間に集合。剣の色を見て、最初の爆発と剣の判定が両方終わってから動く。'),
      cases: [
        [fire, T('Juste hors du cercle du boss, à environ 9,3 y du centre.', 'Just outside the boss ring, about 9.3y from centre.', 'Knapp außerhalb des Bossrings, etwa 9,3 Yalm von der Mitte.', 'ターゲットサークルの少し外、中心から約9.3m。')],
        [ice, T('Même axe, dans le cercle, à environ 7 y.', 'Same line, inside the ring at about 7y.', 'Gleiche Linie, innerhalb des Rings bei etwa 7 Yalm.', '同じ方向で円の内側、約7m。')],
      ],
      zones: (c) => [sword(c), ...exaWave(c, true)],
      who: [
        ...(n > 1 ? [['tanks', swap]] : []),
        [null, T('Va à l’arrière gauche avec le groupe. Ajuste ta distance à l’épée.', 'Stack back left. Adjust your distance for the sword.', 'Geh mit der Gruppe nach hinten links. Passe den Abstand an das Schwert an.', '左後ろに集合し、剣に合わせて距離を調整する。')],
      ],
    },
    {
      t: first + 1.94, north: edgeNorth(first),
      title: T('Prendre la place libérée', 'Step into the cleared spot', 'In die freie Fläche', '背面の起点に入る'),
      what: T(
        'Visez exactement le centre de la première explosion arrière. Les lignes suivantes passent de chaque côté.',
        'Aim for the exact centre of the first rear blast. The next lines pass on either side.',
        'Lauft genau in die Mitte der ersten hinteren Explosion. Die nächsten Linien laufen seitlich daran vorbei.',
        '最初に爆発した背面の円の中心に入る。次の爆発はその両側を通る。'),
      zones: (c) => exaWave(c),
      who: [[null, T('Arrête-toi sur le tout premier départ arrière jusqu’à la deuxième vague.', 'Stop on the original rear spot until wave two hits.', 'Bleib bis zur zweiten Welle auf dem hinteren Startpunkt.', '背面の起点で2波目を待つ。')]],
    },
    {
      t: first + 3.81, north: edgeNorth(first),
      title: T('Reculer tout droit', 'Step straight back', 'Gerade zurück', 'まっすぐ後退'),
      what: T(
        'Dès la deuxième explosion, reculez de 5 à 6 y sur le même axe. Laissez passer les vagues 3 et 4 avant de préparer la Trinité.',
        'After the second blast, move 5–6y farther back along the same line. Wait out waves 3 and 4 before setting up Trinity.',
        'Geht nach der zweiten Explosion auf derselben Linie 5–6 Yalm weiter zurück. Wartet Wellen 3 und 4 ab, bevor ihr euch für Trinität aufstellt.',
        '2波目の後、そのまま後方へ5～6m下がる。3、4波目を見送ってからトリニティの配置へ。'),
      zones: (c) => exaWave(c),
      who: [[null, T('Reste sur la ligne qui relie le boss au départ arrière.', 'Stay on the line from the boss through the rear start.', 'Bleib auf der Linie vom Boss durch den hinteren Startpunkt.', 'ボスと背面の起点を結ぶ直線上で待つ。')]],
    },
    {
      t: first + 5.69, north: edgeNorth(first),
      title: T('Au 4e impact, préparer la Trinité', 'Set up Trinity on the fourth blast', 'Nach Welle vier zur Trinität', '4波目の後にトリニティ配置へ'),
      what: T(
        'Les dernières explosions s’éloignent. Dès que la quatrième vague passe, les tanks et M1 s’avancent. Gardez le nord de départ même si Thordan se retourne.',
        'The last blasts travel outwards. As soon as wave four clears, both tanks and M1 move in. Keep the original north even if Thordan turns.',
        'Die letzten Explosionen wandern nach außen. Sobald Welle vier durch ist, gehen beide Tanks und M1 hinein. Behaltet die ursprüngliche Nordrichtung bei, auch wenn Thordan sich dreht.',
        '残りの爆発は外へ進む。4波目が終わったらタンク2人とD1が前に出る。トールダンが振り向いても最初の北を基準にする。'),
      zones: (c) => [...exaWave(c), ...['t1', 't2', 'm1'].map((r) => c.link(c.p(r), c.p(r, swings[0]), 'move', afterFourth))],
      who: [
        ['tanks', T('Après la 4e vague, rentre vers le boss avant de t’écarter sur ton côté.', 'After wave four, step towards the boss before splitting to your side.', 'Geh nach Welle vier zuerst zum Boss und dann auf deine Seite.', '4波目の後、いったんボス側に入ってから左右に分かれる。')],
        ['m1', T('Après la 4e vague, va droit au centre.', 'Go straight to centre after wave four.', 'Geh nach Welle vier direkt in die Mitte.', '4波目の後、まっすぐ中央へ。')],
        [null, T('Reste derrière avec le groupe. Laisse le centre libre.', 'Stay behind with the group. Leave centre clear.', 'Bleib hinten bei der Gruppe. Lass die Mitte frei.', '背面に集合し、中央を空ける。')],
      ],
    },
    ...trinity(first, melee, swings),
  ],
});

const tower = T('Tour · 4 y', 'Tower · 4y', 'Turm · 4 Yalm', '塔・半径4m');
const akhTowers = (c, first) => ['NORMAL2', 'NORMAL1', 'TANKS']
  .map((key) => hit(c, 'AKH_MORNS_EDGE_AOE_FIRST_' + key, first));
const akhWho = [
  [['h1', 'm1', 'r1'], T('G1 sans le MT, tour avant gauche.', 'G1 without MT, front left tower.', 'G1 ohne MT, Turm vorne links.', 'G1のタンク以外は前方左の塔へ。')],
  [['h2', 'm2', 'r2'], T('G2 sans l’OT, tour avant droite.', 'G2 without OT, front right tower.', 'G2 ohne OT, Turm vorne rechts.', 'G2のタンク以外は前方右の塔へ。')],
  ['tanks', T('Les deux tanks ensemble dans la tour arrière.', 'Both tanks together in the rear tower.', 'Beide Tanks zusammen in den hinteren Turm.', 'タンク2人は背面の塔で一緒に受ける。')],
];
const akh = (n, first, last, swings) => {
  const count = n + 4; // first blast plus 4 / 5 / 6 follow-ups
  const towers = (c) => akhTowers(c, first).map((pt) => c.circle(pt, 4, 'stack', tower));
  const labels = (c) => akhTowers(c, first).map((pt, j) => word(towardEdge(pt, 1.8), ['G1', 'G2', 'T'][j]));
  return {
    phase: 8, key: 'akh' + n,
    title: T(`Lame Akh Morn ${n}`, `Akh Morn’s Edge ${n}`, `Akh-Morn-Klinge ${n}`, `騎竜剣アク・モーン（${n}回目）`),
    intro: T(
      `Les cartes montrent le 3/3/2 LPDU. Comptez ${count} impacts dans chaque tour, premier coup compris. Si vous avez convenu du 6/1/1, les six joueurs vont sur le flanc gauche.`,
      `The diagrams show LPDU 3/3/2. Count ${count} hits in each tower, including the opener. If you agreed on 6/1/1, the six stack on the left flank.`,
      `Die Karten zeigen LPDU 3/3/2. Zählt in jedem Turm ${count} Treffer einschließlich des ersten. Bei abgesprochenem 6/1/1 steht die Sechsergruppe links.`,
      `図はLPDUの3/3/2配置。各塔で初撃を含めて${count}回受ける。6/1/1の打ち合わせをした場合、6人は左側に集合。`),
    steps: [
      {
        t: first, from: first - 5.68, north: edgeNorth(first),
        title: T('Trois tours et l’épée', 'Three towers and the sword', 'Drei Türme und das Schwert', '3つの塔と剣'),
        what: swap,
        why: T(
          'Les tours chevauchent la limite des 8 y. En restant dans ta moitié de tour, tu évites l’épée et tu partages les dégâts.',
          'The towers straddle the 8y ring. Stand in the correct half to dodge the sword and still share the hits.',
          'Die Türme liegen auf dem 8-Yalm-Ring. In der richtigen Hälfte weichst du dem Schwert aus und teilst weiter den Schaden.',
          '各塔は8mの境界にまたがる。塔の中で立つ側を選び、剣を避けながら頭割りを受ける。'),
        cases: [
          [fire, T('Moitié extérieure de la tour, à 9,5 y du boss.', 'Outer half of the tower, 9.5y from the boss.', 'Äußere Turmhälfte, 9,5 Yalm vom Boss.', '塔の外側半分、ボス中心から9.5m。')],
          [ice, T('Moitié intérieure de la tour, à 6,5 y du boss.', 'Inner half of the tower, 6.5y from the boss.', 'Innere Turmhälfte, 6,5 Yalm vom Boss.', '塔の内側半分、ボス中心から6.5m。')],
        ],
        zones: (c) => [sword(c), ...towers(c)], labels, who: akhWho,
      },
      {
        t: last, north: edgeNorth(first),
        title: T(`Rester jusqu’au ${count}e coup`, `Stay through hit ${count}`, `Bis Treffer ${count} bleiben`, `${count}発目まで残る`),
        what: T(
          'La première pause dure un peu plus de 2 s. Les coups suivants tombent chaque seconde. Gardez les trois tours occupées jusqu’au dernier impact.',
          'The first gap lasts just over 2s. The remaining hits land about a second apart. Keep all three towers covered through the last hit.',
          'Die erste Pause dauert gut 2 s. Danach kommt etwa jede Sekunde ein Treffer. Haltet alle drei Türme bis zum letzten Treffer besetzt.',
          '初撃の後は2秒強の間があり、以降は約1秒ごとに着弾する。最後の一撃まで3つの塔すべてに残る。'),
        zones: towers, labels,
        who: [
          ['healers', T('Remonte ton groupe entre les coups sans sortir de la tour.', 'Heal your group between hits from inside the tower.', 'Heile deine Gruppe zwischen den Schlägen aus dem Turm heraus.', '塔に残り、着弾の合間に回復する。')],
          ['tanks', T('Après le dernier coup, écartez-vous à l’avant pour la Trinité.', 'After the last hit, split to the front for Trinity.', 'Geht nach dem letzten Treffer für Trinität vorne auseinander.', '最終着弾後、トリニティに備えて前方左右へ。')],
          ['ranged', T('Si Thordan vit encore, R1 puis R2 prennent le centre après le dernier coup.', 'If Thordan survives, R1 then R2 take centre after the final hit.', 'Lebt Thordan noch, übernehmen nach dem letzten Treffer R1 und dann R2 die Mitte.', 'ボスが生きていれば最終着弾後、D3、D4の順で中央へ。')],
          ['melee', T('Quitte ta tour après le dernier coup et rejoins le groupe à l’arrière.', 'Leave after the final hit and regroup behind.', 'Verlasse den Turm nach dem letzten Treffer und geh zur Gruppe hinten.', '最終着弾後に塔を出て背面に集合する。')],
        ],
      },
      ...(swings ? trinity(first, ranged, swings) : []),
    ],
  };
};

const blast = T('Proximité · limite du simulateur à 20 y', 'Proximity · simulator threshold 20y', 'Nähe · Simulatorgrenze 20 Yalm', '距離減衰・シミュレーターの危険範囲20m');
const order = T('Ordre des explosions', 'Blast order', 'Reihenfolge der Explosionen', '爆発順');
const route = T('Trajet du groupe', 'Party route', 'Laufweg der Gruppe', '全員の移動経路');
const gigaPoints = (c, first) => [0, 1, 2].map((i) => hit(c, 'GIGAFLARES_EDGE_AOE' + (i + 1), first + i * 4));
function gigaZones(c, first, i) {
  const points = gigaPoints(c, first);
  const areas = [
    c.circle(points[i], 20, 'danger', blast),
    ...points.slice(i).map((pt) => c.circle(pt, 1.3, 'bait', order)),
  ];
  if (!i) return [...areas, sword(c)];
  // The straight chord between two snapshots would cut across the middle. Recreate
  // bot_giga's 10y waypoint from the shared stack at consecutive hits.
  const a = c.p('m1', c.t - 4), b = c.p('m1');
  const [x, y] = a.map((v, j) => v + b[j] - 200);
  const k = 10 / Math.hypot(x, y);
  const mid = [100 + x * k, 100 + y * k];
  return [...areas, c.link(a, mid, 'move', route), c.link(mid, b, 'move', route)];
}
const giga = (n, first, swings) => {
  const map = (i) => ({
    t: first + i * 4, movers: [],
    zones: (c) => gigaZones(c, first, i),
    labels: (c) => gigaPoints(c, first).slice(i).map((pt, j) => word([pt[0], pt[1] + 0.5], String(i + j + 1))),
  });
  return {
    phase: 8, key: 'giga' + n,
    title: T(`Lame Gigaflare ${n}`, `Gigaflare’s Edge ${n}`, `Gigaflare-Klinge ${n}`, `騎竜剣ギガフレア（${n}回目）`),
    intro: T(
      'Mario Kart LPDU. Repérez l’ordre d’apparition des trois sources. Les explosions sont espacées de 4 s. Restez groupés pour les soins et contournez le centre.',
      'LPDU Mario Kart. Read the order the three sources appear in. Blasts land 4s apart. Stay together for heals and run around the centre.',
      'LPDU Mario Kart. Merkt euch, in welcher Reihenfolge die drei Quellen erscheinen. Die Explosionen folgen im Abstand von 4 s. Bleibt für Heilung zusammen und lauft um die Mitte.',
      'LPDUのマリオカート。3つの発生源の出現順を覚える。4秒おきに爆発するので、回復が届くよう全員で中央を避けて回る。'),
    steps: [
      {
        ...map(0),
        title: T('À l’opposé du 1', 'Opposite 1', 'Gegenüber von 1', '1番の対角へ'),
        what: T(
          'Les chiffres donnent l’ordre de ce tirage. Placez le boss entre le groupe et le premier impact. L’épée frappe presque en même temps.',
          'Numbers show this draw’s order. Put the boss between the group and the first blast. The sword hits almost at the same time.',
          'Die Zahlen zeigen die Reihenfolge in diesem Versuch. Der Boss steht zwischen euch und der ersten Explosion. Das Schwert trifft fast gleichzeitig.',
          '数字はこの例の爆発順。1番の発生源とパーティの間にボスが来るように立つ。剣の判定もほぼ同時。'),
        cases: [
          [fire, T('Sors à 10 y du centre.', 'Go out to 10y from centre.', 'Geh auf 10 Yalm Abstand zur Mitte.', '中心から10mまで外へ。')],
          [ice, T('Reste juste dedans, à 7 y du centre. Éloigne-toi après la glace.', 'Stay just in at 7y from centre. Go out after Ice.', 'Bleib knapp innen bei 7 Yalm. Geh nach dem Eis hinaus.', '中心から7mの内側寄り。氷の後に外へ。')],
        ],
        who: [
          ['tanks', swap],
          [null, n === 1 ? T('Groupe-toi à l’opposé du 1. Lance les buffs de 2 min au premier impact.', 'Stack opposite 1. Use two-minute buffs on the first blast.', 'Sammle dich gegenüber von 1. Nutze die Zwei-Minuten-Buffs beim ersten Treffer.', '1番の対角に集合。最初の着弾に2分バフを合わせる。')
            : T('Repère à nouveau le 1 et regroupe-toi en face.', 'Find 1 again and stack opposite it.', 'Such erneut die 1 und sammle dich gegenüber.', '改めて1番を確認し、対角に集合する。')],
        ],
      },
      {
        ...map(1),
        title: T('Passer du côté du 3', 'Run towards 3', 'Zur Seite von 3 laufen', '3番側を通る'),
        what: T(
          'Dès le premier impact et la résolution de l’épée, courez vers le côté où le 3 est apparu. Arrêtez-vous à l’opposé du 2.',
          'As soon as the first blast and sword resolve, run around the side where 3 appeared. Stop opposite 2.',
          'Lauft nach der ersten Explosion und dem Schwert auf der Seite entlang, auf der 3 erschien. Haltet gegenüber von 2.',
          '1発目と剣の判定後、3番が出た側を回り、2番の対角で止まる。'),
        why: T('Couper au centre risque de te mettre hors de portée des soins.', 'Cutting through centre can put you out of healing range.', 'Wer durch die Mitte abkürzt, kann außer Heilreichweite geraten.', '中央を横切ると回復から漏れることがある。'),
        who: [[null, T('Suis le groupe en arc de cercle. Reste à plus de 20 y du 2 à l’impact.', 'Follow the group around the arc. Be over 20y from 2 when it hits.', 'Folge der Gruppe im Bogen. Halte beim Treffer über 20 Yalm Abstand zu 2.', '全員と弧を描いて移動。着弾時は2番から20m以上離れる。')]],
      },
      {
        ...map(2),
        title: T('Finir à l’opposé du 3', 'Finish opposite 3', 'Gegenüber von 3 enden', '3番の対角で止まる'),
        what: T(
          'Après le deuxième impact, continuez dans le même sens en passant côté 1. Gardez vos distances jusqu’au dernier impact.',
          'After the second blast, keep going in the same direction past the first side. Hold your distance through the last blast.',
          'Lauft nach der zweiten Explosion in derselben Richtung an der Seite von 1 vorbei. Haltet bis zum letzten Treffer Abstand.',
          '2発目の後も同じ向きに1番側を回る。最後の着弾まで距離を保つ。'),
        who: [
          ['healers', T('Soigne le groupe en mouvement. Après le 3, prépare le centre, H1 puis H2.', 'Heal on the move. After 3, take centre in order, H1 then H2.', 'Heile in Bewegung. Nach 3 geht erst H1, dann H2 in die Mitte.', '移動しながら回復する。3発目の後、H1、H2の順に中央へ。')],
          [null, T('Attends le 3, puis laisse le centre aux soigneurs.', 'Wait for blast 3, then leave centre to the healers.', 'Warte auf die dritte Explosion. Lass dann die Mitte für die Heiler frei.', '3発目が終わったらヒーラーのために中央を空ける。')],
        ],
      },
      ...trinity(first, healers, swings),
    ],
  };
};

// The clean reference kills Thordan at 199.04s. Show the enrage branch separately,
// using the north-facing first wave from bot_morn and no statuses from the clear.
const mornSpots = [[93.07, 96], [106.93, 96], [100, 108]];
const mornWait = [100, 101];
const morn = {
  phase: 8, key: 'morn',
  title: T('Lame Morn Afah · enrage', 'Morn Afah’s Edge · enrage', 'Morn-Afah-Klinge · Enrage', '騎竜剣モーン・アファー（時間切れ）'),
  intro: T(
    'Exemple de la branche d’enrage du simulateur, boss face au nord. Le pull de référence se termine avant cette attaque. Si le boss survit au troisième Akh Morn, R1 puis R2 prennent la Trinité avant les tours.',
    'Example from the simulator’s enrage branch with the boss facing north. The reference clear ends earlier. If Thordan survives the third Akh Morn, R1 then R2 take Trinity before the towers.',
    'Beispiel für den Enrage im Simulator, Blickrichtung Norden. Der Referenzlauf endet früher. Lebt Thordan nach dem dritten Akh Morn noch, übernehmen vor den Türmen erst R1 und dann R2 die Trinität.',
    'ボス北向きの時間切れ分岐の例。参考のクリアではここまで進まない。3回目のアク・モーン後もボスが生きていれば、塔の前にD3、D4の順でトリニティを受ける。'),
  steps: [{
    t: 221.4, statusAt: 0, north: () => -Math.PI / 2,
    title: T('Une personne par tour', 'One player per tower', 'Eine Person pro Turm', '各塔に1人ずつ'),
    what: T(
      'En LPDU, les joueurs qui font le moins de dégâts entrent en premier. Le simulateur joue la première vague avec le MT et les deux soigneurs. Les autres continuent de frapper.',
      'LPDU sends the lowest damage dealers in first. The simulator plays the first wave with MT and both healers. Everyone else keeps attacking.',
      'Bei LPDU gehen die Spieler mit dem geringsten Schaden zuerst hinein. Im Simulator nehmen MT und beide Heiler die erste Welle. Die anderen greifen weiter an.',
      'LPDUでは火力の低い人から入る。シミュレーターの初回はMTとヒーラー2人が担当し、残りは攻撃を続ける。'),
    why: T(
      'Une tour vide fait échouer le groupe. Tous les joueurs dans une tour meurent à l’impact. Dans le replay européen, les tours sont tournées de 180°. Quatre joueurs meurent à la première vague puis deux tours restent vides à la suivante.',
      'An empty tower wipes the group. Everyone inside a tower dies on impact. In the EU replay the towers are rotated 180°. Four players die on the first wave and two towers go empty on the next.',
      'Ein leerer Turm bedeutet einen Wipe. Alle im Turm sterben beim Einschlag. Im EU-Replay sind die Türme um 180° gedreht. Vier Spieler sterben in der ersten Welle, in der zweiten bleiben zwei Türme leer.',
      '空の塔があると全滅。塔の中にいる人は着弾で全員倒れる。欧州のリプレイでは塔の配置が180度回転している。1回目に4人が倒れ、2回目は塔が2つ空いてしまう。'),
    put: () => ({
      t1: mornSpots[0], h2: mornSpots[1], h1: mornSpots[2],
      t2: mornWait, m1: mornWait, m2: mornWait, r1: mornWait, r2: mornWait,
    }),
    zones: (c) => mornSpots.map((pt) => c.circle(pt, 4, 'danger', tower)),
    who: [
      ['t1', T('Prends la tour avant gauche.', 'Take the front left tower.', 'Nimm den Turm vorne links.', '前方左の塔へ。')],
      ['h2', T('Prends la tour avant droite.', 'Take the front right tower.', 'Nimm den Turm vorne rechts.', '前方右の塔へ。')],
      ['h1', T('Prends la tour arrière.', 'Take the rear tower.', 'Nimm den hinteren Turm.', '背面の塔へ。')],
      [null, T('Reste au centre hors des trois tours et finis le boss.', 'Stay in the middle outside all towers and finish the boss.', 'Bleib in der Mitte außerhalb der Türme und besiege den Boss.', '中央で塔を避け、ボスを削り切る。')],
    ],
  }],
};

export default [
  exa(1, 10.93, [19.26, 23.32]),
  akh(1, 31.95, 37.34, [43.73, 47.75]),
  giga(1, 58.70, [76.94, 81.00]),
  exa(2, 89.82, [98.16, 102.22]),
  akh(2, 110.85, 117.32, [123.69, 127.75]),
  giga(2, 138.67, [156.90, 160.96]),
  exa(3, 169.80, [178.12, 182.17]),
  akh(3, 190.80, 198.33),
  morn,
];
