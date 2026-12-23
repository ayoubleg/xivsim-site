// Tamir and the short LPDU image are distinct plans. Do not combine their
// Seraph or Deployment assignments. A Soil reminder always means "if ready".
import { T } from '../text.js';
import { during, ifNeeded, unused } from './healing.js';

const spread = 'adlo spread';
const optional = T('Optionnel.', 'Optional.', 'Optional.', '任意。');
const shield = T('Coordonne tes boucliers avec le Sage.', 'Coordinate shields with Sage.', 'Schilde mit dem Weisen absprechen.', '賢者とバリアの上書きに注意。');

export function sch({ put, a, partner, s }) {
  const withSage = partner === 'SGE' ? shield : null;
  const soil = e => put(e, 'soil', unused, null, 'skill', ({
    stack1: 21, stack2: 51, hate: 12, wb1: 5, aa1: 35, am1: 26, am2: 106,
  })[e]);
  if (s.sch === 'compact') {
    // The short sheet says Soil throughout. Mark possible windows instead
    // of promising mutually exclusive uses on a strict 30s schedule.
    for (const e of ['afterMercy', 'stack1', 'lb', 'death', 'wroth', 'giga1', 'am3']) put(e, 'expedient');
    for (const e of ['afterMercy', 'stack2', 'dive', 'wrath', 'wb1', 'wb2', 'giga1', 'am3']) put(e, 'seraph');
    for (const e of ['sanctity', 'chorus', 'eyes', 'rewind', 'wrath', 'quaga2', 'wroth', 'transition', 'giga2']) {
      put(e, spread, withSage, null, 'skill', ({ rewind: 21, wrath: 29 })[e]);
    }
    for (const e of ['afterMercy', 'chorus', 'hate', 'wrath', 'wroth', 'am1', 'am3']) put(e, 'illum');
    for (const e of ['afterMercy', 'ultimate', 'stack1', 'stack2', 'hate', 'dive', 'melees', 'quaga1', 'quaga2', 'wb1', 'aa1', 'morn', 'aa2', 'caut', 'transition', 'am1', 'giga1', 'am2', 'giga2', 'am3']) soil(e);
    return;
  }
  if (a.war < 0) put('pre2', 'excog adlo', null, a.opener);
  put('afterMercy', 'succor expedient illum seraph');
  put('sanctity', spread, withSage);
  put('ultimate', 'succor soil');
  put('chorus', 'illum adlo spread', withSage);
  put('stack1', 'expedient');
  // Drop the first soil early enough to place the second one at the end of stack 2.
  put('stack1', 'soil', T('Pose-la tôt pour la récupérer au second partage.', 'Place early to get it back for stack two.', 'Früh für den zweiten Gruppentreffer setzen.', '2回目に戻るよう早めに設置。'), null, 'skill', 21);
  put('stack2', 'seraph');
  put('stack2', 'soil', unused, null, 'skill', 51);
  put('soul', 'protract', null, 0);
  put('eyes', spread, withSage);
  put('hate', 'illum succor');
  put('dive', 'seraph soil');
  put('rewind', spread, withSage, null, 'skill', 21);
  put('melees', 'expedient soil');

  put('wrath', 'adlo spread seraph', withSage, null, 'skill', 29);
  put('quaga1', 'soil');
  put('death', 'succor');
  put('death', 'expedient', optional);
  put('afterKB', spread, withSage);
  put('quaga2', 'soil');
  put('wb1', 'seraph succor');
  put('open6', 'soil', T('Anticipe le premier souffle pour récupérer le CD au partage.', 'Place early for the breath so it returns for the stack.', 'Früh vor dem Atem für den nächsten Gruppentreffer.', '頭割りに戻るようブレス前に早めに設置。'));
  put('aa1', 'succor');
  put('aa1', 'soil', unused, null, 'skill', 35);
  put('wroth', 'illum adlo spread expedient', withSage);
  put('morn', 'soil');
  put('aa2', 'succor soil');
  put('wb2', 'seraph succor');
  put('caut', 'succor soil');

  put('transition', 'adlo spread soil', withSage);
  put('am1', 'illum soil', null, null, 'skill', 26);
  put('am1heal', 'succor indom blessing', during);
  put('giga1', 'seraph expedient succor');
  soil('giga1');
  put('am2', 'dissipate soil', null, null, 'skill', 106);
  if (partner === 'AST') put('am2', spread);
  put('am2heal', 'succor indom blessing', during);
  if (partner === 'WHM') put('giga2', spread);
  soil('giga2');
  put('am3', 'seraph expedient soil succor');
  put('am3heal', 'indom', ifNeeded);
}
