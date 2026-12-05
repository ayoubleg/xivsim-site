// The written strats of the site, by fight id: mechanics of the pack in fight order, each with its steps. A fight
// without an entry has no written strat yet. The positions come from the reference run of site/data/<fight>.json.
import p1 from './p1.js';
import p2 from './p2.js';
import p3 from './p3.js';
import p4 from './p4.js';
import { T } from './lib.js';

export const STRATS = {
  tea: {
    /** The strat the texts describe; the others of the pack inherit its positions until they are written. */
    written: 'lpdu',
    mechanics: [...p1, ...p2, ...p3, ...p4],
    note: T('Seules les mécaniques sur lesquelles un pull se juge (celles de la page d’analyse), une carte par moment. Textes : toolbox LPDU et règles du pack. Positions, instants et tirages : un run propre des 8 bots (un autre tirage change qui porte quoi).', 'Only the mechanics a pull is judged on (those of the analysis page), one card per moment. Texts: LPDU toolbox and pack rules. Positions, times and draws: one clean run of the 8 bots (another draw changes who carries what).', 'Nur die Mechaniken, nach denen ein Pull beurteilt wird (die der Analyse-Seite), eine Karte pro Moment. Texte: LPDU-Toolbox und Pack-Regeln. Positionen, Zeitpunkte und Auslosungen: ein sauberer Lauf der 8 Bots (eine andere Auslosung ändert, wer was trägt).', 'パルの評価対象となるギミックだけ（解析ページのもの）、瞬間ごとに1枚のカード。テキスト：LPDUツールボックスとパックのルール。位置、タイミング、抽選：8体のボットによるクリーンな1回の実行（別の抽選では誰が何を担当するかが変わる）。'),
  },
};
