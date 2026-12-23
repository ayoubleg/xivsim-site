// Siphem. Lily and single-target uses are windows, not a hard GCD rotation.
import { T } from '../text.js';
import { both, during, dots, haurchefant, lastAuto, top, topTank, vow, available, self } from './healing.js';

export function whm({ put, a, partner, s }) {
  const personal = 'benison water';
  const nw = a.war < 0;
  if (nw) put('mercy', personal, topTank, a.opener);
  put('afterMercy', 'temper');
  put('puddles', 'bell', T('Une seconde après les flaques rouges.', 'One second after the red puddles appear.', 'Eine Sekunde nach den roten Flächen.', '赤い床範囲が出て1秒後。'));
  put('bash2', 'benison', T('Protège le tank qui prend le lien.', 'Protect the tether tank.', 'Tank mit Verbindung schützen.', '線を取るタンクを守る。'), a.p2Heel);
  put('quaga', 'asylum rapture', top);
  put('heel', '', topTank, a.p2Heel);
  if (!nw) put('slash2', personal, null, a.war);
  else put('slash2', 'bene', T('Si les PV chutent sous invu.', 'If HP drops during invuln.', 'Bei LP-Verlust während Unverwundbarkeit.', '無敵中にHPが下がった場合。'), a.p2Heel);
  put('sanctity', 'rapture', T('Dépense les lys pendant les déplacements.', 'Spend lilies while moving.', 'Lilien in Bewegung nutzen.', '移動中にリリーを使う。'));
  put('broad', 'asylum');

  put('stack1', 'temper rapture', top);
  put('stack1heal', 'bell', available);
  put('stack2', 'rapture', top);
  put('stack2heal', 'rapture', T('Profite des déplacements entre les roues.', 'Use while moving between wheels.', 'In der Bewegung zwischen den Kreisen.', '内外の移動中に使う。'));
  if (nw) put('soul', personal, null, 0);
  put('eyes', 'asylum', T('Au premier GCD.', 'First GCD.', 'Erster GCD.', '開幕のGCD。'));
  put('dive', 'rapture', top);
  put('rage', 'rapture', T('Garde un lys pour la fin si le cast apparaît.', 'Keep one lily for the last cast if seen.', 'Eine Lilie für den letzten Zauber aufheben, falls er kommt.', '最後の詠唱が来るならリリーを1つ温存。'));
  put('lb', 'asylum temper bell');
  put('last', 'bene', T('Dès le quatrième cône, avant que la lance ne le tue.', 'After the fourth cleave, before the spear kills him.', 'Nach dem vierten Kegel vor dem tödlichen Speer.', '4回目の扇範囲後、槍で倒れる前に。'), haurchefant);

  put('wrath', 'rapture', T('Dépense au moins un lys pour éviter le surplus.', 'Spend a lily to avoid overcapping.', 'Eine Lilie nutzen, damit keine verfällt.', 'リリーが溢れる前に1つ消費。'));
  put('quaga1', 'asylum rapture', top);
  if (nw) put('heel1', personal, topTank, a.first);
  put('death', 'temper rapture');
  put('quaga2', 'rapture', top);
  put('heel2', personal, topTank, a.second);
  put('slash52', '', topTank, a.secondSlashes);

  put('wb1', 'asylum rapture', top);
  put('aa1', 'benison', null, vow);
  put('hp1', personal, topTank, both);
  put('wroth', 'temper bell');
  put('mornHeal', 'med2 rapture', during);
  put('aa2', 'rapture', top);
  put('hp2', 'benison', topTank, both);
  put('wb2', 'asylum med2', top);
  put('wb2', personal, topTank, s.party.includes('GNB') ? s.party.indexOf('GNB') : both);
  put('dot', 'rapture', dots);
  put('transition', 'med2 rapture', top);

  put(partner === 'SGE' ? 'giga1' : 'am1', 'asylum');
  put('am1', 'temper');
  put('am2', 'bell');
  put('am3', 'temper asylum');
  for (const n of [1, 2, 3]) put('am' + n + 'heal', 'med2 med rapture', during);
  for (const n of [1, 2]) {
    put('giga' + n, 'cure3', T('Lance à 80 % de la barre.', 'Start casting at 80% of the bar.', 'Bei 80 % des Zauberbalkens beginnen.', '詠唱バー80％で詠唱開始。'));
    put('giga' + n + 'heal', 'assize rapture', self);
  }
  if (!nw) put('tri15', '', lastAuto, a.war);
}
