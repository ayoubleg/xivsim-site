// Play page: picks fight, phase, start point, strat and seat, then opens the browser build (/play/, the files of web/)
// on the fight's pack archive served by this site. Session: solo, host (the game shows the code) or join by code.
import { addTexts, applyTexts, t, header, fights, site, packText, fight as loadFight, ROLES, ROLE_KIND, esc, fmtSize, lang, showError } from './common.js';

addTexts({
  en: {
    'play.title': 'Play in the browser',
    'play.lead': 'Pick a fight, a phase and a seat. The simulator opens in a new tab and reads the fight pack from this site; quitting it closes the tab.',
    'play.fight': 'Fight', 'play.fight.pick': 'Fight', 'play.phase': 'Phase', 'play.start': 'Start from', 'play.strat': 'Strat',
    'play.role': 'Your seat', 'play.spectate': 'Spectate', 'play.launch': 'Launch',
    'play.session': 'Session', 'play.mode.solo': 'Solo', 'play.mode.host': 'Create a session', 'play.mode.join': 'Join',
    'play.join.content': 'Content', 'play.join.full': 'Full pack (private)', 'play.join.public': 'Public pack (free)',
    'play.help.solo': 'You and seven bots. Nothing leaves this computer but the pack download.',
    'play.help.host': 'You host: the game shows a session code to give to your group. The other seats are bots until someone takes them.',
    'play.help.join': 'Type the code your host gave you, or paste the invitation link. The session decides the fight, the phase and the pack version: the simulator downloads the right one.',
    'play.nick': 'Nickname (2 to 20 characters)', 'play.code': 'Session code or invitation link',
    'play.go.solo': 'Start', 'play.go.host': 'Create and start', 'play.go.join': 'Join',
    'play.need.nick': 'A nickname of 2 to 20 characters is needed.', 'play.need.code': 'A session code is needed.',
    'play.webgpu': 'Needs a browser with WebGPU (recent Chrome or Edge on desktop). The first load downloads the program (about 16 MB) and then the parts of the pack the phase uses.',
    'play.nopack': 'No pack archive is served for this fight. Build it (xivsim-cli pack build) and check site/site.toml.',
    'play.nowasm': 'The browser build is missing (web/pkg). Run tools\\build-web.ps1.',
    'play.pack': 'Pack: {name}, {size}', 'play.pack.public': ' (public: no game files inside)',
    'play.mech': 'Mechanic: ', 'play.from': 'From: ',
    'play.settings': 'Game settings', 'play.pack.pick': 'Pack', 'play.pack.kind.full': 'Full (game files)', 'play.pack.kind.public': 'Public (no game files)',
    'set.theme': 'Interface', 'set.theme.ffxiv': 'FFXIV', 'set.theme.strike': 'Strike', 'set.scale': 'Interface size',
    'set.quality': 'Graphics', 'set.quality.0': 'Low', 'set.quality.1': 'Medium', 'set.quality.2': 'High',
    'set.decor': 'Scenery', 'set.decor.full': 'Whole room', 'set.decor.arena': 'Arena floor only',
    'set.plate': 'Above the players', 'set.plate.icon': 'Job icon', 'set.plate.role': 'Role (MT, H1…)',
    'set.immortal': 'I cannot die (training)', 'set.immortalBots': 'Bots cannot die', 'set.timeline': 'Show the timeline', 'set.fps': 'Show the frame rate',
    'set.help': 'The same settings as in the game: what you change there shows up here.',
  },
  fr: {
    'play.title': 'Jouer dans le navigateur',
    'play.lead': 'Choisis un combat, une phase et un siège. Le simulateur s\'ouvre dans un nouvel onglet et lit le pack du combat depuis ce site ; le quitter ferme l\'onglet.',
    'play.fight': 'Combat', 'play.fight.pick': 'Combat', 'play.phase': 'Phase', 'play.start': 'Départ', 'play.strat': 'Strat',
    'play.role': 'Ton siège', 'play.spectate': 'Spectateur', 'play.launch': 'Lancement',
    'play.session': 'Session', 'play.mode.solo': 'Solo', 'play.mode.host': 'Créer une session', 'play.mode.join': 'Rejoindre',
    'play.join.content': 'Contenu', 'play.join.full': 'Pack complet (privé)', 'play.join.public': 'Pack public (gratuit)',
    'play.help.solo': 'Toi et sept bots. Rien ne sort de cet ordinateur, à part le téléchargement du pack.',
    'play.help.host': 'Tu es l\'hôte : le jeu affiche un code de session à donner à ton groupe. Les autres sièges sont des bots tant que personne ne les prend.',
    'play.help.join': 'Saisis le code donné par ton hôte, ou colle le lien d\'invitation. La session décide du combat, de la phase et de la version du pack : le simulateur télécharge la bonne.',
    'play.nick': 'Pseudo (2 à 20 caractères)', 'play.code': 'Code de session ou lien d\'invitation',
    'play.go.solo': 'Lancer', 'play.go.host': 'Créer et lancer', 'play.go.join': 'Rejoindre',
    'play.need.nick': 'Il faut un pseudo de 2 à 20 caractères.', 'play.need.code': 'Il faut un code de session.',
    'play.webgpu': 'Demande un navigateur avec WebGPU (Chrome ou Edge récent sur ordinateur). Le premier chargement télécharge le programme (environ 16 Mo), puis les parties du pack utiles à la phase.',
    'play.nopack': 'Aucune archive de pack n\'est servie pour ce combat. Construis-la (xivsim-cli pack build) et vérifie site/site.toml.',
    'play.nowasm': 'Le build navigateur manque (web/pkg). Lance tools\\build-web.ps1.',
    'play.pack': 'Pack : {name}, {size}', 'play.pack.public': ' (public : sans fichiers du jeu)',
    'play.mech': 'Mécanique : ', 'play.from': 'Depuis : ',
    'play.settings': 'Réglages du jeu', 'play.pack.pick': 'Pack', 'play.pack.kind.full': 'Complet (fichiers du jeu)', 'play.pack.kind.public': 'Public (sans fichiers du jeu)',
    'set.theme': 'Interface', 'set.theme.ffxiv': 'FFXIV', 'set.theme.strike': 'Strike', 'set.scale': 'Taille de l\'interface',
    'set.quality': 'Graphismes', 'set.quality.0': 'Bas', 'set.quality.1': 'Moyen', 'set.quality.2': 'Élevé',
    'set.decor': 'Décor', 'set.decor.full': 'Salle entière', 'set.decor.arena': 'Sol de l\'arène seul',
    'set.plate': 'Au-dessus des joueurs', 'set.plate.icon': 'Icône de job', 'set.plate.role': 'Rôle (MT, H1…)',
    'set.immortal': 'Je ne peux pas mourir (entraînement)', 'set.immortalBots': 'Les bots ne meurent pas', 'set.timeline': 'Afficher la frise', 'set.fps': 'Afficher les images par seconde',
    'set.help': 'Les mêmes réglages que dans le jeu : ce que tu y changes se retrouve ici.',
  },
});

addTexts({
  de: {
    'play.title': 'Im Browser spielen',
    'play.lead': 'Wähle einen Kampf, eine Phase und einen Platz. Der Simulator öffnet sich in einem neuen Tab und liest das Pack des Kampfes von dieser Website; wenn du ihn beendest, schließt sich der Tab.',
    'play.fight': 'Kampf', 'play.fight.pick': 'Kampf', 'play.phase': 'Phase', 'play.start': 'Start ab', 'play.strat': 'Strategie',
    'play.role': 'Dein Platz', 'play.spectate': 'Zuschauen', 'play.launch': 'Start',
    'play.session': 'Sitzung', 'play.mode.solo': 'Solo', 'play.mode.host': 'Sitzung erstellen', 'play.mode.join': 'Beitreten',
    'play.join.content': 'Inhalt', 'play.join.full': 'Vollständiges Pack (privat)', 'play.join.public': 'Öffentliches Pack (kostenlos)',
    'play.help.solo': 'Du und sieben Bots. Außer dem Download des Packs verlässt nichts diesen Computer.',
    'play.help.host': 'Du bist der Host: Das Spiel zeigt einen Sitzungscode, den du deiner Gruppe gibst. Die anderen Plätze sind Bots, bis jemand sie übernimmt.',
    'play.help.join': 'Gib den Code deines Hosts ein oder füge den Einladungslink ein. Die Sitzung bestimmt Kampf, Phase und Pack-Version: Der Simulator lädt die passende herunter.',
    'play.nick': 'Spitzname (2 bis 20 Zeichen)', 'play.code': 'Sitzungscode oder Einladungslink',
    'play.go.solo': 'Starten', 'play.go.host': 'Erstellen und starten', 'play.go.join': 'Beitreten',
    'play.need.nick': 'Ein Spitzname mit 2 bis 20 Zeichen wird benötigt.', 'play.need.code': 'Ein Sitzungscode wird benötigt.',
    'play.webgpu': 'Benötigt einen Browser mit WebGPU (aktuelles Chrome oder Edge auf dem Desktop). Beim ersten Laden werden das Programm (etwa 16 MB) und dann die Teile des Packs geladen, die die Phase braucht.',
    'play.nopack': 'Für diesen Kampf ist kein Pack-Archiv verfügbar. Erstelle es (xivsim-cli pack build) und prüfe site/site.toml.',
    'play.nowasm': 'Der Browser-Build fehlt (web/pkg). Führe tools\\build-web.ps1 aus.',
    'play.pack': 'Pack: {name}, {size}', 'play.pack.public': ' (öffentlich: ohne Spieldateien)',
    'play.mech': 'Mechanik: ', 'play.from': 'Ab: ',
    'play.settings': 'Spieleinstellungen', 'play.pack.pick': 'Pack', 'play.pack.kind.full': 'Vollständig (Spieldateien)', 'play.pack.kind.public': 'Öffentlich (ohne Spieldateien)',
    'set.theme': 'Oberfläche', 'set.theme.ffxiv': 'FFXIV', 'set.theme.strike': 'Strike', 'set.scale': 'Größe der Oberfläche',
    'set.quality': 'Grafik', 'set.quality.0': 'Niedrig', 'set.quality.1': 'Mittel', 'set.quality.2': 'Hoch',
    'set.decor': 'Umgebung', 'set.decor.full': 'Ganzer Raum', 'set.decor.arena': 'Nur der Arenaboden',
    'set.plate': 'Über den Spielern', 'set.plate.icon': 'Job-Symbol', 'set.plate.role': 'Rolle (MT, H1…)',
    'set.immortal': 'Ich kann nicht sterben (Training)', 'set.immortalBots': 'Bots können nicht sterben', 'set.timeline': 'Zeitleiste anzeigen', 'set.fps': 'Bildrate anzeigen',
    'set.help': 'Dieselben Einstellungen wie im Spiel: Was du dort änderst, erscheint hier.',
  },
  ja: {
    'play.title': 'ブラウザでプレイ',
    'play.lead': '戦闘、フェーズ、担当の席を選んでください。シミュレーターは新しいタブで開き、このサイトから戦闘パックを読み込みます。タブを閉じるとシミュレーターも終了します。',
    'play.fight': '戦闘', 'play.fight.pick': '戦闘', 'play.phase': 'フェーズ', 'play.start': '開始地点', 'play.strat': '攻略',
    'play.role': 'あなたの席', 'play.spectate': '観戦', 'play.launch': '起動',
    'play.session': 'セッション', 'play.mode.solo': 'ソロ', 'play.mode.host': 'セッションを作成', 'play.mode.join': '参加',
    'play.join.content': 'コンテンツ', 'play.join.full': '完全版パック（非公開）', 'play.join.public': '公開版パック（無料）',
    'play.help.solo': 'あなたと7体のボットです。パックのダウンロード以外、このコンピューターから何も送信されません。',
    'play.help.host': 'あなたがホストです。ゲーム画面にセッションコードが表示されるので、グループに伝えてください。誰かが席につくまで、他の席はボットになります。',
    'play.help.join': 'ホストから受け取ったコードを入力するか、招待リンクを貼り付けてください。戦闘、フェーズ、パックの版はセッションが決め、シミュレーターが適切なものをダウンロードします。',
    'play.nick': 'ニックネーム（2〜20文字）', 'play.code': 'セッションコードまたは招待リンク',
    'play.go.solo': '開始', 'play.go.host': '作成して開始', 'play.go.join': '参加',
    'play.need.nick': '2〜20文字のニックネームを入力してください。', 'play.need.code': 'セッションコードを入力してください。',
    'play.webgpu': 'WebGPU対応のブラウザが必要です（デスクトップの最新版 Chrome または Edge）。初回の読み込みでプログラム（約16 MB）と、フェーズに必要なパックの一部をダウンロードします。',
    'play.nopack': 'この戦闘のパックアーカイブが配信されていません。xivsim-cli pack build で作成し、site/site.toml を確認してください。',
    'play.nowasm': 'ブラウザ版のビルド（web/pkg）がありません。tools\\build-web.ps1 を実行してください。',
    'play.pack': 'パック: {name}、{size}', 'play.pack.public': '（公開版: ゲームのファイルを含みません）',
    'play.mech': 'メカニクス: ', 'play.from': '開始: ',
    'play.settings': 'ゲームの設定', 'play.pack.pick': 'パック', 'play.pack.kind.full': '完全版（ゲームのファイル付き）', 'play.pack.kind.public': '公開版（ゲームのファイルなし）',
    'set.theme': 'インターフェース', 'set.theme.ffxiv': 'FFXIV', 'set.theme.strike': 'Strike', 'set.scale': 'インターフェースの大きさ',
    'set.quality': 'グラフィック', 'set.quality.0': '低', 'set.quality.1': '中', 'set.quality.2': '高',
    'set.decor': '背景', 'set.decor.full': '部屋全体', 'set.decor.arena': 'アリーナの床のみ',
    'set.plate': 'プレイヤーの上の表示', 'set.plate.icon': 'ジョブアイコン', 'set.plate.role': '役割（MT、H1…）',
    'set.immortal': '死なない（練習用）', 'set.immortalBots': 'ボットは死なない', 'set.timeline': 'タイムラインを表示', 'set.fps': 'フレームレートを表示',
    'set.help': 'ゲーム内と同じ設定です。ここで変えた内容はゲームにも反映されます。',
  },
});

const $ = (id) => document.getElementById(id);
const store = (k, v) => (v === undefined ? localStorage.getItem('xivsim.site.' + k) : localStorage.setItem('xivsim.site.' + k, v));
const state = { fight: null, phase: null, role: store('role') || 'm1', mode: ['solo', 'host', 'join'].includes(store('mode')) ? store('mode') : 'solo', joinPack: store('joinpack') === 'public' ? 'public' : 'full' };
let index = [];
let info = null;
let data = null;

function seg(el, items, current, onPick) {
  el.innerHTML = items.map((i) => `<button type="button" class="${i.cls || ''}" data-v="${esc(i.value)}" aria-pressed="${i.value === current}">${esc(i.label)}</button>`).join('');
  for (const b of el.querySelectorAll('button')) b.addEventListener('click', () => onPick(b.dataset.v));
}

/** The packs of a fight, the full one (game files) first: it is the default whenever the site has one. Not its audio archive
 *  (`audio: true`: the sound, read by the simulator beside or after the fight's archive, never a fight to launch). */
const packsOf = (fightId) => info.packs.filter((p) => p.fight === fightId && !p.audio).sort((a, b) => !!a.public - !!b.public);
/** The pack picked for a fight: the one in the list, else the first (the full one on the private site). */
function packOf(fightId) {
  return packsOf(fightId).find((p) => p.name === $('pack').value) || packsOf(fightId)[0] || null;
}

function renderPack() {
  const p = packOf(state.fight);
  $('pack-line').textContent = p ? t('play.pack', { name: p.name, size: fmtSize(p.size) }) + (p.public ? t('play.pack.public') : '') + '.' : '';
  $('problem').innerHTML = p ? '' : `<p class="note warn">${esc(t('play.nopack'))}</p>`;
  $('go').disabled = state.mode !== 'join' && !p;
  renderSettings();
  updateStage();
}

// The settings of the game itself (crates/app/src/ui/settings.rs): the browser build reads them from this key of the
// same origin, so what is picked here is what the game starts with, and the other way round.
const SETTINGS_KEY = 'xivsim.ui';
const settings = () => { try { return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}; } catch (_) { return {}; } };

function saveSetting(key, value) {
  const s = settings();
  s[key] = value;
  s.scale_v ??= 1; // the scale is already in the current unit: no migration
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

/** The choices of a setting, [value, label], and what the game uses when nothing is saved. */
function choices(key) {
  const full = packOf(state.fight)?.public === false;
  switch (key) {
    case 'theme': return { list: [...(full ? [['ffxiv', t('set.theme.ffxiv')]] : []), ['strike', t('set.theme.strike')]], def: full ? 'ffxiv' : 'strike' };
    case 'scale': return { list: [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((v) => [v, `${v * 100} %`]), def: 1 };
    case 'quality': return { list: [0, 1, 2].map((v) => [v, t('set.quality.' + v)]), def: 2 };
    case 'decor_arena': return { list: [[false, t('set.decor.full')], [true, t('set.decor.arena')]], def: false };
    case 'plate_role': return { list: [[false, t('set.plate.icon')], [true, t('set.plate.role')]], def: false };
    default: return { list: null, def: key === 'timeline_shown' };
  }
}

function renderSettings() {
  for (const el of document.querySelectorAll('[data-set]')) {
    const key = el.dataset.set;
    const { list, def } = choices(key);
    const saved = settings()[key];
    if (!list) { el.checked = saved ?? def; continue; }
    const current = list.some(([v]) => v === saved) ? saved : def;
    el.innerHTML = list.map(([v, label], i) => `<option value="${i}"${v === current ? ' selected' : ''}>${esc(label)}</option>`).join('');
  }
}

/** Writes every shown setting, so the defaults of this page (the game's interface for a full pack) hold in the game. */
function storeSettings() {
  for (const el of document.querySelectorAll('[data-set]')) {
    const { list } = choices(el.dataset.set);
    saveSetting(el.dataset.set, list ? list[+el.value][0] : el.checked);
  }
}

function renderPhase() {
  const f = index.find((x) => x.id === state.fight);
  if (!f.phases.some((p) => p.id === state.phase)) state.phase = f.phases[0]?.id;
  seg($('phase'), f.phases.map((p) => ({ value: p.id, label: 'P' + p.number })), state.phase, (v) => { state.phase = v; renderPhase(); });
  const ph = f.phases.find((p) => p.id === state.phase);
  const text = (key) => (data ? packText(data, key) : key);
  const opts = [];
  for (const s of ph?.starts || []) opts.push(`<option value="start:${esc(s.key)}">${esc(t('play.from') + text(s.label))}</option>`);
  for (const m of ph?.mechanics || []) opts.push(`<option value="mech:${esc(m.key)}">${esc(t('play.mech') + text(m.label))}</option>`);
  $('start').innerHTML = opts.join('');
}

async function renderFight() {
  const f = index.find((x) => x.id === state.fight);
  data = null;
  try { data = await loadFight(f.id); } catch (_) { /* labels fall back to their keys */ }
  $('strat').innerHTML = f.strats.map((s) => `<option value="${esc(s.key)}"${s.key === f.default_strat ? ' selected' : ''}>${esc(data ? packText(data, s.label) : s.key)}</option>`).join('');
  renderPhase();
  $('pack').innerHTML = packsOf(f.id).map((p) => `<option value="${esc(p.name)}">${esc(t(p.public ? 'play.pack.kind.public' : 'play.pack.kind.full') + ' · ' + fmtSize(p.size))}</option>`).join('');
  renderPack();
}

function renderRole() {
  const items = ROLES.map((r) => ({ value: r, label: t('role.' + r), cls: ROLE_KIND[r] }));
  items.push({ value: 'spectate', label: t('play.spectate') });
  seg($('role'), items, state.role, (v) => { state.role = v; store('role', v); renderRole(); });
}

const isPublicSite = () => info?.profile === 'public';
/** Pack content asked when joining: the public site only has the public one. */
const joinPack = () => (isPublicSite() || !info.packs.some((p) => !p.public) ? 'public' : state.joinPack);

function renderJoinPack() {
  seg($('join-pack'), [{ value: 'full', label: t('play.join.full') }, { value: 'public', label: t('play.join.public') }], joinPack(), (v) => { state.joinPack = v; store('joinpack', v); renderJoinPack(); updateStage(); });
  $('join-pack-row').hidden = state.mode !== 'join' || isPublicSite();
}

function renderMode() {
  for (const b of $('mode').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode));
  $('mode-help').textContent = t('play.help.' + state.mode);
  $('fight-panel').hidden = state.mode === 'join';
  $('nick-row').hidden = state.mode === 'solo';
  $('code-row').hidden = state.mode !== 'join';
  renderJoinPack();
  $('go').textContent = t('play.go.' + state.mode);
  $('go').disabled = state.mode === 'join' ? false : !packOf(state.fight);
  $('go-note').textContent = '';
  $('pack-line').hidden = state.mode === 'join';
  updateStage();
}

// Scene picture behind the choices: /data/lobby/<pack>-<full|public>-<room|arena>.jpg, when the file exists.
// Each address is asked once (the answer is kept); a missing file simply leaves no background.
const stageSeen = new Map();
function updateStage() {
  if (!info) return;
  const url = stageUrl();
  if (!stageSeen.has(url)) {
    stageSeen.set(url, new Promise((ok) => { const im = new Image(); im.onload = () => ok(true); im.onerror = () => ok(false); im.src = url; }));
  }
  stageSeen.get(url).then((ok) => {
    if (stageUrl() !== url) return; // the choices moved on while the picture loaded
    $('stage').style.setProperty('--stage-img', ok ? `url("${url}")` : 'none');
  });
}
/** The address updateStage would ask now (same rule, to drop a late answer). */
function stageUrl() {
  const joining = state.mode === 'join';
  const pack = joining ? 'tea' : (packOf(state.fight)?.fight || 'tea');
  const kind = isPublicSite() ? 'public' : joining ? joinPack() : (packOf(state.fight)?.public === false ? 'full' : 'public');
  return `/data/lobby/${pack}-${kind}-${settings().decor_arena ? 'arena' : 'room'}.jpg`;
}

/** The session code of what was typed or pasted: a bare code, or an invitation link carrying `join=`. */
export function codeOf(text) {
  const s = String(text || '').trim();
  const m = /[?&#]join=([A-Za-z0-9_-]+)/i.exec(s);
  return (m ? m[1] : s).toUpperCase();
}
const nickOk = (n) => n.length >= 2 && n.length <= 20;

/** The address of the game page for the current choices (options = the application's own, as URL parameters). */
export function gameUrl() {
  const nick = $('nick').value.trim();
  // no `server`: the browser build takes the session relay of the host this page comes from (net.rs default_server)
  if (state.mode === 'join') {
    const j = new URLSearchParams();
    j.set('join', codeOf($('code').value));
    j.set('nick', nick);
    j.set('packs', joinPack());
    j.set('lang', lang());
    return '/play/?' + j.toString();
  }
  const p = packOf(state.fight);
  const q = new URLSearchParams();
  q.set('pack', p.url);
  q.set('lang', lang());
  {
    const f = index.find((x) => x.id === state.fight);
    q.set('phase', String(f.phases.find((x) => x.id === state.phase).number));
    const [kind, key] = $('start').value.split(':');
    q.set(kind === 'mech' ? 'mech' : 'start', key);
    q.set('strat', $('strat').value);
    if (state.mode === 'host') { q.set('host', '1'); q.set('nick', nick); }
  }
  q.set('seat', state.role);
  // flags of the application (no value)
  const flags = [];
  if (settings().immortal_players) flags.push('immortal-players');
  if (settings().immortal_bots) flags.push('immortal-bots');
  return '/play/?' + [q.toString(), ...flags].join('&');
}

function go() {
  if (state.mode !== 'solo' && !nickOk($('nick').value.trim())) { $('go-note').textContent = t('play.need.nick'); $('nick').focus(); return; }
  if (state.mode === 'join' && !codeOf($('code').value)) { $('go-note').textContent = t('play.need.code'); $('code').focus(); return; }
  store('nick', $('nick').value.trim());
  storeSettings();
  // in a tab of its own, which "Quit" in the sim closes; in this one if the browser blocks the new tab
  const url = gameUrl();
  if (!window.open(url, '_blank')) location.href = url;
}

async function main() {
  applyTexts();
  header('play');
  try {
    [index, info] = await Promise.all([fights(), site()]);
  } catch (e) { showError($('problem'), e); return; }
  $('fight').innerHTML = index.map((f) => `<option value="${esc(f.id)}">${esc(f.names?.[lang()] || f.names?.en || f.id)}</option>`).join('');
  state.fight = index[0]?.id;
  $('fight').addEventListener('change', () => { state.fight = $('fight').value; renderFight(); });
  $('pack').addEventListener('change', renderPack);
  for (const el of document.querySelectorAll('[data-set]')) {
    el.addEventListener('change', () => { const { list } = choices(el.dataset.set); saveSetting(el.dataset.set, list ? list[+el.value][0] : el.checked); updateStage(); });
  }
  // an invitation link pasted (or typed) in the code field becomes its code
  $('code').addEventListener('input', () => { const c = codeOf($('code').value); if (c !== $('code').value) $('code').value = c; });
  // back from the game (browser history): the settings may have been changed there
  window.addEventListener('pageshow', (e) => { if (e.persisted && info) renderSettings(); });
  for (const b of $('mode').querySelectorAll('button')) b.addEventListener('click', () => { state.mode = b.dataset.mode; store('mode', state.mode); renderMode(); });
  $('nick').value = store('nick') || '';
  // settings saved by an older version of this page: the game must not keep a relay typed here once
  const saved = settings();
  if (saved.server) saveSetting('server', '');
  const join = new URLSearchParams(location.search).get('join');
  if (join) { state.mode = 'join'; $('code').value = join; }
  $('go').addEventListener('click', go);
  renderRole();
  renderMode();
  if (state.fight) await renderFight();
  fetch('/play/pkg/xivsim.js', { method: 'HEAD' }).then((r) => {
    if (!r.ok) $('problem').insertAdjacentHTML('beforeend', `<p class="note warn">${esc(t('play.nowasm'))}</p>`);
  });
}

main();
