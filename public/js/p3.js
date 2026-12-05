// The P3 mechanics of a pull (Temporal Stasis, Inception Formation, Wormhole Formation), read from the log alone: who
// had what, where everybody stood and faced at each resolution, the areas that went off, who got something wrong.
// Contract of a view: core.js.
//
// Sizes of the areas are the ones of the pack (phases/p3/params.toml); their centres and directions come from the log.
// A caster position of the helpers is often a stale one (Repentance, Judgment Crystal, Plaints): the place of a hit or
// of the object itself is read instead. Not in the log: the chakrams' aim, the Limit Cut headmarkers (read back from
// the targets of Cruise Chaser) and the hits of the Enumerations.
import { at, facingOf, dist, enumeration } from './core.js';

const A = {
  STASIS: 18522, SEVERITY: 18529, SOLIDARITY: 18530, SURETY: 18531, ALPHA: 18539, FLARE: 18540,
  FORMATION: 18543, CC_MOVE: 18545, CRYSTAL_CAST: 18523, CRYSTAL_AOE: 18524, ORB: 18546, BURST: 18548,
  SHATTER: 19080, SHATTER_MISSED: 18525, INCEPTION: 18526, SACRAMENT_INC: 18527, JUMP: 18506,
  WORMHOLE: 18542, VOID: 18534, LINK_UP: 18495, CHAKRAM: 18517, ALPHA_LC: 18484, BLASSTY: 18883,
  SACRAMENT_WH: 18519, APOC: 18507, APOC_AOE: 18508, REP1: 18537, REP2: 18536, REP3: 18535, IH: 19025, ENUM: 18512,
};
const S = { DISPLACEMENT: 1119, AA: 1121, SHARED: 1122, ARREST: 1123, RESTRAINING: 1124 };
export const SIZE = {
  ALPHA: 30, FLARE: 40, CONE_HALF: Math.PI / 4, ARREST: 5, RESTRAINING: 30, CRYSTAL: 5, ORB: 6, SHARED: 4,
  CROSS_HALF_W: 8, JUMP: 10, BLASSTY_LEN: 55, BLASSTY_HALF_W: 5, APOC: 25.5, REPENTANCE: [8, 6, 3], IH: 5,
  ENUM: 5, CHAKRAM_LEN: 73, CHAKRAM_HALF_W: 3,
  // the True Heart: HEART_RADIUS of phases/p3/params.toml; it stops HEART_STOP from the centre (INC_HEART_START of strats/lpdu)
  HEART: 3.5, HEART_STOP: 8.8,
};
/** Arm's Length, Surecast. */
const ANTI_KB = [7548, 7559];
const HOLES =[[[88.91, 95.41], [111.09, 104.59]], [[88.91, 104.59], [111.09, 95.41]]];
/** Limit Cut numbers that soak Repentance 1, 2, 3. */
const SOAKERS = [[5, 6], [7, 8], [1, 2]];
const TANKS = ['Paladin', 'Warrior', 'DarkKnight', 'Gunbreaker'];
const EDGE = 21.5;

export const TEXTS = {
  en: {
    'p3.m.stasis': 'Temporal Stasis', 'p3.m.inception': 'Inception Formation', 'p3.m.wormhole': 'Wormhole Formation',
    'p3.s.stasis': 'Positions in the stop', 'p3.s.crystals': 'Judgment Crystals', 'p3.s.orbs': 'Plasmaspheres', 'p3.s.flare': 'Flarethrowers (3)',
    'p3.s.resolve': 'Inception: resolution + Sacrament', 'p3.s.swords': 'Alpha Swords + Super Jump', 'p3.s.sacrament': 'Sacrament', 'p3.s.jump': 'Super Jump',
    'p3.c.zone': 'Zone', 'p3.c.heart': 'Heart', 'p3.c.orb': 'Orb',
    'p3.n.zone': 'zone touches {who} ({d} y)', 'p3.n.zoneOk': 'zone clear', 'p3.n.over': 'orb overlaps {who} ({d} y)', 'p3.n.overOk': 'no overlap',
    'p3.n.shattered': 'taken by the heart', 'p3.n.shatterDeath': 'dies to the shattering crystals',
    'p3.s.chakrams': 'Numbers + Steam Chakrams','p3.s.jumpAlpha': 'Super Jump + Alpha Sword (1)', 'p3.s.lcAlpha': 'Alpha Sword ({n})', 'p3.s.blassty': 'Super Blassty Charge ({n})',
    'p3.s.apoc': 'Apocalyptic Ray', 'p3.s.repentance': 'Repentance {n}', 'p3.s.ih': 'Incinerating Heat', 'p3.s.enum': 'Enumerations',
    'p3.c.cc': 'Cruise Chaser', 'p3.c.alex': 'Alexander', 'p3.c.bj': 'Brute Justice', 'p3.c.holes': 'Wormholes',
    'p3.v.n': 'north', 'p3.v.s': 'south', 'p3.v.e': 'east', 'p3.v.w': 'west', 'p3.v.ne': 'north-east', 'p3.v.nw': 'north-west', 'p3.v.nwse': 'north-west / south-east', 'p3.v.swne': 'south-west / north-east',
    'p3.t.nothing': 'No debuff', 'p3.t.crystal': 'Judgment Crystal', 'p3.t.orb': 'Plasmasphere', 'p3.t.lc': 'Number {n}', 'p3.t.lcUnknown': 'Number ?', 'p3.t.lcOneOf': 'Number {n}', 'p3.t.ih': 'Incinerating Heat',
    'p3.n.apart': 'House Arrest pair {d} y apart', 'p3.n.close': 'Restraining Order pair only {d} y apart', 'p3.n.severity': 'Plaint of Severity', 'p3.n.inSeverity': 'caught in a Plaint of Severity',
    'p3.n.baitAlpha': 'baits the Alpha Sword', 'p3.n.baitFlare': 'baits the Flarethrower', 'p3.n.inAlpha': 'caught in someone else\'s Alpha Sword', 'p3.n.inFlare': 'caught in someone else\'s Flarethrower', 'p3.n.aaBait': 'baited it with Aggravated Assault',
    'p3.n.flare': 'in the Flarethrower', 'p3.n.flareTank': 'in a tank\'s Flarethrower', 'p3.n.flareTwice': 'hit by a second Flarethrower',
    'p3.n.crystal': 'their crystal drops', 'p3.n.inCrystal': 'caught in someone else\'s crystal', 'p3.n.missed': 'their crystal was missed by the heart',
    'p3.n.orb': 'pops their orb', 'p3.n.inOrb': 'caught in someone else\'s orb', 'p3.n.burst': 'orb too close to another: Electromagnetic Burst',
    'p3.n.shared': 'in the Shared Sentence ({n})', 'p3.n.sharedFew': 'Shared Sentence with only {n}', 'p3.n.aaShared': 'Aggravated Assault inside the Shared Sentence', 'p3.n.surety': 'link resolved',
    'p3.n.sacrament': 'hit by Sacrament', 'p3.n.jump': 'Super Jump on them', 'p3.n.inJump': 'caught in the Super Jump',
    'p3.n.facing': 'faces {deg}° (0 = north, 90 = east)', 'p3.n.antikb': 'anti-knockback up', 'p3.n.noantikb': 'no anti-knockback',
    'p3.n.chakram': 'hit by a chakram','p3.n.lcBait': 'takes their turn', 'p3.n.lcExtra': 'caught in another number\'s attack', 'p3.n.lcMissed': 'their own attack missed them',
    'p3.n.apoc': 'hit by Apocalyptic Ray', 'p3.n.soak': 'soaks a wormhole', 'p3.n.soakWrong': 'soaked with number {n}', 'p3.n.soakMissed': 'did not soak on their turn: wormhole left empty', 'p3.n.soakCovered': 'did not soak on their turn (taken by {who})',
    'p3.n.ih': 'in the stack ({n})', 'p3.n.ihOut': 'outside the stack',
    'p3.l.alex': 'Alexander', 'p3.l.bj': 'Brute Justice', 'p3.l.cc': 'Cruise Chaser', 'p3.l.heart': 'True Heart', 'p3.l.chakram': 'chakram',
  },
  fr: {
    'p3.m.stasis': 'Stase temporelle', 'p3.m.inception': 'Formation Inception', 'p3.m.wormhole': 'Formation Trou de ver',
    'p3.s.stasis': 'Positions dans l\'arrêt du temps', 'p3.s.crystals': 'Cristaux du jugement', 'p3.s.orbs': 'Plasmasphères', 'p3.s.flare': 'Lance-brasiers (3)',
    'p3.s.resolve': 'Inception : résolution + Sacrement', 'p3.s.swords': 'Épées alpha + Super saut', 'p3.s.sacrament': 'Sacrement', 'p3.s.jump': 'Super saut',
    'p3.c.zone': 'Zone', 'p3.c.heart': 'Cœur', 'p3.c.orb': 'Orbe',
    'p3.n.zone': 'zone touche {who} ({d} y)', 'p3.n.zoneOk': 'zone ok', 'p3.n.over': 'orbe chevauche {who} ({d} y)', 'p3.n.overOk': 'pas de chevauchement',
    'p3.n.shattered': 'pris par le cœur', 'p3.n.shatterDeath': 'meurt sur l\'éclatement des cristaux',
    'p3.s.chakrams': 'Numéros + Chakrams à vapeur','p3.s.jumpAlpha': 'Super saut + Épée alpha (1)', 'p3.s.lcAlpha': 'Épée alpha ({n})', 'p3.s.blassty': 'Super charge Blassty ({n})',
    'p3.s.apoc': 'Rayon apocalyptique', 'p3.s.repentance': 'Repentir {n}', 'p3.s.ih': 'Chaleur incinérante', 'p3.s.enum': 'Énumérations',
    'p3.c.cc': 'Croiseur-chasseur', 'p3.c.alex': 'Alexander', 'p3.c.bj': 'Justicier', 'p3.c.holes': 'Trous de ver',
    'p3.v.n': 'nord', 'p3.v.s': 'sud', 'p3.v.e': 'est', 'p3.v.w': 'ouest', 'p3.v.ne': 'nord-est', 'p3.v.nw': 'nord-ouest', 'p3.v.nwse': 'nord-ouest / sud-est', 'p3.v.swne': 'sud-ouest / nord-est',
    'p3.t.nothing': 'Aucun debuff', 'p3.t.crystal': 'Cristal du jugement', 'p3.t.orb': 'Plasmasphère', 'p3.t.lc': 'Numéro {n}', 'p3.t.lcUnknown': 'Numéro ?', 'p3.t.lcOneOf': 'Numéro {n}', 'p3.t.ih': 'Chaleur incinérante',
    'p3.n.apart': 'paire Assignation à {d} y', 'p3.n.close': 'paire Éloignement à seulement {d} y', 'p3.n.severity': 'Plainte de sévérité', 'p3.n.inSeverity': 'pris dans une Plainte de sévérité',
    'p3.n.baitAlpha': 'appâte l\'Épée alpha', 'p3.n.baitFlare': 'appâte le Lance-brasiers', 'p3.n.inAlpha': 'pris dans l\'Épée alpha d\'un autre', 'p3.n.inFlare': 'pris dans le Lance-brasiers d\'un autre', 'p3.n.aaBait': 'l\'a appâté avec l\'Agression aggravée',
    'p3.n.flare': 'dans le Lance-brasiers', 'p3.n.flareTank': 'dans le Lance-brasiers d\'un tank', 'p3.n.flareTwice': 'touché par un deuxième Lance-brasiers',
    'p3.n.crystal': 'pose son cristal', 'p3.n.inCrystal': 'pris dans le cristal d\'un autre', 'p3.n.missed': 'son cristal a été manqué par le cœur',
    'p3.n.orb': 'fait éclater son orbe', 'p3.n.inOrb': 'pris dans l\'orbe d\'un autre', 'p3.n.burst': 'orbe trop près d\'un autre : Salve électromagnétique',
    'p3.n.shared': 'dans la Peine partagée ({n})', 'p3.n.sharedFew': 'Peine partagée à seulement {n}', 'p3.n.aaShared': 'Agression aggravée dans la Peine partagée', 'p3.n.surety': 'lien résolu',
    'p3.n.sacrament': 'touché par le Sacrement', 'p3.n.jump': 'Super saut sur lui/elle', 'p3.n.inJump': 'pris dans le Super saut',
    'p3.n.facing': 'regarde à {deg}° (0 = nord, 90 = est)', 'p3.n.antikb': 'anti-recul actif', 'p3.n.noantikb': 'sans anti-recul',
    'p3.n.chakram': 'touché par un chakram','p3.n.lcBait': 'prend son tour', 'p3.n.lcExtra': 'pris dans l\'attaque d\'un autre numéro', 'p3.n.lcMissed': 'sa propre attaque l\'a manqué',
    'p3.n.apoc': 'touché par le Rayon apocalyptique', 'p3.n.soak': 'absorbe un trou de ver', 'p3.n.soakWrong': 'a absorbé avec le numéro {n}', 'p3.n.soakMissed': 'n\'a pas pris son trou à son tour : resté vide', 'p3.n.soakCovered': 'n\'a pas pris son trou à son tour (pris par {who})',
    'p3.n.ih': 'dans le stack ({n})', 'p3.n.ihOut': 'hors du stack',
    'p3.l.alex': 'Alexander', 'p3.l.bj': 'Justicier', 'p3.l.cc': 'Croiseur-chasseur', 'p3.l.heart': 'Cœur véritable', 'p3.l.chakram': 'chakram',
  },
  de: {
    'p3.m.stasis': 'Temporal Stasis', 'p3.m.inception': 'Inception Formation', 'p3.m.wormhole': 'Wormhole Formation',
    'p3.s.stasis': 'Positionen im Stopp', 'p3.s.crystals': '@BNpcName:9224', 'p3.s.orbs': 'Plasmasphären', 'p3.s.flare': 'Großflammenwerfer (3)',
    'p3.s.resolve': 'Inception: Auflösung + Sakrament', 'p3.s.swords': 'Alpha Swords + Super Jump', 'p3.s.sacrament': 'Sakrament', 'p3.s.jump': 'Super Jump',
    'p3.c.zone': 'Zone', 'p3.c.heart': 'Herz', 'p3.c.orb': 'Kugel',
    'p3.n.zone': 'Zone berührt {who} ({d} y)', 'p3.n.zoneOk': 'Zone frei', 'p3.n.over': 'Kugel überlappt {who} ({d} y)', 'p3.n.overOk': 'keine Überlappung',
    'p3.n.shattered': 'vom Herz genommen', 'p3.n.shatterDeath': 'stirbt an den zerspringenden Kristallen',
    'p3.s.chakrams': 'Zahlen + Dampf-Chakrams', 'p3.s.jumpAlpha': 'Super Jump + Alpha Sword (1)', 'p3.s.lcAlpha': 'Alpha Sword ({n})', 'p3.s.blassty': 'Super Blassty Charge ({n})',
    'p3.s.apoc': 'Apokalyptischer Strahl', 'p3.s.repentance': 'Buße {n}', 'p3.s.ih': 'Incinerating Heat', 'p3.s.enum': '@Action:18512',
    'p3.c.cc': 'Chaser-Mecha', 'p3.c.alex': '@BNpcName:9220', 'p3.c.bj': 'Brutalus', 'p3.c.holes': 'Wurmlöcher',
    'p3.v.n': 'Norden', 'p3.v.s': 'Süden', 'p3.v.e': 'Osten', 'p3.v.w': 'Westen', 'p3.v.ne': 'Nordosten', 'p3.v.nw': 'Nordwesten', 'p3.v.nwse': 'Nordwesten / Südosten', 'p3.v.swne': 'Südwesten / Nordosten',
    'p3.t.nothing': 'Kein Debuff', 'p3.t.crystal': 'Judgment Crystal', 'p3.t.orb': 'Plasmasphäre', 'p3.t.lc': 'Nummer {n}', 'p3.t.lcUnknown': 'Nummer ?', 'p3.t.lcOneOf': 'Nummer {n}', 'p3.t.ih': 'Incinerating Heat',
    'p3.n.apart': 'Urteil: Freiheitsstrafe-Paar {d} y auseinander', 'p3.n.close': 'Restraining Order-Paar nur {d} y auseinander', 'p3.n.severity': 'Plaint of Severity', 'p3.n.inSeverity': 'in einer Plaint of Severity gefangen',
    'p3.n.baitAlpha': 'ködert das Alpha Sword', 'p3.n.baitFlare': 'ködert den Großflammenwerfer', 'p3.n.inAlpha': 'im Alpha Sword eines anderen gefangen', 'p3.n.inFlare': 'im Großflammenwerfer eines anderen gefangen', 'p3.n.aaBait': 'hat es mit Urteil: Erschwerte Strafe geködert',
    'p3.n.flare': 'im Großflammenwerfer', 'p3.n.flareTank': 'im Großflammenwerfer eines Tanks', 'p3.n.flareTwice': 'von einem zweiten Großflammenwerfer getroffen',
    'p3.n.crystal': 'sein Kristall fällt', 'p3.n.inCrystal': 'im Kristall eines anderen gefangen', 'p3.n.missed': 'sein Kristall wurde vom Herz verfehlt',
    'p3.n.orb': 'lässt seine Kugel platzen', 'p3.n.inOrb': 'in der Kugel eines anderen gefangen', 'p3.n.burst': 'Kugel zu nah an einer anderen: Electromagnetic Burst',
    'p3.n.shared': 'im Shared Sentence ({n})', 'p3.n.sharedFew': 'Shared Sentence mit nur {n}', 'p3.n.aaShared': 'Urteil: Erschwerte Strafe im Shared Sentence', 'p3.n.surety': 'Verbindung aufgelöst',
    'p3.n.sacrament': 'von Sakrament getroffen', 'p3.n.jump': 'Super Jump auf ihn/sie', 'p3.n.inJump': 'im Super Jump gefangen',
    'p3.n.facing': 'blickt nach {deg}° (0 = Norden, 90 = Osten)', 'p3.n.antikb': 'Anti-Rückstoß aktiv', 'p3.n.noantikb': 'kein Anti-Rückstoß',
    'p3.n.chakram': 'von einem Chakram getroffen', 'p3.n.lcBait': 'übernimmt seinen Zug', 'p3.n.lcExtra': 'in der Attacke einer anderen Nummer gefangen', 'p3.n.lcMissed': 'seine eigene Attacke hat ihn verfehlt',
    'p3.n.apoc': 'von Apokalyptischer Strahl getroffen', 'p3.n.soak': 'absorbiert ein Wurmloch', 'p3.n.soakWrong': 'mit Nummer {n} absorbiert', 'p3.n.soakMissed': 'hat in seinem Zug nicht absorbiert: Wurmloch leer', 'p3.n.soakCovered': 'hat in seinem Zug nicht absorbiert (von {who} genommen)',
    'p3.n.ih': 'im Stack ({n})', 'p3.n.ihOut': 'außerhalb des Stacks',
    'p3.l.alex': '@BNpcName:9220', 'p3.l.bj': 'Brutalus', 'p3.l.cc': 'Chaser-Mecha', 'p3.l.heart': 'Wahres Herz', 'p3.l.chakram': 'Chakram',
  },
  ja: {
    'p3.m.stasis': 'Temporal Stasis', 'p3.m.inception': 'Inception Formation', 'p3.m.wormhole': 'Wormhole Formation',
    'p3.s.stasis': '停止中の位置', 'p3.s.crystals': '@BNpcName:9224', 'p3.s.orbs': 'プラズマスフィア', 'p3.s.flare': '大火炎放射（3）',
    'p3.s.resolve': 'Inception: 解決 + 十字の秘蹟', 'p3.s.swords': 'Alpha Sword + Super Jump', 'p3.s.sacrament': '十字の秘蹟', 'p3.s.jump': 'Super Jump',
    'p3.c.zone': 'ゾーン', 'p3.c.heart': 'ハート', 'p3.c.orb': 'オーブ',
    'p3.n.zone': 'ゾーンが {who} に触れる（{d} y）', 'p3.n.zoneOk': 'ゾーンに触れていない', 'p3.n.over': 'オーブが {who} と重なる（{d} y）', 'p3.n.overOk': '重なりなし',
    'p3.n.shattered': 'ハートに取られた', 'p3.n.shatterDeath': '砕けるクリスタルで死亡',
    'p3.s.chakrams': '番号 + スチームチャクラム', 'p3.s.jumpAlpha': 'Super Jump + Alpha Sword (1)', 'p3.s.lcAlpha': 'Alpha Sword（{n}）', 'p3.s.blassty': 'Super Blassty Charge（{n}）',
    'p3.s.apoc': 'アポカリプティックレイ', 'p3.s.repentance': '懺悔 {n}', 'p3.s.ih': 'Incinerating Heat', 'p3.s.enum': 'カウント',
    'p3.c.cc': 'クルーズチェイサー', 'p3.c.alex': 'アレキサンダー', 'p3.c.bj': 'ブルートジャスティス', 'p3.c.holes': 'ワームホール',
    'p3.v.n': '北', 'p3.v.s': '南', 'p3.v.e': '東', 'p3.v.w': '西', 'p3.v.ne': '北東', 'p3.v.nw': '北西', 'p3.v.nwse': '北西 / 南東', 'p3.v.swne': '南西 / 北東',
    'p3.t.nothing': 'デバフなし', 'p3.t.crystal': 'Judgment Crystal', 'p3.t.orb': 'プラズマスフィア', 'p3.t.lc': '番号 {n}', 'p3.t.lcUnknown': '番号 ?', 'p3.t.lcOneOf': '番号 {n}', 'p3.t.ih': 'Incinerating Heat',
    'p3.n.apart': '確定判決：接近強制命令のペアが {d} y 離れている', 'p3.n.close': 'Restraining Order のペアが {d} y しか離れていない', 'p3.n.severity': 'Plaint of Severity', 'p3.n.inSeverity': 'Plaint of Severity に捕まった',
    'p3.n.baitAlpha': 'Alpha Sword を誘導した', 'p3.n.baitFlare': '大火炎放射を誘導した', 'p3.n.inAlpha': '他人の Alpha Sword に捕まった', 'p3.n.inFlare': '他人の大火炎放射に捕まった', 'p3.n.aaBait': '確定判決：加重罰 で誘導した',
    'p3.n.flare': '大火炎放射の中', 'p3.n.flareTank': 'タンクの大火炎放射の中', 'p3.n.flareTwice': '2つ目の大火炎放射を受けた',
    'p3.n.crystal': '自分のクリスタルが落ちた', 'p3.n.inCrystal': '他人のクリスタルに捕まった', 'p3.n.missed': '自分のクリスタルがハートに取られなかった',
    'p3.n.orb': '自分のオーブを割った', 'p3.n.inOrb': '他人のオーブに捕まった', 'p3.n.burst': 'オーブが近すぎる: Electromagnetic Burst',
    'p3.n.shared': 'Shared Sentence の中（{n}）', 'p3.n.sharedFew': 'Shared Sentence が {n} 人だけ', 'p3.n.aaShared': 'Shared Sentence の中の確定判決：加重罰', 'p3.n.surety': 'リンク解決',
    'p3.n.sacrament': '十字の秘蹟を受けた', 'p3.n.jump': 'Super Jump を受けた', 'p3.n.inJump': 'Super Jump に捕まった',
    'p3.n.facing': '向き {deg}°（0 = 北、90 = 東）', 'p3.n.antikb': 'ノックバック無効化あり', 'p3.n.noantikb': 'ノックバック無効化なし',
    'p3.n.chakram': 'チャクラムを受けた', 'p3.n.lcBait': '自分の番を担当', 'p3.n.lcExtra': '他の番号の攻撃に捕まった', 'p3.n.lcMissed': '自分の攻撃が当たらなかった',
    'p3.n.apoc': 'アポカリプティックレイを受けた', 'p3.n.soak': 'ワームホールを吸収', 'p3.n.soakWrong': '番号 {n} で吸収', 'p3.n.soakMissed': '自分の番で吸収しなかった: ワームホールが空', 'p3.n.soakCovered': '自分の番で吸収しなかった（{who} に取られた）',
    'p3.n.ih': 'スタックの中（{n}）', 'p3.n.ihOut': 'スタックの外',
    'p3.l.alex': 'アレキサンダー', 'p3.l.bj': 'ブルートジャスティス', 'p3.l.cc': 'クルーズチェイサー', 'p3.l.heart': 'トゥルーハート', 'p3.l.chakram': 'チャクラム',
  },
};

const angleTo = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const mean = (pts) => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];

export function analyses(ctx) {
  const { jobOf, pull, players, mine, ev, bossCasts, taken, deaths, where, anchor, between, status, view, step, row, note, tag } = ctx;
  const out = [];
  const isTank = (id) => TANKS.includes(pull.actors.find((a) => a.id === id)?.subType);
  const hits = taken.filter((e) => e.type === 'calculateddamage');

  /** Resolved enemy casts of these actions in a window. */
  const castsOf = (aids, from, to) => between(bossCasts, from, to).filter((e) => !mine.has(e.sourceID) && aids.includes(e.abilityGameID));
  const hitsOf = (aids, from, to) => between(hits, from, to).filter((e) => aids.includes(e.abilityGameID));
  /** The hits of one cast (same action, same caster instance). */
  const hitsBy = (c) => hitsOf([c.abilityGameID], c.timestamp - 150, c.timestamp + 400).filter((e) => e.sourceID === c.sourceID && e.sourceInstance === c.sourceInstance);
  const ids = (list) => [...new Set(list.map((e) => e.targetID))];
  /** Events in bunches: a new one after `gap` ms of silence. */
  const bunches = (list, gap) => {
    const res = [];
    for (const e of [...list].sort((a, b) => a.timestamp - b.timestamp)) {
      const g = res[res.length - 1];
      if (g && e.timestamp - g.at(-1).timestamp <= gap) g.push(e); else res.push([e]);
    }
    return res;
  };
  /** Where a player stood when hit (the hit itself), else the track. */
  const spot = (id, list, ts) => at(list.find((e) => e.targetID === id)?.targetResources) || where(id, ts)?.at || null;
  const alive = (id, ts) => {
    const d = deaths.filter((e) => e.targetID === id && e.timestamp < ts - 800).at(-1);
    return !d || (ev.own || []).some((e) => e.sourceID === id && e.timestamp > d.timestamp + 3000 && e.timestamp < ts);
  };
  const npc = (s, p, label, tone = 'boss', facing = null) => { if (p) s.npcs.push({ at: p, facing, tone, label }); };
  /** In a moment that covers several hits, a player stands where theirs caught them. */
  const placeAt = (s, id, p) => { const r = row(s, id); if (r && p) { r.at = p; r.est = false; } };
  /** A cone from the caster of `c`, towards `dir`. */
  const cone = (s, from, dir, r, tone) => { if (from) s.areas.push({ shape: 'cone', at: from, angle: dir, half: SIZE.CONE_HALF, r, tone }); };
  /** Direction of an aimed cleave: to its target where it was hit (the caster's own facing can be the previous one). */
  const aim = (c, list) => {
    const from = at(c.sourceResources);
    if (!from) return 0;
    let p = mine.has(c.targetID) ? spot(c.targetID, list, c.timestamp) : null;
    if (!p) p = list.map((e) => at(e.targetResources)).filter(Boolean).sort((a, b) => dist(a, from) - dist(b, from))[0];
    return p ? angleTo(from, p) : facingOf(c.sourceResources) || 0;
  };

  const tether = (s, pair, tone, dashed) => {
    if (pair.length !== 2) return null;
    const [a, b] = pair.map((id) => row(s, id));
    if (!a?.at || !b?.at) return null;
    const d = dist(a.at, b.at);
    s.lines.push({ from: a.at, to: b.at, tone, dashed, label: `${d.toFixed(0)} y` });
    return { d, exact: !a.est && !b.est };
  };

  /** The Super Jump: on the player farthest from where Brute Justice leaves. */
  const jumpInto = (s, c) => {
    const list = hitsBy(c);
    const start = at(c.sourceResources);
    const got = ids(list);
    const target = [...got].sort((a, b) => (start ? dist(spot(b, list, c.timestamp) || start, start) - dist(spot(a, list, c.timestamp) || start, start) : 0))[0];
    if (target === undefined) return;
    const p = spot(target, list, c.timestamp);
    if (p) { s.areas.push({ shape: 'circle', at: p, r: SIZE.JUMP, tone: 'jump' }); npc(s, p, 'p3.l.bj'); }
    for (const id of got) note(s, id, id === target ? 'p3.n.jump' : 'p3.n.inJump', id !== target);
  };

  // --- Temporal Stasis ---
  const ts = anchor(A.STASIS);
  if (ts !== null) {
    const v = view(3, 'stasis', 'p3.m.stasis', ts);
    const from = ts - 12000, to = ts + 12000;
    const kind = { [S.AA]: [], [S.ARREST]: [], [S.RESTRAINING]: [] };
    const any = players.some((id) => [S.AA, S.ARREST, S.RESTRAINING].some((sid) => status(id, sid, from, to)));
    for (const id of players) {
      let had = false;
      for (const [sid, tone] of [[S.AA, 'aa'], [S.ARREST, 'arrest'], [S.RESTRAINING, 'restrain']]) {
        if (status(id, sid, from, to)) { tag(v, id, { sid }, tone); kind[sid].push(id); had = true; }
      }
      if (any && !had) tag(v, id, { key: 'p3.t.nothing' }, 'none');
    }
    const cleaves = castsOf([A.ALPHA, A.FLARE], ts, to);
    const cc = at(cleaves.find((c) => c.abilityGameID === A.ALPHA)?.sourceResources);
    const bj = at(cleaves.find((c) => c.abilityGameID === A.FLARE)?.sourceResources);
    const alex = at(castsOf([A.STASIS], ts, ts)[0]?.sourceResources);
    if (cc) v.chips.push({ label: 'p3.c.cc', values: [cc[0] > 100 ? 'p3.v.e' : 'p3.v.w'] });
    // the positions are set when time stops: one moment with everything that goes off from them
    const plaints = hitsOf([A.SURETY, A.SEVERITY], ts, to);
    const t = plaints[0]?.timestamp ?? cleaves[0]?.timestamp;
    if (t) {
      const s = step('p3.s.stasis', t, { facings: true, opt: true, until: cleaves.at(-1)?.timestamp });
      npc(s, alex, 'p3.l.alex'); npc(s, cc, 'p3.l.cc'); npc(s, bj, 'p3.l.bj');
      const ha = tether(s, kind[S.ARREST], 'arrest', false);
      const ro = tether(s, kind[S.RESTRAINING], 'restrain', true);
      for (const id of ids(plaints.filter((e) => e.abilityGameID === A.SURETY))) note(s, id, 'p3.n.surety', false);
      if (ha && ha.exact && ha.d > SIZE.ARREST + 0.4) for (const id of kind[S.ARREST]) note(s, id, 'p3.n.apart', true, { d: ha.d.toFixed(1) });
      if (ro && ro.exact && ro.d < SIZE.RESTRAINING - 1) for (const id of kind[S.RESTRAINING]) note(s, id, 'p3.n.close', true, { d: ro.d.toFixed(1) });
      for (const id of ids(plaints.filter((e) => e.abilityGameID === A.SEVERITY))) {
        const own = !kind[S.AA].length || kind[S.AA].includes(id);
        note(s, id, own ? 'p3.n.severity' : 'p3.n.inSeverity', !own);
      }
      for (const c of cleaves) {
        const list = hitsBy(c);
        const flare = c.abilityGameID === A.FLARE;
        cone(s, at(c.sourceResources), aim(c, list), flare ? SIZE.FLARE : SIZE.ALPHA, flare ? 'fire' : 'unsafe');
        for (const id of ids(list)) {
          if (mine.has(c.targetID) && id !== c.targetID) note(s, id, flare ? 'p3.n.inFlare' : 'p3.n.inAlpha', true);
          else {
            note(s, id, flare ? 'p3.n.baitFlare' : 'p3.n.baitAlpha', false);
            if (kind[S.AA].includes(id)) note(s, id, 'p3.n.aaBait', true);
          }
        }
      }
      v.steps.push(s);
      out.push(v);
    }
  }

  // --- Inception Formation ---
  const inc = anchor(A.FORMATION);
  if (inc !== null) {
    const v = view(3, 'inception', 'p3.m.inception', inc);
    const to = inc + 75000;
    const crystalHits = hitsOf([A.CRYSTAL_AOE], inc, to);
    const shatter = castsOf([A.SHATTER, A.SHATTER_MISSED], inc, to);
    const orbs = castsOf([A.ORB], inc, to);
    const flares = castsOf([A.FLARE], inc, to);
    const alexCast = castsOf([A.INCEPTION, A.CRYSTAL_CAST], inc, to)[0];
    const alex = at(alexCast?.sourceResources);
    const north = alex ? alex[1] < 100 : true;
    const bj = at(flares[0]?.sourceResources);
    const cc = at(castsOf([A.CC_MOVE], inc, to)[0]?.sourceResources);
    const heartStart = alex ? [100, north ? 121 : 79] : null;
    if (alex) v.chips.push({ label: 'p3.c.alex', values: [north ? 'p3.v.n' : 'p3.v.s'] });
    const bjSide = bj || (cc ? [200 - cc[0], cc[1]] : null);
    if (bjSide) v.chips.push({ label: 'p3.c.bj', values: [bjSide[0] < 100 ? 'p3.v.w' : 'p3.v.e'] });
    const scene = (s) => { s.opt = true; npc(s, alex, 'p3.l.alex'); npc(s, bjSide, 'p3.l.bj'); npc(s, cc, 'p3.l.cc'); return s; };

    // the bearers: one per crystal hit; when a hit caught several, the one standing where a crystal was left
    const crystalSpots = shatter.map((c) => at(c.sourceResources)).filter(Boolean);
    const crystals = bunches(crystalHits, 500)[0] || [];
    const byCaster = new Map();
    for (const e of crystals) {
      if (!byCaster.has(e.sourceInstance)) byCaster.set(e.sourceInstance, []);
      byCaster.get(e.sourceInstance).push(e);
    }
    const bearers = new Map();
    for (const list of byCaster.values()) {
      const got = ids(list);
      const near = (id) => Math.min(99, ...crystalSpots.map((c) => dist(spot(id, list, list[0].timestamp) || [0, 0], c)));
      for (const id of got) if (got.length === 1 || near(id) < 1) bearers.set(id, spot(id, list, list[0].timestamp));
    }
    for (const id of bearers.keys()) tag(v, id, { key: 'p3.t.crystal' }, 'ice');
    for (const id of ids(orbs.filter((c) => mine.has(c.targetID)))) tag(v, id, { key: 'p3.t.orb' }, 'lightning');
    const debuffed = { [S.SHARED]: [], [S.AA]: [], [S.RESTRAINING]: [] };
    let handed = null;
    for (const id of players) {
      for (const [sid, tone] of [[S.SHARED, 'stack'], [S.AA, 'aa'], [S.RESTRAINING, 'restrain']]) {
        const e = status(id, sid, inc, to);
        if (!e) continue;
        tag(v, id, { sid }, tone);
        debuffed[sid].push(id);
        if (handed === null || e.timestamp < handed) handed = e.timestamp;
      }
    }

    /** A column of the table, empty for everybody. */
    const column = (label) => { const i = v.cols.push({ label }) - 1; for (const p of v.players) p.checks[i] = null; return i; };
    const check = (id, i, ok) => { const p = ctx.player(v, id); if (p && p.checks[i] !== false) p.checks[i] = ok; };
    /** The pairs of these places whose circles of radius r touch: a line between them, a word on both. */
    const overlaps = (s, places, r, col, key) => {
      const list = [...places].filter(([, p]) => p);
      for (const [id] of list) check(id, col, true);
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const [a, p] = list[i], [b, q] = list[j];
          const d = dist(p, q);
          if (d >= 2 * r) continue;
          s.lines.push({ from: p, to: q, tone: 'unsafe', label: `${d.toFixed(1)} y` });
          for (const [x, y] of [[a, b], [b, a]]) { check(x, col, false); note(s, x, key, false, { who: jobOf(y), d: d.toFixed(1) }); }
        }
      }
      for (const [id] of list) if (ctx.player(v, id).checks[col] === true) note(s, id, `${key}Ok`, false);
    };

    // the crystals: their zones against each other, then what the heart made of each
    if (crystals.length) {
      const s = scene(step('p3.s.crystals', crystals[0].timestamp, { until: shatter.at(-1)?.timestamp }));
      npc(s, heartStart, 'p3.l.heart', 'safe');
      // its way with its real width, so one sees which crystals it runs through (drawn only: the casts judge)
      if (heartStart) s.areas.push({ shape: 'path', at: heartStart, to: [100, 100 + (north ? SIZE.HEART_STOP : -SIZE.HEART_STOP)], r: SIZE.HEART, tone: 'safe' });
      const zone = column('p3.c.zone'), heart = column('p3.c.heart');
      for (const [id, p] of bearers) { if (p) s.areas.push({ shape: 'circle', at: p, r: SIZE.CRYSTAL, tone: 'ice' }); note(s, id, 'p3.n.crystal', false); }
      overlaps(s, bearers, SIZE.CRYSTAL, zone, 'p3.n.zone');
      for (const list of byCaster.values()) if (list.length > 1) for (const id of ids(list)) if (!bearers.has(id)) note(s, id, 'p3.n.inCrystal', true);
      for (const c of shatter) {
        const p = at(c.sourceResources);
        if (!p) continue;
        const missed = c.abilityGameID === A.SHATTER_MISSED;
        npc(s, p, undefined, missed ? 'unsafe' : 'ice');
        for (const [id, q] of bearers) {
          if (!q || dist(p, q) >= 1) continue;
          check(id, heart, !missed);
          note(s, id, missed ? 'p3.n.missed' : 'p3.n.shattered', missed);
        }
      }
      // a crystal the heart never reached has no cast at all: missed once the heart has had its time
      if (pull.fight.endTime > crystals[0].timestamp + 8000) {
        for (const id of bearers.keys()) {
          if (ctx.player(v, id).checks[heart] !== null) continue;
          check(id, heart, false);
          note(s, id, 'p3.n.missed', true);
        }
      }
      if (shatter.length) {
        const from = shatter[0].timestamp - 500, until = shatter.at(-1).timestamp + 3000;
        for (const d of deaths) if (d.timestamp >= from && d.timestamp <= until) note(s, d.targetID, 'p3.n.shatterDeath', true);
      }
      v.steps.push(s);
    }

    if (orbs.length) {
      const s = scene(step('p3.s.orbs', orbs[0].timestamp, { until: orbs.at(-1).timestamp }));
      const bursts = castsOf([A.BURST], inc, to);
      const col = column('p3.c.orb');
      const popped = new Map();
      for (const c of orbs) {
        const list = hitsBy(c);
        const p = mine.has(c.targetID) ? spot(c.targetID, list, c.timestamp) : null;
        if (p) { popped.set(c.targetID, p); placeAt(s, c.targetID, p); s.areas.push({ shape: 'circle', at: p, r: SIZE.ORB, tone: 'lightning' }); }
        npc(s, at(c.sourceResources), undefined, 'lightning');
        for (const id of ids(list)) note(s, id, id === c.targetID ? 'p3.n.orb' : 'p3.n.inOrb', id !== c.targetID);
        if (bursts.some((b) => b.sourceInstance === c.sourceInstance) && mine.has(c.targetID)) note(s, c.targetID, 'p3.n.burst', true);
      }
      overlaps(s, popped, SIZE.ORB, col, 'p3.n.over');
      for (const r of s.rows) if (r.notes.some((n) => n.bad)) check(r.id, col, false);
      v.steps.push(s);
    }

    if (flares.length) {
      const s = scene(step('p3.s.flare', flares[0].timestamp, { until: flares.slice(0, 3).at(-1).timestamp }));
      const flared = new Set();
      flares.slice(0, 3).forEach((c, i) => {
        const list = hitsBy(c);
        const got = ids(list);
        cone(s, at(c.sourceResources), aim(c, list), SIZE.FLARE, 'fire');
        const withTank = got.some(isTank);
        for (const id of got) {
          const p = spot(id, list, c.timestamp);
          if (!flared.has(id)) placeAt(s, id, p);
          const bad = flared.has(id) ? 'p3.n.flareTwice' : withTank && !isTank(id) ? 'p3.n.flareTank' : null;
          note(s, id, bad || 'p3.n.flare', !!bad, { n: i + 1 });
          flared.add(id);
        }
      });
      v.steps.push(s);
    }

    const plaints = hitsOf([A.SURETY, A.SOLIDARITY, A.SEVERITY], inc, to);
    const sac = castsOf([A.SACRAMENT_INC], inc, to)[0];
    if (plaints.length || sac) {
      const t = plaints[0]?.timestamp ?? sac.timestamp;
      const s = scene(step('p3.s.resolve', t, { until: sac?.timestamp }));
      if (sac) {
        const p = at(sac.sourceResources);
        if (p) s.areas.push({ shape: 'cross', at: p, angle: facingOf(sac.sourceResources) ?? angleTo(p, [100, 100]), w: SIZE.CROSS_HALF_W, tone: 'unsafe' });
        for (const id of ids(hitsOf([A.SACRAMENT_INC], sac.timestamp - 200, sac.timestamp + 800))) note(s, id, 'p3.n.sacrament', true);
      }
      const ro = tether(s, debuffed[S.RESTRAINING], 'restrain', true);
      for (const id of ids(plaints.filter((e) => e.abilityGameID === A.SURETY))) note(s, id, 'p3.n.surety', false);
      if (ro && ro.exact && ro.d < SIZE.RESTRAINING - 1) for (const id of debuffed[S.RESTRAINING]) note(s, id, 'p3.n.close', true, { d: ro.d.toFixed(1) });
      const shared = plaints.filter((e) => e.abilityGameID === A.SOLIDARITY);
      const got = ids(shared);
      const holder = debuffed[S.SHARED][0];
      if (got.length) {
        const c = (holder !== undefined && spot(holder, shared, t)) || mean(got.map((id) => spot(id, shared, t)).filter(Boolean));
        s.areas.push({ shape: 'circle', at: c, r: SIZE.SHARED, tone: 'stack' });
        for (const id of got) {
          note(s, id, got.length < 3 ? 'p3.n.sharedFew' : 'p3.n.shared', got.length < 3, { n: got.length });
          if (debuffed[S.AA].includes(id)) note(s, id, 'p3.n.aaShared', true);
        }
      }
      for (const id of ids(plaints.filter((e) => e.abilityGameID === A.SEVERITY))) {
        const own = !debuffed[S.AA].length || debuffed[S.AA].includes(id);
        note(s, id, own ? 'p3.n.severity' : 'p3.n.inSeverity', !own);
      }
      v.steps.push(s);
    }

    const swords = castsOf([A.ALPHA], inc, to).slice(0, 3);
    const jump = castsOf([A.JUMP], inc, to)[0];
    if (swords.length || jump) {
      const times = [...swords, ...(jump ? [jump] : [])].map((c) => c.timestamp).sort((a, b) => a - b);
      const s = step('p3.s.swords', times[0], { until: times.at(-1), opt: true });
      npc(s, bjSide, 'p3.l.bj');
      swords.forEach((c, i) => {
        const list = hitsBy(c);
        cone(s, at(c.sourceResources), aim(c, list), SIZE.ALPHA, 'unsafe');
        if (!i) npc(s, at(c.sourceResources), 'p3.l.cc');
        for (const id of ids(list)) {
          const extra = mine.has(c.targetID) && id !== c.targetID;
          if (!extra) placeAt(s, id, spot(id, list, c.timestamp));
          note(s, id, extra ? 'p3.n.inAlpha' : 'p3.n.baitAlpha', extra);
        }
      });
      if (jump) jumpInto(s, jump);
      v.steps.push(s);
    }
    if (v.steps.length) out.push(v);
  }

  // --- Wormhole Formation ---
  const wh = anchor(A.WORMHOLE);
  if (wh !== null) {
    const v = view(3, 'wormhole', 'p3.m.wormhole', wh);
    const to = wh + 52000;
    const alphas = castsOf([A.ALPHA_LC], wh, to).slice(0, 4);
    const blasstys = castsOf([A.BLASSTY], wh, to).slice(0, 4);
    // a number is whoever its turn is aimed at; once an unnumbered player is dead, a turn may have gone to someone else
    const turns = [...alphas.map((c, i) => [2 * i + 1, c]), ...blasstys.map((c, i) => [2 * i + 2, c])].sort((a, b) => a[0] - b[0]);
    const number = new Map();
    for (const [n, c] of turns) {
      if (!mine.has(c.targetID) || number.has(c.targetID)) continue;
      if (players.every((id) => number.has(id) || alive(id, c.timestamp))) number.set(c.targetID, n);
    }
    // the numbers no turn showed belong to the players left over (a single one: it is theirs)
    const unnumbered = players.filter((id) => !number.has(id));
    const free = [1, 2, 3, 4, 5, 6, 7, 8].filter((n) => ![...number.values()].includes(n));
    if (unnumbered.length === 1 && free.length === 1) number.set(unnumbered[0], free[0]);
    const numbersOf = (id) => (number.has(id) ? [number.get(id)] : free);
    const ihStart = between(ev.casts || [], wh, to).find((e) => e.type === 'begincast' && e.abilityGameID === A.IH && mine.has(e.targetID));
    for (const id of players) {
      const n = number.get(id);
      if (n) tag(v, id, { key: 'p3.t.lc', vars: { n } }, n % 2 ? 'jump' : 'stack');
      else if (number.size >= 6 && free.length === 2) tag(v, id, { key: 'p3.t.lcOneOf', vars: { n: free.join(' / ') } }, 'none');
      else if (number.size) tag(v, id, { key: 'p3.t.lcUnknown' }, 'none');
      if (ihStart?.targetID === id) tag(v, id, { key: 'p3.t.ih' }, 'fire');
    }

    const bj = at(castsOf([A.LINK_UP], wh, to)[0]?.sourceResources);
    const alex = at(castsOf([A.VOID], wh, to)[0]?.sourceResources);
    if (bj) v.chips.push({ label: 'p3.c.bj', values: [bj[0] > 100 ? 'p3.v.ne' : 'p3.v.nw'] });
    // the layout of the holes: casts and hits of Repentance close to one pair of spots or the other
    const reps = castsOf([A.REP1, A.REP2, A.REP3], wh, to);
    const repHits = hitsOf([A.REP1, A.REP2, A.REP3], wh, to);
    const score = (pair) => reps.filter((c) => { const p = at(c.sourceResources); return p && pair.some((h) => dist(p, h) < 1); }).length * 10
      + repHits.filter((e) => { const p = at(e.targetResources); return p && pair.some((h) => dist(p, h) <= 8.5); }).length;
    const layout = reps.length ? (score(HOLES[1]) > score(HOLES[0]) ? 1 : 0) : null;
    const holes = layout === null ? [] : HOLES[layout];
    if (layout !== null) v.chips.push({ label: 'p3.c.holes', values: [layout ? 'p3.v.swne' : 'p3.v.nwse'] });

    const jump = castsOf([A.JUMP], wh, to)[0];
    const landed = jump ? at(hitsBy(jump)[0]?.targetResources) : null;
    const apocCast = castsOf([A.APOC], wh, to)[0];
    const ticks = castsOf([A.APOC_AOE], wh, to);
    const rayFrom = at(apocCast?.sourceResources) || landed;
    // the first tick can be told by a helper standing elsewhere: the ray is read from a tick cast where Brute Justice is
    const rayDir = facingOf(ticks.filter((c) => { const p = at(c.sourceResources); return p && rayFrom && dist(p, rayFrom) < 1; }).at(-1)?.sourceResources);
    const ray = (s) => { if (rayFrom && rayDir !== null) cone(s, rayFrom, rayDir, SIZE.APOC, 'fire'); };

    const moments = [];
    const moment = (ts2, key, fill, extra = {}) => moments.push({ ts: ts2, key, fill, extra });
    const voidCast = castsOf([A.VOID], wh, to)[0];
    if (voidCast) {
      // the chakrams' casts come from their own request (events.chakrams): where each stands and where it aims
      const lines = (ev.chakrams || []).filter((e) => e.type === 'cast' && e.timestamp >= wh && e.timestamp <= to);
      const t = lines[0]?.timestamp ?? voidCast.timestamp + 5900;
      if (t <= pull.fight.endTime) {
        moment(t, 'p3.s.chakrams', (s) => {
          for (const c of lines) {
            const p = at(c.sourceResources), angle = facingOf(c.sourceResources);
            if (p && angle !== null) s.areas.push({ shape: 'rect', at: p, angle, w: SIZE.CHAKRAM_HALF_W, len: SIZE.CHAKRAM_LEN, tone: 'next' });
            npc(s, p, 'p3.l.chakram', 'next', angle);
          }
          if (!lines.length && bj) for (const p of [[100, 100 - EDGE], [bj[0] > 100 ? 100 + EDGE : 100 - EDGE, 100]]) npc(s, p, 'p3.l.chakram', 'none');
          for (const id of ids(hitsOf([A.CHAKRAM], t - 1000, t + 1500))) note(s, id, 'p3.n.chakram', true);
        }, { facings: true });
      }
    }

    /** Who takes the hit: their spot against the optimal one, where they look, and for the charge (a knockback)
     *  whether Arm's Length or Surecast was up. */
    const taker = (s, c, list, charge) => {
      const id = c.targetID;
      s.opt = [...new Set([...(s.opt || []), id])];
      s.watch = [...(s.watch || []), id];
      const hit = list.find((e) => e.targetID === id);
      const p = at(hit?.targetResources), facing = facingOf(hit?.targetResources) ?? row(s, id)?.facing;
      if (p) placeAt(s, id, p);
      if (typeof facing === 'number') {
        const r = row(s, id);
        if (r) r.facing = facing;
        const deg = (((facing * 180) / Math.PI + 90) % 360 + 360) % 360;
        note(s, id, 'p3.n.facing', false, { deg: Math.round(deg) });
      }
      if (charge) {
        const used = (ev.own || []).some((e) => e.type === 'cast' && e.sourceID === id && ANTI_KB.includes(e.abilityGameID) && e.timestamp <= c.timestamp && c.timestamp - e.timestamp <= 6500);
        note(s, id, used ? 'p3.n.antikb' : 'p3.n.noantikb', false);
      }
    };

    /** Alpha Sword and Super Blassty Charge: one number each, nobody else in it. */
    const turn = (s, c, charge) => {
      const list = hitsBy(c);
      const from = at(c.sourceResources);
      if (charge) {
        if (from) s.areas.push({ shape: 'rect', at: from, angle: aim(c, list), w: SIZE.BLASSTY_HALF_W, len: SIZE.BLASSTY_LEN, tone: 'unsafe' });
      } else cone(s, from, facingOf(c.sourceResources) ?? aim(c, list), SIZE.ALPHA, 'unsafe');
      npc(s, from, 'p3.l.cc');
      const got = ids(list);
      for (const id of got) {
        const extra = mine.has(c.targetID) && id !== c.targetID;
        note(s, id, extra ? 'p3.n.lcExtra' : 'p3.n.lcBait', extra);
      }
      if (mine.has(c.targetID)) taker(s, c, list, charge);
      if (got.length && mine.has(c.targetID) && !got.includes(c.targetID) && alive(c.targetID, c.timestamp)) note(s, c.targetID, 'p3.n.lcMissed', true);
    };
    const jumpWithAlpha = jump && alphas[0] && Math.abs(jump.timestamp - alphas[0].timestamp) < 600;
    if (jump && !jumpWithAlpha) moment(jump.timestamp, 'p3.s.jump', (s) => jumpInto(s, jump), { facings: true });
    alphas.forEach((c, i) => {
      const both = i === 0 && jumpWithAlpha;
      moment(c.timestamp, both ? 'p3.s.jumpAlpha' : 'p3.s.lcAlpha', (s) => { if (both) jumpInto(s, jump); turn(s, c, false); }, { facings: true, vars: { n: 2 * i + 1 } });
    });
    blasstys.forEach((c, i) => moment(c.timestamp, 'p3.s.blassty', (s) => turn(s, c, true), { facings: true, vars: { n: 2 * i + 2 } }));

    if (ticks.length) {
      moment(ticks[0].timestamp, 'p3.s.apoc', (s) => {
        for (const id of ids(hitsOf([A.APOC_AOE], ticks[0].timestamp - 200, ticks.at(-1).timestamp + 600))) note(s, id, 'p3.n.apoc', true);
      }, { facings: true });
    }

    [A.REP1, A.REP2, A.REP3].forEach((aid, i) => {
      const wave = reps.filter((c) => c.abilityGameID === aid);
      if (!wave.length) return;
      moment(wave[0].timestamp, 'p3.s.repentance', (s) => {
        for (const h of holes) s.areas.push({ shape: 'circle', at: h, r: SIZE.REPENTANCE[i], tone: 'dark' });
        const takers = [[], []];
        for (const c of wave) {
          const list = hitsBy(c);
          const got = ids(list);
          if (!got.length) continue;
          const p = mean(got.map((id) => spot(id, list, c.timestamp)).filter(Boolean));
          takers[dist(p, holes[0]) < dist(p, holes[1]) ? 0 : 1].push(...got);
          s.opt = [...new Set([...(s.opt || []), ...got])];
          s.watch = [...new Set([...(s.watch || []), ...got])];
          for (const id of got) {
            const may = numbersOf(id);
            const wrong = may.length > 0 && !may.some((n) => SOAKERS[i].includes(n));
            note(s, id, wrong ? 'p3.n.soakWrong' : 'p3.n.soak', wrong, { n: may.join(' / ') });
          }
        }
        // whose turn it was and did not take it, whether the hole stayed empty or somebody else covered
        const soaked = new Set(takers.flat());
        const missed = (id, n) => {
          const by = takers[SOAKERS[i].indexOf(n)];
          note(s, id, by.length ? 'p3.n.soakCovered' : 'p3.n.soakMissed', true, { who: by.map(jobOf).join(', ') });
        };
        const idle = (id) => !soaked.has(id) && alive(id, wave[0].timestamp);
        for (const [id, n] of number) if (SOAKERS[i].includes(n) && idle(id)) missed(id, n);
        // the same for the numbers the log did not show, when elimination leaves no doubt about who sat out
        if (number.size >= 6) {
          const slots = SOAKERS[i].filter((n) => free.includes(n));
          const out = unnumbered.filter((id) => !number.has(id) && idle(id));
          const short = slots.length - unnumbered.filter((id) => !number.has(id) && soaked.has(id)).length;
          const open = slots.filter((n) => !takers[SOAKERS[i].indexOf(n)].length);
          if (short > 0 && out.length === short) out.forEach((id, k) => missed(id, open[k] ?? slots[k]));
        }
      }, { vars: { n: i + 1 } });
    });

    const sac = castsOf([A.SACRAMENT_WH], wh, to)[0];
    if (sac) {
      moment(sac.timestamp, 'p3.s.sacrament', (s) => {
        const p = at(sac.sourceResources);
        if (p) s.areas.push({ shape: 'cross', at: p, angle: facingOf(sac.sourceResources) ?? -Math.PI / 2, w: SIZE.CROSS_HALF_W, tone: 'unsafe' });
        for (const id of ids(hitsOf([A.SACRAMENT_WH], sac.timestamp - 200, sac.timestamp + 800))) note(s, id, 'p3.n.sacrament', true);
      });
    }

    const ih = castsOf([A.IH], wh, to)[0];
    if (ih) {
      moment(ih.timestamp, 'p3.s.ih', (s) => {
        const list = hitsOf([A.IH], ih.timestamp - 200, ih.timestamp + 500);
        const got = ids(list);
        if (!got.length) return;
        const c = (ihStart && got.includes(ihStart.targetID) && spot(ihStart.targetID, list, ih.timestamp)) || mean(got.map((id) => spot(id, list, ih.timestamp)).filter(Boolean));
        s.areas.push({ shape: 'circle', at: c, r: SIZE.IH, tone: 'fire' });
        for (const id of players) {
          if (got.includes(id)) note(s, id, 'p3.n.ih', false, { n: got.length });
          else if (alive(id, ih.timestamp)) note(s, id, 'p3.n.ihOut', true);
        }
      });
    }
    const en = castsOf([A.ENUM], wh, to)[0];
    if (en) moment(en.timestamp, 'p3.s.enum', (s) => enumeration(ctx, v, s, SIZE.ENUM));

    moments.sort((a, b) => a.ts - b.ts).forEach((m) => {
      const s = step(m.key, m.ts, m.extra);
      const last = m.key === 'p3.s.ih' || m.key === 'p3.s.enum';
      if (!last) {
        npc(s, alex, 'p3.l.alex');
        if (jump && m.ts >= jump.timestamp) { if (landed && m.key !== 'p3.s.jump' && m.key !== 'p3.s.jumpAlpha') npc(s, landed, 'p3.l.bj'); } else npc(s, bj, 'p3.l.bj');
        if (ticks.length && m.ts >= ticks[0].timestamp && m.ts <= ticks.at(-1).timestamp + 300) ray(s);
      }
      for (const h of holes) npc(s, h, undefined, 'hole');
      m.fill(s);
      v.steps.push(s);
    });
    if (v.steps.length) out.push(v);
  }

  return out;
}
