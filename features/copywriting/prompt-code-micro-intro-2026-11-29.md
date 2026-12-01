# Bandeau « new here? » sur la home, et drapeau anglais

Deuxième écriture du 29 novembre 2026, sur la version `1795985826-619c` du canvas (20:57 UTC). Elle remplace celle du matin, qui portait le même nom de fichier et laissait la partie B en attente : ne te sers que de celle-ci.

Nicolas a retenu la variante B de la micro intro : un bandeau sous l'en-tête de la home (fil `5904649e`). Le 29 novembre, il a aussi tranché la façon dont ce bandeau disparaît : un compteur de visites, sans rien demander au visiteur (partie B).

Ce prompt s'ajoute à ceux du 23 et du 28 novembre : il ne les remplace pas et ne les contredit pas. Un second prompt du même jour, `prompt-code-articles-2026-11-29.md`, porte les pages d'articles : il vient après celui-ci.

Ne change rien d'autre que ce qui est listé ici.

## Vue d'ensemble

1. Home : un bandeau de deux lignes entre l'en-tête et le hero, qui dit à un premier visiteur ce qu'est le site (A).
2. Ce bandeau n'est plus servi à partir de la quatrième visite. Un cookie compte les visites, et le choix se fait au moment de la requête : pas de JavaScript dans la page, et rien n'est demandé au visiteur (B).
3. Le drapeau anglais de la barre de langues, pour les pages françaises et espagnoles (C).

Les trois parties sont à porter. A et C ne dépendent pas de B : commence par elles.

## Le problème

Nicolas a montré la home à des développeurs. Retour de l'un d'eux : en arrivant, on voit des noms de projets qu'on ne connaît pas, et il manque une ou deux lignes qui disent ce qu'est le site.

## Où lire le canvas

- Artifact : https://claude.ai/artifact/B6GWGUGNPvLpiCxgKXkSD4 (slug `51b7a916-6b74-4945-bf99-04cab82f2b57`), version `1795985826-619c` (29 nov. 2026, 20:57 UTC).
- Page « 6 · micro intro » : `project/IntroB.dc.html`, le bandeau à sa place, entre l'en-tête et le hero de la home, et `project/IntroB-360.dc.html` à 360 px. C'est la référence de la partie A. `IntroA` et `IntroC` sont les variantes écartées : ne les porte pas.
- Page « 2 · home » : `project/HomeTop.dc.html`, la home avec le même bandeau, et `project/HomeLangs.dc.html`, la barre de langues selon la langue de la page (C).
- Un fichier modifié : `project/rb-compound.css`. Un fichier nouveau : `project/assets/flag-en.svg`.
- À ne pas porter avec ce prompt : la page « 7 · articles ». Elle a son propre prompt, `prompt-code-articles-2026-11-29.md`.
- Le bouton « hide this » proposé le matin est écarté. Ses planches `IntroBHide` et ses règles `.rb-hello-hide` ne sont plus dans le canvas.

Les hauteurs des planches sont estimées : la session de design n'a pas regardé leur rendu. La partie B n'a pas de planche : elle ne change pas le dessin, seulement la version de la home qui est servie.

## A. Le bandeau

### A.1 `rb-compound.css`

Empreinte SHA-256 du fichier : `7aeeb1bf102e…` (92 206 octets) après le prompt du 28 novembre, `a349bfce406688bd39a2699a490669b4b7aa4cb87a6e99ef88d90178a76afd87` (99 298 octets) maintenant.

Recopie le fichier entier depuis le canvas. Trois ajouts servent à ce prompt :

1. Partie 1, bloc `lang` : la règle `.sk-lang--en`, et trois phrases de commentaire (C).
2. Partie 2, commentaire au-dessus de `.rb-langs` : deux lignes sur l'ordre des drapeaux (C).
3. Partie 2, après `.rb-band` : le bloc `hello`, avec cinq règles `.rb-hello`.

Le fichier porte aussi ce que décrit le prompt des articles : deux teintes d'étiquette en partie 1, le bloc `articles` en partie 2, et deux règles en partie 3. Tout cela arrive avec la copie et ne sert à rien tant que ce second prompt n'est pas porté.

Une seule règle existante change : `.rb-post`, la carte d'article de la home, gagne `grid-template-rows: auto 1fr auto`. Dans une rangée de cartes de hauteurs différentes, l'étiquette reste en bas de sa carte. Rien d'autre ne bouge.

`.rb-hello` est un nom nouveau. `.rb-intro` existe déjà, pour l'introduction de la section Masala Parser : ce n'est pas le même.

### A.2 Le balisage

Sur la home seulement, dans ses trois langues, entre `</header>` et `<main>` :

```html
<aside class="rb-band rb-hello" aria-label="About this site">
<div class="rb-wrap">
<p><span class="sk-tag">new here?</span>Robusta Build is a french company working in developer tools and ecommerce.</p>
<p><b>RB Compound</b> and <b>Rooftop</b> are AI tools. <b>Masala Parser</b> is an open sourced parser generator.</p>
</div>
</aside>
```

- `.rb-band` donne le papier plus sombre et les pointillés. `.rb-hello` retire le pointillé du haut, que l'en-tête dessine déjà, et règle les deux lignes.
- Quatre textes sont des slots : l'étiquette `new here?`, les deux phrases, et l'`aria-label`.
- L'anglais est celui de Nicolas : recopie-le tel quel, avec « french », « open sourced » et « parser generator ». La session de design les lui a signalés dans le fil `e4edc387` : ne les corrige pas.
- Le français et l'espagnol sont à écrire de ton côté. Le français est environ 20 % plus long : les phrases passent à la ligne, rien d'autre à prévoir.
- Le bandeau ne contient ni bouton ni lien. Ni script, ni animation.

### A.3 Ce que tu dois voir

- À 1280 px : une ligne par phrase, sur le papier `paper-2`, et un seul pointillé entre l'en-tête et le bandeau.
- À 360 px : chaque phrase sur trois lignes environ, sans défilement horizontal.

## B. Le bandeau disparaît à la quatrième visite

Pour le visiteur, il n'y a rien à voir et rien à cliquer : aux trois premières visites la home a le bandeau, ensuite elle ne l'a plus.

### B.1 Ce qui est décidé

- La demande de Nicolas (fil `5904649e`) : le nombre de visites est stocké dans un cookie, et le bandeau disparaît quand la personne est venue trois fois.
- Sa décision du 29 novembre, en session de design : on ne demande rien au visiteur, et on ne lui dit rien sur la home. Pas de bandeau de cookies, pas de bouton, pas de phrase d'information.
- À savoir, sans t'y arrêter : la session de design lui a donné sa lecture, qui n'est pas un avis de juriste. La règle des cookies (article 82 de la loi Informatique et Libertés) vaut même sans donnée personnelle, et un compteur de visites n'est pas dans la liste des traceurs que la CNIL dispense de consentement ; la CNIL n'a pas publié de position sur ce cas précis (https://cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies/FAQ, questions 8 et 13). Nicolas connaît cette lecture et a décidé, comme éditeur du site. N'ajoute aucune interface de consentement.
- S'il te dit qu'il ne veut finalement aucun cookie : ne porte pas la partie B. Le bandeau reste alors affiché à chaque visite, et il n'y a rien à coder.

### B.2 La règle

- Le bandeau est servi aux trois premières visites de la home. À partir de la quatrième, la home est servie sans lui. `3` est une constante, écrite à un seul endroit.
- Une visite n'est pas une page vue : au plus une visite est comptée par demi-heure. Recharger la page ou revenir à la home dans la demi-heure ne compte pas.
- Seules les requêtes `GET` de la home comptent, dans ses trois langues, avec un seul compteur pour les trois. Aucune autre page ne lit ni n'écrit ces cookies.
- Deux cookies, posés par la réponse HTTP :

```
Set-Cookie: rb_visits=N; Path=/; Max-Age=15552000; Secure; HttpOnly; SameSite=Lax
Set-Cookie: rb_seen=1; Path=/; Max-Age=1800; Secure; HttpOnly; SameSite=Lax
```

- `rb_visits` : le nombre de visites comptées, de 1 à 4. La valeur 4 veut dire « bandeau éteint » : le compteur ne va pas plus loin. Il dure six mois.
- `rb_seen` : une visite est en cours. Il dure une demi-heure.
- Ni identifiant, ni date, ni heure dans ces cookies.
- Ce que fait chaque requête de la home :

| `rb_visits` reçu | `rb_seen` reçu | Version servie | `Set-Cookie` |
|---|---|---|---|
| absent ou illisible | peu importe | avec bandeau | `rb_visits=1` et `rb_seen=1` |
| 1 ou 2 | absent | avec bandeau | `rb_visits` augmenté de 1, et `rb_seen=1` |
| 1, 2 ou 3 | présent | avec bandeau | aucun |
| 3 | absent | sans bandeau | `rb_visits=4` |
| 4 | peu importe | sans bandeau | aucun |

- `rb_visits` est donc écrit quatre fois au plus. Après la quatrième visite, le site n'écrit plus rien.
- Six mois après sa dernière écriture, `rb_visits` expire : le visiteur redevient un nouveau, et le bandeau revient pour trois visites. Les six mois et la demi-heure sont des choix de la session de design : une constante chacun.

### B.3 Où cela se décide

- Le site reste prérendu, et ses pages restent sans JavaScript. À la construction, la home est prérendue en deux versions par langue, avec et sans le bandeau. Rien d'autre ne diffère entre les deux.
- Ce qui sert la home (serveur, proxy ou fonction du CDN) lit les deux cookies et choisit la version. « Sans JavaScript » vaut pour ce que reçoit le navigateur : du code côté serveur ou côté CDN est permis.
- Si rien ne peut décider au moment de la requête (hébergement purement statique), ou si ce code vit dans un autre dépôt que celui du site, arrête-toi et dis à Nicolas ce que tu as trouvé. N'ajoute pas de script dans la page de ton propre chef : A et C se livrent sans B.

Les pièges connus de ce montage :

1. Cache partagé : sa clé dépend de la version servie, avec ou sans bandeau. Ne le fais pas varier sur l'en-tête `Cookie` entier : chaque combinaison de cookies aurait sa propre entrée.
2. `Set-Cookie` n'entre jamais dans un cache partagé : il est ajouté à la réponse après le cache, requête par requête. Sinon tous les visiteurs reçoivent le compteur du premier servi.
3. Le navigateur redemande la home au serveur à chaque visite (`Cache-Control: no-cache` sur le document, ou l'équivalent). S'il réaffiche sa copie, la visite n'est pas comptée et le bandeau reste.
4. `SameSite=Lax`, pas `Strict`. Avec `Strict`, le navigateur n'envoie pas les cookies quand le visiteur arrive par un lien d'un autre site : il serait pris pour un nouveau, et son compteur repartirait à 1.
5. Pas d'attribut `Domain` : les cookies restent sur l'hôte qui sert la home.
6. `rb_visits` n'est lu que s'il vaut exactement `1`, `2`, `3` ou `4` ; toute autre valeur vaut absence. N'écris jamais dans la réponse une valeur reçue dans la requête.
7. Les deux versions de la home ont la même adresse canonique. L'adresse interne de la version sans bandeau n'est liée nulle part et n'est pas dans le sitemap.
8. Un robot, ou un navigateur qui refuse les cookies, reçoit toujours la version avec bandeau : c'est la première ligne du tableau, rien à ajouter.
9. Ces cookies ne servent qu'à choisir la version de la home : ne les écris dans aucun journal, ne les compte dans aucune statistique.

Page de confidentialité, quand elle existera : une ligne sur ces deux cookies et leur durée. Rien sur la home.

### B.4 Ce que tu dois voir

Avec `curl`, sur la home de chaque langue :

| Requête | Version servie | `Set-Cookie` |
|---|---|---|
| sans cookie | avec bandeau | `rb_visits=1` et `rb_seen=1` |
| `Cookie: rb_visits=1` | avec bandeau | `rb_visits=2` et `rb_seen=1` |
| `Cookie: rb_visits=2` | avec bandeau | `rb_visits=3` et `rb_seen=1` |
| `Cookie: rb_visits=3; rb_seen=1` | avec bandeau | aucun |
| `Cookie: rb_visits=3` | sans bandeau | `rb_visits=4`, sans `rb_seen` |
| `Cookie: rb_visits=4` | sans bandeau | aucun |
| `Cookie: rb_visits=abc` | avec bandeau | `rb_visits=1` et `rb_seen=1` |

- La deuxième et la troisième ligne, envoyées l'une après l'autre, disent aussi si le cache est sain : si la troisième renvoie `rb_visits=2`, un `Set-Cookie` est resté en cache.
- Une requête conditionnelle, avec l'`If-None-Match` de la version avec bandeau et `Cookie: rb_visits=3`, reçoit un 200 et la version sans bandeau, pas un 304.
- Une autre page que la home ne renvoie aucun `Set-Cookie`.

## C. Le drapeau anglais

- `.sk-lang--en` arrive avec la feuille de style : l'Union Jack, dans la main des deux autres drapeaux.
- Une page montre les deux langues dans lesquelles elle n'est pas écrite, dans l'ordre en, fr, es : fr et es sur une page anglaise (inchangé), en et es sur une page française, en et fr sur une page espagnole. Référence : `project/HomeLangs.dc.html`.
- Le lien anglais s'écrit comme les deux autres :

```html
<a class="rb-lang" href="[PAGE ANGLAISE]" lang="en" title="English"><span class="sk-lang sk-lang--en" aria-hidden="true"></span><span class="rb-sr">English</span></a>
```

- Le site avait dessiné son propre Union Jack le 21 novembre (fil `328e5b71`). Remplace-le par cette classe, et retire la règle ou le fichier que tu avais ajouté.
- `project/assets/flag-en.svg` : le même dessin en fichier, comme `flag-fr.svg`. 21 × 14, 807 octets, SHA-256 `366ef4a7e22cf040f9fe809795fda11e964884631df3f0443c003da62e4cfabf`. La barre de langues ne s'en sert pas : ne le copie que si le site utilise un drapeau en fichier quelque part.

## Ce qui ne change pas

- L'en-tête, le hero et le reste de la home. Les autres pages n'ont pas de bandeau.
- Les règles existantes de `rb-compound.css`, à part `.rb-post` (A.1) : `.rb-intro` et la partie 4 du prompt du 28 novembre restent telles quelles.
- Le site reste prérendu, et ses pages sans JavaScript.
- Aucun bandeau de cookies, aucun bouton et aucune mention ne sont ajoutés à la home.

## Après le portage : les fils

Réponds dans chacun « Porté dans le site : … », comme pour les précédents.

- `3d3772b3-3aae-4cd3-a9d7-bd841b52c18f` (le retour du développeur et les trois variantes) et `e4edc387-fcde-4030-b697-69602925df3a` (le texte du bandeau) : après la partie A, puis résous-les.
- `ea7a7d49-1722-4045-b51a-99d36a68fc94` (le bandeau sur la home) : après la partie A, puis résous-le.
- `cf644359-b051-41dc-81ee-f4b0253e2a94` (le drapeau anglais) : après la partie C, puis résous-le.
- `5904649e-36f3-4a43-9adc-0947692812a5` (le bandeau et le cookie) : après la partie B, puis résous-le. Si la partie B est bloquée, réponds-y après la partie A, sans le résoudre.
- `5d1032ab-774a-4635-8059-b19500a97b72` (le cœur du pied de page) ne demande rien au site d'après la session de design : `.sk-heart` est dans la feuille de style depuis le 21 novembre. Si le pied de page du site n'affiche pas le cœur, dis-le dans ce fil.

## Rendu attendu

- La liste des fichiers modifiés, et l'empreinte de `rb-compound.css` après la copie.
- La home avec le bandeau, à 360 px et à 1280 px, dans les trois langues. Signale tout débordement au lieu de le corriger en silence.
- La barre de langues d'une page française et d'une page espagnole.
- Pour la partie B : ce qui décide au moment de la requête, et où est ce code ; le résultat des requêtes de B.4, avec les en-têtes `Set-Cookie` et les en-têtes de cache de la home ; ou bien ce qui t'a arrêté.
- Tout écart entre ce prompt et les fichiers du canvas : le fichier fait foi, signale l'écart.
