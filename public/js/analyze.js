// Log analysis page: report link (or the sample file) -> events of the pull -> analysis.js -> who missed what.
import { addTexts, applyTexts, t, header, fights, fight as loadFight, site, packText, phaseLabel, gameName, fmtTime, esc, lang, ROLE_KIND } from './common.js';
import { analyze, guessRoles, journalPhase, playersOf, ROLES, swapSeat } from './analysis.js';
import { JOBS } from './core.js';
import { renderPull, focusFinding } from './pullview.js';
import { dropText } from './dsr-review.js';
import { statusBadge, statusTips } from './status-badge.js';
import { arenaViewBox, jobLabels, waymarkSvg } from './arena.js';
import { sampleGroups } from './samples.js';
import { supportedPulls, selectPull, selectSample, analysisLink, guideLink, reportGroups } from './analysis-source.js';
import { parseReportLink, reportFights, fetchPull, rateLimit, storedKey, saveKey, forgetKey, FFLogsError } from './fflogs.js';

addTexts({
  en: {
    'an.soon': 'Analysis coming soon: {fights}.', 'an.title': 'Analyse a pull from FF Logs','an.pagetitle': 'xivsim - log analysis', 'an.prev': 'Previous pull', 'an.next': 'Next pull', 'an.arena.label': 'Arena',
    'an.lead': 'Paste a report link. The site reads the events of the pull with your own FF Logs API key and compares them with the rules and the timeline of the fight pack: deaths, failed mechanics, mishandled debuffs, timing.',
    'an.source': 'Pull', 'an.link': 'FF Logs report link', 'an.pull': 'Pull of the report', 'an.go': 'Analyse', 'an.sample': 'Use the sample pull',
    'an.limits': 'Public reports only. FF Logs does not serve archived (old) reports nor private ones with an API key. One pull costs about 12 points of the 3,600 a key gets per hour; a pull already read is kept in this browser and costs nothing.',
    'an.key': 'Your FF Logs API key',
    'an.key.how': 'How to create one (2 minutes, free)',
    'an.key.1': 'Log in to FF Logs.',
    'an.key.2': 'Open the client management page and click "Create Client":',
    'an.key.3': 'Enter any client name (for example "xivsim"). The redirect URL is not used by this site: if the form asks for one, enter http://localhost.',
    'an.key.4': 'If the form offers a "public client" option, leave it off: this site needs the client secret.',
    'an.key.5': 'Click Create, then copy the client id and the client secret into the two fields below.',
    'an.key.doc': 'FF Logs documentation:',
    'an.key.id': 'Client id', 'an.key.secret': 'Client secret', 'an.key.remember': 'Remember on this browser',
    'an.key.save': 'Save and test', 'an.key.forget': 'Forget',
    'an.key.where': 'The key stays in this browser. It is sent only to this site\'s server, which passes it to fflogs.com to get an access token and does not store it.',
    'an.key.none': 'No key saved in this browser.', 'an.key.saved': 'A key is saved in this browser ({mode}).', 'an.key.mode.local': 'kept', 'an.key.mode.session': 'until the tab closes',
    'an.key.server': ' This server has its own key (local tests): the analysis works without yours.',
    'an.key.ok': 'The key works: {spent} of {limit} points used this hour (reset in {min} min).',
    'an.key.bad': 'FF Logs refused this key. Check the client id and the secret.', 'an.key.need': 'Enter both the client id and the secret.', 'an.key.forgotten': 'Key removed from this browser.',
    'an.err.link': 'This is not an FF Logs report link.', 'an.err.no_key': 'Enter your FF Logs API key below or choose a sample pull.',
    'an.err.auth': 'FF Logs refused the key.', 'an.err.rate': 'The key is out of points for this hour. Try again later.',
    'an.err.archived': 'This report is archived: FF Logs does not serve its events with an API key.',
    'an.err.not_found': 'Report or pull not found (private reports cannot be read with an API key).',
    'an.err.network': 'FF Logs could not be reached.', 'an.err.api': 'FF Logs answered with an error: ',
    'an.supported': 'Auto-detected fights · {fights}', 'an.guide': 'Open the {strat} guide · {where}',
    'an.err.nofight': 'This report has no supported pulls.', 'an.err.noref': 'The site data has no reference run: run site/build.py with xivsim-cli available.',
    'an.err.unsupported': 'The requested pull is missing or unsupported. Choose another pull in the list.',
    'an.err.sample': 'This example is unavailable. Choose a sample from the list.',
    'an.status.report': 'Reading the report…', 'an.status.events': 'Reading the events of the pull…', 'an.status.cached': 'Pull read from this browser\'s cache (no point spent).', 'an.status.done': 'Done.',
    'an.pick': 'There are {n} supported pulls. Choose one or click Analyse for the last one.',
    'an.kill': 'clear', 'an.wipe': 'wipe', 'an.wipe.at': 'wipe, P{p}',
    'an.sample.dsr.full': 'Full clear (P1–P7)', 'an.sample.dsr.clean': 'Clear from P2 (no deaths)',
    'an.sample.dsr.wipe1': 'Wipe in P3 (Darkdragon Dive)', 'an.sample.dsr.wipe2': 'Wipe in P6 (Wroth Flames)',
    'an.sample.dsr.enrage': 'Wipe in P7 (Morn Afah’s Edge)',
    'an.sum': '{name}, {dur}', 'an.sample.note': 'Real pull, anonymized: players are numbered and nothing names the report.', 'an.sample.pick': 'Which sample pull', 'an.sample.soon': 'Sample pulls coming soon', 'an.sample.kill': 'Clear', 'an.sample.p3': 'Wipe in P3 (Wormhole)','an.sample.p4': 'Wipe in P4',
    'an.card.deaths': 'Deaths', 'an.card.fails': 'Failed mechanics', 'an.card.checks': 'To look at', 'an.card.phase': 'Reached', 'an.card.duration': 'Duration',
    'an.col.player': 'Player', 'an.col.job': 'Job', 'an.col.seat': 'Seat', 'an.col.deaths': 'Deaths', 'an.col.fails': 'Fails', 'an.col.checks': 'To look at',
    'an.sample.dsr.note': 'Anonymized EU pull. All eight players were on EU worlds. Their meteor and dive positions match LPDU.',
    'an.seats': 'Adjust LPDU roles',
    'an.seats.help': 'Roles are estimated from jobs and the P2 Lightning Storm spread when available. Change a role to swap it with its current holder. This updates the guide, turns and positions without changing the recorded errors.',
    'an.findings': 'Deaths and errors of the whole pull', 'an.all': 'Everyone', 'an.none': 'Nothing found against the rules of the pack.',
    'an.col.time': 'Time', 'an.col.mech': 'Mechanic', 'an.col.who': 'Who', 'an.col.what': 'What',
    'an.sev.death': 'Death', 'an.sev.fail': 'Fail', 'an.sev.check': 'To look at',
    'an.f.death': 'Killed by {what}', 'an.f.death.unknown': 'Died (cause not in the log)',
    'an.f.fail_action': '{what}: the mechanic failed', 'an.f.hit': 'Hit by {what}',
    'an.f.status_hit': 'Hit by {what} while affected by {status}',
    'an.f.repeat_hit': 'Hit multiple times by {what}',
    'an.f.expired': '{what} expired before it could be cleansed',
    'an.f.targets.low': '{what}: {n} players in it, at least {min} needed', 'an.f.targets.high': '{what}: {n} players hit, at most {max}',
    'an.f.targets.range': '{what}: {n} players hit, {min} to {max} needed', 'an.f.missing': 'Missing: {who}', 'an.f.inside': 'Hit: {who}',
    'an.f.pair': 'At {what}: holds {has}, needs the one matching {need}', 'an.f.pair.none': 'no Nisi',
    'an.f.status': 'Got {what} (the clean run of the sim never gives it)', 'an.f.damage': 'Hit by {what} (absent from the clean run of the sim)',
    'an.party': 'Group', 'an.arena.none': 'Select a row to see where the group stood.', 'an.arena.nopos': 'No position in the log for this moment.',
    'an.arena.at': 'Positions within 3 s before {time}. North is up.',
    'an.unmodelled': 'In the pull but not in the sim\'s clean run',
    'an.unmodelled.help': 'Statuses and hits the reference run does not contain. Most are things the sim does not model (a vulnerability every mechanic gives); the rare ones (3 players or fewer) are also listed above as "To look at".',
    'an.unmodelled.none': 'Nothing.', 'an.col.kind': 'Kind', 'an.col.name': 'Name', 'an.col.count': 'Times', 'an.col.players': 'Players', 'an.col.phases': 'Phases',
    'an.kind.status': 'Status', 'an.kind.damage': 'Hit',
    'an.timing': 'Timing against the timeline of the pack',
    'an.timing.help': 'Each boss cast of the pull against the same cast in the reference run, after aligning each phase. A large drift usually means a draw decided the order (two casts swapped), not a mistake of the group.',
    'an.col.phase': 'Phase', 'an.col.offset': 'Starts at', 'an.col.matched': 'Casts matched', 'an.col.cast': 'Boss cast', 'an.col.ref': 'Pack', 'an.col.log': 'Pull', 'an.col.drift': 'Drift',
    'an.phase.absent': 'not reached',
    'an.positions': 'Positions against the bot of the same seat',
    'an.positions.help': 'Indicative only. FF Logs has a position only at the moment of a hit, and the bot run uses the default strat and its own draws: a group with another strat or other draws is far from the bots without being wrong.',
    'an.col.median': 'Median gap', 'an.col.worst': 'Largest gap', 'an.col.samples': 'Points', 'an.yalms': '{v} y', 'an.nopos': 'This log has no position.',
  },
  fr: {
    'an.soon': 'Analyse à venir : {fights}.', 'an.title': 'Analyser un pull depuis FF Logs','an.pagetitle': 'xivsim - analyse de log', 'an.prev': 'Pull précédent', 'an.next': 'Pull suivant', 'an.arena.label': 'Arène',
    'an.lead': 'Colle un lien de rapport. Le site lit les événements du pull avec ta propre clé d\'API FF Logs et les compare aux règles et à la frise du pack du combat : morts, mécaniques ratées, debuffs mal gérés, timing.',
    'an.source': 'Pull', 'an.link': 'Lien du rapport FF Logs', 'an.pull': 'Pull du rapport', 'an.go': 'Analyser', 'an.sample': 'Utiliser le pull d\'exemple',
    'an.limits': 'Rapports publics seulement. FF Logs ne sert ni les rapports archivés (anciens) ni les rapports privés avec une clé d\'API. Un pull coûte environ 12 points sur les 3 600 qu\'une clé reçoit par heure ; un pull déjà lu est gardé dans ce navigateur et ne coûte rien.',
    'an.key': 'Ta clé d\'API FF Logs',
    'an.key.how': 'Comment en créer une (2 minutes, gratuit)',
    'an.key.1': 'Connecte-toi à FF Logs.',
    'an.key.2': 'Ouvre la page de gestion des clients et clique sur « Create Client » :',
    'an.key.3': 'Saisis un nom de client au choix (par exemple « xivsim »). L\'URL de redirection ne sert pas à ce site : si le formulaire en demande une, mets http://localhost.',
    'an.key.4': 'Si le formulaire propose une option « public client », laisse-la décochée : ce site a besoin du secret du client.',
    'an.key.5': 'Clique sur Create, puis copie le client id et le client secret dans les deux champs ci-dessous.',
    'an.key.doc': 'Documentation FF Logs :',
    'an.key.id': 'Client id', 'an.key.secret': 'Client secret', 'an.key.remember': 'Retenir sur ce navigateur',
    'an.key.save': 'Enregistrer et tester', 'an.key.forget': 'Oublier',
    'an.key.where': 'La clé reste dans ce navigateur. Elle n\'est envoyée qu\'au serveur de ce site, qui la transmet à fflogs.com pour obtenir un jeton d\'accès et ne la stocke pas.',
    'an.key.none': 'Aucune clé enregistrée dans ce navigateur.', 'an.key.saved': 'Une clé est enregistrée dans ce navigateur ({mode}).', 'an.key.mode.local': 'conservée', 'an.key.mode.session': 'jusqu\'à la fermeture de l\'onglet',
    'an.key.server': ' Ce serveur a sa propre clé (tests en local) : l\'analyse marche sans la tienne.',
    'an.key.ok': 'La clé fonctionne : {spent} points utilisés sur {limit} cette heure (remise à zéro dans {min} min).',
    'an.key.bad': 'FF Logs a refusé cette clé. Vérifie le client id et le secret.', 'an.key.need': 'Saisis le client id et le secret.', 'an.key.forgotten': 'Clé retirée de ce navigateur.',
    'an.err.link': 'Ce n\'est pas un lien de rapport FF Logs.', 'an.err.no_key': 'Renseigne ta clé d’API FF Logs ci-dessous ou choisis un pull d’exemple.',
    'an.err.auth': 'FF Logs a refusé la clé.', 'an.err.rate': 'La clé n\'a plus de points pour cette heure. Réessaie plus tard.',
    'an.err.archived': 'Ce rapport est archivé : FF Logs ne sert pas ses événements avec une clé d\'API.',
    'an.err.not_found': 'Rapport ou pull introuvable (un rapport privé ne se lit pas avec une clé d\'API).',
    'an.err.network': 'Impossible de joindre FF Logs.', 'an.err.api': 'FF Logs a répondu par une erreur : ',
    'an.supported': 'Combats détectés automatiquement · {fights}', 'an.guide': 'Voir la strat {strat} · {where}',
    'an.err.nofight': 'Ce rapport ne contient aucun pull pris en charge.', 'an.err.noref': 'Les données du site n\'ont pas de run de référence : lance site/build.py avec xivsim-cli disponible.',
    'an.err.unsupported': 'Ce pull est introuvable ou son combat n’est pas pris en charge. Choisis un autre pull dans la liste.',
    'an.err.sample': 'Cet exemple est indisponible. Choisis-en un dans la liste.',
    'an.status.report': 'Lecture du rapport…', 'an.status.events': 'Lecture des événements du pull…', 'an.status.cached': 'Pull lu depuis le cache de ce navigateur (aucun point dépensé).', 'an.status.done': 'Terminé.',
    'an.pick': 'Ce rapport contient {n} pulls pris en charge. Choisis-en un ou clique sur Analyser pour ouvrir le dernier.',
    'an.kill': 'clear', 'an.wipe': 'wipe', 'an.wipe.at': 'wipe, P{p}',
    'an.sample.dsr.full': 'Clear complet (P1–P7)', 'an.sample.dsr.clean': 'Clear depuis la P2 (sans mort)',
    'an.sample.dsr.wipe1': 'Wipe en P3 (Piqué du dragon sombre)', 'an.sample.dsr.wipe2': 'Wipe en P6 (Haine enflammée)',
    'an.sample.dsr.enrage': 'Wipe en P7 (Lame de Morn Afah)',
    'an.sum': '{name}, {dur}', 'an.sample.note': 'Vrai pull anonymisé : les joueurs sont numérotés et rien ne nomme le rapport.', 'an.sample.pick': 'Quel pull d\'exemple', 'an.sample.soon': 'Pulls d\'exemple à venir', 'an.sample.kill': 'Clear', 'an.sample.p3': 'Wipe en P3 (Trou de ver)','an.sample.p4': 'Wipe en P4',
    'an.card.deaths': 'Morts', 'an.card.fails': 'Mécaniques ratées', 'an.card.checks': 'À regarder', 'an.card.phase': 'Atteint', 'an.card.duration': 'Durée',
    'an.col.player': 'Joueur', 'an.col.job': 'Job', 'an.col.seat': 'Siège', 'an.col.deaths': 'Morts', 'an.col.fails': 'Ratés', 'an.col.checks': 'À regarder',
    'an.sample.dsr.note': 'Pull européen anonymisé. Les huit joueurs sont sur des mondes EU. Leurs placements aux météores et aux piqués correspondent à LPDU.',
    'an.seats': 'Ajuster les rôles LPDU',
    'an.seats.help': 'Les rôles sont estimés à partir des jobs et, si possible, de la Pluie d’éclairs en P2. Choisis un rôle pour échanger avec son titulaire. La strat, les tours de passage et les positions se mettent à jour. Les erreurs relevées restent les mêmes.',
    'an.findings': 'Morts et erreurs de tout le pull', 'an.all': 'Tout le monde', 'an.none': 'Rien trouvé contre les règles du pack.',
    'an.col.time': 'Temps', 'an.col.mech': 'Mécanique', 'an.col.who': 'Qui', 'an.col.what': 'Quoi',
    'an.sev.death': 'Mort', 'an.sev.fail': 'Raté', 'an.sev.check': 'À regarder',
    'an.f.death': 'Tué par {what}', 'an.f.death.unknown': 'Mort (cause absente du log)',
    'an.f.fail_action': '{what} : la mécanique a échoué', 'an.f.hit': 'Touché par {what}',
    'an.f.status_hit': 'Touché par {what} sous l’effet de {status}',
    'an.f.repeat_hit': 'Touché plusieurs fois par {what}',
    'an.f.expired': '{what} a expiré avant d’être dissipé',
    'an.f.targets.low': '{what} : {n} joueurs dedans, il en faut au moins {min}', 'an.f.targets.high': '{what} : {n} joueurs touchés, {max} au plus',
    'an.f.targets.range': '{what} : {n} joueurs touchés, il en faut {min} à {max}', 'an.f.missing': 'Manque : {who}', 'an.f.inside': 'Touchés : {who}',
    'an.f.pair': 'À {what} : tient {has}, il faut celui qui correspond à {need}', 'an.f.pair.none': 'aucun Nisi',
    'an.f.status': 'A reçu {what} (le run propre du sim ne le donne jamais)', 'an.f.damage': 'Touché par {what} (absent du run propre du sim)',
    'an.party': 'Groupe', 'an.arena.none': 'Sélectionne une ligne pour voir où se tenait le groupe.', 'an.arena.nopos': 'Aucune position dans le log pour ce moment.',
    'an.arena.at': 'Positions dans les 3 s avant {time}. Le nord est en haut.',
    'an.unmodelled': 'Dans le pull mais pas dans le run propre du sim',
    'an.unmodelled.help': 'Statuts et coups absents du run de référence. La plupart sont des choses que le sim ne modélise pas (une vulnérabilité que chaque mécanique donne) ; les rares (3 joueurs ou moins) figurent aussi plus haut en « À regarder ».',
    'an.unmodelled.none': 'Rien.', 'an.col.kind': 'Type', 'an.col.name': 'Nom', 'an.col.count': 'Fois', 'an.col.players': 'Joueurs', 'an.col.phases': 'Phases',
    'an.kind.status': 'Statut', 'an.kind.damage': 'Coup',
    'an.timing': 'Timing par rapport à la frise du pack',
    'an.timing.help': 'Chaque cast du boss dans le pull face au même cast du run de référence, après alignement de chaque phase. Un gros écart vient en général d\'un tirage qui décide de l\'ordre (deux casts échangés), pas d\'une erreur du groupe.',
    'an.col.phase': 'Phase', 'an.col.offset': 'Commence à', 'an.col.matched': 'Casts retrouvés', 'an.col.cast': 'Cast du boss', 'an.col.ref': 'Pack', 'an.col.log': 'Pull', 'an.col.drift': 'Écart',
    'an.phase.absent': 'non atteinte',
    'an.positions': 'Positions par rapport au bot du même siège',
    'an.positions.help': 'Indicatif seulement. FF Logs n\'a une position qu\'au moment d\'un coup, et le run des bots utilise la strat par défaut et ses propres tirages : un groupe avec une autre strat ou d\'autres tirages est loin des bots sans avoir tort.',
    'an.col.median': 'Écart médian', 'an.col.worst': 'Plus grand écart', 'an.col.samples': 'Points', 'an.yalms': '{v} y', 'an.nopos': 'Ce log ne contient aucune position.',
  },
});

addTexts({
  de: {
    'an.soon': 'Analyse folgt: {fights}.', 'an.title': 'Einen Pull aus FF Logs analysieren','an.pagetitle': 'xivsim - Loganalyse', 'an.prev': 'Vorheriger Pull', 'an.next': 'Nächster Pull', 'an.arena.label': 'Arena',
    'an.lead': 'Füge einen Berichtslink ein. Die Website liest die Ereignisse des Pulls mit deinem eigenen FF-Logs-API-Schlüssel und vergleicht sie mit den Regeln und der Zeitleiste des Kampfpacks: Tode, misslungene Mechaniken, falsch behandelte Debuffs, Timing.',
    'an.source': 'Pull', 'an.link': 'Link zum FF-Logs-Bericht', 'an.pull': 'Pull des Berichts', 'an.go': 'Analysieren', 'an.sample': 'Beispiel-Pull verwenden',
    'an.limits': 'Nur öffentliche Berichte. FF Logs liefert weder archivierte (alte) Berichte noch private Berichte mit einem API-Schlüssel. Ein Pull kostet etwa 12 der 3.600 Punkte, die ein Schlüssel pro Stunde erhält; ein bereits gelesener Pull wird in diesem Browser gespeichert und kostet nichts.',
    'an.key': 'Dein FF-Logs-API-Schlüssel',
    'an.key.how': 'So erstellst du einen (2 Minuten, kostenlos)',
    'an.key.1': 'Melde dich bei FF Logs an.',
    'an.key.2': 'Öffne die Seite zur Client-Verwaltung und klicke auf „Create Client“:',
    'an.key.3': 'Gib einen beliebigen Clientnamen ein (zum Beispiel „xivsim“). Die Weiterleitungs-URL nutzt diese Website nicht: Verlangt das Formular eine, gib http://localhost ein.',
    'an.key.4': 'Bietet das Formular die Option „public client“ an, lass sie deaktiviert: Diese Website braucht das Client-Secret.',
    'an.key.5': 'Klicke auf Create und kopiere Client-ID und Client-Secret in die beiden Felder unten.',
    'an.key.doc': 'Dokumentation von FF Logs:',
    'an.key.id': 'Client-ID', 'an.key.secret': 'Client-Secret', 'an.key.remember': 'In diesem Browser merken',
    'an.key.save': 'Speichern und testen', 'an.key.forget': 'Vergessen',
    'an.key.where': 'Der Schlüssel bleibt in diesem Browser. Er wird nur an den Server dieser Website gesendet, der ihn an fflogs.com weitergibt, um ein Zugriffstoken zu holen; gespeichert wird er nicht.',
    'an.key.none': 'Kein Schlüssel in diesem Browser gespeichert.', 'an.key.saved': 'In diesem Browser ist ein Schlüssel gespeichert ({mode}).', 'an.key.mode.local': 'behalten', 'an.key.mode.session': 'bis der Tab geschlossen wird',
    'an.key.server': ' Dieser Server hat einen eigenen Schlüssel (lokale Tests): Die Analyse funktioniert auch ohne deinen.',
    'an.key.ok': 'Der Schlüssel funktioniert: {spent} von {limit} Punkten in dieser Stunde verbraucht (Zurücksetzung in {min} min).',
    'an.key.bad': 'FF Logs hat diesen Schlüssel abgelehnt. Prüfe Client-ID und Secret.', 'an.key.need': 'Gib Client-ID und Secret ein.', 'an.key.forgotten': 'Schlüssel aus diesem Browser entfernt.',
    'an.err.link': 'Das ist kein FF-Logs-Berichtslink.', 'an.err.no_key': 'Gib unten deinen FF-Logs-API-Schlüssel ein oder wähle einen Beispiel-Pull.',
    'an.err.auth': 'FF Logs hat den Schlüssel abgelehnt.', 'an.err.rate': 'Der Schlüssel hat für diese Stunde keine Punkte mehr. Versuche es später erneut.',
    'an.err.archived': 'Dieser Bericht ist archiviert: FF Logs liefert seine Ereignisse nicht mit einem API-Schlüssel.',
    'an.err.not_found': 'Bericht oder Pull nicht gefunden (private Berichte lassen sich mit einem API-Schlüssel nicht lesen).',
    'an.err.network': 'FF Logs ist nicht erreichbar.', 'an.err.api': 'FF Logs hat mit einem Fehler geantwortet: ',
    'an.supported': 'Automatisch erkannte Kämpfe · {fights}', 'an.guide': 'Zur {strat}-Strategie · {where}',
    'an.err.nofight': 'Dieser Bericht enthält keine unterstützten Pulls.', 'an.err.noref': 'Die Daten der Website enthalten keinen Referenzlauf: Starte site/build.py mit verfügbarem xivsim-cli.',
    'an.err.unsupported': 'Dieser Pull fehlt oder wird nicht unterstützt. Wähle einen anderen Pull aus der Liste.',
    'an.err.sample': 'Dieses Beispiel ist nicht verfügbar. Wähle ein Beispiel aus der Liste.',
    'an.status.report': 'Bericht wird gelesen…', 'an.status.events': 'Ereignisse des Pulls werden gelesen…', 'an.status.cached': 'Pull aus dem Cache dieses Browsers gelesen (kein Punkt verbraucht).', 'an.status.done': 'Fertig.',
    'an.pick': 'Dieser Bericht enthält {n} unterstützte Pulls. Wähle einen aus oder klicke für den letzten auf Analysieren.',
    'an.kill': 'Clear', 'an.wipe': 'Wipe', 'an.wipe.at': 'Wipe, P{p}',
    'an.sample.dsr.full': 'Vollständiger Clear (P1–P7)', 'an.sample.dsr.clean': 'Clear ab P2 (ohne Tode)',
    'an.sample.dsr.wipe1': 'Wipe in P3 (Dunkeldrachensturz)', 'an.sample.dsr.wipe2': 'Wipe in P6 (Flammender Zorn)',
    'an.sample.dsr.enrage': 'Wipe in P7 (Morn Afahs Klinge)',
    'an.sum': '{name}, {dur}', 'an.sample.note': 'Echter Pull, anonymisiert: die Spieler sind nummeriert, nichts benennt den Bericht.', 'an.sample.pick': 'Welcher Beispiel-Pull', 'an.sample.soon': 'Beispiel-Pulls folgen', 'an.sample.kill': 'Clear', 'an.sample.p3': 'Wipe in P3 (Wurmloch)','an.sample.p4': 'Wipe in P4',
    'an.card.deaths': 'Tode', 'an.card.fails': 'Misslungene Mechaniken', 'an.card.checks': 'Zu prüfen', 'an.card.phase': 'Erreicht', 'an.card.duration': 'Dauer',
    'an.col.player': 'Spieler', 'an.col.job': 'Job', 'an.col.seat': 'Platz', 'an.col.deaths': 'Tode', 'an.col.fails': 'Fehler', 'an.col.checks': 'Zu prüfen',
    'an.sample.dsr.note': 'Anonymisierter EU-Pull. Alle acht Spieler stammen von EU-Welten. Ihre Positionen bei den Meteoren und Sprüngen entsprechen LPDU.',
    'an.seats': 'LPDU-Rollen anpassen',
    'an.seats.help': 'Die Rollen werden anhand der Jobs und möglichst auch der Blitzsturm-Positionen in P2 geschätzt. Wähle eine Rolle, um mit ihrem Inhaber zu tauschen. Strategie, Reihenfolge und Positionen werden aktualisiert. Die erkannten Fehler bleiben gleich.',
    'an.findings': 'Tode und Fehler des ganzen Pulls', 'an.all': 'Alle', 'an.none': 'Nichts gegen die Regeln des Packs gefunden.',
    'an.col.time': 'Zeit', 'an.col.mech': 'Mechanik', 'an.col.who': 'Wer', 'an.col.what': 'Was',
    'an.sev.death': 'Tod', 'an.sev.fail': 'Fehler', 'an.sev.check': 'Zu prüfen',
    'an.f.death': 'Getötet durch {what}', 'an.f.death.unknown': 'Gestorben (Ursache nicht im Log)',
    'an.f.fail_action': '{what}: die Mechanik ist misslungen', 'an.f.hit': 'Getroffen von {what}',
    'an.f.status_hit': 'Unter dem Effekt von {status} von {what} getroffen',
    'an.f.repeat_hit': 'Mehrfach von {what} getroffen',
    'an.f.expired': '{what} ist vor der Entfernung abgelaufen',
    'an.f.targets.low': '{what}: {n} Spieler darin, mindestens {min} nötig', 'an.f.targets.high': '{what}: {n} Spieler getroffen, höchstens {max}',
    'an.f.targets.range': '{what}: {n} Spieler getroffen, {min} bis {max} nötig', 'an.f.missing': 'Fehlt: {who}', 'an.f.inside': 'Getroffen: {who}',
    'an.f.pair': 'Bei {what}: hat {has}, braucht den passenden {need}', 'an.f.pair.none': 'kein Nisi',
    'an.f.status': 'Hat {what} erhalten (den sauberen Lauf des Simulators gibt es nie)', 'an.f.damage': 'Getroffen von {what} (fehlt im sauberen Lauf des Simulators)',
    'an.party': 'Gruppe', 'an.arena.none': 'Wähle eine Zeile, um zu sehen, wo die Gruppe stand.', 'an.arena.nopos': 'Keine Position im Log für diesen Moment.',
    'an.arena.at': 'Positionen in den 3 s vor {time}. Norden ist oben.',
    'an.unmodelled': 'Im Pull, aber nicht im sauberen Lauf des Simulators',
    'an.unmodelled.help': 'Status und Treffer, die im Referenzlauf fehlen. Die meisten sind Dinge, die der Simulator nicht modelliert (eine Verwundbarkeit, die jede Mechanik gibt); die seltenen (3 Spieler oder weniger) stehen auch oben unter „Zu prüfen“.',
    'an.unmodelled.none': 'Nichts.', 'an.col.kind': 'Art', 'an.col.name': 'Name', 'an.col.count': 'Mal', 'an.col.players': 'Spieler', 'an.col.phases': 'Phasen',
    'an.kind.status': 'Status', 'an.kind.damage': 'Treffer',
    'an.timing': 'Timing im Vergleich zur Zeitleiste des Packs',
    'an.timing.help': 'Jeder Boss-Cast des Pulls im Vergleich zum selben Cast im Referenzlauf, nachdem jede Phase ausgerichtet wurde. Eine große Abweichung kommt meist von einer Auslosung, die die Reihenfolge bestimmt hat (zwei Casts vertauscht), nicht von einem Fehler der Gruppe.',
    'an.col.phase': 'Phase', 'an.col.offset': 'Beginnt bei', 'an.col.matched': 'Zugeordnete Casts', 'an.col.cast': 'Boss-Cast', 'an.col.ref': 'Pack', 'an.col.log': 'Pull', 'an.col.drift': 'Abweichung',
    'an.phase.absent': 'nicht erreicht',
    'an.positions': 'Positionen im Vergleich zum Bot des gleichen Platzes',
    'an.positions.help': 'Nur als Anhaltspunkt. FF Logs hat eine Position nur im Moment eines Treffers, und der Bot-Lauf nutzt die Standardstrategie und eigene Auslosungen: Eine Gruppe mit anderer Strategie oder anderen Auslosungen weicht von den Bots ab, ohne falsch zu liegen.',
    'an.col.median': 'Mittlere Abweichung', 'an.col.worst': 'Größte Abweichung', 'an.col.samples': 'Punkte', 'an.yalms': '{v} y', 'an.nopos': 'Dieser Log enthält keine Position.',
  },
  ja: {
    'an.soon': '分析は近日公開：{fights}', 'an.title': 'FF Logsのプルを分析','an.pagetitle': 'xivsim - ログ分析', 'an.prev': '前のプル', 'an.next': '次のプル', 'an.arena.label': 'アリーナ',
    'an.lead': 'レポートのリンクを貼り付けてください。サイトはあなたのFF Logs APIキーでプルのイベントを読み込み、戦闘パックのルールとタイムラインと比べます。死亡、失敗したメカニクス、誤って処理されたデバフ、タイミングを確認できます。',
    'an.source': 'プル', 'an.link': 'FF Logsレポートのリンク', 'an.pull': 'レポートのプル', 'an.go': '分析', 'an.sample': 'サンプルのプルを使う',
    'an.limits': '公開レポートのみ対応しています。FF Logsは、アーカイブ済み（古い）レポートや、APIキーでは見られない非公開レポートを提供しません。1回のプルの読み込みには、キーが1時間に受け取る3,600ポイントのうち約12ポイントを使います。一度読み込んだプルはこのブラウザに保存され、ポイントは使いません。',
    'an.key': 'あなたのFF Logs APIキー',
    'an.key.how': '作成方法（2分、無料）',
    'an.key.1': 'FF Logsにログインします。',
    'an.key.2': 'クライアント管理ページを開き、「Create Client」をクリックします:',
    'an.key.3': '任意のクライアント名を入力します（例: 「xivsim」）。このサイトはリダイレクトURLを使わないため、求められた場合は http://localhost と入力してください。',
    'an.key.4': '「public client」の選択肢がある場合はオフのままにしてください。このサイトはクライアントシークレットを必要とします。',
    'an.key.5': 'Createをクリックし、クライアントIDとクライアントシークレットを下の2つの欄にコピーします。',
    'an.key.doc': 'FF Logsのドキュメント:',
    'an.key.id': 'クライアントID', 'an.key.secret': 'クライアントシークレット', 'an.key.remember': 'このブラウザに保存する',
    'an.key.save': '保存してテスト', 'an.key.forget': '削除',
    'an.key.where': 'キーはこのブラウザに残ります。アクセストークンを取得するためにこのサイトのサーバーにのみ送られ、サーバーは fflogs.com に渡すだけで保存はしません。',
    'an.key.none': 'このブラウザにはキーが保存されていません。', 'an.key.saved': 'このブラウザにキーが保存されています（{mode}）。', 'an.key.mode.local': '保持', 'an.key.mode.session': 'タブを閉じるまで',
    'an.key.server': ' このサーバーには独自のキーがあります（ローカルテスト用）。あなたのキーがなくても分析できます。',
    'an.key.ok': 'キーは有効です。この1時間で {limit} ポイント中 {spent} ポイントを使用（{min} 分後にリセット）。',
    'an.key.bad': 'FF Logsがこのキーを拒否しました。クライアントIDとシークレットを確認してください。', 'an.key.need': 'クライアントIDとシークレットの両方を入力してください。', 'an.key.forgotten': 'このブラウザからキーを削除しました。',
    'an.err.link': 'FF Logsのレポートのリンクではありません。', 'an.err.no_key': '下の欄にFF Logs APIキーを入力するか、サンプルのプルを選択してください。',
    'an.err.auth': 'FF Logsがキーを拒否しました。', 'an.err.rate': 'このキーはこの1時間のポイントを使い切りました。後でもう一度お試しください。',
    'an.err.archived': 'このレポートはアーカイブ済みです。FF LogsはAPIキーではそのイベントを提供しません。',
    'an.err.not_found': 'レポートまたはプルが見つかりません（非公開レポートはAPIキーでは読み込めません）。',
    'an.err.network': 'FF Logsに接続できませんでした。', 'an.err.api': 'FF Logsがエラーを返しました: ',
    'an.supported': '自動判別するコンテンツ · {fights}', 'an.guide': '{strat} の攻略を見る · {where}',
    'an.err.nofight': 'このレポートには分析できるプルがありません。', 'an.err.noref': 'サイトのデータに基準となる実行データがありません。xivsim-cli を使える状態で site/build.py を実行してください。',
    'an.err.unsupported': '指定したプルが見つからないか、分析に対応していません。一覧から別のプルを選択してください。',
    'an.err.sample': 'このサンプルは利用できません。一覧から選択してください。',
    'an.status.report': 'レポートを読み込み中…', 'an.status.events': 'プルのイベントを読み込み中…', 'an.status.cached': 'このブラウザのキャッシュからプルを読み込みました（ポイントは使いません）。', 'an.status.done': '完了。',
    'an.pick': '分析可能なプルは {n} 件です。一覧から選択するか、「分析」で最後のプルを開いてください。',
    'an.kill': 'クリア', 'an.wipe': '全滅', 'an.wipe.at': '全滅、P{p}',
    'an.sample.dsr.full': 'P1からクリア（P1～P7）', 'an.sample.dsr.clean': 'P2からクリア（死亡なし）',
    'an.sample.dsr.wipe1': 'P3で全滅（ダークドラゴンダイブ）', 'an.sample.dsr.wipe2': 'P6で全滅（邪念の炎）',
    'an.sample.dsr.enrage': 'P7で全滅（騎竜剣モーン・アファー）',
    'an.sum': '{name}、{dur}', 'an.sample.note': '匿名化した実際のプルです。プレイヤーは番号表記で、レポートを特定する情報はありません。', 'an.sample.pick': 'サンプルのプルを選択', 'an.sample.soon': 'サンプルのプルは近日公開', 'an.sample.kill': 'クリア','an.sample.p3': 'P3で全滅（ワームホール）', 'an.sample.p4': 'P4で全滅',
    'an.card.deaths': '死亡', 'an.card.fails': '失敗したメカニクス', 'an.card.checks': '確認事項', 'an.card.phase': '到達', 'an.card.duration': '所要時間',
    'an.col.player': 'プレイヤー', 'an.col.job': 'ジョブ', 'an.col.seat': '席', 'an.col.deaths': '死亡', 'an.col.fails': '失敗', 'an.col.checks': '確認事項',
    'an.sample.dsr.note': '匿名化したEUのプルです。8人全員がEUワールド所属で、隕石とダイブの配置がLPDUと一致しています。',
    'an.seats': 'LPDUの担当を調整',
    'an.seats.help': 'ジョブと、記録があればP2の百雷の散開位置から担当を推定します。担当を選ぶとその人と入れ替わり、攻略ガイド、順番、位置が更新されます。ミスの判定は変わりません。',
    'an.findings': 'プル全体の死亡と失敗', 'an.all': '全員', 'an.none': 'パックのルールに照らして問題は見つかりませんでした。',
    'an.col.time': '時刻', 'an.col.mech': 'メカニクス', 'an.col.who': '誰', 'an.col.what': '内容',
    'an.sev.death': '死亡', 'an.sev.fail': '失敗', 'an.sev.check': '確認事項',
    'an.f.death': '{what} により死亡', 'an.f.death.unknown': '死亡（原因がログにありません）',
    'an.f.fail_action': '{what}: メカニクスに失敗', 'an.f.hit': '{what} を受けた',
    'an.f.status_hit': '{status} の効果中に {what} を受けた',
    'an.f.repeat_hit': '{what} を複数回受けた',
    'an.f.expired': '{what} を解除する前に時間切れになった',
    'an.f.targets.low': '{what}: 中に {n} 人、少なくとも {min} 人必要', 'an.f.targets.high': '{what}: {n} 人が被弾、最大 {max} 人',
    'an.f.targets.range': '{what}: {n} 人が被弾、{min} から {max} 人が必要', 'an.f.missing': '不足: {who}', 'an.f.inside': '被弾: {who}',
    'an.f.pair': '{what} で: {has} を持つ、{need} に合うものが必要', 'an.f.pair.none': 'Nisiなし',
    'an.f.status': '{what} を受けた（シミュレーターの正しい実行では発生しない）', 'an.f.damage': '{what} を受けた（シミュレーターの正しい実行にはない）',
    'an.party': 'グループ', 'an.arena.none': '行を選ぶと、グループの立ち位置が表示されます。', 'an.arena.nopos': 'この時点のログに位置情報がありません。',
    'an.arena.at': '{time} の 3 秒前までの位置。北が上です。',
    'an.unmodelled': 'プルにはあるが、シミュレーターの正しい実行にはないもの',
    'an.unmodelled.help': '基準の実行にないステータスとダメージです。大半はシミュレーターがモデル化していないもの（どのメカニクスでも付与される脆弱性など）です。まれなもの（3 人以下）は上の「確認事項」にも表示されます。',
    'an.unmodelled.none': 'なし。', 'an.col.kind': '種類', 'an.col.name': '名前', 'an.col.count': '回数', 'an.col.players': 'プレイヤー', 'an.col.phases': 'フェーズ',
    'an.kind.status': 'ステータス', 'an.kind.damage': 'ダメージ',
    'an.timing': 'パックのタイムラインとのタイミング比較',
    'an.timing.help': 'プル中のボスの各詠唱を、各フェーズを揃えたうえで基準の実行の同じ詠唱と比べます。大きなずれは、抽選が順番を決めた（2つの詠唱が入れ替わった）ことが多く、グループのミスではありません。',
    'an.col.phase': 'フェーズ', 'an.col.offset': '開始時刻', 'an.col.matched': '一致した詠唱', 'an.col.cast': 'ボスの詠唱', 'an.col.ref': 'パック', 'an.col.log': 'プル', 'an.col.drift': 'ずれ',
    'an.phase.absent': '未到達',
    'an.positions': '同じ席のボットと比べた位置',
    'an.positions.help': '参考程度です。FF Logsは被弾の瞬間にしか位置を持たず、ボットの実行は標準の攻略と独自の抽選を使うため、別の攻略や別の抽選のグループはボットから離れていても誤りとは限りません。',
    'an.col.median': '中央値の差', 'an.col.worst': '最大の差', 'an.col.samples': '点数', 'an.yalms': '{v} y', 'an.nopos': 'このログには位置情報がありません。',
  },
});

addTexts({
  en: { 'an.allPulls': 'All pulls', 'an.partial': 'Incomplete party', 'an.ends': 'Final phase', 'an.rewind': 'Rewind' },
  fr: { 'an.allPulls': 'Tous', 'an.partial': 'Groupe incomplet', 'an.ends': 'Dernière phase', 'an.rewind': 'Retour' },
  de: { 'an.allPulls': 'Alle Versuche', 'an.partial': 'Gruppe unvollständig', 'an.ends': 'Letzte Phase', 'an.rewind': 'Rücklauf' },
  ja: { 'an.allPulls': 'すべて', 'an.partial': '人数不足', 'an.ends': '最終到達フェーズ', 'an.rewind': '時間逆行' },
});
const $ = (id) => document.getElementById(id);
let fightData = null;   // site/data/<fight>.json
let packs = [];         // fights with known FF Logs encounter IDs in site/data/index.json
let info = null;        // /api/site
let pull = null;
let manualSeats = null;
let result = null;
let listed = null;      // { code, fights } of the report whose pulls are in the picker

const status = (text, cls = '') => { $('status').textContent = text; $('status').className = 'small ' + cls; };
const abilityOf = (id) => pull?.abilities?.find((a) => a.gameID === id)?.name;
const actionName = (aid) => (aid ? gameName(fightData, 'Action', aid, abilityOf(aid) || `#${aid}`) : '?');
const statusName = (sid) => gameName(fightData, 'Status', sid, abilityOf(1000000 + sid) || `#${sid}`);
const player = (id) => result.players.find((p) => p.id === id);
const who = (id) => {
  const p = player(id);
  if (!p) return '';
  return `<span class="role-${ROLE_KIND[p.role] || 'dps'}">${esc(p.role ? t('role.' + p.role) : '?')}</span> ${esc(p.name)}`;
};
const names = (ids) => ids.map((id) => player(id)).filter(Boolean).map((p) => `${p.role ? t('role.' + p.role) : '?'} ${p.name}`).join(', ');

function errorText(e) {
  if (e instanceof FFLogsError) return t('an.err.' + e.kind) + (e.kind === 'api' ? e.message : '');
  return String(e?.message || e);
}

// ---- key panel ----
function renderKey() {
  const k = storedKey();
  $('key-box').open = !k && !info?.fflogs_server_key;
  $('key-state').textContent = (k ? t('an.key.saved', { mode: t(k.remembered ? 'an.key.mode.local' : 'an.key.mode.session') }) : t('an.key.none')) + (info?.fflogs_server_key ? t('an.key.server') : '');
  $('key-help').open = !k && !info?.fflogs_server_key;
  $('cid').value = k ? k.id : '';
  $('csecret').value = '';
  $('csecret').placeholder = k ? '••••••••' : '';
}
async function saveAndTest() {
  const id = $('cid').value.trim();
  const secret = $('csecret').value.trim() || storedKey()?.secret || '';
  const msg = $('key-msg');
  if (!id || !secret) { msg.textContent = t('an.key.need'); msg.className = 'small warn'; return; }
  saveKey(id, secret, $('remember').checked);
  try {
    const r = await rateLimit();
    msg.textContent = t('an.key.ok', { spent: Math.round(r.pointsSpentThisHour), limit: r.limitPerHour, min: Math.ceil(r.pointsResetIn / 60) });
    msg.className = 'small ok';
  } catch (e) {
    msg.textContent = e instanceof FFLogsError && e.kind === 'auth' ? t('an.key.bad') : errorText(e);
    msg.className = 'small error';
  }
  renderKey();
}

// ---- reading a pull ----
function pullLabel(f) {
  const dur = fmtTime((f.endTime - f.startTime) / 1000);
  const end = f.kill ? t('an.kill') : (f.lastPhase ? t('an.wipe.at', { p: f.lastPhase }) : t('an.wipe')) + (typeof f.fightPercentage === 'number' ? ` ${f.fightPercentage.toFixed(1)} %` : '');
  return `#${f.id} · ${f.pack.id.toUpperCase()} · ${dur} · ${end}`;
}

function filterReport(key, selected) {
  const groups = $('report-groups');
  groups.replaceChildren();
  groups.setAttribute('aria-label', t('an.ends'));
  const mixed = new Set(listed.fights.map((f) => f.pack.id)).size > 1;
  for (const [id, rows] of [...listed.groups].sort(([a], [b]) =>
    a === 'all' ? -1 : b === 'all' ? 1 : a.localeCompare(b))) {
    const [pack, phase] = id.split('/');
    const name = id === 'all' ? t('an.allPulls') : phase === 'partial' ? t('an.partial')
      : phase === 'unknown' ? '?' : phase === 'kill' ? t('an.kill')
      : pack === 'dsr' && phase === '5' ? t('an.rewind') : 'P' + (pack === 'dsr' && +phase > 5 ? +phase - 1 : phase);
    const el = document.createElement('button');
    el.type = 'button';
    el.setAttribute('aria-pressed', String(id === key));
    el.textContent = (mixed && phase ? pack.toUpperCase() + ' · ' : '') + name + ' · ' + rows.length;
    el.addEventListener('click', () => {
      if ($('go').disabled || key === id) return;
      const current = Number($('pull').value);
      const next = rows.find((f) => f.id === current) || rows[0];
      filterReport(id, next.id);
      if (next.id !== current || $('result').hidden) openReportPull(next.id);
      else busy(false);
    });
    groups.append(el);
  }
  $('pull').replaceChildren(...listed.groups.get(key).map((f) => new Option(pullLabel(f), String(f.id))));
  if (selected != null) $('pull').value = String(selected);
}

function openReportPull(id) {
  $('link').value = `https://www.fflogs.com/reports/${listed.code}#fight=${id}`;
  go();
}

// A sample and a report must never race to replace the active pack and game names.
function busy(loading) {
  for (const el of $('report-groups').querySelectorAll('button')) el.disabled = loading;
  for (const id of ['go', 'pull', 'sample', 'sample-pick']) $(id).disabled = loading;
  $('link').readOnly = loading;
  const i = $('pull').selectedIndex;
  $('prev').disabled = loading || i <= 0;
  $('next').disabled = loading || i < 0 || i + 1 >= $('pull').options.length;
  if (!loading) $('progress').hidden = true;
}

async function readSource(load) {
  if ($('go').disabled) return;
  busy(true);
  try {
    await load();
  } catch (e) {
    $('result').hidden = true;
    status(errorText(e), 'error');
  } finally {
    busy(false);
  }
}

async function referenceFor(id) {
  const fight = await loadFight(id);
  if (!fight.reference) throw new Error(t('an.err.noref'));
  return fight;
}

function go() {
  if ($('go').disabled) return;
  const link = parseReportLink($('link').value);
  if (!link) { status(t('an.err.link'), 'error'); return; }
  return readSource(async () => {
    const fresh = listed?.code !== link.code;
    if (fresh) {
      status(t('an.status.report'));
      const rep = await reportFights(link.code);
      const mine = supportedPulls(packs, rep.fights);
      listed = { code: link.code, fights: mine, groups: reportGroups(mine) };
      filterReport('all');
      $('pull').selectedIndex = mine.length - 1;
    }
    $('fight-row').hidden = !listed.fights.length;
    const chosen = selectPull(listed.fights, link.fight, fresh ? null : Number($('pull').value));
    if (chosen.error) {
      $('pull').selectedIndex = -1;
      throw new Error(t(chosen.error));
    }
    if (chosen.pick) {
      $('result').hidden = true;
      history.replaceState(null, '', analysisLink(location, { report: link.code }));
      status(t('an.pick', { n: listed.fights.length }));
      return;
    }
    const { id: fightId, pack } = chosen.pull;
    if (![...$('pull').options].some((o) => Number(o.value) === fightId)) filterReport('all', fightId);
    $('pull').value = String(fightId);
    status(t('an.status.events'));
    const fight = await referenceFor(pack.id);
    $('progress').hidden = false;
    $('progress').value = 0;
    const p = await fetchPull(link.code, fightId, (done, total) => { $('progress').max = total; $('progress').value = done; });
    if (!pack.encounters.includes(p.fight.encounterID)) throw new Error(t('an.err.unsupported'));
    show(p, fight);
    history.replaceState(null, '', analysisLink(location, { report: link.code, fight: fightId }));
    status(p.cached ? t('an.status.cached') : t('an.status.done'), 'ok');
  });
}

/** The sample list: one group per fight, "coming soon" for a fight that has none yet. */
function renderSamples(list, groups) {
  $('sample-pick').innerHTML = groups.map((g) => {
    const f = list.find((x) => x.id === g.id);
    const options = g.samples.map((s) => `<option value="${esc(s.file)}" data-fight="${esc(g.id)}">${esc(g.id.toUpperCase())} · ${esc(t(s.label))}</option>`).join('')
      || `<option disabled>${esc(t('an.sample.soon'))}</option>`;
    return `<optgroup label="${esc(f.names?.[lang()] || f.names?.en || f.id)}">${options}</optgroup>`;
  }).join('');
  const requested = new URLSearchParams(location.search).get('encounter');
  const first = groups.find((g) => g.id === requested)?.samples[0] ?? selectSample(groups);
  $('sample').hidden = $('sample-pick').hidden = !first;
  if (first) $('sample-pick').value = first.file;
}

function useSample(query = null) {
  return readSource(async () => {
    const option = $('sample-pick').selectedOptions[0];
    if (!option?.dataset.fight) throw new Error(t('an.err.sample'));
    status(t('an.status.events'));
    const r = await fetch(`/sample/${encodeURIComponent(option.value)}.json`);
    if (!r.ok) throw new Error(t('an.err.sample'));
    const sample = await r.json();
    const fight = await referenceFor(option.dataset.fight);
    const phase = fight.id === 'dsr' && query && fight.phases.find((p) => p.id === query.get('phase'));
    const mech = phase && phase.mechanics.find((m) => m.key === query.get('mech'));
    const focus = mech ? { phase: phase.id, mech: mech.key, role: ROLES.includes(query.get('role')) ? query.get('role') : null } : null;
    show(sample, fight, focus);
    $('fight-row').hidden = true;
    history.replaceState(null, '', analysisLink(location, { sample: option.value, ...focus }));
    status(t('an.status.done'), 'ok');
  });
}

function show(p, fight, focus) {
  const first = $('result').hidden;
  // the same eight players keep the seats the user gave them from one pull to the next
  // (the samples all number their players from 1: their seats are guessed each time)
  const players = playersOf(p);
  const same = !p.meta?.sample && fightData?.id === fight.id && pull && manualSeats && p.meta?.code === pull.meta?.code
    && players.length === Object.keys(manualSeats).length && players.every((a) => manualSeats[a.id]);
  if (!same) manualSeats = null;
  result = analyze(p, fight, manualSeats || guessRoles(p));
  fightData = fight;
  pull = p;
  const strats = document.querySelector('a[data-nav="strats"]');
  if (strats) {
    const url = new URL(strats.href);
    url.searchParams.set('fight', fight.id);
    strats.href = url;
  }
  renderSeats();
  render(focus);
  $('result').hidden = false;
  if (first) $('result').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}

// ---- rendering ----
function renderSeats() {
  const box = $('seat-box');
  box.hidden = fightData.id !== 'dsr' || !result.players.length;
  box.open = false;
  $('seats').replaceChildren();
  if (box.hidden) return;
  for (const p of result.players) {
    const label = document.createElement('label');
    const name = document.createElement('span');
    name.textContent = [JOBS[p.job] || p.job, p.name].join(' · ');
    const select = document.createElement('select');
    select.dataset.player = p.id;
    for (const role of ROLES) select.add(new Option(t('role.' + role), role, false, role === p.role));
    select.addEventListener('change', () => {
      manualSeats = swapSeat(result.roles, p.id, select.value);
      for (const input of $('seats').querySelectorAll('select')) input.value = manualSeats[input.dataset.player];
      // The verdicts do not depend on seats. Keep the selected finding and replay moment.
      const current = $('findings').querySelector('[aria-selected="true"]')?.dataset.i;
      const expanded = $('others').open;
      result = analyze(pull, fightData, manualSeats);
      render();
      $('others').open = expanded;
      if (current != null) {
        $('findings').querySelector('[data-i="' + current + '"]')?.setAttribute('aria-selected', 'true');
        renderArena(result.findings[Number(current)]);
      }
    });
    label.append(name, select);
    $('seats').append(label);
  }
}

function describe(f) {
  const badge = (sid) => statusBadge(sid, statusName(sid)) || esc(statusName(sid));
  const what = f.kind === 'status' ? badge(f.sid) : `<b>${esc(actionName(f.aid))}</b>`;
  const fill = (key, vars = {}) => esc(t(key, vars)).replace(/\{(what|status|has|need)\}/g, (_, field) => {
    if (field === 'what') return what;
    if (field === 'has' && !f.has) return esc(t('an.f.pair.none'));
    return badge(field === 'status' ? f.sid : f[field]);
  });
  switch (f.kind) {
    case 'tower_placement': return esc(dropText(f.placement));
    case 'death': return f.aid ? fill('an.f.death') : esc(t('an.f.death.unknown'));
    case 'fail_action': return fill('an.f.fail_action') + (f.targets?.length ? `<br><span class="small muted">${esc(t('an.f.inside', { who: names(f.targets) }))}</span>` : '');
    case 'hit': return fill('an.f.hit');
    case 'status_hit': return fill('an.f.status_hit');
    case 'repeat_hit': return fill('an.f.repeat_hit');
    case 'targets': {
      const key = f.min !== null && f.max !== null && f.min !== f.max ? 'an.f.targets.range' : (f.min !== null && f.count < f.min ? 'an.f.targets.low' : 'an.f.targets.high');
      const extra = f.missing?.length ? t('an.f.missing', { who: names(f.missing) }) : t('an.f.inside', { who: names(f.targets || []) });
      return fill(key, { n: f.count, min: f.min, max: f.max }) + `<br><span class="small muted">${esc(extra)}</span>`;
    }
    case 'status_pair': return fill('an.f.pair');
    case 'status': return fill(f.expired ? 'an.f.expired' : 'an.f.status');
    case 'damage': return fill('an.f.damage');
    default: return esc(f.kind);
  }
}

function concerns(f, id) {
  return f.player === id || (f.missing || []).includes(id) || (f.player == null && (f.targets || []).includes(id));
}

function renderArena(f) {
  const svg = $('arena');
  const phase = journalPhase(fightData, f?.phase ?? result.summary.lastPhase) ?? fightData.phases[0];
  svg.setAttribute('viewBox', arenaViewBox(phase?.arena));
  let s = waymarkSvg(fightData, phase, fightData.reference?.strat);
  const party = f?.party || [];
  const labels = fightData.id === 'dsr' && jobLabels(party.map((m) => ({ id: m.player, at: m.at })), phase.arena);
  let names = '';
  for (const m of party) {
    const p = player(m.player);
    const hot = f && concerns(f, m.player);
    const kind = ROLE_KIND[p?.role] || 'dps';
    s += `<circle cx="${m.at[0]}" cy="${m.at[1]}" r="${hot ? 1.5 : 1.1}" fill="var(--${kind})" opacity="${hot ? 1 : 0.6}" stroke="${hot ? 'var(--text)' : 'none'}" stroke-width="0.3"/>`;
    const label = labels ? labels.get(m.player) : [m.at[0], m.at[1] - 2.3];
    if (!label) continue;
    const [x, y] = label;
    if (labels && Math.hypot(x - m.at[0], y - m.at[1]) > 2.5) {
      s += `<line x1="${m.at[0]}" y1="${m.at[1]}" x2="${x}" y2="${y}" stroke="var(--${kind})" stroke-width="0.15"/>`;
    }
    names += `<text x="${x}" y="${y + 0.5}" text-anchor="middle" font-size="1.7" fill="var(--text)" stroke="var(--panel)" stroke-width="0.4" paint-order="stroke">${esc(p?.role ? t('role.' + p.role) : '')}</text>`;
  }
  svg.innerHTML = s + names;
  $('arena-note').textContent = !f ? t('an.arena.none') : (party.length ? t('an.arena.at', { time: fmtTime(f.t, 1) }) : t('an.arena.nopos'));
  const guide = $('arena-guide');
  guide.hidden = !f?.phase;
  if (!guide.hidden) {
    guide.href = guideLink(location, fightData, phase, f.mech, player(f.player)?.role, f);
    const where = [phaseLabel(fightData, phase), packText(fightData, f.mechLabel)].filter(Boolean).join(' · ');
    guide.textContent = t('an.guide', { strat: fightData.reference.strat.toUpperCase(), where });
  }
}

// Only what broke the pull: deaths and broken rules of the pack. The mechanics have their own views above.
function render(focus) {
  const s = result.summary;
  const reached = phaseLabel(fightData, journalPhase(fightData, s.lastPhase));
  $('sum-strat').textContent = fightData.reference.strat.toUpperCase();
  $('sum-outcome').textContent = fightData.id === 'dsr' ? t('dsr.counts', s) : '';
  $('partial-note').hidden = result.players.length >= 8;
  $('partial-note').textContent = t('dsr.partial', { n: result.players.length });
  $('h-sum').textContent = t('an.sum', { name: pull.fight.name || fightData.id.toUpperCase(), dur: fmtTime(s.duration) }) + ` (${s.kill ? t('an.kill') : [t('an.wipe'), reached].filter(Boolean).join(' ')})`;
  $('sample-note').hidden = !pull.meta?.sample;
  $('sample-note').textContent = t(fightData.id === 'dsr' ? 'an.sample.dsr.note' : 'an.sample.note');
  renderPull($('p4'), { pull, fight: fightData, result, focus });

  const rows = result.findings.map((f, i) => ({ f, i })).filter(({ f }) => f.sev !== 'check');
  $('h-find').textContent = `${t('an.findings')} (${rows.length})`;
  $('findings').innerHTML = rows.length
    ? `<thead><tr><th>${esc(t('an.col.time'))}</th><th>${esc(t('an.col.mech'))}</th><th></th><th>${esc(t('an.col.who'))}</th><th>${esc(t('an.col.what'))}</th></tr></thead><tbody>`
      + rows.map(({ f, i }) => `<tr class="pick" tabindex="0" data-i="${i}" aria-selected="false"><td class="mono">${fmtTime(f.t, 1)}</td>`
        + `<td>${esc([phaseLabel(fightData, journalPhase(fightData, f.phase)), packText(fightData, f.mechLabel)].filter(Boolean).join(' '))}</td>`
        + `<td><span class="tag ${f.sev}">${esc(t('an.sev.' + f.sev))}</span></td>`
        + `<td>${f.player != null ? who(f.player) : `<span class="muted">${esc(t('an.party'))}</span>`}</td><td>${describe(f)}</td></tr>`).join('') + '</tbody>'
    : `<tbody><tr><td class="ok">${esc(t('an.none'))}</td></tr></tbody>`;
  statusTips($('findings'));
  const selectable = $('findings').querySelectorAll('tr.pick');
  for (const tr of selectable) {
    const finding = result.findings[Number(tr.dataset.i)];
    const pick = () => {
      for (const row of selectable) row.setAttribute('aria-selected', String(row === tr));
      renderArena(finding);
      focusFinding(finding);
    };
    tr.addEventListener('click', pick);
    tr.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
  }
  renderArena(null);
  // Show wipe causes immediately, including when there is no mechanic view.
  $('others').open = $('p4').hidden || (!s.kill && rows.length > 0);
}

async function main() {
  applyTexts();
  header('analyze');
  let groups;
  try {
    const [list, siteInfo] = await Promise.all([fights(), site()]);
    info = siteInfo;
    packs = list.filter((f) => f.encounters?.length);
    $('supported').hidden = !packs.length;
    $('supported').textContent = t('an.supported', { fights: packs.map((f) => f.id.toUpperCase()).join(' · ') });
    const soon = list.filter((f) => !f.encounters?.length).map((f) => f.names?.[lang()] || f.names?.en || f.id);
    $('soon').hidden = !soon.length;
    $('soon').textContent = t('an.soon', { fights: soon.join(', ') });
    groups = sampleGroups(list);
    renderSamples(list, groups);
  } catch (e) { status(errorText(e), 'error'); return; }
  renderKey();
  busy(false);
  $('go').addEventListener('click', go);
  $('link').addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  $('link').addEventListener('input', () => { $('fight-row').hidden = true; listed = null; });
  $('pull').addEventListener('change', () => openReportPull($('pull').value));
  for (const [button, by] of [['prev', -1], ['next', 1]]) {
    $(button).addEventListener('click', () => {
      const i = $('pull').selectedIndex + by;
      if (i >= 0 && i < $('pull').options.length && !$('go').disabled) openReportPull($('pull').options[i].value);
    });
  }
  $('sample').addEventListener('click', () => useSample());
  $('sample-pick').addEventListener('change', () => useSample());
  $('key-save').addEventListener('click', saveAndTest);
  $('key-forget').addEventListener('click', () => { forgetKey(); renderKey(); $('key-msg').textContent = t('an.key.forgotten'); $('key-msg').className = 'small'; });
  const q = new URLSearchParams(location.search);
  if (q.has('sample')) {
    const sample = selectSample(groups, q.get('sample'));
    if (sample) {
      $('sample-pick').value = sample.file;
      useSample(q);
    } else status(t('an.err.sample'), 'error');
  } else if (q.get('report')) {
    const requested = q.get('fight') || new URLSearchParams(location.hash.slice(1)).get('fight');
    $('link').value = `https://www.fflogs.com/reports/${q.get('report')}${requested ? '#fight=' + requested : ''}`;
    go();
  }
  document.title = t('an.pagetitle');
}

main();
