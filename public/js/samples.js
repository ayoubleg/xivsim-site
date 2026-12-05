// The sample pulls of the analysis page, per fight: [file of public/sample/ without ".json", text key of its label].
// A fight with no entry shows "coming soon". Adding one: write the file with tools/anonymize_pull.py and list it here
// (the fight also needs its analysis rules, site/analysis/<fight>.toml).
export const SAMPLES = {
  tea: [['tea-sample', 'an.sample.kill'], ['tea-sample-wipe-p3', 'an.sample.p3'], ['tea-sample-wipe-p4', 'an.sample.p4']],
};

/** One group per fight of site/data/index.json, in its order: {id, samples: [{file, label}]}. */
export function sampleGroups(fights) {
  return fights.map((f) => ({ id: f.id, samples: (SAMPLES[f.id] || []).map(([file, label]) => ({ file, label })) }));
}
