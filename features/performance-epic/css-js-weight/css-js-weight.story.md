---
lastUpdate: '2026-11-28'
feature: css-js-weight
infix: CSSJSWEIGHT
status: ACTIVE
---

# Story : Chaque page ne charge que le CSS et le JS dont elle se sert

## Story

En tant que visiteur de robusta.build, je veux qu'une page ne télécharge que les feuilles de style et les scripts dont elle se sert, afin qu'elle s'affiche plus vite, quelle que soit la page où j'arrive.

## Contexte & objectif

La route racine lie les cinq mêmes feuilles à toutes les pages, 404 comprise : `rb-compound.css` (92 KB à la source) et `sketch.css` (77 KB) bloquent le rendu d'un article ou d'un listing qui n'en utilise qu'une fraction. La baseline confirme l'hypothèse du CSS bloquant (750 ms de FCP), écarte celle du JS statique (TBT 0 ms) et mesure une feuille de 28 KB en gzip, un score mobile de 88 et un LCP d'environ 3,3 s.

Le CSS ne se coupe pas d'un trait : l'en-tête et le pied de page de chaque page rendent des classes de `rb-compound.css` (11 classes dans `chrome/` : `rb-nav`, `rb-sec`, `rb-logo`, `rb-lang`…). Articles et listings n'utilisent aucune classe `rb-*` ; la Landing page en utilise 77 et la page de RB Compound 97. `rb-compound.css` est la copie verbatim du canvas Claude Design et ne s'édite jamais dans le dépôt : la découpe est une demande `prompt-design-css-split-<AAAA-MM-JJ>.md` posée à côté de la story, signalée en attente, puis une recopie.

Côté JS, `index` (234 KB, 70 KB gzip) et `preload-helper` (128 KB, 43 KB gzip) portent React, TanStack Router et le runtime Start, plus le texte des pages et le code de l'en-tête : pas le socle seul. Ils sont gardés avec cette cause ; sortir le texte des pages devient une autre story, ouverte seulement si le score de 90 reste manqué. Le TBT est nul : le gain visé est du poids téléchargé, pas du temps de script ; on ne refactore rien. Réf : D25.

## Découpe retenue

- Deux feuilles. `rb-compound.css` garde le nom et l'import de la racine : il porte l'en-tête, le pied de page et les primitives `.sk-*` que toute page rend. `rb-compound-sections.css` porte les sections de la Landing page et de la page de RB Compound, leurs règles responsives et la bande pmf.
- La racine lie les feuilles communes ; les deux routes de page ajoutent la feuille de sections dans leur `head`, après la commune.
- `sketch.css` reste entier. Si la mesure après la découpe manque le budget de 90, scinder `sketch.css` est une décision à prendre à ce moment-là, sur les chiffres ; elle touche l'API publique du design system et sort des AC ci-dessous.
- Un script est « au-dessus de 100 KB » en taille brute, la taille gzip écrite à côté.
- Les AC-1 et AC-4 se vérifient sur le HTML et les fichiers de `dist/client` ; `measure` garde ses trois pages de RB Compound.

Ce que ce run livre sans attendre Claude Design : la demande `prompt-design-css-split-<date>.md` (elle fixe les deux noms, la version de départ du canvas qui porte déjà la tuile pmf, et la liste des 11 classes de `chrome/` et des `.sk-*` utilisés hors des deux pages comme « reste commun »), la vérification sur `dist/client`, la cause des scripts de plus de 100 KB, et le test des liens de chaque route écrit contre les deux noms. Le changement des deux `head` et la recopie attendent la réponse.

## Acceptance Criteria

- AC-CSSJSWEIGHT-1 : Given un article, un listing ou la page 404, When la page se charge, Then son HTML ne lie pas `rb-compound-sections.css`, et son en-tête et son pied de page s'affichent comme avant
- AC-CSSJSWEIGHT-2 : Given la Landing page ou la page de RB Compound, dans chaque Locale, When le HTML est lu, Then `rb-compound.css` puis `rb-compound-sections.css` sont liés dans cet ordre, et la page s'affiche comme avant, avec toutes les règles dont elle a besoin
- AC-CSSJSWEIGHT-3 : Given la découpe à demander, When la story est implémentée, Then le dépôt ne contient aucune édition à la main de `src/styles/rb-compound.css`, un fichier `prompt-design-css-split-<date>.md` est posé à côté de la story et signalé en attente, et les feuilles livrées par le canvas sont recopiées octet pour octet
- AC-CSSJSWEIGHT-4 : Given le site construit, When on liste les scripts qu'une page prérendue télécharge, Then chaque fichier de plus de 100 KB brut est réduit, ou gardé avec sa cause et sa taille gzip écrites dans `## Performance` du README de l'app
- AC-CSSJSWEIGHT-5 : Given `yarn workspace @robusta/robusta-build run measure` sur la page de RB Compound en `en`, `fr` et `es`, When la mesure se termine, Then le poids de feuille, le score mobile et le LCP ne sont pas pires que la baseline (28 KB gzip, 88, 3,3 s), à 0,5 KB près pour la feuille, 1 point près pour le score et 75 ms près pour le LCP, et le score est reporté contre le budget de 90 qu'il l'atteigne ou non
- AC-CSSJSWEIGHT-6 : Given les cas limites, When on les rejoue, Then une navigation côté client d'un article vers la page de RB Compound la rend stylée, sans image nue avant l'application de la feuille de sections ; le retour vers un article laisse l'en-tête, le pied de page et l'article identiques, que la feuille de sections reste ou parte ; la page 404, qui ne monte aucun script, a son en-tête et son pied de page stylés par la feuille commune seule ; aucune des 11 classes de `chrome/` ni aucun `.sk-*` utilisé hors des deux pages ne quitte la feuille commune ; la règle de la tuile pmf suit la feuille de sections ; une feuille de sections qui ne charge pas laisse le texte lisible ; les trois Locales se comportent pareil

## Boundaries

```
  canvas Claude Design ──(copie verbatim)──→ app robusta-build [modified]
  module robusta-design-system ──(library)──→ app robusta-build
  [modified seulement si la mesure mène à scinder sketch.css]
```

Dans l'app, `routes` ajoute un lien dans deux `head` et `styles` reçoit un fichier de plus ; `routes` lit `styles`, rien ne lit `routes`.

### library API of module `robusta-design-system` — modified si `sketch.css` est scindé

Seulement après la mesure : l'export `./sketch.css` de `package.json` garde les primitives `.sk-*`, un export nouveau porte la mise en page des sections marketing. Son nom n'est pas fixé ici.

```ts
// package.json "exports" — le second n'existe que si sketch.css est scindé
// "./sketch.css"          primitives .sk-*
// "./sketch-sections.css" mise en page des sections marketing
```

Aucune autre API ne change entre l'app et le module. Les noms des deux feuilles du canvas sont fixés ici et dans la demande à Claude Design.

## Documentation updates

- change le bloc de mesure de `## Performance` dans `apps/robusta-build/README.md` — why: nouvelle mesure étiquetée de son commit, et la cause des scripts de plus de 100 KB gardés
- change l'API CLI `build` dans `apps/robusta-build/robusta-build.archi.md` — why: elle gagne l'étape `check-page-assets.mjs`
- change `package` `styles` et `package` `routes` dans `apps/robusta-build/robusta-build.archi.md` — why: les feuilles ne sont plus les mêmes cinq pour toutes les pages
- change `README.md` et `design-system.archi.md` de `packages/robusta-design-system` — why: l'export de `sketch.css`, seulement si elle est scindée

## Dependencies

- Dep 1: la demande à Claude Design (`prompt-design-css-split-<date>.md`) est jouée et les feuilles recopiées avant que la part CSS soit IMPLEMENTED (AC-1, AC-2, AC-5, AC-6 et la recopie de AC-3) ; la demande elle-même (AC-3), la part JS (AC-4) et la vérification sur `dist/client` avancent sans elle
- Dep 2: aucune autre story de B3 : `font-and-asset-weight` touche les polices et le wordmark, non les feuilles
