# Site web (`site/`)

Le site privé de xivsim : jouer au sim dans le navigateur, télécharger le programme et les packs, voir les strats,
analyser un pull FF Logs. Statique (HTML + modules ES, sans build ni dépendance), servi en local par un petit serveur
Python (bibliothèque standard seulement). Rien n'est déployé ; la cible finale est la formule gratuite de Cloudflare
(voir plus bas et `cloudflare.md`).

## Lancer

```
python -I site/build.py          # packs -> site/data/<fight>.json (+ run de référence des bots)
python -I site/serve.py 8770     # http://localhost:8770/ ; --bind, --config <toml>, --verbose
python -I -m unittest discover -s site/tests     # serveur, noms du jeu, export de la page Aide
node --test site/tests/*.mjs                     # tests de l'analyse, des strats et de la page Aide
```

Variables d'environnement (jamais dans un fichier ; sous Windows, la portée « User » est lue aussi) :
`XIVSIM_SITE_PASSWORD` (obligatoire en profil privé, le serveur refuse de démarrer sans),
`XIVSIM_FFLOGS_CLIENT_ID` / `XIVSIM_FFLOGS_CLIENT_SECRET` (facultatives : clé de repli pour les tests en local).

Prérequis des pages : `dist/tea.xpk` (`xivsim-cli pack build packs\tea -o dist\tea.xpk`), le build web dans `web/`
(`tools\build-web.ps1`), l'exe dans `dist/release/`. Un fichier absent est affiché « à venir ».

Combats : `build.py` construit TEA et DSR (`--fights tea,dsr`). DSR est en cours (« [WIP] » vient des locales du pack) :
pas de run de référence tant que son pull complet des bots n'est pas propre (le script le signale et continue), pas de
strat écrite (`public/js/strats/` : la page liste ses mécaniques avec le lien d'entraînement, « à venir »), pas de règles
d'analyse (la page Analyse l'annonce). Les deux combats déclarent leur archive privée (`file`, derrière le verrou) et
publique (`public_file`, sans `players/`).

Programmes : le simulateur est lu dans `dist/release/` (`xivsim.exe`, `xivsim`, `xivsim-macos-arm64`,
`xivsim-macos-x86_64`), les extracteurs dans `dist/extractor/<système>/`. Un fichier absent est affiché « à venir », sans
lien.

## Fichiers

| Fichier | Rôle |
|---|---|
| `site.toml`, `site.public.toml` | profil, relais par défaut, packs et téléchargements (chemins ou globs) ; aucun secret |
| `serve.py` | serveur : verrou, fichiers, plages HTTP, relais FF Logs |
| `build.py` | lit `packs/<fight>` (pack, ids, frises, strats avec héritage, waymarks, locales) et `site/analysis/<fight>.toml`, lance `xivsim-cli run --full-pull` (build le plus récent, release ou debug) et réduit son journal à un run de référence (casts, effets, statuts, positions toutes les 0,5 s). Sortie : `site/data/`, généré, non commité |
| `analysis/tea.toml` | règles de l'analyse, chacune reprise d'une règle du pack |
| `public/` | pages `index` (Jouer), `strats`, `analyze`, `download`, `docs` (Aide) ; `js/common.js` (textes en/fr, en-tête), `js/analysis.js` (analyse pure, testable sous Node), `js/fflogs.js` (client de l'API) |
| `public/js/samples.js` | la liste des pulls d'exemple par combat (un groupe par combat dans la liste de la page ; « à venir » sans exemple). Ajouter un exemple : `anonymize_pull.py <pull> <combat>-sample…`, puis une ligne ici ; le combat doit aussi avoir ses règles d'analyse |
| `public/sample/tea-sample*.json` | trois pulls d'exemple réels et anonymisés (kill, wipe au Trou de ver en P3, wipe en P4), choisis dans la liste à côté du bouton ; écrits par `tools/anonymize_pull.py <pull.json> <nom>` à partir d'un pull sauvegardé (liste blanche : acteurs renumérotés, joueurs « Player N », ni code ni titre de rapport, temps à partir de 0) |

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

La page « Strats » (`js/strats.js`, données dans `js/strats/p1.js` à `p4.js`, `tests/strats.test.mjs`) montre par
mécanique des cartes d'étapes : arène (zones, déplacements, debuffs sur les joueurs), quoi faire, pourquoi, qui fait
quoi, avec mise en avant d'un rôle. Positions et tirages viennent du run de référence, les textes des slides LPDU.

Règles de contenu (retour du 05/12) : seules les mécaniques jugées par la page d'analyse ; une carte par moment (ce qui
se résout ensemble est fusionné) ; quand un tirage décide la place (numéros, Nisi, Eau / Foudre, liens, rôles
d'Inception, Fate), la carte est `draw` : aucun rôle mis en avant ni estompé, tous les cas listés (`cases`), l'arène
montrant le tirage du run. Champs d'étape en plus (`lib.js`, `buildStep`) : `north` (nouveau nord relatif dessiné sur
l'arène, P1 : le côté sans tornade), `labels` et `discs` (split G1 / G2 du Limit Cut), `movers` (seules ces flèches),
`put` (place corrigée : tanks des lance-flammes), `statusAt`, `zoom`. Zones `path` (trajet du Cœur à sa largeur,
`HEART_RADIUS`) et `hole` (trous noirs).

## Page « Aide » (`docs.html`)

Pour les joueurs : démarrage, commandes, fonctions du sim, packs et extracteur. `js/docs/layout.js` porte la structure
(sans DOM), `js/docs/en.js`, `fr.js`, `de.js`, `ja.js` les textes (un fichier de langue vide = page entière en anglais ;
non vide = toutes les clés, `tests/docs.test.mjs`), `js/docs.js` le rendu, `css/docs.css` les tableaux (en blocs sous
700 px).

Aucune touche n'est recopiée à la main. `site/tools/export_help.py` (appelé par `build.py`, ou seul) lit la table
`acts!` et `key_name` de `crates/app/src/ui/keys.rs`, les libellés des `.ftl` de l'app et de l'extracteur, et écrit
`site/data/help.json` (actions, une colonne par disposition devinée par `key_name` : les lignes
`let <disposition> = tr.lang == "xx";`, lignes de manette, libellés cités). Il s'arrête sur tout format inconnu ; les
boutons de manette lus par le code sont comparés à sa liste (`PAD_USES`). À relancer après un changement de `keys.rs`
ou des `.ftl` (`tests/docs.test.mjs` échoue si les actions diffèrent). Dans les textes : `{ui-...}` / `{x-...}` =
libellé du sim / de l'extracteur, `@Action:<id>` = nom du jeu ; ne jamais taper ces noms.

Les descriptions des actions (`act.<id>`), les fonctions et les emplacements du jeu sont écrits à la main : à revoir
quand le sim ou `extract.md` changent (strats NAUR / JP encore héritées de LPDU, binaires macOS / Linux non testés).

## Verrou

Un mot de passe partagé. La connexion pose un cookie sans état `xs_auth=v1.<expiration>.<HMAC-SHA256>` (clé dérivée du
mot de passe, 30 jours, `HttpOnly`, `SameSite=Lax`) : changer le mot de passe invalide tous les cookies, et rien n'est
stocké côté serveur. 8 essais par 5 minutes et par adresse. Les POST exigent la même origine (`Sec-Fetch-Site`, sinon
`Origin`). Tout est derrière le verrou : pages, wasm, `.xpk`, plages, API ; seul le formulaire `/login` passe.

**Profil public** (`--config site/site.public.toml`) : pas de verrou, mais seuls les `.xpk` dont `xpk.toml` porte
`public = true` sont servis, quoi que dise la configuration. C'est la séparation prévue avec la future version
publique ; l'extracteur qui fournit les fichiers du jeu côté joueur est un autre chantier (`extract.md`).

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
  `damage` seulement. Id de statut = 1 000 000 + id du jeu. Encounters TEA : 1050, 1062, 1075 (les autres pulls du
  rapport ne sont pas proposés).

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

### La page (`js/phases.js`, `js/p1.js` à `p4.js`, `js/pullview.js`)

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

Limites connues : la position d'un joueur n'est connue qu'aux coups, soins et casts (interpolée entre deux) ; les sièges sont devinés d'après les jobs (modifiables dans la page) ; quelques ids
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

## Vers Cloudflare (formule gratuite)

Non fait, à faire au moment de publier :

- Pages statiques et `site/data/` : fichiers statiques du Worker de `cloudflare/` (25 Mio par fichier).
- `.xpk` (307 Mo), exe, wasm : R2 (10 Go gratuits, pas de frais de sortie), servis par le Worker avec `Range`.
- Verrou : même cookie, à réécrire en WebCrypto (`HMAC` SHA-256) dans le Worker ; mot de passe en secret wrangler.
- Relais FF Logs : un `fetch` dans le Worker.
- Plafond à surveiller : 100 000 requêtes de Worker par jour. Un chargement du sim en fait 250 à 750 (plages du
  `.xpk`), soit de l'ordre de 130 à 400 chargements par jour. Si ça serre : plages plus grosses côté lecteur, ou cache.
