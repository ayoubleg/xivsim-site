# Site web (`site/`)

Le site privé de xivsim : jouer au sim dans le navigateur, télécharger le programme et les packs, voir les strats,
analyser un pull FF Logs. Statique (HTML + modules ES, sans build ni dépendance), servi en local par un petit serveur
Python (bibliothèque standard seulement). La version en ligne partage le Worker Cloudflare du simulateur
et du relais de sessions. Voir [le plan de déploiement](deploy-plan.md) et les contrôles ci-dessous.

## Lancer

```
python -I site/build.py          # packs -> site/data/<fight>.json (+ run de référence des bots)
python -I site/serve.py 8770     # http://localhost:8770/ ; --bind, --config <toml>, --verbose
python -I -m unittest discover -s site/tests     # serveur, noms du jeu, export de la page Aide
node --test site/tests/*.mjs                     # tests de l'analyse, des strats et de la page Aide
node site/tests/browser/dsr.mjs                  # parcours DSR et TEA hors ligne en Chromium headless
```

Le parcours navigateur utilise `playwright-core` de `tools/multi` ou de `PLAYWRIGHT_DIR` et un Chromium
Playwright installé. Il simule le catalogue, intercepte chaque requête et n’a besoin ni de clé ni de serveur.
Un chemin de site contenant `public/` et `data/` peut être passé en argument pour vérifier la copie à livrer.
Le test ouvre les 46 liens de replay du guide DSR et vérifie le retour à la bonne mécanique avec le rôle choisi.
Il contrôle les effectifs et les rôles affichés sur les cartes des deux combats en français, anglais, allemand et japonais.
Il reconstitue aussi un rapport local à partir des exemples anonymisés, avec des horodatages décalés et plusieurs
pages de résultats, pour tester le choix du pull, le cache et le passage de DSR à TEA.

Variables d'environnement (jamais dans un fichier ; sous Windows, la portée « User » est lue aussi) :
`XIVSIM_SITE_PASSWORD` (obligatoire en profil privé, le serveur refuse de démarrer sans),
`XIVSIM_FFLOGS_CLIENT_ID` / `XIVSIM_FFLOGS_CLIENT_SECRET` (facultatives : clé de repli pour les tests en local).

Prérequis des pages : `dist/tea.xpk` (`xivsim-cli pack build packs\tea -o dist\tea.xpk`), le build web dans `web/`
(`tools\build-web.ps1`), l'exe dans `dist/release/`. Un fichier absent est affiché « à venir ».

`build.py` construit TEA et DSR (`--fights tea,dsr`). Tous deux ont un guide LPDU et des règles d’analyse.
Le libellé « [WIP] » de DSR vient des locales du pack. Les deux pages ont besoin du journal d’un pull complet
réussi par les huit bots. Pour choisir le binaire, ajouter `--cli <chemin de xivsim-cli>`. Les deux combats
déclarent leur archive privée (`file`, derrière le verrou) et publique (`public_file`, sans `players/`).

Programmes : le simulateur est lu dans `dist/release/` (`xivsim.exe`, `xivsim`, `xivsim-macos-arm64`,
`xivsim-macos-x86_64`), les extracteurs dans `dist/extractor/<système>/`. Un fichier absent est affiché « à venir », sans
lien.

## Fichiers

| Fichier | Rôle |
|---|---|
| `site.toml`, `site.public.toml` | profil, relais par défaut, packs et téléchargements (chemins ou globs) ; aucun secret |
| `serve.py` | serveur : verrou, fichiers, plages HTTP, relais FF Logs |
| `build.py` | lit `packs/<fight>` (pack, ids, frises, strats avec héritage, waymarks, locales) et `site/analysis/<fight>.toml`, lance `xivsim-cli run --full-pull` (build le plus récent, release ou debug) et réduit son journal à un run de référence (casts, effets, statuts, positions toutes les 0,5 s). Sortie : `site/data/`, généré, non commité |
| `analysis/tea.toml`, `analysis/dsr.toml` | identifiants FF Logs et règles d’analyse issues des packs |
| `public/` | pages `index` (Jouer), `strats`, `analyze`, `download`, `docs` (Aide) ; `js/common.js` (textes en/fr, en-tête), `js/analysis.js` (analyse pure, testable sous Node), `js/fflogs.js` (client de l'API) |
| `public/js/samples.js` | la liste des pulls d'exemple par combat (un groupe par combat dans la liste de la page ; « à venir » sans exemple). Ajouter un exemple : `anonymize_pull.py <pull> <combat>-sample…`, puis une ligne ici ; le combat doit aussi avoir ses règles d'analyse |
| `public/sample/tea-sample*.json` | trois pulls d'exemple réels et anonymisés (kill, wipe au Trou de ver en P3, wipe en P4), choisis dans la liste à côté du bouton ; écrits par `tools/anonymize_pull.py <pull.json> <nom>` à partir d'un pull sauvegardé (liste blanche : acteurs renumérotés, joueurs « Player N », ni code ni titre de rapport, temps à partir de 0) |
| `public/sample/dsr-sample*.json` | cinq pulls européens anonymisés, dont un clear depuis le checkpoint sans mort ni erreur détectée. Voir la méthode de sélection ci-dessous. |

## Apparence

Le thème **strike** du sim : `public/css/site.css` reprend les jetons de `Theme::strike_xiv_dark` et `Typo::strike`
(`crates/app/src/ui/kit/theme.rs`, `ui.md`), en sombre seulement. Formes (coin coupé des panneaux, boutons inclinés)
par `corner-shape`, rectangles dans les navigateurs qui ne l'ont pas. `public/fonts/` : copies des polices libres du sim
avec leurs licences. La page du mot de passe n'a que les couleurs (les polices sont derrière le verrou).

Second thème au choix, « inspiré FFXIV » (ressemblant, pas 1:1) : `public/css/theme-ffxiv.css`, CSS pur (dégradés,
bordures, ombres) et les mêmes polices libres, aucun fichier du jeu ni image dérivée d'une capture. Tout y est scopé
`:root[data-theme="ffxiv"]` (variables et surcharges) ; strike, le défaut, n'a pas d'attribut. Le sélecteur
Strike / FFXIV de l'en-tête (`header` de `js/common.js`) écrit `localStorage["xivsim.site.theme"]`, sans rechargement ;
`js/theme.js`, script classique dans le `<head>`, pose l'attribut avant le premier affichage. Une nouvelle page prend
la feuille et ce script. Indépendant du réglage « Interface » du sim (`xivsim.ui`). La page du mot de passe a ses
propres règles en ligne (`LOGIN_PAGE` de `serve.py`, polices système). Les listes déroulantes ouvertes ne suivent le
thème que dans les navigateurs qui ont `appearance: base-select` ; ailleurs seul le champ fermé le suit.

## Langues

Sélecteur EN / FR / DE / JA. Les noms du jeu (actions, statuts, ennemis, jobs) viennent des
`packs/*/locales/game.<lang>.toml` (les mêmes fichiers que le sim), par id ; le site n'a pas de table à lui. Une
phrase qui cite un objet du jeu par son nom anglais le voit remplacé à l'affichage par le nom officiel du même id
(`js/names.js` ; repli : langue, puis anglais). Les ids qu'un vrai log contient et que le pack n'utilise pas (`[names]`
de `analysis/<fight>.toml` et les `abilities` des pulls d'exemple) sont nommés par `python -I site/tools/gen_names.py`
dans `analysis/locales/game.<lang>.toml` (XIVAPI v2, lancé à la main). Après un `gen_names.py` (celui-ci ou
`tools/names/gen_names.py`), relancer `python -I site/build.py` : `tests/test_names.py` échoue tant que les données
diffèrent des `.toml`. Un id sans nom garde le nom anglais de FF Logs.

## Routes

| Route | Sert |
|---|---|
| `/login`, `/logout` | formulaire du mot de passe (POST) |
| `/` | `site/public` |
| `/data/` | `site/data` |
| `/play/` | le dossier `web/` (page et wasm du sim) |
| `/files/<nom>` | `.xpk` et programmes de `site.toml`, liste blanche stricte, `Range` (206 / 416), `?dl=1` pour forcer le téléchargement, `ETag` |
| `/api/site` | profil, packs et téléchargements présents (taille, date, SHA-256) |
| `POST /api/fflogs` | relais vers FF Logs (jeton + requête GraphQL) |

Le sim web s'ouvre par `/play/?pack=/files/tea.xpk&lang=&phase=&start=|mech=&strat=&seat=&ui-theme=` (plus `host`, ou
`join=CODE&nick=`, `immortal-players`, `immortal-bots`). Il s'ouvre dans un nouvel onglet ; « Quitter » dans le sim
ferme cet onglet (`close_tab` de `crates/app/src/shell.rs`, retour à `/` si le navigateur refuse). Pas de `server` : le navigateur prend le relais de l'hôte qui
sert la page. Il lit le `.xpk` par plages : environ 250 requêtes pour charger P1 de TEA.

`/play/` sans paramètre ouvre l'accueil du sim (le même que l'exécutable sans argument). Le sim demande `/api/site` au
site qui sert la page et liste un pack par combat : l'archive complète (`public: false`) s'il y en a une, sinon la
publique (c'est la donnée du manifeste qui décide, pas le nom d'hôte) ; sans réponse, il retombe sur `packs/index.json`.
À l'accueil, chaque archive n'est lue que par plages (répertoire et fichiers de logique, pas `game/` ni `players/`) ; la
scène de fond lit ses fichiers à la demande, le reste au lancement. Non mesuré (pas de build wasm release).

La page « Jouer » s'ouvre sur un choix de mode, **Solo / Créer une session / Rejoindre** (Solo par défaut, dernier choix
dans `localStorage["xivsim.site.mode"]`). Le bloc du combat (combat, pack, phase, départ, strat, siège) n'existe qu'en
Solo et Créer ; les réglages restent toujours visibles. Créer demande un pseudo (2 à 20 caractères) et ajoute
`host=1&nick=` aux paramètres du Solo. Rejoindre demande pseudo et code (un lien d'invitation collé donne son `join=`) et
un seul choix, pack complet (privé) ou public (gratuit ; seul choix en profil public) : l'adresse est
`/play/?join=<code>&nick=<pseudo>&packs=<full|public>&lang=<langue>`, sans combat : la session le dit et le sim
télécharge la bonne version (`multiplayer.md`). Derrière le bloc, une image optionnelle
`/data/lobby/<combat>-<full|public>-<room|arena>.jpg` (combat `tea` en Rejoindre, variante `public` seule en profil
public, `arena` si le réglage « Décor » est sol seul) ; absente, rien ne s'affiche et l'adresse n'est demandée qu'une fois.

La page « Jouer » écrit les réglages du sim (thème d'interface, échelle, qualité, décor, plaques, immortalité, frise,
FPS) dans `localStorage["xivsim.ui"]`, le même objet que `UiSettings` (`crates/app/src/ui/settings.rs`) ; le thème
`ffxiv` n'est proposé qu'avec un pack complet. En profil privé les deux packs (complet et public) sont proposés ;
`site.toml` sert aussi `xivsim-extract.exe` (`role = "extract"`, voir `extract.md`).

La page « Strats » (`js/strats.js`, données TEA dans `js/strats/p1.js` à `p4.js`, DSR dans `js/strats/dsr/`) montre par
mécanique des cartes d'étapes : arène (zones, déplacements, debuffs sur les joueurs), quoi faire, pourquoi, qui fait
quoi, avec mise en avant d'un rôle. Positions et tirages viennent du run de référence, les textes des slides LPDU.

Règles de contenu (retour du 05/12) : seules les mécaniques jugées par la page d'analyse ; une carte par moment (ce qui
se résout ensemble est fusionné) ; quand un tirage décide la place (numéros, Nisi, Eau / Foudre, liens, rôles
d'Inception, Fate), la carte est `draw` : aucun rôle mis en avant ni estompé, tous les cas listés (`cases`), l'arène
montrant le tirage du run. Champs d'étape en plus (`lib.js`, `buildStep`) : `north` (nouveau nord relatif dessiné sur
l'arène, P1 : le côté sans tornade), `labels` et `discs` (split G1 / G2 du Limit Cut), `movers` (seules ces flèches),
`put` (place corrigée : tanks des lance-flammes), `statusAt`, `zoom`. Zones `path` (trajet du Cœur à sa largeur,
`HEART_RADIUS`) et `hole` (trous noirs).

Le guide DSR couvre 44 mécaniques en 177 étapes. Le champ `journal_phase` distingue les huit segments du journal
des sept numéros de phase affichés. L’intermission (`intermission`, segment 5) réutilise la prison de P1. Une
mécanique se repère par sa phase **et** sa clé, car plusieurs clés reviennent. Les temps sont locaux à chaque segment.
Le lien `/strats.html?fight=dsr&strat=lpdu&phase=p3&mech=dive&role=h2` fonctionne aussi avant la connexion.

Pour DSR et les phases 1, 3 et 4 de TEA, `build.py` conserve aussi l’image qui précède les déplacements LPDU.
Chaque carte de Strats montre huit bulles individuelles. Quand chaque paire de joueurs vivants d’un groupe
se trouve à 0,4 yalm ou moins, les bulles se superposent au point de regroupement. Ce seuil tient compte
de la fin de marche et de l’arrondi de la référence. Survoler un bord fait passer le joueur au premier plan
et affiche son rôle et ses effets. Des appuis successifs au même endroit parcourent les membres de la pile.
Pour Flamme céleste, la première carte place les symboles aux quatre coins et
aux milieux des côtés d’un carré centré sur Grinnaux. La carte suivante reprend les points de chute du pull.
Les positions des replays FF Logs et les calculs d’Analyze conservent leurs coordonnées individuelles.
Seuls les repères facultatifs des bots peuvent être regroupés dans Analyze.

Le guide TEA couvre 17 mécaniques en 67 étapes. Les deux appâts de Protéenne montrent les groupes de
2 et 6, puis de 3 et 5. Les cartes de P2 jusqu’à Gavel, les numéros de Trou de ver et les mouvements
individuels de Final Word conservent leurs placements indépendants.

Depuis la racine du simulateur, `python -IB site/tests/check_dsr_stacks.py --cli target-review/debug/xivsim-cli.exe`
lance quatre pulls LPDU complets et contrôle 122 instants par pull dans les journaux bruts. Le diamètre
maximal d’un stack est fixé à 0,28 yalm avant arrondi. Le même script accepte un XPK via `--pack` ou des fichiers
`.jsonl` issus de `run packs/dsr --strat lpdu --full-pull --journal`.

Pour TEA, lancer `python -IB site/tests/check_tea_stacks.py --cli target-review/debug/xivsim-cli.exe --all-norths`.
L’option `--pack` accepte aussi une archive XPK. Le test vérifie les 64 orientations des deux Protéennes,
le partage après Gavel et les 21 scénarios dont les anciennes positions Godot sont documentées dans
`packs/tea/tests/oracle_divergences.toml`. Il contrôle les rôles attendus à l’intérieur et à l’extérieur
de chaque groupe. Dans les trois scénarios d’Inception, les nouveaux trajets coupent les flaques à des
instants différents. Pour ces seuls enregistrements, le test recalcule la présence de Pesanteur (1796)
à chaque tick avec un rayon de 6 yalms et la hitbox de 0,5 yalm. Il vérifie les entrées, les sorties,
la vitesse et la durée des quatre flaques, en complément de la comparaison avec Godot.

Les flèches de regard et les marques d’œil utilisent les orientations et les tirages de la référence
(`reference.draws`). Une zone en anneau peut avoir une limite extérieure `outer`. La dernière carte de P7
montre le premier placement de Morn Afah dans la branche d’enrage du pack, le clear des bots se terminant avant.
`tests/dsr-strats.test.mjs` vérifie les huit rôles, les quatre langues, les géométries et les rotations LPDU.

## Page « Aide » (`docs.html`)

Pour les joueurs : démarrage, commandes, fonctions du sim, packs et extracteur. `js/docs/layout.js` porte la structure
(sans DOM), `js/docs/en.js`, `fr.js`, `de.js`, `ja.js` les textes (un fichier de langue vide = page entière en anglais ;
non vide = toutes les clés, `tests/docs.test.mjs`), `js/docs.js` le rendu, `css/docs.css` les tableaux (en blocs sous
700 px).

`site/tools/export_help.py` (appelé par `build.py`, ou seul) lit la table `acts!`, les dispositions et les noms de
touches de `crates/app/src/ui/keys.rs`, ainsi que les libellés des `.ftl` de l’application et de l’extracteur.
Il écrit `site/data/help.json` avec une colonne par disposition de clavier. Pour une touche conditionnée par
`cfg!(target_arch = "wasm32")`, la page affiche les deux valeurs issues du code. Par exemple, `fly_ctrl` utilise
Ctrl dans l’application (`keys`) et X dans le navigateur (`webKeys`). Les actions identiques sur les deux
plateformes gardent une seule valeur. L’export s’arrête sur tout format inconnu et compare les boutons de
manette à sa liste (`PAD_USES`). Le relancer après un changement de `keys.rs` ou des `.ftl`. Pour citer un libellé,
utiliser `{ui-...}` pour le simulateur, `{x-...}` pour l’extracteur et `@Action:<id>` pour le nom du jeu.

Les descriptions des actions (`act.<id>`), les fonctions et les emplacements du jeu sont écrits à la main : à revoir
quand le sim ou `extract.md` changent (strats NAUR / JP encore héritées de LPDU, binaires macOS / Linux non testés).
**À relire à chaque publication** (la page était restée au 06/12 : mise à jour le 12/12 pour le créateur de personnage,
le partage des apparences, les boutons Parcourir, la version navigateur et son cache, le son, les réglages graphiques,
les versions des téléchargements). Les libellés à variables (`{ $x }`) ne peuvent pas être cités : écrire la phrase.
Sections : `start`, `keys`, `features`, `creator`, `web`, `packs` (`js/docs/layout.js`).

## Verrou

Un mot de passe partagé. La connexion pose un cookie sans état `xs_auth=v1.<expiration>.<HMAC-SHA256>` (clé dérivée du
mot de passe, 30 jours, `HttpOnly`, `SameSite=Lax`) : changer le mot de passe invalide tous les cookies, et rien n'est
stocké côté serveur. 8 essais par 5 minutes et par adresse. Les POST exigent la même origine (`Sec-Fetch-Site`, sinon
`Origin`). Tout est derrière le verrou : pages, wasm, `.xpk`, plages, API ; seul le formulaire `/login` passe.

**Profil public** — Le serveur Python avec `--config site/site.public.toml` et le Worker
`wrangler.public.toml` ouvrent les pages sans mot de passe. Les téléchargements renvoient vers GitHub Releases.
Les liens du simulateur, des packs et de l’extracteur se règlent dans `cloudflare/src/public-releases.json`.
Les routes `/files/`, `/api/xpk-url/` et `/manifest.json` sont fermées. Le navigateur lit la logique des
combats dans `/packs/` et le module WebAssembly dans les fichiers statiques de la variante publique.
La prévisualisation Python utilise le même dossier `cloudflare/public-site` pour le jeu.

## FF Logs

Lu dans la doc officielle (`fflogs.com/v2-api-docs/ff/` et l'article d'aide d'Archon) et vérifié sur l'API :

- Clé = un « client » créé par l'utilisateur (id + secret). Jeton par `client_credentials` sur `/oauth/token`, API
  GraphQL `/api/v2/client`. L'échange du secret ne peut pas se faire depuis le navigateur (CORS) : d'où le relais
  `POST /api/fflogs`, qui transmet et ne stocke rien. La clé reste dans le navigateur (localStorage, ou sessionStorage
  si « retenir » est décoché) ; la page a un écran d'aide pour en créer une.
- 3 600 points par heure et par clé ; un pull complet coûte environ 12 points. Un pull terminé est gardé dans le cache
  du navigateur et ne coûte plus rien.
- Illisibles avec une clé client : rapports privés et rapports archivés.
- `events` est paginé ; `includeResources` donne la position (centièmes de yalm) sur `cast`, `calculateddamage` et
  `damage` ainsi que sur les soins enregistrés. Id de statut = 1 000 000 + id du jeu. La sélection des pulls
  (`js/analysis-source.js`) lit `encounters` dans l’index généré. TEA accepte 1050, 1062 et 1075, DSR 1065 et 1076.
  Le choix d’un numéro absent du rapport donne une erreur explicite.

### Exemples DSR européens LPDU

Sélection vérifiée le 16/12/2026 sur les rapports publics de la rencontre 1076. Les exemples sont accessibles
sans clé avec `/analyze.html?sample=<nom>`. L’alias `?sample=dsr` ouvre le clear complet.
Le guide `/strats.html?fight=dsr` relie 44 mécaniques à leur replay. Il utilise le clear sans mort
quand il couvre la séquence, le clear complet pour la P1 et Broad Swing. Les tours de P3 et les flammes de P6
ont aussi un lien vers un wipe. Un troisième wipe montre les tours de l’enrage de P7.
Le lien `/analyze.html?sample=dsr-sample-wipe-2&phase=p6&mech=wroth&role=h2` ouvre directement la mécanique
et sélectionne H2. Seules les phases, mécaniques et places existantes de l’exemple sont utilisées.

| Nom | Pull | Premier repère utile |
|---|---|---|
| `dsr-sample` | Clear P1 à P7 | Deux impacts de laser sur un même joueur en P1 |
| `dsr-sample-clean` | Clear P2 à P7, aucun KO | Contrôle sans échec détecté |
| `dsr-sample-wipe-1` | Wipe P3 | Tour vide puis Œil du tyran à deux |
| `dsr-sample-wipe-2` | Wipe P6 | Haine enflammée, après des erreurs visibles en intermission et en P5 |
| `dsr-sample-enrage` | Wipe P7 | Quatre joueurs dans les trois premières tours de Morn Afah, puis deux tours vides |

Dans le dernier exemple, les tours sont à 180° de celles du schéma du guide. Le replay utilise les positions
effectives des sources. Les morts dues à une tour prise restent visibles. Le lien du guide ouvre le premier
échec de groupe, sur les deux tours vides de la deuxième vague. Le journal enregistre une dernière explosion
après le huitième KO, sans nouvel échec à comptabiliser.

1. Partir de rapports de la région EU et recouper les `friendlyPlayers` du pull avec `masterData.actors`.
   Les huit joueurs de **chaque** pull étaient sur des mondes de Light ou Chaos. Exclure les familiers et la LB.
2. FF Logs ne fournit pas de champ « strat ». Vérifier le jeu effectif, suivant la méthode de
   [dsr-fflogs.md](dsr-fflogs.md). Sur les cinq pulls, les deux porteurs de météores (statut 562, impact
   25575) sont au nord et au sud. En P3, 26383 tombe à l’ouest, 26384 à l’est et le premier partage 26388 au nord.
   Vérifier selon les phases atteintes les lasers nord puis sud, les paires H → M → R → T de la prison,
   les orbes des supports à l’est et des DPS à l’ouest, les transmissions du Vœu et Akh Afah nord/sud.
   Les deux clears et le wipe à l’enrage donnent M1 → M2 → R1 → R2 → H1 → H2 sur Trinité puis les groupes 3/3/2 sur les trois Akh Morn.
   `tests/dsr-samples.test.mjs` rejoue ces contrôles de placement hors réseau.
3. Anonymiser avec `site/tools/anonymize_pull.py`. Les fichiers publiables ne gardent ni noms de joueurs,
   ni mondes, ni code de rapport. Pour DSR, les sorts et soins des joueurs conservent leurs relevés de position
   et d’orientation ainsi que les casts d’invulnérabilité utiles aux règles. Les dégâts infligés par les joueurs
   sont inutiles ici. Comparer les résumés, constats, calages et replays obtenus par `fetchPull` aux versions
   anonymisées en tenant compte des identifiants renumérotés et de la remise à zéro du temps.
   `tests/test_anonymize_dsr.py` réinjecte hors ligne des noms fictifs, des identifiants de rapport, des champs
   de ressources et des heures décalées dans chaque exemple. L’export doit restituer exactement l’exemple attendu.

### Ce que fait l'analyse

1. Calage : chaque phase est calée sur les casts du boss communs au pull et au run de référence (médiane des écarts).
2. Morts, avec le dernier coup reçu.
3. Règles du pack (`analysis/<fight>.toml`) : `fail_action` (action qui n'existe qu'en cas d'échec), `no_hit`,
   `targets` (nombre de joueurs touchés, min / max), `status_pair` (Nisi tenu contre celui que Judgment demande).
   `also = [ids]` ajoute les autres ids du jeu pour la même action.
4. « À regarder » : statuts et coups reçus qui n'existent pas dans le run propre du sim, quand trois joueurs au plus
   sont touchés (le groupe entier = mécanique non modélisée, listée à part).
5. Timing des casts par rapport à la frise, positions par rapport au bot du même siège.

`status_pair` (Gavel) se juge à la **résolution** du cast : le Nisi se passe pendant la barre.

### Analyse DSR

`js/analysis.js` utilise les transitions FF Logs pour attribuer les événements et les casts communs pour
caler les horloges du pack. Une P1 de durée nulle indique un départ au checkpoint. La prison de P1 peut
commencer plus tôt que dans la référence. Les règles DSR incluent les doubles impacts (`repeat_hit`),
les debuffs actifs avant un coup (`when_status`), le Glas arrivé à échéance avec KO (`expiry`) et un dépassement
de charges explicite (`status_cap`). Un calcul de dégâts et sa résolution avec le même paquet comptent une fois.

`js/dsr.js` regroupe les moments observables. Une mécanique interrompue peut donc avoir moins d’étapes que le guide.
Un constat de groupe reste collectif quand l’événement ne permet pas de trancher. Les points creux sont interpolés.
Les positions LPDU en pointillés (`dsrSpots` dans `js/mechanics.js`) nécessitent des attributions comparables.
En P2, les points de départ des trois chevaliers déterminent le seul axe libre. Les huit repères de la Pluie
d’éclairs sont tournés sur cet axe. Si un chevalier manque ou si l’axe est ambigu, la comparaison est masquée.
La distance d’un joueur à son bot reste indicative. Le lien vers Strats transporte le combat, la phase, la mécanique,
le rôle, le temps local et, si connu, le numéro du sort ou du statut, sans donnée de rapport.

Pour Plongeon de grâce en P3, la pose et la prise des tours ont des verdicts distincts.
Le centre vient du cast résolu 26385. Le même dragon et sa même instance relient ce centre au saut
26382–26384 environ 6,6 s plus tôt. Un échec de pose (`tower_placement`) compte une fois, même si
un autre joueur prend la tour. Si plusieurs cibles sont possibles, l’analyse conserve un constat collectif.

Dans `js/dsr-placement.js`, les vagues 1 et 3 ont pour repères W/E/S à 6,7 y et la vague 2 NW/NE à
10 y. Les flèches déplacent la pose de 14 y depuis le point de saut dans le sens LPDU. Chaque secteur
couvre 45°. Le centre de la tour doit être dans le bon secteur et à 5 y au plus de la pose attendue.
Les vagues 1 et 3 exigent aussi une surface accessible des deux côtés du Rouage. Pour une tour de rayon
5 y et un Rouage de rayon 8 y, la distance entre le centre de la tour et le centre de l’arène doit être
strictement comprise entre 3 et 13 y. La carte montre la limite en pointillés et les poses attendues par
des croix. Décocher la comparaison rétablit les zones réelles du saut.

En Easthogg, ↑ part de l’ouest et ↓ de l’est. Les deux regardent à l’est. La direction vient du trajet
entre le saut et la tour, inversé pour ↓. Pour juger le regard indépendamment de la position de départ,
`diveFacingOk` projette ce trajet de 14 y depuis le point LPDU et applique les critères de pose. Une
orientation enregistrée sans trajectoire fiable porte le signe ≈ et reste sans verdict. Les sauts
sur place n’affichent aucun angle. Seule la pose réelle peut ajouter une faute de tour au journal.

Les rôles sont estimés d’après les jobs. Si les huit positions de la Pluie d’éclairs en P2 forment deux groupes
complets et opposés, le groupe côté chiffre prend les rôles 1 et celui côté lettre les rôles 2. « Ajuster les
rôles LPDU » échange deux places et conserve ce choix entre les pulls du même groupe dans le même rapport.
Les rôles affectent les rappels, le guide et la comparaison de positions. Les verdicts restent liés aux événements.

Dans le replay, un clic sur une étiquette ou un point sélectionne le joueur. Les étiquettes se décalent quand
des joueurs se superposent. Le compteur sépare les échecs constatés des morts. Un partage incomplet d’Akh Morn
nomme les absents encore en vie. En P5, le porteur des cinq flaques de Paradis liquide est indiqué uniquement
si une seule personne a reçu les cinq impacts. Un autre joueur touché est alors signalé sans décider lequel
des deux a dévié de son trajet.

### La page TEA (`js/phases.js`, `js/p1.js` à `p4.js`, `js/pullview.js`)

Elle ne montre que les mécaniques sur lesquelles un pull se juge, sur le modèle de `analyzer.wtfdig.info` ; le reste
du pull tient dans un repli « morts et erreurs ». Un module par phase rend des « vues » au contrat décrit en tête de
`js/core.js` (qui porte aussi la lecture du pull) ; `pullview.js` les affiche toutes pareil. Par mécanique : les tirages
du pull, les moments, l'arène (positions, directions du regard, déplacements depuis le moment précédent, ennemis et
clones, zones des AoE : centres et directions lus dans le log, tailles du pack) et un tableau job / debuff / ce qui
s'est passé. Tout vient du log seul. Les positions se lisent aux coups, aux sorts des joueurs et surtout aux soins reçus
(jeux d'événements `own` et `heals`) ; entre deux, elles sont interpolées (point creux).

P1 : cônes (tornades et protéennes), poupées (`edmg` pour leurs PV ; sans don, « doll skip » : aucun reproche). P2 :
Limit Cut (les 8 coups), Nisi (distribution, passes, Jugement, Conclusion), Eau / Foudre, tornades (glace, flammes).
P3 : Stase temporelle (un seul moment), Inception (cristaux : zones et cœur, dont le trajet est dessiné à sa largeur,
sans rôle dans le jugement ; plasmasphères ; lance-flammes ;
résolution avec Sacrement ; épées et super saut), Trou de ver (trous toujours affichés, lignes des chakrams). Les casts
des chakrams manquent aux casts ennemis de FF Logs : une requête `All` après le Void of Repentance les ajoute
(`events.chakrams`). Les Énumérations (P2 et P3) n'ont ni coups ni marqueurs dans le log : deux groupes de 3 sont
cherchés dans les positions, et seule une mort en fait une erreur. Ce que le log ne montre pas (positions des canons du
Limit Cut) n'est pas jugé ; les dons aux poupées, la salve
électromagnétique, la tour manquée et le trou vide n'ont été vus sur aucun pull réel.

P4 : Prononcé du jugement, Fate α (lignes des Sacrements à tous les moments), Fate β (départ et après la marche avec les
regards), les deux séries de triangles. Les cercles des triangles sont pris sur le cast qui les montre : la position du
lanceur au coup peut être périmée.

Les bots du sim ne sont qu'une case à cocher (« spot optimal ») : `botPlaces(pull, fight, result)` de
`js/mechanics.js` rend `(vue, t) -> [{ player, at, facing }]`. `[[bots]]` de `analysis/<fight>.toml` liste les mécaniques
et les choix du pack que `build.py` fait varier (`fight.bots`, un run par combinaison). La page prend le run des tirages
lus dans la vue (chips) ; un tirage invisible dans le log est celui dont les bots sont les plus proches. Le Limit Cut
n'a qu'un run, tourné par pas de 45°. Joueur et siège sont appariés par rôle de mécanique (numéro, debuffs, cible ; tank
des Lance-brasiers et du Super saut d'Inception lu dans le log), à rôle égal par proximité ; rôle illisible : pas de
spot. Écarts médians sur trois vrais pulls (04/12) : Stase 0,5-0,7 y, Inception 1,1-1,4, Trou de ver 1,3-1,9, Prononcé
1,3 (kill), Fate α 0,7, Fate β 1,8, Triangles 0,3-0,4, Limit Cut P2 5 y (1,2-1,5 y pour celui qui prend le coup ; les
joueurs en attente se tiennent moins loin que les bots). Sans spot : Visée optique à la fin du Prononcé, Chaleur
incinérante et Énumération du Trou de ver.

Non vérifié : les seuils d'erreur des stacks de Visée optique (moins de 3 = erreur) et les rayons viennent du pack, pas
du log. P1 à P3 n'ont pas de vue dédiée.

Limites connues : la position d'un joueur n'est connue qu'aux coups, soins et casts (interpolée entre deux) ; les sièges sont devinés d'après les jobs ; quelques ids
d'un vrai log diffèrent de ceux du pack d'une unité (Photon 18487, Earth Missile 18511 : ils sortent en « à
regarder ») ; l'analyse ne juge que ce que le pack sait faire échouer.

### Règles pour écrire une analyse (nouveau combat ou nouvelle mécanique)

Le but d'un analyzer : **dire qui a fauté**, pas seulement ce qui a tué le groupe. Chaque vue affiche sa « première
faute » (`finish` de `core.js` : premier moment avec une règle enfreinte, les morts qui suivent en sont la conséquence).

1. **Partir du tour de chacun.** Écrire qui doit faire quoi (numéro, debuff, rôle ; ordre des sources : LPDU > replay >
   BossMod > AsuMech > cactbot) puis comparer au log. Les deux côtés sont signalés : celui qui n'a pas fait son tour, et
   celui qui l'a fait à sa place ou hors de son tour.
2. **Un échec couvert reste un échec.** Un trou pris par un autre n'est pas vide, mais le titulaire a quand même manqué
   son tour, et le remplaçant manquera le sien (pull #35 : Guerrier n° 6 absent au Repentir 1, le Sage 7/8 le prend, le
   trou est vide au Repentir 2).
3. **L'absence d'événement est une information.** Ce qui n'arrive pas n'a ni cast ni coup (cristal jamais brisé par le
   cœur, coup de Limit Cut qui rate sa cible) : partir de la liste des attendus, pas de celle des événements. Ne juger
   que si le pull a duré assez pour que l'événement ait pu arriver.
4. **Déduire par élimination ce que le log ne montre pas** (numéros 7 et 8 d'un joueur mort avant son tour) ; s'il reste
   plusieurs possibilités, les garder toutes et n'accuser que si toutes condamnent. Jamais de supposition affichée comme
   un fait.
5. **Se méfier des reciblages.** Un tour visant un joueur après la mort d'un titulaire inconnu ne donne pas son numéro.
6. **Nommer l'autre bout** d'une transmission ou d'un partage raté (Nisi gardé par X et attendu par Y, joueurs hors des
   deux stacks) ; si le log ne dit pas lequel des deux a tort, le dire sans trancher.
7. **Une seconde, un seul moment.** Ce qui arrive dans la même seconde s'affiche ensemble (Repentir 2 + Épée alpha 5) :
   `sameSecond` de `core.js` le fait à l'affichage, les modules gardent leurs étapes séparées.
8. **Vérifier sur un kill propre** (aucun nouveau reproche) et sur au moins un wipe dont la cause est connue.

## Cache du Worker hébergé (formule gratuite, `workers.dev`)

Rien n'est mis en cache à la périphérie (edge) : la documentation Cloudflare dit que les opérations de la Cache API
(`caches.default`) ne sont fonctionnelles que sur un domaine personnalisé, pas sur `workers.dev` (Workers > Runtime APIs > Cache) ;
de plus elle est par centre de données, `cache.put` refuse un 206, et une réponse `private` n'est pas stockable. Donc pas de
`caches.default` dans le code. Seul cache : celui du navigateur de l'utilisateur, et toujours APRÈS le contrôle du cookie
(`/files` n'est atteint qu'après `authed`) ; aucun en-tête public ni `s-maxage`.

| Ressource | Cache-Control | Validation | Durée |
|---|---|---|---|
| Pages HTML (assets) | `private, no-cache` | ETag des assets, 304 | revalide à chaque fois |
| `/css`, `/fonts`, `/js` | servis par les assets sans Worker (gratuit, illimité) | ETag des assets | selon les assets |
| `/play/pkg/xivsim_bg.wasm` | `private, max-age=3600` | ETag = SHA-256 du manifeste, 304 sans lecture R2 | 1 h |
| `/files/<nom>` (plein, plage, HEAD) | `private, no-cache` ; `private, max-age=31536000, immutable` si `?v=<sha256 du manifeste>` | ETag fort = SHA-256 du manifeste ; `If-None-Match` -> 304 et `If-Range` sans lecture R2 | revalide ; 1 an si `?v=` |
| manifeste sans SHA-256 valide | `private, no-store` | aucune (ancien comportement) | jamais |
| `/api/*`, `/manifest.json`, `/login` | `no-store` | aucune | jamais |

- Invalidation : les clés R2 sont versionnées (`xpk/<version>/...`) mais le nom public (`tea.xpk`) ne change pas ; c'est le SHA-256 du
  manifeste qui fait foi. Une nouvelle version change l'ETag : le 304 n'est plus donné, le fichier est relu. `?v=` (immutable) est
  honoré seulement s'il égale le SHA-256 courant ; un lecteur qui l'ajoute (à lire dans `/api/site`, pas encore fait côté
  `crates/`/`web/`) n'a plus aucune requête pour un fichier déjà lu, jusqu'à la prochaine version (nouvelle URL).
- Effet sur le quota gratuit : une revalidation (304) coûte toujours une requête Worker (100 000 par jour) mais 0 opération R2
  (classe B, 10 M par mois) et 0 octet sorti ; seul `?v=` (client) supprime aussi la requête Worker. Le cache Cache API du
  lecteur (`xpkRange`, par SHA-256) reste le gros gain d'un second chargement (324 plages -> 8). Non vérifié sans déploiement :
  que les navigateurs réutilisent des réponses 206 de `fetch` avec `Range` explicite depuis leur cache HTTP.
- Tests : `cloudflare/test/worker.test.mjs` (`fileCache`, 401 sans cookie avant tout 304).
- `site/serve.py` suit la même règle que le Worker pour `/files/*` (12/12/2026) : ETag fort = SHA-256 (sinon date-taille tant qu'il se calcule), `private, no-cache`,
  `private, max-age=31536000, immutable` seulement avec `?v=<sha256 courant>`, 304 sur `If-None-Match` même avec `Range`, `If-Range` d'une autre étiquette = fichier entier
  (test `test_archive_headers_are_those_of_the_worker`). Le Worker n'a pas eu besoin de changer.
- Le lecteur web télécharge maintenant l'archive entière par morceaux de 8 Mio (= `FILES_MAX_RANGE_B`, une requête chacun, `cache: 'no-store'`) et la garde dans OPFS : un
  premier chargement de TEA + son coûte environ 43 requêtes au Worker (au lieu de 390), le second aucune sur `/files/` (voir `web.md`). Le plafond de 100 000 requêtes par
  jour correspond donc à plus de 2 000 premiers chargements. `scripts/stage-web.mjs` copie `web/xpkstore.js` vers `/play/` (la page l'importe : sans lui, la page ne démarre pas).

## Publication du site avec le simulateur

- Préparer ensemble `site/public/` et `site/data/`. `node cloudflare/scripts/stage-web.mjs --check` vérifie les
  chemins, tailles et marqueurs privés sans remplacer le staging. La variable `XIVSIM_SITE_ROOT` permet de viser
  une copie figée. Le déploiement commun inclut aussi le lecteur web et les packs de la version prévue.
- Les fichiers de jeu et les exécutables restent sur R2. Le Worker protège les pages, les données, les exemples
  et les API. Les clés personnelles FF Logs restent hors des fichiers à publier.
- Contrôler la santé et le verrou sans session. Une fois connecté, relire les pages, les scripts, les données
  et les exemples et comparer leurs empreintes à celles de la copie testée. Les liens `/strats.html?fight=dsr`
  et `/analyze.html?sample=dsr` permettent de vérifier DSR après le passage par l’écran de connexion.
