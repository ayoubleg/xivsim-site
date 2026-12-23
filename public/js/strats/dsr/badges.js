// DSR LPDU. Display each draw only once: the jump order and meteor
// markers are also statuses, which supply their actual expiration times.
import { T } from '../text.js';

const tag = (s, tone, d, until) => ({ s: typeof s === 'string' ? T(s, s, s, s) : s, tone, d, until });
const shape = (s) => tag(s, 'tether', T('Repère ton partenaire de même symbole avant le recul.', 'Find the matching symbol before knockback.', 'Finde vor dem Rückstoß das gleiche Symbol.', 'ノックバック前に同じ記号の相手を確認する。'));
const sword = (s) => tag(s, 'stack', T('Partage les coups avec ton groupe de quatre.', 'Share the hits in your group of four.', 'Teilt die Treffer zu viert.', '4人で連続攻撃を頭割りする。'));
export const DSR_MARKS = {
  slash: tag(T('Rayon', 'Beam', 'Strahl', '線'), 'bad', T('Place le premier rayon au nord, le second au sud.', 'Aim the first beams north and the second south.', 'Die ersten Strahlen nach Norden, die zweiten nach Süden richten.', '1回目のビームは北、2回目は南に誘導する。')),
  circle: shape('○'), triangle: shape('△'), square: shape('□'), cross: shape('×'),
  sever1: sword('I'), sever2: sword('II'),
  leap: tag(T('Saut', 'Leap', 'Sprung', 'ジャンプ'), 'stack', T('Éloigne le saut du groupe et des autres porteurs.', 'Take the leap away from the party and other markers.', 'Sprung abseits der Gruppe und der anderen Markierungen ablegen.', '他の対象者やパーティから離れてジャンプを受ける。')),
  friend: tag(T('Ami', 'Friend', 'Freund', '友'), 'stack', T('Rejoins Alphinaud pour superposer les deux zones.', 'Overlap the two circles on Alphinaud.', 'Beide Kreise bei Alphinaud überlagern.', 'アルフィノに重なり、2つの範囲を合わせる。')),
  cauterize: tag(T('Plongeon', 'Dive', 'Sturz', '突進'), 'bad', T('Écarte la ligne du dragon du groupe.', 'Aim the dragon’s dive away from the group.', 'Den Drachen von der Gruppe weglocken.', 'ドラゴンの直線突進をパーティの外へ誘導する。')),
};

// Seconds from the marker to its resolution, from the pack timelines.
// The same four shapes return with a shorter delay in Death of the Heavens.
const icons = {
  234: ['slash', 6.3], 330: ['leap', 9.2], 50: ['sever1', 13.5], 51: ['sever2', 13.5],
  286: ['friend', 3.05], 14: ['leap', 6.2], 20: ['cauterize', 7.2],
};
export function dsrMarker(m, t) {
  const age = t - m.t;
  if (m.icon >= 281 && m.icon <= 284) return age < (m.phase === 1 ? 7.75 : 5.1) && ['circle', 'triangle', 'square', 'cross'][m.icon - 281];
  const icon = icons[m.icon];
  return icon && age < icon[1] && icon[0];
}

const jump = (n) => tag(String(n), 'info', T(`Saut du groupe ${n}.`, `Jump with group ${n}.`, `Sprung mit Gruppe ${n}.`, `${n}番でジャンプを受ける。`));
const soul = tag(T('Âme', 'Soul', 'Seele', '魂'), 'light', T('Les deux effets sont requis pour attaquer les yeux.', 'You need both effects to damage the eyes.', 'Beide Effekte sind für Schaden an den Augen erforderlich.', '両方の効果を受けて眼を攻撃する。'), 15.5);
export const DSR_DEBUFFS = {
  skyblind: tag(T('Sol', 'Drop', 'Boden', '床'), 'bad', T('Pose ta zone sur le côté, puis quitte-la.', 'Drop the puddle to the side and step out.', 'Fläche seitlich ablegen und verlassen.', '横に床を捨てて離れる。')),
  prey: tag(T('Cible', 'Prey', 'Komet', '隕石'), 'bad', T('Prends le nord ou le sud puis espace tes météores.', 'Start north or south and space out your meteors.', 'Im Norden oder Süden starten und Kometen mit Abstand ablegen.', '南北から隕石を間隔を空けて捨てる。')),
  slashing_down: tag(T('Tr−', 'Sl−', 'Sch−', '斬↓'), 'bad', T('Laisse l’autre tank prendre les coups suivants.', 'Let the other tank take the next hits.', 'Den anderen Tank die nächsten Treffer nehmen lassen.', '次の攻撃は相方タンクが受ける。')),
  jump1: jump(1), jump2: jump(2), jump3: jump(3),
  jump_center: tag('●', 'info', T('La tour apparaît sous toi.', 'The tower appears under you.', 'Der Turm erscheint unter dir.', '足元に塔が出現する。')),
  jump_forward: tag('↑', 'stack', T('Regarde à l’est pour poser la tour devant toi.', 'Face east to drop the tower in front of you.', 'Nach Osten schauen, der Turm erscheint vor dir.', '東を向いて前方に塔を置く。')),
  jump_backward: tag('↓', 'tether', T('Regarde à l’est pour poser la tour derrière toi.', 'Face east to drop the tower behind you.', 'Nach Osten schauen, der Turm erscheint hinter dir.', '東を向いて後方に塔を置く。')),
  physical_vulnerability_up: tag(T('Phy−', 'Phys−', 'Kör−', '物↓'), 'bad', T('Évite de reprendre un coup physique.', 'Avoid another physical hit.', 'Keinen weiteren physischen Treffer nehmen.', '物理攻撃の連続被弾を避ける。')),
  fire_resistance_down: tag(T('Feu−', 'Fire−', 'Feu−', '火↓'), 'bad', T('Laisse le prochain impact de feu à un autre joueur.', 'Leave the next fire hit to another player.', 'Den nächsten Feuertreffer jemand anderem überlassen.', '次の炎攻撃は別の人が受ける。')),
  soul_of_friendship: { ...soul, s: T('Ami', 'Friend', 'Freund', '友') },
  soul_of_devotion: { ...soul, s: T('Dév', 'Dev', 'Treue', '献') },
  clawbound: tag(T('Rouge', 'Red', 'Rot', '赤'), 'bad', T('Lien rouge. Prends les orbes et les plongeons à ton tour.', 'Red tether. Take orbs and dives on your turn.', 'Rote Verbindung. Kugeln und Sprünge der Reihe nach nehmen.', '赤線。自分の番に玉とダイブを受ける。')),
  fangbound: tag(T('Bleu', 'Blue', 'Blau', '青'), 'water', T('Lien bleu. Évite les impacts tant que tu ne l’as pas échangé.', 'Blue tether. Avoid hits until you swap.', 'Blaue Verbindung. Bis zum Tausch Treffer vermeiden.', '青線。交換するまで被弾を避ける。')),
  bound_and_determined: tag(T('Fixe', 'Lock', 'Fest', '固定'), 'tether', T('Le lien ne peut pas encore changer de joueur.', 'You cannot trade tethers yet.', 'Die Verbindung kann noch nicht getauscht werden.', 'まだ線を交換できない。')),
  piercing_resistance_down: tag(T('Perc−', 'Pierce−', 'Stich−', '突↓'), 'bad', T('Sors des prochains plongeons.', 'Stay clear of the next dives.', 'Den nächsten Sprüngen ausweichen.', '次のダイブを避ける。')),
  thunderstruck: tag(T('Éclair', 'Bolt', 'Blitz', '雷'), 'bolt', T('Éloigne la foudre du groupe et de l’autre porteur.', 'Take lightning away from the party and the other target.', 'Blitz abseits der Gruppe und des anderen Ziels ablegen.', 'もう一人の対象者やパーティから離れて雷を捨てる。')),
  doom: tag(T('Glas', 'Doom', 'Tod', '宣告'), 'dark', T('Utilise le recul pour atterrir sur ta flaque blanche.', 'Use the knockback to land in your white puddle.', 'Per Rückstoß in der eigenen weißen Fläche landen.', 'ノックバックで自分の白い床に着地する。')),
  burning_chains: tag(T('Lien', 'Link', 'Kette', '鎖'), 'tether', T('Éloigne-toi de ton partenaire pour briser la chaîne.', 'Move apart to break the chain.', 'Zum Brechen der Kette auseinandergehen.', '相方と離れて鎖を切る。')),
  mortal_vow: tag(T('Vœu', 'Vow', 'Eid', '誓い'), 'bad', T('À la transmission, seul le prochain porteur doit être à moins de 5 y.', 'At the pass, only the next holder should be within 5y.', 'Bei der Übergabe darf nur der nächste Träger innerhalb von 5 Yalm stehen.', '受け渡し時は次の担当者だけが5ヤルム以内に入る。')),
  mortal_atonement: tag(T('Expi', 'Aton', 'Sühne', '贖罪'), 'dark', T('Tu ne peux pas encore reprendre le vœu.', 'You cannot take the vow again yet.', 'Du kannst den Eid noch nicht erneut nehmen.', 'まだ再度受け取れない。')),
  spreading_flames: tag(T('Solo', 'Solo', 'Solo', '散開'), 'bad', T('Écarte-toi côté Nidhogg.', 'Spread on Nidhogg’s side.', 'Auf Nidhoggs Seite verteilen.', 'ニーズヘッグ側で散開する。')),
  entangled_flames: tag(T('Duo', 'Pair', 'Paar', 'ペア'), 'stack', T('Partage avec un joueur sans marque côté Hraesvelgr.', 'Pair with an unmarked player on Hraesvelgr’s side.', 'Mit einem unmarkierten Spieler auf Hraesvelgrs Seite teilen.', 'フレースヴェルグ側で無印の人とペアで受ける。')),
  boiling: tag(T('Chaud', 'Hot', 'Heiß', '熱'), 'bad', T('Prends la ligne de Hraesvelgr.', 'Take Hraesvelgr’s lane.', 'In Hraesvelgrs Bahn stellen.', 'フレースヴェルグの突進を受ける。')),
  freezing: tag(T('Froid', 'Cold', 'Kalt', '冷'), 'water', T('Prends la ligne de Nidhogg.', 'Take Nidhogg’s lane.', 'In Nidhoggs Bahn stellen.', 'ニーズヘッグの突進を受ける。')),
  pyretic: tag(T('Stop', 'Stop', 'Halt', '停止'), 'bad', T('Ne bouge plus et cesse toute action.', 'Stop moving and acting.', 'Nicht bewegen und keine Aktionen ausführen.', '移動と行動を止める。')),
  trinity_light: tag(T('Lum−', 'Light−', 'Licht−', '光↓'), 'light', T('Compte tes charges de lumière avant le prochain échange.', 'Check your light stacks before the next swap.', 'Vor dem nächsten Wechsel die Lichtstapel prüfen.', '次の交代前に光のスタック数を確認する。')),
  trinity_dark: tag(T('Tén−', 'Dark−', 'Dunk−', '闇↓'), 'dark', T('Compte tes charges de ténèbres avant le prochain échange.', 'Check your dark stacks before the next swap.', 'Vor dem nächsten Wechsel die Dunkelstapel prüfen.', '次の交代前に闇のスタック数を確認する。')),
  trinity_vuln: tag(T('Phy−', 'Phys−', 'Kör−', '物↓'), 'bad', T('Laisse le prochain joueur se rapprocher du boss.', 'Let the next player stand closest to the boss.', 'Den nächsten Spieler am nächsten zum Boss stehen lassen.', '次の担当者にボス最寄りを譲る。')),
};
