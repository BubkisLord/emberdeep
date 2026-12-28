"""Flat-band pixel shading for the Specimen Hall: shapes are filled solid, then lit in hard bands from the top left."""
import math, sys
sys.path.insert(0, '/home/user/art')
from px import Pen, hexc, celify


class Shape(Pen):
    """a mask: draw into it with any colour, then band() paints it into a real pen with a ramp"""

    def on(self, x, y):
        return 0 <= x < self.w and 0 <= y < self.h and self.p[x, y][3] > 0


def S(w, h):
    return Shape(w, h)


WHITE = '#ffffff'


def band(dst, sh, ramp, lit=2, shade=3, dx=-1, dy=-1, rim=True, ox=0, oy=0):
    """paint shape sh into dst: ramp = [deep, shadow, base, light, highlight]. Pixels near the lit edge (up-left) take
    light; near the far edge (down-right) take shadow; a 1px highlight on the very lit rim; a 1px deep line on the far rim."""
    for (x, y) in logical(sh):
        if True:
            if not sh.on(x, y):
                continue
            # distance to the edge toward the light
            dl = 99
            for k in range(1, lit + 2):
                if not sh.on(x + dx * k, y + dy * k) or not sh.on(x + dx * k, y) and dx and k == 1:
                    dl = k
                    break
            ds = 99
            for k in range(1, shade + 2):
                if not sh.on(x - dx * k, y - dy * k):
                    ds = k
                    break
            c = ramp[2]
            if ds <= shade:
                c = ramp[1]
            if dl <= lit:
                c = ramp[3]
            if rim and dl == 1 and len(ramp) > 4:
                c = ramp[4]
            if rim and ds == 1 and dl > 1:
                c = ramp[0]
            dst.put(x + ox, y + oy, c)


def fill(dst, sh, c):
    for (x, y) in logical(sh):
        if sh.on(x, y):
            dst.put(x, y, c)


def poly(dst, pts, c):
    dst.poly(pts, c)


def eye(dst, x, y, big=False, col='#ffb02a', hot='#fff2b0'):
    """the glowing eye every creature here has"""
    dst.put(x, y, col)
    if big:
        dst.put(x + 1, y, col)
        dst.put(x, y - 1, '#ff6a2a')
        dst.put(x + 1, y - 1, hot)
    else:
        dst.put(x, y - 1, hot)


def stitch(dst, x0, y0, x1, y1, c, every=3):
    n = int(max(abs(x1 - x0), abs(y1 - y0)))
    a = math.atan2(y1 - y0, x1 - x0)
    nx, ny = -math.sin(a), math.cos(a)
    for i in range(0, n + 1, every):
        t = i / max(1, n)
        x = x0 + (x1 - x0) * t
        y = y0 + (y1 - y0) * t
        dst.put(x + nx, y + ny, c)
        dst.put(x - nx, y - ny, c)
    dst.line(x0, y0, x1, y1, c)


def finish(p, passes=1, contrast=1.08):
    celify(p, passes=passes, contrast=contrast, sat=1.0)
    return p


def cline(dst, mask, x0, y0, x1, y1, c):
    """a line drawn only where the mask is"""
    n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
    for i in range(n + 1):
        t = i / max(1, n)
        x, y = int(round(x0 + (x1 - x0) * t)), int(round(y0 + (y1 - y0) * t))
        if mask.on(x, y):
            dst.put(x, y, c)


def _rect(self, x, y, w, h, c):
    """a rectangle snapped to whole pixels once, so a half-pixel origin never leaves gaps"""
    x0, y0 = int(math.floor(x + 0.5)), int(math.floor(y + 0.5))
    for j in range(int(round(h))):
        for i in range(int(round(w))):
            self.put(x0 + i, y0 + j, c)


Pen.rect = _rect


# ---------- room to spare: every pen is drawn with a margin, so nothing that reaches past the frame is cut off.
# Coordinates stay as written; build.py crops each sprite to what was actually drawn.
PAD = 10
_init0 = Pen.__init__


def _init(self, w, h):
    _init0(self, w + 2 * PAD, h + 2 * PAD)
    self.pad = PAD
    self.lw, self.lh = w, h


def _put(self, x, y, c):
    x, y = int(round(x)) + self.pad, int(round(y)) + self.pad
    if 0 <= x < self.w and 0 <= y < self.h:
        self.p[x, y] = hexc(c) if isinstance(c, str) else c


def _get(self, x, y):
    x, y = int(x) + self.pad, int(y) + self.pad
    if 0 <= x < self.w and 0 <= y < self.h:
        return self.p[x, y]
    return (0, 0, 0, 0)


def _blit(self, other, ox, oy):
    for y in range(other.h):
        for x in range(other.w):
            c = other.p[x, y]
            if c[3]:
                self.put(ox + x - other.pad, oy + y - other.pad, c)


Pen.__init__ = _init
Pen.put = _put
Pen.get = _get
Pen.solid = lambda self, x, y: self.get(x, y)[3] > 0
Pen.blit = _blit
Shape.on = lambda self, x, y: self.get(x, y)[3] > 0


def logical(sh):
    """every pixel position of a pen, in the coordinates its drawing uses"""
    return ((x, y) for y in range(-sh.pad, sh.h - sh.pad) for x in range(-sh.pad, sh.w - sh.pad))


def core(p):
    """the frame as drawn, margin trimmed off"""
    return p.im.crop((p.pad, p.pad, p.pad + p.lw, p.pad + p.lh))
