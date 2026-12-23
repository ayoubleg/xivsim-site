// LPDU P1 (Toolbox 802461081524561, tank assignments from the sheet) and Rewind.
// Times are local to each phase. Read the actual helper facings and drops from the reference pull.
import { T, ROLES, bearing, dist } from '../lib.js';

const MID = [100, 100];
const ADELPHEL = '3139#0', GRINNAUX = '313A#0';
const origin = (e) => e.from.slice(0, 2);
const facing = (e) => (e.from[2] - 90) * Math.PI / 180;
const all = (text) => [[ROLES, text]];

const blaze = {
  key: 'heavensblaze', phase: 1, slides: 'LPDU P1',
  title: T('Coup de bouclier et Embrasement céleste', 'Shield Bash and Heavensblaze', 'Schildschlag und Himmlisches Lodern', 'シールドバッシュとヘヴンブレイズ'),
  intro: T('MT sur Grinnaux, OT sur Adelphel. Le MT prend seul le lien au nord, les sept autres partagent au sud.', 'MT takes Grinnaux, OT takes Adelphel. MT takes the tether alone north while the other seven stack south.', 'MT nimmt Grinnaux, OT nimmt Adelphel. Der MT übernimmt allein die Verbindung im Norden, die übrigen sieben teilen im Süden.', 'MTはグリノー、STはアデルフェルを担当。MTが北で線を単独処理し、残り7人は南で頭割り。'),
  steps: [
    {
      t: 0.02, hide: ['313B'],
      title: T('Ramener les deux chevaliers au centre', 'Pull both knights to the middle', 'Beide Ritter in die Mitte ziehen', '騎士2人を中央へ誘導'),
      what: T('Regarde au nord. Chaque tank recule vers le sud sur son côté pour amener son chevalier au centre. Protège le groupe pour Saint des saints.', 'Face north. Each tank backs south on their side to bring their knight to the middle. Mitigate Holiest of Holy.', 'Blick nach Norden. Beide Tanks gehen auf ihrer Seite nach Süden, bis ihr Ritter in der Mitte steht. Reduziert den Schaden von Quell der Heiligkeit.', '北を向き、タンクはそれぞれ自分の側で南へ下がって騎士を中央に集める。ホリエストホーリーに軽減。'),
      zones: (c) => [[GRINNAUX, 't1'], [ADELPHEL, 't2']].map(([id, r]) => c.link(c.n(id).at, c.p(r), 'bait', T('Cible du chevalier', 'Knight’s target', 'Ziel des Ritters', '騎士のターゲット'))),
      who: [
        ['t1', T('Prends Grinnaux à droite, au nord-est.', 'Pick up Grinnaux on the right, north-east.', 'Nimm Grinnaux rechts im Nordosten.', '右手、北東のグリノーを取る。')],
        ['t2', T('Prends Adelphel à gauche, au nord-ouest.', 'Pick up Adelphel on the left, north-west.', 'Nimm Adelphel links im Nordwesten.', '左手、北西のアデルフェルを取る。')],
        [null, T('Reste au sud du centre, à portée des deux chevaliers.', 'Stay south of centre within reach of both knights.', 'Bleib südlich der Mitte in Reichweite beider Ritter.', '中央南寄りで両方の騎士に届く位置に立つ。')],
      ],
    },
    {
      t: 18.9, from: 16.3, hide: ['313B'],
      title: T('Vide dimensionnel et lien du MT', 'Empty Dimension and the MT tether', 'Dimension der Leere und MT-Verbindung', 'エンプティディメンションとMTの線'),
      what: T('Entre dans le cercle de Grinnaux. Laisse au MT toute la ligne qui part d’Adelphel vers le nord.', 'Get inside Grinnaux’s ring. Leave the entire lane from Adelphel towards the north to MT.', 'Geh in den Ring um Grinnaux. Halte die Bahn von Adelphel nach Norden für den MT frei.', 'グリノーの足元に入る。アデルフェルから北に伸びる直線上はMTだけに空ける。'),
      why: T('Le premier cast est toujours Vide dimensionnel. Le lien désigne la cible du Coup de bouclier, puis des six coups de lame.', 'The first cast is always Empty Dimension. The tether marks the target for Shield Bash followed by six sword hits.', 'Der erste Zauber ist immer Dimension der Leere. Die Verbindung markiert das Ziel für den Schildschlag und die sechs folgenden Schwerthiebe.', '初回は必ずエンプティ。線の対象にはシールドバッシュと、続けて6回の斬撃が来る。'),
      zones: (c) => [
        c.donut(c.n(GRINNAUX).at, 6, 'danger', T('Vide dimensionnel, intérieur sûr', 'Empty Dimension, safe inside', 'Dimension der Leere, innen sicher', 'エンプティ、内側安置')),
        c.rect(c.n(ADELPHEL).at, c.p('t1'), 80, 8, 'danger', T('Coup de bouclier saint', 'Holy Shield Bash', 'Heiliger Schildschlag', 'ホーリーシールドバッシュ')),
        c.link(c.n(ADELPHEL).at, c.p('t1'), 'tether', T('Lien du MT', 'MT tether', 'MT-Verbindung', 'MTの線')),
      ],
      who: [
        ['t1', T('Place-toi au nord du centre, encore dans le cercle. Active ton invulnérabilité juste avant le coup de bouclier.', 'Stand north of centre, still inside the ring. Use your invulnerability just before the bash.', 'Stell dich nördlich der Mitte in den Ring. Nutze kurz vor dem Schildschlag deine Unverwundbarkeit.', '中央の北側、ドーナツの内側で線を受ける。バッシュ直前に無敵を使う。')],
        [null, T('Groupe-toi au sud, OT compris. Reste à moins de 6 yalms de Grinnaux.', 'Stack south, including OT. Stay within 6 yalms of Grinnaux.', 'Sammelt euch im Süden, auch der OT. Bleibt innerhalb von 6 Yalm um Grinnaux.', 'STも含めて南に集合。グリノーから6ヤルム以内に収まる。')],
      ],
    },
    {
      t: 24.2,
      title: T('Un tank au nord, sept au sud', 'One tank north, seven south', 'Ein Tank im Norden, sieben im Süden', '北に1人、南に7人'),
      what: T('Garde la séparation jusqu’au dernier coup de lame. L’Embrasement céleste demande les sept joueurs au sud dans un rayon de 4 yalms.', 'Stay split until the last sword hit. Heavensblaze needs all seven players south within a 4-yalm radius.', 'Bleibt bis zum letzten Schwerthieb getrennt. Für Himmlisches Lodern müssen alle sieben im Süden im Radius von 4 Yalm stehen.', '最後の斬撃まで配置を維持。南の7人全員がヘヴンブレイズの半径4ヤルム以内に入る。'),
      zones: (c) => {
        const [hit] = c.fx('HOLY_BLADEDANCE_AOE', 22, 25);
        return [
          c.cone(origin(hit), facing(hit), 90, 16, 'danger', T('Danse de la lame céleste ×6', 'Holy Bladedance ×6', 'Geweihter Schwerttanz ×6', 'ホーリーブレードダンス6連')),
          c.circle(c.fx('HEAVENSBLAZE')[0].pos, 4, 'stack', T('Embrasement céleste à sept', 'Heavensblaze, seven players', 'Himmlisches Lodern, sieben Spieler', 'ヘヴンブレイズ、7人頭割り')),
        ];
      },
      who: [
        ['t1', T('Reste seul au nord, même quand le partage explose.', 'Stay alone north through the stack hit.', 'Bleib auch beim Einschlag des Stacks allein im Norden.', '頭割りが着弾しても北で単独受け。')],
        [null, T('Serre le groupe au sud derrière Adelphel.', 'Stack tightly south behind Adelphel.', 'Steht eng zusammen im Süden hinter Adelphel.', 'アデルフェルの背後、南で重なる。')],
      ],
    },
  ],
};

const tears = (c) => c.npcs.filter((n) => n.id.startsWith('330F#')).map((n) =>
  c.circle(n.at, 9, 'void', T('Déchirure active, reste à 9 yalms', 'Live tear, keep 9 yalms away', 'Aktiver Spalt, 9 Yalm Abstand', '次元の裂け目から9ヤルム離れる')));

function slashZones(c) {
  const impacts = (name) => c.fx('HYPERDIMENSIONAL_SLASH_' + name, c.t, c.t + 0.6);
  const [cone] = impacts('REST');
  return [
    ...tears(c),
    ...impacts('ICON').map((e) => c.rect(origin(e), facing(e), 70, 8, 'danger', T('Laser individuel', 'Personal laser', 'Einzelner Laser', '個別の直線範囲'))),
    c.cone(origin(cone), facing(cone), 120, 40, 'stack', T('Cône à quatre', 'Four-player cone', 'Kegel für vier Spieler', '4人で受ける扇範囲')),
  ];
}

const marked = T('Avec marque', 'Marked', 'Mit Markierung', 'マーカーあり');
const unmarked = T('Sans marque', 'Unmarked', 'Ohne Markierung', 'マーカーなし');
const slash = {
  key: 'slash', phase: 1, slides: 'LPDU P1',
  title: T('Lacération hyperdimensionnelle', 'Hyperdimensional Slash', 'Hyperdimensionsschlag', 'ハイパーディメンション'),
  intro: T('Deux vagues inversées. Les lasers visent les lettres au nord puis les chiffres au sud. Les quatre joueurs sans marque partagent le cône du côté opposé.', 'Two waves with reversed assignments. Lasers point to the letters north, then the numbers south. The four unmarked players share the cone on the opposite side.', 'Zwei Wellen mit vertauschten Aufgaben. Laser zuerst auf die Buchstaben im Norden, dann auf die Zahlen im Süden. Die vier Unmarkierten teilen den Kegel gegenüber.', '2回目は担当が逆転。レーザーは北の英字、次に南の数字へ誘導する。無印の4人は反対側で扇範囲を受ける。'),
  steps: [
    {
      t: 40.5, from: 34.6, draw: true, zones: slashZones,
      title: T('Premiers lasers au nord', 'First lasers north', 'Erste Laser nach Norden', '1回目は北へ'),
      what: T('Prends un repère libre dès que ta marque apparaît. D’ouest en est, les lettres sont A, B, D, C. Il n’y a pas de priorité de rôle.', 'Claim a free waymark as soon as your marker appears. From west to east the letters are A, B, D, C. There is no role priority.', 'Besetze bei deiner Markierung sofort eine freie Bodenmarkierung. Von Westen nach Osten liegen A, B, D, C. Es gibt keine Rollenpriorität.', 'マーカーが付いたら空いている英字を取る。西から A、B、D、C の順。ロール優先度はない。'),
      why: T('Chaque rayon ouvre une déchirure au bord. Deux rayons trop proches font exploser les déchirures.', 'Each beam opens a tear at the edge. Beams too close together cause the tears to detonate.', 'Jeder Strahl öffnet am Rand einen Spalt. Liegen die Strahlen zu nah beieinander, explodieren die Spalten.', '直線の延長上の外周に裂け目が出る。隣と近すぎると誘爆する。'),
      who: all(T('Regarde au nord et vérifie ta marque avant de bouger.', 'Face north and check for a marker before moving.', 'Schau nach Norden und prüfe vor dem Loslaufen deine Markierung.', '北を向いてマーカーの有無を確認してから動く。')),
      cases: [
        [marked, T('Seul sur ta lettre au nord, bien au centre du repère.', 'Stand alone in the centre of your letter north.', 'Steh allein mittig auf deinem Buchstaben im Norden.', '北の英字の中心に1人ずつ立つ。')],
        [unmarked, T('À quatre juste au sud de Grinnaux.', 'Stack as four just south of Grinnaux.', 'Steht zu viert direkt südlich von Grinnaux.', 'グリノーのすぐ南に4人で集合。')],
      ],
    },
    {
      t: 47.5, draw: true, zones: slashZones, hide: ['330F'],
      title: T('Deuxièmes lasers au sud', 'Second lasers south', 'Zweite Laser nach Süden', '2回目は南へ'),
      what: T('Après le premier impact, échange les tâches sans changer de moitié. Les chiffres se lisent 3, 4, 2, 1 d’ouest en est.', 'After the first hit, swap duties while staying on the same half. The numbers read 3, 4, 2, 1 from west to east.', 'Tauscht nach dem ersten Treffer die Aufgaben und bleibt auf derselben Hälfte. Die Zahlen liegen von Westen nach Osten in der Reihenfolge 3, 4, 2, 1.', '1回目の着弾後、南北を入れ替えずに担当だけ交代。数字は西から 3、4、2、1 の順。'),
      who: all(T('Reste loin des déchirures ouvertes au nord, même après le deuxième tir.', 'Keep away from the northern tears, even after the second shot.', 'Halte auch nach dem zweiten Schuss Abstand zu den Spalten im Norden.', '2回目の着弾後も北の裂け目に近づかない。')),
      cases: [
        [marked, T('Quitte le partage pour un chiffre libre au sud.', 'Leave the stack for a free number south.', 'Verlasse den Stack für eine freie Zahl im Süden.', '頭割り位置から南の空いた数字へ。')],
        [unmarked, T('Quitte ta lettre et partage au nord près de Grinnaux.', 'Leave your letter and stack north close to Grinnaux.', 'Verlasse deinen Buchstaben und sammle dich nördlich bei Grinnaux.', '英字を離れ、グリノーの北側に集合。')],
      ],
    },
  ],
};

// The first dash joins two adjacent cardinals. The party runs to the diagonal
// between its destination and the cardinal opposite its origin, inside the tears.
function dashRead(c) {
  const [dash] = c.fx('SHINING_BLADE', 59, 59.4);
  const safe = dash.pos.map((v, i) => MID[i] + (v - dash.from[i]) * 10 / 22);
  return [
    ...tears(c),
    c.path(origin(dash), dash.pos, 3, 'danger', T('Première charge', 'First dash', 'Erster Ansturm', '1回目の突進')),
    c.circle(safe, 1, 'safe', T('Regroupement en diagonale', 'Regroup on the diagonal', 'Treffpunkt auf der Diagonale', '斜めの集合地点')),
  ];
}

const flares = (c, until) => c.fx('BRIGHT_FLARE', c.t, until).map((e) =>
  c.circle(origin(e), 9, 'next', T('Prochaines explosions des sphères', 'Upcoming sphere explosions', 'Nächste Sphärenexplosionen', '次に爆発する光球')));

const blade = {
  key: 'shining_blade', phase: 1, slides: 'LPDU P1',
  title: T('Foi immuable, Lame brillante et Exécution', 'Faith Unmoving, Shining Blade and Execution', 'Fester Glaube, Glänzende Klinge und Exekution', 'フェイスアンムーブ、シャイニングブレードとエクスキューション'),
  intro: T('Repère Adelphel au bord et lis sa première charge. Les déchirures des lasers restent dangereuses pendant les quatre charges et après Exécution.', 'Find Adelphel at the edge and read his first dash. The laser tears stay dangerous throughout all four dashes and past Execution.', 'Finde Adelphel am Rand und beobachte seinen ersten Ansturm. Die Spalten bleiben während aller vier Anstürme und noch nach Exekution gefährlich.', '外周のアデルフェルを探し、最初の突進方向を見る。裂け目は4回の突進中もエクスキューションの後も危険。'),
  steps: [
    {
      t: 55, from: 50.7, hide: ['330F'],
      title: T('Annuler le premier recul', 'Prevent the first knockback', 'Ersten Rückstoß verhindern', '1回目のノックバックを無効化'),
      what: T('Attends à environ 5 yalms du centre, du côté opposé à Adelphel. Utilise ton anti-recul pendant Foi immuable et prépare le dégât de groupe.', 'Wait about 5 yalms from the middle on the side opposite Adelphel. Use knockback immunity during Faith Unmoving and prepare for the raidwide.', 'Warte etwa 5 Yalm von der Mitte entfernt auf der Adelphel gegenüberliegenden Seite. Nutze während Fester Glaube deinen Rückstoßschutz und denk an den Gruppenschaden.', '中央を挟んでアデルフェルの反対側、中央から約5ヤルムで待つ。フェイスアンムーブ詠唱中にノックバック無効を使い、全体攻撃に備える。'),
      zones: (c) => [
        ...tears(c),
        c.link(c.n(ADELPHEL).at, MID, 'split', T('Axe de départ', 'Starting axis', 'Startachse', '開始位置と中央を結ぶ軸')),
      ],
      who: [
        [['tanks', 'melee', 'r1'], T('Utilise Portée de bras.', 'Use Arm’s Length.', 'Nutze Abtausch.', 'アームズレングスを使う。')],
        [['healers', 'r2'], T('Utilise Stoïcisme.', 'Use Surecast.', 'Nutze Unbeirrbarkeit.', '堅実魔を使う。')],
      ],
    },
    {
      t: 59.1, hide: ['330F'], zones: dashRead,
      title: T('Lire la première charge', 'Read the first dash', 'Ersten Ansturm lesen', '最初の突進を見る'),
      what: T('Depuis ta position en face d’Adelphel, pars du côté où il charge. Vise la diagonale à mi-chemin entre ton cardinal de départ et celui où il arrive.', 'From your spot opposite Adelphel, move to the side he dashes towards. Aim for the diagonal halfway between your starting cardinal and his landing cardinal.', 'Lauf von deiner Position gegenüber Adelphel zu der Seite, zu der er stürmt. Ziel ist die Diagonale zwischen deiner Himmelsrichtung und seiner Landeposition.', 'アデルフェルの対面から、突進した側へ走る。自分がいた方角と最初の着地点の中間の斜め方向を目指す。'),
      who: all(T('Sprint dès que la direction est claire. Reste à l’intérieur des déchirures.', 'Sprint as soon as the direction is clear. Stay inside the ring of tears.', 'Sprinte los, sobald die Richtung klar ist. Bleib auf der Innenseite der Spalten.', '方向が分かったらすぐスプリント。裂け目より内側に留まる。')),
    },
    {
      t: 61.9, hide: ['330F', '330E'],
      title: T('Attendre la sphère intérieure', 'Wait for the inner sphere', 'Auf die innere Sphäre warten', '内側の光球が爆発するまで待機'),
      what: T('Reste groupé en diagonale. Les sphères explosent dans l’ordre où Adelphel les a déposées. La dernière charge traverse le centre.', 'Hold the diagonal together. The spheres explode in the order Adelphel dropped them. The last dash cuts through the middle.', 'Bleibt zusammen auf der Diagonale. Die Sphären explodieren in der Reihenfolge, in der Adelphel sie abgelegt hat. Der letzte Ansturm geht durch die Mitte.', '斜めの安置で集合を維持。光球は出現順に爆発する。最後の突進は中央を横切る。'),
      zones: (c) => {
        const [last] = c.fx('SHINING_BLADE', 62, 62.5);
        return [
          ...tears(c), ...flares(c, 63.9),
          c.rect(origin(last), last.pos, dist(origin(last), last.pos), 6, 'danger', T('Quatrième charge', 'Fourth dash', 'Vierter Ansturm', '4回目の突進')),
        ];
      },
      who: [
        ['t2', T('Attends l’explosion de la sphère intérieure la plus proche avant de t’écarter.', 'Wait for the nearer inner sphere to explode before peeling off.', 'Warte mit dem Absetzen, bis die nähere innere Sphäre explodiert ist.', '手前の内側の光球が爆発してから集団を離れる。')],
        [null, T('Garde la diagonale pour laisser un passage à l’OT.', 'Hold the diagonal to leave OT a clear path.', 'Bleib auf der Diagonale und lass dem OT den Weg frei.', '斜めの位置を保ち、STの通り道を空ける。')],
      ],
    },
    {
      t: 64.7, hide: ['330F', '330E'],
      title: T('Exécution sur l’OT', 'Execution on OT', 'Exekution auf den OT', 'STにエクスキューション'),
      what: T('L’OT s’isole du côté de la première arrivée. Les sept autres attendent les dernières explosions avant de revenir vers le centre.', 'OT separates towards the first landing. The other seven wait out the last explosions before returning to the middle.', 'Der OT setzt sich zur ersten Landestelle hin ab. Die sieben anderen warten die letzten Explosionen ab und kehren dann in die Mitte zurück.', 'STは最初の着地点側へ離れる。残り7人は最後の爆発を待って中央に戻る。'),
      zones: (c) => [
        ...tears(c), ...flares(c, 65.6),
        c.circle(c.fx('EXECUTION', 64.5, 65)[0].pos, 5, 'danger', T('Exécution, rayon 5', 'Execution, radius 5', 'Exekution, Radius 5', 'エクスキューション、半径5')),
      ],
      who: [
        ['t2', T('Écarte-toi de plus de 5 yalms et utilise ton invulnérabilité.', 'Move more than 5 yalms away and use your invulnerability.', 'Geh mehr als 5 Yalm weg und nutze deine Unverwundbarkeit.', '5ヤルムより離れて無敵を使う。')],
        ['t1', T('Reste avec le groupe. Au retour d’Adelphel, interromps son premier Sacrement béni.', 'Stay with the party. Interrupt Adelphel’s first Holiest Hallowing when he returns.', 'Bleib bei der Gruppe. Unterbrich Adelphels erste Heilige Segnung nach seiner Rückkehr.', '集団に残り、アデルフェルが戻ったら最初のホリエストブレッシングを止める。')],
        [null, T('Laisse l’OT seul. Évite les déchirures jusqu’à leur disparition.', 'Leave OT alone. Avoid the tears until they disappear.', 'Lass den OT allein. Meide die Spalten, bis sie verschwinden.', 'STから離れ、裂け目が消えるまで近づかない。')],
      ],
    },
  ],
};

// Draw the eight bearings on the perimeter of a square. Use the same points
// for the chain ends on this card only. The landing spots come from the pull.
function flameLineup(c) {
  return Object.fromEntries(ROLES.map((r) => {
    const angle = Math.round(bearing(c.p(r)) / 45) * Math.PI / 4;
    return [r, [MID[0] + 2.5 * Math.round(Math.sin(angle)), MID[1] - 2.5 * Math.round(Math.cos(angle))]];
  }));
}

const flame = {
  key: 'heavensflame', phase: 1, slides: 'LPDU P1',
  title: T('Flamme céleste et symboles PlayStation', 'Heavensflame and PlayStation symbols', 'Himmlische Flamme und PlayStation-Symbole', 'ヘヴンフレイムとプレステマーカー'),
  intro: T('Deux symboles identiques sont reliés. Place-toi à l’opposé de ton partenaire et laisse cette fois le recul vous séparer.', 'Matching symbols are chained together. Line up opposite your partner and let this knockback separate you.', 'Gleiche Symbole werden verbunden. Stell dich deinem Partner gegenüber und lass euch diesmal vom Rückstoß trennen.', '同じマーカー同士が線で結ばれる。相方の対面に立ち、今度はノックバックを受けて距離を取る。'),
  steps: [
    {
      t: 81.4, draw: true, put: flameLineup, hide: ['3139', '313B'],
      title: T('S’aligner autour de Grinnaux', 'Line up around Grinnaux', 'Um Grinnaux aufstellen', 'グリノーを中心に並ぶ'),
      what: T('Reste près du centre. Aligne ton symbole sur sa direction avant la fin de Foi immuable. Les deux cercles se répartissent librement l’est et l’ouest.', 'Stay close to centre. Line up your symbol before Faith Unmoving finishes. The two circles agree on east and west between them.', 'Bleib nahe der Mitte und richte dein Symbol vor Ende von Fester Glaube aus. Die beiden Kreise teilen Osten und Westen unter sich auf.', '中央付近でフェイスアンムーブ詠唱完了までにマーカーの方角を合わせる。丸の2人は互いの位置を見て東西を分担。'),
      zones: (c) => c.fight.reference.tethers.filter((e) => e.phase === c.phase && e.tether === 9).map((e) =>
        c.link(c.p(e.src), c.p(e.tgt), 'tether', T('Chaîne sacrée', 'Holy Chain', 'Heilige Kette', 'ホーリーチェーン'))),
      labels: (c) => c.fight.reference.headmarkers.filter((m) => m.phase === c.phase && m.icon >= 281 && m.icon <= 284).map((m) => {
        const s = ['○', '△', '□', '×'][m.icon - 281];
        return { at: c.p(m.tgt, 84.5), text: T(s, s, s, s), col: '#f5c542' };
      }),
      who: [
        ['tanks', T('Place-toi côté nord.', 'Start on the north side.', 'Beginne auf der Nordseite.', '北側で待機。')],
        ['healers', T('Place-toi côté sud.', 'Start on the south side.', 'Beginne auf der Südseite.', '南側で待機。')],
        ['dps', T('Pars côté ouest et laisse un cercle passer à l’est.', 'Start west and let one circle move east.', 'Beginnt im Westen und lasst einen Kreis nach Osten gehen.', '西側から入り、丸の1人だけ東へ。')],
      ],
      cases: [
        [T('× Croix', '× Cross', '× Kreuz', '× バツ'), T('Tank nord, soigneur sud.', 'Tank north, healer south.', 'Tank Norden, Heiler Süden.', 'タンク北、ヒーラー南。')],
        [T('□ Carré', '□ Square', '□ Quadrat', '□ 四角'), T('Tank nord-est, DPS sud-ouest.', 'Tank north-east, DPS south-west.', 'Tank Nordosten, DPS Südwesten.', 'タンク北東、DPS南西。')],
        [T('△ Triangle', '△ Triangle', '△ Dreieck', '△ 三角'), T('Soigneur sud-est, DPS nord-ouest.', 'Healer south-east, DPS north-west.', 'Heiler Südosten, DPS Nordwesten.', 'ヒーラー南東、DPS北西。')],
        [T('○ Cercle', '○ Circle', '○ Kreis', '○ 丸'), T('Un DPS à l’est, l’autre à l’ouest.', 'One DPS east, one DPS west.', 'Ein DPS im Osten, einer im Westen.', 'DPSが東西に1人ずつ。')],
      ],
    },
    {
      t: 84.5, draw: true, statusAt: 81.4, hide: ['3139', '313B'],
      cases: [
        [T('Lien rompu', 'Chain broken', 'Kette gebrochen', '鎖が切れた'), T('Garde ton point de chute.', 'Hold your landing spot.', 'Bleib am Landepunkt.', '着地点を維持する。')],
        [T('Lien visible', 'Chain visible', 'Kette sichtbar', '鎖が残った'), T('Avance vers le bord sans dévier.', 'Move straight out towards the edge.', 'Geh geradeaus zum Rand.', 'そのまま外周に向かって進む。')],
      ],
      title: T('Casser les liens puis attendre les cercles', 'Break chains, then wait for the circles', 'Ketten sprengen und Kreise abwarten', '線を切ってから円範囲を受ける'),
      what: T('Laisse-toi repousser de 16 yalms. Reste à ta place après la rupture du lien, jusqu’à l’explosion des huit cercles.', 'Take the 16-yalm knockback. After the chain breaks, hold your landing spot until all eight circles go off.', 'Lass dich 16 Yalm zurückstoßen. Bleib nach dem Bruch der Kette stehen, bis alle acht Kreise explodiert sind.', '16ヤルムのノックバックを受ける。線が切れても8人分の円範囲が着弾するまでその場を動かない。'),
      zones: (c) => ROLES.map((r) => c.circle(c.p(r), 10, 'danger', T('Flamme céleste, rayon 10', 'Heavensflame, radius 10', 'Himmlische Flamme, Radius 10', 'ヘヴンフレイム、半径10'))),
      who: all(T('Si le lien reste visible, éloigne-toi de ton partenaire dans ton axe. Le pack demande 32 yalms de séparation.', 'If the chain persists, move farther from your partner along your line. The pack requires 32 yalms of separation.', 'Bleibt die Kette sichtbar, geh auf deiner Linie weiter vom Partner weg. Im Pack sind 32 Yalm Abstand nötig.', '線が残ったら自分の方角にまっすぐ進み、相方からさらに離れる。シミュレーターでは32ヤルム必要。')),
    },
    {
      t: 86.4,
      title: T('Interrompre le soin et lire la deuxième Dimension', 'Interrupt the heal and read the second Dimension', 'Heilung unterbrechen und zweite Dimension lesen', '回復を止めて2回目のディメンションを確認'),
      what: T('Reviens au centre et surveille le cast de Grinnaux. Termine les deux chevaliers ensemble en équilibrant leurs PV.', 'Return to the middle and watch Grinnaux’s cast. Balance the knights’ HP to finish them together.', 'Kehre zur Mitte zurück und achte auf Grinnaux’ Zauber. Gleiche die LP der Ritter an, um beide zusammen zu besiegen.', '中央に戻り、グリノーの詠唱を確認。騎士2人のHPを揃え、同時に倒す。'),
      why: T('En jeu, le MT, le distant physique puis l’OT interrompent les trois soins d’Adelphel. Le simulateur montre les casts sans vérifier les interruptions.', 'In game, MT, physical ranged, then OT interrupt Adelphel’s three heals. The sim shows the casts without checking interrupts.', 'Im Spiel unterbrechen MT, physischer Fernkämpfer und OT nacheinander Adelphels drei Heilungen. Der Simulator zeigt die Zauber an, prüft die Unterbrechungen aber nicht.', '実戦ではアデルフェルの回復をMT、物理レンジ、STの順で止める。シミュレーターは詠唱表示のみで、中断の判定はない。'),
      zones: (c) => [c.link(c.n(ADELPHEL).at, c.n(GRINNAUX).at, 'bait', T('Sacrement béni à interrompre', 'Interrupt Holiest Hallowing', 'Heilige Segnung unterbrechen', 'ホリエストブレッシングを中断'))],
      cases: [
        [T('Vide dimensionnel', 'Empty Dimension', 'Dimension der Leere', 'エンプティ'), T('Entre sous Grinnaux.', 'Move in under Grinnaux.', 'Geh unter Grinnaux.', 'グリノーの足元へ。')],
        [T('Plénitude dimensionnelle', 'Full Dimension', 'Dimension der Weite', 'フル'), T('Sors à plus de 6 yalms.', 'Move more than 6 yalms away.', 'Geh mehr als 6 Yalm weg.', '6ヤルムより外へ。')],
      ],
      who: [
        ['r1', T('Interromps le deuxième soin dès le retour.', 'Interrupt the second heal as you return.', 'Unterbrich beim Zurücklaufen die zweite Heilung.', '戻りながら2回目の回復を止める。')],
        ['t2', T('Interromps le troisième soin après la Dimension.', 'Interrupt the third heal after Dimension.', 'Unterbrich die dritte Heilung nach der Dimension.', 'ディメンション後、3回目の回復を止める。')],
        [null, T('Vise le chevalier qui a le plus de PV.', 'Target the knight with more HP.', 'Greif den Ritter mit mehr LP an.', 'HPの多い騎士を攻撃。')],
      ],
    },
  ],
};

// P1 and Rewind have the same baits. A card catches the next pair just before
// the cone and the previous pair still carrying Skyblind at their drop spots.
const hidePrisonExtras = ['3139', '313A', '3130', '1EB681', '333D', '2E22'];
const prison = (c) => c.circle([89, 100], 9, 'safe', T('Limite de la prison', 'Prison boundary', 'Grenze der Falle', '牢獄の境界'));
const puddles = (c, tone) => c.fx('SKYBLIND', c.t, c.t + 3.5).map((e) =>
  c.circle(e.pos, 3, tone, T('Sceau céleste, rayon 3', 'Skyblind, radius 3', 'Lichtblind, Radius 3', '蒼天の刻印、半径3')));
const pairs = ['healers', 'melee', 'ranged', 'tanks'];
const rounds = [
  T('1 · Soigneurs aux cônes', '1 · Healers bait', '1 · Heiler locken', '1 · ヒーラーが誘導'),
  T('2 · Mêlées aux cônes, soigneurs à l’est', '2 · Melee bait, healers east', '2 · Nahkämpfer locken, Heiler nach Osten', '2 · 近接が誘導、ヒーラーは東'),
  T('3 · Distants aux cônes, mêlées à l’ouest', '3 · Ranged bait, melee west', '3 · Fernkämpfer locken, Nahkämpfer nach Westen', '3 · 遠隔が誘導、近接は西'),
  T('4 · Tanks aux cônes, distants à l’est', '4 · Tanks bait, ranged east', '4 · Tanks locken, Fernkämpfer nach Osten', '4 · タンクが誘導、遠隔は東'),
];
const east = T('Après ton cône, pars à l’est avec ton binôme pour déposer les deux Sceaux célestes.', 'After your cone, take Skyblind east as a pair.', 'Bringt nach eurem Kegel das Mal des Himmels zu zweit nach Osten.', '扇着弾後、2人で東に刻印を捨てに行く。');
const west = T('Après ton cône, pars à l’ouest avec ton binôme pour déposer les deux Sceaux célestes.', 'After your cone, take Skyblind west as a pair.', 'Bringt nach eurem Kegel das Mal des Himmels zu zweit nach Westen.', '扇着弾後、2人で西に刻印を捨てに行く。');
const leave = T('Superpose les deux flaques sur le côté. Dès qu’elles apparaissent, reviens au groupe avant qu’elles explosent.', 'Overlap both puddles on the side. As soon as they appear, rejoin the group before they burst.', 'Legt beide Flächen übereinander am Rand ab. Sobald sie sichtbar sind, kehrt vor der Explosion zur Gruppe zurück.', '端で2人の円を重ね、床に出たらすぐ集団に戻って爆発を避ける。');
const wait = T('Attends au centre de la prison, au nord de Charibert.', 'Wait in the middle of the prison, north of Charibert.', 'Warte in der Mitte der Falle nördlich von Charibert.', 'シャリベルの北、牢獄の中央で待機。');

function brightwings(rewind) {
  const times = rewind ? [33.3, 38.3, 43.3, 48.4] : [142.6, 147.6, 152.6, 157.7];
  return times.map((t, i) => ({
    t, title: rounds[i], hide: hidePrisonExtras,
    what: i === 0
      ? T('Les deux joueurs les plus proches de Charibert prennent chacun un cône. Passez juste au sud de lui, l’un à gauche, l’autre à droite pour séparer les deux frappes.', 'The two closest players to Charibert each take a cone. Step just south of him, one on the left and one on the right, to keep the hits separate.', 'Die zwei Spieler, die Charibert am nächsten sind, bekommen je einen Kegel. Stellt euch direkt südlich von ihm links und rechts auf, damit sich die Treffer nicht überschneiden.', 'シャリベルに近い2人が扇範囲を1つずつ誘導。シャリベルのすぐ南で左右に分かれ、互いの扇を重ねない。')
      : T('Le nouveau duo passe au sud de Charibert et s’écarte à gauche et à droite. Le duo précédent attend le dépôt des flaques sur son côté.', 'The next pair splits left and right just south of Charibert. The previous pair waits for the puddles to drop on their side.', 'Das nächste Paar verteilt sich direkt südlich von Charibert nach links und rechts. Das vorige Paar wartet auf seiner Seite, bis die Flächen liegen.', '次の2人はシャリベルのすぐ南で左右に分かれる。前の2人は担当の端で円が設置されるまで待つ。'),
    zones: (c) => [
      prison(c),
      ...c.fx('BRIGHTWING', t, t + 0.5).map((e) => c.cone(origin(e), facing(e), 30, 18, 'bait', T('Aile lumineuse, un joueur par cône', 'Brightwing, one player per cone', 'Lichtschwinge, ein Spieler pro Kegel', '光翼閃、扇1つに1人'))),
      ...(i ? puddles(c, 'next') : []),
    ],
    who: [
      [pairs[i], i % 2 ? west : east],
      ...(i ? [[pairs[i - 1], leave]] : []),
      [null, wait],
    ],
  }));
}

function heartSteps(rewind) {
  return [
    {
      t: rewind ? 21 : 131, hide: hidePrisonExtras,
      title: T('Se regrouper dans la prison', 'Regroup inside the prison', 'In der Falle sammeln', '牢獄の中で集合'),
      what: T('Après l’attraction, superposez-vous à huit juste au sud du centre de la prison. Les cônes partent de Charibert, au sud du groupe. Ne franchis pas le bord de la prison.', 'After the pull-in, all eight stack on one spot just south of the prison centre. Charibert fires his cones from the south of the group. Stay inside the prison boundary.', 'Stellt euch nach dem Heranziehen zu acht auf einen Punkt knapp südlich der Mitte der Falle. Charibert feuert seine Kegel südlich der Gruppe ab. Bleibt innerhalb der Falle.', '引き寄せ後、牢獄の中心から少し南の1点に8人で重なる。扇範囲は集団の南にいるシャリベルから出る。牢獄の外に出ない。'),
      why: rewind
        ? T('Cette fois Haurchefant peut recevoir des soins. Surveille son arrivée pendant l’incantation de Pureté du cœur.', 'This time Haurchefant can receive healing. Watch for his arrival during Pure of Heart.', 'Diesmal kann Haurchefant geheilt werden. Achte während Reines Herz auf seine Ankunft.', '今回はオルシュファンを回復できる。ピュア・オブ・ハート詠唱中の登場を見逃さない。')
        : T('En jeu, le guide LPDU vise moins de 30 % de PV sur Charibert avant la fin de Pureté du cœur. Le simulateur ne vérifie pas ce seuil.', 'In game, the LPDU guide aims to get Charibert below 30% HP before Pure of Heart finishes. The sim does not check this threshold.', 'Der LPDU-Leitfaden empfiehlt, Charibert vor dem Ende von Reines Herz unter 30 % LP zu bringen. Der Simulator prüft diese Schwelle nicht.', 'LPDUではピュア・オブ・ハート詠唱完了前にシャリベルのHPを30%未満にするのが目標。シミュレーターではこの判定はない。'),
      zones: (c) => [prison(c), c.circle([89, 101], 1.8, 'stack', T('Groupe en attente', 'Waiting group', 'Wartende Gruppe', '待機位置'))],
      who: [
        ['healers', T('Prépare le premier duo et soigne les dégâts des ondes de choc.', 'Prepare to bait first and heal through the Shockwaves.', 'Bereitet euch auf die ersten Kegel vor und heilt den Schaden der Schockwellen.', '最初の誘導に備え、衝撃波に合わせて回復。')],
        [null, T('Reste groupé et attends ton tour avant d’approcher Charibert.', 'Stay stacked until your turn to approach Charibert.', 'Bleib bei der Gruppe, bis du an der Reihe bist.', '自分の番までシャリベルに近づかず集合を維持。')],
      ],
    },
    ...(rewind ? [tankLB] : []),
    ...brightwings(rewind),
    {
      t: rewind ? 53.4 : 162.7, hide: hidePrisonExtras,
      title: T('Tanks à l’ouest et Pureté du cœur', 'Tanks west and Pure of Heart', 'Tanks nach Westen und Reines Herz', 'タンクは西へ、ピュア・オブ・ハート'),
      what: T('Les tanks déposent les deux derniers Sceaux à l’ouest pendant le dégât de groupe. Garde le centre libre de flaques.', 'Tanks drop the last two Skyblinds west during the raidwide. Keep the middle free of puddles.', 'Die Tanks legen während des Gruppenschadens die letzten beiden Flächen im Westen ab. Haltet die Mitte frei.', 'タンクが全体攻撃に合わせて最後の刻印を西に捨てる。中央には円を置かない。'),
      zones: (c) => puddles(c, 'next'),
      who: [
        ['tanks', leave],
        ['healers', rewind
          ? T('Remonte le groupe et Haurchefant avant Pureté du cœur.', 'Top up the party and Haurchefant before Pure of Heart.', 'Heilt Gruppe und Haurchefant vor Reines Herz hoch.', 'ピュア・オブ・ハート前にパーティとオルシュファンを回復。')
          : T('Remonte le groupe avant Pureté du cœur.', 'Top up the party before Pure of Heart.', 'Heilt die Gruppe vor Reines Herz hoch.', 'ピュア・オブ・ハート前にパーティを回復。')],
        [null, T('Reste avec les soigneurs et atténue les dégâts de groupe.', 'Stay with the healers and mitigate the raidwide.', 'Bleib bei den Heilern und reduziere den Gruppenschaden.', 'ヒーラーと集合し、全体攻撃に軽減。')],
      ],
    },
    {
      t: rewind ? 56.2 : 165, hide: hidePrisonExtras,
      title: T('Sortir des dernières flaques', 'Leave the last puddles', 'Letzte Flächen verlassen', '最後の円を避ける'),
      what: T('Même après Pureté du cœur, les deux derniers cercles explosent à l’ouest. Garde tes distances jusqu’à l’impact.', 'The two circles west still explode after Pure of Heart. Keep clear until they resolve.', 'Die beiden Kreise im Westen explodieren noch nach Reines Herz. Halte bis dahin Abstand.', 'ピュア・オブ・ハートの後も西の円2つが爆発する。着弾まで近づかない。'),
      zones: (c) => puddles(c, 'danger'),
      who: [
        ['tanks', T('Rejoins les six autres avant l’impact.', 'Rejoin the other six before the hit.', 'Kehre vor dem Treffer zu den anderen sechs zurück.', '着弾前に残り6人の所へ戻る。')],
        [null, T('Laisse les tanks revenir vers toi.', 'Let the tanks return to you.', 'Lass die Tanks zu dir zurückkommen.', 'その場でタンクが戻るのを待つ。')],
      ],
    },
  ];
}

const tankLB = {
  t: 25, hide: ['3139', '313A', '3130', '1EB681'],
  title: T('LB3 tank à l’arrivée d’Haurchefant', 'Tank LB3 as Haurchefant appears', 'Tank-LB3 bei Haurchefants Erscheinen', 'オルシュファン登場でタンクLB3'),
  what: T('Surveille le repère 1 au sud. Dès qu’Haurchefant apparaît pour bloquer la lance, le tank désigné lance la LB3. Sans autre accord, la priorité LPDU est WAR → DRK → PLD → GNB.', 'Watch waymark 1 to the south. As soon as Haurchefant appears to block the spear, the assigned tank uses LB3. Unless agreed otherwise, LPDU priority is WAR → DRK → PLD → GNB.', 'Achte auf die 1 im Süden. Sobald Haurchefant erscheint, um den Speer abzufangen, nutzt der eingeteilte Tank LB3. Ohne andere Absprache gilt WAR → DRK → PLD → GNB.', '南の1マーカーに注目。槍を受け止めるオルシュファンが現れたら、担当タンクが即LB3。打ち合わせがなければ戦士→暗黒騎士→ナイト→ガンブレイカーの順で優先。'),
  why: T('Le simulateur suppose la LB3 active et joue les ondes de choc atténuées. En jeu, il faut aussi maintenir Haurchefant en vie pendant les quatre duos.', 'The sim assumes LB3 and plays the mitigated Shockwaves. In game, keep Haurchefant alive throughout all four pairs as well.', 'Der Simulator setzt LB3 voraus und spielt die abgeschwächten Schockwellen. Halte im Spiel Haurchefant auch während aller vier Paare am Leben.', 'シミュレーターではLB3使用済みとして軽減後の衝撃波が発生。実戦では4組の誘導中もオルシュファンを生存させる。'),
  zones: (c) => [prison(c), c.link(c.fight.waymarks.lpdu_p2.marks.One, MID, 'move', T('Arrivée d’Haurchefant', 'Haurchefant’s entrance', 'Haurchefants Ankunft', 'オルシュファンの登場'))],
  who: [
    ['tanks', T('Désignez le tank qui lance la LB3 et répartissez vos protections sur les deux mêlées.', 'Agree who will LB3 and assign one personal mitigation to each melee.', 'Klärt den LB3-Einsatz und schützt je einen Nahkämpfer.', 'LB3担当を決め、近接2人への単体軽減を分担する。')],
    ['healers', T('Cible Haurchefant dès que possible et surveille ses PV en plus de ceux du groupe.', 'Target Haurchefant as soon as possible. Track his HP as well as the party’s.', 'Visiere Haurchefant an, sobald es geht. Behalte seine LP und die der Gruppe im Blick.', 'オルシュファンをターゲットでき次第、パーティと併せてHPを管理。')],
    [null, T('Reste dans la prison et prépare les mêmes cônes qu’en P1.', 'Stay inside the prison and prepare for the same cones as P1.', 'Bleib in der Falle und bereite dich auf die Kegel wie in P1 vor.', '牢獄の中でP1と同じ扇誘導に備える。')],
  ],
};

const pure = {
  key: 'pure_of_heart', phase: 1, slides: 'LPDU P1',
  title: T('Pureté du cœur et Ailes lumineuses', 'Pure of Heart and Brightwings', 'Reines Herz und Lichtschwingen', 'ピュア・オブ・ハートと光翼閃'),
  intro: T('Chaque duo prend deux cônes puis dépose ses deux flaques ensemble. Soigneurs à l’est, mêlées à l’ouest, distants à l’est, tanks à l’ouest.', 'Each pair baits two cones, then drops both puddles together. Healers east, melee west, ranged east, tanks west.', 'Jedes Paar lockt zwei Kegel und legt danach beide Flächen zusammen ab. Heiler Osten, Nahkämpfer Westen, Fernkämpfer Osten, Tanks Westen.', '各ペアが扇を2つ誘導した後、円を2つ重ねて捨てる。ヒーラー東、近接西、遠隔東、タンク西。'),
  steps: heartSteps(false),
};

const rewind = {
  key: 'rewind', phase: 5, slides: 'LPDU P4 · Rewind',
  title: T('Retour en arrière et sauvetage d’Haurchefant', 'Rewind and save Haurchefant', 'Zeit zurückdrehen und Haurchefant retten', '時間を巻き戻しオルシュファンを救う'),
  intro: T('Après les yeux, reprends la rotation de P1. Soigneurs, mêlées, distants, tanks, avec dépôts est, ouest, est, ouest. Cette fois, protège Haurchefant puis détruis la lance.', 'After the Eyes, repeat the P1 rotation. Healers, melee, ranged, tanks drop east, west, east, west. This time protect Haurchefant and destroy the spear.', 'Nach den Augen wiederholt ihr P1. Heiler, Nahkämpfer, Fernkämpfer und Tanks legen im Osten, Westen, Osten und Westen ab. Schützt diesmal Haurchefant und zerstört den Speer.', '眼フェーズ後、P1と同じ順で誘導。ヒーラー東、近接西、遠隔東、タンク西に捨てる。今回はオルシュファンを守り、槍を破壊する。'),
  steps: [
    ...heartSteps(true),
    {
      t: 58.4, hide: ['3139', '313A', '3130', '313B', '333D'],
      title: T('Détruire la lance avant Transpercement', 'Destroy the spear before Pierce', 'Speer vor Durchbohren zerstören', '貫通完了前に槍を破壊'),
      what: T('Passe sur la Lance de la Conquérante dès qu’elle devient ciblable après Pureté du cœur. Il faut la détruire avant la fin des 11 secondes de Transpercement.', 'Switch to the Spear of the Fury as soon as it becomes targetable after Pure of Heart. Destroy it before the 11-second Pierce cast finishes.', 'Wechsle nach Reines Herz sofort auf den Speer der Furie, sobald er anvisierbar ist. Zerstört ihn vor Ablauf der elf Sekunden von Durchbohren.', 'ピュア・オブ・ハート後、スピア・オブ・ハルオーネがターゲット可能になり次第切り替える。11秒の貫通詠唱が終わる前に破壊。'),
      why: T('Si Transpercement aboutit, Haurchefant meurt. Le scénario du simulateur fixe le résultat de cette course aux dégâts.', 'If Pierce completes, Haurchefant dies. The sim scenario sets the outcome of this damage check.', 'Wird Durchbohren abgeschlossen, stirbt Haurchefant. Das Szenario des Simulators legt den Ausgang dieser Schadensprüfung fest.', '貫通が完了するとオルシュファンが死亡する。シミュレーターではシナリオ設定で成否が決まる。'),
      zones: (c) => [c.circle(c.npcs.find((n) => n.id.startsWith('2E22#')).at, 2, 'bait', T('Lance à détruire', 'Destroy the spear', 'Speer zerstören', '槍を破壊'))],
      who: [
        ['healers', T('Garde Haurchefant en vie jusqu’à la destruction de la lance.', 'Keep Haurchefant alive until the spear is destroyed.', 'Halte Haurchefant am Leben, bis der Speer zerstört ist.', '槍を破壊するまでオルシュファンを回復し続ける。')],
        [null, T('Concentre tes dégâts sur la lance.', 'Focus damage on the spear.', 'Konzentriere deinen Schaden auf den Speer.', '槍に攻撃を集中。')],
      ],
    },
  ],
};

export default [blaze, slash, blade, flame, pure, rewind];
