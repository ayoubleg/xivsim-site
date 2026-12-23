// The sample pulls of the analysis page, per fight: [file of public/sample/ without ".json", text key of its label].
// A fight with no entry shows "coming soon". Adding one: write the file with tools/anonymize_pull.py and list it here
// (the fight also needs its analysis rules, site/analysis/<fight>.toml).
export const SAMPLES = {
  tea: [['tea-sample', 'an.sample.kill'], ['tea-sample-wipe-p3', 'an.sample.p3'], ['tea-sample-wipe-p4', 'an.sample.p4']],
  dsr: [
    ['dsr-sample', 'an.sample.dsr.full'], ['dsr-sample-clean', 'an.sample.dsr.clean'],
    ['dsr-sample-wipe-1', 'an.sample.dsr.wipe1'], ['dsr-sample-wipe-2', 'an.sample.dsr.wipe2'],
    ['dsr-sample-enrage', 'an.sample.dsr.enrage'],
  ],
};

/** One group per fight of site/data/index.json, in its order: {id, samples: [{file, label}]}. */
export function sampleGroups(fights) {
  return fights.map((f) => ({ id: f.id, samples: (SAMPLES[f.id] || []).map(([file, label]) => ({ file, label })) }));
}

// Use the deathless checkpoint clear whenever possible. The full clear also
// shows P1 and Broad Swing. Only the enrage wipe shows Morn Afah.
export function dsrReplays(phase, mech) {
  const [full, clean, towers, wroth, enrage] = SAMPLES.dsr;
  if (phase === 'p7' && mech === 'morn') return [{ sample: enrage[0], label: 'sv.wipe' }];
  const clear = phase === 'p1' || (phase === 'p2' && mech === 'broad_swing') ? full : clean;
  const links = [{ sample: clear[0], label: 'sv.clear' }];
  if (phase === 'p3' && mech === 'dive') links.push({ sample: towers[0], label: 'sv.wipe' });
  if (phase === 'p6' && mech === 'wroth') links.push({ sample: wroth[0], label: 'sv.wipe' });
  return links;
}
