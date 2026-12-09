---
lastUpdate: '2026-12-01'
feature: article-pages
infix: ARTICLECOVER
status: IMPLEMENTED
statusDate: '2026-12-01'
commit: '2e7c9aa'
sources: './article-pages.story.md, ./article-pages.brainstorm.md, ./decisions-and-questions.md, ./prompt-code-articles-2026-11-29.md'
---

# Design : les pages d'articles dans le style de la une

Status note: validated by boss atw

## Goal

Porter le gabarit « la une » du canvas (`1796148123-4ae8`) sur la page d'un article, la liste et les pages de catégorie de `apps/robusta-build`, sans changer une adresse ni les données structurées. Le corpus fournit ce que ces pages montrent : excerpt facultatif, `imageAlt`, durée de lecture, avis de build. Le pourquoi est dans la [story](./article-pages.story.md) ; le balisage de référence dans le [handoff](./prompt-code-articles-2026-11-29.md) §A.1, §B et §C, que le canvas corrige pour l'image (voir Technical Constraints).

Vocabulaire : l'excerpt est le résumé de la story (le bloc du corps avant son premier `---`), un tag est un mot-clé de la story.

## Boundaries

```
  Arrow = depends on, from client code to the API it uses.
  Packages of app `robusta-build`, every arrow a library API.

  routes ──→ article       listing       landing       chrome
             [modified]    [modified]    [modified]    [modified]
                 │             │             │
                 └──────┬──────┴──────┬──────┘
                        ↓             ↓
                  components ──→ seopyramids.config.ts
                  [modified]     [modified]
                        │
                        ↓ (types)
  routes ──────→ page-data [modified] ──→ content [modified]
                                              │
  check-corpus.mjs [new] ──→ content          ↓
                                         corpus-reader [modified]
```

### library API of package `corpus-reader` in package `content` — modified

Client code : `content`, et `scripts/check-corpus.mjs` à travers `content`.

Types :

```ts
type ArticleEntry = {
  path: string;
  excerpt?: string;   // was required; absent: no block before a first `---`
  imageAlt?: string;  // new, read from the frontmatter; empty reads absent
  image?: string;
  // … unchanged
};
type ArticleBody = { html: string }; // the text after the excerpt and its `---`
type CorpusViolation; // `missing-field` no longer names `excerpt`

type CorpusAdvice =
  | { code: 'missing-summary'; path: string }
  | { code: 'long-summary'; path: string; length: number }
  | { code: 'missing-image'; path: string }
  | { code: 'small-image'; path: string; width?: number; height?: number };
```

Fonctions exportées par `index.ts`, nouvelles ou modifiées :

```ts
interface CorpusReader {
  /** the text only; the whole content when it has no `---` */
  readArticleBody(corpus: CorpusSpec, entry: ArticleEntry): Promise<ArticleBody>;
  /** plain text: marks dropped, whitespace runs as one space, never cut */
  excerptText(excerpt: string): string;
  /** published articles, in the order given; never throws on an image */
  adviseOn(corpus: CorpusSpec, articles: readonly ArticleEntry[]): Promise<CorpusAdvice[]>;
  /** one line naming the file to open, and the size or length at fault */
  describeCorpusAdvice(advice: CorpusAdvice): string;
}
```

- `small-image` sans `width` ni `height` : un fichier dont `image-size` ne lit pas les dimensions.
- Une `image` externe (`http…`) n'est pas mesurée.
- `excerptText` est le `plainText` de `content/article-index.ts`, déplacé : la mesure des 160 caractères et l'affichage lisent le même texte.

### library API of package `content` in app `robusta-build` — modified

```ts
interface ContentSeam {
  /** new; throws on a corpus violation, like getArticleIndex */
  getCorpusAdvice(): Promise<readonly CorpusAdvice[]>;
  /** was string; undefined when the article has no excerpt */
  getExcerptText(entry: ArticleIndexEntry): string | undefined;
}
```

### CLI API of app `robusta-build` — script `check:corpus`, new

- Invocation : `yarn workspace @robusta/robusta-build run check:corpus`, soit `node scripts/check-corpus.mjs` ; `build` l'enchaîne après `check:translations`.
- stdout : une ligne `describeCorpusAdvice` par avis, puis `corpus: <n> advice` (`corpus: no advice` à zéro).
- Codes : 0 avec ou sans avis ; 1 quand `getArticleIndex` lève sur une violation, son message sur stderr.
- Forme de `check-translations.mjs` : une fonction `checkCorpus(content)` exportée et testée, un `main` qui charge les sources `.ts` par type stripping.

### library API of package `page-data` in app `robusta-build` — modified

```ts
type PostCardData = {
  title: string;
  url: string;
  date: PostDate;     // { month, day, year }, each as the Locale writes it
  summary?: string;   // excerptText, whole; absent without excerpt
  category?: string;  // the slug
};

type ArticlePage = {
  readingMinutes: number;  // new
  coverAlt: string;        // new: imageAlt, '' without
  related: PostCardData[]; // was RelatedArticle[], removed; two at most
  description: string;     // excerptText, else the title
  // … unchanged: article, url, html, coverUrl?, categoryUrl?, versions, …
};

type RollPage = {
  posts: PostCardData[];   // was NotePost[]; a category on every roll
  rolls: RollUrl[];        // new: first page of each roll of the Locale, blog home first
  // … unchanged
};

interface PageData {
  getNotesFeed(call: { data: NotesFeedRequest }): Promise<PostCardData[]>; // was NotePost[]
  // … the four others unchanged
}
```

`page-data` n'importe plus le design system : `NotePost` ne connaît ni menthe ni corail. Le design system n'est pas modifié.

### library API of package `components` in app `robusta-build` — modified

Client code : packages `article`, `listing`, `landing`.

```ts
interface PostCardProps { post: PostCardData; locale: string }
interface WorkshopSectionProps { locale: string; email: string } // unchanged

interface Components {
  /** the card of handoff §C, the same on every page; tone from getCategoryTone */
  PostCard(props: PostCardProps): JSX.Element;
  /** moved from landing, markup unchanged */
  WorkshopSection(props: WorkshopSectionProps): JSX.Element;
  // Breadcrumb: removed, no page renders it any more
}
```

```tsx
import { PostCard, WorkshopSection, useContactEmail } from '../components/index.ts';

const email = useContactEmail();
<ul className="rb-posts">
  {related.map((post) => <li key={post.url}><PostCard post={post} locale={locale} /></li>)}
</ul>
<WorkshopSection locale={locale} email={email} />
```

### library API of `seopyramids.config.ts` in app `robusta-build` — modified

```ts
type CategoryTone = 'blue' | 'pink' | 'green' | 'mint' | 'coral';

interface SiteConfig {
  /** keyed by the slug, never the label; undefined: the tag stays paper */
  getCategoryTone(category: string): CategoryTone | undefined;
  // getPageCopy, getCategoryLabel: unchanged; PageCopy changes below
}
```

- Correspondance, écrite une fois et commentée : `blockchain` → `blue`, `javascript` → `pink` (l'or du design system), `typescript` → `green` (son violet), `privacy` → `mint`, `web` → `coral` ; toute autre catégorie → `undefined`. Le `toneOf` de la story.
- Slots de `PageCopy`, valeurs en · fr · es, fr et es proposés ici et relus par Nicolas :
  - `article.backLabel` : `← all articles` · `← tous les articles` · `← todos los artículos`
  - `article.pathLabel`, aria-label du chemin : `you are here` · `vous êtes ici` · `estás aquí`
  - `article.minRead` : `{minutes} min read` · `{minutes} min de lecture` · `{minutes} min de lectura`
  - `article.updatedPrefix`, valeur changée : `updated` · `mis à jour le` · `actualizado el`
  - `article.alsoIn` : `Also in` · `Aussi en` · `También en`
  - `article.keepReading` : `Keep reading.` · `À lire ensuite.` · `Sigue leyendo.`
  - `article.moreOn` : `// More on {category}` · `// Autres articles : {category}` · `// Más sobre {category}`
  - `article.moreArticles` : `// More articles` · `// Autres articles` · `// Más artículos`
  - `listing.allLabel` : `all` · `tous` · `todos`
  - `listing.categoriesLabel`, aria-label des étiquettes : `categories` · `catégories` · `categorías`
- Retirés : `article.navLabel`, `article.categoryPrefix`, `article.versionsPrefix`, `article.relatedTitle`, `breadcrumb`.
- Repris sans changement : `landing.notes.title` (titre de la liste), `landing.notes.allLinkLabel` (« Keep reading. »), `listing.head.blogHome.description` (chapô de la liste et des catégories), `localeName` (« Also in »), `siteName` (ligne d'auteur). `listing.blogTitle` reste le libellé du fil d'Ariane JSON-LD.

### library API of package `chrome` in app `robusta-build` — modified

Client code : `routes/__root.tsx`, dont le loader renvoie aussi `page`, déjà calculé par `parseUrl`.

```ts
interface HeaderProps {
  locale: string;
  counterparts: PageUrl[];
  rolls?: RollUrl[];
  page?: PageUrl; // new: the page the header stands on; absent on the 404
}
```

```tsx
const { locale, counterparts, rolls, page } = Route.useLoaderData();
<Header locale={locale} counterparts={counterparts} rolls={rolls} page={page} />
```

### library API of packages `article`, `listing`, `landing` in app `robusta-build` — modified

Signatures inchangées, sauf le type des posts : `ArticleView({ page })`, `ListingPage({ page, url })`, `LandingPage({ locale, posts: PostCardData[] })`, `NotesSection({ locale, posts: PostCardData[] })`. `ArticleProse` prend aussi la Locale : il devient l'`<article class="sk-article" lang>` du handoff.

## Technical Constraints

- Feuille : `src/styles/rb-compound.css` est recopiée octet pour octet depuis le canvas (SHA-256 `a349bfce4066…`, 99 298 octets), jamais éditée. Cette version retire aussi `.rb-hello-hide` et passe `.rb-hello` sur une colonne (soir de la micro intro) : `HelloBand` n'écrit pas ce formulaire, rien à suivre.
- Canvas contre handoff : `ArticleC` montre un `div.rb-shot` de réserve sans image ; pour un article avec image, le balisage du handoff §A.1 fait foi (`rb-shot rb-shot--img`, `img` à `width="1600" height="1000"`, sans `loading`). La carte des workshops reste celle du site (`WorkshopSection`), pas l'`img` `/_blob/…` du canvas ; le pied de page reste `SiteFooter`.
- Container queries : les règles de `.rb-article-cover` sont dans `@container rb-sec` ; le contenu des pages d'article et de liste est donc sous un `div.rb-sec`, comme la home.
- Design system : non modifié. Le dépôt porte `.sk-article`, `.sk-figure`, `--article-measure`, la console sur `night` prune et l'italique (commits `b5e044c`, `b9596f8`), les deux écarts que le journal donne pour `1795520692-e528`. Menthe et corail vivent dans `rb-compound.css`, permis par Nicolas pour les catégories (handoff, BR-PYRAMID-6).
- `image-size` 2.3.0 : ESM, Node ≥ 22 (le dépôt est en 22.18), `imageSizeFromFile` de `image-size/fromFile`. Dans `dependencies` de l'app, comme `gray-matter`. Appelée par `adviseOn` seul, au build, jamais dans le client (l'import protection exclut `src/content`).
- Coupe de l'excerpt : `gray-matter` (`excerpt: true`) prend `content` jusqu'au premier `---`, même au milieu d'une ligne, et laisse `content` entier. Le package garde cette coupe et la fait en un seul endroit, pour l'excerpt et pour le texte.
- `check-seo.mjs` fait échouer la build sur une page sans meta description ou qui partage la sienne dans sa Locale. Un article sans excerpt prend son titre, unique dans sa Locale, comme description ; `check-seo.mjs` ne change pas (décision du 2026-12-01).
- Une seule `h1` par page (`check-seo`) : le titre de la couverture.
- Imports locaux en `.ts` / `.tsx` ; aucun `'use client'` ; pages prérendues, aucun script ajouté.

## Requirements

### Corpus et build

- R-ARTICLECOVER-01 : `excerpt` est facultatif ; un article sans excerpt n'est plus une violation. `imageAlt` se lit du frontmatter.
- R-ARTICLECOVER-02 : excerpt et texte se coupent au même premier `---` de `content`, par une seule fonction du package ; sans `---`, pas d'excerpt et le texte est `content` entier. Les `---` suivants restent dans le texte.
- R-ARTICLECOVER-03 : `readArticleBody` rend le texte seul ; résolution des images et assainissement inchangés.
- R-ARTICLECOVER-04 : l'empreinte de traduction couvre toujours titre, excerpt (chaîne vide s'il manque) et `content` entier : aucune empreinte du corpus actuel ne bouge.
- R-ARTICLECOVER-05 : `adviseOn` rend, par article publié : `missing-summary` sans excerpt ; `long-summary` quand `excerptText` dépasse 160 caractères ; `missing-image` sans `image` ; `small-image` sous 1024 px de large ou 640 px de haut, ou aux dimensions illisibles.
- R-ARTICLECOVER-06 : `check:corpus` imprime les avis et sort en 0 ; seule une violation le fait sortir en 1. `build` le lance après `check:translations`.
- R-ARTICLECOVER-07 : `image-size` ^2.3.0 entre dans les `dependencies` de `apps/robusta-build/package.json`.

### Données de page

- R-ARTICLECOVER-21 : une seule fonction de `page-data` construit `PostCardData` pour le flux de la home, les rolls et les articles liés ; le résumé est entier, la coupe à 140 caractères disparaît.
- R-ARTICLECOVER-22 : `readingMinutes` vaut `max(1, ceil(mots / 200))`, les mots étant les suites sans blanc du `html` du texte, balises retirées, code compris.
- R-ARTICLECOVER-23 : `related` garde la règle de `findRelated` avec une limite de 2.
- R-ARTICLECOVER-24 : `ArticlePage.description` vaut `getExcerptText`, sinon le titre de l'article.
- R-ARTICLECOVER-25 : `RollPage.posts` porte la catégorie sur la liste et sur une page de catégorie ; `RollPage.rolls` vient de `localeRollsOf`.

### Vues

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

### En-tête

- R-ARTICLECOVER-61 : sur une page `article`, `Header` écrit un drapeau par `counterparts` dans l'ordre de `LOCALES`, sans repli vers la home ; sans aucun, pas de `span.rb-langs`. Les autres pages gardent le repli actuel.
- R-ARTICLECOVER-62 : le lien `articles` porte `is-here` sur une page `article`, `blog-home` ou `category`.

### Feuille et textes

- R-ARTICLECOVER-81 : `rb-compound.css` est la copie du canvas à `a349bfce4066` ; `rb-tech.spec.ts` épingle cette empreinte.
- R-ARTICLECOVER-82 : `PageCopy` gagne, change et perd les slots du bloc `seopyramids.config.ts`, dans les trois Locales.

## Acceptance Criteria

- AC-ARTICLECOVER-1 : Given un article publié (le corpus, ou une fixture pour `es`, absent du corpus), When on ouvre sa page en `en`, `fr` ou `es`, Then la couverture montre le chemin (retour à la liste, catégorie teintée et liée, mots-clés sans lien, sans répéter la catégorie), le titre, le résumé et la ligne « Robusta Build · durée · date », suivie de la mise à jour quand l'article la déclare ; le texte commence à son premier paragraphe, sans le résumé ni son séparateur ; l'adresse de l'article ne change pas
- AC-ARTICLECOVER-2 : Given un article avec image, When on l'ouvre à 1280, 800 et 360 px, Then le titre est à gauche et l'image à droite à 1280 px, l'image passe sous le titre à 800 px (512 px au plus) et à 360 px (toute la largeur), sans défilement horizontal ; l'image est recadrée en 16:10, porte `width="1600"` et `height="1000"` (le cadre) et son texte alternatif, et n'est pas chargée en différé
- AC-ARTICLECOVER-3 : Given la liste ou une page de catégorie, When on l'ouvre, Then une couverture sans image porte le titre, le chapô et les étiquettes `all` puis les catégories de la langue de la page par ordre alphabétique, la page courante marquée, puis une carte par article du plus récent au plus ancien ; la carte est la même sur la home, la liste, une catégorie et sous un article (date, titre, résumé entier, étiquette à la teinte de sa catégorie), les cartes d'une rangée ont la même hauteur avec leurs étiquettes alignées en bas ; deux colonnes à 1280 px, une à 360 px, sans défilement horizontal
- AC-ARTICLECOVER-5 : Given la page d'un article, la liste ou une catégorie, When on lit l'en-tête, Then le lien `articles` porte `is-here` ; sur un article, un drapeau par autre langue où il existe, dans l'ordre en, fr, es, menant au même article, et aucun sinon ; les autres pages gardent leurs deux drapeaux
- AC-ARTICLECOVER-6 : Given la build, When elle lit le corpus, Then elle liste les articles sans résumé, au résumé de plus de 160 caractères et sans image ou à l'image plus petite que 1024 × 640, sans échouer, et la feuille `rb-compound.css` est à l'empreinte `a349bfce4066`
- AC-ARTICLECOVER-7 : Given les cas limites, When ils sont rejoués, Then un article sans résumé a une carte sans ligne de résumé et une couverture sans chapô ; un résumé de plus de 160 caractères est montré entier ; un article sans image a une couverture de texte seul, une image hors 16:10 est recadrée au centre ; un article sans autre langue n'a ni drapeau dans l'en-tête ni « Also in » ; un article sans mot-clé n'a que sa catégorie dans le chemin, un article sans catégorie n'a que « ← all articles » et ses mots-clés ; une catégorie sans teinte garde l'étiquette papier, une catégorie d'une seule langue (`theory`) n'est proposée que dans cette langue ; une langue sans article (`es`) n'a ni lien `articles` ni page de liste
- AC-ARTICLECOVER-8 : Given la fin d'une page d'article, When on la lit, Then « Also in » dit en mots les autres langues, puis « Keep reading. » montre deux articles liés (même langue, catégorie ou mot-clé partagé, catégorie d'abord) avec « // More on <catégorie> » quand les deux en sont, « // More articles » sinon ; un seul lié montre une carte, aucun n'écrit la bande ; la carte des workshops de la home reste dans tous les cas

Edge cases to test :

- Un tag égal à la catégorie, à la casse près (`blockchain` et `DeFi`, catégorie `blockchain`) : la catégorie une fois, liée et teintée, puis `DeFi`.
- Un excerpt en markdown (`*fun money*`) : même texte brut en chapô et en carte, sans marque.
- Un article sans excerpt : pas de `.rb-lede`, pas de `.rb-post-say`, un avis `missing-summary`, la build passe, la description est le titre.
- Un corps sans `---` : pas d'excerpt, le texte entier est rendu ; un corps à plusieurs `---` : coupe au premier, les suivants restent des `<hr>`.
- Les empreintes de traduction du corpus actuel sont identiques avant et après la coupe.
- Le corpus actuel donne 3 `long-summary` (200, 197, 166), 17 `small-image`, aucun `missing-summary` ni `missing-image`, et `check:corpus` sort en 0.
- Un lié de la catégorie et un lié par tag : « // More articles » ; un seul lié, de la catégorie : une carte et « // More on <catégorie> ».
- `updated` en `fr` : « · mis à jour le <date> » à la suite de la date.
- Un texte sans mot (une image seule) : 1 min.
- Une page de catégorie `theory` en `fr` : les catégories de `fr` seules, libellés `théorie` et `vie privée`, `theory` en papier.
- Un article `es` de fixture sans autre version : ni `span.rb-langs` ni `footer.rb-article-end`.

## Dependencies

- Depends on : le canvas `1796148123-4ae8` (sa feuille `a349bfce4066`) ; la bibliothèque `image-size`.
- Micro intro, partie B : story séparée, sans lien.
