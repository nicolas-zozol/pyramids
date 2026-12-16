---
lastUpdate: '2026-12-06'
feature: suites-naming-review
infix: SUITESNAMING
status: ACTIVE
dependsOn: suites-import
---

# Story : Aucun jeu existant nommé ni imité dans les suites

## Story

En tant qu'éditeur de robusta.build, je veux que le jeu N+1 — Album Récurrence ne montre aucun nom de jeu existant et n'imite l'habillage d'aucun, afin que sa page puisse être indexée sans reprendre le nom ou l'apparence d'un jeu d'un tiers.

## Contexte & objectif

Importé tel quel par `suites-import`, le jeu nomme neuf jeux connus dans son texte visible et en reprend certains habillages. OQ-SUITESALBUM-2 fixe la règle : aucun nom de jeu existant dans le texte visible, les titres ni les métadonnées ; les mini-jeux gardent leur mécanique, reçoivent un nom propre, et les visuels et la phrase « Objection ! » sont repris ; les noms restent dans les commentaires du code. Cette story l'applique. Tant qu'elle n'est pas livrée, la page reste `noindex` (OQ-SUITESIMPORT-1).

Les nouveaux noms et les nouveaux visuels sont des choix créatifs : cette story n'en propose aucun. Elle dit ce qui doit changer et qui décide (OQ-SUITESNAMING-1). Elle ne touche ni aux règles, ni aux maths, ni à la sauvegarde.

## Inventaire des noms et apparences à remplacer

Relevé dans l'`index.html` de l'import (lignes d'après l'artefact). Hors liste, car ce ne sont pas des jeux : le titre `N+1 — Album Récurrence`, le groupe et ses personnages, les mots courants (« piano », « coffre »).

- Menu et en-tête de piste, deux champs par piste, `title` et `notion` (affiché sous le titre, puis dans « TRACK nn · … ») :
  - Blocus : « Tower Bloxx · terme suivant »
  - Tour Bus : « Snake · prolonger une suite »
  - Fusion : « 2048 · suite géométrique »
  - Studio : « Piano Tiles · vraies notes »
  - Jetpack : « Flappy Bird · graphique »
  - Objection ! : « Ace Attorney · démonstrations » ; le titre lui-même est la phrase d'Ace Attorney
  - Fan Clicker : « Cookie Clicker · trois croissances » ; « Clicker » évoque le même jeu
  - Le Coffre : « Wordle · trouver la suite »
  - Ghost Invaders : « Space Invaders · suite arithmétique » ; « Invaders » évoque le même jeu
- Panneau « Ce que couvre l'album » : la phrase « Chaque jeu reprend une mécanique connue (Tower Bloxx, Snake, 2048, Piano Tiles, Flappy Bird, Ace Attorney, Cookie Clicker, Wordle, Space Invaders)… ».
- Dialogues de piste : « Comme au Snake » (Tour Bus), « Exactement comme dans 2048 » et « 2048, ce sera pour la tournée mondiale » (Fusion), « Comme Flappy Bird, en plus métal » (Jetpack), « Comme Wordle, mais avec des suites » (Le Coffre).
- Consigne et bouton « OBJECTION ! » de la piste 6, et l'incrustation plein écran (bandeau rouge incliné, ombre dure, police Metal Mania) qui s'affiche quand on la crie.
- Apparences reprises d'un jeu précis, à revoir : Blocus (grue et tour qui s'empile), Tour Bus (grille et serpent qui grandit), Fusion (palette de tuiles 2 à 2048), Studio (touches qui tombent), Jetpack (passages entre obstacles), Objection ! (incrustation ci-dessus), Fan Clicker (clic sur une machine à produire), Le Coffre (cases vertes et jaunes, six essais), Ghost Invaders (rangées d'envahisseurs qui descendent).

Ce qui reste : les mécaniques, les commentaires du code (`// 1 · BLOCUS (Tower Bloxx)`…), les identifiants techniques `t1` à `t10`, les nombres des tuiles (une valeur de suite, pas un nom).

## Acceptance Criteria

- AC-SUITESNAMING-1 : Given la liste fermée des noms de l'inventaire, When on lit tout le texte visible du jeu (titre de page, menu, en-têtes, consignes, dialogues, panneau programme, résultats, crédits, textes dessinés au canvas), Then aucun n'y figure ; Given un nom ajouté à la liste ou réintroduit dans une chaîne, Then un test échoue en nommant l'écran ou la chaîne.
- AC-SUITESNAMING-2 : Given le menu et l'en-tête de chacune des 9 pistes concernées, When le joueur les lit, Then chaque piste a un nom propre distinct, et son sous-titre garde la notion de maths (« terme suivant », « suite géométrique »…) sans nom de jeu ; la piste Cancel et la finale gardent leur nom.
- AC-SUITESNAMING-3 : Given les cinq répliques de l'inventaire, When on lit les cutscenes, Then chacune est reformulée sans nom de jeu et garde sa remarque de maths.
- AC-SUITESNAMING-4 : Given la piste 6, When le joueur trouve la ligne fausse, Then ni la phrase « Objection ! » ni son incrustation d'origine n'apparaissent, la consigne et le bouton disent la même action autrement, et le retour à l'écran reste immédiat.
- AC-SUITESNAMING-5 : Given les apparences de l'inventaire, When le décideur (OQ-SUITESNAMING-1) a livré les nouveaux visuels, Then chacun remplace l'ancien et le décideur valide une capture de chaque piste avant la soumission ; aucun visuel n'est choisi par l'agent.
- AC-SUITESNAMING-6 : Given le parcours de fumée de `suites-import` et une sauvegarde écrite sous `nplus1-album1-v2`, When on les rejoue après les changements, Then ils passent sans modification de règle, de score, d'identifiant de piste ni de clé, et la progression du joueur est restaurée avec les nouveaux noms.
- AC-SUITESNAMING-7 : Given les cas limites, When ils sont rejoués, Then un nom de jeu laissé dans un commentaire du code ne fait pas échouer AC-SUITESNAMING-1 ; un nombre de tuile (256, 2048) dans un énoncé de maths reste ; un mot courant (« piano ») n'est pas pris pour un nom ; la page publiée porte toujours `noindex` et reste hors de la home et du sitemap, `suites-seo` le retirant (OQ-SUITESIMPORT-1).

## Boundaries

Aucune API de bibliothèque ne change. Adresses publiques inchangées : `/math/suites/` et `/math/suites/music/<id>.mp3`, `noindex` conservé (OQ-SUITESIMPORT-1).

## Open Questions & Gaps

### Open Questions

- OQ-SUITESNAMING-1: Qui choisit les nouveaux noms des pistes et les nouveaux visuels ?
- Proposition: l'utilisateur ; Claude Design seulement s'il le désigne, car CLAUDE.md n'a pas de section `## Claude Design`. L'agent applique ce qui est décidé et ne propose ni nom ni visuel.
- Rationale: ce sont des choix créatifs qui engagent l'identité du jeu ; OQ-SUITESALBUM-2 fixe la règle, pas le contenu.
- Rloq: true
- Resolution:

- OQ-SUITESNAMING-2: Le sous-titre d'une piste garde-t-il sa notion de maths une fois le nom de jeu retiré ?
- Proposition: oui, la partie après le point médian (« terme suivant », « suite géométrique »…) reste telle quelle ; seul le nom de jeu part.
- Rationale: cette moitié existe déjà, dit au joueur et au futur texte de `suites-seo` ce que travaille la piste, et n'est pas une création.
- Rloq: false
- Resolution: lgtm (storyman)

## Documentation updates

- change `apps/games/suites/suites.archi.md` — why: la règle des noms (aucun jeu existant visible, commentaires exceptés) et le test qui la garde.

## Dependencies

- `suites-import` : le jeu est dans `apps/games/suites`.
- OQ-SUITESALBUM-2 et OQ-SUITESIMPORT-1 : suivies sans être rouvertes.
- OQ-SUITESNAMING-1 : les noms et visuels arrivent du décideur avant le code des AC 2 à 5.
- `suites-seo` attend cette story (epic) ; elle retire `noindex`.
