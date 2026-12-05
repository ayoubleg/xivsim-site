// P3 Alexander Prime: Temporal Stasis, Inception, Wormhole. Sources: LPDU toolboxes "Tea P3 LPDU" (Inception,
// slides 1-17) and "Tea Wormhole LPDU" (slides 1-16), packs/tea/phases/p3 (rules, sizes of params.toml) and
// strats/lpdu. Times: seconds in the phase, of the reference run.
// Game names (Action, Status, BNpcName) in each language: the official ones of the game sheets (site/data game_names).
import { T, ROLES, toward } from './lib.js';

const ALEX = '2C53#0';
const BJ1 = '2C4C#1', CC1 = '2C4E#1', BJ2 = '2C4C#2', CC2 = '2C4E#2', BJ3 = '2C4C#3', CC3 = '2C4E#3';
const CHAKRAMS = ['2C4D#2', '2C4D#3'];
/** HEART_RADIUS and HEART_WALL_Y of phases/p3/params.toml; the heart stops at INC_HEART_START of strats/lpdu. */
const HEART_R = 3.5, HEART_WALL = 21, HEART_STOP = 8.8;
/** Where the tanks bait the first two Flarethrowers (INC_OT_FLARE1, INC_MT_FLARE2 of strats/lpdu, frame Alexander
 * north and Brute Justice west, as in the run): the MT to the side of Brute Justice, never between it and the party. */
const MT_FLARE = [84.5, 100.2], OT_FLARE = [83, 107.5];

const present = (c, ids) => ids.filter((id) => c.npcs.some((n) => n.id === id));
const alphaName = T('Épée alpha (cône 90°, 30 y)', 'Alpha Sword (90° cone, 30 y)', 'Alpha-Schwert (90°-Kegel, 30 Yalm)', 'アルファソード（90°の扇形、30ヤルム）');
const alpha = (c, cc, role, tm = c.t) => c.cone(c.n(cc, tm).at, c.p(role, tm), 90, 30, 'danger', alphaName);
const flare = (c, bj, to, tone, name) => c.cone(c.n(bj).at, to, 90, 40, tone, name || T('Lance-brasiers (cône 90°)', 'Flarethrower (90° cone)', 'Großflammenwerfer (90°-Kegel)', '大火炎放射（90°の扇形）'));
const blassty = (c, cc, role, tm = c.t) => c.rect(c.n(cc, tm).at, c.p(role, tm), 55, 10, 'danger', T('Super charge (ligne 55 × 10 y)', 'Super Blassty Charge (55 × 10 y line)', 'Super-Blassty-Ladung (Linie 55 × 10 Yalm)', 'スーパーブラスティ・チャージ（55 × 10ヤルムの直線）'));
const slow = (c) => c.npcs.filter((n) => n.id.startsWith('1EA1C9')).map((n) => c.circle(n.at, 6, 'void', T('Zone de pesanteur d’un orbe (6 y)', 'Orb Heavy zone (6 y)', 'Schwerkraftzone eines Orbs (6 Yalm)', 'オーブのヘヴィ範囲（6ヤルム）')));
const sacrament = (c, tm) => { const a = c.n(ALEX, tm); return c.cross(a.at, a.face, 16, 'danger', T('Sacrement (croix, 16 y de large)', 'Sacrament (cross, 16 y wide)', 'Sakrament (Kreuz, 16 Yalm breit)', '十字の秘蹟（十字、幅16ヤルム）')); };
const superJump = (c, from, to) => c.circle(c.fx('SUPER_JUMP_AOE', from, to)[0].pos, 10, 'danger', T('Super saut (10 y)', 'Super Jump (10 y)', 'Supersprung (10 Yalm)', 'スーパージャンプ（10ヤルム）'));
/** The way of the True Heart past the Crystals: from the wall opposite Alexander, with its real width. */
const heartPath = (c) => {
  const north = c.n(ALEX).at[1] < 100;
  return c.path([100, 100 + (north ? HEART_WALL : -HEART_WALL)], [100, 100 + (north ? HEART_STOP : -HEART_STOP)], HEART_R, 'tether', T('Trajet du Cœur (7 y de large : tout Cristal qu’il touche se brise)', 'Way of the Heart (7 y wide: every Crystal it touches shatters)', 'Weg des Wahren Herzens (7 Yalm breit: jeder Kristall, den es berührt, zerbricht)', '真心の軌道（幅7ヤルム：触れた結晶はすべて砕ける）'));
};
const alexSide = (c) => toward([100, 100], c.n(ALEX).at);
const puddles = (c) => c.fx('JUDGMENT_CRYSTAL_AOE', 73.6, 74).map((e) => c.circle(e.pos, 5, 'danger', T('Cristal du jugement (5 y)', 'Judgment Crystal (5 y)', 'Urteilskristall (5 Yalm)', '審判の結晶（5ヤルム）')));
const alexCase = [T('Alexander au nord (ce run) ou au sud', 'Alexander north (this run) or south', 'Alexander im Norden (dieser Lauf) oder im Süden', 'アレキサンダーが北（このラン）か南'), T('Son côté devient le nouveau nord relatif : tout se retourne avec lui.', 'His side is the new relative north: everything turns with him.', 'Seine Seite wird der neue relative Norden: alles dreht sich mit ihm.', 'その側が新しい相対的な北になり、全てが彼と共に向きを変える。')];

// ---- Wormhole ----
const holes = (c, name, r) => c.fx(name, 171, 180).map((e) => c.circle(e.pos, r, 'stack', T(`Fracture à prendre (${r} y)`, `Wormhole to soak (${r} y)`, `Dimensionsriss zu nehmen (${r} Yalm)`, `次元の裂け目（${r}ヤルム）を受ける`)));
/** The two black holes stay on the floor for the whole mechanic: drawn on every card of it. */
const blackHoles = (c) => c.fx('REPENTANCE_1', 171, 171.5).map((e) => c.hole(e.pos, T('Trous noirs (fractures)', 'Black wormholes', 'Schwarze Löcher (Risse)', 'ブラックホール（裂け目）')));
const apoc = (c) => c.cone(c.n(BJ3).at, c.n(BJ3).face, 90, 25.5, 'danger', T('Rayon apocalyptique (cône 90°, 25,5 y)', 'Apocalyptic Ray (90° cone, 25.5 y)', 'Apokalyptischer Strahl (90°-Kegel, 25,5 Yalm)', 'アポカリプティクレイ（90°の扇形、25.5ヤルム）'));
const numbers = [1, 2, 3, 4, 5, 6, 7, 8];
const lcDiscs = (c) => Object.fromEntries(numbers.map((n) => [c.lc(n), { text: String(n), col: n % 2 ? '#c2410c' : '#2f62c9' }]));
const lcBadges = (c) => Object.fromEntries(numbers.map((n) => [c.lc(n), [['lc', n]]]));
/** One line per number: what it does on this card. */
const perNumber = (own, rest = T('Reste à sa place, hors des attaques et des fractures.', 'Holds its spot, out of the attacks and wormholes.', 'Bleibt auf seinem Platz, außerhalb der Angriffe und Risse.', '自分の位置に留まり、攻撃と次元の裂け目の外にいる。')) => numbers.map((n) => [T(`n° ${n}`, `#${n}`, `Nr. ${n}`, `${n}番`), own[n] || rest]);
const takeSword = T('Prend l’épée alpha, dos au centre.', 'Takes the Alpha Sword, facing away from the centre.', 'Nimmt das Alpha-Schwert, mit dem Rücken zur Mitte.', 'アルファソードを受ける。中央に背を向ける。');
const takeDash = T('Prend la charge : anti-recul, ligne hors du groupe.', 'Takes the charge: anti-knockback, line away from the others.', 'Nimmt den Ansturm: Rückstoßschutz, Linie weg von der Gruppe.', '突撃を受ける：ノックバック対策。直線はグループの外へ。');
const soakWest = T('Prend la fracture ouest, seul.', 'Soaks the west wormhole.', 'Nimmt den Riss im Westen, allein.', '西の次元の裂け目を一人で受ける。');
const soakEast = T('Prend la fracture est, seul.', 'Soaks the east wormhole.', 'Nimmt den Riss im Osten, allein.', '東の次元の裂け目を一人で受ける。');
const anyOne = [[null, T('Suis la ligne de ton numéro.', 'Follow the line of your number.', 'Folge der Linie deiner Nummer.', '自分の番号の直線に従う。')]];
const wh = (t, from, title, what, zones, own, why) => ({
  t, from, title, what, why, draw: true, disc: lcDiscs, badges: lcBadges,
  zones: (c) => [...blackHoles(c), ...zones(c)], cases: perNumber(own), who: anyOne,
});

export default [
  {
    key: 'temporal_stasis', phase: 3, slides: 'P3 Inception 1-3',
    title: T('Stase temporelle', 'Temporal Stasis', 'Zeitstillstand', '時間停止'),
    intro: T('Les liens et debuffs sortent, le temps se fige, puis le Croiseur-chasseur et Brute Justice (un à l’est, un à l’ouest) frappent le groupe immobile. Tout se juge sur les places prises avant le gel.', 'Tethers and debuffs go out, time stops, then Cruise Chaser and Brute Justice (one east, one west) hit the frozen party. Everything is judged on the spots taken before the freeze.', 'Verbindungen und Statuseffekte werden verteilt, die Zeit steht still, dann treffen der Chaser-Mecha und Brutalus (einer im Osten, einer im Westen) die erstarrte Gruppe. Alles wird nach den Plätzen beurteilt, die vor dem Stillstand eingenommen wurden.', '繋がりとデバフが付与され、時間が止まる。その後、クルーズチェイサーとブルートジャスティス（東と西に1体ずつ）が静止したパーティを攻撃する。全ては時間停止の前に取った位置で判定される。'),
    steps: [
      {
        t: 20.5, from: null, draw: true, statusAt: 15.4,
        title: T('Les places au moment du gel', 'The spots when time stops', 'Die Plätze beim Stillstand', '時間が止まる瞬間の位置'),
        what: T('Chacun prend sa place avant le gel selon son debuff (voir les cas). Ce run : Brute Justice à l’ouest, Croiseur-chasseur à l’est.', 'Everyone takes their spot before the freeze according to their debuff (see the cases). This run: Brute Justice west, Cruise Chaser east.', 'Jeder nimmt seinen Platz vor dem Stillstand gemäß seinem Statuseffekt ein (siehe die Fälle). Dieser Lauf: Brutalus im Westen, Chaser-Mecha im Osten.', '全員が自分のデバフに応じて、時間停止の前に位置につく（ケースを参照）。このラン：ブルートジャスティスが西、クルーズチェイサーが東。'),
        why: T('À la levée du gel, Rapprochement : 5 y au plus ; Éloignement : 30 y au moins. Chaque cône ne doit toucher que sa cible, et un porteur de Peine sévère qui appâte un cône meurt.', 'When the freeze ends, House Arrest: 5 y or closer; Restraining Order: 30 y or farther. Each cone must hit only its target, and an Aggravated Assault holder who baits one dies.', 'Wenn der Stillstand endet, Freiheitsstrafe: höchstens 5 Yalm; Näherungsverbot: mindestens 30 Yalm. Jeder Kegel darf nur sein Ziel treffen, und ein Träger der erschwerten Strafe, der einen Kegel ködert, stirbt.', ' 時間停止が解けた時、接近強制命令：5ヤルム以内。接近禁止命令：30ヤルム以上。各扇形は対象だけに当たるべきで、加重罰を持つ者が扇形を誘導すると死亡する。'),
        zones: (c) => {
          const [a, b] = c.has('house_arrest', 15.4), [x, y] = c.has('restraining_order', 15.4);
          return [c.link(c.p(a), c.p(b), 'safe', T('Rapprochement (≤ 5 y)', 'House Arrest (≤ 5 y)', 'Freiheitsstrafe (≤ 5 Yalm)', '接近強制（5ヤルム以内）')), c.link(c.p(x), c.p(y), 'tether', T('Éloignement (≥ 30 y)', 'Restraining Order (≥ 30 y)', 'Näherungsverbot (≥ 30 Yalm)', '接近禁止（30ヤルム以上）')),
            ...c.fx('ALPHA_P3', 20.3, 22).map((e) => alpha(c, CC1, e.targets[0])),
            ...c.fx('FLARETHROWER_P3', 20.3, 23).map((e) => flare(c, BJ1, c.p(e.targets[0]), 'bait'))];
        },
        cases: [
          [T('Rapprochement (lien vert : 1 DPS + 1 support)', 'House Arrest (green tether: 1 DPS + 1 support)', 'Freiheitsstrafe (grüne Verbindung: 1 DPS + 1 Unterstützer)', '接近強制（緑の繋がり：DPS1人＋サポート1人）'), T('Toujours à l’est, sur les coins du repère 1, collés.', 'Always east, on the corners of marker 1, together.', 'Immer im Osten, an den Ecken von Markierung 1, zusammen.', 'いつも東、マーカー1の角に、くっついて。')],
          [T('Éloignement, support', 'Restraining Order, support', 'Näherungsverbot, Unterstützer', '接近禁止、サポート'), T('À l’est : jusqu’au mur si Brute Justice y est, sur le repère 2 si c’est le Croiseur-chasseur.', 'East: to the wall if Brute Justice is there, on marker 2 if it is Cruise Chaser.', 'Im Osten: bis zur Wand, falls Brutalus dort ist; auf Markierung 2, falls es der Chaser-Mecha ist.', '東：ブルートジャスティスがそこにいれば壁際、クルーズチェイサーならマーカー2。')],
          [T('Éloignement, DPS', 'Restraining Order, DPS', 'Näherungsverbot, DPS', '接近禁止、DPS'), T('À l’ouest : jusqu’au mur si Brute Justice y est, sur le repère D si c’est le Croiseur-chasseur.', 'West: to the wall if Brute Justice is there, on marker D if it is Cruise Chaser.', 'Im Westen: bis zur Wand, falls Brutalus dort ist; auf Markierung D, falls es der Chaser-Mecha ist.', '西：ブルートジャスティスがそこにいれば壁際、クルーズチェイサーならマーカーD。')],
          [T('Peine sévère', 'Aggravated Assault', 'Erschwerte Strafe', '加重罰'), T('Au mur du côté de Brute Justice : ne pas appâter.', 'To the wall on Brute Justice’s side: do not bait.', 'An die Wand auf Brutalus’ Seite: nicht ködern.', 'ブルートジャスティスの側の壁際へ：誘導しない。')],
          [T('Aucun debuff', 'No debuff', 'Kein Statuseffekt', 'デバフなし'), T('Appâte le boss qui est à l’ouest (Lance-brasiers de Brute Justice ou épées du Croiseur-chasseur).', 'Bait whichever boss is west (Brute Justice’s Flarethrowers or Cruise Chaser’s swords).', 'Ködere den Boss, der im Westen ist (Großflammenwerfer von Brutalus oder Schwerter des Chaser-Mechas).', '西側にいるボスを誘導する（ブルートジャスティスの大火炎放射、またはクルーズチェイサーの剣）。')],
          [T('Brute Justice à l’ouest (ce run) ou à l’est', 'Brute Justice west (this run) or east', 'Brutalus im Westen (dieser Lauf) oder im Osten', 'ブルートジャスティスが西（このラン）か東'), T('Change qui va au mur et quel boss les joueurs sans debuff appâtent.', 'Changes who goes to the wall and which boss the debuff-free players bait.', 'Ändert, wer an die Wand geht und welchen Boss die Spieler ohne Statuseffekt ködern.', '誰が壁際へ行くか、デバフなしのプレイヤーがどちらのボスを誘導するかが変わる。')],
        ],
        who: [[null, T('Lis ton debuff et le côté de Brute Justice, puis sois en place avant le gel.', 'Read your debuff and Brute Justice’s side, then be in place before the freeze.', 'Lies deinen Statuseffekt und die Seite von Brutalus, dann sei vor dem Stillstand an deinem Platz.', '自分のデバフとブルートジャスティスの側を確認し、時間停止の前に位置につく。')]],
      },
    ],
  },
  {
    key: 'inception', phase: 3, slides: 'P3 Inception 4-17',
    title: T('Inception', 'Inception', 'Raumzeit-Eingriff', '時空潜行'),
    intro: T('4 joueurs liés à des orbes, 4 posent des Cristaux que le Cœur véritable vient briser ; Lance-brasiers ; nouveaux debuffs et Sacrement ; épées du Croiseur-chasseur et Super saut. Le côté d’Alexander est le nord relatif.', 'Four players tethered to orbs, four drop Crystals that the True Heart shatters; Flarethrowers; new debuffs and Sacrament; Cruise Chaser’s swords and the Super Jump. Alexander’s side is relative north.', 'Vier Spieler sind mit Orbs verbunden, vier legen Kristalle, die das Wahre Herz zerschlägt; Großflammenwerfer; neue Statuseffekte und Sakrament; Schwerter des Chaser-Mechas und Supersprung. Die Seite von Alexander ist der relative Norden.', 'オーブと繋がった4人、結晶を置く4人、真心が結晶を砕く。大火炎放射、新しいデバフと十字の秘蹟。クルーズチェイサーの剣とスーパージャンプ。アレキサンダーの側が相対的な北。'),
    steps: [
      {
        t: 73.8, from: 68.8, draw: true,
        title: T('Cristaux du jugement et trajet du Cœur', 'Judgment Crystals and the way of the Heart', 'Urteilskristalle und Weg des Herzens', '審判の結晶と真心の軌道'),
        what: T('Les porteurs de Cristal posent leurs zones sans qu’elles se touchent, toutes assez près du trajet du Cœur pour qu’il les brise. Les joueurs liés attendent au nord-est / nord-ouest, contre le mur opposé à leur orbe.', 'Crystal holders drop their circles without touching, all close enough to the Heart’s way for it to shatter them. Tethered players wait north-east / north-west, at the wall opposite their orb.', 'Die Kristallträger setzen ihre Zonen, ohne dass sie sich berühren, alle nah genug am Weg des Herzens, damit es sie zerschlägt. Verbundene Spieler warten im Nordosten / Nordwesten an der Wand gegenüber ihrem Orb.', '結晶の持ち主は、互いに触れないように範囲を置く。全て真心の軌道が砕ける距離にある。繋がったプレイヤーは、自分のオーブの反対側の壁際、北東・北西で待つ。'),
        why: T('Zones qui se touchent (moins de 10 y entre deux centres) ou Cristal que le Cœur n’atteint pas (plus de 8,5 y de son trajet) : échec.', 'Circles that touch (centres closer than 10 y) or a Crystal the Heart cannot reach (more than 8.5 y from its way): failure.', 'Zonen, die sich berühren (Mittelpunkte weniger als 10 Yalm auseinander), oder ein Kristall, den das Herz nicht erreicht (mehr als 8,5 Yalm von seinem Weg entfernt): Fehler.', '範囲が触れ合う（中心が10ヤルム未満）、または真心が届かない結晶（軌道から8.5ヤルム超）：失敗。'),
        north: alexSide,
        zones: (c) => [heartPath(c), ...puddles(c)],
        badges: (c) => Object.fromEntries(c.fx('JUDGMENT_CRYSTAL_AOE', 73.6, 74).map((e) => [c.near(e.pos)[0], [['crystal', 0]]])),
        cases: [
          [T('Cristal du jugement (4 joueurs)', 'Judgment Crystal (4 players)', 'Urteilskristall (4 Spieler)', '審判の結晶（4人）'), T('Pré-écarté à l’opposé d’Alexander ; pose sur l’une des quatre places, au bord du trajet du Cœur, puis monte vers Alexander.', 'Pre-spread opposite Alexander; drop on one of the four spots, beside the Heart’s way, then go up to Alexander.', 'Vorher gegenüber von Alexander verteilt; setze auf einen der vier Plätze am Rand des Weges des Herzens, dann geh hoch zu Alexander.', 'アレキサンダーの反対側へ事前に散開。真心の軌道の脇にある4か所のいずれかに置き、その後アレキサンダーの方へ上がる。')],
          [T('Lié à un orbe (4 joueurs, 2 par côté)', 'Tethered to an orb (4 players, 2 per side)', 'Mit einem Orb verbunden (4 Spieler, 2 pro Seite)', 'オーブと繋がる（4人、各側2人）'), T('Au mur opposé à ton orbe, en haut ; un des deux de chaque côté descendra.', 'At the wall opposite your orb, up north; one of the two on each side will walk down.', 'An der Wand gegenüber deinem Orb, oben im Norden; einer der beiden auf jeder Seite geht herunter.', '自分のオーブの反対側の壁際、上（北）。各側の2人のうち1人が下りる。')],
          alexCase,
        ],
        who: [[null, T('Cristal ou lien selon le tirage : voir les cas.', 'Crystal or tether by the draw: see the cases.', 'Kristall oder Verbindung je nach Auslosung: siehe die Fälle.', '抽選により結晶か繋がり：ケースを参照。')]],
      },
      {
        t: 75.5, from: 73.8, draw: true,
        title: T('Plasmasphères : pas de recouvrement', 'Plasmaspheres: no overlap', 'Plasmasphären: keine Überlappung', 'プラズマスフィア：重ならないこと'),
        what: T('Un joueur lié de chaque côté descend près de Brute Justice / du Croiseur-chasseur (indiquez-le en bougeant) et touche son orbe ; le second de chaque côté suit. L’orbe éclate et laisse une zone de pesanteur. Ensuite tout le monde se regroupe sous Alexander.', 'One tethered player on each side walks down next to Brute Justice / Cruise Chaser (signal it by moving) and touches his orb; the second one on each side follows. The orb explodes and leaves a Heavy zone. Then everyone gathers under Alexander.', 'Ein verbundener Spieler auf jeder Seite geht neben Brutalus / den Chaser-Mecha herunter (zeige es durch Bewegung an) und berührt seinen Orb; der zweite auf jeder Seite folgt. Der Orb explodiert und hinterlässt eine Schwerkraftzone. Danach sammelt sich alles unter Alexander.', '各側で繋がった1人がブルートジャスティス／クルーズチェイサーの隣へ下り（動いて合図する）、自分のオーブに触れる。各側の2人目が続く。オーブは爆発し、ヘヴィの範囲を残す。その後、全員がアレキサンダーの下に集まる。'),
        why: T('Deux explosions trop proches (zones qui se recouvrent, moins de 12 y) : Déflagration électromagnétique, wipe.', 'Two explosions too close (overlapping circles, under 12 y): Electromagnetic Burst, wipe.', 'Zwei Explosionen zu nah beieinander (sich überlappende Zonen, unter 12 Yalm): Elektromagnetische Explosion, Wipe.', '2つの爆発が近すぎる（範囲が重なる、12ヤルム未満）：超電磁爆発、全滅。'),
        zones: (c) => [...c.fx('AETHEROPLASM', 75.4, 75.6).map((e) => c.circle(e.pos, 6, 'danger', T('Éthéroplasma, 1re paire (6 y)', 'Aetheroplasm, first pair (6 y)', 'Ätheroplasma, erstes Paar (6 Yalm)', '爆雷起爆、1組目（6ヤルム）'))),
          ...c.fx('AETHEROPLASM', 77.9, 78.1).map((e) => c.circle(e.pos, 6, 'next', T('2e paire d’orbes (6 y)', 'Second pair of orbs (6 y)', 'Zweites Orb-Paar (6 Yalm)', '2組目のオーブ（6ヤルム）')))],
        cases: [
          [T('1er lié de son côté', 'First tethered on their side', 'Erster Verbundener auf seiner Seite', 'その側の1人目'), T('Descend et touche son orbe, puis remonte vers Alexander.', 'Walks down and touches the orb, then goes back up to Alexander.', 'Geht herunter und berührt den Orb, dann zurück zu Alexander.', '下りて自分のオーブに触れ、その後アレキサンダーの方へ戻る。')],
          [T('2e lié de son côté', 'Second tethered on their side', 'Zweiter Verbundener auf seiner Seite', 'その側の2人目'), T('Attend l’écart, touche son orbe plus haut, loin de la 1re zone, puis remonte.', 'Waits for the gap, touches the orb higher up, clear of the first circle, then goes up.', 'Wartet die Lücke ab, berührt den Orb weiter oben, weg von der ersten Zone, dann geht hoch.', '隙間を待ち、1つ目の範囲から離れたより高い位置でオーブに触れ、その後上がる。')],
          [T('Anciens porteurs de Cristal', 'Former Crystal holders', 'Frühere Kristallträger', '以前の結晶の持ち主'), T('Montent près d’Alexander.', 'Go up by Alexander.', 'Gehen hoch zu Alexander.', 'アレキサンダーの側へ上がる。')],
          [T('Brute Justice à l’ouest (ce run) ou à l’est', 'Brute Justice west (this run) or east', 'Brutalus im Westen (dieser Lauf) oder im Osten', 'ブルートジャスティスが西（このラン）か東'), T('Les places des orbes se lisent depuis Alexander ; Brute Justice décide où partent ensuite les Lance-brasiers.', 'Orb spots are read from Alexander; Brute Justice decides where the Flarethrowers go next.', 'Die Orb-Plätze werden von Alexander aus gelesen; Brutalus bestimmt, wohin die Großflammenwerfer als Nächstes gehen.', 'オーブの位置はアレキサンダーから見て判断する。次に大火炎放射がどこへ行くかはブルートジャスティスが決める。')],
        ],
        who: [[null, T('Lien ou non selon le tirage : voir les cas.', 'Tethered or not by the draw: see the cases.', 'Verbunden oder nicht je nach Auslosung: siehe die Fälle.', '抽選により繋がりの有無：ケースを参照。')]],
      },
      {
        t: 85.1, from: 79.5, movers: ['t1', 't2'], put: () => ({ t1: MT_FLARE, t2: OT_FLARE }),
        title: T('Lance-brasiers 1, 2 et 3', 'Flarethrowers 1, 2 and 3', 'Großflammenwerfer 1, 2 und 3', '大火炎放射 1、2、3'),
        what: T('Chaque Lance-brasiers vise le joueur le plus proche de Brute Justice. 1 : l’OT l’appâte au sud de Brute Justice. 2 : le MT l’appâte sur son côté, l’OT restant hors du cône. 3 : le groupe, resté ensemble entre Brute Justice et Alexander, le partage ; les tanks s’écartent ensuite vers le sud du centre.', 'Each Flarethrower aims at the player closest to Brute Justice. 1: the OT baits it south of Brute Justice. 2: the MT baits it to its side, the OT staying out of the cone. 3: the party, stacked between Brute Justice and Alexander, shares it; the tanks then leave for south of the centre.', 'Jeder Großflammenwerfer zielt auf den Spieler, der Brutalus am nächsten ist. 1: der OT köder ihn südlich von Brutalus. 2: der MT köder ihn an seine Seite, der OT bleibt außerhalb des Kegels. 3: die Gruppe, zwischen Brutalus und Alexander gestapelt, teilt ihn; die Tanks gehen danach südlich der Mitte.', '各大火炎放射は、ブルートジャスティスに最も近いプレイヤーを狙う。1：OTがブルートジャスティスの南で誘導する。2：MTが自分の側へ誘導し、OTは扇形の外にいる。3：ブルートジャスティスとアレキサンダーの間にスタックしたパーティが分け合い、その後タンクは中央の南へ離れる。'),
        why: T('Un tank qui vient d’en prendre un est vulnérable au feu. Un tank qui appâte du côté du groupe envoie son cône sur le groupe.', 'A tank that just took one is fire-vulnerable. A tank baiting on the party’s side fires his cone into the party.', 'Ein Tank, der gerade einen genommen hat, ist feuerverwundbar. Ein Tank, der auf der Seite der Gruppe köder, schickt seinen Kegel in die Gruppe.', '直前に受けたタンクは火に弱くなる。パーティ側で誘導するタンクは、扇形をパーティへ向けて撃ってしまう。'),
        zones: (c) => [...slow(c),
          flare(c, BJ2, c.p('t2'), 'danger', T('Lance-brasiers 1 (OT)', 'Flarethrower 1 (OT)', 'Großflammenwerfer 1 (OT)', '大火炎放射 1（OT）')),
          flare(c, BJ2, MT_FLARE, 'next', T('Lance-brasiers 2 (MT)', 'Flarethrower 2 (MT)', 'Großflammenwerfer 2 (MT)', '大火炎放射 2（MT）')),
          flare(c, BJ2, c.p('h1'), 'bait', T('Lance-brasiers 3 (groupe)', 'Flarethrower 3 (party)', 'Großflammenwerfer 3 (Gruppe)', '大火炎放射 3（パーティ）'))],
        labels: (c) => [['1', c.p('t2'), '#e5484d'], ['2', MT_FLARE, '#e8a33d'], ['3', c.p('h1'), '#f5c542']].map(([text, to, col]) => {
          const from = c.n(BJ2).at, a = toward(from, to);
          return { at: [from[0] + Math.cos(a) * 15, from[1] + Math.sin(a) * 15], col, text: T(`LB ${text}`, `FT ${text}`, `GF ${text}`, `火炎${text}`) };
        }),
        who: [
          ['t2', T('Appâte le 1er, au sud de Brute Justice, puis reste là, hors du 2e cône.', 'Bait the 1st, south of Brute Justice, then stay there, out of the 2nd cone.', 'Köder den 1., südlich von Brutalus, dann bleib dort, außerhalb des 2. Kegels.', '1つ目を、ブルートジャスティスの南で誘導し、その後そこに留まり、2つ目の扇形の外にいる。')],
          ['t1', T('Attends le 1er, puis avance sur le côté de Brute Justice et appâte le 2e, loin du groupe.', 'Wait out the 1st, then step to Brute Justice’s side and bait the 2nd, away from the party.', 'Warte den 1. ab, dann geh an Brutalus’ Seite und köder den 2., weit weg von der Gruppe.', '1つ目を待ち、その後ブルートジャスティスの側へ出て2つ目を誘導する。パーティから離れる。')],
          [null, T('Groupés entre Brute Justice et Alexander : hors des cônes 1 et 2, ensemble dans le 3e.', 'Stacked between Brute Justice and Alexander: out of cones 1 and 2, together in the 3rd.', 'Zwischen Brutalus und Alexander gestapelt: außerhalb der Kegel 1 und 2, zusammen im 3.', 'ブルートジャスティスとアレキサンダーの間にスタック：扇形1と2の外、3つ目では一緒。')],
        ],
      },
      {
        t: 104.7, from: 91.6, draw: true, statusAt: 100.6,
        title: T('Résolution : debuffs et Sacrement', 'Resolution: debuffs and Sacrament', 'Auflösung: Statuseffekte und Sakrament', '解決：デバフと十字の秘蹟'),
        what: T('Le Cœur tourne et avance : sa direction est le nouveau nord relatif. À gauche (ouest relatif) : le DPS au lien long, les deux Peines sévères et les deux soigneurs. À droite : les deux tanks et le DPS à la Peine collective. Alexander réapparaît là où le Cœur est sorti et lance Sacrement pendant que les debuffs se résolvent.', 'The Heart turns and moves: its direction is the new relative north. Left (relative west): the long-tether DPS, both Aggravated Assaults and both healers. Right: both tanks and the Shared Sentence DPS. Alexander reappears where the Heart left and casts Sacrament while the debuffs resolve.', 'Das Herz dreht sich und bewegt sich: Seine Richtung ist der neue relative Norden. Links (relativer Westen): der DPS mit der langen Verbindung, beide erschwerten Strafen und beide Heiler. Rechts: beide Tanks und der DPS mit der Kollektivstrafe. Alexander erscheint dort neu, wo das Herz ging, und wirkt Sakrament, während sich die Statuseffekte auflösen.', '真心が回り、動く。その向きが新しい相対的な北。左（相対的な西）：長い繋がりのDPS、両方の加重罰、両方のヒーラー。右：両タンクと集団罰のDPS。真心が抜けた場所にアレキサンダーが現れ、デバフが解決する間に十字の秘蹟を唱える。'),
        why: T('Peine collective : 3 joueurs au moins. Les Peines sévères ne doivent pas y être. Lien long : 30 y au moins. Hors de la croix.', 'Shared Sentence: 3 players at least. Aggravated Assault holders must stay out. Long tether: 30 y at least. Out of the cross.', 'Kollektivstrafe: mindestens 3 Spieler. Träger der erschwerten Strafe müssen fernbleiben. Lange Verbindung: mindestens 30 Yalm. Außerhalb des Kreuzes.', '集団罰：少なくとも3人。加重罰の持ち主は入らない。長い繋がり：30ヤルム以上。十字の外。'),
        north: (c) => toward([100, c.n(ALEX, 100.6).at[1] < 100 ? 100 + HEART_STOP : 100 - HEART_STOP], c.n(ALEX, 104.4).at),
        zones: (c) => {
          const [a, b] = c.has('restraining_order', 100.6);
          return [sacrament(c, 104.4), c.circle(c.fx('SOLIDARITY', 104.6, 104.8)[0].pos, 4, 'stack', T('Peine collective (4 y, 3 minimum)', 'Shared Sentence (4 y, 3 minimum)', 'Kollektivstrafe (4 Yalm, mindestens 3)', '集団罰（4ヤルム、最低3人）')),
            c.link(c.p(a), c.p(b), 'tether', T('Éloignement (≥ 30 y)', 'Restraining Order (≥ 30 y)', 'Näherungsverbot (≥ 30 Yalm)', '接近禁止（30ヤルム以上）'))];
        },
        cases: [
          [T('Peine collective (1 DPS)', 'Shared Sentence (1 DPS)', 'Kollektivstrafe (1 DPS)', '集団罰（DPS1人）'), T('À droite, avec les deux tanks, qui la partagent.', 'Right, with both tanks, who share it.', 'Rechts, mit beiden Tanks, die sie teilen.', '右側、両タンクと一緒に分け合う。')],
          [T('Lien long, DPS', 'Long tether, DPS', 'Lange Verbindung, DPS', '長い繋がり、DPS'), T('À gauche, le plus loin du tank lié.', 'Left, far from the tethered tank.', 'Links, weit weg vom verbundenen Tank.', '左側、繋がったタンクから遠く。')],
          [T('Lien long, tank (MT ou OT)', 'Long tether, tank (MT or OT)', 'Lange Verbindung, Tank (MT oder OT)', '長い繋がり、タンク（MTまたはOT）'), T('À droite, dans la Peine collective.', 'Right, in the Shared Sentence.', 'Rechts, in der Kollektivstrafe.', '右側、集団罰の中。')],
          [T('Peine sévère (2 DPS)', 'Aggravated Assault (2 DPS)', 'Erschwerte Strafe (2 DPS)', '加重罰（DPS2人）'), T('À gauche, jamais dans la Peine collective.', 'Left, never in the Shared Sentence.', 'Links, niemals in der Kollektivstrafe.', '左側、集団罰には決して入らない。')],
          [T('Un joueur mort à la distribution', 'A player dead when debuffs go out', 'Ein Spieler tot bei der Verteilung', 'デバフ配布時に死亡しているプレイヤー'), T('Les deux tanks reçoivent un lien long : à adapter.', 'Both tanks get long tethers: adjust.', 'Beide Tanks erhalten lange Verbindungen: anpassen.', '両タンクが長い繋がりを受ける：調整する。')],
        ],
        who: [
          ['healers', T('À gauche du Cœur.', 'Left of the Heart.', 'Links vom Herzen.', '真心の左側。')],
          ['tanks', T('À droite du Cœur, avec la Peine collective.', 'Right of the Heart, with the Shared Sentence.', 'Rechts vom Herzen, mit der Kollektivstrafe.', '真心の右側、集団罰と一緒に。')],
          ['dps', T('Selon ton debuff : voir les cas.', 'By your debuff: see the cases.', 'Je nach Statuseffekt: siehe die Fälle.', '自分のデバフによる：ケースを参照。')],
        ],
      },
      {
        t: 111, from: 104.7, draw: true, statusAt: 100.6, put: (c) => ({ t2: c.p('t2', 113.8) }),
        title: T('Épées alpha 1 à 3 et Super saut', 'Alpha Swords 1 to 3 and Super Jump', 'Alpha-Schwerter 1 bis 3 und Supersprung', 'アルファソード 1～3 とスーパージャンプ'),
        what: T('Le DPS qui avait le lien long appâte un cône vers Brute Justice (plein ouest), à l’opposé du repère 1. H2 en appâte un au nord, H1 au sud. L’OT appâte le Super saut au mur près du repère 2. Le reste s’empile sur le repère 1. (Debuffs de la résolution rappelés.)', 'The DPS who had the long tether baits a sword towards Brute Justice (true west), opposite marker 1. H2 baits one north, H1 south. The OT baits the Super Jump on the wall by marker 2. The rest stack on marker 1. (Resolution debuffs shown again.)', 'Der DPS mit der langen Verbindung köder ein Schwert in Richtung Brutalus (genau Westen), gegenüber von Markierung 1. H2 köder eines nach Norden, H1 nach Süden. Der OT köder den Supersprung an der Wand bei Markierung 2. Der Rest stapelt sich auf Markierung 1. (Statuseffekte der Auflösung erneut gezeigt.)', '長い繋がりを持っていたDPSが、マーカー1の反対側、ブルートジャスティスの方向（真西）へ剣を誘導する。H2は北へ、H1は南へ一つずつ誘導する。OTはマーカー2の近くの壁際でスーパージャンプを誘導する。残りはマーカー1にスタックする。（解決のデバフを再表示。）'),
        why: T('Chaque épée ne doit toucher que son appât ; le saut vise le plus loin de Brute Justice.', 'Each sword must hit only its bait; the jump aims at the farthest from Brute Justice.', 'Jedes Schwert darf nur seinen Köder treffen; der Sprung zielt auf den am weitesten von Brutalus Entfernten.', '各剣は自分の誘導だけに当たるべき。ジャンプはブルートジャスティスから最も遠い者を狙う。'),
        zones: (c) => [...c.fx('ALPHA_P3', 110.9, 113.2).map((e) => alpha(c, CC2, e.targets[0])), superJump(c, 113.6, 114)],
        cases: [
          [T('DPS qui avait le lien long', 'DPS who had the long tether', 'DPS mit der langen Verbindung', '長い繋がりを持っていたDPS'), T('Appâte l’épée vers Brute Justice.', 'Baits the sword towards Brute Justice.', 'Köder das Schwert in Richtung Brutalus.', 'ブルートジャスティスの方向へ剣を誘導する。')],
          [T('Les autres (hors H1, H2, OT)', 'The others (not H1, H2, OT)', 'Die anderen (außer H1, H2, OT)', 'その他（H1・H2・OT以外）'), T('Empilés sur le repère 1.', 'Stacked on marker 1.', 'Auf Markierung 1 gestapelt.', 'マーカー1にスタック。')],
          [T('Brute Justice à l’ouest (ce run) ou à l’est', 'Brute Justice west (this run) or east', 'Brutalus im Westen (dieser Lauf) oder im Osten', 'ブルートジャスティスが西（このラン）か東'), T('À l’est, les places se prennent en miroir.', 'If east, the spots are mirrored.', 'Im Osten werden die Plätze gespiegelt.', '東の場合、位置は左右反転する。')],
        ],
        who: [
          ['h2', T('Épée au nord.', 'Sword to the north.', 'Schwert nach Norden.', '北への剣。')],
          ['h1', T('Épée au sud.', 'Sword to the south.', 'Schwert nach Süden.', '南への剣。')],
          ['t2', T('Au mur côté repère 2 : Super saut.', 'Wall by marker 2: Super Jump.', 'An der Wand bei Markierung 2: Supersprung.', 'マーカー2側の壁際：スーパージャンプ。')],
          [null, T('DPS au lien long : épée vers Brute Justice ; sinon repère 1.', 'Long-tether DPS: sword towards Brute Justice; otherwise marker 1.', 'DPS mit langer Verbindung: Schwert in Richtung Brutalus; sonst Markierung 1.', '長い繋がりのDPS：ブルートジャスティスへ剣；それ以外はマーカー1。')],
        ],
      },
    ],
  },
  {
    key: 'wormhole', phase: 3, slides: 'P3 Wormhole 1-16',
    title: T('Trou de ver', 'Wormhole', 'Dimensionsriss', '次元の裂け目'),
    intro: T('Numéros 1 à 8, chakrams, Super saut et Rayon apocalyptique, 8 coups du Croiseur-chasseur, trois Repentirs dans les deux fractures, un Sacrement, puis le stack à huit et les Comptes. Les trous noirs sont tracés sur chaque carte ; ils sont NO/SE (ce run) ou SO/NE.', 'Numbers 1 to 8, chakrams, Super Jump and Apocalyptic Ray, 8 Cruise Chaser hits, three Repentances in the two wormholes, a Sacrament, then the eight-player stack and the Enumerations. The black holes are drawn on every card; they are NW/SE (this run) or SW/NE.', 'Nummern 1 bis 8, Chakrams, Supersprung und Apokalyptischer Strahl, 8 Treffer des Chaser-Mechas, drei Reuen in den beiden Rissen, ein Sakrament, dann der Acht-Spieler-Stack und die Enumerations. Die schwarzen Löcher sind auf jeder Karte eingezeichnet; sie stehen im NW/SO (dieser Lauf) oder SW/NO.', '番号1～8、チャクラム、スーパージャンプとアポカリプティクレイ、クルーズチェイサーの8回の攻撃、2つの次元の裂け目での3つの罪の意識、十字の秘蹟、その後の8人スタックとカウント。ブラックホールは全ての図に描かれる。北西-南東（このラン）か南西-北東。'),
    steps: [
      wh(163, 158.5, T('Numéros et chakrams', 'Numbers and chakrams', 'Nummern und Chakrams', '番号とチャクラム'),
        T('Tout le monde au centre pour appâter les chakrams (à gauche et à droite de Brute Justice, sur les cardinaux), puis chacun quitte leurs lignes vers sa place de numéro. Les 5 à 8 restent près des 1 et 2, sans aller au sud. Brute Justice et le Croiseur-chasseur arrivent au nord-est / nord-ouest (échangeables).', 'Everyone in the middle to bait the chakrams (left and right of Brute Justice, on the cardinals), then leaves their lines for their number spot. 5 to 8 stay near 1 and 2, without going south. Brute Justice and Cruise Chaser arrive north-east / north-west (they swap).', 'Alle in die Mitte, um die Chakrams zu ködern (links und rechts von Brutalus, auf den Himmelsrichtungen), dann verlässt jeder seine Linien zu seinem Nummernplatz. 5 bis 8 bleiben nahe bei 1 und 2, ohne nach Süden zu gehen. Brutalus und der Chaser-Mecha kommen im Nordosten / Nordwesten an (sie tauschen).', '全員が中央に集まってチャクラムを誘導する（ブルートジャスティスの左右、基本方位上）。その後、それぞれの直線から自分の番号の位置へ移る。5～8は1と2の近くに留まり、南へ行かない。ブルートジャスティスとクルーズチェイサーは北東／北西に来る（入れ替わり可）。'),
        (c) => present(c, CHAKRAMS).map((id) => { const n = c.n(id); return c.rect(n.at, n.face, 73, 6, 'danger', T('Ligne du chakram (73 × 6 y)', 'Chakram line (73 × 6 y)', 'Chakram-Linie (73 × 6 Yalm)', 'チャクラムの直線（73 × 6ヤルム）')); }),
        {
          1: T('Place de la 1re épée ; tiendra ensuite l’appât du Rayon jusqu’au 1er Repentir ; fracture du 3e.', 'First sword spot; then holds the Ray bait until the 1st Repentance; soaks the 3rd.', 'Platz des 1. Schwerts; hält danach den Strahl-Köder bis zur 1. Reue; nimmt den Riss des 3.', '1つ目の剣の位置；その後、1つ目の罪の意識まで光線の誘導を保つ；3つ目の裂け目を受ける。'),
          2: T('Place de la 1re charge ; appât du Rayon ; fracture du 3e Repentir.', 'First charge spot; Ray bait; soaks the 3rd Repentance.', 'Platz des 1. Ansturms; Strahl-Köder; nimmt den Riss der 3. Reue.', '1つ目の突撃の位置；光線の誘導；3つ目の罪の意識の裂け目を受ける。'),
          3: T('Coin vers Alexander ; le plus loin de Brute Justice entre 3 et 4 prend le Super saut (point rouge, puis recul vers le mur). Coup 3.', 'Corner towards Alexander; whichever of 3 and 4 is farthest from Brute Justice takes the Super Jump (red dot, then step back to the wall). Hit 3.', 'Ecke in Richtung Alexander; wer von 3 und 4 am weitesten von Brutalus entfernt ist, nimmt den Supersprung (roter Punkt, dann zurück zur Wand). Treffer 3.', 'アレキサンダー側の角；3と4のうちブルートジャスティスから遠い方がスーパージャンプを受ける（赤い点、その後壁際へ下がる）。攻撃3。'),
          4: T('Comme le 3, de l’autre côté. Coup 4.', 'Like 3, on the other side. Hit 4.', 'Wie 3, auf der anderen Seite. Treffer 4.', '3と同じ、反対側。攻撃4。'),
          5: T('Près des 1 et 2, puis ouest : fracture du 1er Repentir. Coup 5.', 'Near 1 and 2, then west: soaks the 1st Repentance. Hit 5.', 'Nahe bei 1 und 2, dann Westen: nimmt den Riss der 1. Reue. Treffer 5.', '1と2の近く、その後西：1つ目の罪の意識の裂け目を受ける。攻撃5。'),
          6: T('Près des 1 et 2, puis est : fracture du 1er Repentir. Coup 6.', 'Near 1 and 2, then east: soaks the 1st Repentance. Hit 6.', 'Nahe bei 1 und 2, dann Osten: nimmt den Riss der 1. Reue. Treffer 6.', '1と2の近く、その後東：1つ目の罪の意識の裂け目を受ける。攻撃6。'),
          7: T('Près des 1 et 2, puis ouest : fracture du 2e Repentir. Coup 7.', 'Near 1 and 2, then west: soaks the 2nd Repentance. Hit 7.', 'Nahe bei 1 und 2, dann Westen: nimmt den Riss der 2. Reue. Treffer 7.', '1と2の近く、その後西：2つ目の罪の意識の裂け目を受ける。攻撃7。'),
          8: T('Près des 1 et 2, puis est : fracture du 2e Repentir. Coup 8.', 'Near 1 and 2, then east: soaks the 2nd Repentance. Hit 8.', 'Nahe bei 1 und 2, dann Osten: nimmt den Riss der 2. Reue. Treffer 8.', '1と2の近く、その後東：2つ目の罪の意識の裂け目を受ける。攻撃8。'),
        }),
      wh(166.6, 163, T('Super saut + Épée alpha (1)', 'Super Jump + Alpha Sword (1)', 'Supersprung + Alpha-Schwert (1)', 'スーパージャンプ + アルファソード（1）'),
        T('Le n° 1 prend la 1re épée ; le joueur le plus loin de Brute Justice (3 ou 4) reçoit le Super saut.', '#1 takes the 1st sword; the player farthest from Brute Justice (3 or 4) gets the Super Jump.', 'Nr. 1 nimmt das 1. Schwert; der Spieler, der am weitesten von Brutalus entfernt ist (3 oder 4), erhält den Supersprung.', '1番は1つ目の剣を受ける。ブルートジャスティスから最も遠いプレイヤー（3または4）がスーパージャンプを受ける。'),
        (c) => [superJump(c, 166.3, 166.5), alpha(c, CC3, c.lc(1))],
        { 1: takeSword, 3: T('Super saut s’il est le plus loin, sinon hors du saut.', 'Super Jump if farthest, otherwise out of it.', 'Supersprung, falls am weitesten entfernt, sonst außerhalb davon.', '最も遠ければスーパージャンプ、そうでなければ範囲の外。'), 4: T('Super saut s’il est le plus loin, sinon hors du saut.', 'Super Jump if farthest, otherwise out of it.', 'Supersprung, falls am weitesten entfernt, sonst außerhalb davon.', '最も遠ければスーパージャンプ、そうでなければ範囲の外。') }),
      wh(169.7, 166.6, T('Charge (2) + Rayon apocalyptique', 'Charge (2) + Apocalyptic Ray', 'Ansturm (2) + Apokalyptischer Strahl', '突撃（2）＋アポカリプティクレイ'),
        T('Le 2 prend la 1re charge puis appâte le Rayon (il vise le plus loin). Les 5 et 6 partent vers la 1re fracture en rasant le mur : le rayon est large.', '#2 takes the 1st charge, then baits the Ray (it aims at the farthest). 5 and 6 leave for the 1st wormhole, hugging the wall: the ray is wide.', 'Nr. 2 nimmt den 1. Ansturm und köder danach den Strahl (er zielt auf den Entferntesten). 5 und 6 gehen am Wandrand entlang zum 1. Riss: der Strahl ist breit.', '2番は1つ目の突撃を受け、その後光線を誘導する（最も遠い者を狙う）。5と6は壁沿いに1つ目の次元の裂け目へ向かう：光線は幅が広い。'),
        (c) => [apoc(c), blassty(c, CC3, c.lc(2), 168)],
        { 1: T('Tient son appât du Rayon.', 'Holds the Ray bait.', 'Hält seinen Strahl-Köder.', '光線の誘導を保つ。'), 2: T('Prend la charge, puis appâte le Rayon.', 'Takes the charge, then baits the Ray.', 'Nimmt den Ansturm, dann köder den Strahl.', '突撃を受け、その後光線を誘導する。'), 5: T('Va à la fracture ouest en rasant le mur.', 'Goes to the west wormhole along the wall.', 'Geht am Wandrand entlang zum Riss im Westen.', '壁沿いに西の次元の裂け目へ行く。'), 6: T('Va à la fracture est en rasant le mur.', 'Goes to the east wormhole along the wall.', 'Geht am Wandrand entlang zum Riss im Osten.', '壁沿いに東の次元の裂け目へ行く。') }),
      wh(171.2, 169.7, T('1er Repentir + Épée alpha (3)', '1st Repentance + Alpha Sword (3)', '1. Reue + Alpha-Schwert (3)', '1つ目の罪の意識＋アルファソード（3）'),
        T('Les 5 (ouest) et 6 (est) prennent les fractures, puis sprintent à leur place d’attente. Le 3 prend son épée au même moment.', '5 (west) and 6 (east) soak the wormholes, then Sprint to their waiting spot. 3 takes his sword at the same time.', 'Die 5 (Westen) und 6 (Osten) nehmen die Risse, dann sprinten sie zu ihrem Wartepunkt. Die 3 nimmt ihr Schwert zur gleichen Zeit.', '5（西）と6（東）が次元の裂け目を受け、その後待機位置へスプリントする。3は同時に剣を受ける。'),
        (c) => [apoc(c), ...holes(c, 'REPENTANCE_1', 8), alpha(c, CC3, c.lc(3), 170.8)],
        { 3: takeSword, 5: soakWest, 6: soakEast },
        T('Une fracture non prise : wipe (Confession). La zone fait 8 y au 1er Repentir, 6 puis 3 ensuite.', 'An empty wormhole wipes (Confession). The circle is 8 y on the 1st, then 6, then 3.', 'Ein nicht genommener Riss: Wipe (Bekenntnis). Die Zone ist bei der 1. Reue 8 Yalm, danach 6, dann 3.', '受けられていない裂け目は全滅を招く（強制告解）。範囲は1つ目で8ヤルム、その後6、そして3。')),
      wh(172.3, 171.2, T('Charge (4)', 'Charge (4)', 'Ansturm (4)', '突撃（4）'),
        T('Le 4 prend sa charge.', '4 takes his charge.', 'Die 4 nimmt ihren Ansturm.', '4は突撃を受ける。'),
        (c) => [apoc(c), blassty(c, CC3, c.lc(4))], { 4: takeDash }),
      wh(173.4, 172.3, T('Sacrement', 'Sacrament', 'Sakrament', '十字の秘蹟'),
        T('Alexander lance Sacrement depuis le sud. Les 3 et 4 s’éloignent de lui APRÈS leur coup.', 'Alexander casts Sacrament from the south. 3 and 4 move away from him AFTER their hit.', 'Alexander wirkt Sakrament vom Süden. Die 3 und 4 entfernen sich von ihm NACH ihrem Treffer.', 'アレキサンダーが南から十字の秘蹟を唱える。3と4は攻撃を受けた後に、彼から離れる。'),
        (c) => [apoc(c), sacrament(c, 173.3)],
        { 3: T('Sort de la croix, son coup passé.', 'Leaves the cross, his hit done.', 'Verlässt das Kreuz, ihr Treffer ist vorbei.', '十字から出る、攻撃は済んでいる。'), 4: T('Sort de la croix, son coup passé.', 'Leaves the cross, his hit done.', 'Verlässt das Kreuz, ihr Treffer ist vorbei.', '十字から出る、攻撃は済んでいる。') }),
      wh(175.4, 173.4, T('2e Repentir + Épée alpha (5)', '2nd Repentance + Alpha Sword (5)', '2. Reue + Alpha-Schwert (5)', '2つ目の罪の意識＋アルファソード（5）'),
        T('Les 7 (ouest) et 8 (est) prennent les fractures pendant que le 5 prend son épée. Le 8 peut ensuite remonter vers le centre pour être à portée des soins.', '7 (west) and 8 (east) soak the wormholes while 5 takes his sword. 8 can then walk towards the middle to be in heal range.', 'Die 7 (Westen) und 8 (Osten) nehmen die Risse, während die 5 ihr Schwert nimmt. Die 8 kann danach zur Mitte gehen, um in Heilreichweite zu sein.', '7（西）と8（東）が次元の裂け目を受け、その間に5が剣を受ける。8はその後、回復の範囲に入るため中央へ戻れる。'),
        (c) => [...holes(c, 'REPENTANCE_2', 6), alpha(c, CC3, c.lc(5), 175)],
        { 5: takeSword, 7: soakWest, 8: soakEast }),
      wh(176.5, 175.4, T('Charge (6)', 'Charge (6)', 'Ansturm (6)', '突撃（6）'),
        T('Le 6 prend sa charge.', '6 takes his charge.', 'Die 6 nimmt ihren Ansturm.', '6は突撃を受ける。'),
        (c) => [blassty(c, CC3, c.lc(6))], { 6: takeDash }),
      wh(179.6, 176.5, T('3e Repentir + Épée alpha (7)', '3rd Repentance + Alpha Sword (7)', '3. Reue + Alpha-Schwert (7)', '3つ目の罪の意識＋アルファソード（7）'),
        T('Les 1 et 2 prennent la dernière fracture (3 y), au centre exact ; le 7 prend son épée.', '1 and 2 soak the last wormhole (3 y), dead centre; 7 takes his sword.', 'Die 1 und 2 nehmen den letzten Riss (3 Yalm), genau in der Mitte; die 7 nimmt ihr Schwert.', '1と2が最後の次元の裂け目（3ヤルム）を、ちょうど中央で受ける；7は剣を受ける。'),
        (c) => [...holes(c, 'REPENTANCE_3', 3), alpha(c, CC3, c.lc(7), 179.3)],
        { 1: soakWest, 2: soakEast, 7: takeSword }),
      wh(180.7, 179.6, T('Charge (8)', 'Charge (8)', 'Ansturm (8)', '突撃（8）'),
        T('Le 8 prend la dernière charge ; préparez le stack.', '8 takes the last charge; get ready to stack.', 'Die 8 nimmt den letzten Ansturm; macht euch bereit zum Stack.', '8は最後の突撃を受ける；スタックの準備をする。'),
        (c) => [blassty(c, CC3, c.lc(8))], { 8: takeDash }),
      {
        t: 185.6, from: 180.7,
        title: T('Chaleur purifiante : stack à huit', 'Incinerating Heat: eight-player stack', 'Sengende Hitze: Acht-Spieler-Stack', '浄化の熱線：8人スタック'),
        what: T('Tout le groupe s’empile au centre sur la cible.', 'The whole party stacks in the middle on the target.', 'Die ganze Gruppe stapelt sich in der Mitte auf dem Ziel.', 'パーティ全員が中央で標的にスタックする。'),
        why: T('Moins de 8 joueurs dans la zone : échec et morts.', 'Fewer than 8 players inside: failure and deaths.', 'Weniger als 8 Spieler im Bereich: Fehler und Tote.', '範囲内が8人未満：失敗と死亡。'),
        zones: (c) => [...blackHoles(c), c.circle(c.p(c.marked('heat', 185)[0]), 5, 'stack', T('Chaleur purifiante (5 y, 8 joueurs)', 'Incinerating Heat (5 y, 8 players)', 'Sengende Hitze (5 Yalm, 8 Spieler)', '浄化の熱線（5ヤルム、8人）'))],
        who: [[null, T('Dans la zone.', 'Inside the circle.', 'Im Bereich.', '範囲の中。')]],
      },
      {
        t: 190.3, from: 185.6, draw: true, statusAt: 186,
        title: T('Énumérations', 'Enumerations', 'Enumerations', 'カウント'),
        what: T('Nord réel : tanks à droite (est), soigneurs à gauche (ouest), les DPS sans Compte dehors. Les deux DPS marqués choisissent librement leur côté : bougez tôt pour l’indiquer.', 'True north: tanks right (east), healers left (west), DPS without Enumeration out. The two marked DPS pick a side freely: move early to show it.', 'Echter Norden: Tanks rechts (Osten), Heiler links (Westen), DPS ohne Enumeration draußen. Die beiden markierten DPS wählen die Seite frei: früh bewegen, um es zu zeigen.', '真北：タンクは右（東）、ヒーラーは左（西）、カウントのないDPSは外。印の付いた2人のDPSは側を自由に選ぶ：早めに動いて示す。'),
        why: T('Exactement 3 joueurs par Compte.', 'Exactly 3 players per Enumeration.', 'Genau 3 Spieler pro Enumeration.', 'カウントごとにちょうど3人。'),
        zones: (c) => [...blackHoles(c), ...c.fx('ENUMERATION', 190.2, 190.4).map((e) => c.circle(e.pos, 5, 'stack', T('Compte (5 y, exactement 3)', 'Enumeration (5 y, exactly 3)', 'Enumeration (5 Yalm, genau 3)', 'カウント（5ヤルム、ちょうど3人）')))],
        cases: [
          [T('DPS avec un Compte (2 sur 4)', 'DPS with an Enumeration (2 of 4)', 'DPS mit einer Enumeration (2 von 4)', 'カウントを持つDPS（4人中2人）'), T('Un à gauche, un à droite, au choix : bouge tôt.', 'One left, one right, free choice: move early.', 'Einer links, einer rechts, frei wählbar: früh bewegen.', '一人は左、一人は右、自由に選ぶ：早めに動く。')],
          [T('DPS sans Compte (2 sur 4)', 'DPS without an Enumeration (2 of 4)', 'DPS ohne Enumeration (2 von 4)', 'カウントのないDPS（4人中2人）'), T('Hors des deux zones.', 'Out of both circles.', 'Außerhalb beider Bereiche.', '両方の範囲の外。')],
        ],
        who: [
          ['tanks', T('Rejoins le Compte de droite.', 'Join the right Enumeration.', 'Geh zur rechten Enumeration.', '右側のカウントへ行く。')],
          ['healers', T('Rejoins le Compte de gauche.', 'Join the left Enumeration.', 'Geh zur linken Enumeration.', '左側のカウントへ行く。')],
          ['dps', T('Selon ton marqueur : voir les cas.', 'By your marker: see the cases.', 'Je nach deinem Marker: siehe die Fälle.', '自分の印による：ケースを参照。')],
        ],
      },
    ],
  },
];
