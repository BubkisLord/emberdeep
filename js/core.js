// core.js — namespace, math, RNG, registries, RPC routing, sprite API. Director-owned.
'use strict';
const G = (window.G = {
  TILE: 16,
  DT: 1 / 60,
  time: 0,
  frame: 0,
  state: 'menu',
  paused: false,
  view: { w: 480, h: 270, scale: 2 },
  cam: { x: 0, y: 0, shake: 0 },
  // registries (content modules fill these in)
  enemies: {},
  objTypes: {},
  classes: {},
  relics: {},
  themes: {},
  puzzles: {},
  roomTypes: {},
  affixes: {},
  bulletKinds: {},
  minionTypes: {},
  buffs: {},
  rpc: {},
  hooks: {},
  fxTypes: {},
  // helpers that the files of one group (a floor's biomes, the heroes, the interface…) share with each other
  kits: {},
  // live world (see world.js)
  players: [],
  enemyList: [],
  bullets: [],
  strikes: [],
  objs: [],
  minions: [],
  parts: [],
  floats: [],
  floor: null,
  run: null,
  net: null,
});
// ---------- math ----------
const TAU = Math.PI * 2;
G.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
G.lerp = (a, b, t) => a + (b - a) * t;
G.dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
G.ang = (ax, ay, bx, by) => Math.atan2(by - ay, bx - ax);
G.angDiff = (a, b) => {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
};
G.turn = (a, b, max) => {
  const d = G.angDiff(a, b);
  return a + G.clamp(d, -max, max);
};
G.r2 = v => Math.round(v * 100) / 100;
// ---------- seeded RNG ----------
G.hash = s => {
  s = String(s);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};
G.rng = seed => {
  let a = (typeof seed === 'number' ? seed : G.hash(seed)) >>> 0;
  const f = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const R = {
    f,
    range: (lo, hi) => lo + f() * (hi - lo),
    i: (lo, hi) => lo + Math.floor(f() * (hi - lo + 1)), // inclusive
    chance: p => f() < p,
    pick: arr => arr[Math.floor(f() * arr.length)],
    shuffle: arr => {
      const b = arr.slice();
      for (let i = b.length - 1; i > 0; i--) {
        const j = Math.floor(f() * (i + 1));
        [b[i], b[j]] = [b[j], b[i]];
      }
      return b;
    },
    weighted: (arr, w = x => x.weight || 1) => {
      let s = 0;
      for (const x of arr) s += w(x);
      let r = f() * s;
      for (const x of arr) {
        r -= w(x);
        if (r <= 0) return x;
      }
      return arr[arr.length - 1];
    },
    fork: tag => G.rng(G.hash(tag) ^ Math.floor(f() * 4294967296)),
  };
  return R;
};
G.R = G.rng(Date.now() & 0xffffffff); // NON-deterministic rng: AI, fx, loot rolls (host/local only)
// ---------- simple event bus (local) ----------
const bus = {};
G.on = (ev, fn) => {
  (bus[ev] = bus[ev] || []).push(fn);
};
G.emit = (ev, ...a) => {
  for (const f of bus[ev] || []) {
    try {
      f(...a);
    } catch (e) {
      G.err(ev, e);
    }
  }
};
const seenErr = new Set();
G.errors = [];
G.err = (where, e) => {
  const k = where + ':' + (e && e.message);
  G.errors.push(k);
  if (G.errors.length > 200) G.errors.shift();
  if (!seenErr.has(k)) {
    seenErr.add(k);
    console.error('[' + where + ']', e);
  }
};
// ---------- RPC routing ----------
// G.rpc[type] = fn(...args). Args must be plain JSON, small.
//  cast   : run on EVERY machine (host-only code or a player's owner calls it)
//  toHost : run on the host only        toOwner: run on the machine that owns player p
G.isHost = () => !G.net || G.net.role !== 'guest';
G.online = () => !!(G.net && (G.net.role === 'guest' || G.net.role === 'host'));
const call = (t, a) => {
  const f = G.rpc[t];
  if (!f) return G.err('rpc', new Error('no rpc ' + t));
  try {
    f(...a);
  } catch (e) {
    G.err('rpc.' + t, e);
  }
};
G.recv = call; // net layer calls this for incoming messages
G.cast = (t, ...a) => {
  if (G.online()) G.net.broadcast(t, a);
  call(t, a);
};
G.toHost = (t, ...a) => {
  if (G.isHost()) {
    call(t, a);
  } else {
    G.net.sendHost(t, a);
  }
};
G.toOwner = (p, t, ...a) => {
  if (!p) return;
  if (p.local) {
    call(t, a);
  } else if (G.net) G.net.sendPeer(p.peer, t, a);
};
// ---------- sprites ----------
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
function reg(name, frames, o) {
  if (S[name] && S[name].art) return S[name];
  const raw = o.outline !== false ? frames : null;
  const rim = o.outline || '#0b0910';
  if (raw) frames = frames.map(f => outline(f, rim));
  const w = frames[0].width;
  const h = frames[0].height;
  return (S[name] = {
    name,
    raw,
    rim,
    frames,
    white: frames.map(() => null),
    w,
    h,
    ox: o.ox != null ? o.ox : (w / 2) | 0,
    oy: o.oy != null ? o.oy : (h / 2) | 0,
    fps: o.fps || 6,
  });
}
/** Art from the pictures in js/art. Every name exists at once, empty and the right size; the pixels follow when their picture arrives. G.artReady: all are in */
G.artLoad = sheets => {
  G.artReady = Promise.all(
    Object.entries(sheets).map(
      ([biome, list]) =>
        new Promise(done => {
          const mine = Object.entries(list).map(([n, [x, y, w, h, c, per, ox, oy, rim]]) => {
            const s = reg(
              biome + '_' + n,
              Array.from({ length: c }, () => mk(w, h)),
              { ox, oy, outline: rim },
            );
            s.art = true;
            return [s, x, y, w, h, per];
          });
          const fill = put => {
            for (const [s, x, y, w, h, per] of mine) {
              for (let i = 0; i < s.frames.length; i++) {
                const f = s.raw ? s.raw[i] : s.frames[i];
                put(f.getContext('2d'), x + (i % per) * w, y + ((i / per) | 0) * h, w, h);
                if (s.raw) s.frames[i] = outline(f, s.rim);
                s.white[i] = null;
              }
            }
            if (G.artFresh) G.artFresh();
            done();
          };
          const get = n => {
            const im = new Image();
            im.onload = () =>
              fill((c, x, y, w, h) => {
                c.clearRect(0, 0, w, h);
                c.drawImage(im, x, y, w, h, 0, 0, w, h);
              });
            im.onerror = () => {
              if (n === 3) {
                fill((c, x, y, w, h) => {
                  c.fillStyle = '#5a5060';
                  c.beginPath();
                  c.ellipse(w / 2, h / 2, w * 0.4, h * 0.4, 0, 0, 7);
                  c.fill();
                });
              }
              setTimeout(() => get(n + 1), Math.min(8000, 400 * (n + 1)));
            }; // never an enemy nobody can see: a plain shape until the picture comes
            im.src = 'js/art/' + biome + '.png' + (n ? '?' + n : '');
          };
          get(0);
        }),
    ),
  );
};
/** Pixel art from strings. pal: {char:'#rgb'}; '.' and ' ' transparent. frames: array of multi-line strings (or arrays of rows).
 *  opts: ox,oy (origin, default centre; use oy near the feet for characters), outline (colour|false), fps */
G.sprite = (name, { pal, frames, ...o }) =>
  reg(
    name,
    frames.map(fr => {
      const rows = Array.isArray(fr)
        ? fr
        : fr
            .replace(/^\n|\n\s*$/g, '')
            .split('\n')
            .map(r => r.trimEnd());
      const w = Math.max(...rows.map(r => r.length));
      const c = mk(w, rows.length);
      const x = c.getContext('2d');
      rows.forEach((r, j) => {
        for (let i = 0; i < r.length; i++) {
          const col = pal[r[i]];
          if (col) {
            x.fillStyle = col;
            x.fillRect(i, j, 1, 1);
          }
        }
      });
      return c;
    }),
    o,
  );
/** Pixel art from code: fn(px, f, ctx) per frame. px(x,y,w,h,col) fills crisp rects; px.disc(cx,cy,r,col); px.ell(cx,cy,rx,ry,col); px.line(x0,y0,x1,y1,col,thick) */
G.paint = (name, w, h, nFrames, fn, o = {}) => {
  const fr = [];
  for (let f = 0; f < nFrames; f++) {
    const c = mk(w, h);
    const x = c.getContext('2d');
    fn(G.pen(x), f, x);
    fr.push(c);
  }
  return reg(name, fr, o);
};
/** a solid lit from the top left, in flat steps of a dark-to-light ramp */
G.orb = (x, cx, cy, rx, ry, r) => {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
    for (let q = Math.floor(cx - rx); q <= cx + rx; q++) {
      const u = (q + 0.5 - cx) / rx;
      const v = (y + 0.5 - cy) / ry;
      const d = u * u + v * v;
      if (d > 1) continue;
      const l = (-u * 0.5 - v * 0.75 + Math.sqrt(1 - d) * 0.6 + 0.4) / 1.5;
      x.fillStyle = r[G.clamp(Math.floor(l * r.length), 0, r.length - 1)];
      x.fillRect(q, y, 1, 1);
    }
  }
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
/** a skull seen from the front, any size: bone, slanted sockets with a cold light in them, bared teeth. `open` drops the jaw */
G.skull = (px, x, y, r, o = {}) => {
  const [dk, bn, hi] = o.bone || ['#5a5048', '#b8ac94', '#e8e0c8'];
  const eye = o.eye || '#ff3a2a';
  const hole = o.hole || '#0a0608';
  const op = o.open || 0;
  const R = Math.round;
  const jw = R(r * 0.62);
  const jy = R(y + r * 0.55);
  const th = Math.max(1, R(r * 0.22));
  px.disc(x, y, r, dk);
  px.disc(x - 0.3, y - 0.5, r - 0.9, bn);
  if (r > 4) px.ell(x - r * 0.3, y - r * 0.5, r * 0.42, r * 0.24, hi);
  if (op) px(R(x - jw), jy, jw * 2, op + th * 2, hole);
  px(R(x - jw), jy + th + op, jw * 2, R(r * 0.42) + 1, dk);
  px(R(x - jw), jy + th + op, jw * 2 - 1, R(r * 0.42), bn);
  for (let i = 0; i < jw * 2; i += 2) {
    px(R(x - jw) + i, jy, 1, th + 1, hi);
    px(R(x - jw) + i + (op ? 1 : 0), jy + th + op - (op ? th : 0), 1, th, hi);
    if (!op) px(R(x - jw) + i + 1, jy, 1, th * 2, hole);
  }
  for (const s of [-1, 1]) {
    const ex = x + s * r * 0.42;
    const ey = y + r * 0.12;
    const a = Math.max(1, r * 0.32);
    px.ell(ex, ey, a, a, hole);
    for (let i = 0; i <= a; i++) {
      px(R(ex + (s < 0 ? a - i : i - a) - 0.5), R(ey - a + i * 0.7) - 1, 1, 1 + R(i * 0.2), dk);
    }
    if (!o.blind) {
      const k = r > 9 ? 3 : r > 5 ? 2 : 1;
      px(R(ex - k / 2), R(ey - k / 2 + 0.5), k, k, eye);
      if (k > 1) px(R(ex - k / 2), R(ey - k / 2 + 0.5), 1, 1, '#fff');
    }
  }
  px(R(x - r * 0.08), R(y + r * 0.4), Math.max(1, R(r * 0.18)), Math.max(1, R(r * 0.2)), hole);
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
// text fallback; ui.js overrides with a real pixel font. align: 'l'|'c'|'r'
G.text = (ctx, str, x, y, col = '#fff', align = 'l') => {
  ctx.font = '8px monospace';
  ctx.textAlign = { l: 'left', c: 'center', r: 'right' }[align];
  ctx.fillStyle = col;
  ctx.fillText(str, x, y + 7);
};
// audio fallback; audio.js overrides
G.sfx = (name, x, y) => {};
G.music = name => {};
G.castSfx = (n, x, y) => G.cast('sfx', n, x | 0, y | 0);
G.rpc.sfx = (n, x, y) => G.sfx(n, x, y);
