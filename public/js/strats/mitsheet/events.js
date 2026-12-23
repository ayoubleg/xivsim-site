// Landmarks (seconds from the start of each XIVSim phase). Times are cues,
// not a claim that every oGCD in the window is pressed on the same frame.
// The transition damage belongs to the end of P6, before the P7 reset.
import { T } from '../text.js';

const pull = T('Ouverture', 'Opener', 'Auftakt', '開幕');
const before = T('Avant le pull', 'Pre-pull', 'Vor Kampfbeginn', '戦闘開始前');
const turn = T('Transition', 'Transition', 'Übergang', '移行');
const autos = T('Attaques automatiques', 'Auto-attacks', 'Auto-Angriffe', 'オートアタック');
const towers = T('Deuxièmes tours', 'Second towers', 'Zweite Türme', '2回目の塔');
const end = T('Après les liens', 'After tethers', 'Nach den Verbindungen', '線処理後');
const eyes = T('Entrée des yeux', 'Eyes appear', 'Augen erscheinen', '眼の出現');
const orbs = T('Orbes', 'Orbs', 'Kugeln', '玉取り');
const bright = T('Clèves', 'Cleaves', 'Spaltangriffe', '扇範囲');
const hc = T('Haurchefant', 'Haurchefant', 'Haurchefant', 'オルシュファン');
const party = T('Regroupement', 'Regroup', 'Sammeln', '集合');
const returnBoss = T('Retour de Thordan', 'Thordan returns', 'Thordans Rückkehr', 'トールダン再出現');
const dragons = T('Les deux dragons', 'Both dragons', 'Beide Drachen', '二竜');
const dots = T('Après les souffles', 'After the breaths', 'Nach dem Atem', 'ブレス後');
const entries = {};
function phase(p, rows) {
  for (const [key, at, title, n = ''] of rows) entries[key] = { key, phase: p, at, title, n };
}

phase('p1', [
  ['pre1', -5, before], ['pull1', 0, pull], ['holy1', 3, 25300], ['bash', 18.28, 25297],
  ['blaze', 21, 25309], ['beam1', 36, 25302, 1], ['beam2', 42, 25302, 2],
  ['knock1', 53, 25308, 1], ['exec', 63.8, 25301], ['knock2', 80, 25308, 2],
  ['holy3', 94, 25300, 3], ['pure1', 139, 25369],
]);
phase('p2', [
  ['pre2', -4, before], ['pull2', 1, pull], ['mercy', 13, 25544], ['might', 15.7, 25541],
  ['strength', 43, 25555], ['afterMercy', 50, 25544, 2], ['puddles', 53, 25563],
  ['bash2', 56, 25297], ['tower', 60, 25566], ['back2', 66.3, returnBoss],
  ['quaga', 67, 25542], ['heel', 79.3, 25543], ['swap2', 80.55, 25543],
  ['slash2', 82, 25541], ['sanctity', 98, 25569], ['sever', 107, 25571],
  ['between', 113, 25571, '2–3'], ['meteors', 120, 28590], ['tower2', 148.8, towers],
  ['ultimate', 161, 25533], ['broad', 176, 25536],
]);
phase('p3', [
  ['chorus', 0, 26376], ['numbers', 17, 26381], ['stack1', 27, 26388, 1],
  ['stack1heal', 31, 26388, 1], ['stack2', 49, 26388, 2], ['stack2heal', 53, 26388, 2],
  ['tower4', 76, 26394], ['soul', 81.9, 26396], ['afterSoul', 85, end], ['auto3', 92, autos],
]);
phase('p4', [
  ['eyes', 0, eyes], ['bleed4', 8, 26810], ['hate', 18, 26814], ['orbs', 24, orbs],
  ['nova', 25, 26817], ['dive', 42, 26819], ['dive2', 51, 26819, 2], ['dive3', 56, 26819, 3],
  ['rage', 65, 26813],
]);
phase('intermission', [
  ['rewind', 16, turn], ['lb', 25.8, 25314], ['save', 29, hc], ['heals', 34, bright, 'H'],
  ['melees', 37, bright, 'M'], ['afterM', 40, bright, 'M'], ['pools', 42, 25370],
  ['afterR', 44, bright, 'R'], ['last', 49, hc], ['pure', 51, 25316],
]);
phase('p5', [
  ['pull5', 0, pull], ['dragonEye', 6, 27527], ['wrath', 26, 27529], ['wrathMove', 42, 27529],
  ['proteans', 47, 25546], ['thunder', 52, 27533], ['back51', 59.9, returnBoss],
  ['quaga1', 58, 25542, 1], ['heel1', 70.43, 25543, 1], ['swap51', 71.6, 25543, 1],
  ['slash51', 73, 25541, 1], ['death', 88, 27538], ['mid', 111, party],
  ['knock5', 118, 25308], ['afterKB', 121, party], ['meteor5', 124, 27543],
  ['back52', 140, returnBoss], ['quaga2', 142, 25542, 2], ['heel2', 153, 25543, 2],
  ['swap52', 154.48, 25543, 2], ['slash52', 156, 25541, 2],
]);
phase('p6', [
  ['pre6', -3, turn], ['pull6', 0, dragons], ['open6', 5, pull], ['wb1', 15, 27956, 1],
  ['wb1heal', 19, dots], ['aa1', 34, 27971, 1], ['hp1', 48, 27945, 1],
  ['vow1', 59, 27953, 1], ['wroth', 64, 27973], ['morn', 73, 27974],
  ['mornHeal', 76, 27974], ['entangled', 89, 27973], ['vow2', 93, 27953, 2],
  ['aa2', 103, 27971, 2], ['aa2heal', 106, 27971, 2], ['hp2', 116, 27945, 2],
  ['wb2', 135, 27956, 2], ['caut', 148.95, 27966], ['dot', 152, dots], ['land', 157, 27968],
  ['bleed1', 172, 26810], ['bleed2', 191, 29156], ['transition', 204, 29752],
]);
phase('p7', [
  ['pull7', 2.5, pull], ['tri1', 18, 28062, '1–2'], ['edge1', 25.3, 28051, 1],
  ['am1', 29, 28051, 1], ['am1heal', 32, 28051, 1], ['tri3', 44, 28062, '3–4'],
  ['edge2', 49.75, 28057, 1], ['giga1', 56, 28057, 1], ['giga1heal', 59, 28057, 1],
  ['tri5', 76, 28062, '5–6'], ['edge3', 83, 28059, 2], ['tri7', 98, 28062, '7–8'],
  ['auto2', 102.3, 28062, 8], ['edge4', 104.2, 28051, 2], ['am2', 108, 28051, 2],
  ['am2heal', 111, 28051, 2], ['tri9', 124, 28062, '9–10'], ['edge5', 129.7, 28057, 2],
  ['giga2', 136, 28057, 2], ['giga2heal', 139, 28057, 2], ['tri11', 157, 28062, '11–12'],
  ['edge6', 162.95, 28059, 3], ['tri13', 178, 28062, '13–14'], ['edge7', 184.15, 28051, 3],
  ['am3', 188, 28051, 3], ['holm', 189.77, 28051, 3], ['am3heal', 191, 28051, 3],
  ['am3late', 193, 28051, 3], ['tri15', 202, 28062, '15–16'],
]);
export const EVENTS = entries;

// Stable identifiers, localized via the same game_names as the rest of Strats.
export const SKILLS = {
  ramp: 7531, rep: 7535, voke: 7533, shirk: 7537, holm: 43, hallowed: 30, living: 3638, bolide: 16152,
  warLB: 4240, drkLB: 4241, pldLB: 199, gnbLB: 17105, casterLB: 204,
  thrill: 40, veng: 44, bw: 25751, equi: 3552, nascent: 16464, shake: 7388,
  sent: 17, bul: 22, shell: 25746, intervention: 7382, veil: 3540, wings: 7385, clemency: 3541,
  dm: 3634, wall: 3636, tbn: 7393, obl: 25754, missionary: 16471,
  camo: 16140, nebula: 16148, hoc: 25758, hol: 16160,
  troub: 7405, tact: 16889, samba: 16012, dismantle: 2887, minne: 7408, barrier: 25857,
  improv: 16014, addle: 7560, feint: 7549,
  benison: 7432, water: 25861, bene: 140, rapture: 16534, bell: 25862, temper: 16536,
  asylum: 3569, assize: 3571, cure3: 131, med: 124, med2: 133, swift: 7561,
  adlo: 185, spread: 3585, succor: 186, soil: 188, expedient: 25868, seraph: 16545, illum: 16538,
  excog: 7434, protract: 25867, indom: 3583, blessing: 16543, dissipate: 3587,
  asp: 3601, helios: 3600, benefic: 3595, lightspeed: 3606, bubble: 3613, ed: 3614, star: 7439,
  detonate: 8324, lord: 7444, co: 16553, ci: 16556, horo: 16557, pop: 16558, neutral: 16559,
  exalt: 25873, macro: 25874, micro: 25875,
  kardia: 24285, diag: 24284, diagnosis: 24291, prog: 24292, soteria: 24294, dru: 24296, kera: 24298,
  ixo: 24299, zoe: 24300, pepsis: 24301, physis: 24302, tauro: 24303, haima: 24305, holos: 24310,
  pan: 24311, pneuma: 24318, dosis: 24283, euk: 24290,
};
