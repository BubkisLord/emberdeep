"""The Sleeping Court's people: courtier, page, lapdog, guard, dust sheet, butler."""
import math
from kit import *

W_ = '#ffffff'
VEL = ['#14060e', '#2e0c1e', '#4a1630', '#6e2244', '#922e5a']
GOLD = ['#2a1c0c', '#5a3e18', '#8e6a2a', '#c49a44', '#f0d07a']
LIN = ['#3a3430', '#6a625a', '#9a9286', '#cac0b0', '#ece4d4']
SKIN = ['#2a2024', '#5a4848', '#8a7470', '#b4a096', '#d8c8bc']
STEEL = ['#1a1822', '#34303e', '#4e4a5e', '#706a84', '#9a94b0']
FUR = ['#3a2c22', '#6a5440', '#9a805e', '#c4aa80', '#e8d4aa']
BLACK = ['#060408', '#100c12', '#1a1620', '#28222e', '#3a3240']
GREEN = ['#08100c', '#142218', '#1e3424', '#2c4a34', '#3e6448']
AMB = '#ffb02a'
HOT = '#fff2b0'
SHUT = '#7a4a1a'


def eyes(p, x, y, open_, gap=2):
    """two eyes, side by side: open they glow; shut they are a dark slit with an amber line under the lid"""
    for k in (0, gap):
        if open_:
            p.put(x + k, y, AMB)
            p.put(x + k, y - 1, HOT)
        else:
            p.put(x + k, y, SHUT)


def eye1(p, x, y, open_):
    if open_:
        p.put(x, y, AMB)
        p.put(x, y - 1, HOT)
        p.put(x + 1, y, '#ff6a2a')
    else:
        p.put(x, y, SHUT)
        p.put(x + 1, y, SHUT)


# ---------------------------------------------------------------- courtier
def courtier(f):
    """a lady of the court asleep on her feet: a wide gown, a tower of powdered hair, a fan. 0-1 swaying, 2 the curtsy, 3 the fling"""
    p = Pen(28, 38)
    cx, fy = 14, 36
    sway = [0, 1, 0, 0][f]
    low = [0, 0, 4, 0][f]
    # the gown: a panier skirt, wide at the hips, its hem slanting
    g = S(28, 38)
    hw = 7 if f != 2 else 9
    g.poly([(cx - 4, 18 + low), (cx + 4, 18 + low), (cx + hw + 2, 30 + low * 0.3), (cx + hw + 4, fy), (cx - hw - 4, fy - 1), (cx - hw - 1, 30 + low * 0.3)], W_)
    band(p, g, VEL, lit=2, shade=3)
    # the underskirt showing in a slanted panel at the front, gold-striped
    u = S(28, 38)
    u.poly([(cx - 1, 22 + low), (cx + 2, 22 + low), (cx + 5, fy - 1), (cx - 3, fy - 1)], W_)
    band(p, u, GOLD, lit=1, shade=1)
    for y in range(26 + low, fy, 5):
        p.line(cx - 2 + (y - 22) * 0.1, y, cx + 3 + (y - 22) * 0.2, y - 1, GOLD[1])
    # the bodice, laced
    b = S(28, 38)
    b.poly([(cx - 3 + sway, 11 + low), (cx + 3 + sway, 11 + low), (cx + 2, 19 + low), (cx - 2, 19 + low)], W_)
    band(p, b, VEL, lit=1, shade=1)
    p.line(cx + sway * 0.5, 12 + low, cx, 18 + low, GOLD[3])
    # the arms and the fan
    if f == 3:
        # flung wide: pins leaving both hands
        for s in (-1, 1):
            p.thick(cx + s * 3, 12, cx + s * 10, 9, 0.9, VEL[3])
            p.put(cx + s * 11, 9, SKIN[3])
            p.line(cx + s * 12, 8, cx + s * 15, 6, GOLD[4])
        fn = S(28, 38)
        fn.poly([(cx + 11, 10), (cx + 15, 3), (cx + 18, 8)], W_)
        band(p, fn, GOLD, lit=1, shade=1)
    elif f == 2:
        for s in (-1, 1):
            p.thick(cx + s * 3, 13 + low, cx + s * 7, 19 + low, 0.9, VEL[3])
            p.put(cx + s * 8, 20 + low, SKIN[3])
    else:
        p.thick(cx - 3 + sway, 12, cx - 4, 18, 0.9, VEL[3])
        p.thick(cx + 3 + sway, 12, cx + 5, 17, 0.9, VEL[3])
        p.put(cx + 5, 18, SKIN[3])
        fn = S(28, 38)
        fn.poly([(cx + 5, 18), (cx + 3, 13), (cx + 9, 14)], W_)
        band(p, fn, GOLD, lit=1, shade=1)
        p.line(cx + 5, 18, cx + 6, 14, GOLD[1])
    # the head, and the hair piled up above it at a lean
    hx, hy = cx + sway + (1 if f == 2 else 0), 8 + low + (1 if f == 2 else 0)
    h = S(28, 38)
    h.ell(hx, hy, 2.6, 3, W_)
    band(p, h, SKIN, lit=1, shade=1)
    w = S(28, 38)
    lean = [1, 2, 3, -1][f]
    w.poly([(hx - 4, hy), (hx - 4, hy - 3), (hx - 3 + lean * 0.3, hy - 8), (hx - 1 + lean, hy - 12), (hx + 2 + lean, hy - 12), (hx + 4 + lean * 0.5, hy - 7), (hx + 3, hy - 3), (hx - 1, hy - 2), (hx - 3, hy)], W_)
    band(p, w, LIN, lit=1, shade=2)
    for k in range(3):
        p.put(hx - 2 + k * 2 + lean * 0.5, hy - 5 - k * 2, LIN[1])
    p.put(hx + 2 + lean, hy - 9, VEL[4])
    p.put(hx + 3 + lean, hy - 9, VEL[3])
    eyes(p, hx - 1, hy, f == 3)
    p.put(hx, hy + 2, VEL[3])
    # the hem, swept behind her
    p.line(cx - hw - 4, fy - 1, cx - hw - 6 - sway, fy, VEL[1])
    return finish(p)


# ---------------------------------------------------------------- page
def page(f):
    """a page boy carrying a candelabrum taller than he is. 0-1 walking, 2-3 running with it held out in front"""
    p = Pen(24, 38)
    cx, fy = 11, 36
    run = f >= 2
    st = [2, -2, 4, -3][f]
    lean = 3 if run else 0
    # legs in white stockings, buckled shoes
    for s, k in ((-1, -st), (1, st)):
        p.thick(cx + s * 1.5, 27, cx + s * 1.5 + k * 0.6, fy - 1, 0.8, LIN[3])
        p.rect(cx + s * 1.5 + k * 0.6 - 1, fy - 1, 3, 1, BLACK[2])
        p.put(cx + s * 1.5 + k * 0.6, fy - 1, GOLD[3])
    # breeches and the livery coat, flaring behind at a slant
    c = S(24, 38)
    c.poly([(cx - 3 + lean, 15), (cx + 3 + lean, 15), (cx + 4, 25), (cx + 2, 28), (cx - 3, 28), (cx - 6 - lean * 0.6, 27)], W_)
    band(p, c, VEL, lit=1, shade=2)
    for y in (17, 20, 23):
        p.put(cx + 1 + lean * (1 - (y - 15) / 12), y, GOLD[4])
    p.line(cx - 3 + lean, 15, cx + 3 + lean, 15, GOLD[3])
    # head: a small face, a pageboy cut
    hx, hy = cx + lean, 11
    h = S(24, 38)
    h.ell(hx, hy, 2.6, 2.8, W_)
    band(p, h, SKIN, lit=1, shade=1)
    hr = S(24, 38)
    hr.poly([(hx - 3, hy), (hx - 3, hy - 3), (hx, hy - 4), (hx + 3, hy - 3), (hx + 3, hy - 1), (hx, hy - 2)], W_)
    band(p, hr, ['#1a0e08', '#3a2010', '#5a3418', '#7a4a22', '#9a6430'], lit=1, shade=1)
    eyes(p, hx, hy, True)
    # the candelabrum: up beside him walking, out in front of him running
    if run:
        bx, by, tx, ty = hx + 2, 17, hx + 9, 4
    else:
        bx, by, tx, ty = hx + 3, 19, hx + 4, 1
    p.thick(bx, by, tx, ty, 0.6, GOLD[2])
    p.line(bx, by, tx, ty, GOLD[3])
    p.disc(bx, by, 1.2, SKIN[3])
    # the cross-arm at a slant, three candles, three flames (trailing back when he runs)
    ax, ay = tx, ty + 2
    for k in (-3, 0, 3):
        x, y = ax + k, ay - abs(k) * 0.2 + (k * 0.3 if run else 0)
        p.put(x, y, GOLD[3])
        p.rect(x, y - 3, 1, 3, LIN[4])
        fx = x - (2 if run else 0) + (f % 2 if not run else 0)
        p.put(fx, y - 4, '#ffb040')
        p.put(fx, y - 5, HOT)
        if run:
            p.put(fx - 1, y - 4, '#c05a20')
    p.line(ax - 3, ay + 1, ax + 3, ay + 1, GOLD[2])
    # wax running down his sleeve
    p.put(bx + 1, by - 2, LIN[4])
    return finish(p)


# ---------------------------------------------------------------- lapdog
def dog(f):
    """a lapdog, all fluff and ribbon. 0-1 trotting, 2 yapping, 3 the lunge"""
    p = Pen(24, 18)
    dy = [0, -1, 0, 1][f]
    st = [1, -1, 0, 3][f]
    # little legs
    for x, k in ((7, -st), (9, st), (15, st), (17, -st)):
        p.thick(x, 11 + dy, x + k, 15, 0.6, FUR[2])
        p.put(x + k, 15, FUR[1])
    # the body: a ball of fur, slanting up toward the head
    b = S(24, 18)
    b.ell(12, 10 + dy, 7 if f != 3 else 8, 4, W_)
    band(p, b, FUR, lit=1, shade=2)
    for k in range(4):
        p.line(7 + k * 3, 7 + dy + (k % 2), 8 + k * 3, 6 + dy + (k % 2), FUR[4])
    # the pom of a tail
    t = S(24, 18)
    t.disc(4, 6 + dy + (f % 2), 2.4, W_)
    band(p, t, FUR, lit=1, shade=1)
    # the head
    hx, hy = 18 + (2 if f == 3 else 0), 7 + dy - (2 if f == 2 else 0)
    h = S(24, 18)
    h.ell(hx, hy, 3.4, 3, W_)
    h.ell(hx + 3, hy + 1 + (0 if f != 2 else -1), 1.8, 1.4, W_)
    band(p, h, FUR, lit=1, shade=1)
    # long ears hanging
    p.line(hx - 2, hy - 2, hx - 3, hy + 3, FUR[1])
    p.line(hx - 1, hy - 2, hx - 2, hy + 3, FUR[2])
    eye1(p, hx + 1, hy - 1, True)
    p.put(hx + 5, hy + (0 if f != 2 else -1), BLACK[0])
    if f in (2, 3):
        # the mouth open
        p.line(hx + 2, hy + 2, hx + 4, hy + 2 + (1 if f == 2 else 0), '#3a0a12')
        p.put(hx + 3, hy + 2, '#d85a6a')
    # the ribbon bow at the neck
    p.poly([(hx - 3, hy + 2), (hx - 5, hy), (hx - 5, hy + 4)], VEL[3])
    p.poly([(hx - 3, hy + 2), (hx - 1, hy), (hx - 1, hy + 4)], VEL[4])
    p.put(hx - 3, hy + 2, GOLD[4])
    return finish(p)


# ---------------------------------------------------------------- guard
def guard(f):
    """a guard of the bedchamber, cuirass and plumed helm, his halberd. 0-1 marching, 2 the halberd drawn back, 3 the swing"""
    p = Pen(36, 46)
    cx, fy = 15, 44
    st = [3, -3, -2, 4][f]
    twist = [0, 0, -2, 3][f]
    # halberd behind him when drawn back
    def halberd(x0, y0, x1, y1):
        p.thick(x0, y0, x1, y1, 0.6, '#3a2010')
        p.line(x0, y0, x1, y1, '#5a3418')
        a = math.atan2(y1 - y0, x1 - x0)
        ca, sa = math.cos(a), math.sin(a)
        hb = S(36, 46)
        # the axe blade on one side of the tip, the spike beyond it
        bx, by = x1 - ca * 3, y1 - sa * 3
        hb.poly([(bx - sa * 1, by + ca * 1), (bx + ca * 3 - sa * 5, by + sa * 3 + ca * 5), (bx - ca * 3 - sa * 6, by - sa * 3 + ca * 6), (bx - ca * 2, by - sa * 2)], W_)
        band(p, hb, STEEL, lit=1, shade=1)
        p.line(x1, y1, x1 + ca * 5, y1 + sa * 5, STEEL[4])
        p.put(x1 + ca * 5, y1 + sa * 5, '#ffffff')
        p.line(bx + sa * 2, by - ca * 2, bx + sa * 0, by - ca * 0, STEEL[3])
    if f == 2:
        halberd(cx + 6, 22, cx - 12, 4)
    # legs, booted
    for s, k in ((-1, -st), (1, st)):
        l = S(36, 46)
        l.thick(cx + s * 3, 29, cx + s * 3 + k * 0.7, fy - 3, 1.6, W_)
        band(p, l, BLACK, lit=1, shade=1)
        bt = S(36, 46)
        bx = cx + s * 3 + k * 0.7
        bt.poly([(bx - 2, fy - 5), (bx + 2, fy - 5), (bx + 4, fy), (bx - 2, fy)], W_)
        band(p, bt, ['#100806', '#20140c', '#302014', '#40301e', '#56422a'], lit=1, shade=1)
    # tabard: velvet, slanting at the hem, a gold crown on it
    t = S(36, 46)
    t.poly([(cx - 5 + twist, 15), (cx + 5 + twist, 15), (cx + 6, 30), (cx + 3, 33), (cx - 6, 31)], W_)
    band(p, t, VEL, lit=1, shade=2)
    p.line(cx - 1 + twist, 24, cx + 3 + twist, 24, GOLD[3])
    p.put(cx - 1 + twist, 23, GOLD[4])
    p.put(cx + 1 + twist, 22, GOLD[4])
    p.put(cx + 3 + twist, 23, GOLD[4])
    # the cuirass over it
    c = S(36, 46)
    c.poly([(cx - 5 + twist, 13), (cx + 5 + twist, 13), (cx + 4 + twist, 21), (cx - 4 + twist, 21)], W_)
    band(p, c, STEEL, lit=1, shade=1)
    p.line(cx - 3 + twist, 15, cx - 1 + twist, 19, STEEL[4])
    # the head: a morion helm with its crest swept back, the plume at a slant
    hx, hy = cx + 1 + twist, 9
    h = S(36, 46)
    h.ell(hx, hy + 1, 2.8, 3, W_)
    band(p, h, SKIN, lit=1, shade=1)
    hm = S(36, 46)
    hm.poly([(hx - 5, hy), (hx - 3, hy - 3), (hx, hy - 6), (hx + 2, hy - 3), (hx + 5, hy), (hx + 1, hy - 1)], W_)
    band(p, hm, STEEL, lit=1, shade=1)
    for k in range(6):
        p.line(hx - 1 - k, hy - 6 + k * 0.3, hx - 3 - k, hy - 9 + k * 0.6, VEL[4] if k % 2 else VEL[3])
    eye1(p, hx + 1, hy + 1, True)
    p.put(hx + 2, hy + 3, SKIN[1])
    # arms and the halberd in front
    if f == 3:
        p.thick(cx + 3 + twist, 15, cx + 10, 20, 1.0, STEEL[2])
        p.disc(cx + 11, 20, 1.3, SKIN[3])
        halberd(cx - 4, 22, cx + 22, 17)
    elif f == 2:
        p.thick(cx + 3 + twist, 15, cx + 6, 21, 1.0, STEEL[2])
        p.disc(cx + 6, 22, 1.3, SKIN[3])
    else:
        p.thick(cx + 4, 15, cx + 7, 22, 1.0, STEEL[2])
        p.disc(cx + 7, 23, 1.3, SKIN[3])
        halberd(cx + 7, 34, cx + 8 + (f % 2), 1)
    return finish(p)


# ---------------------------------------------------------------- dust sheet
def sheet(f):
    """a dust sheet up off the furniture. Two holes where the eyes are. 0-1 drifting, 2-3 spread to wrap you"""
    p = Pen(32, 34)
    cx = 16
    wide = f >= 2
    flap = [0, 1, 0, 2][f]
    s = S(32, 34)
    if wide:
        s.poly([(cx - 3, 3), (cx + 3, 3), (cx + 12, 10 - flap), (cx + 14, 22), (cx + 10, 30), (cx + 4, 27), (cx, 31), (cx - 5, 27), (cx - 11, 30), (cx - 14, 21), (cx - 12, 9 + flap)], W_)
    else:
        s.poly([(cx - 3, 3), (cx + 3, 3), (cx + 7, 10), (cx + 9, 22 + flap), (cx + 7, 30), (cx + 3, 27), (cx, 31 - flap), (cx - 4, 28), (cx - 8, 30 + flap), (cx - 8, 20), (cx - 6, 10)], W_)
    s.ell(cx, 7, 5, 5, W_)
    band(p, s, LIN, lit=2, shade=3)
    # the folds hang in slanting lines
    for k in (-5, -1, 3, 7) if wide else (-3, 1, 4):
        p.line(cx + k * 0.6, 12, cx + k * (1.3 if wide else 1.1), 27, LIN[1])
        p.line(cx + k * 0.6 + 1, 12, cx + k * (1.3 if wide else 1.1) + 1, 26, LIN[2])
    # the eye holes, dark, with an amber glow far back in them
    for d in (-2, 2):
        p.rect(cx + d - (1 if d < 0 else 0), 6, 2, 2, BLACK[0])
        p.put(cx + d - (1 if d < 0 else 0) + (1 if d < 0 else 0), 7, AMB)
    p.put(cx - 2, 6, HOT if wide else BLACK[0])
    # dust coming off it
    for k in range(3):
        p.put(cx - 9 + k * 8, 32 - (f + k) % 3, LIN[2])
    return finish(p)


# ---------------------------------------------------------------- butler
def butler(f):
    """the butler, the only one awake: tall, grey, a tailcoat, a silver tray.
    0-1 walking, tray up, 2 the throw, 3-4 the hand bell, 5 the tray swept low"""
    p = Pen(42, 58)
    cx, fy = 18, 56
    st = [3, -3, 2, 0, 0, 4][f]
    lean = [1, 1, 3, -1, -1, 5][f]
    # legs, long and thin
    for s, k in ((-1, -st), (1, st)):
        l = S(42, 58)
        l.thick(cx + s * 2.5, 36, cx + s * 2.5 + k * 0.7, fy - 2, 1.4, W_)
        band(p, l, BLACK, lit=1, shade=1)
        bx = cx + s * 2.5 + k * 0.7
        p.poly([(bx - 2, fy - 2), (bx + 2, fy - 2), (bx + 4, fy), (bx - 2, fy)], BLACK[3])
        p.put(bx + 2, fy - 2, BLACK[4])
    # the tailcoat: the tails cut away at a sharp slant behind him
    c = S(42, 58)
    c.poly([(cx - 5 + lean, 17), (cx + 5 + lean, 17), (cx + 5 + lean * 0.5, 30), (cx + 2, 34), (cx - 4, 36), (cx - 11 - lean * 0.4, 46), (cx - 8, 34)], W_)
    band(p, c, BLACK, lit=2, shade=2)
    # the white front and the waistcoat
    p.poly([(cx + 1 + lean, 18), (cx + 4 + lean, 18), (cx + 3 + lean * 0.6, 30), (cx + 1 + lean * 0.6, 30)], LIN[4])
    p.line(cx + 1 + lean, 18, cx + 1 + lean * 0.6, 30, LIN[2])
    p.rect(cx + 2 + lean, 18, 2, 1, BLACK[0])
    for y in (22, 25, 28):
        p.put(cx + 2 + lean * (1 - (y - 18) / 20), y, GOLD[2])
    # the head: long, grey, bald, the eyes sunk deep
    hx, hy = cx + 2 + lean, 12
    h = S(42, 58)
    h.ell(hx, hy, 3.4, 4.4, W_)
    band(p, h, ['#22201e', '#4a4844', '#76726a', '#9c968c', '#bcb6aa'], lit=1, shade=1)
    p.line(hx - 3, hy - 1, hx - 3, hy + 2, '#5a5650')
    p.rect(hx, hy - 1, 3, 1, '#22201e')
    p.put(hx + 1, hy, AMB)
    p.put(hx + 1, hy - 1, HOT)
    p.put(hx + 3, hy, '#ff6a2a')
    p.line(hx, hy + 3, hx + 3, hy + 3, '#3a3634')
    # arms in white gloves; what he holds
    sh = (cx + 3 + lean, 19)
    def glove(x, y):
        p.disc(x, y, 1.4, LIN[4])
        p.put(x - 1, y - 1, '#ffffff')

    def tray(x, y, tilt=0):
        tr = S(42, 58)
        tr.ell(x, y, 7, 1.6, W_, rot=tilt)
        band(p, tr, ['#3a3a44', '#6a6a78', '#9a9aa8', '#c8c8d4', '#f0f0f8'], lit=1, shade=1)
    if f in (0, 1):
        p.thick(*sh, sh[0] + 6, sh[1] + 1, 1.1, BLACK[3])
        p.thick(sh[0] + 6, sh[1] + 1, sh[0] + 9, sh[1] - 4, 1.0, BLACK[3])
        glove(sh[0] + 9, sh[1] - 5)
        tray(sh[0] + 10, sh[1] - 7, 0.05 * (1 if f else -1))
        # a cloche on the tray, gleaming
        cl = S(42, 58)
        cl.ell(sh[0] + 10, sh[1] - 10, 4, 3, W_)
        band(p, cl, ['#3a3a44', '#6a6a78', '#9a9aa8', '#c8c8d4', '#f0f0f8'], lit=1, shade=1)
        p.put(sh[0] + 10, sh[1] - 14, '#c8c8d4')
        p.thick(cx - 3 + lean, 19, cx - 4, 30, 1.0, BLACK[3])
        glove(cx - 4, 31)
    elif f == 2:
        p.thick(*sh, sh[0] + 4, sh[1] - 9, 1.1, BLACK[3])
        glove(sh[0] + 4, sh[1] - 10)
        pl = S(42, 58)
        pl.ell(sh[0] + 9, sh[1] - 13, 3.5, 3.5, W_)
        band(p, pl, LIN, lit=1, shade=1)
        p.put(sh[0] + 9, sh[1] - 13, GOLD[3])
        p.thick(cx - 3 + lean, 19, cx - 6, 26, 1.0, BLACK[3])
        tray(cx - 8, 27, 0.5)
    elif f in (3, 4):
        up = 4 if f == 3 else 0
        bx, by = sh[0] + 3 + (f - 3) * 3, sh[1] - 10 - up
        p.thick(*sh, bx, by + 2, 1.1, BLACK[3])
        glove(bx, by + 2)
        bl = S(42, 58)
        bl.poly([(bx - 1, by + 1), (bx + 1, by + 1), (bx + 4, by - 6), (bx - 2, by - 5)], W_)
        band(p, bl, GOLD, lit=1, shade=1)
        p.put(bx + 1 + (f - 3) * 2, by - 7, GOLD[4])
        # rings of sound off the bell
        for r in (5, 8):
            for a in range(8):
                q = -1.6 + (a - 3.5) * 0.18
                p.put(bx + 1 + math.cos(q) * r, by - 4 + math.sin(q) * r, LIN[3] if f == 3 else LIN[1])
        p.thick(cx - 3 + lean, 19, cx - 4, 30, 1.0, BLACK[3])
        glove(cx - 4, 31)
    else:
        p.thick(*sh, sh[0] + 10, sh[1] + 2, 1.1, BLACK[3])
        glove(sh[0] + 10, sh[1] + 2)
        tray(sh[0] + 15, sh[1] + 1, 0.25)
        # the sweep, drawn as a slanting smear behind the tray
        for k in range(5):
            p.line(sh[0] + 4 + k * 3, sh[1] - 6 + k * 2, sh[0] + 7 + k * 3, sh[1] - 3 + k * 2, LIN[1] if k % 2 else LIN[2])
        p.thick(cx - 3 + lean, 19, cx - 8, 26, 1.0, BLACK[3])
        glove(cx - 9, 26)
    return finish(p)


if __name__ == '__main__':
    from px import sheet as SH
    SH([courtier(i) for i in range(4)] + [page(i) for i in range(4)] + [dog(i) for i in range(4)], '/tmp/c_f1.png', scale=5)
    SH([guard(i) for i in range(4)] + [sheet(i) for i in range(4)], '/tmp/c_f2.png', scale=5)
    SH([butler(i) for i in range(6)], '/tmp/c_f3.png', scale=5)
