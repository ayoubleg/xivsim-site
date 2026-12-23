// Pijou's LPDU DPS tracks. The first and second Feint are independent
// of the first and second Addle. R1 and R2 keep their usual priority when
// the second melee slot is filled by an extra ranged player.
import { T } from '../text.js';
import { RANGED, MELEE, MAGIC } from './party.js';

const optional = T('Si disponible.', 'If ready.', 'Wenn bereit.', '使える場合。');
const after = T('Après les clèves.', 'After the cleaves.', 'Nach den Spaltangriffen.', '扇範囲の後。');
const wroth = T('Pendant les flammes.', 'During the flames.', 'Während der Flammen.', '炎の処理中。');
const early = T('Avant le partage.', 'Before the stack.', 'Vor dem Gruppentreffer.', '頭割りの前。');
const warn = T('Coordonne ce troisième CD avec le groupe.', 'Agree on this third cooldown with your party.', 'Dritten CD mit der Gruppe absprechen.', '3人目の軽減はPT内で相談。');
const hrae = T('Hraesvelgr', 'Hraesvelgr', 'Hraesvelgr', 'フレースヴェルグ');
const duringWrath = T('En avançant vers le guerrier.', 'While moving towards the warrior.', 'Auf dem Weg zum Krieger.', '戦士に向かう時。');
const withLB = T('Avec la LB tank pour couvrir les soigneurs et les mêlées.', 'With tank LB to cover healers and melee.', 'Mit Tank-LB für Heiler und Nahkämpfer.', 'タンクLBと合わせてヒーラーと近接を守る。');
const order = (party, pool, priority) => priority.filter(i => pool.includes(party[i]));
export const casters = p => order(p, MAGIC, [7, 5, 6, 4]);
export const ranged = p => order(p, RANGED, [6, 5, 7, 4]);
export const melee = p => order(p, MELEE, [4, 5, 6, 7]);

export function dps({ put, s, a, job, i }) {
  const p = s.party, sage = p.includes('SGE'), sch = p.includes('SCH');
  const dual = (skill, track) => {
    if (track === 'am2') put('am2', skill);
    else for (const e of track === 'am1' ? ['am1', 'giga2'] : ['giga1', 'am3']) put(e, skill);
  };
  if (RANGED.includes(job)) {
    const skill = { BRD: 'troub', MCH: 'tact', DNC: 'samba' }[job];
    const phys = ranged(p);
    switch (phys.indexOf(i)) {
      case 0:
        if (phys.length === 1) put('afterMercy', skill, after);
        else put('quaga', skill, T('Le second distant couvre la Force.', 'Second ranged covers Strength.', 'Zweiter Fernkämpfer übernimmt Stärke.', 'トールダンの序盤はもう1人に任せる。'));
        put('chorus', skill);
        put('hate', skill, T('En fin de cast.', 'At the end of the cast.', 'Am Ende des Zaubers.', '詠唱終了直前。'));
        put('afterM', skill, after, null, 'skill', 39);
        put('wrathMove', skill, duringWrath, null, 'skill', 47);
        put('quaga2', skill, T('Après les météores.', 'After the meteors.', 'Nach den Meteoren.', '隕石後。'));
        put('morn', skill, wroth);
        put('transition', skill);
        put('auto2', skill, T('Après la seconde Trinité des mêlées pour Akh Morn 2.', 'After the second melee Trinity for Akh Morn 2.', 'Nach dem zweiten Nahkampf-Trinity für Akh Morn 2.', '近接トリニティ2回目の直後。アク・モーン2用。'));
        put('am3late', skill, T('Après la première frappe, dès disponibilité.', 'After the first hit, as soon as ready.', 'Nach dem ersten Treffer, sobald bereit.', '1発目以降、リキャスト次第。'));
        break;
      case 1:
        put('afterMercy', skill, after);
        put('ultimate', skill);
        if (s.stack === 'stack2') put('stack2', skill, optional);
        else put('bleed4', skill, optional, null, 'skill', 5);
        put('lb', skill, withLB);
        put('wrath', skill, optional, null, 'skill', 34);
        put('wb1', skill);
        put('wb2', skill);
        dual(skill, s.ranged);
        break;
      default:
        put('pre2', skill, warn, null, 'agree');
    }
    if (job === 'MCH') {
      put('quaga', 'dismantle');
      put('stack1', 'dismantle', early);
      put('afterR', 'dismantle', after);
      put('quaga2', 'dismantle');
      put('hp2', 'dismantle', null, hrae);
      dual('dismantle', s.dismantle);
    }
    if (job === 'BRD') {
      put('slash2', 'minne', T('Après l’Estoc.', 'After Heel.', 'Nach dem Fersentritt.', 'ヘヴンリーヒール後。'));
      put('eyes', 'minne', T('À la mort de Nidhogg, pour le saignement.', 'As Nidhogg falls, for the bleed.', 'Nach Nidhoggs Tod für die Blutung.', 'ニーズヘッグ撃破後、出血に合わせる。'));
      put('wrath', 'minne');
      put('morn', 'minne');
      put('transition', 'minne');
      put('am2', 'minne');
    }
    if (job === 'DNC') {
      put('chorus', 'improv');
      put('eyes', 'improv');
      put('knock5', 'improv', optional);
      put('morn', 'improv', T('Insère-la entre deux GCD.', 'Weave between GCDs.', 'Zwischen zwei GCDs einweben.', 'GCD間に挟む。'), null, 'skill', 70);
      put('bleed2', 'improv', T('Commence juste avant le second saignement.', 'Start just before the second bleed.', 'Kurz vor der zweiten Blutung beginnen.', '2回目の出血直前から。'));
      put('giga2', 'improv');
    }
    return;
  }

  const isMelee = MELEE.includes(job);
  const peers = isMelee ? melee(p) : casters(p);
  const skill = isMelee ? 'feint' : 'addle';
  switch (peers.indexOf(i)) {
    case 0:
      put('quaga', skill);
      put('ultimate', skill);
      if (s.stack === 'stack2') put('stack2', skill, optional);
      else put('auto3', skill, T('Sur les autos qui suivent les liens.', 'On autos after the tethers.', 'Auf die Autos nach den Verbindungen.', '線処理後のAAに合わせる。'));
      put('afterR', skill, after);
      put('quaga1', skill);
      put('heel2', skill);
      put('morn', skill, wroth);
      dual(skill, peers.length === 1 && sage && !sch ? 'giga1' : 'am1');
      break;
    case 1:
      if (a.war !== -1) put('heel', skill);
      put('stack1', skill, early);
      put('heals', skill, after);
      put('quaga2', skill);
      put('hp2', skill, null, hrae);
      dual(skill, 'giga1');
      break;
    default:
      put('pre2', skill, warn, null, 'agree');
  }
  if (job === 'RDM') {
    // The source calls Thordan I "P1". Strength belongs to XIVSim P2.
    put('afterMercy', 'barrier');
    put('chorus', 'barrier');
    put('orbs', 'barrier');
    put('quaga1', 'barrier');
    put('morn', 'barrier');
    if (sch) {
      put('transition', 'barrier');
      put('am2', 'barrier');
    } else dual('barrier', 'giga1');
  }
}
