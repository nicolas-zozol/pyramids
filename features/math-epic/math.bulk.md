# Epic ROBUSTAMATH

**Last update:** 2026-12-06
**Epic:** math

10 entries across 5 documents: 2 gaps, 8 open questions.
0 filled Resolutions ready for `bulker resolve`, 10 pending.

### Epic OQ (math.epic.md)

Open Questions:

- OQ-ROBUSTAMATH-1: Où sont servis les jeux : machine Robusta derrière le proxy Netlify actuel, ou Netlify avec le site ?
- Proposition: la machine, derrière le proxy actuel ; `apps/games` se déploie par un script depuis pyramids, `robusta-build` et Netlify ne changent pas.
- Rationale: des fichiers statiques sans crédit ; sur Netlify chaque mise en ligne de la production coûte 15 crédits sur 300 et la règle d'ignorance devrait surveiller `apps/games`.
- Rloq: true
- Resolution:

- OQ-ROBUSTAMATH-2: La home Robusta Math vit-elle dans `apps/games` (servie avec les jeux) ou dans `apps/robusta-build` (prérendue, design system, SEO du site) ?
- Proposition: dans `apps/games`, avec les tokens du design system et les hreflang écrits à la main.
- Rationale: `/math/*` reste un seul bloc servi par la machine, et changer la home ne coûte aucun déploiement Netlify ; le site v2 ne bouge pas.
- Rloq: true
- Resolution:

- OQ-ROBUSTAMATH-3: Comment le code de symetries entre-t-il dans pyramids : avec son historique (8 commits, dépôt ensuite archivé) ou en copie sans historique ?
- Proposition: avec l'historique, fusionné sous `apps/games/symetries` (subtree), le dépôt GitHub d'origine archivé après la mise en ligne depuis pyramids.
- Rationale: 3,8 Mo seulement, et l'archivage évite deux sources de vérité ; le `deploy.sh` du dépôt d'origine est remplacé par celui d'`apps/games`.
- Rloq: true
- Resolution:

- OQ-ROBUSTAMATH-4: Garde-t-on la contrainte du fichier unique de symetries (née de la CSP de l'artefact claude.ai) ou les pages publiées peuvent-elles charger des fichiers ?
- Proposition: symetries garde son fichier unique par langue dans cette epic ; `packages/games` et `packages/assets` restent utilisables par esbuild en inline, et les fichiers externes (mp3) ne servent qu'aux jeux hébergés.
- Rationale: l'artefact claude.ai reste une façon de livrer le jeu, et le fichier unique est déjà testé ; le jeu des suites, avec ses mp3, tranchera pour lui-même.
- Rloq: true
- Resolution:

- OQ-ROBUSTAMATH-6: Comment garde-t-on les sources audio lourdes (130 Mo de WAV et FLAC) : Git LFS, ou hors git avec seulement le catalogue, le script et les mp3 produits ?
- Proposition: hors git : `rock-8bits/` ignoré, `sources.json`, `scripts/`, crédits et les mp3 de `dist/` versionnés.
- Rationale: le dépôt reste léger et une build depuis un clean checkout marche (BR-PYRAMID-5) ; les sources se retéléchargent depuis OpenGameArt grâce aux URLs du catalogue.
- Rloq: true
- Resolution:

## Story GAMESPACKAGE

### Story OQ (games-package/games-package.story.md)

Gaps:

- Gap-GAMESPACKAGE-1: OQ-ROBUSTAMATH-5 range traduction, splash et PWA dans ce que le jeu des suites lit déjà, mais il n'en lit aucun : garde-t-on ce périmètre ou seulement stockage et audio ?
- Proposition: stockage et bus audio seulement ; traduction, splash et PWA restent dans `apps/games/symetries` jusqu'à ce qu'un jeu les demande.
- Rationale: l'artefact des suites est en français seul, sans splash, sans manifeste ni service worker, et son epic prévoit un jeu `fr` seul ; le splash de symetries est un script simple, minifié à part, qui lit déjà `symstars:` et le contexte audio de la page avant le bundle, donc il ne peut pas importer le module. `suites-epic` cite pourtant la traduction parmi ce que le jeu consomme : elle suit cette réponse.
- Rloq: true
- Resolution:

Open Questions:

- OQ-GAMESPACKAGE-2: Le bus audio reçoit-il l'URL des morceaux du jeu, ou `packages/games` dépend-il de `packages/assets` pour les résoudre ?
- Proposition: le jeu fournit `trackUrl`, tirée de `AssetCatalog.trackPath` ; le module `games` ne dépend pas de `assets`.
- Rationale: les suites servent leurs mp3 sous `/math/suites/music/` et symetries n'en lit aucun, donc le dossier de service est propre à chaque jeu ; un module sans dépendance sort plus simplement du dépôt si un jour il doit servir un autre site. Cela retire la flèche `games` vers `assets` du schéma de l'epic.
- Rloq: true
- Resolution:

## Story MATHSEO

### Story OQ (math-seo/math-seo.story.md)

Open Questions:

- OQ-MATHSEO-1: robots.txt de robusta.build nomme-t-il `/math/sitemap.xml` à la place du sitemap de symetries, au prix d'une ligne dans le site v2 ?
- Proposition: oui, une ligne dans `OTHER_SITEMAPS` de `src/seo/sitemap.ts`, son test et la mention du README ; `/math/symetries/sitemap.xml` reste servi, non déclaré.
- Rationale: un sitemap sous `/math/symetries/` ne peut lister que ses propres pages, donc pas la home ; un seul sitemap évite d'en déclarer deux qui se recoupent. Sans cette ligne, la home n'est découverte que par ses liens.
- Rloq: true
- Resolution:

## Story MATHHOME

### Story OQ (robusta-math-home/robusta-math-home.story.md)

Gaps:

- Gap-MATHHOME-1: Aucun canvas, design system ni handoff de la home n'existe : le CLAUDE.md de pyramids n'a pas de section `## Claude Design`. Qui les crée, et où vivent-ils ?
- Proposition: l'éditeur crée dans Claude Design le canvas de la home sur le design system de robusta.build, ajoute la section `## Claude Design` au CLAUDE.md de pyramids, et pose le handoff et son journal à côté de cette story ; le code attend le handoff.
- Rationale: design et textes se décident dans le canvas et le code ne les invente pas ; ce que seul l'éditeur peut faire, et la story ne peut pas être portée sans.
- Rloq: true
- Resolution:

## Story SYMIMPORT

### Story OQ (symetries-import/symetries-import.story.md)

Open Questions:

- OQ-SYMIMPORT-1: Le dépôt d'origine a des changements non commités (`CLAUDE.md`, `handoff/` de Claude Design) : les emporte-t-on dans l'import, et quand ?
- Proposition: l'historique fusionné s'arrête au dernier commit ; une fois Lily d'accord, une copie de `CLAUDE.md` et de `handoff/` est commitée à part sous `apps/games/symetries`, le dépôt d'origine n'étant jamais modifié.
- Rationale: ces fichiers n'ont pas d'historique à conserver et leur état dépend de ce que Lily veut garder, ce que seul l'éditeur sait.
- Rloq: true
- Resolution:
