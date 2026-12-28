"""King Dormant and Nurse Hush, and what they carry."""
import math
from kit import *
from cfoes import VEL, GOLD, LIN, SKIN, BLACK, AMB, HOT, SHUT, W_, eye1

ERM = ['#4a4448', '#8a8488', '#c8c2c4', '#e8e2e2', '#ffffff']
ROBE = ['#16040c', '#34081a', '#56102a', '#7c1a3c', '#a02a52']
GOWN = ['#3a3432', '#6a625c', '#9a928a', '#c2b8ac', '#e2d8cc']
FACE = ['#2a1a18', '#5a3e38', '#8a645a', '#b48a7a', '#d8b4a0']
BEARD = ['#3a3836', '#6a6864', '#9a9690', '#c4c0b8', '#e8e4dc']
NAVY = ['#06080e', '#0e1220', '#182034', '#24304c', '#344466']
QUILT = [VEL[1], VEL[3]]

KW, KH = 76, 96
KX, KY = 34, 93


# ---------------------------------------------------------------- the king
def king_body(p, lean=0, near=(20, 'out'), far=(20, 'out'), head=(0, 0), eyes=False, mouth=0, belly=0, crouch=0):
    """the king standing, facing right: a huge velvet robe with ermine, a long nightshirt under it, a beard to his belt.
    near/far: (angle in degrees from horizontal-forward, kind) for each arm. head: (dx, dy). mouth: 0 shut, 1 open, 2 wide"""
    cx, fy = KX, KY
    hip = fy - 30 + crouch
    # the nightshirt showing below the robe, and bare feet
    n = S(KW, KH)
    n.poly([(cx - 9, hip), (cx + 11, hip), (cx + 14, fy - 3), (cx - 12, fy - 2)], W_)
    band(p, n, GOWN, lit=1, shade=2)
    for s in (-1, 1):
        f = S(KW, KH)
        f.ell(cx + s * 5 + 3, fy - 1, 4.2, 1.8, W_)
        band(p, f, FACE, lit=1, shade=1)
    # the far arm, behind the body
    def arm(sx, sy, deg, kind, ramp):
        a = math.radians(deg)
        ex, ey = sx + math.cos(a) * 12, sy - math.sin(a) * 12 + 3
        if kind == 'in':
            hx, hy = ex - 4, ey + 6
        elif kind == 'up':
            hx, hy = ex + math.cos(a) * 9, ey - math.sin(a) * 9
        else:
            hx, hy = ex + math.cos(a) * 10, ey - math.sin(a) * 10 + 1
        sl = S(KW, KH)
        sl.thick(sx, sy, ex, ey, 4.2, W_)
        sl.thick(ex, ey, hx, hy, 3.4, W_)
        band(p, sl, ramp, lit=1, shade=2)
        # an ermine cuff
        c = S(KW, KH)
        c.disc(hx - math.cos(a) * 1.5, hy + math.sin(a) * 1.5, 3.6, W_)
        band(p, c, ERM, lit=1, shade=1)
        h = S(KW, KH)
        h.ell(hx + math.cos(a) * 2.5, hy - math.sin(a) * 2.5, 3.2, 2.6, W_)
        band(p, h, FACE, lit=1, shade=1)
        p.put(hx + math.cos(a) * 4, hy - math.sin(a) * 4 + 1, FACE[1])
    shY = fy - 58 + crouch - belly * 0.3
    arm(cx + 2 + lean, shY + 2, far[0], far[1], ['#0a0206', '#1a040c', '#2e0814', '#44102a', '#58183a'])
    # the robe and the belly under it, one shape: wide at the hem and slanting back, the train dragging behind
    r = S(KW, KH)
    bl = belly
    r.poly([(cx - 9 + lean, shY - 2), (cx + 9 + lean, shY - 2), (cx + 15 + lean * 0.6 + bl, shY + 18), (cx + 13 + bl * 0.6, hip + 4),
            (cx + 6, hip + 8), (cx - 14, fy - 4), (cx - 24 - lean * 0.5, fy - 1), (cx - 17, hip - 6), (cx - 12 + lean * 0.5, shY + 12)], W_)
    r.ell(cx + 6 + lean * 0.6 + bl * 0.6, shY + 24, 10 + bl, 11 + bl * 0.5, W_)
    band(p, r, ROBE, lit=2, shade=4)
    # a fold of the robe down from the shoulder, at a slant
    p.line(cx - 6 + lean, shY + 6, cx - 16, fy - 6, ROBE[1])
    p.line(cx - 5 + lean, shY + 6, cx - 15, fy - 6, ROBE[3])
    # the ermine: a broad band down the front edge and along the hem, black tails dotted in
    def ermine(pts, w):
        n = 0
        for i in range(len(pts) - 1):
            (x0, y0), (x1, y1) = pts[i], pts[i + 1]
            L = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
            for k in range(L):
                t = k / L
                x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
                p.disc(x, y, w, ERM[3])
                p.put(x - 1, y - 1, ERM[4])
                p.put(x + 1, y + w, ERM[1])
                n += 1
                if n % 7 == 3:
                    p.rect(x, y - 1, 1, 2, BLACK[0])
    fx = cx + 6 + lean * 0.6 + bl * 0.6
    ermine([(cx + 9 + lean, shY + 2), (fx + 8 + bl, shY + 20), (fx + 6 + bl * 0.5, shY + 32), (cx + 12, hip + 4)], 2.2)
    ermine([(cx + 10, hip + 6), (cx - 6, hip + 14), (cx - 22 - lean * 0.5, fy - 2)], 1.8)
    # the ermine collar, a cape over the shoulders
    cp = S(KW, KH)
    cp.poly([(cx - 12 + lean, shY - 1), (cx + 12 + lean, shY - 1), (cx + 14 + lean, shY + 6), (cx + 4 + lean, shY + 9), (cx - 10 + lean, shY + 8), (cx - 14 + lean, shY + 4)], W_)
    band(p, cp, ERM, lit=1, shade=2)
    for x in range(-10, 12, 5):
        p.rect(cx + x + lean, shY + 3 + (x % 3), 1, 2, BLACK[0])
    # the head: heavy, jowled, a great nose; the beard long, down over the collar and the chest
    hx, hy = cx + 6 + lean + head[0], shY - 9 + head[1]
    bd = S(KW, KH)
    bd.poly([(hx - 5, hy + 2), (hx + 8, hy + 2), (hx + 9, hy + 10), (hx + 6, hy + 22 + bl * 0.4), (hx + 2, hy + 26 + bl * 0.4), (hx - 1, hy + 17), (hx - 6, hy + 8)], W_)
    band(p, bd, BEARD, lit=1, shade=2)
    for k in range(4):
        p.line(hx - 2 + k * 2.4, hy + 8, hx - 1 + k * 2, hy + 18 + k * 1.5, BEARD[1])
    h = S(KW, KH)
    h.ell(hx, hy - 1, 7.2, 7.4, W_)
    h.ell(hx + 5, hy + 3, 3.6, 3, W_)
    band(p, h, FACE, lit=2, shade=3)
    # bushy brows, the nose, the moustache
    p.line(hx + 1, hy - 4, hx + 7, hy - 5, BEARD[3])
    p.line(hx + 1, hy - 3, hx + 6, hy - 4, BEARD[2])
    nz = S(KW, KH)
    nz.ell(hx + 7.5, hy, 2.2, 2.6, W_)
    band(p, nz, FACE, lit=1, shade=1)
    p.line(hx + 2, hy + 4, hx + 9, hy + 3, BEARD[3])
    p.line(hx + 2, hy + 5, hx + 8, hy + 4, BEARD[2])
    if eyes:
        eye1(p, hx + 3, hy - 2, True)
        p.put(hx + 4, hy - 3, HOT)
    else:
        p.line(hx + 1, hy - 1, hx + 5, hy - 2, SHUT)
        p.line(hx + 1, hy, hx + 4, hy - 1, FACE[1])
    if mouth:
        w, hgt = (2, 2) if mouth == 1 else (4, 4)
        p.rect(hx + 5, hy + 5, w, hgt, '#1a0608')
        p.put(hx + 5, hy + 5, '#5a1018')
    # the near arm, in front
    arm(cx + 4 + lean, shY + 3, near[0], near[1], ROBE)
    return hx, hy


def king(f):
    """0-1 sleepwalking, 2 the embrace, 3 rolled over (face), 4 drawing breath, 5 the snore, 6 the crown thrown,
    7 the blanket over his head, 8 lying dazed, 9-10 walking, awake, 11 rolled over (back)"""
    p = Pen(KW, KH)
    if f in (0, 1, 9, 10):
        k = f % 2 if f < 9 else (f - 9)
        king_body(p, lean=1 + k, near=(4 - k * 3, 'out'), far=(10 + k * 3, 'out'), head=(0, k), eyes=f >= 9, mouth=0 if f >= 9 else k)
    elif f == 2:
        king_body(p, lean=3, near=(-20, 'in'), far=(-10, 'in'), head=(1, 1), eyes=False, mouth=1, crouch=2)
    elif f == 4:
        king_body(p, lean=-3, near=(-60, 'in'), far=(-50, 'in'), head=(-2, -3), eyes=False, mouth=0, belly=4)
    elif f == 5:
        king_body(p, lean=4, near=(-50, 'out'), far=(-40, 'out'), head=(3, 2), eyes=False, mouth=2, crouch=2)
        # the snore, going out of him in slanting gusts
        for i in range(4):
            y = KY - 66 + i * 3
            p.line(KX + 22 + i * 2, y, KX + 34 + i * 3, y - 3 + i, LIN[3] if i % 2 else LIN[2])
    elif f == 6:
        king_body(p, lean=3, near=(55, 'up'), far=(-30, 'out'), head=(1, 0), eyes=True, mouth=1)
    elif f in (3, 11, 8):
        lying(p, f)
    elif f == 7:
        covered(p)
    return finish(p)


def lying(p, f):
    """the king on his side: rolling over (3 face up, 11 back up) or lying dazed (8). His head is to the right"""
    cy = KY - 13
    cx = KX - 2
    up = f != 11
    # the robe, a long heap, lower at the feet end
    r = S(KW, KH)
    r.poly([(cx - 30, cy + 6), (cx - 26, cy - 4), (cx - 8, cy - 11), (cx + 14, cy - 14), (cx + 26, cy - 8), (cx + 28, cy + 8), (cx - 24, cy + 11)], W_)
    band(p, r, ROBE, lit=2, shade=3)
    if up:
        # the nightshirt over the belly, the ermine edge either side of it
        n = S(KW, KH)
        n.poly([(cx - 22, cy - 3), (cx - 4, cy - 10), (cx + 14, cy - 13), (cx + 16, cy - 5), (cx - 2, cy - 1), (cx - 20, cy + 2)], W_)
        band(p, n, GOWN, lit=1, shade=1)
        for (x0, y0, x1, y1) in ((cx - 24, cy - 2, cx + 14, cy - 15), (cx - 22, cy + 3, cx + 16, cy - 3)):
            L = int(abs(x1 - x0))
            for k in range(L):
                x, y = x0 + (x1 - x0) * k / L, y0 + (y1 - y0) * k / L
                p.disc(x, y, 1.4, ERM[3])
                if k % 7 == 3:
                    p.put(x, y, BLACK[0])
        hx, hy = cx + 31, cy - 6
        bd = S(KW, KH)
        bd.poly([(hx - 4, hy + 3), (hx + 5, hy + 4), (hx - 2, hy + 9), (hx - 14, hy + 8), (hx - 10, hy + 3)], W_)
        band(p, bd, BEARD, lit=1, shade=1)
        h = S(KW, KH)
        h.ell(hx, hy - 1, 6.8, 6.4, W_)
        band(p, h, FACE, lit=2, shade=2)
        nz = S(KW, KH)
        nz.ell(hx + 2, hy - 7, 2.2, 2.4, W_)
        band(p, nz, FACE, lit=1, shade=1)
        if f == 8:
            for ex in (hx - 3, hx + 2):
                p.line(ex - 1, hy - 3, ex + 1, hy - 1, SHUT)
                p.line(ex + 1, hy - 3, ex - 1, hy - 1, SHUT)
            p.rect(hx + 3, hy + 1, 2, 2, '#1a0608')
        else:
            p.line(hx - 3, hy - 2, hx, hy - 3, SHUT)
            p.line(hx + 2, hy - 3, hx + 4, hy - 2, SHUT)
        # a bare foot at the other end
        ft = S(KW, KH)
        ft.ell(cx - 32, cy + 3, 2.6, 3.4, W_)
        band(p, ft, FACE, lit=1, shade=1)
    else:
        # the back of him: the ermine cape, the back of his head, folds in the robe
        cp = S(KW, KH)
        cp.ell(cx + 18, cy - 6, 10, 8, W_)
        band(p, cp, ERM, lit=1, shade=2)
        for x in range(-6, 8, 4):
            p.rect(cx + 18 + x, cy - 7 + (x % 3), 1, 2, BLACK[0])
        h = S(KW, KH)
        h.ell(cx + 30, cy - 5, 6, 6, W_)
        band(p, h, FACE, lit=2, shade=2)
        p.line(cx + 26, cy - 1, cx + 34, cy - 2, BEARD[2])
        for k in range(4):
            p.line(cx - 24 + k * 9, cy - 4 + k * -2, cx - 20 + k * 9, cy + 9, ROBE[1])
    # dust kicked up under him
    for k in range(6):
        p.put(cx - 28 + k * 11, KY - 1 - (k % 2), LIN[1])


def covered(p):
    """the king hunched under a great quilted blanket, the face peering out under the edge"""
    cx, fy = KX, KY
    q = S(KW, KH)
    q.ell(cx + 2, fy - 30, 22, 26, W_)
    q.poly([(cx - 22, fy - 30), (cx + 24, fy - 30), (cx + 27, fy - 1), (cx - 26, fy - 1)], W_)
    q.poly([(cx - 4, fy - 56), (cx + 2, fy - 64), (cx + 8, fy - 54)], W_)
    band(p, q, ROBE, lit=2, shade=4)
    # quilting: diamonds stitched in gold, on the slant
    for k in range(-60, 60, 9):
        for t in range(0, 70):
            for sgn in (1, -1):
                x, y = cx + k + t * 0.5 * sgn, fy - 1 - t
                if q.on(x, y) and q.on(x + 2, y) and q.on(x - 2, y):
                    p.put(x, y, ROBE[1] if t % 9 else GOLD[3])
    # the gold fringe along the bottom
    for x in range(cx - 25, cx + 27, 2):
        p.rect(x, fy - 2, 1, 2, GOLD[3])
    # the face, peeking out of a gap at the front
    p.ell(cx + 18, fy - 40, 6, 5, '#0a0206')
    h = S(KW, KH)
    h.ell(cx + 19, fy - 40, 4.4, 3.8, W_)
    band(p, h, FACE, lit=1, shade=1)
    p.line(cx + 18, fy - 41, cx + 21, fy - 42, SHUT)
    p.line(cx + 16, fy - 37, cx + 22, fy - 37, BEARD[3])


def crown(f):
    """his crown: gold, five points, rubies. 0 face on, 1 edge on (spinning)"""
    p = Pen(20, 14)
    c = S(20, 14)
    if f == 0:
        c.poly([(2, 12), (18, 12), (18, 5), (15, 8), (13, 2), (10, 7), (7, 2), (5, 8), (2, 5)], W_)
        band(p, c, GOLD, lit=1, shade=1)
        p.rect(2, 10, 17, 2, GOLD[2])
        for x in (5, 10, 15):
            p.put(x, 10, '#c02040')
        for x in (2, 7, 13, 18):
            p.put(x, 4 if x in (7, 13) else 5, '#fff2b0')
    else:
        c.poly([(7, 12), (13, 12), (13, 3), (11, 6), (10, 1), (9, 6), (7, 3)], W_)
        band(p, c, GOLD, lit=1, shade=1)
        p.put(10, 10, '#c02040')
    return finish(p)


# ---------------------------------------------------------------- the nurse
NW, NH = 46, 70
NX, NY = 22, 68


def nanny(f):
    """Nurse Hush: very tall and thin, navy dress to the floor, a white apron, a starched cap with wings. Amber eyes, always open.
    0-1 walking, 2 pushing, 3-4 singing, 5 throwing the blanket, 6-7 the rattle (up, down), 8 dazed"""
    p = Pen(NW, NH)
    cx, fy = NX, NY
    lean = [1, 1, 6, 0, 0, 3, 2, 3, -2][f]
    sway = [0, 1, 0, -1, 1, 0, 0, 0, 2][f]
    shY = fy - 46
    # the far arm
    def arm(sx, sy, ex, ey, hx, hy, ramp):
        a = S(NW, NH)
        a.thick(sx, sy, ex, ey, 1.4, W_)
        a.thick(ex, ey, hx, hy, 1.2, W_)
        band(p, a, ramp, lit=1, shade=1)
        p.rect(hx - 1, hy - 1, 2, 1, LIN[4])
        p.disc(hx, hy + 1, 1.3, '#c8b8b0')
    sx, sy = cx + lean, shY + 2
    if f == 2:
        arm(sx, sy, sx + 6, sy + 6, sx + 13, sy + 9, NAVY[:])
    elif f in (3, 4):
        arm(sx, sy, sx + 2, sy + 8, sx + 5, sy + 10 - (f - 3), NAVY)
    elif f == 5:
        arm(sx, sy, sx - 6, sy - 4, sx - 10, sy - 10, NAVY)
    elif f == 8:
        arm(sx, sy, sx - 3, sy + 8, sx - 5, sy + 15, NAVY)
    else:
        arm(sx, sy, sx - 2, sy + 9, sx - 2 + sway, sy + 17, NAVY)
    # the dress: narrow at the waist, falling to a hem that slants back behind her
    d = S(NW, NH)
    d.poly([(cx - 3 + lean, shY - 1), (cx + 3 + lean, shY - 1), (cx + 3 + lean * 0.7, shY + 12), (cx + 8 + lean * 0.2, fy - 10), (cx + 11, fy),
            (cx - 12 - lean * 0.3, fy), (cx - 17 - lean * 0.4 - sway, fy - 2), (cx - 4 + lean * 0.5, shY + 14)], W_)
    band(p, d, NAVY, lit=2, shade=3)
    # the apron, long and stiff, its edge sharp
    ap = S(NW, NH)
    ap.poly([(cx + 0.5 + lean * 0.8, shY + 5), (cx + 3 + lean * 0.7, shY + 5), (cx + 5 + lean * 0.2, fy - 7), (cx + 1, fy - 5), (cx - 1 + lean * 0.5, shY + 14)], W_)
    band(p, ap, LIN, lit=1, shade=2)
    p.line(cx - 3 + lean * 0.5, shY + 14, cx + 4 + lean * 0.6, shY + 13, LIN[1])
    # the white collar and the puffed sleeve tops
    p.line(cx - 2 + lean, shY, cx + 4 + lean, shY - 1, LIN[4])
    sl = S(NW, NH)
    sl.ell(cx + 1 + lean, shY + 2, 3.2, 2.6, W_)
    band(p, sl, NAVY, lit=1, shade=1)
    # a chatelaine of keys at her waist
    for k in range(3):
        p.line(cx - 3 + lean * 0.5 - k, shY + 15, cx - 4 + lean * 0.4 - k * 2, shY + 20 + k, GOLD[3])
    # the neck, long, and the head
    p.thick(cx + 1 + lean, shY - 1, cx + 1 + lean * 1.1, shY - 5, 0.8, '#b4a096')
    hx, hy = cx + 2 + lean * 1.2 + (1 if f in (3, 4) else 0), shY - 9 + (2 if f == 8 else 0)
    h = S(NW, NH)
    h.ell(hx, hy, 3.6, 4.8, W_)
    h.ell(hx + 2, hy + 3, 1.8, 1.6, W_)
    band(p, h, ['#2a2024', '#5a4848', '#8a7470', '#b4a096', '#d8c8bc'], lit=1, shade=1)
    # hair in a tight bun behind
    p.disc(hx - 4, hy - 1, 2, '#2a1a14')
    p.put(hx - 5, hy - 2, '#4a2e20')
    # the cap: starched white, its two wings sweeping up and back at a hard slant
    cp = S(NW, NH)
    cp.poly([(hx - 3, hy - 3), (hx + 3, hy - 4), (hx + 1, hy - 7), (hx - 6, hy - 12), (hx - 4, hy - 6), (hx - 10, hy - 8), (hx - 5, hy - 3)], W_)
    band(p, cp, LIN, lit=1, shade=1)
    p.put(hx + 1, hy - 5, '#c02040')
    if f == 8:
        p.line(hx, hy - 1, hx + 2, hy + 1, SHUT)
        p.line(hx + 2, hy - 1, hx, hy + 1, SHUT)
    else:
        eye1(p, hx + 1, hy, True)
    # the mouth: a thin line, or a little round O while she sings
    if f in (3, 4):
        p.rect(hx + 2, hy + 2, 1, 1 + (f - 3), '#3a0a12')
    else:
        p.line(hx + 1, hy + 2, hx + 2, hy + 2, '#5a3a3a')
    # the near arm and what it holds
    sx, sy = cx + 2 + lean, shY + 2
    if f == 2:
        arm(sx, sy, sx + 7, sy + 5, sx + 14, sy + 7, NAVY)
    elif f in (3, 4):
        arm(sx, sy, sx + 3, sy + 7, sx + 6, sy + 9 - (f - 3), NAVY)
    elif f == 5:
        arm(sx, sy, sx + 6, sy - 6, sx + 10, sy - 13, NAVY)
        bl = S(NW, NH)
        bl.poly([(sx + 8, sy - 14), (sx + 18, sy - 20), (sx + 22, sy - 12), (sx + 12, sy - 8)], W_)
        band(p, bl, ROBE, lit=1, shade=1)
        p.put(sx + 15, sy - 14, GOLD[3])
    elif f in (6, 7):
        up = f == 6
        ex, ey = (sx + 4, sy - 6) if up else (sx + 8, sy + 2)
        hx2, hy2 = (sx + 6, sy - 13) if up else (sx + 14, sy + 4)
        arm(sx, sy, ex, ey, hx2, hy2, NAVY)
        # the rattle: a silver handle, a ball of beads on the end
        a = math.atan2(hy2 - ey, hx2 - ex)
        rx, ry = hx2 + math.cos(a) * 6, hy2 + math.sin(a) * 6
        p.line(hx2, hy2, rx, ry, '#c8c8d4')
        r = S(NW, NH)
        r.disc(rx, ry, 3, W_)
        band(p, r, ['#3a3a44', '#6a6a78', '#9a9aa8', '#c8c8d4', '#f0f0f8'], lit=1, shade=1)
        for k in range(3):
            q = a + (k - 1) * 0.8
            p.put(rx + math.cos(q) * 5, ry + math.sin(q) * 5, '#f0a0c0' if k % 2 else LIN[4])
    elif f == 8:
        arm(sx, sy, sx + 2, sy + 9, sx + 3, sy + 16, NAVY)
    else:
        arm(sx, sy, sx + 2, sy + 9, sx + 2 - sway, sy + 17, NAVY)
    return finish(p)


def pram(f):
    """a great black carriage pram, hood up, with something in it that looks back at you. f: the wheels turning"""
    p = Pen(40, 32)
    # wheels: big at the back, smaller at the front, spokes turning
    for (x, y, r) in ((11, 24, 6.5), (30, 25, 5.5)):
        p.disc(x, y, r, BLACK[1])
        p.disc(x, y, r - 1.2, BLACK[3])
        p.disc(x, y, r - 2.2, '#00000000' if False else BLACK[0])
        for k in range(4):
            a = k * math.pi / 4 + f * math.pi / 8
            p.line(x - math.cos(a) * (r - 1), y - math.sin(a) * (r - 1), x + math.cos(a) * (r - 1), y + math.sin(a) * (r - 1), GOLD[2])
        p.put(x, y, GOLD[4])
    # the body: a boat-shaped tub, black lacquer, a gold line round it
    b = S(40, 32)
    b.poly([(5, 10), (35, 11), (33, 19), (27, 21), (10, 21), (6, 17)], W_)
    band(p, b, BLACK, lit=1, shade=2)
    p.line(6, 12, 34, 13, GOLD[3])
    p.line(8, 18, 30, 19, GOLD[1])
    # the hood, folded up at the back in slanting ribs
    hd = S(40, 32)
    hd.poly([(4, 11), (8, 1), (16, 0), (20, 4), (18, 11)], W_)
    band(p, hd, BLACK, lit=1, shade=2)
    for k in range(3):
        p.line(7 + k * 4, 11, 9 + k * 4, 1 + k, BLACK[4])
    # the dark under the hood: two eyes
    p.poly([(16, 11), (18, 5), (21, 6), (21, 11)], BLACK[0])
    p.put(19, 8, AMB)
    p.put(19, 7, HOT)
    p.put(21, 8, AMB)
    # lace over the edge, and the handle sticking out behind at a slant
    for x in range(20, 33, 2):
        p.put(x, 10, LIN[4])
        p.put(x + 1, 11, LIN[3])
    p.line(5, 11, -2, 4, '#c8c8d4')
    p.line(-3, 4, -1, 2, '#c8c8d4')
    return finish(p)


def tuck(f):
    """the blanket she throws: 0-1 in the air, flapping, 2 come down flat"""
    p = Pen(48, 32)
    q = S(48, 32)
    if f < 2:
        k = f * 2 - 1
        q.poly([(4, 12 + k * 3), (20, 4 - k), (44, 8 + k * 2), (40, 22 - k * 2), (24, 28 + k), (8, 24 - k * 3)], W_)
    else:
        q.poly([(2, 14), (22, 8), (46, 12), (44, 22), (22, 28), (4, 24)], W_)
    band(p, q, ROBE, lit=1, shade=2)
    for k in range(-40, 60, 7):
        for t in range(32):
            for sgn in (1, -1):
                x, y = k + t * 0.8 * sgn, t
                if q.on(x, y) and q.on(x + 1, y) and q.on(x - 1, y):
                    p.put(x, y, ROBE[1])
    for k in range(-40, 60, 7):
        for t in range(0, 32, 4):
            x, y = k + t * 0.8, t
            if q.on(x, y):
                p.put(x, y, GOLD[3])
    # a fringe of gold along one edge
    for x in range(4, 44, 3):
        for y in range(31, 0, -1):
            if q.on(x, y):
                p.put(x, y + 1, GOLD[2])
                break
    return finish(p)


if __name__ == '__main__':
    from px import sheet as SH
    SH([king(i) for i in range(12)], '/tmp/c_k.png', scale=3)
    SH([nanny(i) for i in range(9)] + [pram(0), pram(1), tuck(0), tuck(1), tuck(2), crown(0), crown(1)], '/tmp/c_n.png', scale=3)
