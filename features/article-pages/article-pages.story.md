---
lastUpdate: '2026-12-01'
feature: article-pages
infix: ARTICLECOVER
status: SUBMITTED
statusDate: '2026-12-01'
commit: '2e7c9aa'
reintegration: '2026-12-01'
---

# Story : Les pages d'articles dans le style de la une

## Story

En tant que lecteur de robusta.build, je veux que la page d'un article, la liste des articles et les pages de catégorie aient la couverture, les cartes et les teintes du reste du site, afin de reconnaître le site, de choisir un article d'après son résumé et de ne voir que les langues où il existe. En tant que Robusta Build, je veux que le markdown d'un article donne tout ce que ces pages montrent.

## Contexte & objectif

Le gabarit « la une » du handoff Claude Design (canvas `1796148123-4ae8`) remplace celui des pages d'article, de liste et de catégorie, sans changer d'adresse : couverture, texte, « Also in », deux articles liés, carte des workshops. Le résumé quitte le corps pour la couverture et devient facultatif. La feuille `rb-compound.css` est recopiée à l'empreinte `a349bfce4066`. Hors périmètre : la partie B de la micro intro, story à écrire.

## Livré

### Requirements

- R-ARTICLECOVER-01 : `excerpt` est facultatif ; un article sans excerpt n'est plus une violation. `imageAlt` se lit du frontmatter.
- R-ARTICLECOVER-02 : excerpt et texte se coupent au même premier `---` de `content`, par une seule fonction du package ; sans `---`, pas d'excerpt et le texte est `content` entier. Les `---` suivants restent dans le texte.
- R-ARTICLECOVER-03 : `readArticleBody` rend le texte seul ; résolution des images et assainissement inchangés.
- R-ARTICLECOVER-04 : l'empreinte de traduction couvre toujours titre, excerpt (chaîne vide s'il manque) et `content` entier : aucune empreinte du corpus actuel ne bouge.
- R-ARTICLECOVER-05 : `adviseOn` rend, par article publié : `missing-summary` sans excerpt ; `long-summary` quand `excerptText` dépasse 160 caractères ; `missing-image` sans `image` ; `small-image` sous 1024 px de large ou 640 px de haut, ou aux dimensions illisibles.
- R-ARTICLECOVER-06 : `check:corpus` imprime les avis et sort en 0 ; seule une violation le fait sortir en 1. `build` le lance après `check:translations`.
- R-ARTICLECOVER-07 : `image-size` ^2.3.0 entre dans les `dependencies` de `apps/robusta-build/package.json`.
- R-ARTICLECOVER-21 : une seule fonction de `page-data` construit `PostCardData` pour le flux de la home, les rolls et les articles liés ; le résumé est entier, la coupe à 140 caractères disparaît.
- R-ARTICLECOVER-22 : `readingMinutes` vaut `max(1, ceil(mots / 200))`, les mots étant les suites sans blanc du `html` du texte, balises retirées, code compris.
- R-ARTICLECOVER-23 : `related` garde la règle de `findRelated` avec une limite de 2.
- R-ARTICLECOVER-24 : `ArticlePage.description` vaut `getExcerptText`, sinon le titre de l'article.
- R-ARTICLECOVER-25 : `RollPage.posts` porte la catégorie sur la liste et sur une page de catégorie ; `RollPage.rolls` vient de `localeRollsOf`.
- R-ARTICLECOVER-41 : `PostCard` écrit la carte du handoff §C : date en trois parties, titre, `.rb-post-say` seulement avec un résumé, étiquette `sk-tag` plus `sk-tag--<tone>` quand `getCategoryTone` en donne une, libellé par `getCategoryLabel`, sans étiquette sans catégorie.
- R-ARTICLECOVER-42 : `ArticleView` écrit, sous un `div.rb-sec` : la couverture du handoff §A.1 ; l'`article.sk-article` du texte ; `footer.rb-article-end` seulement avec des versions ; la bande « Keep reading. » seulement avec des liés ; `WorkshopSection` toujours. Aucun style en ligne.
- R-ARTICLECOVER-43 : chemin de la couverture : `article.backLabel` vers l'accueil du blog de la Locale ; l'étiquette liée et teintée de la catégorie quand l'article en a une ; puis ses tags en `span.sk-tag` papier sans lien, sauf celui qui égale le slug de la catégorie, casse ignorée.
- R-ARTICLECOVER-44 : `.rb-lede` seulement avec un excerpt ; `.rb-eyebrow` : `// {siteName} · {minRead} · {writtenDate}`, puis ` · {updatedPrefix} {writtenUpdated}` quand l'article déclare `updated`, chaque date dans un `<time dateTime>`.
- R-ARTICLECOVER-45 : image : `div.rb-shot.rb-shot--img` et son `img` (`coverUrl`, `coverAlt`, `width="1600"`, `height="1000"`, sans `loading`) seulement avec `coverUrl`.
- R-ARTICLECOVER-46 : « Also in » : un lien par version, drapeau `sk-lang--<locale>` et `localeName`, `lang` de la version. Bande liée : titre `keepReading`, sourcil `moreOn` avec le libellé de la catégorie quand chaque lié montré la partage, `moreArticles` sinon, lien `allLinkLabel` vers l'accueil du blog.
- R-ARTICLECOVER-47 : `ListingPage` écrit, sous un `div.rb-sec`, la couverture du handoff §B : titre `landing.notes.title` sur l'accueil du blog, libellé de la catégorie sur sa page ; chapô `listing.head.blogHome.description` ; `all` puis les catégories de `rolls` triées par libellé (`Intl.Collator` de la Locale), le roll courant en `is-here` et `aria-current="page"`. Puis `main.rb-wrap` et ses cartes, la pagination inchangée après elles, et `WorkshopSection`.
- R-ARTICLECOVER-48 : `NotesSection` écrit ses cartes par `PostCard` ; le reste de la home ne change pas.
- R-ARTICLECOVER-49 : le fil d'Ariane visible quitte les pages d'article et de catégorie ; `articleTrail`, `rollTrail` et le JSON-LD ne changent pas.
- R-ARTICLECOVER-50 : le test de garde des classes (`designSystemClassNames`) couvre aussi `ArticleView` et `ListingPage`.
- R-ARTICLECOVER-61 : sur une page `article`, `Header` écrit un drapeau par `counterparts` dans l'ordre de `LOCALES`, sans repli vers la home ; sans aucun, pas de `span.rb-langs`. Les autres pages gardent le repli actuel.
- R-ARTICLECOVER-62 : le lien `articles` porte `is-here` sur une page `article`, `blog-home` ou `category`.
- R-ARTICLECOVER-81 : `rb-compound.css` est la copie du canvas à `a349bfce4066` ; `rb-tech.spec.ts` épingle cette empreinte.
- R-ARTICLECOVER-82 : `PageCopy` gagne, change et perd les slots du bloc `seopyramids.config.ts`, dans les trois Locales.

### Acceptance Criteria

- AC-ARTICLECOVER-1 : Given un article publié (le corpus, ou une fixture pour `es`, absent du corpus), When on ouvre sa page en `en`, `fr` ou `es`, Then la couverture montre le chemin (retour à la liste, catégorie teintée et liée, mots-clés sans lien, sans répéter la catégorie), le titre, le résumé et la ligne « Robusta Build · durée · date », suivie de la mise à jour quand l'article la déclare ; le texte commence à son premier paragraphe, sans le résumé ni son séparateur ; l'adresse de l'article ne change pas
- AC-ARTICLECOVER-2 : Given un article avec image, When on l'ouvre à 1280, 800 et 360 px, Then le titre est à gauche et l'image à droite à 1280 px, l'image passe sous le titre à 800 px (512 px au plus) et à 360 px (toute la largeur), sans défilement horizontal ; l'image est recadrée en 16:10, porte `width="1600"` et `height="1000"` (le cadre) et son texte alternatif, et n'est pas chargée en différé
- AC-ARTICLECOVER-3 : Given la liste ou une page de catégorie, When on l'ouvre, Then une couverture sans image porte le titre, le chapô et les étiquettes `all` puis les catégories de la langue de la page par ordre alphabétique, la page courante marquée, puis une carte par article du plus récent au plus ancien ; la carte est la même sur la home, la liste, une catégorie et sous un article (date, titre, résumé entier, étiquette à la teinte de sa catégorie), les cartes d'une rangée ont la même hauteur avec leurs étiquettes alignées en bas ; deux colonnes à 1280 px, une à 360 px, sans défilement horizontal
- AC-ARTICLECOVER-5 : Given la page d'un article, la liste ou une catégorie, When on lit l'en-tête, Then le lien `articles` porte `is-here` ; sur un article, un drapeau par autre langue où il existe, dans l'ordre en, fr, es, menant au même article, et aucun sinon ; les autres pages gardent leurs deux drapeaux
- AC-ARTICLECOVER-6 : Given la build, When elle lit le corpus, Then elle liste les articles sans résumé, au résumé de plus de 160 caractères et sans image ou à l'image plus petite que 1024 × 640, sans échouer, et la feuille `rb-compound.css` est à l'empreinte `a349bfce4066`
- AC-ARTICLECOVER-7 : Given les cas limites, When ils sont rejoués, Then un article sans résumé a une carte sans ligne de résumé et une couverture sans chapô ; un résumé de plus de 160 caractères est montré entier ; un article sans image a une couverture de texte seul, une image hors 16:10 est recadrée au centre ; un article sans autre langue n'a ni drapeau dans l'en-tête ni « Also in » ; un article sans mot-clé n'a que sa catégorie dans le chemin, un article sans catégorie n'a que « ← all articles » et ses mots-clés ; une catégorie sans teinte garde l'étiquette papier, une catégorie d'une seule langue (`theory`) n'est proposée que dans cette langue ; une langue sans article (`es`) n'a ni lien `articles` ni page de liste
- AC-ARTICLECOVER-8 : Given la fin d'une page d'article, When on la lit, Then « Also in » dit en mots les autres langues, puis « Keep reading. » montre deux articles liés (même langue, catégorie ou mot-clé partagé, catégorie d'abord) avec « // More on <catégorie> » quand les deux en sont, « // More articles » sinon ; un seul lié montre une carte, aucun n'écrit la bande ; la carte des workshops de la home reste dans tous les cas

## Boundaries

```
 pages (routes)
      |
      v
 article ---> listing ---> chrome        landing
 [modified]   [modified]   [modified]    [modified]
      \           |                        /
       v          v                       v
     components [modified: PostCard new, WorkshopSection moved]
                  |
                  v
 page-data [modified] --> content [modified] --> corpus-reader [modified]
         \
          --> seopyramids.config [modified]
```

### library API of package `corpus-reader` in package `content` — modified

```ts
type ArticleEntry // gains: imageAlt?: string; the summary becomes optional
type ArticleBody  // html: the text after the summary and its separator, no more

// new: what the build reports and never fails on
type CorpusAdvice
// code: 'missing-summary' | 'long-summary' | 'missing-image' | 'small-image'

interface CorpusAdvisor {
  /** published articles only, newest first */
  adviseOn(articles: ArticleEntry[]): Promise<CorpusAdvice[]>;
}
```

La fiche de traduction reste calculée sur le fichier entier. `image-size` lit les dimensions, ajoutée au manifeste de l'app.

### library API of package `content` in app `robusta-build` — modified

```ts
interface ContentSeam {
  getCorpusAdvice(): Promise<CorpusAdvice[]>; // new, read by a build script
}
```

Un script `check:` de plus dans `build` imprime ces avis, comme `check:translations` imprime les siens.

### Static API of package `page-data` in app `robusta-build` — modified

```ts
type ArticlePage // gains: readingMinutes: number, coverAlt: string; `related` becomes PostCardData[], two entries, not three
type PostCardData // new: title, url, date parts, summary (whole, plain text, optional), category slug
type RollPage // posts: PostCardData[]
// the notes feed of the home: the same PostCardData
```

`versions` liste déjà les autres langues. `PostCardData` remplace `NotePost` du design system, qui ne connaît ni menthe ni corail ; le design system n'est pas modifié.

### library API of package `components` in app `robusta-build` — modified

```ts
interface PostCard { /** one card, the same on every page; calls toneOf(slug) */ }
interface WorkshopSection { /** the workshop card of the home */ }
```

Les deux pièces sont déplacées depuis `landing` (`NoteCard`, `WorkshopSection`) : `article`, `listing` et `landing` en dépendent, sans que `article` ou `listing` dépendent de la home.

### library API of module `seopyramids.config` in app `robusta-build` — modified

```ts
interface CategoryTones {
  /** undefined: the tag stays paper; keyed by the slug, never by the label */
  toneOf(category: string): 'blue' | 'pink' | 'green' | 'mint' | 'coral' | undefined;
}
// pageCopy gains the slots missing today, in en, fr and es
```

`pink` (or) et `green` (violet) sont les noms du design system ; la correspondance s'écrit une fois, commentée. Slots à ajouter : `← all articles`, `Also in`, `Keep reading.`, `// More on …`, `// More articles`, `min read`, `all` (seuls `What I write.`, `all articles →` et `all articles` existent) ; `versionsPrefix` et `updatedPrefix` sont repris ou remplacés. Le design propose les textes `fr` et `es`, Nicolas les relit.

### library API of package `chrome` in app `robusta-build` — modified

```ts
interface Header {
  // gains: the page kind it stands on
  //   - an article page: a flag for each Locale that has a counterpart, none else
  //   - the articles pages (article, blog home, category): `is-here` on `articles`
}
```

Le chapô de la liste est la description que sa page a déjà ; une catégorie garde son titre et prend le chapô de la liste. La pagination des rolls reste. Le `hreflang` ne change pas.

## Décisions

- 2026-12-01 — le travail se fait sur `epic/robusta-v2`, sans branche `feat/article-pages`. Pourquoi : la requête nomme cette branche.
- 2026-12-01 — le portage lit les fichiers du canvas à `1796148123-4ae8`, plus récent que `1795985826-619c` du handoff. Pourquoi : le fichier prime sur le handoff ; la feuille y est bien à `a349bfce4066`.
- 2026-12-01 — les sept slots manquants de `pageCopy` sont ajoutés en `en`, `fr` et `es` ; les textes `fr` et `es` sont proposés par le design. Pourquoi : tout texte est un slot dans les trois langues.
- 2026-12-01 — le résumé devient facultatif : la build avertit sans échouer ; carte sans `.rb-post-say`, couverture sans `.rb-lede`. Pourquoi : AC-ARTICLECOVER-6 interdit l'échec.
- 2026-12-01 — la carte d'article et celle des workshops passent dans `components`. Pourquoi : `article` et `listing` ne dépendent pas de la home.
- 2026-12-01 — `readArticleBody` rend ce qui suit le séparateur du résumé ; l'empreinte de traduction reste sur le fichier entier. Pourquoi : le texte de l'article ne change pas.
- 2026-12-01 — sans résumé, la description de la page est le titre ; `check-seo.mjs` ne change pas. Pourquoi : la build ne doit pas échouer sans résumé.

## Documentation updates

- changed `apps/robusta-build/README.md` : pages d'article, de liste et de catégorie, champs du markdown dont `imageAlt`, résumé facultatif, `check:corpus`
- changed `apps/robusta-build/robusta-build.archi.md` : packages `article`, `listing`, `chrome`, `page-data`, `content`, `components`, teintes, feuille à `a349bfce4066`
- changed `apps/robusta-build/src/styles/rb-tech.spec.ts` : empreinte épinglée à `a349bfce4066` (déjà en place dans le commit d'implémentation)
- changed `apps/robusta-build/src/content/corpus-reader/corpus-reader.archi.md` : excerpt facultatif, `adviseOn` et l'avis du corpus
- changed `features/copywriting/journal-passations-claude-code.md` : empreinte de la feuille

## Dependencies

- Micro intro, parties A et C : portées ; la partie B est une story séparée, sans lien (lifted).
- Canvas `1796148123-4ae8` et design system `1795520692-e528` ou plus récent : lifted.
- Bibliothèque `image-size` : ajoutée au manifeste, lifted.
