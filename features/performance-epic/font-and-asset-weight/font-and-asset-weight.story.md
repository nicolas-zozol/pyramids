---
lastUpdate: '2026-11-28'
feature: font-and-asset-weight
infix: FONTASSETWEIGHT
status: SUBMITTED
statusDate: '2026-11-28'
commit: 'b60d867'
---

# Story : Alléger les polices et le wordmark

## Story

En tant que visiteur de robusta.build, je veux que le texte s'affiche dans la bonne police sans attendre et que le logo du site pèse peu, afin que la page RB Compound s'affiche plus vite sans changer d'aspect.

## Contexte & objectif

La baseline mesurait 150,25 Ko de polices et de wordmark pour un seuil de 150, le wordmark SVG pesant 176 Ko à la source. Livré : IBM Plex Sans normal préchargé depuis la route racine, wordmark passé à 68 342 octets par svgo (précision 1, lancé une fois, résultat commité). Mesure `--css 14118d5` : 114,3 Ko, verdict `fonts` non concluant (sous 150), score mobile 90, 92 et 93.

## Delivered

### Requirements

- R-FONTASSETWEIGHT-01: `head().links` de `src/routes/__root.tsx` ajoute, après les cinq feuilles, un lien `rel="preload"`, `as="font"`, `type="font/woff2"`, `crossOrigin="anonymous"` vers `ibm-plex-sans-latin-wght-normal.woff2`, importé par `?url`. La liste `STYLESHEETS` et son ordre ne changent pas.
- R-FONTASSETWEIGHT-02: aucun lien de préchargement ne nomme `ibm-plex-sans-latin-wght-italic.woff2`, `caveat-latin-wght-normal.woff2` ni un fichier `ibm-plex-mono`.
- R-FONTASSETWEIGHT-03: `src/styles/fonts.css` et `src/styles/fonts.spec.ts` ne changent pas : les déclarations existantes restent (AC-FONTASSETWEIGHT-2).
- R-FONTASSETWEIGHT-21: `packages/robusta-design-system/assets/robusta-build-wordmark.svg` est remplacé par la sortie de svgo : seul l'attribut `d` du `<path>` change ; le fichier pèse 88 000 octets ou moins.
- R-FONTASSETWEIGHT-22: au plus 0,5 % des pixels du rendu diffèrent (canal RGBA écarté de plus de 64 sur 255), en 1x comme en 2x. Mesuré : 0,0066 % en 1x, 0,0059 % en 2x.
- R-FONTASSETWEIGHT-23: l'export du wordmark, `assets.ts`, `Header.tsx`, `Footer.tsx`, le `alt` et `seopyramids.config.ts` ne changent pas.
- R-FONTASSETWEIGHT-41: `src/routes/-heads.spec.tsx` vérifie la tête de la route racine sur une page de chaque Locale.
- R-FONTASSETWEIGHT-61: le HTML prérendu des pages, d'un article et de `404.html` porte le même préchargement.
- R-FONTASSETWEIGHT-62: la mesure `--css 14118d5` est consignée dans `## Performance` du README de l'app.

### Acceptance Criteria

- AC-FONTASSETWEIGHT-1 : Given une page prérendue des trois Locales, When un visiteur arrive en haut de page, Then IBM Plex Sans normal est demandé dès le HTML par un seul `preload` posé par la route racine, sans CLS au-delà de la baseline.
- AC-FONTASSETWEIGHT-2 : Given les polices de `fonts.css`, When la page RB Compound s'affiche, Then chaque fichier téléchargé sert à un texte de la page et aucun `preload` ne nomme un fichier inutilisé.
- AC-FONTASSETWEIGHT-3 : Given le wordmark, When il est rendu dans l'en-tête et le pied de page, Then son fichier pèse 88 Ko ou moins et le diff de pixels à 389 px reste sous le seuil.
- AC-FONTASSETWEIGHT-4 : Given la mesure rejouée, When elle s'achève, Then le verdict `fonts` n'est plus confirmé, le rapport nomme le commit, et le score mobile n'est pas inférieur à 88 sur les trois Locales.
- AC-FONTASSETWEIGHT-5 : Given les cas limites, When ils sont rejoués, Then sans JavaScript, sans préchargement, en gras ou en italique, sans Caveat ni italique, `preload` en mode CORS, `alt` et données structurées : aucun changement d'aspect ni double téléchargement.

## Boundaries

Aucune API entre l'app et le module ne change : `src/design-system/assets.ts` importe toujours `robusta-build-wordmark.svg` par le même chemin, `wordmarkSrc` garde son nom. Le fichier SVG est plus léger (même `viewBox`, `<title>`, `aria-label`). Côté app, la tête de `src/routes/__root.tsx` (`FONT_PRELOADS`, un lien `preload`) est interne ; `fonts.css` et `rb-compound.css` ne changent pas.

## Decisions

- 2026-11-28 — wordmark en précision 1 de svgo, sans passer à 0. Why: 68 342 octets, sous 88 000, diff de pixels 0,0066 % (OQ-FONTASSETWEIGHT-3).
- 2026-11-28 — `yarn measure` corrigé dans le même commit : une police préchargée compte une fois, le verdict `fonts` n'est plus NaN sur `fr`. Why: sans cela la mesure surévaluait les polices.
- 2026-11-28 — verdict `fonts` non concluant à 114,3 Ko. Why: sous 150, au-dessus de 75, les polices ne se sous-ensemblent pas (OQ-FONTASSETWEIGHT-2).

## Documentation updates

- changed `## Performance` in `apps/robusta-build/README.md`
- changed `apps/robusta-build/robusta-build.archi.md`
- changed `packages/robusta-design-system/README.md` et `design-system.archi.md`

## Dependencies

- Dep 1 : `image-loading` : lifted, mesure rejouée sur du code égal à b60d867.
