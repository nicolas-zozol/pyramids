---
lastUpdate: '2026-12-01'
feature: article-pages
infix: ARTICLECOVER
status: ACTIVE
reintegration: '2026-12-01'
---

# Story : Les pages d'articles dans le style de la une

## Story

En tant que lecteur de robusta.build, je veux que la page d'un article, la liste des articles et les pages de catégorie aient la couverture, les cartes et les teintes du reste du site, afin de reconnaître le site, de choisir un article d'après son résumé et de ne voir que les langues où il existe. En tant que Robusta Build, je veux que le markdown d'un article donne tout ce que ces pages montrent.

## Contexte & objectif

Le site a déjà ses pages d'articles. La session Claude Design en change le gabarit et le style (handoff `prompt-code-articles-2026-11-29.md`, canvas `1795985826-619c`, relu à la version `1796148123-4ae8`), jamais les adresses. La proposition retenue est « la une » : une bande de couverture (titre, résumé, « Robusta Build », durée de lecture, date, image), le texte, « Also in », deux articles liés et la carte des workshops de la home. Le résumé quitte le corps pour la couverture : le texte commence à son premier paragraphe. Le fil d'Ariane visible disparaît des pages d'article et de catégorie, remplacé par le chemin de la couverture et les étiquettes ; les données structurées (fil d'Ariane JSON-LD, article) ne changent pas.

La feuille `apps/robusta-build/src/styles/rb-compound.css` est à l'empreinte `65e6cbc444c3`, celle de la micro intro du matin. Ce handoff veut `a349bfce4066` (99 298 octets), qui porte aussi les changements du soir de la micro intro. La recopie de cette version, verbatim, appartient à cette story ; la feuille ne s'édite jamais dans le dépôt.

Hors périmètre : la partie B du handoff de micro intro (bannière de la home masquée dès la quatrième visite par deux cookies décidés à la requête, donc fonction edge ou équivalent), story à écrire. Les parties A et C sont portées. Les images de couverture propres à chaque article n'existent pas encore : la liste est sans image, aucune image n'est créée ici. Les 17 images du corpus sont sous 1024 × 640 et aucune n'a d'`imageAlt` : la build les liste, c'est la liste de travail de Nicolas.

## Les champs du markdown

Lus aujourd'hui : `title`, `date`, `category`, `image`, `tags` (les mots-clés), `locale`, `translationId` (les langues où l'article existe), `author`, `updated`. Le résumé n'est pas un champ : c'est le bloc du corps avant son premier `---`.

- Le résumé devient facultatif : son absence ne fait plus échouer la build, qui avertit, comme d'un résumé de plus de 160 caractères, sans le couper. Il sert deux fois, à l'identique, en texte brut sans marque markdown et sans ellipse (la home ne le coupe plus à 140) : chapô de la couverture et ligne de la carte. Une ou deux phrases, 160 caractères au plus. Sans résumé, la carte n'a pas sa ligne et la couverture pas son chapô.
- À ajouter : `imageAlt`, le texte alternatif de l'image, absent du corpus ; `alt=""` tant qu'il manque.
- Les images déclarées (17 articles sur 18) sont montrées, recadrées au centre en 16:10 ; changer `image` change la couverture. Leurs dimensions sont lues à la build.
- La date de mise à jour `updated` reste affichée à la suite de la date, quand l'article la déclare : « · updated <date> » en `en`, « · mis à jour le <date> » en `fr`.
- La durée de lecture se calcule à la build : mots du texte rendu, balises retirées et code compris, divisés par 200, arrondis à la minute du dessus, au moins 1.
- La teinte d'une catégorie : `blockchain` bleu, `javascript` or, `typescript` violet, `privacy` menthe, `web` corail ; `all`, une catégorie sans teinte (`theory`) et un mot-clé restent papier. La correspondance est écrite à un seul endroit du code, par le slug, et l'étiquette dit toujours le nom.

## Acceptance Criteria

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

## Documentation updates

- changed `apps/robusta-build/README.md` : pages d'article, de liste et de catégorie, champs du markdown (dont `imageAlt`), résumé facultatif de 160 caractères, avertissements de build
- changed `apps/robusta-build/robusta-build.archi.md` : packages `article`, `listing`, `chrome`, `page-data`, `content`, `components` ; correspondance des teintes ; feuille à `a349bfce4066`
- changed `apps/robusta-build/src/styles/rb-tech.spec.ts` : l'empreinte épinglée passe de `65e6cbc444c3` à `a349bfce4066`
- changed `apps/robusta-build/src/content/corpus-reader/corpus-reader.archi.md` : l'excerpt devient facultatif (il n'est plus un champ exigé, sa violation disparaît) ; `adviseOn` et l'avis du corpus sont listés
- changed `features/copywriting/journal-passations-claude-code.md` : empreinte de la feuille et rapport du portage

## Dependencies

- Micro intro, parties A et C : portées ; la partie B est une story séparée, sans lien avec celle-ci.
- Le canvas `1796148123-4ae8` (le handoff nomme `1795985826-619c`) et le design system à `1795520692-e528` ou plus récent, pour `.sk-article` et `.sk-figure`.
- La bibliothèque `image-size`, à ajouter au manifeste de l'app.
