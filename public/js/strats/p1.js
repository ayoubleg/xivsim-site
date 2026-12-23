// P1 Living Liquid: the two things a pull is judged on (the Jagd Dolls and the cone baits, with the new north that
// places them). Sources: LPDU toolbox "Tea P1 LPDU" (slides 3-5, 7-9, 12-13), packs/tea/phases/p1 (rules, sizes of
// params.toml, TORNADO_BEARINGS) and strats/lpdu. Times: seconds in the phase, of the bots' reference run.
// Game names (Action, Status, BNpcName) in each language: the official ones of the game sheets (site/data game_names).
import { T, ROLES, toward } from './lib.js';

const LL = '2C47#0';
const TORNADOES_A = ['2C49#0', '2C49#1', '2C49#2'], TORNADOES_B = ['2C49#3', '2C49#4', '2C49#5'];
const DOLLS = ['2C4A#0', '2C4A#1', '2C4A#2', '2C4A#3'];
// The last stacked positions before dodging the visible cones.
const STACK_1 = 66.06, STACK_2 = 103.26;

// zones: sizes of phases/p1/params.toml
const present = (c, ids) => ids.filter((id) => c.npcs.some((n) => n.id === id));
const voids = (c, ids) => present(c, ids).map((id) => c.circle(c.n(id).at, 7.6, 'void', T('Zone de la tornade (7,6 y)', 'Tornado void zone (7.6 y)', 'Wirbelwind-Zone (7,6 Yalm)', '竜巻の範囲（7.6ヤルム）')));
/** Each tornado aims at the closest player when the cast starts; the cone then stays put (visible, then invisible). */
const tornadoCones = (c, ids, cast, tone, name) => ids.map((id) => {
  const n = c.n(id, cast);
  const target = c.near(n.at, cast)[0];
  return c.cone(n.at, c.p(target, cast), 30, 40, tone, name);
});
const waveName = T('Vague des tornades (cône 30°, visible puis invisible au même endroit)', 'Tornado wave (30° cone, visible then invisible on the same spot)', 'Wirbelwind-Welle (30°-Kegel, erst sichtbar, dann unsichtbar am selben Ort)', '竜巻の波（30°の扇形、見えた後に同じ場所で見えなくなる）');
/** The new relative north: the three tornadoes stand west, south and east of it, so it is the side without one. */
export const newNorth = (c, ids, tm) => {
  const at = ids.map((id) => c.n(id, tm).at);
  return Math.atan2(-at.reduce((s, p) => s + p[1] - 100, 0), -at.reduce((s, p) => s + p[0] - 100, 0));
};
const northRule = T('Le nouveau nord est le côté sans tornade : les trois Furies apparaissent à l’ouest, au sud et à l’est de ce nord (LPDU : « nouveau nord relatif à l’apparition des tornades »). Toutes les consignes « relatives » se lisent depuis lui.', 'The new north is the side without a tornado: the three Rages spawn west, south and east of it (LPDU: “new north relative to tornado spawns”). Every “relative” call is read from it.', 'Der neue Norden ist die Seite ohne Tornado: die drei Liquid Rages erscheinen westlich, südlich und östlich davon (LPDU: „neuer relativer Norden zur Erscheinung der Tornados“). Alle „relativen“ Anweisungen werden von ihm aus gelesen.', '新しい北は竜巻のない側だ。3体のリキッドレイジはその北の西・南・東に出現する（LPDU：「竜巻の出現に対する相対的な新しい北」）。「相対」の指示はすべてこの北から読む。');
/** Visible Protean Wave: one cone on each of the 8 players, aimed at the start of the cast. */
const proteanAll = (c, cast) => ROLES.map((r) => c.cone(c.n(LL).at, toward(c.n(LL, cast).at, c.p(r, cast)), 30, 40, 'danger', T('Vagues Protéennes (8 cônes de 30°)', 'Protean Waves (eight 30° cones)', 'Proteische Wellen (acht 30°-Kegel)', 'プロティアンウェイブ（30°の扇形8つ）')));
/** Invisible waves: the boss's fixed cone (its facing at the visible cast) and one on each of the 4 closest players. */
const proteanInvisible = (c, cast) => [
  c.cone(c.n(LL).at, c.n(LL, cast).face, 30, 40, 'bait', T('Cône fixe (face du boss)', 'Fixed cone (boss facing)', 'Fester Kegel (Blickrichtung des Bosses)', '固定の扇形（ボスの向き）')),
  ...c.near(c.n(LL).at).slice(0, 4).map((r) => c.cone(c.n(LL).at, c.p(r), 30, 40, 'danger', T('Cônes invisibles sur les 4 plus proches', 'Invisible cones on the 4 closest', 'Unsichtbare Kegel auf den 4 Nächsten', '4人の最寄りに見えない扇形'))),
];
const sluice = (c, hit) => c.fx('SLUICE', hit - 0.2, hit + 0.2).map((e) => c.circle(e.pos, 5, 'water', T('Flaques sur les 4 plus loin (5 y)', 'Puddles on the 4 farthest (5 y)', 'Lachen auf den 4 Entferntesten (5 Yalm)', '遠い4人の位置に水たまり（5ヤルム）')));
const sluiceNext = (c, hit) => sluice(c, hit).map((z) => ({ ...z, tone: 'next', name: T('Flaques à venir (5 y)', 'Puddles to come (5 y)', 'Kommende Lachen (5 Yalm)', 'これから出る水たまり（5ヤルム）') }));

const holders = (c) => c.near(c.n(LL).at).slice(0, 4);
const tethers = (c) => DOLLS.filter((id) => c.npcs.some((n) => n.id === id)).map((id) => c.link(c.n(id).at, c.p(c.fight.reference.tethers.find((x) => x.src === id).tgt), 'tether', T('Lien de poupée', 'Doll tether', 'Puppenverbindung', '人形との繋がり')));

/** First show the common bait positions, then the sideways dodge on its own card. */
function proteanBait(t, tornadoes, north) {
  return {
    t, from: null,
    title: T('Fixer les cônes en deux groupes', 'Bait the cones in two groups', 'Kegel in zwei Gruppen ködern', '2か所に重なって扇を誘導'),
    what: T('Repérez le côté sans tornade. Superposez-vous sur un seul point par groupe et attendez que les cônes apparaissent.',
      'Find the side without a tornado. Stack on one spot per group until the cones appear.',
      'Sucht die Seite ohne Wirbelwind. Bleibt pro Gruppe auf einem Punkt, bis die Kegel erscheinen.',
      '竜巻のない方角を北とし、扇が見えるまで各グループで1か所に重なる。'),
    north: (c) => newNorth(c, tornadoes),
    zones: (c) => [...voids(c, tornadoes), ...proteanAll(c, t)],
    who: [
      [north, T('Ensemble au nord relatif.', 'Stack together at relative north.', 'Im relativen Norden sammeln.', '相対北で重なる。')],
      [null, T('Ensemble au sud relatif.', 'Stack together at relative south.', 'Im relativen Süden sammeln.', '相対南で重なる。')],
    ],
  };
}

export default [
  {
    key: 'opening_tornadoes_1', phase: 1, slides: 'P1 3-4',
    title: T('Cônes des tornades et nouveau nord', 'Tornado cones and the new north', 'Wirbelwind-Kegel und neuer Norden', '竜巻の扇形と新しい北'),
    intro: T('Les trois premières Furies liquides (tornades) fixent le nouveau nord, puis visent chacune le joueur le plus proche.', 'The first three Liquid Rages (tornadoes) set the new north, then each aims at the closest player.', 'Die ersten drei Liquid Rages (Wirbelwinde) legen den neuen Norden fest und zielen dann jeweils auf den nächsten Spieler.', '最初の3体のリキッドレイジ（竜巻）が新しい北を決め、それぞれが最寄りのプレイヤーを狙う。'),
    steps: [
      {
        t: 33, from: 26,
        title: T('Nouveau nord et appât des cônes', 'New north and cone baits', 'Neuer Norden und Kegel-Köder', '新しい北と扇形の誘導'),
        what: T('Repérez le côté sans tornade : c’est le nouveau nord. Le MT, R1 et R2 appâtent les trois tornades en les collant (le MT avec son invulnérabilité). L’OT emmène la Main vers le nord-est relatif. La vague visible puis la vague invisible partent sur les mêmes cônes.', 'Find the side without a tornado: that is the new north. MT, R1 and R2 bait the three tornadoes, hugging them (the MT with his invulnerability). The OT takes the Hand relative north-east. The visible wave then the invisible one fire on the same cones.', 'Finde die Seite ohne Tornado: Das ist der neue Norden. MT, R1 und R2 ködern die drei Tornados, indem sie sich eng an sie heften (der MT mit seiner Unverwundbarkeit). Der OT zieht die Hand relativ nach Nordosten. Die sichtbare und danach die unsichtbare Welle treffen dieselben Kegel.', '竜巻のない側を見つける。そこが新しい北だ。MT・D3・D4は3体の竜巻に密着して誘導する（MTは無敵を使う）。STは相対的な北東へハンドを引く。見える波と、その後に見えなくなる波は同じ扇形に出る。'),
        why: northRule,
        north: (c) => newNorth(c, TORNADOES_A),
        zones: (c) => [...voids(c, TORNADOES_A), ...tornadoCones(c, TORNADOES_A, 32.8, 'bait', waveName)],
        who: [
          [['t1', 'ranged'], T('Appâte ta tornade au contact, seul dans le cône, jusqu’à la vague invisible.', 'Bait your tornado, hugging it, alone in the cone, until the invisible wave.', 'Ködere deinen Tornado aus nächster Nähe, allein im Kegel, bis zur unsichtbaren Welle.', '自分の竜巻に密着して誘導し、見えなくなる波まで扇形の中に一人でいる。')],
          ['t2', T('Tire la Main au nord-est relatif.', 'Drag the Hand relative north-east.', 'Ziehe die Hand relativ nach Nordosten.', 'ハンドを相対的な北東へ引く。')],
          [null, T('Loin des tornades : le plus proche attire le cône.', 'Stay away from the tornadoes: the closest player draws the cone.', 'Halte dich fern von den Tornados: der Nächste zieht den Kegel an sich.', '竜巻から離れる：最寄りのプレイヤーが扇形を引き寄せる。')],
        ],
      },
    ],
  },
  {
    key: 'dolls_exhaust', phase: 1, slides: 'P1 5',
    title: T('Poupées Jagd', 'Jagd Dolls', 'Jagdpuppen', 'ヤークトドール'),
    intro: T('Quatre poupées liées aux 4 DPS : les nourrir aux boss sous 25 % de PV, ou les laisser (doll skip).', 'Four dolls tethered to the 4 DPS: feed them to the bosses under 25% HP, or leave them (doll skip).', 'Vier Puppen, verbunden mit den 4 DPS: sie unter 25 % TP an die Bosse verfüttern, oder sie liegen lassen (Doll Skip).', '4体の人形は4人のDPSと繋がっている。HP25%未満でボスに与えるか、放置する（ドールスキップ）。'),
    steps: [
      {
        t: 38.9, from: 33,
        title: T('Liens et Échappement', 'Tethers and Exhaust', 'Verbindungen und Abgase', '繋がりと汚染蒸気'),
        what: T('Les poupées apparaissent et se lient à M1, M2, R1, R2, chacun prenant la sienne comme sur le schéma. Échappement explose autour de chaque poupée.', 'The dolls spawn and tether M1, M2, R1, R2, each grabbing theirs as shown. Exhaust bursts around each doll.', 'Die Puppen erscheinen und verbinden sich mit M1, M2, R1, R2; jeder nimmt seine wie auf dem Schema. Abgase explodieren um jede Puppe.', '人形が出現し、D1・D2・D3・D4と繋がる。図のとおり、それぞれが自分の人形を取る。汚染蒸気が各人形の周りで爆発する。'),
        why: T('Les mêlées restent posés sur leur poupée : un joueur pris dans deux Échappements est un échec.', 'Melees plant on top of their doll: a player caught in two Exhausts is a failure.', 'Nahkämpfer bleiben direkt auf ihrer Puppe stehen: Ein Spieler, der in zwei Abgasen steht, verursacht einen Fehler.', '近接はそれぞれの人形の真上に留まる。2つの汚染蒸気に巻き込まれたプレイヤーは失敗となる。'),
        zones: (c) => [...DOLLS.map((id) => c.circle(c.n(id).at, 8.8, 'danger', T('Échappement (8,8 y)', 'Exhaust (8.8 y)', 'Abgase (8,8 Yalm)', '汚染蒸気（8.8ヤルム）'))), ...tethers(c)],
        who: [
          ['melee', T('Prends ta poupée et reste sur elle.', 'Grab your doll and sit on it.', 'Nimm deine Puppe und bleib auf ihr.', '自分の人形を取り、その上に留まる。')],
          ['ranged', T('Prends ta poupée en la gardant à distance des autres.', 'Grab your doll, keeping it away from the others.', 'Nimm deine Puppe und halte sie von den anderen fern.', '自分の人形を取り、他の人形から離しておく。')],
          [['tanks', 'healers'], T('Hors des zones d’Échappement.', 'Stay out of the Exhaust circles.', 'Außerhalb der Abgas-Zonen bleiben.', '汚染蒸気の範囲の外にいる。')],
        ],
      },
      {
        t: 47.4, from: 38.9,
        title: T('Nourrir les poupées (ou doll skip)', 'Feed the dolls (or doll skip)', 'Puppen füttern (oder Doll Skip)', '人形に与える（またはドールスキップ）'),
        what: T('Nourrir : descendre la poupée sous 25 % de PV puis l’amener au contact d’un boss, dès que possible. Si on ne peut pas la descendre à temps, l’éloigner des boss. Doll skip : aucune poupée nourrie ; l’analyzer ne le reproche pas, mais ni la toolbox LPDU ni le pack n’en décrivent l’exécution.', 'Feeding: bring the doll under 25% HP, then walk it into a boss, as soon as possible. If it cannot get low enough in time, drag it away from the bosses. Doll skip: no doll fed; the analyzer does not blame it, but neither the LPDU toolbox nor the pack describes how to do it.', 'Füttern: die Puppe unter 25 % TP bringen und sie dann so schnell wie möglich an einen Boss heranführen. Lässt sie sich nicht rechtzeitig genug senken, von den Bossen wegziehen. Doll Skip: keine Puppe gefüttert; der Analyzer rügt das nicht, aber weder die LPDU-Toolbox noch das Pack beschreiben die Ausführung.', '与える：人形をHP25%未満まで減らし、できるだけ早くボスに接触させる。間に合わずに十分減らせない場合は、ボスから遠ざける。ドールスキップ：どの人形にも与えない。解析ツールはこれを咎めないが、LPDUツールボックスもパックも実行方法は書いていない。'),
        why: T('Une poupée nourrie au-dessus de 25 % est un échec. Dans le pack, une mêlée nourrit vers 44 s au plus tôt, un distant vers 52 s.', 'A doll fed above 25% is a failure. In the pack a melee feeds from about 44 s, a ranged from about 52 s.', 'Eine Puppe, die über 25 % gefüttert wird, ist ein Fehler. Im Pack füttert ein Nahkämpfer frühestens ab etwa 44 s, ein Fernkämpfer ab etwa 52 s.', 'HP25%より上で与えた人形は失敗となる。パックでは、近接は早くても約44秒、遠距離は約52秒から与える。'),
        zones: (c) => [...c.fx('EXHAUST', 49.4, 49.8).map((e) => c.circle(e.pos, 8.8, 'next', T('2e Échappement (8,8 y)', 'Second Exhaust (8.8 y)', 'Zweite Abgase (8,8 Yalm)', '2回目の汚染蒸気（8.8ヤルム）'))), ...tethers(c)],
        who: [
          ['melee', T('Nourris ta poupée dès qu’elle passe sous 25 %.', 'Feed your doll as soon as it is under 25%.', 'Füttere deine Puppe, sobald sie unter 25 % ist.', '人形がHP25%を下回ったらすぐに与える。')],
          ['ranged', T('Nourris ta poupée un peu plus tard, toujours sous 25 %.', 'Feed your doll a bit later, still under 25%.', 'Füttere deine Puppe etwas später, weiterhin unter 25 %.', '人形には少し遅れて与える。それでもHP25%未満であること。')],
          ['t2', T('Reprovoque la Main et garde-la.', 'Provoke the Hand back and hold it.', 'Provoziere die Hand erneut und halte sie.', 'ハンドに再度ヘイトを取り、保持する。')],
          [null, T('Hors des Échappements.', 'Out of the Exhausts.', 'Außerhalb der Abgase.', '汚染蒸気の外にいる。')],
        ],
      },
    ],
  },
  {
    key: 'protean_1', phase: 1, slides: 'P1 7-9',
    title: T('Vagues protéennes 1', 'Protean Waves 1', 'Proteische Wellen 1', 'プロティアンウェイブ 1'),
    intro: T('Une vague visible sur les 8 joueurs, puis deux vagues invisibles, avec des flaques (Sluice) entre les deux.', 'A visible wave on all 8 players, then two invisible ones, with Sluice puddles in between.', 'Eine sichtbare Welle auf alle 8 Spieler, danach zwei unsichtbare, mit Schleusen-Lachen dazwischen.', '8人全員に見える波が1つ、その後に見えなくなる波が2つ。その間にスルースの水たまりが出る。'),
    steps: [
      proteanBait(STACK_1, TORNADOES_A, ['h1', 'h2', 'm1', 'm2', 'r1', 'r2']),
      {
        t: 69, from: STACK_1,
        title: T('Vague visible : 8 cônes', 'Visible wave: 8 cones', 'Sichtbare Welle: 8 Kegel', '見える波：扇形8つ'),
        what: T('Dès que les cônes apparaissent, sortez sur les côtés. Le MT garde le boss immobile.', 'Move out to the sides once the cones appear. MT keeps the boss still.', 'Weicht seitlich aus, sobald die Kegel erscheinen. Der MT hält den Boss still.', '予兆が見えたら左右に避ける。MTはボスを動かさない。'),
        why: T('Les directions sont prises au début de l’incantation. Deux cônes sur un joueur = double coup d’eau.', 'Directions are locked at the start of the cast. Two cones on one player = double water hit.', 'Die Richtungen werden zu Beginn der Zauberung festgelegt. Zwei Kegel auf einem Spieler = doppelter Wassertreffer.', '向きは詠唱の開始時に確定する。1人に扇形が2つ重なると水の被弾が二重になる。'),
        north: (c) => newNorth(c, TORNADOES_A),
        zones: (c) => proteanAll(c, STACK_1),
        who: [
          ['tanks', T('Ensemble au sud, puis OT au sud-ouest et MT au sud-est.', 'Stack south, then OT moves south-west and MT south-east.', 'Zusammen im Süden, dann OT nach Südwesten und MT nach Südosten.', '南で重なり、STは南西、MTは南東へ。')],
          ['melee', T('Avec les soigneurs au nord, puis à l’est ou à l’ouest près du boss.', 'Stack north with the healers, then move east or west close to the boss.', 'Mit den Heilern im Norden sammeln, dann nahe am Boss nach Osten oder Westen.', 'ヒーラーと北で重なり、ボス近くの東西へ。')],
          [['healers', 'ranged'], T('Ensemble au nord, puis écarte-toi vers l’extérieur.', 'Stack north, then move out towards the edge.', 'Im Norden sammeln, dann nach außen gehen.', '北で重なり、外側に散開。')],
        ],
      },
      {
        t: 71.2,
        title: T('1re vague invisible, appât des flaques', 'First invisible wave, puddle bait', 'Erste unsichtbare Welle, Lachen-Köder', '1回目の見えない波、水たまりの誘導'),
        what: T('Un cône fixe (face du boss) + les 4 joueurs les plus proches. Les 4 plus loin posent les flaques : les distants s’écartent pour les appâter.', 'A fixed cone (boss facing) + the 4 closest players. The 4 farthest drop the puddles: ranged go out to bait them.', 'Ein fester Kegel (Blickrichtung des Bosses) + die 4 Nächsten. Die 4 Entferntesten setzen die Lachen: die Fernkämpfer gehen hinaus, um sie zu ködern.', '固定の扇形（ボスの向き）と、最寄りの4人。遠い4人が水たまりを置く。遠距離は外へ出て誘導する。'),
        zones: (c) => [...proteanInvisible(c, 66.1), ...sluiceNext(c, 74.2)],
        who: [
          [holders, T('Parmi les 4 plus proches : un cône invisible, seul dedans.', 'Among the 4 closest: an invisible cone, alone in it.', 'Unter den 4 Nächsten: ein unsichtbarer Kegel, allein darin.', '最寄りの4人のうち：見えない扇形に一人で入る。')],
          [null, T('Va loin poser ta flaque, sans recouvrir celle d’un autre.', 'Go far to drop your puddle without overlapping another.', 'Geh weit hinaus, um deine Lache zu setzen, ohne eine andere zu überdecken.', '遠くへ行って自分の水たまりを置き、他の人のものと重ならないようにする。')],
        ],
      },
      {
        t: 74.2,
        title: T('2e vague invisible, les flaques éclatent', 'Second invisible wave, puddles burst', 'Zweite unsichtbare Welle, die Lachen platzen', '2回目の見えない波、水たまりが弾ける'),
        what: T('Les distants reviennent appâter les cônes suivants ; tanks et mêlées passent au maximum de portée.', 'Ranged come back in to bait the next cones; tanks and melees go max melee.', 'Die Fernkämpfer kommen zurück, um die nächsten Kegel zu ködern; Tanks und Nahkämpfer gehen auf maximale Nähe.', '遠距離は戻って次の扇形を誘導する。タンクと近接は最大近接の位置へ行く。'),
        why: T('Le premier groupe vient de prendre de l’eau : il faut alterner qui est proche.', 'The first group just took water: the closest group must alternate.', 'Die erste Gruppe hat gerade Wasser abbekommen: Wer nah dran ist, muss wechseln.', '最初のグループが今まさに水を受けた。どちらが近くに入るかを交互にする必要がある。'),
        zones: (c) => [...proteanInvisible(c, 66.1), ...sluice(c, 74.2)],
        who: [
          [holders, T('Proche : un cône invisible (tu n’avais pas le premier).', 'Close: an invisible cone (not one of the first set).', 'Nah dran: ein unsichtbarer Kegel (du hattest nicht den ersten).', '近くにいる：見えない扇形（最初の組ではなかった者）。')],
          [null, T('Reste loin, hors des flaques.', 'Stay far, out of the puddles.', 'Bleib weit weg, außerhalb der Lachen.', '遠くに留まり、水たまりの外にいる。')],
        ],
      },
    ],
  },
  {
    key: 'protean_2', phase: 1, slides: 'P1 12-13',
    title: T('Vagues protéennes 2 et cônes des tornades 2', 'Protean Waves 2 and tornado cones 2', 'Proteische Wellen 2 und Wirbelwind-Kegel 2', 'プロティアンウェイブ 2 と竜巻の扇形 2'),
    intro: T('Deuxième série de protéennes mêlée aux trois nouvelles tornades, qui redéfinissent le nord.', 'Second Protean series mixed with the three new tornadoes, which redefine north.', 'Zweite Serie Proteischer Wellen, vermischt mit den drei neuen Tornados, die den Norden neu festlegen.', '2組目のプロティアンウェイブが、北を決め直す3体の新しい竜巻と混ざる。'),
    steps: [
      proteanBait(STACK_2, TORNADOES_B, ['t1', 'h1', 'r2']),
      {
        t: 106.3, from: STACK_2,
        title: T('Vague visible, nouveau nord', 'Visible wave, new north', 'Sichtbare Welle, neuer Norden', '見える波、新しい北'),
        what: T('Une fois les cônes fixés, sortez sur les côtés. Tanks et mêlées préparent la première vague invisible, les distants les flaques et les tornades.', 'Once the cones lock, step out to the sides. Tanks and melee prepare for the first invisible wave, ranged for puddles and tornadoes.', 'Sobald die Kegel festliegen, weicht seitlich aus. Tanks und Nahkämpfer bereiten die erste unsichtbare Welle vor, Fernkämpfer die Lachen und Wirbelwinde.', '扇の向きが決まったら左右に避ける。タンクと近接は1回目の不可視扇、遠隔は水たまりと竜巻に備える。'),
        why: northRule,
        north: (c) => newNorth(c, TORNADOES_B),
        zones: (c) => [...proteanAll(c, STACK_2), ...voids(c, TORNADOES_B)],
        who: [
          [['tanks', 'melee'], T('Appâte un cône de la première série.', 'Bait a cone of the first set.', 'Ködere einen Kegel der ersten Serie.', '1組目の扇形を一つ誘導する。')],
          ['ranged', T('Écarte-toi pour les flaques et les tornades.', 'Go out for the puddles and tornadoes.', 'Geh hinaus für die Lachen und Tornados.', '水たまりと竜巻のために外へ出る。')],
          ['healers', T('Prends ton cône, garde tout le monde en vie.', 'Take your cone, keep everyone alive.', 'Nimm deinen Kegel und halte alle am Leben.', '自分の扇形を受け、全員を生かし続ける。')],
        ],
      },
      {
        t: 108.4,
        title: T('1re vague invisible', 'First invisible wave', 'Erste unsichtbare Welle', '1回目の見えない波'),
        what: T('Les 4 plus proches prennent les cônes invisibles ; les distants posent les flaques loin du boss.', 'The 4 closest take the invisible cones; ranged drop the puddles far from the boss.', 'Die 4 Nächsten nehmen die unsichtbaren Kegel; die Fernkämpfer setzen die Lachen weit weg vom Boss.', '最寄りの4人が見えない扇形を取る。遠距離はボスから遠く離れた場所に水たまりを置く。'),
        zones: (c) => [...proteanInvisible(c, 103.3), ...sluiceNext(c, 111.4)],
        who: [
          [holders, T('Parmi les 4 plus proches : cône invisible.', 'Among the 4 closest: invisible cone.', 'Unter den 4 Nächsten: unsichtbarer Kegel.', '最寄りの4人のうち：見えない扇形。')],
          [null, T('Loin : pose ta flaque.', 'Far: drop your puddle.', 'Weit weg: setze deine Lache.', '遠く：自分の水たまりを置く。')],
        ],
      },
      {
        t: 111.4,
        title: T('2e vague invisible, flaques et cônes des tornades', 'Second invisible wave, puddles and tornado cones', 'Zweite unsichtbare Welle, Lachen und Wirbelwind-Kegel', '2回目の見えない波、水たまりと竜巻の扇形'),
        what: T('Les distants rentrent appâter la seconde série ; l’OT et les mêlées appâtent les tornades (vague visible une seconde après, invisible deux secondes plus tard sur les mêmes cônes).', 'Ranged go in to bait the second set; the OT and melees bait the tornadoes (visible wave a second later, invisible two seconds after that on the same cones).', 'Die Fernkämpfer kommen zurück, um die zweite Serie zu ködern; der OT und die Nahkämpfer ködern die Tornados (sichtbare Welle eine Sekunde später, unsichtbar zwei Sekunden danach auf denselben Kegeln).', '遠距離は戻って2組目を誘導する。STと近接は竜巻を誘導する（見える波は1秒後、見えない波はその2秒後に同じ扇形で出る）。'),
        north: (c) => newNorth(c, TORNADOES_B),
        zones: (c) => [...proteanInvisible(c, 103.3), ...sluice(c, 111.4), ...voids(c, TORNADOES_B), ...tornadoCones(c, TORNADOES_B, 109.3, 'bait', waveName)],
        who: [
          [(c) => TORNADOES_B.map((id) => c.near(c.n(id, 109.3).at, 109.3)[0]), T('Tu appâtes une tornade : le cône part sur toi, reste seul dedans.', 'You bait a tornado: the cone fires on you, stay alone in it.', 'Du köderst einen Tornado: der Kegel feuert auf dich, bleib allein darin.', 'あなたが竜巻を誘導する：扇形はあなたに向けて出るので、一人でその中にいる。')],
          [holders, T('Proche du boss : un cône invisible.', 'Close to the boss: an invisible cone.', 'Nahe am Boss: ein unsichtbarer Kegel.', 'ボスの近く：見えない扇形。')],
          [null, T('Hors des flaques, des cônes et des zones.', 'Out of the puddles, cones and void zones.', 'Außerhalb der Lachen, Kegel und Zonen.', '水たまり・扇形・範囲の外にいる。')],
        ],
      },
    ],
  },
];
