# Aligner le site sur le canvas : casse des phrases, home, page RB Compound

Version du 22 novembre 2026. **Ce prompt remplace celui du 21 novembre** (`prompt-code-home-et-rb-compound.md`).

- Si tu n'as pas appliqué celui du 21 : ne l'applique pas. Son point A.2 écraserait le hero du site, que Nicolas garde.
- Si tu l'as déjà appliqué : le point A.2 ci-dessous remet le hero dans l'état voulu.

Ne change rien d'autre que ce qui est listé ici.

## Où lire le canvas

- Artifact : https://claude.ai/artifact/B6GWGUGNPvLpiCxgKXkSD4 (slug `51b7a916-6b74-4945-bf99-04cab82f2b57`), version `1795334910-5b1f` au moment d'écrire.
- Home : `project/HomeTop.dc.html`, `HomeWork.dc.html`, `HomeEnd.dc.html`. Page entière : `Home`. À 360 px : `HomeTop-360`, `HomeWork-360`, `HomeEnd-360`.
- RB Compound : `RbcTop.dc.html`, `BossD.dc.html` (la section boss de la page), `RbcPmf.dc.html`, `RbcEnd.dc.html`. Page entière : `RbCompound`. Gabarit de doc : `RbDocs.dc.html`.
- Rooftop : `Rooftop.dc.html`.
- Styles : `project/rb-compound.css`.
- Sur la page « 1 · boss », les six autres planches (`Main`, `BossB`, `BossC`, `BossE`, `BossF`, `BossF-fr`) sont des variantes d'exploration : rien à porter.

En cas d'écart entre ce prompt et un fichier du canvas, le fichier du canvas fait foi, casse comprise.

## 1. La casse : une phrase commence par une majuscule

Nicolas a annulé le 22 novembre la règle « lowercase as default » du design system. La règle qui la remplace est dans le README du design system, section « casing » (artifact `ba6c99aa-148b-4969-b3fa-df3634019de3`, version `1795334936-a82c`) :

- **Majuscule au début de chaque phrase** : titres, paragraphes, notes, légendes, lignes `//`. Après un point, la phrase suivante reprend une majuscule.
- **Restent en minuscules** :
  - les puces : le contenu des `<li>`, même quand une puce contient plusieurs phrases ;
  - les libellés courts : liens de menu et de pied de page, boutons, étiquettes et pastilles, liens-chemins (`rb-go`), noms et légendes à l'intérieur des schémas (noms d'agents, notes des étapes, « a desktop app », « your wealth »), texte de console.
- **Les mots qu'on tape gardent leur forme**, même en début de phrase : `lgtm`, `rloq`, `pmf`. « boss » prend une majuscule en début de phrase (« Boss runs… ») et reste en minuscules ailleurs.
- `.sk-btn` et `.sk-tag` gardent `text-transform: lowercase` : ne l'enlève pas.
- Pas de Title Case : « Invest in your code for the long term », pas « Invest In Your Code… ».

À faire :

1. Applique cette casse à tous les textes du site. La liste complète des textes anglais changés dans le canvas est en annexe, planche par planche. Les traductions française et espagnole suivent la même règle.
2. Si le dépôt garde une trace de l'ancienne règle (CLAUDE.md, notes de design, copie du README du design system), remplace-la par celle-ci.

Aucun fil de commentaire pour ce point : demande de Nicolas en session de design, le 22 novembre.

## A. Home, haut de page

### A.1 Menu

Ordre : RB Compound, Rooftop, Masala Parser, articles, langues, « contact me ». Seul l'ordre des deux premiers change.

### A.2 Hero, colonne de gauche

Le hero du site fait référence, et le canvas l'a repris. **Un seul texte change sur le site** : le deuxième paragraphe.

État voulu :

- H1 : `Invest in your code for the long term`
- Ligne mono sous le H1 : `// Stop gambling in a one-shot-app`
- Trois paragraphes séparés :
  1. `Every feature leaves its story and its decisions in your repository, at the right place.`
  2. `The longer you build, the better your agents get.` (c'était `The better you hold, the better your agents get.`)
  3. `That is compound interest.`
- Les deux boutons du site, sans changement. Dans le canvas : `write me an email` (primaire) et `see my linkedin profile`.

Les espacements du site ne changent pas non plus : 48 px sous la ligne mono, 24 px entre les paragraphes, 64 px avant les boutons. Le canvas les reproduit avec la classe `rb-hero-body`.

Si tu avais appliqué le prompt du 21 : le H1 « RB Compound: every feature makes the next one easier. », la ligne « // agents for Claude Code, by Robusta Build », le bouton « see how it works » et la ligne de prix sous le hero sortent, au profit de l'état ci-dessus.

### A.3 Immeuble

Le billboard ne change pas.

- Étage Rooftop :
  - nom `Rooftop`, suivi de l'étiquette `coming soon` (classes `sk-tag rb-soon`) ;
  - genre `a desktop app` ;
  - phrase `See what your agents have built, what comes next, and the questions that wait for you.` ;
  - lien `robusta.build/rooftop →`.
- Étage RB Compound :
  - nom `RB Compound`, suivi de l'étiquette `try for free` (classes `sk-tag rb-out`, `rb-out` est nouvelle) ;
  - genre `agents for Claude Code` ;
  - phrase `Six agents write each feature and its documents. The next feature starts from them.` ;
  - lien `robusta.build/rb-compound →`.
- Rez-de-chaussée : nom `Your repository`, genre `your wealth`, phrase inchangée.

### A.4 Section sous l'immeuble

- Titre : `RB Compound does the work. Rooftop shows where it stands.`
- Sous-titre : `// Two products`
- Les deux cartes ont la même largeur : la grille est `rb-doors`, sans `rb-doors--lead`. RB Compound vient en premier, Rooftop en second.
- Les lignes « from the roof · when you decide » et « at the terminal · when you build » disparaissent.

Carte RB Compound (verte), de haut en bas :

1. `a suite of six agents for Claude Code`
2. `RB Compound`, suivi de l'étiquette `try for free`
3. `Each agent does one job, from the epic to the docs, and leaves a written file. The next one starts from it, and so does the next feature. Call them one by one, or let <strong>boss</strong> run the whole epic.`
4. les six pastilles d'agents, inchangées
5. classe `rb-door-note` (nouvelle) : `<strong>€20, once</strong> per developer, after 30 days to try it at work. Free for noncommercial use.`
6. bouton primaire `meet the six agents` vers /rb-compound

Carte Rooftop (bleue), de haut en bas :

1. `a desktop app`
2. `Rooftop`, suivi de l'étiquette `coming soon`
3. `Your agents write faster than you can read. Rooftop reads their Markdown and lays it out as one plan: what is done, what comes next, and the questions that wait for you.`
4. une seule capture, la première (les batchs sur le tapis bleu, 964 × 272 px). La seconde capture est supprimée.
   - Classes `rb-shot rb-shot--img rb-shot--whole`.
   - À partir de 1024 px la capture est montrée en entier. En dessous elle garde la fenêtre 16:10 cadrée en haut à gauche.
   - Alt : `A screenshot of Rooftop: a module and its five batches in a row on a blue mat. The first batch is open, with its open questions; the next four are locked behind it.`
5. classe `rb-door-note` : `A module of a real project: the first batch is being built, and the next four wait for it.`
6. bouton primaire `join the waiting list`, puis le lien `robusta.build/rooftop →`

### A.5 Styles à reprendre de `rb-compound.css`

- `.rb-out`
- `.rb-door-note` et `.rb-door-note strong`
- `.rb-shot--whole` : son commentaire, et ses deux règles dans le bloc `@container rb-sec (min-width: 1024px)` qui contient déjà `.rb-doors--lead`

### A.6 Fil de commentaire

`bcab38d2-1ccb-4664-ab88-b079f63164d0`, 22 nov. 07:30 puis 07:34 UTC, sur la home.

- Nicolas : « change with "try for free" », puis : « Remet « coming soon » pour Rooftop, et "try for free" au lieu de "out now " pour RB Colpound »
- Canvas : l'étiquette de RB Compound est `try for free`, sur l'étage et sur la carte. Celle de Rooftop reste `coming soon`.

Le reste de la section A vient de demandes de Nicolas en session de design, les 21 et 22 novembre, sans fil de commentaire.

## B. RB Compound, bas de page

Sur le site, d'après ton prompt du 21 : « // the rules of the workflow » et un bloc contact. Dans le canvas, le bas de page est fait de « // Two ways to use it », puis « // The price », puis le pied de page.

### B.1 « // Two ways to use it »

Elle revient, telle qu'elle est dans le canvas.

- Titre : `Call the agents yourself, or let boss call them.`
- Carte « Agent by agent » :
  - `Free for noncommercial use`
  - coches : `the six agents, from the epic to the docs` / `open questions at the end of every document` / `you call each agent: seven commands for a story` / `the code on GitHub, license PolyForm Noncommercial 1.0.0`
  - note : `Commercial use: €20, all time.`
  - bouton `see the code on GitHub`
- Carte « With boss » (jaune) :
  - `Same version, same license`
  - coches : `the six agents, and boss to call them: two commands for an epic` / `boss answers the questions a proposition settles, and signs` / `it stops where you tell it to, and logs every decision` / `free for noncommercial use, like the six agents`
  - bouton primaire `read the boss docs`

### B.2 « // The price »

Nouvelle section. S'il reste sur le site une section « // the docs » (« the docs, page by page. »), elle part : le canvas ne l'a plus.

- Titre : `Try it first. Then €20, once.`
- Colonne de gauche, trois coches, sans bouton :
  - `<strong>free for noncommercial use</strong>, with no time limit.`
  - `<strong>30 days at work</strong> to evaluate it on your real code, before you pay.`
  - `<strong>no signup, no card.</strong>`
- Colonne de droite, l'étiquette de prix (classes `sk-box sk-sticker rb-price-tag`), de haut en bas :
  1. `The commercial license`
  2. `€20`, suivi de la pastille `all time`
  3. `One payment per developer. No subscription.`
  4. bouton primaire `buy the license`
  5. `Checkout by Stripe. Invoice by email. [VAT LINE]`
- Styles : toutes les règles `.rb-price*`.

### B.3 Pied de page, sur toutes les pages

`© Robusta Build · made with ♥ in Toulouse, 🇫🇷`, où le cœur et le drapeau sont les dessins `.sk-heart` et `.sk-lang--fr`, pas des emojis. Le cœur porte `role="img" aria-label="love"`, le drapeau `role="img" aria-label="France"`. Les liens de droite ne changent pas.

Styles : `.sk-heart`, `.rb-keep`, `.rb-foot .sk-lang`.

Les deux dessins existent aussi en fichiers dans le canvas, `project/assets/heart.svg` et `project/assets/flag-fr.svg`. C'est le même dessin que les primitives CSS : prends la forme qui convient au site.

### B.4 Ce que le site a et que le canvas n'a pas

« rules, written down. » et le bloc contact « let's talk about your team. » ne sont pas dans le canvas. Retire-les du site, sauf si Nicolas te dit de les garder : dans ce cas ils doivent d'abord être dessinés dans le canvas.

### B.5 Deux éléments manquent : ne les invente pas

- **Le lien d'achat.** Dans le canvas, « buy the license » pointe vers `#buy`. Il lui faut l'URL d'un Payment Link Stripe, que Nicolas n'a pas encore créé.
- **La mention de TVA.** `[VAT LINE]` est un emplacement vide : Nicolas n'a pas tranché entre 20 € TTC et 20 € HT.

Demande-les à Nicolas. Tant qu'ils manquent, ne mets pas en ligne un bouton sans lien ni un texte entre crochets.

### B.6 Décisions prises en session de design, pour contexte

- Licence commerciale : 20 €, un seul paiement, par développeur.
- Essai au travail : 30 jours. La licence du dépôt, PolyForm Noncommercial, n'accorde pas encore cet essai : à voir avec Nicolas avant d'annoncer les 30 jours en ligne.
- Vente par Stripe sur le compte de Nicolas, avec une facture envoyée par e-mail après le paiement.
- Le lien entre la licence et Rooftop est mis de côté tant que Rooftop n'est pas en vente.
- Pour obtenir RB Compound, il y aura une commande d'installation par le plugin. Elle n'est pas encore écrite : rien à afficher pour l'instant.

### B.7 Fils de commentaires à l'origine de ces changements

Les cinq fils sont ouverts, sur la page RB Compound. Après le portage, réponds dans chaque fil « Porté dans le site : … », puis résous-le, comme pour les fils du 20 novembre.

1. `9833b824-ad36-4897-a704-d4e7638be52f`, 21 nov. 14:19 UTC.
   - Nicolas : « modifier; Ecrire made with ♥️ in Toulouse, <FR:emoji> »
   - Canvas : le pied de page, point B.3.
2. `a9ffbf9d-4a09-447c-a4e1-c701734691cf`, 21 nov. 14:22 UTC.
   - Nicolas : « les docs ne ressemblent pas du tout à cela […] Supprimer, et mettre un encart pour le prix: 20€ all time. Comme la licence est inclue dans Rooftop, cela donnera 20€ de reduction si la licence est associée »
   - Canvas : la liste des docs est supprimée, la section prix la remplace, point B.2. La remise liée à Rooftop a été retirée ensuite, voir le fil 4.
3. `689e2122-e9f9-4ed3-80fa-dbc82d76ad2d`, 21 nov. 14:33 UTC.
   - Nicolas : « j'aime beaucoup ces deux emojis. Sort-les en tant qu'assets »
   - Canvas : les deux fichiers SVG du point B.3. Rien d'autre à porter.
4. `a14de3de-3385-4c36-af77-4aaeafdb679f`, 21 nov. 16:53 UTC.
   - Nicolas : « En fait, ça ne marche pas dans ce sens. Rooftop n'existe pas encore. […] le plus simple, c'est quand même de le supprimer. Et on en parlera quand Rooftop sera en vente. »
   - Canvas : l'encart « included in Rooftop » sous l'étiquette de prix est supprimé.
5. `2b3697fc-3149-4b08-8880-1607050c00fa`, 21 nov. 16:54 UTC.
   - Nicolas : « Enlever le fait que le code soit sur GitHub, ça n'a rien à voir. […] pour get […] il faudra écrire la commande pour l'installer avec le plugin, mais on ne le fait pas pour l'instant. »
   - Canvas : la troisième coche est `no signup, no card.`, et le bouton « get the code on GitHub » est supprimé, point B.2.

## C. RB Compound, haut de page : le champ `rloq` des deux exemples

Dans la section « // Open questions », chacune des deux cartes d'exemple gagne un champ entre `Rationale:` et `Resolution:` :

- carte `OQ-BENCH-2` : `<dt>rloq:</dt><dd>false</dd>`
- carte `OQ-BENCH-3` : `<dt>rloq:</dt><dd>true</dd>`

Le nom du champ reste en minuscules. Aucun style nouveau : ce sont un `<dt>` et un `<dd>` de plus dans `rb-oq-fields`.

Fil : `9fe1c0fa-a62a-44d9-b7e4-085a9e359fa1`, 21 nov. 17:57 UTC, ouvert.

- Nicolas : « Entre rational et resolution, il faut rajouter un champ qui est `rloq`, et ce champ peut être soit true, soit false. Donc à gauche, pour OQBench 2, on va mettre "rloq : false", et à droite, on va le mettre à true. »

Après le portage, réponds dans ce fil et dans celui du point A.6, puis résous-les.

## Rendu attendu

- La liste des fichiers modifiés, section par section.
- Tout ce qui déborde à 360 px ou laisse une ligne orpheline : signale-le au lieu de le corriger en silence. À surveiller : avec ses majuscules, l'introduction de la section boss (« Boss runs the six agents… ») passe de trois à quatre lignes à 1280 px dans le canvas.
- Les deux éléments du point B.5, s'ils manquent encore.

## Annexe : les textes dont la casse a changé, tels qu'ils sont maintenant dans le canvas

Seule la casse a changé dans ces textes. `**…**` marque un `<strong>`, un mot entre accents graves un `<code>`. Les textes qui ne sont pas dans cette liste n'ont pas bougé.

### Home, haut de page (`HomeTop`)

- See what your agents have built, what comes next, and the questions that wait for you.
- Six agents write each feature and its documents. The next feature starts from them.
- Your repository
- // Two products
- Each agent does one job, from the epic to the docs, and leaves a written file. The next one starts from it, and so does the next feature. Call them one by one, or let **boss** run the whole epic.
- **€20, once** per developer, after 30 days to try it at work. Free for noncommercial use.
- Your agents write faster than you can read. Rooftop reads their Markdown and lays it out as one plan: what is done, what comes next, and the questions that wait for you.
- A module of a real project: the first batch is being built, and the next four wait for it.
- texte alt : Niktux, the Robusta Build penguin, in a suit and glasses, arms crossed in front of a board of figures and a gold arrow that climbs
- texte alt : A screenshot of Rooftop: a module and its five batches in a row on a blue mat. The first batch is open, with its open questions; the next four are locked behind it.

### Home, Masala Parser et articles (`HomeWork`)

- // Open source since 2016
- Masala Parser is a JavaScript library of parser combinators: you write small parsers, each one reads one thing, and you combine them into the parser you need. It replaces the regexp nobody dares to touch, and it can carry a whole language.
- Small parsers, one after the other:
- Text in, your data out:
- A handful of words to learn:
- What I write.
- // Latest articles

### Home, workshop (`HomeEnd`)

- // Let's talk about your team
- Need a custom workshop on using AI to build software? Tell me how your team works today: I shape the days around it, and I come to you.
- No form, no newsletter: I read and answer every message myself.
- texte alt : Niktux, Nicolas as a penguin in glasses and a white hoodie, with handwritten notes around him: Nicolas, 25 years of coding, sees the big picture, flexible frontend, solid foundations

### RB Compound, haut de page (`RbcTop`)

- Six agents for Claude Code that write before they code: each feature gets a story and a design, you approve the design, and only then do the agents write the code, tests first. Every step leaves a Markdown file in your repository.
- License PolyForm Noncommercial 1.0.0: free for noncommercial use.
- Six agents, from the epic to the docs.
- RB Compound is a suite of agents for Claude Code. Each one does one job and leaves a written file behind: the next agent starts from that file, and so do you.
- The docs stay in sync with the new code: the source of the next stories.
- Every step is **optional**.
- For example, an epic that compares todo-list algorithms:
- License PolyForm Noncommercial 1.0.0: free for noncommercial use. The code: github.com/robusta-build/rb-compound
- // Open questions
- Each step asks questions and proposes thoughtful solutions.
- An agent never decides in silence. When the epic, a story, a brainstorm or a design leaves a choice open, its agent writes an open question at the end of the file: the question, the one answer it proposes, and why. The answer is one line: yours, or the one boss gives when the proposition settles the question. The next agent starts from it. One step after the other, the project gets sharper.
- A question can close any document, at any step. Two examples, as they are written in the file:
- **The fast path.** The proposition is right: four letters, and the pipeline moves on.
- `OQ-BENCH-2` How many items does the benchmark measure?
- Three orders of magnitude show where an algorithm stops scaling, and a run stays under a minute.
- **The steering wheel.** You see it differently: one line, and the project turns.
- `OQ-BENCH-3` Which algorithms go into the first comparison?
- An array, a linked list and a balanced tree.
- They cover the three costs of an insertion: shifting, linking, rebalancing.
- **Keep the array and the list, add a skip list instead of the tree.**
- lgtm, “looks good to me”: the proposition is taken as it is. Any other answer is yours, in your own words. Either way it is one line in a file, not a meeting.
- **ReLevant Open Question.** A question marked RLOQ is **blocking**: boss does not answer it. It stops there, and the pipeline waits for your line.

### RB Compound, section boss (`BossD`)

- Boss: one command, the whole pipeline.
- Boss runs the six agents in your place, one after the other, story after story. It answers the open questions their propositions settle, signs each answer, and leaves you the ones that need you. It stops where you tell it to, and logs every decision in one file.
- One pipeline, three ways to run it.
- **All the way.** With `atw`, boss runs each story to the commit.
- **Up to your stop.** Boss stops where you plant the flag.
- **Until the first RLOQ.** Boss stops at the blocking question.
- The same epic, with boss: ~~seven commands for one story~~ two for the five.
- Boss ships with RB Compound: one version, license PolyForm Noncommercial 1.0.0, free for noncommercial use.

### RB Compound, pmf (`RbcPmf`)

- Tired of Agile stuff? Go pmf.
- Join the PMF Manifesto; forget the PRs, the meetings, the docs. Push to the `main` branch, still with **great code**!
- Find the original PMF Manifesto: programming-motherfucker.com →
- texte alt : Niktux in a black suit and tie, glaring, his revolver pointed at you

### RB Compound, bas de page (`RbcEnd`)

- // Two ways to use it
- Call the agents yourself, or let boss call them.
- Agent by agent
- Free for noncommercial use
- Commercial use: €20, all time.
- With boss
- Same version, same license
- // The price
- Try it first. Then €20, once.
- The commercial license
- One payment per developer. No subscription.
- Checkout by Stripe. Invoice by email. [VAT LINE]

### RB Compound, gabarit de doc (`RbDocs`)

- // Start
- // The agents
- // The method
- // The terms
- // Docs, the method
- Open questions
- An agent never decides in silence. When a document leaves a choice open, its agent writes an open question at the end of the file. The answer is one line: yours, or the one boss gives when the proposition settles the question. The next agent starts from it.
- The format
- An open question is four lines at the end of a document. The field names stay in English, whatever language you write in.
- bloc de code (contenu de fichier) :

  ```
  OQ-BENCH-2: How many items does the benchmark measure?
  Proposition: 1,000, 10,000 and 100,000 items.
  Rationale: Three orders of magnitude show where an algorithm stops scaling, and a run stays under a minute.
  Resolution:
  ```
- The key, then the question.
- The one answer the agent recommends.
- Why it recommends it.
- The answer. Empty until someone writes it.
- Answering
- Write your answer after `Resolution:`, in one line. When the proposition is right, four letters are enough:
- lgtm, “looks good to me”: the proposition is taken as it is. Any other answer is yours, in your own words:
- bloc de code (contenu de fichier) :

  ```
  Resolution: Keep the array and the list, add a skip list instead of the tree.
  ```
- What happens next
- // On this page

### Rooftop (`Rooftop`)

- See the whole build from the roof.
- Your agents write stories, designs and code faster than you can read them. **Rooftop** reads the Markdown of your repository and lays it out as one plan: what is done, what comes next, and which open questions wait for you.
- A desktop app · [PLATFORMS] · [AVAILABILITY: beta, date or waiting list]
- A sketch of the plan, to be replaced by [A REAL SCREENSHOT]: tiles on a mat, one per batch, with the six steps of a story under each.
- // From up there
- Three things you only see from above.
- At the terminal you see one story at a time. Rooftop is for the other moment of the day: when you decide what gets built next.
- The plan, on one mat.
- Modules, epics, batches, stories: Rooftop reads them where they already live, in the Markdown of your repository, and lays them out as tiles. One tile per batch; open it to see its stories.
- Where each story stands.
- Six steps, the same for every story. A story is ready when no open question is left on it.
- The questions that wait for you.
- Every open question of an epic, side by side: the proposition, its rationale, and the line that is still empty. The ones boss answered are signed; the others are yours. [ANSWERING FROM ROOFTOP: SHIPPED OR PLANNED]
- `OQ-BENCH-2` How many items does the benchmark measure?
- `OQ-BENCH-3` Which algorithms go into the first comparison?
- An array, a linked list and a balanced tree.
- // How it fits
- The agents write. Rooftop reads.
- Robusta Build is one building. On the ground, your repository: stories, designs and decisions in Markdown, next to your code. On the floors, RB Compound: six agents that write those documents, then the code. On the roof, Rooftop: the place where you see all of it and decide what comes next.
- The view from above: the plan, the steps, the questions that wait for you.
- Six agents, one job each. Each one leaves a written file, and the next one starts from it.
- Your repository
- Stories, designs and decisions are Markdown files, next to your code.
