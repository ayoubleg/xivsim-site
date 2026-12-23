// TEA LPDU Mitsheet, transcribed from the three sheets of sounox (see SOURCES). `at` is the hit in the reference run of the pack.
// A cell is a list of calls separated by ";". One call is `skill skill>target@note`. Skill keys: SKILLS, plus PARTY and `cards`.
import { T } from '../text.js';

export const SOURCES = [
  ['Heal / Mit · sounox', 'https://docs.google.com/spreadsheets/d/1D2AriiqGwEMWV-u_wGPRdeDCOKVO2xYQ_ms70RrJlwM/edit?usp=sharing'],
  ['MT · sounox', 'https://docs.google.com/spreadsheets/d/1qUlW8pkVKyJB1Iz3TOr7U4BWbCf2JN2fkLnr9WgKsck/edit?usp=sharing'],
  ['OT · sounox', 'https://docs.google.com/spreadsheets/d/1fwHI5zbAnA2RhAogOgnWTHNS_4X0NtYeE6VeDU5qH_g/edit?usp=sharing'],
];

export const SKILLS = {
  ramp: 7531, rep: 7535, voke: 7533, shirk: 7537, holm: 43, hallowed: 30, living: 3638, bolide: 16152,
  thrill: 40, veng: 44, raw: 3551, nascent: 16464, shake: 7388,
  sent: 17, bul: 22, shel: 3542, inter: 7382, veil: 3540, wings: 7385,
  dmind: 3634, wall: 3636, tbn: 7393, missionary: 16471, camo: 16140, nebula: 16148, hos: 16161, hol: 16160,
  troub: 7405, tact: 16889, samba: 16012, dismantle: 2887, minne: 7408, mantra: 65, addle: 7560, feint: 7549,
  soil: 188, dissipate: 3587, reci: 16542, spread: 3585, dawn: 16537, succor: 186, illum: 16538, seraph: 16545,
  excog: 7434, blessing: 16543, indom: 3583,
  prog: 24292, diagnosis: 24291, kera: 24298, physis: 24302, zoe: 24300, holos: 24310, haima: 24305, pan: 24311,
  temper: 16536, plenary: 7433, benison: 7432, asylum: 3569, bene: 140,
  bubble: 3613, neutral: 16559, ci: 16556,
};
/** The party mitigation of a job. */
export const PARTY = { WAR: 'shake', PLD: 'veil', DRK: 'missionary', GNB: 'hol', BRD: 'troub', MCH: 'tact', DNC: 'samba' };
export const INVULN = { WAR: 'holm', PLD: 'hallowed', DRK: 'living', GNB: 'bolide' };

export const NOTES = {
  all: T('Utilise tout ce que tu as.', 'Use everything you have.', 'Nutze alles, was du hast.', '使えるものを全て使う。'),
  cards: T('Cartes défensives', 'Defensive cards', 'Defensive Karten', '防御系カード'),
  personals: T('Utilise ta protection personnelle.', 'Use your personal mitigation.', 'Nutze deine persönliche Schadensreduktion.', '個人の軽減を使う。'),
  lb: T('Un des deux tanks lance la LB3. Décidez-le avant.', 'One of the two tanks uses LB3. Agree on who beforehand.', 'Einer der beiden Tanks setzt LB3 ein. Sprecht euch vorher ab.', 'タンクのどちらかがLB3。事前に決めておく。'),
  pull: T('à −8 s du décompte', 'at −8 s on the countdown', 'bei −8 s im Countdown', 'カウント8秒前'),
  cast: T('pendant l’incantation de Photon', 'during the Photon cast', 'während Photon gewirkt wird', 'フォトン詠唱中'),
  soon: T('lance-la tôt', 'use it early', 'früh einsetzen', '早めに使う'),
  late: T('le plus tard possible', 'late', 'spät', '遅めに'),
  end: T('à la fin de l’incantation', 'at the end of the cast', 'am Ende des Zaubers', '詠唱の終わりに'),
  puddle: T('si le MT a la flaque de glace', 'if MT has the ice puddle', 'wenn der MT die Eisfläche hat', 'MTが氷床を持つ場合'),
  nopuddle: T('si le MT n’avait pas la flaque de glace', 'if MT did not have the ice puddle', 'wenn der MT die Eisfläche nicht hatte', 'MTが氷床を持っていなかった場合'),
  seven: T('si vous n’êtes que sept', 'if only seven people are up', 'wenn nur sieben Spieler stehen', '7人の場合'),
  ready: T('si disponible', 'if it is up', 'falls bereit', '使用可能なら'),
  either: T('selon ce que prend l’autre tank', 'share with the other tank', 'mit dem anderen Tank aufteilen', '相方と分担'),
  buffed: T('peut être renforcée par Rempart', 'can be buffed with Rampart', 'kann mit Schutzwall verstärkt werden', 'ランパートで強化可能'),
  ll: T('sur le Liquide vivant', 'on Living Liquid', 'auf Belebtes Wasser', 'リビングリキッドに'),
  bj: T('sur le Justicier', 'on Brute Justice', 'auf den Brutalus', 'ブルートジャスティスに'),
  n1: T('1re utilisation', '1st use', '1. Einsatz', '1回目'),
  n2: T('2e utilisation', '2nd use', '2. Einsatz', '2回目'),
  spear: T('après le dernier Épieu', 'after the last Spear', 'nach dem letzten Speer', '最後の槍の後'),
  vuln: T('après le coup qui donne la vulnérabilité', 'after the vulnerability hit', 'nach dem Treffer mit Verwundbarkeit', '被ダメージ上昇を受けた後'),
  mines: T('Utilise tout. Les invulnérabilités ne marchent pas sur les mines.', 'Use everything. Invulnerabilities do not work on the mines.', 'Nutze alles. Unverwundbarkeit wirkt nicht gegen die Minen.', '全て使う。無敵は地雷に効かない。'),
  nohg: T('L’invulnérabilité du PLD n’est pas prête ici : l’OT prend le coup avec la sienne.', 'The PLD invulnerability is not up here: OT takes the hit with theirs.', 'Die Unverwundbarkeit des PLD ist hier nicht bereit: Der OT nimmt den Treffer mit seiner.', 'ナイトの無敵は間に合わないため、STが無敵で受ける。'),
  talk: T('Prête seulement si P1 et P2 n’ont pas été trop rapides. Sinon, partagez le coup.', 'Only up if P1 and P2 were not too fast. Otherwise share the hit.', 'Nur bereit, wenn P1 und P2 nicht zu schnell waren. Sonst teilt den Treffer.', 'P1とP2が早いと間に合わない。その場合は2人で受ける。'),
  water: T('Premier usage quand le premier debuff d’eau passe à 14 s, puis à chaque recharge.', 'First use when the first water debuff reaches 14 s, then on cooldown.', 'Erster Einsatz, wenn der erste Wasser-Debuff 14 s erreicht, danach auf Abklingzeit.', '最初の水デバフが残り14秒で使用、以後リキャストごと。'),
};

export const TANK_NOTES = [
  T('PLD / GNB : une invulnérabilité sur les Éclaboussements oblige à échanger l’aggro pendant Primo-Alexander. Utilise plutôt ta protection de 90 s, ou préviens le MT qu’il doit prendre le Super saut et la première partie du premier buster.',
    'PLD / GNB: using an invulnerability on the Splashes requires a tank swap during Alexander Prime. Use your 90 s cooldown instead, or make sure MT knows they have to bait Super Jump and take the first part of the first buster.',
    'PLD / GNB: Unverwundbarkeit bei den Splashes erzwingt einen Tankwechsel bei Prim-Alexander. Nutze stattdessen deinen 90-s-Cooldown oder sag dem MT, dass er Supersprung ködern und den ersten Teil des ersten Tankbusters nehmen muss.',
    'ナイト／ガンブレイカー：スプラッシュに無敵を使うと、アレキサンダー・プライムで交代が必要になる。代わりに90秒軽減を使うか、MTがスーパージャンプの誘導と最初の強攻撃の前半を受けることを確認する。'),
  T('P3 : selon la vitesse de P1 et P2, les invulnérabilités du DRK, du GNB et du PLD peuvent ne pas être prêtes. Décidez ensemble qui prend chaque buster.',
    'P3: depending on how fast P1 and P2 were, the DRK, GNB and PLD invulnerabilities may not be up. Agree on who takes each buster.',
    'P3: Je nach Tempo in P1 und P2 sind die Unverwundbarkeiten von DRK, GNB und PLD eventuell nicht bereit. Sprecht ab, wer welchen Tankbuster nimmt.',
    'P3：P1とP2の速度次第で暗黒騎士、ガンブレイカー、ナイトの無敵が間に合わないことがある。どちらが受けるか相談する。'),
];

const tank = (WAR, GNB, DRK, PLD) => ({ WAR, GNB, DRK, PLD });
const same = (v) => tank(v, v, v, v);
const short = (to = '') => tank('nascent' + to, 'hos' + to, 'tbn' + to, 'shel' + to);
const own = tank('raw', 'hos', 'tbn', 'shel');
const big = tank('veng nascent', 'nebula hos', 'wall tbn', 'sent shel');
const drain = tank('ramp thrill nascent', 'ramp camo hos', 'ramp dmind tbn', 'ramp bul shel');
const ramp = tank('ramp raw', 'ramp hos', 'ramp tbn', 'ramp shel');
const give = (to) => tank('nascent>' + to, 'hos>' + to, 'tbn>' + to, 'inter>' + to);
const invuln = same('invuln');
const wings = { PLD: 'wings' };
const song = { BRD: 'minne', MNK: 'mantra' };
const TIP = 'water';

// phase, time, title (action id or text), n, then the cells: mt / ot by tank job, t1 / t2 for both tanks' shared part,
// healer jobs, m1 / m2 / r1 / r2 by seat, extra by job, tip = a note for SCH and SGE.
// The first P3 buster belongs to OT when MT is PLD (pldMt replaces the OT cell) or OT is WAR (warOt replaces the MT cell).
export const ROWS = [
  { p: 'p1', at: 11, title: 18864, n: 1, mt: tank('ramp@pull;raw', 'ramp;camo@pull;hos', 'ramp@pull;tbn', 'ramp@pull;shel'), ot: give('mt') },
  { p: 'p1', at: 19, title: 18470, n: 1, t1: 'rep', SCH: 'soil dissipate', SGE: 'prog kera physis', AST: 'bubble', m1: 'feint', extra: wings },
  { p: 'p1', at: 37, title: 18864, n: 2, mt: invuln },
  { p: 'p1', at: 50, title: T('Poupées données au boss', 'Doll feeds', 'Puppen verfüttern', 'ドール吸収'), t1: 'party', SCH: 'soil reci spread dawn', SGE: 'zoe prog holos kera',
    WHM: 'temper plenary;benison>ranged', AST: 'neutral;cards>ranged', extra: { MCH: 'party' } },
  { p: 'p1', at: 56, title: 18864, n: 3, mt: big, ot: tank('veng nascent', 'nebula hos', 'wall tbn', 'sent shel;inter>mt'), t2: 'rep' },
  { p: 'p1', at: 69, title: 18466, n: 1, SCH: 'succor', SGE: 'prog;haima>tank', WHM: 'benison>tank', AST: 'ci>tank' },
  { p: 'p1', at: 80, title: 18866, t1: 'rep', t2: 'party', SCH: 'soil illum;seraph@n1', SGE: 'pan kera physis', WHM: 'asylum', AST: 'cards>tank',
    m2: 'feint', r1: 'party', r2: 'addle@ll', extra: { MCH: 'dismantle@ll' } },
  { p: 'p1', at: 86, title: 18471, mt: drain, ot: drain },
  { p: 'p1', at: 91, title: 18470, n: 2, SCH: 'seraph@n2;succor', SGE: 'prog', AST: 'bubble' },
  { p: 'p1', at: 106, title: 18466, n: 2, mt: give('ot'), ot: own, SCH: 'excog>ot;soil blessing succor', SGE: 'prog kera', WHM: 'benison>tank;plenary', AST: 'ci>tank', m1: 'feint' },

  { p: 'p2', at: 30, title: 18516, t1: { DRK: 'party', GNB: 'party' }, t2: { DRK: 'party', GNB: 'party' }, SCH: 'soil succor', SGE: 'prog kera', AST: 'bubble', extra: wings },
  { p: 'p2', at: 42, title: 18882, n: 1, ot: tank('nascent>mt', 'hos', 'tbn', 'shel'), t2: 'rep', SCH: 'blessing dawn succor', WHM: 'benison>tank', AST: 'ci cards>tank' },
  { p: 'p2', at: 67, title: 18486, t1: { WAR: 'party', PLD: 'party' }, t2: { WAR: 'party', PLD: 'party' }, SCH: 'indom reci spread dissipate', SGE: 'zoe prog physis kera holos',
    WHM: 'asylum plenary', extra: song },
  { p: 'p2', at: 81, title: 18496, n: 1, mt: tank('ramp@cast;raw', 'ramp@cast;hos', 'ramp@cast;tbn', 'ramp@cast;shel'), t1: 'rep@bj', SCH: 'soil succor', m1: 'feint@bj', tip: TIP },
  { p: 'p2', at: 99, title: 18514, mt: tank('thrill@puddle', 'camo@puddle', 'dmind@puddle', 'bul@puddle;inter>ot'), ot: same('@mines'), SCH: 'excog>ot', SGE: 'haima>ot',
    WHM: 'benison>ot;temper', AST: 'ci cards>ot' },
  { p: 'p2', at: 111, title: 18496, n: 2, mt: tank('veng@soon;raw', 'nebula@soon;hos', 'wall@soon;tbn', 'sent@soon;shel'), SCH: 'soil', SGE: 'prog kera', WHM: 'temper', AST: 'bubble', r1: 'party', r2: 'addle@bj' },
  { p: 'p2', at: 120, title: [18501, 18882], n: 2, mt: tank('thrill@nopuddle', 'camo@nopuddle', 'dmind@nopuddle', 'bul@nopuddle'), t1: { DRK: 'party', GNB: 'party' }, t2: { DRK: 'party', GNB: 'party' },
    SCH: 'illum dawn;seraph@n1;soil', SGE: 'pan physis kera', WHM: 'plenary;benison>mt', AST: 'neutral;ci>mt' },
  { p: 'p2', at: 141, title: 18496, n: 3, mt: short(), ot: own, t1: { WAR: 'party', PLD: 'party' }, t2: { WAR: 'party', PLD: 'party' }, SCH: 'succor;seraph@n2', SGE: 'prog',
    AST: 'neutral;cards>mt', m2: 'feint@bj', extra: { MCH: 'dismantle@bj' } },
  { p: 'p2', at: 161, title: 18492, mt: short(), ot: tank('nascent>mt', 'hos', 'tbn', 'shel'), WHM: 'asylum' },
  { p: 'p2', at: 174, title: 18503, mt: ramp, ot: tank('ramp raw', 'ramp camo hos', 'ramp tbn', 'ramp shel'), t1: 'rep', SCH: 'soil;excog>tank', SGE: 'diagnosis kera', WHM: 'benison>tank;bene',
    AST: 'bubble;ci>tank', m1: 'feint@bj', extra: wings },
  { p: 'p2', at: 195, title: 18882, n: 3, mt: short(), ot: tank('nascent>mt', 'hos', 'tbn', 'shel'), t2: 'rep', SCH: 'soil succor', SGE: 'prog kera' },

  { p: 'p3', at: 37, title: 19072, n: 1, warOt: '', mt: tank('invuln', 'invuln', 'invuln', '@nohg'), ot: { WAR: 'invuln' }, pldMt: 'invuln', AST: '@all' },
  { p: 'p3', at: 40, title: 19074, n: 1, warOt: 'voke@spear', mt: tank('shirk@spear', 'shirk@spear', 'shirk@spear', 'voke@spear'), ot: tank('shirk@spear', 'voke@spear', 'voke@spear', 'voke@spear'), pldMt: 'shirk@spear', AST: 'bubble' },
  { p: 'p3', at: 74, title: [18526, 18523], t1: 'party', t2: 'party', SCH: '@all', SGE: '@all', WHM: '@all', AST: '@all', r1: 'party', extra: song },
  { p: 'p3', at: 126, title: 19072, n: 2, warOt: 'invuln', mt: { PLD: 'invuln@talk' }, ot: { GNB: 'invuln', DRK: 'invuln', PLD: 'invuln' }, pldMt: '' },
  { p: 'p3', at: 132, title: 19074, n: 2, warOt: '', mt: { WAR: 'voke@spear', GNB: 'voke@spear', DRK: 'voke@spear' }, ot: { GNB: 'shirk@spear', DRK: 'shirk@spear', PLD: 'shirk@spear' }, pldMt: '' },
  { p: 'p3', at: 186, title: T('Partage après la fracture', 'Post-Wormhole stack', 'Stack nach dem Wurmloch', '次元断絶後の頭割り'), t1: 'party@seven', SCH: 'succor', SGE: 'prog', WHM: 'plenary', AST: 'bubble' },
  { p: 'p3', at: 198, title: 19075, t1: 'rep@late', SCH: 'succor soil', SGE: 'prog kera', m1: 'feint@late', r2: 'addle@late', extra: { MCH: 'dismantle' } },
  { p: 'p3', at: 222, title: 18550, SCH: 'spread soil', SGE: 'zoe prog' },
  { p: 'p3', at: 227, title: 18551, n: '0-3', SCH: 'succor', SGE: 'prog physis', WHM: 'asylum' },
  { p: 'p3', at: 239, title: 18551, n: 4, t1: 'party', t2: 'rep', SCH: 'succor soil seraph', SGE: 'prog pan kera', WHM: 'temper', AST: 'neutral', r1: 'party', extra: song },
  { p: 'p3', at: 245, title: 18551, n: 6, t2: 'party', SCH: 'seraph illum', SGE: 'prog holos', WHM: 'plenary', m2: 'feint', extra: wings },
  { p: 'p3', at: 251, title: 18551, n: 8, t1: 'rep', SCH: 'succor', SGE: 'prog', AST: 'bubble' },
  { p: 'p3', at: 297, title: 18552, t1: '@lb', t2: '@lb', SCH: 'soil succor', SGE: 'prog kera' },

  { p: 'p4', at: 45, title: 18570, t1: 'rep party@either', t2: 'rep party@either', SCH: '@all', SGE: '@all', WHM: '@all', AST: '@all', m1: 'feint', r1: 'party', r2: 'addle', extra: { MCH: 'dismantle' } },
  { p: 'p4', at: 118, title: 18578, n: 1, mt: same('@all'), ot: same('@all'), AST: '@all' },
  { p: 'p4', at: 143, title: 19220, t2: 'party@end', SCH: 'succor', SGE: 'kera prog', WHM: 'plenary asylum', AST: 'bubble', everyone: '@personals' },
  { p: 'p4', at: 218, title: 18578, n: 2, mt: same('voke@vuln'), ot: invuln },
  { p: 'p4', at: 251, title: 18580, n: 1, mt: same('@all'), ot: tank('nascent>mt', 'hos>mt', 'tbn>mt', 'inter>mt@buffed'), t1: 'party rep', SCH: 'reci spread soil illum', SGE: 'pan kera zoe prog',
    WHM: 'plenary', AST: 'bubble@ready', m1: 'feint', r2: 'addle', extra: { MCH: 'dismantle' } },
  { p: 'p4', at: 264, title: 18578, n: 3, mt: invuln, ot: same('voke@vuln') },
  { p: 'p4', at: 292, title: 18580, n: 2, mt: give('ot'), ot: same('@all'), t2: 'party rep', SCH: 'soil succor seraph', SGE: 'holos kera physis', WHM: 'temper', AST: 'neutral bubble',
    m2: 'feint', r1: 'party', extra: wings },
];
