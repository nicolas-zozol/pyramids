# Design: Alléger les polices et le wordmark

**Last update:** 2026-11-28
**Feature:** font-and-asset-weight
**Infix:** FONTASSETWEIGHT
**Status:** APPROVED (2026-11-28 — validated by boss atw)
**Sources:** [story](font-and-asset-weight.story.md), [brainstorm](font-and-asset-weight.brainstorm.md), [epic](../performance.epic.md)

## Goal

La route racine ajoute un `<link rel="preload">` vers le fichier IBM Plex Sans normal, le seul fichier de police que le haut de chaque page rend. Le fichier `robusta-build-wordmark.svg` est réécrit une fois, à la source, par svgo lancé par `npx` : seul l'attribut `d` de son chemin change. `fonts.css`, les attributs des `<img>` et `rb-compound.css` ne changent pas. Le pourquoi : [story](font-and-asset-weight.story.md).

## Boundaries

Aucune API entre l'app et le module ne change : l'export `./assets/robusta-build-wordmark.svg` et `wordmarkSrc` gardent nom et chemin, seul le contenu du fichier change. La tête du document est du code interne à l'app.

```
  Arrow = depends on, from client code to the API it uses.
  Zoom: apps and modules.

  app robusta-build [modified: head of route __root]
        │
        │ library: @robusta/pyramids-design-system/assets/robusta-build-wordmark.svg
        │          (path unchanged, file content modified)
        ↓
  module robusta-design-system [modified: one asset file]
```

### Tête de la route `__root` de l'app `robusta-build` — modified

Code interne, sans API : c'est le contrat que `-heads.spec.tsx` et le HTML prérendu vérifient. `head().links` garde ses cinq feuilles, dans leur ordre, puis ajoute une liste de préchargements de police, distincte de `STYLESHEETS`.

```ts
type AssetUrl = string // l'URL hachée que Vite publie

// apps/robusta-build/src/routes/__root.tsx
// import '@fontsource-variable/ibm-plex-sans/files/ibm-plex-sans-latin-wght-normal.woff2?url'
const FONT_PRELOADS: AssetUrl[] // un seul fichier : IBM Plex Sans normal
```

HTML prérendu, sur chaque page et chaque Locale :

```html
<link rel="stylesheet" href="…">   <!-- les cinq feuilles, inchangées -->
<link rel="preload" as="font" type="font/woff2" crossorigin="anonymous"
      href="/assets/ibm-plex-sans-latin-wght-normal-<hash>.woff2">
```

Garanties :

- L'`href` du préchargement est l'URL que la feuille bâtie donne au `@font-face` IBM Plex Sans normal : un seul fichier dans `dist/client/assets`.
- Aucun préchargement ne nomme l'italique, Caveat ni un fichier IBM Plex Mono : les trois fichiers Mono de RB Compound restent découverts par la feuille.
- La liste est la même sur toutes les pages, `en`, `fr` et `es`, 404 comprise.

### Fichier `assets/robusta-build-wordmark.svg` du module `robusta-design-system` — modified

Le fichier change, son export non. Client code : `src/design-system/assets.ts` de l'app, inchangé, puis `Header`, `Footer` et `logo` de `seopyramids.config.ts`.

```
<svg xmlns viewBox="2 27 1597 273" width="1597" height="273" role="img" aria-label="Robusta Build">  inchangé
  <title>Robusta Build</title>                                                                       inchangé
  <path id="wordmark" fill="#0B0C0C" fill-rule="evenodd" d="…"/>                                     seul d change
```

Garanties :

- Le fichier pèse 88 000 octets ou moins (176 385 à la baseline).
- Rendu à 389 px de large, en 1x et en 2x, il reste sous le seuil de diff de R-FONTASSETWEIGHT-22.

## Technical Constraints

- Une police se télécharge toujours en mode CORS, sans identifiants. Un `preload` sans `crossorigin` ne correspond pas à cette requête et le fichier part deux fois. L'objet de lien de TanStack devient les props d'un `<link>` React : `crossOrigin: 'anonymous'`.
- Vite publie une fois un fichier importé par `?url` et référencé par un `url()` de CSS : même fichier, même nom haché. Le `?url` d'un sous-chemin de paquet passe par l'export `./files/*.woff2` de `@fontsource-variable/ibm-plex-sans`, celui que `fonts.css` et `fonts.spec.ts` résolvent déjà.
- `type="font/woff2"` : un navigateur qui ne lit pas ce type ignore le lien. `font-display: swap` de `fonts.css` couvre le navigateur qui ignore le préchargement.
- Le préchargement est dans le HTML prérendu : il agit sans JavaScript.
- Le navigateur télécharge un fichier de `@font-face` dès qu'un texte rendu l'emploie, dans la vue ou non. Le préchargement ne change que le moment de la requête, pas la liste des fichiers ni leur poids.
- svgo 4, lancé une fois par `npx -y svgo@4`, avec une config hors du dépôt qui n'active que le plugin `convertPathData` (`floatPrecision` 1, puis 0 si le fichier dépasse 88 000 octets). Le `preset-default` est exclu : `cleanupIds` retire un `id` non référencé et d'autres plugins réécrivent les attributs de la racine. svgo n'entre dans aucun `package.json`. Sa précision compte en décimales : le demi-unité que nomme la story n'existe pas, la précision 1 puis 0 le remplace. Au facteur 0,24 du rendu à 389 px, un arrondi à l'entier déplace un point de 0,12 px en 1x et de 0,24 px en 2x.
- Diff de pixels, une fois, hors du dépôt : Chrome (`/Applications/Google Chrome.app`) piloté par `puppeteer-core` 25.19.0, déjà dans les devDependencies de l'app. L'ancien et le nouveau fichier sont rendus en `<img>` de 389 px de large sur fond blanc, en `deviceScaleFactor` 1 puis 2, et comparés pixel à pixel par `getImageData` d'un canvas. Aucune dépendance ajoutée.
- L'URL du wordmark porte le hash de son contenu : le nouveau fichier en reçoit un nouveau. `logo` garde sa construction, `${SITE_ORIGIN}${wordmarkSrc}`, et désigne le fichier allégé ; l'ancienne URL disparaît du déploiement suivant.
- Le verdict `fonts` de `yarn measure` additionne le poids transféré des polices et celui du wordmark (`scripts/performance-report.mjs`), servis en gzip par le serveur local de la mesure.

## Requirements

Polices :

- R-FONTASSETWEIGHT-01: `head().links` de `src/routes/__root.tsx` ajoute, après les cinq feuilles, un lien `rel="preload"`, `as="font"`, `type="font/woff2"`, `crossOrigin="anonymous"` vers `ibm-plex-sans-latin-wght-normal.woff2`, importé par `?url`. La liste `STYLESHEETS` et son ordre ne changent pas.
- R-FONTASSETWEIGHT-02: aucun lien de préchargement ne nomme `ibm-plex-sans-latin-wght-italic.woff2`, `caveat-latin-wght-normal.woff2` ni un fichier `ibm-plex-mono`.
- R-FONTASSETWEIGHT-03: `src/styles/fonts.css` et `src/styles/fonts.spec.ts` ne changent pas : les déclarations existantes restent (AC-FONTASSETWEIGHT-2).

Wordmark :

- R-FONTASSETWEIGHT-21: `packages/robusta-design-system/assets/robusta-build-wordmark.svg` est remplacé par la sortie de svgo selon les Technical Constraints : seul l'attribut `d` du `<path>` change ; la racine `<svg>`, `<title>`, `id`, `fill` et `fill-rule` restent octet pour octet. Le fichier pèse 88 000 octets ou moins.
- R-FONTASSETWEIGHT-22: le diff de pixels des Technical Constraints compte un pixel différent quand l'un de ses canaux RGBA s'écarte de plus de 64 sur 255. Au plus 0,5 % des pixels du rendu diffèrent, en 1x comme en 2x. La précision 1 est essayée d'abord ; si aucune précision ne tient à la fois le poids et ce seuil, le fichier n'est pas remplacé et l'écart remonte à la story.
- R-FONTASSETWEIGHT-23: l'export `./assets/robusta-build-wordmark.svg` de `packages/robusta-design-system/package.json`, `src/design-system/assets.ts`, `Header.tsx`, `Footer.tsx`, le `alt` du wordmark et `seopyramids.config.ts` ne changent pas.

Tests :

- R-FONTASSETWEIGHT-41: `src/routes/-heads.spec.tsx` vérifie la tête de la route racine sur une page de chaque Locale : un seul lien `preload`, avec les quatre attributs de R-FONTASSETWEIGHT-01 et un `href` qui nomme `ibm-plex-sans-latin-wght-normal`, la même liste sur `en`, `fr` et `es`, aucun préchargement de R-FONTASSETWEIGHT-02, les cinq feuilles inchangées.

Mesure :

- R-FONTASSETWEIGHT-61: sur `dist/client` bâti, le HTML de `/rb-compound`, `/fr/rb-compound`, `/es/rb-compound`, d'un article et de `404.html` porte le même préchargement, dont l'`href` est l'URL du `@font-face` IBM Plex Sans normal de la feuille bâtie.
- R-FONTASSETWEIGHT-62: `yarn workspace @robusta/robusta-build run measure --css 14118d5` tourne sur le commit qui porte cette story et `image-loading`, l'arbre de `apps/robusta-build` propre. Un bloc nouveau de `## Performance` du README de l'app, daté de ce commit, consigne : le verdict `fonts` sous 150 Ko, quatre fichiers de police dans la liste réseau (IBM Plex Sans normal et les trois IBM Plex Mono), le score mobile de chaque Locale, le CLS de la série courante face à celui de la série de référence. La baseline ne change pas. Le poids source du wordmark, sa précision et le résultat du diff vont dans `packages/robusta-design-system/README.md`, selon le plan de documentation de la story.

## Acceptance Criteria

- AC-FONTASSETWEIGHT-1 : Given une page prérendue des trois Locales (`en`, `fr`, `es`), When un visiteur arrive en haut de page, Then le fichier de police du premier affichage, IBM Plex Sans normal, est demandé dès le HTML par un seul `preload` posé par la route racine (mode CORS, même lien sur les trois Locales), et la police de secours est remplacée sans que le CLS dépasse celui de la baseline.
- AC-FONTASSETWEIGHT-2 : Given les polices déclarées dans `src/styles/fonts.css`, When la page RB Compound s'affiche, Then chaque fichier de police téléchargé sert à un texte de la page, aucun `preload` ne nomme un fichier que la page n'utilise pas (italique, Caveat), et ces fichiers ne sont téléchargés que sur les pages qui les utilisent. Les déclarations existantes restent ; ce critère se vérifie à la liste réseau de la page.
- AC-FONTASSETWEIGHT-3 : Given le wordmark `robusta-build-wordmark.svg`, When il est rendu dans l'en-tête et le pied de page, Then son fichier source pèse 88 Ko ou moins (176 Ko à la baseline), et un diff de pixels à 389 px, en 1x et en 2x, reste sous le seuil fixé par le design ; l'en-tête et le pied de page montrent le même dessin.
- AC-FONTASSETWEIGHT-4 : Given la mesure rejouée sur le commit combiné des stories de l'epic (`yarn workspace @robusta/robusta-build run measure`), When elle s'achève, Then le verdict `fonts` n'est plus confirmé (moins de 150 Ko de polices et de wordmark), le rapport nomme le commit mesuré, et le score Lighthouse mobile n'est pas inférieur à 88 sur les trois Locales.
- AC-FONTASSETWEIGHT-5 : Given les cas limites, When ils sont rejoués, Then un navigateur sans JavaScript affiche le texte dans les bonnes polices ; un navigateur qui refuse le préchargement affiche le texte dans la police de secours puis dans la bonne, sans texte invisible ; un texte en gras ou en italique d'un poids déclaré garde son dessin ; une page sans Caveat ni italique ne les télécharge ni ne les précharge, et une page qui les utilise les télécharge seule ; un `preload` sans `crossorigin` ne charge pas la police deux fois ; le `alt` du wordmark, et le CSS du canvas ne changent pas ; l'URL `logo` des données structurées garde sa construction (`${SITE_ORIGIN}${wordmarkSrc}`) et désigne le wordmark servi, son hash de contenu changeant avec le fichier allégé.

Edge cases to test:

- `/fr/rb-compound` et `/es/rb-compound` : même préchargement que `/rb-compound`.
- Un article et la page 404 : même préchargement unique, le fichier IBM Plex Sans normal sert à leur texte.
- Liste réseau de `/rb-compound` : le fichier IBM Plex Sans normal est demandé une seule fois, quatre fichiers de police en tout.
- Un article dont le texte porte un `em` : il télécharge l'italique, aucune page ne le précharge.
- En-tête et pied de page : le même fichier de wordmark, `alt="Robusta Build"` inchangé.
- Données structurées : `logo` vaut `${SITE_ORIGIN}${wordmarkSrc}`, l'URL hachée du wordmark allégé.
- JavaScript désactivé : le préchargement figure dans le HTML prérendu.

## Dependencies

- Depends on: `image-loading` (B2, en cours), commité avant R-FONTASSETWEIGHT-62 : la mesure se lit sur le commit qui porte les deux stories. Les deux stories ne touchent pas les mêmes fichiers : `image-loading` modifie `assets.ts` et les `<img>`, celle-ci le fichier SVG et `__root.tsx`.
- `css-js-weight` (B3) change aussi `head().links` de `__root.tsx`, pour les feuilles. Les préchargements forment une liste à part de `STYLESHEETS` : la story livrée en second fusionne les deux listes, sans autre conflit.
