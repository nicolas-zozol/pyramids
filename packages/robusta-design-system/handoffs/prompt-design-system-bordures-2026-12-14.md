# Bordures dessinées à la main : quatre traits par boîte, quatre dessins par côté, deux modes

Prompt pour la session du **Robusta Build Design System** (artefact `ba6c99aa-148b-4969-b3fa-df3634019de3`).
Écrit le 14 décembre 2026 par la session de design du site robusta.build, à la demande de Nicolas.
Le design system a été lu à la version `1797081922-61a0` (12 déc. 2026). S'il a changé depuis, relis les règles citées avant d'appliquer.

Trois fichiers accompagnent ce prompt :

| Fichier | Rôle | Taille | sha256 |
|---|---|---|---|
| `sk-edges.css` | le bloc CSS à insérer, tel quel | 16 511 octets, 107 lignes, 38 règles | `9b2a33d90a33926f49717b560ac9f537cf1c0202528a49c6abacd21fcb827035` |
| `gen_edges.py` | le script qui produit ce bloc | 11 164 octets | `28e3e1e5bfd01f7a5ad5c165a9e4616de973a7d8150cac99379203a4f906dc89` |
| `bordures-quatre-traits-avant-apres.png` | le rendu attendu : aujourd'hui, mode sketch, mode sérieux | 3844 × 2114 px | |

S'il te manque `sk-edges.css`, lance `python3 gen_edges.py` (il écrit `sk-edges.css`) et vérifie la somme. S'il te manque les deux, arrête-toi et demande-les : ne retape jamais un tracé.

## 1. Le problème

Nicolas voit trois défauts sur les panneaux à fond blanc, partout sur le site.

1. **Une cassure sur les côtés verticaux, surtout à gauche.** Le contour de `.sk-box` est un seul tracé (viewBox 100 × 100) étiré dans les deux sens. Trois de ses raccords ne sont pas tangents : à 30 % du côté gauche, à 80 % du côté droit, à 20 % du bas. L'étirement multiplie la pente d'un côté vertical par largeur ÷ hauteur, donc l'angle grandit avec la forme de la boîte : à gauche 8,9° dans un carré de 300 px, 25,8° à 560 × 190, 46,5° à 844 × 150. `.sk-callout` a le même défaut (10 à 20° sur le côté droit, 15 à 25° près du coin bas gauche). Boutons, tags, champs et console n'ont que leurs quatre coins : ils ne sont pas concernés.
2. **Des bordures trop uniformes.** Toutes les boîtes portent le même tracé.
3. **Pas de mode « sérieux »**, avec des lignes plus droites.

## 2. La décision de Nicolas

> « 4 types de bordures différentes côté gauche, 4 côté droite, en haut, en bas […] 4 traits différents en mode pas sérieux, 4 traits légèrement différents en mode sérieux pour chacune des bordures. » Et : « il faudrait que ce soit dans le design system ».

Donc 16 dessins par mode, 32 en tout, et un moyen de passer d'un mode à l'autre.

## 3. Le mécanisme (ce que contient `sk-edges.css`)

Le contour d'une boîte n'est plus un tracé fermé : ce sont **quatre traits de plume, un par côté**, posés comme quatre calques de `background-image` sur le `::before` de la boîte.

- Chaque trait vit dans une **bande** le long de son côté. Son dessin (240 × 12 unités) n'est étiré que dans le sens de sa longueur : l'ondulation reste en pixels quelle que soit la taille de la boîte, et aucun raccord ne peut s'ouvrir (un `Q` puis une chaîne de `T`, tangents par construction).
- La plume passe au milieu de la bande. Les traits dépassent un peu les coins (1 px pour une bande de 12 px) et leurs extrémités sont tenues près du milieu : deux traits se croisent toujours.
- `.sk-sticker` garde son fond et son tampon : le contour reste un `background-image` sur `::before`, écrit en propriétés longues (un masque couperait le fond).

| Nom | Ce que c'est |
|---|---|
| `--sk-edge-t-1` … `--sk-edge-t-4`, puis `-r-`, `-b-`, `-l-` | les 16 dessins : quatre par côté (haut, droite, bas, gauche). Déclarés sur `:root`, redéfinis par le mode. |
| `data-sk-mode="serious"` | sur `<html>` ou sur n'importe quel bloc : les 16 dessins deviennent ceux d'une main plus sûre (mêmes graines, donc mêmes traits en plus calme). |
| `data-sk-mode="sketch"` | rétablit le mode par défaut à l'intérieur d'un bloc sérieux. |
| `--sk-edge-t`, `--sk-edge-r`, `--sk-edge-b`, `--sk-edge-l` | le dessin que prend chaque côté d'une boîte. |
| `.sk-edge-t-1` … `.sk-edge-l-4` | 16 classes pour choisir un dessin à la main, côté par côté. Elles suivent le mode. |
| `--sk-edge-size` | la largeur de la bande : `--edge-lg` pour `.sk-box`, `--edge-md` pour `.sk-callout`. |
| `.sk-edge-sm`, `.sk-edge-md`, `.sk-edge-lg` | pour choisir la bande à la main. Une bande plus étroite tient le trait plus près du bord et ondule moins. |

Sans aucune classe, les boîtes voisines ne se ressemblent pas : le haut et le bas tournent toutes les 4 boîtes (comptées depuis la première), la gauche et la droite toutes les 5 (comptées depuis la dernière). Une boîte seule dans son parent (une carte dans un `<li>`) prend son tour de ce parent.

```html
<html data-sk-mode="serious">                               <!-- toute la page -->
<section data-sk-mode="serious"> … </section>               <!-- un bloc -->
<div class="sk-box sk-edge-t-3 sk-edge-l-2"> … </div>       <!-- haut et gauche choisis à la main -->
<span class="sk-callout sk-edge-sm">label</span>            <!-- petite étiquette : bande étroite -->
```

Le design system reste du CSS simple. Le site utilise Tailwind 4, mais seulement pour donner des alias aux jetons : il n'a rien à ajouter pour ce lot.

## 4. Ce que tu changes

### 4.1 Les deux feuilles : `project/sketch.css` et `project/components/bundle.css`

Elles portent les mêmes règles. Fais la même modification dans les deux.

1. Supprime la règle `.sk-box::before { … }` (son `background-image` contient le tracé `M2,3 Q15,1.5 30,2.2 T60,2.5 …`).
2. Supprime la règle `.sk-callout::before { … }` (tracé `M5,8 Q40,3 100,5 T195,8 …`).
3. Insère le contenu de `sk-edges.css`, octet pour octet, juste après la règle `.sk-callout { … }`. Par script, pas à la main.
4. Mets à jour les commentaires voisins devenus faux : l'en-tête « rough box » (`wobbly border drawn with svg`), le commentaire de `.sk-box` (`the "border" is an svg in ::before`), le titre `callout / speech bubble`. Le commentaire du sticker (`with .sk-box, ::before carries the outline as well`) reste vrai.

Rien d'autre ne change dans ces feuilles. Chacune grossit de 15 349 octets avant la retouche des commentaires (environ 2,7 Ko une fois compressée).

### 4.2 Trois jetons de longueur

Dans `tokens.json`, à côté de `stroke-thin` (famille `stroke`, ou celle que ton type impose), puis dans `tokens.css` et `api/tokens.md` comme ton type le demande :

| Jeton | Valeur | Usage (à reformuler à ta façon) |
|---|---|---|
| `edge-sm` | `6px` | The band of a hand-drawn edge on a label, a chip or any box under about 40px tall (`.sk-edge-sm`): the pen line runs 3px from the side. |
| `edge-md` | `8px` | The band of a hand-drawn edge on a callout (`.sk-callout`, `.sk-edge-md`): the pen line runs 4px from the side. |
| `edge-lg` | `12px` | The band of a hand-drawn edge on a panel (`.sk-box`, `.sk-edge-lg`): the pen line runs 6px from the side. A wider band wobbles more. |

Le bloc lit ces jetons avec une valeur de repli (`var(--edge-lg, 12px)`). C'est voulu : une page qui charge la nouvelle feuille avec un ancien fichier de jetons garde ses contours. Les 32 dessins, eux, ne sont pas des jetons de `tokens.json` (un `url()` n'en est pas une valeur) : ils restent dans les feuilles.

### 4.3 Le README et les fiches des composants

- `README.md`, section « borders & "shadows" » : le point « borders are wobbly SVG paths » décrit l'ancien contour. À dire à la place, avec tes mots :
  - a panel (`.sk-box`) or a callout (`.sk-callout`) is outlined by four strokes of the pen, one per side, that cross at the corners; buttons, tags and inputs keep a single closed outline;
  - each side has four drawings; boxes side by side take them in turn, and `.sk-edge-t-1` … `.sk-edge-l-4` pick one by hand;
  - two modes: sketch, the default, and serious, the same strokes from a steadier hand, with `data-sk-mode="serious"` on the page or on a block;
  - the band (`edge-sm`, `edge-md`, `edge-lg`) sets how far the line sits from the side and how much it wobbles;
  - never stretch a hand-drawn outline in both directions: on a wide, low box its bends turn into kinks.
- `README.md`, « Tokens, stylesheets and files » : citer les trois jetons et la fiche Edges.
- « ruler-perfect alignment everywhere » reste un interdit : le mode sérieux n'est pas tracé à la règle.
- `components/Card/README.md` : le contour est fait de quatre traits ; dire quand prendre `.sk-edge-md`.
- `components/Callouts/README.md` : « wobbly speech-bubble outline » n'est plus vrai, l'encart prend le même contour à quatre traits que la carte, sur une bande de 8 px.
- `components/Stickers/README.md` : « add `.sk-box` for the wobbly border » reste vrai ; vérifier le reste.

### 4.4 Une fiche « Edges » (groupe Components)

`components/Edges/README.md` et `components/Edges/preview.html`. Point de départ essayé ici avec les feuilles modifiées (700 × 380 px), à adapter à tes conventions :

```html
<!-- @dsCard group="Components" height=380 subtitle="four strokes per box · four drawings per side · sketch and serious" page -->
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Edges</title>
<style>
  body { margin: 0; padding: 24px 28px; }
  .lead { color: var(--ink-mute); margin: 0 0 8px; }
  .four { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 20px; }
  .four > .sk-box { box-sizing: border-box; min-height: 68px; padding: 12px 16px; }
  .line { display: flex; flex-wrap: wrap; align-items: center; gap: 16px; }
</style>
</head>
<body>
<p class="caption lead">sketch, the default · the four drawings of each side</p>
<div class="four">
  <div class="sk-box sk-edge-t-1 sk-edge-r-1 sk-edge-b-1 sk-edge-l-1">1</div>
  <div class="sk-box sk-edge-t-2 sk-edge-r-2 sk-edge-b-2 sk-edge-l-2">2</div>
  <div class="sk-box sk-edge-t-3 sk-edge-r-3 sk-edge-b-3 sk-edge-l-3">3</div>
  <div class="sk-box sk-edge-t-4 sk-edge-r-4 sk-edge-b-4 sk-edge-l-4">4</div>
</div>
<p class="caption lead">serious · the same strokes, a steadier hand</p>
<div class="four" data-sk-mode="serious">
  <div class="sk-box sk-edge-t-1 sk-edge-r-1 sk-edge-b-1 sk-edge-l-1">1</div>
  <div class="sk-box sk-edge-t-2 sk-edge-r-2 sk-edge-b-2 sk-edge-l-2">2</div>
  <div class="sk-box sk-edge-t-3 sk-edge-r-3 sk-edge-b-3 sk-edge-l-3">3</div>
  <div class="sk-box sk-edge-t-4 sk-edge-r-4 sk-edge-b-4 sk-edge-l-4">4</div>
</div>
<p class="caption lead">the band · narrower, it holds the line closer to the side and wobbles less</p>
<div class="line">
  <span class="sk-callout sk-edge-lg">edge-lg · a panel</span>
  <span class="sk-callout">edge-md · a callout</span>
  <span class="sk-callout sk-edge-sm">edge-sm · a label</span>
</div>
</body>
</html>
```

La fiche dit en plus : le tour de rôle des boîtes voisines, et que `data-sk-mode="sketch"` rétablit le mode dans un bloc sérieux. Les aperçus de Card, Callouts et Stickers ne changent pas de balisage : ils prennent le nouveau contour tout seuls.

### 4.5 Le générateur

Range `gen_edges.py` dans le design system si ton type le permet (par exemple `tools/gen_edges.py`) et cite-le dans l'index du README : les dessins sont générés, et c'est lui la source. Si ton type ne le permet pas, dis-le dans ta note de livraison.

Si Nicolas veut un trait plus vivant ou plus calme, change les nombres de `MODES` dans ce script, relance-le et remplace le bloc entier dans les deux feuilles. **Ne retouche jamais un tracé à la main** : un seul raccord non tangent recrée la cassure. Deux bornes à tenir : `end` reste sous 1 (sinon un coin peut s'ouvrir) et le trait reste dans sa bande (écart maximal + 0,75 sous 6).

## 5. Ce que tu ne changes pas

- Les contours des boutons, tags, champs, console, figure, témoignage, les séparateurs, flèches et cercles. Ils n'ont pas de cassure, et ils gardent le même dessin dans les deux modes : le mode sérieux ne touche, dans ce lot, que `.sk-box` et `.sk-callout`.
- Les règles de `.sk-sticker` (fond, tampon, empilement).
- Les noms listés au § 3 : le site et le canvas vont s'en servir tels quels.
- Aucun autre artefact. Le canvas du site sera réaligné par sa propre session, qui écrira aussi le handoff pour Claude Code.

## 6. Critères d'acceptation

1. Dans chacune des deux feuilles, le bloc est présent octet pour octet :

   ```python
   import hashlib
   for f in ('project/sketch.css', 'project/components/bundle.css'):
       t = open(f, encoding='utf-8').read()
       end = '.sk-edge-lg { --sk-edge-size: var(--edge-lg, 12px); }\n'
       block = t[t.index('/* ---------- hand-drawn edges ----------'):t.index(end) + len(end)]
       print(f, hashlib.sha256(block.encode()).hexdigest())   # 9b2a33d90a33926f…cb827035
   ```

2. Les chaînes `M2,3 Q15,1.5` et `M5,8 Q40,3` n'apparaissent plus dans aucune des deux feuilles. Le diff de chaque feuille se limite aux deux règles supprimées, au bloc inséré et aux commentaires du § 4.1.
3. `tokens.css` déclare `--edge-sm: 6px`, `--edge-md: 8px` et `--edge-lg: 12px`.
4. Sur les fiches Card, Callouts et Stickers, à 100 % et à 200 % de zoom : quatre traits qui se croisent aux quatre coins, aucun angle le long d'un côté.
5. Un sticker avec `.sk-box` et un fond (`.sk-sticker--yellow`) : le fond couvre toute la boîte, le tampon dépasse de 4 px en bas et à droite, comme avant.
6. Dans la console du navigateur, sur une fiche : `document.documentElement.dataset.skMode = 'serious'` redresse les contours des boîtes et des encarts sans recharger ; `delete document.documentElement.dataset.skMode` les rend.
7. Boutons, tags, champs et console sont identiques à avant, dans les deux modes.

## 7. Ce qui a été vérifié ici, et ce qui ne l'a pas été

Vérifié, dans Chromium, avec `tokens.css` et `components/bundle.css` de la version `61a0` modifiés comme au § 4 :

- 390 rendus (13 tailles de 52 × 34 à 1184 × 600 px dont deux fractionnaires, 3 bandes, 5 densités d'écran de 1 à 3, 2 modes) : chaque contour est d'un seul tenant et chaque côté est tracé sur toute sa longueur ;
- le bloc seul se lit en 38 règles, et ses 32 dessins se décodent tous comme images ;
- 20 boîtes sœurs prennent 20 combinaisons différentes, 20 cartes chacune dans son `<li>` aussi ;
- un bloc sérieux, un bloc sketch dans un bloc sérieux, le mode posé sur la boîte elle-même, les 16 classes de côté, les 3 classes de bande : valeurs calculées conformes ;
- le fond et le tampon d'un sticker avec `.sk-box`, à l'œil, sur papier et sur les quatre fonds colorés, dans les deux modes, y compris tourné de 0,6° ;
- la fiche Edges du § 4.4 tient dans 700 × 380 px.

Pas vérifié : Firefox, Safari, la visionneuse du design system, l'impression. Régénérer le bloc redonne la même somme sur cette machine (Python 3.13) ; ce n'est pas vérifié sur une autre.

## 8. Ce qui change à l'œil

- **Le trait est à distance constante du bord** : 6 px pour un panneau, 4 px pour un encart, 3 px pour une étiquette. Avant, il était à 2 ou 3 % de la taille de la boîte, soit 16 à 23 px sur un panneau de 844 px de large.
- **L'ondulation est en pixels.** En mode sketch, sur une bande de 12 px : chaque trait horizontal bouge de 2 à 4 px en tout, chaque trait vertical de 0,6 à 2 px. La main est plus calme sur les côtés verticaux, parce qu'ils sont en général les plus courts et qu'un dessin se resserre sur un côté court. En mode sérieux : 0,6 à 1 px à l'horizontale, 0,2 à 0,7 px à la verticale.
- **L'encart perd ses côtés bombés** : c'est un cadre à quatre traits, comme la carte.
- **Une petite boîte** (moins de 80 px de haut environ) est plus nette avec `.sk-edge-md` ; une étiquette avec `.sk-edge-sm`.
- **Une boîte seule, deux niveaux sous un parent répété** (un `div` dans un `div` dans un `li`), prend toujours les premiers dessins : là, choisir les côtés à la main.
- L'encre et l'épaisseur de plume sont écrites dans les 32 dessins (`#1a1a1a`, 1,5), comme elles le sont aujourd'hui dans chaque contour de la feuille : changer `--ink` ou `--stroke-thin` ne les change pas.

Deux points attendent l'avis de Nicolas, ne les tranche pas seul :

1. le mode sérieux doit-il aussi calmer les boutons, les tags et les champs (un second lot) ;
2. le réglage du mode sketch est-il assez vivant (deux nombres dans `gen_edges.py`).

## 9. Ce que tu rends

Une note de livraison courte :

- la nouvelle version du design system ;
- les fichiers changés, avec leur sha256 ;
- où tu as rangé `gen_edges.py` ;
- tout écart par rapport à ce prompt, et pourquoi ;
- ce que tu as vérifié dans ta visionneuse, et ce que tu n'as pas pu vérifier.
