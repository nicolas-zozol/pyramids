---
lastUpdate: '2026-12-06'
feature: math-seo
infix: MATHSEO
status: ACTIVE
dependsOn: robusta-math-home
---

# Story : Le référencement de /math

## Story

En tant qu'éditeur de robusta.build, je veux que la home Robusta Math et Symétrie Stars se déclarent proprement aux moteurs de recherche (sitemap, hreflang, canonical, données structurées), afin que les jeux de maths amènent des visiteurs vers robusta.build et fassent voir qu'on construit vite un vrai logiciel avec des agents.

## Contexte & objectif

Aujourd'hui seul Symétrie Stars se déclare : son `sitemap.xml` liste ses trois pages (`fr`, `en`, `es`) avec leurs hreflang et un `x-default` vers le français, chaque page porte canonical, hreflang, description et aperçu de partage, et le `robots.txt` de robusta.build nomme ce sitemap. La home de `robusta-math-home` n'est dans aucun sitemap, et un sitemap rangé sous `/math/symetries/` ne peut pas la lister.

Cette story donne à `/math` un sitemap à sa racine, `/math/sitemap.xml`, produit par la build d'`apps/games` pour toutes les pages publiées, et complète la déclaration des pages : canonical, hreflang, données structurées, indexation fermée hors production. Elle suit les règles SEO de robusta.build (README d'`apps/robusta-build`, section SEO) : une page publiée dans une seule langue ne déclare aucun hreflang, et un canonical et une entrée de sitemap vont toujours ensemble.

Le lien de robusta.build vers `/math/` existe déjà (bouton `Math` de l'en-tête) ; cette story le vérifie, sans toucher au site v2 hors une ligne de `robots.txt` (OQ-MATHSEO-1). Titre, description et aperçu de la home viennent du handoff de `robusta-math-home`, jamais inventés ici (Gap-MATHHOME-1). L'entrée du jeu des suites dans la home et dans le sitemap est l'affaire de `suites-seo`.

## Acceptance Criteria

- AC-MATHSEO-1 : Given un clean checkout de pyramids, When on lance la build d'`apps/games`, Then `math/sitemap.xml` existe, sans réseau, et liste la home et les trois pages de Symétrie Stars en URL absolues `https://www.robusta.build/math/…` avec leur barre finale ; chaque page à plusieurs langues y porte un `xhtml:link` hreflang par version, elle comprise, et un `x-default` vers le français, comme le sitemap actuel de symetries.
- AC-MATHSEO-2 : Given les pages construites, When on lance l'audit de la build, Then chaque page publiée déclare un canonical vers sa propre URL, présent dans le sitemap, chaque entrée du sitemap a une page qui la déclare canonical, chaque alternate mène à une page construite qui le rend, et titres et descriptions sont uniques par langue ; sinon l'audit échoue en nommant `{url}: {défaut}`.
- AC-MATHSEO-3 : Given la home et une page de Symétrie Stars, When on lit leur tête, Then chacune porte ses blocs de données structurées en `application/ld+json` (OQ-MATHSEO-2), dont les champs sont tous affichés par la page, un fil `Robusta Math › Symétrie Stars` sur les pages du jeu, et la page du jeu garde sa description et son aperçu de partage actuels.
- AC-MATHSEO-4 : Given robusta.build en production, When on lit `https://www.robusta.build/robots.txt`, Then il nomme `https://www.robusta.build/math/sitemap.xml` (OQ-MATHSEO-1) et `https://www.robusta.build/math/sitemap.xml` répond en 200 par le proxy ; le sitemap de robusta.build garde ses entrées et `netlify.toml` ne change pas.
- AC-MATHSEO-5 : Given le site v2 construit, When on parcourt son en-tête, Then le bouton `Math` est un lien `<a href="/math/">` lisible sans script, ses trois langues comprises, et mène à la home en 200 indexable.
- AC-MATHSEO-6 : Given la build de la recette et celle de la production, When on lit une page de `/math`, Then la production déclare `index, follow` et la recette `noindex, nofollow` sans entrée de sitemap (OQ-MATHSEO-3).
- AC-MATHSEO-7 : Given les cas limites, When ils sont rejoués, Then une page publiée dans une seule langue (la home si le canvas n'en fait qu'une, le jeu des suites plus tard) ne déclare aucun hreflang ; un jeu ajouté sous `apps/games` entre dans le sitemap sans modifier le générateur ; une page absente d'un dossier de jeu ou une adresse inconnue n'est pas dans le sitemap et reste en 404 ; les URLs `/math/symetries/`, `/en/` et `/es/` ne changent pas.

## Boundaries

```
  app robusta-build [modified: math-seo]
     │
     │ HTTP (robots.txt nomme /math/sitemap.xml ; en-tête lié à /math/)
     ↓
  app games [modified: math-seo]
```

### HTTP API of app `games` — modified

- `GET /math/sitemap.xml` : sitemap des pages publiées, hreflang compris, 200 (remplace `/math/symetries/sitemap.xml` comme sitemap déclaré ; ce dernier reste servi à son adresse).
- `GET /math/`, `/math/symetries/`, `/en/`, `/es/` : même adresse, tête enrichie (canonical, hreflang, données structurées, `robots`).

### HTTP API of app `robusta-build` — modified

- `GET /robots.txt` : nomme `/math/sitemap.xml` à la place de `/math/symetries/sitemap.xml`. Rien d'autre ne change.

## Open Questions & Gaps

- OQ-MATHSEO-1: robots.txt de robusta.build nomme-t-il `/math/sitemap.xml` à la place du sitemap de symetries, au prix d'une ligne dans le site v2 ?
- Proposition: oui, une ligne dans `OTHER_SITEMAPS` de `src/seo/sitemap.ts`, son test et la mention du README ; `/math/symetries/sitemap.xml` reste servi, non déclaré.
- Rationale: un sitemap sous `/math/symetries/` ne peut lister que ses propres pages, donc pas la home ; un seul sitemap évite d'en déclarer deux qui se recoupent. Sans cette ligne, la home n'est découverte que par ses liens.
- Rloq: true
- Resolution:

- OQ-MATHSEO-2: Quelles données structurées déclarent la home et le jeu ?
- Proposition: la home, `Organization` (nom, URL canonique, mêmes `sameAs` que les pages d'accueil de robusta.build) ; chaque page du jeu, `WebApplication` (nom, URL, `inLanguage`, `applicationCategory` `EducationalApplication`, gratuit) et `BreadcrumbList` `Robusta Math › Symétrie Stars`.
- Rationale: types standard de schema.org, comme `Organization` et `BreadcrumbList` côté robusta.build ; chaque champ est affiché par la page.
- Rloq: false
- Resolution: lgtm (storyman)

- OQ-MATHSEO-3: Comment les pages de `/math` savent-elles qu'elles sont en production, pour s'ouvrir à l'indexation ?
- Proposition: un seul interrupteur dans la build d'`apps/games`, ouvert par la build de production seulement (`NETLIFY` et `CONTEXT` n'existent pas ici : une variable du script de déploiement), comme `INDEXING_OPEN` de robusta.build.
- Rationale: la recette (`machine.robusta.build`) est publique et ne doit pas se faire indexer ; la règle de robusta.build est celle en place.
- Rloq: false
- Resolution: lgtm (storyman)

## Documentation updates

- change `apps/games/games.archi.md` et `apps/games/README.md` — why: la section SEO de l'app (sitemap, audit, interrupteur d'indexation).
- change `apps/robusta-build/README.md` (§Sitemap and robots.txt) — why: `robots.txt` nomme `/math/sitemap.xml`.
- change `apps/games/symetries/symetries.archi.md` — why: la tête de la page et ses données structurées.

## Dependencies

- `robusta-math-home` : la home à lister, avec son titre, sa description et ses langues ; Gap-MATHHOME-1 pour ses textes.
- `symetries-import` : le sitemap, les hreflang et canonical actuels de Symétrie Stars y sont repris.
- `games-app-skeleton` : build, tests et déploiement ; OQ-ROBUSTAMATH-1 et 2 (la machine, la home dans `apps/games`).
- `suites-seo` (suites-epic) vient après et y ajoute le jeu des suites.
