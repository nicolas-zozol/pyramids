---
lastUpdate: '2026-12-01'
feature: article-pages
infix: ARTICLECOVER
status: ACTIVE
---

# Story : Les pages d'articles dans le style de la une

## Story

En tant que lecteur de robusta.build, je veux que la page d'un article, la liste des articles et les pages de catégorie aient la couverture, les cartes et les teintes du reste du site, afin de reconnaître le site, de choisir un article d'après son résumé et de ne voir que les langues où il existe. En tant que Robusta Build, je veux que le markdown d'un article donne tout ce que ces pages montrent.

## Contexte & objectif

Le site a déjà ses pages d'articles. La session Claude Design en change le gabarit et le style (handoff `prompt-code-articles-2026-11-29.md`, canvas `1795985826-619c`), jamais les adresses ni le texte. La proposition retenue est « la une » : une bande de couverture (titre, résumé, « Robusta Build », durée de lecture, date, image), le texte, « Also in », deux articles liés et la carte des workshops de la home.

La feuille `apps/robusta-build/src/styles/rb-compound.css` est à l'empreinte `65e6cbc444c3`, celle de la micro intro du matin. Ce handoff veut `a349bfce4066` (99 298 octets), qui porte aussi les changements du soir de la micro intro. La recopie de cette version, verbatim, appartient à cette story ; la feuille ne s'édite jamais dans le dépôt.

Hors périmètre : la partie B du handoff de micro intro (bannière de la home masquée dès la quatrième visite par deux cookies décidés à la requête, donc fonction edge ou équivalent), story à écrire. Les parties A et C sont portées. Les images de couverture propres à chaque article n'existent pas encore : la liste est sans image, aucune image n'est créée ici.

## Les champs du markdown

Lus aujourd'hui : `title`, `date`, `category`, `excerpt` (le résumé, obligatoire), `image`, `tags` (les mots-clés), `locale`, `translationId` (les langues où l'article existe), `author`, `updated`.

- À ajouter : un texte alternatif de l'image, absent du corpus, `alt=""` tant qu'il manque.
- Le résumé sert deux fois, à l'identique : chapô de la couverture et ligne de la carte. Une ou deux phrases, 160 caractères au plus ; la build avertit des articles sans résumé ou au résumé trop long, sans les couper.
- La durée de lecture se calcule à la build : mots du texte divisés par 200, arrondis à la minute du dessus.
- La teinte d'une catégorie : `blockchain` bleu, `javascript` or, `typescript` violet, `privacy` menthe, `web` corail ; `all`, une catégorie sans teinte (`theory`) et un mot-clé restent papier. La correspondance est écrite à un seul endroit du code, et l'étiquette dit toujours le nom.

## Acceptance Criteria

- AC-ARTICLECOVER-1 : Given un article publié, When on ouvre sa page en `en`, `fr` ou `es`, Then la couverture montre le chemin (retour à la liste, catégorie teintée et liée, mots-clés sans lien), le titre, le résumé et la ligne « Robusta Build · durée · date » ; le texte commence à son premier paragraphe ; suivent « Also in », deux articles liés et la carte des workshops de la home ; l'adresse et le texte de l'article ne changent pas
- AC-ARTICLECOVER-2 : Given un article avec image, When on l'ouvre à 1280, 800 et 360 px, Then le titre est à gauche et l'image à droite à 1280 px, l'image passe sous le titre à 800 px (512 px au plus) et à 360 px (toute la largeur), sans défilement horizontal ; l'image est recadrée en 16:10, porte ses dimensions et son texte alternatif, et n'est pas chargée en différé
- AC-ARTICLECOVER-3 : Given la liste ou une page de catégorie, When on l'ouvre, Then une couverture sans image porte le titre, le chapô et les étiquettes `all` puis les catégories par ordre alphabétique, la page courante marquée, puis une carte par article du plus récent au plus ancien ; les cartes sont sur deux colonnes à 1280 px et sur une à 360 px, sans défilement horizontal
- AC-ARTICLECOVER-4 : Given une carte d'article, When elle s'affiche sur la home, la liste, une catégorie ou sous un article, Then elle est la même partout : date, titre, résumé, étiquette à la teinte de sa catégorie ; dans une rangée les cartes ont la même hauteur et les étiquettes restent alignées en bas
- AC-ARTICLECOVER-5 : Given la page d'un article, When on lit l'en-tête, Then il montre un drapeau par autre langue où l'article existe, dans l'ordre en, fr, es, menant au même article ; les autres pages gardent leurs deux drapeaux
- AC-ARTICLECOVER-6 : Given la build, When elle lit le corpus, Then elle liste les articles sans résumé, au résumé de plus de 160 caractères et sans image, sans échouer, et la feuille `rb-compound.css` est à l'empreinte `a349bfce4066`
- AC-ARTICLECOVER-7 : Given les cas limites, When ils sont rejoués, Then un article sans résumé a une carte sans ligne de résumé et une couverture sans chapô ; un article sans image a une couverture de texte seul ; un article sans autre langue n'a ni drapeau dans l'en-tête ni « Also in » ; un article sans mot-clé n'a que sa catégorie dans le chemin ; une catégorie sans teinte garde l'étiquette papier ; moins de deux articles liés n'invente aucune carte

## Boundaries

```
 pages (routes)
      |
      v
 article [modified] ---> listing [modified] ---> chrome [modified]
      |                       |
      +----------+------------+
                 v
  page-data [modified] --> content [modified]
                 \
                  --> seopyramids.config [modified]
```

### library API of package `content` in app `robusta-build` — modified

```ts
type ArticleEntry // gains: imageAlt?: string (see OQ-ARTICLECOVER-4)
```

### Static API of package `page-data` in app `robusta-build` — modified

```ts
type ArticlePage // gains: readingMinutes: number, coverAlt: string
// `related`: two entries, not three (Gap-ARTICLECOVER-1); `versions` already lists the other languages
type RollPage // posts carry their summary
```

### library API of module `seopyramids.config` in app `robusta-build` — modified

```ts
interface CategoryTones {
  /** undefined: the tag stays paper */
  toneOf(category: string): 'blue' | 'pink' | 'green' | 'mint' | 'coral' | undefined;
}
```

Les slots (`← all articles`, `Also in`, `Keep reading.`, `// More on …`, `// More articles`, `all articles →`, `min read`, `What I write.`, `all`) existent en `en`, `fr`, `es` dans `pageCopy`. Le chapô de la liste est la description que sa page a déjà ; une catégorie garde son titre et prend le chapô de la liste. La pagination des rolls reste. Les données structurées (fil d'Ariane, article) ne changent pas.

## Open Questions & Gaps

- Gap-ARTICLECOVER-1 : Le handoff veut « les deux articles liés que la page montre déjà », la page en montre trois (`findRelated(article, 3)`) : en montrer deux ou trois ?
- Proposition : deux, comme les planches ; la règle du site (même langue, catégorie ou mot-clé partagé, catégorie d'abord) ne change pas.
- Rationale : la planche est la référence ; une carte de plus casse la grille à deux colonnes.
- Rloq: true
- Resolution: lgtm

- OQ-ARTICLECOVER-2 : Le handoff ne dit pas où va la date de mise à jour (`updated`) que la page affiche aujourd'hui : la garder ou la retirer ?
- Proposition : la garder, « · updated <date> » à la suite de la date de la ligne de couverture, quand l'article la déclare.
- Rationale : retirer une information du lecteur n'est pas listé par le handoff ; aucun article du corpus ne la déclare aujourd'hui.
- Rloq: true
- Resolution: lgtm

- OQ-ARTICLECOVER-3 : 17 articles sur 18 déclarent déjà `image`, alors que les couvertures propres à chaque article n'existent pas : afficher ces images recadrées en 16:10 ?
- Proposition : oui, les images déclarées sont montrées ; la build liste l'article sans image et ceux dont l'image est trop petite pour 1024 × 640.
- Rationale : la couverture vient du markdown ; l'image d'un article se remplace en changeant son `image`.
- Rloq: true
- Resolution: lgtm

- OQ-ARTICLECOVER-4 : Quel nom pour le champ du texte alternatif de l'image, absent du corpus ?
- Proposition : `imageAlt`, à côté de `image`.
- Rationale : noms interchangeables ; celui-ci se lit avec son voisin.
- Rloq: false
- Resolution: lgtm (storyman)

## Documentation updates

- changed `apps/robusta-build/README.md` : pages d'article, de liste et de catégorie, champs du markdown (dont `imageAlt`), résumé de 160 caractères, avertissements de build
- changed `apps/robusta-build/robusta-build.archi.md` : packages `article`, `listing`, `chrome`, `page-data`, `content` ; correspondance des teintes ; feuille à `a349bfce4066`
- changed `apps/robusta-build/src/styles/rb-tech.spec.ts` : l'empreinte épinglée passe de `65e6cbc444c3` à `a349bfce4066`
- changed `features/copywriting/journal-passations-claude-code.md` : empreinte de la feuille et rapport du portage

## Dependencies

- Micro intro, parties A et C : portées ; la partie B est une story séparée, sans lien avec celle-ci.
- Le canvas `1795985826-619c` et le design system à `1795520692-e528` ou plus récent, pour `.sk-article` et `.sk-figure`.
