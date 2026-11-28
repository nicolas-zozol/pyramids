# Design: Chaque page ne charge que le CSS et le JS dont elle se sert

**Last update:** 2026-11-28
**Feature:** css-js-weight
**Infix:** CSSJSWEIGHT
**Status:** APPROVED (2026-11-28 — validated by boss atw)
**Sources:** [story](css-js-weight.story.md), [brainstorm](css-js-weight.brainstorm.md), [epic](../performance.epic.md)

## Progress — APPROVED 53%

```
      Demande à Claude Design, ce run         ████████████████████  6/6  ✅
      Vérification sur `dist/client`, ce run  ████████████████████  5/5  ✅
      Scripts, ce run                         ████████████████████  2/2  ✅
TODO  Après la réponse de Claude Design       ░░░░░░░░░░░░░░░░░░░░  0/4
TODO  Mesure et rendu, après la réponse       ░░░░░░░░░░░░░░░░░░░░  0/3
 WIP  Acceptance Criteria                     ███░░░░░░░░░░░░░░░░░  1/6
```

## Goal

`rb-compound.css` se coupe en deux feuilles du canvas : `rb-compound.css`, commune, liée par la route racine comme aujourd'hui, et `rb-compound-sections.css`, liée par la seule route de la Landing page et celle de la page de RB Compound. Les scripts de plus de 100 KB sont gardés avec leur cause, et une vérification sur `dist/client`, chaînée à la build, tient les deux règles. Le pourquoi : [story](css-js-weight.story.md).

Le travail se fait en deux temps :

- Ce run, sans attendre Claude Design : la demande `prompt-design-css-split-2026-11-28.md`, la vérification sur `dist/client`, la cause des scripts dans le README, le test des liens de chaque route (R-CSSJSWEIGHT-01 à 42).
- Après la réponse de Claude Design : la recopie des deux feuilles, le lien dans les deux `head`, la règle d'ordre de la vérification, la mesure (R-CSSJSWEIGHT-61 à 83). Rien de ce groupe ne commence avant la réponse : importer `rb-compound-sections.css` avant qu'il existe fait échouer la build.

## Boundaries

```
  Arrow = depends on, from client code to the API it uses.
  Zoom: packages of app robusta-build.

  package routes [modified, after the answer]
        │
        │ library: @/styles/rb-compound.css?url (root, unchanged)
        │          @/styles/rb-compound-sections.css?url (two page routes)
        ↓
  package styles [modified, after the answer]  <── verbatim copy ── canvas Claude Design
```

Le module `robusta-design-system` ne change pas : `sketch.css` reste entière (story, « Découpe retenue »). `src/routes/__root.tsx` ne change pas non plus : ses cinq feuilles, leur ordre et leurs imports restent ; `font-and-asset-weight` y ajoute ses liens `preload` sans croiser cette story.

### Fichiers du package `styles` in app `robusta-build` — modified, après la réponse

Client code : `src/routes/__root.tsx` (inchangé), les deux routes de page, `src/test-support/design-system-css.ts`.

```
src/styles/
  rb-compound.css            modified  copie du canvas : en-tête, pied de page, primitives .sk-*
  rb-compound-sections.css   new       copie du canvas : sections des deux pages, leurs règles
                                       responsives, bande pmf
  assets/pmf-dirt.webp       unchanged citée par url("assets/pmf-dirt.webp") depuis la feuille
                                       de sections
```

Garanties :

- Aucune des deux feuilles ne s'édite dans le dépôt ; une correction passe par une demande à Claude Design, puis une recopie.
- Les deux feuilles restent dans `src/styles/`, à côté de `assets/` : la tuile pmf garde son chemin relatif.
- Commune puis sections reproduisent la cascade de la feuille actuelle pour les deux pages.

### Route heads du package `routes` in app `robusta-build` — modified, après la réponse

Client code : le routeur TanStack, par `HeadContent` de la route racine.

Types : `RouteHead` (package `seo`), inchangé.

```ts
// src/routes/-sections-sheet.ts — the `-` prefix keeps it out of the route tree
interface SectionsSheet {
  /** head, plus the stylesheet link of rb-compound-sections.css, after every link of head */
  withSectionsSheet(head: RouteHead): RouteHead;
}
```

Client code, dans `src/routes/{-$locale}/rb-compound.tsx` :

```ts
import { RbCompoundPage, rbCompoundHead } from '@/rb-compound/index.ts';
import { withSectionsSheet } from '../-sections-sheet.ts';

export const Route = createFileRoute('/{-$locale}/rb-compound')({
  head: ({ params }) => withSectionsSheet(rbCompoundHead(params.locale)),
  component: RbCompound,
});
```

`{-$locale}/index.tsx` fait de même avec `landingHead`. `landingHead` et `rbCompoundHead` ne changent pas : la déclaration de la page aux moteurs de recherche ne porte aucune feuille. Aucune autre route ne lit `-sections-sheet.ts`.

### CLI API of app `@robusta/robusta-build` — modified

Client code : `yarn build:robusta` à la racine, la build Netlify.

- `build` — après `scripts/check-seo.mjs`, lance `scripts/check-page-assets.mjs` sur `dist/client` et le `README.md` de l'app.
- stdout : une ligne `{url ou fichier}: {défaut}` par défaut, puis `page-assets: <n> pages, <k> scripts over 100 KB (<nom> <brut> raw <gzip> gzip, …)`.
- Exit 0 sans défaut ; exit 1 sur un défaut, la build échoue.

Le script exporte sa règle en fonction pure pour sa spec, comme `seoReport` dans `check-seo.mjs` :

```ts
type BuiltPage = { url: string; html: string }  // url read back by urlOfHtmlFile
type BuiltScript = { name: string; rawBytes: number; gzipBytes: number }  // name: file name without -<hash>.js

interface PageAssetsCheck {
  /** keptScripts: chunk names cited in "### Scripts over 100 KB" of the README's ## Performance */
  pageAssetsReport(input: {
    pages: BuiltPage[];
    scripts: BuiltScript[];
    keptScripts: string[];
  }): { defects: string[]; heavyScripts: BuiltScript[] };
}
```

## Technical Constraints

- `HeadContent` (TanStack Router 1.170) concatène les `links` des matches dans leur ordre, racine d'abord : le lien de la feuille de sections, posé par la route de page, sort après les cinq feuilles de la racine, dans le HTML prérendu comme en navigation côté client.
- TanStack rend chaque `<link rel="stylesheet">` avec `precedence="default"` (`data-precedence="default"` dans `dist/client`). React 19 suspend le commit d'une transition jusqu'au chargement d'une feuille à `precedence` nouvelle, l'insère après la dernière de la même précédence, et ne la retire pas quand la route part : au retour vers un article, la feuille de sections reste dans le document.
- Vite traite une feuille importée en `?url` : il l'émet en `assets/<nom>-<hash>.css` et réécrit ses `url()` relatives à elle. Le hash compte 8 caractères de `[A-Za-z0-9_-]` : le nom d'un fichier se lit en ôtant `-<hash>.<ext>`, jamais en coupant au premier `-` (`rb-compound-BBdZ4QAh.css`).
- Vite n'émet une feuille que si un module l'importe, et un import vers un fichier absent fait échouer la build : la feuille de sections arrive avec les deux `head`.
- Le générateur de routes ignore les fichiers de `src/routes` préfixés par `-`, comme `-heads.spec.tsx`. `check-source` exige l'extension : `@/styles/rb-compound-sections.css?url`, `../-sections-sheet.ts`.
- `404.html` ne monte pas `<Scripts />` mais porte les `<link rel="modulepreload">` de `index` et `preload-helper` : le navigateur les télécharge, la liste de la vérification les compte.
- « 100 KB » vaut 100 000 octets bruts, l'unité que Vite imprime. La taille gzip est celle de `node:zlib` au niveau par défaut.
- Build actuelle : `index` 233 925 octets bruts, `preload-helper` 127 854, `page-data` 40 670. Les deux premiers portent React et TanStack, et aussi du code du site : `rb-nav`, `rb-lang` et `noindex, nofollow` dans `index`, le texte de la page de RB Compound et de la Landing page dans le dernier tiers de `preload-helper`. Les deux sont gardés avec cette cause (D25).

## Requirements

Demande à Claude Design, ce run :

- R-CSSJSWEIGHT-01 : `features/performance-epic/css-js-weight/prompt-design-css-split-2026-11-28.md`, en français, suit le plan de [`prompt-design-pmf-background-2026-11-28.md`](../prompt-design-pmf-background-2026-11-28.md) : le problème, ce qui change, ce qui ne change pas, le retour attendu. Elle est écrite sur la version canvas `1795867022-5419`, celle qui porte la tuile pmf, et le dit.
- R-CSSJSWEIGHT-02 : elle s'ouvre par la ligne `En attente : réponse de Claude Design, puis recopie (css-js-weight).`
- R-CSSJSWEIGHT-03 : elle fixe les deux noms et leur contenu. `rb-compound.css` garde tout ce qu'une page autre que les deux rend : les 11 classes de `chrome/` (`rb-compound`, `rb-keep`, `rb-lang`, `rb-langs`, `rb-logo`, `rb-logo-mark`, `rb-logo-word`, `rb-nav`, `rb-nav-links`, `rb-sec`, `rb-sr`), les `.sk-*` utilisés hors de `src/landing` et `src/rb-compound`, relevés par grep le jour de l'écriture, et leurs règles responsives. `rb-compound-sections.css` porte le reste des parties 2 et 3 et toute la partie 4.
- R-CSSJSWEIGHT-04 : elle demande que chaque règle déménage telle quelle, sans valeur ni sélecteur changé ; que le canvas charge la commune puis celle de sections ; que la tuile reste `url("assets/pmf-dirt.webp")`, les deux feuilles dans le même dossier ; et que Claude Design signale toute règle dont le déplacement change la cascade.
- R-CSSJSWEIGHT-05 : le retour attendu est une passation `prompt-code-css-split-<date>.md`, avec la version du canvas et les empreintes des deux feuilles dans le journal des passations.
- R-CSSJSWEIGHT-06 : ce run ne modifie ni `src/styles/rb-compound.css`, ni `src/routes/__root.tsx`, ni les deux routes de page.

Vérification sur `dist/client`, ce run :

- R-CSSJSWEIGHT-21 : `scripts/check-page-assets.mjs` lit chaque page HTML de `dist/client`, les fichiers JS que ses `<script src>` et `<link rel="modulepreload">` nomment, et la sous-section `### Scripts over 100 KB` de `## Performance` du README de l'app ; `build` le lance après `check-seo.mjs`.
- R-CSSJSWEIGHT-22 : une page autre que les trois Landing pages et les trois pages de RB Compound qui lie `rb-compound-sections-<hash>.css` est un défaut `{url}: links rb-compound-sections.css`.
- R-CSSJSWEIGHT-23 : un script téléchargé par une page, de plus de 100 000 octets bruts, dont le nom n'est pas cité entre backticks dans `### Scripts over 100 KB`, est un défaut `{fichier}: {brut} bytes raw, no cause in README`.
- R-CSSJSWEIGHT-24 : `scripts/check-page-assets.spec.ts` teste `pageAssetsReport` sur des pages et des scripts écrits dans la spec, sans build.
- R-CSSJSWEIGHT-25 : `src/routes/-heads.spec.tsx` lit les liens `stylesheet` de la route racine suivis de ceux de la route de page, dans chaque Locale. Pour les routes article, listing et `/404` : aucun `rb-compound-sections.css`, test actif dès ce run. Pour la Landing page et la page de RB Compound : `rb-compound.css` puis `rb-compound-sections.css`, test écrit dans ce run et marqué `it.skip`, activé par R-CSSJSWEIGHT-62.

Scripts, ce run :

- R-CSSJSWEIGHT-41 : `## Performance` du README de l'app reçoit `### Scripts over 100 KB` : un point par script, son nom entre backticks, ses tailles brute et gzip, sa cause lue dans le chunk construit : React, TanStack Router et le runtime Start, plus la part du site que le chunk montre, texte des pages et en-tête (D25). Le point s'écrit avec le script de vérification, qui le lit et ferait échouer la build sans lui ; le bloc de mesure reste à docman.
- R-CSSJSWEIGHT-42 : ni `vite.config.ts`, ni le découpage des chunks, ni le code de `src` ne changent pour réduire un script. Sortir le texte des pages de ces chunks est une autre story, ouverte seulement si le score de 90 reste manqué après la découpe CSS (D25).

Après la réponse de Claude Design :

- R-CSSJSWEIGHT-61 : `src/styles/rb-compound.css` et `src/styles/rb-compound-sections.css` sont, octet pour octet, les deux feuilles du canvas à la version que la passation nomme : empreinte SHA-256 de chaque fichier comparée à celle du journal (skill `claude-design`), comme R-PMFBACKGROUND-01.
- R-CSSJSWEIGHT-62 : les deux routes de page passent leur head par `withSectionsSheet` ; le `it.skip` de R-CSSJSWEIGHT-25 devient `it`, et les deux tests « takes its whole head from » attendent `withSectionsSheet(landingHead(locale))` et son pendant.
- R-CSSJSWEIGHT-63 : `designSystemClassNames()` lit les deux feuilles du canvas ; sa signature ne change pas.
- R-CSSJSWEIGHT-64 : `pageAssetsReport` gagne la règle d'ordre : chacune des six pages lie `rb-compound-<hash>.css` puis `rb-compound-sections-<hash>.css`, une fois chacune, sinon un défaut `{url}: …`.

Mesure et rendu, après la réponse :

- R-CSSJSWEIGHT-81 : `yarn workspace @robusta/robusta-build run measure`, sur une build fraîche après la recopie, rend le poids de feuille, le score mobile et le LCP de `/rb-compound`, `/fr/rb-compound` et `/es/rb-compound` ; la comparaison suit l'AC-CSSJSWEIGHT-5 : 0,5 KB de marge sur 28 KB gzip pour la feuille, deux fichiers compressés séparément perdant un peu de compression (D26), 1 point sur 88, 75 ms sur 3,3 s. L'exit 1 du budget de 90 manqué est attendu ; le score est reporté contre 90 dans le bloc de mesure du README.
- R-CSSJSWEIGHT-82 : les cas de l'AC-CSSJSWEIGHT-6 se rejouent dans Chrome : navigation côté client d'un article vers la page de RB Compound avec réseau ralenti, retour vers l'article, feuille de sections bloquée sur les deux pages, 404 servie, dans les trois Locales. Les captures de l'en-tête et du pied de page d'un article, avant et après, sont identiques.
- R-CSSJSWEIGHT-83 : si le score manque 90, la scission de `sketch.css` se décide sur ces chiffres, hors de ce design (story, « Découpe retenue »).

## Acceptance Criteria

- AC-CSSJSWEIGHT-1 : Given un article, un listing ou la page 404, When la page se charge, Then son HTML ne lie pas `rb-compound-sections.css`, et son en-tête et son pied de page s'affichent comme avant
- AC-CSSJSWEIGHT-2 : Given la Landing page ou la page de RB Compound, dans chaque Locale, When le HTML est lu, Then `rb-compound.css` puis `rb-compound-sections.css` sont liés dans cet ordre, et la page s'affiche comme avant, avec toutes les règles dont elle a besoin
- AC-CSSJSWEIGHT-3 : Given la découpe à demander, When la story est implémentée, Then le dépôt ne contient aucune édition à la main de `src/styles/rb-compound.css`, un fichier `prompt-design-css-split-<date>.md` est posé à côté de la story et signalé en attente, et les feuilles livrées par le canvas sont recopiées octet pour octet
- AC-CSSJSWEIGHT-4 : Given le site construit, When on liste les scripts qu'une page prérendue télécharge, Then chaque fichier de plus de 100 KB brut est réduit, ou gardé avec sa cause et sa taille gzip écrites dans `## Performance` du README de l'app
- AC-CSSJSWEIGHT-5 : Given `yarn workspace @robusta/robusta-build run measure` sur la page de RB Compound en `en`, `fr` et `es`, When la mesure se termine, Then le poids de feuille, le score mobile et le LCP ne sont pas pires que la baseline (28 KB gzip, 88, 3,3 s), à 0,5 KB près pour la feuille, 1 point près pour le score et 75 ms près pour le LCP, et le score est reporté contre le budget de 90 qu'il l'atteigne ou non
- AC-CSSJSWEIGHT-6 : Given les cas limites, When on les rejoue, Then une navigation côté client d'un article vers la page de RB Compound la rend stylée, sans image nue avant l'application de la feuille de sections ; le retour vers un article laisse l'en-tête, le pied de page et l'article identiques, que la feuille de sections reste ou parte ; la page 404, qui ne monte aucun script, a son en-tête et son pied de page stylés par la feuille commune seule ; aucune des 11 classes de `chrome/` ni aucun `.sk-*` utilisé hors des deux pages ne quitte la feuille commune ; la règle de la tuile pmf suit la feuille de sections ; une feuille de sections qui ne charge pas laisse le texte lisible ; les trois Locales se comportent pareil

Ce run ferme l'AC-CSSJSWEIGHT-4 et la part demande de l'AC-CSSJSWEIGHT-3 ; la part règle de l'AC-CSSJSWEIGHT-1 est tenue par la build dès ce run, trivialement, aucune page ne liant encore la feuille. Les AC-CSSJSWEIGHT-2, 5, 6, la recopie de l'AC-CSSJSWEIGHT-3 et l'affichage de l'AC-CSSJSWEIGHT-1 attendent la réponse.

Edge cases to test:

- Navigation côté client article → page de RB Compound : aucune frame où les sections s'affichent sans leur feuille.
- Retour vers un article : la feuille de sections reste dans le document, l'article et le chrome ne bougent pas.
- 404, sans script exécuté : chrome stylé par `rb-compound.css` seule.
- Landing page atteinte directement en `fr` ou `es` : même ordre de feuilles qu'en `en`.
- Feuille de sections bloquée : le texte des deux pages reste lisible, en flux.
- Un script de plus de 100 KB apparu dans une build sans cause au README : la build échoue.

## Dependencies

- Depends on : la réponse de Claude Design à `prompt-design-css-split-2026-11-28.md`, pour R-CSSJSWEIGHT-61 à 83 ; la version canvas `1795867022-5419` livrée par `pmf-background`.
- Alongside : `image-loading` change le balisage des packages `landing` et `rb-compound` et `measure-performance.mjs` ; `font-and-asset-weight` change `__root.tsx` et `fonts.css`. Ce design ne touche aucun de ces fichiers.
