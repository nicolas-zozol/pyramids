---
lastUpdate: '2026-12-06'
epic: suites-epic
infix: SUITESALBUM
version: POC
dependsOn: games-package
module: games
---

# Epic : N+1 — Album Récurrence, le jeu des suites dans pyramids

## Epic

En tant qu'éditeur de robusta.build, je veux importer le jeu des suites (N+1 — Album Récurrence) dans `apps/games`, derrière `/math/suites/`, sur le socle de l'epic `math-epic`, afin qu'un élève de première trouve un jeu soigné, jouable et fidèle au programme, et que sa page attire des visiteurs vers robusta.build.

Cette epic vient après `math-epic` (OQ-ROBUSTAMATH-1 à 6 y sont suivies, jamais rouvertes) : elle attend `games-package`, le dernier élément du socle que le jeu consomme.

## Contexte & architecture cible

Constat au 2026-12-06 :

- Un artefact claude.ai, « N+1 — Album Récurrence » : un `index.html` de 187 Ko, français seul (`<html lang="fr">`), JS vanilla, sans test. Sauvegarde dans `localStorage` sous la clé `nplus1-album1-v2`. Pixel art dessiné au canvas (sprites 18×28, scènes 256×144).
- Un album de 10 pistes, chacune un mini-jeu sur les suites, plus une finale à deux joueurs sur un téléphone. Mini-jeux : Blocus, Snake, 2048, Piano Tiles, Flappy, Fan Clicker, Wordle des suites, Ghost Invaders, Objection ! (démonstrations), Cancel (Python), Duo des infinis. Un mini-interpréteur Python couvre le sous-ensemble du programme.
- Musique : un moteur génératif Web Audio (15 morceaux, 11 styles) et 8 mp3 lus depuis `music/` (≈ 26 Mo, pack rock-8bits d'OpenGameArt). Ces 8 mp3 sont ceux de `packages/music-assets/dist/rock-8bits/`, qui devient `packages/assets` dans `math-epic`.
- Des mini-jeux sont modélisés sur des jeux connus (commentaires du code : Tower Bloxx, Snake, 2048, Piano Tiles, Flappy Bird, Wordle, Space Invaders ; le panneau « programme » du jeu en cite aussi dans son texte visible, avec Ace Attorney et Cookie Clicker).
- Le jeu charge des polices depuis Google Fonts (Lexend, Metal Mania, Press Start 2P) et fait lire des ad-libs en anglais par `speechSynthesis`.

Cible : le jeu est un dossier de `apps/games`, servi sous `/math/suites/` par le même chemin que symetries (proxy Netlify, machine Robusta), sur `packages/games` et `packages/assets`.

```
  app games
  /math/suites/ (fr seul)
     │                │
     │ library        │ library
     ↓                ↓
  module games     module assets
  (traduction,     (8 mp3, crédits)
   audio, stockage)
```

## Stories de l'epic

Aucune story écrite : voir À faire.

## Boundaries

```
  app games [modified: suites-import, suites-seo]
     │                │
     │ library        │ library
     ↓                ↓
  module games     module assets
  [modified: suites-on-games-package]  [modified: suites-import]
```

### library API of module `assets` — modified

Client code: app `games`. Les 8 mp3 de l'album sont lus par leur identifiant du catalogue, jamais copiés dans le jeu (OQ-ROBUSTAMATH-6). Aucun type nouveau : `AssetCatalog.trackPath(id)` de `math-epic` suffit.

```ts
// ids lus par suites : alison-night, bit-forest-dark, boss-battle-6-metal,
// chiptuned-rock, extraterrestrial-trials, i-am-not-trash,
// last-stand-lets-go, rb-rock-fusion
const path = catalog.trackPath('boss-battle-6-metal');
```

### HTTP API of app `games` — modified

- `/math/suites/` : le jeu, une seule page en français, `lang="fr"`, sans hreflang.
- Les mp3 sont servis sous `/math/suites/music/`, chemin d'aujourd'hui du jeu.

## Fait

Rien de livré.

## À faire

- story à écrire : `suites-import` — le jeu dans `apps/games/suites` : l'`index.html` de l'artefact, ses mp3 pris dans `packages/assets`, la sauvegarde et la clé `nplus1-album1-v2` inchangées, parcours de fumée (une partie par piste) verts, mise en ligne sous `/math/suites/`, après `games-package`
- story à écrire : `suites-on-games-package` — le jeu consomme `packages/games` (traduction, bus audio, stockage) à la place de ses copies locales, après `suites-import`
- story à écrire : `suites-naming-review` — noms et apparences des mini-jeux visibles du public, selon OQ-SUITESALBUM-2, après `suites-import`
- story à écrire : `suites-programme-review` — audit piste par piste contre le programme de première, ad-libs anglais compris, corrections, selon OQ-SUITESALBUM-3, après `suites-import`
- story à écrire : `suites-seo` — texte indexable, meta, canonical, Open Graph, données structurées, polices autohébergées, entrée dans la home et le sitemap de `/math`, après `suites-naming-review` et `math-seo`

## Décisions structurantes

- 2026-12-06 — Le jeu est servi sous `/math/suites/`, en français seul, `lang="fr"`, sans hreflang ni dossier de langue. Pourquoi : `math-epic` fixe `/math/<jeu>/` et dit que les suites seront en français seul ; le programme visé est français.
- 2026-12-06 — Le moteur musical génératif, les sprites, les scènes et l'interpréteur Python restent dans `apps/games/suites`. Pourquoi : un seul jeu les utilise (BR-PYRAMID-12, OQ-ROBUSTAMATH-5). Ils migrent vers `packages/games` le jour où un deuxième jeu les lit.
- 2026-12-06 — Les 8 mp3 viennent de `packages/assets`, jamais d'une copie dans le jeu ; leurs crédits y vivent et le jeu les affiche. Pourquoi : OQ-ROBUSTAMATH-6, une seule source des sons et de leurs licences.
- 2026-12-06 — Hébergement, déploiement et home suivent les Propositions de OQ-ROBUSTAMATH-1 et 2 : machine Robusta derrière le proxy actuel, `apps/games` déployée par script depuis pyramids. Pourquoi : `/math/*` reste un seul bloc.
- 2026-12-06 — La clé `localStorage` `nplus1-album1-v2` ne change pas. Pourquoi : les progressions déjà enregistrées survivent ; elle ne heurte pas celle de symetries, sur la même origine.
- 2026-12-06 — Le jeu est importé tel quel d'abord ; relecture des noms, du programme et du SEO viennent après, en stories à part. Pourquoi : la migration ne change pas le jeu, comme pour symetries.

## Open Questions & Gaps

### Open Questions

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

- OQ-SUITESALBUM-5: D'où viennent les polices du jeu : Google Fonts, ou fichiers autohébergés ?
- Proposition: autohébergées dans le jeu (Lexend, Metal Mania et Press Start 2P sont sous licence OFL).
- Rationale: pas de requête vers un tiers sur une page publique, et le jeu marche hors ligne.
- Rloq: false
- Resolution: lgtm (epicman)

- OQ-SUITESALBUM-6: Les pages publiées gardent-elles le fichier unique de l'artefact, ou chargent-elles des fichiers JS et CSS ?
- Proposition: un seul `index.html` (JS et CSS en ligne, produit par esbuild) avec les mp3 à côté, comme aujourd'hui.
- Rationale: OQ-ROBUSTAMATH-4 laisse les suites décider ; ce choix garde l'export vers l'artefact possible sans rien coûter de plus.
- Rloq: false
- Resolution: lgtm (epicman)

## Hors scope

- La traduction du jeu : il reste en français seul.
- Une refonte de l'apparence ou des règles du jeu, hors les corrections des stories de relecture.
- Un second album ou de nouvelles pistes.
- Les concepts partagés avec symetries, extraits par `math-epic` dans `packages/games`.
- L'artefact claude.ai d'origine : lu, jamais modifié.
