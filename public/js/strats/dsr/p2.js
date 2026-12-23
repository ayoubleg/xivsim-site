// King Thordan. LPDU group assignments, with timings and hit shapes from packs/dsr/phases/p2.
// The run records compass bearings on the source (from) and on each target (at).
import { T, toward, dist } from '../lib.js';
import { wallEye } from './gaze.js';

const C = [100, 100];
const xy = (p) => p.slice(0, 2);
const rad = (deg) => (deg - 90) * Math.PI / 180;
const offset = (p, angle, d) => [p[0] + Math.cos(angle) * d, p[1] + Math.sin(angle) * d];
const fixed = (s) => T(s, s, s, s);
const g1 = ['t1', 'h1', 'm1', 'r1'];
const g2 = ['t2', 'h2', 'm2', 'r2'];
const cone = (c, e, deg, r, name, tone = 'danger') => c.cone(xy(e.from), rad(e.from[2]), deg, r, tone, name);
const mercy = (c, t) => c.fx('ASCALONS_MERCY_CONCEALED_AOE', t - 0.2, t + 0.2)
  .map((e) => cone(c, e, 30, 50, T('Grâce d’Ascalon', 'Ascalon’s Mercy', 'Askalons Gnade', 'アスカロンメルシー')));
const might = (c, t) => cone(c, c.fx('ASCALONS_MIGHT', t - 0.2, t + 0.2)[0], 60, 50,
  T('Puissance d’Ascalon ×3', 'Ascalon’s Might ×3', 'Macht von Askalon ×3', 'アスカロンマイト ×3'));
const towers = (c, wave, t) => c.fx('CONVICTION' + wave + '_AOE', t - 0.2, t + 0.2)
  .map((e) => c.circle(e.pos, 3, 'safe', T('Une personne par tour', 'One player per tower', 'Eine Person pro Turm', '塔に1人ずつ')));

// Strength. Read the actual charge origins, the ring centre and Thordan's landing from the run.
const heavy = T('Impact violent', 'Heavy Impact', 'Heftiger Einschlag', 'ヘヴィインパクト');
const ring = (c, n, tone) => {
  const pos = c.fx('HEAVY_IMPACT_HIT' + n, 42, 51)[0].pos;
  return n === 1 ? c.circle(pos, 6, tone, heavy) : { ...c.donut(pos, (n - 1) * 6, tone, heavy), outer: n * 6 };
};
const spirals = (c) => c.fx('SPIRAL_THRUST', 42, 43).map((e) => c.rect(xy(e.from), e.pos, 52, 16, 'danger',
  T('Transpercement tournoyant', 'Spiral Thrust', 'Spiralstoß', 'スパイラルスラスト')));
const safeLine = (c) => [1, 2].map((n) => ({
  at: offset(C, toward(C, c.p('t' + n, 42)), 8),
  text: fixed('G' + n),
}));
const thordanNorth = (c) => toward(C, c.fx('DRAGONS_RAGE', 57, 59)[0].from);
const bash = T('Lien du bouclier', 'Shield Bash tether', 'Schildschlag-Verbindung', 'シールドバッシュの線');
const leaps = T('Bond céleste', 'Skyward Leap', 'Luftsprung', 'スカイワードリープ');
const stack = T('Colère du dragon à cinq', 'Five-player Dragon’s Rage', 'Zorn des Drachen zu fünft', '邪竜の魔炎を5人受け');
const hideDashers = ['315A', '315B', '3159', '315D', '315C', '313A'];

// Sanctity. Each sword holder gets two hits. At the gaze, use the recorded facing of the
// sword holder in each stack. The wall eye is a map effect and has no NPC in this journal.
const sever = T('Scission sacrée à quatre', 'Four-player Sacred Sever', 'Sakralschnitt zu viert', 'セイクリッドカットを4人受け');
const swordStacks = (c, a, b) => c.fx('SACRED_SEVER', a, b).map((e) => c.circle(e.pos, 6, 'stack', sever));
function gazeArrows(c) {
  const gaze = c.fx('DRAGONS_GAZE_AOE', 111, 112)[0];
  return c.fx('SACRED_SEVER', 111, 114).map((e) => {
    const p = gaze.at[gaze.targets.indexOf(e.targets[0])];
    return c.link(xy(p), offset(p, rad(p[2]), 6), 'move',
      T('Regard du porteur dans cet exemple', 'Sword holder facing in this example', 'Blickrichtung des Schwertträgers in diesem Beispiel', 'この例の剣マーカー対象者の向き'));
  });
}
const blades = (c, from, to) => c.fx('SHINING_BLADE_P2', from, to).map((e) =>
  c.rect(xy(e.from), e.pos, dist(e.from, e.pos), 6, 'danger', T('Lame brillante', 'Shining Blade', 'Glänzende Klinge', 'シャイニングブレード')));
const spheres = (c, from, to) => c.fx('BRIGHT_FLARE', from, to).map((e) =>
  c.circle(xy(e.from), 9, 'next', T('Prochains orbes', 'Next orbs', 'Nächste Kugeln', '次に爆発する光玉')));
const oneSword = T('Une épée', 'One sword', 'Ein Schwert', '剣1本');
const twoSwords = T('Deux épées', 'Two swords', 'Zwei Schwerter', '剣2本');
const noSword = T('Sans épée', 'No sword', 'Ohne Schwert', '剣なし');
const swordHits = [
  [oneSword, T('Partage les coups 1 et 3 avec les trois autres joueurs du côté éloigné.', 'Share hits 1 and 3 with the other three players on the far side.', 'Teile Treffer 1 und 3 mit den drei anderen auf der fernen Seite.', '遠い側の4人で1発目と3発目を受ける。')],
  [twoSwords, T('Partage les coups 2 et 4 avec les trois autres joueurs du côté du DRK.', 'Share hits 2 and 4 with the other three players on the DRK side.', 'Teile Treffer 2 und 4 mit den drei anderen auf der Seite des Dunkelritters.', '暗黒騎士側の4人で2発目と4発目を受ける。')],
  [noSword, T('Garde le même porteur pour les deux partages.', 'Stay with the same sword holder for both stacks.', 'Bleib für beide Treffer bei derselben Person mit Schwert.', '同じ剣マーカーの人と2回とも頭割りする。')],
];

// Meteors. Fire and ice remain on the floor after the initial hits. Hide the corresponding
// scenery and comet models when the diagrams show their footprints or drop points.
const hideGround = ['315C', '315F', '313B', '315E', '1EB686', '1EB682', '312F'];
const fire = (c) => c.fx('HEAVENS_STAKE_AOE', 129, 130).map((e) => c.circle(e.pos, 7, 'danger',
  T('Feu', 'Fire', 'Feuer', '炎')));
const ice = (c) => c.fx('HIEMAL_STORM_AOE', 129, 130).map((e) => c.circle(e.pos, 7, 'water',
  T('Glace sur les supports', 'Ice on supports', 'Eis auf Tanks und Heilern', 'タンク・ヒーラーに氷')));
const prey = T('Météore', 'Meteor', 'Meteor', 'メテオ対象');
const sameSide = T('Même catégorie, sans météore', 'Same role group, unmarked', 'Gleiche Rollengruppe, unmarkiert', '同じ組の無印');
const otherSide = T('Autre catégorie', 'Other role group', 'Andere Rollengruppe', '別の組');
const firstPriority = T('Prends la tour extérieure sur ton axe en priorité. Si tu as le choix, avance vers ta tour pour la signaler à ton binôme.', 'Prioritise the outer tower on your cardinal. If you have a choice, step towards your tower to signal it to your partner.', 'Nimm bevorzugt den äußeren Turm auf deiner Hauptachse. Zeige deinem Partner bei zwei Möglichkeiten durch einen Schritt, welchen Turm du nimmst.', '外塔は基本方角の正面を優先。2本から選べる場合は取る塔の方向へ一歩動いて相方に示す。');
const secondTowers = [
  [prey, T('Termine au cardinal opposé, du nord au sud ou du sud au nord.', 'Finish at the opposite cardinal, north to south or south to north.', 'Laufe von Nord nach Süd oder von Süd nach Nord zum gegenüberliegenden Turm.', '北から南、南から北へ。反対側の塔に入る。')],
  [sameSide, T('Garde ton cardinal après les échanges, à l’est ou à l’ouest.', 'Keep your post-swap cardinal, east or west.', 'Bleib nach dem Tausch auf deiner Seite im Osten oder Westen.', '交代後の東または西の塔を取る。')],
  [otherSide, T('Pars de ton cardinal et décale d’un cran dans le sens horaire vers la diagonale.', 'From your cardinal, take the next diagonal clockwise.', 'Nimm von deiner Himmelsrichtung aus die nächste Diagonale im Uhrzeigersinn.', '自分の基本方角から時計回りに1つずらした斜めの塔へ。')],
];
const pairSpots = [
  [['t1', 'r1'], T('Départ au nord, vers A.', 'Start north at A.', 'Starte im Norden bei A.', '北のAから。')],
  [['t2', 'r2'], T('Départ au sud, vers 1.', 'Start south at 1.', 'Starte im Süden bei 1.', '南の1から。')],
  [['h1', 'm1'], T('Départ à l’ouest, vers 3.', 'Start west at 3.', 'Starte im Westen bei 3.', '西の3から。')],
  [['h2', 'm2'], T('Départ à l’est, vers C.', 'Start east at C.', 'Starte im Osten bei C.', '東のCから。')],
];
function cometTrail(c) {
  const marks = c.fx('HOLY_COMET_AOE', 135, 145);
  const trail = [];
  for (const [i, e] of marks.entries()) {
    // At each drop the sim emits both comets, in Prey order. The source is the drop, not the centre.
    const point = xy(e.from);
    trail.push(c.circle(point, 0.9, e.t - 1.04 <= c.t ? 'bait' : 'next',
      T('Point de chute', 'Drop point', 'Ablagepunkt', '落下地点')));
    if (i >= 2) trail.push(c.link(xy(marks[i - 2].from), point, 'move',
      T('Trajet des météores', 'Meteor path', 'Meteorroute', 'メテオ誘導ルート')));
  }
  return trail;
}
function knockback(c) {
  const kb = c.fx('FAITH_UNMOVING', 144, 145)[0];
  return kb.at.filter((p) => dist(C, p) < 10).map((p) =>
    c.link(xy(p), offset(p, toward(C, p), 16), 'move', T('Recul depuis le centre', 'Knockback from centre', 'Rückstoß aus der Mitte', '中央からノックバック')));
}

// Broad Swing. The impact helpers remember the original cast axis even after Thordan turns.
const first = T('Premier coup', 'First swing', 'Erster Hieb', '1撃目');
const second = T('Deuxième coup', 'Second swing', 'Zweiter Hieb', '2撃目');
const rear = T('Dernier coup derrière', 'Last swing behind', 'Letzter Hieb nach hinten', '最後は背面');
const isThordan = (n) => n.id.startsWith('313C#');
function swingView(t, moved = false) {
  const hits = (c) => c.fx('BROAD_SWING_AOE', t - 0.2, t + 2.2);
  return {
    npcs(c) {
      // The final sector always points directly behind the original facing.
      const face = rad(hits(c)[2].from[2] + 180);
      return c.npcs.map((n) => isThordan(n) ? { ...n, face } : n);
    },
    zones(c) {
      const [a, b, d] = hits(c);
      return [
        cone(c, a, 120, 40, moved ? T('Premier secteur libéré', 'First sector is clear', 'Erster Sektor frei', '1撃目の跡が安全') : first, moved ? 'safe' : 'danger'),
        cone(c, b, 120, 40, second, moved ? 'danger' : 'next'),
        moved && cone(c, d, 120, 40, rear, 'next'),
      ];
    },
  };
}

export default [
  {
    key: 'mercy', phase: 2, slides: 'LPDU · P2 · Ascalon',
    title: T('Grâce et Puissance d’Ascalon', 'Ascalon’s Mercy and Might', 'Askalons Gnade und Macht', 'アスカロンメルシーとマイト'),
    intro: T('Le MT prend le nord. Les sept autres se serrent au sud pour concentrer leurs cônes, puis esquivent sur les côtés.', 'MT takes north. The other seven stack south to bait their cones together, then dodge to the sides.', 'Der MT steht im Norden. Die anderen sieben bündeln ihre Kegel im Süden und weichen dann seitlich aus.', 'MTは北。ほかの7人は南に重なり、扇範囲をまとめてから左右に避ける。'),
    steps: [
      {
        t: 12.35,
        title: T('Fixer les cônes', 'Bait the cones', 'Kegel bündeln', '扇範囲を誘導'),
        what: T('Attends la fin de Grâce d’Ascalon dissimulée avant de bouger. Chaque joueur vise un cône de 30° depuis Thordan.', 'Wait for Ascalon’s Mercy Concealed to finish casting. Thordan aims a 30° cone at each player’s position.', 'Warte das Ende von Askalons geheimer Gnade ab. Thordan zielt mit je einem 30°-Kegel auf jede Position.', 'インビジブル・アスカロンメルシーの詠唱完了まで待つ。全員の位置にトールダンから30度の扇範囲が出る。'),
        zones: (c) => mercy(c, 14.1),
        who: [
          ['t1', T('Tiens Thordan au centre, face au nord.', 'Keep Thordan in the centre facing north.', 'Halte Thordan in der Mitte mit Blick nach Norden.', '中央で北に向けてボスを固定。')],
          [null, T('Serre-toi derrière le boss, plein sud.', 'Stack directly behind the boss, due south.', 'Stell dich direkt hinter den Boss, genau im Süden.', '真南の背面に集合。')],
        ],
      },
      {
        t: 14.1,
        title: T('Sortir sur les flancs', 'Dodge to the flanks', 'Seitlich ausweichen', '左右へ回避'),
        what: T('Dès la fin du cast, quitte l’axe nord-sud. Reste sur le flanc jusqu’au passage des cônes.', 'As the cast finishes, leave the north–south line. Hold the flank until the cones resolve.', 'Verlasse bei Zauberende die Nord-Süd-Achse und bleib seitlich, bis die Kegel vorbei sind.', '詠唱完了と同時に南北の軸から外れ、扇範囲が消えるまで側面で待機。'),
        zones: (c) => mercy(c, 14.1),
        who: [
          ['t1', T('Décale au nord-est, puis reprends le nord.', 'Step north-east, then return north.', 'Weiche nach Nordosten aus und kehre nach Norden zurück.', '北東へ避けてから北へ戻る。')],
          [['healers', 'm2'], T('Esquive à l’ouest.', 'Dodge west.', 'Weiche nach Westen aus.', '西へ避ける。')],
          [null, T('Esquive à l’est.', 'Dodge east.', 'Weiche nach Osten aus.', '東へ避ける。')],
        ],
      },
      {
        t: 15.68,
        title: T('Trois frappes sur le MT', 'Three hits on MT', 'Drei Treffer auf den MT', 'MTに3連攻撃'),
        what: T('Puissance d’Ascalon frappe trois fois devant Thordan. Attends la troisième frappe avant de traverser le nord.', 'Ascalon’s Might cleaves in front three times. Wait for the third hit before crossing north.', 'Macht von Askalon trifft dreimal nach vorne. Gehe erst nach dem dritten Treffer durch den Norden.', 'アスカロンマイトは前方に3連続。3発目が終わるまで北を横切らない。'),
        zones: (c) => [might(c, 15.68)],
        who: [
          ['t1', T('Mitige et garde les trois coups au nord.', 'Mitigate and keep all three hits north.', 'Nutze Defensivfähigkeiten und halte alle drei Treffer im Norden.', '軽減を使い、3発とも北へ向ける。')],
          ['healers', T('Suis les PV du MT depuis le flanc.', 'Watch MT’s HP from the flank.', 'Achte von der Seite aus auf die LP des MT.', '側面からMTのHPを確認。')],
          [null, T('Reste sur le flanc ou derrière.', 'Stay on the flank or behind.', 'Bleib seitlich oder hinten.', '側面か背面を維持。')],
        ],
      },
    ],
  },
  {
    key: 'strength', phase: 2, slides: 'LPDU · P2 · Strength of the Ward',
    title: T('Force du Saint-Siège', 'Strength of the Ward', 'Übermacht der Königsschar', '蒼天の陣：雷槍'),
    intro: T('Trois chevaliers chargent par le centre. Cherche le seul axe libre. G1 joue côté chiffres, G2 côté lettres. Après les anneaux, Thordan devient le nord.', 'Three knights charge through the centre. Find the only clear axis. G1 takes numbers and G2 takes letters. After the rings, treat Thordan as north.', 'Drei Ritter stürmen durch die Mitte. Suche die freie Achse. G1 nimmt die Zahlen, G2 die Buchstaben. Nach den Ringen gilt Thordan als Norden.', '中央を通る3本の突進を見て、空いた軸を探す。G1は数字、G2は英字側。波状攻撃の後はトールダンを北とする。'),
    steps: [
      {
        t: 39.9, from: 34.6, labels: safeLine,
        title: T('G1 sur le chiffre, G2 sur la lettre', 'G1 on the number, G2 on the letter', 'G1 zur Zahl, G2 zum Buchstaben', 'G1は数字、G2は英字'),
        what: T('Vérifie les deux extrémités de chaque axe. Les paires opposées sont 1–A, 2–B, 3–C et 4–D. Écartez-vous sur la seule paire sans chevalier.', 'Check both ends of each axis. The opposite pairs are 1–A, 2–B, 3–C and 4–D. Spread at the only pair with no knight at either end.', 'Prüfe beide Enden jeder Achse. Die Paare sind 1–A, 2–B, 3–C und 4–D. Verteilt euch am einzigen Paar ohne Ritter.', '対になるマーカーは1–A、2–B、3–C、4–D。両端に騎士がいない軸の両側に散開。'),
        zones: (c) => [...spirals(c), ring(c, 1, 'next')],
        who: [
          [g1, T('Rejoins le chiffre libre avec T1, H1, M1 et R1.', 'Take the clear number with T1, H1, M1 and R1.', 'Gehe mit T1, H1, M1 und R1 zur freien Zahl.', 'T1・H1・M1・R1で空いた数字へ。')],
          [g2, T('Rejoins la lettre opposée avec T2, H2, M2 et R2.', 'Take the opposite letter with T2, H2, M2 and R2.', 'Gehe mit T2, H2, M2 und R2 zum gegenüberliegenden Buchstaben.', 'T2・H2・M2・R2で反対側の英字へ。')],
        ],
      },
      {
        t: 42.8,
        title: T('Pluie d’éclairs et premier impact', 'Lightning Storm and the first impact', 'Blitzsturm und erster Einschlag', '百雷と最初の着弾'),
        what: T('Dos au mur, regardez le centre et formez un losange. Gardez plus de 5 yalms entre joueurs et attendez la foudre avant de rentrer.', 'Face the centre with your back to the wall and form a diamond. Stay over 5 yalms apart and wait for lightning before moving in.', 'Blickt von der Wand zur Mitte und bildet eine Raute. Haltet mehr als 5 Yalm Abstand und wartet auf die Blitze, bevor ihr nach innen geht.', '外周を背に中央を向き、ひし形に散開。隣と5ヤルム超の距離を取り、雷が着弾するまで内側に寄らない。'),
        zones: (c) => [...spirals(c), ring(c, 1, 'danger'), ...c.fx('LIGHTNING_STORM_AOE', 42, 43).map((e) =>
          c.circle(e.pos, 5, 'bolt', T('Pluie d’éclairs', 'Lightning Storm', 'Blitzsturm', '百雷')))],
        who: [
          ['tanks', T('Sur le repère, vers le mur.', 'On the waymark by the wall.', 'Auf der Markierung an der Wand.', '外周のマーカー上。')],
          ['healers', T('Sur l’axe, côté centre, hors des charges et du premier impact.', 'On the inner end of the diamond, clear of the charges and first impact.', 'Innen auf der Achse, außerhalb der Anstürme und des ersten Einschlags.', '軸上の中央寄り。突進と最初の着弾を避ける。')],
          ['melee', T('Au mur, à gauche du tank en regardant le centre.', 'At the wall, left of the tank when facing in.', 'An der Wand, mit Blick zur Mitte links vom Tank.', '中央を向いてタンクの左側、外周寄り。')],
          ['ranged', T('Au mur, à droite du tank en regardant le centre.', 'At the wall, right of the tank when facing in.', 'An der Wand, mit Blick zur Mitte rechts vom Tank.', '中央を向いてタンクの右側、外周寄り。')],
        ],
      },
      {
        t: 45.95,
        title: T('Rentrer derrière la vague', 'Step in behind the wave', 'Hinter der Welle nach innen', '波が通った跡へ入る'),
        what: T('Les cinq impacts partent de Guerrique. Dès que la bande devant toi explose, avance dedans. Le schéma indique la prochaine bande à éviter.', 'Five impacts spread from Guerrique. Step into the band in front of you as soon as it explodes. The diagram shows the next band to avoid.', 'Fünf Einschläge breiten sich von Guerrique aus. Tritt in den Streifen vor dir, sobald er explodiert ist. Die Grafik zeigt den nächsten gefährlichen Ring.', 'ゲリックを中心に5回の波状攻撃。手前の帯が爆発したらすぐその跡に入る。図は次に爆発する帯。'),
        hide: [...hideDashers, '3139', '3158'].filter((id) => id !== '315D'),
        zones: (c) => [ring(c, 3, 'next')],
        who: [[null, T('Près de Guerrique, le soigneur rentre après la première vague. Les deux DPS se superposent au tank et tous trois rentrent après la deuxième. Plus loin, attendez à quatre juste au-delà de la troisième vague et rentrez après l’impact.', 'Near Guerrique, the healer steps in after wave one. Both DPS stack on the tank, then all three step in after wave two. Further away, stack as four just outside wave three and move in as it resolves.', 'Nahe bei Guerrique geht der Heiler nach Welle eins hinein. Beide DPS sammeln sich auf dem Tank, alle drei folgen nach Welle zwei. Weiter entfernt wartet ihr zu viert direkt außerhalb der dritten Welle und lauft danach hinein.', 'ゲリックが近ければヒーラーは1発目の跡へ。DPS2人はタンクに重なり、3人で2発目の跡へ。遠ければ3発目のすぐ外で4人重なり、着弾後に入る。')]],
      },
      {
        t: 47.8,
        title: T('Superposer les cônes par groupes de quatre', 'Bait the cones in two groups of four', 'Kegel in zwei Vierergruppen bündeln', '4人ずつ重なって扇を誘導'),
        what: T('Sur l’axe libre, chaque groupe se superpose à mi-chemin entre le centre et son repère. Les quatre cônes du groupe doivent partir dans la même direction.', 'Stack each group on one spot halfway between the centre and its clear waymark. All four cones in each group should aim in the same direction.', 'Jede Gruppe steht auf einem Punkt auf halbem Weg zwischen Mitte und freier Markierung. Alle vier Kegel einer Gruppe sollen in dieselbe Richtung zeigen.', '突進のなかった軸上で中央と担当マーカーの中間に4人ずつ重なる。各組の扇4枚を同じ方向に誘導する。'),
        hide: [...hideDashers, '3139', '3158'],
        zones: (c) => [...mercy(c, 49.4), ring(c, 4, 'next')],
        who: [
          [g1, T('Reste sur G1 côté chiffre jusqu’à la fin du cast.', 'Hold the G1 stack on the number side until the cast ends.', 'Bleib bis zum Zauberende bei G1 auf der Zahlenseite.', '数字側のG1で詠唱完了まで重なる。')],
          [g2, T('Reste sur G2 côté lettre jusqu’à la fin du cast.', 'Hold the G2 stack on the letter side until the cast ends.', 'Bleib bis zum Zauberende bei G2 auf der Buchstabenseite.', '英字側のG2で詠唱完了まで重なる。')],
        ],
      },
      {
        t: 49.3,
        title: T('Esquiver la deuxième Grâce', 'Dodge the second Mercy', 'Der zweiten Gnade ausweichen', '2回目のメルシーを回避'),
        what: T('Dès la fin du cast, les deux groupes esquivent dans le sens horaire en serrant vers le centre. La dernière vague frappe encore à l’extérieur.', 'As the cast ends, both groups dodge clockwise towards the centre. The last wave still hits the outer edge.', 'Beide Gruppen weichen bei Zauberende im Uhrzeigersinn zur Mitte aus. Die letzte Welle trifft noch den Rand.', '詠唱完了と同時に両組とも時計回りに中央寄りへ避ける。外周にはまだ最後の波が来る。'),
        hide: [...hideDashers, '3139', '3158'],
        zones: (c) => [...mercy(c, 49.4), ring(c, 5, 'next')],
        who: [[null, T('Suis ton groupe et attends le passage des cônes avant de repartir vers le mur.', 'Move with your group and let the cones resolve before returning to the wall.', 'Folge deiner Gruppe und warte auf die Kegel, bevor du zur Wand zurückkehrst.', '組と一緒に動き、扇が消えるまで外周には戻らない。')]],
      },
      {
        t: 54.25, draw: true, north: thordanNorth, hide: hideDashers,
        title: T('Trois bonds, deux liens', 'Three leaps, two tethers', 'Drei Sprünge, zwei Verbindungen', 'ジャンプ3人と線2本'),
        what: T('Prends Thordan pour nord. Les trois marques bleues se répartissent au mur, à l’ouest, au sud et à l’est. Les trois autres non-tanks vont sous Thordan. Les tanks interceptent les liens au départ des paladins.', 'Treat Thordan as north. Blue markers claim west, south and east at the wall. The other three non-tanks stack under Thordan. Tanks intercept the tethers close to the paladins.', 'Thordan ist Norden. Die blauen Markierungen verteilen sich an der Wand im Westen, Süden und Osten. Die anderen drei Nicht-Tanks sammeln sich bei Thordan. Tanks fangen die Verbindungen direkt bei den Paladinen ab.', 'トールダンを北とし、青マーカー3人は外周の西・南・東を宣言して分かれる。無印の非タンク3人はボス下へ。タンクはナイトの近くで線を取る。'),
        why: T('Les cercles en pointillés explosent après la prise des liens. Les tanks ont le temps de les traverser pour rejoindre Thordan avant l’impact.', 'The dashed circles explode after the tether pickup. Tanks have time to cross them and reach Thordan before the hit.', 'Die gestrichelten Kreise explodieren nach der Übernahme der Verbindungen. Die Tanks können sie vorher auf dem Weg zu Thordan durchqueren.', '破線の円は線を取った後に爆発する。タンクは着弾前に横切ってボス側へ移動。'),
        zones: (c) => {
          const links = c.fight.reference.tethers.filter((e) => e.phase === c.phase && e.tether === 84);
          return [
            ...c.fx('DIMENSIONAL_COLLAPSE_AOE', 58, 59).map((e) => c.circle(e.pos, 9, 'next',
              T('Effondrement dimensionnel', 'Dimensional Collapse', 'Dimensionskollaps', 'ディメンションクラッシュ'))),
            ...c.fx('HOLY_SHIELD_BASH', 59, 60).map((e) => c.link(xy(e.from), c.p(links.find((l) => l.src === e.src).tgt), 'tether', bash)),
          ];
        },
        cases: [
          [leaps, T('Prends un côté libre et reste au mur. Sur les côtés, décale légèrement vers le sud.', 'Claim a free spot and hug the wall. At west or east, edge slightly south.', 'Nimm eine freie Position direkt an der Wand. Im Westen oder Osten etwas nach Süden rücken.', '空いた位置を取り外周に密着。東西は少し南寄り。')],
          [T('Sans marque, hors tanks', 'Unmarked non-tank', 'Ohne Markierung, kein Tank', '無印の非タンク'), T('Reste dans le partage au nord, même si tu reçois un lien.', 'Hold the north stack even if a tether starts on you.', 'Bleib im nördlichen Stack, auch wenn du die erste Verbindung hast.', '線が付いても北の頭割り位置を維持。')],
          [T('Tanks', 'Tanks', 'Tanks', 'タンク'), T('Traverse ta ligne près du chevalier et vérifie que le lien t’appartient.', 'Cross your line next to the knight and check you have the tether.', 'Kreuze deine Linie beim Ritter und prüfe, ob du die Verbindung hast.', '騎士の足元で線を横切り、自分に付いたことを確認。')],
        ],
        who: [
          ['t1', T('Prends le paladin au sud-est relatif.', 'Take the south-east paladin relative to Thordan.', 'Übernimm den Paladin im relativen Südosten.', 'ボス基準の南東のナイトを取る。')],
          ['t2', T('Prends le paladin au sud-ouest relatif.', 'Take the south-west paladin relative to Thordan.', 'Übernimm den Paladin im relativen Südwesten.', 'ボス基準の南西のナイトを取る。')],
          [null, T('Annonce ta place dès que tu vois les marques.', 'Claim your spot as soon as the markers appear.', 'Zeige deine Position, sobald die Markierungen erscheinen.', 'マーカーが出たらすぐ位置を示す。')],
        ],
      },
      {
        t: 59.15, draw: true, statusAt: 58.6, north: thordanNorth, hide: hideDashers, movers: ['t1', 't2'],
        title: T('Croiser en X et partager à cinq', 'Cross the tethers and share Dragon’s Rage', 'Verbindungen kreuzen und zu fünft teilen', '線をX字に交差して5人頭割り'),
        what: T('Les tanks croisent leurs liens et finissent au mur de part et d’autre du partage. Chacun prend son propre coup de bouclier. Garde les cinq joueurs dans les 8 yalms du partage.', 'Tanks cross their tethers and finish against the wall on opposite sides of the stack. Each takes one Shield Bash. Keep all five players within the 8-yalm stack.', 'Die Tanks kreuzen ihre Verbindungen und stehen an der Wand beidseits des Stacks. Jeder nimmt einen Schildschlag. Alle fünf müssen im 8-Yalm-Kreis bleiben.', 'タンクは線を交差させ、外周の頭割り両脇でシールドバッシュを1発ずつ受ける。頭割り半径8ヤルムに5人入る。'),
        zones: (c) => [
          ...c.fx('SKYWARD_LEAP_P2', 58, 59).map((e) => c.circle(xy(e.from), 24, 'danger', leaps)),
          c.circle(c.fx('DRAGONS_RAGE_AOE', 59, 60)[0].pos, 8, 'stack', stack),
          ...c.fx('HOLY_SHIELD_BASH', 59, 60).map((e) => c.link(xy(e.from), xy(e.at[0]), 'tether', bash)),
        ],
        cases: [
          [leaps, T('Attends le bond au bord avant de rentrer.', 'Wait for the leap at the wall before moving in.', 'Warte an der Wand auf den Sprung, bevor du nach innen gehst.', '外周でジャンプ着弾を待ってから中へ。')],
          [stack, T('Les trois sans marque se superposent au nord. Les tanks restent de part et d’autre pour séparer leurs charges tout en partageant les dégâts.', 'The three unmarked players stack on one spot north. Tanks share from opposite sides to keep their charges apart.', 'Die drei Unmarkierten stehen im Norden auf demselben Punkt. Die Tanks teilen von beiden Seiten, damit ihre Anstürme getrennt bleiben.', '北で無印3人がぴったり重なる。タンクはそれぞれの突進を分けるため、頭割りの両脇で受ける。')],
        ],
        who: [
          ['t1', T('Traverse vers le côté gauche du partage en regardant Thordan.', 'Cross to the left of the stack as you face Thordan.', 'Mit Blick auf Thordan zur linken Seite des Stacks kreuzen.', 'ボスを見て頭割りの左へ。')],
          ['t2', T('Traverse vers le côté droit du partage en regardant Thordan.', 'Cross to the right of the stack as you face Thordan.', 'Mit Blick auf Thordan zur rechten Seite des Stacks kreuzen.', 'ボスを見て頭割りの右へ。')],
          [null, T('Reste à ta place pour ne pas reprendre un lien avant le coup.', 'Hold your position so you do not steal a tether before the hit.', 'Halte die Position, damit du keine Verbindung vor dem Treffer übernimmst.', '直前に線を奪わないようその場を維持。')],
        ],
      },
      {
        t: 62.6, draw: true, north: thordanNorth, hide: ['315C'],
        title: T('Six tours et deux danses de la lame', 'Six towers and two Bladedances', 'Sechs Türme und zwei Schwerttänze', '塔6本とブレードダンス'),
        what: T('Après le partage, les six non-tanks prennent une tour chacun. Garde comme nord le côté où Thordan vient de sauter, même lorsqu’il retourne au centre.', 'After the stack, each non-tank takes one tower. Keep Thordan’s previous wall position as north even when he returns to centre.', 'Nach dem Stack nimmt jeder Nicht-Tank einen Turm. Thordans letzte Position an der Wand bleibt Norden, auch wenn er zur Mitte zurückkehrt.', '頭割り後、非タンク6人で塔を1本ずつ取る。ボスが中央へ戻っても直前の外周位置を北とする。'),
        zones: (c) => [
          ...towers(c, 1, 62.63),
          ...c.fx('HOLY_BLADEDANCE_AOE', 62, 62.5).map((e) => cone(c, e, 90, 16, T('Danse de la lame céleste', 'Holy Bladedance', 'Geweihter Schwerttanz', 'ホーリーブレードダンス'))),
        ],
        cases: [
          [leaps, T('Rentre dans la tour juste devant toi, ouest, sud ou est.', 'Move into the tower directly ahead, west, south or east.', 'Gehe in den Turm vor dir im Westen, Süden oder Osten.', '目の前の西・南・東の塔へ。')],
          [T('Partage hors tanks', 'Non-tanks in the stack', 'Nicht-Tanks im Stack', '頭割りの非タンク'), T('Restez superposés jusqu’au partage. Dès l’impact, répartissez-vous sur les tours nord-ouest, nord et nord-est.', 'Stay on the same spot through the stack hit. Then split between the north-west, north and north-east towers.', 'Bleibt bis zum Treffer auf demselben Punkt. Verteilt euch dann auf die Türme im Nordwesten, Norden und Nordosten.', '頭割り着弾まで同じ位置に重なる。着弾後に北西・北・北東の塔へ分かれる。')],
          [T('Tanks', 'Tanks', 'Tanks', 'タンク'), T('Pas de tour. Garde les cônes vers le bord.', 'No tower. Aim the cones outwards.', 'Kein Turm. Richte die Kegel nach außen.', '塔には入らず、扇を外に向ける。')],
        ],
        who: [
          ['tanks', T('Reste au mur jusqu’au dernier coup de ton paladin.', 'Stay at the wall through your paladin’s last hit.', 'Bleib bis zum letzten Treffer deines Paladins an der Wand.', 'ナイトの連撃が終わるまで外周を維持。')],
          [null, T('Entre dans ta tour sans couper le cône d’un tank.', 'Enter your tower without crossing a tank’s cone.', 'Gehe in deinen Turm, ohne einen Tank-Kegel zu kreuzen.', 'タンクの扇を横切らずに塔へ。')],
        ],
      },
    ],
  },
  {
    key: 'quaga_heel', phase: 2, slides: 'LPDU · P2 · Ancient Quaga / Heavenly Heel',
    title: T('Méga Séisme ancien et Estoc céleste', 'Ancient Quaga and Heavenly Heel', 'Seisga Antiqua und Himmelsschritt', 'エンシェントクエイガとヘヴンリーヒール'),
    intro: T('Dans cet exemple, le WAR est MT. L’OT prend Thordan au retour, puis le WAR récupère les trois frappes. Sans WAR, le MT utilise son invu sur l’Estoc et les trois frappes.',
      'Here WAR is MT. OT takes Thordan on his return and WAR takes the three cleaves. Without WAR, MT invulns Heel and all three cleaves.',
      'Hier ist WAR der MT. OT übernimmt Thordan bei der Rückkehr, WAR die drei Hiebe. Ohne WAR nimmt MT den Himmelsschritt und drei Hiebe mit Unverwundbarkeit.',
      '図では戦士がMT。再出現時はSTが取り、3連撃を戦士が受ける。戦士なしはMTが無敵でヒールと3連撃を受ける。'),
    steps: [
      {
        t: 70.3, from: 65.3,
        title: T('Reformer le groupe au nord', 'Regroup north', 'Im Norden sammeln', '北に再集合'),
        what: T('Mitigez les dégâts de groupe et remontez les PV. L’attaque automatique suivante frappe devant le boss.', 'Mitigate the raidwide and heal up. The next auto-attack cleaves in front.', 'Reduziert den Gruppenschaden und heilt die Gruppe hoch. Der nächste Autoangriff trifft nach vorne.', '全体軽減を合わせて回復。次の通常攻撃は前方範囲。'),
        zones: (c) => [cone(c, c.fx('AUTO_ATTACK_P2', 74, 75)[0], 90, 10, T('Prochaine auto-attaque', 'Next auto-attack', 'Nächster Autoangriff', '次の通常攻撃'), 'next')],
        who: [
          ['t1', T('Reste au sud et attends l’impact de l’Estoc.', 'Stay south and wait for Heel to land.', 'Im Süden auf den Treffer warten.', '南でヒールの着弾を待つ。')],
          ['t2', T('Provoque Thordan dès son retour et oriente-le vers l’ouest.', 'Provoke Thordan on return and face him west.', 'Spotte Thordan bei seiner Rückkehr und drehe ihn nach Westen.', '再出現したトールダンを挑発して西向きにする。')],
          [null, T('Les six non-tanks se superposent au nord réel, côté A.', 'All six non-tanks stack on one spot true north towards A.', 'Alle sechs Nicht-Tanks sammeln sich im echten Norden auf einem Punkt in Richtung A.', 'タンク以外の6人は真北のA側で同じ位置に重なる。')],
        ],
      },
      {
        t: 83.7,
        title: T('Provocation après l’Estoc', 'Provoke after Heel', 'Nach Himmelsschritt provozieren', 'ヒール着弾後に挑発'),
        what: T('Le WAR provoque dès l’impact de l’Estoc sur son partenaire. Les trois Puissances partent au sud.', 'WAR provokes as Heel hits the other tank. Aim all three Mights south.', 'WAR spottet nach dem Himmelsschritt auf den Partner. Alle drei Hiebe gehen nach Süden.', '相方にヒールが着弾したら戦士が挑発。マイト3回を南に向ける。'),
        why: T('L’Estoc réduit la résistance au tranchant de sa cible pendant 15 secondes.', 'Heel reduces its target’s slashing resistance for 15 seconds.', 'Der Treffer senkt die Hiebresistenz des Ziels für 15 Sekunden.', '対象は15秒間、斬耐性が低下する。'),
        zones: (c) => [might(c, 83.7)],
        who: [
          ['t1', T('Provoque, mitige et garde les trois cônes au sud.', 'Provoke, mitigate and aim all three cones south.', 'Spotte, reduziere den Schaden und richte die Kegel nach Süden.', '挑発と軽減を使い、扇範囲3回を南へ。')],
          ['t2', T('Reste à l’ouest hors des cônes après l’Estoc.', 'Stay west outside the cleaves after Heel.', 'Nach dem Treffer im Westen außerhalb der Kegel bleiben.', 'ヒール後は西で扇範囲を避ける。')],
          ['healers', T('Soigne l’OT pour l’Estoc puis le WAR pour les cônes.', 'Heal OT for Heel, then WAR for the cleaves.', 'OT für den Himmelsschritt, danach WAR für die Hiebe heilen.', 'ヒールはST、3連撃は戦士を回復。')],
          ['dps', T('Reste au nord.', 'Stay north.', 'Bleib im Norden.', '北で待機。')],
        ],
      },
    ],
  },
  {
    key: 'sanctity', phase: 2, slides: 'LPDU · P2 · Sanctity of the Ward',
    title: T('Béatitude du Saint-Siège, épées et regards', 'Sanctity of the Ward, swords and gazes', 'Erhabenheit der Königsschar, Schwerter und Blicke', '蒼天の陣：聖杖・剣と視線'),
    intro: T('Repère Zéphirin, le chevalier noir (DRK), sur une diagonale. G1 va à l’opposé, G2 de son côté. Les épées passent avant les groupes de départ.', 'Find Zephirin, the dark knight (DRK), on a diagonal. G1 goes opposite him, G2 goes towards him. Swords take priority over starting groups.', 'Suche Zephirin, den Dunkelritter (DRK), auf einer Diagonalen. G1 geht auf die gegenüberliegende Seite, G2 zu ihm. Schwerter haben Vorrang vor den Startgruppen.', '斜めにいる暗黒騎士ゼフィラン（DRK）を探す。G1は反対側、G2は暗黒騎士側。剣マーカーが基本の組分けより優先。'),
    steps: [
      {
        t: 109, from: 103.8, draw: true,
        title: T('Ajuster entre partenaires', 'Swap with your role partner', 'Mit dem Rollenpartner tauschen', '同ロールで交代'),
        what: T('Constituez deux groupes de quatre au mur. Si une épée doit changer de côté, son partenaire de même rôle échange avec elle. Vérifiez séparément chaque paire T1/T2, H1/H2, M1/M2 et R1/R2.', 'Form two groups of four at the wall. If a sword must change sides, the matching role swaps with it. Check T1/T2, H1/H2, M1/M2 and R1/R2 independently.', 'Bildet zwei Vierergruppen an der Wand. Muss ein Schwert die Seite wechseln, tauscht sein Rollenpartner mit ihm. Prüft T1/T2, H1/H2, M1/M2 und R1/R2 getrennt.', '外周に4人ずつ分かれる。剣の人が移動する場合は同じ役割の相方と交代。T1/T2、H1/H2、M1/M2、R1/R2の各ペアで判断。'),
        zones: (c) => swordStacks(c, 111, 114),
        labels: (c) => c.fx('SACRED_SEVER', 111, 114).map((e, i) => ({
          at: offset(C, toward(C, e.pos), 12),
          text: fixed(i ? 'G2 · II' : 'G1 · I'),
        })),
        cases: [
          [oneSword, T('À l’opposé du DRK, avec G1.', 'Opposite the DRK with G1.', 'Gegenüber dem DRK bei G1.', '暗黒騎士の反対側、G1へ。')],
          [twoSwords, T('Côté DRK, avec G2.', 'On the DRK side with G2.', 'Auf der Seite des DRK bei G2.', '暗黒騎士側、G2へ。')],
          [noSword, T('Garde ton côté sauf si ton partenaire doit venir chez toi.', 'Keep your side unless your partner needs to come to you.', 'Bleib auf deiner Seite, außer dein Partner muss zu dir wechseln.', '相方がこちらへ来る場合だけ反対側へ移動。')],
        ],
        who: [
          [g1, T('Pars à l’opposé du DRK. Échange si tu as deux épées ou si ton partenaire en a une.', 'Start opposite the DRK. Swap if you have two swords or your partner has one.', 'Starte gegenüber dem DRK. Tausche bei zwei Schwertern auf dir oder einem auf deinem Partner.', '基本は暗黒騎士の反対側。自分が剣2本か相方が剣1本なら交代。')],
          [g2, T('Pars côté DRK. Échange si tu as une épée ou si ton partenaire en a deux.', 'Start towards the DRK. Swap if you have one sword or your partner has two.', 'Starte beim DRK. Tausche bei einem Schwert auf dir oder zwei auf deinem Partner.', '基本は暗黒騎士側。自分が剣1本か相方が剣2本なら交代。')],
        ],
      },
      {
        t: 111.9, draw: true, statusAt: 109,
        labels: wallEye,
        title: T('Éviter les deux regards', 'Look away from both gazes', 'Beiden Blicken ausweichen', '視線2つを回避'),
        what: T('Décale le groupe légèrement dans le sens des charges. À la fin du Regard du dragon, oriente ton personnage pour avoir Thordan et l’œil du mur hors de ton champ frontal. Les flèches montrent les orientations de cet exemple.', 'Offset your stack slightly in the charge direction. When Dragon’s Gaze resolves, turn your character so both Thordan and the wall eye are outside your frontal arc. Arrows show facings for this example.', 'Versetzt den Stack leicht in Ansturmrichtung. Beim Blick des Drachen drehst du dich so, dass weder Thordan noch das Auge an der Wand vor dir sind. Die Pfeile zeigen die Blickrichtungen dieses Beispiels.', '突進方向に少しずらして集合。竜の邪眼の判定時にトールダンと外周の目の両方を前方から外す。矢印はこの例でのキャラクターの向き。'),
        zones: (c) => [...swordStacks(c, 111, 112), ...blades(c, 111, 112), ...gazeArrows(c)],
        cases: [
          [T('Adelphel à l’est', 'Adelphel east', 'Adelphel im Osten', 'アデルフェルが東'), T('S’il part de l’est vers le sud, décale dans le sens horaire.', 'If he starts east and charges south, offset clockwise.', 'Startet er im Osten nach Süden, rücke im Uhrzeigersinn weiter.', '東から南へ突進するので時計回りにずらす。')],
          [T('Adelphel à l’ouest', 'Adelphel west', 'Adelphel im Westen', 'アデルフェルが西'), T('S’il part de l’ouest vers le sud, décale dans le sens antihoraire.', 'If he starts west and charges south, offset counterclockwise.', 'Startet er im Westen nach Süden, rücke gegen den Uhrzeigersinn weiter.', '西から南へ突進するので反時計回りにずらす。')],
        ],
        who: [[null, T('Tourne sur place avec ton groupe. Le premier partage frappe le porteur d’une épée.', 'Turn in place with your group. The first stack hits the one-sword player.', 'Drehe dich mit deiner Gruppe auf der Stelle. Der erste Treffer geht auf das einzelne Schwert.', 'その場で向きを変える。最初の頭割りは剣1本の人。')]],
      },
      {
        t: 114.2, draw: true, statusAt: 109, hide: ['330E'],
        title: T('Garder les deux groupes', 'Keep the stacks together', 'Beide Gruppen zusammenhalten', '4人ずつの頭割りを維持'),
        what: T('Les partages alternent une épée, deux épées, une épée, deux épées. Reste au bord entre les passages des paladins et surveille les orbes qui explosent dans leur sillage.', 'Stacks alternate one sword, two swords, one sword, two swords. Stay at the wall between paladin charges and watch the orbs exploding in their wake.', 'Die Treffer wechseln zwischen einem und zwei Schwertern, zweimal hintereinander. Bleib zwischen den Anstürmen an der Wand und beobachte die explodierenden Kugeln auf der Bahn.', '頭割りは剣1本→2本→1本→2本。ナイトの突進の合間も外周で固まり、通り道に残る光玉の爆発を見る。'),
        zones: (c) => [...swordStacks(c, 113, 116), ...blades(c, 113, 114), ...spheres(c, 114, 115)],
        cases: swordHits,
        who: [[null, T('Reste sur ton porteur d’épée jusqu’à votre deuxième partage, y compris pendant le déplacement.', 'Stay directly on your sword holder through your second stack hit, even while moving.', 'Bleib bis zum zweiten gemeinsamen Treffer genau auf deinem Schwertträger, auch in der Bewegung.', '移動中も自分の組の2回目が終わるまで剣マーカーの人にぴったり重なる。')]],
      },
      {
        t: 117.3, from: 114.65, draw: true, statusAt: 109, hide: ['330E'],
        title: T('Glisser ensemble le long du mur', 'Slide together along the wall', 'Gemeinsam an der Wand entlang', '外周沿いに組ごと移動'),
        what: T('Attends le passage de la dernière charge et l’explosion de l’orbe devant toi. Avance dans la zone libérée le long du mur, toujours dans le sens des charges. Évite les derniers orbes en groupe.', 'Wait for the last charge to pass and the orb ahead to explode. Follow the wall into the cleared space in the same direction as the charges. Dodge the last orbs together.', 'Warte auf den letzten Ansturm und die Explosion der Kugel vor dir. Gehe an der Wand in Ansturmrichtung in die freie Fläche. Weicht den letzten Kugeln gemeinsam aus.', '最後の突進が通り、進行方向の光玉が爆発したら、壁沿いに突進と同じ方向へ移動。最後の光玉も固まったまま避ける。'),
        zones: (c) => [...swordStacks(c, 116.9, 117.3), ...spheres(c, 117, 118.2)],
        cases: [
          [T('G1 · I', 'G1 · I', 'G1 · I', 'G1・剣1本'), T('Après ton deuxième coup, suis le mur et prépare les binômes.', 'After your second hit, follow the wall and prepare for pairs.', 'Folge nach deinem zweiten Treffer der Wand und bereite die Paare vor.', '2回目を受けてから壁沿いに移動し、ペアを準備。')],
          [T('G2 · II', 'G2 · II', 'G2 · II', 'G2・剣2本'), T('Prends le quatrième partage en mouvement avec ton groupe.', 'Take the fourth stack on the move with your group.', 'Teile den vierten Treffer mit deiner Gruppe in der Bewegung.', '移動しながら4発目を4人受け。')],
        ],
        who: [[null, T('Garde le rythme de ton groupe, puis retrouve le nord réel.', 'Match your group’s pace, then find true north again.', 'Bleib im Tempo deiner Gruppe und orientiere dich wieder am echten Norden.', '組の移動に合わせ、次は真北を確認。')]],
      },
    ],
  },
  {
    key: 'meteors', phase: 2, slides: 'LPDU · P2 · Sanctity / Meteors',
    title: T('Météores nord-sud et deux séries de tours', 'North–south meteors and two tower sets', 'Meteore Nord–Süd und zwei Turmserien', '南北メテオと2回の塔'),
    intro: T('Les supports (tanks et soigneurs) forment une catégorie, les DPS l’autre. Les deux météores tombent dans la même catégorie. Les porteurs partent toujours du nord et du sud.', 'Supports (tanks and healers) form one role group and DPS the other. Both meteors go to the same role group. Meteor players always start north and south.', 'Tanks und Heiler bilden eine Gruppe, DPS die andere. Beide Meteore treffen dieselbe Gruppe. Die Träger starten immer im Norden und Süden.', 'タンク・ヒーラー組とDPS組に分ける。メテオは同じ組の2人に付く。対象者の開始位置は必ず北と南。'),
    steps: [
      {
        t: 127, from: 118.25, draw: true, hide: hideGround,
        title: T('Forcer les météores au nord et au sud', 'Force meteors north and south', 'Meteore auf Nord und Süd bringen', 'メテオ対象を南北に揃える'),
        what: T('Repère ton binôme de départ. Après le marquage, un porteur à l’est ou à l’ouest échange avec le joueur de sa catégorie sur un axe nord ou sud libre. Le partenaire de l’autre catégorie reste en place.', 'Find your starting pair. After marks appear, a meteor player at east or west swaps with the player of the same role group at an open north or south spot. The other role group stays put.', 'Finde dein Startpaar. Ein markierter Spieler im Osten oder Westen tauscht mit dem Spieler seiner Rollengruppe auf einer freien Nord- oder Südposition. Die andere Rollengruppe bleibt stehen.', '基本のペアを確認。東西にメテオが付いたら、同じ組で空いている南北の人と交代。もう一方の組はそのまま。'),
        zones: (c) => [0, 90, 180, 270].map((deg) => c.circle(offset(C, rad(deg), 10), 2.4, 'safe', T('Binôme après échange', 'Pair after swaps', 'Paar nach dem Tausch', '交代後のペア'))),
        cases: [
          [T('Deux porteurs nord-sud', 'Both north–south', 'Beide Nord–Süd', '2人とも南北'), T('Aucun échange.', 'No swap.', 'Kein Tausch.', '交代なし。')],
          [T('Un porteur est-ouest', 'One east–west', 'Einer Ost–West', '東西に1人'), T('Échange avec le seul cardinal nord ou sud sans météore.', 'Swap into the only free north or south spot.', 'Tausche zur einzigen freien Nord- oder Südposition.', '南北のうちメテオがない側と交代。')],
          [T('Deux porteurs est-ouest', 'Both east–west', 'Beide Ost–West', '2人とも東西'), T('Échange dans le sens horaire, ouest vers nord et est vers sud.', 'Swap clockwise, west to north and east to south.', 'Tauscht im Uhrzeigersinn, West nach Nord und Ost nach Süd.', '時計回りに西は北、東は南と交代。')],
        ],
        who: pairSpots,
      },
      {
        t: 129.68, draw: true, hide: hideGround,
        title: T('Poser la glace entre les feux', 'Place ice between fires', 'Eis zwischen den Feuern ablegen', '炎の間に氷を置く'),
        what: T('Les binômes corrigés se placent à environ 10 yalms du centre sur les quatre axes. Le bord est frappé par un anneau et les diagonales par le feu. Attends la glace avant de partir en tour.', 'Post-swap pairs stand about 10 yalms from centre on the four cardinals. A donut hits the edge and fire hits the diagonals. Wait for ice before moving to towers.', 'Die getauschten Paare stehen etwa 10 Yalm von der Mitte auf den vier Hauptachsen. Ein Ring trifft den Rand, Feuer die Diagonalen. Warte vor dem Gang zum Turm auf das Eis.', '交代後のペアで中心から約10ヤルムの十字方向へ。外周はドーナツ、斜めは炎。氷の着弾を待って塔へ移動する。'),
        why: T('Chaque support attire une glace. Deux glaces qui touchent le même joueur le tuent.', 'Each support baits ice. Taking two ice hits is lethal.', 'Jeder Tank und Heiler lockt Eis an. Zwei Eistreffer sind tödlich.', '氷はタンク・ヒーラー4人に着弾。二重に受けると倒れる。'),
        zones: (c) => [
          c.donut(C, 15, 'danger', T('Anneau extérieur', 'Outer donut', 'Äußerer Ring', '外周ドーナツ')),
          ...fire(c), ...ice(c),
        ],
        cases: [
          [T('Supports marqués', 'Marks on supports', 'Tanks und Heiler markiert', 'タンク・ヒーラーにメテオ'), T('Le support a pu changer de côté. Le DPS garde son axe.', 'Supports may have swapped. DPS keep their original axes.', 'Tanks und Heiler können getauscht haben. DPS bleiben auf ihrer Achse.', 'タンク・ヒーラーが必要に応じて交代。DPSは基本位置。')],
          [T('DPS marqués', 'Marks on DPS', 'DPS markiert', 'DPSにメテオ'), T('Le support garde son axe. Le DPS rejoint son nouveau binôme si nécessaire.', 'Supports keep their original axes. DPS join their new partners if needed.', 'Tanks und Heiler bleiben auf ihrer Achse. DPS gehen gegebenenfalls zum neuen Partner.', 'タンク・ヒーラーは基本位置。DPSが必要に応じて交代。')],
        ],
        who: [
          ['sup', T('Pose ta glace sur l’axe en te superposant à ton DPS.', 'Drop ice on the cardinal, directly on your DPS partner.', 'Lege das Eis auf der Hauptachse direkt auf deinem DPS-Partner ab.', '担当方角の軸上でDPSの相方と重なって氷を置く。')],
          ['dps', T('Superpose-toi à ton tank ou soigneur jusqu’à l’impact de la glace.', 'Stack directly on your tank or healer until ice hits.', 'Stehe bis zum Eistreffer genau auf deinem Tank oder Heiler.', '氷が着弾するまで相方のタンクかヒーラーにぴったり重なる。')],
        ],
      },
      {
        t: 134.05, draw: true, hide: hideGround,
        title: T('Attribuer les huit premières tours', 'Assign the first eight towers', 'Die ersten acht Türme verteilen', '1回目の塔8本を分担'),
        what: T('Après la glace, quitte les flaques. La catégorie des météores a priorité au mur, même pour ses deux joueurs sans marque. Les deux porteurs cherchent des tours diamétralement opposées si possible.', 'Leave the puddles after ice. The meteor role group has priority at the wall, including its two unmarked players. The two carriers look for directly opposite towers when possible.', 'Verlasst nach dem Eis die Flächen. Die Meteorgruppe hat Vorrang außen, auch ihre beiden Unmarkierten. Die beiden Träger suchen möglichst genau gegenüberliegende Türme.', '氷の後は床を離れる。メテオが付いた組は無印2人も含め外塔優先。メテオ対象同士はできるだけ正反対の塔を選ぶ。'),
        zones: (c) => [...fire(c), ...ice(c), ...towers(c, 2, 134.1)],
        cases: [
          [prey, T('Regarde les tours en face. Maximise l’écart nord/sud, puis privilégie l’axe et le côté horaire. Avec 11 h au nord et 5 h ou 7 h au sud, prends 5 h au sud. Reste au bord pour la première comète.',
            'Check the opposite towers. Maximise the north–south gap, then prefer the cardinal and clockwise slots. With 11 north and 5 or 7 south, take 5 south. Stand at the outer edge for the first comet.',
            'Prüfe die Türme gegenüber. Wählt den größten Abstand, dann die Hauptachse, dann im Uhrzeigersinn. Bei 11 Uhr im Norden und 5 oder 7 Uhr im Süden nimm im Süden 5 Uhr. Bleib für den ersten Kometen am Außenrand.',
            '反対側の塔を確認。南北の間隔を最大にし、同じ場合は正面、次に時計回りを優先。北が11時で南が5時と7時なら南は5時を取る。1個目は塔の外周側で誘導。')],
          [sameSide, firstPriority],
          [otherSide, T('Prends la deuxième tour extérieure si elle existe. Sinon, cherche la tour intérieure juste après ton axe dans le sens horaire. Si elle manque, passe par le centre pour combler la tour libre.', 'Take the second outer tower if available. Otherwise look for the inner tower immediately clockwise of your cardinal. If it is missing, go through the middle to fill the spare tower.', 'Nimm den zweiten äußeren Turm, falls vorhanden. Sonst nimm den inneren Turm direkt im Uhrzeigersinn. Fehlt er, gehe durch die Mitte zum freien Turm.', '外塔が2本あれば残りを取る。1本なら自分の軸から時計回りに隣の内塔へ。なければ中央を経由して空き塔を埋める。')],
        ],
        who: [[null, T('Vérifie qui a priorité dans ton binôme et prends une tour seul.', 'Check who has priority in your pair and take a tower alone.', 'Kläre den Vorrang in deinem Paar und besetze einen Turm allein.', 'ペア内の優先を確認し、1人1本ずつ塔を取る。')]],
      },
      {
        t: 140.8, from: null, draw: true, hide: hideGround,
        title: T('Sept comètes par porteur', 'Seven comets per carrier', 'Sieben Kometen pro Träger', '1人7個ずつ誘導'),
        what: T('La première comète tombe juste après la tour. À chaque pose, cours dans le sens horaire en longeant le mur. Dépose la septième avant de finir le demi-tour. Les points indiquent le centre de chaque pose.', 'The first comet drops just after the tower. After each drop, run clockwise along the wall. Place the seventh before completing the half-turn. Dots mark the centre of each drop.', 'Der erste Komet fällt direkt nach dem Turm. Laufe nach jeder Ablage im Uhrzeigersinn an der Wand entlang. Lege den siebten vor Ende der halben Runde ab. Die Punkte markieren die Mitte jeder Ablage.', '塔の直後に1個目。落ちるたびに時計回りに外周沿いを走る。半周しきる前に7個目を置く。点は落下地点のみを示す。'),
        why: T('Deux comètes à moins de 5 yalms déclenchent un Choc miraculeux mortel. Couper la trajectoire vers le centre fait traverser le feu.', 'Two comets less than 5 yalms apart trigger a lethal Holy Impact. Cutting in towards the centre crosses fire.', 'Weniger als 5 Yalm Abstand zwischen zwei Kometen lösen einen tödlichen Einschlag aus. Der Weg durch die Mitte führt ins Feuer.', 'メテオ同士が5ヤルム未満だと致死の全体攻撃。内側にショートカットすると炎に入る。'),
        zones: (c) => [...fire(c), ...cometTrail(c)],
        cases: secondTowers,
        who: [[null, T('Avec un météore, utilise Sprint et marque le rythme des poses par de petits écarts le long du mur. Sinon, aligne-toi pour la deuxième série.', 'With a meteor, Sprint and pace each drop with small sidesteps along the wall. Otherwise line up for the second towers.', 'Mit Meteor sprintest du und taktest die Ablagen mit kleinen Seitenschritten an der Wand. Sonst richte dich für die zweite Turmserie aus.', 'メテオ対象はスプリントを使い、外周沿いに小さくジグザグに動いて落下間隔を調整。ほかの人は2回目の塔に向けて位置を調整。')]],
      },
      {
        t: 144.15, from: null, draw: true, hide: hideGround,
        title: T('Foi immuable, au mur ou au centre', 'Faith Unmoving, wall or middle', 'Fester Glaube, Wand oder Mitte', 'フェイスアンムーブは外周と中央で分担'),
        what: T('Pendant le cast de Grinnaux, les joueurs au mur activent leur anti-recul, porteurs compris. Ceux du centre se placent entre Grinnaux et leur tour pour prendre le recul de 16 yalms.', 'During Grinnaux’s cast, players at the wall use knockback immunity, including both meteor players. Those in the middle line up between Grinnaux and their tower for the 16-yalm push.', 'Während Grinnaux zaubert, nutzen alle an der Wand Rückstoßimmunität, auch die Meteorträger. Spieler in der Mitte stellen sich für den Rückstoß von 16 Yalm zwischen Grinnaux und ihren Turm.', 'グリノー詠唱中、メテオ対象を含め外周組はノックバック無効を使う。中央組はグリノーと担当塔の間に立ち、16ヤルム飛ばされる。'),
        zones: (c) => [...fire(c), ...towers(c, 3, 147.37), ...knockback(c)],
        cases: [
          [T('Au mur', 'At the wall', 'An der Wand', '外周組'), T('Utilise Portée de bras ou Stoïcisme avant l’impact et longe le mur jusqu’à ta tour.', 'Use Arm’s Length or Surecast before the hit and follow the wall to your tower.', 'Nutze vor dem Treffer Abtausch oder Unbeirrbarkeit und folge der Wand zu deinem Turm.', '判定前にアームズレングスか堅実魔。壁沿いに担当塔へ。')],
          [T('Au centre', 'In the middle', 'In der Mitte', '中央組'), T('Laisse-toi repousser depuis environ 2 yalms du centre, vers ta diagonale.', 'Take the push about 2 yalms from centre towards your diagonal.', 'Lass dich aus etwa 2 Yalm Entfernung zur Mitte in deine Diagonale stoßen.', '中央から約2ヤルム離れ、担当の斜め方向へ飛ばされる。')],
        ],
        who: [[null, T('Vérifie ta ligne vers la tour avant la fin du cast.', 'Check the line to your tower before the cast ends.', 'Prüfe vor Zauberende die Linie zu deinem Turm.', '詠唱完了までに塔への軸を確認。')]],
      },
      {
        t: 147.25, draw: true, hide: hideGround, statusAt: 144.15,
        title: T('Valider les huit tours extérieures', 'Soak the eight outer towers', 'Die acht äußeren Türme besetzen', '外塔8本に1人ずつ'),
        what: T('Une tour par repère LPDU. Vérifie que personne ne partage ta tour avant de revenir vers le nord. Les marques rappellent les deux porteurs du tirage.', 'One tower per LPDU waymark. Check you are alone in yours before regrouping north. Marks identify the two original carriers.', 'Ein Turm pro LPDU-Markierung. Prüfe, dass du allein in deinem Turm bist, bevor ihr im Norden zusammenkommt. Die Symbole zeigen die beiden ursprünglichen Träger.', 'LPDUのマーカーごとに塔が1本。自分の塔に1人だけいることを確認し、判定後は北へ集合。マーカーは元のメテオ対象を示す。'),
        zones: (c) => towers(c, 3, 147.37),
        cases: secondTowers,
        who: [[null, T('Reste dans ta tour jusqu’à l’impact de Conviction.', 'Stay in your tower until Conviction resolves.', 'Bleib bis zur Konviktion im Turm.', 'コンヴィクションの着弾まで塔を出ない。')]],
      },
    ],
  },
  {
    key: 'ultimate_end', phase: 2, slides: 'LPDU · P2 · Ultimate End',
    title: T('Fin ultime', 'Ultimate End', 'Ultimatives Ende', 'アルティメットエンド'),
    intro: T('À la disparition des tours, retrouvez-vous côté A. Les douze chevaliers entourent le groupe avant les dégâts de raid.', 'After towers, regroup towards A. The twelve knights surround the party before the raidwide.', 'Sammelt euch nach den Türmen in Richtung A. Die zwölf Ritter umringen die Gruppe vor dem Gruppenschaden.', '塔の後はA側に再集合。十二騎士が囲んだ後に全体攻撃。'),
    steps: [
      {
        t: 164.5, from: 148.2, npcs: (c) => c.npcs.filter(isThordan),
        title: T('Préparer les soins et la mitigation', 'Prepare healing and mitigation', 'Heilung und Schadensreduktion vorbereiten', '回復と軽減を合わせる'),
        what: T('Thordan revient au nord. Superposez-vous à huit légèrement au nord du centre pour recevoir les soins et les protections avant la Fin ultime.', 'Thordan returns north. All eight stack on a single spot just north of centre for healing and mitigation before Ultimate End.', 'Thordan kehrt im Norden zurück. Sammelt euch zu acht auf einem Punkt knapp nördlich der Mitte für Heilung und Schilde vor Ultimatives Ende.', 'トールダンが北に再出現。アルティメットエンド前に中央やや北の一点に8人で重なり、回復と軽減を受ける。'),
        zones: (c) => [
          ...c.npcs.filter((n) => !isThordan(n)).map((n) => c.circle(n.at, 1, 'split', T('Les douze chevaliers', 'The twelve knights', 'Die zwölf Ritter', '十二騎士'))),
          c.circle([100, 96], 3, 'stack', T('Point de regroupement', 'Regroup here', 'Sammelpunkt', '集合位置')),
        ],
        who: [
          ['healers', T('Remonte les PV après les tours et prépare les soins de groupe.', 'Top everyone up after towers and prepare party healing.', 'Heile nach den Türmen alle hoch und bereite Gruppenheilung vor.', '塔後のHPを戻し、全体回復を準備。')],
          [null, T('Rejoins les soigneurs et utilise ta mitigation prévue.', 'Join the healers and use your assigned mitigation.', 'Sammle dich bei den Heilern und nutze deine geplante Gruppen-Defensive.', 'ヒーラーに重なり、担当軽減を使う。')],
        ],
      },
    ],
  },
  {
    key: 'broad_swing', phase: 2, slides: 'LPDU · P2 · Broad Swing',
    title: T('Grand balayage et Explosion éthérée', 'Broad Swing and Aetheric Burst', 'Ausladender Schwung und Ätherschub', '大振りとエーテルバースト'),
    intro: T('Chaque série balaie trois secteurs de 120°. Les deux côtés avant frappent dans un ordre aléatoire, puis l’arrière. L’axe de chaque série est fixé au début de son cast.', 'Each set sweeps three 120° sectors. The two front sectors hit in random order, then the back. Each cast locks in its own axis at the start.', 'Jede Serie trifft drei Sektoren von 120°. Die beiden vorderen treffen in zufälliger Reihenfolge, dann der hintere. Die Achse steht für jede Serie bei Zauberbeginn fest.', '各セットは120度の扇範囲3回。前方左右がランダムな順番で攻撃された後、背面に来る。基準の向きは各詠唱開始時に決まる。'),
    steps: [
      {
        t: 178.55, from: 175,
        title: T('Dans le dos au premier coup', 'Start behind for the first swing', 'Beim ersten Hieb hinter den Boss', '1撃目は背面へ'),
        what: T('Au début du cast, repère la direction prise par Thordan. Place-toi derrière lui, près du centre de sa hitbox. Regarde quel flanc frappe en premier.', 'Read Thordan’s facing as the cast starts. Stand behind him, close to the centre of his hitbox. Watch which flank is hit first.', 'Merke dir Thordans Blickrichtung bei Zauberbeginn. Stelle dich hinter ihn, nahe an die Mitte seiner Trefferzone. Achte auf die zuerst getroffene Seite.', '詠唱開始時の向きを見て、背面のターゲットサークル中心寄りに入る。左右どちらが先に攻撃されるか見る。'),
        ...swingView(178.8),
        who: [[null, T('Reste dans le secteur arrière jusqu’au premier impact.', 'Hold the rear sector until the first hit.', 'Warte bis zum ersten Treffer im hinteren Sektor.', '1撃目の着弾まで背面で待つ。')]],
      },
      {
        t: 180.4,
        title: T('Entrer dans le premier secteur libéré', 'Step into the first cleared sector', 'In den ersten freien Sektor wechseln', '1撃目の跡へ入る'),
        what: T('Dès le premier coup, traverse vers sa zone. Le deuxième frappe l’autre flanc et le troisième balaie ton ancienne position derrière Thordan.', 'As soon as the first hit lands, move into its sector. The second hits the other flank and the third sweeps your old position behind Thordan.', 'Gehe direkt nach dem ersten Hieb in dessen Sektor. Der zweite trifft die andere Seite, der dritte deine alte Position hinter Thordan.', '1撃目が着弾したらその範囲に入る。2撃目は反対側、3撃目は最初に立っていた背面。'),
        ...swingView(178.8, true),
        who: [[null, T('Suis la première frappe, à droite ou à gauche, et attends la troisième.', 'Follow the first swing, right or left, and wait for the third.', 'Folge dem ersten Hieb nach rechts oder links und warte auf den dritten.', '左右どちらでも先に着弾した側に入り、3撃目を待つ。')]],
      },
      {
        t: 187.2, from: 183.55,
        title: T('Relire la deuxième orientation', 'Read the new facing', 'Neue Blickrichtung ablesen', '2セット目の向きを確認'),
        what: T('Thordan peut viser un autre joueur et inverser l’ordre des coups. Repars de son nouveau dos à la deuxième incantation.', 'Thordan can face a different player and reverse the swing order. Start behind his new facing on the second cast.', 'Thordan kann einen anderen Spieler anvisieren und die Reihenfolge wechseln. Gehe beim zweiten Zauber erneut hinter ihn.', '次は別の人を向くことがあり、左右の順番も変わる。2回目の詠唱開始時に改めて背面を取る。'),
        ...swingView(187.38),
        who: [[null, T('Reste proche de lui pour limiter le trajet vers le premier secteur.', 'Stay close for a short dodge into the first sector.', 'Bleib nah bei ihm, damit der Weg in den ersten Sektor kurz ist.', '移動距離を短くするためボスに近づく。')]],
      },
      {
        t: 189.1,
        title: T('Dernier balayage puis enrage', 'Final sweep and enrage', 'Letzter Schwung und Enrage', '最後の大振りと時間切れ'),
        what: T('Entre de nouveau dans la première zone libérée et garde-la jusqu’au troisième coup. Termine la phase avant la fin de l’Explosion éthérée.', 'Move into the first cleared sector again and hold it through the third hit. Finish the phase before Aetheric Burst completes.', 'Gehe erneut in den ersten freien Sektor und bleib bis zum dritten Treffer dort. Beende die Phase vor Abschluss von Ätherschub.', '再び1撃目の跡へ入り、3撃目まで待つ。エーテルバーストの詠唱完了までにフェーズを突破。'),
        ...swingView(187.38, true),
        who: [[null, T('Attaque depuis le secteur libéré, puis prépare la transition.', 'Attack from the cleared sector and prepare for the transition.', 'Greife aus dem freien Sektor an und bereite den Übergang vor.', '安全になった扇範囲から攻撃し、次フェーズに備える。')]],
      },
    ],
  },
];
