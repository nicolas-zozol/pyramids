En attente : réponse de Claude Design, puis recopie (css-js-weight).

# Découpe de rb-compound.css en deux feuilles

28 novembre 2026, écrit sur la version `1795867022-5419` du canvas, celle qui porte la tuile pmf. Le code est la référence pour ce qui suit. Nicolas a validé la découpe dans la story css-js-weight de l'epic de performance du site. Ne change rien d'autre que ce qui est listé ici.

## Le problème

La route racine du site lie `rb-compound.css` (92 KB à la source) à toutes les pages : articles, listings et page 404 comprises. Ces pages n'utilisent presque rien de la feuille, et elle bloque leur rendu. La mesure confirme que le CSS bloquant coûte environ 750 ms de FCP.

Le budget de 90 en score mobile est atteint depuis les dernières stories (90 à 93 sur les trois Locales). La découpe ne vise donc plus ce score : elle vise le poids des articles, des listings et de la page 404.

Le site copie les feuilles du canvas telles quelles : la découpe se fait dans le canvas.

## Ce qui change

1. `rb-compound.css` se coupe en deux feuilles dans le même dossier, `project/` : `rb-compound.css`, commune, et `rb-compound-sections.css`, nouvelle.
2. `rb-compound.css` garde tout ce que rend une page autre que la Landing page et la page de RB Compound :
   - les 11 classes de l'en-tête et du pied de page : `rb-compound`, `rb-keep`, `rb-lang`, `rb-langs`, `rb-logo`, `rb-logo-mark`, `rb-logo-word`, `rb-nav`, `rb-nav-links`, `rb-sec`, `rb-sr` ;
   - les `.sk-*` que le code rend hors de la Landing page et de la page de RB Compound, relevés par grep le 28 novembre 2026 : `sk-btn`, `sk-btn--primary`, `sk-heart`, `sk-lang`, `sk-lang--fr` et `sk-lang--es`, `sk-console`, `sk-tag`, ainsi que les règles de `rb-compound.css` qui touchent `sk-article`, `sk-article-meta`, `sk-article-wide`, `sk-box`, `sk-notes-preview`, `sk-site-header` et `sk-site-footer`, s'il y en a ;
   - leurs règles responsives de la partie 3.
3. `rb-compound-sections.css` porte le reste des parties 2 et 3 (les sections des deux pages et leurs règles responsives) et toute la partie 4, la bande pmf.
4. Le canvas charge `rb-compound.css` puis `rb-compound-sections.css`, dans cet ordre.
5. Chaque feuille garde un en-tête de commentaire qui dit ce qu'elle porte et sa version.

## Règles de la découpe

- Chaque règle déménage telle quelle : aucune valeur, aucun sélecteur, aucune déclaration ne change.
- La tuile reste `url("assets/pmf-dirt.webp")` : les deux feuilles sont dans le même dossier, et le chemin relatif ne bouge pas.
- La cascade des deux pages reste celle de la feuille actuelle : la commune d'abord, celle de sections ensuite. Signale toute règle dont le déplacement change la cascade (même spécificité, ordre inversé, règle de la commune qui surcharge une règle de sections ou l'inverse).
- Une règle utilisée par les deux familles de pages va dans la commune.
- Une règle dont tu doutes va dans la commune : mieux vaut une commune trop grosse qu'une page d'article sans style.

## Ce qui ne change pas

- Le balisage des pages du canvas et leurs textes.
- La tuile `pmf-dirt.webp` et la bande pmf, déplacée sans modification.
- `sketch.css` du design system, qui reste entière.
- Les tokens.

## Retour attendu

- Une passation `prompt-code-css-split-<date>.md` pour Claude Code, avec la version du canvas et la liste des règles de chaque feuille par partie.
- Le journal des passations à jour, avec l'empreinte SHA-256 de chacune des deux feuilles.
- Les règles dont le déplacement change la cascade, s'il y en a, et ce qui se voit de différent sur une page, s'il y a une différence.
