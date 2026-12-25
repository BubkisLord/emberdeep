// sprites.js — pixel art: painting it, outlining it, loading it from js/art, drawing it.
'use strict';
{
  const S = (G.sprites = {});
  const mk = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, w);
    c.height = Math.max(1, h);
    return c;
  };
  G.canvas = mk;
  function variant(src, fn) {
    const c = mk(src.width, src.height);
    const x = c.getContext('2d');
    fn(x, src);
    return c;
  }
  // hit flash: the art goes white but its dark rim stays, so a struck thing still reads as itself (built once per frame, then cached)
  const white = src =>
    variant(src, (x, s) => {
      x.drawImage(s, 0, 0);
      try {
        const im = x.getImageData(0, 0, s.width, s.height);
        const D = im.data;
        for (let k = 0; k < D.length; k += 4) {
          if (!D[k + 3]) continue;
          if (D[k] * 0.3 + D[k + 1] * 0.59 + D[k + 2] * 0.11 < 26) {
            D[k] = 11;
            D[k + 1] = 8;
            D[k + 2] = 20;
          } else {
            D[k] = D[k + 1] = D[k + 2] = 255;
          }
        }
        x.putImageData(im, 0, 0);
      } catch (e) {
        x.globalCompositeOperation = 'source-in';
        x.fillStyle = '#fff';
        x.fillRect(0, 0, s.width, s.height);
      }
    });
  G.tint = (src, col, a = 0.5) =>
    variant(src, (x, s) => {
      x.drawImage(s, 0, 0);
      x.globalCompositeOperation = 'source-atop';
      x.globalAlpha = a;
      x.fillStyle = col;
      x.fillRect(0, 0, s.width, s.height);
    });
  function outline(src, col) {
    // grows canvas by 1px each side
    const c = mk(src.width + 2, src.height + 2);
    const x = c.getContext('2d');
    for (const [dx, dy] of [
      [0, 1],
      [2, 1],
      [1, 0],
      [1, 2],
    ])
      x.drawImage(src, dx, dy);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = col;
    x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'source-over';
    x.drawImage(src, 1, 1);
    return c;
  }
  G.outline = outline;
  G.white = white;
  /**
   * A sprite's pixels are painted the first time somebody looks at them, or in an idle moment, so that starting the game
   * does not have to wait for well over a thousand of them.
   *   frames  the finished pictures, outlined          raw    the same without outline (null if it has none)
   *   white   the pictures of a hit, made on demand    w, h, ox, oy   size and origin, known from the start
   */
  class Sprite {
    constructor(name, count, w, h, paintFrames, o) {
      const rim = o.outline !== false;
      this.name = name;
      this.count = count;
      this.paintFrames = paintFrames;
      this.outlined = rim;
      this.rim = o.outline || '#0b0910';
      this.w = w + (rim ? 2 : 0);
      this.h = h + (rim ? 2 : 0);
      this.ox = o.ox != null ? o.ox : (this.w / 2) | 0;
      this.oy = o.oy != null ? o.oy : (this.h / 2) | 0;
      this.fps = o.fps || 6;
      this.order = null;
      this.forget();
    }
    /** paint again at the next look (a picture file has arrived) */
    forget() {
      this.plain = this.done = null;
      this.white = [];
    }
    get raw() {
      if (!this.done) this.finish();
      return this.outlined ? this.plain : null;
    }
    get frames() {
      if (!this.done) this.finish();
      return this.done;
    }
    finish() {
      this.plain = this.paintFrames();
      const all = this.outlined ? this.plain.map(f => outline(f, this.rim)) : this.plain;
      this.done = this.order ? this.order.map(i => all[i]) : all;
    }
  }
  const waiting = [];
  const add = sprite => {
    const there = S[sprite.name];
    if (there && there.fromFile) return there; // a picture from js/art always wins
    waiting.push(sprite);
    return (S[sprite.name] = sprite);
  };
  /** let a sprite's frames be shown in another order, with repeats: variants of a tile that should turn up more often */
  G.arrange = (name, order) => {
    S[name].order = order;
  };
  /** paint what is still waiting, a few milliseconds at a time */
  G.warmSprites = () => {
    const later = window.requestIdleCallback || (fn => setTimeout(fn, 60));
    const step = () => {
      const until = performance.now() + 5;
      while (waiting.length && performance.now() < until) {
        const sprite = waiting.shift();
        if (S[sprite.name] === sprite && !sprite.done) sprite.finish();
      }
      if (waiting.length) later(step);
    };
    later(step);
  };
  /** Art from the pictures in js/art. A sprite is called <sheet>_<name>, or with wholeNames just <name>. Every name exists at once, empty and the right size; the pixels follow when their picture arrives. G.artReady: all are in */
  G.artLoad = (sheets, { wholeNames } = {}) => {
    const loading = Object.entries(sheets).map(([sheet, list]) =>
      loadSheet(sheet, wholeNames ? '' : sheet + '_', list),
    );
    G.artReady = Promise.all([G.artReady, ...loading]);
  };
  const loadSheet = (sheet, prefix, list) =>
    new Promise(done => {
      let picture = null;
      const sprites = Object.entries(list).map(([name, [x, y, w, h, count, perRow, ox, oy, rim]]) => {
        const paintFrame = i => {
          const c = mk(w, h);
          const ctx = c.getContext('2d');
          if (picture === 'missing' && !sheet.startsWith('ground_')) {
            // never an enemy nobody can see: a plain shape until the picture comes
            ctx.fillStyle = '#5a5060';
            ctx.beginPath();
            ctx.ellipse(w / 2, h / 2, w * 0.4, h * 0.4, 0, 0, 7);
            ctx.fill();
          } else if (picture && picture !== 'missing') {
            ctx.drawImage(picture, x + (i % perRow) * w, y + ((i / perRow) | 0) * h, w, h, 0, 0, w, h);
          }
          return c;
        };
        const paintFrames = () => Array.from({ length: count }, (_, i) => paintFrame(i));
        const sprite = add(new Sprite(prefix + name, count, w, h, paintFrames, { ox, oy, outline: rim }));
        sprite.fromFile = true;
        return sprite;
      });
      const arrived = what => {
        picture = what;
        for (const sprite of sprites) {
          if (sprite.done) waiting.push(sprite);
          sprite.forget();
        }
        if (G.artFresh) G.artFresh();
        G.emit('art', sheet);
        done();
      };
      const fetchPicture = tries => {
        const image = new Image();
        image.onload = () => arrived(image);
        image.onerror = () => {
          if (tries === 3) arrived('missing');
          setTimeout(() => fetchPicture(tries + 1), Math.min(8000, 400 * (tries + 1)));
        };
        image.src = 'js/art/' + sheet + '.png' + (tries ? '?' + tries : '');
      };
      fetchPicture(0);
    });
  /** Pixel art from strings. pal: {char:'#rgb'}; '.' and ' ' transparent. frames: array of multi-line strings (or arrays of rows).
   *  opts: ox,oy (origin, default centre; use oy near the feet for characters), outline (colour|false), fps */
  G.sprite = (name, { pal, frames, ...o }) => {
    const toRows = text =>
      text
        .replace(/^\n|\n\s*$/g, '')
        .split('\n')
        .map(row => row.trimEnd());
    const all = frames.map(f => (Array.isArray(f) ? f : toRows(f)));
    const paintFrame = rows => {
      const c = mk(Math.max(...rows.map(r => r.length)), rows.length);
      const x = c.getContext('2d');
      rows.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
          const col = pal[row[i]];
          if (!col) continue;
          x.fillStyle = col;
          x.fillRect(i, j, 1, 1);
        }
      });
      return c;
    };
    const w = Math.max(1, ...all[0].map(r => r.length));
    return add(new Sprite(name, all.length, w, Math.max(1, all[0].length), () => all.map(paintFrame), o));
  };
  /** Pixel art from code: fn(px, f, ctx) per frame. px(x,y,w,h,col) fills crisp rects; px.disc(cx,cy,r,col); px.ell(cx,cy,rx,ry,col); px.line(x0,y0,x1,y1,col,thick).
   *  fn runs later, when the sprite is first drawn: it must not depend on anything that changes. */
  G.paint = (name, w, h, nFrames, fn, o = {}) => {
    const paintFrames = () =>
      Array.from({ length: nFrames }, (_, f) => {
        const c = mk(w, h);
        const x = c.getContext('2d');
        fn(G.pen(x), f, x);
        return c;
      });
    return add(new Sprite(name, nFrames, Math.max(1, w | 0), Math.max(1, h | 0), paintFrames, o));
  };
  /** crisp polygon fill, no soft edges */
  G.poly = (x, pts, col) => {
    x.fillStyle = col;
    const ys = pts.map(p => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const X = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i];
        const [bx, by] = pts[(i + 1) % pts.length];
        if (ay <= y + 0.5 !== by <= y + 0.5) X.push(ax + ((y + 0.5 - ay) / (by - ay)) * (bx - ax));
      }
      X.sort((a, b) => a - b);
      for (let i = 0; i + 1 < X.length; i += 2) {
        const a = Math.round(X[i]);
        const b = Math.round(X[i + 1]);
        if (b > a) x.fillRect(a, y, b - a, 1);
      }
    }
  };
  // one jointed arm or leg, shaded like the sprites: lit from the upper left, creased cloth, a cuff and a gloved or bony hand.
  // ramp and hand are five colours, dark to light. o: w width at the shoulder, w1 at the wrist, bend, side, cuff colours, claw, plain (no creases), flash
  G.limb = (c, x0, y0, x1, y1, ramp, hand, o = {}) => {
    const w = o.w || 7;
    const w1 = o.w1 || w * 0.72;
    const sd = o.side || 1;
    const bend = o.bend ?? 5;
    const hw = o.hw || w1 * 0.62 + 0.8;
    const len = o.len || hw * 1.5;
    const O = '#0b0910';
    const FL = '#fff';
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    const mx = (x0 + x1) / 2 + sd * bend;
    const my = (y0 + y1) / 2 + bend * 0.65;
    const wm = (w + w1) / 2 + 0.6;
    const a = Math.atan2(y1 - my, x1 - mx);
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const l1 = Math.hypot(mx - x0, my - y0) || 1;
    const P = [
      [x0, y0, mx, my, w / 2, wm / 2, ramp, 0],
      [mx, my, x1, y1, wm / 2, w1 / 2, ramp, l1],
    ];
    const cu = o.cuff;
    if (cu) P.push([x1 - ca * 2.6, y1 - sa * 2.6, x1, y1, w1 / 2 + 0.5, w1 / 2 + 1, cu, -1]);
    if (hand) {
      P.push([x1 + ca * 0.6, y1 + sa * 0.6, x1 + ca * len * 0.75, y1 + sa * len * 0.75, hw * 0.8, hw, hand, -1]);
      const n = o.claw ? 3 : 4;
      const f = o.claw ? len * 1.1 : hw * 0.7;
      for (let i = 0; i < n; i++) {
        const q = (i / (n - 1) - 0.5) * 2;
        const X = x1 + ca * len * 0.8 - sa * q * hw * 0.8;
        const Y = y1 + sa * len * 0.8 + ca * q * hw * 0.8;
        const b = a + q * (o.claw ? 0.5 : 0.12);
        P.push([X, Y, X + Math.cos(b) * f, Y + Math.sin(b) * f, hw * 0.36, hw * 0.28, hand, -2]);
      }
    }
    const R = w + hw + len * 2 + 3;
    const X0 = Math.floor(Math.min(x0, mx, x1) - R);
    const X1 = Math.ceil(Math.max(x0, mx, x1) + R);
    const Y0 = Math.floor(Math.min(y0, my, y1) - R);
    const Y1 = Math.ceil(Math.max(y0, my, y1) + R);
    const W = X1 - X0;
    const M = new Array(W * (Y1 - Y0));
    for (const [ax, ay, bx, by, r0, r1, rp, al] of P) {
      const vx = bx - ax;
      const vy = by - ay;
      const L = vx * vx + vy * vy || 1;
      const l = Math.sqrt(L);
      const r = Math.max(r0, r1) + 1.2;
      for (let y = Math.max(Y0, Math.floor(Math.min(ay, by) - r)); y < Math.min(Y1, Math.max(ay, by) + r); y++) {
        for (let x = Math.max(X0, Math.floor(Math.min(ax, bx) - r)); x < Math.min(X1, Math.max(ax, bx) + r); x++) {
          const px = x + 0.5 - ax;
          const py = y + 0.5 - ay;
          const t = Math.max(0, Math.min(1, (px * vx + py * vy) / L));
          const dx = px - vx * t;
          const dy = py - vy * t;
          const d = Math.hypot(dx, dy);
          const q = r0 + (r1 - r0) * t;
          const k = (y - Y0) * W + x - X0;
          if (d > q + 1) continue;
          if (d > q) {
            if (!M[k] || al === -1) {
              M[k] = O;
            } else if (al === -2) M[k] = rp[0];
            continue;
          }
          const u = d / q;
          const nx = d ? (dx / d) * u : 0;
          const ny = d ? (dy / d) * u : 0;
          let v = nx * -0.53 + ny * -0.63 + Math.sqrt(1 - u * u) * 0.57;
          if (al >= 0 && q > 2 && !o.plain) {
            const s = (dx * vy - dy * vx) / l;
            const g = al + t * l;
            if (Math.sin(g * 0.95 + s * 0.9) > 0.62) v -= 0.24;
            if (al && t < 0.12) v -= 0.15;
          }
          M[k] = o.flash ? FL : rp[Math.max(0, Math.min(4, Math.floor((v + 0.12) * 4.9)))];
        }
      }
    }
    for (let y = 0; y < Y1 - Y0; y++) {
      for (let x = 0; x < W; ) {
        const q = M[y * W + x];
        let n = 1;
        if (q) {
          while (x + n < W && M[y * W + x + n] === q) n++;
          c.fillStyle = q;
          c.fillRect(X0 + x, Y0 + y, n, 1);
        }
        x += n;
      }
    }
  };
  G.pen = x => {
    const px = (X, Y, W, H, c) => {
      x.fillStyle = c;
      x.fillRect(Math.round(X), Math.round(Y), Math.round(W), Math.round(H));
    };
    px.ell = (cx, cy, rx, ry, c) => {
      x.fillStyle = c;
      for (let y = Math.ceil(-ry); y <= ry; y++) {
        const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry || 1))));
        if (hw > 0) x.fillRect(Math.round(cx) - hw, Math.round(cy + y), hw * 2, 1);
      }
    };
    px.disc = (cx, cy, r, c) => px.ell(cx, cy, r, r, c);
    px.line = (x0, y0, x1, y1, c, t = 1) => {
      x.fillStyle = c;
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
      for (let i = 0; i <= n; i++) {
        x.fillRect(
          Math.round(x0 + ((x1 - x0) * i) / n - (t - 1) / 2),
          Math.round(y0 + ((y1 - y0) * i) / n - (t - 1) / 2),
          t,
          t,
        );
      }
    };
    px.x = x;
    return px;
  };
  /** Draw sprite at world/ctx coords. o: flip, flash(bool), alpha, rot, sx, sy (scale). f may be fractional. */
  G.draw = (ctx, name, f, x, y, o) => {
    const s = S[name];
    if (!s) return;
    const i = ((Math.floor(f) % s.frames.length) + s.frames.length) % s.frames.length;
    let img = s.frames[i];
    if (o && o.flash) img = s.white[i] || (s.white[i] = white(img));
    x = Math.round(x);
    y = Math.round(y);
    if (!o || (!o.flip && !o.rot && !o.alpha && !o.sx && !o.sy)) {
      ctx.drawImage(img, x - s.ox, y - s.oy);
      return;
    }
    ctx.save();
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    ctx.translate(x, y);
    if (o.rot) ctx.rotate(o.rot);
    ctx.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || o.sx || 1);
    ctx.drawImage(img, -s.ox, -s.oy);
    ctx.restore();
  };
}
