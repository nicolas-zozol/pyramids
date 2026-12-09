# Journal de copywriting : robusta.build v2

Matière première du futur skill `copywriting`. Chaque entrée trace une retouche de page : où, ce qu'il y avait avant, ce qu'il y a après, l'intention marketing, et le principe réutilisable qu'on en tire.

Source : les commentaires de Nicolas sur le canvas Claude Design (https://claude.ai/artifact/B6GWGUGNPvLpiCxgKXkSD4), du 2026-11-20, portés dans le site le 2026-11-21. La clé `fil` est l'identifiant du fil de commentaires, pour retrouver la discussion.

Format d'une entrée :

- Où : page › section › élément
- Avant / Après : le texte ou l'élément, mot pour mot
- Pourquoi : l'intention marketing
- Principe : la règle générale, formulée pour resservir sur une autre page
- Site : ce qui a changé dans le code (`apps/robusta-build`, `packages/robusta-design-system`), ou « déjà en place », ou « canvas seul »

## Principes dégagés

La synthèse des entrées ci-dessous, dans l'ordre où elles reviennent le plus.

1. Couper. Neuf commentaires sur dix enlèvent du texte : une ligne qui répète l'intro, une phrase « sans intérêt », un sous-titre trop long. Un schéma porte une idée par ligne, en moins de dix mots.
2. Dire vrai sur le produit. Une promesse fausse (« un agent ne devine jamais », « boss est payant ») se corrige avant toute retouche de style : le lecteur technique la repère et ne croit plus le reste.
3. Nommer les choses par leur nom de produit. Un concept qui revient (la question bloquante) reçoit un nom court et un signe (RLOQ + point d'interrogation doré), réutilisés partout sur la page.
4. Enlever les objections. UN point fort de l'app peut avoir été conçus pour résoudre un problème habituellement rencontré chez un concurrent ou dans le domaine.
5. Un mot fort par phrase, mis en valeur une seule fois : gras (« blocking »), surligneur (« optional »), or dans la console (« benchmark »).
6. Casser le rythme visuel une fois par page (pattern interrupt) : la mascotte à la place d'un numéro, le bandeau rouge pmf au milieu d'une page papier.
6. Le registre de la cible : un dev senior lit « write the code / tddman », « boss atw all epics », « tired of Agile stuff? ». Le jargon de la cible rassure, le jargon marketing fait fuir.
7. Sur la page vitrine. Un CTA principal par carte, qui mène à la page du produit ; un lien texte n'est pas un CTA. Une page de vnte doit avoir un seul CTA, eventuellement un secondaire/.


## Home

### Hero : le paragraphe sous le titre

- Fils : 5aedb294, 1349faac
- Avant : « I'm Nicolas Zozol, twenty years in software… » (une présentation de l'auteur)
- Après : trois paragraphes d'une phrase : « Every feature leaves its story and its decisions in your repository, at the right place. » / « The better you hold, the better your agents get. » / « That is compound interest. »
- Pourquoi : le hero parle du bénéfice du lecteur (son dépôt prend de la valeur) et non de l'auteur. « Compound interest » relie la promesse au nom du produit, RB Compound.
- Principe : le hero vend le résultat pour le lecteur ; la bio de l'auteur descend plus bas (atelier). Une phrase par paragraphe se lit d'un coup d'œil.
- Site : déjà en place (commit 79d07e9).

### Porte RB Compound : les six agents

- Fil : 0a800970
- Avant : six pastilles numérotées 1 à 6, sans nom.
- Après : deux rangées de trois, le nom de l'agent sous chaque numéro (epicman, storyman, bsman / designman, tddman, docman).
- Pourquoi : « on comprend pas trop ce que c'est ». Un numéro seul ne dit rien ; le nom des agents est le vocabulaire du produit.
- Principe : un signe graphique sans légende décore, il n'informe pas. Toujours nommer.
- Site : déjà en place (ProductDoors, `steps`).

### Porte RB Compound : l'action

- Fil : 2c172ad2
- Avant : un lien texte « robusta.build/rb-compound → ».
- Après : un bouton principal « meet the six agents ».
- Pourquoi : la porte doit pousser vers la page produit ; un chemin d'URL ne se lit pas comme une invitation.
- Principe : chaque carte produit finit sur un CTA principal, au verbe d'action, qui mène à la page du produit.
- Site : déjà en place.

### Porte Rooftop : produit pas encore sorti

- Fils : ff865e2d, 8890521a
- Avant : la porte Rooftop sans statut ni action (« Join Beta » demandé puis remplacé).
- Après : une étiquette « coming soon » à côté du nom, un bouton « join the waiting list ».
- Pourquoi : capter l'intérêt avant la sortie au lieu de laisser une porte fermée. « Waiting list » promet moins que « beta », donc reste vrai.
- Principe : un produit pas sorti affiche son statut et une seule action de capture.
- Site : déjà en place.

### Masala Parser : le titre

- Fil : 6da2ee2a
- Avant : « small parsers, combined into yours. »
- Après : « Masala Parser: small parsers, combined. », et dessous « // open source since 2016 ».
- Pourquoi : le nom du produit dans le titre (SEO, mémorisation) ; l'ancienneté prouve la solidité. La date vérifiée dans le dépôt (2016, pas 2015).
- Principe : le titre de section porte le nom du produit. Une preuve d'ancienneté se vérifie avant d'être écrite.
- Site : déjà en place.

### Atelier : le titre et le prix

- Fil : b863fcfc
- Avant : « let's talk about your team. »
- Après : titre « AI workshops, by the day. », tagline « // let's talk about your team », étiquette « starting at €2,000 per day ».
- Pourquoi : le titre nomme l'offre ; le prix affiché filtre les prospects. « By the day » et non « daily workshops », qui se lit « tous les jours ».
- Principe : le titre d'une offre dit ce qu'on achète ; le prix visible qualifie le lead.
- Site : déjà en place.

### Atelier : la mascotte et LinkedIn

- Fils : a52db4b0, 8f7ef813
- Avant : un pingouin générique avec une bulle « hi there! », un seul bouton e-mail.
- Après : niktux-presentation (ses annotations : 25 years of coding, sees the big picture…), plus de bulle ; un second bouton « see my LinkedIn profile ».
- Pourquoi : la mascotte annotée fait la bio en image ; LinkedIn donne une preuve sociale à qui n'ose pas écrire.
- Principe : l'auteur se présente là où il vend sa personne (l'atelier), pas dans le hero. Offrir une action moins engageante à côté de l'e-mail.
- Site : déjà en place.

## RB Compound

### Hero : le titre

- Fils : b9e96f8e, eb9d471c
- Avant : « documents first. then the agents write the code. »
- Après : « RB Compound: Enterprise grade agents suite »
- Pourquoi : positionner le produit comme sérieux, pour l'entreprise, avec son nom en tête.
- Principe : le H1 d'une page produit commence par le nom du produit, puis sa catégorie.
- Site : déjà en place.

### Hero : la cascade des documents

- Fils : bc19e2b1, 1067967a, 121cfff4, 701b20e4, c5932abb
- Avant : « the story », « the questions », « the docs » ; le bloc de code affichait seulement « tddman ».
- Après : « the stories » (une epic en a plusieurs), « the brainstorm » (bsman ne pose pas que des questions, il conteste), « the right docs » (« the docs » sonne vulgaire), et la ligne de code se lit comme les feuilles : « write the code » à gauche, « tddman » à droite.
- Pourquoi : chaque mot doit être exact pour un lecteur qui connaît le métier ; le bloc de code doit répéter le motif des feuilles (quoi à gauche, qui à droite).
- Principe : dans une liste, chaque élément suit le même gabarit. Le nom d'un livrable dit sa nature (brainstorm), pas son effet secondaire (questions).
- Site : fait (`seopyramids.config.ts`, `ProductHero` : une commande porte son texte).

### Agents : le flux en fourche

- Fils : 775ba9cf, 1154512f, a76da190
- Avant : six agents en ligne, une feuille de document entre chaque flèche.
- Après : epicman → storyman → designman → tddman → docman ; bsman sous storyman, deux flèches (aller, retour) et un callout jaune « open questions » ; un seul autre document, « design file », sur la flèche designman → tddman.
- Pourquoi : « c'est pas si linéaire que ça ». Le vrai processus a un aller-retour ; des documents partout noyaient les deux qui comptent.
- Principe : dessiner le processus tel qu'il est, avec ses boucles. Ne marquer que les échanges qui comptent.
- Site : fait (`FlowDiagram` : `side`, `exchange`, `handoff`).

### Agents : designman

- Fil : b17f239f
- Avant : « writes the design you approve »
- Après : « sees how to deal with existing code »
- Pourquoi : l'objection n°1 d'une équipe : « et mon code existant ? ». designman y répond.
- Principe : placer la réponse à l'objection principale dans le schéma, là où le lecteur la cherche.
- Site : fait.

### Agents : tddman devient la mascotte

- Fils : 85012c99, 60733f4e
- Avant : un disque numéroté 5.
- Après : niktux-working-hard (niktux au portable, casque sur la tête) à la place du numéro.
- Pourquoi : un pattern interrupt ; l'œil s'arrête sur l'étape où le code s'écrit.
- Principe : une seule rupture visuelle par schéma, sur l'étape qu'on veut faire retenir.
- Site : fait (`FlowDiagram` : `mascot` sur une étape).

### Agents : docman et la doc synchronisée

- Fil : c789ba69
- Avant : « updates the docs to what shipped », rien de plus.
- Après : un callout jaune sous docman : « the docs stay in sync with the new code: the source of the next stories. »
- Pourquoi : « c'est plus important que ce que ça semble ». C'est l'effet composé du produit : la doc à jour alimente les stories suivantes.
- Principe : expliciter la boucle de valeur ; le lecteur ne la déduit pas seul.
- Site : fait (`FlowDiagram` : `out`).

### Agents : chaque étape est optionnelle

- Fils : 2e226003, 0bcb583b
- Avant : rien.
- Après : un callout penché « every step is optional. », « optional » en gras au surligneur jaune.
- Pourquoi : lever la peur d'un processus lourd ; on prend ce qu'on veut.
- Principe : désamorcer l'objection « trop de process » par une phrase courte, un mot surligné.
- Site : fait (`FlowDiagram` : `say`).

### Agents : la phrase sous le schéma

- Fil : cfc8dce6
- Avant : « a sheet marks a document that travels: … »
- Après : supprimée.
- Pourquoi : « no interest ». Une légende qui explique le dessin dit que le dessin ne marche pas.
- Principe : supprimer les légendes de légende.
- Site : rien à faire (absente du site).

### Agents : la console d'exemple

- Fils : 387e4d06, 0fe4ee06, 0766cf22
- Avant : `epicman create an epic for comparing todo-list algorithms, and its stories` (note : « benchmark among them ») ; `designman on benchmark` ; `tddman on benchmark`.
- Après : `epicman create the benchmark epic for comparing todo-list algorithms, and its stories`, « benchmark » en or (note : « writes the epic and five stories ») ; `designman lfg` ; `tddman`.
- Pourquoi : des commandes réelles, courtes, comme on les tape ; le contexte devine la story, inutile de la répéter. `lfg` n'est pas inclus dans RB Compound, `tddman` reste seul.
- Principe : un exemple de code se copie du réel ; plus il est court, plus il vend la simplicité.
- Site : fait.

### Questions ouvertes : le titre

- Fil : 3fea2866
- Avant : « every step ends on questions. »
- Après : « each step asks questions and proposes thoughtful solutions. » (la phrase de Nicolas, corrigée)
- Pourquoi : une question seule inquiète ; une question avec sa réponse proposée rassure.
- Principe : présenter une contrainte avec sa contrepartie (la question et sa solution).
- Site : fait.

### Questions ouvertes : l'intro

- Fils : b3f43a9f, de605af8
- Avant : « an agent never guesses what you did not say… you answer in a line » ; « these two sit between bsman, who asks, and designman »
- Après : « an agent never decides in silence… the answer is one line: yours, or the one boss gives when the proposition settles the question. » ; « a question can close any document, at any step. two examples, as they are written in the file: »
- Pourquoi : « Faux : boss peut très bien guess ». Une affirmation fausse sur le produit ruine la confiance.
- Principe : vérifier chaque promesse contre le vrai comportement du produit.
- Site : fait (`QuestionsList` : `between`).

### Questions ouvertes : la RLOQ

- Fils : 9a73c681, f25a8c42, 7e5658e0
- Avant : rien sur les questions bloquantes.
- Après : un bloc sous les exemples : pastille or « RLOQ », « ReLevant Open Question. a question marked RLOQ is blocking: boss does not answer it. it stops there, and the pipeline waits for your line. », « blocking » en gras.
- Pourquoi : montrer que l'humain garde la main sur les vrais choix ; un sigle mémorisable.
- Principe : donner un nom court et un signe à un concept-clé, et le réutiliser partout.
- Site : fait (`QuestionsList` : `stop`).

### boss : gratuit, pas payant

- Fil : 403561e9
- Avant : « this version only comes with a paid, personalized accompaniment of your team. » ; eyebrow « // boss, the complete version ».
- Après : « boss ships with RB Compound: one version, license PolyForm Noncommercial 1.0.0, free for noncommercial use. » + bouton « see the code on GitHub » ; eyebrow « // RB Compound, the conductor ».
- Pourquoi : « boss est gratuit ». Une offre payante inventée fait fuir ceux qui viennent pour l'open code.
- Principe : la page dit l'offre réelle, une seule version, une seule licence.
- Site : fait ; la description de la page et la CTA finale ne parlent plus d'accompagnement.

### boss : le titre

- Fil : b8af5085
- Avant : « one command, the whole pipeline. »
- Après : « boss: one command, the whole pipeline. »
- Pourquoi : nommer l'agent dans le titre, comme un produit.
- Principe : le titre de section porte le nom de ce qu'il présente.
- Site : fait.

### boss : le run chart (Boss D)

- Fils : fa273afd, 599ab07e, 2dfa2eda, a3047a3f, 4e390465, 27749365, a6b1a4d8
- Avant : les six étapes dans un cadre « boss », sans les façons de lancer.
- Après : « one pipeline, three ways to run it. » puis trois lignes de course : « all the way. with atw, boss runs each story to the commit. » (coche) ; « up to your stop. boss stops where you plant the flag. » (drapeau pourpre et or) ; « until the first RLOQ. boss stops at the blocking question. » (pastille RLOQ). La ligne de bas de schéma qui répétait l'intro est supprimée ; les textes trop longs sont raccourcis.
- Pourquoi : montrer le contrôle en un coup d'œil ; trois options, trois signes. « Way too long » : un schéma n'est pas un paragraphe.
- Principe : un schéma = un label court par ligne ; ce que dit l'intro ne se répète pas dessous.
- Site : fait (nouvelle section `RunChart`).

### boss : la console

- Fils : 387e4d06
- Avant : `boss atw todo-list-algorithms`
- Après : `boss atw benchmark`, la phrase « the same epic, with boss: ~~seven commands for one story~~ two for the five. »
- Pourquoi : le même exemple que plus haut ; le barré montre le gain.
- Principe : comparer avant/après dans la même phrase, l'ancien chiffre barré.
- Site : fait.

### pmf : le bandeau rouge

- Fils : 943487c8, b10799b7, 975ef91a, 31f8f019, 6106c784, 7472bcdb, e639c93d, 6b33bdc1, 8bf8d841, 07a9a233
- Avant : absent du site ; dans le canvas « tired of enterprise grade? go pmf. », « pmf is boss at full speed… not for careful production code », `claude --agent rb-compound:boss "pmf on"`.
- Après :
  - titre « tired of / Agile stuff? / go pmf. »
  - « // pmf: programming, motherfucker »
  - « join the PMF Manifesto; forget the PRs, the meetings, the docs. push to the `main` branch, still with **great code**! »
  - console : `boss pmf on` (boss runs in pmf until `pmf off`) ; `boss atw all epics` (runs the epics one after the other, each to the push)
  - quatre garde-fous, dont « boss answers every open question itself, even the RLOQs » et « no promise. at the end, you're still responsible for the work. »
  - la piste : epicman (« the epic starts the Odyssey ») et tddman gardés, les quatre autres barrés, « then the next epic »
  - « find the original PMF Manifesto: programming-motherfucker.com → »
  - rouge assombri (#b81c1c) et texte clair agrandi pour le contraste
- Pourquoi : un pattern interrupt assumé pour le dev qui en a marre du process ; l'humour et la référence culturelle (le PMF Manifesto) créent la connivence. Le garde-fou final évite la promesse irresponsable.
- Principe : provoquer, puis rassurer. Une référence culturelle de la cible vaut mieux qu'un argument. Le contraste se vérifie au ratio.
- Site : fait (nouvelle section `PmfBand`).

### En-tête : les langues

- Fil : 328e5b71
- Avant : « Français », « Español » en toutes lettres.
- Après : deux drapeaux dessinés à la main, cliquables, le nom de la langue gardé pour les lecteurs d'écran et en infobulle.
- Pourquoi : gagner de la place dans l'en-tête et se lire sans traduire.
- Principe : un signe universel remplace un mot quand la place manque, à condition de garder le mot pour l'accessibilité.
- Site : fait (`SiteHeader` : drapeau par Locale).

### Bouton GitHub : le logo

- Fil : fbadba5d
- Avant : « see the code on GitHub » en texte seul.
- Après : la marque GitHub devant le texte.
- Pourquoi : le logo se reconnaît avant d'être lu ; il dit « open code » à un dev.
- Principe : un logo tiers connu vaut un mot pour une cible qui le pratique tous les jours.
- Site : fait (la marque officielle `mark-github` des Octicons, licence MIT).

### Canvas seul, sans contrepartie dans le site

- Fils ac2b8016 (Boss C, la boucle), 08810ff4 (légende de Boss F) : variantes du canvas que la page n'affiche pas.

## Choix faits au portage (2026-11-21), à valider

- Drapeau de l'anglais sur les pages fr et es : l'Union Jack, dessiné à la main comme les deux autres. La question « britannique ou américain » restait ouverte dans le canvas.
- CTA finale de RB Compound : « I will tell you whether the accompaniment fits » devient « I will tell you whether RB Compound fits », puisque rien d'autre n'est vendu sur la page. Même chose en fr et en es.
- Description de la page RB Compound : « and a complete version with an accompaniment of your team » devient « boss included ».
- Run chart de boss : bsman garde « the questions », comme dans le canvas ; seule la cascade du hero dit « the brainstorm ».
- Traductions fr et es écrites pour tout le nouveau texte (pmf, RLOQ, run chart). En fr : « marre des / trucs Agile ? / passez en pmf. », « la bonne doc » pour « the right docs ». En es : « ¿harto de / lo Agile? / pásate a pmf. », « la documentación adecuada ».
- Mobile : sous 1024 px les étapes des agents restent en rangées qui passent à la ligne, comme avant ; la fourche s'empile sous storyman, et « design file » devient une étiquette entre designman et tddman.
- Pas de pastille 5 sur le bloc de code de la cascade, comme dans le canvas.
