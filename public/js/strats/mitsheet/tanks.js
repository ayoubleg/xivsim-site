// Landa, DSR Tank Mit LPDU 7.0. NW means no WAR in the party.
// Each emit is a personal assignment. Never turn a list of four columns
// into an instruction for all four jobs at once.
import { T } from '../text.js';
import { reprisalA } from './party.js';

const boss = T('Roi Thordan', 'King Thordan', 'König Thordan', '騎神トールダン');
const nid = T('Nidhogg', 'Nidhogg', 'Nidhogg', 'ニーズヘッグ');
const hrae = T('Hraesvelgr', 'Hraesvelgr', 'Hraesvelgr', 'フレースヴェルグ');
const take = T('Prends l’aggro.', 'Take aggro.', 'Übernimm die Aggro.', '敵視を取る。');
const keep = T('Garde l’aggro pour les trois coups.', 'Keep aggro for all three slashes.', 'Halte die Aggro für alle drei Hiebe.', 'ヘイトを維持して3発受ける。');
const hand = T('Cède l’aggro et écarte-toi des coups.', 'Pass aggro and step out of the cleaves.', 'Gib die Aggro ab und geh aus den Hieben.', 'ヘイトを渡し、扇範囲から離れる。');
const slash = T('Provoque après l’impact. Prends les trois coups.', 'Provoke after the hit. Take all three cleaves.', 'Spotte nach dem Treffer. Übernimm die drei Hiebe.', '着弾後に挑発し、3発受ける。');
const after = T('Après le premier impact.', 'After hit one.', 'Nach dem ersten Treffer.', '1発目の後。');
const late = T('Dès le retour du CD.', 'As soon as it is ready.', 'Sobald wieder bereit.', 'リキャスト次第。');
const kit = {
  WAR: { inv: 'holm', short: 'bw', give: 'nascent', party: 'shake', lb: 'warLB', bash: 'ramp bw thrill' },
  PLD: { inv: 'hallowed', short: 'shell', give: 'intervention', party: 'veil', lb: 'pldLB', bash: 'sent shell', small: 'ramp bul shell' },
  DRK: { inv: 'living', short: 'tbn', give: 'tbn obl', party: 'missionary', lb: 'drkLB', bash: 'wall tbn obl dm', small: 'ramp tbn obl' },
  GNB: { inv: 'bolide', short: 'hoc', give: 'hoc', party: 'hol', lb: 'gnbLB', bash: 'nebula hoc', small: 'ramp camo hoc' },
};

export function tanks({ i, job, s, a, put }) {
  const k = kit[job], other = 1 - i, nw = a.war < 0;
  const by = (war, pld, drk, gnb) => ({ WAR: war, PLD: pld, DRK: drk, GNB: gnb })[job];
  const inv = (at, note) => put(at, k.inv, note, null, 'invuln');
  const aggro = (at, target, provoke = false) => put(at, provoke ? 'voke' : '', take, target, 'aggro');
  const swap = (at, incoming) => put(at, incoming === i ? 'voke' : '', incoming === i ? slash : hand, incoming === i ? boss : other, 'swap');
  const group = (at, note) => put(at, k.party, note);
  const rep = i === reprisalA(s)
    ? ['quaga', 'ultimate', 'stack2', 'rage', 'pure', 'quaga1', 'quaga2', 'aa1', 'aa2', 'am1', 'am2', 'am3']
    : ['mercy', 'heel', 'stack1', 'soul', 'melees', 'heel1', 'heel2', 'morn', 'caut', 'giga1', 'giga2'];
  for (const key of rep) {
    // At level 90 use the first Reprisal early enough to have it for the tether.
    put(key, 'rep', key === 'stack1' ? T('Vers 0:23 pour la récupérer avant les liens.', 'Around 0:23 to have it for the tethers.', 'Gegen 0:23, damit sie für die Verbindungen bereit ist.', '線に戻るよう0:23頃に使用。') : null,
      key === 'morn' ? nid : null, 'rep', ({ stack1: 23, soul: 83.3, rage: 60.5 })[key]);
  }

  aggro('pull1', i ? 'Adelphel' : 'Grinnaux');
  inv(i ? 'exec' : 'bash');
  if (i === a.opener) {
    aggro('pull2', boss, i === 1);
    if (nw) put('mercy', k.small);
    else inv('mercy', keep);
  } else if (nw) put('might', k.give, null, other);
  group('puddles');
  put('bash2', k.bash, null, null, 'skill', job === 'GNB' ? 54 : undefined);
  if (i === a.p2Heel) {
    aggro('back2', boss, i !== a.opener);
    if (nw) inv('heel', keep);
    else put('heel', k.small);
  }
  if (!nw) {
    swap('swap2', a.war);
    if (i === a.war) put('slash2', 'veng bw');
  }
  if (job === 'PLD' || (nw && i === 0)) group('ultimate');

  if (job === 'PLD') put('chorus', 'wings');
  else if (job === 'WAR' || (nw && i === 1)) group('chorus');
  if (job !== 'WAR' && !(nw && i === 1 && job !== 'PLD')) group('stack2', T('Optionnel si disponible.', 'Optional if ready.', 'Optional, wenn bereit.', '使用可能なら。'));
  const tether = i === 0 ? nid : T('Dragon de la tour', 'Tower dragon', 'Turm-Drache', '塔の竜');
  if (!nw) {
    put('soul', k.inv, T('Prends le lien puis rejoins le centre sous invu.', 'Take the tether, then stack mid under invuln.', 'Nimm die Verbindung und sammle dich unverwundbar in der Mitte.', '線を取り、無敵で中央に集合。'), tether, 'invuln');
    if (job === 'WAR') put('afterSoul', 'ramp bw equi');
  } else if (!i) {
    if (job === 'GNB') put('tower4', 'camo', null, null, 'skill', 67);
    put('soul', by('', 'sent bul shell', 'ramp wall tbn obl', 'ramp nebula hoc'),
      T('Lien du boss. Reste à distance de l’autre tank.', 'Boss tether. Stay clear of the other tank.', 'Boss-Verbindung. Abstand zum anderen Tank halten.', '本体の線を取り、相方から離れる。'), tether);
  } else {
    put('tower4', k.give, null, other);
    put('soul', k.inv, T('Prends le lien de l’add à l’écart.', 'Take the add tether away from the party.', 'Nimm die Add-Verbindung abseits.', '雑魚の線を離れて受ける。'), tether, 'invuln');
  }

  aggro('eyes', i ? T('Œil est', 'East eye', 'Auge Ost', '東の眼') : T('Œil ouest', 'West eye', 'Auge West', '西の眼'));
  group('hate', T('Attends la fin du saignement pour couvrir les orbes.', 'Wait for the bleed to end so the shield covers orbs.', 'Erst nach der Blutung für die Kugeln einsetzen.', '出血が消えてから玉取りに合わせる。'));
  if (job === 'PLD') put('hate', 'ramp', null, null, 'skill', 16);
  put('nova', by('veng bw', 'shell', 'dm tbn', 'camo hoc'), T('Réutilise le CD court sur les autos.', 'Reuse short mitigation on autos.', 'Kurze CDs für Autos wiederholen.', '短バフはAAに再使用。'));
  if (i === a.lb) put('lb', k.lb, T('LB3 dès l’arrivée de Haurchefant.', 'LB3 when Haurchefant appears.', 'LB3 beim Erscheinen von Haurchefant.', 'オルシュファン出現時にタンクLB3。'), null, 'lb');
  put('melees', job === 'PLD' ? 'ramp intervention' : k.give, T('Un mêlée chacun, à confirmer avant le pull.', 'Cover one melee each. Agree before the pull.', 'Je ein Nahkämpfer, vorher absprechen.', '近接1人ずつ。事前に相談。'), 4 + i);
  group('pools');

  if (!i) aggro('pull5', boss);
  put('dragonEye', k.short);
  group('thunder', T('Utilise-le dès que possible pour les deux Quagas.', 'Use early so it covers both Quagas.', 'Früh für beide Quagas einsetzen.', '両方のクエイガに間に合うよう早めに。'));
  if (i === a.first) aggro('back51', boss, i === 1);
  if (nw) {
    put('back51', job === 'PLD' ? 'ramp bul' : job === 'GNB' ? 'ramp camo' : 'ramp', T('Dès le retour pour récupérer les CD de 90 s.', 'Use 90s cooldowns on the return.', '90s-CDs direkt bei der Rückkehr.', 'ボス復帰直後に90秒バフ。'));
    put(i === a.first ? 'heel1' : 'slash51', by('', 'shell', 'wall tbn obl', 'nebula hoc'));
    swap('swap51', a.firstSlashes);
    if (job === 'PLD') put('slash51', 'intervention', null, other);
  } else if (i === a.war) inv('heel1', keep);

  if (i === a.second) aggro('back52', boss, i !== a.firstSlashes);
  group('quaga2', late);
  put(i === a.second ? 'heel2' : 'slash52', by('ramp bw', 'sent shell', 'ramp obl tbn', 'camo hoc'),
    job === 'WAR' ? T('Garde Frisson pour la première Plume.', 'Save Thrill for the first Plume.', 'Kampfrausch für die erste Feder aufheben.', 'スリルは次の1回目の羽根に温存。') : null);
  swap('swap52', a.secondSlashes);

  aggro('pull6', i ? hrae : nid);
  put('wb1', by('veng bw', 'bul shell', 'wall tbn', 'nebula hoc'),
    T('Si l’autre tank prend le coup seul, donne-lui ton CD court.', 'If the other tank takes it alone, give them your short mitigation.', 'Bei Solo-Treffer des anderen Tanks kurzen CD auf ihn.', '相方が単独で受ける時は短バフを渡す。'));
  const plume = i === a.middle
    ? T('Prends la position intérieure.', 'Take the inner spot.', 'Innere Position nehmen.', '内側で受ける。')
    : T('Prends la position extérieure.', 'Take the outer spot.', 'Äußere Position nehmen.', '外側で受ける。');
  put('hp1', by('thrill bw', 'ramp shell', 'dm obl tbn', 'ramp hoc'), plume, null, 'skill', 46.5);
  put(i ? 'vow2' : 'vow1', '', T('Récupère le débuff au centre.', 'Receive the debuff in the centre.', 'Debuff in der Mitte übernehmen.', '中央でデバフを受け取る。'));
  if (['WAR', 'PLD'].includes(job)) group('mornHeal', after);
  else group('morn');
  put('hp2', by('ramp bw', 'sent shell', 'dm obl tbn', 'camo hoc'), plume);
  put('wb2', by('veng thrill', 'ramp bul shell', 'wall ramp tbn', 'nebula ramp'), null, null, 'skill', 136.6);
  inv('caut', T('Devant ta file. Si Hraesvelgr enrage à l’impact, LB tank immédiatement.', 'Lead your line. If Hraesvelgr enrages on impact, tank LB immediately.', 'Vorn stehen. Bei Hraesvelgr-Enrage beim Treffer sofort Tank-LB.', '列の先頭へ。着弾と同時に時間切れなら即タンクLB。'));
  if (job === 'PLD') put('dot', 'clemency', null, other);
  if (job === 'WAR') put('land', 'nascent', null, other);
  else put('land', k.short, job === 'DRK' ? T('Utilise tes AoE pour te soigner sur les deux dragons.', 'Hit both dragons with AoEs to recover HP.', 'Mit Flächenangriffen auf beide Drachen heilen.', '両方の竜を範囲攻撃して回復。') : null);

  put('transition', job === 'PLD' ? 'veil wings' : k.party,
    T('Après la disparition du second saignement.', 'After the second bleed falls off.', 'Wenn die zweite Blutung endet.', '2回目の出血が消えた後。'));
  put('pull7', i ? 'shirk' : 'voke', T('Après le premier GCD.', 'After the first GCD.', 'Nach dem ersten GCD.', '最初のGCD直後。'), i ? 0 : boss, 'aggro');
  for (let n = 1; n <= 7; ++n) {
    const incoming = i === n % 2;
    put('edge' + n, incoming ? 'voke' : '', incoming
      ? T('Provoque dès le début du cast.', 'Provoke as the cast starts.', 'Bei Zauberbeginn spotten.', '詠唱開始時に挑発。')
      : T('Fixe l’axe puis cède l’aggro.', 'Lock the facing, then hand over.', 'Blickrichtung fixieren, dann abgeben.', '向きを固定して交代。'), incoming ? boss : other, 'swap');
  }
  for (const [event, ...skills] of [
    ['tri1', 'ramp', 'shell', 'ramp tbn', 'ramp'], ['am1', 'bw thrill', 'sent bul shell', 'dm obl', 'hoc'],
    ['tri3', 'equi', 'shell', 'tbn', ''], ['tri5', 'bw', 'shell', 'tbn', 'hoc'],
    ['tri7', 'bw', 'shell', 'tbn', 'camo'], ['am2', 'veng ramp', 'ramp shell', 'wall dm obl', 'nebula hoc'],
    ['tri9', 'bw', 'shell', 'tbn', ''], ['tri11', 'bw', 'shell', 'tbn', 'hoc'],
    ['tri13', 'bw', 'shell', 'tbn', 'ramp'], ['am3', '', 'sent bul shell', 'ramp dm obl', 'camo'],
    ['tri15', 'ramp bw', 'shell', 'tbn', 'hoc'],
  ]) {
    const action = by(...skills);
    const note = event === 'tri15'
      ? T('Seulement si le boss survit au troisième Akh Morn.', 'Only if the boss survives the third Akh Morn.', 'Nur wenn der Boss den dritten Akh Morn überlebt.', 'アク・モーン3回目で倒しきれなかった場合のみ。')
      : event === 'am2' && job === 'WAR'
        ? T('Garde Débarrassage pour Gigabrasier 2.', 'Save Shake It Off for Gigaflare 2.', 'Abschütteln für Gigaflare 2 aufheben.', 'シェイクオフはギガフレア2へ温存。') : null;
    if (action) put(event, action, note, null, 'skill',
      job === 'WAR' ? ({ tri5: 74, tri7: 99, tri11: 153, tri15: 203 })[event] : undefined);
  }
  if (job === 'WAR') {
    group('giga2heal', after);
    inv('holm', T('Juste avant les sept coups. Prépare la prochaine auto.', 'Just before all seven hits. Prepare for the next auto.', 'Kurz vor allen sieben Treffern. Nächsten Auto vorbereiten.', '7連着弾の直前。次のAAにも備える。'));
  } else {
    group('auto2', T('Juste après la deuxième auto.', 'Just after the second auto.', 'Direkt nach dem zweiten Auto.', '2回目のAA直後。'));
    if (job === 'PLD') put('giga2', 'wings');
    group('am3late', late);
  }
}
