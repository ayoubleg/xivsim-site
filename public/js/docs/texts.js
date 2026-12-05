// The texts of the Help page by language, and which language the page's content is shown in.
import en from './en.js';
import fr from './fr.js';
import de from './de.js';
import ja from './ja.js';

export const TEXTS = { en, fr, de, ja };

/** The language of the page's content: the site's, or English as a whole while the page has no text in it. */
export const contentLang = (l) => (Object.keys(TEXTS[l] || {}).length ? l : 'en');
