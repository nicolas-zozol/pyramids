# Pages d'articles : l'article, la liste et les catégories

Version du 29 novembre 2026, sur la version `1795985826-619c` du canvas (20:57 UTC).

Nicolas a retenu la proposition C, « la une », pour la page d'un article, et la liste dans le même style. Le 29 novembre, il a tranché ce qui restait : une image de couverture différente par article ; les couleurs des catégories au choix de la session de design ; un résumé sur chaque carte, lu dans le markdown de l'article ; et « au mieux pour l'UX » pour ces résumés et pour le drapeau d'une langue où l'article n'existe pas.

Ce prompt s'ajoute à ceux du 23 et du 28 novembre et à `prompt-code-micro-intro-2026-11-29.md`. Porte la micro intro d'abord : les deux prompts copient la même feuille de style.

Le site a déjà ses pages d'articles. Ce prompt change leur gabarit et leur style. Il ne change ni leurs adresses, ni leur texte. Ne change rien d'autre que ce qui est listé ici.

## Vue d'ensemble

1. La page d'un article : une bande de couverture, le texte, les autres langues, deux articles liés, la carte des workshops (A).
2. La liste des articles et les pages de catégorie : la même couverture sans image, les catégories, les cartes (B).
3. Les cartes d'article, partout où le site en montre : un résumé, et une teinte par catégorie (C).
4. Les drapeaux de l'en-tête sur un article : seulement les langues où il existe (D).
5. Ce que le markdown d'un article doit donner (E).

## Où lire le canvas

- Artifact : https://claude.ai/artifact/B6GWGUGNPvLpiCxgKXkSD4 (slug `51b7a916-6b74-4945-bf99-04cab82f2b57`), version `1795985826-619c` (29 nov. 2026, 20:57 UTC).
- Page « 7 · articles » :
  - `project/ArticleC.dc.html`, la page d'un article, et `project/ArticleC-360.dc.html` à 360 px. C'est la référence de A et de D.
  - `project/ArticlesList.dc.html`, la liste, et `project/ArticlesList-360.dc.html`. C'est la référence de B et de C.
  - `ArticleA` et `ArticleB` sont les propositions écartées, et `project/rb-articles.css` ne sert plus qu'à elles : ne les porte pas.
- Un fichier modifié : `project/rb-compound.css`.
- Le texte d'un article est celui du design system, catégorie « Articles » : `articles/README.md`, les classes `.sk-article` et `.sk-figure`, les tokens `article-*` et `chart-*`. Il te faut ses fichiers à la version `1795520692-e528` ou plus récente (https://claude.ai/artifact/Q2BpVLAEBE3XaWWfjHercA).

Sur la planche `ArticleC`, le corps de l'article est une maquette condensée : le vrai texte vient du markdown. Les hauteurs des planches sont estimées : la session de design n'a pas regardé leur rendu.

## `rb-compound.css`

Empreinte SHA-256 du fichier : `a349bfce406688bd39a2699a490669b4b7aa4cb87a6e99ef88d90178a76afd87` (99 298 octets). Si tu as porté la micro intro à cette version du canvas, la feuille du site est déjà celle-là : vérifie l'empreinte, il n'y a rien à recopier. Sinon, recopie le fichier entier.

Ce qui, dans ce fichier, sert aux articles :

1. En-tête du fichier : la phrase sur les exceptions dit maintenant les deux teintes.
2. Partie 1, après `night` : deux teintes, `--accent-mint-soft` (`#c4e9d8`) et `--accent-coral-soft` (`#fad6c7`), et deux classes, `.sk-tag--mint` et `.sk-tag--coral`.
3. Partie 2, bloc `posts` : une déclaration ajoutée à `.rb-post`, `grid-template-rows: auto 1fr auto`, et son commentaire. C'est la seule règle existante qui change.
4. Partie 2, après `posts` : le bloc `articles`, douze règles pour `.rb-article-cover`, `.rb-article-path`, `.rb-article-tag` et `.rb-article-end`.
5. Partie 3, dans le premier `@container rb-sec (min-width: 1024px)` : deux règles pour la couverture.

Les deux teintes ne sont pas dans le design system : Nicolas l'a permis pour les catégories. Elles sont à la clarté de ses teintes bleue et violette. Encre sur menthe : 13,3:1. Encre sur corail : 12,9:1.

## A. La page d'un article

### A.1 Le balisage

Dans l'en-tête du site, le lien `articles` porte `class="is-here"`. Puis, entre l'en-tête et le pied de page :

```html
<div class="rb-band rb-article-cover">
<div class="rb-wrap">
<div>
<nav class="rb-article-path" aria-label="you are here">
<a class="rb-go" href="[LA LISTE]">← all articles</a>
<a class="rb-article-tag" href="[LA PAGE DE LA CATÉGORIE]"><span class="sk-tag sk-tag--blue">blockchain</span></a>
<span class="sk-tag">DeFi</span>
</nav>
<h1 class="rb-title">The source of Yield Farming profits</h1>
<p class="rb-lede">[LE RÉSUMÉ DE L'ARTICLE]</p>
<p class="rb-eyebrow">// Robusta Build · 15 min read · November 30, 2021</p>
</div>
<div class="rb-shot rb-shot--img"><img src="[L'IMAGE DE L'ARTICLE]" alt="[SON TEXTE ALTERNATIF]" width="1600" height="1000"></div>
</div>
</div>

<main class="rb-wrap">
<article class="sk-article" lang="en">
[LE TEXTE DE L'ARTICLE, SANS SON TITRE NI SON RÉSUMÉ]
</article>
<footer class="rb-article-end">
<p><span>Also in</span><a href="[LE MÊME ARTICLE EN FRANÇAIS]" lang="fr"><span class="sk-lang sk-lang--fr" aria-hidden="true"></span>Français</a></p>
</footer>
</main>

<div class="rb-band">
<section class="rb-wrap">
<div class="rb-head">
<div>
<h2 class="rb-title">Keep reading.</h2>
<p class="rb-eyebrow">// More on blockchain</p>
</div>
<a class="rb-go" href="[LA LISTE]">all articles →</a>
</div>
<ul class="rb-posts">
[DEUX CARTES, VOIR C]
</ul>
</section>
</div>

[LA CARTE DES WORKSHOPS DE LA HOME]
```

- La couverture porte le titre, le résumé et la ligne « qui, combien de temps, quand » dans la typographie des pages du site : `.rb-title`, `.rb-lede`, `.rb-eyebrow`. Le `.sk-article` commence donc à son premier paragraphe : ni `h1`, ni `.sk-article-lede`, ni `.sk-article-meta` dedans.
- `.rb-band` donne le papier plus sombre et le pointillé du bas. `.rb-article-cover` retire le pointillé du haut, que l'en-tête dessine déjà.
- Le chemin : le retour à la liste, puis la catégorie, qui est un lien vers sa page. Si le markdown donne des mots-clés à l'article, ils suivent en étiquettes sans teinte et sans lien, comme « DeFi » sur la planche. Sinon, rien.
- La ligne d'auteur dit « Robusta Build », jamais le prénom. La durée de lecture est calculée à la construction : nombre de mots divisé par 200, arrondi à la minute du dessus. Le « 15 » de la planche est un exemple.
- « Also in » : un lien par autre langue où l'article existe, avec son drapeau et son nom. Si l'article n'existe dans aucune autre langue, pas de `footer`.
- « Keep reading. » : les deux articles liés que la page en ligne montre déjà, choisis par la règle du site. Si les deux ne sont pas de la catégorie de l'article, la ligne dit « // More articles ». Si le site n'a pas d'articles liés, dis-le au lieu d'inventer une règle.
- La carte des workshops et le pied de page sont ceux de la home, sans changement (`project/HomeEnd.dc.html`).
- Les figures et le code du texte suivent le design system, sans changement.
- Tous les textes sont des slots, dans les trois langues : `← all articles`, `Also in`, `Keep reading.`, `// More on …`, `// More articles`, `all articles →`, `min read`, et la date.

### A.2 L'image de couverture

- Une image par article, différente pour chacun. Elle vient du markdown de l'article, avec son texte alternatif.
- Format 16:10, 1024 × 640 px au moins : elle s'affiche sur 512 px de large au plus. Une image d'un autre format est recadrée en 16:10 autour de son centre.
- `.rb-shot rb-shot--img` lui donne son cadre : un trait d'encre fin, sans ombre.
- Écris `width` et `height` sur l'`img`. Pas de `loading="lazy"` : elle est en haut de la page.
- Le texte alternatif décrit l'image, sans le prénom de Nicolas. Si le markdown n'en donne pas, `alt=""`.
- Un article sans image : la couverture garde son texte seul, sur la même largeur, et le `div.rb-shot` n'est pas écrit. Donne à Nicolas la liste des articles sans image.

### A.3 Ce que tu dois voir

- À 1280 px : le titre à gauche sur sept onzièmes de la largeur, l'image à droite, les deux centrés en hauteur ; dessous, le texte sur 640 px dans une colonne de 720 px.
- À 800 px : l'image sous le titre, large de 512 px au plus, alignée à gauche.
- À 360 px : l'image sous le titre, sur toute la largeur, et aucun défilement horizontal.

## B. La liste et les pages de catégorie

```html
<div class="rb-band rb-article-cover">
<div class="rb-wrap">
<div>
<h1 class="rb-title">What I write.</h1>
<p class="rb-lede">Every article by Robusta Build on software, newest first: the web, JavaScript, TypeScript, blockchain and privacy.</p>
<nav class="rb-article-path" aria-label="categories">
<a class="rb-article-tag is-here" href="[LA LISTE]" aria-current="page"><span class="sk-tag">all</span></a>
<a class="rb-article-tag" href="[BLOCKCHAIN]"><span class="sk-tag sk-tag--blue">blockchain</span></a>
<a class="rb-article-tag" href="[JAVASCRIPT]"><span class="sk-tag sk-tag--pink">javascript</span></a>
<a class="rb-article-tag" href="[PRIVACY]"><span class="sk-tag sk-tag--mint">privacy</span></a>
<a class="rb-article-tag" href="[TYPESCRIPT]"><span class="sk-tag sk-tag--green">typescript</span></a>
<a class="rb-article-tag" href="[WEB]"><span class="sk-tag sk-tag--coral">web</span></a>
</nav>
</div>
</div>
</div>

<main class="rb-wrap">
<ul class="rb-posts">
[UNE CARTE PAR ARTICLE, DU PLUS RÉCENT AU PLUS ANCIEN, VOIR C]
</ul>
</main>

[LA CARTE DES WORKSHOPS DE LA HOME]
```

- La couverture de la liste n'a pas d'image : il n'y a pas d'image commune aux articles. Son texte tient sur la même largeur que celui d'un article.
- Les catégories : `all` d'abord, puis l'ordre alphabétique. Chacune est un lien de 44 px de haut.
- La page courante porte `is-here` et `aria-current="page"` sur son étiquette : `all` sur la liste, la catégorie sur sa page. C'est le pointillé du lien courant de l'en-tête.
- Une page de catégorie est le même gabarit, avec les cartes de sa catégorie. Son titre et son chapô sont ceux que le site lui donne déjà ; s'il n'en a pas, ceux de la liste.
- Le chapô de la liste est la description que sa page a déjà en ligne.
- Slots : `What I write.`, le chapô, `all`, et les noms des catégories.

### Ce que tu dois voir

- À 1280 px : les six étiquettes sur une ligne sous le chapô, puis les cartes sur deux colonnes.
- À 360 px : les étiquettes sur deux ou trois lignes, les cartes sur une colonne, et aucun défilement horizontal.

## C. Les cartes d'article

```html
<li><a class="sk-box rb-post" href="[L'ARTICLE]"><span class="rb-post-date"><span>Nov</span><strong>30</strong><span>2021</span></span><span class="rb-post-title">The source of Yield Farming profits</span><span class="rb-post-say">[LE RÉSUMÉ DE L'ARTICLE]</span><span class="sk-tag sk-tag--blue">blockchain</span></a></li>
```

C'est la carte que la home montre déjà. Elle est la même partout : sur la home, sur la liste, sur les pages de catégorie et sous un article.

### C.1 Le résumé

- Chaque article a un résumé, écrit dans son markdown. Il sert deux fois, à l'identique : le `.rb-lede` de la couverture de l'article, et le `.rb-post-say` de sa carte.
- Une ou deux phrases, 160 caractères au plus. C'est une consigne d'écriture, pas une coupe : le CSS ne tronque rien, et il n'y a pas de points de suspension.
- Une carte grandit avec son résumé. Dans une rangée, les cartes ont la même hauteur et les étiquettes de catégorie restent alignées en bas : c'est la déclaration ajoutée à `.rb-post`.
- À la construction, un avertissement liste les articles sans résumé et ceux dont le résumé dépasse 160 caractères. Un article sans résumé a une carte sans `.rb-post-say`, et une couverture sans `.rb-lede`.

### C.2 La teinte de la catégorie

| Catégorie | Classes de l'étiquette | Teinte |
|---|---|---|
| blockchain | `sk-tag sk-tag--blue` | bleu |
| javascript | `sk-tag sk-tag--pink` | or : le « pink » du design system est sa teinte or |
| typescript | `sk-tag sk-tag--green` | violet : le « green » du design system est sa teinte violette |
| privacy | `sk-tag sk-tag--mint` | menthe, nouvelle |
| web | `sk-tag sk-tag--coral` | corail, nouvelle |
| `all`, une catégorie à venir, un mot-clé | `sk-tag` | papier |

- Écris cette correspondance à un seul endroit du code, pas dans chaque gabarit.
- L'étiquette dit toujours le nom de la catégorie : la teinte ne porte jamais le sens seule.

## D. Les drapeaux de l'en-tête, sur un article

- Sur la page d'un article, l'en-tête montre un drapeau pour chaque autre langue où cet article existe, dans l'ordre en, fr, es. Le drapeau mène au même article dans cette langue.
- Une langue où l'article n'existe pas n'a pas de drapeau. Si l'article n'existe dans aucune autre langue, le `span.rb-langs` n'est pas écrit.
- Aujourd'hui, le drapeau espagnol d'un article sans version espagnole mène à la home espagnole : retire-le de ces pages. Sur la planche, l'article n'existe qu'en français, et l'en-tête n'a que le drapeau français.
- « Also in », sous le texte, dit la même chose en mots.
- Si le site écrit des liens `hreflang`, même règle : seulement les langues où l'article existe.
- Les autres pages ne changent pas : la home, la liste, les catégories et les pages de produit gardent leurs deux drapeaux.

## E. Ce que le markdown d'un article doit donner

- Le titre, la date, une catégorie.
- Le résumé (C.1).
- L'image de couverture et son texte alternatif (A.2).
- Les mots-clés, s'il y en a.
- Les langues où l'article existe.

Tu connais les champs du markdown, pas la session de design. Dis à Nicolas le nom des champs que tu lis, et ceux qu'il faut ajouter.

## Ce qui ne change pas

- Les adresses des pages d'articles, le texte des articles, et la façon dont le design system rend ce texte.
- Le reste de la home. Ses cartes d'article prennent seulement le résumé et la teinte de C.
- Le site reste prérendu, et ses pages sans JavaScript.
- Les textes fr et es vivent dans le code.

## Après le portage : les fils

Aucun fil du canvas ne porte sur les articles : il n'y a rien à y répondre.

## Rendu attendu

- La liste des fichiers modifiés, et l'empreinte de `rb-compound.css` sur le site.
- La page de « The source of Yield Farming profits » à 360, 800 et 1280 px, en anglais et en français.
- La page d'un article qui n'existe pas en espagnol : les drapeaux de son en-tête.
- La liste et une page de catégorie, à 360 et à 1280 px.
- Le nom des champs du markdown que tu lis. La liste des articles sans résumé, de ceux dont le résumé dépasse 160 caractères, et de ceux sans image.
- Signale tout débordement au lieu de le corriger en silence.
- Tout écart entre ce prompt et les fichiers du canvas : le fichier fait foi, signale l'écart.
