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
