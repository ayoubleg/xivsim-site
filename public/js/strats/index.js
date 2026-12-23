// The written strats of the site, by fight id: mechanics of the pack in fight order, each with its steps. A fight
// without an entry has no written strat yet. The positions come from the reference run of site/data/<fight>.json.
import p1 from './p1.js';
import p2 from './p2.js';
import p3 from './p3.js';
import p4 from './p4.js';
import ward from './dsr/p1.js';
import thordan from './dsr/p2.js';
import nidhogg from './dsr/p3.js';
import eyes from './dsr/p4.js';
import thordanII from './dsr/p5.js';
import dragons from './dsr/p6.js';
import king from './dsr/p7.js';
import { T } from './lib.js';

// Decks referenced by LPDU's DSR sheet. Some only cover a single mechanic.
const decks = {
  1: '802461081524561', 2: '454690614288171', 3: '654993283339571',
  4: { dives: '934765675448561' },
  6: { wrath: '143466228734561', death: '655564591965561' },
  7: '375681351422861', 8: '448767858029561',
};
function withToolbox(mechanic) {
  const deck = decks[mechanic.phase];
  const id = typeof deck === 'string' ? deck : deck?.[mechanic.key];
  const slides = mechanic.slides ?? 'LPDU · P' + (mechanic.phase > 5 ? mechanic.phase - 1 : mechanic.phase);
  return { ...mechanic, slides, toolbox: id && 'https://ff14.toolboxgaming.space/?id=' + id + '&preview=1' };
}

export const STRATS = {
  dsr: {
    written: 'lpdu',
    // Rewind shares the Ward's code but comes after the eyes (journal phase 5).
    mechanics: [...ward, ...thordan, ...nidhogg, ...eyes, ...thordanII, ...dragons, ...king]
      .sort((a, b) => a.phase - b.phase)
      .map(withToolbox),
    note: T(
      'LPDU · Les temps partent du début de la phase. Les huit bots illustrent un tirage. Adapte ta position aux marques de ton groupe.',
      'LPDU · Times start at the beginning of each phase. The eight bots show one draw. Adjust to your party’s markers.',
      'LPDU · Die Zeit läuft ab Phasenbeginn. Die acht Bots zeigen eine mögliche Verteilung. Richte dich nach den Markierungen deiner Gruppe.',
      'LPDU · 時刻は各フェーズ開始からの経過時間。8人のボットの配置は一例です。実際のマーカーに合わせて動いてください。'),
  },
  tea: {
    /** The strat the texts describe; the others of the pack inherit its positions until they are written. */
    written: 'lpdu',
    mechanics: [...p1, ...p2, ...p3, ...p4],
    note: T('Seules les mécaniques sur lesquelles un pull se juge (celles de la page d’analyse), une carte par moment. Textes : toolbox LPDU et règles du pack. Positions, instants et tirages : un run propre des 8 bots (un autre tirage change qui porte quoi).', 'Only the mechanics a pull is judged on (those of the analysis page), one card per moment. Texts: LPDU toolbox and pack rules. Positions, times and draws: one clean run of the 8 bots (another draw changes who carries what).', 'Nur die Mechaniken, nach denen ein Pull beurteilt wird (die der Analyse-Seite), eine Karte pro Moment. Texte: LPDU-Toolbox und Pack-Regeln. Positionen, Zeitpunkte und Auslosungen: ein sauberer Lauf der 8 Bots (eine andere Auslosung ändert, wer was trägt).', 'プルの評価対象となるギミックだけ（解析ページのもの）、瞬間ごとに1枚のカード。テキスト：LPDUツールボックスとパックのルール。位置、タイミング、抽選：8体のボットによるクリーンな1回の実行（別の抽選では誰が何を担当するかが変わる）。'),
  },
};
