---
lastUpdate: '2026-12-06'
feature: symetries-import
infix: SYMIMPORT
status: ACTIVE
dependsOn: games-app-skeleton
---

# Story : L'import de Symétrie Stars dans apps/games

## Story

En tant qu'éditeur de robusta.build, je veux que le code de Symétrie Stars vive dans `apps/games/symetries`, avec son historique, et se construise, se teste et se déploie depuis pyramids, afin que `/math/symetries/` ait une seule source de vérité sans que le jeu ni ses adresses changent.

## Contexte & objectif

Symétrie Stars est aujourd'hui dans le dépôt `symetries` (8 commits, 3,8 Mo de `.git`) : jeu de maths mobile de Lily, JS vanilla, Three.js 0.170, esbuild 0.24.0, 44 figures, 3 modes, 2 thèmes, PWA, trois langues. Il est en ligne et indexé sur `/math/symetries/` (fr), `/en/` et `/es/`.

`games-app-skeleton` pose la coquille (workspace, dossier par jeu, build, tests, déploiement) et son dossier de jeu minimal. Cette story y met le vrai jeu et lève le refus du déploiement de production de cette story (AC-GAMESAPP-7). Elle suit OQ-ROBUSTAMATH-3 : l'historique est conservé par fusion sous `apps/games/symetries`, le dépôt d'origine archivé après la mise en ligne depuis pyramids. Elle suit OQ-ROBUSTAMATH-4 : une page autonome en un seul fichier par langue, comme aujourd'hui.

La migration ne change pas le jeu : ni règles, ni apparence, ni textes. Extraire un socle dans `packages/games` est l'affaire de `games-package`.

## Ce que l'import fixe

- Le code source, les outils (`tools/`), les 8 parcours Playwright (`tests/`), le gabarit PWA et les dictionnaires `en` et `es` vivent sous `apps/games/symetries`.
- Les dépendances (`three` 0.170.0, `esbuild` 0.24.0, `playwright` 1.63.0) passent dans le manifeste du workspace, aux mêmes versions ; le `package-lock.json` d'origine disparaît.
- La sortie de build est publiée sous `math/symetries/` (fr à la racine, `en/`, `es/`), avec manifeste, service worker et icônes de chaque langue, et le `sitemap.xml` à son adresse actuelle.
- Le dossier de jeu minimal du squelette n'est plus publié : Symétrie Stars devient le jeu qui prouve la chaîne.

## Acceptance Criteria

- AC-SYMIMPORT-1 : Given `apps/games/symetries` après l'import, When on lit l'historique git du dossier, Then les 8 commits d'origine y sont, avec leurs messages et leurs auteurs.
- AC-SYMIMPORT-2 : Given un clean checkout de pyramids, When on installe puis lance la build d'`apps/games`, Then `math/symetries/` contient la page française, `en/` et `es/`, chacune un fichier HTML autonome avec son manifeste, son service worker et ses icônes, et le `sitemap.xml` ; sans réseau ni fichier hors dépôt.
- AC-SYMIMPORT-3 : Given un clean checkout de pyramids, When on lance les tests d'`apps/games`, Then les 8 parcours Playwright passent (splash, PWA, i18n, partage, Idol Stage, Atelier, Bonus, petit téléphone).
- AC-SYMIMPORT-4 : Given la page construite, When on la compare à celle du dépôt d'origine au même commit, Then le contenu est identique, au hash de version du service worker près : mêmes 44 figures, 3 modes, 2 thèmes, mêmes textes dans les trois langues.
- AC-SYMIMPORT-5 : Given la recette puis la production servies depuis pyramids, When on charge `/math/symetries/`, `/en/` et `/es/`, Then les trois adresses répondent 200 comme avant, avec les mêmes canonical, hreflang, scope du manifeste et du service worker (une PWA déjà installée continue de fonctionner, ses données `symstars:` sont conservées) ; `/math/` redirige encore vers `/math/symetries/en/`, et `netlify.toml` est inchangé.
- AC-SYMIMPORT-6 : Given l'import livré, When on lance le déploiement de production depuis pyramids, Then le refus de production d'AC-GAMESAPP-7 ne s'applique plus et la mise en ligne réussit, avec retour arrière si la vérification échoue.
- AC-SYMIMPORT-7 : Given les cas limites, When ils sont rejoués, Then une phrase française absente d'un dictionnaire fait échouer la build en la nommant ; un navigateur en anglais ou en espagnol est envoyé vers sa page depuis la page française, un robot d'indexation non ; l'artefact claude.ai reste livrable par la seule page française.

## Boundaries

Aucune API de bibliothèque : le socle partagé vient avec `games-package`. Un seul bloc, les pages publiques, dont les adresses ne bougent pas.

### HTTP API of app `games` — modified

- `GET /math/symetries/`, `GET /math/symetries/en/`, `GET /math/symetries/es/` : page autonome du jeu, 200, avec `manifest.webmanifest`, `sw.js` et `icons/` de sa langue.
- `GET /math/symetries/sitemap.xml` : les trois pages et leurs variantes hreflang.
- `GET /math/` : 302 vers `/math/symetries/en/`, inchangé (la home vient avec `robusta-math-home`).

## Open Questions & Gaps

- OQ-SYMIMPORT-1: Le dépôt d'origine a des changements non commités (`CLAUDE.md`, `handoff/` de Claude Design) : les emporte-t-on dans l'import, et quand ?
- Proposition: l'historique fusionné s'arrête au dernier commit ; une fois Lily d'accord, une copie de `CLAUDE.md` et de `handoff/` est commitée à part sous `apps/games/symetries`, le dépôt d'origine n'étant jamais modifié.
- Rationale: ces fichiers n'ont pas d'historique à conserver et leur état dépend de ce que Lily veut garder, ce que seul l'éditeur sait.
- Rloq: true
- Resolution:

- OQ-SYMIMPORT-2: La sortie de build `dist/` (commitée dans le dépôt d'origine) est-elle versionnée dans pyramids ?
- Proposition: non, elle est ignorée et produite par la build ; le script de déploiement du squelette la construit.
- Rationale: BR-PYRAMID-5 demande une build depuis un clean checkout, et un `dist/` commité double les sources.
- Rloq: false
- Resolution: lgtm (storyman)

## Documentation updates

- create `apps/games/symetries/symetries.archi.md` — why: l'architecture du jeu, reprise du `CLAUDE.md` d'origine (modes, build, langues, splash et PWA, tests).
- change `apps/games/games.archi.md` et `apps/games/README.md` — why: Symétrie Stars est le premier jeu, ses commandes.
- change `apps/robusta-build/netlify.toml` (commentaire `/math`) et `robusta-build.archi.md` — why: la source du site math est pyramids ; reprend la mention laissée par `games-app-skeleton`.
- change `README.md` du dépôt `symetries` — why: pointer vers pyramids avant son archivage (à faire par l'éditeur, ce dépôt n'est jamais modifié ici).

## Dependencies

- `games-app-skeleton` : workspace, build, tests et script de déploiement.
- OQ-ROBUSTAMATH-3 et OQ-ROBUSTAMATH-4 : la forme de l'import suit leurs Propositions.
- Après la mise en ligne depuis pyramids : archivage du dépôt GitHub `symetries`, par l'éditeur.
