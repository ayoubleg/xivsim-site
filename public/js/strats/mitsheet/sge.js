// vena's Sage plan. Kardia changes priority between dragons and Dragon King.
// The same Holos cannot cover both AM2 and Giga2.
import { T } from '../text.js';
import { tankBy } from './party.js';
import { afterAuto, afterBleed, afterOne, afterProteans, afterTwo, between, both, dots, downtime, during,
  haurchefant, ifMissed, ifNeeded, lastAuto, self, top, topTank, vow } from './healing.js';

const one = T('Un bouclier avant la séparation.', 'Shield before splitting up.', 'Schild vor dem Aufteilen.', '散開前にバリア。');
const noOverlap = T('Coordonne les boucliers avec l’Érudit. Diagnostic simple si un bouclier est déployé.', 'Coordinate shields with Scholar. Use plain Diagnosis when Deployment is up.', 'Schilde absprechen. Einfache Diagnose bei ausgebreitetem Schild.', '学者と相談し、展開中は通常のディアグノシスを使用。');
const afterSlash = T('Après le premier coup.', 'After the first slash.', 'Nach dem ersten Hieb.', '1発目の後。');

export function sge({ put, a, partner, s }) {
  const ka6 = tankBy(s.party, ['DRK', 'GNB', 'PLD', 'WAR']);
  const ka7 = tankBy(s.party, ['WAR', 'GNB', 'DRK', 'PLD']);
  const am2 = ['AST', 'PLD', 'WAR'].filter(j => s.party.includes(j)).length >= 2;
  const nw = a.war < 0;
  put('pre1', 'kera', T('Vers −5 s. Anticipe légèrement pour le partage.', 'About −5s. Go slightly earlier for the stack.', 'Etwa −5 s, für den Stack etwas früher.', '約−5秒。頭割りに戻すため少し早めに。'));
  put('holy1', 'pan prog');
  put('blaze', 'prog');
  put('blaze', 'kera', T('Si le CD est revenu avant le partage.', 'If ready before the stack.', 'Falls vor dem Stack bereit.', '頭割り前に戻る場合。'), null, 'skill', 24);
  put('beam1', 'prog');
  put('beam2', 'holos prog');
  put('knock2', 'prog');
  put('holy3', 'prog kera');
  put('pure1', 'pan kera prog');

  if (nw) {
    put('pre2', 'diagnosis', null, 0);
    put('might', 'tauro', afterSlash, 0);
  }
  put('afterMercy', 'prog physis', afterProteans);
  put('puddles', 'holos');
  put('tower', 'prog', ifNeeded);
  put('quaga', 'kera ixo pneuma', top);
  if (!nw) {
    put('heel', '', topTank, a.p2Heel);
    put('slash2', 'haima tauro', null, a.war);
  }
  put('sanctity', 'zoe prog kera pan', one);
  put('between', 'prog ixo', between);
  put('meteors', 'physis prog', top);
  put('ultimate', 'kera prog');
  put('ultimate', nw ? 'haima' : 'diagnosis', ifMissed);

  put('chorus', 'holos zoe prog physis');
  put('numbers', 'kera', T('Dès les numéros pour la récupérer au second partage.', 'Use when numbers appear so it returns for stack two.', 'Bei den Zahlen nutzen, damit es zum zweiten Stack bereit ist.', '2回目に戻るようサイコロ出現時に使用。'));
  put('stack1', 'prog');
  put('stack2', 'kera pan');
  put('soul', 'kera');
  put('soul', 'haima soteria tauro', topTank, 0);
  put('eyes', 'zoe prog', downtime);
  put('bleed4', 'physis ixo');
  put('hate', 'kera', T('Une fois le saignement terminé.', 'Once the bleed ends.', 'Nach Ablauf der Blutung.', '出血が消えてから。'));
  put('dive', 'holos', T('Pendant le cast. Remonte le groupe avant le saut.', 'During the cast. Top the party before the dive.', 'Beim Zauber. Vor dem Sprung vollheilen.', '詠唱中。ダイブ前に全快。'));
  put('dive2', 'pneuma', afterTwo);
  put('dive3', 'kera', T('Après le troisième saut.', 'After dive three.', 'Nach dem dritten Sprung.', '3回目のダイブ後。'));
  put('rage', 'prog', ifNeeded);
  put('rewind', 'prog', downtime);
  put('lb', 'haima', ifNeeded, 4);
  put('lb', 'tauro', ifNeeded, 5);
  put('save', partner === 'WHM' ? 'dru' : partner === 'SCH' ? 'diag dru' : 'diagnosis dru',
    T('Une ou deux Druocholes selon les PV.', 'One or two Druocholes as needed.', 'Je nach LP ein bis zwei Druocholen.', 'HPに応じてドルオコレを1〜2回。'), haurchefant);
  put('heals', 'physis', afterProteans);
  put('pools', 'pan kera', T('Une fois ta flaque déposée, retourne au centre.', 'Drop your puddle, then return to mid.', 'Fläche ablegen, dann zur Mitte.', '床範囲を捨てたら中央へ。'));
  put('pure', 'ixo', T('Après la frappe de groupe.', 'After the raidwide.', 'Nach dem Gruppenschaden.', '全体攻撃後。'), null, 'skill', 54);

  put('wrath', 'kera zoe prog holos');
  put('quaga1', 'kera prog');
  if (nw) {
    put('heel1', 'diagnosis', topTank, a.first);
    put('slash51', 'haima tauro', null, a.firstSlashes);
  }
  put('death', 'kera prog');
  put('knock5', 'pan prog');
  put('meteor5', 'pneuma');
  put('quaga2', 'prog kera');
  put('heel2', 'diagnosis', topTank, a.second);
  put('slash52', 'diagnosis', ifNeeded, a.secondSlashes);

  put('pre6', 'kardia', null, ka6);
  put('pre6', 'prog');
  put('open6', 'kera', T('Ouverture avec DoT, Eukrasie, DoT puis Kerachole.', 'Open with DoT, Eukrasia, DoT, then Kerachole.', 'Zum Start DoT, Eukrasie, DoT, dann Kerachole.', '開幕はDoT、エウクラシア、DoT、ケーラコレ。'));
  put('wb1heal', 'physis ixo');
  put('aa1', 'prog kera', top, null, 'skill', 35);
  put('aa1', 'dru', ifNeeded, vow);
  put('hp1', 'haima tauro', topTank, 1 - ka6);
  put('wroth', 'zoe prog holos pan');
  put('morn', 'kera', T('Au plus tard à la troisième vague d’orbes. Passé ce point, garde-la.', 'By the third orb wave. If late, hold it.', 'Bis zur dritten Kugelwelle. Danach aufheben.', '玉の3回目まで。遅れたら温存。'));
  put('mornHeal', 'prog ixo', during);
  put('entangled', 'physis');
  put('aa2', 'prog kera', top);
  put('aa2heal', 'prog', topTank, both);
  put('hp2', 'tauro', topTank, 1 - ka6);
  put('wb2', 'prog', topTank, both);
  put('caut', 'kera', null, null, 'skill', 144.3);
  put('caut', 'pneuma prog');
  put('dot', '', dots, both);
  if (ka6 !== ka7) put('bleed1', 'kardia', null, ka7);
  put('bleed1', 'kera', T('Avant le saignement.', 'Before the bleed.', 'Vor der Blutung.', '出血前。'), null, 'skill', 174.4);
  put('bleed2', 'prog pepsis ixo', ifNeeded);
  put('transition', 'zoe prog holos kera', afterBleed, null, 'skill', 204.5);

  put('am1', 'pan kera physis', afterAuto, null, 'skill', 23.4);
  put('am1heal', 'prog ixo', partner === 'SCH' ? noOverlap : T('2 à 3 boucliers.', 'Shield 2–3 times.', '2–3 Schilde.', 'バリア2〜3回。'));
  put('giga1', 'prog kera');
  put('giga1heal', 'pneuma', afterOne);
  put('giga1heal', 'ixo', afterTwo, null, 'skill', 63);
  put('giga1heal', '', self, null, 'skill', 67);
  put('auto2', 'kera physis', afterAuto);
  if (am2) put('am2', 'holos', T('Au moins deux parmi AST, PLD et WAR. Garde Gigabrasier 2 sans Holos.', 'At least two of AST, PLD and WAR. Skip Holos on Gigaflare 2.', 'Mindestens zwei von AST, PLD und WAR. Kein Holos bei Gigaflare 2.', '占・ナ・戦が2人以上。ギガフレア2では使わない。'));
  put('am2heal', 'prog ixo', partner === 'SCH' ? noOverlap : T('3 à 4 boucliers.', 'Shield 3–4 times.', '3–4 Schilde.', 'バリア3〜4回。'));
  put('giga2', 'kera prog');
  if (!am2) put('giga2heal', 'holos', afterOne);
  put('giga2heal', 'prog ixo', self, null, 'skill', 143);
  put('am3', 'kera prog pan physis');
  put('am3heal', 'prog ixo pneuma', partner === 'SCH' ? noOverlap : during);
  if (!nw) put('tri15', 'dru', lastAuto, a.war);
}
