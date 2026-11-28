---
lastUpdate: '2026-11-28'
feature: font-and-asset-weight
infix: FONTASSETWEIGHT
status: ACTIVE
---

# Story : Alléger les polices et le wordmark

## Story

En tant que visiteur de robusta.build, je veux que le texte s'affiche dans la bonne police sans attendre et que le logo du site pèse peu, afin que la page RB Compound s'affiche plus vite sans changer d'aspect.

## Contexte & objectif

La baseline de `performance-baseline` (`apps/robusta-build/README.md`, `## Performance`) confirme l'hypothèse des polices, tout juste au seuil : 150,25 Ko de polices et de wordmark pour un seuil de 150. Quatre fichiers de police (44,8, 14,6, 15,4 et 14,7 Ko, soit 89,6 Ko) et un wordmark SVG de 176 Ko à la source, environ 60 Ko servi compressé. Score mobile 88, LCP d'environ 3,3 s, budget de 90 manqué. Le wordmark est un seul chemin SVG aux coordonnées à une décimale, affiché à 389 px pour un `viewBox` de 1597 px.

Le but : sortir du seuil `fonts` de `performance-budgets.json` (150 Ko), pas passer sous 75 Ko : viser plus bas demanderait de sous-ensembler les polices ou d'abandonner l'italique, ce qui change l'aspect. Deux leviers, dans le dépôt et sans optimiseur au build. Les polices : seul IBM Plex Sans normal, que rend le haut de chaque page, est préchargé depuis la route racine ; `fonts.css` ne change pas. Seul le wordmark fait baisser le poids ; seul le préchargement change l'ordre de chargement. Le wordmark : le fichier SVG est allégé une fois, à la source, sans changer son dessin ni son rendu à 389 px en 2x ; l'outil est svgo lancé une fois par `npx`, jamais ajouté en dépendance, et le résultat est commité. Au besoin, la précision des coordonnées descend au demi-unité plutôt que de retracer une courbe.

Hors périmètre : les attributs de chargement des `<img>` et la mascotte pmf (`image-loading`), le fond de la bande pmf (`pmf-background`), le poids de `rb-compound.css` et de `sketch.css` (`css-js-weight`, `rb-compound.css` ne s'édite pas dans le dépôt), le sous-ensemble des polices, l'abandon d'une chasse Mono ou de l'italique.

## Acceptance Criteria

- AC-FONTASSETWEIGHT-1 : Given une page prérendue des trois Locales (`en`, `fr`, `es`), When un visiteur arrive en haut de page, Then le fichier de police du premier affichage, IBM Plex Sans normal, est demandé dès le HTML par un seul `preload` posé par la route racine (mode CORS, même lien sur les trois Locales), et la police de secours est remplacée sans que le CLS dépasse celui de la baseline.
- AC-FONTASSETWEIGHT-2 : Given les polices déclarées dans `src/styles/fonts.css`, When la page RB Compound s'affiche, Then chaque fichier de police téléchargé sert à un texte de la page, aucun `preload` ne nomme un fichier que la page n'utilise pas (italique, Caveat), et ces fichiers ne sont téléchargés que sur les pages qui les utilisent. Les déclarations existantes restent ; ce critère se vérifie à la liste réseau de la page.
- AC-FONTASSETWEIGHT-3 : Given le wordmark `robusta-build-wordmark.svg`, When il est rendu dans l'en-tête et le pied de page, Then son fichier source pèse 88 Ko ou moins (176 Ko à la baseline), et un diff de pixels à 389 px, en 1x et en 2x, reste sous le seuil fixé par le design ; l'en-tête et le pied de page montrent le même dessin.
- AC-FONTASSETWEIGHT-4 : Given la mesure rejouée sur le commit combiné des stories de l'epic (`yarn workspace @robusta/robusta-build run measure`), When elle s'achève, Then le verdict `fonts` n'est plus confirmé (moins de 150 Ko de polices et de wordmark), le rapport nomme le commit mesuré, et le score Lighthouse mobile n'est pas inférieur à 88 sur les trois Locales.
- AC-FONTASSETWEIGHT-5 : Given les cas limites, When ils sont rejoués, Then un navigateur sans JavaScript affiche le texte dans les bonnes polices ; un navigateur qui refuse le préchargement affiche le texte dans la police de secours puis dans la bonne, sans texte invisible ; un texte en gras ou en italique d'un poids déclaré garde son dessin ; une page sans Caveat ni italique ne les télécharge ni ne les précharge, et une page qui les utilise les télécharge seule ; un `preload` sans `crossorigin` ne charge pas la police deux fois ; le `alt` du wordmark, et le CSS du canvas ne changent pas ; l'URL `logo` des données structurées garde sa construction (`${SITE_ORIGIN}${wordmarkSrc}`) et désigne le wordmark servi, son hash de contenu changeant avec le fichier allégé.

## Boundaries

Aucune API entre l'app et le module ne change : `src/design-system/assets.ts` importe toujours `robusta-build-wordmark.svg` de `packages/robusta-design-system/assets` par le même chemin, et l'export `wordmarkSrc` garde son nom. Le fichier SVG est remplacé par une version plus légère (même `viewBox`, même `<title>`, même `aria-label`). Côté app, la tête du document, `src/routes/__root.tsx` (un lien `preload` vers IBM Plex Sans normal), change ; `src/styles/fonts.css` ne change pas ; ce contrat de tête est interne à l'app. `rb-compound.css` ne s'édite pas (copie verbatim du canvas).

## Documentation updates

- change `## Performance` in `apps/robusta-build/README.md` — why: ajouter le bloc de la mesure après correction, daté de son commit, sans toucher à la baseline
- change `apps/robusta-build/robusta-build.archi.md` — why: dire que seul IBM Plex Sans normal est préchargé, depuis la route racine
- change `packages/robusta-design-system/README.md` et `design-system.archi.md` — why: le wordmark est allégé, son poids et sa méthode d'allègement à la source (pas d'optimiseur au build)

## Dependencies

- Dep 1 : aucune bloquante. `image-loading` (B2, en cours) change les attributs des `<img>`, dont celui du wordmark dans `Header.tsx` ; cette story ne touche que le fichier SVG et les liens de `__root.tsx`, pas le balisage de `Header.tsx`.
- Dep 2 : les mesures de `image-loading` et de cette story se lisent sur des commits distincts ; rejouer `yarn measure` après la fusion des deux ; le verdict `fonts` se lit sur le commit combiné.
