import { header, applyTexts, addTexts, t, lang } from './common.js';
import { playLink, siteLink } from './play-link.js';

addTexts({
  fr: {
    'home.title': 'Entraînement aux raids',
    'home.lead': 'Rejoue une phase ou une mécanique à ton rythme, en solo ou en groupe. Les bots prennent les places libres.',
    'home.strats': 'Parcours les placements pour ton rôle.',
    'home.analyze': 'Repère les erreurs de chaque essai.',
    'home.help': 'Configure le jeu et invite ton groupe.',
  },
  en: {
    'home.title': 'Raid practice',
    'home.lead': 'Practice a phase or a single mechanic at your own pace. Play solo or with friends and let bots fill the remaining slots.',
    'home.strats': 'Explore positioning for your role.',
    'home.analyze': 'See what went wrong on each pull.',
    'home.help': 'Set up the simulator and invite friends.',
  },
  de: {
    'home.title': 'Raidtraining',
    'home.lead': 'Übe eine Phase oder eine Mechanik in deinem Tempo. Spiele allein oder in einer Gruppe. Bots übernehmen freie Plätze.',
    'home.strats': 'Sieh dir die Positionen deiner Rolle an.',
    'home.analyze': 'Finde Fehler in jedem Versuch.',
    'home.help': 'Richte das Spiel ein und lade Freunde ein.',
  },
  ja: {
    'home.title': 'レイド練習',
    'home.lead': '一人でもパーティでも、好きなフェーズやギミックを繰り返し練習できます。空き枠はボットが担当します。',
    'home.strats': 'ロール別に立ち位置を確認します。',
    'home.analyze': '各トライのミスを確認します。',
    'home.help': '設定やメンバーの招待方法を確認します。',
  },
});
const launch = playLink(location, lang());
const options = new URL(launch, location.origin).searchParams;
if (options.has('join') || options.has('host')) {
  // Invitations created before the launcher moved into the simulator.
  location.replace(launch);
} else {
  document.querySelector('[data-launch]').href = launch;
  for (const link of document.querySelectorAll('main a:not([data-launch])')) {
    link.href = siteLink(location, link.pathname);
  }
  applyTexts();
  document.title = 'XIVSIM · ' + t('home.title');
  header('home');
}
