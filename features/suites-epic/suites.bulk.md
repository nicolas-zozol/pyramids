# Epic SUITESALBUM

**Last update:** 2026-12-06
**Epic:** suites

11 entries across 6 documents: 1 gap, 10 open questions.
0 filled Resolutions ready for `bulker resolve`, 11 pending.

### Epic OQ (suites.epic.md)

Open Questions:

- OQ-SUITESALBUM-1: Quelle est la source de vérité du jeu après l'import : le dépôt pyramids, ou l'artefact claude.ai que l'on continue d'éditer ?
- Proposition: le dépôt ; l'artefact est figé à l'import, plus édité, et le jeu évolue dans `apps/games/suites`.
- Rationale: deux sources de vérité divergeraient vite, et l'artefact n'a ni historique ni tests ; une page de l'artefact reste exportable depuis le build si on la veut.
- Rloq: true
- Resolution:

- OQ-SUITESALBUM-2: Que fait-on des noms et des apparences de jeux connus (Wordle, Space Invaders, Ace Attorney, Tower Bloxx…) visibles sur une page publique ?
- Proposition: aucun nom de jeu existant dans le texte visible, les titres ni les métadonnées ; les mini-jeux gardent leur mécanique, reçoivent un nom propre, et les visuels et la phrase « Objection ! » sont repris pour ne pas imiter un jeu précis ; les noms restent dans les commentaires du code.
- Rationale: une mécanique n'est pas protégée, mais un nom ou un habillage reconnaissable l'est parfois, et la page est faite pour être indexée.
- Rloq: true
- Resolution:

- OQ-SUITESALBUM-3: Le contenu des 10 pistes suit-il le programme de première (tronc commun), et qui en juge ?
- Proposition: import sans changement, puis un audit piste par piste contre le texte du BO que le propriétaire désigne ; chaque écart devient une correction du jeu dans `suites-programme-review`.
- Rationale: le panneau « programme » du jeu cite déjà suites arithmétiques et géométriques, taux d'évolution et Python, mais seul un humain sait quel texte officiel fait foi ; l'agent ne le devine pas.
- Rloq: true
- Resolution:

- OQ-SUITESALBUM-4: La page du jeu est-elle unique, ou chaque piste a-t-elle son URL pour le référencement ?
- Proposition: une page unique `/math/suites/`, avec un texte indexable (titre, description, liste des 10 pistes, extraits du programme) ; pas d'URL par piste.
- Rationale: un jeu en canvas offre peu de texte à indexer, mais dix URLs par piste multiplient les pages à tenir ; on les ajoute si le trafic le justifie.
- Rloq: true
- Resolution:

## Story SUITESIMPORT

### Story OQ (suites-import/suites-import.story.md)

Open Questions:

- OQ-SUITESIMPORT-1: La page est-elle mise en ligne avec `noindex` jusqu'à `suites-naming-review`, ou sans, avec les noms de jeux connus (Wordle, Space Invaders, Ace Attorney…) de l'artefact ?
- Proposition: avec `noindex`, sans lien depuis la home ni le sitemap ; `suites-seo` le retire.
- Rationale: OQ-SUITESALBUM-2 ne veut aucun nom de jeu existant sur une page indexable, et l'import ne change pas le jeu ; `noindex` ajouté par la build évite d'indexer ces noms en attendant, et coûte une ligne.
- Rloq: true
- Resolution:

## Story SUITESNAMING

### Story OQ (suites-naming-review/suites-naming-review.story.md)

Open Questions:

- OQ-SUITESNAMING-1: Qui choisit les nouveaux noms des pistes et les nouveaux visuels ?
- Proposition: l'utilisateur ; Claude Design seulement s'il le désigne, car CLAUDE.md n'a pas de section `## Claude Design`. L'agent applique ce qui est décidé et ne propose ni nom ni visuel.
- Rationale: ce sont des choix créatifs qui engagent l'identité du jeu ; OQ-SUITESALBUM-2 fixe la règle, pas le contenu.
- Rloq: true
- Resolution:

## Story SUITESONGAMES

### Story OQ (suites-on-games-package/suites-on-games-package.story.md)

Gaps:

- Gap-SUITESONGAMES-1: L'API du bus de `games-package` ne couvre pas le jeu (pas de fin de morceau, pas de lecture d'un seul morceau, pas de niveaux) : l'étend-on avant cette story ?
- Proposition: oui, `games-package` ajoute `play(id)`, `onTrackEnd(handler)` et `levels` (master 0,8, musique 0,5 ; le mp3 à 0,7 dans la voie musique), et fait fondre `stop()` sur 0,6 s ; le jeu garde sa liste.
- Rationale: la liste du jeu mêle mp3 et morceaux générés et change de morceau à chaque section ; `playlist(ids)` boucle une liste de mp3 et ne laisse pas le jeu choisir. Aucune de ces trois choses n'est propre aux suites : symetries peut les ignorer.
- Rloq: true
- Resolution:

Open Questions:

- OQ-SUITESONGAMES-2: Le bouton « sons » du jeu coupe tout, musique comprise ; le bus coupe effets et musique séparément : garde-t-on le comportement du jeu ?
- Proposition: oui, côté jeu : « sons » coupé coupe les deux canaux, « musique » ne touche que le canal musique ; la musique se rallume selon l'état de son bouton.
- Rationale: le joueur n'entend aucune différence ; aligner le jeu sur les canaux séparés changerait ce qu'il entend et ce que disent les boutons.
- Rloq: true
- Resolution:

## Story SUITESPROGRAMME

### Story OQ (suites-programme-review/suites-programme-review.story.md)

Open Questions:

- OQ-SUITESPROGRAMME-1: Les ad-libs lus en anglais par la synthèse vocale restent-ils sur une page française, ou passent-ils en français ?
- Proposition: en français (`fr-FR`), mêmes interjections courtes ; l'anglais disparaît de ce que le joueur entend.
- Rationale: la page est en `lang="fr"`, destinée à un élève de première ; une voix anglaise y surprend et se lit mal avec un lecteur d'écran.
- Rloq: true
- Resolution:

## Story SUITESSEO

### Story OQ (suites-seo/suites-seo.story.md)

Open Questions:

- OQ-SUITESSEO-1: Qui arrête le titre, la description et l'image d'aperçu de la page `/math/suites/` ?
- Proposition: l'éditeur les valide avant l'ouverture en production ; le code les tire du texte déjà visible du jeu (titre du jeu, notions du panneau), et l'image est une capture de l'écran menu, un fichier du dépôt.
- Rationale: c'est ce que le moteur et le partage affichent, donc un choix d'éditeur ; l'agent ne rédige rien que la page ne dise déjà.
- Rloq: true
- Resolution:

- OQ-SUITESSEO-2: Le texte indexable est-il visible du joueur, ou masqué hors de l'écran ?
- Proposition: visible, une section sous le jeu qui reprend les noms des pistes et les notions du programme, sans texte propre au SEO.
- Rationale: un texte masqué aux joueurs est lu par les moteurs comme du camouflage ; la section sert aussi l'élève et le lecteur d'écran.
- Rloq: true
- Resolution:
