// LPDU Easthogg. The drawings use the pack's resolved events (phase-local times).
// In particular, a jump and the tower it leaves can be on opposite sides.
import { T } from '../lib.js';
import { TOWER_RADIUS, WHEEL_RADIUS, waveTimes } from '../../dsr-placement.js';

const centre = [100, 100];
const origin = (e) => e.from.slice(0, 2);
const facing = (e) => (e.from[2] - 90) * Math.PI / 180;
const nearTime = (c, names, time) => {
  const ids = names.map((name) => c.fight.ids.action['AID_' + name]);
  return c.fight.reference.effects.filter((e) => e.phase === c.phase && Math.abs(e.t - time) < 0.2 && ids.includes(e.aid));
};

const jumpName = T('Saut individuel (5 y)', 'Solo jump (5y)', 'Einzelsprung (5 Yalm)', 'ジャンプ（半径5）');
const eyeName = T('Œil du tyran à cinq au nord', 'Five-player Eye of the Tyrant north', 'Auge des Tyrannen zu fünft im Norden', '北で5人頭割り');
const towerName = T('Une personne par tour (5 y)', 'One player per tower (5y)', 'Eine Person pro Turm (5 Yalm)', '塔は1人ずつ（半径5）');
const wheelEdge = (c) => ({ ...c.circle(centre, WHEEL_RADIUS, 'split',
  T('Limite du Rouage (8 y)', 'Wheel boundary (8y)', 'Grenze des Rads (8 Yalm)', '大車輪の境界（半径8）')), outline: true });
const oddRule = T(
  'Une tour à l’ouest, une à l’est et une au sud. La ligne blanche doit traverser chaque tour pour qu’on puisse la prendre dedans comme dehors.',
  'Drop one tower each west, east and south. The white line must cross every tower so it can be soaked from either side.',
  'Je ein Turm im Westen, Osten und Süden. Die weiße Linie muss jeden Turm schneiden, damit er von innen und außen erreichbar ist.',
  '西・東・南に塔を1本ずつ置く。内外どちらからでも踏めるよう、各塔が白い境界線をまたぐ位置に。');
const lineName = T('Geirskögul vers l’extérieur (largeur 8 y)', 'Geirskogul outwards (8y wide)', 'Geirskogul nach außen (8 Yalm breit)', 'ゲイルスコグルを外に誘導（幅8）');
const lanceName = T('Drachenlance (90°, 13 y)', 'Drachenlance (90°, 13y)', 'Drachenlanze (90°, 13 Yalm)', 'ドラッケンランス（90度、半径13）');
const numbers = (c) => Object.fromEntries([1, 2, 3].flatMap((n) => {
  const [sid] = c.fight.ids.status['jump' + n];
  return c.fight.reference.statuses.filter((s) => s.phase === c.phase && s.sid === sid)
    .map((s) => [s.tgt, { text: String(n), col: ['#b84224', '#2362ac', '#6840aa'][n - 1] }]);
}));
const byNumber = (a, b, d) => [a, b, d].map((text, i) => [T('N° ' + (i + 1), '#' + (i + 1), 'Nr. ' + (i + 1), (i + 1) + '番'), text]);
const jump = (c, time) => nearTime(c, ['DARK_HIGH_JUMP', 'DARK_SPINESHATTER_DIVE', 'DARK_ELUSIVE_JUMP'], time)
  .map((e) => c.circle(origin(e), 5, 'danger', jumpName));
const eye = (c, time) => c.circle(c.fx('EYE_OF_THE_TYRANT', time - 0.2, time + 0.2)[0].pos, 6, 'stack', eyeName);
const towers = (c, time) => c.fx('DARKDRAGON_DIVE', time - 0.2, time + 0.2)
  .map((e) => c.circle(origin(e), TOWER_RADIUS, 'safe', towerName));
// The cast starts before the drake turns. Read the direction of the hit.
const geir = (c, time) => c.fx('GEIRSKOGUL', time - 0.2, time + 0.2)
  .map((e) => c.rect(origin(e), facing(e), 62, 8, 'danger', lineName));
const lance = (c, time) => c.fx('DRACHENLANCE_AOE', time - 0.2, time + 0.2)
  .map((e) => c.cone(origin(e), facing(e), 90, 13, 'danger', lanceName));
const wheel = (c, time) => {
  const [e] = nearTime(c, ['LASHING_WHEEL', 'GNASHING_WHEEL'], time);
  return e.aid === c.fight.ids.action.AID_LASHING_WHEEL
    ? c.donut(centre, WHEEL_RADIUS, 'danger', T('Torsion · dedans', 'Lash · in', 'Beißen · rein', '邪尾・中へ'))
    : c.circle(centre, WHEEL_RADIUS, 'danger', T('Grincement · dehors', 'Gnash · out', 'Reißen · raus', '咬牙・外へ'));
};
const wheelCases = [
  [T('Grincement tordu', 'Gnash and Lash', 'Reißen und Beißen', '牙尾の連旋'),
    T('Dehors, puis dedans.', 'Out, then in.', 'Erst raus, dann rein.', '外→中。')],
  [T('Torsion grinçante', 'Lash and Gnash', 'Beißen und Reißen', '尾牙の連旋'),
    T('Dedans, puis dehors.', 'In, then out.', 'Erst rein, dann raus.', '中→外。')],
];
const swapEdge = T('Traverse le bord de la hitbox dès le premier impact. Reste du bon côté jusqu’au second.',
  'Cross the hitbox edge as soon as the first hit lands. Stay on that side until the second hit.',
  'Wechsle direkt nach dem ersten Treffer über den Rand des Zielkreises. Bleib dort bis zum zweiten Treffer.',
  '1発目を見てすぐターゲットサークルの境界を越え、2発目まで待つ。');
const bait = T('Si tu prends une tour, dépasse ensuite ton dragon de quelques pas vers le bord. Il vise le joueur le plus proche au début du cast.',
  'If you soak a tower, step past your dragon towards the wall. It targets the closest player as the cast starts.',
  'Nimmst du einen Turm, geh danach ein paar Schritte hinter deinen Drachen nach außen. Zu Zauberbeginn zielt er auf die nächste Person.',
  '塔を踏んだら竜の少し外側へ。詠唱開始時に竜から一番近い人が狙われる。');
const face = T('Si tu as une flèche, tourne-toi vers l’est juste avant ton saut et garde cette orientation jusqu’à l’impact.',
  'If you have an arrow, face east just before your jump and hold that facing through the hit.',
  'Mit Pfeil blickst du kurz vor deinem Sprung nach Osten und hältst die Blickrichtung bis zum Treffer.',
  '矢印持ちは自分のジャンプ直前に東を向き、着弾まで向きを固定。');
const arrowCases = [
  [T('↑ Avant', '↑ Forward', '↑ Vorwärts', '↑ 前方'), T('Pars de l’ouest. La tour apparaît à l’est.', 'Start west. Your tower appears east.', 'Starte im Westen. Dein Turm erscheint im Osten.', '西に立つ。塔は東に出る。')],
  [T('↓ Arrière', '↓ Backward', '↓ Rückwärts', '↓ 後方'), T('Pars de l’est. La tour apparaît à l’ouest.', 'Start east. Your tower appears west.', 'Starte im Osten. Dein Turm erscheint im Westen.', '東に立つ。塔は西に出る。')],
  [T('○ Sur place', '○ In place', '○ Am Platz', '○ その場'), T('La tour reste sous toi. Si les deux autres ont des flèches, prends le sud.', 'Your tower stays under you. Take south if the other two have arrows.', 'Dein Turm bleibt unter dir. Haben die anderen beiden Pfeile, nimm Süden.', '足元に塔が出る。同じ番号の他2人が矢印なら南へ。')],
];

const dive = {
  phase: 3, key: 'dive',
  title: T('Dragon déchu · Easthogg', 'Dive from Grace · Easthogg', 'Gefallener Drache · Easthogg', '堕天のドラゴンダイブ・Easthogg'),
  intro: T('Ton numéro fixe ton tour de saut, ta flèche déplace ta tour et ta place détermine quelle tour tu prendras ensuite. Les deux partages se font au nord.',
    'Your number sets your jump order, your arrow shifts the tower you drop and your spot determines which tower you soak. Both stacks are north.',
    'Die Nummer bestimmt die Sprungfolge, der Pfeil versetzt deinen Turm und dein Platz bestimmt, welchen Turm du übernimmst. Beide Stacks sind im Norden.',
    '番号でジャンプの順番、矢印で塔の出現位置、担当位置で踏む塔が決まる。頭割りは2回とも北。'),
  steps: [
    {
      t: 20.5, from: 16, draw: true, disc: numbers,
      title: T('Annonce ta place en t’y mettant', 'Claim your spot', 'Zeig deinen Platz', '立ち位置を宣言'),
      what: T('Lis ton numéro et laisse les autres voir ta position. Les flèches arrivent ensuite et ont priorité sur ce premier choix.',
        'Read your number and show your spot by standing there. The arrows appear next and take priority over this first choice.',
        'Lies deine Nummer und zeig durch deine Position, welchen Platz du nimmst. Die folgenden Pfeile haben Vorrang.',
        '番号を見て、まず立ち位置を示す。後から付く矢印を優先して調整する。'),
      who: [[null, T('Repère les joueurs de ton numéro. Gardez une personne par place.', 'Find the others with your number. Take one spot each.', 'Such deine Nummerngruppe. Besetzt jeden Platz genau einmal.', '同じ番号の人と重ならない位置を取る。')]],
      cases: byNumber(
        T('Au bord du cercle du boss, à l’ouest, au sud ou à l’est.', 'West, south or east near the boss’s hitbox edge.', 'Westen, Süden oder Osten nahe am Rand des Zielkreises.', 'ボスのターゲットサークル付近で西・南・東。'),
        T('Nord-ouest et nord-est, sur les diagonales du pont.', 'Northwest and northeast along the bridge diagonals.', 'Nordwesten und Nordosten an den Diagonalen der Brücke.', '橋の斜めの線に沿って北西・北東。'),
        T('Derrière les 1, plus loin du boss, à l’ouest, au sud ou à l’est.', 'Behind the 1s, farther from the boss, west, south or east.', 'Hinter den Einsen weiter außen im Westen, Süden oder Osten.', '1番の外側で西・南・東。')),
      zones: (c) => [wheelEdge(c)],
    },
    {
      t: 30.3, statusAt: 30.2, draw: true, disc: numbers,
      title: T('Les 1 sautent, cinq au nord', '1s jump, five north', 'Einsen springen, fünf im Norden', '1番ジャンプ、北で5人頭割り'),
      what: T('Les 1 sautent à l’ouest, à l’est et au sud. Les 2 et les 3 partagent l’Œil du tyran au nord et lisent le cast de Nidhogg.',
        'The 1s jump west, east and south. The 2s and 3s share Eye of the Tyrant north and read Nidhogg’s cast.',
        'Die Einsen springen im Westen, Osten und Süden. Zweien und Dreien teilen das Auge im Norden und lesen Nidhoggs Zauber.',
        '1番は西・東・南でジャンプ。2・3番は北でアイ・オブ・タイラントを頭割り。ニーズヘッグの詠唱も確認。'),
      why: T('La flèche décale la tour de 14 y depuis ton saut. Chaque tour doit traverser la ligne blanche pour rester prenable des deux côtés du Rouage. Si le trio n’a pas de flèches, gardez vos places.',
        'An arrow shifts the tower 14y from your jump. Each tower must cross the white line so it can be soaked on either side of the wheel. If nobody has arrows, keep your spots.',
        'Der Pfeil versetzt den Turm um 14 Yalm. Jeder Turm muss die weiße Linie schneiden, damit er von innen und außen erreichbar ist. Ohne Pfeile behaltet ihr eure Plätze.',
        '矢印があれば足元から14y先に塔が出る。内外どちらからでも踏めるよう、各塔を白線にまたがせる。3人とも矢印がなければ最初の位置を維持。'),
      who: [[null, face]], cases: arrowCases,
      zones: (c) => [...jump(c, 30.35), eye(c, 30.5), wheelEdge(c)],
    },
    {
      t: 33.9, draw: true, disc: numbers,
      title: T('Première roue', 'First wheel', 'Erstes Rad', '大車輪1回目'),
      what: T('Après le partage, les 3 s’alignent sur les tours à venir, les 1 et les 2 au nord. Le bord du cercle du boss sépare le dedans du dehors.',
        'After the stack, the 3s line up with their future towers. The 1s and 2s take north. Use the boss’s hitbox edge as the in/out boundary.',
        'Nach dem Stack richten sich die Dreien an ihren künftigen Türmen aus. Einsen und Zweien gehen nach Norden. Der Rand des Zielkreises trennt innen und außen.',
        '頭割り後、3番は担当の塔と同じ方向、1・2番は北へ。ボスのターゲットサークルを目印に内外を判断する。'),
      who: [[null, swapEdge]], cases: wheelCases,
      zones: (c) => [wheel(c, 33.92)],
    },
    {
      t: 36.93, events: [26385, 26395], draw: true, disc: numbers,
      title: T('Les 3 prennent les tours des 1', '3s soak the 1s’ towers', 'Dreien nehmen die Türme der Einsen', '3番が1番の塔を踏む'),
      what: T('La deuxième roue tombe juste après les tours. Prends la partie sûre de ta tour et attends le second impact avant de ressortir.',
        'The second wheel lands just after the towers. Take the safe edge of your tower and wait for the second hit before moving out.',
        'Das zweite Rad trifft direkt nach den Türmen. Nimm die sichere Seite deines Turms und warte auf den zweiten Treffer, bevor du nach außen gehst.',
        '塔の直後に大車輪の2発目。内外に合わせて塔の安全な側を踏み、2発目を待って外へ出る。'),
      who: [[null, bait]],
      cases: byNumber(
        T('Reste au nord et mémorise ton côté de départ.', 'Stay north and remember your starting side.', 'Bleib im Norden und merke dir deine Startseite.', '北に残り、自分のジャンプ位置を覚える。'),
        T('Pars vers ta diagonale nord après la roue.', 'Head to your northern diagonal after the wheel.', 'Geh nach dem Rad auf deine nördliche Diagonale.', '大車輪の後に北西・北東へ。'),
        T('Prends la tour de ton côté de saut, puis oriente ta ligne vers l’extérieur.', 'Soak on your own jump side, then bait your line out.', 'Nimm den Turm auf deiner Sprungseite und lenke die Linie nach außen.', '自分が跳ぶ方向の塔を踏み、直線を外に向ける。')),
      why: oddRule,
      zones: (c) => [wheel(c, 37.05), ...towers(c, waveTimes[0]), wheelEdge(c)],
    },
    {
      t: 40.3, draw: true, disc: numbers,
      title: T('Saut des 2 sur les diagonales', '2s jump on the diagonals', 'Zweien springen auf den Diagonalen', '2番は北西・北東でジャンプ'),
      what: T('Les 3 fixent les trois lignes vers l’extérieur. Les 2 sautent au nord-ouest et au nord-est. Si vous avez des flèches, ↑ prend l’ouest et ↓ l’est.',
        'The 3s aim three lines outwards. The 2s jump northwest and northeast. With arrows, ↑ takes west and ↓ east.',
        'Die Dreien lenken drei Linien nach außen. Die Zweien springen im Nordwesten und Nordosten. Mit Pfeilen steht ↑ westlich und ↓ östlich.',
        '3番は直線3本を外に誘導。2番は北西・北東でジャンプ。矢印なら↑が西、↓が東。'),
      who: [[null, face]],
      cases: byNumber(
        T('Attends les sauts avant d’aller aux tours.', 'Wait for the jumps before going to the towers.', 'Warte die Sprünge ab, bevor du zu den Türmen gehst.', 'ジャンプを待ってから塔へ。'),
        T('Après le saut, reviens au nord entre les deux tours.', 'After jumping, return north between the two towers.', 'Geh nach dem Sprung zurück nach Norden zwischen die Türme.', 'ジャンプ後は北、塔の間へ戻る。'),
        T('Dès que les lignes sont fixées et les 2 ont sauté, retourne au nord.', 'Return north once the lines lock and the 2s have jumped.', 'Geh zurück nach Norden, sobald die Linien fixiert und die Zweien gesprungen sind.', '直線の向きが確定し2番が跳んだら北へ。')),
      zones: (c) => [...geir(c, 44.03), ...jump(c, 40.38)],
    },
    {
      t: 46.96, events: [26385, 26395], draw: true, disc: numbers,
      title: T('Un 1 de chaque côté du nord', 'One flank 1 on each side of north', 'Je eine Eins links und rechts von Norden', '東西の1番が北の塔へ'),
      what: T('Seuls les deux 1 qui ont sauté sur les flancs prennent ces tours. Garde ton côté de saut même si ta flèche a envoyé ta tour de l’autre côté.',
        'Only the two flank 1s take these towers. Use the side you jumped from even if your arrow sent your tower across.',
        'Nur die beiden seitlichen Einsen nehmen diese Türme. Entscheidend ist deine Absprungseite, auch wenn der Pfeil deinen Turm versetzt hat.',
        '東西で跳んだ1番だけが踏む。矢印で塔が反対側に出た場合も、自分が跳んだ側を担当する。'),
      who: [[null, bait]],
      cases: [
        [T('1 ouest / est', 'West / east 1', 'Eins West / Ost', '西・東の1番'), T('Nord-ouest / nord-est, puis attire la ligne en diagonale.', 'Northwest / northeast, then aim the line diagonally out.', 'Nordwesten / Nordosten, dann die Linie schräg nach außen lenken.', '北西・北東の塔を踏んで斜め外へ誘導。')],
        [T('1 sud et les 2', 'South 1 and both 2s', 'Eins Süd und beide Zweien', '南の1番と2番'), T('Reste au nord pour le prochain partage.', 'Stay north for the next stack.', 'Bleib für den nächsten Stack im Norden.', '次の頭割りまで北で待機。')],
        [T('Les 3', '3s', 'Dreien', '3番'), T('Reprends ta place de saut après ces tours.', 'Return to your jump spot after the towers.', 'Kehre nach den Türmen zu deinem Sprungplatz zurück.', '塔の後にジャンプ位置へ。')],
      ],
      why: T('Une tour au nord-ouest et une au nord-est. Il n’y a pas de Rouage pour cette paire.',
        'One tower northwest and one northeast. This pair has no wheel.',
        'Ein Turm im Nordwesten und einer im Nordosten. Bei diesem Paar gibt es kein Rad.',
        '北西と北東に1本ずつ。この2本には大車輪が重ならない。'),
      zones: (c) => towers(c, waveTimes[1]),
    },
    {
      t: 49.58, draw: true, disc: numbers,
      cases: [
        [T('1 des flancs', 'Flank 1s', 'Seitliche Einsen', '東西の1番'), T('Attends le début du cast avant de rentrer.', 'Wait for the cast to start before moving in.', 'Erst bei Zauberbeginn hineinlaufen.', '詠唱開始を待ってから中へ。')],
        [T('1 sud et les 2', 'South 1 and both 2s', 'Eins Süd und beide Zweien', '南の1番と2番'), T('Attends au nord.', 'Wait north.', 'Im Norden warten.', '北で待機。')],
        [T('Les 3', '3s', 'Dreien', '3番'), T('Prépare ton saut à l’ouest, au sud ou à l’est.', 'Prepare to jump west, south or east.', 'Den Sprung im Westen, Süden oder Osten vorbereiten.', '西・南・東でジャンプの準備。')],
      ],
      title: T('Fixe les deux lignes', 'Aim the two lines', 'Die beiden Linien ausrichten', '直線2本を誘導'),
      what: T('Les deux 1 des flancs attendent juste derrière leur tour. Dès que Geirskögul commence, ils rejoignent les trois joueurs au nord.',
        'The two flank 1s stand just beyond their towers. As soon as Geirskogul starts casting, they join the three players north.',
        'Die seitlichen Einsen stehen außen hinter ihrem Turm. Sobald Geirskogul beginnt, schließen sie sich den drei Personen im Norden an.',
        '東西の1番は塔の外側で待ち、ゲイルスコグル詠唱開始ですぐ北の3人に合流する。'),
      who: [[null, T('Laisse les deux diagonales libres pour les lignes. Relis le cast de Nidhogg.',
        'Leave the two diagonals clear for the lines. Read Nidhogg’s new cast.',
        'Lass die beiden Diagonalen für die Linien frei. Lies Nidhoggs neuen Zauber.',
        '北西・北東の直線を避け、次の連旋の詠唱を確認。')]],
      cases: [
        [T('1 des flancs', 'Flank 1s', 'Seitliche Einsen', '東西の1番'), T('Reviens vite au nord pour le partage.', 'Hurry back north for the stack.', 'Kehre für den Stack zügig nach Norden zurück.', '急いで北の頭割りに戻る。')],
        [T('1 sud et les 2', 'South 1 and both 2s', 'Eins Süd und beide Zweien', '南の1番と2番'), T('Attends les deux autres au nord.', 'Wait north for the other two.', 'Warte im Norden auf die anderen beiden.', '北で残りの2人を待つ。')],
        [T('Les 3', '3s', 'Dreien', '3番'), T('Vérifie ton orientation de saut.', 'Check your jump facing.', 'Prüfe deine Blickrichtung für den Sprung.', 'ジャンプの向きを確認。')],
      ],
      zones: (c) => geir(c, 54.08),
    },
    {
      // The flank 1s finish their return between the jump and the Eye at 51.99.
      t: 51.9, statusAt: 51.2, draw: true, disc: numbers,
      title: T('Les 3 sautent, cinq au nord', '3s jump, five north', 'Dreien springen, fünf im Norden', '3番ジャンプ、北で5人頭割り'),
      what: T('Les 3 reprennent leurs places ouest, sud et est. Les 1 et les 2 partagent l’Œil au nord avant de partir vers les dernières tours.',
        'The 3s take west, south and east again. The 1s and 2s share the Eye north before moving to the last towers.',
        'Die Dreien nehmen wieder Westen, Süden und Osten. Einsen und Zweien teilen das Auge im Norden, bevor sie zu den letzten Türmen gehen.',
        '3番は西・南・東に戻る。1・2番は北で頭割りを受けてから最後の塔へ。'),
      who: [[null, face]], cases: arrowCases,
      why: oddRule,
      zones: (c) => [...geir(c, 54.08), ...jump(c, 51.35), eye(c, 52.02), wheelEdge(c)],
    },
    {
      t: 55.41, draw: true, disc: numbers,
      title: T('Nouvelle roue, nouvel ordre possible', 'Read the new wheel order', 'Reihenfolge erneut prüfen', 'もう一度、内外を確認'),
      what: T('Le 1 du sud revient au sud. Les 2 descendent chacun sur leur flanc. Les cinq autres esquivent depuis le nord.',
        'The south 1 returns south. Each 2 moves down to their flank. The other five dodge from north.',
        'Die südliche Eins kehrt nach Süden zurück. Die Zweien gehen auf ihre jeweilige Flanke. Die anderen fünf weichen im Norden aus.',
        '南の1番は南へ戻り、2番は同じ側の真東・真西へ移動。残り5人は北で避ける。'),
      who: [[null, swapEdge]], cases: wheelCases,
      zones: (c) => [wheel(c, 55.43)],
    },
    {
      t: 57.95, events: [26385, 26395], draw: true, disc: numbers,
      title: T('Dernières tours à trois', 'Last three towers', 'Die letzten drei Türme', '最後の塔3本'),
      what: T('Prends le bord de la tour qui évite la deuxième roue. Ne cours vers l’extérieur qu’après la roue.',
        'Stand on the edge of the tower that avoids the second wheel. Wait for the wheel before running out.',
        'Nimm die Seite des Turms, die vor dem zweiten Rad schützt. Lauf erst nach dem Rad nach außen.',
        '大車輪2発目を避けられる側で塔を踏む。2発目の着弾を待ってから外へ。'),
      who: [[null, bait]],
      cases: [
        [T('1 sud', 'South 1', 'Eins Süd', '南の1番'), T('Tour sud, puis ligne au sud.', 'South tower, then line south.', 'Südturm, dann Linie nach Süden.', '南の塔から南に直線誘導。')],
        [T('2 ouest / est', 'West / east 2', 'Zwei West / Ost', '西・東の2番'), T('Tour de ton côté, puis ligne vers le bord.', 'Tower on your side, then line out.', 'Turm auf deiner Seite, dann Linie nach außen.', '担当側の塔から外に直線誘導。')],
        [T('Autres', 'Others', 'Übrige', 'その他'), T('Reste au nord sans entrer dans les tours.', 'Hold north, clear of the towers.', 'Bleib im Norden außerhalb der Türme.', '塔に入らず北で待機。')],
      ],
      zones: (c) => [wheel(c, 58.55), ...towers(c, waveTimes[2]), wheelEdge(c)],
    },
    {
      t: 64.95, from: 60.55,
      title: T('Lignes vers le bord, autos au nord', 'Lines out, autos north', 'Linien nach außen, Autos nach Norden', '直線は外、AAは北'),
      what: T('Les trois derniers preneurs de tour attirent Geirskögul vers le bord. Les autos de Nidhogg reprennent en ligne droite pendant ces casts.',
        'The last three soakers aim Geirskogul outwards. Nidhogg’s line autos resume during these casts.',
        'Die letzten drei Turmspieler lenken Geirskogul nach außen. Währenddessen beginnen Nidhoggs geradlinige Autoangriffe wieder.',
        '最後に塔を踏んだ3人が直線を外へ誘導。詠唱中にニーズヘッグの直線AAが再開する。'),
      who: [
        ['t1', T('Reviens plein nord pour les autos dès que les lignes sont fixées.', 'Go due north for autos once the lines lock.', 'Sobald die Linien feststehen, geh für die Autos direkt nach Norden.', '直線の向きが確定したら真北へ戻ってAAを受ける。')],
        [null, T('Si tu es au nord, décale-toi au nord-ouest. Laisse l’axe nord libre pour le MT.', 'If north, shift northwest. Keep due north clear for the MT.', 'Stehst du im Norden, weich nach Nordwesten aus. Halte den Norden für den MT frei.', '北にいる人は北西にずれ、真北をMTに空ける。')],
      ],
      zones: (c) => [...geir(c, 65.07), c.rect(centre, c.p('t1'), 60, 3, 'next', T('Autos du MT', 'MT autos', 'Autoangriffe auf den MT', 'MTへのAA'))],
    },
  ],
};

const firstLance = {
  phase: 3, key: 'lance',
  title: T('Première Drachenlance', 'First Drachenlance', 'Erste Drachenlanze', 'ドラッケンランス1回目'),
  intro: T('Le premier cône vise le tank qui a l’aggro. Nidhogg fixe son orientation au début du cast.',
    'The first cone aims at the tank with aggro. Nidhogg locks his facing at cast start.',
    'Der erste Kegel zielt auf den Tank mit Aggro. Nidhoggs Blickrichtung steht zu Zauberbeginn fest.',
    '1回目の扇範囲は敵視1位に向く。詠唱開始時に方向が確定する。'),
  steps: [
    {
      t: 67.1, from: 65.55,
      title: T('Oriente le cône au nord', 'Point the cone north', 'Kegel nach Norden lenken', '扇範囲を北へ'),
      what: T('Après les trois lignes, passe derrière Nidhogg en laissant le MT seul devant.',
        'After the three lines, move behind Nidhogg and leave the MT alone in front.',
        'Geh nach den drei Linien hinter Nidhogg. Nur der MT steht vor ihm.',
        '直線3本の後はMTだけ正面に残り、他はニーズヘッグの背面へ。'),
      who: [
        ['t1', T('Attends le début du cast au nord.', 'Wait north for cast start.', 'Warte im Norden auf den Zauberbeginn.', '詠唱開始まで北で待つ。')],
        [null, T('Passe au sud dès la fin des lignes.', 'Go south as soon as the lines resolve.', 'Geh direkt nach den Linien nach Süden.', '直線着弾後、すぐ南へ。')],
      ],
      zones: (c) => lance(c, 70.6),
    },
    {
      t: 70.55,
      title: T('Tous au sud', 'Everyone south', 'Alle in den Süden', '全員南へ'),
      what: T('Le MT traverse le boss. Attends que le cône disparaisse avant de partir vers les tours du nord.',
        'The MT crosses through the boss. Wait for the cone to clear before heading to the northern towers.',
        'Der MT läuft durch den Boss. Warte, bis der Kegel weg ist, bevor du zu den nördlichen Türmen läufst.',
        'MTもボスを通り抜ける。扇範囲が消えてから北の塔へ向かう。'),
      who: [
        ['t1', T('Rejoins le groupe derrière le boss dès le début du cast.', 'Join the party behind the boss at cast start.', 'Geh bei Zauberbeginn zur Gruppe hinter dem Boss.', '詠唱が始まったら背面のパーティに合流。')],
        [null, T('Reste derrière jusqu’à l’impact.', 'Stay behind through the hit.', 'Bleib bis zum Einschlag hinter dem Boss.', '着弾まで背面で待機。')],
      ],
      zones: (c) => lance(c, 70.6),
    },
  ],
};

const fourNames = [1, 2, 3, 4].map((n) => 'DARKDRAGON_DIVE' + n);
const four = (c) => nearTime(c, fourNames, 77.08);
const fourZones = (c) => four(c).map((e) => c.circle(origin(e), 5, 'stack',
  T('Nombre exact de joueurs par tour', 'Exact players per tower', 'Genaue Spielerzahl pro Turm', '塔の指定人数')));
const counts = (c) => four(c).map((e) => {
  const count = String(1 + fourNames.findIndex((key) => c.fight.ids.action['AID_' + key] === e.aid));
  const [x, y] = origin(e);
  return { at: [x, y + (y < 100 ? -5.7 : 6.8)], col: '#9ecdff', text: T(count, count, count, count) };
});
const soulHits = (c) => c.fx('SOUL_TETHER', 84, 84.25);
const initialLinks = (c) => soulHits(c).map((e) => {
  const first = c.fight.reference.tethers.find((link) => link.phase === c.phase && link.src === e.src && Math.abs(link.t - 77) < 0.2);
  return c.link(origin(e), c.p(first.tgt), 'tether', T('Premier porteur du lien', 'Initial tether holder', 'Erstes Verbindungsziel', '最初の線'));
});
const fourTowers = {
  phase: 3, key: 'towers4',
  title: T('Quatre tours et Bride de l’âme', 'Four towers and Soul Tether', 'Vier Türme und Seelenstrick', '4本の塔とソウルテザー'),
  intro: T('Commence en binômes dans les diagonales. Soigneurs et distants gardent leur tour. Tanks et mêlées ajustent selon le nombre de piliers.',
    'Start in pairs on the diagonals. Healers and ranged hold their towers. Tanks and melee adjust to the pillar count.',
    'Startet paarweise auf den Diagonalen. Heiler und Fernkämpfer halten ihren Turm. Tanks und Nahkämpfer passen sich der Säulenzahl an.',
    '斜め4方向にペアで散開。ヒーラーと遠隔は固定、タンクと近接は柱の数に合わせて移動する。'),
  steps: [
    {
      t: 72.1, from: 70.8,
      title: T('Repère ta tour de départ', 'Find your home tower', 'Finde deinen Ausgangsturm', '基本位置を確認'),
      what: T('Compte les piliers en allant vers ta diagonale. Chaque pilier représente une personne à placer dans le cercle.',
        'Count the pillars on the way to your diagonal. Each pillar calls for one player inside the circle.',
        'Zähle auf dem Weg zu deiner Diagonale die Säulen. Pro Säule muss eine Person im Kreis stehen.',
        '斜め方向へ移動しながら柱を数える。柱1本につき1人が円内に入る。'),
      who: [
        [['h1', 'm1'], T('Nord-ouest avec H1 et M1.', 'Northwest with H1 and M1.', 'Nordwesten mit H1 und M1.', 'H1・M1は北西。')],
        [['r1', 't1'], T('Nord-est avec R1 et MT.', 'Northeast with R1 and MT.', 'Nordosten mit R1 und MT.', 'R1・MTは北東。')],
        [['h2', 'm2'], T('Sud-est avec H2 et M2.', 'Southeast with H2 and M2.', 'Südosten mit H2 und M2.', 'H2・M2は南東。')],
        [['r2', 't2'], T('Sud-ouest avec R2 et OT.', 'Southwest with R2 and OT.', 'Südwesten mit R2 und OT.', 'R2・STは南西。')],
      ],
      zones: fourZones, labels: counts,
    },
    {
      t: 77.06, statusAt: 76.9,
      title: T('Complète les tours', 'Fill the towers', 'Türme auffüllen', '不足する塔へ移動'),
      what: T('Une tour à un pilier libère son tank ou sa mêlée. Pour compléter une tour, cherche d’abord dans le sens horaire, puis antihoraire, puis en face.',
        'A one-pillar tower frees its tank or melee. Look for an open spot clockwise first, then counterclockwise, then across.',
        'Ein Turm mit einer Säule gibt Tank oder Nahkämpfer frei. Suche zuerst im Uhrzeigersinn, dann dagegen, dann gegenüber nach einem freien Platz.',
        '柱1本の塔はタンクか近接が移動する。不足する塔を時計回り隣、反時計回り隣、対角の順で探す。'),
      who: [
        [['healers', 'ranged'], T('Reste dans ta tour, même avec un seul pilier. Repère ensuite le dragon qui donne un lien.', 'Stay in your tower even with one pillar. Then find the tethered drake.', 'Bleib auch bei einer Säule in deinem Turm. Such dann den Drachen mit der Verbindung.', '柱1本でも自分の塔に残る。その後、線を出す竜を確認。')],
        [['tanks', 'melee'], T('Reste si ta tour demande au moins deux personnes. Sinon, va compléter une tour à trois ou quatre.', 'Stay if your tower needs at least two players. Otherwise fill a three- or four-player tower.', 'Bleib, wenn dein Turm mindestens zwei braucht. Sonst fülle einen Dreier- oder Viererturm auf.', '自分の塔が2人以上なら残る。1人なら3人塔か4人塔を補う。')],
      ],
      zones: (c) => [...fourZones(c), ...initialLinks(c)], labels: counts,
    },
    {
      t: 79.72,
      title: T('Trois lignes et deux liens', 'Three lines and two tethers', 'Drei Linien und zwei Verbindungen', '直線3本と線2本'),
      what: T('Le dragon qui donne un lien ne tire pas. Les trois autres visent leur joueur le plus proche. Garde les lignes sur les diagonales et les points cardinaux libres pour passer les liens.',
        'The tethered drake does not fire. The other three target their nearest player. Keep lines on the diagonals and use cardinals for tether handoffs.',
        'Der Drache mit der Verbindung schießt nicht. Die anderen drei zielen auf die jeweils nächste Person. Lenkt die Linien diagonal und übergebt die Verbindungen an den Haupthimmelsrichtungen.',
        '線を出す竜以外の3体が最も近い人に直線攻撃。斜め外に誘導し、線の受け渡しは東西南北で行う。'),
      who: [
        ['t1', T('Coupe le lien de Nidhogg sous le boss.', 'Intercept Nidhogg’s tether beneath the boss.', 'Fange Nidhoggs Verbindung unter dem Boss ab.', 'ボスの真下でニーズヘッグの線を取る。')],
        ['t2', T('Va sous le dragon sans ligne pour lui prendre son lien.', 'Move under the drake without a line to intercept its tether.', 'Nimm die Verbindung unter dem Drachen ohne Linienangriff.', '直線攻撃のない竜の足元で線を取る。')],
        [['healers', 'ranged'], T('Attire la ligne depuis l’extérieur de ta tour. Si tu as le lien du dragon, apporte-le à un point cardinal dès qu’un allié peut reprendre ta ligne.', 'Bait outside your tower. If you have the drake tether, take it to a cardinal as soon as someone can cover your bait.', 'Lenke die Linie von außen. Hast du die Drachenverbindung, bring sie zu einer Haupthimmelsrichtung, sobald jemand deine Linie übernimmt.', '塔の外側で直線を誘導。竜の線が付いたら、誘導を交代でき次第、東西南北へ運ぶ。')],
        ['melee', T('Dégage la diagonale vers un point cardinal. Reprends la ligne si ton partenaire doit passer le lien du dragon.', 'Clear the diagonal by moving to a cardinal. Cover the bait if your partner needs to pass the drake tether.', 'Geh von der Diagonalen in eine Haupthimmelsrichtung. Übernimm die Linie, falls dein Partner die Drachenverbindung abgeben muss.', '東西南北へ移動。相方が竜の線を渡す場合は代わりに直線を誘導。')],
      ],
      zones: (c) => geir(c, 84.2),
    },
    {
      t: 84.1,
      title: T('Deux liens, deux invus avec WAR', 'Two tethers, two invulns with WAR', 'Mit WAR zweimal Unverwundbarkeit', '戦士ありは2人無敵'),
      what: T('Le MT prend le lien du boss et l’OT celui du dragon. Avec WAR, utilisez les deux invus au centre. Sans WAR, séparez les cercles et réservez l’invu au lien du dragon.',
        'MT takes the boss tether, OT the drake. With WAR use both invulns at centre. Without WAR separate the circles and invuln only the drake tether.',
        'MT nimmt die Boss-Verbindung, OT den Drachen. Mit WAR beide unverwundbar in der Mitte sammeln. Ohne WAR Kreise trennen und nur den Drachen mit Unverwundbarkeit nehmen.',
        'MTは本体、STは雑魚の線を取る。戦士ありは中央で2人無敵。戦士なしは円を離し、雑魚の線だけ無敵で受ける。'),
      who: [
        ['t1', T('Au centre, active ton invu avec WAR ou tes défensifs sans WAR. Repars au sud pour les autos.', 'At centre use invuln with WAR, regular cooldowns otherwise. Go south for autos.', 'In der Mitte mit WAR unverwundbar, sonst normale CDs nutzen. Für Autos nach Süden.', '中央で戦士ありは無敵、なしは軽減。次のAAは南へ。')],
        ['t2', T('Prends le lien avant de revenir au centre avec WAR. Sans WAR reste sous le dragon. Active ton invu dans les deux cas.', 'Secure the tether first. Return to mid with WAR, stay under the drake otherwise. Invuln either way.', 'Erst die Verbindung nehmen. Mit WAR zur Mitte, sonst beim Drachen bleiben. In beiden Fällen Unverwundbarkeit nutzen.', '線を取ってから、戦士ありは中央、なしは雑魚の下へ。どちらも無敵を使う。')],
        [null, T('Évite les deux cercles et les lignes des autres. Rejoins le nord après les impacts.', 'Avoid both circles and the other lines. Regroup north after the hits.', 'Meide beide Kreise und die Linien der anderen. Sammle dich danach im Norden.', '円範囲2つと他の人の直線を避け、着弾後は北に集合。')],
      ],
      zones: (c) => [...geir(c, 84.2), ...soulHits(c).map((e) => c.circle(e.pos, 5, 'tether',
        T('Bride de l’âme sur le tank (5 y)', 'Soul Tether on tank (5y)', 'Seelenstrick auf den Tank (5 Yalm)', 'タンクのソウルテザー（半径5）')))],
    },
  ],
};

const end = {
  phase: 3, key: 'end',
  title: T('Dernière Drachenlance et enrage', 'Last Drachenlance and enrage', 'Letzte Drachenlanze und Enrage', '最後のドラッケンランスと時間切れ'),
  intro: T('Après les tours, les autos partent au sud sur le MT. La dernière Drachenlance est toujours dirigée vers le sud.',
    'After the towers the MT takes autos south. The last Drachenlance always points south.',
    'Nach den Türmen nimmt der MT die Autoangriffe im Süden. Die letzte Drachenlanze zeigt immer nach Süden.',
    '塔の後のAAはMTが南で受ける。最後のドラッケンランスは必ず南向き。'),
  steps: [
    {
      t: 108.45, from: 103.1,
      title: T('Tous au nord avant le cône sud', 'Everyone north before the south cone', 'Alle vor dem Südkegel nach Norden', '南への扇範囲の前に全員北へ'),
      what: T('Le MT rejoint le groupe après la dernière auto. Reste au nord pour le cône, puis termine Nidhogg avant la fin de Chant pour l’avenir.',
        'The MT joins the group after the last auto. Stay north through the cone, then finish Nidhogg before Revenge of the Horde completes.',
        'Der MT kommt nach der letzten Autoattacke zur Gruppe. Bleib bis zum Kegel im Norden und besiege Nidhogg vor Ende von Rache der Horde.',
        '最後のAA後にMTも合流。北で扇範囲を避け、最期の咆哮の詠唱完了までにニーズヘッグを倒す。'),
      who: [
        ['t1', T('Traverse vers le nord dès la dernière auto.', 'Cross north after the last auto.', 'Lauf nach der letzten Autoattacke nach Norden.', '最後のAAを受けたら北へ。')],
        [null, T('Reste au nord jusqu’à la fin du cône.', 'Hold north until the cone clears.', 'Bleib im Norden, bis der Kegel vorbei ist.', '扇範囲の着弾まで北で待機。')],
      ],
      zones: (c) => lance(c, 108.48),
    },
  ],
};

export default [dive, firstLance, fourTowers, end];
