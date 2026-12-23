// vena's AST plan. Star and Macro exchange windows depending on the kill.
import { T } from '../text.js';
import { afterBleed, afterOne, afterProteans, afterTwo, available, beforeBleedEnds, between,
  both, dots, downtime, haurchefant, lastAuto, self, top, topTank, unused, vow } from './healing.js';

const oneTwo = T('Une ou deux fois selon ses PV.', 'Once or twice as needed.', 'Je nach LP ein- bis zweimal.', '残りHPに応じて1〜2回。');
const astroTank = T('Soigne entre les coups selon les PV.', 'Heal between hits as needed.', 'Je nach LP zwischen Treffern heilen.', 'HPを見て着弾の合間に回復。');
const starBetween = T('Pose l’étoile entre les deux autos des distants.', 'Place the star between the ranged autos.', 'Stern zwischen den beiden Fernkampf-Autos legen.', '遠隔2人のAAの間に設置。');

export function ast({ put, a, s }) {
  const nw = a.war < 0;
  put('pre1', 'neutral horo asp');
  put('blaze', 'bubble');
  put('beam2', 'co helios', T('Entre les deux séries de rayons.', 'Between the beam sets.', 'Zwischen den Strahlen.', 'ビームの合間。'));
  put('knock2', 'macro');
  put('pure1', 'neutral asp', top);
  put('pre2', 'star');
  if (nw) {
    put('pre2', 'ci', null, 0);
    put('might', 'ed', afterOne, 0);
  }
  put('afterMercy', 'neutral horo asp co', afterProteans);
  put('tower', 'asp', T('Dans ta tour.', 'At your tower.', 'In deinem Turm.', '自分の塔で。'));
  put('quaga', 'pop bubble');
  put('heel', 'ci', topTank, a.p2Heel);
  put('slash2', 'exalt ed', astroTank, a.opener);
  put('sanctity', 'macro', T('Dernier GCD avant la disparition du boss.', 'Last GCD before the boss leaves.', 'Letzter GCD vor dem Verschwinden.', 'ボスが消える直前のGCD。'));
  put('between', 'helios micro', between);
  put('meteors', 'horo asp co', top);
  put('tower2', 'star', T('1 à 2 s après ta deuxième tour.', '1–2s after your second tower.', '1–2 s nach dem zweiten Turm.', '2回目の塔を踏んだ1〜2秒後。'));
  put('ultimate', 'bubble');

  put('chorus', 'neutral asp');
  put('stack1', 'asp', T('Prépare le soin à l’animation du saut.', 'Precast on the dive animation.', 'Beim Sprung vorzaubern.', 'ジャンプの動作で先行詠唱。'));
  put('stack2', 'bubble');
  if (nw) put('soul', 'exalt', null, 0);
  put('afterSoul', 'ed ci', topTank, 0);
  put('eyes', 'neutral asp horo', available);
  put('bleed4', 'bubble');
  put('orbs', 'star', T('Si l’étoile est indisponible, inverse avec Macrocosme des plongeons.', 'If Star is down, trade places with Macrocosmos from dives.', 'Falls Stern fehlt, mit Makrokosmos der Sprünge tauschen.', '星が戻らない場合はダイブのマクロコスモスと交換。'));
  put('dive', 'co macro', T('Remonte avant le premier saut. Lance Macrocosme pendant le cast.', 'Top before the first dive. Use Macrocosmos during the cast.', 'Vor Sprung eins vollheilen. Makrokosmos während des Zaubers.', '1回目の前に全快。詠唱中にマクロコスモス。'));
  put('dive3', 'micro', T('Déclenche après le troisième saut si nécessaire.', 'Trigger after dive three if needed.', 'Bei Bedarf nach Sprung drei auslösen.', '必要なら3回目の後に起動。'));

  put('rewind', 'horo asp', downtime);
  put('last', 'neutral', available, null, 'skill', 50.3);
  put('save', 'benefic ed', oneTwo, haurchefant);
  put('melees', 'pop co', top);
  put('pure', 'bubble asp', top);
  put('wrath', 'horo asp', downtime);
  put('proteans', 'star', available);
  put('quaga1', 'pop bubble');
  if (nw) {
    put('heel1', 'ci', topTank, a.first);
    put('slash51', 'ed exalt', astroTank, a.firstSlashes);
  }
  put('death', 'neutral asp');
  put('mid', 'star asp');
  put('afterKB', 'macro lord detonate', T('Reviens au centre après la poussée.', 'Return to mid after knockback.', 'Nach Rückstoß zurück zur Mitte.', 'ノックバック後、中央へ。'));
  put('heel2', 'ci', topTank, a.second);
  put('slash52', 'ed exalt', astroTank, a.secondSlashes);

  put('pre6', 'horo', downtime);
  put('pull6', 'star', T('Au changement d’arène.', 'On arena change.', 'Beim Arenawechsel.', 'フィールド変化時。'));
  put('wb1heal', 'detonate co', top);
  put('aa1', 'bubble');
  put('aa1', 'ci', null, vow);
  put('hp1', 'ci exalt', astroTank, both);
  put('wroth', 'neutral lightspeed horo star');
  put('mornHeal', 'asp', oneTwo);
  put('aa2', 'bubble');
  put('aa2heal', 'asp co');
  put('hp2', 'ci exalt', astroTank, both);
  put('wb2', 'star', topTank, both);
  put('caut', 'helios macro');
  put('dot', '', dots, both);
  put('bleed2', 'star', beforeBleedEnds, null, 'skill', 200.5);
  put('transition', 'bubble', afterBleed);

  put('am1', 'neutral asp');
  put('am1heal', 'asp horo co', T('2 à 3 soins. Garde Horoscope pour Gigabrasier.', '2–3 heals. Save Horoscope for Gigaflare.', '2–3 Heilungen. Horoskop für Gigaflare halten.', '2〜3回回復。ホロスコープはギガフレアまで温存。'));
  put('tri3', 'star', starBetween, null, 'skill', 44.5);
  put('giga1', 'helios');
  put('giga1heal', 'pop bubble helios', afterOne);
  put('giga1heal', '', self);
  if (s.ast === 'early') {
    put('am2', 'macro horo asp', T('Si Macrocosme est revenu depuis la P6.', 'Only if Macrocosmos is back after P6.', 'Nur wenn Makrokosmos nach P6 bereit ist.', 'P6後にマクロコスモスが戻る場合のみ。'));
    put('am2heal', 'helios co pop micro', T('3 à 4 Hélios pendant les coups.', '3–4 Helios during the hits.', '3–4 Helios während der Treffer.', '連続着弾中にヘリオス3〜4回。'));
    put('tri9', 'star', starBetween);
  } else {
    put('auto2', 'star', available, null, 'skill', 104.5);
    put('am2', 'horo asp');
    put('am2heal', 'helios co pop detonate', T('3 à 4 Hélios pendant les coups.', '3–4 Helios during the hits.', '3–4 Helios während der Treffer.', '連続着弾中にヘリオス3〜4回。'));
    put('edge5', 'macro', T('Pendant le cast.', 'During the cast.', 'Während des Zaubers.', '詠唱中。'));
  }
  put('giga2', 'helios', T('Prépare puis répète à la première frappe.', 'Precast then repeat on the first hit.', 'Vorzaubern, dann beim ersten Treffer wiederholen.', '先行詠唱し、1発目で再使用。'));
  put('giga2heal', s.ast === 'early' ? 'detonate' : 'micro', afterTwo, null, 'skill', 143);
  put('giga2heal', '', self, null, 'skill', 147);
  put('am3', 'neutral asp');
  put('am3heal', 'asp co', T('1 à 3 soins pendant les coups.', '1–3 heals during the hits.', '1–3 Heilungen während der Treffer.', '連続着弾中に1〜3回回復。'));
  if (!nw) put('tri15', 'ed', lastAuto, a.war);
}
