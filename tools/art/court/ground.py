"""ground_court.png: the floor, walls, banquet tables and floor pieces of the Sleeping Court"""
import math, random
from kit import *

W_ = '#ffffff'
GOLD = ['#2a1c0c', '#5a3e18', '#8e6a2a', '#c49a44', '#f0d07a']
VEL = ['#14060e', '#2e0c1e', '#4a1630', '#6e2244', '#922e5a']
LIN = ['#3a3430', '#6a625a', '#9a9286', '#cac0b0', '#ece4d4']
WINE = ['#1a0408', '#3a0a12', '#5a1018']
STONE = ['#0e0a10', '#18121a', '#201820', '#2a2028', '#382c34']

SHEET = (360, 312)
MAP = {
    'floor': [0, 0, 240, 240, 1, 1],
    'top': [240, 0, 96, 96, 1, 1],
    'rim': [336, 0, 8, 96, 1, 1],
    'face': [0, 240, 240, 16, 2, 1],
    'lip': [80, 290, 240, 14, 1, 1],
    'orn': [80, 272, 16, 16, 5, 5],
    'low_1x1': [288, 192, 16, 21, 2, 2],
    'low_2x1': [320, 192, 32, 21, 1, 1],
    'low_3x1': [0, 272, 48, 21, 1, 1],
    'low_1x2': [344, 53, 16, 37, 1, 1],
    'low_1x3': [344, 0, 16, 53, 1, 1],
    'low_2x2': [48, 272, 32, 37, 1, 1],
    'piece0': [240, 96, 112, 48, 1, 1],
    'piece1': [240, 144, 64, 48, 1, 1],
    'piece2': [304, 144, 48, 48, 1, 1],
    'piece3': [240, 192, 48, 48, 1, 1],
    'piece4': [288, 214, 64, 26, 1, 1],
}
# dark marble and dim ivory marble, under dust
MD = ['#120c12', '#181018', '#1c141c']
MI = ['#302a2e', '#373034', '#3e363a']


def floor():
    """marble laid in diamonds, black and ivory, gone dull under dust; veins run through it on a slant"""
    p = Pen(240, 240)
    R = random.Random(17)
    for y in range(240):
        for x in range(240):
            # a diamond lattice: 20px diamonds that tile across 240
            u = (x + y) // 20
            v = (x - y + 240) // 20
            dark = (u + v) % 2 == 0
            c = R.choice(MD if dark else MI) if R.random() < 0.08 else (MD if dark else MI)[1]
            p.put(x, y, c)
    # the joints, a hairline on each diamond edge
    for y in range(240):
        for x in range(240):
            if (x + y) % 20 == 0 or (x - y + 240) % 20 == 0:
                p.put(x, y, '#0a060a')
    # veins in the marble, slanted
    for _ in range(26):
        x, y = R.randint(0, 239), R.randint(0, 239)
        for k in range(R.randint(8, 22)):
            x += R.choice((1, 1, 2))
            y += R.choice((-1, 0, 1))
            p.put(x % 240, y % 240, '#5a5052' if R.random() < 0.6 else '#2a2228')
    # a gilt band every half-floor
    for x in range(240):
        for yy in (0, 120):
            p.put(x, yy, GOLD[1] if x % 5 else GOLD[2])
    # crumbs and spilt wine from the feast, long dried
    for _ in range(6):
        cx, cy = R.randint(20, 220), R.randint(20, 220)
        for _ in range(30):
            a, r = R.random() * math.tau, R.random() * 6
            p.put(cx + math.cos(a) * r * 1.5, cy + math.sin(a) * r, WINE[1] if R.random() < 0.6 else WINE[2])
    return p


def top():
    """the tops of the walls: dark stone, plum in the joints"""
    p = Pen(96, 96)
    R = random.Random(2)
    p.rect(0, 0, 96, 96, STONE[0])
    for y in range(0, 96, 12):
        off = 12 if (y // 12) % 2 else 0
        for x in range(-12, 96, 24):
            c = R.choice(STONE[1:4])
            p.rect(x + off + 1, y + 1, 22, 10, c)
            p.rect(x + off + 1, y + 1, 22, 1, STONE[4])
            if R.random() < 0.25:
                p.rect(x + off + R.randint(3, 16), y + 10, R.randint(2, 6), 1, VEL[2])
    return p


def rim():
    p = Pen(8, 96)
    for y in range(96):
        p.put(0, y, GOLD[3] if y % 8 else GOLD[4])
        p.put(1, y, GOLD[1])
        p.put(6, y, GOLD[1])
        p.put(7, y, GOLD[0])
    return p


def face(v):
    """the face of a wall: velvet drapes in heavy folds, gold rope along the top"""
    p = Pen(240, 16)
    fold = 12 if v == 0 else 15
    for x in range(240):
        k = (x % fold) / fold
        c = VEL[3] if k < 0.25 else VEL[2] if k < 0.6 else VEL[1] if k < 0.9 else VEL[0]
        for y in range(2, 16):
            p.put(x, y, c)
        # the hem swags up between folds, at a slant
        sw = int(2 * math.sin(k * math.pi))
        for y in range(15 - sw, 16):
            p.put(x, y, VEL[0])
    for x in range(240):
        p.put(x, 0, GOLD[4] if (x // 2) % 2 else GOLD[3])
        p.put(x, 1, GOLD[2] if (x // 2) % 2 else GOLD[1])
    for x in range(0, 240, fold * 2):
        p.rect(x + 1, 2, 2, 3, GOLD[3])
        p.put(x + 1, 5, GOLD[2])
    return p


def lip():
    """the edge of a pit: marble broken off over the ballroom below"""
    p = Pen(240, 14)
    R = random.Random(4)
    x = 0
    while x < 240:
        w = R.randint(3, 7)
        h = R.randint(3, 7)
        # broken slabs, each with a slanted bottom edge
        for i in range(w):
            hh = h - (i * R.choice((0, 1))) // 2
            p.rect(x + i, 0, 1, max(2, hh), R.choice(MI) if (x // 7) % 2 else R.choice(MD))
            p.put(x + i, max(2, hh), '#06040a')
        x += w
    for x in range(0, 240, 3):
        p.put(x, 8 + R.randint(0, 5), '#140c12')
    return p


def orn(i):
    """on the walls: a sconce, a portrait, a clock face, a gilt mirror, a crest"""
    p = Pen(16, 16)
    if i == 0:
        p.rect(7, 7, 2, 7, GOLD[2])
        p.poly([(4, 12), (12, 12), (9, 14), (7, 14)], GOLD[3])
        p.rect(7, 3, 2, 4, LIN[4])
        p.put(7, 1, '#ffb040')
        p.put(8, 2, '#fff2b0')
    elif i == 1:
        p.rect(2, 1, 12, 14, GOLD[2])
        p.rect(3, 2, 10, 12, '#1a1014')
        p.rect(2, 1, 12, 1, GOLD[4])
        # a sitter, asleep in the picture too
        p.ell(8, 7, 2.5, 3, '#8a7470')
        p.rect(5, 10, 6, 4, VEL[3])
        p.line(6, 7, 7, 7, '#5a3a20')
        p.line(9, 7, 10, 7, '#5a3a20')
    elif i == 2:
        p.disc(8, 8, 6.5, GOLD[2])
        p.disc(8, 8, 5.2, LIN[3])
        p.line(8, 8, 8, 4, '#100a10')
        p.line(8, 8, 11, 7, '#100a10')
        p.put(7, 3, GOLD[4])
    elif i == 3:
        p.poly([(8, 1), (14, 4), (14, 13), (2, 13), (2, 4)], GOLD[2])
        p.poly([(8, 3), (12, 5), (12, 12), (4, 12), (4, 5)], '#3a4456')
        p.line(5, 11, 10, 5, '#7a86a0')
        p.put(8, 1, GOLD[4])
    else:
        p.poly([(3, 3), (13, 3), (13, 9), (8, 14), (3, 9)], VEL[3])
        p.poly([(3, 3), (13, 3), (13, 4), (3, 4)], GOLD[3])
        # a crown over a closed eye
        p.line(5, 8, 11, 8, GOLD[4])
        p.put(5, 7, GOLD[3])
        p.put(8, 6, GOLD[3])
        p.put(11, 7, GOLD[3])
        p.line(6, 10, 10, 10, '#ffb02a')
    return p


def table(w, h):
    """a banquet table as a barrier: a long white cloth with a gold runner, the feast still laid out on it"""
    W, H = 16 * w, 16 * h + 5
    p = Pen(W, H)
    R = random.Random(w * 10 + h)
    deep = 16 * h - 6
    cl = S(W, H)
    cl.rect(0, 0, W, deep, W_)
    band(p, cl, LIN, lit=1, shade=2)
    # the gold runner down the middle
    if w >= h:
        p.rect(0, deep // 2 - 2, W, 4, GOLD[2])
        p.rect(0, deep // 2 - 2, W, 1, GOLD[4])
    else:
        p.rect(W // 2 - 2, 0, 4, deep, GOLD[2])
        p.rect(W // 2 - 2, 0, 1, deep, GOLD[4])
    # plates, goblets, a candle, a bird under a cover
    for k in range(w * h * 2):
        x, y = R.randint(3, W - 4), R.randint(3, deep - 4)
        kind = R.random()
        if kind < 0.45:
            p.ell(x, y, 2.5, 1.6, LIN[4])
            p.put(x, y, R.choice(['#5a3a20', '#7a2236', '#4a5a2a']))
        elif kind < 0.7:
            p.rect(x, y - 2, 1, 3, GOLD[3])
            p.put(x, y - 3, WINE[2])
            p.put(x - 1, y + 1, GOLD[2])
            p.put(x + 1, y + 1, GOLD[2])
        elif kind < 0.85:
            p.rect(x, y - 4, 1, 4, LIN[4])
            p.put(x, y - 5, '#ffb040')
        else:
            p.ell(x, y, 3, 2, GOLD[3])
            p.put(x - 1, y - 1, GOLD[4])
    # the cloth hangs down the front in folds
    for x in range(W):
        k = (x % 6)
        c = LIN[3] if k < 2 else LIN[2] if k < 4 else LIN[1]
        for y in range(deep, H - 1):
            p.put(x, y, c)
    p.rect(0, deep, W, 1, LIN[4])
    for x in range(0, W, 3):
        p.put(x, H - 1, GOLD[3])
        p.put(x + 1, H - 1, GOLD[1])
    return p


def rug():
    """a long carpet runner, velvet with a gold diamond border"""
    p = Pen(112, 48)
    p.rect(2, 2, 108, 44, VEL[2])
    p.rect(4, 4, 104, 40, VEL[1])
    p.rect(8, 8, 96, 32, VEL[2])
    for x in range(2, 110, 3):
        p.put(x, 1, GOLD[3])
        p.put(x, 46, GOLD[3])
    for i in range(5):
        cx = 18 + i * 19
        p.poly([(cx, 14), (cx + 7, 24), (cx, 34), (cx - 7, 24)], VEL[3])
        p.poly([(cx, 18), (cx + 3, 24), (cx, 30), (cx - 3, 24)], GOLD[3] if i % 2 else VEL[4])
    R = random.Random(9)
    for _ in range(70):
        p.put(R.randint(4, 107), R.randint(4, 43), VEL[0])
    return p


def chandelier():
    """a chandelier that came down: the brass ring buckled, the crystals everywhere"""
    p = Pen(64, 48)
    R = random.Random(5)
    for i in range(40):
        a = i / 40 * math.tau
        x, y = 32 + math.cos(a) * 20, 24 + math.sin(a) * 11 + (2 if 0.5 < a < 2.2 else 0)
        p.put(x, y, GOLD[3])
        p.put(x, y + 1, GOLD[1])
    for k in range(8):
        a = k / 8 * math.tau
        x, y = 32 + math.cos(a) * 20, 24 + math.sin(a) * 11
        p.line(x, y, 32, 24, GOLD[2])
        p.rect(x, y - 4, 1, 4, LIN[4])
    for _ in range(30):
        x, y = R.randint(4, 60), R.randint(6, 44)
        p.put(x, y, R.choice(['#c8d8f0', '#ffffff', '#8aa0c0']))
    p.disc(32, 24, 3, GOLD[3])
    p.put(31, 23, GOLD[4])
    return p


def clock():
    """a long-case clock face down on the floor, its pendulum out"""
    p = Pen(48, 48)
    c = S(48, 48)
    c.poly([(8, 8), (34, 4), (40, 40), (14, 44)], W_)
    band(p, c, ['#120a08', '#24140e', '#361e14', '#4a2a1a', '#603822'], lit=1, shade=2)
    p.disc(19, 15, 6, GOLD[3])
    p.disc(19, 15, 4.6, LIN[3])
    p.line(19, 15, 19, 12, '#100a10')
    p.line(19, 15, 22, 16, '#100a10')
    p.line(26, 22, 34, 40, GOLD[2])
    p.disc(34, 41, 3, GOLD[3])
    p.put(33, 40, GOLD[4])
    return p


def feast():
    """a platter dropped on the floor: a roast bird, fruit rolling away"""
    p = Pen(48, 48)
    p.ell(24, 26, 15, 8, GOLD[2])
    p.ell(24, 25, 13, 6.5, GOLD[3])
    b = S(48, 48)
    b.ell(24, 22, 8, 5, W_)
    band(p, b, ['#2a140a', '#5a3018', '#8a5228', '#b07a3a', '#d8a860'], lit=1, shade=1)
    for (x, y, col) in ((8, 36, '#7a2a5a'), (12, 40, '#7a2a5a'), (38, 38, '#6a8a2a'), (42, 34, '#c88a2a')):
        p.disc(x, y, 2, col)
        p.put(x - 1, y - 1, '#ffffff')
    p.rect(30, 16, 1, 4, LIN[4])
    return p


def wine():
    p = Pen(64, 26)
    R = random.Random(13)
    for _ in range(300):
        a, r = R.random() * math.tau, R.random() ** 0.6
        p.put(32 + math.cos(a) * r * 30, 13 + math.sin(a) * r * 11, WINE[1] if r > 0.7 else WINE[2])
    for _ in range(10):
        p.put(R.randint(8, 56), R.randint(5, 21), '#8a2030')
    # the goblet it came from, on its side
    p.rect(44, 10, 6, 3, GOLD[3])
    p.rect(50, 11, 3, 1, GOLD[2])
    p.rect(53, 9, 1, 5, GOLD[3])
    return p


def build(path):
    from PIL import Image
    im = Image.new('RGBA', SHEET, (0, 0, 0, 0))

    def put(name, pens):
        x, y, w, h, n, per = MAP[name]
        for i, q in enumerate(pens):
            im.alpha_composite(core(q), (x + (i % per) * w, y + (i // per) * h))
    put('floor', [floor()])
    put('top', [top()])
    put('rim', [rim()])
    put('face', [face(0), face(1)])
    put('lip', [lip()])
    put('orn', [orn(i) for i in range(5)])
    for (w, h) in ((1, 1), (2, 1), (3, 1), (1, 2), (1, 3), (2, 2)):
        n = 2 if (w, h) == (1, 1) else 1
        put('low_%dx%d' % (w, h), [table(w, h) for _ in range(n)])
    put('piece0', [rug()])
    put('piece1', [chandelier()])
    put('piece2', [clock()])
    put('piece3', [feast()])
    put('piece4', [wine()])
    im.save(path)
    return im


if __name__ == '__main__':
    from PIL import Image
    im = build('/tmp/ground_court.png')
    b = Image.new('RGBA', im.size, (30, 30, 40, 255))
    b.alpha_composite(im)
    b.resize((im.width * 2, im.height * 2), Image.NEAREST).save('/tmp/c_g.png')
