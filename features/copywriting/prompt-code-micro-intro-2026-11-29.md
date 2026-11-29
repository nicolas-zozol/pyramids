# Bandeau « new here? » sur la home, et drapeau anglais

Version du 29 novembre 2026, écrite sur la version `1795942573-896f` du canvas. Nicolas a retenu la variante B de la micro intro : un bandeau sous l'en-tête de la home (fil `5904649e`).

Relu le 29 novembre à la version `1795950588-644c` du canvas : aucun fichier cité ici n'a changé depuis. Deux nouveautés du canvas ne sont pas dans ce prompt. La home (`project/HomeTop.dc.html`) porte maintenant le bandeau, à l'identique d'`IntroB`. Une page « 7 · articles » est arrivée avec sa feuille `project/rb-articles.css` : elle n'est pas à porter.

Ce prompt s'ajoute à ceux du 23 et du 28 novembre : il ne les remplace pas et ne les contredit pas.

Ne change rien d'autre que ce qui est listé ici.

## Vue d'ensemble

1. Home : un bandeau de deux lignes entre l'en-tête et le hero, qui dit à un premier visiteur ce qu'est le site (A). **À porter maintenant.**
2. Ce bandeau doit disparaître pour un habitué. **La façon de le faire attend une réponse de Nicolas** (B). Ne code pas cette partie avant.
3. Le drapeau anglais de la barre de langues, pour les pages françaises et espagnoles (C). **À porter maintenant.**

## Le problème

Nicolas a montré la home à des développeurs. Retour de l'un d'eux : en arrivant, on voit des noms de projets qu'on ne connaît pas, et il manque une ou deux lignes qui disent ce qu'est le site.

## Où lire le canvas

- Artifact : https://claude.ai/artifact/B6GWGUGNPvLpiCxgKXkSD4 (slug `51b7a916-6b74-4945-bf99-04cab82f2b57`), écrit à la version `1795942573-896f` (29 nov. 2026, 08:56 UTC), relu à la version `1795950588-644c` (11:09 UTC).
- Page « 6 · micro intro » :
  - `project/IntroB.dc.html` : le bandeau à sa place, entre l'en-tête et le hero de la home, et `project/IntroB-360.dc.html` à 360 px. C'est la référence de la partie A.
  - `project/IntroBHide.dc.html` et `project/IntroBHide-360.dc.html` : le même bandeau avec le bouton « hide this ». C'est une proposition de la session de design, pour l'option 1 de la partie B.
  - `IntroA` et `IntroC` sont les variantes écartées : ne les porte pas.
- Page « 2 · home » : `project/HomeTop.dc.html`, la home avec le même bandeau depuis la version `1795943926-3dfe`, et `project/HomeLangs.dc.html`, la barre de langues selon la langue de la page (C).
- Un fichier modifié : `project/rb-compound.css`. Un fichier nouveau : `project/assets/flag-en.svg`.

Les hauteurs des planches sont estimées : la session de design n'a pas regardé leur rendu.

## A. Le bandeau

### A.1 `rb-compound.css`

Empreinte SHA-256 du fichier : `7aeeb1bf102e…` (92 206 octets) après le prompt du 28 novembre, `65e6cbc444c3d505fd9af113a27b227210eccf1c0ac918cf3c7339be111c0aaf` (96 103 octets) maintenant.

Recopie le fichier entier depuis le canvas. Entre les deux versions, aucune règle existante n'est modifiée. Il y a quatre ajouts :

1. Partie 1, bloc `lang` : la règle `.sk-lang--en`, et trois phrases de commentaire (C).
2. Partie 2, commentaire au-dessus de `.rb-langs` : deux lignes sur l'ordre des drapeaux (C).
3. Partie 2, après `.rb-band` : le bloc `hello`, avec les règles `.rb-hello` et `.rb-hello-hide`.
4. Partie 3, à la fin de `@container rb-sec (max-width: 640px)` : deux règles pour `.rb-hello`.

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
- Ni script, ni animation.

### A.3 Ce que tu dois voir

- À 1280 px : une ligne par phrase, sur le papier `paper-2`, et un seul pointillé entre l'en-tête et le bandeau.
- À 360 px : chaque phrase sur trois lignes environ, sans défilement horizontal.

## B. Comment le bandeau disparaît : en attente de Nicolas

### B.1 Ce que Nicolas a demandé (fil `5904649e`)

- Le nombre de visites est stocké dans un cookie. Quand la personne est venue trois fois, le bandeau disparaît.
- L'implémentation est compatible avec le RGPD, sans bandeau de cookies.

### B.2 Pourquoi cette partie attend

À la lecture de la session de design, ces deux demandes ne tiennent pas ensemble. Ce n'est pas un avis de juriste.

- La règle des cookies n'est pas dans le RGPD. Elle est à l'article 82 de la loi Informatique et Libertés, qui transpose l'article 5(3) de la directive ePrivacy. Elle vaut pour toute écriture ou lecture sur l'appareil, que l'information soit ou non une donnée personnelle (CNIL, questions-réponses du 29 avril 2026, question 8). Un compteur sans identifiant y est donc soumis.
- Sans consentement, il reste deux cas : le traceur ne sert qu'à transmettre la communication, ou il est strictement nécessaire à un service que l'utilisateur a expressément demandé. La CNIL lit ces deux cas strictement (même page, question 13).
- Sa liste de traceurs exemptés contient la personnalisation de l'interface, quand elle est « un élément intrinsèque et attendu du service », par exemple le choix de la langue ou de la présentation. L'avis 04/2012 du groupe de l'article 29 dit pourquoi : l'utilisateur a demandé lui-même qu'on retienne quelque chose, par un bouton ou une case. Pour le retenir au-delà de la session, il faut en plus une information visible à côté du bouton.
- Un compteur de visites n'est pas dans cette liste, et le visiteur ne l'a pas demandé. Il lui faudrait donc un consentement, c'est-à-dire l'interface dont Nicolas ne veut pas. La CNIL n'a pas publié de position sur ce cas précis.

Sources :

- CNIL, questions-réponses sur les lignes directrices et la recommandation « cookies et autres traceurs » : https://cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies/FAQ
- CNIL, « Cookies et traceurs : que dit la loi ? » : https://cnil.fr/fr/cookies-traceurs-que-dit-la-loi
- Groupe de l'article 29, avis 04/2012 sur l'exemption de consentement, section 3.6 : https://datenschutz.hessen.de/sites/datenschutz.hessen.de/files/2022-11/wp_194.pdf

Nicolas choisit entre trois voies. Sans réponse de sa part, le bandeau reste affiché à chaque visite (voie 3), et il n'y a rien à coder.

### B.3 Voie 1, proposée : le visiteur masque le bandeau lui-même

Le bandeau porte un bouton « hide this ». Le clic est la demande du visiteur, et la phrase à côté dit ce qui retient son choix : c'est le cas que décrit l'avis 04/2012. Pas d'interface de consentement.

Balisage, dernier enfant du `.rb-wrap` du bandeau (planche `IntroBHide`) :

```html
<form class="rb-hello-hide" method="post" action="[ADRESSE À CHOISIR]">
<button type="submit" aria-describedby="hello-hide-note"><span class="sk-cross" aria-hidden="true"></span>hide this</button>
<span id="hello-hide-note">A cookie remembers your choice.</span>
</form>
```

Dans le canvas, c'est un `div` avec un `button type="button"` : la maquette n'envoie rien.

- Deux slots de plus : `hide this` et `A cookie remembers your choice.`
- Le clic est une requête POST, pas un lien : un navigateur peut précharger un lien, et le bandeau disparaîtrait sans clic.
- En réponse, le serveur pose le cookie et renvoie vers la home de la même langue par un 303. L'adresse de retour est fixée par toi, jamais lue dans la requête.
- Le cookie : `rb_hello=off; Path=/; Max-Age=15552000; Secure; HttpOnly; SameSite=Lax`. Une valeur fixe, aucun identifiant, six mois. La durée est un choix de la session de design : dis-le à Nicolas s'il en veut une autre.
- Tant que ce cookie est là, la home est servie sans le bandeau, dans les trois langues.
- Il ne sert qu'à cela : ne le compte pas, ne le journalise pas, ne le lis dans aucune statistique. Un cookie n'est exempté que si tous ses usages le sont.
- À la simple visite, rien n'est écrit sur l'appareil.
- Page de confidentialité, quand elle existera : une ligne qui dit ce cookie, sa durée, et comment revoir le bandeau. La CNIL recommande de signaler aussi les traceurs exemptés (question 18).

Le site n'a pas de JavaScript, et cela ne change pas. La décision se prend au moment de la requête :

- Le serveur ou le CDN lit le cookie et sert l'une des deux versions prérendues de la home, avec ou sans bandeau.
- Le cache : un visiteur sans le cookie ne reçoit jamais la version sans bandeau, ni l'inverse, et la home reste en cache. La clé de cache dépend de la présence de `rb_hello=off`, pas du reste de l'en-tête `Cookie`.
- Si l'hébergement ne peut rien décider à la requête, arrête-toi et pose la question à Nicolas. N'ajoute pas de script de ton propre chef.

### B.4 Voie 2 : le compteur de visites, tel que Nicolas l'a écrit

À ne porter que si Nicolas le confirme après avoir lu B.2.

- Cookie `rb_visits=N`, mêmes attributs que ci-dessus, N plafonné : le compteur s'arrête dès que le bandeau n'est plus affiché.
- Une visite n'est pas une page vue. Un second cookie `rb_seen=1; Max-Age=1800` dit qu'une visite est en cours : le compteur n'avance que s'il est absent.
- À préciser avec Nicolas : le bandeau s'affiche-t-il encore à la troisième visite ? Par défaut : affiché aux trois premières visites, absent à partir de la quatrième.
- Même mécanique à la requête et même règle de cache que la voie 1. Ici, un cookie est posé dès la première visite.

### B.5 Voie 3 : pas de mémoire

Le bandeau reste affiché à chaque visite. Aucun cookie, rien à coder.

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
- Les règles existantes de `rb-compound.css`, dont `.rb-intro` et la partie 4 du prompt du 28 novembre.
- Le site reste prérendu et sans JavaScript.
- Aucun bandeau ni popup de consentement n'est ajouté.

## Après le portage : les fils

Réponds dans chacun « Porté dans le site : … », comme pour les précédents.

- `3d3772b3-3aae-4cd3-a9d7-bd841b52c18f` (le retour du développeur et les trois variantes) et `e4edc387-fcde-4030-b697-69602925df3a` (le texte du bandeau) : après la partie A, puis résous-les.
- `ea7a7d49-1722-4045-b51a-99d36a68fc94` (le bandeau sur la home) : après la partie A, puis résous-le.
- `5904649e-36f3-4a43-9adc-0947692812a5` (le bandeau et le cookie) : après la partie A, sans le résoudre. Il reste ouvert tant que la partie B n'est pas tranchée et portée.
- `cf644359-b051-41dc-81ee-f4b0253e2a94` (le drapeau anglais) : après la partie C, puis résous-le.
- `5d1032ab-774a-4635-8059-b19500a97b72` (le cœur du pied de page) ne demande rien au site d'après la session de design : `.sk-heart` est dans la feuille de style depuis le 21 novembre. Si le pied de page du site n'affiche pas le cœur, dis-le dans ce fil.

## Rendu attendu

- La liste des fichiers modifiés, et l'empreinte de `rb-compound.css` après la copie.
- La home avec le bandeau, à 360 px et à 1280 px, dans les trois langues. Signale tout débordement au lieu de le corriger en silence.
- La barre de langues d'une page française et d'une page espagnole.
- Pour la partie B : la voie que Nicolas a choisie. Une fois portée : les en-têtes de la réponse au clic (`Set-Cookie`, 303), la home servie avec le bandeau sans le cookie et sans le bandeau avec lui, et ses en-têtes de cache.
- Tout écart entre ce prompt et les fichiers du canvas : le fichier fait foi, signale l'écart.
