---
lastUpdate: '2026-12-06'
feature: suites-programme-review
infix: SUITESPROGRAMME
status: ACTIVE
dependsOn: suites-import
---

# Story : Le jeu des suites relu contre le programme de première

## Story

En tant qu'éditeur de robusta.build, je veux que chaque piste de l'album N+1 soit relue contre le programme de première (tronc commun) et corrigée là où elle s'en écarte, afin qu'un élève de première ne révise rien de faux ni de hors programme dans un jeu qui se présente comme fidèle au programme.

## Contexte & objectif

Le jeu importé par `suites-import` annonce, dans son panneau « programme », couvrir le programme de première (tronc commun) : suites arithmétiques et géométriques, taux d'évolution, croissance linéaire ou exponentielle, Python, démonstrations fausses à repérer. Personne n'a comparé ces pistes à un texte officiel. Cette story le fait, piste par piste, et corrige le jeu.

Le texte officiel qui fait foi est celui que le propriétaire désigne (OQ-SUITESALBUM-3 dans `features/suites-epic/suites.epic.md`) : import sans changement, audit contre ce texte, chaque écart devient une correction du jeu dans cette story. L'agent ne devine pas le contenu du programme : sans texte désigné, l'audit ne démarre pas.

Le périmètre de l'audit : les 10 pistes, la finale à deux joueurs, le panneau « programme » (la liste des notions, pas les noms de jeux connus, qui relèvent de `suites-naming-review`), les énoncés, corrections et messages que lit le joueur, le sous-ensemble Python du mini-interpréteur, les démonstrations de la piste 6 et les ad-libs lus en anglais par la synthèse vocale.

## Ce que l'audit rend

- Par piste : les notions travaillées, chacune rattachée au passage du texte désigné qui la couvre, ou classée « hors programme » ou « manquante » ; aucune affirmation sans citation du texte.
- Par écart : une correction du jeu en un commit à part, ou un écart accepté, avec sa raison, dans les Décisions de la story.
- Les corrections gardent le jeu tel qu'il est autrement : mêmes pistes, mêmes identifiants, même clé de sauvegarde `nplus1-album1-v2`. Une refonte des règles ou de l'apparence reste hors scope de l'epic.

## Acceptance Criteria

- AC-SUITESPROGRAMME-1 : Given le texte officiel désigné par le propriétaire (référence, édition, adresse), When l'audit démarre, Then son rapport cite ce texte en tête et chaque jugement renvoie à un passage de celui-ci ; Given aucun texte désigné, Then l'audit s'arrête en le disant et le jeu n'est pas modifié.
- AC-SUITESPROGRAMME-2 : Given le jeu importé, When le rapport est lu, Then les 10 pistes, la finale et le panneau « programme » y figurent chacun avec leurs notions classées couverte, hors programme ou manquante, et chaque notion annoncée par le panneau est couverte par au moins une piste ou retirée du panneau.
- AC-SUITESPROGRAMME-3 : Given un écart du rapport, When la story est livrée, Then il est corrigé dans le jeu, ou accepté avec sa raison dans les Décisions ; aucun écart n'est laissé sans suite.
- AC-SUITESPROGRAMME-4 : Given tout ce que le jeu affiche de mathématique (énoncés, solutions, explications, démonstrations de la piste 6, panneau), When on le relit, Then chaque affirmation donnée pour vraie l'est, chaque démonstration annoncée fausse l'est à la ligne désignée, et les notations et le vocabulaire (raison, terme, taux d'évolution, coefficient multiplicateur) suivent le texte désigné.
- AC-SUITESPROGRAMME-5 : Given les programmes des pistes Python, When le mini-interpréteur les exécute, Then leurs sorties sont celles de Python sur les mêmes lignes, et les instructions que le jeu accepte ou propose restent dans le sous-ensemble que le texte désigné demande de lire ou d'écrire ; une instruction hors de ce sous-ensemble est retirée du jeu ou refusée par l'interpréteur avec un message.
- AC-SUITESPROGRAMME-6 : Given la page en français, When un ad-lib est lu, Then sa langue suit OQ-SUITESPROGRAMME-1 ; Given une synthèse vocale absente ou muette, Then le jeu reste jouable.
- AC-SUITESPROGRAMME-7 : Given les cas limites, When ils sont rejoués, Then une sauvegarde `nplus1-album1-v2` écrite avant les corrections est restaurée sans perdre d'étoiles ni de photocard, y compris sur une piste dont les niveaux ont changé ; le parcours de fumée d'AC-SUITESIMPORT-3 reste vert ; aucun nom de jeu connu n'est ajouté dans les textes visibles ; un correctif qui retire une notion hors programme ne laisse ni piste vide ni texte qui la mentionne encore.

## Boundaries

Aucune API de bibliothèque ne change, et `/math/suites/` reste une page, avec les mêmes chemins (`GET /math/suites/` et `/math/suites/music/<id>.mp3`). Les corrections touchent le contenu du jeu dans `apps/games/suites`, rien d'exposé.

## Open Questions & Gaps

### Open Questions

- OQ-SUITESPROGRAMME-1: Les ad-libs lus en anglais par la synthèse vocale restent-ils sur une page française, ou passent-ils en français ?
- Proposition: en français (`fr-FR`), mêmes interjections courtes ; l'anglais disparaît de ce que le joueur entend.
- Rationale: la page est en `lang="fr"`, destinée à un élève de première ; une voix anglaise y surprend et se lit mal avec un lecteur d'écran.
- Rloq: true
- Resolution:

## Documentation updates

- change `apps/games/suites/suites.archi.md` — why: le texte officiel désigné, le rapport d'audit et le sous-ensemble Python retenu.
- change `suites.epic.md` — why: Fait et décisions après livraison ; `epicman update`.

## Dependencies

- `suites-import` : le jeu doit être dans `apps/games/suites`, le parcours de fumée en place.
- OQ-SUITESALBUM-3 (`features/suites-epic/suites.epic.md`) : le propriétaire désigne le texte officiel avant l'audit ; l'epic le tient, cette story le suit sans le rouvrir.
- `suites-naming-review` : touche les mêmes fichiers (panneau, titres des pistes) ; le partage est dit dans le contexte, l'ordre des commits se règle à la livraison.
