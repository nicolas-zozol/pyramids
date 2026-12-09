# Bande pmf : une tuile prérendue à la place des quatre bruits SVG

28 novembre 2026, écrit sur la version `1795860965-d11c` du canvas. Nicolas a accepté la décision OQ-SITEPERFORMANCE-1 de l'epic de performance du site. Ne change rien d'autre que ce qui est listé ici.

## Le problème

Dans `rb-compound.css`, partie 4, le `background-image` de `.rb-pmf` empile quatre SVG en data URI : rayures (520 × 900), grain (256 × 256), marbrure (500 × 500), taches (1200 × 800). Chacun contient un `feTurbulence`, dont le plus grand compte 6 octaves. Le navigateur calcule ce bruit sur le processeur à chaque fois qu'il peint la bande. Sur le site, la page RB Compound rame quand la bande apparaît.

Le site copie `rb-compound.css` tel quel : la correction se fait dans le canvas.

## Ce qui change

1. Les quatre `url("data:image/svg+xml…")` sont remplacés par une seule image prérendue en webp, d'un aspect aussi proche que possible du rendu actuel : rayures, grain, marbrure et taches.
2. La tuile reste noire sur fond transparent. Le rouge reste `background-color: var(--pmf-red)`, qui s'affiche aussi pendant que l'image charge.
3. Elle se répète sans couture, et aucune répétition ne doit se voir sur une bande de 1280 px de large.
4. Elle doit être aussi légère que possible : donne son poids.
5. Le fichier va dans `project/assets/`, et `rb-compound.css` y renvoie par un chemin relatif à lui-même, par exemple `url("assets/pmf-dirt.webp")`.
6. Les contrastes du commentaire de la partie 4 doivent tenir : paper sur le rouge nu à 6.2:1, et environ 7.3:1 sur la moyenne de la bande. Mets à jour ce commentaire, qui parle aujourd'hui de bruit SVG.

## Ce qui ne change pas

- La mise en page de la bande, ses textes et ses rubans `::before` et `::after`.
- La mascotte `niktux-gangster.webp`, traitée ailleurs dans l'epic.
- Toutes les autres règles de `rb-compound.css`.

## Retour attendu

- Une passation `prompt-code-pmf-background-2026-11-28.md` pour Claude Code, avec la version du canvas, le nom et le poids de la tuile.
- Le journal des passations à jour, empreintes comprises.
- Ce qui se voit de différent sur la bande, s'il y a une différence.
