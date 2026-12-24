// grain.js — (not "pixel.js": ad blockers take that for a tracker and the game stays black) one pixel size for everything drawn in play. The game canvas is a low-resolution grid, so anything enlarged shows fat pixels and anything vector shows soft edges.
//  G.pixelCtx(ctx)  marks the game canvas: solid strokes and fills of paths land on whole pixels, and G.draw / big G.text redraw enlarged art at the grid's own size.
//  G.dot(c,x,y,s,col)  a speck about s across, shaped from single pixels instead of an s×s block (col optional: the current fillStyle).
'use strict';
{
  const PI = Math.PI;
  const TAU = PI * 2;
  const rd = Math.round;
  // ---------- enlarging: Scale2x rounds the staircase that plain doubling leaves ----------
  const twice = src => {
    try {
      return smooth2(src);
    } catch (e) {
      const c = G.canvas(src.width * 2, src.height * 2);
      const x = c.getContext('2d');
      x.imageSmoothingEnabled = false;
      x.drawImage(src, 0, 0, c.width, c.height);
      return c;
    }
  }; // a page opened from disk may not read a picture's pixels
  const smooth2 = src => {
    const w = src.width;
    const h = src.height;
    const A = new Uint32Array(src.getContext('2d').getImageData(0, 0, w, h).data.buffer);
    const W = w * 2;
    const im = new ImageData(W, h * 2);
    const B = new Uint32Array(im.data.buffer);
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const k = j * w + i;
        const e = A[k];
        const b = j ? A[k - w] : 0;
        const d = i ? A[k - 1] : 0;
        const f = i < w - 1 ? A[k + 1] : 0;
        const q = j < h - 1 ? A[k + w] : 0;
        const o = (j * W + i) * 2;
        if (b !== q && d !== f) {
          B[o] = d === b ? d : e;
          B[o + 1] = b === f ? f : e;
          B[o + W] = d === q ? d : e;
          B[o + W + 1] = q === f ? f : e;
        } else {
          B[o] = B[o + 1] = B[o + W] = B[o + W + 1] = e;
        }
      }
    }
    const c = G.canvas(W, h * 2);
    c.getContext('2d').putImageData(im, 0, 0);
    return c;
  };
  G.twice = twice;
  let FINE = new WeakMap();
  const fine = img => {
    let f = FINE.get(img);
    if (!f) FINE.set(img, (f = twice(twice(img))));
    return f;
  };
  /** a sprite frame redrawn at sx × sy with a one-pixel outline: as if it had been drawn that size */
  const FIT = new Map();
  const fit = (s, i, sx, sy) => {
    const k = s.name + '|' + i + '|' + sx + '|' + sy;
    let r = FIT.get(k);
    if (r) return r;
    if (FIT.size > 700) FIT.clear();
    const src = s.raw ? s.raw[i] : s.frames[i];
    const F = fine(src);
    const w = Math.max(1, rd(src.width * sx));
    const h = Math.max(1, rd(src.height * sy));
    const c = G.canvas(w, h);
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.drawImage(F, 0, 0, F.width, F.height, 0, 0, w, h);
    const img = s.raw ? G.outline(c, s.rim) : c;
    const e = s.raw ? 1 : 0;
    r = { img, ox: rd((s.ox - e) * sx) + e, oy: rd((s.oy - e) * sy) + e, white: null };
    FIT.set(k, r);
    return r;
  };
  G.artFresh = () => {
    FIT.clear();
    FINE = new WeakMap();
  };
  const q20 = v => Math.max(0.05, rd(v * 20) / 20);
  /** G.draw on the game canvas for anything turned or resized. Returns false when plain drawing is right. */
  const resized = (ctx, s, i, x, y, o) => {
    const m = ctx.at;
    const turned = Math.abs(m.b) > 0.001 || Math.abs(m.c) > 0.001;
    const rot = o && o.rot;
    const sx = (o && o.sx) || 1;
    const sy = (o && (o.sy || o.sx)) || 1;
    const X = Math.abs(m.a) * sx;
    const Y = Math.abs(m.d) * sy;
    if ((!turned && !rot && Math.abs(X - 1) < 0.02 && Math.abs(Y - 1) < 0.02) || X > 3 || Y > 3) {
      return false;
    }
    const fl = o && o.flash;
    const al = o && o.alpha;
    ctx.save();
    if (al != null) ctx.globalAlpha *= al;
    ctx.imageSmoothingEnabled = false;
    if (!turned && !rot && m.d > 0) {
      const f = fit(s, i, q20(X), q20(Y));
      const left = !!(o && o.flip) !== m.a < 0;
      let im = f.img;
      if (fl) im = f.white || (f.white = G.white(im));
      ctx.setTransform(left ? -1 : 1, 0, 0, 1, rd(m.a * x + m.e), rd(m.d * y + m.f));
      ctx.drawImage(im, -f.ox, -f.oy);
    } else {
      let im = s.frames[i];
      if (fl) im = s.white[i] || (s.white[i] = G.white(im));
      im = fine(im);
      ctx.translate(x, y);
      if (rot) ctx.rotate(rot);
      ctx.scale(((o && o.flip ? -1 : 1) * sx) / 4, sy / 4);
      ctx.drawImage(im, -s.ox * 4, -s.oy * 4);
    }
    ctx.restore();
    return true;
  };
  {
    const plain = G.draw;
    G.draw = (ctx, name, f, x, y, o) => {
      if (ctx.pix) {
        const s = G.sprites[name];
        if (!s) return;
        const i = ((Math.floor(f) % s.frames.length) + s.frames.length) % s.frames.length;
        if (resized(ctx, s, i, rd(x), rd(y), o)) return;
      }
      plain(ctx, name, f, x, y, o);
    };
  }
  // ---------- specks ----------
  G.dot = (c, x, y, s, col) => {
    if (col) c.fillStyle = col;
    x = rd(x);
    y = rd(y);
    if (s < 2) {
      c.fillRect(x, y, 1, 1);
      return;
    }
    if (s < 3) {
      const u = (x + y) & 1;
      c.fillRect(x, y + u, 2, 1);
      c.fillRect(x + ((x >> 1) & 1), y + 1 - u, 1, 1);
      return;
    } // a chip of three
    if (s < 4) {
      c.fillRect(x, y + 1, 3, 1);
      c.fillRect(x + 1, y, 1, 1);
      c.fillRect(x + 1, y + 2, 1, 1);
      return;
    } // a spark of five
    s = rd(s);
    c.fillRect(x + 1, y, s - 2, 1);
    c.fillRect(x, y + 1, s, s - 2);
    c.fillRect(x + 1, y + s - 1, s - 2, 1);
  };
  // ---------- where the canvas is moved to ----------
  /** keeps c.at = {a,b,c,d,e,f}, the current transform. Asking the canvas itself builds a new object every time, hundreds of times a frame */
  const followTransform = c => {
    const own = {};
    for (const k of [
      'save',
      'restore',
      'translate',
      'scale',
      'rotate',
      'transform',
      'setTransform',
      'resetTransform',
    ]) {
      own[k] = c[k].bind(c);
    }
    const saved = [];
    c.at = c.getTransform();
    const times = (a, b, p, d, e, f) => {
      const m = c.at;
      c.at = {
        a: m.a * a + m.c * b,
        b: m.b * a + m.d * b,
        c: m.a * p + m.c * d,
        d: m.b * p + m.d * d,
        e: m.a * e + m.c * f + m.e,
        f: m.b * e + m.d * f + m.f,
      };
    };
    c.save = () => {
      saved.push(c.at);
      own.save();
    };
    c.restore = () => {
      if (saved.length) c.at = saved.pop();
      own.restore();
    };
    c.translate = (x, y) => {
      times(1, 0, 0, 1, x, y);
      own.translate(x, y);
    };
    c.scale = (x, y) => {
      times(x, 0, 0, y, 0, 0);
      own.scale(x, y);
    };
    c.rotate = r => {
      times(Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0);
      own.rotate(r);
    };
    c.transform = (a, b, p, d, e, f) => {
      times(a, b, p, d, e, f);
      own.transform(a, b, p, d, e, f);
    };
    c.setTransform = (a, b, p, d, e, f) => {
      if (typeof a === 'object') ({ a, b, c: p, d, e, f } = a);
      c.at = { a, b, c: p, d, e, f };
      own.setTransform(a, b, p, d, e, f);
    };
    c.resetTransform = () => c.setTransform(1, 0, 0, 1, 0, 0);
  };
  // ---------- paths on whole pixels ----------
  let SEEN = new Uint32Array(1);
  let stamp = 0;
  G.pixelCtx = c => {
    if (c.pix) return;
    c.pix = true;
    const N = {};
    for (const k of ['beginPath', 'moveTo', 'lineTo', 'arc', 'ellipse', 'rect', 'closePath', 'stroke', 'fill']) {
      N[k] = c[k].bind(c);
    }
    followTransform(c);
    let subs = [];
    let cur = null;
    let ok = true; // sub-paths in canvas pixels
    const pt = (m, x, y) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];
    const add = p => {
      if (!cur) subs.push((cur = { P: [], shut: false }));
      cur.P.push(p);
    };
    const curve = (x, y, rx, ry, rot, a0, a1, ccw) => {
      let d = a1 - a0;
      if ((!ccw && d >= TAU) || (ccw && -d >= TAU)) {
        d = ccw ? -TAU : TAU;
      } else {
        d %= TAU;
        if (!ccw && d < 0) d += TAU;
        if (ccw && d > 0) d -= TAU;
      }
      const m = c.at;
      const n = Math.max(6, Math.min(120, Math.ceil(Math.abs(d) * Math.sqrt(Math.max(rx, ry, 1)) * 1.6)));
      const cr = Math.cos(rot);
      const sr = Math.sin(rot);
      for (let i = 0; i <= n; i++) {
        const a = a0 + (d * i) / n;
        const u = Math.cos(a) * rx;
        const v = Math.sin(a) * ry;
        add(pt(m, x + u * cr - v * sr, y + u * sr + v * cr));
      }
    };
    c.beginPath = () => {
      subs = [];
      cur = null;
      ok = true;
      N.beginPath();
    };
    c.moveTo = (x, y) => {
      subs.push((cur = { P: [pt(c.at, x, y)], shut: false }));
      N.moveTo(x, y);
    };
    c.lineTo = (x, y) => {
      add(pt(c.at, x, y));
      N.lineTo(x, y);
    };
    c.arc = (x, y, r, a0, a1, ccw = false) => {
      if (!(r >= 0)) r = 0;
      curve(x, y, r, r, 0, a0, a1, ccw);
      N.arc(x, y, r, a0, a1, ccw);
    };
    c.ellipse = (x, y, rx, ry, rot, a0, a1, ccw = false) => {
      rx = Math.max(0, rx);
      ry = Math.max(0, ry);
      curve(x, y, rx, ry, rot, a0, a1, ccw);
      N.ellipse(x, y, rx, ry, rot, a0, a1, ccw);
    };
    c.rect = (x, y, w, h) => {
      const m = c.at;
      subs.push({ P: [pt(m, x, y), pt(m, x + w, y), pt(m, x + w, y + h), pt(m, x, y + h)], shut: true });
      cur = null;
      N.rect(x, y, w, h);
    };
    c.closePath = () => {
      if (cur) {
        cur.shut = true;
        const p = cur.P[0];
        cur = null;
        if (p) {
          subs.push((cur = { P: [p], shut: false }));
        }
      }
      N.closePath();
    };
    for (const k of ['quadraticCurveTo', 'bezierCurveTo', 'arcTo', 'roundRect']) {
      if (c[k]) {
        const f = c[k].bind(c);
        c[k] = (...a) => {
          ok = false;
          f(...a);
        };
      }
    }
    c.stroke = path => {
      if (path || !ok || typeof c.strokeStyle !== 'string') return path ? N.stroke(path) : N.stroke();
      const W = c.canvas.width;
      const H = c.canvas.height;
      if (SEEN.length < W * H) SEEN = new Uint32Array(W * H);
      if (++stamp > 4e9) {
        SEEN.fill(0);
        stamp = 1;
      }
      const m = c.at;
      const w = Math.max(1, rd(c.lineWidth * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c))));
      const dash = c.getLineDash();
      const per = dash.reduce((a, b) => a + b, 0);
      const off = c.lineDashOffset;
      const h0 = (w - 1) / 2;
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = c.strokeStyle;
      const pen = [];
      for (let j = 0; j < w; j++) {
        const v = j - h0;
        const e = w < 3 ? 0 : rd(w / 2 - Math.sqrt(Math.max(0, (w * w) / 4 - v * v)));
        pen.push([e, w - e]);
      }
      for (const s of subs) {
        const P = s.shut ? [...s.P, s.P[0]] : s.P;
        if (P.length < 2) continue;
        let run = off;
        for (let i = 1; i < P.length; i++) {
          const [x0, y0] = P[i - 1];
          const [x1, y1] = P[i];
          const dx = x1 - x0;
          const dy = y1 - y0;
          const L = Math.hypot(dx, dy);
          if (Math.max(x0, x1) < -w || Math.min(x0, x1) > W + w || Math.max(y0, y1) < -w || Math.min(y0, y1) > H + w) {
            run += L;
            continue;
          }
          const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
          for (let k = 0; k <= n; k++) {
            if (per) {
              let q = (run + (L * k) / n) % per;
              if (q < 0) q += per;
              let on = true;
              for (const d of dash) {
                if (q < d) break;
                q -= d;
                on = !on;
              }
              if (!on) continue;
            }
            const X = Math.floor(x0 + (dx * k) / n - h0);
            const Y = Math.floor(y0 + (dy * k) / n - h0);
            for (let j = 0; j < w; j++) {
              const y = Y + j;
              if (y < 0 || y >= H) continue;
              let a = -1;
              const to = Math.min(W, X + pen[j][1]);
              for (let x = Math.max(0, X + pen[j][0]); x <= to; x++) {
                if (x < to && SEEN[y * W + x] !== stamp) {
                  SEEN[y * W + x] = stamp;
                  if (a < 0) a = x;
                } else if (a >= 0) {
                  c.fillRect(a, y, x - a, 1);
                  a = -1;
                }
              }
            }
          }
          run += L;
        }
      }
      c.restore();
    };
    c.fill = (a, b) => {
      if (a || b || !ok || typeof c.fillStyle !== 'string') {
        return a ? (b ? N.fill(a, b) : N.fill(a)) : N.fill();
      }
      const W = c.canvas.width;
      const H = c.canvas.height;
      const X = new Map();
      for (const s of subs) {
        const P = s.P;
        const n = P.length;
        if (n < 3) continue;
        for (let i = 0; i < n; i++) {
          let [x0, y0] = P[i];
          let [x1, y1] = P[(i + 1) % n];
          let d = 1;
          if (y0 === y1) continue;
          if (y0 > y1) {
            [x0, y0, x1, y1] = [x1, y1, x0, y0];
            d = -1;
          }
          const from = Math.max(0, Math.ceil(y0 - 0.5));
          const to = Math.min(H - 1, Math.ceil(y1 - 0.5) - 1);
          const g = (x1 - x0) / (y1 - y0);
          for (let y = from; y <= to; y++) {
            let L = X.get(y);
            if (!L) X.set(y, (L = []));
            L.push([x0 + (y + 0.5 - y0) * g, d]);
          }
        }
      }
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      for (const [y, L] of X) {
        L.sort((p, q) => p[0] - q[0]);
        let w = 0;
        let x0 = 0;
        for (const [x, d] of L) {
          if (!w) x0 = x;
          w += d;
          if (!w) {
            const l = Math.max(0, Math.ceil(x0 - 0.5));
            const r = Math.min(W, Math.ceil(x - 0.5));
            if (r > l) c.fillRect(l, y, r - l, 1);
          }
        }
      }
      c.restore();
    };
  };
}
