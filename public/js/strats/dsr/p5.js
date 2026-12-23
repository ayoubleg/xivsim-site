// King Thordan II. Journal phase 6 follows the intermission. Times are local to Incarnation.
// LPDU Wrath 143466228734561, Death 655564591965561. See docs/tech/dsr-p5.md and the P5 pack.
import { T, ROLES, toward } from '../lib.js';
import { wallEye } from './gaze.js';

const phase = 6;
const center = [100, 100];
const all = (task) => [[null, task]];
const xy = ([x, z]) => [x, z];
const atAngle = ([x, z], a, r) => [x + r * Math.cos(a), z + r * Math.sin(a)];
const objects = (c, oid) => c.npcs.filter((n) => n.id.startsWith(oid + '#'));
const twisters = (c) => objects(c, '1E8910').map((n) => c.circle(n.at, 2, 'void', T('Tourbillon', 'Twister', 'Wirbelsturm', 'ツイスター')));

// Use the two different frames of the actual draw, even after the dragon or knight disappears.
const diveNorth = (c) => toward(center, c.fx('TWISTING_DIVE', 40, 41)[0].from);
const warrior = (c) => xy(c.fx('HEAVY_IMPACT_HIT1', 104, 105)[0].from);
const warNorth = (c) => toward(center, warrior(c));
const dive = T('Plongeon-trombe', 'Twisting Dive', 'Spiralschwinge', 'ツイスターダイブ');
const caut = T('Cautérisation', 'Cauterize', 'Kauterisieren', 'カータライズ');
const blue = T('Marque bleue', 'Blue marker', 'Blaue Markierung', '青マーカー');
const tethers = T('Liens', 'Tethers', 'Verbindungen', '線');
const others = T('Autres', 'Others', 'Übrige', 'それ以外');
const liquid = T('Paradis liquide', 'Liquid Heaven', 'Himmlisches Fluid', 'ヘブンリキッド');
const flare = T('Brasier de l’autel', 'Altar Flare', 'Altar-Flare', 'アルターフレア');
const lightning = T('Chaîne d’éclairs', 'Chain Lightning', 'Kettenblitz', 'チェインライトニング');
const doom = T('Glas', 'Doom', 'Verhängnis', '死の宣告あり');
const clean = T('Sans Glas', 'No Doom', 'Ohne Verhängnis', '死の宣告なし');
const quaga = T('Quaga ancien', 'Ancient Quaga', 'Seisga Antiqua', 'エンシェントクエイガ');
const heel = T('Estoc céleste', 'Heavenly Heel', 'Himmelsschritt', 'ヘヴンリーヒール');
const might = T('Puissance d’Ascalon', 'Ascalon’s Might', 'Macht von Askalon', 'アスカロンマイト');

const opening = {
  key: 'opening', phase, slides: 'LPDU · P5 Thordan II',
  title: T('Retour de Thordan et Œil du dragon', 'Incarnation and The Dragon’s Eye', 'Inkarnation und Das Drachenauge', 'インカーネーションと竜の眼'),
  intro: T('Après le sauvetage, Thordan revient au centre. Les deux dragons disparaissent avant ses premières attaques.', 'After the rescue, Thordan returns to the centre. Both dragons vanish before his first attacks.', 'Nach der Rettung kehrt Thordan in die Mitte zurück. Beide Drachen verschwinden vor seinen ersten Angriffen.', '救出後、中央にトールダンが出現。最初の通常攻撃の前に竜2体が消える。'),
  steps: [{
    t: 14.31,
    title: T('Placer Thordan', 'Set Thordan’s facing', 'Thordan ausrichten', 'ボスの向きを固定'),
    what: T('Gardez Thordan au centre, face au nord. Lorsque les Chevaliers de la Table ronde apparaissent, cherchez le dragon qui va plonger.', 'Hold Thordan in the centre facing north. When Knights of the Round begins, look for the diving dragon.', 'Haltet Thordan in der Mitte mit Blick nach Norden. Bei Ritter der Runde sucht ihr gleich den Drachen für die Spiralschwinge.', 'ボスを中央で北に向ける。ナイツ・オブ・ラウンドが来たらダイブする竜を探す準備。'),
    zones: (c) => [c.link(center, c.p('t1'), 'tether', T('Cible des attaques', 'Auto-attack target', 'Ziel der Auto-Angriffe', '通常攻撃の対象'))],
    who: [
      ['t1', T('Prends l’aggro au nord et encaisse les deux attaques.', 'Take aggro on the north side and take both autos.', 'Übernimm im Norden die Aggro und beide Auto-Angriffe.', '北で敵視を取り、通常攻撃を2回受ける。')],
      ['t2', T('Place-toi près du MT, côté nord-ouest.', 'Stand beside the MT on the north-west side.', 'Stell dich nordwestlich neben den MT.', '北西のMTの隣に立つ。')],
      [null, T('Soigneurs et DPS, superposez-vous au sud, derrière Thordan.', 'Healers and DPS stack on one spot south behind Thordan.', 'Heiler und DDs stehen gemeinsam auf einem Punkt im Süden hinter Thordan.', 'ヒーラーとDPSはボス背面の南で1か所に重なる。')],
    ],
  }],
};

// Both dragons lock their line on the marked player when their casts start. Read the resulting
// headings from the hits, not the dragons’ initial facing or the player’s later position.
const cautLines = (c, tone) => ['CAUTERIZE1', 'CAUTERIZE2'].map((name) => {
  const { from } = c.fx(name, 53, 54)[0];
  return c.rect(xy(from), (from[2] - 90) * Math.PI / 180, 48, 20, tone, caut);
});
const drops = (c) => [
  ...c.fx('LIQUID_HEAVEN', 47, 52).filter((e) => e.t <= c.t).map((e) => c.circle(e.pos, 6, 'water', liquid)),
  ...c.fx('ALTAR_FLARE_AOE', 51, 56).filter((e) => e.t - 3.97 <= c.t && c.t <= e.t).map((e) => c.circle(e.pos, 8, 'next', flare)),
];
const wrath = {
  key: 'wrath', phase, slides: 'LPDU · P5 Wrath of the Heavens',
  title: T('Colère d’azur', 'Wrath of the Heavens', 'Himmel des Zorns', '至天の陣：風槍'),
  intro: T('Le dragon encadré par deux chevaliers, Vedrfolnir, fixe le nord. Garde ce repère pour les liens et les cônes. Repère ensuite Grinnaux pour la fin du trio.', 'Vedrfolnir, the dragon flanked by two knights, sets north. Keep this frame for the tethers and cones. Then find Grinnaux for the end of the trio.', 'Vedrfölnir, der Drache zwischen zwei Rittern, bestimmt Norden. Behalte diese Ausrichtung für die Verbindungen und Kegel bei. Suche dann Grinnaux für das Ende des Trios.', '騎士2人に挟まれたヴェズルフェルニルを北とする。線と扇範囲の処理まではこの方角を使い、後半はグリノーを探す。'),
  steps: [
    {
      t: 40.5, north: diveNorth, draw: true, from: null,
      title: T('Croiser les deux liens', 'Cross the two tethers', 'Beide Verbindungen kreuzen', '線2本を交差させる'),
      why: T('Chaque charge fait 16 y de large. En les croisant, vous laissez l’est libre pour les cinq joueurs qui doivent aussi éviter le Bond de 24 y.', 'Each charge is 16y wide. Crossing them leaves the east side open for the five players who must also avoid the 24y leap.', 'Jeder Ansturm ist 16 Yalm breit. Kreuzt ihr sie, bleibt der Osten für die fünf Spieler frei, die auch dem Luftsprung mit 24 Yalm Radius ausweichen müssen.', '突進は幅16m。交差させると東側の5人が突進と半径24mのスカイワードリープを両方避けられる。'),
      what: T('Tendez les liens jusqu’au bord pour faire se croiser les charges au centre. Laisse vide l’axe nord-sud du plongeon et attends la disparition des liens avant de bouger.', 'Stretch the charges across the arena in an X. Leave the north–south dive lane clear and wait for the tethers to disappear before moving.', 'Zieht die beiden Anstürme als X über die Arena. Lasst die Nord-Süd-Bahn frei und bewegt euch erst, wenn die Verbindungen verschwinden.', '外周で線をX字に交差させる。南北のダイブ範囲を空け、線が消えてから動く。'),
      zones: (c) => [
        c.rect(xy(c.fx('TWISTING_DIVE', 40, 41)[0].from), center, 60, 10, 'danger', dive),
        ...c.fx('SPIRAL_PIERCE', 40, 41).flatMap(({ from, at }) => [
          c.rect(xy(from), xy(at[0]), 50, 16, 'next', T('Empalement tournoyant', 'Spiral Pierce', 'Spiralstich', 'スパイラルピアス')),
          c.link(xy(from), xy(at[0]), 'tether', tethers),
        ]),
        c.circle(c.fx('SKYWARD_LEAP_P5', 40, 41)[0].pos, 24, 'water', T('Bond céleste, rayon 24 y', 'Skyward Leap, 24y radius', 'Luftsprung, Radius 24 Yalm', 'スカイワードリープ、半径24m')),
      ],
      cases: [
        [tethers, T('Va à l’opposé de ton chevalier. S’il est au nord-est, va au sud-ouest. S’il est au nord-ouest, va au sud-est.', 'Go opposite your knight. Go south-west for the north-east knight or south-east for the north-west knight.', 'Geh deinem Ritter gegenüber an den Rand. Vom Nordosten geht es nach Südwesten, vom Nordwesten nach Südosten.', '自分の騎士の対角へ。北東の騎士なら南西、北西の騎士なら南東。')],
        [blue, T('Isole-toi au bord nord-ouest, plutôt côté ouest.', 'Stand alone at the north-west wall, towards west.', 'Geh allein an den nordwestlichen Rand, näher am Westen.', '北西の西寄り、外周で1人で受ける。')],
        [others, T('À cinq, répartissez-vous sur l’arc est, près du bord.', 'The other five fan out along the east edge.', 'Verteilt euch zu fünft am Ostrand.', '残り5人は東の外周に沿って散開。')],
      ],
      who: all(T('Lis ton lien ou ta marque bleue, puis vérifie aussi la foudre pour la fin du trio.', 'Check your tether or blue marker, then check for lightning for the end of the trio.', 'Prüfe Verbindung oder blaue Markierung und merke dir auch den Blitz für das Ende des Trios.', '線と青マーカーを確認し、後半の雷デバフも覚えておく。')),
    },
    {
      t: 42.8, north: diveNorth, draw: true, hide: ['1E8910'],
      title: T('Laisser les tourbillons derrière soi', 'Leave the twisters behind', 'Wirbelstürme zurücklassen', 'ツイスターを置いて離れる'),
      why: T('Le plongeon fixe les huit positions avant l’apparition des tourbillons. Si tu attends de voir le tien, tu risques de le déclencher.', 'The dive locks all eight spots before the twisters appear. Waiting to see yours can set it off.', 'Die Plätze stehen bereits beim Sturzflug fest. Wartest du auf den sichtbaren Wirbelsturm, kannst du ihn auslösen.', 'ダイブ時にツイスター8個の位置が確定する。見えてから動くと踏むおそれがある。'),
      what: T('Avance dès que les liens disparaissent. Les huit tourbillons restent au sol jusqu’aux cônes. Regarde où se trouvent Grinnaux et Charibert, face à face.', 'Move in as the tethers vanish. All eight twisters stay until the cones hit. Find Grinnaux and Charibert opposite one another.', 'Geh nach innen, sobald die Verbindungen verschwinden. Alle acht Wirbelstürme bleiben bis zu den Kegeln. Suche Grinnaux und Charibert, die sich gegenüberstehen.', '線が消えたらすぐ内側へ。8個のツイスターは扇範囲の着弾まで残る。向かい合うグリノーとシャリベルを探す。'),
      zones: twisters,
      cases: [
        [caut, T('Depuis l’est, pars vers le bord derrière Charibert, à l’opposé de Grinnaux.', 'Leave the east group and head for the wall behind Charibert, opposite Grinnaux.', 'Verlasse die Ostgruppe und geh zum Rand hinter Charibert, gegenüber von Grinnaux.', '東組から抜け、グリノーの反対側、シャリベルの後ろの外周へ。')],
        [T('Liens et bleu', 'Tethers and blue', 'Verbindungen und Blau', '線2人と青'), T('Les deux porteurs de lien rejoignent la marque bleue à l’ouest. Laissez de la place à chacun.', 'Both tether players join the blue marker on the west side. Leave room for all three.', 'Beide Spieler mit Verbindung gehen nach Westen zur blauen Markierung. Lasst Platz für alle drei.', '線の2人は青マーカーと同じ西側へ。3人で間隔を空ける。')],
        [others, T('Restez à quatre à l’est, un pas en avant de vos tourbillons.', 'Stay as four on the east side, one step in from your twisters.', 'Bleibt zu viert im Osten, einen Schritt vor euren Wirbelstürmen.', '残り4人は東側でツイスターから一歩内側へ。')],
      ],
      who: all(T('Quitte ta position du plongeon sans couper la trajectoire d’un voisin.', 'Leave your dive spot without crossing a neighbour’s path.', 'Verlasse deinen Platz, ohne den Weg deines Nachbarn zu kreuzen.', '隣の人の進路を横切らずにダイブ時の位置を離れる。')),
    },
    {
      t: 46.8, north: diveNorth, draw: true, hide: ['1E8910'],
      title: T('Huit cônes depuis le centre', 'Eight cones from the centre', 'Acht Kegel aus der Mitte', '中央から8方向の扇範囲'),
      what: T('Chaque joueur attire une Grâce d’Ascalon révélée de 30°. Garde ton angle jusqu’à l’impact, un peu après la fin de la barre.', 'Each player baits a 30° Ascalon’s Mercy Revealed cone. Hold your angle until the hit just after the cast bar ends.', 'Jeder Spieler lenkt einen 30°-Kegel von Askalons enthüllter Gnade. Halte den Winkel bis zum Treffer kurz nach dem Ende des Zauberbalkens.', '全員に30度の扇範囲が来る。詠唱が終わった直後の着弾まで自分の角度を維持。'),
      zones: (c) => [
        ...twisters(c),
        ...c.fx('ASCALONS_MERCY_REVEALED_AOE', 47, 48).map(({ from, at }) =>
          c.cone(xy(from), xy(at[0]), 30, 50, 'danger', T('Grâce d’Ascalon révélée', 'Ascalon’s Mercy Revealed', 'Askalons enthüllte Gnade', 'レベレーション・アスカロンメルシー'))),
      ],
      cases: [
        [caut, T('Reste au bord derrière Charibert jusqu’au début des deux Cautérisations.', 'Hold the wall behind Charibert until both Cauterize casts start.', 'Bleib am Rand hinter Charibert, bis beide Drachen Kauterisieren beginnen.', '両方のカータライズの詠唱開始までシャリベルの後ろで待機。')],
        [others, T('Trois à l’ouest et quatre à l’est. Écartez-vous en éventail sans reculer dans les tourbillons.', 'Three west and four east. Fan out without backing into twisters.', 'Drei im Westen, vier im Osten. Fächert euch auf, ohne in Wirbelstürme zurückzulaufen.', '西3人、東4人で扇状に散開。ツイスターまで下がらない。')],
      ],
      who: all(T('Ne t’aligne avec personne. Repère la première flaque à tes pieds dès le coup.', 'Keep your own angle and check for the first puddle underfoot as the hit lands.', 'Steh auf deiner eigenen Linie und achte beim Treffer auf die erste Fläche unter dir.', '他の人と一直線に並ばない。着弾時に足元の範囲を確認。')),
    },
    {
      t: 47.86, events: [27537], north: diveNorth, draw: true, hide: ['1EB684'],
      title: T('Fixer les charges des dragons', 'Lock both dragon dives', 'Die Drachen ausrichten', '竜2体の突進を誘導'),
      what: T('Les deux dragons visent la position du porteur de Cautérisation au début de leurs incantations. Les premières flaques se posent presque en même temps.', 'Both dragons aim at the Cauterize marker’s position as they start casting. The first puddles drop almost at the same time.', 'Beide Drachen zielen zu Zauberbeginn auf die Position der Kauterisieren-Markierung. Fast gleichzeitig erscheinen die ersten Flächen.', 'カータライズは詠唱開始時のマーカー対象者の位置に向かう。ほぼ同時に最初の床範囲が出る。'),
      zones: (c) => [...cautLines(c, 'next'), ...drops(c)],
      cases: [
        [caut, T('Attends le départ des barres, puis rentre au centre si tu n’as pas le Brasier.', 'Wait for the casts to start, then move to the centre if you have no Flare.', 'Warte auf den Zauberbeginn und geh ohne Flare danach zur Mitte.', '詠唱開始を確認。フレアがなければ中央へ。')],
        [T('Cautérisation + Brasier', 'Cauterize + Flare', 'Kauterisieren + Flare', 'カータライズ＋フレア'), T('Superpose les deux premiers Brasiers derrière Charibert, puis cours côté ouest pour les deux suivants.', 'Stack your first two Flares behind Charibert, then run towards the west group’s side for the last two.', 'Lege die ersten beiden Flares hinter Charibert übereinander. Laufe für die letzten beiden zur Westseite.', 'シャリベルの後ろにフレアを2枚重ね、残り2枚は西組の側へ走って捨てる。')],
        [others, T('Sans flaque à poser, rejoins le centre. Si une flaque te suit, reste à l’extérieur.', 'Move to the centre unless you are dropping puddles. If one follows you, stay outside.', 'Geh zur Mitte, sofern du keine Flächen ablegst. Verfolgt dich eine Fläche, bleib außen.', '床範囲の対象者は外周を維持。それ以外は中央に戻る。')],
      ],
      who: all(T('Vérifie tes deux contraintes avant de rentrer. Le même joueur peut attirer le Brasier et les dragons.', 'Check both assignments before moving in. The same player can bait Flare and the dragons.', 'Prüfe beide Aufgaben, bevor du nach innen gehst. Ein Spieler kann Flare und beide Drachen lenken.', 'フレアと竜の誘導は重複する。両方を確認してから戻る。')),
    },
    {
      t: 51.8, events: [27537], north: diveNorth, draw: true, hide: ['1EB684'],
      title: T('Compter les flaques', 'Count the drops', 'Flächen mitzählen', '床範囲の回数を数える'),
      what: T('Un joueur dépose cinq flaques persistantes, un autre attire quatre explosions retardées. Après la dernière pose, rejoignez Grinnaux par le côté libre.', 'One player drops five persistent puddles, another baits four delayed explosions. After the last drop, take the clear route to Grinnaux.', 'Ein Spieler legt fünf bleibende Flächen ab, ein anderer lenkt vier verzögerte Explosionen. Geht nach der letzten Ablage auf freiem Weg zu Grinnaux.', '1人に残る床範囲が5回、別の1人に遅れて爆発する範囲が4回。最後を捨てたら空いた側からグリノーへ。'),
      zones: (c) => [...drops(c), c.circle(c.fx('EMPTY_DIMENSION', 54, 55)[0].pos, 6, 'safe', T('Sous Grinnaux', 'Under Grinnaux', 'Unter Grinnaux', 'グリノーの足元'))],
      cases: [
        [liquid, T('Cours le long du bord est et maintiens les cinq flaques hors du trajet du groupe.', 'Run along the east edge, keeping all five puddles off the party’s route.', 'Laufe am Ostrand entlang und halte alle fünf Flächen aus dem Weg der Gruppe.', '東の外周を走り、味方の進路を避けて5枚を捨てる。')],
        [flare, T('Déplace-toi après chaque pose, sauf les deux premières en cas de double cible. Sors des cercles avant leur explosion.', 'Move after each drop, except the first two if also marked for Cauterize. Leave the circles before they explode.', 'Laufe nach jeder Ablage weiter, außer bei den ersten beiden mit Kauterisieren. Verlasse die Kreise vor der Explosion.', 'カータライズ重複時の最初の2枚を除き、1枚ごとに移動。爆発前に範囲から出る。')],
        [others, T('À six, superposez-vous au centre exact, puis partez vers Grinnaux après les dernières poses.', 'All six stack at the exact centre, then move towards Grinnaux after the last drops.', 'Steht zu sechst genau im Zentrum und geht nach den letzten Ablagen zu Grinnaux.', '6人は中央の1点に重なり、最後の床範囲が出たらグリノーへ。')],
      ],
      who: all(T('Garde le passage vers Grinnaux libre. Utilise Sprint si les flaques te suivent.', 'Keep the route to Grinnaux open. Sprint if puddles follow you.', 'Halte den Weg zu Grinnaux frei. Nutze Sprint, wenn du Flächen ablegst.', 'グリノーへの通り道を空ける。誘導役はスプリントを使う。')),
    },
    {
      t: 54.1, statusAt: 53.1, north: diveNorth, draw: true, hide: ['1EB684'],
      title: T('Deux éclairs derrière Grinnaux', 'Two lightning bursts behind Grinnaux', 'Zwei Blitze hinter Grinnaux', 'グリノーの後ろで雷を2つ処理'),
      what: T('Évite les deux charges, place-toi à moins de 6 y de Grinnaux et garde ta place jusqu’aux explosions de foudre. Le dernier Brasier frappe encore après le retour de Thordan.', 'Dodge both dives, get within 6y of Grinnaux and hold until lightning goes off. The last Flare still hits after Thordan returns.', 'Weiche beiden Anstürmen aus, geh bis auf 6 Yalm an Grinnaux heran und bleib bis zu den Blitzen stehen. Das letzte Flare trifft erst nach Thordans Rückkehr.', '突進2本を避け、グリノーから6m以内で雷の着弾まで待機。最後のフレアはトールダンが戻った後に爆発する。'),
      zones: (c) => [
        ...cautLines(c, 'danger'), ...drops(c),
        { ...c.donut(c.fx('EMPTY_DIMENSION', 54, 55)[0].pos, 6, 'danger', T('Vide dimensionnel', 'Empty Dimension', 'Dimension der Leere', 'エンプティディメンション')), outer: 70 },
        ...c.fx('CHAIN_LIGHTNING_AOE', 54, 55).map((e) => c.circle(e.pos, 5, 'bolt', lightning)),
      ],
      cases: [
        [lightning, T('Derrière Grinnaux, un à gauche et un à droite. Chaque éclair doit frapper son porteur seul.', 'One back left, one back right behind Grinnaux. Each burst must hit its holder alone.', 'Hinter Grinnaux einer links, einer rechts. Jeder Blitz darf nur den eigenen Träger treffen.', 'グリノーの背面で左右に1人ずつ。雷は必ず1人で受ける。')],
        [others, T('Superposez-vous à six devant Grinnaux, côté centre, à plus de 5 y des deux éclairs. Les deux porteurs vous rejoignent au même point après les explosions.', 'Stack as six on one spot in front of Grinnaux towards the centre, over 5y from both bursts. Both lightning players join that spot after the bursts.', 'Steht zu sechst auf einem Punkt vor Grinnaux zur Mitte hin, über 5 Yalm von beiden Blitzen entfernt. Danach kommen beide Blitzträger auf denselben Punkt.', '雷以外の6人はグリノーの正面、中央寄りで両方の雷から5m以上離れた1点に重なる。雷の2人も着弾後に同じ位置へ合流。')],
      ],
      who: all(T('Utilise la foudre reçue avant le plongeon pour choisir ton côté. Attends son explosion pour revenir.', 'Use the lightning assigned before the dive to choose your spot. Wait for the burst before regrouping.', 'Wähle deinen Platz nach dem Blitz vor der Spiralschwinge. Kehre erst nach der Explosion zurück.', 'ダイブ前に付いた雷の有無で位置を決める。爆発を確認してから合流。')),
    },
  ],
};

// The guide shows the pack's default MT WAR / OT GNB. The Mitsheet covers other pairs.
function tankSwap(second) {
  const [current, next] = second ? ['t2', 't1'] : ['t1', 't2'];
  const cleaves = second ? next : current, clear = second ? current : next;
  return {
    key: second ? 'quaga2' : 'quaga_heel', phase, slides: 'LPDU · P5 Thordan II',
    title: second
      ? T('Second Quaga et retour au MT', 'Second Quaga and swap back to MT', 'Zweites Seisga und Wechsel zurück zum MT', '2回目のクエイガとMTへの交代')
      : T('Quaga ancien et Holmgang', 'Ancient Quaga and Holmgang', 'Seisga Antiqua und Holmgang', 'エンシェントクエイガとホルムギャング'),
    intro: second
      ? T('Après les météores, l’OT reprend Thordan pour l’Estoc. Le WAR récupère ensuite le boss pour les trois cônes.', 'After meteors, OT takes Thordan for Heel. WAR then provokes for the cleaves.', 'Nach den Meteoren übernimmt OT für den Himmelsschritt. WAR spottet für die drei Hiebe.', '隕石後はSTがヒールを受け、戦士が挑発して3連撃を受ける。')
      : T('Le WAR prend l’Estoc et les trois cônes sous Holmgang. Sans WAR, échangez après l’Estoc, avec la priorité DRK, PLD, GNB pour le premier Estoc.', 'WAR uses Holmgang for Heel and the three cleaves. Without WAR, swap after Heel. First Heel priority is DRK, PLD, GNB.', 'WAR nimmt Himmelsschritt und drei Hiebe mit Holmgang. Ohne WAR nach dem Treffer wechseln. Priorität für den ersten Treffer ist DRK, PLD, GNB.', '戦士はホルムでヒールと3連撃を受ける。戦士なしは暗黒、ナイト、ガンブレの順で最初のヒールを受けて交代。'),
    steps: [
      {
        t: second ? 144.23 : 61.15, hide: ['1EB684'],
        title: quaga,
        what: T('Reprenez vos places de départ. Le Quaga touche les huit joueurs, puis Thordan attaque le tank qui a l’aggro.', 'Return to your starting spots. Quaga hits all eight, followed by an auto on the current tank.', 'Kehrt zu den Startpositionen zurück. Seisga trifft alle acht, dann folgt ein Auto-Angriff auf den aktiven Tank.', '初期位置に戻る。全体攻撃の後に敵視1位へ通常攻撃。'),
        zones: (c) => [c.circle(center, 21.5, 'danger', quaga)],
        who: [
          [current, T('Garde Thordan face au nord jusqu’à l’Estoc.', 'Keep Thordan facing north through Heel.', 'Halte Thordan bis zum Himmelsschritt nach Norden ausgerichtet.', 'ヘヴンリーヒールまでボスを北向きに維持。')],
          [next, second ? T('Replace-toi au nord près de l’autre tank et prépare Provocation.', 'Return north beside the other tank and prepare Provoke.', 'Geh nach Norden neben den anderen Tank und halte Herausforderung bereit.', '北の相方の横に戻り、挑発を準備。') : T('Laisse le WAR au nord, rejoins le groupe au sud.', 'Leave WAR north. Join the party south.', 'WAR bleibt im Norden. Geh zur Gruppe nach Süden.', '北は戦士に任せて南へ集合。')],
          ['healers', T('Remonte le groupe au sud, puis soigne le tank actif.', 'Top the party up south, then heal the active tank.', 'Heile die Gruppe im Süden hoch, danach den aktiven Tank.', '南で全体を戻し、続いて担当タンクを回復。')],
          ['dps', T('Rejoins les soigneurs au sud et aide à réduire les dégâts du Quaga.', 'Join the healers south and help mitigate Quaga.', 'Geh im Süden zu den Heilern und hilf, Seisga abzumildern.', '南でヒーラーに合流し、全体攻撃に軽減を合わせる。')],
        ],
      },
      {
        t: second ? 154.55 : 71.68,
        title: heel,
        why: T('L’Estoc réduit la résistance au tranchant. Pour garder les trois Puissances, l’invu doit durer jusqu’à la dernière.', 'Heel lowers slashing resistance. To keep all three Mights, invuln must cover the last hit.', 'Himmelsschritt senkt die Hiebresistenz. Unverwundbarkeit muss bis zum letzten Hieb reichen.', 'ヒールで斬耐性が低下する。3連撃まで受けるなら最後まで無敵を維持。'),
        what: second
          ? T('Échangez dès l’impact de l’Estoc.', 'Swap as Heel lands.', 'Beim Treffer wechseln.', 'ヒール着弾時に交代。')
          : T('Vers 1:10, le WAR active Holmgang juste avant l’impact et garde Thordan.', 'At about 1:10, WAR activates Holmgang just before impact and keeps Thordan.', 'Um 1:10 aktiviert WAR kurz vor dem Treffer Holmgang und behält Thordan.', '1:10頃、戦士が着弾直前にホルムを使い、タゲを維持する。'),
        zones: (c) => [c.link(center, c.p(current), 'danger', heel)],
        who: [
          [current, second ? T('Mitige l’Estoc puis cède l’aggro.', 'Mitigate Heel, then hand over.', 'Treffer abfangen und abgeben.', '軽減してから交代。') : T('Active Holmgang et garde le boss au nord.', 'Use Holmgang and hold north.', 'Holmgang nutzen und im Norden halten.', 'ホルムを使い北向きに維持。')],
          [next, second ? T('Provoque après l’Estoc.', 'Provoke after Heel.', 'Nach dem Treffer spotten.', 'ヒール後に挑発。') : T('Reste au sud et garde ta Provocation.', 'Stay south and hold Provoke.', 'Im Süden bleiben und Spott aufheben.', '南で挑発を温存。')],
          [null, T('Reste derrière le boss.', 'Stay behind the boss.', 'Hinter dem Boss bleiben.', '背面を維持。')],
        ],
      },
      {
        t: second ? 157.48 : 74.77,
        title: might,
        what: T('Les trois frappes en cône de 60° suivent le tank en tête d’aggro. Gardez le boss face au nord.', 'Three 60° cones follow the aggro holder. Keep the boss facing north.', 'Drei 60°-Kegel folgen dem Tank mit Aggro. Boss nach Norden halten.', 'ヘイト1位に60度の扇範囲が3回。北向きに維持。'),
        zones: (c) => [c.cone(center, c.p(cleaves), 60, 50, 'danger', might)],
        who: [
          [cleaves, T('Garde l’aggro et encaisse les cônes vers le nord.', 'Hold aggro and aim the cones north.', 'Halte die Aggro und richte die Kegel nach Norden.', '敵視を維持し、扇範囲を北に向ける。')],
          [clear, T('Évite les trois cônes au sud.', 'Stay south, clear of the cleaves.', 'Im Süden den Kegeln ausweichen.', '南で3連撃を避ける。')],
          [null, T('Reste au sud hors des trois cônes.', 'Stay south, clear of all three cones.', 'Bleib im Süden außerhalb aller drei Kegel.', '南側で扇範囲3回を避ける。')],
        ],
      },
      ...(second ? [{
        t: 164.7,
        title: T('Épargner Thordan', 'Spare Thordan', 'Thordan verschonen', 'トールダンを生かす'),
        what: T('À 3 % de PV, Thordan se rend. Cessez de frapper et préparez-vous à affronter les deux dragons. Le simulateur montre les trois Puissances, mais le groupe peut écourter la série en jeu.', 'Thordan surrenders at 3% HP. Stop attacking and prepare for the two dragons. Practice shows all three Might hits, but party damage can shorten the sequence in game.', 'Bei 3 % LP gibt Thordan auf. Stoppt eure Angriffe und bereitet euch auf die beiden Drachen vor. Die Übung zeigt alle drei Kegel, im Spiel kann der Schaden die Folge verkürzen.', '残りHP3％で降参。攻撃を止め、二竜に備える。練習ではマイト3回を再現するが、実戦では火力で短くなることもある。'),
        who: all(T('Interromps aussi tes attaques automatiques et attends la transition.', 'Stop auto-attacks too and wait for the transition.', 'Beende auch die Auto-Angriffe und warte auf den Übergang.', 'オートアタックも止めて次のフェーズを待つ。')),
      }] : []),
    ],
  };
}

// For Death, read the warrior, temporary ground actors and the four chains from this pull.
// A 6y ring is a band, not a second disc covering the area just vacated by the previous wave.
const ring = (c, n, tone = 'danger') => {
  const name = T('Impact violent ' + n, 'Heavy Impact ' + n, 'Heftiger Einschlag ' + n, 'ヘヴィインパクト' + n);
  return n === 1 ? c.circle(warrior(c), 6, tone, name) : { ...c.donut(warrior(c), 6 * (n - 1), tone, name), outer: 6 * n };
};
const deathLines = (c, tone) => [
  ['SPEAR_OF_THE_FURY_P5', 50, 10, T('Lance de la Conquérante', 'Spear of the Fury', 'Speer der Furie', 'スピア・オブ・ハルオーネ')],
  ['TWISTING_DIVE', 60, 10, dive], ['CAUTERIZE1', 48, 20, caut],
].map(([name, len, width, label]) => c.rect(xy(c.fx(name, 106, 107)[0].from), center, len, width, tone, label));
const cleanse = (c) => objects(c, '1EB685').map((n) => c.circle(n.at, 4, 'safe', T('Flaque de purification', 'Cleansing puddle', 'Reinigende Fläche', '死の宣告を解除する床')));
const chains = (c) => c.fight.reference.tethers.filter((e) => e.phase === phase && e.tether === 9)
  .map(({ src, tgt }) => c.link(c.p(src), c.p(tgt), 'tether', T('Chaînes à briser', 'Chains to break', 'Zu sprengende Ketten', '切る鎖')));

// Suppress the idle knights and the NPC icons of ground objects already drawn as areas.
const retired = ['3130', '3166', '3156', '3157', '313B', '315F', '313A'];
const symbolsHide = [...retired, '1EB685'];
// Read hit snapshots just before and during knockback. Linear interpolation between
// adjacent half-second frames would already put everyone partway to the wall.
const snapshot = (name) => (c) => {
  const { targets, at } = c.fx(name, 119, 120)[0];
  return Object.fromEntries(targets.map((r, i) => [r, xy(at[i])]));
};
const look = (c) => c.fx('DRAGONS_GAZE_AOE', 119, 120)[0].at.map((p) =>
  c.cone(xy(p), (p[2] - 90) * Math.PI / 180, 90, 4.5, 'bait', T('Regard du joueur', 'Player facing', 'Blickrichtung des Spielers', 'プレイヤーの視線')));
const jump = (c) => ROLES.map((r) => c.link(c.p(r), atAngle(c.p(r), toward(center, c.p(r)), 16), 'move',
  T('Recul de 16 y', '16y knockback', '16 Yalm Rückstoß', '16mノックバック')));
const outer = T('1 et 4', '1 and 4', '1 und 4', '1番・4番');
const inner = T('2 et 3', '2 and 3', '2 und 3', '2番・3番');
// Read the conga from the reference positions, counting each group independently.
const conga = (c) => {
  const east = warNorth(c) + Math.PI / 2;
  const doomed = c.has('doom', 97.4);
  const offset = (role) => {
    const [x, z] = c.p(role, 97.4);
    return (x - center[0]) * Math.cos(east) + (z - center[1]) * Math.sin(east);
  };
  let withDoom = 0, withoutDoom = 0;
  return Object.fromEntries([...ROLES].sort((a, b) => offset(a) - offset(b)).map((r) => [r, doomed.includes(r)
    ? { text: String(++withDoom), col: '#b8393d' } : { text: String(++withoutDoom), col: '#236eae' }]));
};
const death = {
  key: 'death', phase, slides: 'LPDU · P5 Death of the Heavens',
  title: T('Condamnation d’azur', 'Death of the Heavens', 'Himmel des Todes', '至天の陣：死刻'),
  intro: T('Le guerrier à la hache, Guerrique, devient le nord. Gardez cette orientation jusqu’au recul. Quatre joueurs reçoivent Glas, les quatre autres posent les flaques qui les sauveront.', 'The axe-wielding knight, Guerrique, becomes north. Keep this frame through the knockback. Four players get Doom, the other four drop the puddles that will save them.', 'Guerrique, der Ritter mit der Axt, bestimmt nun Norden. Behaltet diesen Bezug bis zum Rückstoß. Vier Spieler erhalten Verhängnis, die anderen vier legen die reinigenden Flächen ab.', '斧を持つ騎士ゲリックを北とし、ノックバックまでこの向きを使う。4人に死の宣告が付き、残る4人が解除用の床を置く。'),
  steps: [
    {
      t: 97.4, north: warNorth, draw: true, zoom: 'Center', disc: conga,
      title: T('Former la ligne face au guerrier', 'Line up facing the warrior', 'Zum Krieger ausrichten', '斧を北にして整列'),
      why: T('Les numéros du schéma donnent ton rang dans ton groupe. Les joueurs avec Glas sont en rouge et ceux sans Glas en bleu.', 'The diagram numbers show your rank within your group. Doom is red and no Doom is blue.', 'Die Zahlen im Bild zeigen den Platz in der eigenen Gruppe. Rot bedeutet Verhängnis, Blau kein Verhängnis.', '図の数字は各組内の順番。赤が宣告あり、青が宣告なし。'),
      what: T('Alignez-vous au centre, de gauche à droite face à Guerrique. L’ordre est libre. Une fois les quatre Glas visibles, comptez séparément les joueurs avec et sans Glas.', 'Form a line through the centre facing Guerrique. Any order works. Once all four Dooms appear, count the players with Doom and those without it separately from left to right.', 'Bildet eine Reihe durch die Mitte mit Blick zu Guerrique. Die Reihenfolge ist frei. Sobald alle vier Verhängnisse da sind, zählt mit und ohne Verhängnis getrennt von links nach rechts.', '中央でゲリックに向かって横一列に並ぶ。並び順は自由。宣告4人が確定したら、宣告あり・なしを別々に左から数える。'),
      zones: (c) => [c.link(atAngle(center, warNorth(c) - Math.PI / 2, 6), atAngle(center, warNorth(c) + Math.PI / 2, 6), 'split', T('Ligne de départ', 'Starting line', 'Startreihe', '整列位置'))],
      cases: [
        [outer, T('Tu occupes une position extérieure, à l’ouest pour le 1 et à l’est pour le 4.', 'You are an outer player. First goes west and fourth goes east.', 'Du bist außen. Platz 1 geht nach Westen, Platz 4 nach Osten.', '外組。1番は西、4番は東。')],
        [inner, T('Tu occupes une diagonale, côté ouest pour le 2 et côté est pour le 3.', 'You take a diagonal, on the west side for second and east for third.', 'Du nimmst eine Diagonale. Platz 2 bleibt westlich, Platz 3 östlich.', '内組。2番は西側、3番は東側の斜めへ。')],
      ],
      who: all(T('Regarde le guerrier et compte uniquement les joueurs de ton groupe à ta gauche.', 'Face the warrior and count only your own group to your left.', 'Schau zum Krieger und zähle links von dir nur deine eigene Gruppe.', 'ゲリックに向かって、自分と同じ組で左にいる人数を数える。')),
    },
    {
      t: 104.35, north: warNorth, draw: true, disc: conga,
      title: T('Huit positions entre les charges', 'Eight spots between dives', 'Acht Plätze zwischen den Anstürmen', '突進の隙間に8人散開'),
      what: T('Les trois charges traversent le centre au deuxième Impact violent. Rejoins ton secteur avant le premier impact et vérifie que tu es bien hors des trois couloirs.', 'Three dives cross the centre on the second Heavy Impact. Reach your sector before the first hit and make sure you are clear of all three lanes.', 'Beim zweiten Heftigen Einschlag kreuzen drei Anstürme die Mitte. Erreiche deinen Platz vor dem ersten Treffer und prüfe alle drei Bahnen.', 'ヘヴィインパクト2発目に突進3本が中央を通る。1発目までに担当位置へ移動し、3本とも避けられるか確認。'),
      zones: (c) => [ring(c, 1), ...deathLines(c, 'next')],
      cases: [
        [doom, T('De gauche à droite, ouest à mi-distance, nord-ouest au bord, nord-est au bord, est à mi-distance.', 'From left to right, west partway out, north-west wall, north-east wall, east partway out.', 'Von links nach rechts Westen auf halber Strecke, Nordwest- und Nordostrand, Osten auf halber Strecke.', '左から西の内側、北西外周、北東外周、東の内側。')],
        [clean, T('Au bord, de gauche à droite, ouest, sud-ouest, sud-est, est. Les deux joueurs à l’ouest et à l’est se placent derrière leur Glas.', 'At the wall from left to right, west, south-west, south-east, east. The west and east players stand farther out than their Dooms.', 'Am Rand von links nach rechts Westen, Südwesten, Südosten, Osten. Im Westen und Osten steht ihr weiter außen als die Spieler mit Verhängnis.', '左から西、南西、南東、東の外周。東西は宣告持ちより外側に立つ。')],
      ],
      who: all(T('Garde ton rang de la ligne. Les deux joueurs du même côté se décalent selon leur Glas.', 'Keep your rank from the line. Use Doom to pick your spot on that side.', 'Behalte deine Nummer aus der Reihe. Verhängnis bestimmt deinen Platz auf dieser Seite.', '整列時の順番を維持し、宣告の有無で位置を決める。')),
    },
    {
      t: 106.3, north: warNorth, draw: true, disc: conga,
      title: T('Pluie d’éclairs et deuxième impact', 'Lightning Storm and second hit', 'Blitzsturm und zweiter Einschlag', '百雷と2発目'),
      what: T('Tiens ta position pendant les charges et les huit cercles de foudre. Ces positions déterminent où apparaîtront les huit tourbillons et les quatre flaques de purification.', 'Hold still through the dives and eight lightning circles. These spots determine all eight twisters and the four cleansing puddles.', 'Bleib für die Anstürme und acht Blitzkreise stehen. Hier werden die acht Wirbelstürme und vier reinigenden Flächen festgelegt.', '突進と8人の百雷が着弾するまで位置を維持。この位置でツイスター8個と解除床4枚が決まる。'),
      zones: (c) => [
        ...deathLines(c, 'danger'), ring(c, 2),
        ...c.fx('LIGHTNING_STORM_AOE', 106, 107).map((e) => c.circle(e.pos, 5, 'bolt', T('Pluie d’éclairs', 'Lightning Storm', 'Blitzsturm', '百雷'))),
      ],
      cases: [
        [doom, T('Dès le passage des charges, avance dans la bande que vient de frapper le deuxième impact.', 'As the dives pass, move into the band just hit by the second wave.', 'Geh nach den Anstürmen in das gerade vom zweiten Einschlag getroffene Band.', '突進通過後、2発目が終わった帯に入る。')],
        [clean, T('Pose ta flaque au bord puis fais un pas de côté pour quitter le tourbillon. Attends avant de rentrer.', 'Drop your puddle at the edge, then sidestep the twister. Wait before moving in.', 'Lege deine Fläche am Rand ab und tritt seitlich aus dem Wirbelsturm. Warte mit dem Einlaufen.', '外周に解除床を置き、横にずれてツイスターを避ける。まだ中央には入らない。')],
      ],
      who: all(T('Laisse plus de 5 y entre toi et chaque voisin, puis quitte ton tourbillon sans traverser celui d’un autre.', 'Keep over 5y from every neighbour, then leave your twister without crossing another.', 'Halte über 5 Yalm Abstand zu allen anderen und weiche deinem Wirbelsturm aus, ohne einen anderen zu kreuzen.', '他の人から5m以上離れ、他人のツイスターを踏まずに自分の位置を離れる。')),
    },
    {
      t: 108.23, north: warNorth, draw: true, disc: conga, hide: ['1E8910'],
      title: T('Laisser passer le troisième anneau', 'Wait for ring three', 'Dritten Ring abwarten', '3発目を待つ'),
      what: T('Autour de Guerrique, chaque anneau frappe 6 y plus loin que le précédent. Pour rentrer, franchis sa limite juste après son explosion. Les tourbillons sont toujours actifs.', 'Each ring travels 6y farther from Guerrique. Step across its edge just after it hits. The twisters are still active.', 'Jeder Ring liegt 6 Yalm weiter von Guerrique entfernt. Überschreite den Rand direkt nach dem Treffer. Die Wirbelstürme sind noch aktiv.', 'ゲリックを中心に6mずつ範囲が広がる。着弾を見てからその内側に入る。ツイスターはまだ残っている。'),
      zones: (c) => [ring(c, 3), ...twisters(c)],
      cases: [
        [doom, T('Reste à l’intérieur du troisième anneau.', 'Stay inside the third ring’s inner edge.', 'Bleib innerhalb der inneren Grenze des dritten Rings.', '3発目の内側で待つ。')],
        [T('Sans Glas · 1 et 4', 'No Doom · 1 and 4', 'Ohne Verhängnis · 1 und 4', '宣告なし・1番と4番'), T('Rentre dès que le troisième anneau est passé.', 'Step in as soon as the third ring resolves.', 'Lauf direkt nach dem dritten Ring hinein.', '3発目の着弾直後に中へ。')],
        [T('Sans Glas · 2 et 3', 'No Doom · 2 and 3', 'Ohne Verhängnis · 2 und 3', '宣告なし・2番と3番'), T('Attends encore un anneau côté sud.', 'Wait one more ring on the south side.', 'Warte im Süden noch einen Ring ab.', '南側でもう1回待つ。')],
      ],
      who: all(T('Regarde les anneaux autour de Guerrique, même si tu te trouves au bord de l’arène.', 'Watch the rings around Guerrique, even from the arena edge.', 'Behalte auch vom Rand aus die Ringe um Guerrique im Blick.', '外周からもゲリック中心の円を確認。')),
    },
    {
      t: 110.02, north: warNorth, draw: true, disc: conga, hide: ['1E8910', '313B', '315F', '313A'],
      title: T('Rentrer après le quatrième anneau', 'Step in after ring four', 'Nach dem vierten Ring hinein', '4発目の後に入る'),
      what: T('Les deux derniers joueurs se glissent derrière le quatrième impact pour éviter le cinquième. Retrouve ensuite le centre sans traverser les tourbillons.', 'The last two step in behind the fourth wave to dodge the fifth. Return to the centre without crossing twisters.', 'Die letzten beiden laufen hinter dem vierten Einschlag hinein, um dem fünften auszuweichen. Geht dann zur Mitte, ohne Wirbelstürme zu berühren.', '残り2人は4発目の跡に入って5発目を避ける。ツイスターを踏まずに中央へ戻る。'),
      zones: (c) => [ring(c, 4), ring(c, 5, 'next'), ...twisters(c)],
      cases: [
        [T('Sud-ouest et sud-est', 'South-west and south-east', 'Südwesten und Südosten', '南西と南東'), T('Rentre immédiatement après le quatrième impact.', 'Step in immediately after the fourth hit.', 'Lauf direkt nach dem vierten Treffer hinein.', '4発目の着弾直後に内側へ。')],
        [others, T('Garde ton espace jusqu’au dernier anneau. Prépare le placement des symboles.', 'Hold your space through the last ring and prepare for the symbols.', 'Warte bis zum letzten Ring und bereite die Symbole vor.', '最後の円まで待ち、マーカー処理の準備。')],
      ],
      who: all(T('Avant de te regrouper, rappelle-toi si tu dois attirer un cercle.', 'Before regrouping, check whether you need to bait a circle.', 'Prüfe vor dem Sammeln, ob du einen Kreis anlocken musst.', '集合前に自分が丸誘導かを確認。')),
    },
    {
      t: 114.2, north: warNorth, draw: true, disc: conga, hide: retired,
      title: T('Réserver les deux cercles', 'Bait the two circles', 'Die beiden Kreise lenken', '丸2個を誘導'),
      what: T('Les deux Glas extérieurs restent à distance jusqu’à l’apparition des symboles. Les six autres se rapprochent d’abord du centre.', 'The two outer Dooms stay out until the symbols appear. The other six move close to the centre first.', 'Die beiden äußeren Spieler mit Verhängnis bleiben bis zu den Symbolen draußen. Die übrigen sechs gehen zuerst zur Mitte.', '宣告の外組2人はマーカーが出るまで離れて待つ。他の6人が先に中央へ。'),
      zones: (c) => c.near(center).slice(-2).map((r) => c.circle(c.p(r), 1.8, 'bait', T('Attirer le cercle', 'Circle bait', 'Kreis anlocken', '丸誘導'))),
      cases: [
        [T('Glas · 1 et 4', 'Doom · 1 and 4', 'Verhängnis · 1 und 4', '宣告あり・1番と4番'), T('Restez les deux plus éloignés du centre, chacun de votre côté.', 'Stay the two farthest from the centre, one on each side.', 'Bleibt auf euren Seiten am weitesten von der Mitte entfernt.', '左右に分かれ、中央から最も遠い2人を維持。')],
        [T('Glas · 2 et 3', 'Doom · 2 and 3', 'Verhängnis · 2 und 3', '宣告あり・2番と3番'), T('Ancrez-vous près du centre au sud-ouest et au sud-est.', 'Anchor close to the centre, south-west and south-east.', 'Bleibt nahe der Mitte im Südwesten und Südosten.', '中央付近の南西と南東で固定。')],
        [clean, T('Attends au nord du centre pour laisser les deux diagonales sud aux Glas.', 'Wait just north of centre to leave both southern diagonals for Doom.', 'Warte knapp nördlich der Mitte und lass beide südlichen Diagonalen für Verhängnis frei.', '中央の少し北で待機し、南の斜め2か所は宣告持ちに空ける。')],
      ],
      who: all(T('Conserve le nord du guerrier et distingue bien un cercle d’une croix avant de bouger.', 'Keep the warrior as north and tell circle from cross before moving.', 'Behalte den Krieger als Norden und unterscheide Kreis und Kreuz vor dem Loslaufen.', '斧を北のまま、丸とバツを見分けてから移動。')),
    },
    {
      t: 118.75, north: warNorth, draw: true, zoom: 'Center', hide: symbolsHide,
      title: T('Aligner les quatre paires', 'Line up the four pairs', 'Vier Paare ausrichten', '同じマーカー同士で対面'),
      what: T('Près du centre, chaque paire place Grinnaux exactement entre ses deux symboles. Les Glas gardent leurs points d’ancrage, les joueurs sans Glas s’adaptent.', 'Close to the centre, put Grinnaux directly between each pair of matching symbols. The Dooms anchor and the players without Doom adjust.', 'Stellt euch nahe der Mitte so auf, dass Grinnaux genau zwischen den gleichen Symbolen steht. Spieler mit Verhängnis bleiben fest, die anderen passen sich an.', '中央付近で同じマーカーがグリノーを挟んで向かい合う。宣告持ちは固定、宣告なしが調整。'),
      zones: (c) => [...cleanse(c), ...chains(c)],
      cases: [
        [T('○ Cercle', '○ Circle', '○ Kreis', '○ 丸'), T('Les deux Glas extérieurs rentrent sur l’axe ouest-est.', 'The two outer Dooms come in on the west–east axis.', 'Die äußeren beiden mit Verhängnis kommen auf der West-Ost-Achse hinein.', '外組の宣告2人が中央の西と東に入る。')],
        [T('□ Carré et △ triangle', '□ Square and △ triangle', '□ Quadrat und △ Dreieck', '□ 四角・△ 三角'), T('Glas au sud-ouest ou au sud-est, partenaire de même forme en face au nord-est ou au nord-ouest.', 'Doom anchors south-west or south-east. The matching partner takes the opposite diagonal, north-east or north-west.', 'Verhängnis bleibt im Südwesten oder Südosten. Das gleiche Symbol geht diagonal gegenüber in den Nordosten oder Nordwesten.', '宣告持ちは南西か南東で固定。相方は対角の北東か北西へ。')],
        [T('× Croix', '× Cross', '× Kreuz', '× バツ'), T('Partagez l’axe nord-sud. Celui qui est déjà le plus au nord y reste, l’autre passe au sud.', 'Split north and south. Whoever is already farther north stays north, the other moves south.', 'Teilt euch Nord und Süd. Wer weiter nördlich steht, bleibt dort, der andere geht nach Süden.', '南北に分かれる。より北の人が北に残り、もう1人は南へ。')],
      ],
      who: all(T('Vérifie que ta chaîne traverse le centre. Place-toi à deux ou trois yalms du milieu.', 'Check that your chain crosses the centre. Stand two or three yalms from the middle.', 'Prüfe, dass deine Kette durch die Mitte geht. Steh zwei bis drei Yalm vom Zentrum entfernt.', '鎖が中央を通ることを確認し、中心から2〜3mに立つ。')),
    },
    {
      t: 119.4, north: warNorth, draw: true, put: snapshot('FAITH_UNMOVING'), movers: [], hide: symbolsHide,
      labels: wallEye,
      title: T('Recul et double regard', 'Knockback and double gaze', 'Rückstoß und zwei Blicke', 'ノックバックと二つの視線'),
      what: T('Laisse Foi immuable te repousser de 16 y. Détourne ton regard de Thordan et de l’œil sur le mur avant le recul. Le regard se résout pendant le déplacement.', 'Let Faith Unmoving knock you back 16y. Face away from both Thordan and the eye on the wall before the push. The gaze resolves while you move.', 'Lass dich von Fester Glaube 16 Yalm zurückstoßen. Schau schon vor dem Rückstoß von Thordan und vom Auge an der Wand weg. Die Blicke wirken während der Bewegung.', 'フェイスアンムーブで16m飛ばされる。飛ばされる前にトールダンと外周の眼の両方から顔を背ける。移動中に視線判定が来る。'),
      zones: (c) => [...cleanse(c), ...jump(c)],
      cases: [
        [doom, T('Vise ta flaque blanche, en vert sur le schéma. Une flaque par personne.', 'Aim for your white puddle, shown in green. Use one per player.', 'Ziele auf deine weiße Fläche, im Bild grün. Eine Fläche pro Person.', '白い解除床に1人ずつ着地する。図では緑で表示。')],
        [clean, T('Vise ton secteur libre tout en restant dans l’axe de ton partenaire.', 'Aim for your open sector while staying in line with your partner.', 'Ziele in deinen freien Sektor und bleib auf der Linie mit deinem Partner.', '相方と一直線を保ったまま空いた方向へ飛ぶ。')],
      ],
      who: all(T('Laisse le recul briser la chaîne. Le pack exige 32 y entre partenaires avant la Flamme céleste.', 'Use the push to break the chain. The pack requires 32y between partners before Heavensflame.', 'Lass den Rückstoß die Kette sprengen. Das Paket verlangt vor Himmlische Flamme 32 Yalm zwischen den Partnern.', 'ノックバックで鎖を切る。シミュレーターではヘヴンフレイム前に相方と32m離れる。')),
    },
    {
      t: 119.62, events: [25553, 25554], draw: true, put: snapshot('DRAGONS_GAZE_AOE'), movers: [], hide: symbolsHide,
      labels: wallEye,
      title: T('Garder le regard détourné', 'Keep facing away', 'Blick abwenden', '視線を外し続ける'),
      what: T('Les éventails jaunes montrent où regardent les joueurs à l’impact. Sur ton pull, repère l’œil au mur et Thordan. Tous deux doivent rester hors de ton angle de vision de 90°.', 'The yellow fans show player facing when the gaze resolves. Locate the wall eye and Thordan on your pull. Keep both out of your forward 90° arc.', 'Die gelben Fächer zeigen die Blickrichtung der Spieler beim Treffer. Suche das Auge an der Wand und Thordan in deinem Versuch. Beide müssen außerhalb deines vorderen 90°-Winkels bleiben.', '黄色の扇は視線判定時の各プレイヤーの向き。自分の回で外周の眼とトールダンの位置を確認し、両方を正面90度の外に置く。'),
      zones: (c) => [...cleanse(c), ...look(c)],
      cases: [
        [T('Même côté', 'Same side', 'Gleiche Seite', '同じ側'), T('Tourne le dos aux deux sources.', 'Turn your back to both sources.', 'Dreh beiden Quellen den Rücken zu.', '両方に背を向ける。')],
        [T('Sources écartées', 'Sources far apart', 'Quellen weit auseinander', '反対側'), T('Regarde perpendiculairement à la ligne qui les relie, du côté qui les garde toutes les deux derrière toi.', 'Face perpendicular to the line joining the sources, choosing the side that keeps both behind you.', 'Schau quer zur Verbindungslinie, sodass beide Quellen hinter dir liegen.', '視線元を結ぶ線に対して垂直で、両方に背を向けられる方向を見る。')],
      ],
      who: all(T('Prévois ton orientation depuis ta position après le recul. Ne te retourne pas vers le centre trop tôt.', 'Plan your facing from your landing spot. Avoid turning back to the centre too early.', 'Plane deine Blickrichtung vom Landepunkt aus. Dreh dich nicht zu früh wieder zur Mitte.', '着地点を基準に向きを決める。早く中央に向き直らない。')),
    },
    {
      t: 121.98, events: [25311, 1002976], north: warNorth, draw: true, from: 118.75, hide: symbolsHide,
      title: T('Purifier les quatre Glas', 'Cleanse all four Dooms', 'Alle vier Verhängnisse reinigen', '死の宣告を4人とも解除'),
      what: T('À l’atterrissage, vérifie que le Glas et la chaîne ont disparu. Reste écarté jusqu’aux huit Flammes célestes de 10 y.', 'On landing, check that Doom and the chain are gone. Stay spread through all eight 10y Heavensflames.', 'Prüfe nach der Landung, ob Verhängnis und Kette verschwunden sind. Bleibt für die acht Himmlischen Flammen mit 10 Yalm Radius verteilt.', '着地後に宣告と鎖が消えたか確認。全員に来る半径10mのヘヴンフレイムまで散開を維持。'),
      zones: (c) => c.fx('HEAVENSFLAME_AOE', 121, 123).map((e) => c.circle(e.pos, 10, 'danger', T('Flamme céleste', 'Heavensflame', 'Himmlische Flamme', 'ヘヴンフレイム'))),
      cases: [
        [doom, T('Si le Glas persiste, entre vite dans la flaque la plus proche. Une flaque ne sauve qu’un joueur.', 'If Doom remains, step into the nearest puddle immediately. Each puddle saves only one player.', 'Falls Verhängnis bleibt, geh sofort in die nächste Fläche. Jede rettet nur einen Spieler.', '宣告が残っていたらすぐ最寄りの解除床へ。1枚で解除できるのは1人。')],
        [clean, T('Garde ton secteur libre pour laisser aux Glas une marge de correction.', 'Stay in your own sector to give the Dooms room to adjust.', 'Bleib in deinem Sektor, damit die Spieler mit Verhängnis Platz zum Korrigieren haben.', '宣告持ちが微調整できるよう、自分の方向を維持。')],
      ],
      who: all(T('Attends la fin de la Flamme avant de quitter ton secteur.', 'Wait for Heavensflame to hit before leaving your sector.', 'Verlasse deinen Sektor erst nach dem Treffer der Flamme.', 'ヘヴンフレイム着弾まで自分の場所を離れない。')),
    },
    {
      t: 125, hide: [...retired, '315D', '1EB687'],
      title: T('Huit météores', 'Eight meteors', 'Acht Meteore', '隕石8個'),
      what: T('En jeu, détruisez les huit météores pour faire revenir Thordan. Dans le simulateur, ils disparaissent à temps fixe, sans calcul de dégâts.', 'In game, destroy all eight meteors to bring Thordan back. In practice, they disappear on a fixed timer without a damage check.', 'Zerstört im Spiel alle acht Meteore, damit Thordan zurückkehrt. In der Übung verschwinden sie nach einer festen Zeit ohne Schadensprüfung.', '実戦では隕石を8個すべて壊してトールダンを戻す。練習ではダメージ判定がなく、一定時間で消える。'),
      zones: (c) => objects(c, '3660').map((n) => c.circle(n.at, n.hitbox, 'bait', T('Météore', 'Meteor', 'Meteor', '隕石'))),
      who: [
        ['tanks', T('Reviens au nord du boss. L’OT reprend l’aggro avant l’Estoc.', 'Return north. OT takes aggro before Heel.', 'Zurück nach Norden. OT übernimmt vor dem Himmelsschritt.', '北に戻る。ヒール前にSTがタゲを取る。')],
        [null, T('Reviens au sud dès la disparition des météores pour le second Quaga.', 'Return south as soon as the meteors disappear for the second Quaga.', 'Kehre für das zweite Seisga nach Süden zurück, sobald die Meteore verschwinden.', '隕石が消えたら2回目のクエイガに備えて南に戻る。')],
      ],
    },
  ],
};

export default [opening, wrath, tankSwap(false), death, tankSwap(true)];
