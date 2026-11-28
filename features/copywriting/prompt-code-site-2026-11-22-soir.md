# Mise à jour du site : ce qui a changé dans le canvas depuis le prompt du 22 novembre

Version du 22 novembre 2026 au soir. **Ce prompt complète celui du 22 novembre au matin** (`prompt-code-site-2026-11-22.md`, écrit à la version `1795337909-26b0` du canvas, 08:58 UTC). Il ne le remplace pas.

- Si tu n'as pas encore appliqué le prompt du matin : applique-le, puis celui-ci.
- Si tu l'as appliqué : applique seulement celui-ci.
- Là où les deux se contredisent, celui-ci gagne. Chaque point dit quel point du matin il corrige.

Ne change rien d'autre que ce qui est listé ici.

## Vue d'ensemble

1. Home, hero : le texte du testimonial change, et ses deux petites bulles disparaissent (A.1).
2. Home, immeuble : les phrases des deux étages changent (A.2).
3. Home, carte RB Compound : nouvelle phrase, et un mini-schéma remplace les six pastilles (A.3).
4. Home, carte Rooftop : nouvelle phrase, note en italique (A.4).
5. Home, carte RB Compound : la ligne de prix est en attente d'une décision de Nicolas (A.5).
6. Page RB Compound, hero : le paragraphe d'introduction est remplacé par deux paragraphes (B).
7. Nouveau, à porter seulement si Nicolas le confirme : la popup de liste d'attente de Rooftop (C).
8. Design system : une catégorie « Articles » est arrivée, hors périmètre de ce prompt (D).

## Où lire le canvas

- Artifact : https://claude.ai/artifact/B6GWGUGNPvLpiCxgKXkSD4 (slug `51b7a916-6b74-4945-bf99-04cab82f2b57`), version `1795348934-0f76` au moment d'écrire. Elle date du 22 nov. à 12:02 UTC et rien n'a bougé depuis.
- Fichiers dont le contenu a changé depuis le matin :
  - `project/HomeTop.dc.html` (section A) ;
  - `project/RbcTop.dc.html` (section B) ;
  - `project/rb-compound.css` (points A.3 et C.4) ;
  - `project/ds/robusta/components/bundle.css`, la copie du design system (point A.1) ;
  - cinq planches nouvelles, sur une page « 5 · waiting list » : `Waitlist`, `WaitlistDone`, `WaitlistField`, `Waitlist-360`, `WaitlistDone-360` (section C).
- `Home`, `HomeTop-360`, `RbcTop-360`, `RbCompound` et `canvas.json` n'ont changé que par des hauteurs de cadres : rien à porter.
- Toutes les autres planches ont la même empreinte que le matin : `HomeWork`, `HomeEnd`, `RbcEnd`, `RbcPmf`, `BossD`, `RbDocs`, `Rooftop`, `SiteMap` et les variantes boss.

En cas d'écart entre ce prompt et un fichier du canvas, le fichier fait foi, casse comprise. Deux exceptions, signalées plus bas : la ligne de prix (A.5) et les traces de l'éditeur (A.6).

## A. Home, haut de page (`HomeTop`)

### A.1 Testimonial du hero : corrige le point A.2 du matin

- Texte : `Compared to Claude Code alone: 2x more code commits per day`
  - C'était : `Compared to Claude Code alone: 2.5x more code per day on my projects (Git history)`.
  - Nicolas l'a retapé dans le canvas (enregistrement de 09:09 UTC), sans fil de commentaire.
- Les deux petites bulles au-dessus de Niktux disparaissent. Dans `components/bundle.css` du design system, la règle `.sk-testimonial-quote::after` est supprimée, et le commentaire du bloc ne parle plus de « two thought bubbles ». C'est la seule différence du composant entre la version citée le matin (`1795337449-d1f6`) et la version `1795338491-813f`. Le balisage ne change pas.
- Le reste du hero ne change pas : H1, ligne mono, trois paragraphes, image, espacements.

Fil `eda392a9-b491-414e-be1f-5775b9344cb3`, second message, 22 nov. 11:21 UTC.

- Nicolas : « J'ai updaté le pingouin dans le design system, il n'y a plus les deux petites bulles maintenant. Mais à jour. »
- Canvas : la copie du design system est à la version `1795338491-813f`.

### A.2 Immeuble : corrige le point A.3 du matin

Seules les phrases des deux étages changent. Nicolas les a retapées dans le canvas (enregistrements de 09:20 et 09:21 UTC), sans fil de commentaire.

- Étage Rooftop : `Step out of the terminal. See the whole construction, and decide its architecture.`
  - C'était : `See what your agents have built, what comes next, and the questions that wait for you.`
- Étage RB Compound : `Six agents write the code and the documents. Manage them closely, or hand the run to <b>boss</b>.`
  - C'était : `Six agents write each feature and its documents. The next feature starts from them.`

Noms, étiquettes, genres, liens et rez-de-chaussée ne changent pas.

### A.3 Carte RB Compound : corrige le point A.4 du matin

De haut en bas, maintenant :

1. `a suite of six agents for Claude Code` (inchangé)
2. `RB Compound`, suivi de l'étiquette `try for free` (inchangé)
3. `Use the standard enterprise &amp; startup workflow for building premium softwares, leave the heaviness to the agents.`
   - Texte de Nicolas (enregistrements de la page entre 10:26 et 11:23 UTC), à recopier tel quel.
   - Il remplace `Each agent does one job, from the epic to the docs, …`.
4. **Un mini-schéma remplace les six pastilles** (`rb-minis`). Détail ci-dessous.
5. La ligne de prix : voir A.5, n'y touche pas avant.
6. bouton primaire `meet the six agents` (inchangé)

Le mini-schéma est le schéma « Six agents, from the epic to the docs. » de la page RB Compound, en petit et sans designman :

- 1 epicman, `writes the epic`
- 2 storyman, `writes the story`. Sous lui, 3 bsman, `challenges it`. Entre les deux : la paire de flèches debout et l'étiquette jaune `open questions` avec sa feuille, comme sur la page.
- tddman, `tests, then code` : Niktux à la place du disque. Même image et même classe `rb-flow-mascot` que sur la page RB Compound. Texte alt : `4 · Niktux at his laptop, headphones on, writing the code`.
- 5 docman, `updates the docs`

Sous 1024 px de largeur de section, il passe en échelle, comme le grand schéma.

Balisage, tel qu'il est dans le canvas (`src` : la même image que le schéma de /rb-compound) :

```html
<div class="sk-flow rb-flow rb-flow--mini rb-flow--mascot rb-flow--forks">
<div class="sk-flow-item"><span class="sk-step sk-step--primary">1</span><span class="rb-flow-text"><strong class="rb-agent">epicman</strong><span class="rb-note">writes the epic</span></span></div>
<span class="sk-flow-arrow" aria-hidden="true"></span>
<div class="sk-flow-item rb-flow-forked"><span class="sk-step sk-step--secondary">2</span><span class="rb-flow-text"><strong class="rb-agent">storyman</strong><span class="rb-note">writes the story</span></span><span class="rb-fork-link"><span class="rb-fork-pair" aria-hidden="true"><span class="sk-varrow"></span><span class="sk-varrow sk-varrow--up"></span></span><span class="sk-callout sk-callout--yellow sk-callout--label"><span class="sk-file" aria-hidden="true"></span><span class="rb-sr">back and forth with bsman: </span>open questions</span></span><span class="rb-fork-step"><span class="sk-step sk-step--accent">3</span><span class="rb-flow-text"><strong class="rb-agent">bsman</strong><span class="rb-note">challenges it</span></span></span></div>
<span class="sk-flow-arrow" aria-hidden="true"></span>
<div class="sk-flow-item"><img class="rb-flow-mascot" src="…" width="720" height="720" alt="4 · Niktux at his laptop, headphones on, writing the code"><span class="rb-flow-text"><strong class="rb-agent">tddman</strong><span class="rb-note">tests, then code</span></span></div>
<span class="sk-flow-arrow" aria-hidden="true"></span>
<div class="sk-flow-item"><span class="sk-step sk-step--secondary">5</span><span class="rb-flow-text"><strong class="rb-agent">docman</strong><span class="rb-note">updates the docs</span></span></div>
</div>
```

Styles :

- Le mini-schéma reprend tel quel le vocabulaire du grand : `sk-flow`, `rb-flow`, `rb-flow--forks`, `rb-flow--mascot`, `rb-flow-forked`, `rb-fork-link`, `rb-fork-pair`, `rb-fork-step`, `sk-varrow`, `sk-callout--label`, `sk-file`, `rb-flow-mascot`, `rb-flow-text`, `rb-agent`, `rb-note`. Si ces règles ne sont chargées que sur /rb-compound, il les faut aussi sur la home.
- À ajouter, depuis `rb-compound.css` :
  - le bloc « mini: the flow told small, inside a card » : son commentaire et ses huit règles `.rb-flow--mini…` ;
  - `.rb-door .rb-note { color: var(--ink); }` et `.rb-door > .rb-flow--mascot { z-index: auto; }`, avec leurs commentaires ;
  - dans le bloc `@container rb-sec (max-width: 1023px)` : le commentaire « a mini flow keeps small steps in the ladder… » et ses quatre règles.
- À retirer : `.rb-minis`, `.rb-minis > .sk-step`, `.rb-minis--named`, `.rb-mini`, `.rb-mini > .sk-step`, `.rb-mini-name`. Plus rien ne les utilise.

Fil `61e8b5d3-638e-4151-9f0a-a7f1e8f026ea`, 22 nov. 09:27 puis 09:59 UTC.

- Nicolas : « C'est pas joli. Essaye de faire un schema un peu condensé de la page de RB-compound : " Six agents, from the epic to the docs." En fait on n'est pas obligé d'avoir exactement 6 agents. On peut zapper epicman et designman pour prendre moins de place », puis : « En fait, on a un peu plus de place. Donc, on va mettre Epicman à gauche, Storyman, en dessous de Storyman, BSman, qui échange le document. Et après, on va aller vers TDDman. Et pour TDDman, on utilise le pingouin de la même façon que sur la page de vente de RB Compound. »
- Canvas : le mini-schéma ci-dessus.

Trois points sont ouverts côté design. Ne les corrige pas de ton côté :

- la carte dit « six agents » et le schéma en montre cinq, numérotés de 1 à 5, le pingouin à la place du 4 ;
- le blanc du pingouin prend la teinte de la carte (`mix-blend-mode: multiply` sur un fond teinté) ;
- la carte Rooftop garde la hauteur de sa voisine : à 1280 px, un vide reste entre sa note et ses boutons.

### A.4 Carte Rooftop : corrige le point A.4 du matin

- Phrase (point 3 du matin) : `Your agents write faster than you can read. <br>Rooftop <b>reads the Compound documents</b> and lays it out as one plan: what's the next <b>milestone</b>, what is done, what comes next, and the questions that wait for you.`
  - Le saut de ligne après la première phrase et les deux gras sont de Nicolas (enregistrements de la page entre 10:26 et 11:23 UTC).
  - Elle remplace `Your agents write faster than you can read. Rooftop reads their Markdown and lays it out as one plan: …`.
- Note sous la capture (point 5 du matin) : même texte, maintenant en italique.
  - Dans le canvas, c'est un style en ligne posé avec l'éditeur (`style="font-style: italic"`). Sur le site, fais-en une classe.
  - Le canvas ne charge pas de face italique d'IBM Plex Sans : l'italique y est synthétisé par le navigateur. Si le site n'en charge pas non plus, demande à Nicolas avant d'ajouter une face.
- Le reste ne change pas : capture, bouton `join the waiting list`, lien `robusta.build/rooftop →`.

### A.5 Ligne de prix de la carte RB Compound : en attente

- Le matin (A.4, point 5) : `<strong>€20, once</strong> per developer, after 30 days to try it at work. Free for noncommercial use.`
- Fil `f1c48359-3237-406d-a26b-57b6b0b79ba7`, 22 nov. 10:24 UTC. Nicolas : « Donc supprime ce texte qui donne le prix parce que ça prend de la place. On essaye de condenser là. »
- Elle a été retirée du canvas à 10:25, puis un enregistrement de la page l'a remise à 10:26. Le fichier la montre donc encore, alors que la dernière demande de Nicolas est de la supprimer. Il n'a pas tranché depuis.
- **Ne te fie pas au fichier pour cette ligne : demande à Nicolas.** S'il confirme la suppression, la carte n'a plus de `rb-door-note`. La home ne dit alors plus ni le prix ni la licence : ils restent sur /rb-compound, et l'étiquette `try for free` reste à côté du nom.

### A.6 Traces de l'éditeur : ne les reprends pas

Le canvas enregistre ce que l'éditeur de texte laisse derrière lui. Dans `HomeTop.dc.html` :

- un `&nbsp;` à la fin du texte du testimonial ;
- un `&nbsp;` au début de la phrase de l'étage Rooftop ;
- un `<br>` à la fin de la phrase de la carte RB Compound.

## B. Page RB Compound, hero (`RbcTop`)

Le paragraphe d'introduction change. Le 21 novembre, ce paragraphe venait du code. Ce n'est plus le cas : Nicolas l'a remplacé dans le canvas.

- Avant : `<p class="rb-hero-lede">Six agents for Claude Code that write before they code: … Every step leaves a Markdown file in your repository.</p>`
- Maintenant, les deux premiers paragraphes de la home, dans le même bloc :

  ```html
  <div class="rb-hero-body">
  <p>RB Compound is an <b>Claude code agents suite</b> that writes documents, code and decisions in your repository, at the right place.</p>
  <p><b>The longer you build</b>, the better your agents get.</p>
  </div>
  ```

- Pas de troisième paragraphe : « That is compound interest. » reste sur la home.
- `rb-hero-body` est le bloc du hero de la home : 24 px entre les paragraphes, 64 px avant les boutons. Avec l'ancien paragraphe, il y avait 32 px avant les boutons.
- Le reste du hero ne change pas : la ligne `RB Compound · agents for Claude Code`, le H1 `RB Compound: Enterprise grade agents suite`, les boutons `read the docs` et `see the code on GitHub`, la note de licence.

Fil `4b2c4fda-9a1a-434b-b27c-d2f66cad9c67`, 22 nov. 09:15 UTC.

- Nicolas : « remplace le texte par : [les deux paragraphes ci-dessus] c'est à dire ce qu'on a dans la Home, mais sans le compound interest »
- Canvas : le bloc ci-dessus.

## C. Popup de liste d'attente de Rooftop (nouveau)

**Statut : proposition dessinée le 22 novembre, que Nicolas n'a pas encore relue.** Le fil `4e2f1afc-679f-446a-b491-7a62ef4824e5` est ouvert et il n'y a pas répondu. Ne porte cette section que s'il te le confirme. Elle a aussi besoin de quatre éléments qui n'existent pas encore (C.5).

### C.1 Ce que c'est

Sur la home, le bouton `join the waiting list` de la carte Rooftop pointe vers `#rooftop-waiting-list`. Il ouvre une popup à deux écrans :

- écran 1, planche `Waitlist` : la demande d'e-mail, avec les bénéfices et une note jaune qui répond aux objections ;
- écran 2, planche `WaitlistDone` : le merci.

`WaitlistField` montre le champ dans ses trois états : vide, adresse fausse, adresse juste. `Waitlist-360` et `WaitlistDone-360` montrent les deux écrans à 360 px : le champ y passe juste sous le titre, avant la note et les bénéfices.

### C.2 Mécanisme, sans script

- Chaque écran est un `div.sk-popup` qui porte un `id`. Il est fermé par défaut et s'ouvre quand son id est la cible de l'URL (`:target`) : un lien `href="#rooftop-waiting-list"` l'ouvre, un lien vers un autre id le ferme.
- Les deux sorties, le voile `sk-popup-veil` et la croix `sk-popup-close`, pointent vers l'id de l'endroit d'où vient le lecteur : `#rooftop` dans le canvas. Pose cet id sur la carte Rooftop de la home.
- Place les `div.sk-popup` à côté de la racine de la page, pas dans `.rb-sec` : sur les navigateurs qui appliquent encore l'ancienne règle (elle a changé en 2024), un conteneur de requêtes retient `position: fixed` dans sa boîte.
- Validation : le navigateur valide l'adresse (`type="email"`, `required`). La ligne d'erreur s'affiche en CSS avec `:user-invalid`, la coche avec `:user-valid`.
- Si le serveur refuse l'adresse, il renvoie la page avec `is-invalid` sur le `.sk-field`, `aria-invalid="true"` sur l'input, et l'id de la ligne d'erreur ajouté à `aria-describedby`.
- Après l'envoi : redirection vers `#rooftop-waiting-list-done`.
- Deux limites de `:target`, connues : le bouton Retour rouvre la popup, et le clavier n'est pas retenu dans la carte.

### C.3 Ce qui est propre à la maquette : ne le porte pas

- la classe `is-open` et le style en ligne `position: relative; min-height: 860px` sur `.sk-popup` ;
- le bloc `aria-hidden` qui importe `HomeTop` derrière le voile ;
- le bloc du champ, qui est un `<div>`, et son bouton, qui est un `type="button"`. Sur le site : `<form method="post" action="…">`, `<button type="submit">`, et `autocomplete="email"` sur l'input ;
- dans `WaitlistField`, les `value` et `readonly` des deux états montrés.

### C.4 Styles à reprendre de `rb-compound.css`

- En-tête du fichier : « no script, no media query » devient « no script, and no media query for the layouts … the one media query asks before anything moves (prefers-reduced-motion), for the popup ».
- Partie 1, trois blocs nouveaux, avec leurs commentaires :
  - « cross » : `.sk-cross` ;
  - « popup » : `.sk-popup`, `.sk-popup-veil`, `.sk-popup-card` et ses variantes `--small` et `--wide`, `.sk-popup-close`, `.sk-popup-title`, le bloc `@media (prefers-reduced-motion: no-preference)` et les trois `@keyframes sk-popup-*` ;
  - « field » : `.sk-field`, `.sk-field-row`, `.sk-field-ok`, `.sk-field-error`, `.sk-field-note`, et les états `.is-invalid`, `.is-valid`, `:user-invalid`, `:user-valid` ;
  - puis le bloc `@container sk-popup (max-width: 719px)` qui les suit.
- Partie 2 : le bloc « waiting list » (`.rb-waitlist*`, `.rb-done*`) et son `@container sk-popup (max-width: 719px)`.
- Ces primitives sont candidates au design system. Elles n'y sont pas encore.

### C.5 Quatre éléments manquent : ne les invente pas

1. L'adresse d'envoi du formulaire (service de liste ou point d'entrée), et ce qu'elle renvoie quand l'adresse est refusée.
2. La page de confidentialité : le lien `[PRIVACY NOTICE]` est un emplacement vide.
3. La double confirmation de l'adresse : la ligne entre crochets de l'écran 2 n'existe que si Nicolas la veut.
4. Les trois promesses de la note jaune engagent Nicolas : il doit les confirmer.

Tant qu'ils manquent, ne mets pas la popup en ligne : pas de formulaire sans destination, pas de texte entre crochets.

### C.6 Textes, tels qu'ils sont dans le canvas

Écran 1 :

- `// Rooftop · waiting list`
- titre : `Know the day Rooftop opens.`
- `Rooftop is not out yet. Leave your email and you get one message, the day it is ready to install.`
- label `Your email`, placeholder `name@example.com`, bouton `join the waiting list`
- ligne d'erreur : `This does not look like an email address. Example: name@example.com.`
- sous le champ : `Robusta Build uses this address for that one message.` suivi du lien `[PRIVACY NOTICE]`
- note jaune : `What happens to your email`, puis `one message, no newsletter` / `never sold, never shared` / `one click to leave the list`
- bénéfices : `Three things you only see from above:`, puis `the whole plan, on one mat` / `where each story stands` / `the questions that wait for you`
- texte de la croix, pour les lecteurs d'écran : `close`

Écran 2 :

- titre : `You are on the list.`
- `Thank you. You get one message, the day Rooftop opens.`
- `[IF YOU CONFIRM ADDRESSES: one more step, check your inbox and click the link.]`
- bouton `close`, puis le lien `while you wait: RB Compound →`

L'écran 2 ne répète pas l'adresse saisie : une page prérendue sans script ne le peut pas.

Fil `4e2f1afc-679f-446a-b491-7a62ef4824e5`, 22 nov. 11:24 UTC.

- Nicolas : « […] fait une pop-up qui permet d'avoir le flow pour joindre la waiting list. […] La personne rentre son email, on valide l'email ou pas. On montre les bénéfices […] Et quand c'est OK, on met un remerciement et on fait une validation et après la personne peut fermer. Donc il y a 2 écrans et dans le premier écran, on a un encart pour lever les objections. […] L'idée c'est quand même de faire ici et après on l'ajoutera au design system si on est satisfait. »
- Canvas : la page « 5 · waiting list ».

## D. Design system

Artifact `ba6c99aa-148b-4969-b3fa-df3634019de3`, version `1795382820-08ec` au moment d'écrire (22 nov. 21:27 UTC). Depuis la version citée le matin pour `components/bundle.css` (`1795337449-d1f6`), deux changements :

1. Le testimonial n'a plus ses deux bulles : c'est le point A.1.
2. Une catégorie « Articles » est arrivée, pour les figures des articles de blog :
   - des tokens `chart-*` dans `tokens.css` et `tokens.json` ;
   - une section « ARTICLES » à la fin de `components/bundle.css` (classes `.sk-figure*`) ;
   - `articles/README.md`, les cartes `ArticleFigure` et `ArticleFailureFlow`, et `components/bundle.js`.

Ces ajouts sont isolés : dans `tokens.css` et `components/bundle.css`, aucune ligne existante n'est retirée ni modifiée. **Rien à porter pour les pages du site.** Si le dépôt garde une copie du design system, tu peux la rafraîchir à la version courante sans effet sur les pages.

La copie du design system embarquée dans le canvas (`project/ds/robusta/`) est à la version `1795338491-813f` : elle n'a pas la catégorie Articles.

## E. Après le portage : les fils

Quatre fils nouveaux, et un fil du matin qui a continué. Tous sont ouverts. Après le portage, réponds dans chacun « Porté dans le site : … », puis résous-le, comme pour ceux du matin.

- `eda392a9-b491-414e-be1f-5775b9344cb3` (testimonial, A.1), déjà dans la liste du matin
- `61e8b5d3-638e-4151-9f0a-a7f1e8f026ea` (mini-schéma, A.3)
- `4b2c4fda-9a1a-434b-b27c-d2f66cad9c67` (hero de la page RB Compound, B)
- `f1c48359-3237-406d-a26b-57b6b0b79ba7` (ligne de prix, A.5) : seulement après la décision de Nicolas
- `4e2f1afc-679f-446a-b491-7a62ef4824e5` (popup, C) : seulement si elle est portée

Les changements des points A.2 et A.4, et le texte du point A.1, n'ont pas de fil : Nicolas les a saisis dans le canvas.

## Rendu attendu

- La liste des fichiers modifiés, section par section.
- Tout ce qui déborde à 360 px ou laisse une ligne orpheline : signale-le au lieu de le corriger en silence.
- Pour chaque point en attente (A.5, la face italique du point A.4, la section C et ses quatre éléments) : ce que Nicolas a répondu et ce que tu as fait.
- Les textes de Nicolas sont recopiés tels quels, anglais compris (« an Claude code », « premium softwares ») : ne les corrige pas, signale-les-lui.

## Annexe : lignes de l'annexe du matin qui sont périmées

Dans l'annexe du prompt du matin, ces lignes ne décrivent plus le canvas.

Home, haut de page (`HomeTop`) :

- `See what your agents have built, what comes next, and the questions that wait for you.` : remplacée, A.2
- `Six agents write each feature and its documents. The next feature starts from them.` : remplacée, A.2
- `Each agent does one job, from the epic to the docs, …` : remplacée, A.3
- `**€20, once** per developer, after 30 days to try it at work. Free for noncommercial use.` : en attente, A.5
- `Your agents write faster than you can read. Rooftop reads their Markdown and lays it out as one plan: …` : remplacée, A.4

RB Compound, haut de page (`RbcTop`) :

- `Six agents for Claude Code that write before they code: …` : remplacée, B

Le reste de l'annexe du matin tient toujours.
