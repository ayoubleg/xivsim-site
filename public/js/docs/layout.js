// Structure of the Help page (docs.html): which text goes where. No DOM here, so the tests read it under Node.
// The texts are in en.js, fr.js, de.js and ja.js; the key bindings, key names and quoted labels of the sim come from
// data/help.json (site/tools/export_help.py), never from this folder.
//
// Blocks: ['h3', key] ['p', key] ['note', key] ['warn', key] ['ul', [keys]] ['ol', [keys]]
//         ['table', { head: [keys], rows: [[cell keys]] }]  (a cell starting with "=" is written as it is, as code)
//         ['keys'] (the bindings of the sim)  ['pad'] (the pad rows)  ['fixed'] (keys that cannot be rebound)

export const SECTIONS = [
  {
    id: 'start',
    blocks: [
      ['p', 'start.intro'],
      ['h3', 'start.pages'],
      ['table', { head: ['col.page', 'col.use'], rows: [
        ['page.play', 'page.play.use'], ['page.strats', 'page.strats.use'], ['page.analyze', 'page.analyze.use'],
        ['page.download', 'page.download.use'], ['page.docs', 'page.docs.use'],
      ] }],
      ['h3', 'start.first'],
      ['ol', ['start.first.1', 'start.first.2', 'start.first.3', 'start.first.4']],
      ['h3', 'start.install', 'install'],
      ['ol', ['start.install.1', 'start.install.2', 'start.install.3']],
      ['h3', 'start.unix', 'unix'],
      ['ul', ['start.unix.1', 'start.unix.2', 'start.unix.3', 'start.unix.4']],
      ['h3', 'start.password'],
      ['p', 'start.password.text'],
      ['h3', 'start.lang'],
      ['p', 'start.lang.text'],
      ['h3', 'start.key'],
      ['ol', ['start.key.1', 'start.key.2', 'start.key.3']],
      ['note', 'start.key.where'],
      ['h3', 'start.read'],
      ['ul', ['start.read.1', 'start.read.2', 'start.read.3', 'start.read.4', 'start.read.5']],
      ['p', 'start.read.limits'],
      ['h3', 'start.trouble'],
      ['table', { head: ['col.problem', 'col.fix'], rows: [
        ['trouble.webgpu', 'trouble.webgpu.fix'], ['trouble.soon', 'trouble.soon.fix'], ['trouble.nofile', 'trouble.nofile.fix'],
        ['trouble.lost', 'trouble.lost.fix'],
      ] }],
    ],
  },
  {
    id: 'keys',
    blocks: [
      ['p', 'keys.intro'],
      ['p', 'keys.rebind'],
      ['keys'],
      ['h3', 'keys.mouse'],
      ['ul', ['keys.mouse.1', 'keys.mouse.2', 'keys.mouse.3']],
      ['h3', 'keys.fixed'],
      ['fixed'],
      ['h3', 'keys.pad'],
      ['p', 'keys.pad.intro'],
      ['pad'],
      ['h3', 'keys.touch'],
      ['p', 'keys.touch.text'],
    ],
  },
  {
    id: 'features',
    blocks: [
      ['p', 'feat.intro'],
      ['warn', 'feat.web'],
      ['h3', 'feat.pick'],
      ['ul', ['feat.pick.1', 'feat.pick.2', 'feat.pick.3', 'feat.pick.4']],
      ['h3', 'feat.strats'],
      ['p', 'feat.strats.text'],
      ['h3', 'feat.bots'],
      ['ul', ['feat.bots.1', 'feat.bots.2', 'feat.bots.3']],
      ['h3', 'feat.watch'],
      ['ul', ['feat.watch.1', 'feat.watch.2', 'feat.watch.3']],
      ['h3', 'feat.fight'],
      ['ul', ['feat.fight.1', 'feat.fight.2', 'feat.fight.3']],
      ['h3', 'feat.time'],
      ['ul', ['feat.time.1', 'feat.time.2', 'feat.time.3']],
      ['h3', 'feat.timeline'],
      ['ul', ['feat.timeline.1', 'feat.timeline.2', 'feat.timeline.3']],
      ['h3', 'feat.ui'],
      ['ul', ['feat.ui.1', 'feat.ui.2', 'feat.ui.3']],
      ['h3', 'feat.settings'],
      ['ul', ['feat.settings.1', 'feat.settings.2', 'feat.settings.3']],
      ['h3', 'feat.multi'],
      ['ul', ['feat.multi.1', 'feat.multi.2', 'feat.multi.3', 'feat.multi.4']],
      ['warn', 'feat.multi.server'],
      ['h3', 'feat.analysis'],
      ['p', 'feat.analysis.text'],
      ['h3', 'feat.download'],
      ['p', 'feat.download.text'],
      ['h3', 'feat.options'],
      ['p', 'feat.options.text'],
      ['table', { head: ['col.option', 'col.use'], rows: [
        ['=--phase 2', 'opt.phase'], ['=--mech <key>', 'opt.mech'], ['=--start <key>', 'opt.start'], ['=--full-pull', 'opt.full'],
        ['=--seat m1', 'opt.seat'], ['=--strat lpdu', 'opt.strat'], ['=--pack tea.xpk', 'opt.pack'], ['=--speed 1/2', 'opt.speed'],
        ['=--lang fr', 'opt.lang'], ['=--size 1920x1080', 'opt.size'], ['=--immortal-players', 'opt.immortal'],
        ['=--immortal-bots', 'opt.immortalBots'], ['=--host --nick Name', 'opt.host'], ['=--join CODE --nick Name', 'opt.join'],
        ['=--server wss://…', 'opt.server'],
      ] }],
    ],
  },
  {
    id: 'packs',
    blocks: [
      ['h3', 'pack.what'],
      ['p', 'pack.what.text'],
      ['table', { head: ['col.kind', 'col.content'], rows: [['pack.full', 'pack.full.text'], ['pack.public', 'pack.public.text']] }],
      ['h3', 'pack.why'],
      ['p', 'pack.why.text'],
      ['h3', 'pack.prepare'],
      ['ol', ['pack.prepare.1', 'pack.prepare.2', 'pack.prepare.3']],
      ['h3', 'pack.window', 'extract'],
      ['ul', ['pack.window.1', 'pack.window.2', 'pack.window.3', 'pack.window.4']], // the window numbers its own steps
      ['p', 'pack.window.note'],
      ['h3', 'pack.cli'],
      ['ul', ['pack.cli.1', 'pack.cli.2', 'pack.cli.3', 'pack.cli.4']],
      ['h3', 'pack.where'],
      ['p', 'pack.where.text'],
      ['table', { head: ['col.system', 'col.places'], rows: [['=Windows', 'pack.places.windows'], ['=macOS', 'pack.places.mac'], ['=Linux', 'pack.places.linux']] }],
      ['h3', 'pack.written'],
      ['ul', ['pack.written.1', 'pack.written.2', 'pack.written.3']],
      ['h3', 'pack.check'],
      ['ol', ['pack.check.1', 'pack.check.2', 'pack.check.3']],
      ['h3', 'pack.errors'],
      ['table', { head: ['col.problem', 'col.fix'], rows: [
        ['err.nogame', 'err.nogame.fix'], ['err.wrong', 'err.wrong.fix'], ['err.nopack', 'err.nopack.fix'], ['err.old', 'err.old.fix'],
        ['err.nolist', 'err.nolist.fix'], ['err.changed', 'err.changed.fix'], ['err.missing', 'err.missing.fix'], ['err.newpack', 'err.newpack.fix'],
        ['err.mac', 'err.mac.fix'],
      ] }],
    ],
  },
];

/** Ids of the anchors inside sections (docs.html#unix): the third item of an 'h3' block. */
export const ANCHORS = SECTIONS.flatMap((s) => s.blocks.filter(([k, , id]) => k === 'h3' && id).map(([, , id]) => id));

/** Rows of the fixed keys: [text key of what it does, exported labels or literal key names]. */
export const FIXED = [
  ['fixed.escape', ['ui-cap-esc']],
  ['fixed.enterUi', ['=F7']],
  ['fixed.move', ['ui-kn-tab', 'ui-cap-enter', '=← ↑ → ↓']],
  ['fixed.paste', ['=Ctrl+V']],
];

/** Every text key the page needs, without the "docs." prefix, from the structure above and the exported data. */
export function textKeys(help) {
  const keys = new Set(['title', 'pagetitle', 'lead', 'toc', 'nodata', 'col.action', 'col.what', 'col.rebind', 'rebind.yes', 'rebind.no', 'layout.note',
    'layout.other', 'col.keys', 'col.pad', 'pad.LS', 'pad.RS', 'pad.DPAD', 'col.layout']);
  for (const s of SECTIONS) {
    keys.add(`sec.${s.id}`);
    for (const [kind, arg] of s.blocks) {
      if (['h3', 'p', 'note', 'warn'].includes(kind)) keys.add(arg);
      else if (kind === 'ul' || kind === 'ol') for (const k of arg) keys.add(k);
      else if (kind === 'table') for (const k of [...arg.head, ...arg.rows.flat()]) if (!k.startsWith('=')) keys.add(k);
    }
  }
  for (const [k] of FIXED) keys.add(k);
  for (const a of help.actions) keys.add(`act.${a.id}`);
  for (const r of help.pad) keys.add(`padrow.${r.id}`);
  return keys;
}

/** The bindings of the sim grouped by section of its settings screen, every action of the export exactly once. */
export function keyGroups(help) {
  const groups = help.categories.map((c) => ({ id: c.id, label: c.label, actions: help.actions.filter((a) => a.cat === c.id) }));
  const rest = help.actions.filter((a) => !help.categories.some((c) => c.id === a.cat));
  if (rest.length) groups.push({ id: 'other', label: {}, actions: rest });
  return groups.filter((g) => g.actions.length);
}
