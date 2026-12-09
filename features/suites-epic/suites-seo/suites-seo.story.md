---
lastUpdate: '2026-12-06'
feature: suites-seo
infix: SUITESSEO
status: ACTIVE
dependsOn: suites-naming-review, suites-programme-review, math-seo
---

# Story : Le jeu des suites référencé, indexable et sans police tierce

## Story

En tant qu'éditeur de robusta.build, je veux que la page `/math/suites/` porte un texte indexable, une tête complète, des polices autohébergées, et figure dans le sitemap de `/math` et dans la home Robusta Math, afin qu'un élève de première trouve le jeu par une recherche et que la page amène des visiteurs vers robusta.build.

## Contexte & objectif

Importé par `suites-import`, le jeu est un canvas : une page presque sans texte, en `noindex` (OQ-SUITESIMPORT-1), qui charge ses trois polices chez Google. `suites-naming-review` en retire les noms de jeux existants et `suites-programme-review` corrige le panneau « programme » ; cette story rend la page publique une fois ces deux relectures livrées. Elle suit OQ-SUITESALBUM-4 : une seule page, avec un texte indexable (titre, description, liste des 10 pistes, extraits du programme), pas d'URL par piste ; et OQ-SUITESALBUM-5 : polices autohébergées.

`math-seo` donne à `/math` un sitemap à sa racine, produit par la build pour toutes les pages publiées, sans hreflang pour une page d'une seule langue, et un interrupteur d'indexation propre à la production (OQ-MATHSEO-3). Cette story ajoute le jeu à cette chaîne et ne crée aucun générateur ; le `noindex` posé par l'import devient l'interrupteur de `math-seo`, il n'est pas simplement effacé : la recette reste fermée. Le `robots.txt` de robusta.build nomme déjà `/math/sitemap.xml` (OQ-MATHSEO-1) : rien à y changer.

Le texte indexable ne s'invente pas. La liste des 10 pistes reprend les noms que `suites-naming-review` a arrêtés, jamais les anciens noms de jeux ; les extraits du programme sont les notions du panneau « programme » corrigé par `suites-programme-review`. Titre, description et aperçu de partage de la page sont arbitrés dans OQ-SUITESSEO-1. La carte de la home vient du handoff Claude Design de `robusta-math-home` (AC-MATHHOME-4, Gap-MATHHOME-1) : sans handoff, pas de carte, et aucun texte n'est écrit à sa place.

## Ce que la story fixe

- Une page, `/math/suites/`, en français, `lang="fr"`, sans hreflang ni dossier de langue (décision de l'epic).
- Le texte indexable est dans le HTML construit, lisible sans script, et sa source est celle du jeu : noms des pistes et notions du panneau lus à la build, pas recopiés. Renommer une piste ou corriger le panneau le change aussi dans la page.
- Les polices (Lexend, Metal Mania, Press Start 2P, licence OFL) sont des fichiers du dépôt servis avec la page, licences à côté ; le jeu ne contacte plus Google Fonts (OQ-SUITESALBUM-5).
- Les données structurées suivent OQ-MATHSEO-2 : `WebApplication` et `BreadcrumbList`, chaque champ affiché par la page.

## Acceptance Criteria

- AC-SUITESSEO-1 : Given la page construite, When on la lit sans script, Then elle contient un titre, une description, la liste des 10 pistes avec leur nom actuel dans le jeu et un extrait du programme (les notions du panneau corrigé), visibles du joueur et non masqués (OQ-SUITESSEO-2) ; Given un nom de piste ou une notion changée dans le jeu, Then la page change avec lui, et un test échoue sinon.
- AC-SUITESSEO-2 : Given la liste fermée des noms de jeux de `suites-naming-review` (AC-SUITESNAMING-1), When on lit tout ce que la page expose (texte, titre, description, aperçu de partage, données structurées, `alt`), Then aucun n'y figure ; un nom réintroduit fait échouer un test en nommant l'endroit.
- AC-SUITESSEO-3 : Given la tête de `/math/suites/`, When on la lit, Then elle porte un titre et une description uniques dans `/math`, un canonical vers `https://www.robusta.build/math/suites/` (barre finale), les balises Open Graph et de carte de partage, et aucun hreflang ; l'audit de `math-seo` (AC-MATHSEO-2) passe, page et entrée de sitemap se déclarant l'une l'autre ; elle porte aussi un `WebApplication` (nom, URL, `inLanguage` `fr`, `EducationalApplication`, gratuit) et un `BreadcrumbList` `Robusta Math › <nom du jeu>` en données structurées, tous champs affichés par la page.
- AC-SUITESSEO-4 : Given une page et son jeu chargés avec le réseau coupé hors du site, When on joue, Then aucune requête ne part vers `fonts.googleapis.com` ni `fonts.gstatic.com`, les trois polices viennent de `/math/suites/` et leur licence est dans le dépôt ; Given une police en 404, Then le jeu reste jouable avec la police de repli.
- AC-SUITESSEO-5 : Given la build de production et celle de la recette, When on lit la page, Then la production déclare `index, follow` et liste `/math/suites/` dans `/math/sitemap.xml` par le générateur de `math-seo`, sans le modifier ; la recette garde `noindex, nofollow` et n'y figure pas ; `netlify.toml`, le site v2 et son `robots.txt` sont inchangés.
- AC-SUITESSEO-6 : Given la home Robusta Math et le handoff Claude Design, When la page `/math/suites/` répond en 200, Then la home porte une carte vers `/math/suites/` dont texte et visuel sont ceux du handoff ; Given un handoff sans cette carte, Then la home reste sans carte et le rapport de port le dit.
- AC-SUITESSEO-7 : Given les cas limites, When ils sont rejoués, Then la page sans JavaScript montre toujours son texte ; une adresse sous `/math/suites/` hors des mp3 et des polices reste en 404 ; une page hors production ne s'ouvre jamais à l'indexation ; la sauvegarde `nplus1-album1-v2` et le parcours de fumée de `suites-import` restent verts ; un texte de page plus long que prévu ne déborde ni ne recouvre le jeu sur un téléphone étroit.

## Boundaries

Aucune API de bibliothèque ne change. Un seul bloc, l'adresse publique des pages.

### HTTP API of app `games` — modified

- `GET /math/suites/` : la même page, tête complète et texte indexable ; `robots` suit l'interrupteur de `math-seo` à la place du `noindex` fixe de l'import.
- `GET /math/suites/fonts/<id>.woff2` — new : `<id>` parmi `lexend`, `metal-mania`, `press-start-2p`.
- `GET /math/sitemap.xml` : gagne l'entrée `/math/suites/`, sans `xhtml:link`.
- `GET /math/` : gagne la carte du jeu des suites.
- `GET /math/suites/music/<id>.mp3`, `/math/symetries/…` : inchangés.

## Open Questions & Gaps

### Open Questions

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

- OQ-SUITESSEO-3: Les trois polices sont-elles des fichiers servis à côté de la page, ou intégrées en base64 dans `index.html` ?
- Proposition: des fichiers `woff2` sous `/math/suites/fonts/`, comme les mp3.
- Rationale: options interchangeables ; un fichier se met en cache à part et garde `index.html` léger (OQ-SUITESALBUM-6 vaut pour JS et CSS).
- Rloq: false
- Resolution: lgtm (storyman)

## Documentation updates

- change `apps/games/suites/suites.archi.md` — why: le texte indexable et sa source, la tête, les polices autohébergées et leurs licences.
- change `apps/games/games.archi.md` et `apps/games/README.md` — why: la section SEO de l'app compte le jeu des suites (sitemap, interrupteur d'indexation).
- change `suites.epic.md` — why: Fait et Boundaries (`/math/suites/fonts/`) ; `epicman update`.

## Dependencies

- `suites-naming-review` : les noms des pistes et la liste fermée des noms de jeux ; elle laisse `noindex` à cette story (OQ-SUITESIMPORT-1).
- `suites-programme-review` : le panneau « programme » corrigé, dont les extraits indexables ; sans lui, le texte public ne serait pas fiable.
- `math-seo` : le sitemap de `/math`, l'audit, l'interrupteur d'indexation, les hreflang absents d'une page d'une langue (OQ-MATHSEO-1, 2 et 3).
- `robusta-math-home` : la home qui reçoit la carte ; Gap-MATHHOME-1 pour le handoff.
- OQ-SUITESALBUM-4 et 5, OQ-SUITESIMPORT-1 : suivies sans être rouvertes.
