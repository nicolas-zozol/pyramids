Le site a évolué sans le design. Le code fait référence : remets le canvas à jour pour qu'il montre ce que le site affiche aujourd'hui. Ne change rien d'autre que ce qui est listé ici.

## 1. Logo, dans tous les boards qui ont l'en-tête (desktop et 360)

Aujourd'hui, le logo est fait de deux emojis, `<span class="rb-logo-mark">💪🏗️</span>`. Leur dessin change selon le système. Remplace-les par l'image jointe, robusta-build-logo.webp : un bras et une grue jaunes, cernés d'encre, sur fond transparent, 887 × 444 px (ratio 2:1).

- Elle prend la place des emojis, à gauche du wordmark « Robusta Build », qui ne change pas.
- Même hauteur visuelle que le wordmark, largeur automatique. Pas de cadre ni d'ombre.
- alt vide, aria-hidden : le lien porte déjà le nom « Robusta Build, home ».
- À 360px, vérifie que le logo, le wordmark et le menu tiennent sur la ligne.

## 2. Home, hero (HomeTop et HomeTop-360)

Titre H1

- Aujourd'hui dans le canvas : « your agents write the code. you keep the plans. »
- À mettre : « Invest in your code for the long term »
- Majuscule au début, pas de point final. Le style ne change pas : sans-serif, taille display, graisse 600, interligne 1, letter-spacing -1.5px, text-wrap balance.

Sous-titre (la ligne en mono sous le H1)

- Aujourd'hui dans le canvas : « // Robusta Build · building software with AI agents »
- À mettre : « // Stop gambling in a one-shot-app »
- Garde le « // » devant : la ligne doit se lire comme un commentaire de code. Le style ne change pas : mono, taille lead, couleur ink-mute. 48px d'espace sous la ligne.

Paragraphes sous le sous-titre

- Aujourd'hui dans le canvas : un seul paragraphe en minuscules, « every feature leaves its story and its decisions in your repository, in the right place. the better you keep it, the better your agents get. that is compound interest. »
- À mettre : trois paragraphes séparés, un `<p>` chacun, avec une majuscule au début de chaque phrase :
  1. « Every feature leaves its story and its decisions in your repository, at the right place. »
  2. « The better you hold, the better your agents get. »
  3. « That is compound interest. »
- Mise en page :
  - les trois paragraphes sont empilés en colonne, avec 24px d'espace entre deux paragraphes (une ligne vide visuelle, pas un simple retour à la ligne) ;
  - largeur max 35rem ;
  - taille lead, interligne 1.5, couleur ink-soft ;
  - 64px d'espace entre le dernier paragraphe et les deux boutons.
- La troisième phrase est courte et seule sur sa ligne : c'est la chute. Ne la recolle pas au paragraphe 2.

Le reste du hero ne bouge pas : billboard niktux sur le toit, boutons, immeuble avec ses textes actuels.

## 3. RB Compound, titres et sous-titres (RbcTop, RbcTop-360, RbCompound)

Lede du hero, sous « RB Compound: Enterprise grade agents suite »

- Aujourd'hui dans le canvas : « RB Compound is how I build software with AI agents: each feature gets a story and a design, you approve the design, and only then do the agents write the code, tests first. »
- À mettre : « six agents for Claude Code that write before they code: each feature gets a story and a design, you approve the design, and only then do the agents write the code, tests first. every step leaves a Markdown file in your repository. »

Titre de la section des questions ouvertes

- Aujourd'hui dans le canvas : « every step ends on questions. »
- À mettre : « each step asks questions and proposes thoughtful solutions. »
- Le sous-titre « // open questions » ne change pas.

Inchangés, déjà alignés avec le code : le kicker et le H1 du hero ; « // RB Compound, the agents » / « six agents, from the epic to the docs. » ; « // RB Compound, the conductor » / « boss: one command, the whole pipeline. » ; le titre du bandeau pmf.

## 4. RB Compound, bas de page (RbcEnd, RbcEnd-360, RbCompound)

Le site ne vend plus rien sur cette page : boss et les agents sont gratuits pour un usage non commercial. Les sections « // two ways to use it » et « // the price » (€20, buy the license) n'existent plus. Le site affiche à leur place :

- « // the rules of the workflow », titre « rules, written down. », puis quatre règles, chacune avec un titre en gras et une phrase :
  - documentation before code. — the story and the design are written before the first line of code.
  - one story per feature. — it carries its acceptance criteria, which the design and the tests follow.
  - contracts before code. — the design states the types and interfaces, and is approved before any implementation.
  - one glossary. — every document uses the same terms, those of the project’s glossary.
- un bloc contact, titre « let’s talk about your team. », sous-titre « Tell me how your team builds software with agents today. I will tell you whether RB Compound fits. », un bouton e-mail, puis « No form, no newsletter: I read and answer every message myself. »

Dessine ces deux sections avec les composants existants du design system. Ne les invente pas en dehors.

## Rendu attendu

Pour chaque board modifié, la liste de ce qui a changé. Si un point du prompt casse la mise en page (débordement à 360px, ligne orpheline), signale-le au lieu de le corriger en silence.
