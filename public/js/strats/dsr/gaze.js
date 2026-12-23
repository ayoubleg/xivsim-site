import { T } from '../text.js';

// Show the bearing at the edge of the diagram. The actual eye is beyond the
// arena (P2 boss.rhai, P5 mechanics/death.rhai), sometimes behind Thordan.
export function wallEye(c) {
  const d = c.fight.reference.draws;
  if (!d) return [];
  const slot = c.phase === 2 ? d.p2_sanctity_thordan + 1 + d.p2_eye_offset : d.p5_eye;
  if (!Number.isInteger(slot)) return [];
  const angle = slot * Math.PI / 4;
  return [{
    at: [100 + 22.8 * Math.sin(angle), 100.6 - 22.8 * Math.cos(angle)],
    atNorth: slot % 8 === 0,
    text: T('Œil', 'Eye', 'Auge', '眼'), col: '#ffad69',
  }];
}
