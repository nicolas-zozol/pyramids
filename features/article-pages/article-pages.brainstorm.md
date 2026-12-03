---
lastUpdate: '2026-12-01'
feature: article-pages
infix: ARTICLECOVER
---

# Brainstorm : article-pages

Participants : bsman (autonomous)

Sources : `features/article-pages/article-pages.story.md`, le handoff `prompt-code-articles-2026-11-29.md`, les fichiers du canvas à `1796148123-4ae8` (`ArticleC`, `ArticleC-360`, `ArticlesList`, `ArticlesList-360`, `HomeEnd`, `rb-compound.css`), `apps/robusta-build` et le design system.

> **Note:** All axes completed autonomously by bsman. Decisions are flagged with **Décision (autonome):** for review.

## Constats vérifiés dans le dépôt

- La feuille du canvas pèse 99 298 octets, SHA-256 `a349bfce4066…`, celle que le handoff veut : aucun écart de feuille entre le handoff et le canvas. Celle du site est à `65e6cbc444c3`.
- Le résumé n'est pas un champ du frontmatter : c'est le bloc du corps avant son premier `---` (README de l'app, `gray-matter` avec `excerpt: true`). Sur le site actuel, `readArticleBody` rend tout le corps : la page d'un article commence par ce paragraphe, puis un `<hr>`.
- Corpus : 18 fichiers, 17 publiés (8 en, 9 fr, aucun es). Les résumés publiés vont de 55 à 200 caractères ; trois dépassent 160 (200, 197 et 166). Aucun n'est sans résumé : l'absence est aujourd'hui une violation qui fait échouer la build (`missing-field`).
- Images de couverture : 17 articles sur 18 (le non-publié `agence-web-ou-freelance` n'en a pas). Aucune n'atteint 1024 × 640 : de 800 × 606 pour la plus grande (`gmail.png`) à 123 × 123 (`styled-logo.png`) ; `stop.png` est un carré de 300 px, `ganache-cli.png` un bandeau de 732 × 275. Une traduction partage l'image de son original, et `ganache-cli.png` sert deux articles distincts. Aucune n'a d'`imageAlt`.
- Tags : dix fichiers sur dix-huit déclarent leur catégorie parmi leurs tags (`["blockchain", "DeFi"]`, `["web", "tech"]`, `["javascript", "react"]`).
- Slots de `pageCopy` : seuls `What I write.` (`landing.notes.title`), `all articles →` (`landing.notes.allLinkLabel`) et `all articles` (`listing.footer.blogHomeLabel`) existent. `← all articles`, `Also in`, `Keep reading.`, `// More on …`, `// More articles`, `min read` et `all` n'existent pas ; `versionsPrefix` vaut `Also in: `, `updatedPrefix` vaut `Updated on`. L'affirmation de la story selon laquelle les slots existent en `en`, `fr` et `es` est fausse.
- `NoteCard` (la carte) est privée à `src/landing/NotesSection.tsx` ; `WorkshopSection` est dans `src/landing` et hors de son `index.ts`. `NotePost` et `SkTagTone` (`'default' | 'pink' | 'blue' | 'green'`) viennent du design system, qui ne connaît ni `mint` ni `coral`.
- `Header` ne connaît ni la page courante ni `is-here` ; pour une langue sans homologue, il retombe sur la home de cette langue. Le root passe `counterparts`, sans le genre de page.
- `notes-feed.ts` coupe le résumé à 140 caractères avec une ellipse : la home ne montre pas le résumé « à l'identique ».
- `findRelated` prend déjà les articles de même langue, catégorie d'abord, puis mots-clés partagés, puis les plus récents ; `RELATED_LIMIT = 3`. `Related` ne porte que titre et URL.
- Aucun roll n'atteint la taille de 12 (8 en, 9 fr) : la pagination n'est jamais visible aujourd'hui.
- Le `hreflang` (`alternates` de `page-head.ts`) ne liste déjà que les versions existantes : rien à changer.

## Challenge des Acceptance Criteria

Verdict par AC de la story, puis les cas métier que les AC ne couvrent pas, proposés à storyman en Given/When/Then.

### Verdicts

- AC-ARTICLECOVER-1 : testable mais trop dense (cinq blocs en une phrase : chemin, ligne, texte, « Also in », liés, workshops). À scinder en deux ou trois AC. Deux défauts. « L'adresse et le texte de l'article ne changent pas » est faux tel quel : le résumé quitte le corps pour la couverture (Gap-ARTICLECOVER-4). « En `en`, `fr` ou `es` » ne se rejoue pas : le corpus n'a aucun article es, il faut une fixture (`src/test-support/corpus-fixture.ts`). L'étiquette « updated » n'est pas celle de `updatedPrefix` (`Updated on`) : un slot à trancher en design.
- AC-ARTICLECOVER-2 : testable aux trois largeurs (Playwright est en place). « Porte ses dimensions » est ambigu : celles du cadre 16:10 du handoff (1600 × 1000) ou celles du fichier (OQ-ARTICLECOVER-5). « Pas chargée en différé » : bien. Rien sur la taille minimale réelle des images, voir axe 10.
- AC-ARTICLECOVER-3 : testable. « Les étiquettes `all` puis les catégories » : à préciser, les catégories de la langue de la page seulement (`theory` n'existe qu'en `fr`, le footer fait déjà ainsi). Le titre de la liste est le slot `What I write.`, le chapô la description actuelle ; pour une catégorie, la story garde le titre de la catégorie et prend le chapô de la liste (le handoff dit : son chapô à elle, sinon celui de la liste ; la story tranche, voir « Écarts »).
- AC-ARTICLECOVER-4 : testable (hauteur égale par rangée et étiquettes en bas : test navigateur, jsdom ne mesure rien). « La même partout » exige que la home, la liste et les liés partagent un composant : voir Gap-ARTICLECOVER-3.
- AC-ARTICLECOVER-5 : testable, dans les deux sens (un article en seul `fr`, un article en `en` et `fr`). Il lui manque le drapeau actuel vers la home d'une langue sans homologue, à retirer sur les seules pages d'article, et `is-here` sur le lien `articles` de l'en-tête (absent de la story).
- AC-ARTICLECOVER-6 : « sans résumé » contredit le code : le résumé est requis et son absence fait échouer la build (Gap-ARTICLECOVER-2). L'empreinte est vérifiable, `rb-tech.spec.ts` l'épingle.
- AC-ARTICLECOVER-7 : bonne liste de cas limites, mais elle suppose la même contradiction pour « sans résumé », et ne sait rien d'un mot-clé égal à la catégorie.

### Cas proposés à storyman

- Given un article dont un mot-clé est aussi sa catégorie (`blockchain` et `DeFi`, catégorie `blockchain`), When on ouvre sa page, Then le chemin montre la catégorie une fois, teintée et liée, et seul `DeFi` suit en étiquette papier.
- Given la page d'un article, When on lit son corps, Then il commence à son premier vrai paragraphe : le résumé et le séparateur `---` du markdown n'y sont plus.
- Given un article sans aucune catégorie (adresse `/articles/{slug}`), When on l'ouvre, Then le chemin n'a que « ← all articles » et ses mots-clés, et « Keep reading. » dit « // More articles ».
- Given un article dont un seul article est lié, When on l'ouvre, Then « Keep reading. » montre une carte ; sans article lié, la bande n'est pas écrite, la carte des workshops reste.
- Given deux articles liés dont un seul est de la catégorie, When on l'ouvre, Then la ligne dit « // More articles » et non « // More on <catégorie> ».
- Given la page d'un article, la liste ou une catégorie, When on lit l'en-tête du site, Then le lien `articles` porte `is-here`.
- Given une page de catégorie en `fr` pour `theory`, When on la voit, Then les étiquettes sont celles des catégories de `fr` seulement, `all` d'abord, la page courante marquée et le libellé en français (`théorie`, `vie privée`), la teinte restant celle du slug.
- Given une langue sans article (`es`), When on ouvre sa home, Then l'en-tête n'a pas de lien `articles` et aucune page de liste n'existe (le comportement actuel, à garder).
- Given un résumé de plus de 160 caractères (trois cas dans le corpus), When on voit la carte et la couverture, Then il est montré en entier, sans ellipse, et la build l'avertit sans échouer.
- Given une image de moins de 1024 × 640 ou d'un autre format que 16:10 (toutes celles du corpus), When on ouvre l'article, Then elle est recadrée au centre en 16:10 et la build la liste.
- Given un résumé qui porte du markdown (`*fun money*`), When il sert de chapô et de ligne de carte, Then les deux montrent le même texte brut, sans marque.
- Given une ligne `updated`, When la langue est `fr`, Then « · mis à jour le <date> » suit la date, dans la langue de l'article.

## 1. Rôle du produit

Problème : les pages d'articles ont encore le gabarit générique (titre et méta dans `.sk-article`, `NotesPreview` pour la liste) et ne ressemblent pas à la home.

Décision (autonome) : ce lot est un portage de gabarit et de style, avec les champs du markdown qu'il faut pour l'alimenter. Il ne change ni les adresses, ni le texte, ni le rendu du design system pour le corps. Ce n'est pas la story de la bannière masquée (partie B de la micro intro).

Rationale : c'est le périmètre que la story et le handoff fixent.

---

## 2. Public cible

Décision (autonome) : le lecteur qui arrive d'un moteur de recherche ou d'un lien sur un article, sur téléphone (360 px) comme sur écran large ; Nicolas, qui écrit le markdown et lit les avertissements de build.

Rationale : les AC testent 360, 800 et 1280 px ; les avertissements ne servent qu'à l'auteur.

---

## 3. Problème central

Problème : un lecteur ne reconnaît pas le site sur un article, ne choisit pas un article d'après un résumé, et voit un drapeau qui le jette sur la home quand l'article n'existe pas dans sa langue.

Décision (autonome) : trois corrections : la couverture « la une » avec le résumé, la carte à résumé et à teinte partout, des drapeaux qui ne mentent plus.

Rationale : ce sont les trois plaintes de la story.

---

## 4. Proposition de valeur

Décision (autonome) : pas de nouvelle proposition ; la valeur est la cohérence avec la home (mêmes bandes, mêmes cartes) et la lisibilité d'une liste d'articles résumés.

Rationale : le handoff retient « la une » et écarte A et B.

---

## 5. Périmètre fonctionnel

Dedans :
- la page d'article (couverture, texte, « Also in », deux liés, carte des workshops) ;
- la liste et les pages de catégorie (couverture sans image, étiquettes, cartes) ;
- la carte d'article unique, avec résumé et teinte, y compris sur la home ;
- les drapeaux de l'en-tête sur un article, `is-here` sur `articles` ;
- `imageAlt`, la durée de lecture, les avertissements de build, la feuille `a349bfce4066`.

Dehors : la partie B de la micro intro ; les images de couverture propres à chaque article ; la pagination (elle reste telle quelle) ; les données structurées ; `ArticleA`, `ArticleB` et `rb-articles.css` ; tout changement du design system.

Décision (autonome) : ce périmètre.

Rationale : « ne change rien d'autre que ce qui est listé ».

---

## 6. Fonctionnalités cœur

### Feature : la couverture de l'article

Capability : la bande de couverture : chemin, titre, résumé, ligne « Robusta Build · durée · date (· updated) », image à droite ou dessous ; le corps commence à son premier paragraphe.

Acceptance Criteria : AC-ARTICLECOVER-1, AC-ARTICLECOVER-2, AC-ARTICLECOVER-7 (de la story)
- Proposé à storyman : Given un article dont un mot-clé est sa catégorie, When on ouvre sa page, Then la catégorie n'est écrite qu'une fois.
- Proposé à storyman : Given la page d'un article, When on lit son corps, Then le résumé et son `---` n'y sont plus.

Test Approach : tests de composant sur le balisage du handoff avec une fixture de corpus (articles avec et sans image, catégorie, mots-clés, `updated`, version es), test du calcul de la durée sur des textes de taille connue, et Playwright aux trois largeurs pour l'image et l'absence de défilement horizontal.

---

### Feature : la liste et les pages de catégorie

Capability : couverture sans image, étiquettes `all` puis catégories de la langue, page courante marquée, cartes du plus récent au plus ancien ; la pagination existante est conservée.

Acceptance Criteria : AC-ARTICLECOVER-3 (de la story)
- Proposé à storyman : Given `fr`, When on ouvre `theory`, Then seules les catégories de `fr` sont proposées.

Test Approach : test de composant sur un `RollPage` de fixture, Playwright à 1280 et 360 px.

---

### Feature : la carte d'article unique

Capability : date, titre, résumé entier, étiquette teintée ; même rendu sur la home, la liste, les catégories et sous un article ; hauteurs égales dans une rangée.

Acceptance Criteria : AC-ARTICLECOVER-4, AC-ARTICLECOVER-7 (de la story)
- Proposé à storyman : Given un résumé de plus de 160 caractères, When la carte s'affiche, Then il est entier, sans ellipse.

Test Approach : un test unitaire de la correspondance catégorie vers teinte (y compris `theory`, absent, inconnu), un test de composant de la carte, un test navigateur de la hauteur des cartes d'une rangée.

---

### Feature : les drapeaux de l'en-tête et « Also in »

Capability : sur un article, un drapeau par autre langue où il existe, dans l'ordre en, fr, es ; aucun sinon ; « Also in » le dit en mots.

Acceptance Criteria : AC-ARTICLECOVER-5 (de la story)
- Proposé à storyman : Given la page d'un article, la liste ou une catégorie, When on lit l'en-tête, Then `articles` porte `is-here`.

Test Approach : `chrome.spec.tsx` sur les trois cas (deux langues, une, aucune), et sur une page autre qu'un article pour garder les deux drapeaux.

---

### Feature : les champs du markdown et les avertissements

Capability : lecture de `imageAlt`, durée de lecture à la build, liste des articles au résumé trop long ou à l'image absente ou trop petite.

Acceptance Criteria : AC-ARTICLECOVER-6 (de la story)
- Proposé à storyman : Given le corpus actuel, When la build tourne, Then 3 résumés et 17 images sont listés et la build réussit.

Test Approach : tests unitaires du lecteur sur des fichiers de fixture (dimensions, longueur), et test de la sortie du script d'avertissement.

---

### Feature : la feuille à `a349bfce4066`

Capability : recopie verbatim de `rb-compound.css` et mise à jour de l'empreinte épinglée.

Acceptance Criteria : AC-ARTICLECOVER-6 (de la story)

Test Approach : `rb-tech.spec.ts`, plus un `shasum -a 256` du fichier recopié contre celui du canvas.

---

## 7. Cas limites critiques

Voir « Cas proposés à storyman » : mot-clé égal à la catégorie, corps sans résumé, article sans catégorie, un seul article lié ou aucun, liés de catégories mixtes, langue sans article, catégorie présente dans une seule langue, résumés longs, images petites ou hors format, résumé en markdown, `updated` en `fr`.

Décision (autonome) : ces douze cas sont proposés à storyman ; les AC existantes restent la référence.

Rationale : la story les écrit ; le brainstorm ne les crée pas.

---

## 8. Contraintes non fonctionnelles

- Site prérendu, pages sans JavaScript : aucune de ces pages n'ajoute de script.
- Accessibilité : la teinte ne porte jamais le sens seule (l'étiquette dit le nom), liens de 44 px de haut pour les étiquettes de catégorie, `aria-current="page"`, `alt=""` tant qu'`imageAlt` manque (une image décorative pour un lecteur d'écran).
- Performance : l'image est au-dessus de la ligne de flottaison, sans `loading="lazy"`. Les images actuelles sont des PNG de 123 à 800 px, légers ; le budget de performance (`performance-budgets.json`) se rejoue après le portage.
- SEO : adresses, `og:image`, `hreflang` et données structurées inchangés.
- Style : couleurs, typographie et espacements viennent de la feuille et du design system (BR-PYRAMID-6) ; `rb-compound.css` n'est jamais éditée.
- Imports : extensions `.ts` et `.tsx` dans l'app, d'après le CLAUDE.md du dépôt.

Décision (autonome) : ces contraintes, sans ajout.

Rationale : elles découlent des règles du dépôt et du handoff.

---

## 9. Dépendances externes

- Canvas Claude Design `1796148123-4ae8` (le handoff nomme `1795985826-619c`) et design system à `1795520692-e528` ou plus récent pour `.sk-article` et `.sk-figure` : le dépôt a déjà ces classes (`packages/robusta-design-system/articles`).
- Une bibliothèque de lecture des dimensions d'image à la build : `sharp` est dans `node_modules` mais déclarée par aucun manifeste (OQ-ARTICLECOVER-9).
- La micro intro A et C est portée ; B est une story à part.

Décision (autonome) : rien d'autre.

Rationale : le portage ne touche aucun service.

---

## 10. Risques majeurs

- Qualité des couvertures : 17 images sur 17 sont sous 1024 × 640 ; 123 px (`styled-logo.png`) montés à 512 px sont flous, `stop.png` (carré de 300 px) perd presque tout son haut et son bas au recadrage 16:10, `ganache-cli.png` (732 × 275) la moitié de sa largeur utile. Le handoff veut une image différente par article ; la story montre ce que le corpus déclare et liste les images trop petites. Risque d'une page d'article moins belle que l'ancienne tant que les images ne sont pas refaites. Décision (autonome) : suivre la story, les avertissements sont la liste de travail.
- Résumés trop longs : trois cartes grandiront (200, 197, 166 caractères) et la hauteur égale par rangée les entraîne toutes ; c'est le comportement voulu par la feuille.
- Texte fr et es écrit dans le code : sept slots dans trois langues, à relire (Gap-ARTICLECOVER-1).
- Régression de la home : la carte change (résumé entier, teinte) et sort de `landing` ; les tests de `NotesSection` et de `LandingPage` suivent.
- Régression du corps : retirer le résumé du corps touche `corpus-reader`, qui calcule aussi l'empreinte des traductions ; l'empreinte doit rester celle du fichier entier.
- Page non rejouable en `es` : aucun article es ; la couverture est testée sur fixture.

Décision (autonome) : ces risques sont portés par la story, sans mitigation de plus.

Rationale : aucun n'est bloquant et chacun a son test ou son entrée.

---

## 11. Frontières

Un seul zoom : les packages de `apps/robusta-build`. Les blocs ci-dessous ne reprennent que ce que la story n'a pas ou a incomplet, au zoom esquisse, avec les noms réels du code.

```
 routes
   |  library
   +-----------------+----------------+-----------------+
   v                 v                v                 v
 article [modified] listing [modified] chrome [modified] landing [modified]
   |                 |                |                 |
   +--------+--------+                |                 |
   v        v                         |                 |
 components [modified:                 |                 |
   PostCard [new], WorkshopSection]<---|-----------------+
   |
   v
 seopyramids.config [modified]   (toneOf, pageCopy slots)
   ^
   |
 page-data [modified] --library--> content [modified] --> corpus-reader [modified]
```

Les routes lisent `page-data` ; `article`, `listing`, `landing` et `components` lisent la config. `chrome` ne dépend plus de `landing` pour une constante d'ancre si le design le décide ; aucune flèche ne pointe vers une app.

### library API of package `corpus-reader` in package `content` — modified

```ts
type ArticleEntry // gains: imageAlt?: string
type ArticleBody  // html: the text after the excerpt and its separator, no more

// new: what the build reports and never fails on
type CorpusAdvice
// code: 'long-summary' | 'missing-image' | 'small-image'
// path, plus length or width and height

interface CorpusAdvisor {
  /** published articles only, newest first */
  adviseOn(articles: ArticleEntry[]): Promise<CorpusAdvice[]>;
}
```

`missing-summary` n'a pas de code : le résumé reste requis (Gap-ARTICLECOVER-2).

### library API of package `content` in app `robusta-build` — modified

```ts
interface ContentSeam {
  getCorpusAdvice(): Promise<CorpusAdvice[]>; // new, read by a build script
}
```

Un script `check:` de plus dans `build` imprime ces avis, comme `check:translations` imprime les siens.

### Static API of package `page-data` in app `robusta-build` — modified

```ts
type ArticlePage // gains: readingMinutes, coverAlt; `related` becomes PostCardData[]
type PostCardData // new: title, url, date parts, summary, category slug
type RollPage    // posts: PostCardData[]
// notes feed: the same PostCardData, summary whole
```

`PostCardData` remplace `NotePost` du design system, dont `tagTone` ne porte ni menthe ni corail ; le design system n'est pas modifié.

### library API of package `components` in app `robusta-build` — modified

```ts
interface PostCard { /** one card, the same on every page */ }
interface WorkshopSection { /** the workshop card of the home */ }
```

Ces deux pièces sont déplacées depuis `landing` (`NoteCard`, `WorkshopSection`) : Gap-ARTICLECOVER-3.

### library API of module `seopyramids.config` in app `robusta-build` — modified

```ts
interface CategoryTones {
  /** undefined: the tag stays paper; keyed by the slug, never by the label */
  toneOf(category: string): 'blue' | 'pink' | 'green' | 'mint' | 'coral' | undefined;
}
// pageCopy gains the slots missing today, in en, fr and es
```

Les noms `pink` (or) et `green` (violet) sont ceux du design system ; la correspondance s'écrit une fois, commentée.

### library API of package `chrome` in app `robusta-build` — modified

```ts
interface Header {
  // gains: the page kind it stands on
  //   - an article page: a flag for each Locale that has a counterpart, none else
  //   - the articles pages (article, blog home, category): `is-here` on `articles`
}
```

Décision (autonome) : la config donne la teinte, `page-data` ne l'applique pas ; la vue (`PostCard`) appelle `toneOf` avec le slug comme elle appelle déjà `getCategoryLabel`.

Rationale : `page-data` reste libre de la config, et la teinte est une affaire de rendu.

---

## Écarts entre le handoff, la story et le canvas

Le canvas fait foi.

- Image de couverture : `ArticleC` écrit `<div class="rb-shot">` avec un texte de réserve, sans `img` ni `rb-shot--img`. Le balisage du handoff (`rb-shot rb-shot--img`, `img` avec `width="1600" height="1000"`) est la référence pour un article qui a une image.
- Le résumé de `ArticleC` et de `ArticlesList` est celui de « The source of Yield Farming profits » pour le seul article rempli ; les autres cartes portent le texte de réserve `[THE SUMMARY OF THIS ARTICLE, FROM ITS MARKDOWN]`.
- La liste du canvas n'a que 8 cartes (le site en publie 8 en `en`, c'est le corpus anglais), et aucune catégorie `theory`, absente d'`en`.
- `ArticleC` n'a qu'un drapeau (fr) dans l'en-tête, comme le handoff le dit pour un article seulement en français.
- Les figures du corps de `ArticleC` sont des maquettes (`[THE FIGURE, SAID IN ONE OR TWO SENTENCES]`) : les figures réelles viennent du markdown, sans changement.
- La carte des workshops de `HomeEnd` porte une `img` sur `/_blob/…` et son `alt` en dur : le site garde la sienne (`WorkshopSection`), qui est la version de la home.
- Le handoff dit qu'une page de catégorie prend « son titre et son chapô déjà en ligne, sinon ceux de la liste » ; la story écrit « une catégorie garde son titre et prend le chapô de la liste ». La story l'emporte, c'est une décision de la story, pas un écart du canvas.
- La story cite le canvas `1796148123-4ae8` ; le handoff est daté de `1795985826-619c` : mêmes feuille et mêmes pages, pour ce que ce brainstorm en a lu.

---

## Open Questions & Gaps

---

## Prochaines étapes

- `rbc:storyman update article-pages avec brainstorm` : scinder AC-ARTICLECOVER-1, corriger la phrase sur les slots, le texte « ne change pas », le résumé requis, ajouter `is-here`, les douze cas, la carte dans `components` et le `Header` aux Boundaries, puis plier les entrées signées.
- Arbitrer les quatre Gaps (slots fr et es, résumé requis, place de la carte, corps sans résumé).
- `rbc:designman` ensuite, avec la liste des articles sans image à donner à Nicolas : tous les articles publiés ont une image trop petite, aucun n'a d'`imageAlt`.
