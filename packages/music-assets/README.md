# music-assets

Musiques du jeu **N+1 · Album Récurrence** (jeu de maths K-pop métal en pixel art), préparées pour le web mobile.

## Organisation

```
music-assets/
├── rock-8bits/              SOURCES telles que téléchargées (WAV, FLAC, OGG). Ne pas modifier.
│   └── CREDITS.TXT          export brut d'OpenGameArt
├── sources.json             catalogue : fichier source → id, titre, auteur, licence, usage dans le jeu
├── scripts/build.py         pipeline source → MP3 pour le jeu
├── dist/rock-8bits/         SORTIE : les .mp3 à embarquer + manifest.json
├── CREDITS.md               crédits lisibles
└── README.md
```

La règle : on ne touche jamais aux sources. Tout ce qui est dans `dist/` se régénère avec une commande.

## Reconstruire

Prérequis : `ffmpeg` compilé avec `libmp3lame` (macOS : `brew install ffmpeg`) et `python3`.

```bash
python3 scripts/build.py                        # tout reconstruire (~3 min)
python3 scripts/build.py --only alison-night    # un seul morceau
python3 scripts/build.py --quality 2            # plus léger (~190 kb/s) si besoin
```

## Ajouter un morceau

1. Déposer le fichier, dans n'importe quel format, dans `rock-8bits/`.
2. Ajouter une entrée dans `sources.json` : `id` en kebab-case, `file`, `title`, `author`, `url`, `license`, `use`.
3. Lancer `python3 scripts/build.py --only <id>`.
4. Copier `dist/rock-8bits/<id>.mp3` dans le dossier `music/` du jeu et l'ajouter aux playlists (voir plus bas).

## Ce que fait le pipeline, et pourquoi

| Étape | Réglage | Pourquoi |
|---|---|---|
| Silence de début | coupé sous −70 dBFS | la musique démarre tout de suite quand on change de section |
| Volume perçu | 2 passes `loudnorm`, cible **−14 LUFS**, crête vraie **−1 dBTP**, gain linéaire | les sources allaient de −21 à −10 LUFS ; sans ça, certains morceaux écrasent les bruitages et d'autres sont inaudibles |
| Format | **MP3 LAME VBR V0** (~245 kb/s), 44,1 kHz stéréo | le seul format compressé lu partout, iPhone compris. Ogg/Opus reste inégal sur Safari, et l'AAC de ffmpeg est moins bon que LAME |
| Qualité | V0, la meilleure en VBR | le son compte plus que les images : on accepte ~26 Mo pour tout le pack |
| Tags | titre, auteur, licence dans l'ID3 | traçabilité si un fichier circule seul |

`manifest.json` garde pour chaque fichier la durée, le poids, le sha256 et le volume avant et après (LUFS et crête vraie), ce qui permet de vérifier un build.

Un réencodage de fichiers déjà compressés (les sources `.ogg`) perd un peu. En V0 ce n'est pas audible, mais si une version WAV ou FLAC d'un morceau existe, c'est elle qu'il faut mettre dans `rock-8bits/`.

## Le pack actuel (25.7 Mo)

| Fichier | Titre | Auteur | Licence | Durée | Poids | LUFS avant → après | Usage prévu |
|---|---|---|---|---|---|---|---|
| `boss-battle-6-metal.mp3` | Boss Battle #6 Metal | nene | CC0 | 52 s | 1.8 Mo | -18.5 → -14.0 | Boss final (M. WON) |
| `last-stand-lets-go.mp3` | Last Stand Lets Go | Noah Cedeno aka "Peachtea" (You're Perfect Studio) | CC0 (aussi CC-BY 4.0 / OGA-BY 3.0) | 93 s | 2.9 Mo | -13.9 → -14.0 | Menu, titre, générique |
| `bit-forest-dark.mp3` | Bit Forest dark | bertsz | CC0 | 60 s | 2.1 Mo | -12.3 → -14.0 | Ambiances sombres (Cancel, Objection, Coffre) |
| `chiptuned-rock.mp3` | Ciptuned Rock tune | bertsz | CC0 | 138 s | 4.5 Mo | -12.6 → -14.0 | Jeux d'arcade 8-bit (Snake, Jetpack, Invaders) |
| `alison-night.mp3` | Alison Night | Fupi | CC0 | 200 s | 3.8 Mo | -12.2 → -14.1 | Jeux de réflexion (2048, Coffre) |
| `i-am-not-trash.mp3` | I am not Trash, or am I? | Centurion_of_war | CC0 | 64 s | 2.1 Mo | -21.3 → -14.0 | Blocus (les poubelles !) |
| `rb-rock-fusion.mp3` | R&B Rock Fusion Song! | Lukarikid | CC0 | 184 s | 5.9 Mo | -10.4 → -14.0 | Fan Clicker, Objection |
| `extraterrestrial-trials.mp3` | Extraterrestrial Trials (7DaysofVGM Free Asset Pack) | LemonheadVGM | CC0 | 79 s | 2.6 Mo | -15.0 → -14.0 | Ghost Invaders, Jetpack, 2048 |

## Utilisation dans le jeu

- Les MP3 sont publiés à côté de `index.html`, dans `music/`.
- Ils ne sont chargés qu'au moment où un jeu en a besoin (lecture en streaming, pas de téléchargement de tout le pack).
- Ils passent par la Web Audio API, branchés sur le même bus que la musique générée : le bouton ♪ les coupe aussi, et l'iPhone respecte le volume.
- Chaque jeu a une playlist de 4 entrées, qui alterne vrais morceaux et musique générée. On change d'entrée à chaque section (mur, suite, vague…), et à la fin d'un morceau on passe au suivant.
- Le piano (Studio) n'a pas de musique de fond : c'est le joueur qui fait la musique.

### Playlists actuelles (dans `p1.js` du jeu, constante `PL`)

| Track | Jeu | Section 1 | Section 2 | Section 3 | Section 4 |
|---|---|---|---|---|---|
| 1 | Blocus | i-am-not-trash | généré | chiptuned-rock | généré |
| 2 | Tour Bus (Snake) | chiptuned-rock | généré | last-stand-lets-go | généré |
| 3 | Fusion (2048) | alison-night | généré | extraterrestrial-trials | généré |
| 4 | Studio (piano) | — | — | — | — |
| 5 | Jetpack | extraterrestrial-trials | généré | chiptuned-rock | généré |
| 6 | Objection | bit-forest-dark | généré | rb-rock-fusion | généré |
| 7 | Fan Clicker | rb-rock-fusion | généré | last-stand-lets-go | généré |
| 8 | Le Coffre | alison-night | généré | bit-forest-dark | généré |
| 9 | Cancel (Python) | bit-forest-dark | généré | i-am-not-trash | généré |
| 10 | Ghost Invaders | extraterrestrial-trials | généré | chiptuned-rock | généré |
| — | Menu / boss M. WON | last-stand-lets-go | boss-battle-6-metal | | |

Niveau dans le jeu : gain `FXV = 0.7` sur le bus musique, réglé pour que les MP3 (normalisés à −14 LUFS) sonnent au même niveau que la musique générée. Si un fichier manque ou ne se charge pas, le jeu bascule tout seul sur de la musique générée.

## Git

Les sources pèsent ~130 Mo (WAV et FLAC). Pour ne pas alourdir le dépôt, deux options : Git LFS pour `rock-8bits/`, ou ignorer `rock-8bits/` et ne versionner que `sources.json`, `scripts/`, `dist/` et les crédits.
