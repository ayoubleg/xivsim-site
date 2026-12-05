// Official names of the game in the texts of the site. The names are the ones of packs/<pack>/locales/game.<lang>.toml
// (and packs/common/locales), by id: site/build.py copies them into site/data/<fight>.json as game_names[lang][sheet][id].
// A text written in English names a game object by its English name; in another language that name is replaced by the
// official name of the same id (the id is looked up in game_names.en). Fallback, as in the sim: the language, then English,
// then the English name left as written. Pure (no DOM), tested under Node.

const SHEETS = ['Action', 'Status', 'BNpcName'];
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Index of the English names: { regex, byName: Map(name -> [[sheet, id], ...]) }, or null without game names. */
export function nameIndex(gameNames) {
  const en = gameNames?.en;
  if (!en) return null;
  const byName = new Map();
  for (const sheet of SHEETS) {
    for (const [id, name] of Object.entries(en[sheet] || {})) {
      if (!name) continue;
      if (!byName.has(name)) byName.set(name, []);
      byName.get(name).push([sheet, id]);
    }
  }
  if (!byName.size) return null;
  const names = [...byName.keys()].sort((a, b) => b.length - a.length);
  const regex = new RegExp(`(?<![A-Za-z])(${names.map(esc).join('|')})(?![A-Za-z])`, 'g');
  return { regex, byName };
}

/** The name of an id in a language, or undefined when the sheet has none. */
export function nameOf(gameNames, lang, sheet, id) {
  return gameNames?.[lang]?.[sheet]?.[String(id)];
}

/** Text in `lang` with each English game name replaced by the official name of its id in `lang`. */
export function localizeNames(text, lang, gameNames, index) {
  if (!text || lang === 'en' || !index) return text;
  return String(text).replace(index.regex, (m) => {
    for (const [sheet, id] of index.byName.get(m)) {
      const name = nameOf(gameNames, lang, sheet, id);
      if (name) return name;
    }
    return m;
  });
}
