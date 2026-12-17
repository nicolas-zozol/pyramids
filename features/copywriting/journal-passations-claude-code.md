# Passations du canvas vers Claude Code (site robusta.build)

Ce journal sert à répondre vite à une question : qu'est-ce qui a changé dans le canvas depuis le dernier prompt donné à Claude Code ?

- Canvas : https://claude.ai/artifact/B6GWGUGNPvLpiCxgKXkSD4 (slug `51b7a916-6b74-4945-bf99-04cab82f2b57`)
- Design system : https://claude.ai/artifact/Q2BpVLAEBE3XaWWfjHercA (slug `ba6c99aa-148b-4969-b3fa-df3634019de3`)

## Méthode pour la prochaine passation

1. Lister les fichiers du canvas et comparer leurs empreintes à la table du bas : un fichier dont l'empreinte diffère a changé depuis que la table a été écrite.
2. Ajouter ce que liste la section « Dans le canvas, pas encore passé à Claude Code » : la table peut avoir été mise à jour sans passation.
3. Lire les fils de commentaires créés ou continués depuis la date de la dernière passation.
4. Un identifiant de version commence par l'heure Unix de sa publication : `1795348934` est le 22 nov. 2026 à 12:02:14 UTC. Une version qui ne vient pas d'une session de design est un enregistrement fait à la main depuis la page, ou une mise à jour de l'éditeur : dans ce second cas, aucune empreinte sous `project/` ne change.
5. Écrire le prompt de mise à jour, ajouter une ligne au tableau, remplacer la table d'empreintes, vider la section « pas encore passé » et refaire la liste des points en attente.
6. Un changement qui vient du code, quand le code fait référence, n'appelle pas de prompt : il est noté dans « Changements venus du code », et la table d'empreintes est mise à jour.

## Passations

| Date (UTC) | Fichier du prompt | Version du canvas | Design system | Contenu |
|---|---|---|---|---|
| 21 nov. 2026, 18:04 | `prompt-code-home-et-rb-compound.md` | `1795284080-4085` | non cité | Haut de la home, bas de la page RB Compound. Remplacé par celui du 22 au matin. |
| 22 nov. 2026, 08:58 | `prompt-code-site-2026-11-22.md` | `1795337909-26b0` | `1795334936-a82c` (README), `1795337449-d1f6` (bundle) | Casse des phrases sur tout le site, hero et cartes de la home, prix et pied de page de la page RB Compound, champ `rloq`. |
| 22 nov. 2026, soir | `prompt-code-site-2026-11-22-soir.md` | `1795348934-0f76` | `1795382820-08ec` | Complétait celui du matin, avec trois points en attente. Remplacé par celui du 23. |
| 23 nov. 2026, 15:50 | `prompt-code-site-2026-11-23.md` | `1795448940-000a` | `1795383623-371f` | Complète celui du 22 au matin : testimonial sans bulles, phrases des étages et des cartes, mini-schéma de la carte RB Compound, ligne de prix supprimée, note Rooftop en italique, hero de la page RB Compound, popup de liste d'attente validée, bouton éteint du champ. |
| 28 nov. 2026, 11:57 | `prompt-code-pmf-background-2026-11-28.md` | `1795867022-5419` | non cité | S'ajoute à celui du 23, sans le remplacer. Bande pmf : dans la partie 4 de `rb-compound.css`, une tuile prérendue `assets/pmf-dirt.webp` remplace les quatre bruits SVG. |
| 29 nov. 2026, 08:56 | `prompt-code-micro-intro-2026-11-29.md` | `1795942573-896f` | non cité | S'ajoute à ceux du 23 et du 28. A : le bandeau « new here? » sur la home, classes `.rb-hello`, à porter. B : la façon dont il disparaît, qui attend une réponse de Nicolas (trois voies). C : le drapeau anglais, `.sk-lang--en` et `assets/flag-en.svg`, à porter. Relu à la version `1795950588-644c` le 29 à 11:20, quand Claude Code l'a demandé : aucun fichier cité n'avait changé ; le prompt signale en plus le bandeau de `HomeTop.dc.html`, la page des articles à ne pas porter, et le fil `ea7a7d49`. |

| 8 déc. 2026 | aucun : portage direct par Claude Code, à la demande de Nicolas | `1796767329-8c53` | non cité | La console des deux commandes d'installation de RB Compound et son bouton copier, dans le hero de la page RB Compound : `RbcInstall.dc.html` (ses cinq états), `RbcTop.dc.html`, et trois blocs ajoutés à `rb-compound.css` (`.sk-console--copy`, `.sk-copy`, `.rb-hero-cmd`). Les textes du bouton et de la ligne de statut en fr et es vivent dans le code seulement. |

Les prompts sont des fichiers remis à Nicolas dans la conversation de design. Ils ne sont pas dans ce projet.

## Changements venus du code

Le code fait référence : le canvas est aligné sur lui, il n'y a rien à porter.

| Date (UTC) | Version du canvas | Fichier | Changement |
|---|---|---|---|
| 28 nov. 2026, 22:10 | `1795903839-9a63` | `HomeEnd.dc.html` | Texte alternatif de l'image de `.rb-workshop-host`, sans prénom : « Niktux, the Robusta Build penguin, in glasses and a white hoodie, with handwritten notes around him: 25 years of coding, sees the big picture, flexible frontend, solid foundations ». Avant, il disait « Niktux, Nicolas as a penguin… » et « …around him: Nicolas, 25 years of coding… ». Rien d'autre ne change dans le fichier. |
| 11 déc. 2026 | pas encore aligné | en-tête `rb-nav` de toutes les planches, `rb-compound.css` | La marque de l'en-tête n'est plus le texte « 💪🏗️ » mais le logo dessiné de Nicolas, le bras et la grue : `<img src="assets/logo-robusta.webp" alt="" width="148" height="84">` dans `.rb-logo-mark`, qui garde son `aria-hidden`. Le fichier vient de `packages/robusta-design-system/assets/logo-robusta.png`, rogné à son dessin et réduit à 148 × 84 px en WebP (7 Ko). Une règle est ajoutée sous `.rb-logo-mark` : `.rb-logo-mark > img { display: block; width: auto; height: 1.4em; }`, soit 42 px, puis 34 px sous 640 px ; les règles existantes ne changent pas. La feuille du dépôt est à `80b17f60f9fe`. Le pied de page (`BrandLogo` du design system) garde ses emoji. |
| 12 déc. 2026 | pas encore aligné | `RbcTop.dc.html`, `rb-compound.css` | Hero de la page RB Compound allégé : plus de kicker, plus de bouton GitHub ni de ligne de licence ; restent le titre, les deux paragraphes, la console d'installation et la cascade. Le h1 tient en deux spans : « RB Compound » dans `<span class="rb-hero-marker">`, sous un trait de marqueur or (`--brand-secondary`, le jaune du bouton math de l'en-tête), puis « Enterprise grade agents suite » dans `<span class="rb-hero-tagline">`, sur sa ligne, à la moitié de la taille, sans trait. Au-dessus de 1024 px, la cascade se colle au bord droit. Après « you approve » : « then code, test & review » (fr « puis code, tests & revue », es « luego código, tests y revisión »). L'encart de licence sous l'exemple porte la classe `rb-offer-github` et un `.sk-github` du design system en fond, à 10 % d'opacité. Règles ajoutées : `.rb-hero-marker` et son `::before`, `.rb-hero-tagline`, `.rb-offer-github`, et `.rb-hero > .rb-cascade` dans la requête de conteneur à 1024 px. La feuille du dépôt est à `6be23b0832c7`. |
| 16 déc. 2026 | pas encore aligné | `RbcTop.dc.html`, `RbcPmf.dc.html`, `RbcEnd.dc.html` | Page RB Compound alignée sur la documentation du dépôt `rb-compound`. Questions ouvertes : le champ `Resolution:` s'appelle `Answer:`. Console pmf : la première ligne est `pmf on` (`pmf` en or), la seconde `boss` seul, « takes the next unblocked epic and runs it to the push » ; avant, `boss pmf on` et `boss atw all epics`. Prix : la ligne « 30 days at work » est retirée, la licence n'accorde pas d'essai. RLOQ : boss s'arrête dessus, sauf en `atw`, où il tranche et signe ; avant, la phrase disait que boss n'y répond jamais. |
| 16 déc. 2026 | pas encore aligné | `RbcTop.dc.html`, `RbcPmf.dc.html`, `rb-compound.css` | Bordures du design system à quatre traits (version `1797369790-027c`). `.sk-callout--label` prend `--sk-edge-size: var(--edge-sm, 6px)`. Les feuilles `.rb-sheet`, hautes de 46 px, prennent `.sk-edge-md`. Les deux cartes `.rb-oq`, que le tour de rôle ne distingue pas, prennent leurs côtés par leur rang : `.sk-edge-t-1` … `-l-1` pour la première, `-2` pour la seconde. La feuille du dépôt est à `e104ebcc079b`. |
| 17 déc. 2026 | pas encore aligné | en-tête `rb-nav` de toutes les planches | Nouveau dessin du logo de l'en-tête, toujours le bras et la grue, en aplats sans hachures : `assets/logo-robusta.webp` remplacé, toujours 148 × 84 px (9 Ko), le dessin rogné et centré. Balise et CSS inchangées. |

Règle du site donnée avec le changement du 28 novembre : le site ne cite plus le prénom de Nicolas dans ses résumés et ses textes alternatifs, seulement Robusta Build. La tournure est celle du billboard de `HomeTop.dc.html`, « Niktux, the Robusta Build penguin, … ». L'adresse `nicolas@robusta.build` reste. Les versions fr et es de ces textes vivent dans le code seulement.

## Dans le canvas, pas encore passé à Claude Code

- Pages d'articles, page « 7 · articles » du canvas, versions `1795943655-43d2` et `1795943734-c0f0` du 29 nov. à 09:15 : trois propositions de page d'article, sur l'article « The source of Yield Farming profits ». `ArticleA.dc.html`, la colonne seule ; `ArticleB.dc.html`, la colonne avec le sommaire dans la marge ; `ArticleC.dc.html`, une bande de couverture, puis les articles liés et la carte des workshops. Chacune a sa planche à 360 px. Le texte de l'article est celui du design system (`.sk-article`). Les classes de page sont dans une feuille à part, `rb-articles.css`, que seules ces planches chargent : `rb-compound.css` n'a pas bougé. Nicolas a retenu C le 29. À la version `1795950588-644c` du 29 nov. à 11:09 s'ajoute la liste des articles dans le même style, `ArticlesList.dc.html` et sa planche à 360 px : la bande de couverture de C avec les catégories, puis les huit articles du site en ligne dans les cartes de la home, la carte des workshops et le pied de page. La page de catégorie est le même gabarit, avec sa catégorie marquée. Pas encore passé à Claude Code : il reste des points à trancher (voir plus bas). À la passation, les classes de C et de la liste passeront dans `rb-compound.css`, et `rb-articles.css` disparaîtra avec les planches A et B.

Le prompt du 29 à 08:56 couvre le drapeau anglais et le bandeau de la micro intro : rien d'autre n'attend de ce côté.

- Le bandeau sur les planches de la home, version `1795943926-3dfe` du 29 nov. à 09:18, fil `ea7a7d49` : à la demande de Nicolas, `HomeTop.dc.html` porte maintenant le bandeau « new here? » entre l'en-tête et le hero, à l'identique d'`IntroB.dc.html`. `Home.dc.html` et `HomeTop-360.dc.html` l'importent. Rien de nouveau à porter : c'est la partie A du prompt du 29. Les trois planches ont grandi de la hauteur estimée du bandeau, et `HomeTop-360.dc.html` et `HomeLangs.dc.html` sont descendues de 100 px.

Ce que ce prompt laisse en attente : sa partie B, la façon dont le bandeau disparaît. Si Nicolas retient le bouton « hide this », les planches `IntroBHide.dc.html` et `IntroBHide-360.dc.html` deviennent la référence, et le bouton est à reporter dans `IntroB.dc.html`. S'il retient autre chose, elles sont à retirer.

Les variantes A et C de la micro intro (`IntroA.dc.html`, `IntroC.dc.html`) restent dans le canvas, écartées : rien à porter.

## Décisions de Nicolas le 23 novembre

- La ligne de prix de la carte RB Compound de la home est supprimée.
- La popup de liste d'attente est validée.
- La note de la carte Rooftop reste en italique, avec la face italique d'IBM Plex Sans.
- Le bouton du champ de la popup est éteint tant que l'adresse est vide ou fausse (fils `2b2f9755` et `9a1c84d4`).

## Décision de Nicolas le 28 novembre

- OQ-SITEPERFORMANCE-1, epic de performance du site : sur la bande pmf, une seule image prérendue en webp remplace les quatre bruits SVG (`feTurbulence`) que le navigateur recalculait à chaque peinture. Elle est noire sur fond transparent, le rouge reste la couleur de fond, et `rb-compound.css` y renvoie par un chemin relatif à lui-même.

## Décisions et demandes de Nicolas le 29 novembre

- Micro intro : la variante B est retenue, un bandeau sous l'en-tête de la home (fil `5904649e`, « on peut intégrer le bandeau au site »). Son texte est le sien (fil `e4edc387`) : l'étiquette « new here? », puis « Robusta Build is a french company working in developer tools and ecommerce. » et « RB Compound and Rooftop are AI tools. Masala Parser is an open sourced parser generator. ». La session de design lui a signalé « french », « open sourced » et « parser generator » ; il a validé le bandeau sans les changer.
- Sa demande pour la disparition du bandeau : le nombre de visites dans un cookie, le bandeau disparaît quand la personne est venue trois fois, une implémentation compatible avec le RGPD, sans bandeau de cookies. Pas encore tranchée : voir les points en attente.
- Drapeau anglais demandé (fil `cf644359`) : fait le 29, `.sk-lang--en` et `assets/flag-en.svg`. C'est l'Union Jack, que le site avait déjà pris le 21 novembre (fil `328e5b71`).
- Pages d'articles : Nicolas en veut maintenant, et a demandé trois propositions, avec pour exemple https://www.robusta.build/articles/c/blockchain/the-source-of-yield-farming-profits . Le design system a la catégorie « Articles » depuis le 22 novembre au soir : `articles/README.md`, les cartes `Article`, `ArticleFigure` et `ArticleFailureFlow`, les classes `.sk-article` et `.sk-figure`. Elle définit le texte et les figures d'un article, pas la page autour ni la page de liste. Les trois propositions sont dans le canvas depuis le 29 à 09:15. Nicolas a retenu C, « la une », le 29 : A et B sont écartées.
- Le site en ligne a déjà ses pages d'articles : `/articles`, `/articles/c/<catégorie>` pour blockchain, javascript, privacy, typescript et web, et `/articles/c/<catégorie>/<article>`. La page de l'article d'exemple montre un fil d'Ariane, « Filed under », « Also in: Français », et deux articles liés. Lu par l'outil de lecture web de la session de design, qui résume : à vérifier dans le code.

## Bande pmf : la tuile et ce qui a été mesuré le 28 novembre

- `project/assets/pmf-dirt.webp` : 1280 × 1280 px à 1 pixel par pixel CSS, WebP sans perte, 65 niveaux d'alpha, 374 904 octets (375 ko).
- Elle reprend les quatre bruits (mêmes graines, mêmes seuils) sur une seule tuile sans couture. Le grain est la tuile de 256 px d'aujourd'hui, répétée. Les taches sont celles d'aujourd'hui sur les 640 premiers pixels de haut, étirées de 6,7 % en largeur. Les rayures sont un nouveau tirage.
- Contrastes recalculés : papier sur le rouge nu 6,23:1, sur la couleur moyenne de la bande 7,27:1.
- Sur un écran de densité 1, pas de différence de matière visible. Sur un écran de haute densité, le grain et les rayures sont plus gros et adoucis : la tuile a 1 pixel par pixel CSS, le bruit SVG était calculé par pixel physique.
- Tramage mesuré dans Chrome sans carte graphique, sur une bande de 1280 × 1160 px repeinte à chaque image : 38 ms par image avec les quatre SVG, 4 ms avec la tuile. Ce n'est pas une mesure du site.
- Poids mesurés des autres découpes, en WebP sans perte, à partir des pixels que Chrome dessine :
  - une tuile, niveaux exacts : 749 ko ; une tuile, grain à un seul niveau : 334 ko ; une tuile à 16 niveaux : 268 ko, avec des paliers visibles dans les taches ;
  - quatre fichiers aux tailles d'aujourd'hui (520 × 900, 256 × 256, 500 × 500, 1200 × 800) : 83 ko à la densité 1, 253 ko à la densité 2. Rendus dans Chrome à leur densité, ils s'écartent du rendu d'aujourd'hui de 4 niveaux sur 255 au plus à la densité 1, de 3 au plus à la densité 2 : identiques à l'œil, pas au pixel ;
  - deux fichiers, le grain à part : 137 ko.
- Cause du poids : une seule image porte le produit des quatre motifs sur 1,6 million de pixels, et le WebP ne stocke l'alpha que sans perte.

## Points en attente au 29 novembre

- Bande pmf : Nicolas n'a pas encore dit s'il garde la tuile unique après les mesures ci-dessus (poids, finesse sur écran de haute densité). S'il change de découpe, un nouveau prompt remplace celui du 28.
- Le rendu de la bande dans le canvas n'a pas été regardé par la session de design : la tuile a été vérifiée dans Chrome, hors du canvas.
- Bandeau « new here? », sa disparition (fil `5904649e`, partie B du prompt du 29) : Nicolas doit choisir entre trois voies. Voie 1, proposée par la session de design : un bouton « hide this » dans le bandeau, avec la phrase « A cookie remembers your choice. », et un cookie posé au clic seulement. Voie 2, sa demande : un compteur de trois visites. Voie 3 : pas de mémoire, le bandeau reste. Lecture de la session de design, qui n'est pas un avis de juriste : l'article 82 de la loi Informatique et Libertés vaut même sans donnée personnelle, un compteur que le visiteur n'a pas demandé n'est pas dans la liste des traceurs exemptés de la CNIL, et il lui faudrait donc un consentement ; la CNIL n'a pas publié de position sur ce cas précis. Sources dans le prompt.
- Bandeau, côté site : le site n'a pas de JavaScript. Pour les voies 1 et 2, le serveur ou le CDN doit lire le cookie et servir la home avec ou sans bandeau. Le prompt demande à Claude Code de s'arrêter si l'hébergement ne le permet pas. La durée du cookie de la voie 1, six mois, est un choix de la session de design. La page de confidentialité devra dire ce cookie.
- Bandeau, côté canvas : les planches `IntroBHide.dc.html` et `IntroBHide-360.dc.html` sont une proposition. Leurs hauteurs sont estimées, comme celles des planches de la micro intro, et aucun rendu n'a été regardé. `IntroB.dc.html` est passée des styles en ligne aux classes `.rb-hello`, sans changement voulu à l'écran.
- Texte du bandeau : aucune page du canvas ne parle d'e-commerce, que la ligne 1 annonce. `HomeWork.dc.html` présente Masala Parser comme « a JavaScript library of parser combinators », le bandeau comme « parser generator ».
- Pages d'articles, après le choix de C : l'image de couverture, une par article ou une commune ; les couleurs des étiquettes de catégorie, où blockchain en bleu et javascript en rose viennent de la home, typescript en vert est un choix de la session de design, web et privacy restent sans couleur ; les résumés des huit cartes, qui sont des emplacements vides, alors que la liste en ligne n'en a pas ; le chapô de la liste, repris de la description de la page en ligne ; la catégorie courante, marquée par le pointillé du lien courant de l'en-tête.
- Pages d'articles, la maquette : le corps de l'article n'est pas son texte : le titre, le chapô, les sept intertitres et cinq phrases sont les siens, le reste est condensé par la session de design, dont l'outil de lecture ne rend pas le texte entier. « 15 min read » est une estimation, sur environ 3 200 mots. La figure et l'image de couverture sont des emplacements vides. À trancher aussi : le drapeau espagnol de l'en-tête quand l'article n'existe pas en espagnol. Le design system passe le titre d'un article à 32 px sous 480 px par une requête sur la fenêtre, que les planches du canvas ne peuvent pas montrer. Hauteurs estimées, aucun rendu regardé.
- Prénom : la variante B de la micro intro ne le dit plus. La planche `SiteMap.dc.html`, qui est un plan de travail en français, écrit « la maison : Nicolas ». La règle du site vise les résumés et les textes alternatifs : à Nicolas de dire si elle s'étend à ce texte.
- Cœur, fil `5d1032ab` : Nicolas demande « les assets du cœur ». Ils existent depuis le 21 novembre, le fichier `assets/heart.svg` et la classe `.sk-heart` ; rien n'a changé dans le canvas pour ce fil. La réponse lui demande s'il veut autre chose : un PNG, une autre taille, le cœur dans le design system.
- Drapeaux : le britannique pour l'anglais reste à confirmer contre l'américain. L'espagnol n'a que sa classe, sans fichier. Le rendu de la planche `HomeLangs.dc.html` n'a pas été regardé : le dessin a été vu seul, hors du canvas.
- Popup de liste d'attente : il manque l'adresse d'envoi du formulaire, la page de confidentialité et la décision sur la double confirmation de l'adresse.
- Carte RB Compound : elle dit « six agents », le mini-schéma en montre cinq ; le pingouin se teinte sur le fond de la carte.
- Depuis le 22 au matin : lien d'achat Stripe, mention de TVA, fichier du logo pour les en-têtes.
- Aucun des fils cités dans les prompts du 22, du 23 et du 28 n'a de réponse « Porté dans le site ». Vingt et un fils sont ouverts : les quinze d'avant, qui n'ont pas bougé depuis le 23 novembre, le fil `3d3772b3` de la micro intro, et les cinq du 29 novembre, `cf644359`, `5d1032ab`, `e4edc387`, `5904649e` et `ea7a7d49`, qui ont chacun leur réponse. Le prompt du 29 dit lesquels résoudre après le portage.
- La copie du design system embarquée dans le canvas est à jour depuis le 29 novembre à 09:08 (version `1795943317-9dd4` du canvas) : elle est à `1795520692-e528`, la version courante du design system. Trois fichiers ont été recopiés, `components/bundle.css`, `tokens.css` et `tokens.json`. Hors de la catégorie Articles, deux lignes diffèrent de l'ancienne copie : l'import des polices charge l'italique, et `night` vaut `brand-primary-deep`, ce que `rb-compound.css` posait déjà. Aucun changement voulu sur les autres planches ; leur rendu n'a pas été regardé.
- Primitives du canvas candidates au design system, pas encore reprises : popup, champ, croix, bouton éteint (partie 1 de `rb-compound.css`).

## Empreintes du canvas à la version `1795950588-644c`

Douze premiers caractères du SHA-256 de chaque fichier sous `project/`. Les planches « -360 » ne font qu'importer leur planche à 360 px : elles ne sont pas listées.

Au portage du 1er décembre, à la version `1796148123-4ae8`, seule la ligne `rb-compound.css` a été relevée : elle est à `a349bfce4066`, la feuille du dépôt (99 298 octets) ; les autres lignes sont celles de `1795950588-644c`.

Au portage du 8 décembre, à la version `1796767329-8c53`, trois lignes ont été relevées : `rb-compound.css`, `RbcTop.dc.html` et `RbcInstall.dc.html`, nouvelle. `ArticleC.dc.html`, `ArticlesList.dc.html`, `rb-articles.css`, `RbCompound.dc.html` et `canvas.json` ont aussi changé à cette version ; ils gardent leur ancienne empreinte, faute d'avoir été relus.

Depuis la passation du 29 novembre à 08:56 (version `1795942573-896f`), voici ce qui a changé :

- `ArticlesList.dc.html`, nouveau à la version `1795950588-644c`, et `rb-articles.css`, qui a gagné la marque de la catégorie courante : c'était `19538fb96ba7`.
- `HomeTop.dc.html` et `Home.dc.html`, à la version `1795943926-3dfe` : c'étaient `32ef29997eb7` et `79157c67d935`. Le bandeau « new here? » est entré dans `HomeTop.dc.html` ; `Home.dc.html` ne change que par la hauteur qu'il réserve.
- `ds/robusta/components/bundle.css`, `ds/robusta/tokens.css` et `ds/robusta/tokens.json`, à la version `1795943317-9dd4` : la copie du design system est passée de `1795338491-813f` à `1795520692-e528`. C'étaient `f1e92637bb31`, `10f599f5680c` et `bfc482a32903`.
- `ArticleA.dc.html`, `ArticleB.dc.html`, `ArticleC.dc.html` et `rb-articles.css`, nouveaux à la version `1795943734-c0f0`.
- `canvas.json` : c'était `98a19cdbabd5`. Il a gagné la page « 7 · articles », ses six planches et son titre, la fiche du design system dit sa nouvelle version, et quatre planches de la home ont changé de hauteur ou de place.

`rb-compound.css` n'a pas bougé : l'empreinte écrite dans le prompt du 29 reste vraie.

Entre la passation du 28 novembre à 11:57 (version `1795867022-5419`) et celle du 29, voici ce qui avait changé :

- `rb-compound.css`, aux versions `1795935891-446f`, `1795936213-e1d9` et `1795942573-896f` : c'était `7aeeb1bf102e`. Quatre ajouts, aucune règle existante modifiée : la règle `.sk-lang--en` et son commentaire ; deux lignes de commentaire au-dessus de `.rb-langs` ; le bloc `hello` après `.rb-band`, règles `.rb-hello` et `.rb-hello-hide` ; deux règles pour `.rb-hello` dans `@container rb-sec (max-width: 640px)`. L'empreinte « après » du prompt du 28 ne correspond donc plus au fichier du canvas ; ses deux changements restent exacts.
- `HomeEnd.dc.html`, à la version `1795903839-9a63` : c'était `3f616e55b622`. Changement venu du code, rien à porter.
- `canvas.json` : c'était `eece74aeb80d`. Il a gagné la page de la micro intro, ses six planches et son titre à la version `1795884964-3795`, la planche `HomeLangs.dc.html` à la version `1795935891-446f`, puis les deux planches `IntroBHide` à la version `1795942573-896f`.
- `IntroA.dc.html`, `IntroB.dc.html` et `IntroC.dc.html`, nouvelles à la version `1795884964-3795`. `IntroB.dc.html` a changé deux fois le 29 : le texte de Nicolas à la version `1795936213-e1d9`, puis les classes `.rb-hello` à la version `1795942573-896f`.
- `HomeLangs.dc.html`, nouvelle à la version `1795935891-446f`.
- `IntroBHide.dc.html`, nouvelle à la version `1795942573-896f`.
- `assets/flag-en.svg`, nouveau à la version `1795936213-e1d9`.

`assets/pmf-dirt.webp` n'a pas bougé. `assets/flag-fr.svg` et `assets/heart.svg` sont dans le canvas depuis le 21 novembre et n'ont pas changé.

| Fichier | SHA-256 |
|---|---|
| `ArticleA.dc.html` | `f3eefbb3bf1a` |
| `ArticleB.dc.html` | `a36d662ead17` |
| `ArticleC.dc.html` | `c1feb9d8df99` |
| `ArticlesList.dc.html` | `4f489fa76ddf` |
| `BossB.dc.html` | `79426eae9b1d` |
| `BossC.dc.html` | `c9a0853c420d` |
| `BossD.dc.html` | `e657745761e6` |
| `BossE.dc.html` | `6a5a70b01257` |
| `BossF-fr.dc.html` | `cc525786736a` |
| `BossF.dc.html` | `5a20e72629bc` |
| `Home.dc.html` | `1a301d28a06f` |
| `HomeEnd.dc.html` | `be3e6896b58d` |
| `HomeLangs.dc.html` | `650ba1cae143` |
| `HomeTop.dc.html` | `a6ea13afe781` |
| `HomeWork.dc.html` | `36abb62f4059` |
| `IntroA.dc.html` | `fe8c799707e2` |
| `IntroB.dc.html` | `a025ba3399af` |
| `IntroBHide.dc.html` | `fa58b276a5df` |
| `IntroC.dc.html` | `7f16d78df1c9` |
| `Main.dc.html` | `b58897131f9e` |
| `RbCompound.dc.html` | `78c42e40b36a` |
| `RbDocs.dc.html` | `8e4148c4da47` |
| `RbcEnd.dc.html` | `06951767a864` |
| `RbcPmf.dc.html` | `061e33679a25` |
| `RbcInstall.dc.html` | `2e87cbe64b3e` |
| `RbcTop.dc.html` | `b4cd6f593d86` |
| `Rooftop.dc.html` | `8336cd270f8d` |
| `SiteMap.dc.html` | `69c170a1f068` |
| `Waitlist.dc.html` | `ff60fcfaa5ca` |
| `WaitlistDone.dc.html` | `c4a4822ca66d` |
| `WaitlistField.dc.html` | `bd512101a24c` |
| `rb-articles.css` | `736ad009b31a` |
| `rb-compound.css` | `45ddf02a5ce2` |
| `assets/flag-en.svg` | `366ef4a7e22c` |
| `assets/flag-fr.svg` | `146e7f58d4c0` |
| `assets/heart.svg` | `6e03c1901e08` |
| `assets/pmf-dirt.webp` | `f7906af60ed7` |
| `canvas.json` | `77203fb629f5` |
| `ds/robusta/components/bundle.css` | `2b43ad22a42c` |
| `ds/robusta/tokens.css` | `bc5bd7eedc66` |
| `ds/robusta/tokens.json` | `a7e008d4176d` |
