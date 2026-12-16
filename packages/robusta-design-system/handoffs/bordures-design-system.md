# Bordures du design system : quatre traits, quatre dessins par côté, deux modes

État au 14 décembre 2026, par la session de design du site. Rien n'est changé dans le design system ni dans le canvas : un prompt a été remis à Nicolas pour la session du design system.

## Les demandes de Nicolas, le 14 décembre

1. Premier message, avec une capture d'un côté gauche cassé :
   - y a-t-il un mode sérieux, avec des lignes un peu plus droites ;
   - la plupart des bordures sont trop uniformes, il faudrait des variantes ;
   - une cassure sur les côtés verticaux, plutôt à gauche, sur les panneaux à fond blanc, visible partout sur le site (les blocs de code vont bien) ;
   - faut-il un tracé plus long, des variations, ou le calcul est-il mal fait.
2. Second message : la bonne pratique avec Tailwind pour avoir 4 bordures différentes par côté (gauche, droite, haut, bas), et 4 traits « légèrement différents » en mode sérieux ; « il faudrait que ce soit dans le design system, pas ici. Donc, fais-moi un prompt pour le design system ».

## Ce qui a été lu

- Design system `ba6c99aa-148b-4969-b3fa-df3634019de3`, version `1797081922-61a0`, inchangée depuis le 12 décembre. `project/sketch.css` (38 703 octets, `14176fc4c6c1`) et `project/components/bundle.css` (44 714 octets, `2b43ad22a42c`) portent les mêmes règles ; les pages chargent `tokens.css` puis `components/bundle.css`. Aucun mode sérieux nulle part.
- Dépôt `nicolas-zozol/pyramids`, branche `origin/dev` à `8e5bd73` (11 décembre) :
  - `apps/robusta-build` est en Tailwind 4.3 ; `src/styles/globals.css` n'est qu'un pont d'alias (`@theme inline`), avec la règle « The site adds a name, never a source » ;
  - `__root.tsx` charge les feuilles du design system comme feuilles simples, hors couche, après celle de Tailwind ;
  - le paquet `packages/robusta-design-system/` a divergé du design system publié : son `sketch.css` fait 110 064 octets, et `.sk-github`, `.sk-callout--yellow`, `.sk-callout--label`, `.sk-console--ink` n'existent que là. Ses jetons sont déclarés dans son `colors_and_type.css`. Ses deux règles `.sk-box::before` et `.sk-callout::before` portent les mêmes tracés que le design system publié ;
  - usages sur le site : `sk-box` avec `sk-sticker` (plans, étages, portes, popups, atelier, prix, question ouverte), `sk-box` seul (feuilles, cartes d'article, graphique), `sk-callout`, et des étiquettes `sk-callout sk-callout--yellow sk-callout--label` dans le schéma des agents.

## Le diagnostic

- `.sk-box::before` dessine le contour avec un seul tracé SVG, dans un carré de 100 × 100, étiré à la taille de la boîte (`preserveAspectRatio='none'`, `background-size: 100% 100%`) :
  `M2,3 Q15,1.5 30,2.2 T60,2.5 Q80,1.8 98,3 Q97.5,20 97.8,40 Q98.2,60 97.5,80 Q98,90 97,98 Q80,97.5 60,98 T20,97.5 Q8,98 2.5,97.5 Q3,80 2.2,60 T2.5,30 Q1.8,15 2,3 Z`
- Trois raccords entre deux courbes ne sont pas tangents : à 30 % de la hauteur sur le côté gauche (point `2.5,30`), à 80 % sur le côté droit (`97.5,80`), à 20 % de la largeur sur le bas (`20,97.5`).
- L'étirement multiplie la pente d'un côté vertical par largeur ÷ hauteur. La cassure grossit donc avec les panneaux larges, et s'efface sur les côtés horizontaux.

| Boîte | Cassure à gauche | Cassure à droite | Le côté gauche serpente sur | Distance du trait au bord gauche |
|---|---|---|---|---|
| 300 × 300 px | 8,9° | 4,9° | 2,5 px | 6 à 8 px |
| 260 × 190 px | 12,2° | 6,7° | 2,2 px | 5 à 7 px |
| 544 × 321 px | 15,1° | 8,2° | 4,5 px | 10 à 15 px |
| 560 × 190 px | 25,8° | 14,3° | 4,6 px | 10 à 15 px |
| 760 × 300 px | 22,3° | 12,3° | 6,3 px | 14 à 20 px |
| 844 × 150 px | 46,5° | 26,9° | 7,0 px | 16 à 23 px |
| 344 × 620 px | 5,0° | sous 3° | 2,9 px | 6 à 9 px |

- Sur une carte haute et étroite (344 × 620), la cassure passe en bas : 9,4° à 20 % de la largeur.
- La capture de Nicolas est reproduite avec la règle actuelle, sur une boîte de 600 × 190 px rendue à la densité 2 : même cassure, au même endroit.
- `.sk-callout` a le même défaut : un raccord à 55 % du côté droit (10° à 20° selon la taille) et un autre près du coin bas gauche (15° à 25°).
- `.sk-btn`, `.sk-input-wrap`, `.sk-tag`, `.sk-console`, `.sk-figure` et `.sk-testimonial` n'ont pas de cassure.
- Uniformité : chaque boîte porte le même tracé, donc les mêmes bosses aux mêmes endroits.

## La décision

Nicolas, le 14 décembre : quatre dessins par côté, un jeu en mode « pas sérieux » et un jeu « légèrement différent » en mode sérieux, dans le design system. La piste « quatre traits » de la première planche (`bordures-sk-box-comparaison.png`) est donc retenue ; la rustine (deux courbes par côté liées par `T`, même tracé étiré) est écartée.

## Le dessin retenu

Le contour d'une boîte est fait de quatre traits de plume, un par côté, posés comme quatre calques de `background-image` sur `::before`. Chaque trait est un dessin de 240 × 12 unités tenu dans une bande le long de son côté et étiré dans le sens de sa longueur seulement. Les traits dépassent un peu les coins (1 px pour une bande de 12 px) et leurs extrémités sont tenues près du milieu de la bande : ils se croisent toujours.

| Nom | Ce que c'est |
|---|---|
| `--sk-edge-t-1` … `--sk-edge-l-4` | les 16 dessins (4 par côté), sur `:root`, redéfinis par le mode |
| `data-sk-mode="serious"` / `"sketch"` | le mode, sur `<html>` ou sur un bloc ; `sketch` le rétablit dans un bloc sérieux |
| `--sk-edge-t`, `-r`, `-b`, `-l` | le dessin que prend chaque côté d'une boîte |
| `.sk-edge-t-1` … `.sk-edge-l-4` | 16 classes pour choisir un côté à la main |
| `--sk-edge-size` | la bande : `--edge-lg` (12 px) pour `.sk-box`, `--edge-md` (8 px) pour `.sk-callout` |
| `.sk-edge-sm`, `.sk-edge-md`, `.sk-edge-lg` | la bande choisie à la main ; `--edge-sm` vaut 6 px |

- Tour de rôle sans classe : le haut et le bas tournent toutes les 4 boîtes sœurs, comptées depuis la première ; la gauche et la droite toutes les 5, comptées depuis la dernière. Une boîte seule dans son parent prend son tour de ce parent.
- La bande règle deux choses à la fois : la distance du trait au bord (la moitié de la bande) et l'ampleur de l'ondulation. C'est ce qui garde nettes les étiquettes de 34 px de haut.
- Mode sketch, bande de 12 px : un trait horizontal bouge de 2 à 4 px en tout, un trait vertical de 0,6 à 2 px. Mode sérieux : 0,6 à 1 px et 0,2 à 0,7 px. La main est plus calme à la verticale, parce qu'un dessin se resserre sur un côté court.
- Trois réglages ont été comparés pour le mode sketch (verticales très calmes, intermédiaire, plus vivant) ; le réglage retenu est entre les deux derniers. Le mode sérieux a été relevé de « presque droit » à « main plus sûre » pour que les coins croisés se lisent comme voulus.
- Le bloc : `sk-edges.css`, 16 511 octets, 107 lignes, 38 règles, sha256 `9b2a33d90a33926f49717b560ac9f537cf1c0202528a49c6abacd21fcb827035`. Chaque feuille du design system grossit de 15 349 octets, environ 2,7 Ko une fois compressée.

## Tailwind : ce qui a été vérifié

Essai avec Tailwind 4.3.5 (`@tailwindcss/cli`), puis dans Chromium avec `tokens.css` et `components/bundle.css` modifiés, chargés après la feuille de Tailwind comme sur le site.

- Ceci compile et produit les classes attendues : 16 alias dans `@theme inline` (`--edge-t-1: var(--sk-edge-t-1)` …), quatre utilitaires `@utility edge-t-* { --sk-edge-t: --value(--edge-t-*); }`, et `@custom-variant serious (&:where([data-sk-mode=serious], [data-sk-mode=serious] *));`. Une valeur hors thème (`edge-t-9`) ne produit rien.
- Sur le site tel qu'il est monté, un utilitaire Tailwind perd contre une règle du design system qui pose la même propriété : `edge-t-3` sur une `.sk-box` laisse le dessin 1, `serious:p-2` laisse le padding à 24 px. Les utilitaires sont dans `@layer utilities`, le design system est hors couche. Seul `edge-t-3!` gagne.
- Les classes du design system (`.sk-edge-t-3`) marchent, et suivent le mode.
- La variante `serious:` s'applique encore dans un bloc `sketch` placé dans un bloc sérieux (`serious:opacity-50` y donne 0,5), alors que les variables, elles, y reviennent au mode sketch.
- Conclusion : les dessins, les classes et le mode vivent dans le design system, en CSS simple. Le site n'a rien à ajouter ; au plus la ligne `@custom-variant serious`.

## Le prompt remis à Nicolas

Remis dans la conversation le 14 décembre, pas déposé dans le dépôt :

- `prompt-design-system-bordures-2026-12-14.md` : le prompt pour la session du design system ;
- `sk-edges.css` : le bloc à insérer ;
- `gen_edges.py` : le générateur, 11 164 octets, sha256 `28e3e1e5bfd01f7a5ad5c165a9e4616de973a7d8150cac99379203a4f906dc89` ;
- `bordures-quatre-traits-avant-apres.png` : aujourd'hui, mode sketch, mode sérieux, avec les vrais composants.

Le prompt demande : remplacer les deux règles `::before` par le bloc dans `sketch.css` et `components/bundle.css`, trois jetons (`edge-sm` 6px, `edge-md` 8px, `edge-lg` 12px), le README et les fiches Card, Callouts, Stickers, une fiche « Edges », le rangement du générateur, une note de livraison. Il interdit de toucher aux boutons, tags, champs et console, et de retoucher un tracé à la main.

## Le générateur

`gen_edges.py`. Déterministe : il redonne le bloc à l'octet près (vérifié sur une machine, Python 3.13).

```python
"""Generates the css of the hand-drawn edges of the Robusta Build design system: the outline of a box
is four strokes of the pen, one per side; each side has four drawings; there are two modes, sketch and
serious. Deterministic: every drawing comes from a seed, and the serious drawing of a stroke is the calm
twin of its sketch drawing (same seed).

    python3 gen_edges.py [out.css]      writes the block, prints what each drawing measures
"""
import math, random, re, sys

INK = '%231a1a1a'  # --ink, written in the svgs
PEN = '1.5'        # --stroke-thin, written in the svgs
BAND = 12          # units across a drawing: 1 unit = 1px when the band (--sk-edge-size) is 12px
LENGTH = 240       # units along a drawing: it is stretched to the side of the box
TAU = 2 * math.pi

SIDES = {
    # side: (horizontal?, seeds of its four drawings)
    't': (True, (11, 23, 37, 41)),
    'r': (False, (53, 67, 71, 89)),
    'b': (True, (97, 101, 113, 127)),
    'l': (False, (131, 149, 157, 163)),
}
MODES = {
    # per mode: the hand along a horizontal side (h) and along a vertical side (v), as (bow, tremor) in units,
    # then what both share: tilt = the slope of the whole stroke, end = how far an end may sit from the
    # middle of its band (it must stay under 1, the overshoot at a corner), n = control points of the drawing.
    # a vertical side is usually the short one, and a drawing is squeezed along a short side: its hand is
    # calmer than the horizontal one.
    'sketch': {'h': (1.7, 0.55), 'v': (1.2, 0.22), 'tilt': 0.6, 'end': 0.7, 'n': 12},
    'serious': {'h': (0.6, 0.0), 'v': (0.45, 0.0), 'tilt': 0.25, 'end': 0.3, 'n': 6},
}
# cycles along a stroke, per orientation: (bow, tremor). the same in both modes.
CYCLES = {'h': ((0.55, 1.05), (2.3, 3.4)), 'v': ((0.45, 0.8), (1.5, 2.2))}


def target(seed, horizontal, mode):
    """The line a stroke aims at, as an offset from the middle of its band, for t in [0, 1]."""
    m, o = MODES[mode], 'h' if horizontal else 'v'
    (bow, tremor), ((f1a, f1b), (f2a, f2b)) = m[o], CYCLES[o]
    rnd = random.Random(seed)                      # the same draws in both modes
    f1, p1 = rnd.uniform(f1a, f1b), rnd.random()
    f2, p2 = rnd.uniform(f2a, f2b), rnd.random()
    k = rnd.uniform(-1, 1) * m['tilt']
    e0, e1 = rnd.uniform(-1, 1) * m['end'], rnd.uniform(-1, 1) * m['end']
    raw = lambda t: bow * math.sin(TAU * (f1 * t + p1)) + tremor * math.sin(TAU * (f2 * t + p2)) + k * (t - 0.5)
    c0, c1 = e0 - raw(0), e1 - raw(1)              # pins both ends near the middle: two strokes always cross
    return lambda t: raw(t) + c0 * (1 - t) + c1 * t


def controls(seed, horizontal, mode):
    n = MODES[mode]['n']
    y = target(seed, horizontal, mode)
    return [(LENGTH * i / n, BAND / 2 + y(i / n)) for i in range(n + 1)]


def path(ctrl, horizontal):
    """A uniform quadratic b-spline through the midpoints of its control points, written as one Q and a
    chain of T: every join is tangent by construction, and the curve starts and ends on its end points."""
    f = lambda v: ('%.2f' % v).rstrip('0').rstrip('.')
    pt = (lambda p: f'{f(p[0])},{f(p[1])}') if horizontal else (lambda p: f'{f(p[1])},{f(p[0])}')
    mid = lambda a, b: ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    n = len(ctrl) - 1
    d = 'M' + pt(ctrl[0]) + ' Q' + pt(ctrl[1]) + ' ' + pt(mid(ctrl[1], ctrl[2]))
    for i in range(2, n - 1):
        d += ' T' + pt(mid(ctrl[i], ctrl[i + 1]))
    return d + ' T' + pt(ctrl[n])


def svg(d, horizontal):
    box = f'0 0 {LENGTH} {BAND}' if horizontal else f'0 0 {BAND} {LENGTH}'
    return ("url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='" + box + "' preserveAspectRatio='none'>"
            "<path d='" + d + "' fill='none' stroke='" + INK + "' stroke-width='" + PEN + "' vector-effect='non-scaling-stroke'/></svg>\")")


def drawings():
    out = {}
    for mode in MODES:
        for side, (horizontal, seeds) in SIDES.items():
            for k, seed in enumerate(seeds, 1):
                out[(mode, side, k)] = {'seed': seed, 'horizontal': horizontal, 'd': path(controls(seed, horizontal, mode), horizontal)}
    return out


def css():
    D = drawings()
    L = []
    A = L.append
    A('/* ---------- hand-drawn edges ----------')
    A('   the outline of a box is four strokes of the pen, one per side. each stroke is a drawing kept in a band')
    A('   along its side, --sk-edge-size wide: the pen line runs in the middle of the band and its wobble is in px,')
    A('   whatever the size of the box (a drawing is stretched along its length only). the strokes run a little')
    A('   past the corners, 1px for a 12px band, so that two strokes always cross.')
    A('   - the band: --edge-lg for a panel (.sk-box), --edge-md for a callout, --edge-sm for a label or a chip')
    A('     (.sk-edge-sm). a narrower band holds the line closer to the side and wobbles less.')
    A('   - the drawings: four per side, --sk-edge-t-1 … --sk-edge-l-4. boxes side by side take them in turn;')
    A('     .sk-edge-t-3 gives the top its third drawing.')
    A('   - the mode: sketch (the default) or serious, the same strokes from a steadier hand.')
    A('     data-sk-mode="serious" on the page or on any block changes the drawings under it;')
    A('     data-sk-mode="sketch" brings them back inside it.')
    A('   the drawings are generated, not edited by hand: 240 × 12 units each, the pen line at --stroke-thin')
    A('   in --ink (both are written in the svgs, as in every outline of this sheet). */')
    for mode, selector in (('sketch', ':root,\n[data-sk-mode="sketch"]'), ('serious', '[data-sk-mode="serious"]')):
        A(selector + ' {')
        for side in 'trbl':
            for k in range(1, 5):
                e = D[(mode, side, k)]
                A(f'  --sk-edge-{side}-{k}: {svg(e["d"], e["horizontal"])};')
        A('}')
    A('')
    A('/* what a box takes: its band, and the first drawing of each side unless a rule below says otherwise.')
    A('   the lengths after the commas keep the outline on a page that loads an older token file. */')
    A('.sk-box,')
    A('.sk-callout {')
    A('  --sk-edge-size: var(--edge-lg, 12px);')
    A('  --sk-edge-t: var(--sk-edge-t-1);')
    A('  --sk-edge-r: var(--sk-edge-r-1);')
    A('  --sk-edge-b: var(--sk-edge-b-1);')
    A('  --sk-edge-l: var(--sk-edge-l-1);')
    A('}')
    A('.sk-callout { --sk-edge-size: var(--edge-md, 8px); }')
    A('.sk-box::before,')
    A('.sk-callout::before {')
    A('  content: "";')
    A('  position: absolute;')
    A('  inset: 0;')
    A('  pointer-events: none;')
    A('  --_over: calc(var(--sk-edge-size) / 12);                       /* how far a stroke runs past a corner */')
    A('  --_at: calc(var(--sk-edge-size) / 2 - var(--_over));           /* where it starts: just before the corner */')
    A('  --_long: calc(100% - var(--sk-edge-size) + 2 * var(--_over));  /* its length: from before a corner to past the next */')
    A('  background-image: var(--sk-edge-t), var(--sk-edge-r), var(--sk-edge-b), var(--sk-edge-l);')
    A('  background-repeat: no-repeat;')
    A('  background-position: var(--_at) 0, 100% var(--_at), var(--_at) 100%, 0 var(--_at);')
    A('  background-size: var(--_long) var(--sk-edge-size), var(--sk-edge-size) var(--_long), var(--_long) var(--sk-edge-size), var(--sk-edge-size) var(--_long);')
    A('}')
    A('')
    A('/* boxes side by side do not look alike: the top and the bottom turn every 4 boxes, counted from the first;')
    A('   the left and the right every 5, counted from the last. twenty boxes in a row are all different.')
    A('   a box alone in its parent (a card in a list item) takes its turn from that parent.')
    A('   :where() keeps these rules as light as one class, so that a side picked by hand wins. */')
    tb = [(f'4n+{k}'.replace('4n+4', '4n'), f'--sk-edge-t: var(--sk-edge-t-{k}); --sk-edge-b: var(--sk-edge-b-{k});') for k in (2, 3, 4)]
    lr = [(f'5n+{k}'.replace('5n+0', '5n'), f'--sk-edge-l: var(--sk-edge-l-{l}); --sk-edge-r: var(--sk-edge-r-{r});') for k, (l, r) in zip((2, 3, 4, 0), ((2, 2), (3, 3), (4, 4), (2, 3)))]
    for n, decl in tb:
        A(f':where(.sk-box, .sk-callout):nth-child({n}) {{ {decl} }}')
    for n, decl in lr:
        A(f':where(.sk-box, .sk-callout):nth-last-child({n}) {{ {decl} }}')
    for n, decl in tb:
        A(f':where(:nth-child({n})) > :where(.sk-box, .sk-callout):only-child {{ {decl} }}')
    for n, decl in lr:
        A(f':where(:nth-last-child({n})) > :where(.sk-box, .sk-callout):only-child {{ {decl} }}')
    A('')
    A('/* a side picked by hand: .sk-edge-t-3 gives the top its third drawing, in whatever mode is on. */')
    for side in 'trbl':
        A(' '.join(f'.sk-edge-{side}-{k} {{ --sk-edge-{side}: var(--sk-edge-{side}-{k}); }}' for k in range(1, 5)))
    A('')
    A('/* a band picked by hand: .sk-edge-sm for a label, a chip, any box under about 40px tall. */')
    A('.sk-edge-sm { --sk-edge-size: var(--edge-sm, 6px); }')
    A('.sk-edge-md { --sk-edge-size: var(--edge-md, 8px); }')
    A('.sk-edge-lg { --sk-edge-size: var(--edge-lg, 12px); }')
    return '\n'.join(L) + '\n', D


def measure(d, horizontal):
    """Offsets of the real curve (the quadratics of the path) from the middle of its band, its end offsets,
    its steepest slope at 240 units long, and the largest turn of the tangent at a join, in degrees."""
    nums = [float(x) for x in re.findall(r'-?\d*\.?\d+', d)]
    pts = [(nums[i], nums[i + 1]) for i in range(0, len(nums), 2)]
    if not horizontal:
        pts = [(b, a) for a, b in pts]
    cur, ctrl, i, ys, slopes, turn, last = pts[0], None, 1, [], [], 0.0, None
    for c in re.findall(r'[QT]', d):
        if c == 'Q':
            ctrl, end, i = pts[i], pts[i + 1], i + 2
        else:
            ctrl, end, i = (2 * cur[0] - ctrl[0], 2 * cur[1] - ctrl[1]), pts[i], i + 1
        a_in = math.atan2(ctrl[1] - cur[1], ctrl[0] - cur[0])
        if last is not None:
            turn = max(turn, abs(math.degrees(a_in - last)))
        last = math.atan2(end[1] - ctrl[1], end[0] - ctrl[0])
        for s in range(21):
            t = s / 20
            y = (1 - t) ** 2 * cur[1] + 2 * (1 - t) * t * ctrl[1] + t * t * end[1]
            dx = 2 * (1 - t) * (ctrl[0] - cur[0]) + 2 * t * (end[0] - ctrl[0])
            dy = 2 * (1 - t) * (ctrl[1] - cur[1]) + 2 * t * (end[1] - ctrl[1])
            ys.append(y - BAND / 2)
            slopes.append(abs(dy / dx) if dx else 0)
        cur = end
    return min(ys), max(ys), ys[0], ys[-1], max(slopes), turn


if __name__ == '__main__':
    text, D = css()
    out = sys.argv[1] if len(sys.argv) > 1 else 'sk-edges.css'
    open(out, 'w', encoding='utf-8').write(text)
    lines = [f'{len(text.encode())} bytes of css, {sum(len(e["d"]) for e in D.values())} of them path data']
    for (mode, side, k), e in D.items():
        lo, hi, a, b, s, turn = measure(e['d'], e['horizontal'])
        lines.append(f"{mode:7s} {side}{k} seed {e['seed']:3d}: {lo:+.2f} .. {hi:+.2f}, ends {a:+.2f} {b:+.2f}, steepest {s * 100:4.1f}%, largest turn at a join {turn:.3f} deg, {len(e['d'])} chars")
    print('\n'.join(lines))
```

## Ce qui a été vérifié, et ce qui ne l'a pas été

Vérifié dans Chromium, avec les feuilles de la version `61a0` modifiées comme le demande le prompt :

- 390 rendus : 13 tailles de 52 × 34 à 1184 × 600 px (dont deux à virgule), 3 bandes, 5 densités de 1 à 3, 2 modes. Dans chacun, le contour est d'un seul tenant et chaque côté est tracé sur toute sa longueur ;
- le bloc seul se lit en 38 règles et ses 32 dessins se décodent tous comme images ;
- 20 boîtes sœurs prennent 20 combinaisons différentes ; 20 cartes chacune dans son `<li>` aussi ;
- bloc sérieux, bloc sketch dans un bloc sérieux, mode posé sur la boîte elle-même, les 16 classes de côté, les 3 classes de bande : valeurs calculées conformes ;
- sticker avec `.sk-box` : fond et tampon tiennent sur papier et sur les quatre fonds, dans les deux modes ;
- le script de contrôle du prompt retrouve la bonne somme dans les deux feuilles d'essai.

Pas vérifié : Firefox, Safari (seul Chromium est installé dans la session), la visionneuse du design system, le canvas, le site, l'impression.

## Suite

1. Nicolas passe le prompt à la session du design system. Deux avis lui sont demandés : le mode sérieux doit-il aussi calmer boutons, tags et champs (un second lot) ; le mode sketch est-il assez vivant.
2. Une fois le design system à jour, ici :
   - réinstaller le design system dans le canvas et relire les planches ;
   - dans `rb-compound.css`, donner la bande étroite aux étiquettes : `.sk-callout--label { --sk-edge-size: var(--edge-sm, 6px); }` ;
   - mettre à jour le journal des passations : les demandes du 14 décembre, les empreintes, et la ligne encore locale sur le fil `dd4684a6` (la notification citait « au niveau du premier H2 », le fil corrigé à 21:11:10 dit « au niveau du paragraphe sous le H1 », et c'est le fil qui a été suivi).
3. Puis un handoff pour Claude Code :
   - appliquer le même remplacement dans `packages/robusta-design-system/sketch.css`, sans écraser ce fichier (il a divergé) ;
   - ajouter les trois jetons dans le `colors_and_type.css` du paquet ;
   - reporter la règle des étiquettes dans `apps/robusta-build/src/styles/rb-compound.css` ;
   - pour les boîtes isolées que le tour de rôle ne distingue pas : quatre classes tirées d'une clé stable (un hachage du titre, par exemple), jamais d'un tirage au hasard, pour que le prérendu reste identique d'un build à l'autre.
