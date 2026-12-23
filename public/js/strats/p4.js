// P4 Perfect Alexander: Final Word (with its two Optical Sights), the two Fate Calibrations and the two Almighty
// Judgments. Sources: LPDU toolbox "Tea P4 LPDU" (slides 1-16), the LPDU cheatsheet as transcribed in strats/lpdu,
// packs/tea/phases/p4 (rules, sizes of params.toml). Times: seconds in the phase, of the reference run.
// Game names (Action, Status, BNpcName) in each language: the official ones of the game sheets (site/data game_names).
import { T, ROLES, dist } from './lib.js';

const SAC_CLONES = ['2C55#1', '2C55#3', '2C55#4'];

const sacraments = (c, tm) => SAC_CLONES.map((id) => { const n = c.n(id, tm); return c.cross(n.at, n.face, 16, 'danger', T('Sacrement d’un clone (croix, 16 y)', 'Clone Sacrament (cross, 16 y)', 'Sakrament eines Klons (Kreuz, 16 Yalm)', '分身の十字の秘蹟（十字、16ヤルム）')); });
const spread = (c) => ROLES.map((r) => c.circle(c.p(r), 6, 'danger', T('Réprobation individuelle (6 y)', 'Individual Reprobation (6 y)', 'Einzelstrafe (6 Yalm)', '個の断罪（6ヤルム）')));
const stackName = T('Réprobation collective (6 y, 4 minimum)', 'Collective Reprobation (6 y, 4 minimum)', 'Kollektivstrafe (6 Yalm, mindestens 4)', '群の断罪（6ヤルム、最低4人）');
const centroid = (c, roles) => roles.reduce((s, r) => [s[0] + c.p(r)[0] / roles.length, s[1] + c.p(r)[1] / roles.length], [0, 0]);
// Use the actual west group after Optical Sight flexes, and the seat selected at the Grace cast.
const opticalWest = (c) => c.fx('COL_REPRO').find((e) => c.p(e.targets[0])[0] < 100).targets;
const graceTarget = (c) => c.fight.reference.casts
  .filter((e) => e.phase === c.phase && e.aid === c.fight.ids.action.AID_IG && Math.abs(e.t + e.cast - c.t) < 0.6)
  .map((e) => e.tgt);
/** Where the forced march of The Final Word takes a follower: 20 y towards the light beacon / away from the dark one. */
const march = (c) => {
  const lb = c.p(c.has('contact_regulation')[0]), db = c.p(c.has('escape_detection')[0]);
  const to = (from, target, sign) => {
    const d = dist(from, target);
    if (d < 0.01) return [from[0], from[1] - 20];
    const len = sign > 0 ? Math.min(20, d) : 20;
    return [from[0] + (sign * (target[0] - from[0]) / d) * len, from[1] + (sign * (target[1] - from[1]) / d) * len];
  };
  return [
    ...c.has('contact_prohibition').map((r) => c.link(c.p(r), to(c.p(r), lb, 1), 'move', T('Marche forcée (20 y)', 'Forced march (20 y)', 'Zwangsmarsch (20 Yalm)', '強制行進（20ヤルム）'))),
    ...c.has('escape_prohibition').map((r) => c.link(c.p(r), to(c.p(r), db, -1), 'move', T('Marche forcée (20 y)', 'Forced march (20 y)', 'Zwangsmarsch (20 Yalm)', '強制行進（20ヤルム）'))),
    c.circle(db, 5, 'safe', T('Suiveurs ténèbres : à 5 y au plus de leur balise', 'Dark followers: within 5 y of their beacon', 'Dunkelfolger: höchstens 5 Yalm von ihrer Dunkelbake', '闇の追従者：自分の闇のビーコンから5ヤルム以内')),
    c.circle(lb, 18, 'next', T('Suiveurs lumière : à 18 y au moins de leur balise', 'Light followers: at least 18 y from their beacon', 'Lichtfolger: mindestens 18 Yalm von ihrer Lichtbake', '光の追従者：自分の光のビーコンから18ヤルム以上')),
  ];
};
const finalCases = [
  [T('Balise lumineuse (1)', 'Light beacon (1)', 'Lichtbake (1)', '光のビーコン（1）'), T('Au nord, contre le mur.', 'North, against the wall.', 'Im Norden, an der Wand.', '北、壁際。')],
  [T('Balise sombre (1)', 'Dark beacon (1)', 'Dunkelbake (1)', '闇のビーコン（1）'), T('Plantée dans le repère C.', 'Planted inside marker C.', 'In Markierung C gesetzt.', 'マーカーCの中に置く。')],
  [T('Suiveur lumière (3)', 'Light follower (3)', 'Lichtfolger (3)', '光の追従者（3）'), T('Au bord de C, à côté de la balise sombre ; marche 20 y vers la balise lumineuse.', 'On the edge of C, next to the dark beacon; marches 20 y towards the light beacon.', 'Am Rand von C, neben der Dunkelbake; geht 20 Yalm zur Lichtbake.', 'Cの縁、闇のビーコンの隣；光のビーコンへ向かって20ヤルム歩く。')],
  [T('Suiveur ténèbres (3)', 'Dark follower (3)', 'Dunkelfolger (3)', '闇の追従者（3）'), T('Au bord de C, à côté de la balise sombre ; repoussé de 20 y à l’opposé d’elle.', 'On the edge of C, next to the dark beacon; pushed 20 y away from it.', 'Am Rand von C, neben der Dunkelbake; 20 Yalm von ihr weggestoßen.', 'Cの縁、闇のビーコンの隣；そこから20ヤルム押し出される。')],
];
const orders = T('Immobile : désélectionnez le boss (Échap) et arrêtez vos GCD tôt. Mouvement : continuez à bouger au moment de la résolution.', 'Stillness: untarget the boss (Escape) and stop your GCDs early. Motion: be moving as it resolves.', 'Stillstandsbefehl: Ziel am Boss aufheben (Esc) und die GCDs früh stoppen. Bewegungsbefehl: bei der Auflösung in Bewegung sein.', '静止命令：ボスのターゲットを外し（Esc）、GCDを早めに止める。行動命令：解決の瞬間に動いている。');
const orderCases = [
  [T('Ordre « immobile »', '“Stillness” order', 'Stillstandsbefehl', '「静止」命令'), T('Ne bougez plus du tout à la résolution.', 'Do not move at all at resolution.', 'Bei der Auflösung überhaupt nicht mehr bewegen.', '解決の瞬間には全く動かない。')],
  [T('Ordre « bougez »', '“Motion” order', 'Bewegungsbefehl', '「行動」命令'), T('Bougez à la résolution, à petits pas, sans quitter votre zone.', 'Be moving at resolution, in small steps, without leaving your area.', 'Bei der Auflösung in kleinen Schritten bewegen, ohne den eigenen Bereich zu verlassen.', '解決の瞬間に小刻みに動き、自分の範囲から出ない。')],
];

const aj = (c, t, name, tone) => c.fx('AJ_AOE', t - 0.2, t + 0.2).map((e) => c.circle(e.pos, 6, tone, name));
const ajName = T('Sentence divine (6 y)', 'Almighty Judgment (6 y)', 'Göttliches Urteil (6 Yalm)', '聖なる審判（6ヤルム）');
const ajCases = [
  [T('3e groupe au repère 1', '3rd group on marker 1', 'Dritte Gruppe auf Markierung 1', '3番目のグループはマーカー1'), T('Serrés sur le repère 1, puis retour par la zone libérée.', 'Pack on marker 1, then move into the freed area.', 'Dicht gedrängt auf Markierung 1, dann zurück durch den freigewordenen Bereich.', 'マーカー1に固まり、その後、空いた範囲を通って戻る。')],
  [T('3e groupe au repère 4', '3rd group on marker 4', 'Dritte Gruppe auf Markierung 4', '3番目のグループはマーカー4'), T('Serrés sur le repère 4, puis retour par la zone libérée.', 'Pack on marker 4, then move into the freed area.', 'Dicht gedrängt auf Markierung 4, dann zurück durch den freigewordenen Bereich.', 'マーカー4に固まり、その後、空いた範囲を通って戻る。')],
  [T('3e groupe au sud', '3rd group south', 'Dritte Gruppe im Süden', '3番目のグループは南'), T('Serrés au sud, puis retour par la zone libérée (détour sur la diagonale Sud ↔ 1).', 'Pack south, then move into the freed area (go round on the South ↔ 1 diagonal).', 'Dicht gedrängt im Süden, dann zurück durch den freigewordenen Bereich (Umweg über die Diagonale Süd ↔ 1).', '南に固まり、その後、空いた範囲を通って戻る（南 ↔ 1の斜めを回り込む）。')],
];
const ajSteps = (first, ig, from, label) => [
  {
    t: first, from, draw: true,
    title: T(`${label.fr} : 1re vague`, `${label.en}: wave 1`, `${label.de}: Welle 1`, `${label.ja}：1回目の波`),
    what: T('Les cercles montrent trois groupes, dans un ordre variable. Le groupe se serre sur le repère du groupe qui apparaît en 3e (1, 4 ou Sud). Les trois vagues sont tracées.', 'The circles show three groups, in a variable order. The party packs onto the marker of the group appearing 3rd (1, 4 or South). All three waves are drawn.', 'Die Kreise zeigen drei Gruppen in wechselnder Reihenfolge. Die Gruppe drängt sich auf die Markierung der Gruppe, die als Dritte erscheint (1, 4 oder Süd). Alle drei Wellen sind eingezeichnet.', '円は3つのグループを順不同で示す。パーティは3番目に現れるグループのマーカー（1、4、または南）に固まる。3つの波すべてが描かれている。'),
    why: T('Un joueur pris dans un cercle meurt.', 'A player caught in a circle dies.', 'Ein Spieler, der in einem Kreis steht, stirbt.', '円に巻き込まれたプレイヤーは死亡する。'),
    zones: (c) => [...aj(c, first, ajName, 'danger'), ...aj(c, first + 2, T('2e vague', 'Second wave', 'Welle 2', '2回目の波'), 'next'), ...aj(c, first + 4, T('3e vague', 'Third wave', 'Welle 3', '3回目の波'), 'bait')],
    cases: ajCases,
    who: [[null, T('Serre le groupe sur le repère de la 3e vague.', 'Pack on the 3rd wave’s marker.', 'Drängt die Gruppe auf die Markierung der 3. Welle.', 'グループを3回目の波のマーカーに固める。')]],
  },
  {
    t: first + 2, draw: true,
    title: T(`${label.fr} : 2e vague`, `${label.en}: wave 2`, `${label.de}: Welle 2`, `${label.ja}：2回目の波`),
    what: T('Juste après la 1re vague, tout le monde court dans la zone qu’elle vient de libérer.', 'Right after wave 1, everyone runs into the area it just freed.', 'Direkt nach Welle 1 läuft alle in den Bereich, den sie gerade freigegeben hat.', '1回目の波の直後、全員がそれによって空いた範囲へ走る。'),
    zones: (c) => [...aj(c, first + 2, ajName, 'danger'), ...aj(c, first + 4, T('3e vague', 'Third wave', 'Welle 3', '3回目の波'), 'next')],
    who: [[null, T('Cours vers la zone libérée par la 1re vague.', 'Run into the area wave 1 freed.', 'Lauf in den Bereich, den Welle 1 freigegeben hat.', '1回目の波が空けた範囲へ走る。')]],
  },
  {
    t: first + 4, draw: true,
    title: T(`${label.fr} : 3e vague`, `${label.en}: wave 3`, `${label.de}: Welle 3`, `${label.ja}：3回目の波`),
    what: T('Le groupe est sur la zone de la 1re vague.', 'The party stands where wave 1 was.', 'Die Gruppe steht dort, wo Welle 1 war.', 'パーティは1回目の波があった場所に立つ。'),
    zones: (c) => aj(c, first + 4, ajName, 'danger'),
    who: [[null, T('Reste sur la zone libérée.', 'Stay on the freed area.', 'Auf dem freigewordenen Bereich bleiben.', '空いた範囲に留まる。')]],
  },
  {
    t: ig,
    title: T('Peines interdépendantes', 'Irresistible Grace', 'Irresistible Grace', 'Irresistible Grace'),
    what: T('Restez tous au même point sur la cible de la Grâce, dans la zone libérée par la première vague.', 'Stack directly on the Grace target in the spot cleared by the first wave.', 'Steht in der von der ersten Welle freigegebenen Fläche alle genau auf dem Ziel von Irresistible Grace.', '1波目が終わった場所で、全員がグレースの対象者にぴったり重なる。'),
    why: T('Tous les joueurs doivent être dans la zone.', 'Every player must be in the circle.', 'Alle Spieler müssen im Kreis sein.', '全プレイヤーが範囲内にいなければならない。'),
    zones: (c) => [c.circle(c.fx('IG', ig - 0.6, ig + 0.6)[0].pos, 6, 'stack', T('Peines interdépendantes (6 y)', 'Irresistible Grace (6 y)', 'Irresistible Grace (6 Yalm)', 'Irresistible Grace（6ヤルム）'))],
    who: [[graceTarget, T('Reste en place jusqu’à l’impact.', 'Hold still until the hit.', 'Bleib bis zum Einschlag stehen.', '着弾までその場を動かない。')], [null, T('Superpose-toi à la cible de la Grâce.', 'Stand directly on the Grace target.', 'Stell dich genau auf das Ziel von Irresistible Grace.', 'グレースの対象者と同じ位置に立つ。')]],
  },
];

export default [
  {
    key: 'final_word', phase: 4, slides: 'P4 1-6',
    title: T('Prononcé du jugement', 'Final Word', 'Strafzumessung', '確定判決'),
    intro: T('1 balise lumineuse, 1 balise sombre, 3 suiveurs lumière, 3 suiveurs ténèbres ; marche forcée de 20 y entre deux ordres (bouger ou ne pas bouger), puis les deux Visées optiques.', 'One light beacon, one dark beacon, three light and three dark followers; a 20 y forced march between two orders (move or hold still), then the two Optical Sights.', '1 Lichtbake, 1 Dunkelbake, 3 Lichtfolger, 3 Dunkelfolger; ein Zwangsmarsch von 20 Yalm zwischen zwei Befehlen (bewegen oder stillhalten), danach die beiden Visiere.', '光のビーコン1つ、闇のビーコン1つ、光の追従者3人、闇の追従者3人。2つの命令（動く、または静止する）の間に20ヤルムの強制行進があり、その後2つの照準。'),
    steps: [
      {
        t: 21.3, from: 10, draw: true,
        title: T('Placement et 1er ordre', 'Positions and first order', 'Aufstellung und 1. Befehl', '配置と1回目の命令'),
        what: T('La balise lumineuse va au nord contre le mur. La balise sombre se plante DANS le repère C. Tous les autres s’empilent au BORD du repère C, à côté d’elle. Ce run : 1er ordre « immobile ».', 'The light beacon goes north to the wall. The dark beacon plants INSIDE marker C. Everyone else stacks on the EDGE of C, next to it. This run: first order Stillness.', 'Die Lichtbake geht nach Norden an die Wand. Die Dunkelbake setzt sich IN Markierung C. Alle anderen stapeln sich am RAND von C, daneben. Dieser Lauf: erster Befehl Stillstand.', '光のビーコンは北の壁際へ行く。闇のビーコンはマーカーCの「中」に置く。残りは全員、Cの「縁」に、その隣へスタックする。このラン：1回目の命令は「静止」。'),
        why: orders,
        cases: [...finalCases, ...orderCases],
        who: [[null, T('Balise ou suiveur selon le tirage : voir les cas.', 'Beacon or follower by the draw: see the cases.', 'Beacon oder Folger je nach Auslosung: siehe die Fälle.', '抽選により、ビーコンか追従者：ケースを参照。')]],
      },
      {
        t: 25.5, draw: true,
        title: T('Marche forcée', 'Forced march', 'Zwangsmarsch', '強制行進'),
        what: T('Les suiveurs lumière marchent 20 y vers la balise lumineuse (ils s’arrêtent dessus s’ils sont plus près) ; les suiveurs ténèbres marchent 20 y à l’opposé de la balise sombre.', 'Light followers walk 20 y towards the light beacon (stopping on it if closer); dark followers walk 20 y away from the dark beacon.', 'Lichtfolger gehen 20 Yalm zur Lichtbake (sie bleiben darauf stehen, wenn sie näher sind); Dunkelfolger gehen 20 Yalm von der Dunkelbake weg.', '光の追従者は光のビーコンへ20ヤルム歩く（より近ければそこで止まる）。闇の追従者は闇のビーコンから20ヤルム離れる方向へ歩く。'),
        why: T('Lumière : partir à au moins 18 y de la balise. Ténèbres : à 5 y au plus. Sortir de l’arène tue.', 'Light: start at least 18 y from the beacon. Dark: 5 y at most. Marching out of the arena kills.', 'Licht: mindestens 18 Yalm von der Bake entfernt starten. Dunkel: höchstens 5 Yalm. Aus der Arena zu gehen tötet.', '光：ビーコンから少なくとも18ヤルム離れた位置から始める。闇：5ヤルム以内。アリーナの外へ出ると死亡する。'),
        zones: march,
        cases: finalCases,
        who: [[null, T('Laisse la marche se faire ; la balise ne bouge pas.', 'Let the march happen; the beacons stay put.', 'Lass den Marsch geschehen; die Baken bleiben stehen.', '行進に任せる。ビーコンは動かない。')]],
      },
      {
        t: 32.4, draw: true, individual: true,
        title: T('2e ordre', 'Second order', '2. Befehl', '2回目の命令'),
        what: T('Le second ordre est l’autre ; ce run : « bougez ».', 'The second order is the other one; this run: Motion.', 'Der zweite Befehl ist der andere; dieser Lauf: Bewegung.', '2回目の命令はもう一方。このラン：「行動」。'),
        why: orders,
        cases: orderCases,
        who: [[null, T('Applique l’ordre à la résolution.', 'Apply the order as it resolves.', 'Den Befehl bei der Auflösung umsetzen.', '解決の瞬間に命令を実行する。')]],
      },
      {
        t: 45.4, from: 36,
        title: T('Visée optique : stacks (deux groupes)', 'Optical Sight: stacks (two groups)', 'Visier: Stacks (zwei Gruppen)', '照準：スタック（2グループ）'),
        what: T('MT, H1, M1 et R1 à l’ouest. OT, H2, M2 et R2 à l’est. Si les deux marques sont du même côté, son flex (R1 ou M2) échange avec l’autre flex s’il est marqué. Sinon, le marqué le plus proche de l’autre côté fait cet échange. Les stacks et l’écartement peuvent arriver dans les deux ordres.', 'MT, H1, M1 and R1 west. OT, H2, M2 and R2 east. If both marks are on one side and its flex (R1 or M2) is marked, the two flexes swap. Otherwise the marked player nearest the other side swaps with that side’s flex. Stacks and spread can come in either order.', 'MT, H1, M1 und R1 im Westen. OT, H2, M2 und R2 im Osten. Sind beide Marker auf einer Seite und trägt deren Flex (R1 oder M2) einen davon, tauschen die beiden Flex-Spieler. Sonst tauscht der markierte Spieler, der der Gegenseite näher steht, mit deren Flex. Die Reihenfolge von Stack und Verteilung ist zufällig.', '西はMT、H1、D1、D3。東はST、H2、D2、D4。同じ側にマーカーが2つ付いたら、その側の調整役（D3かD2）にマーカーがあれば調整役同士で交代する。なければ反対側に近いマーカー対象者と反対側の調整役が交代。頭割りと散開の順番はランダム。'),
        why: T('4 joueurs au moins par stack ; deux stacks sur un même joueur = mort.', 'At least 4 players per stack; two stacks on one player = death.', 'Mindestens 4 Spieler pro Stack; zwei Stacks auf einem Spieler = Tod.', 'スタックごとに少なくとも4人；1人に2つのスタック＝死亡。'),
        zones: (c) => c.marked('stack', 45).map((r) => c.circle(c.p(r), 6, 'stack', stackName)),
        who: [
          [opticalWest, T('Dans cet exemple, superposez-vous à quatre à l’ouest.', 'In this example, stack all four together west.', 'In diesem Beispiel zu viert im Westen aufeinander stehen.', 'この例では西の4人で重なる。')],
          [null, T('Dans cet exemple, superposez-vous à quatre à l’est.', 'In this example, stack all four together east.', 'In diesem Beispiel zu viert im Osten aufeinander stehen.', 'この例では東の4人で重なる。')],
        ],
      },
      {
        t: 51.4,
        title: T('Visée optique : écartement', 'Optical Sight: spread', 'Visier: Verteilung', '照準：散開'),
        what: T('Places « horloge » à 10 y du centre : MT nord, R2 nord-est, H2 est, M2 sud-est, OT sud, M1 sud-ouest, H1 ouest, R1 nord-ouest.', 'Clock spots 10 y out: MT north, R2 north-east, H2 east, M2 south-east, OT south, M1 south-west, H1 west, R1 north-west.', 'Uhr-Positionen 10 Yalm vom Zentrum: MT Norden, R2 Nordosten, H2 Osten, M2 Südosten, OT Süden, M1 Südwesten, H1 Westen, R1 Nordwesten.', '時計の位置、中央から10ヤルム：MT北、D4北東、H2東、D2南東、ST南、D1南西、H1西、D3北西。'),
        why: T('Quiconque entre dans la zone d’un autre meurt.', 'Anyone inside another player’s circle dies.', 'Wer in den Kreis eines anderen Spielers gerät, stirbt.', '他のプレイヤーの範囲に入った者は死亡する。'),
        zones: spread,
        who: [
          ['t1', T('Nord.', 'North.', 'Norden.', '北。')], ['r2', T('Nord-est.', 'North-east.', 'Nordosten.', '北東。')], ['h2', T('Est.', 'East.', 'Osten.', '東。')], ['m2', T('Sud-est.', 'South-east.', 'Südosten.', '南東。')],
          ['t2', T('Sud.', 'South.', 'Süden.', '南。')], ['m1', T('Sud-ouest.', 'South-west.', 'Südwesten.', '南西。')], ['h1', T('Ouest.', 'West.', 'Westen.', '西。')], ['r1', T('Nord-ouest.', 'North-west.', 'Nordwesten.', '北西。')],
        ],
      },
    ],
  },
  {
    key: 'fate_calibration_alpha', phase: 4, slides: 'P4 7-8',
    title: T('Fate Calibration α', 'Fate Calibration α', 'Zukunftswahl α', '未来確定α'),
    intro: T('Suivez votre projection pour lire votre debuff (1 diffamation, 1 peine collective, 3 peines sévères, 3 rien), puis rejouez la scène. Les clones d’Alexander indiquent le Sacrement.', 'Follow your projection to read your debuff (1 Obloquy, 1 Shared Sentence, 3 Aggravated Assault, 3 nothing), then replay the scene. The Alexander clones show the Sacrament.', 'Folge deiner Projektion, um deinen Statuseffekt zu lesen (1 Ehrenurteil, 1 Kollektivstrafe, 3 erschwerte Strafen, 3 nichts), dann spiele die Szene nach. Die Alexander-Klone zeigen das Sakrament.', '自分の分身を追って自分のデバフを確認する（汚名1、集団罰1、加重罰3、なし3）。その後、場面を再現する。アレキサンダーの分身が十字の秘蹟を示す。'),
    steps: [
      {
        t: 80.2, from: 66, draw: true,
        title: T('La projection', 'The projection', 'Die Projektion', '投影'),
        what: T('Chacun suit son clone quelques yalms derrière : retenez son debuff, ses ordres « bouger / ne pas bouger » et le clone d’Alexander qui ne lance pas de Sacrement (le côté sûr).', 'Everyone follows their clone a few yalms behind: remember its debuff, its Motion / Stillness orders and the Alexander clone that does not cast Sacrament (the safe side).', 'Jeder folgt seinem Klon ein paar Yalm dahinter: Merke dir seinen Statuseffekt, seine Befehle „Bewegung / Stillstand“ und den Alexander-Klon, der kein Sakrament wirkt (die sichere Seite).', '全員が自分の分身の数ヤルム後ろについていく：分身のデバフ、「行動／静止」の命令、そして十字の秘蹟を唱えないアレキサンダーの分身（安全な側）を覚える。'),
        cases: [
          [T('Diffamation (1)', 'Obloquy (1)', 'Ehrenurteil (1)', '汚名（1）'), T('Tu iras sous le clone d’Alexander à l’autre bout.', 'You will go under the Alexander clone at the far end.', 'Du gehst unter den Alexander-Klon am anderen Ende.', '反対側の端にいるアレキサンダーの分身の下へ行く。')],
          [T('Peine collective (1)', 'Shared Sentence (1)', 'Kollektivstrafe (1)', '集団罰（1）'), T('À gauche (en regardant vers l’intérieur).', 'Left (looking into the arena).', 'Links (zur Arena-Mitte geschaut).', '左（アリーナの内側を向いて）。')],
          [T('Peine sévère (3)', 'Aggravated Assault (3)', 'Erschwerte Strafe (3)', '加重罰（3）'), T('À droite.', 'Right.', 'Rechts.', '右。')],
          [T('Rien (3)', 'Nothing (3)', 'Nichts (3)', 'なし（3）'), T('À gauche, avec la Peine collective.', 'Left, with the Shared Sentence.', 'Links, mit der Kollektivstrafe.', '左、集団罰と一緒に。')],
          ...orderCases,
        ],
        who: [[null, T('Suis ta projection et retiens ses mots.', 'Follow your projection and remember its words.', 'Folge deiner Projektion und merke dir ihre Worte.', '自分の投影を追い、その言葉を覚える。')]],
      },
      {
        t: 100.3, from: 90, draw: true,
        title: T('Résolution : Diffamation, Peine collective et Sacrements', 'Resolution: Obloquy, Shared Sentence and Sacraments', 'Auflösung: Ehrenurteil, Kollektivstrafe und Sakramente', '解決：汚名、集団罰、十字の秘蹟'),
        what: T('Le côté sûr du Sacrement trouvé : les Peines sévères vont à DROITE (en regardant vers l’intérieur), la Peine collective et les « rien » à GAUCHE, la diffamation SOUS le clone d’Alexander à l’autre bout. Les trois clones tirent leur croix, le quatrième est le côté sûr.', 'With the safe Sacrament side found: Aggravated Assaults go RIGHT (looking into the arena), Shared Sentence and nothings LEFT, Obloquy UNDER the Alexander clone at the far end. Three clones fire their cross; the fourth side is safe.', 'Mit der gefundenen sicheren Sakrament-Seite: Die erschwerten Strafen gehen nach RECHTS (zur Arena-Mitte geschaut), Kollektivstrafe und „nichts“ nach LINKS, das Ehrenurteil UNTER den Alexander-Klon am anderen Ende. Drei Klone feuern ihr Kreuz; die vierte Seite ist sicher.', '安全な十字の秘蹟の側が分かったら：加重罰は右（アリーナの内側を向いて）、集団罰と「なし」は左、汚名は反対側の端にいるアレキサンダーの分身の下。3体の分身が十字を放ち、4つ目の側が安全。'),
        why: T('La diffamation couvre 30 y : tout autre joueur dedans meurt. Peine collective : 3 joueurs au moins, aucun porteur de Peine sévère. Ne mourez pas à l’ordre bouger / immobile.', 'Obloquy covers 30 y: anyone else inside dies. Shared Sentence: 3 players at least, no Aggravated Assault holder. Do not die to the motion / stillness order.', 'Das Ehrenurteil deckt 30 Yalm ab: jeder andere darin stirbt. Kollektivstrafe: mindestens 3 Spieler, kein Träger der erschwerten Strafe. Stirb nicht am Bewegungs- / Stillstandsbefehl.', '汚名は30ヤルムを覆う：内部の他のプレイヤーは死亡する。集団罰：少なくとも3人、加重罰の持ち主は不可。行動／静止の命令で死なないこと。'),
        zones: (c) => [...sacraments(c, 100.5),
          c.circle(c.fx('OBLOQUY', 99.5, 100)[0].pos, 30, 'danger', T('Diffamation (30 y)', 'Obloquy (30 y)', 'Ehrenurteil (30 Yalm)', '汚名（30ヤルム）')),
          c.circle(c.fx('SOLIDARITY', 100.1, 100.6)[0].pos, 4, 'stack', T('Peine collective (4 y)', 'Shared Sentence (4 y)', 'Kollektivstrafe (4 Yalm)', '集団罰（4ヤルム）')),
          ...c.fx('SEVERITY', 100.6, 101.1)[0].targets.map((r) => c.circle(c.p(r), 1.5, 'bait', T('Peine sévère (1,5 y)', 'Aggravated Assault (1.5 y)', 'Erschwerte Strafe (1,5 Yalm)', '加重罰（1.5ヤルム）')))],
        cases: [
          [T('Diffamation', 'Obloquy', 'Ehrenurteil', '汚名'), T('Sous le clone à l’opposé, seul dans les 30 y.', 'Under the far clone, alone within 30 y.', 'Unter dem gegenüberliegenden Klon, allein innerhalb von 30 Yalm.', '反対側の分身の下、30ヤルム以内に一人で。')],
          [T('Peine collective et « rien »', 'Shared Sentence and nothing', 'Kollektivstrafe und „nichts“', '集団罰と「なし」'), T('À gauche, partagent la peine.', 'Left, sharing the sentence.', 'Links, das Urteil teilend.', '左、罰を分け合う。')],
          [T('Peine sévère', 'Aggravated Assault', 'Erschwerte Strafe', '加重罰'), T('À droite, hors de la Peine collective.', 'Right, out of the Shared Sentence.', 'Rechts, außerhalb der Kollektivstrafe.', '右、集団罰の外。')],
          [T('Côté sûr du Sacrement', 'Safe Sacrament side', 'Sichere Sakrament-Seite', '安全な十字の秘蹟の側'), T('Montré par la projection ; il change d’un tirage à l’autre, tout le montage suit.', 'Shown by the projection; it changes from draw to draw, the whole setup follows.', 'Durch die Projektion gezeigt; es ändert sich von Auslosung zu Auslosung, die ganze Aufstellung folgt.', '投影によって示される。抽選ごとに変わり、配置全体がそれに従う。')],
        ],
        who: [[null, T('Selon ton debuff : voir les cas.', 'By your debuff: see the cases.', 'Je nach deinem Statuseffekt: siehe die Fälle.', '自分のデバフによる：ケースを参照。')]],
      },
    ],
  },
  {
    key: 'fate_calibration_beta', phase: 4, slides: 'P4 9-16',
    title: T('Fate Calibration β', 'Fate Calibration β', 'Zukunftswahl β', '未来確定β'),
    intro: T('Suivez votre clone, prenez votre place de départ (zoom sur le repère 2), marche forcée, liens, stack et Bonds justiciers, puis stacks ou écartement, et le Sacrement en donut sous le bon clone.', 'Follow your clone, take your starting spot (zoom on marker 2), forced march, tethers, stack and J Jumps, then stacks or spread, and the donut Sacrament under the right clone.', 'Folge deinem Klon, nimm deinen Startplatz ein (Zoom auf Markierung 2), Zwangsmarsch, Verbindungen, Stack und J-Sprünge, dann Stacks oder Verteilung, und das Donut-Sakrament unter dem richtigen Klon.', '自分の分身を追い、開始位置（マーカー2にズーム）につく。強制行進、繋がり、スタックとジャスティスジャンプ、その後スタックか散開、そして正しい分身の下でのドーナツ型の十字の秘蹟。'),
    steps: [
      {
        t: 183, from: 172, draw: true, zoom: 'Two',
        title: T('Places de départ', 'Starting spots', 'Startplätze', '開始位置'),
        what: T('Suivez votre clone pour connaître votre debuff et regardez les clones d’Alexander (stacks ou écartement ensuite, point sûr du Sacrement : ouest, sud ou est), puis prenez votre place.', 'Follow your clone to learn your debuff and watch the Alexander clones (stacks or spread later, safe spot from Sacrament: west, south or east), then take your spot.', 'Folge deinem Klon, um deinen Statuseffekt zu erfahren, und beobachte die Alexander-Klone (später Stacks oder Verteilung, sicherer Punkt beim Sakrament: Westen, Süden oder Osten), dann nimm deinen Platz ein.', '自分の分身を追って自分のデバフを知り、アレキサンダーの分身を見る（その後はスタックか散開、十字の秘蹟の安全な位置は西・南・東）。その後、自分の位置につく。'),
        why: T('Si un joueur est mort à l’apparition des clones, il est ressuscité en lien long lumière ; deux ténèbres n’ont alors « rien » : celui dont le clone n’est pas près de la balise sombre est le vrai lien long sombre.', 'If someone is dead when the clones spawn, the revived player is light long; two darks then show nothing: the dark whose clone is not next to the dark beacon is the real dark long.', 'Ist jemand tot, wenn die Klone erscheinen, wird er als langer Lichtverbundener wiederbelebt; zwei Dunkle zeigen dann „nichts“: Derjenige Dunkle, dessen Klon nicht neben der Dunkelbake steht, ist der wahre lange Dunkle.', '分身が現れた時に死亡している者がいると、その者は光の長い繋がりとして蘇生される。その場合、闇の2人は「なし」になる：分身が闇のビーコンの隣にいない闇の者が本当の闇の長い繋がり。'),
        zones: (c) => {
          const [a, b] = c.has('house_arrest'), [x, y] = c.has('restraining_order');
          return [c.link(c.p(a), c.p(b), 'safe', T('Lien court (≤ 5 y)', 'Short tether (≤ 5 y)', 'Kurze Verbindung (≤ 5 Yalm)', '短い繋がり（5ヤルム以内）')), c.link(c.p(x), c.p(y), 'tether', T('Lien long (≥ 30 y)', 'Long tether (≥ 30 y)', 'Lange Verbindung (≥ 30 Yalm)', '長い繋がり（30ヤルム以上）'))];
        },
        cases: [
          [T('Balise lumineuse', 'Light beacon', 'Lichtbake', '光のビーコン'), T('Sur le point au sol au nord-ouest, près du repère A.', 'On the floor dot north-west, by marker A.', 'Auf dem Bodenpunkt im Nordwesten, bei Markierung A.', '北西の床の点、マーカーAの近く。')],
          [T('Balise sombre', 'Dark beacon', 'Dunkelbake', '闇のビーコン'), T('Dans le repère 2.', 'Inside marker 2.', 'In Markierung 2.', 'マーカー2の中。')],
          [T('Lien long sombre', 'Dark long tether', 'Lange dunkle Verbindung', '闇の長い繋がり'), T('Coin sud du repère 2.', 'Southern corner of marker 2.', 'Südliche Ecke von Markierung 2.', 'マーカー2の南の角。')],
          [T('Sombre « rien »', 'Dark nothing', 'Dunkel „nichts“', '闇の「なし」'), T('Bord ouest du repère 2.', 'West edge of marker 2.', 'Westlicher Rand von Markierung 2.', 'マーカー2の西の縁。')],
          [T('Lien court sombre', 'Dark short tether', 'Kurze dunkle Verbindung', '闇の短い繋がり'), T('Coin nord du repère 2.', 'Northern corner of marker 2.', 'Nördliche Ecke von Markierung 2.', 'マーカー2の北の角。')],
          [T('Lien court lumière', 'Light short tether', 'Kurze helle Verbindung', '光の短い繋がり'), T('Coin nord du repère 2.', 'Northern corner of marker 2.', 'Nördliche Ecke von Markierung 2.', 'マーカー2の北の角。')],
          [T('Lumière en lien long', 'Light long tether', 'Lange helle Verbindung', '光の長い繋がり'), T('Coin nord du repère 2 (avec les « papillons lumière »).', 'Northern corner of marker 2 (with the light moths).', 'Nördliche Ecke von Markierung 2 (mit den „Lichtmotten“).', 'マーカー2の北の角（「光の蛾」と一緒に）。')],
          [T('Lumière « rien »', 'Light nothing', 'Hell „nichts“', '光の「なし」'), T('Coin nord du repère 2.', 'Northern corner of marker 2.', 'Nördliche Ecke von Markierung 2.', 'マーカー2の北の角。')],
        ],
        who: [[null, T('Ta place dépend de ton clone : voir les cas.', 'Your spot depends on your clone: see the cases.', 'Dein Platz hängt von deinem Klon ab: siehe die Fälle.', '自分の位置は自分の分身による：ケースを参照。')]],
      },
      {
        t: 190.8, from: 183, draw: true, statusAt: 183,
        title: T('Après la marche : liens, stack et Bonds justiciers', 'After the march: tethers, stack and J Jumps', 'Nach dem Marsch: Verbindungen, Stack und J-Sprünge', '行進の後：繋がり、スタック、ジャスティスジャンプ'),
        what: T('Après la marche forcée, le « rien » sombre, le lien long sombre et la balise sombre avancent vers le mur pour appâter les Bonds justiciers des clones ; le reste se regroupe un instant au nord, où les liens se résolvent avec le stack.', 'After the forced march, dark nothing, dark long tether and dark beacon step to the wall to bait the clones’ J Jumps; the rest regroup briefly north, where the tethers resolve with the stack.', 'Nach dem Zwangsmarsch gehen das dunkle „nichts“, die lange dunkle Verbindung und die Dunkelbake an die Wand, um die J-Sprünge der Klone zu ködern; der Rest sammelt sich kurz im Norden, wo sich die Verbindungen mit dem Stack auflösen.', '強制行進の後、闇の「なし」、闇の長い繋がり、闇のビーコンが壁際へ進み、分身のジャスティスジャンプを誘導する。残りは一瞬北に集まり、そこで繋がりがスタックと共に解決する。'),
        why: T('Lien court : 5 y au plus. Lien long : environ 30 y. Chaque saut ne touche que son appât.', 'Short tether: 5 y at most. Long tether: about 30 y. Each jump hits only its bait.', 'Kurze Verbindung: höchstens 5 Yalm. Lange Verbindung: etwa 30 Yalm. Jeder Sprung trifft nur seinen Köder.', '短い繋がり：5ヤルム以内。長い繋がり：約30ヤルム。各ジャンプは自分の誘導にだけ当たる。'),
        zones: (c) => [c.circle(centroid(c, c.fx('SOLIDARITY', 189.6, 190)[0].targets), 4, 'stack', T('Peine collective (4 y)', 'Shared Sentence (4 y)', 'Kollektivstrafe (4 Yalm)', '集団罰（4ヤルム）')),
          ...c.fx('FCB_JJUMP', 190.6, 191).map((e) => c.circle(e.pos, 10, 'danger', T('Bond justicier (10 y)', 'J Jump (10 y)', 'J-Sprung (10 Yalm)', 'ジャスティスジャンプ（10ヤルム）')))],
        cases: [
          [T('Sombre « rien », lien long sombre, balise sombre', 'Dark nothing, dark long, dark beacon', 'Dunkel „nichts“, dunkle lange Verbindung, Dunkelbake', '闇の「なし」、闇の長い繋がり、闇のビーコン'), T('Chacun à son mur appâter un Bond justicier.', 'Each to a wall to bait a J Jump.', 'Jeder an eine Wand, um einen J-Sprung zu ködern.', 'それぞれが壁際へ行き、ジャスティスジャンプを一つ誘導する。')],
          [T('Les cinq autres', 'The other five', 'Die anderen fünf', 'その他の5人'), T('Se regroupent au nord, hors des sauts.', 'Regroup north, out of the jumps.', 'Im Norden sammeln, außerhalb der Sprünge.', '北に集まり、ジャンプの外にいる。')],
        ],
        who: [[null, T('Appât ou groupe selon ton clone : voir les cas.', 'Bait or group by your clone: see the cases.', 'Köder oder Gruppe je nach deinem Klon: siehe die Fälle.', '自分の分身による：誘導か集団か。ケースを参照。')]],
      },
      {
        t: 196.9, draw: true, statusAt: 183,
        title: T('Stacks ou écartement (ce run : stacks)', 'Stacks or spread (this run: stacks)', 'Stacks oder Verteilung (dieser Lauf: Stacks)', 'スタックか散開（このラン：スタック）'),
        what: T('Un seul des deux arrive, annoncé par le clone. Stacks (sur les balises) : la lumière au nord, les ténèbres au milieu. Écartement : les appâts du mur restent, les autres s’écartent sans se superposer en laissant les soigneurs au centre.', 'Only one of the two happens, as the clone showed. Stacks (on the beacons): light north, dark middle. Spread: the wall baiters stay, the others spread without overlapping, leaving room for healers in the middle.', 'Nur eines von beiden tritt ein, wie der Klon zeigte. Stacks (auf den Baken): Licht im Norden, Dunkel in der Mitte. Verteilung: die Köder an der Wand bleiben, die anderen verteilen sich ohne Überlappung und lassen den Heilern die Mitte frei.', '分身が示したとおり、どちらか一方だけが起きる。スタック（ビーコンの上）：光は北、闇は中央。散開：壁際の誘導役はそのまま、他の者は重ならずに散り、中央を回復役に空ける。'),
        why: T('Stack : 4 joueurs au moins.', 'Stack: 4 players at least.', 'Stack: mindestens 4 Spieler.', 'スタック：少なくとも4人。'),
        zones: (c) => c.fx('COL_REPRO', 196.6, 197.2).map((e) => c.circle(centroid(c, e.targets), 6, 'stack', stackName)),
        cases: [
          [T('Stacks, balise et suiveurs lumière', 'Stacks, light beacon and followers', 'Stacks, Lichtbake und Lichtfolger', 'スタック、光のビーコンと光の追従者'), T('Au nord.', 'North.', 'Im Norden.', '北。')],
          [T('Stacks, balise et suiveurs ténèbres', 'Stacks, dark beacon and followers', 'Stacks, Dunkelbake und Dunkelfolger', 'スタック、闇のビーコンと闇の追従者'), T('Au milieu.', 'Middle.', 'In der Mitte.', '中央。')],
          [T('Écartement', 'Spread', 'Verteilung', '散開'), T('Pas d’ordre fixe : ne vous recouvrez pas, laissez le centre aux soigneurs.', 'No set order: do not overlap, leave the middle to the healers.', 'Keine feste Reihenfolge: nicht überlappen, die Mitte den Heilern überlassen.', '決まった順番はない：重ならず、中央は回復役に空ける。')],
        ],
        who: [[null, T('Selon ta couleur : voir les cas.', 'By your colour: see the cases.', 'Je nach deiner Farbe: siehe die Fälle.', '自分の色による：ケースを参照。')]],
      },
      {
        t: 201.8, draw: true,
        title: T('Sacrement en donut', 'Donut Sacrament', 'Donut-Sakrament', 'ドーナツ型の十字の秘蹟'),
        what: T('Rejoignez tous le même point dans le donut, à 5 y du clone vers le centre de l’arène.', 'Stack together inside the donut, 5y from the clone towards the arena centre.', 'Steht im Donut alle auf einem Punkt, 5 Yalm vom Klon in Richtung Arenamitte.', 'ドーナツの内側で、分身から中央へ5mの位置に全員で重なる。'),
        why: T('Être à plus de 8 y du clone tue.', 'Being more than 8 y from the clone kills.', 'Mehr als 8 Yalm vom Klon entfernt zu sein, tötet.', '分身から8ヤルム超離れると死亡する。'),
        zones: (c) => [c.donut(c.fx('RADIANT', 201.5, 202.1)[0].pos, 8, 'danger', T('Sacrement rayonnant (sûr à moins de 8 y)', 'Radiant Sacrament (safe within 8 y)', 'Strahlendes Sakrament (sicher innerhalb von 8 Yalm)', '輝く十字の秘蹟（8ヤルム以内は安全）'))],
        cases: [
          [T('Clone sûr à l’ouest (ce run)', 'Safe clone west (this run)', 'Sicherer Klon im Westen (dieser Lauf)', '安全な分身は西（このラン）'), T('Tous à l’ouest.', 'Stack west.', 'Im Westen sammeln.', '西で集合。')],
          [T('Clone sûr au sud', 'Safe clone south', 'Sicherer Klon im Süden', '安全な分身は南'), T('Tous au sud.', 'Stack south.', 'Im Süden sammeln.', '南で集合。')],
          [T('Clone sûr à l’est', 'Safe clone east', 'Sicherer Klon im Osten', '安全な分身は東'), T('Tous à l’est.', 'Stack east.', 'Im Osten sammeln.', '東で集合。')],
        ],
        who: [[null, T('Si tu pars du mur opposé, utilise Sprint dès la fin de l’écartement.', 'If starting from the opposite wall, use Sprint as soon as the spread resolves.', 'Stehst du an der gegenüberliegenden Wand, nutze Sprint direkt nach der Verteilung.', '反対側の壁から移動する場合は散開の着弾直後にスプリント。')]],
      },
    ],
  },
  {
    key: 'almighty_judgment_1', phase: 4, slides: 'pack P4',
    title: T('Triangles 1', 'Trines 1', 'Dreiecke 1', 'トライン 1'),
    intro: T('Sentence divine : grille de triangles en trois vagues, puis un stack.', 'Almighty Judgment: a grid of trines in three waves, then a stack.', 'Göttliches Urteil: ein Gitter aus Dreiecken in drei Wellen, dann ein Stack.', '聖なる審判：3回の波で出る三角形の格子、その後スタック。'),
    steps: ajSteps(245.6, 250.7, 231, T('Triangles 1', 'Trines 1', 'Dreiecke 1', 'トライン 1')),
  },
  {
    key: 'almighty_judgment_2', phase: 4, slides: 'pack P4',
    title: T('Triangles 2', 'Trines 2', 'Dreiecke 2', 'トライン 2'),
    intro: T('Seconde Sentence divine, même principe.', 'Second Almighty Judgment, same principle.', 'Zweites Göttliches Urteil, gleiches Prinzip.', '2回目の聖なる審判、同じ原理。'),
    steps: ajSteps(287.3, 292.4, 273, T('Triangles 2', 'Trines 2', 'Dreiecke 2', 'トライン 2')),
  },
];
