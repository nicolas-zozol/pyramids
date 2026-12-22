---
lastUpdate: '2026-12-06'
epic: math-epic
infix: ROBUSTAMATH
version: POC
module: games
---

# Epic : Robusta Math, les jeux de maths dans pyramids

## Epic

En tant qu'éditeur de robusta.build, je veux que les jeux de maths vivent dans le dépôt pyramids, sur une base commune (`apps/games`, `packages/games`, `packages/assets`) et derrière une page d'accueil « Robusta Math », afin d'attirer des visiteurs vers robusta.build et de montrer qu'on construit vite un vrai logiciel avec des agents, avec des jeux soignés, jouables et utiles à l'élève.

Cette epic migre le premier jeu, Symétrie Stars, et prépare la place du second (les suites, N+1 — Album Récurrence), qui aura sa propre epic.

## Contexte & architecture cible

Constat au 2026-12-06 :

- Symétrie Stars (jeu de Lily) vit dans son propre dépôt, `github.com/nicolas-zozol/symetries` (8 commits, 3,8 Mo de `.git`, `dist/` commité). Une appli web mobile en un seul fichier HTML autonome : JS vanilla, Three.js 0.170, esbuild, 44 figures, 3 modes (Idol Stage, Atelier pliage, Cahier d'exos), 2 thèmes, PWA, trois langues (`fr` à la racine, `en`, `es`), 8 parcours Playwright. Son `CLAUDE.md` et son `handoff/` (Claude Design) ont des changements non commités à l'écriture de cette epic.
- Il est en ligne et indexé : `https://www.robusta.build/math/symetries/` (fr), `/en/`, `/es/`. `/math/` redirige en 302 vers `/math/symetries/en/`. Chemin d'une requête : Netlify (`apps/robusta-build/netlify.toml`, règle 200 forcée `/math/*`) vers `machine.robusta.build`, Caddy partagé de `robusta-machine`, conteneur `math`. Le déploiement part du dépôt `symetries` (`deploy/deploy.sh`), sans toucher à Netlify.
- Les suites : un artefact claude.ai, un `index.html` français de 187 Ko et 8 mp3 dans `music/` (≈ 26 Mo), pour le tronc commun de première. Contexte seulement ici.
- `packages/music-assets` (non versionné, 154 Mo, commencé par une autre session) : sources WAV et FLAC d'OpenGameArt, `sources.json`, `scripts/build.py` (ffmpeg, MP3 VBR V0, −14 LUFS), sortie `dist/rock-8bits/` (24 Mo) et crédits. C'est le premier contenu de `packages/assets`.
- Netlify : un déploiement de production coûte 15 des 300 crédits mensuels, et FIX-PYRAMID-3 saute la build quand le site n'est pas touché. La règle d'ignorance surveille `apps/robusta-build` et les workspaces qu'il atteint.

Cible : trois nouveaux éléments du dépôt, chaque jeu un dossier de `apps/games`, la page Robusta Math à côté. Le site v2 de robusta.build ne change pas dans cette epic (OQ-ROBUSTAMATH-1 et 2).

```
  app games
  /math/ (home) · /math/symetries/ · (plus tard) /math/suites/
     │                  │
     │ library          │ library
     ↓                  ↓
  module design-system  module games ─────→ module assets
  (tokens de la home)   (socle des jeux)    (images, sons)

  app robusta-build ──proxy 200 forcé /math/*──→ machine.robusta.build
  (inchangée)                                    Caddy → conteneur math
```

## Stories de l'epic

Aucune story écrite : voir À faire.

## Boundaries

```
  app games [new: games-app-skeleton, symetries-import, robusta-math-home]
     │                │                       │
     │ library        │ library               │ library
     ↓                ↓                       ↓
  module games     module assets          module design-system
  [new: games-     [new: assets-          (tokens, inchangé)
   package]         package]
```

### library API of module `games` — new

Client code: app `games`. Le socle que le jeu des suites réutilisera ; il ne reçoit que ce que deux jeux utilisent (voir OQ-ROBUSTAMATH-5). Esquisse :

```ts
type Locale, GameMeta, TrackRef

interface Translator {
  /** la clé est la phrase française source, comme dans symetries */
  tr(phrase: string, vars?: Record<string, string | number>): string;
  plural(n: number, singular: string, plural: string): string;
}

interface AudioBus {
  /** démarre au premier toucher ; le bouton ♪ coupe tout le bus */
  play(track: TrackRef): void;
  setMuted(muted: boolean): void;
}

interface GameStore {
  /** localStorage sous le préfixe du jeu, dans un try/catch */
  get(key: string): string | null;
  set(key: string, value: string): void;
}
```

### library API of module `assets` — new

Client code: app `games`, module `games`. Images et sons partagés, avec leurs crédits ; les sources lourdes n'y sont pas versionnées (OQ-ROBUSTAMATH-6).

```ts
type Track, Credit

interface AssetCatalog {
  /** chemin du fichier publié, ex. rock-8bits/alison-night.mp3 */
  trackPath(id: string): string;
  credits(): Credit[];
}
```

### HTTP API of app `games` — new

Pages statiques servies sous `/math`, URLs actuelles conservées :

- `/math/` : la home Robusta Math (aujourd'hui un 302 vers `/math/symetries/en/`).
- `/math/symetries/`, `/math/symetries/en/`, `/math/symetries/es/` : le jeu, une page autonome par langue, manifeste PWA et service worker propres à chaque langue.
- `/math/sitemap.xml` ou le sitemap de symetries, déclaré par le `robots.txt` de robusta.build.

## Fait

Rien de livré.

## À faire

- story à écrire : `games-app-skeleton` — le workspace `apps/games` (build, tests, dossier par jeu), le déploiement de `/math` depuis pyramids, la règle d'ignorance de Netlify si besoin ; forme finale selon OQ-ROBUSTAMATH-1
- story à écrire : `symetries-import` — le code de Symétrie Stars dans `apps/games/symetries`, historique conservé, build en fichier unique par langue, 8 parcours Playwright verts, URLs `/math/symetries/<lang>/` inchangées, après `games-app-skeleton`
- story à écrire : `assets-package` — `packages/assets` : reprise du contenu de `packages/music-assets` (catalogue, pipeline, crédits), règle de versionnement des sources lourdes, après `games-app-skeleton`
- story à écrire : `games-package` — `packages/games` : extraction du socle réutilisable depuis symetries (traduction, bus audio, stockage, splash et PWA), après `symetries-import` et `assets-package`
- story à écrire : `robusta-math-home` — la page Robusta Math, conçue dans Claude Design par handoff, la fin du 302 de `/math/`, après `symetries-import`
- story à écrire : `math-seo` — sitemap et hreflang de `/math`, canonical, données structurées, liens depuis robusta.build, après `robusta-math-home`
- epic suivante, à écrire à part : `suites-epic` — import du jeu des suites dans `apps/games/suites`, après `games-package`

## Décisions structurantes

- 2026-12-06 — Les URLs `/math/symetries/`, `/en/` et `/es/` restent telles quelles. Pourquoi : elles sont en ligne et indexées ; un changement coûterait le référencement.
- 2026-12-06 — Chaque jeu est un dossier de `apps/games`, et `/math/<jeu>/` son adresse. Pourquoi : le jeu des suites arrive à côté sans toucher au premier.
- 2026-12-06 — `packages/music-assets` devient `packages/assets` (son contenu y est repris par `assets-package`) ; la session qui l'a commencé n'est pas touchée avant. Pourquoi : un seul module pour les images et les sons.
- 2026-12-06 — Chaque jeu garde ses textes, français comme langue source, `fr`, `en`, `es` pour symetries ; les suites seront en français seul. Pourquoi : c'est le modèle de symetries, déjà testé.
- 2026-12-06 — Le design system reste celui de robusta.build pour la home ; les jeux gardent leurs thèmes (kawaii, rock). Pourquoi : la home est de la marque, les jeux ont leur identité.

## Open Questions & Gaps

### Open Questions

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

- OQ-ROBUSTAMATH-5: Que contient `packages/games` à la fin de cette epic, alors qu'un seul jeu l'utilise (BR-PYRAMID-12) ?
- Proposition: seulement ce que le jeu des suites lit déjà dans son artefact (traduction, bus audio avec playlist, stockage, splash et PWA), extrait après l'import et après un coup d'œil au jeu des suites.
- Rationale: ce qu'un seul site utilise appartient à ce site ; les concepts vraiment partagés se déduisent de deux jeux, pas d'un seul.
- Rloq: false
- Resolution: lgtm (epicman)

- OQ-ROBUSTAMATH-6: Comment garde-t-on les sources audio lourdes (130 Mo de WAV et FLAC) : Git LFS, ou hors git avec seulement le catalogue, le script et les mp3 produits ?
- Proposition: hors git : `rock-8bits/` ignoré, `sources.json`, `scripts/`, crédits et les mp3 de `dist/` versionnés.
- Rationale: le dépôt reste léger et une build depuis un clean checkout marche (BR-PYRAMID-5) ; les sources se retéléchargent depuis OpenGameArt grâce aux URLs du catalogue.
- Rloq: true
- Resolution:

## Hors scope

- Le jeu des suites (N+1 — Album Récurrence) : son import a sa propre epic, `suites-epic`.
- Les autres activités de maths (matrices, physique) évoquées par symetries.
- La refonte de l'apparence ou des règles de Symétrie Stars : la migration ne change pas le jeu.
- Les tests sur de vrais téléphones, listés dans les limites connues de symetries.
- Le site v2 de robusta.build (`apps/robusta-build`), sauf si OQ-ROBUSTAMATH-1 ou 2 en décide autrement.
- Le dépôt `symetries` d'origine : lu, jamais modifié.
