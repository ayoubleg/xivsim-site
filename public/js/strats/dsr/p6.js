// Double Dragons. P6 is the seventh segment of a journal, after the Rewind.
// LPDU order and seats: packs/dsr/strats/lpdu/bots/p6.rhai. Sizes: phases/p6/params.toml.
// The draw, dive lanes, cone bearings and ground snapshots come from the reference pull.
import { T } from '../lib.js';

const P6 = { phase: 7, slides: 'LPDU · DSR P6' };
const center = [100, 100];
const firstGroup = ['t1', 'h1', 'm1', 'r1'];
const vow = T('Vœu d’anéantissement', 'Mortal Vow', 'Schwur der Vergeltung', '滅殺の誓い');
const ice = T('Givrosouffle', 'Ice Breath', 'Eisatem', 'コールドブレス');
const fire = T('Pyrosouffle', 'Flame Breath', 'Flammenatem', 'フレイムブレス');
const wing = T('Aile sacrée', 'Hallowed Wings', 'Heilige Schwingen', 'ホーリーウィング');
const tail = T('Queue calorifique', 'Hot Tail', 'Schwelender Schweif', 'ヒートテイル');
const hotWing = T('Aile calorifique', 'Hot Wing', 'Flirrender Flügel', 'ヒートウィング');
const caut = T('Cautérisation', 'Cauterize', 'Kauterisieren', 'カータライズ');
const puddle = T('Flaque d’Akh Morn', 'Akh Morn puddle', 'Akh-Morn-Fläche', 'アク・モーンの床');
const cross = T('Fournaise', 'Flame Blast', 'Flammenhölle', 'フレイムブラスト');
const spread = T('Vengeance consumante', 'Spreading Flames', 'Flammende Rache', '復讐の炎');
const pair = T('Flammes enchevêtrées', 'Entangled Flames', 'Verwobene Flammen', '道連れの炎');
const hiddenGround = ['33B6', '1EB683']; // draw the orbs and puddles as zones
const byTime = (c, action, t) => c.fx(action, t - 0.2, t + 0.2);
const hasHit = (c, action, t) => c.fight.reference.effects.some((e) =>
  e.phase === c.phase && e.aid === c.fight.ids.action['AID_' + action] && Math.abs(e.t - t) < 0.2);

// A short tether can change colour several times. Use the last link to each player for this breath.
function tethers(c) {
  const links = new Map();
  for (const l of c.fight.reference.tethers) {
    if (l.phase === c.phase && l.t > c.t - 8 && l.t <= c.t) links.set(l.src, l.tgt);
  }
  return [...links].map(([r, dragon]) => {
    const at = c.n(dragon).at;
    return c.link(at, c.p(r), at[0] < 100 ? 'danger' : 'water', at[0] < 100 ? fire : ice);
  });
}

function breaths(c) {
  const t = c.t < 100 ? 18.45 : 138.75;
  const areas = [c.donut(center, 20, 'danger', T('Blizzard tourbillonnant', 'Swirling Blizzard', 'Blizzardwirbel', 'ブリザードサークル'))];
  for (const [action, tone, name] of [['FLAME_BREATH', 'danger', fire], ['ICE_BREATH', 'water', ice]]) {
    for (const e of byTime(c, action, t)) areas.push(c.cone(e.pos, (e.from[2] - 90) * Math.PI / 180, 12, 100, tone, name));
  }
  if (hasHit(c, 'DARK_ORB', t)) {
    const orbs = T('Orbes à partager entre tanks', 'Orbs shared by tanks', 'Orben für beide Tanks', 'タンク2人で頭割り');
    for (const action of ['DARK_ORB', 'HOLY_ORB']) areas.push(c.circle(byTime(c, action, t)[0].pos, 6, 'stack', orbs));
  } else {
    const glow = hasHit(c, 'DARK_BREATH', t) ? 'DARK_BREATH' : 'HOLY_BREATH';
    areas.push(c.cone(byTime(c, glow, t)[0].pos, center, 30, 50, 'danger', T('Gueule lumineuse', 'Glowing mouth', 'Leuchtendes Maul', '光る口の扇範囲')));
    areas.push(c.circle(byTime(c, 'STAGGERING_BREATH', t)[0].pos, 15, 'bait', T('Souffle ébranlant', 'Staggering Breath', 'Stoßender Atem', 'スタッガーブレス')));
  }
  return areas;
}

const oneGlow = T('Une gueule brille', 'One mouth glows', 'Ein Maul leuchtet', '片方の口が光る');
const bothGlow = T('Les deux brillent', 'Both glow', 'Beide leuchten', '両方の口が光る');
const shareOrbs = T('Les deux tanks se superposent juste au nord du centre pour partager les deux orbes.', 'Both tanks stack just north of centre to share both orbs.', 'Beide Tanks stehen knapp nördlich der Mitte zusammen und teilen beide Orben.', 'タンク2人は中央の少し北で重なり、オーブを2つとも受ける。');
const glowCases = (first) => [
  [oneGlow, first
    ? T('T1 au nord-ouest, T2 au nord-est. Le dragon qui brille souffle au centre. L’autre vise son tank avec un cercle de 15 y.', 'T1 north-west, T2 north-east. The glowing dragon breathes through centre. The other targets its tank with a 15y circle.', 'T1 nach Nordwesten, T2 nach Nordosten. Der leuchtende Drache speit durch die Mitte. Der andere trifft seinen Tank in einem Radius von 15 Yalm.', 'T1は北西、T2は北東。光る竜は中央に扇攻撃。もう一方のタンクには半径15ヤルムの円範囲。')
    : T('T1 au sud-ouest, T2 au sud-est. Laissez le centre au cône et gardez le cercle de 15 y loin de H1.', 'T1 south-west, T2 south-east. Clear the central cone and keep the 15y circle away from H1.', 'T1 nach Südwesten, T2 nach Südosten. Meidet den Kegel in der Mitte und haltet den 15-Yalm-Kreis von H1 fern.', 'T1は南西、T2は南東。中央の扇攻撃を避け、半径15ヤルムの円をH1に当てない。')],
  [bothGlow, shareOrbs],
];

const opening = {
  ...P6, key: 'opening',
  title: T('Les deux dragons', 'Double Dragons', 'Die beiden Drachen', '二天竜'),
  intro: T('Nidhogg à l’ouest, Hraesvelgr à l’est. Gardez le nord de l’arène comme repère.', 'Nidhogg west, Hraesvelgr east. Use arena north throughout.', 'Nidhogg im Westen, Hraesvelgr im Osten. Norden bleibt die feste Orientierung.', '西にニーズヘッグ、東にフレースヴェルグ。フィールドの北を基準にする。'),
  steps: [{
    t: 5.1,
    title: T('Une cible par tank', 'One dragon per tank', 'Je ein Drache pro Tank', 'タンクは1体ずつ担当'),
    what: T('Prenez les premières griffes. Les six autres joueurs forment un triangle au sud, par binômes de rôle.', 'Pick up the opening claws. The other six form a southern triangle in role pairs.', 'Fangt die ersten Drachenpranken ab. Die anderen sechs bilden im Süden ein Dreieck aus Rollenpaaren.', '最初のウィルムクロウを受ける。残る6人は同じロールの2人組で南に三角形を作る。'),
    zones: (c) => ['t1', 't2'].map((r, i) => c.link(i ? [122, 100] : [78, 100], c.p(r), 'bait', T('Griffe draconique', 'Wyrmclaw', 'Drachenpranke', 'ウィルムクロウ'))),
    who: [
      ['t1', T('Prends Nidhogg à l’ouest.', 'Take Nidhogg on the west.', 'Übernimm Nidhogg im Westen.', '西のニーズヘッグを取る。')],
      ['t2', T('Prends Hraesvelgr à l’est.', 'Take Hraesvelgr on the east.', 'Übernimm Hraesvelgr im Osten.', '東のフレースヴェルグを取る。')],
      ['melee', T('Placez-vous au sud, vers le centre.', 'Stand south, close to centre.', 'Steht südlich nahe der Mitte.', '中央寄りの南へ。')],
      ['healers', T('Placez-vous au sud-ouest.', 'Start south-west.', 'Startet im Südwesten.', '南西へ。')],
      ['ranged', T('Placez-vous au sud-est.', 'Start south-east.', 'Startet im Südosten.', '南東へ。')],
    ],
  }],
};

const wyrm1 = {
  ...P6, key: 'wyrm1',
  title: T('Souffles 1 · trois paires', 'Wyrmsbreath 1 · three pairs', 'Drachenodem 1 · drei Paare', '息吹1回目・3組のペア'),
  intro: T('Chaque pointe du triangle reçoit un lien de feu et un de glace. Les tanks lisent les gueules des dragons.', 'Each point of the triangle needs one fire and one ice tether. Tanks read the dragons’ mouths.', 'Jede Ecke des Dreiecks braucht eine Feuer- und eine Eisverbindung. Die Tanks beobachten die Mäuler.', '三角形の各頂点に炎と氷の線を1本ずつ集める。タンクは竜の口を見る。'),
  steps: [
    {
      t: 16.9, from: 11.4, draw: true, zones: tethers,
      title: T('G1 fixe, G2 ajuste', 'G1 anchors, G2 adjusts', 'G1 bleibt, G2 passt sich an', 'G1固定、G2が調整'),
      what: T('Comparez vos liens avec votre binôme. Conservez les paires déjà mixtes et échangez les joueurs du G2 entre les deux autres points.', 'Compare tethers with your partner. Keep mixed pairs in place and swap the G2 players of any two mismatched pairs.', 'Vergleicht eure Verbindungen. Gemischte Paare bleiben stehen. Tauscht die G2-Spieler der beiden gleichfarbigen Paare.', '相方と線の色を確認。異色ペアはそのまま。同色ペアが2組あれば、そのG2同士が入れ替わる。'),
      cases: [
        [T('Feu + glace', 'Fire + ice', 'Feuer + Eis', '炎＋氷'), T('Restez ensemble sur votre pointe.', 'Stay together on your point.', 'Bleibt zusammen an eurer Ecke.', 'その頂点で重なる。')],
        [T('Même élément', 'Same element', 'Gleiches Element', '同じ属性'), T('G2 rejoint l’ancre libre de l’autre couleur.', 'G2 joins the free anchor of the other colour.', 'G2 geht zum freien G1-Spieler der anderen Farbe.', 'G2は逆の色で調整が必要なG1の場所へ。')],
      ],
      who: [
        [['m1', 'h1', 'r1'], T('Gardez la position de départ de votre rôle.', 'Hold your role’s starting spot.', 'Bleibt auf der Startposition eurer Rolle.', '自分のロールの初期位置を維持する。')],
        [['m2', 'h2', 'r2'], T('Ajustez selon la couleur, puis serrez-vous contre votre partenaire.', 'Adjust by colour, then stack tightly with your partner.', 'Passt euch der Farbe an und steht dann dicht auf eurem Partner.', '色に合わせて移動し、相方にしっかり重なる。')],
        ['tanks', T('Vérifiez si une ou deux gueules brillent.', 'Check whether one or both mouths glow.', 'Prüft, ob ein oder beide Mäuler leuchten.', '光る口が片方か両方か確認。')],
      ],
    },
    {
      t: 18.3, draw: true, cases: glowCases(true), zones: breaths,
      title: T('Superposer les deux souffles', 'Overlap the two elements', 'Beide Elemente überlagern', '炎と氷を重ねる'),
      what: T('Tendez les liens à au moins 23 y du dragon, à l’intérieur de l’anneau de blizzard. Attendez la résolution des cônes et des frappes sur les tanks avant de vous écarter.', 'Stretch tethers at least 23y from the dragon while staying inside the blizzard ring. Wait for the cones and tank hits before spreading.', 'Spannt die Verbindungen auf mindestens 23 Yalm zum Drachen und bleibt im Innenkreis des Blizzards. Verteilt euch erst nach Kegeln und Tanktreffern.', '竜から23ヤルム以上離れて線を伸ばし、ブリザードの内側に留まる。扇攻撃とタンク攻撃が終わってから散開する。'),
      who: [
        ['tanks', T('Séparez-vous au nord ou partagez les orbes selon les gueules.', 'Split north or share the orbs according to the glow.', 'Je nach Leuchten im Norden trennen oder die Orben teilen.', '口の光り方に応じて北に分かれるか、オーブを頭割りする。')],
        [null, T('Prenez exactement un cône de chaque élément pour les annuler.', 'Take exactly one cone of each element to cancel both.', 'Nehmt je einen Kegel beider Elemente, damit sie sich aufheben.', '炎と氷の扇を1枚ずつ受けて相殺する。')],
      ],
    },
  ],
};

const akh = (second) => ({
  t: second ? 106.1 : 36.9, from: second ? 98 : 25.9,
  title: T('Akh Afah · deux groupes de quatre', 'Akh Afah · two groups of four', 'Akh Afah · zwei Vierergruppen', 'アク・アファー・4人ずつ頭割り'),
  what: T('Superposez-vous à quatre sur chaque soigneur, de part et d’autre du centre. Le porteur du Vœu garde son groupe.', 'Stack four directly on each healer on opposite sides of centre. The Vow holder stays with their own group.', 'Steht zu viert genau auf eurem Heiler, je eine Gruppe auf jeder Seite der Mitte. Wer den Schwur trägt, bleibt bei seiner Gruppe.', '中央を挟み、各ヒーラーの位置に4人ずつ重なる。誓いの対象者も自分のグループに入る。'),
  why: T('Chaque cercle de 4 y doit contenir quatre joueurs. Aucun joueur ne doit prendre les deux.', 'Each 4y circle needs four players. Nobody can take both.', 'In jeden 4-Yalm-Kreis gehören vier Spieler. Niemand darf beide abbekommen.', '半径4ヤルムの円に4人ずつ入る。両方を受けてはいけない。'),
  zones: (c) => ['h1', 'h2'].map((h) => c.circle(c.p(h), 4, 'stack', T('Partage à quatre', 'Four-player stack', 'Vierer-Stack', '4人頭割り'))),
  who: [
    [firstGroup, T('G1 sur H1, légèrement au nord.', 'G1 on H1, just north.', 'G1 auf H1, knapp nördlich.', 'G1は中央より少し北のH1に集合。')],
    [null, T('G2 sur H2, légèrement au sud.', 'G2 on H2, just south.', 'G2 auf H2, knapp südlich.', 'G2は中央より少し南のH2に集合。')],
  ],
});

const mortalVow = {
  ...P6, key: 'vow',
  title: T('Vœu d’anéantissement et Akh Afah 1', 'Mortal Vow and Akh Afah 1', 'Schwur der Vergeltung und Akh Afah 1', '滅殺の誓い＆アク・アファー1回目'),
  intro: T(
    'Toutes les 34 s, passez le Vœu du DPS initial aux deux tanks, puis à M1 (M2 si M1 a eu le premier Vœu) et enfin au caster. Sauf accord contraire, le premier tank suit la priorité WAR → GNB → PLD → DRK. Sur les cartes, T1 passe avant T2.',
    'Every 34s pass the Vow from the first DPS to both tanks, then M1 (M2 if M1 had the first Vow) and finally the caster. Unless agreed otherwise, the first tank follows WAR → GNB → PLD → DRK priority. The diagrams show T1 then T2.',
    'Gebt den Schwur alle 34 s vom ersten DD an beide Tanks weiter, danach an M1 (M2, falls M1 ihn zuerst hatte) und zuletzt an den Magier. Ohne Absprache gilt für den ersten Tank WAR → GNB → PLD → DRK. Die Karten zeigen T1 vor T2.',
    '誓いは34秒ごとに最初のDPSからタンク2人、M1（最初がM1ならM2）、最後にキャスターへ渡す。打ち合わせがなければ最初のタンクは戦士→ガンブレイカー→ナイト→暗黒騎士の優先順。図ではT1→T2。'),
  steps: [
    {
      t: 25.6, from: 18.6, draw: true,
      title: T('Isoler le premier Vœu', 'Isolate the first Vow', 'Ersten Schwur isolieren', '最初の誓いは1人で受ける'),
      what: T('Écartez-vous en cercle avant l’application du Vœu. Repérez le DPS touché et mémorisez son rôle pour les derniers passages.', 'Spread in a ring before the Vow lands. Note which DPS gets it for the last two passes.', 'Verteilt euch vor dem Schwur im Kreis. Merkt euch für die letzten beiden Übergaben, welchen DD er trifft.', '付与前に円状に散開。後半の受け渡しに備えて、対象になったDPSを覚えておく。'),
      zones: (c) => [c.circle(c.p(byTime(c, 'MORTAL_VOW_APPLY', 25.55)[0].targets[0]), 5, 'bait', vow)],
      cases: [
        [T('M1 touché', 'M1 targeted', 'M1 getroffen', 'M1に付与'), T('M2 prendra le troisième passage.', 'M2 takes the third pass.', 'M2 übernimmt beim dritten Wechsel.', '3回目はM2が受け取る。')],
        [T('R2 touché', 'R2 targeted', 'R2 getroffen', 'R2に付与'), T('R2 reprend le dernier Vœu. Les 100 s de « Vœu d’anéantissement rompu » se terminent environ 2 s avant le transfert.', 'R2 takes the final Vow again. The 100s Mortal Atonement expires about 2s before the pass.', 'R2 übernimmt den letzten Schwur erneut. Die 100 s von „Versiegte Vergeltung“ enden etwa 2 s vor der Übergabe.', '最後の誓いもR2が受け取る。「滅殺の償い」の100秒は受け渡しの約2秒前に切れる。')],
        [T('M2 ou R1', 'M2 or R1', 'M2 oder R1', 'M2またはR1'), T('Gardez M1 puis R2.', 'Keep M1 then R2.', 'Es bleibt bei M1, dann R2.', '通常通りM1、R2の順。')],
      ],
      who: [
        ['dps', T('Restez à plus de 5 y des autres jusqu’à l’impact.', 'Stay more than 5y from others until the hit.', 'Haltet bis zum Treffer mehr als 5 Yalm Abstand.', '着弾まで他の人から5ヤルムより離れる。')],
        [null, T('Laissez les quatre DPS seuls puis reformez vos groupes.', 'Give each DPS space, then reform your groups.', 'Gebt den vier DDs Platz und bildet danach wieder eure Gruppen.', 'DPS4人から離れ、着弾後に再集合する。')],
      ],
    },
    akh(false),
  ],
};

const passRules = [
  T('Le DPS porteur rejoint T1 au centre après les Écailles.', 'The marked DPS meets T1 at centre after the Plumes.', 'Der markierte DD trifft T1 nach den Federn in der Mitte.', 'フェザー後、誓いを持つDPSは中央でT1に渡す。'),
  T('Une fois les flammes résolues, T1 retrouve T2 au centre.', 'Once the flames resolve, T1 meets T2 at centre.', 'Nach den Flammen trifft T1 in der Mitte auf T2.', '炎の処理後、中央でT1からT2に渡す。'),
  T('T2 passe le Vœu au centre à M1, ou à M2 si M1 avait le premier Vœu.', 'T2 passes at centre to M1, or to M2 if M1 held the first Vow.', 'T2 übergibt in der Mitte an M1. Hatte M1 den ersten Schwur, übernimmt M2.', '中央でT2からM1に渡す。最初がM1ならM2が受け取る。'),
  T('Après l’Atterrissage, le mêlée et le caster restent au mur nord. Si le caster a eu le premier Vœu, vérifiez que « Vœu d’anéantissement rompu » a disparu avant le passage.', 'After Touchdown, the melee and caster stay at the north wall. If the caster held the first Vow, check that Mortal Atonement has fallen off before the pass.', 'Nach dem Himmelssturz bleiben der Nahkämpfer und der Magier an der Nordwand. Hatte der Magier den ersten Schwur, prüft vor der Übergabe, ob „Versiegte Vergeltung“ abgelaufen ist.', 'タッチダウン後、近接とキャスターは北端に残る。最初の誓いがキャスターなら、受け渡し前に「滅殺の償い」が切れたことを確認する。'),
];
const pass = (n) => {
  const t = [59.45, 93.5, 127.6, 161.65][n - 1];
  const meet = T('Superposez-vous jusqu’au transfert.', 'Stack together until the transfer.', 'Bleibt bis zur Übergabe zusammen.', '受け渡し完了まで重なる。');
  const leave = n === 4
    ? T('Quittez le mur nord dès l’impact de l’Atterrissage.', 'Leave the north wall as soon as Touchdown hits.', 'Verlasst die Nordwand direkt nach dem Himmelssturz.', 'タッチダウン着弾後、すぐ北端から離れる。')
    : T('Libérez le centre et attendez la transmission.', 'Clear centre and wait for the transfer.', 'Haltet die Mitte bis zur Übergabe frei.', '受け渡しが終わるまで中央を空ける。');
  const check = T('Vérifiez qui a reçu le premier Vœu avant de vous placer.', 'Check who had the first Vow before moving into place.', 'Prüft vor dem Aufstellen, wer den ersten Schwur hatte.', '最初に誓いを受けた人を確認してから位置につく。');
  // Only the second pass belongs to the same two players on every pull.
  const fixed = ['t1', 'tanks', 't2', 'r2'][n - 1];
  const variable = ['dps', null, 'melee', 'melee'][n - 1];
  return {
    t, from: [51.6, 89.75, 122, 158.4][n - 1], hide: hiddenGround,
    title: T('Passage du Vœu ' + n, 'Vow pass ' + n, 'Schwurübergabe ' + n, '誓いの受け渡し' + n + '回目'),
    what: passRules[n - 1],
    why: T('Un seul partenaire doit être à moins de 5 y du porteur à l’expiration.', 'Exactly one partner must be within 5y of the holder at expiry.', 'Beim Ablauf darf genau ein Partner im Umkreis von 5 Yalm um den Träger stehen.', '効果終了時、所持者の半径5ヤルム以内に受け取り役だけが入る。'),
    zones: (c) => [c.circle(byTime(c, 'MORTAL_VOW_PASS', t + 0.15)[0].pos, 5, 'stack', vow)],
    draw: n !== 2,
    cases: n === 2 ? [] : [
      [T('Porteur et receveur', 'Holder and receiver', 'Träger und Empfänger', '所持者と受け取り役'), meet],
      [T('Les six autres', 'Other six', 'Andere sechs', '残り6人'), leave],
    ],
    who: [
      [fixed, meet],
      ...(variable ? [[variable, check]] : []),
      [null, leave],
    ],
  };
};

// Cauterize is aligned with the lane, regardless of whom a dragon happens to face.
function lane(c, dragon, t, tone = 'danger', name = caut) {
  const [x, y] = byTime(c, 'CAUTERIZE_' + dragon, t)[0].from;
  return c.rect([x, y], y < 100 ? Math.PI / 2 : -Math.PI / 2, 80, 22, tone, name);
}

function hot(c, t) {
  return hasHit(c, 'HOT_TAIL_AOE', t)
    ? [c.rect([78, 100], 0, 50, 16, 'danger', tail)]
    : [85.5, 114.5].map((y) => c.rect([78, y], 0, 50, 21, 'danger', hotWing));
}
const headCases = [
  [T('Tête basse', 'Head down', 'Kopf unten', '頭が低い'), T('Les deux plus proches de Hraesvelgr sont ciblés. Tanks à l’est de la zone sûre, groupe à l’ouest.', 'Hraesvelgr targets the nearest two. Tanks east in the safe area, party west.', 'Hraesvelgr trifft die beiden Nächsten. Tanks im Osten der sicheren Fläche, Gruppe im Westen.', 'フレースヴェルグに近い2人が対象。安地の東にタンク、西に他6人。')],
  [T('Tête haute', 'Head up', 'Kopf oben', '頭が高い'), T('Les deux plus éloignés sont ciblés. Tanks à l’ouest de la zone sûre, groupe à l’est.', 'The farthest two are targeted. Tanks west in the safe area, party east.', 'Es trifft die beiden Entferntesten. Tanks im Westen der sicheren Fläche, Gruppe im Osten.', '遠い2人が対象。安地の西にタンク、東に他6人。')],
];
const wings = (first) => ({
  t: first ? 50.85 : 119.1, from: first ? 42.8 : 112.5,
  title: T('Faire viser les deux tanks', 'Bait both Plumes on tanks', 'Beide Federn auf die Tanks lenken', 'フェザーをタンク2人に誘導'),
  what: first
    ? T('Évitez la moitié de l’aile brillante et la colonne de Nidhogg. Dans le quart restant, lisez la hauteur de la tête de Hraesvelgr.', 'Avoid the glowing wing’s half and Nidhogg’s lane. In the remaining quarter, read Hraesvelgr’s head height.', 'Meidet die Hälfte des leuchtenden Flügels und Nidhoggs Bahn. Achtet im freien Viertel auf Hraesvelgrs Kopfhaltung.', '光る翼側の半面とニーズヘッグの突進を避ける。残った4分の1でフレースヴェルグの頭の高さを見る。')
    : T('Du côté de l’aile éteinte, alignez-vous près de la médiane pour Aile calorifique ou vers le bord pour Queue calorifique. Relisez la tête de Hraesvelgr.', 'On the unlit side, line up near the midline for Hot Wing or towards the edge for Hot Tail. Read Hraesvelgr’s head again.', 'Bleibt auf der unbeleuchteten Seite. Stellt euch bei Flirrender Flügel nahe der Mittellinie auf, bei Schwelender Schweif weiter außen. Prüft den Kopf erneut.', '光っていない翼側で、ヒートウィングなら中央線寄り、ヒートテイルなら外周寄りに横一列。再度、頭の高さを確認。'),
  why: T('Chaque tank doit être seul dans son cercle de 10 y. Pour la place intérieure, LPDU donne la priorité GNB > DRK > PLD > WAR.', 'Each tank must be alone in their 10y circle. LPDU inner spot priority is GNB > DRK > PLD > WAR.', 'Jeder Tank steht allein in seinem 10-Yalm-Kreis. Für den inneren Platz gilt bei LPDU GNB > DRK > PLD > WAR.', '各タンクの半径10ヤルム以内に他の人を入れない。LPDUの内側優先順はガンブレ＞暗黒＞ナイト＞戦士。'),
  cases: headCases,
  zones: (c) => {
    const t = first ? 50.9 : 119.15;
    const south = hasHit(c, 'HALLOWED_WINGS_AOE_LEFT', t);
    return [
      c.rect([122, south ? 111 : 89], Math.PI, 50, 22, 'danger', wing),
      ...(first ? [lane(c, 'N', 51.08)] : hot(c, t)),
      ...byTime(c, 'HALLOWED_PLUME', first ? 51.07 : t).map((e) => c.circle(e.pos, 10, 'bait', T('Écaille sacrée', 'Hallowed Plume', 'Geweihte Feder', 'ホーリーフェザー'))),
    ];
  },
  who: [
    ['t1', T('Dans cet exemple, prends la place extérieure.', 'In this example, take the outer spot.', 'Nimm in diesem Beispiel den äußeren Platz.', 'この例では外側を担当。')],
    ['t2', T('Dans cet exemple, prends la place intérieure.', 'In this example, take the inner spot.', 'Nimm in diesem Beispiel den inneren Platz.', 'この例では内側を担当。')],
    [null, T('Superposez-vous à six du côté opposé aux tanks.', 'Stack all six on one spot opposite the tanks.', 'Steht zu sechst auf einem Punkt gegenüber den Tanks.', 'タンクと反対側の1か所に6人で重なる。')],
  ],
});

// Wroth: four stack snapshots and three waves of three crosses.
// Use the actual hit positions, not the next sampled frame of a party already moving away.
const mornHits = (c) => [...byTime(c, 'AKH_MORN_FIRST', 75.9), ...c.fx('AKH_MORN_REST', 77.4, 80.9)];
const pools = (c, count) => mornHits(c).slice(0, count).map((e) => c.circle(e.pos, 6, 'void', puddle));
const wave = (c, n) => byTime(c, 'FLAME_BLAST', [79.09, 81.08, 84.11][n - 1]);
const crosses = (c, n) => wave(c, n).map((e) => c.cross(e.pos, 0, 6, n === 2 ? 'next' : 'danger', cross));
const stage = {
  t: 72.35, from: 67.1, hide: hiddenGround,
  title: T('Où commencer le J ?', 'Where does the J start?', 'Wo beginnt das J?', 'J字移動の起点'),
  what: T('Partez du côté de Nidhogg, sauf si Hraesvelgr plonge à l’ouest. Dans ce cas, partez de l’est. Le troisième trio d’orbes indique la rangée de départ.', 'Start on Nidhogg’s side unless Hraesvelgr dives through the west lane. In that case start east. The third trio of orbs gives the starting row.', 'Beginnt auf Nidhoggs Seite, außer Hraesvelgr stürzt im Westen herab. Startet dann im Osten. Die dritte Dreiergruppe von Kugeln zeigt die Startreihe.', '基本はニーズヘッグ側から開始。西にフレースヴェルグが突進する場合は東から。3組目の玉を見て開始する列を決める。'),
  zones: (c) => [
    lane(c, 'H', 76),
    ...[1, 2, 3].flatMap((n) => wave(c, n).map((e) => c.circle(e.pos, 1.1, n === 3 ? 'bait' : 'next',
      n === 3 ? T('Troisième trio', 'Third trio', 'Dritte Gruppe', '3組目') : T('Deux premiers trios', 'First two trios', 'Erste zwei Gruppen', '1・2組目')))),
    c.link(c.p('h1'), mornHits(c)[0].pos, 'move', T('Premier partage', 'First stack', 'Erster Stack', '1回目の頭割り')),
  ],
  cases: [
    [T('Dernier trio au nord', 'Last trio north', 'Letzte Gruppe im Norden', '3組目が北'), T('Commencez au nord et revenez au sud.', 'Start north and return south.', 'Beginnt im Norden und lauft nach Süden zurück.', '北から始めて南へ戻る。')],
    [T('Dernier trio au sud', 'Last trio south', 'Letzte Gruppe im Süden', '3組目が南'), T('Commencez au sud et revenez au nord.', 'Start south and return north.', 'Beginnt im Süden und lauft nach Norden zurück.', '南から始めて北へ戻る。')],
  ],
  who: [[null, T('Rejoignez le même point à huit, quelles que soient vos flammes.', 'All eight meet at one point regardless of your flame debuff.', 'Trefft euch ungeachtet der Flammen zu acht auf einem Punkt.', '炎のデバフに関係なく8人で同じ場所に集合。')]],
};

const mornMoves = [
  T('Partagez le premier impact hors de la charge, puis longez le bord en diagonale vers le deuxième point.', 'Share the first hit outside the dive, then move diagonally along the edge towards the second spot.', 'Teilt den ersten Treffer außerhalb der Sturzflugbahn und geht schräg am Rand zum zweiten Punkt.', '突進を避けて1発目を頭割りし、外周に沿って斜めに2地点目へ。'),
  T('Après le deuxième impact, continuez en diagonale vers le bord de la rangée choisie. Gardez les flaques derrière vous.', 'After hit two, keep going diagonally towards the edge of your chosen row. Leave the puddles behind you.', 'Geht nach dem zweiten Treffer schräg weiter zum Rand der gewählten Reihe. Lasst die Flächen hinter euch.', '2発目の後も選んだ列の外周へ斜めに進む。床を後方に捨てる。'),
  T('Les croix centrales explosent avec le troisième impact. Une fois les deux passés, incurvez la trajectoire vers l’intérieur.', 'The central crosses go off with hit three. Once both resolve, curve back inwards.', 'Mit dem dritten Treffer explodieren die Kreuze in der Mitte. Biegt danach nach innen ab.', '3発目と同時に中央の十字が爆発。両方を確認したら内側に曲がる。'),
  T('Partagez le quatrième impact puis quittez la dernière flaque vers le centre. La deuxième vague de croix frappe juste après.', 'Share the fourth hit, then leave the final puddle towards centre. The second wave of crosses hits just afterwards.', 'Teilt den vierten Treffer und verlasst die letzte Fläche zur Mitte hin. Kurz darauf trifft die zweite Kreuzwelle.', '4発目を頭割りしたら中央へ抜けて最後の床を避ける。直後に2組目の十字が発動。'),
];
const morn = (n) => ({
  t: [75.9, 77.55, 79.11, 80.67][n - 1], movers: [], hide: hiddenGround,
  title: T('Akh Morn · impact ' + n, 'Akh Morn · hit ' + n, 'Akh Morn · Treffer ' + n, 'アク・モーン' + n + '発目'),
  what: mornMoves[n - 1],
  zones: (c) => {
    const hits = mornHits(c);
    const at = hits[n - 1].pos;
    return [
      ...(n === 1 ? [lane(c, 'H', 76)] : []),
      ...(n >= 3 ? crosses(c, n - 2) : []),
      ...pools(c, n - 1),
      c.circle(at, 6, 'stack', T('Akh Morn à huit', 'Eight-player Akh Morn', 'Akh Morn zu acht', 'アク・モーン8人頭割り')),
      c.link(at, n === 4 ? c.p('h1', 84) : hits[n].pos, 'move', T('Après l’impact', 'After the hit', 'Nach dem Treffer', '着弾後に移動')),
    ];
  },
  who: [[null, T('Superposez-vous à huit sur la cible. Avancez ensemble dès le coup reçu.', 'Stack all eight directly on the target. Move as one just after the hit.', 'Steht zu acht direkt auf der Zielperson. Lauft direkt nach dem Treffer gemeinsam los.', '対象者の位置に8人で重なり、着弾直後に全員で進む。')]],
});
const exit = {
  t: 84.1, from: 80.7, hide: hiddenGround,
  title: T('Attendre les dernières croix', 'Wait for the last crosses', 'Letzte Kreuze abwarten', '最後の十字を待つ'),
  what: T('Restez au centre jusqu’à la troisième explosion. Lisez le sort de Nidhogg et repérez votre place sur la ligne de sortie.', 'Wait at centre for wave three to explode. Read Nidhogg’s cast and find your slot on the exit line.', 'Wartet in der Mitte auf die dritte Explosion. Lest Nidhoggs Zauber und bestimmt euren Platz auf der Linie.', '中央で3組目の爆発を待つ。ニーズヘッグの詠唱を見て次の列と自分の位置を決める。'),
  cases: [
    [hotWing, T('Restez sur la ligne est-ouest du centre.', 'Stay on the east–west centre line.', 'Bleibt auf der Ost-West-Mittellinie.', '中央の東西ラインに残る。')],
    [tail, T('Prenez la rangée opposée au départ du J, au-delà de la bande centrale.', 'Take the row opposite the start of the J, beyond the centre strip.', 'Nehmt die Reihe gegenüber dem Start des J, außerhalb des Mittelstreifens.', 'J字開始位置とは逆側の列で中央の帯を避ける。')],
  ],
  zones: (c) => [...pools(c, 4), ...crosses(c, 3)],
  who: [[null, T('Classez les joueurs de chaque catégorie dans l’ordre M1, M2, R1, R2, H1, H2, T1, T2.', 'Rank each category in order M1, M2, R1, R2, H1, H2, T1, T2.', 'Sortiert jede Kategorie nach M1, M2, R1, R2, H1, H2, T1, T2.', '各グループ内でM1、M2、R1、R2、H1、H2、T1、T2の順に並べる。')]],
};
const flames = {
  t: 88.8, events: [29739, 29740, 29741, 27948, 27950], draw: true, hide: hiddenGround,
  title: T('Quatre solos et deux duos', 'Four singles and two pairs', 'Vier Einzelne und zwei Paare', '散開4人と2人組が2組'),
  what: T('Depuis Nidhogg à l’ouest, placez les quatre dispersions jusqu’au centre, puis les deux duos vers Hraesvelgr. Gardez la ligne après le sort jusqu’à la résolution des flammes.', 'From Nidhogg in the west, place the four spreads up to centre, then the two pairs towards Hraesvelgr. Hold the line after the cast until the flames resolve.', 'Von Nidhogg im Westen aus stehen die vier Einzelnen bis zur Mitte, dann die beiden Paare Richtung Hraesvelgr. Haltet die Position nach dem Zauber bis zu den Flammentreffern.', '西のニーズヘッグ側から中央まで散開4人、次にフレースヴェルグ側に2組のペア。詠唱後も炎の着弾まで位置を維持。'),
  cases: [
    [spread, T('Prenez l’une des quatre places à 6 y d’intervalle. La quatrième est au centre de la ligne.', 'Take one of four spots 6y apart. The fourth is the middle of the line.', 'Nehmt einen der vier Plätze mit 6 Yalm Abstand. Der vierte liegt in der Mitte der Linie.', '6ヤルム間隔で4人が散開。4人目は列の中央。')],
    [pair, T('Superposez-vous par deux. Premier duo à l’est du centre, second au bord est.', 'Stack in pairs. First pair east of centre, second at the east edge.', 'Steht paarweise aufeinander. Erstes Paar östlich der Mitte, zweites am Ostrand.', '2人ずつ重なる。1組目は中央の東、2組目は東端。')],
    [T('Sans flamme', 'No flame', 'Ohne Flamme', '炎なし'), T('Dans le simulateur, rejoignez le porteur de partage de même rang.', 'In the sim, join the stack holder with the same rank.', 'Geht im Simulator zum Stack-Träger mit demselben Rang.', 'シミュレーターでは同じ順位の頭割り対象とペアになる。')],
  ],
  zones: (c) => [
    ...pools(c, 4), ...hot(c, 88.83),
    ...byTime(c, 'SPREADING_FLAMES', 89.68).map((e) => c.circle(e.pos, 5, 'bait', spread)),
    ...byTime(c, 'ENTANGLED_FLAMES', 89.68).map((e) => c.circle(e.pos, 4, 'stack', pair)),
  ],
  who: [[null, T('Appliquez la priorité M1 → M2 → R1 → R2 → H1 → H2 → T1 → T2 séparément pour chaque type de flamme et pour les joueurs sans flamme.', 'Use M1 → M2 → R1 → R2 → H1 → H2 → T1 → T2 separately for each flame and for players without a flame.', 'Nutzt M1 → M2 → R1 → R2 → H1 → H2 → T1 → T2 getrennt für jede Flammenart und für Spieler ohne Flamme.', '散開・頭割り・炎なしの各グループで、M1 → M2 → R1 → R2 → H1 → H2 → T1 → T2の優先順を使う。')]],
};

const wyrm2 = {
  ...P6, key: 'wyrm2',
  title: T('Souffles 2 · cinq au nord, un au sud', 'Wyrmsbreath 2 · five north, one south', 'Drachenodem 2 · fünf im Norden, einer im Süden', '息吹2回目・北5人、南1人'),
  intro: T('Cette fois, chaque joueur lié conserve son élément pour la double Cautérisation. Prenez un seul souffle chacun.', 'This time each tethered player keeps their element for double Cauterize. Take exactly one breath each.', 'Diesmal behält jeder verbundene Spieler sein Element für das doppelte Kauterisieren. Nehmt je einen Atem.', '今回はダブルカータライズに向けて線の属性を残す。1人1枚だけ扇を受ける。'),
  steps: [
    {
      t: 137.1, from: 131.75, draw: true, zones: tethers,
      title: T('Étirez les six liens', 'Stretch all six tethers', 'Alle sechs Verbindungen spannen', '6本の線を伸ばす'),
      what: T('H1 reste seul au sud. Au nord, placez les liens de glace à l’ouest et ceux de feu à l’est. La couleur majoritaire au nord prend le milieu de l’arc.', 'H1 stands alone south. In the north, sort ice tethers west and fire tethers east. The majority colour in the north takes the middle of the arc.', 'H1 steht allein im Süden. Im Norden kommen Eisverbindungen nach Westen und Feuerverbindungen nach Osten. Die häufigere Farbe im Norden besetzt die Mitte des Bogens.', 'H1は南に1人。北は氷線を西、炎線を東に並べる。北側で3人いる属性が弧の中央に入る。'),
      cases: [
        [T('Soigneurs différents', 'Healers differ', 'Verschiedene Heilerfarben', 'ヒーラーが異色'), T('H2 garde le milieu de l’arc nord.', 'H2 keeps the middle of the north arc.', 'H2 bleibt mittig im Nordbogen.', 'H2は北の弧の中央に固定。')],
        [T('Même couleur', 'Same colour', 'Gleiche Farbe', 'ヒーラーが同色'), T('H2 échange avec le DPS le plus proche de couleur opposée.', 'H2 swaps with the nearest DPS of the opposite colour.', 'H2 tauscht mit dem nächsten DD der anderen Farbe.', 'H2は逆の色のDPSのうち最も近い人と交代。')],
      ],
      who: [
        ['h1', T('Ancre de régénération, plein sud.', 'Regen anchor, due south.', 'Regenerationsheiler, genau nach Süden.', 'ピュアヒーラーは真南に固定。')],
        ['h2', T('Ancre de bouclier, compare ton lien à celui de H1.', 'Shield anchor, compare your tether to H1’s.', 'Schildheiler, vergleiche deine Farbe mit H1.', 'バリアヒーラーはH1の線と比較する。')],
        ['dps', T('Laissez la place centrale à H2 ou à son remplaçant. Prenez une place libre de votre couleur.', 'Leave the middle to H2 or their swap. Take a free spot of your colour.', 'Lasst die Mitte für H2 oder dessen Tauschpartner frei. Nehmt einen freien Platz eurer Farbe.', '中央はH2か交代相手に譲り、自分の色の空き位置へ。')],
        ['tanks', T('Relisez les gueules. La séparation se fait au sud cette fois.', 'Read the mouths again. This time the split is south.', 'Prüft die Mäuler erneut. Diesmal trennt ihr euch im Süden.', '口の光り方を再確認。今回の散開は南側。')],
      ],
    },
    {
      t: 138.6, draw: true, cases: glowCases(false), zones: breaths,
      title: T('Séparer les cônes', 'Keep the cones apart', 'Kegel trennen', '扇を分ける'),
      what: T('Restez dans le cercle intérieur du blizzard, à au moins 23 y de votre dragon. Deux éléments sur la même personne annuleraient l’effet nécessaire à la suite.', 'Stay inside the blizzard ring, at least 23y from your dragon. Taking both elements would cancel the effect needed next.', 'Bleibt innerhalb des Blizzardrings und mindestens 23 Yalm von eurem Drachen entfernt. Beide Elemente zusammen würden den benötigten Effekt aufheben.', 'ブリザードの内側で竜から23ヤルム以上離れる。両属性を受けると次に必要なデバフが消える。'),
      who: [
        ['tanks', T('Séparez-vous au sud ou partagez les orbes.', 'Split south or share the orbs.', 'Trennt euch im Süden oder teilt die Orben.', '南で散開、またはオーブを頭割り。')],
        [null, T('Gardez votre écart jusqu’aux impacts, puis vérifiez votre effet.', 'Hold your spacing until the hits, then check your status.', 'Haltet bis zu den Treffern Abstand und prüft dann euren Status.', '着弾まで間隔を保ち、その後デバフを確認。')],
      ],
    },
  ],
};

const freeze = T('Congélation graduelle', 'Freezing', 'Allmähliche Kühlung', '徐々に氷結');
const boil = T('Chaleur graduelle', 'Boiling', 'Nagende Hitze', '徐々にヒート');
const dives = {
  t: 150.15, statusAt: 149.45, from: 145.05, draw: true,
  title: T('Choisir son dragon', 'Choose your dragon', 'Den Drachen wählen', '突進を受ける竜を選ぶ'),
  what: T('Regardez les dragons au nord dès leur retour. Changez de côté si nécessaire pour vous placer derrière le tank de l’élément opposé.', 'Find both dragons in the north as they return. Cross if needed to stand behind the tank in the opposite element’s lane.', 'Sucht die Drachen bei ihrer Rückkehr im Norden. Wechselt bei Bedarf hinter den Tank in der Bahn des entgegengesetzten Elements.', '北に戻る2体の竜の位置を確認。必要なら左右を入れ替え、逆属性の竜の正面にいるタンクの後ろへ。'),
  cases: [
    [freeze, T('Allez devant Nidhogg, le dragon de feu.', 'Go to Nidhogg, the fire dragon.', 'Geht zum Feuerdrachen Nidhogg.', '炎のニーズヘッグ側へ。')],
    [boil, T('Allez devant Hraesvelgr, le dragon de glace. Arrêtez-vous avant Chaleur.', 'Go to Hraesvelgr, the ice dragon. Stop before Pyretic.', 'Geht zum Eisdrachen Hraesvelgr. Bleibt vor Pyretisch stehen.', '氷のフレースヴェルグ側へ。ヒートになる前に止まる。')],
  ],
  zones: (c) => [
    lane(c, 'N', 151.23, 'bait', T('Nidhogg · feu', 'Nidhogg · fire', 'Nidhogg · Feuer', 'ニーズヘッグ・炎')),
    lane(c, 'H', 151.23, 'water', T('Hraesvelgr · glace', 'Hraesvelgr · ice', 'Hraesvelgr · Eis', 'フレースヴェルグ・氷')),
  ],
  who: [
    ['t1', T('En tête de file face à Nidhogg, active ton invu vers 2:29.', 'Lead Nidhogg’s line and invuln around 2:29.', 'Vorn vor Nidhogg um 2:29 Unverwundbarkeit nutzen.', 'ニーズヘッグ側の先頭で2:29頃に無敵を使う。')],
    ['t2', T('En tête de file face à Hraesvelgr, active ton invu vers 2:29.', 'Lead Hraesvelgr’s line and invuln around 2:29.', 'Vorn vor Hraesvelgr um 2:29 Unverwundbarkeit nutzen.', 'フレースヴェルグ側の先頭で2:29頃に無敵を使う。')],
    [null, T('Superposez-vous à trois derrière le tank de votre colonne.', 'Stack the three of you on one spot behind your tank.', 'Steht zu dritt auf einem Punkt hinter eurem Tank.', '各列でタンクの後ろの1か所に3人で重なる。')],
  ],
};
const pyretic = {
  t: 151.2, zones: dives.zones, draw: true,
  title: T('Attendre la dissipation de Chaleur', 'Wait for Pyretic to clear', 'Ende von Pyretisch abwarten', 'ヒート解除まで待つ'),
  what: T('Prenez les deux charges dans vos colonnes. Même après l’impact, attendez la disparition de Chaleur avant de rejoindre le mur nord.', 'Take the dives in your lanes. Even after the hit, wait for Pyretic to clear before heading to the north wall.', 'Nehmt die Sturzflüge in euren Bahnen. Wartet auch nach dem Treffer, bis Pyretisch endet, bevor ihr zur Nordwand geht.', '各列で突進を受ける。着弾後もヒートが消えるのを待ち、それから北端へ移動。'),
  cases: [
    [T('Chaleur', 'Pyretic', 'Pyretisch', 'ヒート'), T('Ne bougez pas et cessez toute action pendant Chaleur.', 'Do not move or act while Pyretic is active.', 'Bewegt euch unter Pyretisch nicht und führt keine Aktionen aus.', 'ヒート中は移動もアクションも止める。')],
    [T('Sans Chaleur', 'No Pyretic', 'Ohne Pyretisch', 'ヒートなし'), T('Gardez votre place jusqu’au passage des deux dragons.', 'Hold your place until both dragons pass.', 'Bleibt stehen, bis beide Drachen vorbeigeflogen sind.', '両方の竜が通過するまで位置を維持。')],
  ],
  who: [
    ['tanks', T('Restez en tête de colonne.', 'Stay at the front of your lane.', 'Bleibt vorne in eurer Bahn.', '列の先頭を維持する。')],
    [null, T('Attendez derrière votre tank. Surveillez Chaleur.', 'Wait behind your tank. Watch for Pyretic.', 'Wartet hinter eurem Tank. Achtet auf Pyretisch.', 'タンクの後ろでヒートの有無を確認。')],
  ],
};
const touchdown = {
  t: 158.1, from: 152.2,
  title: T('Tous au mur nord', 'Everyone to the north wall', 'Alle an die Nordwand', '全員で北端へ'),
  what: T('Dès la dissipation, collez-vous au mur nord. Nidhogg atterrit au centre et Hraesvelgr au sud. Attendez l’impact, puis libérez la place pour le dernier Vœu.', 'Once clear, hug the north wall. Nidhogg lands at centre and Hraesvelgr to the south. Wait for the impact, then make room for the last Vow.', 'Lauft nach dem Ende des Effekts direkt an die Nordwand. Nidhogg landet in der Mitte, Hraesvelgr im Süden. Wartet den Einschlag ab und macht dann Platz für den letzten Schwur.', '解除後に北端まで移動。ニーズヘッグは中央、フレースヴェルグは南に着地する。着弾を見てから最後の誓いの場所を空ける。'),
  zones: (c) => byTime(c, 'TOUCHDOWN_AOE', 158.23).map((e) => c.circle(e.pos, 20, 'danger', T('Atterrissage', 'Touchdown', 'Himmelssturz', 'タッチダウン'))),
  who: [[null, T('Superposez-vous à huit au milieu du mur nord, hors des deux cercles de 20 y.', 'Stack all eight at the midpoint of the north wall, outside both 20y circles.', 'Steht zu acht mittig an der Nordwand außerhalb beider 20-Yalm-Kreise.', '北端中央の1か所に8人で重なり、両方の半径20ヤルムの円を避ける。')]],
};

export default [
  opening, wyrm1, mortalVow,
  {
    ...P6, key: 'wings1',
    title: T('Aile sacrée 1 et Cautérisation', 'Hallowed Wings 1 and Cauterize', 'Heilige Schwingen 1 und Kauterisieren', 'ホーリーウィング1回目＆カータライズ'),
    intro: T('L’aile et la charge désignent le quart sûr. La tête détermine la position des tanks.', 'The wing and dive determine the safe quarter. The head determines tank positions.', 'Flügel und Sturzflug bestimmen das sichere Viertel. Die Kopfhaltung bestimmt die Tankpositionen.', '翼と突進で安地が4分の1に絞られる。頭の高さでタンク位置を決める。'),
    steps: [wings(true), pass(1)],
  },
  {
    ...P6, key: 'wroth', slides: 'LPDU · DSR P6 (16:01–18:54)',
    title: T('Haine enflammée et Akh Morn', 'Wroth Flames and Akh Morn', 'Flammender Zorn und Akh Morn', '邪念の炎＆アク・モーン'),
    intro: T('Le groupe dessine un J en posant quatre flaques. Chacune reste dangereuse 17 s. Les flammes se résolvent après les trois vagues de croix.', 'The party traces a J with four puddles. Each stays dangerous for 17s. Flames resolve after three waves of crosses.', 'Die Gruppe legt vier Flächen in J-Form ab. Jede bleibt 17 s gefährlich. Nach drei Kreuzwellen lösen die Flammen aus.', 'J字に移動して床を4つ捨てる。各床は17秒間残る。十字3回の後、炎デバフを処理する。'),
    steps: [stage, morn(1), morn(2), morn(3), morn(4), exit, flames, pass(2)],
  },
  {
    ...P6, key: 'akh2',
    title: T('Akh Afah 2', 'Akh Afah 2', 'Akh Afah 2', 'アク・アファー2回目'),
    intro: T('Après le passage à T2, reformez les groupes nord et sud. Équilibrez les PV des deux dragons en raid. Le simulateur vérifie les partages.', 'After T2 takes the Vow, reform the north and south groups. Balance both dragons’ HP in the raid. The sim checks the stacks.', 'Bildet nach der Übergabe an T2 wieder die Nord- und Südgruppe. Haltet im Raid die LP der Drachen im Gleichgewicht. Der Simulator prüft die Stacks.', 'T2に渡したら再び南北に分かれる。実戦では両竜のHPを揃える。シミュレーターでは頭割りの配置を判定する。'),
    steps: [akh(true)],
  },
  {
    ...P6, key: 'wings2',
    title: T('Aile sacrée 2 et sort de Nidhogg', 'Hallowed Wings 2 and Nidhogg’s cast', 'Heilige Schwingen 2 und Nidhoggs Zauber', 'ホーリーウィング2回目＆ニーズヘッグの詠唱'),
    intro: T('Combinez l’aile brillante de Hraesvelgr avec l’aile ou la queue de Nidhogg. Cette fois les huit joueurs se placent sur une même ligne.', 'Combine Hraesvelgr’s glowing wing with Nidhogg’s wing or tail. All eight players stand in one line this time.', 'Kombiniert Hraesvelgrs leuchtenden Flügel mit Nidhoggs Flügel oder Schweif. Diesmal stehen alle acht in einer Reihe.', 'フレースヴェルグの光る翼とニーズヘッグのウィングまたはテイルを合わせて判断。今度は8人が横一列に並ぶ。'),
    steps: [wings(false), pass(3)],
  },
  wyrm2,
  {
    ...P6, key: 'touchdown',
    title: T('Double Cautérisation et Atterrissage', 'Double Cauterize and Touchdown', 'Doppeltes Kauterisieren und Himmelssturz', 'ダブルカータライズ＆タッチダウン'),
    intro: T('Un tank devant chaque dragon, trois joueurs derrière. Passez le dernier Vœu après l’impact au sol puis terminez les dragons avant la fin du Chant pour l’avenir.', 'One tank leads each lane with three players behind. Pass the last Vow after the landing, then finish the dragons before Revenge of the Horde completes.', 'Ein Tank führt jede Bahn mit drei Spielern dahinter an. Übergebt nach der Landung den letzten Schwur und besiegt beide Drachen vor Ende von Rache der Horde.', '各竜の前にタンク1人、その後ろに3人。着地後に最後の誓いを渡し、最期の咆哮の詠唱完了までに両竜を倒す。'),
    steps: [dives, pyretic, touchdown, pass(4)],
  },
  {
    ...P6, key: 'alternative',
    title: T('Fin alternative', 'Alternative End', 'Alternatives Ende', 'オルタナティブエンド'),
    intro: T('La transition se joue encore sur le chrono de P6. Restez à portée des soins pour les deux vagues de dégâts et la frappe finale.', 'The transition still uses the P6 clock. Stay in healing range for two damage waves and the final hit.', 'Die Uhr läuft weiter in P6. Für beide Schadenswellen und den letzten Treffer in Heilreichweite bleiben.', '移行中もP6の時間は進む。2回のダメージと最後の全体攻撃に備え、回復範囲内に集まる。'),
    steps: [
      {
        t: 174.85, from: 164.55,
        title: T('Le retour des yeux', 'The eyes return', 'Rückkehr der Augen', '眼の再出現'),
        what: T('Les yeux se séparent. Le premier saignement commence.', 'The eyes drift apart as the first bleed starts.', 'Die Augen trennen sich. Die erste Blutung beginnt.', '眼が離れ、最初の出血が始まる。'),
        who: [
          ['healers', T('Prépare les soins de groupe. Le Sage vérifie sa cible de Kardia.', 'Prepare group healing. Sage checks Kardia.', 'Gruppenheilung vorbereiten. Weise prüfen Kardia.', '全体回復を準備。賢者はカルディアを確認。')],
          [null, T('Regroupe-toi à portée des soigneurs.', 'Group up in healing range.', 'In Heilreichweite sammeln.', '回復範囲内に集合。')],
        ],
      },
      {
        t: 191.83,
        title: T('Onde de choc', 'Shockwave', 'Schockwelle', '衝撃波'),
        what: T('Remontez les PV pendant le second saignement. Les boucliers de la frappe suivante doivent tenir jusqu’à son impact.', 'Recover through the second bleed. Shields for the next hit need to last until impact.', 'Während der zweiten Blutung hochheilen. Schilde müssen bis zum nächsten Treffer halten.', '2回目の出血を回復。次の全体用バリアを着弾まで残す。'),
        who: [[null, T('Reste avec le groupe et surveille la fin du saignement.', 'Stay together and watch the bleed expire.', 'Zusammenbleiben und Ende der Blutung abwarten.', '集合したまま出血の終了を確認。')]],
      },
      {
        t: 207.6, from: 198.7,
        title: T('Avant le changement de plateforme', 'Before the platform changes', 'Vor dem Plattformwechsel', '足場の変化前'),
        what: T('La Fin alternative frappe tout le groupe vers 3:28. La P7 commencera sur un nouveau chrono.', 'Alternative End hits the party around 3:28. P7 starts on a new timer.', 'Um 3:28 trifft der Gruppenschaden ein. P7 beginnt mit einer neuen Uhr.', '3:28頃に全体攻撃。P7で時計がリセットされる。'),
        who: [
          ['tanks', T('Pose tes protections de groupe après le saignement.', 'Use party mitigation after the bleed.', 'Gruppenschutz nach der Blutung einsetzen.', '出血が消えてから全体軽減を使う。')],
          ['healers', T('Remonte les huit joueurs et pose les boucliers prévus.', 'Top all eight players and apply planned shields.', 'Alle acht vollheilen und Schilde auftragen.', '全員を全快にしてバリアを張る。')],
          ['dps', T('Applique la mitigation prévue sur ta fiche.', 'Use your assigned party mitigation.', 'Zugewiesene Gruppenmitigation einsetzen.', '担当の軽減を合わせる。')],
        ],
      },
    ],
  },
];
