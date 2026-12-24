// floor4.js — "The Beyond": Void Observatory · Crimson Cathedral · Prism Dream.
// Layout: shared helpers → void → crimson → crystal. Each theme: bullets, tiles, props, enemies, miniboss, boss, theme table.
'use strict';
{
  const T = G.T;
  const DT = G.DT;
  const PI = Math.PI;
  const INV = 16;
  const HID = 32;
  const { sin, cos, abs, floor, ceil, round, min, max, hypot } = Math;
  // ====================================================================== shared helpers
  /** G.paint, with the raw ctx also on px.x */
  const paint = (n, w, h, k, fn, o) =>
    G.paint(
      n,
      w,
      h,
      k,
      (px, f, x) => {
        px.x = x;
        fn(px, f, x);
      },
      o,
    );
  const TILE = { outline: false, ox: 0, oy: 0 };
  const hsh = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0; // same hash render.js uses to pick tile variants
  const isW = t => t === T.WALL || t === T.CRACK || t === T.ILLUS || t === T.VOID;
  /** plotted (non-antialiased) ellipse outline */
  const oval = (px, cx, cy, rx, ry, col, rot = 0, th = 1, a0 = 0, a1 = TAU) => {
    const n = Math.ceil(max(rx, ry) * 7);
    const c = cos(rot);
    const s = sin(rot);
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      const u = cos(a) * rx;
      const v = sin(a) * ry;
      px(cx + u * c - v * s - (th - 1) / 2, cy + u * s + v * c - (th - 1) / 2, th, th, col);
    }
  };
  /** shaded ball, light from top-left. cols dark→light */
  const ball = (px, x, y, r, cols) =>
    cols.forEach((c, i) => px.disc(x - r * 0.16 * i, y - r * 0.18 * i, r * (1 - i * 0.24), c));
  const poly = G.poly;
  const kind = (id, w, h, n, fn, o) => {
    paint('bk_' + id, w, h, n, fn, { outline: '#1a0a1e' });
    G.bulletKinds[id] = { sprite: 'bk_' + id, ...o };
  };
  const deco4 = (id, list) =>
    list.map((fn, i) => {
      paint(id + i, 16, 16, 1, fn, TILE);
      return id + i;
    });
  /** room rectangle in px (falls back to a box round the enemy when spawned in a corridor) */
  const area = e => {
    const r = e.room && e.room.w ? e.room : { x: floor(e.x / 16) - 11, y: floor(e.y / 16) - 7, w: 22, h: 14 };
    const x0 = r.x * 16;
    const y0 = r.y * 16;
    const x1 = x0 + r.w * 16;
    const y1 = y0 + r.h * 16;
    return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  };
  const live = () => G.alive();
  const someone = e => {
    const L = live();
    return L.length ? G.R.pick(L) : e;
  };
  const find = type => G.enemyList.find(e => e.type === type && !e.dead);
  /** run fn(e,dt) every frame for t seconds */
  function* during(e, t, fn) {
    let d = DT;
    for (let u = 0; u < t; u += d) {
      fn(e, d, u);
      d = (yield 0) || DT;
    }
  }
  /** ease the enemy to a point */
  function* glide(e, x, y, t) {
    const x0 = e.x;
    const y0 = e.y;
    if (abs(x - x0) > 6) e.face = x > x0 ? 1 : -1;
    yield* during(e, t, (e, d, u) => {
      const k = min(1, u / t);
      const q = k * k * (3 - 2 * k);
      e.x = x0 + (x - x0) * q;
      e.y = y0 + (y - y0) * q;
    });
    e.x = x;
    e.y = y;
  }
  const say = (e, txt, t = 2.4) =>
    (e.data.said = e.data.said || {})[txt] ||
    ((e.data.said[txt] = 1), 0) ||
    G.castFx('f4_say', e.x, e.y, { id: e.id, txt, life: t });
  let talk = [];
  G.fxTypes.f4_say = (x, y, o) => {
    talk = talk.filter(q => q.id !== o.id);
    talk.push({ x, y, ...o, t0: G.time });
  };
  /** speech is drawn from each theme's drawOver so darkness never hides it */
  const drawTalk = c => {
    talk = talk.filter(q => G.time - q.t0 < q.life && G.time >= q.t0);
    for (const q of talk) {
      const e = G.enemy(q.id);
      const t = G.time - q.t0;
      if (e) {
        q.x = e.x;
        q.y = e.y;
        q.h = (G.enemies[e.type] || {}).sayY;
      }
      const w = G.textW ? G.textW(q.txt) : q.txt.length * 5;
      const V = G.view;
      const X = round(G.clamp(q.x, G.cam.x - V.w / 2 + w / 2 + 8, G.cam.x + V.w / 2 - w / 2 - 8));
      const Y = round(max(q.y - (q.h || 34) - 8, G.cam.y - V.h / 2 + 34));
      c.globalAlpha = min(1, (q.life - t) * 4);
      c.fillStyle = 'rgba(8,5,16,.8)';
      c.fillRect(X - (w >> 1) - 4, Y - 3, w + 8, 13);
      G.text(c, q.txt.slice(0, floor(t * 34)), X - (w >> 1), Y, '#fff4d8', 'l');
      c.globalAlpha = 1;
    }
  };
  G.fxTypes.f4_ring = (x, y, o) => {
    G.part({
      x,
      y,
      shape: 'ring',
      r0: o.a || 4,
      r1: o.b || 60,
      life: o.life || 0.5,
      col: o.col || '#fff',
      size: o.size || 2,
    });
  };
  G.fxTypes.f4_burst = (x, y, o) =>
    G.burst(x, y, o.n || 20, o.cols || ['#fff'], o.sp || 90, o.life || 0.7, { size: o.size || 1, drag: o.drag || 2 });
  G.fxTypes.f4_in = (x, y, o) => {
    for (let i = 0; i < (o.n || 16); i++) {
      const a = Math.random() * TAU;
      const r = (o.r || 50) * (0.6 + Math.random() * 0.4);
      const l = 0.35 + Math.random() * 0.3;
      G.part({
        x: x + cos(a) * r,
        y: y + sin(a) * r,
        vx: (-cos(a) * r) / l,
        vy: (-sin(a) * r) / l,
        life: l,
        col: G.R.pick(o.cols || ['#fff']),
        size: Math.random() < 0.4 ? 2 : 1,
      });
    }
  };
  G.fxTypes.f4_shake = (x, y, o) => G.shake(o.n || 6);
  /** green-cyan dashed circle = "stand here" */
  G.fxTypes.f4_safe = (x, y, o) =>
    G.part({
      x,
      y,
      life: o.life,
      shape: 'fn',
      fn: (c, q) => {
        c.strokeStyle = '#7dffe0';
        c.lineWidth = 2;
        c.globalAlpha = 0.6 + 0.3 * sin(q.t * 9);
        c.setLineDash([5, 4]);
        c.lineDashOffset = -q.t * 14;
        c.beginPath();
        c.arc(q.x, q.y, o.r, 0, TAU);
        c.stroke();
        c.setLineDash([]);
        c.lineWidth = 1;
        c.globalAlpha = 1;
      },
    });
  let camT = 0;
  G.fxTypes.f4_cam = (x, y, o) => {
    if (G.locals().length === 1 && G.locals().some(p => G.dist(p.x, p.y, x, y) < 420)) {
      G.camLock = { x, y };
      camT = o.t;
    }
  };
  const camStep = dt => {
    if (camT > 0 && (camT -= dt) <= 0) G.camLock = null;
  };
  G.on('floor', () => {
    camT = 0;
    G.camLock = null;
  });
  // ---------- compound patterns: ONE message, expanded identically on every machine
  const P = {};
  const RGB = ['crystal_r', 'crystal_g', 'crystal_b'];
  G.rpc.f4pat = (name, b) => {
    if (b.sfx) G.sfx(b.sfx, b.x, b.y);
    const ss = G.scale().shotSpeed;
    P[name](
      b,
      o => G.rpc.shot('e', { src: b.src, ...o, s: (o.s || 0) * ss, acc: (o.acc || 0) * ss }),
      s => G.rpc.strike({ team: 'e', dmg: 1, src: b.src, ...s }),
      ss,
    );
  };
  const pat = (name, b) => {
    for (const k in b) {
      if (typeof b[k] === 'number') b[k] = round(b[k] * 1000) / 1000;
    }
    G.cast('f4pat', name, b);
  };
  /** sunflower: n bullets a golden angle apart; `lanes` rotating safe wedges of half-width gw */
  P.sunflower = (b, add) => {
    for (let i = 0; i < b.n; i++) {
      const a = b.a + i * 2.399963;
      const l = b.a + (b.rot || 0) * i * b.dt;
      let skip = false;
      for (let j = 0; j < (b.lanes || 0); j++) {
        if (abs(G.angDiff(l + (j / b.lanes) * TAU, a)) < b.gw) skip = true;
      }
      if (!skip) {
        add({
          k: b.kinds ? b.kinds[i % b.kinds.length] : b.k,
          x: b.x,
          y: b.y,
          a,
          s: b.s,
          acc: b.acc || 0,
          max: 200,
          delay: i * b.dt,
          hide: 1,
          life: 7,
        });
      }
    }
  };
  /** rose: mirrored curving petals */
  P.rose = (b, add) => {
    for (let i = 0; i < b.n; i++) {
      for (let j = 0; j < b.m; j++) {
        for (const w of [1, -1]) {
          add({
            k: b.kinds ? b.kinds[(b.by ? j : i) % b.kinds.length] : b.k,
            x: b.x,
            y: b.y,
            a: b.a + (i / b.n) * TAU + w * (b.open || 0.1),
            s: b.s + j * (b.ds || 8),
            w: -w * b.w,
            life: b.life || 6,
            delay: (b.dt || 0) * j,
            hide: 1,
          });
        }
      }
    }
  };
  /** refract: a white bolt flies, then splits into red / green / blue fans */
  P.refract = (b, add, st, ss) => {
    const m = b.m || 3;
    add({ k: 'crystal_w', x: b.x, y: b.y, a: b.a, s: b.s, life: b.life });
    const X = b.x + cos(b.a) * b.s * ss * b.life;
    const Y = b.y + sin(b.a) * b.s * ss * b.life;
    for (let c = 0; c < 3; c++) {
      for (let j = 0; j < m; j++) {
        add({
          k: RGB[c],
          x: X,
          y: Y,
          a: b.a + ((c - 1) * b.arc) / 2.2 + (m > 1 ? ((j / (m - 1) - 0.5) * b.arc) / 3.2 : 0),
          s: (b.s2 || 70) + c * 9,
          delay: b.life,
          hide: 1,
          life: 6,
        });
      }
    }
  };
  /** lanes: parallel line strikes, `order` gives firing slot per lane (-1 = never) */
  P.lanes = (b, add, st) => {
    const n = b.order.length;
    const c = cos(b.a);
    const s = sin(b.a);
    b.order.forEach((o, i) => {
      if (o < 0) return;
      const u = (i + 0.5 - n / 2) * b.sp;
      st({
        shape: 'line',
        x: b.x - s * u,
        y: b.y + c * u,
        len: b.len,
        w: b.w,
        ang: b.a,
        delay: b.delay + o * b.dt,
        active: b.active || 0.35,
        style: 'beam',
        color: b.cols[i % b.cols.length],
      });
    });
  };
  /** petals: cone wedges like a window, every other one */
  P.petals = (b, add, st) => {
    for (let i = 0; i < b.n; i++) {
      if ((i + b.odd) % 2) continue;
      st({
        shape: 'cone',
        x: b.x,
        y: b.y,
        len: b.len,
        arc: (TAU / b.n) * 0.92,
        ang: b.a + (i / b.n) * TAU,
        delay: b.delay,
        active: b.active || 0.4,
        style: 'holy',
        color: b.cols[(i >> 1) % b.cols.length],
      });
    }
  };
  /** checker: circles on a grid, one parity */
  P.checker = (b, add, st) => {
    for (let j = 0; j < b.ny; j++) {
      for (let i = 0; i < b.nx; i++) {
        if ((i + j) % 2 === b.odd) {
          st({
            shape: 'circle',
            x: b.x + (i + 0.5) * b.sp,
            y: b.y + (j + 0.5) * b.sp,
            r: b.r,
            delay: b.delay + (b.wave || 0) * (i + j),
            active: 0.16,
            style: b.style || 'ice',
            color: b.cols[(i + j * 2) % b.cols.length],
            quiet: 1,
          });
        }
      }
    }
    // crystals burst out of each square as it fires
    G.part({
      x: b.x,
      y: b.y,
      life: b.delay + b.wave * (b.nx + b.ny) + 0.45,
      shape: 'fn',
      fn: (c, q) => {
        for (let j = 0; j < b.ny; j++) {
          for (let i = 0; i < b.nx; i++) {
            if ((i + j) % 2 === b.odd) {
              const t = q.t - b.delay - (b.wave || 0) * (i + j);
              const X = b.x + (i + 0.5) * b.sp;
              const Y = b.y + (j + 0.5) * b.sp;
              if (t < 0 || t > 0.42 || !G.walkable(G.tileAt(X, Y))) continue;
              const k = t < 0.08 ? t / 0.08 : 1 - max(0, t - 0.22) / 0.2;
              G.draw(c, 'crystal_burst', i + j * 2, X, Y + 9, { sx: 1.7, sy: 2.2 * k + 0.05 });
            }
          }
        }
      },
    });
  };
  /** path: chain of line strikes through points */
  P.path = (b, add, st) => {
    for (let i = 0; i + 1 < b.pts.length; i++) {
      const [x, y] = b.pts[i];
      const [u, v] = b.pts[i + 1];
      st({
        shape: 'line',
        x,
        y,
        ang: Math.atan2(v - y, u - x),
        len: hypot(u - x, v - y),
        w: b.w,
        delay: b.delay + i * b.dt,
        active: b.active || 0.3,
        style: 'beam',
        color: b.cols[i % b.cols.length],
      });
    }
  };
  /** rain: slanted curtain entering from the top edge and the upwind side, one gap of gw columns at column g */
  P.rain = (b, add, st, ss) => {
    const t = abs(b.slope);
    const sg = b.slope < 0 ? -1 : 1;
    const a = Math.atan2(1, b.slope);
    const n = ceil((b.w + b.h * t) / b.sp);
    for (let i = 0; i < n; i++) {
      if (i >= b.g && i < b.g + b.gw) continue;
      const u = (i + 0.5) * b.sp - b.h * t;
      const y = u < 0 ? -u / t : 0;
      const x = max(3, u);
      add({
        k: b.k,
        x: sg > 0 ? b.x0 + x : b.x0 + b.w - x,
        y: b.y0 + 3 + y,
        a,
        s: b.s,
        delay: y / sin(a) / (b.s * ss),
        hide: 1,
        life: 7,
      });
    }
  };
  G.rpc.f4tiles = L => {
    for (let i = 0; i < L.length; i += 4) G.rpc.tile(L[i], L[i + 1], L[i + 2], L[i + 3]);
  };
  // ---------- boss scaffolding
  /** o: base enemy def + {intro(e), phases:[[pat…],[…],[…]], shift(e,p), kids:[types], bye} — phase thresholds 66% / 33% */
  const TH = [0.66, 0.33, 0];
  const phase = e => {
    const k = e.hp / e.maxHp;
    return k > TH[0] ? 0 : k > TH[1] ? 1 : 2;
  };
  // ---------- set pieces: big replicated props. ONE message creates each; position is a pure function of q.t (or of replicated entities),
  // so every machine draws it, and tests its OWN players against exactly what it draws.
  // SET[k] = {draw(c,q) under actors, over(c,q) above the dark, hit(q,p) → 0|damage, step(q,dt), light(q)}
  const SET = {};
  let sets = [];
  let netHurtRef = () => {};
  let drawNetRef = () => {};
  G.rpc.f4set = (id, k, o) => {
    sets.push({ id, k, t: 0, ...o });
    if (SET[k].init) SET[k].init(sets[sets.length - 1]);
  };
  G.rpc.f4unset = id => {
    sets = sets.filter(q => q.id !== id);
  };
  const tidy = o => {
    const r = {};
    for (const k in o) r[k] = typeof o[k] === 'number' ? round(o[k] * 1000) / 1000 : o[k];
    return r;
  };
  const put = (k, o) => {
    const id = G.newId();
    G.cast('f4set', id, k, tidy(o));
    return id;
  };
  const unput = id => G.cast('f4unset', id);
  const getSet = id => sets.find(q => q.id === id);
  const anySet = k => sets.find(q => q.k === k);
  G.on('floor', () => {
    sets = [];
    for (const p of G.players) {
      p._held = null;
      p.rooted = false;
    }
  });
  G.rpc.f4mod = (id, o) => {
    const q = getSet(id);
    if (q) Object.assign(q, o);
  };
  const segD = (x, y, x0, y0, x1, y1) => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const u = G.clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return hypot(x - x0 - dx * u, y - y0 - dy * u);
  };
  const refl = (v, lo, hi) => {
    const w = hi - lo;
    let u = (((v - lo) % (2 * w)) + 2 * w) % (2 * w);
    return lo + (u > w ? 2 * w - u : u);
  };
  const dots = (c, x0, y0, x1, y1, step = 7, sz = 2, off = 0) => {
    const L = hypot(x1 - x0, y1 - y0);
    const a = Math.atan2(y1 - y0, x1 - x0);
    for (let d = off % step; d < L; d += step) {
      c.fillRect(round(x0 + cos(a) * d) - (sz >> 1), round(y0 + sin(a) * d) - (sz >> 1), sz, sz);
    }
  };
  const beamLine = (c, x0, y0, x1, y1, w, col) => {
    for (const [k, q, a] of [
      [w * 1.9, col, 0.3],
      [w, col, 0.85],
      [w * 0.45, '#fff', 1],
    ]) {
      c.globalAlpha = a;
      c.strokeStyle = q;
      c.lineWidth = k;
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.stroke();
    }
    c.globalAlpha = 1;
    c.lineWidth = 1;
  };
  const ringLine = (c, x, y, r, col, a = 1, w = 1) => {
    if (r < 1) return;
    c.globalAlpha = a;
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.stroke();
    c.globalAlpha = 1;
    c.lineWidth = 1;
  };
  const upright = p => p.local && !p.downed && !p.dead;
  const setStep = dt => {
    for (const q of sets) {
      q.t += dt;
      const S = SET[q.k];
      if (S.step) {
        try {
          S.step(q, dt);
        } catch (x) {
          G.err('set.' + q.k, x);
          q.t = q.life;
        }
      }
    } // its boss may be gone
    sets = sets.filter(q => q.t < q.life);
    for (const p of G.players) {
      if (!upright(p)) continue;
      const go = p.dashT > 0;
      const fresh = go && !p._dsh;
      p._dsh = go;
      if (fresh) {
        for (const q of sets) {
          const S = SET[q.k];
          if (
            S.hit &&
            [
              [0, 0],
              [11, 0],
              [-11, 0],
              [0, 11],
              [0, -11],
            ].some(([a, b]) => S.hit(q, { x: p.x + a, y: p.y + b, id: p.id }))
          ) {
            p.dashCdT = Math.max(p.dashCdT * 0.45, p.iframes + 0.3);
            p.ult = min(100, p.ult + 5);
            p.perfects = (p.perfects || 0) + 1;
            G.castFx('perfect', p.x, p.y);
            G.sfx('perfect', p.x, p.y);
            G.hook(p, 'onPerfect');
            G.emit('perfect', p);
            break;
          }
        }
      } // set pieces count for perfect dodges too
      if (p.iframes <= 0) {
        for (const q of sets) {
          const S = SET[q.k];
          const d = S.hit && S.hit(q, p);
          if (d) {
            G.damagePlayer(p, G.dmgOf(d), q.src || 'something enormous');
            break;
          }
        }
      }
    }
    // held players ride their captor
    for (const p of G.players) {
      const h = p._held;
      if (!p.local || !h) continue;
      const e = G.enemy(h.eid);
      h.t -= dt;
      if (!e || h.t < 0 || p.downed) {
        letLoose(p, 0);
        continue;
      }
      p.rooted = true;
      p.iframes = max(p.iframes, 0.08);
      const k = min(1, dt * 13);
      p.x += (e.x + h.ox - p.x) * k;
      p.y += (e.y + h.oy - p.y) * k;
    }
  };
  /** tests/AI: would a body at p be hit by a prop `ahead` seconds from now? age: ignore props younger than this */
  (G.threats = G.threats || []).push((p, ahead, age) => {
    for (const q of sets) {
      const S = SET[q.k];
      if (!S.hit || q.t < age) continue;
      const t = q.t;
      q.t += ahead;
      let r = 0;
      try {
        r = q.t < q.life && S.hit(q, p);
      } catch (x) {}
      q.t = t;
      if (r) return true;
    }
    return false;
  });
  const setDraw = (c, over) => {
    for (const q of sets) {
      const f = SET[q.k][over ? 'over' : 'draw'];
      if (f) {
        c.save();
        try {
          f(c, q);
        } catch (x) {
          G.err('set.' + q.k, x);
        }
        c.restore();
      }
    }
  };
  // ---------- grabs: the victim's own machine decides whether it was really caught, then rides along until freed
  const letLoose = (p, dmg, src, vx = 0, vy = 0) => {
    p._held = null;
    p.rooted = false;
    if (G.blocked(p.x, p.y, 4, false) && p.safeX != null) {
      p.x = p.safeX;
      p.y = p.safeY;
    }
    if (dmg) {
      p.iframes = 0;
      G.damagePlayer(p, G.dmgOf(dmg), src);
    }
    p.iframes = max(p.iframes, 0.9);
    p.kbx = vx;
    p.kby = vy;
  };
  G.rpc.f4try = (pid, eid, x, y, r, t, ox, oy) => {
    const p = G.player(pid);
    if (!p || !upright(p) || p._held || p.iframes > 0 || p.dashT > 0 || G.dist(p.x, p.y - 3, x, y) > r) {
      return;
    }
    p._held = { eid, t: t + 1, ox, oy };
    p.rooted = true;
    G.sfx('hurt', p.x, p.y);
    G.shake(6);
    G.toHost('f4got', eid, pid);
  };
  G.rpc.f4got = (eid, pid) => {
    const e = G.enemy(eid);
    if (e) e.data.got = pid;
  };
  G.rpc.f4free = (pid, dmg, src, vx, vy) => {
    const p = G.player(pid);
    if (p && p.local && p._held) letLoose(p, dmg, src, vx, vy);
  };
  /** host. o:{p, x,y,r, secs, need(share of max hp that frees them), ox,oy, src, vx,vy, fail(): bool} → 0 missed, 1 hurt, -1 freed */
  const grab = function* (e, o) {
    const D = e.data;
    D.got = 0;
    G.toOwner(o.p, 'f4try', o.p.id, e.id, round(o.x), round(o.y), o.r, o.secs, round(o.ox || 0), round(o.oy || 0));
    for (let u = 0; u < (o.p.local ? 0 : 0.35) && !D.got; ) u += (yield 0) || DT;
    if (!D.got) return 0;
    const id = (D.holding = D.got);
    const need = e.maxHp * (o.need || 0.014);
    D.wound = 0;
    if (o.caught) o.caught();
    G.castFx('f4_say', o.p.x, o.p.y - 10, { id: 0, txt: o.hint || 'HELD! Hit it to break free', life: o.secs });
    let u = 0;
    for (; u < o.secs && D.wound < need; u += (yield 0) || DT) {}
    D.holding = 0;
    const good = D.wound >= need || (o.pass && o.pass());
    G.cast('f4free', id, good ? 0 : 2, o.src, round(o.vx || 0), round(o.vy || 0));
    G.castSfx(good ? 'solve' : 'heavySlash', e.x, e.y);
    return good ? -1 : 1;
  };
  const freeAll = e => {
    if (e.data.holding) {
      G.cast('f4free', e.data.holding, 0, '', 0, 0);
      e.data.holding = 0;
    }
  };
  const nearest = e => {
    let b = null;
    let d = 1e9;
    for (const p of live()) {
      const q = G.dist(p.x, p.y, e.x, e.y);
      if (q < d) {
        d = q;
        b = p;
      }
    }
    return b || { x: e.x, y: e.y + 60, id: 0 };
  };
  const inA = (A, x, y, m = 24) => [G.clamp(x, A.x0 + m, A.x1 - m), G.clamp(y, A.y0 + m, A.y1 - m)];
  /** harmless red lane: "I am about to come through here" */
  const lane = (e, a, L, w, t) =>
    G.strike({
      team: 'e',
      shape: 'line',
      x: e.x,
      y: e.y,
      ang: a,
      len: L,
      w,
      delay: t,
      active: 0.02,
      dmg: 0,
      style: 'slash',
    });
  /** run at speed s along a for up to L px. each(d) every frame. returns true on hitting a wall */
  const rush = function* (e, a, L, s, each) {
    let g = 0;
    let d = DT;
    while (g < L) {
      const hit = G.ai.go(e, a, s, d);
      g += s * d;
      if (each) each(d, g);
      if (hit) return true;
      d = (yield 0) || DT;
    }
    return false;
  };
  const stomp = (e, n = 6) => {
    G.castSfx('stomp', e.x, e.y);
    G.castFx('f4_shake', e.x, e.y, { n });
    G.castFx('f4_burst', e.x, e.y + 14, { n: 14, cols: ['#d8d0c8', '#8a8296'], sp: 90, life: 0.5, size: 2 });
  };
  const stagger = {};
  G.rpc.f4calm = (x, y) => {
    sets = [];
    G.strikes = G.strikes.filter(s => s.team !== 'e');
    G.rpc.clr(x, y, 900);
  };
  G.fxTypes.f4_stag = (x, y, o) => {
    G.float(x, y - o.h - 6, 'STAGGERED', '#ffe97a', true);
    G.part({ x, y, shape: 'ring', r0: 8, r1: 80, life: 0.5, col: '#fff', size: 4 });
    G.part({ x, y, shape: 'ring', r0: 4, r1: 54, life: 0.6, col: o.col, size: 2 });
    G.burst(x, y, 34, ['#fff', '#ffe97a', o.col], 150, 0.9, { size: 2 });
    G.shake(7);
  };
  /** dizzy stars over a staggered boss (draw helper) */
  const dizzy = (c, e, h) => {
    if (e.anim !== 9) return;
    for (let i = 0; i < 4; i++) {
      const a = e.at * 4 + (i * PI) / 2;
      G.draw(c, 'bk_void_star', 1, e.x + cos(a) * 20, e.y - h + sin(a) * 6);
    }
  };
  const partyHp = () => G.players.reduce((s, p) => s + (p.downed || p.dead ? 0 : p.hp + (p.shield || 0)), 0);
  const boss = (id, o) => {
    function* loop(e) {
      for (;;) {
        const D = e.data;
        const L = o.phases[D.ph];
        if (!D.bag || !D.bag.length) {
          D.bag = G.R.shuffle(L.map((_, i) => i));
          if (D.bag[0] === D.lastP && D.bag.length > 1) D.bag.push(D.bag.shift());
        }
        const i = D.force != null ? D.force : D.bag.shift();
        D.lastP = i;
        yield* L[i % L.length](e);
        G.setAnim(e, 0);
        const gap = (o.gaps || [0.85, 0.65, 0.5])[D.ph];
        if (o.prowl) {
          yield* o.prowl(e, gap);
        } else {
          yield gap;
        }
      }
    }
    const recover = function* (e, secs) {
      G.setAnim(e, 9);
      G.castSfx('bell', e.x, e.y);
      G.castFx('f4_stag', e.x, e.y, { col: o.color, h: o.sayY || 40 });
      yield secs;
      e.data.stag = false;
      if (o.wake) o.wake(e);
      G.setAnim(e, 0);
      yield 0.4;
      yield* loop(e);
    };
    /** the counter paid off: stop everything, sag open for `secs`, take +50% damage. Inside a brain follow it with `yield 0`. */
    stagger[id] = (e, secs = 3) => {
      const D = e.data;
      if (D.stag || D.on !== 2 || e.dead) return;
      D.stag = true;
      freeAll(e);
      e.flags &= ~(INV | HID);
      G.cast('f4calm', round(e.x), round(e.y));
      if (o.reset) o.reset(e);
      if (G.stagger) G.stagger(e);
      G.setBrain(e, recover(e, secs));
    };
    G.enemies[id] = {
      floor: 4,
      boss: true,
      heavy: true,
      fly: true,
      touch: 1,
      cost: 99,
      ...o,
      init(e) {
        e.data.ph = 0;
        e.data.home = { x: e.x, y: e.y };
        e.data.mess = [];
        if (o.start) o.start(e);
      },
      *brain(e) {
        if (!e.data.on) {
          e.data.on = 1;
          if (!e.data.skipIntro) {
            e.flags |= INV;
            yield* o.intro(e);
          }
          e.flags &= ~INV;
          e.data.on = 2;
        }
        yield* loop(e);
      },
      think(e, dt) {
        const D = e.data;
        if (o.tick) o.tick(e, dt);
        if (D.on === 2 && phase(e) > D.ph) {
          D.ph++;
          D.bag = null;
          D.stag = false;
          e.flags &= ~HID;
          freeAll(e);
          G.cast('f4calm', round(e.x), round(e.y));
          G.setBrain(
            e,
            (function* () {
              e.flags |= INV;
              if (o.reset) o.reset(e);
              yield* o.shift(e, D.ph);
              e.flags &= ~INV;
              yield* loop(e);
            })(),
          );
        }
      },
      onHurt(e, dmg0, pid, ang) {
        let dmg = o.hurt ? o.hurt(e, dmg0, pid, ang) : dmg0;
        if (e.data.stag) dmg *= 1.5;
        e.data.wound = (e.data.wound || 0) + dmg;
        const f = e.maxHp * TH[e.data.ph];
        if (f > 0 && e.hp - dmg < f - 1) return max(0, e.hp - f + 1);
        return dmg;
      },
      onDeath(e) {
        freeAll(e);
        G.cast('f4calm', round(e.x), round(e.y));
        for (const k of G.enemyList.slice()) {
          if ((o.kids || []).includes(k.type)) G.killEnemy(k, 0, true);
        }
        if (e.data.mess.length) G.cast('f4tiles', e.data.mess);
        if (o.end) o.end(e);
      },
    };
  };
  /** temporarily change arena tiles; undone when the boss dies */
  const mess = (e, list, t) => {
    const f = G.floor;
    const L = [];
    for (const [x, y] of list) {
      const i = y * f.w + x;
      if (f.tiles[i] !== T.FLOOR) continue;
      e.data.mess.push(x, y, f.tiles[i], f.meta[i]);
      L.push(x, y, t, f.meta[i]);
    }
    if (L.length) G.cast('f4tiles', L);
  };
  // ---------- parallax window used by pits
  const blitPit = (c, layers, lip) => {
    const f = G.floor;
    const V = G.view;
    const ox = G.cam.ox | 0;
    const oy = G.cam.oy | 0;
    const X0 = floor(ox / 16);
    const Y0 = floor(oy / 16);
    const X1 = X0 + V.w / 16 + 2;
    const Y1 = Y0 + V.h / 16 + 2;
    for (let y = Y0; y < Y1; y++) {
      for (let x = X0; x < X1; x++) {
        if (G.tile(x, y) !== T.PIT) continue;
        const X = x * 16;
        const Y = y * 16;
        for (const [im, par, vx, vy] of layers) {
          const N = im.width - 16;
          const sx = (((X - ox * (1 - par) + G.time * vx) % N) + N) % N;
          const sy = (((Y - oy * (1 - par) + G.time * vy) % N) + N) % N;
          c.drawImage(im, sx | 0, sy | 0, 16, 16, X, Y, 16, 16);
        }
        if (G.tile(x, y - 1) !== T.PIT) c.drawImage(lip, 0, 0, 16, 7, X, Y, 16, 7);
        if (G.tile(x - 1, y) !== T.PIT) c.drawImage(lip, 0, 8, 2, 16, X, Y, 2, 16);
        if (G.tile(x + 1, y) !== T.PIT) c.drawImage(lip, 0, 8, 2, 16, X + 14, Y, 2, 16);
        if (G.tile(x, y + 1) !== T.PIT) c.drawImage(lip, 4, 8, 12, 2, X, Y + 14, 16, 2);
      }
    }
  };
  /** big inlaid floor emblem at the centre of boss rooms */
  const emblem = (c, spr, alpha) => {
    for (const r of G.floor.rooms) {
      if (r.type === 'boss') {
        const q = G.roomCenter(r);
        if (abs(q.x - G.cam.x) < 340 && abs(q.y - G.cam.y) < 240) G.draw(c, spr, 0, q.x, q.y, { alpha });
      }
    }
  };
  const wrapCanvas = (n, fn) => {
    const s = G.canvas(n, n);
    fn(s.getContext('2d'), n);
    const c = G.canvas(n + 16, n + 16);
    const x = c.getContext('2d');
    for (const a of [0, n]) {
      for (const b of [0, n]) x.drawImage(s, a, b);
    }
    return c;
  };
  /** breakable prop: o {draw/sprite, hp, light, cols, sfx, chance} */
  const prop = (id, o) => {
    G.objTypes[id] = {
      r: 6,
      solid: true,
      blockShot: true,
      light: o.light || 0,
      draw(c, q) {
        const s = G.sprites[o.sprite];
        G.pen(c).ell(q.dx, q.dy + 5, s.w * 0.36, 3, 'rgba(0,0,0,.3)');
        G.draw(c, o.sprite, o.fps ? q.t * o.fps : q.id, q.dx + (q.shake > 0 ? sin(q.t * 60) : 0), q.dy);
        if (o.over) o.over(c, q);
      },
      tick(q, dt) {
        if (q.shake > 0) q.shake -= dt;
        if (o.tick) o.tick(q, dt);
      },
      onState(q) {
        q.shake = 0.15;
      },
      onShot(q, dmg) {
        const d = (q.s.d || 0) + 1;
        if (d >= (o.hp || 2)) {
          G.castFx('f4_burst', q.x, q.y, { n: 16, cols: o.cols, sp: 80, size: 2 });
          G.castSfx(o.sfx || 'crumble', q.x, q.y);
          if (o.pop) o.pop(q);
          if (G.dropLoot && G.R.chance(o.chance || 0.25)) G.dropLoot(q.x, q.y, { gold: G.R.i(1, 3) });
          G.delObj(q);
        } else {
          G.setObj(q, { d });
        }
      },
    };
  };
  const enemy = (id, o) => {
    G.enemies[id] = { floor: 4, r: 7, cost: 1, ...o };
  };
  const rf = (a, b) => a + Math.random() * (b - a); // cosmetic randomness only
  /** ambient particle somewhere on screen, only over discovered floor */
  const ambient = (rate, dt, fn) => {
    if (Math.random() < rate * dt) {
      const V = G.view;
      const x = G.cam.x + rf(-0.5, 0.5) * V.w;
      const y = G.cam.y + rf(-0.5, 0.5) * V.h;
      if (G.parts.length < 380 && !isW(G.tileAt(x, y))) fn(x, y);
    }
  };
  // ====================================================================== VOID OBSERVATORY
  {
    const N = {
      d: '#0d0f28',
      a: '#171a3e',
      b: '#20254f',
      c: '#2b3266',
      e: '#3b4583',
      B0: '#5e3f22',
      B1: '#96682e',
      B2: '#d29a45',
      B3: '#ffe09a',
      cy: '#8fe6ff',
      vi: '#8a5ae0',
    };
    // ---------- bullets
    kind(
      'void_star',
      9,
      9,
      2,
      (px, f) => {
        px(4, 0, 1, 9, '#ffb52a');
        px(0, 4, 9, 1, '#ffb52a');
        px(2, 2, 5, 5, '#ffb52a');
        px(3, 1, 3, 7, '#ffd860');
        px(1, 3, 7, 3, '#ffd860');
        px(3, 3, 3, 3, f ? '#fff' : '#fff6c8');
      },
      { r: 2.7, spin: 3 },
    );
    kind(
      'void_moon',
      11,
      11,
      1,
      px => {
        px.disc(5.5, 5, 5, '#e0409a');
        px.disc(5, 4.6, 4, '#ff7ac0');
        px(3, 2, 3, 2, '#ffe0f0');
        px(6, 6, 2, 2, '#c02a80');
        px(3, 7, 1, 1, '#c02a80');
      },
      { r: 4 },
    );
    kind(
      'void_comet',
      13,
      7,
      2,
      (px, f) => {
        px(f, 3, 6, 1, '#b0402a');
        px(2, 2 - f, 5, 1, '#e8702a');
        px(3, 4 + f, 5, 1, '#e8702a');
        px(5, 1, 6, 5, '#ff9a3a');
        px(7, 0, 4, 7, '#ff9a3a');
        px(7, 2, 5, 3, '#fff0b8');
      },
      { r: 2.8, orient: true },
    );
    kind(
      'void_dust',
      5,
      5,
      2,
      (px, f) => {
        px(1, 0, 3, 5, '#c890ff');
        px(0, 1, 5, 3, '#c890ff');
        px(1 + f, 1, 2, 3, '#fff');
      },
      { r: 2 },
    );
    // ---------- tiles
    const slab = (px, o = {}) => {
      px(0, 0, 16, 16, N.b);
      px(0, 0, 16, 1, N.c);
      px(0, 0, 1, 16, N.c);
      px(0, 15, 16, 1, N.a);
      px(15, 0, 1, 16, N.a);
      px(3, 12, 5, 1, '#1d2149');
      px(9, 4, 4, 1, '#242a58');
    };
    paint(
      'void_floor',
      16,
      16,
      10,
      (px, f) => {
        slab(px);
        if (f === 1) {
          px(0, 0, 2, 2, N.B1);
          px(14, 14, 2, 2, N.B0);
        }
        if (f === 2) {
          px(4, 5, 1, 1, N.cy);
          px(10, 9, 1, 1, '#c8f4ff');
          px.line(5, 5, 9, 9, '#34407c');
        }
        if (f === 3) {
          px(0, 0, 16, 16, '#1c2148');
          px(0, 0, 16, 1, N.c);
          px(0, 0, 1, 16, N.c);
          px(15, 0, 1, 16, N.a);
          px(0, 15, 16, 1, N.a);
        }
        if (f === 4) {
          px(7, 0, 1, 16, N.a);
          px(8, 0, 1, 16, N.c);
        }
        if (f === 5) {
          px(3, 11, 1, 1, '#c8f4ff');
          px(8, 4, 1, 1, N.cy);
          px(12, 8, 1, 1, N.cy);
          px.line(3, 10, 8, 5, '#34407c');
          px.line(9, 5, 12, 7, '#34407c');
        }
        if (f === 6) {
          px(4, 4, 8, 8, N.a);
          px(5, 5, 6, 6, '#252b5c');
          px(7, 7, 2, 2, N.B1);
        }
        if (f === 7) {
          px(5, 3, 1, 5, N.a);
          px(6, 7, 3, 1, N.a);
          px(9, 7, 1, 4, N.a);
        }
        if (f === 8) {
          px(0, 0, 16, 16, '#232958');
          px(0, 0, 16, 1, N.e);
          px(0, 0, 1, 16, N.c);
          px(0, 15, 16, 1, N.a);
          px(15, 0, 1, 16, N.a);
        }
        if (f === 9) {
          px(0, 0, 16, 16, '#1e234d');
          px(0, 0, 16, 1, N.c);
          px(0, 0, 1, 16, N.c);
          px(0, 15, 16, 1, N.a);
          px(15, 0, 1, 16, N.a);
          px(4, 9, 6, 1, '#1a1e46');
        }
      },
      TILE,
    );
    paint(
      'void_top',
      16,
      16,
      6,
      (px, f) => {
        px(0, 0, 16, 16, '#0b0c22');
        if (f) {
          px(f * 3, 4 + f, 1, 1, '#4a5aa0');
          px(13 - f * 2, 12 - f, 1, 1, '#2b3266');
        }
        if (f === 4) {
          px(7, 7, 1, 3, '#6a7ac8');
          px(6, 8, 3, 1, '#6a7ac8');
        }
      },
      TILE,
    );
    paint(
      'void_face',
      16,
      16,
      8,
      (px, f) => {
        px(0, 0, 16, 16, '#262c5e');
        px(0, 0, 16, 2, N.B1);
        px(0, 0, 16, 1, N.B2);
        px(0, 2, 16, 1, '#141738');
        px(0, 13, 16, 3, N.B0);
        px(0, 13, 16, 1, N.B1);
        px(0, 3, 1, 10, '#343c78');
        px(15, 3, 1, 10, '#1a1e48');
        if (f === 0 || f === 7) {
          px(3, 5, 10, 6, '#1f2450');
          px(3, 5, 10, 1, '#181c42');
          px(3, 10, 10, 1, '#343c78');
        }
        if (f === 1 || f === 4) {
          px.disc(8, 8, 5, N.B1);
          px.disc(8, 7.6, 5, N.B2);
          px.disc(8, 8, 4, '#070818');
          px(6, 6, 1, 1, '#fff');
          px(9, 9, 1, 1, N.cy);
          px(9, 5, 1, 1, '#8a7ae8');
          px.ell(8, 9, 2.5, 1, '#3a2a78');
        }
        if (f === 2) {
          px.disc(8, 8, 5, N.B0);
          px.disc(8, 8, 4, '#e8dcb8');
          px.line(8, 8, 8, 5, '#2a2030');
          px.line(8, 8, 10, 9, '#a03030');
          px(8, 4, 1, 1, N.B0);
          px(8, 11, 1, 1, N.B0);
        }
        if (f === 3) {
          for (const [a, b] of [
            [3, 9],
            [6, 5],
            [9, 7],
            [12, 4],
          ]) {
            px(a, b, 1, 1, '#fff');
          }
          px.line(4, 8, 6, 6, '#5a78c8');
          px.line(7, 5, 9, 7, '#5a78c8');
          px.line(10, 6, 12, 5, '#5a78c8');
        }
        if (f === 5) {
          for (let i = 0; i < 6; i++) {
            px(
              2 + i * 2,
              4 + (i % 3),
              2,
              9 - (i % 3),
              ['#7a3a5a', '#3a6a8a', '#8a6a3a', '#4a3a8a', '#3a7a6a', '#8a4a3a'][i],
            );
          }
          px(1, 12, 14, 1, N.B1);
        }
        if (f === 6) {
          px(5, 3, 6, 10, '#4a2a78');
          px(6, 3, 4, 9, '#6a3aa0');
          px(7, 6, 2, 3, N.B3);
          px(6, 7, 4, 1, N.B3);
          px(5, 12, 2, 1, '#262c5e');
          px(9, 12, 2, 1, '#262c5e');
        }
      },
      TILE,
    );
    paint(
      'void_low',
      16,
      16,
      2,
      (px, f) => {
        px(1, 4, 14, 11, N.B0);
        px(1, 2, 14, 9, N.B1);
        px(1, 2, 14, 1, N.B3);
        px(2, 3, 12, 7, f ? '#1a1e48' : '#2b3266');
        px(3, 13, 10, 1, '#3a2614');
        if (f) {
          oval(px, 8, 6.5, 4, 2.5, N.B2);
          px(8, 6, 1, 1, N.cy);
        } else {
          px(4, 5, 8, 1, '#e8dcb8');
          px(4, 7, 6, 1, '#c8b88a');
        }
      },
      TILE,
    );
    paint(
      'void_crack',
      16,
      16,
      1,
      px => {
        for (const [a, b, c, d] of [
          [8, 1, 6, 5],
          [6, 5, 9, 8],
          [9, 8, 7, 14],
          [9, 8, 13, 10],
          [6, 5, 3, 7],
        ]) {
          px.line(a, b, c, d, '#05060f');
          px.line(a + 1, b, c + 1, d, '#6a4ad0');
        }
        px(8, 7, 1, 1, '#cfeaff');
      },
      TILE,
    );
    paint(
      'void_door',
      16,
      16,
      1,
      px => {
        px(0, 0, 16, 16, N.B0);
        px(1, 1, 14, 14, '#1a1e48');
        px.disc(8, 8, 6, N.B1);
        px.disc(8, 8, 5, '#0b0c22');
        for (let i = 0; i < 6; i++) {
          const a = (i * PI) / 3;
          px.line(8 + cos(a) * 5, 8 + sin(a) * 5, 8 + cos(a + 1.1) * 2, 8 + sin(a + 1.1) * 2, N.B2);
        }
        px(7, 7, 2, 2, N.cy);
      },
      TILE,
    );
    paint(
      'void_haz',
      16,
      16,
      3,
      (px, f) => {
        px(0, 0, 16, 16, '#151838');
        px(0, 0, 16, 1, N.B1);
        px(0, 0, 1, 16, N.B1);
        px(0, 15, 16, 1, N.B0);
        px(15, 0, 1, 16, N.B0);
        const c = ['#3a3470', '#e88a3a', '#ffe9a0'][f];
        if (f === 2) px(1, 1, 14, 14, '#ff8a3a');
        px(7, 2, 2, 12, c);
        px(2, 7, 12, 2, c);
        px.line(4, 4, 11, 11, c);
        px.line(11, 4, 4, 11, c);
        if (f) {
          px(6, 6, 4, 4, f === 2 ? '#fff' : '#ffd080');
        } else {
          px(7, 7, 2, 2, '#6a5ab0');
        }
      },
      TILE,
    );
    paint(
      'void_spec',
      16,
      16,
      1,
      px => {
        px(0, 0, 16, 16, '#120f34');
        px(0, 0, 16, 1, '#1d1950');
        px(0, 0, 1, 16, '#1d1950');
        px(4, 6, 1, 1, '#6a48d0');
        px(11, 11, 1, 1, '#4a3a98');
        px(12, 3, 1, 1, '#4a3a98');
      },
      TILE,
    );
    // decor
    const vDecor = deco4('void_dec', [
      px => {
        oval(px, 8, 8, 6, 6, N.B0);
        oval(px, 8, 8, 3, 3, N.B1);
        px(8, 1, 1, 3, N.B2);
        px(8, 13, 1, 2, N.B0);
        px(1, 8, 2, 1, N.B0);
        px(13, 8, 2, 1, N.B0);
        px(8, 8, 1, 1, N.B3);
      },
      px => {
        poly(
          px.x,
          [
            [3, 4],
            [12, 3],
            [13, 11],
            [4, 12],
          ],
          '#cbbd94',
        );
        px(5, 6, 1, 1, '#4a4a90');
        px(8, 5, 1, 1, '#4a4a90');
        px(10, 8, 1, 1, '#a04040');
        px.line(5, 6, 8, 5, '#8a80a0');
        px.line(8, 5, 10, 8, '#8a80a0');
        px(4, 12, 9, 1, '#14173a');
      },
      px => {
        px(4, 8, 1, 1, '#9ab8ff');
        px(9, 4, 1, 1, '#fff');
        px(9, 3, 1, 3, '#5a78c8');
        px(8, 4, 3, 1, '#5a78c8');
        px(9, 4, 1, 1, '#fff');
        px(12, 11, 1, 1, '#9ab8ff');
      },
      px => {
        px(3, 9, 6, 4, '#14173a');
        px(3, 8, 6, 4, '#7a3a5a');
        px(4, 8, 5, 1, '#a85a7a');
        px(3, 11, 6, 1, '#e8dcb8');
        px(8, 5, 5, 4, '#14173a');
        px(8, 4, 5, 4, '#3a6a8a');
        px(8, 7, 5, 1, '#e8dcb8');
      },
      px => {
        oval(px, 8, 14, 9, 9, N.B0, 0, 1, PI, TAU);
        oval(px, 8, 14, 6, 6, '#38407c', 0, 1, PI, TAU);
        px(13, 7, 2, 2, N.B1);
      },
    ]);
    // ---------- parallax sky seen through pits
    const sky = wrapCanvas(256, (x, n) => {
      const R = G.rng('voidsky');
      const px = G.pen(x);
      x.fillStyle = '#080720';
      x.fillRect(0, 0, n, n);
      const blob = (cx, cy, r, col) => {
        for (const a of [-n, 0, n]) {
          for (const b of [-n, 0, n]) px.ell(cx + a, cy + b, r, r * 0.6, col);
        }
      };
      for (let i = 0; i < 46; i++) {
        const t = i / 46;
        blob(
          t * n + R.range(-16, 16),
          128 + sin(t * TAU) * 70 + R.range(-26, 26),
          R.range(12, 30),
          R.pick(['#150f3e', '#1d1450', '#241656']),
        );
      }
      for (let i = 0; i < 26; i++) {
        const t = R.f();
        blob(
          t * n,
          128 + sin(t * TAU) * 70 + R.range(-12, 12),
          R.range(5, 13),
          R.pick(['#38207a', '#4a2a94', '#2a3a8c']),
        );
      }
      for (let i = 0; i < 12; i++) {
        const t = R.f();
        blob(t * n, 128 + sin(t * TAU) * 70, R.range(2, 6), R.pick(['#7a48c8', '#4a6ad0']));
      }
      for (let i = 0; i < 260; i++) {
        px(R.i(0, n - 1), R.i(0, n - 1), 1, 1, R.pick(['#5a5aa8', '#8a90d8', '#c8d8ff']));
      }
    });
    const stars = wrapCanvas(192, (x, n) => {
      const R = G.rng('voidstars');
      const px = G.pen(x);
      for (let i = 0; i < 46; i++) {
        px(R.i(3, n - 4), R.i(3, n - 4), 1, 1, R.pick(['#fff', '#ffe9b0', '#aee8ff']));
      }
      for (let i = 0; i < 11; i++) {
        const a = R.i(6, n - 7);
        const b = R.i(6, n - 7);
        const c = R.pick(['#8fd8ff', '#ffcf8a', '#c8a0ff']);
        px(a - 2, b, 5, 1, c);
        px(a, b - 2, 1, 5, c);
        px(a, b, 1, 1, '#fff');
      }
      const a = 120;
      const b = 60;
      ball(px, a, b, 9, ['#4a2a70', '#a04a78', '#e8906a']);
      oval(px, a, b, 15, 4, '#ffd8a0', -0.35);
    });
    const vLip = G.canvas(16, 24);
    {
      const px = G.pen(vLip.getContext('2d'));
      px(0, 0, 16, 5, '#1a1e46');
      px(0, 0, 16, 1, N.B2);
      px(0, 1, 16, 1, N.B0);
      px(3, 2, 1, 3, '#10122e');
      px(11, 2, 1, 3, '#10122e');
      px(0, 5, 16, 2, 'rgba(4,3,16,.55)');
      px(0, 8, 16, 16, N.B0);
    }
    // ---------- gravity wells: every connected patch of SPEC tiles is one well pulling to its centre
    let wells = [];
    let wellOf = null;
    const findWells = () => {
      const f = G.floor;
      wells = [];
      wellOf = new Map();
      if (f.theme.id !== 'void') return;
      for (let i = 0; i < f.tiles.length; i++) {
        if (f.tiles[i] === T.SPEC && !wellOf.has(i)) {
          const q = [i];
          const w = { x: 0, y: 0, n: 0, r: 0, a: 1e9, b: 0, c: 1e9, d: 0 };
          wellOf.set(i, w);
          for (let k = 0; k < q.length; k++) {
            const c = q[k];
            const X = c % f.w;
            const Y = floor(c / f.w);
            w.a = min(w.a, X);
            w.b = max(w.b, X);
            w.c = min(w.c, Y);
            w.d = max(w.d, Y);
            w.x += X + 0.5;
            w.y += floor(c / f.w) + 0.5;
            w.n++;
            for (const d of [1, -1, f.w, -f.w]) {
              if (f.tiles[c + d] === T.SPEC && !wellOf.has(c + d)) {
                wellOf.set(c + d, w);
                q.push(c + d);
              }
            }
          }
          w.x = (w.x / w.n) * 16;
          w.y = (w.y / w.n) * 16;
          w.r = G.clamp((min(w.b - w.a, w.d - w.c) + 1) * 10, 10, 44);
          wells.push(w);
        }
      }
    };
    G.on('floor', findWells);
    G.on('tile', () => {
      wellOf = null;
    });
    paint(
      'void_swirl',
      64,
      64,
      1,
      px => {
        for (let a = 0; a < 3; a++) {
          for (let i = 0; i < 90; i++) {
            const r = 2 + i * 0.32;
            const t = (a * TAU) / 3 + i * 0.055;
            px(
              32 + cos(t) * r,
              32 + sin(t) * r,
              i > 55 ? 1 : 2,
              i > 55 ? 1 : 2,
              i > 60 ? '#3a2a88' : i > 30 ? '#6a48d0' : '#b088ff',
            );
          }
        }
        px.disc(32, 32, 5, '#050310');
        oval(px, 32, 32, 5, 5, '#e8d0ff');
      },
      { outline: false },
    );
    // ---------- props
    paint(
      'void_scope',
      24,
      26,
      1,
      px => {
        px.line(10, 14, 5, 25, N.B0, 2);
        px.line(11, 14, 16, 25, N.B0, 2);
        px.line(10, 14, 10, 24, '#7a5226', 1);
        px.line(3, 15, 17, 5, N.B1, 5);
        px.line(4, 13, 16, 4, N.B2, 2);
        px.line(5, 12, 15, 4, N.B3, 1);
        px.line(15, 8, 20, 3, N.B0, 6);
        px.line(16, 6, 20, 2, N.B2, 3);
        px(20, 1, 3, 5, N.cy);
        px(21, 2, 1, 2, '#fff');
        px(9, 13, 4, 3, N.B3);
      },
      { oy: 19 },
    );
    paint(
      'void_globe',
      18,
      22,
      4,
      (px, f) => {
        px(5, 18, 8, 2, N.B0);
        px(8, 15, 2, 4, N.B1);
        ball(px, 9, 9, 6, ['#1d2a6a', '#3a5ac0', '#6aa0ff']);
        px(5 + f, 6, 3, 2, '#c8e8ff');
        px(9 + (f % 2), 11, 3, 1, '#c8e8ff');
        oval(px, 9, 9, 8, 8, N.B1, -0.5, 1);
        oval(px, 9, 9, 8, 2.5, N.B2, -0.4, 1, 0, PI);
      },
      { oy: 14 },
    );
    paint(
      'void_lamp',
      12,
      24,
      3,
      (px, f) => {
        px(3, 21, 6, 2, N.B0);
        px(5, 10, 2, 12, N.B1);
        px(5, 10, 1, 12, N.B2);
        px.disc(6, 6, 5, '#2a5a8a');
        px.disc(6, 6, 4, '#58c0f0');
        px.disc(5.6, 5.6, 2.5, '#d8fbff');
        px(5 + (f % 2), 5 + (f >> 1), 2, 2, '#fff');
        px(3, 0, 6, 1, N.B2);
        px(3, 11, 6, 1, N.B2);
      },
      { oy: 17 },
    );
    prop('void_scope', { sprite: 'void_scope', hp: 3, cols: [N.B2, N.B3, N.cy], sfx: 'clink' });
    prop('void_globe', { sprite: 'void_globe', hp: 2, fps: 3, cols: ['#6aa0ff', N.B2, '#c8e8ff'], sfx: 'shatter' });
    prop('void_lamp', {
      sprite: 'void_lamp',
      hp: 2,
      fps: 4,
      light: 52,
      cols: [N.cy, '#fff', '#58c0f0'],
      sfx: 'shatter',
      over: (c, q) => G.glow(c, q.dx, q.dy - 11, 26, '#4ab8ff', 0.22 + 0.04 * sin(q.t * 3)),
    });
    // ---------- tidal pull (owner side)
    G.buffs.void_pull = {
      name: 'Tidal Pull',
      debuff: true,
      color: '#b088ff',
      tick(p, dt) {
        let s = null;
        for (const e of G.enemyList) {
          if (
            (e.type === 'void_toad' && e.anim === 2 && G.dist(e.x, e.y, p.x, p.y) < 150) ||
            (e.type === 'void_astronomer' && e.anim === 5)
          ) {
            s = e;
            break;
          }
        }
        if (!s || p.dashT > 0) return;
        const a = G.ang(p.x, p.y, s.x, s.y);
        const k = s.type === 'void_toad' ? 44 : 34;
        if (G.dist(p.x, p.y, s.x, s.y) > 14) G.move(p, cos(a) * k * dt, sin(a) * k * dt, 4, false);
      },
    };
    // ---------- enemies

    enemy('void_mote', {
      name: 'Falling Star',
      hp: 13,
      speed: 58,
      r: 6,
      cost: 1,
      fly: true,
      color: '#ffcf52',
      light: 26,
      sh: 9,
      draw(c, e, o) {
        const b = sin(e.t * 6 + e.id) * 2;
        G.draw(c, 'void_mote', e.anim ? 2 : e.t * 5, e.x, e.y - 3 + b, {
          ...o,
          rot: e.anim ? sin(e.at * 40) * 0.15 : sin(e.t * 3) * 0.15,
          sx: e.anim ? 1 + min(0.3, e.at * 0.5) : 1,
        });
        if (G.frame % 9 === 0) G.part({ x: e.x, y: e.y - 3, vy: 6, life: 0.5, col: '#ffcf52' });
      },
      *brain(e) {
        yield* during(e, G.R.range(1, 1.9), (e, d) => G.ai.strafe(e, d, 45, 85));
        G.setAnim(e, 1);
        yield 0.5;
        G.pat('ring', {
          n: 5,
          k: 'void_star',
          x: e.x,
          y: e.y - 3,
          a: G.ai.aim(e),
          s: 66,
          sfx: 'eshoot',
          src: 'a stray star',
        });
        G.setAnim(e, 0);
        yield 0.3;
      },
    });

    enemy('void_lens', {
      name: 'Lensman',
      hp: 26,
      speed: 36,
      r: 7,
      cost: 2,
      color: '#5a4ec0',
      light: 20,
      draw(c, e, o) {
        G.draw(c, 'void_lens', e.anim ? 2 : e.t * 4, e.x + (e.anim === 2 ? -e.face * 2 : 0), e.y, o);
        if (e.anim === 1) G.glow(c, e.x + e.face * 8, e.y - 8, 10 + e.at * 6, '#ff5ab0', 0.5);
      },
      *brain(e) {
        yield* during(e, G.R.range(1, 1.7), (e, d) => G.ai.strafe(e, d, 110, 170));
        const a = G.ai.aim(e, 0.25);
        const y = e.y - 6;
        e.face = cos(a) > 0 ? 1 : -1;
        G.setAnim(e, 1);
        G.castSfx('laserCharge', e.x, e.y);
        G.strike({
          team: 'e',
          shape: 'line',
          x: e.x,
          y,
          ang: a,
          len: 380,
          w: 7,
          delay: 0.85,
          active: 0.22,
          dmg: 1,
          style: 'beam',
          color: '#ff7ac0',
          src: 'a focused lens',
          sfx: 'laser',
        });
        yield 0.87;
        G.setAnim(e, 2);
        G.pat('line', { n: 6, k: 'void_moon', x: e.x, y, a, s: 26, s2: 120, src: 'a lensed moonbeam' });
        yield 0.7;
        G.setAnim(e, 0);
      },
    });

    enemy('void_toad', {
      name: 'Gravity Fiend',
      hp: 38,
      speed: 46,
      r: 9,
      cost: 2,
      color: '#6a4acc',
      light: 22,
      draw(c, e, o) {
        const hop = e.anim === 1 ? abs(sin(e.at * 6)) * 7 : 0;
        if (e.anim === 2) {
          const k = 1 - ((e.t * 1.6) % 1);
          c.strokeStyle = '#b088ff';
          c.globalAlpha = 0.5 * (1 - k * 0.8);
          c.beginPath();
          c.arc(e.x, e.y, 14 + k * 90, 0, TAU);
          c.stroke();
          c.globalAlpha = 1;
          if (G.frame % 2) G.fx('f4_in', e.x, e.y + 2, { n: 1, r: 80, cols: ['#b088ff', '#fff'] });
        }
        G.draw(
          c,
          'void_toad',
          e.anim === 2 ? 2 + ((e.t * 10) % 2) : e.anim === 3 ? 4 : hop > 2 ? 0 : e.t * 2,
          e.x,
          e.y - hop,
          o,
        );
      },
      *brain(e) {
        G.setAnim(e, 1);
        yield* during(e, G.R.range(1, 1.6), (e, d) =>
          G.ai.dist(e) > 70 ? G.ai.chase(e, d) : G.ai.strafe(e, d, 50, 90),
        );
        G.setAnim(e, 2);
        G.castSfx('wind', e.x, e.y);
        for (const p of live()) {
          if (G.dist(p.x, p.y, e.x, e.y) < 170) G.buffPlayer(p, 'void_pull', 1.5);
        }
        yield 1.5;
        G.setAnim(e, 3);
        const a = G.ai.aim(e);
        G.pat('ring', {
          n: 16,
          k: 'void_dust',
          x: e.x,
          y: e.y + 2,
          a,
          s: 80,
          gap: [a + PI / 2, 0.5],
          sfx: 'eshoot2',
          src: 'a gravity well',
        });
        G.shoot({ k: 'void_moon', x: e.x, y: e.y + 2, a, s: 58, src: 'a gravity well' });
        yield 0.8;
        G.setAnim(e, 0);
        yield 0.3;
      },
    });

    enemy('void_moth', {
      name: 'Pale Moth',
      hp: 20,
      speed: 66,
      r: 7,
      cost: 2,
      fly: true,
      color: '#c8d8ff',
      light: 26,
      sh: 14,
      draw(c, e, o) {
        G.draw(c, 'void_moth', [0, 1, 2, 1][floor(e.t * 11) % 4], e.x, e.y - 6 + sin(e.t * 4) * 3, { flash: o.flash });
        if (G.frame % 6 === 0) {
          G.part({ x: e.x + rf(-8, 8), y: e.y - 2, vy: 14, life: 0.7, col: '#a8b8f0' });
        }
      },
      *brain(e) {
        const a0 = G.R.range(0, TAU);
        const w = G.R.chance(0.5) ? 1 : -1;
        let c = 0.4;
        yield* during(e, 3.2, (e, d, u) => {
          const t = G.ai.target(e);
          if (!t) return;
          const a = a0 + u * 1.2 * w;
          const X = t.x + cos(a) * 78;
          const Y = t.y + sin(a) * 58;
          const D = G.ang(e.x, e.y, X, Y);
          G.ai.go(e, D + sin(u * 7) * 0.5, min(e.speed * 1.2, G.dist(e.x, e.y, X, Y) * 3), d);
          if ((c -= d) < 0) {
            c = 0.38;
            G.shoot({
              k: 'void_dust',
              x: e.x,
              y: e.y,
              a: G.ang(e.x, e.y, t.x, t.y),
              s: 1,
              acc: 34,
              max: 74,
              delay: 0.8,
              life: 5,
              src: 'pale dust',
            });
          }
        });
        yield 0.8;
      },
    });

    enemy('void_arm', {
      name: 'The Armillary',
      hp: 62,
      speed: 30,
      r: 13,
      cost: 4,
      heavy: true,
      color: N.B2,
      light: 30,
      immune: ['poison'],
      draw(c, e, o) {
        const s = [6, 16, 26, 4][e.anim];
        G.draw(
          c,
          'void_arm',
          e.t * s,
          e.x + (e.anim === 1 ? sin(e.at * 50) : 0),
          e.y - 3 + (e.anim === 3 ? 3 : sin(e.t * 3) * 1.5),
          { flash: o.flash, rot: e.anim === 2 ? e.at * 12 * e.face : e.anim === 3 ? 0.3 : 0 },
        );
      },
      *brain(e) {
        yield* during(e, G.R.range(1.1, 1.8), (e, d) => G.ai.chase(e, d));
        if (G.R.chance(0.55)) {
          const a = G.ai.aim(e);
          G.setAnim(e, 1);
          G.castSfx('gear', e.x, e.y);
          G.strike({
            team: 'e',
            shape: 'line',
            x: e.x,
            y: e.y,
            ang: a,
            len: 230,
            w: 20,
            delay: 0.7,
            active: 0.1,
            dmg: 0,
            style: 'slash',
          });
          yield 0.72;
          G.setAnim(e, 2);
          let u = 0;
          let hit = false;
          let d = DT;
          while (u < 1.1 && !hit) {
            hit = G.ai.go(e, a, 225, d);
            u += d;
            d = yield 0;
          }
          G.castSfx('stomp', e.x, e.y);
          G.castFx('f4_shake', e.x, e.y, { n: 4 });
          G.pat('ring', { n: 10, k: 'void_star', x: e.x, y: e.y, a, s: 70, src: 'an armillary sphere' });
          G.setAnim(e, 3);
          yield 1.1;
        } else {
          G.setAnim(e, 1);
          yield 0.55;
          const w = G.R.chance(0.5) ? 1 : -1;
          G.pat('spiral', {
            n: 15,
            arms: 3,
            step: 0.2 * w,
            dt: 0.09,
            k: 'void_comet',
            x: e.x,
            y: e.y - 3,
            a: G.ai.aim(e) + 0.5,
            s: 78,
            sfx: 'eshoot',
            src: 'an armillary sphere',
          });
          yield 1.7;
        }
        G.setAnim(e, 0);
      },
    });
    // ---------- miniboss: Perihelia, the Errant Comet

    enemy('void_perihelia', {
      name: 'Perihelia, the Errant Comet',
      hp: 400,
      speed: 60,
      r: 11,
      cost: 8,
      fly: true,
      heavy: true,
      color: '#ffb04a',
      light: 60,
      barY: 16,
      sh: 16,
      sayY: 42,
      draw(c, e, o) {
        if (e.anim === 1) {
          const a = e.aux;
          for (let i = 1; i < 6; i++) {
            G.draw(c, 'void_perihelia', 2, e.x - cos(a) * i * 9, e.y - 4 - sin(a) * i * 9, {
              alpha: 0.5 - i * 0.08,
              sx: 1 - i * 0.12,
              flip: cos(a) < 0,
            });
          }
          G.draw(c, 'void_perihelia', 2, e.x, e.y - 4, { ...o, flip: cos(a) < 0 });
          G.fx('f4_burst', e.x, e.y, { n: 2, cols: ['#ffcf6a', '#ff8a3a', '#8fe6ff'], sp: 40 });
        } else {
          G.draw(
            c,
            'void_perihelia',
            (e.t * 6) % 2,
            e.x + (e.anim === 2 ? sin(e.at * 60) : 0),
            e.y - 5 + sin(e.t * 3) * 2,
            o,
          );
        }
      },
      *brain(e) {
        if (!e.data.hi) {
          e.data.hi = 1;
          yield 1;
        }
        yield* during(e, 1.1, (e, d) => G.ai.strafe(e, d, 80, 130));
        const A = area(e);
        const k = G.R.i(0, 2);
        if (k === 0) {
          for (let i = 0; i < 3; i++) {
            const t = someone(e);
            const a = G.ang(e.x, e.y, t.x, t.y);
            const L = min(260, G.dist(e.x, e.y, t.x, t.y) + 90);
            G.setAnim(e, 2);
            G.strike({
              team: 'e',
              shape: 'line',
              x: e.x,
              y: e.y,
              ang: a,
              len: L,
              w: 18,
              delay: 0.62,
              active: 0.1,
              dmg: 0,
              style: 'slash',
            });
            yield 0.64;
            e.aux = G.r2(a);
            G.setAnim(e, 1);
            G.castSfx('fireball', e.x, e.y);
            let c = 0;
            let go = 0;
            let d = DT;
            let side = 1;
            while (go < L) {
              if (G.ai.go(e, a, 330, d)) break;
              go += 330 * d;
              if ((c += 330 * d) > 26) {
                c = 0;
                side *= -1;
                G.shoot({
                  k: 'void_comet',
                  x: e.x,
                  y: e.y,
                  a: a + (side * PI) / 2,
                  s: 2,
                  acc: 40,
                  max: 85,
                  delay: 0.5,
                  src: "a comet's tail",
                });
              }
              d = yield 0;
            }
            G.setAnim(e, 0);
            yield 0.35;
          }
        } else if (k === 1) {
          G.setAnim(e, 2);
          yield 0.6;
          for (let i = 0; i < 4; i++) {
            const a = G.ai.aim(e);
            for (const w of [0.55, -0.55]) {
              G.pat('fan', {
                n: 7,
                arc: 1.7,
                k: 'void_star',
                x: e.x,
                y: e.y,
                a,
                s: 86,
                w,
                life: 5,
                sfx: 'eshoot2',
                src: 'The Burning Comet',
              });
            }
            yield 0.55;
          }
          G.setAnim(e, 0);
        } else {
          G.setAnim(e, 2);
          yield 0.5;
          const s = G.R.chance(0.5) ? 1 : -1;
          const n = 13;
          for (let i = 0; i < 4; i++) {
            const g = G.R.i(2, n - 5);
            G.pat('wall', {
              n,
              sp: A.h / n,
              k: 'void_comet',
              x: s > 0 ? A.x0 + 6 : A.x1 - 6,
              y: A.cy,
              a: s > 0 ? 0 : PI,
              s: 92,
              gapI: [g, g + 2],
              sfx: 'wind',
              src: 'solar wind',
            });
            yield 0.95;
          }
          G.setAnim(e, 0);
        }
        yield 0.4;
      },
    });
    // ---------- BOSS: Vesperine, who counted the last star

    paint('void_planet', 19, 19, 4, (px, f) => {
      if (f === 0) {
        ball(px, 9, 9, 7, ['#8a2a2a', '#e0563a', '#ffa05a']);
        px(5, 11, 6, 1, '#8a2a2a');
        px(8, 6, 4, 1, '#ffd08a');
      }
      if (f === 1) {
        ball(px, 9, 9, 6, ['#8a5a2a', '#e0a84a', '#ffe09a']);
        oval(px, 9, 9, 9, 3, '#fff0c0', -0.4, 1, -0.3, PI + 0.3);
        px(5, 8, 7, 1, '#b8803a');
      }
      if (f === 2) {
        ball(px, 9, 9, 7, ['#2a4aa0', '#4a90e0', '#a8e4ff']);
        px(6, 5, 4, 2, '#fff');
        px(10, 11, 3, 2, '#d8f4ff');
      }
      if (f === 3) {
        ball(px, 9, 9, 6, ['#5a2a8a', '#a05ad8', '#e0a8ff']);
        px(7, 7, 2, 2, '#5a2a8a');
        px(11, 10, 2, 2, '#5a2a8a');
      }
    });
    const ORB = [
      [1.7, 0.62, 0],
      [1.2, 0.95, 2.1],
      [0.85, 1.28, 4.2],
      [0.6, 1.6, 1],
    ]; // speed, radius ×, phase
    const planet = (e, i) => {
      const [v, r, p] = ORB[i];
      const a = e.aux * v + p;
      const R = e.aux2 * r;
      return { x: e.x + cos(a) * R, y: e.y + sin(a) * R * 0.72, a: Math.atan2(sin(a) * 0.72, cos(a)) };
    };
    let ecl = 0;
    // moves: bowls her planets, swings the orrery wide, draws constellations with her own footsteps, strides through star-doors, cups a black hole, calls totality.
    // COUNTERS: come through totality unhurt, or stand so that a bowled planet rebounds straight back into her.
    const bowlAt = q => {
      const s = max(0, q.t - q.wait) * q.s;
      return [refl(q.x + cos(q.a) * s, q.A[0], q.A[2]), refl(q.y + sin(q.a) * s, q.A[1], q.A[3])];
    };
    SET.bowl = {
      hit: (q, p) => {
        if (q.t < q.wait) return 0;
        const [x, y] = bowlAt(q);
        return hypot(p.x - x, p.y - 3 - y) < 14 ? 1 : 0;
      },
      light: q => {
        const [x, y] = bowlAt(q);
        return [x, y, 44];
      },
      draw(c, q) {
        const [x, y] = bowlAt(q);
        if (q.t < q.wait) {
          c.fillStyle = '#ffd8a0';
          c.globalAlpha = 0.75;
          let [a, b] = [q.x, q.y];
          for (let i = 1; i < 34; i++) {
            const s = i * 17 + ((q.t * 60) % 17);
            const X = refl(q.x + cos(q.a) * s, q.A[0], q.A[2]);
            const Y = refl(q.y + sin(q.a) * s, q.A[1], q.A[3]);
            c.globalAlpha = 0.8 * (1 - i / 34);
            G.dot(c, round(X) - 1, round(Y) - 1, 3);
          }
          return;
        }
        G.pen(c).ell(x, y + 9, 13, 5, 'rgba(0,0,0,.45)');
        if (G.frame % 2) {
          G.part({
            x: x + rf(-6, 6),
            y: y + rf(-4, 8),
            life: 0.5,
            col: G.R.pick(['#ffd8a0', '#ff8a5a', '#fff']),
            size: 2,
          });
        }
      },
      over(c, q) {
        const [x, y] = bowlAt(q);
        if (q.t < q.wait) return;
        G.glow(c, x, y, 26, '#ff8a4a', 0.4);
        G.draw(c, 'void_planet', q.i, x, y - 2, { sx: 1.45, rot: q.t * 9 * (cos(q.a) > 0 ? 1 : -1) });
      },
    };
    SET.star = {
      draw(c, q) {
        const k = min(1, q.t * 5);
        if (q.px != null) {
          c.fillStyle = '#9ab8ff';
          c.globalAlpha = 0.7;
          dots(c, q.px, q.py, q.x, q.y, 6, 1, 0);
        }
        c.globalAlpha = 1;
        G.draw(c, 'bk_void_star', 1, q.x, q.y, { sx: 2 * k + 0.01, rot: q.t * 2 });
      },
      over(c, q) {
        G.glow(c, q.x, q.y, 16, '#ffe09a', 0.5);
      },
    };
    const inPoly = (x, y, P) => {
      let r = false;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const [a, b] = P[i];
        const [u, v] = P[j];
        if (b > y !== v > y && x < ((u - a) * (y - b)) / (v - b) + a) r = !r;
      }
      return r;
    };
    SET.figure = {
      hit: (q, p) => (q.t > q.wait && q.t < q.wait + 0.22 && inPoly(p.x, p.y - 3, q.pts) ? 1 : 0),
      draw(c, q) {
        const f = q.t > q.wait;
        const k = min(1, q.t / q.wait);
        c.fillStyle = f ? '#dff2ff' : '#ff2a5a';
        c.globalAlpha = f ? max(0, 0.85 - (q.t - q.wait) * 2) : 0.1 + 0.22 * k;
        c.beginPath();
        q.pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
        c.closePath();
        c.fill();
      },
    };
    SET.hole = {
      init(q) {
        G.sfx('wind', q.x, q.y);
      },
      step(q, dt) {
        if (q.t < q.wait) return;
        for (const p of G.players) {
          if (upright(p) && !(p.dashT > 0) && !p._held) {
            const d = hypot(q.x - p.x, q.y - p.y);
            const k = 34 + 34 * max(0, 1 - d / 230);
            if (d > 6) G.move(p, ((q.x - p.x) / d) * k * dt, ((q.y - p.y) / d) * k * dt, 4, false);
          }
        }
        if (G.frame % 2) {
          G.fx('f4_in', q.x, q.y, { n: 1, r: 150, cols: ['#b088ff', '#8fe6ff', '#ffe09a'] });
        }
      },
      hit: (q, p) => (q.t > q.wait && hypot(p.x - q.x, p.y - 3 - q.y) < 15 ? 2 : 0),
      light: q => [q.x, q.y, 50],
      over(c, q) {
        const k = min(1, q.t / q.wait) * (q.t > q.life - 0.25 ? 1.5 : 1);
        const y = q.y;
        if (q.t < q.wait) ringLine(c, q.x, y, 16 + (1 - q.t / q.wait) * 60, '#ff5a8a', 0.8, 2);
        G.glow(c, q.x, y, 60, '#7a3aff', 0.55 * k);
        for (let i = 0; i < 26; i++) {
          const a = i * 0.24 + q.t * 5;
          const r = (15 + (i % 9) * 3) * k;
          c.fillStyle = i % 3 ? '#b088ff' : '#ffe0a8';
          c.fillRect(round(q.x + cos(a) * r * 1.35) - 1, round(y + sin(a) * r * 0.55) - 1, 3, 2);
        }
        G.pen(c).disc(q.x, y, 13 * k, '#d8b8ff');
        G.pen(c).disc(q.x, y, 11.5 * k, '#030108');
      },
    };
    SET.door = {
      light: q => [q.x, q.y - 10, q.lit != null && q.t > q.lit ? 60 : 24],
      draw(c, q) {
        const k = min(1, q.t * 4, (q.life - q.t) * 5);
        const on = q.lit != null && q.t > q.lit;
        const h = 23 * k;
        c.fillStyle = '#5e3f22';
        G.pen(c).ell(q.x, q.y - 12, 16, h + 3, '#5e3f22');
        G.pen(c).ell(q.x, q.y - 12, 14, h + 1, on ? '#fff2c0' : '#d29a45');
        G.pen(c).ell(q.x, q.y - 12, 12, h - 1, on ? '#c8f0ff' : '#0a0828');
        const R = G.rng(round(q.x));
        for (let i = 0; i < 9; i++) {
          const x = R.range(-8, 8);
          const y = R.range(-15, 15);
          if (h > 18) {
            c.fillStyle = on ? '#fff' : '#8fb8ff';
            c.fillRect(round(q.x + x), round(q.y - 12 + y), 1, 1);
          }
        }
      },
      over(c, q) {
        if (q.lit != null && q.t > q.lit) G.glow(c, q.x, q.y - 12, 44, '#bfe8ff', 0.6 + 0.2 * sin(q.t * 30));
      },
    };
    const moonAt = q => {
      let d = max(0, q.t - q.wait) * q.s;
      const P = q.pts;
      for (let i = 0; i + 1 < P.length; i++) {
        const L = hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]);
        if (d < L) return [G.lerp(P[i][0], P[i + 1][0], d / L), G.lerp(P[i][1], P[i + 1][1], d / L), i];
        d -= L;
      }
      return [...P[P.length - 1], P.length - 1];
    };
    SET.eclipse = {
      hit: (q, p) => {
        if (q.t < q.wait || q.t > q.life - 0.3) return 0;
        const [x, y] = moonAt(q);
        return hypot(p.x - x, p.y - 3 - y) > q.r ? 1 : 0;
      },
      light: q => {
        const [x, y] = moonAt(q);
        return [x, y, q.r + 14];
      },
      draw(c, q) {
        const [x, y, i] = moonAt(q);
        const hot = q.t > q.wait;
        const k = min(1, q.t / q.wait);
        c.beginPath();
        c.arc(x, y, 760, 0, TAU);
        c.moveTo(x + q.r, y);
        c.arc(x, y, q.r, 0, TAU, true);
        c.fillStyle = hot ? '#ff8a3a' : '#ff2a4a';
        c.globalAlpha = hot ? 0.3 + 0.05 * sin(q.t * 14) : 0.06 + 0.16 * k;
        c.fill();
      },
      over(c, q) {
        const [x, y, i] = moonAt(q);
        const hot = q.t > q.wait;
        ringLine(c, x, y, q.r, hot ? '#fff0b0' : '#7dffe0', 1, hot ? 3 : 2);
        c.fillStyle = '#7dffe0';
        let [a, b] = [x, y];
        for (let j = i + 1; j < min(q.pts.length, i + 3); j++) {
          c.globalAlpha = j === i + 1 ? 0.75 : 0.3;
          dots(c, a, b, q.pts[j][0], q.pts[j][1], 9, 2, ((-q.t * 20) % 9) + 9);
          [a, b] = q.pts[j];
        }
      },
    };
    const stroll = function* (e, t, sp = 70) {
      yield* during(e, t, (e, d) => G.ai.strafe(e, d, 90, 150, sp));
    };
    const vBowl = function* (e) {
      const n = 2 + e.data.ph;
      const A = area(e);
      const box = [A.x0 + 12, A.y0 + 12, A.x1 - 12, A.y1 - 12].map(round);
      let ids = [];
      for (let i = 0; i < n; i++) {
        G.setAnim(e, 8);
        const t = someone(e);
        const a = G.ang(e.x, e.y, t.x, t.y - 3);
        const w = i ? 0.55 : 0.8;
        e.face = cos(a) > 0 ? 1 : -1;
        ids.push(
          put('bowl', {
            x: e.x,
            y: e.y,
            a,
            s: 205 + 18 * e.data.ph,
            wait: w,
            life: w + 3.1,
            i: i % 4,
            A: box,
            src: 'a bowled planet',
          }),
        );
        G.castSfx('gear', e.x, e.y);
        yield w;
        G.castSfx('stomp', e.x, e.y);
        G.castFx('f4_shake', e.x, e.y, { n: 4 });
        G.setAnim(e, 1);
        yield 0.22;
      }
      for (let u = 0; u < 1.9; ) {
        const d = (yield 0) || DT;
        u += d;
        for (const id of ids) {
          const q = getSet(id);
          if (!q || (q.t - q.wait) * q.s < 60) continue;
          const [x, y] = bowlAt(q);
          if (hypot(x - e.x, y - e.y) < 24) {
            G.castFx('blast', x, y, { r: 40, color: '#ffb04a' });
            unput(id);
            stagger.void_astronomer(e, 3);
            yield 0;
            return;
          }
        }
        if (u > 0.9) G.ai.strafe(e, d, 90, 150, 60);
      }
    };
    const vOrbit = function* (e) {
      G.setAnim(e, 2);
      G.castSfx('gear', e.x, e.y);
      e.data.rad = 96 + 8 * e.data.ph;
      yield* during(e, 1, (e, d) => G.ai.strafe(e, d, 70, 120, 40));
      G.setAnim(e, 7);
      e.data.spin = (1.05 + 0.15 * e.data.ph) * (e.data.ph === 2 ? 1.1 : 1);
      yield* during(e, 4.6, (e, d) => {
        if (G.ai.dist(e) > 40) G.ai.chase(e, d, 44);
      });
      G.setAnim(e, 1);
      e.data.rad = 52;
      e.data.spin = 0.55;
      yield 0.7;
    };
    /** she paces out the figure herself: every footfall leaves a star, then the threads snap taut */
    const vDraw = function* (e) {
      const D = e.data;
      const A = area(e);
      const t = someone(e);
      const n = 5 + D.ph;
      const closed = D.ph > 0;
      const r = 88 + 8 * D.ph;
      const a0 = G.ang(t.x, t.y, e.x, e.y);
      const w = G.R.chance(0.5) ? 1 : -1;
      const pts = [];
      const ids = [];
      G.setAnim(e, 2);
      for (let i = 0; i < n; i++) {
        const k = closed ? i : (i * 2) % n;
        const a = a0 + ((w * k) / n) * TAU;
        const [x, y] = inA(A, t.x + cos(a) * r * 1.25, t.y + sin(a) * r * 0.85, 18).map(round);
        yield* glide(e, x, y - 12, 0.26);
        G.castSfx('note' + (1 + i), x, y);
        const p = pts[pts.length - 1];
        ids.push(put('star', { x, y, px: p && p[0], py: p && p[1], life: 5 }));
        pts.push([x, y]);
        yield 0.06;
      }
      pts.push(pts[0]);
      G.castSfx('laserCharge', e.x, e.y);
      pat('path', {
        pts,
        w: 10,
        delay: 0.75,
        dt: 0.1,
        active: 0.28,
        cols: ['#ffe09a', '#8fe6ff'],
        src: 'a new constellation',
      });
      if (closed) {
        put('figure', {
          pts: pts.slice(0, n),
          wait: 0.75 + n * 0.1 + 0.5,
          life: 2.6 + n * 0.1,
          src: 'the inside of a constellation',
        });
      }
      yield* glide(e, ...inA(A, e.x + (e.x - t.x) * 0.4, e.y + (e.y - t.y) * 0.4, 40), 0.7);
      G.castSfx('laser', e.x, e.y);
      yield* stroll(e, 0.6 + n * 0.1 + (closed ? 0.7 : 0));
      ids.forEach(unput);
      G.setAnim(e, 0);
    };
    const vDoors = function* (e) {
      const D = e.data;
      const A = area(e);
      const hops = 2 + D.ph;
      G.setAnim(e, 1);
      put('door', { x: e.x, y: e.y, life: 0.9, lit: 0 });
      G.castSfx('portal', e.x, e.y);
      yield 0.55;
      for (let h = 0; h < hops; h++) {
        e.flags |= HID;
        G.castSfx('teleport', e.x, e.y);
        const t = someone(e);
        const n = 3 + (D.ph > 0);
        const a0 = G.R.range(0, TAU);
        const pick = G.R.i(0, n - 1);
        const lit = h ? 0.45 : 0.6;
        let at = null;
        for (let i = 0; i < n; i++) {
          const a = a0 + (i / n) * TAU;
          const [x, y] = inA(A, t.x + cos(a) * 84, t.y + sin(a) * 66, 26).map(round);
          if (i === pick) at = [x, y];
          put('door', i === pick ? { x, y, life: lit + 1.05, lit } : { x, y, life: lit + 0.5 });
        }
        yield lit;
        [e.x, e.y] = at;
        const q = nearest(e);
        const a = G.ang(at[0], at[1], q.x, q.y);
        G.strike({
          team: 'e',
          shape: 'cone',
          x: at[0],
          y: at[1],
          ang: a,
          len: 88,
          arc: 1.7,
          delay: 0.5,
          active: 0.14,
          style: 'slash',
          src: 'a colossal stride',
          sfx: 'heavySlash',
        });
        yield 0.36;
        e.flags &= ~HID;
        G.setAnim(e, 1);
        yield* rush(e, a, 52, 260);
        yield 0.25;
      }
      G.setAnim(e, 0);
      yield 0.9;
    };
    const vHole = function* (e) {
      const D = e.data;
      const A = area(e);
      const t = someone(e);
      G.setAnim(e, 5);
      yield* stroll(e, 0.7, 50);
      const [x, y] = inA(A, (e.x + t.x) / 2, (e.y + t.y) / 2, 60);
      G.castSfx('laserCharge', x, y);
      put('hole', { x, y, wait: 0.8, life: 4.2, src: 'a black hole' });
      yield* during(e, 4.1, (e, d) => {
        G.ai.strafe(e, d, 110, 170, 60);
      });
      const g = G.ang(x, y, nearest({ x, y }).x, nearest({ x, y }).y) + G.R.pick([-0.7, 0.7]);
      G.castSfx('explode', x, y);
      G.castFx('f4_shake', x, y, { n: 9 });
      G.castFx('f4_ring', x, y, { b: 130, col: '#d8b8ff', size: 4 });
      for (let i = 0; i < 2 + (D.ph > 1); i++) {
        G.pat('ring', {
          n: 20,
          k: ['void_star', 'void_moon', 'void_comet'][i],
          x,
          y,
          a: g + PI / 20,
          s: 74 + i * 30,
          gap: [G.r2(g), 0.42],
          src: 'a collapsing star',
        });
      }
      G.setAnim(e, 0);
      yield* stroll(e, 1);
    };
    const vEclipse = function* (e) {
      const D = e.data;
      const A = area(e);
      const L = live();
      const hp0 = partyHp();
      G.setAnim(e, 3);
      say(e, 'Stand in the shadow.', 1.8);
      let x = L.reduce((s, p) => s + p.x, 0) / (L.length || 1) || A.cx;
      let y = L.reduce((s, p) => s + p.y, 0) / (L.length || 1) || A.cy;
      let a = G.R.range(0, TAU);
      const m = 62;
      const pts = [];
      const r = 40 - D.ph * 2 + L.length * 3;
      const s = 54 + D.ph * 7;
      [x, y] = inA(A, x + cos(a) * 40, y + sin(a) * 40, m);
      pts.push([round(x), round(y)]);
      for (let i = 0; i < 5; i++) {
        let q;
        for (let k = 0; k < 14; k++) {
          a += G.R.range(0.7, 1.9) * G.R.pick([1, -1]);
          q = inA(A, x + cos(a) * 92, y + sin(a) * 92, m);
          if (hypot(q[0] - x, q[1] - y) > 66) break;
        }
        [x, y] = q;
        pts.push([round(x), round(y)]);
      }
      const wait = 2;
      const life = wait + 6 + 0.3;
      put('eclipse', { pts, r, s, wait, life, src: 'the corona' });
      yield* glide(e, A.cx, A.y0 + 40, 0.9);
      yield* during(e, life - 0.9, (e, d, u) => {
        e.x = A.cx + sin(u * 0.7) * A.w * 0.28;
      });
      if (L.length && partyHp() >= hp0 - 0.01) {
        stagger.void_astronomer(e, 3);
        yield 0;
      }
      G.setAnim(e, 0);
    };
    boss('void_astronomer', {
      name: 'Vesperine',
      title: 'The Starless King',
      hp: 1180,
      speed: 40,
      r: 17,
      color: '#8fe6ff',
      sh: 19,
      sayY: 44,
      start(e) {
        e.aux2 = 0;
      },
      tick(e, dt) {
        const D = e.data;
        D.spin = D.spin == null ? 0.55 : D.spin;
        e.aux = e.aux + D.spin * dt;
        D.rad = D.rad == null ? 0 : D.rad;
        e.aux2 += (D.rad - e.aux2) * min(1, dt * 1.6);
      },
      reset(e) {
        e.data.rad = 52;
        e.data.spin = 0.55;
      },
      *prowl(e, t) {
        yield* stroll(e, t, 76);
      },
      draw(c, e, o) {
        const n = 2 + phase(e);
        const y = round(e.y + sin(e.t * 1.8) * 3);
        const ph = phase(e);
        const cast = e.anim;
        const R = e.aux2;
        if (R > 4) {
          for (let i = 0; i <= min(3, n); i++) {
            const [, r] = ORB[i];
            const m = round(R * r * 0.9);
            c.fillStyle = N.B1;
            c.globalAlpha = 0.6;
            for (let k = 0; k < m; k++) {
              const a = (k / m) * TAU;
              c.fillRect(round(e.x + cos(a) * R * r), round(e.y + sin(a) * R * r * 0.72), 1, 1);
            }
            c.globalAlpha = 1;
          }
        }
        const pl = [];
        if (R > 4) {
          for (let i = 0; i <= min(3, n); i++) pl.push([planet(e, i), i]);
        }
        const hot = cast === 7;
        const out = i => sets.some(q => q.k === 'bowl' && q.i === i);
        const PL = (i, p) => {
          if (out(i) || (cast === 8 && i === 0)) return;
          if (hot) {
            G.glow(c, p.x, p.y, 24, '#ff4a3a', 0.5);
            ringLine(c, p.x, p.y, 15 + sin(e.t * 12) * 1.5, '#ff7a5a', 0.9, 2);
          }
          G.draw(c, 'void_planet', i, p.x, p.y, hot ? { sx: 1.35 } : null);
        };
        for (const [p, i] of pl) {
          if (p.y < e.y) PL(i, p);
        }
        G.glow(c, e.x, y - 12, 58, ph === 2 ? '#ff9a3a' : '#5a6aff', 0.3);
        G.draw(
          c,
          'void_vesper',
          ph * 4 + (floor(e.t * 5) % 4),
          e.x + (cast === 4 ? sin(e.at * 50) : cast === 8 ? -e.face * min(6, e.at * 12) : 0),
          y,
          {
            ...o,
            alpha: cast === 6 ? 0.55 : null,
            rot: cast === 8 ? -e.face * 0.14 : cast === 9 ? 0.16 + sin(e.at * 2) * 0.04 : 0,
          },
        );
        dizzy(c, e, 56);
        const up = cast && cast < 9 ? 1 : 0;
        const w = sin(e.t * 2.5) * 2;
        const X = up ? 26 : 19;
        const Y = up ? -22 + w : 0 + w;
        G.draw(c, 'void_glove', up, e.x - X, y + Y, { flip: true, flash: o.flash });
        G.draw(c, 'void_glove', up, e.x + X, y + Y - (cast === 2 ? 8 : 0), { flash: o.flash });
        if (up && G.frame % 3 === 0) {
          for (const s of [-1, 1]) {
            G.part({
              x: e.x + s * X,
              y: y + Y - 4,
              vx: rf(-12, 12),
              vy: -20,
              life: 0.5,
              col: ph === 2 ? '#ffcf6a' : '#8fe6ff',
            });
          }
        }
        for (const [p, i] of pl) {
          if (p.y >= e.y) PL(i, p);
        }
        if (cast === 8) {
          const k = min(1, e.at * 2);
          G.draw(c, 'void_planet', 0, e.x - e.face * (18 + k * 16), y - 14 - k * 12, { sx: 1 + k * 0.45, rot: -k * 3 });
        }
        if (cast === 5 && G.frame % 2) {
          G.fx('f4_in', e.x, y, { n: 2, r: 120, cols: ['#b088ff', '#8fe6ff'] });
        }
      },
      *intro(e) {
        G.castFx('f4_cam', e.x, e.y, { t: 3.4 });
        yield 1.7;
        G.castFx('f4_in', e.x, e.y, { n: 40, r: 110, cols: ['#ffe09a', '#8fe6ff'] });
        G.castSfx('chime', e.x, e.y);
        e.data.rad = 52;
        yield 0.5;
        G.castSfx('bossRoar', e.x, e.y);
        G.castFx('f4_ring', e.x, e.y, { b: 150, col: '#ffe09a', size: 3 });
        G.setAnim(e, 1);
        yield 1.2;
        G.setAnim(e, 0);
      },
      *shift(e, p) {
        G.setAnim(e, 4);
        G.castSfx('bossRoar', e.x, e.y);
        G.castFx('f4_shake', e.x, e.y, { n: 9 });
        0;
        yield 1;
        const A = area(e);
        yield* glide(e, A.cx, A.cy, 0.8);
        G.castFx('f4_ring', e.x, e.y, { b: 220, col: p === 1 ? '#b088ff' : '#ffcf6a', size: 4, life: 0.8 });
        yield 0.4;
        G.setAnim(e, 0);
      },
      phases: [
        [vBowl, vDraw, vOrbit, vDoors],
        [vBowl, vHole, vDraw, vEclipse, vDoors],
        [
          function* (e) {
            yield* vDoors(e);
            yield* vBowl(e);
          },
          vHole,
          function* (e) {
            yield* vDraw(e);
            yield* vOrbit(e);
          },
          vEclipse,
          vDoors,
        ],
      ],
    });
    // ---------- theme
    const hazPhase = (x, y) => (G.time + (x + y) * 0.16) % 3.4; // sweeps diagonally: idle → warm → FLARE
    G.themes.void = {
      id: 'void',
      name: 'Void Observatory',
      subtitle: 'There is nothing under the floor.',
      floor: 4,
      void: '#05040f',
      edge: '#7a5a2c',
      dark: 0.44,
      darkCol: '#05031c',
      sight: 118,
      tiles: {
        floor: 'void_floor',
        wallTop: 'void_top',
        wallFace: 'void_face',
        pit: 'void_pit',
        haz: 'void_haz',
        spec: 'void_spec',
        low: 'void_low',
        crack: 'void_crack',
        door: 'void_door',
      },
      decor: vDecor,
      decorDensity: 9,
      props: [
        { type: 'void_scope', weight: 3 },
        { type: 'void_globe', weight: 3 },
        { type: 'void_lamp', weight: 4 },
      ],
      enemies: ['void_mote', 'void_lens', 'void_toad', 'void_moth', 'void_arm'],
      miniboss: 'void_perihelia',
      boss: 'void_astronomer',
      bosses: ['void_astronomer', 'void_parallax'],
      hazardStyle: { haz: 0.45, spec: 0.7, pit: 1, low: 0.4 },
      music: { root: 50, scale: 'lydian', bpm: 104, mood: 'cosmic' },
      onTile(p, t) {
        const tx = floor(p.x / 16);
        const ty = floor(p.y / 16);
        if (t === T.HAZ) {
          if (hazPhase(tx, ty) > 2.85) G.damagePlayer(p, 1, 'a star-vent');
          return;
        }
        if (!wellOf) findWells();
        const w = wellOf.get(ty * G.floor.w + tx);
        if (!w) return;
        const d = hypot(w.x - p.x, w.y - p.y);
        if (d < 5) return;
        const k = 40 * min(1, d / 14);
        return { x: ((w.x - p.x) / d) * k, y: ((w.y - p.y) / d) * k };
      },
      drawTile(c, x, y, t) {
        if (t !== T.HAZ) return false;
        const h = hazPhase(x, y);
        c.drawImage(G.sprites.void_haz.frames[h > 2.85 ? 2 : h > 2.1 ? ((h * 10) % 2 < 1 ? 1 : 0) : 0], x * 16, y * 16);
        return true;
      },
      drawUnder(c) {
        emblem(c, 'void_emblem', 0.8);
        blitPit(
          c,
          [
            [sky, 0.75, 1.5, 0],
            [stars, 0.5, 3, 1],
          ],
          vLip,
        );
        if (!wellOf) findWells();
        for (const w of wells) {
          if (abs(w.x - G.cam.x) < 300 && abs(w.y - G.cam.y) < 200) {
            const s = w.r / 30;
            G.draw(c, 'void_swirl', 0, w.x, w.y, { rot: -G.time * 1.3, sx: s, sy: s });
          }
        }
      },
      update(dt) {
        camStep(dt);
        ambient(9, dt, (x, y) =>
          G.part({
            x,
            y,
            vx: rf(-3, 3),
            vy: rf(-9, -3),
            life: rf(1.5, 3),
            col: G.R.pick(['#8fe6ff', '#ffe09a', '#8a7ae8', '#fff']),
          }),
        );
        for (const w of wells) {
          if (Math.random() < 5 * dt) {
            G.fx('f4_in', w.x, w.y, { n: 1, r: w.r + 8, cols: ['#b088ff', '#6a48d0'] });
          }
        }
        if (Math.random() < 0.25 * dt) {
          const V = G.view;
          const x = G.cam.x + rf(-0.5, 0.3) * V.w;
          const y = G.cam.y + rf(-0.5, 0.1) * V.h;
          G.part({
            x,
            y,
            vx: 230,
            vy: 120,
            life: 0.6,
            shape: 'fn',
            fn: (q, p) => {
              q.globalAlpha = 0.7 * (1 - p.t / p.life);
              q.fillStyle = '#dff6ff';
              for (let i = 0; i < 12; i++) {
                if (G.tileAt(p.x - i * 2, p.y - i) === T.PIT) q.fillRect(round(p.x - i * 2), round(p.y - i), 2, 1);
              }
            },
          });
        }
        const b = find('void_astronomer');
        ecl += ((!b ? 0 : b.anim === 3 ? 1 : b.anim === 5 ? 0.55 : 0) - ecl) * min(1, dt * 2.5);
        this.dark = 0.44 + 0.3 * ecl;
        if (b && b.aux2 > 20 && !(b.flags & (INV | HID))) /* planets bump you off course, harmlessly */ {
          for (const p of G.locals()) {
            if (!p.downed && !(p.dashT > 0)) {
              for (let i = 0; i <= 2 + min(1, phase(b)); i++) {
                const q = planet(b, i);
                if (sets.some(z => z.k === 'bowl' && z.i === i)) continue;
                const D0 = hypot(q.x - p.x, q.y - p.y + 3);
                if (b.anim === 7) {
                  if (D0 < 14 && p.iframes <= 0) {
                    G.damagePlayer(p, G.dmgOf(1), 'a passing planet', G.ang(q.x, q.y, p.x, p.y));
                  }
                } else if (D0 < 9) {
                  const a = G.ang(q.x, q.y + 3, p.x, p.y);
                  p.kbx = cos(a) * 150;
                  p.kby = sin(a) * 150;
                  if (!(p._bump > G.time)) {
                    p._bump = G.time + 0.3;
                    G.sfx('clink', p.x, p.y);
                    G.fx('spark', p.x, p.y, { color: '#ffe09a' });
                  }
                }
              }
            }
          }
        }
      },
      drawOver(c, ox, oy) {
        if (ecl > 0.02) {
          const b = find('void_astronomer');
          if (b) {
            G.glow(c, b.x, b.y - 26, 70, '#ff9a3a', 0.5 * ecl);
            G.pen(c).disc(b.x, b.y - 26, round(17 * ecl), '#ffe9a0');
            G.pen(c).disc(b.x, b.y - 26, round(15 * ecl), '#050210');
          }
        }
        drawTalk(c);
      },
      lights: () => wells.map(w => ({ x: w.x, y: w.y, r: w.r + 10 })),
    };
    paint(
      'void_emblem',
      200,
      200,
      1,
      px => {
        const O = 100;
        px.disc(O, O, 99, '#161a40');
        for (const [r, t, col] of [
          [98, 2, N.B0],
          [94, 1, N.B1],
          [72, 1, N.B0],
          [70, 1, N.B1],
          [44, 2, N.B0],
          [20, 1, N.B1],
        ]) {
          oval(px, O, O, r, r, col, 0, t);
        }
        for (let i = 0; i < 72; i++) {
          const a = (i / 72) * TAU;
          const l = i % 6 ? 3 : 9;
          px.line(O + cos(a) * 93, O + sin(a) * 93, O + cos(a) * (93 - l), O + sin(a) * (93 - l), N.B0);
        }
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * TAU;
          const r = i % 2 ? 40 : i % 4 ? 52 : 68;
          const q = (R, t) => [O + cos(a + t) * R, O + sin(a + t) * R];
          poly(px.x, [q(21, -0.16), q(r, 0), q(21, 0)], i % 2 ? '#2b3266' : N.B1);
          poly(px.x, [q(21, 0), q(r, 0), q(21, 0.16)], i % 2 ? '#1c2150' : N.B0);
        }
        const R = G.rng('zod');
        for (let i = 0; i < 12; i++) {
          let a = (i / 12) * TAU + 0.1;
          let x = O + cos(a) * 82;
          let y = O + sin(a) * 82;
          for (let k = 0; k < 4; k++) {
            const t = a + k * 0.1;
            const r = 82 + R.range(-6, 6);
            const X = O + cos(t) * r;
            const Y = O + sin(t) * r;
            if (k) px.line(x, y, X, Y, '#3a4688');
            px(X, Y, 1, 1, '#bfe8ff');
            x = X;
            y = Y;
          }
        }
        px.disc(O, O, 12, '#0b0c26');
        px.disc(O, O, 5, N.B2);
        px.disc(O - 1, O - 1, 3, N.B3);
      },
      { outline: false },
    );
    paint(
      'void_pit',
      16,
      16,
      1,
      px => {
        px(0, 0, 16, 16, '#080720');
      },
      TILE,
    );
    // ---------- SECOND BOSS: Parallax, Two Halves of a Distance
    // The boss entity is the red (near) half; `void_parallax_b` is the blue (far) half and forwards every hit. Host keeps centre/angle/spread in e.data.
    // COUNTER: stand where the two halves line up from your eyes → they become one white figure, staggered.
    [
      ['void_red', '#ff2a3a', '#ffb0a0'],
      ['void_blu', '#2a7aff', '#b0f0ff'],
    ].forEach(([n, a, b]) =>
      kind(
        n,
        9,
        9,
        2,
        (px, f) => {
          px.disc(4.5, 4.5, 4, a);
          px.disc(4.3, 4.3, 3, b);
          px(3, 3, 3, 3, '#fff');
          if (f) px(5, 6, 2, 1, a);
        },
        { r: 3 },
      ),
    );

    const blue = () => find('void_parallax_b');
    const pSrc = 'the distance';
    /** how well a viewer sees R and B as one: 1 = perfectly aligned, one behind the other */
    const lined = (p, R, B) => 1 - min(1, abs(G.angDiff(G.ang(p.x, p.y, R.x, R.y), G.ang(p.x, p.y, B.x, B.y))) / 0.55);
    const reach = e => max(0, sin(e.t * 1.1)); // the gesture: reach, almost arrive, forget
    const drawHalf = (c, e, other, spr, near, o) => {
      if (other && G.dist(e.x, e.y, other.x, other.y) < 3) return;
      const up = e.anim === 4 ? sin(min(1, e.at / 1.06) * PI) : 0;
      if (up) G.pen(c).ell(e.x, e.y + 32, 12 + up * 18, 5 + up * 7, 'rgba(0,0,0,.4)');
      const y = e.y + sin(e.t * 1.3 + (near ? 0 : 2)) * (near ? 5 : 3) - up * 66;
      const side = near ? 1 : -1;
      const want = other ? Math.sign(other.x - e.x) || side : side;
      const k = (near ? 1.08 : 0.9) * (1 + up * 0.8);
      const r = e.anim === 5 ? 1 : e.anim === 3 || up ? 0 : reach(e);
      if (e.anim === 3) {
        for (let i = 1; i < 4; i++) {
          G.draw(c, spr, 0, e.x - want * 5 * k + (other ? Math.sign(e.x - other.x) * i * 7 : 0), y, {
            alpha: 0.28 - i * 0.06,
            flip: want !== side,
            sx: k,
          });
        }
      }
      G.glow(c, e.x, y - 8, 46, near ? '#ff3a4a' : '#3a8aff', 0.28);
      G.draw(c, spr, 0, e.x - want * 5 * k, y, {
        flash: o.flash,
        flip: want !== side,
        sx: k * (e.anim === 3 ? 0.82 : 1),
        sy: k * (e.anim === 3 ? 1.12 : 1),
        rot: want * 0.05 * (1 + r),
      });
      if (other) {
        const a = G.ang(e.x, y, other.x, other.y);
        const L = 12 + r * 19;
        c.fillStyle = near ? '#8a1630' : '#1a3a9a';
        for (let i = 0; i < 7; i++) {
          const q = i / 6;
          G.dot(c, round(e.x + cos(a) * L * q) - 2, round(y - 6 + sin(a) * L * q + sin(q * PI) * 5 * (1 - r)) - 2, 4);
        }
        G.draw(c, 'void_glove', r > 0.3 ? 1 : 0, e.x + cos(a) * L, y - 7 + sin(a) * L, {
          rot: r > 0.3 ? a + PI / 2 : PI,
        });
      }
      const m = '1011101110111000'[floor(e.t * 4 + (near ? 0 : 8)) % 16] === '1';
      if (m) G.glow(c, e.x - want * 2, y + 1, 18, near ? '#ffd8c0' : '#d8f8ff', 0.7); // the lamps still signal to each other
      if (G.frame % 5 === 0) {
        G.part({
          x: e.x + want * 3,
          y: y + rf(-36, 30),
          vx: want * 22,
          life: 0.6,
          col: near ? '#ff8a7a' : '#8ad0ff',
          size: 2,
        });
      }
    };
    enemy('void_parallax_b', {
      drawHidden: true,
      touch: e => (e.anim === 3 ? 1 : 0),
      /* only the marked scissor charge hurts, not brushing past */ name: 'Parallax',
      hp: 9999,
      speed: 0,
      r: 14,
      cost: 9,
      fly: true,
      heavy: true,
      anchored: true,
      light: 80,
      color: '#3a8aff',
      sh: 34,
      barY: 9000,
      immune: ['burn', 'poison', 'stun', 'slow'],
      draw(c, e, o) {
        drawHalf(c, e, find('void_parallax'), 'void_parB', false, o);
      },
      onHurt(e, dmg, pid, ang) {
        const b = find('void_parallax');
        if (b) G.rpc.dmg(b.id, dmg, 0, ang, 0, pid);
        return 0;
      },
    });
    const parGo = function* (e, x, y, sep, w, t) {
      const D = e.data;
      const x0 = D.cx;
      const y0 = D.cy;
      const s0 = D.sep;
      D.w = w;
      yield* during(e, t, (e, d, u) => {
        const k = min(1, u / t);
        const q = k * k * (3 - 2 * k);
        D.cx = x0 + (x - x0) * q;
        D.cy = y0 + (y - y0) * q;
        D.sep = s0 + (sep - s0) * q;
      });
    };
    /** paired rings, each with a doorway pointing at the same spot */
    const pair = (e, B, sx, sy, n, s, gw) => {
      for (const [k, q] of [
        ['void_red', e],
        ['void_blu', B],
      ]) {
        if (q) {
          const a = G.ang(q.x, q.y, sx, sy);
          G.pat('ring', {
            n,
            k,
            x: q.x,
            y: q.y,
            a: a + PI / n,
            s,
            gap: [G.r2(a), gw],
            src: pSrc,
            sfx: q === e ? 'eshoot2' : '',
          });
        }
      }
    };
    // moves: scissors through you, clothesline a blinking signal beam, play catch with a growing light, stomp from the near side of the picture, clap.
    /** free mode: the host places both halves directly; tie() hands them back to the slow orbit */
    const loose = e => {
      const D = e.data;
      const B = blue();
      D.free = [e.x, e.y, B ? B.x : e.x, B ? B.y : e.y];
    };
    const tie = e => {
      const D = e.data;
      const F = D.free;
      if (!F) return;
      D.cx = (F[0] + F[2]) / 2;
      D.cy = (F[1] + F[3]) / 2;
      const dx = F[2] - F[0];
      const dy = (F[3] - F[1]) / 0.62;
      D.a = Math.atan2(dy, dx);
      D.sep = hypot(dx, dy) / 2;
      D.free = null;
    };
    const both = function* (e, T, t, sharp) {
      const D = e.data;
      const S = D.free.slice();
      yield* during(e, t, (e, d, u) => {
        const k = min(1, u / t);
        const q = sharp ? k : k * k * (3 - 2 * k);
        for (let i = 0; i < 4; i++) D.free[i] = S[i] + (T[i] - S[i]) * q;
      });
      for (let i = 0; i < 4; i++) D.free[i] = T[i];
    };
    const poseB = (e, a) => {
      G.setAnim(e, a);
      const B = blue();
      if (B) G.setAnim(B, a);
    };
    SET.tether = {
      on: q => q.t > q.wait && (q.t - q.wait) % (q.lit + q.dark) < q.lit,
      ends(q) {
        const a = G.enemy(q.a);
        const b = G.enemy(q.b);
        return a && b ? [a.x, a.y, b.x, b.y] : null;
      },
      hit(q, p) {
        const s = SET.tether.ends(q);
        return s && SET.tether.on(q) && segD(p.x, p.y - 3, ...s) < 6 ? 1 : 0;
      },
      over(c, q) {
        const s = SET.tether.ends(q);
        if (!s) return;
        const u = q.t - q.wait;
        const ph = u < 0 ? 1 : ((u % (q.lit + q.dark)) - q.lit) / q.dark;
        if (SET.tether.on(q)) {
          beamLine(c, ...s, 6 + sin(q.t * 50), '#d8c0ff');
        } else {
          c.fillStyle = ph > 0.55 || u < 0 ? '#ff7a9a' : '#a8a0e0';
          c.globalAlpha = 0.35 + 0.6 * max(0, ph);
          dots(c, ...s, 8, 2, q.t * 40);
        }
      },
    };
    SET.ball = {
      at(q) {
        const k = G.clamp((q.t - q.wait) / q.dur, 0, 1);
        return [G.lerp(q.x0, q.x1, k), G.lerp(q.y0, q.y1, k), k];
      },
      hit(q, p) {
        const [x, y, k] = SET.ball.at(q);
        return q.t > q.wait && k < 1 && hypot(p.x - x, p.y - 3 - y) < q.r + 1 ? 1 : 0;
      },
      light: q => {
        const [x, y] = SET.ball.at(q);
        return [x, y, 40 + q.r];
      },
      over(c, q) {
        const [x, y] = SET.ball.at(q);
        if (q.t < q.wait) {
          c.fillStyle = '#ff7a9a';
          c.globalAlpha = 0.8;
          dots(c, q.x0, q.y0, q.x1, q.y1, 8, 2, q.t * 50);
          c.globalAlpha = 0.22;
          c.strokeStyle = '#ff5a7a';
          c.lineWidth = q.r * 2;
          c.beginPath();
          c.moveTo(q.x0, q.y0);
          c.lineTo(q.x1, q.y1);
          c.stroke();
          c.lineWidth = 1;
          c.globalAlpha = 1;
        }
        G.glow(c, x, y, q.r * 2.6, '#ffffff', 0.5);
        G.pen(c).disc(x, y, q.r + 1, '#1a0a2e');
        G.pen(c).disc(x, y, q.r, '#c8a8ff');
        G.pen(c).disc(x, y, q.r * 0.7, '#fff');
        if (G.frame % 2) {
          G.part({
            x: x + rf(-q.r, q.r),
            y: y + rf(-q.r, q.r),
            life: 0.35,
            col: G.R.pick(['#ff8a7a', '#8ad0ff', '#fff']),
            size: 2,
          });
        }
      },
    };
    const pScissor = function* (e, n) {
      const A = area(e);
      n = n || 2 + e.data.ph;
      loose(e);
      for (let i = 0; i < n; i++) {
        const t = someone(e);
        const a = G.R.range(0, PI);
        const b = a + G.R.pick([1, -1]) * G.R.range(1, 1.5);
        const R = 118;
        const P = (g, s) => inA(A, t.x + cos(g) * R * s, t.y + sin(g) * R * s * 0.8, 26);
        const p0 = P(a, 1);
        const p1 = P(a, -1);
        const b0 = P(b, 1);
        const b1 = P(b, -1);
        poseB(e, 0);
        yield* both(e, [...p0, ...b0], i ? 0.34 : 0.5);
        poseB(e, 3);
        const B = blue();
        if (!B) return;
        for (const [f, g] of [
          [p0, p1],
          [b0, b1],
        ]) {
          G.strike({
            team: 'e',
            shape: 'line',
            x: f[0],
            y: f[1],
            ang: G.ang(...f, ...g),
            len: hypot(g[0] - f[0], g[1] - f[1]),
            w: 24,
            delay: 0.55,
            active: 0.02,
            dmg: 0,
            style: 'slash',
          });
        }
        G.castSfx('laserCharge', e.x, e.y);
        yield 0.55;
        G.castSfx('heavySlash', t.x, t.y);
        G.castFx('f4_shake', t.x, t.y, { n: 5 });
        yield* both(e, [...p1, ...b1], 0.24, true);
        if (e.data.ph === 2) pair(e, blue(), t.x, t.y, 14, 66, 0.5);
        yield 0.18;
      }
      poseB(e, 0);
      tie(e);
      e.data.w = 0.3;
      yield 0.7;
    };
    const pCloth = function* (e) {
      const A = area(e);
      const D = e.data;
      const B = blue();
      if (!B) return;
      loose(e);
      const up = nearest(e).y > A.cy;
      const y0 = up ? A.y0 + 36 : A.y1 - 36;
      const y1 = up ? A.y1 - 36 : A.y0 + 36;
      const x0 = A.x0 + 26;
      const x1 = A.x1 - 26;
      yield* both(e, [x0, y0, x1, y0], 0.8);
      const T2 = [2.9, 2.5, 2.3][D.ph];
      const tw = D.ph > 0;
      const id = put('tether', {
        a: e.id,
        b: B.id,
        wait: 0.7,
        lit: 0.95,
        dark: 0.5,
        life: 0.7 + T2 * (tw ? 2.1 : 1) + 0.1,
        src: 'a signal beam',
      });
      G.castSfx('laserCharge', e.x, e.y);
      yield 0.7;
      G.castSfx('laser', e.x, e.y);
      const off = D.ph === 2 ? 60 : 0;
      yield* both(e, [x0, y1 - (up ? off : -off), x1, y1], T2);
      if (tw) {
        const S = D.free.slice();
        const R = min(A.w * 0.36, 170);
        const w = G.R.chance(0.5) ? 1 : -1;
        yield* during(e, T2 * 1.05, (e, d, u) => {
          const k = min(1, u / 0.5);
          const a = w * u * 0.95 + PI;
          const q = [A.cx + cos(a) * R, A.cy + sin(a) * R * 0.6, A.cx - cos(a) * R, A.cy - sin(a) * R * 0.6];
          for (let i = 0; i < 4; i++) D.free[i] = S[i] + (q[i] - S[i]) * k;
        });
      }
      unput(id);
      tie(e);
      D.w = 0.4;
      yield 0.6;
    };
    const pCatch = function* (e) {
      const A = area(e);
      const D = e.data;
      const n = 4 + D.ph;
      loose(e);
      let red = true;
      for (let i = 0; i < n; i++) {
        const B = blue();
        if (!B) return;
        const t = someone(e);
        const F = D.free;
        const h = red ? [F[0], F[1]] : [F[2], F[3]];
        const a = G.ang(h[0], h[1], t.x, t.y);
        const to = inA(A, t.x + cos(a) * 92, t.y + sin(a) * 74, 26);
        const T3 = red ? [...h, ...to] : [...to, ...h];
        yield* both(e, T3, 0.32 - i * 0.02);
        const r = 6 + i * 2.6;
        const w = 0.42 - 0.03 * D.ph;
        G.setAnim(red ? e : B, 5);
        put('ball', {
          x0: h[0],
          y0: h[1] - 4,
          x1: to[0],
          y1: to[1] - 4,
          wait: w,
          dur: 0.42,
          life: w + 0.47,
          r,
          src: 'a thrown light',
        });
        yield w;
        G.castSfx('shoot', h[0], h[1]);
        yield 0.42;
        G.setAnim(red ? e : B, 0);
        G.castSfx('note' + (1 + i), to[0], to[1]);
        G.castFx('f4_ring', to[0], to[1], { b: 20 + r, col: '#fff', life: 0.25 });
        red = !red;
      }
      const F = D.free;
      const h = red ? [F[0], F[1]] : [F[2], F[3]];
      G.strike({
        team: 'e',
        shape: 'circle',
        x: h[0],
        y: h[1],
        r: 46,
        delay: 0.7,
        style: 'blast',
        color: '#d8c0ff',
        src: 'a dropped light',
        sfx: 'explode',
      });
      yield 0.7;
      const g = G.ang(h[0], h[1], nearest(e).x, nearest(e).y);
      G.pat('ring', { n: 20, k: 'void_red', x: h[0], y: h[1], a: g + 0.1, s: 84, src: 'a dropped light' });
      G.pat('ring', { n: 20, k: 'void_blu', x: h[0], y: h[1], a: g + 0.1 + PI / 20, s: 62, src: 'a dropped light' });
      tie(e);
      yield 1;
    };
    /** the near half leans out of the picture, huge, and comes down on someone; then the far one */
    const pStomp = function* (e) {
      const A = area(e);
      const D = e.data;
      const n = 3 + D.ph;
      loose(e);
      for (let i = 0; i < n; i++) {
        const B = blue();
        if (!B) return;
        const h = i % 2 ? B : e;
        const o = i % 2 ? 2 : 0;
        const t = someone(e);
        G.setAnim(h, 4);
        h.flags |= HID;
        D.up = h.id;
        G.castSfx('dash', h.x, h.y);
        yield* during(e, 0.55, (e, d) => {
          const k = min(1, d * 7);
          const [x, y] = inA(A, t.x, t.y, 24);
          D.free[o] += (x - D.free[o]) * k;
          D.free[o + 1] += (y - D.free[o + 1]) * k;
        });
        const x = D.free[o];
        const y = D.free[o + 1];
        G.strike({
          team: 'e',
          shape: 'circle',
          x,
          y: y + 12,
          r: 40,
          delay: 0.5,
          style: 'blast',
          color: i % 2 ? '#6ab0ff' : '#ff7a6a',
          src: 'Parallax',
          sfx: 'stomp',
        });
        yield 0.5;
        h.flags &= ~HID;
        D.up = 0;
        G.setAnim(h, 0);
        stomp({ x, y }, 8);
        G.pat('ring', {
          n: 10 + D.ph * 2,
          k: i % 2 ? 'void_blu' : 'void_red',
          x,
          y: y + 6,
          a: G.ai.aim(e) + PI / 10,
          s: 78,
          src: pSrc,
        });
        yield 0.28;
      }
      tie(e);
      yield 0.8;
    };
    const pClap = function* (e) {
      const D = e.data;
      const A = area(e);
      for (let i = 0; i < 3 + D.ph; i++) {
        const t = someone(e);
        yield* parGo(e, ...inA(A, (t.x + D.cx) / 2, (t.y + D.cy) / 2, 60), 105, 0.6, 0.42);
        yield* parGo(e, D.cx, D.cy, 13, 0.6, 0.2);
        G.castSfx('clink', e.x, e.y);
        G.castFx('f4_ring', D.cx, D.cy, { b: 44, col: '#fff', size: 3, life: 0.3 });
        G.castFx('f4_shake', e.x, e.y, { n: 4 });
        pair(e, blue(), t.x + G.R.range(-24, 24), t.y + G.R.range(-24, 24), 20, 80, 0.42);
        yield 0.12;
      }
      yield* parGo(e, D.cx, D.cy, 95, 0.35, 0.5);
      yield 0.5;
    };
    boss('void_parallax', {
      name: 'Parallax',
      title: 'The Severed Watcher',
      hp: 690,
      speed: 40,
      touch: e => (e.anim === 3 ? 1 : 0),
      r: 15,
      color: '#ff5a6a',
      sh: 36,
      sayY: 58,
      kids: ['void_parallax_b'],
      immune: ['burn', 'poison'],
      start(e) {
        Object.assign(e.data, { cx: e.x, cy: e.y, sep: 0, a: 0, w: 0.25, cool: 5, see: 0, back: 0 });
      },
      hurt: (e, d) => (e.data.stag ? d : d * 0.5),
      tick(e, dt) {
        const D = e.data;
        let B = blue();
        if (!B && !e.dead) {
          B = G.spawnEnemy('void_parallax_b', e.x, e.y, { room: e.room, owner: e.id });
          if (B) B.spawnT = 0;
        }
        if (!B) return;
        const pull = min(1, dt * 14);
        if (D.stag) {
          e.x += (D.cx - e.x) * pull;
          e.y += (D.cy - e.y) * pull;
          B.x = e.x;
          B.y = e.y;
          B.flags |= HID;
          return;
        }
        if (D.sep > 0) {
          B.flags &= ~HID;
        } else {
          B.flags |= HID;
        }
        if (D.free) {
          [e.x, e.y, B.x, B.y] = D.free;
          if (D.up) (D.up === e.id ? e : B).flags |= HID;
        }
        D.a += D.w * dt;
        if (D.back > 0) D.back = max(0, D.back - dt);
        const A = area(e);
        const s = D.sep * (1 - D.back);
        const cx = x => G.clamp(x, A.x0 + 18, A.x1 - 18);
        const cy = y => G.clamp(y, A.y0 + 30, A.y1 - 30);
        if (!D.free) {
          e.x = cx(D.cx - cos(D.a) * s);
          e.y = cy(D.cy - sin(D.a) * s * 0.62);
          B.x = cx(D.cx + cos(D.a) * s);
          B.y = cy(D.cy + sin(D.a) * s * 0.62);
        }
        D.cool -= dt;
        const ok = D.on === 2 && D.cool <= 0 && G.dist(e.x, e.y, B.x, B.y) > 60 && !((e.flags | B.flags) & (INV | HID));
        const seen = ok && live().some(p => lined(p, e, B) > 0.86);
        e.aux = ok ? 1 : 0;
        D.see = seen ? D.see + dt : max(0, D.see - dt * 2);
        e.aux2 = G.r2(min(1, D.see / 0.45));
        if (D.see > 0.45) {
          tie(e);
          D.cx = (e.x + B.x) / 2;
          D.cy = (e.y + B.y) / 2;
          G.castSfx('solve', e.x, e.y);
          stagger.void_parallax(e, 3.2);
        }
      },
      drawHidden: true,
      reset(e) {
        const D = e.data;
        const B = blue();
        tie(e);
        D.up = 0;
        e.aux = e.aux2 = 0;
        D.see = 0;
        if (B) {
          B.flags &= ~HID;
          G.setAnim(B, 0);
        }
      },
      *prowl(e, t) {
        const D = e.data;
        const A = area(e);
        const q = nearest(e);
        yield* parGo(e, ...inA(A, (D.cx + q.x) / 2, (D.cy + q.y) / 2, 70), 86, 0.7, t);
      },
      wake(e) {
        e.data.cool = 6;
        e.data.back = 1;
        G.castSfx('shatter', e.x, e.y);
      },
      draw(c, e, o) {
        const B = blue();
        const st = e.anim === 9;
        if (st || !B || G.dist(e.x, e.y, B.x, B.y) < 3) {
          const y = e.y + sin(e.t * 1.3) * 3;
          G.glow(c, e.x, y - 8, 80, '#ffffff', 0.4);
          if (st && e.at < 0.3) {
            const q = (1 - e.at / 0.3) * 30;
            G.draw(c, 'void_parR', 0, e.x - q, y);
            G.draw(c, 'void_parB', 0, e.x + q, y);
          } else {
            G.draw(c, 'void_parW', 0, e.x, y + (st ? 4 : 0), { flash: o.flash, rot: st ? sin(e.at * 2) * 0.06 : 0 });
          }
          if (G.frame % 4 === 0) {
            G.part({
              x: e.x + rf(-20, 20),
              y: y + rf(-30, 20),
              vy: -16,
              life: 0.8,
              col: G.R.pick(['#ff8a7a', '#8ad0ff', '#fff']),
              size: 2,
            });
          }
          dizzy(c, e, 58);
          return;
        }
        drawHalf(c, e, B, 'void_parR', true, o);
      },
      *intro(e) {
        const D = e.data;
        G.castFx('f4_cam', e.x, e.y, { t: 3.2 });
        yield 1.3;
        G.castSfx('shatter', e.x, e.y);
        G.castFx('f4_shake', e.x, e.y, { n: 10 });
        G.castFx('f4_burst', e.x, e.y, { n: 50, cols: ['#ff5a6a', '#5aa8ff', '#fff'], sp: 160, size: 2 });
        yield* parGo(e, D.cx, D.cy, 92, 0.5, 1.3);
        G.castSfx('bossRoar', e.x, e.y);
        yield 0.5;
      },
      *shift(e, p) {
        const A = area(e);
        e.data.back = 0;
        G.castSfx('bossRoar', e.x, e.y);
        G.castFx('f4_shake', e.x, e.y, { n: 9 });
        yield* parGo(e, A.cx, A.cy, 14, 2.4, 0.9);
        G.castFx('f4_ring', A.cx, A.cy, { b: 200, col: p === 1 ? '#ff5a6a' : '#5aa8ff', size: 4, life: 0.7 });
        yield 0.3;
        yield* parGo(e, A.cx, A.cy, p === 1 ? 105 : 125, 0.4, 0.8);
      },
      phases: [
        [pScissor, pCatch, pStomp, pCloth],
        [pScissor, pCloth, pClap, pCatch, pStomp],
        [
          function* (e) {
            yield* pStomp(e);
            yield* pScissor(e, 2);
          },
          pCloth,
          function* (e) {
            yield* pClap(e);
            yield* pCatch(e);
          },
          pScissor,
        ],
      ],
    });
    /** each viewer sees their own sight-line: dotted when far off, solid and bright when the halves nearly meet */
    const sightLines = c => {
      const R = find('void_parallax');
      const B = R && blue();
      if (!B || R.anim === 9 || !(R.aux > 0.5)) return;
      for (const p of G.locals()) {
        if (p.downed || p.dead) continue;
        const k = lined(p, R, B);
        if (k <= 0.02) continue;
        const y0 = p.y - 4;
        const hot = k > 0.86;
        const sz = hot ? 2 : 1;
        c.fillStyle = hot ? '#fff' : '#e0d0ff';
        for (const q of [R, B]) {
          const a = G.ang(p.x, p.y, q.x, q.y);
          const L = G.dist(p.x, p.y, q.x, q.y);
          c.globalAlpha = 0.16 + 0.8 * k * k;
          for (let d = 14; d < L; d += hot ? 3 : 7) {
            c.fillRect(round(p.x + cos(a) * d), round(y0 + sin(a) * d), sz, sz);
          }
        }
        if (R.aux2 > 0.02) {
          c.beginPath();
          c.strokeStyle = '#fff';
          c.lineWidth = 2;
          c.arc(p.x, y0, 13, -PI / 2, -PI / 2 + TAU * R.aux2);
          c.stroke();
          c.lineWidth = 1;
        }
        c.globalAlpha = 1;
      }
    };
    {
      const old = G.themes.void.drawOver;
      G.themes.void.drawOver = (c, ox, oy) => {
        sightLines(c);
        old(c, ox, oy);
      };
    }
  }
  // ====================================================================== CRIMSON CATHEDRAL
  {
    const C = {
      s0: '#120a12',
      s1: '#1e121c',
      s2: '#2c1a26',
      s3: '#3f2735',
      s4: '#5a3a48',
      r0: '#4a0c1c',
      r1: '#7d1428',
      r2: '#b02438',
      r3: '#e04a52',
      g0: '#6a3f16',
      g1: '#a8702a',
      g2: '#e0ac48',
      g3: '#fff0a8',
      w0: '#94604a',
      w1: '#d0a078',
      w2: '#f2d8a8',
      w3: '#fff6dc',
      amb: '#ffb04a',
    };
    const GL = ['#e0304a', '#ffb52a', '#3ac07a', '#4a8af0', '#b04ae0'];
    const GLh = ['#ff8a90', '#ffe69a', '#9af0b8', '#a8d0ff', '#e8a8ff'];

    // ---------- bullets
    for (let k = 0; k < 4; k++) {
      kind(
        'crimson_p' + k,
        13,
        9,
        1,
        px => {
          const i = [0, 1, 4, 3][k];
          poly(
            px.x,
            [
              [0, 4.5],
              [6, 0],
              [13, 4.5],
              [6, 9],
            ],
            '#fff4dc',
          );
          poly(
            px.x,
            [
              [2, 4.5],
              [6, 1.5],
              [11, 4.5],
              [6, 7.5],
            ],
            ['#ff3a50', '#ffa61e', '#c04af0', '#4a8aff'][k],
          );
          px(5, 3, 3, 1, GLh[i]);
          px(6, 4, 3, 1, '#fff');
        },
        { r: 2.9, orient: true },
      );
    }
    kind(
      'crimson_flame',
      11,
      9,
      2,
      (px, f) => {
        px(0, 4 - f, 3, 1, '#e0502a');
        px(1, 3 + f, 4, 3, '#ff7a2a');
        px(3, 1, 6, 7, '#ff7a2a');
        px(2, 2, 8, 5, '#ff9a3a');
        px(4, 2, 5, 5, '#ffd86a');
        px(6, 3, 3, 3, '#fff8dc');
      },
      { r: 2.8, orient: true },
    );
    kind(
      'crimson_note',
      9,
      10,
      2,
      (px, f) => {
        px(3, 0, 5, 2, '#ff5a8a');
        px(3, 0, 2, 8, '#ff5a8a');
        px(7, 1, 1, 2 + f, '#ff5a8a');
        px.ell(3, 7, 3, 2.4, '#ff8ab0');
        px(1, 6, 2, 1, '#fff');
        px(3, 1, 1, 5, '#ffd0e0');
      },
      { r: 2.9 },
    );
    kind(
      'crimson_wax',
      13,
      13,
      2,
      (px, f) => {
        px.disc(6.5, 6.5, 6, '#e8923a');
        px.disc(6, 6 + f * 0.4, 5, '#ffd88a');
        px.disc(5.5, 5.4, 3, '#fff6dc');
      },
      { r: 4.6 },
    );
    // ---------- tiles
    paint(
      'crimson_floor',
      16,
      16,
      10,
      (px, f) => {
        px(0, 0, 16, 16, C.s2);
        poly(
          px.x,
          [
            [8, 0],
            [16, 8],
            [8, 16],
            [0, 8],
          ],
          '#3a1624',
        );
        for (let i = 0; i < 8; i++) {
          px(8 + i, i, 1, 1, '#4c2030');
          px(7 - i, i, 1, 1, '#4c2030');
          px(i, 8 + i, 1, 1, '#1a0d16');
          px(15 - i, 8 + i, 1, 1, '#1a0d16');
        }
        if (f === 5) {
          px(7, 7, 2, 2, C.g0);
          px(7, 7, 1, 1, C.g1);
        }
        if (f === 6) {
          px(5, 6, 1, 3, '#240e18');
          px(6, 9, 3, 1, '#240e18');
        }
        if (f === 7) {
          px(3, 2, 2, 1, '#38222f');
          px(12, 13, 2, 1, '#38222f');
        }
        if (f === 8) {
          px(6, 7, 4, 1, '#46202e');
        }
        if (f === 9) {
          px(7, 5, 2, 6, '#481c2a');
          px(5, 7, 6, 2, '#481c2a');
        }
      },
      TILE,
    );
    paint(
      'crimson_top',
      16,
      16,
      6,
      (px, f) => {
        px(0, 0, 16, 16, '#140a12');
        px(0, 7, 16, 1, '#1e1019');
        px(f % 2 ? 4 : 11, 0, 1, 7, '#1e1019');
        px(f % 2 ? 11 : 4, 8, 1, 8, '#1e1019');
        if (f === 5) {
          px(7, 3, 2, 2, C.g0);
        }
      },
      TILE,
    );
    const win = (px, i) => {
      px(2, 2, 12, 12, '#0c0610');
      px.ell(8, 6, 6, 5, '#0c0610');
      const P5 = [0, 1, 2, 3].map(k => (i + k) % 5);
      px.ell(8, 6, 5, 4, GL[P5[0]]);
      px(3, 6, 10, 7, GL[P5[1]]);
      px(6, 3, 4, 10, GL[P5[2]]);
      px(6, 7, 4, 3, GLh[P5[3]]);
      px(4, 6, 1, 3, GLh[P5[1]]);
      px(6, 4, 1, 2, GLh[P5[2]]);
      px(5, 3, 1, 10, '#0c0610');
      px(10, 3, 1, 10, '#0c0610');
      px(3, 6, 10, 1, '#0c0610');
      px(3, 10, 10, 1, '#0c0610');
      px(2, 13, 12, 1, C.g1);
    };
    paint(
      'crimson_face',
      16,
      16,
      9,
      (px, f) => {
        px(0, 0, 16, 16, C.s3);
        for (let j = 0; j < 4; j++) {
          px(0, j * 4 + 3, 16, 1, C.s2);
          px((j % 2) * 8 + 3, j * 4, 1, 3, C.s2);
          px((j % 2) * 8 + 4, j * 4, 3, 1, C.s4);
        }
        px(0, 0, 16, 1, C.g1);
        px(0, 1, 16, 1, C.g0);
        px(0, 14, 16, 2, C.s1);
        if (f >= 4 && f <= 6) win(px, f - 4);
        if (f === 7) {
          for (let i = 0; i < 5; i++) {
            const h = [9, 11, 12, 11, 9][i];
            px(1 + i * 3, 14 - h, 2, h, C.g1);
            px(1 + i * 3, 14 - h, 1, h, C.g2);
            px(1 + i * 3, 11, 2, 1, '#2a1408');
          }
          px(0, 13, 16, 2, C.g0);
        }
        if (f === 8) {
          px(3, 0, 10, 13, C.r1);
          px(3, 0, 3, 13, C.r2);
          px(11, 0, 2, 13, C.r0);
          px(7, 3, 2, 3, C.g3);
          px(6, 5, 4, 4, C.g2);
          px(7, 9, 2, 1, C.g2);
          px(7, 6, 2, 2, C.r1);
          px(3, 12, 2, 2, C.r2);
          px(7, 12, 2, 2, C.r1);
          px(11, 12, 2, 2, C.r0);
        }
        if (f === 1) {
          px(5, 4, 6, 8, C.s1);
          px.ell(8, 5, 3, 3, C.s1);
          px(7, 8, 2, 4, C.w2);
          px(7, 6, 2, 2, C.amb);
          px(7, 5, 1, 1, '#fff');
          px(5, 12, 6, 1, C.g1);
        }
      },
      TILE,
    );
    paint(
      'crimson_low',
      16,
      16,
      2,
      (px, f) => {
        px(1, 6, 14, 9, '#3a1a12');
        px(1, 3, 14, 6, f ? '#7a4224' : '#6a3820');
        px(1, 3, 14, 1, '#b0703a');
        px(2, 5, 12, 3, C.r1);
        px(2, 5, 12, 1, C.r2);
        px(2, 10, 3, 4, '#5a2e1a');
        px(7, 10, 2, 4, '#5a2e1a');
        px(11, 10, 3, 4, '#5a2e1a');
        if (f) {
          px(9, 3, 4, 3, '#e8dcb8');
          px(9, 5, 4, 1, '#8a2030');
        }
      },
      TILE,
    );
    paint(
      'crimson_crack',
      16,
      16,
      1,
      px => {
        for (const [a, b, c, d] of [
          [7, 1, 9, 5],
          [9, 5, 6, 8],
          [6, 8, 8, 14],
          [6, 8, 3, 11],
          [9, 5, 13, 7],
        ]) {
          px.line(a, b, c, d, '#070308');
          px.line(a + 1, b, c + 1, d, '#c8602a');
        }
      },
      TILE,
    );
    paint(
      'crimson_door',
      16,
      16,
      1,
      px => {
        px(0, 0, 16, 16, C.g0);
        px(1, 1, 14, 15, '#4a1a14');
        for (const a of [2, 6, 9, 13]) px(a, 1, 1, 15, '#6a2a1c');
        px(7, 1, 2, 15, '#1a0808');
        px(1, 4, 14, 2, C.g1);
        px(1, 11, 14, 2, C.g1);
        px(5, 7, 2, 2, C.g3);
        px(9, 7, 2, 2, C.g3);
      },
      TILE,
    );
    paint(
      'crimson_haz',
      16,
      16,
      4,
      (px, f) => {
        px(0, 0, 16, 16, '#e08a3a');
        const o = [0, 3, 6, 3][f];
        px.ell(5 + o / 2, 5, 5, 2.4, '#ffc46a');
        px.ell(11 - o / 2, 11, 4, 2, '#ffc46a');
        px(3 + o, 4, 4, 1, '#fff0c0');
        px(11 - o, 11, 3, 1, '#fff0c0');
        px(2, 13, 3, 1, '#c0642a');
        px(12, 2, 3, 1, '#c0642a');
        if (f === 1) {
          px(7, 7, 3, 3, '#fff0c0');
          px(8, 8, 1, 1, '#c0642a');
        }
        if (f === 2) px(6, 6, 5, 5, '#ffd890');
      },
      { ...TILE, fps: 4 },
    );
    paint(
      'crimson_spec',
      16,
      16,
      2,
      (px, f) => {
        px(0, 0, 16, 16, C.r1);
        for (let i = 0; i < 4; i++) {
          px(i * 4 + 1, 0, 1, 16, '#8a182e');
        }
        const h = f ? '#ffe08a' : C.g1;
        for (let i = 0; i < 4; i++) {
          px(6 + i, 4 + i, 2, 1, h);
          px(6 + i, 11 - i, 2, 1, h);
        }
        px(2, 8, 1, 1, C.r3);
      },
      TILE,
    );
    const cDecor = deco4('crimson_dec', [
      px => {
        px(4, 9, 2, 1, C.r3);
        px(5, 8, 1, 1, C.r2);
        px(10, 5, 2, 1, C.r2);
        px(11, 6, 1, 1, C.r1);
        px(8, 12, 1, 1, C.r3);
      },
      px => {
        px.ell(8, 9, 5, 3, C.w0);
        px.ell(8, 8.5, 4, 2.4, C.w1);
        px(7, 4, 3, 5, C.w2);
        px(7, 4, 1, 5, C.w3);
        px(8, 3, 1, 1, '#2a1010');
      },
      px => {
        poly(
          px.x,
          [
            [3, 5],
            [12, 3],
            [14, 11],
            [5, 13],
          ],
          '#d8c8a0',
        );
        for (let i = 0; i < 3; i++) px(5 + (i % 2), 6 + i * 2, 6, 1, '#8a7a60');
        px(8, 5, 1, 3, C.r2);
        px(5, 13, 9, 1, '#140a12');
      },
      px => {
        oval(px, 8, 8, 6, 6, C.g0);
        for (let i = 0; i < 6; i++) {
          const a = (i * PI) / 3;
          px.disc(8 + cos(a) * 3.4, 8 + sin(a) * 3.4, 1.6, '#5a2030');
        }
        px(7, 7, 2, 2, C.g1);
      },
      px => {
        px(5, 3, 7, 10, '#1a0d16');
        px(4, 3, 7, 9, C.r1);
        px(4, 3, 1, 9, C.r2);
        px(7, 4, 1, 2, C.g2);
        px(6, 6, 3, 2, C.g2);
      },
    ]);
    const abyss = wrapCanvas(256, (x, n) => {
      const R = G.rng('abyss');
      const px = G.pen(x);
      px(0, 0, n, n, '#0e0409');
      for (let i = 0; i < 5; i++) {
        for (let k = 0; k < 3; k++) {
          const X = i * 52 + (k % 2) * 26;
          const Y = k * 86;
          px(X + 6, Y + 14, 14, 50, '#1a0812');
          px.ell(X + 13, Y + 14, 7, 9, '#1a0812');
          px(X + 8, Y + 16, 10, 46, '#240c18');
          px(X + 12, Y + 8, 2, 54, '#1a0812');
        }
      }
      for (let i = 0; i < 60; i++) {
        const a = R.i(2, n - 3);
        const b = R.i(2, n - 3);
        px(a, b, 1, 1, R.pick(['#ff9a3a', '#7a2a1a', '#ffd86a']));
      }
      for (let i = 0; i < 16; i++) {
        const a = R.i(4, n - 5);
        const b = R.i(6, n - 5);
        px(a - 1, b - 1, 3, 3, '#6a2414');
        px(a, b - 1, 1, 2, '#ffc04a');
        px(a, b + 1, 1, 3, C.w1);
      }
    });
    const cLip = G.canvas(16, 24);
    {
      const px = G.pen(cLip.getContext('2d'));
      px(0, 0, 16, 5, '#341a28');
      px(0, 0, 16, 1, C.g1);
      px(0, 1, 16, 1, C.g0);
      px(2, 2, 2, 3, '#1a0c14');
      px(8, 2, 2, 3, '#1a0c14');
      px(13, 2, 2, 3, '#1a0c14');
      px(0, 5, 16, 2, 'rgba(8,2,6,.6)');
      px(0, 8, 16, 16, C.g0);
    }
    // light falling from the windows: built once per floor
    let panes = [];
    for (let i = 0; i < 3; i++) {
      paint(
        'crimson_cast' + i,
        40,
        46,
        1,
        px => {
          for (let j = 0; j < 4; j++) {
            for (let k = 0; k < 3; k++) {
              const col = GL[(i + j + k) % 5];
              const X = 4 + k * 8 + j * 3;
              const Y = 2 + j * 10;
              px.x.globalAlpha = 0.9 - j * 0.2;
              poly(
                px.x,
                [
                  [X, Y],
                  [X + 7, Y],
                  [X + 10, Y + 9],
                  [X + 3, Y + 9],
                ],
                col,
              );
            }
          }
        },
        { outline: false, ox: 14, oy: 0 },
      );
    }
    const findPanes = () => {
      const f = G.floor;
      panes = [];
      if (f.theme.id !== 'crimson') return;
      for (let y = 1; y < f.h - 1; y++) {
        for (let x = 0; x < f.w; x++) {
          if (f.tiles[y * f.w + x] !== T.WALL || isW(G.tile(x, y + 1))) continue;
          const h = hsh(x, y);
          const v = h % 7 < 4 ? 0 : h % 9;
          if (v >= 4 && v <= 6) panes.push([x * 16 + 8, y * 16 + 16, v - 4]);
        }
      }
    };
    G.on('floor', findPanes);
    // ---------- props
    paint(
      'crimson_candles',
      20,
      24,
      3,
      (px, f) => {
        px(6, 21, 8, 2, C.g0);
        px(9, 11, 2, 11, C.g1);
        px(9, 11, 1, 11, C.g2);
        px(3, 11, 14, 2, C.g1);
        px(3, 11, 14, 1, C.g2);
        for (const [x, h, k] of [
          [3, 6, 0],
          [9, 8, 1],
          [15, 5, 2],
        ]) {
          px(x, 11 - h, 2, h, C.w2);
          px(x, 11 - h, 1, h, C.w3);
          px(x + 1, 11 - h + 3, 1, 3, C.w1);
          const q = (f + k) % 3;
          px(x, 7 - h, 2, 3, C.amb);
          px(x + (q === 1 ? 1 : 0), 6 - h + (q === 2 ? 1 : 0), 1, 3, '#fff0a0');
        }
      },
      { oy: 17 },
    );
    paint(
      'crimson_urn',
      16,
      20,
      1,
      px => {
        px(4, 17, 8, 2, C.g0);
        px.ell(8, 11, 6, 6, '#5a1020');
        px.ell(7, 10, 5, 5, C.r1);
        px.ell(6, 9, 2.5, 3, C.r2);
        px(4, 4, 8, 2, C.g1);
        px(4, 4, 8, 1, C.g3);
        px(3, 11, 10, 1, C.g2);
        for (const [a, b] of [
          [4, 1],
          [8, 0],
          [11, 2],
        ]) {
          px(a - 1, b, 3, 3, C.r3);
          px(a, b + 1, 1, 1, '#ffd0c8');
        }
        px(6, 3, 1, 1, '#3a6a3a');
        px(10, 3, 1, 1, '#3a6a3a');
      },
      { oy: 13 },
    );
    paint(
      'crimson_lectern',
      18,
      22,
      1,
      px => {
        px(5, 19, 8, 2, '#3a1a12');
        px(8, 9, 3, 11, '#5a2e1a');
        px(8, 9, 1, 11, '#8a4e2a');
        poly(
          px.x,
          [
            [1, 7],
            [16, 3],
            [17, 7],
            [3, 11],
          ],
          '#8a4e2a',
        );
        poly(
          px.x,
          [
            [2, 5],
            [9, 3],
            [9, 7],
            [3, 9],
          ],
          C.w3,
        );
        poly(
          px.x,
          [
            [9, 3],
            [15, 1],
            [16, 5],
            [9, 7],
          ],
          C.w2,
        );
        px(4, 6, 3, 1, '#8a6a5a');
        px(11, 4, 3, 1, '#8a6a5a');
        px(9, 7, 1, 5, C.r2);
      },
      { oy: 15 },
    );
    prop('crimson_candles', {
      sprite: 'crimson_candles',
      hp: 2,
      fps: 7,
      light: 60,
      cols: [C.w2, C.amb, C.g2],
      sfx: 'clink',
      over: (c, q) => G.glow(c, q.dx, q.dy - 11, 30, '#ff8a2a', 0.28 + 0.05 * sin(q.t * 9)),
    });
    prop('crimson_urn', { sprite: 'crimson_urn', hp: 1, cols: [C.r2, C.r3, C.g2], sfx: 'shatter' });
    prop('crimson_lectern', { sprite: 'crimson_lectern', hp: 2, cols: [C.w3, '#8a4e2a', C.r2], sfx: 'page' });
    // ---------- enemies

    enemy('crimson_wick', {
      name: 'Wax Wretch',
      hp: 14,
      speed: 62,
      r: 6,
      cost: 1,
      color: C.w2,
      light: 40,
      draw(c, e, o) {
        const j = e.anim === 1 ? abs(sin(min(1, e.at / 0.45) * PI)) * 11 : 0;
        const k = 0.72 + (0.28 * e.hp) / e.maxHp;
        G.draw(c, 'crimson_wick', e.anim === 2 ? 3 : j > 2 ? 2 : (e.t * 4) % 2, e.x, e.y - j, { ...o, sx: 1, sy: k });
        G.draw(c, 'crimson_fire', e.t * 10, e.x, e.y - j - 8 * k, { sx: e.anim === 2 ? 1.5 : 1, flash: o.flash });
        G.glow(c, e.x, e.y - j - 10, 16, '#ff7a2a', 0.4);
      },
      *brain(e) {
        for (let i = 0; i < G.R.i(2, 3); i++) {
          G.setAnim(e, 1);
          const t = G.ai.target(e);
          yield* during(e, 0.45, (e, d) => G.ai.chase(e, d, e.speed * 1.5));
          G.setAnim(e, 0);
          yield 0.22;
        }
        if (G.ai.dist(e) < 150) {
          G.setAnim(e, 2);
          yield 0.5;
          G.pat('fan', {
            n: 3,
            arc: 0.7,
            k: 'crimson_flame',
            x: e.x,
            y: e.y - 8,
            a: G.ai.aim(e),
            s: 88,
            sfx: 'fire',
            src: 'a Wax Wretch',
          });
          G.setAnim(e, 0);
          yield 0.5;
        }
      },
      onDeath(e) {
        G.strike({
          team: 'e',
          shape: 'circle',
          x: e.x,
          y: e.y,
          r: 15,
          delay: 0.5,
          active: 2.2,
          tick: 1,
          style: 'fire',
          color: C.amb,
          src: 'spilled wax',
        });
      },
    });

    enemy('crimson_cantor', {
      name: 'Hollow Cantor',
      hp: 24,
      speed: 36,
      r: 7,
      cost: 2,
      fly: true,
      color: C.r2,
      light: 24,
      sh: 10,
      draw(c, e, o) {
        G.draw(
          c,
          'crimson_cantor',
          (e.anim ? 2 : 0) + ((e.t * (e.anim ? 9 : 4)) % 2),
          e.x,
          e.y - 3 + sin(e.t * 2.4) * 2,
          o,
        );
        if (e.anim && G.frame % 8 === 0) {
          G.fx('f4_ring', e.x, e.y - 8, { a: 3, b: 18, col: '#ff8ab0', life: 0.4, size: 1 });
        }
      },
      *brain(e) {
        yield* during(e, G.R.range(1.1, 1.8), (e, d) => G.ai.strafe(e, d, 85, 140));
        G.setAnim(e, 1);
        yield 0.5;
        const a = G.ai.aim(e);
        const s = e.id % 2 ? 1 : -1;
        for (let i = 0; i < 4; i++) {
          G.pat('fan', {
            n: 3,
            arc: 0.9,
            k: 'crimson_note',
            x: e.x,
            y: e.y - 5,
            a,
            s: 74,
            sine: [13 * (i % 2 ? s : -s), 4.5],
            life: 5,
            sfx: 'note' + (1 + ((e.id + i * 2) % 8)),
            src: 'a sour note',
          });
          yield 0.28;
        }
        G.setAnim(e, 0);
        yield 0.6;
      },
    });

    enemy('crimson_censer', {
      name: 'Censer Fiend',
      hp: 27,
      speed: 44,
      r: 7,
      cost: 2,
      fly: true,
      heavy: false,
      color: C.g2,
      light: 34,
      sh: 8,
      barY: 20,
      draw(c, e, o) {
        const r = sin(e.t * (e.anim ? 9 : 3.2)) * (e.anim ? 0.95 : 0.5);
        G.draw(c, 'crimson_thurible', e.t * 5, e.x - sin(r) * -13, e.y - 14, { rot: -r, flash: o.flash });
        if (G.frame % 5 === 0) {
          G.part({
            x: e.x + sin(r) * 13,
            y: e.y - 6,
            vx: rf(-5, 5),
            vy: -16,
            life: 1,
            col: G.R.pick(['#c8a0a8', '#8a6a78', '#e8c8c0']),
            size: 2,
          });
        }
      },
      *brain(e) {
        let c = 0.5;
        yield* during(e, 2.4, (e, d, u) => {
          G.ai.strafe(e, d, 40, 95, e.speed * (1 + 0.5 * sin(u * 4)));
          if ((c -= d) < 0) {
            c = 0.8;
            G.strike({
              team: 'e',
              shape: 'circle',
              x: e.x,
              y: e.y,
              r: 20,
              delay: 0.6,
              active: 2.4,
              tick: 1.1,
              dmg: 1,
              slowMul: 0.7,
              style: 'poison',
              color: '#d88a9a',
              src: 'burning incense',
            });
          }
        });
        G.setAnim(e, 1);
        G.castSfx('chime', e.x, e.y);
        yield 0.6;
        for (let i = 0; i < 6; i++) {
          G.pat('fan', {
            n: 2,
            arc: PI,
            k: 'crimson_flame',
            x: e.x,
            y: e.y - 4,
            a: i * 0.55 * (e.id % 2 ? 1 : -1),
            s: 70,
            sfx: 'fire',
            src: 'a Censer Fiend',
          });
          yield 0.13;
        }
        G.setAnim(e, 0);
        yield 0.4;
      },
    });

    enemy('crimson_glazier', {
      name: 'Glass Knight',
      hp: 64,
      speed: 34,
      r: 10,
      cost: 4,
      heavy: true,
      color: GL[3],
      light: 26,
      draw(c, e, o) {
        G.draw(
          c,
          'crimson_glazier',
          e.anim === 1 ? 2 : e.anim === 2 ? 3 : (e.t * 4) % 2,
          e.x + (e.anim === 1 ? sin(e.at * 50) : 0),
          e.y,
          o,
        );
        if (!e.anim) {
          const a = e.aux;
          c.strokeStyle = '#ffe9a8';
          c.globalAlpha = 0.35 + 0.15 * sin(e.t * 5);
          c.beginPath();
          c.arc(e.x, e.y - 3, 16, a - 0.9, a + 0.9);
          c.stroke();
          c.globalAlpha = 1;
        }
      },
      think(e, dt) {
        if (!e.anim) {
          const a = G.ai.aim(e);
          e.aux = G.r2(G.turn(e.aux, a, 2.2 * dt));
        }
      },
      onHurt(e, dmg, pid, ang) {
        if (!e.anim && abs(G.angDiff(ang + PI, e.aux)) < 0.95) {
          if (!(e.data.ck > G.time)) {
            e.data.ck = G.time + 0.25;
            G.castSfx('clink', e.x, e.y);
            G.castFx('f4_burst', e.x + cos(e.aux) * 13, e.y - 3 + sin(e.aux) * 13, {
              n: 4,
              cols: ['#ffe9a8', '#fff'],
              sp: 60,
              life: 0.3,
            });
          }
          return dmg * 0.2;
        }
      },
      *brain(e) {
        yield* during(e, G.R.range(1.4, 2.2), (e, d) => {
          if (G.ai.dist(e) > 34) G.ai.chase(e, d);
        });
        if (G.ai.dist(e) > 130) return;
        const a = G.ai.aim(e);
        G.setAnim(e, 1);
        e.face = cos(a) > 0 ? 1 : -1;
        G.strike({
          team: 'e',
          shape: 'cone',
          x: e.x,
          y: e.y,
          ang: a,
          len: 62,
          arc: 1.5,
          delay: 0.65,
          active: 0.15,
          style: 'slash',
          src: 'a Glass Knight',
          sfx: 'heavySlash',
        });
        yield 0.5;
        let d = DT;
        for (let u = 0; u < 0.16; u += d) {
          G.ai.go(e, a, 120, d);
          d = yield 0;
        }
        G.setAnim(e, 2);
        for (let k = 0; k < 4; k++) {
          G.pat('fan', {
            n: 2,
            arc: 0.3 + k * 0.38,
            k: 'crimson_p' + k,
            x: e.x,
            y: e.y - 4,
            a,
            s: 96 - k * 9,
            src: 'a Glass Knight',
          });
        }
        yield 0.75;
        G.setAnim(e, 0);
      },
      onDeath(e) {
        G.castSfx('shatter', e.x, e.y);
        for (let k = 0; k < 4; k++) {
          G.pat('ring', {
            n: 5,
            k: 'crimson_p' + k,
            x: e.x,
            y: e.y,
            a: (k * TAU) / 20,
            s: 52,
            delay: 0.25,
            life: 3,
            src: 'a shattered window',
          });
        }
      },
    });

    enemy('crimson_sexton', {
      name: 'Bell Ringer',
      hp: 32,
      speed: 30,
      r: 8,
      cost: 2,
      color: C.g1,
      light: 24,
      draw(c, e, o) {
        G.draw(c, 'crimson_sexton', e.anim ? 2 + ((e.t * 8) % 2) : (e.t * 4) % 2, e.x, e.y, o);
      },
      *brain(e) {
        yield* during(e, G.R.range(1.2, 2), (e, d) => G.ai.strafe(e, d, 90, 150));
        G.setAnim(e, 1);
        yield 0.3;
        const { x, y } = e;
        for (let i = 0; i < 3; i++) {
          const r = 34 + i * 34;
          G.strike({
            team: 'e',
            shape: 'ring',
            x,
            y,
            r,
            r2: r - 20,
            delay: 0.6 + i * 0.34,
            active: 0.14,
            style: 'shock',
            color: '#ffe08a',
            quiet: 1,
            src: 'a tolling bell',
          });
        }
        yield 0.6;
        for (let i = 0; i < 3; i++) {
          G.castSfx('bell', x, y);
          G.castFx('f4_ring', x, y, { a: 14 + i * 34, b: 38 + i * 34, col: '#ffe08a', life: 0.3 });
          yield 0.34;
        }
        for (const q of G.enemyList) {
          if (
            q !== e &&
            !G.enemies[q.type].boss &&
            G.dist(q.x, q.y, e.x, e.y) < 90 &&
            q.hp < q.maxHp &&
            !(q.spawnT > 0)
          ) {
            q.hp = min(q.maxHp, q.hp + q.maxHp * 0.12);
            G.castFx('heal', q.x, q.y);
          }
        }
        G.setAnim(e, 0);
        yield 0.4;
      },
    });
    // ---------- miniboss: Maestro Diapason, a pipe organ that got up and left

    enemy('crimson_organist', {
      name: 'The Pipe Organist',
      hp: 420,
      speed: 34,
      r: 17,
      cost: 8,
      heavy: true,
      color: C.g2,
      light: 70,
      barY: 30,
      sayY: 54,
      sh: 12,
      draw(c, e, o) {
        G.draw(
          c,
          'crimson_organ',
          e.anim ? 2 + ((e.t * 7) % 2) : (e.t * 5) % 2,
          e.x,
          e.y - (e.anim ? abs(sin(e.t * 9)) * 2 : 0),
          { flash: o.flash },
        );
        for (const s of [-1, 1]) {
          G.draw(c, 'crimson_fire', e.t * 9 + s, e.x + s * 25, e.y - 8, {});
        }
        if (e.anim && G.frame % 7 === 0) {
          G.part({ x: e.x + rf(-20, 20), y: e.y - 36, vy: -34, life: 0.8, shape: 'spr', spr: 'bk_crimson_note' });
        }
      },
      *brain(e) {
        const A = area(e);
        if (!e.data.hi) {
          e.data.hi = 1;
          yield 1;
        }
        yield* during(e, 1.2, (e, d) => G.ai.strafe(e, d, 70, 130));
        G.setAnim(e, 1);
        const k = G.R.i(0, 2);
        if (k === 0) {
          for (let v = 0; v < 3; v++) {
            const n = ceil(A.w / 30);
            const t = someone(e);
            const at = floor((t.x - A.x0) / (A.w / n));
            const order = Array.from({ length: n }, (_, i) => (i === at ? 0 : G.R.chance(0.42) ? G.R.i(0, 2) : -1));
            order[(at + G.R.pick([1, -1]) + n) % n] = -1;
            pat('lanes', {
              x: A.cx,
              y: A.y0,
              a: PI / 2,
              order,
              sp: A.w / n,
              w: 17,
              len: A.h,
              delay: 0.8,
              dt: 0.22,
              active: 0.25,
              cols: ['#ffe08a', '#ff9a6a'],
              src: 'a dreadful chord',
            });
            yield 0.8;
            for (let i = 0; i < 3; i++) {
              G.castSfx('note' + (1 + ((v * 2 + i * 2) % 8)), e.x, e.y);
              yield 0.22;
            }
          }
        } else if (k === 1) {
          for (let i = 0; i < 7; i++) {
            const a = G.ai.aim(e) + sin(i * 1.3) * 0.5;
            G.pat('fan', {
              n: 5,
              arc: 1.5,
              k: 'crimson_note',
              x: e.x,
              y: e.y - 18,
              a,
              s: 76,
              sine: [16 * (i % 2 ? 1 : -1), 3.6],
              life: 6,
              sfx: 'note' + (1 + i),
              src: 'an arpeggio',
            });
            yield 0.38;
          }
        } else {
          G.castSfx('steam', e.x, e.y);
          yield 0.4;
          for (let i = 0; i < 8; i++) {
            const t = someone(e);
            const q = i % 2 ? t : { x: G.R.range(A.x0 + 20, A.x1 - 20), y: G.R.range(A.y0 + 20, A.y1 - 20) };
            G.strike({
              team: 'e',
              shape: 'circle',
              x: q.x,
              y: q.y,
              r: 24,
              delay: 0.9,
              style: 'blast',
              color: C.g2,
              src: 'fortissimo',
              sfx: 'stomp',
            });
            yield 0.3;
          }
          G.pat('ring', {
            n: 24,
            k: 'crimson_note',
            x: e.x,
            y: e.y - 10,
            a: 0,
            s: 64,
            gap: [G.ai.aim(e) + 0.5, 0.4],
            sfx: 'note1',
            src: 'fortissimo',
          });
          yield 0.6;
        }
        G.setAnim(e, 0);
        yield 0.6;
      },
    });
    // ---------- BOSS: Saint Ceravine, the Ever-Melting

    const CR = [
      [-15, -72],
      [-9, -77],
      [-1, -80],
      [7, -77],
      [13, -72],
    ];
    paint(
      'crimson_puddle',
      66,
      26,
      3,
      (px, f) => {
        px.ell(33, 14, 31, 10, C.w0);
        px.ell(33, 13, 30 - f, 9, C.w1);
        px.ell(30, 12, 25 + f, 6, C.w2);
        px.ell(24, 10, 12, 2.4, C.w3);
        px.ell(33, 11, 8, 6, C.g1);
        px.ell(32, 10, 7, 5, C.g2);
        px(27, 10, 4, 1, '#4a2410');
        px(33, 10, 4, 1, '#4a2410');
        px(14 + f * 4, 15, 3, 2, C.w3);
        px(46 - f * 3, 13, 3, 2, C.w3);
      },
      { oy: 14 },
    );

    G.fxTypes.crimson_slam = (x, y, o) =>
      G.part({
        x,
        y,
        life: o.life,
        shape: 'fn',
        fn: (c, q) => {
          const k = q.t / q.life;
          const z = k < 0.75 ? 1 - Math.pow(k / 0.75, 4) : 0;
          G.draw(c, 'crimson_hand', 1, q.x, q.y - z * 90, {
            alpha: k > 0.85 ? (1 - k) / 0.15 : min(0.9, 0.3 + k),
            sx: o.k || 2,
            flip: !!o.flip,
          });
        },
      });

    const pool = (x, y, r, delay, t = 2.6) =>
      G.strike({
        team: 'e',
        shape: 'circle',
        x,
        y,
        r,
        delay,
        active: t,
        tick: 1,
        style: 'fire',
        color: C.amb,
        src: 'hot wax',
      });
    // moves: colossal hands slam, wipe and cup; melts and hunts; lowers a candle-snuffer over your shadow; turns the rose window so only one colour is safe.
    // COUNTER: walk the snuffer's shadow onto HER: her crown goes out.

    const follow = (q, dt, k) => {
      const p = G.player(q.pid);
      if (p && q.t < q.lock) {
        const m = min(1, dt * k);
        q.x += (p.x - q.x) * m;
        q.y += (p.y - q.y) * m;
      }
    };
    const danger = (c, q, k) => {
      c.fillStyle = '#ff2a4a';
      c.globalAlpha = 0.16 + 0.3 * k;
    };
    SET.slam = {
      step: (q, dt) => follow(q, dt, 7),
      hit: (q, p) => (q.t > q.wait && q.t < q.wait + 0.13 && abs(p.x - q.x) < 31 && abs(p.y - q.y) < 33 ? 1 : 0),
      draw(c, q) {
        const k = min(1, q.t / q.wait);
        if (q.t < q.wait) {
          danger(c, q, k);
          c.fillRect(q.x - 30, q.y - 32, 60, 64);
          c.globalAlpha = 0.9;
          c.strokeStyle = q.t > q.lock ? '#fff' : '#ff5a6a';
          c.lineWidth = q.t > q.lock ? 2 : 1;
          c.strokeRect(round(q.x) - 29.5, round(q.y) - 31.5, 59, 63);
        }
      },
      over(c, q) {
        const u = (q.t - q.lock) / (q.wait - q.lock);
        const z =
          q.t < q.lock
            ? 74 + sin(q.t * 7) * 5
            : q.t < q.wait
              ? 74 * (1 - u * u * u) + 8 * sin(u * PI)
              : max(0, q.t - q.wait - 0.35) * 260;
        const sq = q.t > q.wait && q.t < q.wait + 0.12 ? 1.18 : 1;
        if (q.t < 0.2) c.globalAlpha = q.t * 5;
        if (q.t > q.life - 0.15) c.globalAlpha = max(0, (q.life - q.t) / 0.15);
        G.draw(c, 'crimson_hand', 1, q.x, q.y + 4 - z, { flip: !!q.flip, sx: 2.15 * sq, sy: 1.95 / sq });
      },
    };
    SET.sweep = {
      x: q =>
        q.t < q.wait
          ? q.dir > 0
            ? q.x0
            : q.x1
          : G.lerp(q.dir > 0 ? q.x0 : q.x1, q.dir > 0 ? q.x1 : q.x0, min(1, (q.t - q.wait) / q.dur)),
      hit: (q, p) =>
        q.t > q.wait && q.t < q.wait + q.dur && abs(p.x - SET.sweep.x(q)) < 20 && abs(p.y - 2 - q.y) < q.h / 2 ? 1 : 0,
      draw(c, q) {
        const x = SET.sweep.x(q);
        const k = min(1, q.t / q.wait);
        const a = q.dir > 0 ? x : q.x0;
        const w = q.dir > 0 ? q.x1 - x : x - q.x0;
        danger(c, q, k * 0.6);
        c.fillRect(a, q.y - q.h / 2, w, q.h);
        c.globalAlpha = 0.8;
        c.fillStyle = '#ff7a7a';
        for (let i = 0; i < 9; i++) {
          const u = ((i / 9 + q.t * 0.8) % 1) * w;
          const X = q.dir > 0 ? a + u : a + w - u;
          for (let j = -2; j <= 2; j++) G.dot(c, round(X - q.dir * abs(j) * 3), round(q.y + j * 3), 3);
        }
        if (q.t > q.wait) {
          c.globalAlpha = 0.5;
          c.fillStyle = C.w2;
          const L = min(abs(x - (q.dir > 0 ? q.x0 : q.x1)), 90);
          c.fillRect(q.dir > 0 ? x - L : x, q.y - q.h / 2 + 6, L, q.h - 12);
        }
      },
      over(c, q) {
        const x = SET.sweep.x(q);
        const k = q.t < q.wait ? min(1, q.t * 4) : 1;
        c.globalAlpha = k * min(1, (q.life - q.t) * 6);
        for (const j of q.h > 70 ? [-0.24, 0.24] : [0]) {
          G.draw(c, 'crimson_hand', 0, x + (q.t < q.wait ? -q.dir * 8 * sin(k * PI) : 0), q.y + j * q.h + 10, {
            rot: q.dir * 0.5,
            flip: q.dir < 0,
            sx: 1.7,
          });
        }
      },
    };
    SET.cup = {
      step(q, dt) {
        follow(q, dt, 5.5);
      },
      draw(c, q) {
        const k = min(1, q.t / q.wait);
        if (q.t < q.wait) {
          danger(c, q, k);
          G.pen(c).disc(q.x, q.y, 25, '#ff2a4a');
          ringLine(c, q.x, q.y, 25, q.t > q.lock ? '#fff' : '#ff5a6a', 1, q.t > q.lock ? 2 : 1);
        }
      },
      over(c, q) {
        const k = q.held ? 1 : q.t < q.lock ? 0 : min(1, (q.t - q.lock) / (q.wait - q.lock));
        const g = 58 - 44 * k * k;
        const lift = q.held ? min(26, (q.t - q.wait) * 70) : 0;
        c.globalAlpha = min(1, q.t * 5, (q.life - q.t) * 5);
        for (const s of [-1, 1]) {
          G.draw(c, 'crimson_hand', 0, q.x + s * g, q.y + 8 - lift + (q.held ? sin(q.t * 30) : 0), {
            flip: s > 0,
            sx: 1.5,
            rot: -s * 0.22 * k,
          });
        }
      },
    };
    SET.snuff = {
      step: (q, dt) => {
        follow(q, dt, 2.6);
        if (!q.rang && q.t > q.wait) {
          q.rang = 1;
          G.sfx('bell', q.x, q.y);
          G.shake(9);
          G.burst(q.x, q.y, 26, ['#8a7a80', '#4a3a44', '#ffcf6a'], 90, 0.9, { size: 3 });
        }
      },
      hit: (q, p) => (q.t > q.wait && q.t < q.wait + 0.14 && hypot(p.x - q.x, p.y - 2 - q.y) < q.r ? 1 : 0),
      draw(c, q) {
        const k = min(1, q.t / q.wait);
        c.globalAlpha = 0.3 + 0.4 * k;
        G.pen(c).ell(q.x, q.y, q.r * (1.5 - 0.5 * k), q.r * (1.5 - 0.5 * k) * 0.8, '#0a0206');
        ringLine(c, q.x, q.y, q.r, q.t > q.lock ? '#fff' : '#ff5a6a', 0.95, q.t > q.lock ? 3 : 2);
      },
      over(c, q) {
        const u = G.clamp((q.t - q.lock) / (q.wait - q.lock), 0, 1);
        const z =
          q.t < q.lock ? 104 - (26 * q.t) / q.lock : q.t < q.wait ? 78 * (1 - u * u) : max(0, q.t - q.wait - 0.4) * 300;
        c.globalAlpha = min(1, q.t * 3) * (q.t < q.lock ? 0.85 : 1);
        G.draw(c, 'crimson_snuffer', 0, q.x, q.y + 14 - z, { rot: q.t < q.lock ? sin(q.t * 3) * 0.1 : 0, sx: 1.25 });
      },
    };
    const ROSE = ['#ff4a5a', '#ffc23a', '#4a92ff'];
    SET.rose = {
      at(q) {
        const u = q.t - q.wait;
        const k = min(q.seq.length - 1, max(0, floor(u / q.beat)));
        const f = u < 0 ? 0 : u - k * q.beat;
        return { k, f, hot: u > 0 && f > q.beat - 0.3 && u < q.seq.length * q.beat, ang: q.a + q.w * q.t };
      },
      slice: (q, x, y, ang) => floor((((((Math.atan2(y - q.y, x - q.x) - ang) / TAU) * 12) % 12) + 12) % 12) % 3,
      hit(q, p) {
        const s = SET.rose.at(q);
        if (!s.hot) return 0;
        const d = hypot(p.x - q.x, p.y - q.y);
        return d > 16 && SET.rose.slice(q, p.x, p.y, s.ang) !== q.seq[s.k] ? 1 : 0;
      },
      light: q => [q.x, q.y, 200],
      draw(c, q) {
        const s = SET.rose.at(q);
        const safe = q.seq[s.k];
        const k = min(1, q.t * 2, (q.life - q.t) * 3);
        const near = max(0, s.f / (q.beat - 0.3));
        for (let i = 0; i < 12; i++) {
          const col = i % 3;
          const ok = col === safe;
          const a = s.ang + (i / 12) * TAU;
          c.beginPath();
          c.moveTo(q.x, q.y);
          c.arc(q.x, q.y, 400, a, a + TAU / 12);
          c.closePath();
          c.fillStyle = s.hot && !ok ? '#fff0e0' : ROSE[col];
          c.globalAlpha = k * (s.hot ? (ok ? 0.5 : 0.5) : ok ? 0.34 + 0.12 * sin(q.t * 8) : 0.2 - 0.1 * near);
          c.fill();
          c.globalAlpha = k * (ok ? 0.95 : 0.3);
          c.strokeStyle = ok ? '#fff' : '#1a0810';
          c.lineWidth = ok ? 2 : 1;
          c.stroke();
        }
      },
      over(c, q) {
        const s = SET.rose.at(q);
        const col = ROSE[q.seq[s.k]];
        const y = q.y - 92;
        ringLine(c, q.x, y, 15, '#fff', 1, 2);
        G.pen(c).disc(q.x, y, 13, col);
        G.glow(c, q.x, y, 40, col, 0.6);
        c.strokeStyle = '#fff';
        c.lineWidth = 3;
        c.beginPath();
        c.arc(q.x, y, 19, -PI / 2, -PI / 2 + TAU * min(1, s.f / (q.beat - 0.3)));
        c.stroke();
        c.lineWidth = 1;
      },
    };
    const drifty = function* (e, t, sp = 52) {
      yield* during(e, t, (e, d, u) => {
        const T0 = nearest(e);
        const a = G.ang(e.x, e.y, T0.x, T0.y);
        const D = G.dist(e.x, e.y, T0.x, T0.y);
        G.ai.go(e, a + (D < 80 ? PI * 0.75 : 0) + sin(u * 2.6 + e.id) * 1.1, sp, d);
      });
    };
    const cSlam = function* (e) {
      const D = e.data;
      const n = 3 + D.ph;
      G.setAnim(e, 1);
      for (let i = 0; i < n; i++) {
        const L = D.ph === 2 ? live() : [someone(e)];
        for (const p of L) {
          put('slam', {
            pid: p.id,
            x: p.x,
            y: p.y,
            lock: 0.75 - 0.08 * D.ph,
            wait: 1.1 - 0.08 * D.ph,
            life: 1.85,
            flip: i % 2,
            src: 'a colossal hand',
          });
        }
        yield* drifty(e, 1.1 - 0.08 * D.ph, 40);
        G.castSfx('stomp', e.x, e.y);
        G.castFx('f4_shake', e.x, e.y, { n: 8 });
        if (i === n - 1) {
          yield 0.05;
          const p = L[0];
          G.pat('ring', { n: 14, k: 'crimson_wax', x: p.x, y: p.y, a: G.R.range(0, 1), s: 62, src: 'splashed wax' });
        }
      }
      G.setAnim(e, 0);
      yield 0.5;
    };
    const cSweep = function* (e) {
      const D = e.data;
      const A = area(e);
      const n = 2 + D.ph;
      G.setAnim(e, 1);
      let s = G.R.pick([1, -1]);
      for (let i = 0; i < n; i++) {
        const t = someone(e);
        const h = 88;
        const wait = 0.9 - 0.1 * D.ph;
        const y = G.clamp(t.y, A.y0 + h / 2, A.y1 - h / 2);
        const o = { x0: A.x0 + 14, x1: A.x1 - 14, wait, dur: 1.15, life: wait + 1.3, src: 'a sweeping hand' };
        put('sweep', { ...o, y, h, dir: s });
        if (D.ph > 0 && i % 2) {
          const y2 = y > A.cy ? y - h - 46 : y + h + 46;
          if (y2 > A.y0 + 20 && y2 < A.y1 - 20) put('sweep', { ...o, y: y2, h: 60, dir: -s });
        }
        G.castSfx('wind', e.x, e.y);
        yield* drifty(e, wait + 0.75, 46);
        s = -s;
      }
      G.setAnim(e, 0);
      yield 0.6;
    };
    const cCup = function* (e) {
      const D = e.data;
      const tries = 1 + (D.ph > 0);
      G.setAnim(e, 5);
      for (let i = 0; i < tries; i++) {
        const p = nearest(e);
        if (!p.id) return;
        const lock = 1.05 - 0.1 * D.ph;
        const wait = lock + 0.34;
        const id = put('cup', { pid: p.id, x: p.x, y: p.y, lock, wait, life: wait + 0.5 });
        yield* drifty(e, wait, 34);
        G.castSfx('clink', e.x, e.y);
        const q = getSet(id);
        if (!q) return;
        const r = yield* grab(e, {
          p,
          x: q.x,
          y: q.y - 3,
          r: 24,
          secs: 1.7,
          ox: q.x - e.x,
          oy: q.y - e.y - 20,
          src: 'cupped hands',
          vy: 160,
          caught: () => {
            const h = getSet(id);
            if (h) G.cast('f4mod', id, { held: 1, life: h.t + 1.8 });
          },
        });
        unput(id);
        if (r) {
          yield 0.8;
          break;
        }
        yield 0.35;
      }
      G.setAnim(e, 0);
      yield 0.7;
    };
    const cMelt = function* (e) {
      const D = e.data;
      for (let i = 0; i < 1 + (D.ph > 0); i++) {
        G.setAnim(e, 2);
        G.castSfx('splash', e.x, e.y);
        yield 0.6;
        G.setAnim(e, 4);
        e.flags |= INV;
        let c = 0;
        let a = G.ai.aim(e);
        yield* during(e, 2.5, (e, d, u) => {
          a = G.turn(a, G.ai.aim(e), (2.3 + D.ph * 0.4) * d);
          G.ai.go(e, a, 66 + u * 26, d);
          if ((c -= d) < 0) {
            c = 0.3;
            pool(e.x, e.y, 13, 0.45, 1.8 + D.ph * 0.5);
          }
        });
        G.strike({
          team: 'e',
          shape: 'circle',
          x: e.x,
          y: e.y,
          r: 48,
          delay: 0.75,
          style: 'blast',
          color: C.w2,
          src: 'the saint rising',
          sfx: 'splash',
        });
        yield 0.75;
        e.flags &= ~INV;
        G.setAnim(e, 3);
        G.castFx('f4_burst', e.x, e.y, { n: 44, cols: [C.w3, C.w2, C.amb], sp: 140, size: 2 });
        const g = G.ai.aim(e);
        for (const [k, s] of [
          ['crimson_wax', 62],
          ['crimson_flame', 96],
        ]) {
          G.pat('ring', { n: 18, k, x: e.x, y: e.y, a: g + PI / 18, s, src: 'the saint rising' });
        }
        yield 0.9;
      }
      G.setAnim(e, 0);
      yield 0.5;
    };
    const cSnuff = function* (e) {
      const D = e.data;
      const n = 2 + D.ph;
      G.setAnim(e, 1);
      for (let i = 0; i < n; i++) {
        const p = someone(e);
        const lock = 1.75 - 0.2 * D.ph;
        const wait = lock + 0.4;
        const id = put('snuff', {
          pid: p.id,
          x: p.x,
          y: p.y - 40,
          r: 31,
          lock,
          wait,
          life: wait + 0.65,
          src: 'an iron snuffer',
        });
        G.castSfx('gear', p.x, p.y);
        yield* during(e, wait + 0.03, (e, d) => {
          const t = p.id && !p.downed ? p : nearest(e);
          if (G.dist(e.x, e.y, t.x, t.y) > 54) G.ai.go(e, G.ang(e.x, e.y, t.x, t.y), 50, d);
        });
        const q = getSet(id);
        if (q && hypot(q.x - e.x, (q.y - e.y) * 1.1) < 29) {
          G.castFx('f4_burst', e.x, e.y - 60, { n: 40, cols: ['#8a7a80', '#4a3a44', '#c8b8b8'], sp: 70, size: 3 });
          stagger.crimson_saint(e, 3.4);
          yield 0;
          return;
        }
        yield 0.25;
      }
      G.setAnim(e, 0);
      yield 0.6;
    };
    const cRose = function* (e) {
      const D = e.data;
      const A = area(e);
      const n = 3 + D.ph;
      const beat = 2.05 - 0.15 * D.ph;
      yield* glide(e, A.cx, A.cy, 0.8);
      G.setAnim(e, 5);
      const seq = [];
      for (let i = 0; i < n; i++) seq.push(i ? (seq[i - 1] + G.R.i(1, 2)) % 3 : G.R.i(0, 2));
      put('rose', {
        x: e.x,
        y: e.y,
        a: G.R.range(0, 6),
        w: (G.R.chance(0.5) ? 1 : -1) * [0.09, 0.16, 0.22][D.ph],
        seq,
        beat,
        wait: 0.9,
        life: 0.9 + n * beat + 0.3,
        src: 'the wrong colour',
      });
      yield 0.9;
      for (let i = 0; i < n; i++) {
        G.castSfx('note' + (1 + seq[i] * 3), e.x, e.y);
        yield beat - 0.3;
        G.castSfx('laser', e.x, e.y);
        G.castFx('f4_shake', e.x, e.y, { n: 4 });
        yield 0.3;
      }
      G.setAnim(e, 0);
      yield 0.7;
    };
    boss('crimson_saint', {
      name: 'The Burning Saint',
      title: 'The Ever-Melting',
      hp: 1240,
      speed: 30,
      r: 20,
      color: C.w2,
      sh: 6,
      zoff: 4,
      sayY: 92,
      *prowl(e, t) {
        yield* drifty(e, t, 60);
      },
      draw(c, e, o) {
        const ph = phase(e);
        const A = e.anim;
        const y = e.y + 12;
        let k = 1;
        if (A === 2) k = max(0.12, 1 - e.at * 1.3);
        if (A === 3) k = min(1, 0.12 + e.at * 1.8);
        if (A === 9) k = 0.7 + sin(e.at * 3) * 0.03;
        const br = 1 + sin(e.t * 2) * 0.012;
        if (A !== 4) {
          const g = A === 5 ? 0.9 : 0.5;
          G.draw(c, 'crimson_rosewin', 0, e.x, y - 50 * k, { rot: e.t * 0.12, alpha: g * k, sx: 0.9 + 0.1 * k });
          G.glow(c, e.x, y - 50 * k, 60, ph === 2 ? '#ff7a2a' : '#ffb04a', (A === 5 ? 0.4 : 0.2) * k);
        }
        if (A === 4) {
          G.draw(c, 'crimson_puddle', e.t * 6, e.x, y - 4, { flash: o.flash });
          if (G.frame % 4 === 0) {
            G.part({ x: e.x + rf(-20, 20), y: y - 6, vy: -18, life: 0.5, col: C.w3, size: 2 });
          }
          return;
        }
        G.draw(c, 'crimson_saint', ph * 4 + (floor(e.t * 3) % 4), e.x + (A === 6 ? sin(e.at * 45) : 0), y, {
          flash: o.flash,
          sy: k * br,
          sx: 1 + (1 - k) * 0.35,
        });
        if (k > 0.5 && A !== 9) {
          CR.forEach(([a, b], i) => {
            G.draw(c, 'crimson_fire', e.t * 9 + i, e.x + a * (1 + (1 - k) * 0.35), y + b * k * br + 1);
          });
        }
        if (A !== 9) {
          G.glow(c, e.x, y - 78 * k, 26, '#ff8a2a', 0.35 * k);
        } else if (G.frame % 8 === 0) {
          G.part({ x: e.x + rf(-14, 14), y: y - 74 * k, vy: -16, life: 1.2, col: '#a89aa0', size: 2 });
        }
        dizzy(c, e, 66);
        if (k > 0.8) {
          const u = A === 1 || A === 5;
          const w = sin(e.t * 2.2) * 2;
          for (const s of [-1, 1]) {
            G.draw(c, 'crimson_hand', u ? 1 : 0, e.x + s * (u ? 40 : 27), y - (u ? 48 : 22) + w * s, {
              flip: s > 0,
              flash: o.flash,
              rot: u ? 0 : s * -0.35,
              sx: 0.8,
            });
          }
        }
      },
      *intro(e) {
        G.castFx('f4_cam', e.x, e.y - 20, { t: 3.6 });
        G.setAnim(e, 4);
        yield 0.8;
        G.castSfx('bell', e.x, e.y);
        yield 0.5;
        G.setAnim(e, 3);
        G.castSfx('bossRoar', e.x, e.y);
        G.castFx('f4_burst', e.x, e.y, { n: 40, cols: [C.w3, C.w2, C.amb], sp: 110, size: 2 });
        yield 0.9;
        G.setAnim(e, 5);
        for (let i = 0; i < 4; i++) {
          G.castSfx('note' + (1 + i * 2), e.x, e.y);
          yield 0.35;
        }
        G.castFx('f4_shake', e.x, e.y, { n: 6 });
        yield 0.4;
        G.setAnim(e, 0);
      },
      *shift(e, p) {
        G.setAnim(e, 6);
        0;
        G.castSfx('bossRoar', e.x, e.y);
        G.castFx('f4_shake', e.x, e.y, { n: 9 });
        yield 1;
        const A = area(e);
        G.setAnim(e, 2);
        yield 0.7;
        G.setAnim(e, 4);
        yield* glide(e, A.cx, A.cy - 10, 0.9);
        if (p === 2) {
          const r = e.room;
          const L = [];
          if (r && r.w) {
            for (let y = 0; y < r.h; y++) {
              for (let x = 0; x < r.w; x++) {
                if (x < 1 || y < 1 || x >= r.w - 1 || y >= r.h - 1) L.push([r.x + x, r.y + y]);
              }
            }
          }
          G.castFx('f4_ring', e.x, e.y, { b: 260, col: C.amb, size: 4, life: 0.9 });
          yield 0.5;
          mess(e, L, T.HAZ);
        }
        G.setAnim(e, 3);
        yield 0.7;
        G.setAnim(e, 0);
      },
      phases: [
        [cSlam, cMelt, cSnuff, cSweep],
        [cSlam, cCup, cRose, cSnuff, cMelt, cSweep],
        [
          function* (e) {
            yield* cSweep(e);
            yield* cSlam(e);
          },
          cRose,
          cCup,
          cSnuff,
          function* (e) {
            yield* cMelt(e);
            yield* cSlam(e);
          },
        ],
      ],
    });
    // ---------- theme
    const gust = () => {
      const t = G.time % 3;
      return t < 1.05 ? sin((t / 1.05) * PI) : 0;
    };
    const shaft = G.canvas(150, 270);
    {
      const x = shaft.getContext('2d');
      const px = G.pen(x);
      for (let y = 0; y < 270; y += 2) {
        const a = 0.5 * (1 - y / 270);
        x.globalAlpha = a;
        const o = floor(y * 0.3);
        px(o, y, 22, 2, '#ff9a5a');
        px(o + 22, y, 6, 2, '#ff5a6a');
        px(o + 32, y, 14, 2, '#ffd08a');
      }
    }
    G.themes.crimson = {
      id: 'crimson',
      name: 'Crimson Cathedral',
      subtitle: 'The candles are still lit.',
      floor: 4,
      void: '#0a0409',
      edge: '#7a4c20',
      dark: 0.38,
      darkCol: '#12020a',
      sight: 128,
      tiles: {
        floor: 'crimson_floor',
        wallTop: 'crimson_top',
        wallFace: 'crimson_face',
        pit: 'crimson_pit',
        haz: 'crimson_haz',
        spec: 'crimson_spec',
        low: 'crimson_low',
        crack: 'crimson_crack',
        door: 'crimson_door',
      },
      specDir: true,
      decor: cDecor,
      decorDensity: 9,
      props: [
        { type: 'crimson_candles', weight: 5 },
        { type: 'crimson_urn', weight: 3 },
        { type: 'crimson_lectern', weight: 2 },
      ],
      enemies: ['crimson_wick', 'crimson_cantor', 'crimson_censer', 'crimson_glazier', 'crimson_sexton'],
      miniboss: 'crimson_organist',
      boss: 'crimson_saint',
      bosses: ['crimson_saint', 'crimson_confessor'],
      hazardStyle: { haz: 0.55, spec: 0.7, pit: 0.45, low: 0.9 },
      music: { root: 45, scale: 'harmonic', bpm: 96, mood: 'cathedral' },
      // HAZ: molten wax — slows, then scalds if you linger. SPEC: processional carpet — the organ breathes and the whole rug pushes you along
      onTile(p, t, m) {
        if (t === T.HAZ) {
          p._wax = G.time - (p._waxAt || 0) > 0.15 ? 0 : (p._wax || 0) + DT;
          p._waxAt = G.time;
          p.slowMul = 0.62;
          if (p._wax > 0.4) {
            p._wax = -0.5;
            G.damagePlayer(p, 1, 'molten wax');
          }
          return;
        }
        const k = 10 + 78 * gust();
        const a = ((m || 0) * PI) / 2;
        return { x: cos(a) * k, y: sin(a) * k };
      },
      drawTile(c, x, y, t, m) {
        if (t !== T.SPEC) {
          c.drawImage(G.sprites.crimson_haz.frames[floor(G.time * 4 + (hsh(x, y) % 4)) % 4], x * 16, y * 16);
          for (const [dx, dy, a, b, w, h] of [
            [0, -1, 0, 0, 16, 1],
            [-1, 0, 0, 0, 1, 16],
            [1, 0, 15, 0, 1, 16],
            [0, 1, 0, 15, 16, 1],
          ]) {
            if (G.tile(x + dx, y + dy) !== T.HAZ) {
              c.fillStyle = '#7a3a1e';
              c.fillRect(x * 16 + a, y * 16 + b, w, h);
            }
          }
          return true;
        }
        const X = x * 16;
        const Y = y * 16;
        const on = gust() > 0.15;
        const k = floor(G.time * 6 + (m % 2 ? y : x) * (m > 1 ? 1 : -1)) % 3;
        c.save();
        c.translate(X + 8, Y + 8);
        c.rotate((m * PI) / 2);
        c.drawImage(G.sprites.crimson_spec.frames[on && ((k % 3) + 3) % 3 === 0 ? 1 : 0], -8, -8);
        c.restore();
        c.fillStyle = C.g2;
        const f = G.floor;
        if (G.tile(x, y - 1) !== T.SPEC) {
          c.fillRect(X, Y + 1, 16, 1);
        }
        if (G.tile(x, y + 1) !== T.SPEC) {
          c.fillRect(X, Y + 14, 16, 1);
        }
        if (G.tile(x - 1, y) !== T.SPEC) c.fillRect(X + 1, Y, 1, 16);
        if (G.tile(x + 1, y) !== T.SPEC) c.fillRect(X + 14, Y, 1, 16);
        return true;
      },
      drawUnder(c) {
        emblem(c, 'crimson_emblem', 0.5);
        blitPit(c, [[abyss, 0.6, 0, -1.5]], cLip);
        c.save();
        c.globalCompositeOperation = 'lighter';
        for (const [x, y, i] of panes) {
          if (abs(x - G.cam.x) < 280 && abs(y - G.cam.y + 20) < 190) {
            G.draw(c, 'crimson_cast' + i, 0, x, y, { alpha: 0.2 + 0.04 * sin(G.time + x) });
          }
        }
        c.restore();
      },
      update(dt) {
        camStep(dt);
        watch();
        ambient(7, dt, (x, y) =>
          G.part({
            x,
            y,
            vx: rf(-4, 4),
            vy: rf(-16, -7),
            life: rf(1.2, 2.6),
            col: G.R.pick(['#ff9a3a', '#ffcf6a', '#c8502a']),
          }),
        );
        ambient(2.2, dt, (x, y) => {
          const s = Math.random() * 6;
          G.part({
            x,
            y,
            vx: 9,
            vy: 13,
            life: 3,
            shape: 'fn',
            fn: (c, q) => {
              c.globalAlpha = min(1, (q.life - q.t) * 2) * min(1, q.t * 3);
              c.fillStyle = '#e04a52';
              const X = round(q.x + sin(q.t * 3 + s) * 7);
              const Y = round(q.y);
              c.fillRect(X, Y, sin(q.t * 5 + s) > 0 ? 3 : 2, 2);
              c.fillStyle = '#ff9a90';
              c.fillRect(X, Y, 1, 1);
              c.globalAlpha = 1;
            },
          });
        });
      },
      drawOver(c, ox, oy) {
        c.save();
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = 0.075;
        for (let i = -1; i < 4; i++) {
          c.drawImage(shaft, ox + ((((i * 190 - ox * 0.35) % 760) + 760) % 760) - 150, oy);
        }
        c.restore();
        drawTalk(c);
      },
      lights: () =>
        panes
          .filter(q => abs(q[0] - G.cam.x) < 280 && abs(q[1] - G.cam.y) < 180)
          .map(q => ({ x: q[0] + 4, y: q[1] + 14, r: 28 })),
    };
    const DGL = ['#7a1a30', '#8a5a1c', '#24583c', '#2a4478', '#5a2a70'];
    const DGh = ['#9a3040', '#a87a34', '#34704c', '#3c5c94', '#74408c'];
    paint(
      'crimson_emblem',
      200,
      200,
      1,
      px => {
        const O = 100;
        const x = px.x;
        px.disc(O, O, 99, C.g0);
        px.disc(O, O, 97, '#1a0a14');
        [
          [70, 94, 24, 0.11, 0],
          [44, 67, 12, 0.2, 0.5],
          [18, 41, 12, 0.19, 0],
        ].forEach(([r0, r1, n, w, o], k) => {
          for (let i = 0; i < n; i++) {
            const a = ((i + o) / n) * TAU;
            const q = (R, t) => [O + cos(a + t) * R, O + sin(a + t) * R];
            const g = (i + k) % 5;
            poly(x, [q(r0, -w * 0.8), q(r1 - 5, -w), q(r1, 0), q(r1 - 5, w), q(r0, w * 0.8)], DGL[g]);
            poly(x, [q(r0 + 2, -w * 0.6), q(r1 - 6, -w * 0.75), q(r1 - 6, -w * 0.2), q(r0 + 2, -w * 0.2)], DGh[g]);
          }
          oval(px, O, O, r1 + 1.5, r1 + 1.5, C.g0, 0, 2);
        });
        px.disc(O, O, 16, C.g0);
        px.disc(O, O, 14, '#7a1a30');
        for (let i = 0; i < 8; i++) {
          const a = (i * PI) / 4;
          px.disc(O + cos(a) * 8, O + sin(a) * 8, 3, '#a87a34');
        }
        px.disc(O, O, 4, C.g2);
      },
      { outline: false },
    );
    paint('crimson_pit', 16, 16, 1, px => px(0, 0, 16, 16, '#0e0409'), TILE);
    // ---------- SECOND BOSS: The Confessor, Who Already Knows
    // COUNTER: answer its yes/no questions truthfully by standing on the right panel. Its candle leans toward the truth.
    kind(
      'crimson_bead',
      9,
      9,
      1,
      px => {
        px.disc(4.5, 4.5, 4, '#e01838');
        px.disc(4.2, 4, 3, '#ff6a6a');
        px(2, 2, 2, 2, '#fff');
        px(6, 6, 1, 1, '#ffd86a');
      },
      { r: 3 },
    );
    kind(
      'crimson_bigbead',
      13,
      13,
      1,
      px => {
        px.disc(6.5, 6.5, 6, '#c8801e');
        px.disc(6, 6, 5, '#ffcf5a');
        px.disc(5.4, 5.2, 2.6, '#fffbe0');
      },
      { r: 4.6 },
    );

    paint(
      'crimson_sconce',
      12,
      16,
      1,
      px => {
        px(0, 12, 8, 2, C.g1);
        px(0, 12, 8, 1, C.g3);
        px(4, 3, 4, 9, C.w2);
        px(4, 3, 1, 9, C.w3);
        px(7, 4, 1, 6, C.w1);
        px(3, 9, 1, 3, C.w2);
      },
      { ox: 1, oy: 13 },
    );
    // ---- what it knows: read on the host from replicated state and events that fire there
    const know = { hurt: 0, fell: 0, hp: new Map() };
    G.on('runStart', () => {
      know.fell = 0;
    });
    G.on('floor', () => {
      know.hurt = 0;
      know.hp.clear();
    });
    G.on('down', () => {
      know.fell++;
    });
    G.on('phoenix', () => {
      know.fell++;
    });
    const watch = () => {
      for (const p of G.players) {
        const h = (p.hp || 0) + (p.shield || 0);
        const o = know.hp.get(p.id);
        if (o != null && h < o - 0.01) know.hurt++;
        know.hp.set(p.id, h);
      }
    };
    const about = v => {
      const k = G.R.pick([0.5, 0.7, 1.4, 1.8]);
      return max(5, round((v * k + 5) / 5) * 5);
    };
    const many = () => G.players.length > 1;
    const QUEST = [
      () => ({ q: `Have ${many() ? 'any of ' : ''}you been struck since you came to this floor?`, a: know.hurt > 0 }),
      () => ({
        q: `Do ${many() ? 'any of ' : ''}you carry a cursed thing?`,
        a: G.players.some(p => p.relics.some(id => (G.relics[id] || {}).rarity === 'cursed')),
      }),
      () => {
        const g = G.players.reduce((s, p) => s + p.gold, 0);
        const n = about(g);
        return { q: `Do you carry more than ${n} gold${many() ? ' between you' : ''}?`, a: g > n };
      },
      () => ({ q: `Did ${many() ? 'one of ' : ''}you fall on the way down here?`, a: know.fell > 0 }),
      () => {
        const n = about(G.run.kills);
        return { q: `Have you put out more than ${n} lights to get here?`, a: G.run.kills > n };
      },
      () => ({ q: 'Is there a key left in your pocket?', a: G.run.keys > 0 }),
      () => {
        const r = G.players.reduce((s, p) => s + G.shown(p).length, 0);
        const n = max(1, r + G.R.pick([-3, -2, 1, 2]));
        return { q: `Do you carry more than ${n} relics${many() ? ' between you' : ''}?`, a: r > n };
      },
    ];
    const ASK = 6;
    const onPanel = (p, o) => !p.dead && !p.downed && abs(p.x - o.x) < 32 && abs(p.y - o.y) < 24;
    G.objTypes.crimson_panel = {
      r: 1,
      flat: true,
      light: 56,
      draw(c, o) {
        const X = round(o.x);
        const Y = round(o.y);
        const y = o.s.v;
        const k = min(1, o.t * 3);
        const w = round(32 * k);
        const h = round(24 * k);
        const on = G.players.some(p => onPanel(p, o));
        const col = o.s.r ? (o.s.r > 0 ? '#ffe97a' : '#4a2a34') : y ? '#ffd06a' : '#e0608a';
        c.globalAlpha = o.s.r > 0 ? 0.8 : on ? 0.6 : 0.3;
        c.fillStyle = col;
        c.fillRect(X - w, Y - h, w * 2, h * 2);
        c.globalAlpha = 1;
        c.fillStyle = on ? C.g3 : C.g1;
        c.fillRect(X - w, Y - h, w * 2, 2);
        c.fillRect(X - w, Y + h - 2, w * 2, 2);
        c.fillRect(X - w, Y - h, 2, h * 2);
        c.fillRect(X + w - 2, Y - h, 2, h * 2);
        c.fillStyle = C.g3;
        for (const [a, b] of [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ]) {
          G.dot(c, X + a * (w - 2) - 2, Y + b * (h - 2) - 2, 4);
        }
        if (k >= 1) G.text(c, y ? 'YES' : 'NO', X, Y - 8, '#fff', 'c', 2);
        if (!o.s.r) {
          c.fillStyle = '#fff';
          c.fillRect(X - w + 4, Y + h - 7, round((w * 2 - 8) * (1 - min(1, o.t / ASK))), 2);
        }
      },
    };
    const clearPanels = () => {
      for (const o of G.objs.filter(o => o.type === 'crimson_panel')) G.delObj(o);
    };
    /** it walks: short planted lurches, never a glide */
    const lurch = function* (e, x, y, n) {
      G.setAnim(e, 2);
      for (let i = 0; i < n; i++) {
        const a = G.ang(e.x, e.y, x, y);
        const D = G.dist(e.x, e.y, x, y);
        if (D < 8) break;
        const L = min(38, D);
        yield* during(e, 0.22, (e, d) => {
          G.ai.go(e, a, L / 0.22, d);
        });
        G.castSfx('stomp', e.x, e.y);
        G.castFx('dust', e.x, e.y + 26);
        yield 0.07;
      }
      G.setAnim(e, 0);
    };
    const trot = function* (e, t, sp = 86) {
      G.setAnim(e, 2);
      yield* during(e, t, (e, d) => G.ai.strafe(e, d, 95, 150, sp));
      G.setAnim(e, 0);
    };
    // moves: gallops into walls, throws its door open and breathes you in, rolls portcullises across the nave, rears up and kneels on you, swings a rosary like a flail.
    /** gulp: a cone of indrawn breath from the open door; e.aux2 is the way it faces */
    SET.gulp = {
      step(q, dt) {
        const e = G.enemy(q.eid);
        if (!e || q.t < q.wait) return;
        for (const p of G.players) {
          if (!upright(p) || p._held || p.dashT > 0) continue;
          const d = G.dist(p.x, p.y, e.x, e.y);
          const a = G.ang(e.x, e.y, p.x, p.y);
          if (d < q.r && abs(G.angDiff(e.aux2, a)) < q.arc / 2) {
            const k = q.s * (1.12 - (0.45 * d) / q.r);
            G.move(p, -cos(a) * k * dt, -sin(a) * k * dt, 4, false);
          }
        }
      },
      draw(c, q) {
        const e = G.enemy(q.eid);
        if (!e) return;
        const on = q.t > q.wait;
        c.beginPath();
        c.moveTo(e.x, e.y);
        c.arc(e.x, e.y, q.r, e.aux2 - q.arc / 2, e.aux2 + q.arc / 2);
        c.closePath();
        c.fillStyle = on ? '#ffb0a0' : '#ff2a4a';
        c.globalAlpha = on ? 0.13 : 0.08 + (0.16 * q.t) / q.wait;
        c.fill();
        c.globalAlpha = 0.7;
        c.strokeStyle = '#ff7a7a';
        c.stroke();
        if (on) {
          c.fillStyle = '#ffe8d8';
          for (let i = 0; i < 26; i++) {
            const a = e.aux2 + (((i * 0.618) % 1) - 0.5) * q.arc * 0.94;
            const u = 1 - ((q.t * 1.5 + i * 0.37) % 1);
            const r = 14 + u * (q.r - 14);
            c.globalAlpha = 0.75 * (1 - u) + 0.1;
            G.dot(c, round(e.x + cos(a) * r), round(e.y + sin(a) * r), 2);
            c.fillRect(round(e.x + cos(a) * (r + 5)), round(e.y + sin(a) * (r + 5)), 1, 1);
          }
        }
      },
    };
    /** portcullis: a row of brass bars crossing the room; the doorway in it slides up and down */
    SET.bars = {
      at(q) {
        const u = max(0, q.t - q.wait) * q.s;
        const m = q.mid + sin(q.t * q.f + q.p) * q.amp;
        return q.v ? { y: q.d > 0 ? q.A[1] + u : q.A[3] - u, g: m } : { x: q.d > 0 ? q.A[0] + u : q.A[2] - u, g: m };
      },
      hit(q, p) {
        if (q.t < q.wait) return 0;
        const s = SET.bars.at(q);
        return q.v
          ? abs(p.y - 2 - s.y) < 7 && abs(p.x - s.g) > q.gap / 2
            ? 1
            : 0
          : abs(p.x - s.x) < 6 && abs(p.y - 2 - s.g) > q.gap / 2
            ? 1
            : 0;
      },
      draw(c, q) {
        const s = SET.bars.at(q);
        const [x0, y0, x1, y1] = q.A;
        const a = q.t < q.wait ? 0.3 + 0.5 * (q.t / q.wait) : 1;
        const lo = q.v ? x0 : y0;
        const hi = q.v ? x1 : y1;
        const P2 = (v, w, col, t) => {
          c.fillStyle = col;
          if (q.v) {
            c.fillRect(round(v), round(s.y + t), w, 2);
          } else {
            c.fillRect(round(s.x + t), round(v), 2, w);
          }
        };
        c.globalAlpha = a;
        for (let v = lo; v < hi; v += 13) {
          const m = v + 6;
          if (abs(m - s.g) < q.gap / 2 + 3) continue;
          c.fillStyle = '#2a1008';
          if (q.v) {
            c.fillRect(round(v) + 2, round(s.y) - 24, 7, 30);
            c.fillStyle = C.g1;
            c.fillRect(round(v) + 3, round(s.y) - 23, 5, 28);
            c.fillStyle = C.g3;
            c.fillRect(round(v) + 3, round(s.y) - 23, 1, 28);
          } else {
            c.fillRect(round(s.x) - 4, round(v) - 18, 8, 26);
            c.fillStyle = C.g1;
            c.fillRect(round(s.x) - 3, round(v) - 17, 6, 24);
            c.fillStyle = C.g3;
            c.fillRect(round(s.x) - 3, round(v) - 17, 1, 24);
          }
        }
        c.globalAlpha = a * 0.85;
        c.fillStyle = '#ff4a5a';
        for (const [u, w] of [
          [lo, s.g - q.gap / 2 - lo],
          [s.g + q.gap / 2, hi - s.g - q.gap / 2],
        ]) {
          if (w > 0) {
            if (q.v) {
              c.fillRect(round(u), round(s.y) + 2, round(w), 3);
            } else {
              c.fillRect(round(s.x) - 1, round(u), 3, round(w));
            }
          }
        }
        c.globalAlpha = a;
        for (const g of [-1, 1]) {
          const v = s.g + (g * q.gap) / 2;
          if (q.v) {
            G.pen(c).disc(v, s.y - 2, 4, C.r3);
          } else {
            G.pen(c).disc(s.x, v, 4, C.r3);
          }
        }
      },
      over(c, q) {
        const s = SET.bars.at(q);
        c.globalAlpha = 0.9;
        c.fillStyle = '#7dffe0';
        for (const g of [-1, 1]) {
          if (q.v) {
            c.fillRect(round(s.g + g * (q.gap / 2 - 4)) - 1, round(s.y) - 5, 3, 8);
          } else {
            c.fillRect(round(s.x) - 4, round(s.g + g * (q.gap / 2 - 4)) - 1, 8, 3);
          }
        }
        if (q.t < q.wait) {
          c.fillStyle = '#ff5a6a';
          c.globalAlpha = 0.5 + 0.4 * sin(q.t * 16);
          const [x0, y0, x1, y1] = q.A;
          if (q.v) {
            c.fillRect(x0, round(s.y), x1 - x0, 2);
          } else {
            c.fillRect(round(s.x), y0, 2, y1 - y0);
          }
        }
      },
    };
    /** flail: the rosary swings round the booth. One bead is missing, and there is room under its arm */
    const chainA = q =>
      q.a + q.w * G.clamp(q.t - q.wait, 0, q.dur) * (q.t < q.wait + 0.3 ? min(1, (q.t - q.wait) / 0.3) : 1);
    SET.flail = {
      beads: q => {
        const L = [];
        for (let r = 36; r <= q.len; r += 13) {
          if (abs(r - q.miss) > 15) L.push(r);
        }
        return L;
      },
      hit(q, p) {
        const e = G.enemy(q.eid);
        if (!e || q.t < q.wait || q.t > q.wait + q.dur) return 0;
        const a = chainA(q);
        return SET.flail.beads(q).some(r => hypot(p.x - e.x - cos(a) * r, p.y - 3 - e.y - sin(a) * r) < 8) ? 1 : 0;
      },
      draw(c, q) {
        const e = G.enemy(q.eid);
        if (!e) return;
        const a = chainA(q);
        if (q.t < q.wait) {
          c.beginPath();
          c.moveTo(e.x, e.y);
          c.arc(e.x, e.y, q.len + 6, q.w > 0 ? a : a - 1.5, q.w > 0 ? a + 1.5 : a);
          c.closePath();
          c.fillStyle = '#ff2a4a';
          c.globalAlpha = 0.12 + (0.16 * q.t) / q.wait;
          c.fill();
        }
        c.fillStyle = '#7dffe0';
        c.globalAlpha = 0.4;
        for (let i = 0; i < 40; i++) {
          const b = (i / 40) * TAU;
          c.fillRect(round(e.x + cos(b) * q.miss), round(e.y + sin(b) * q.miss), 2, 1);
        }
      },
      over(c, q) {
        const e = G.enemy(q.eid);
        if (!e) return;
        const a = chainA(q);
        const k = min(1, q.t / q.wait);
        for (let g = 3; g >= 0; g--) {
          const b = a - q.w * g * 0.035;
          c.globalAlpha = g ? 0.16 : 1;
          if (g && q.t < q.wait) continue;
          if (!g) {
            c.fillStyle = C.g2;
            dots(c, e.x, e.y, e.x + cos(b) * q.len * k, e.y + sin(b) * q.len * k, 5, 1);
          }
          for (const r of SET.flail.beads(q)) {
            if (r < q.len * k + 1) {
              G.draw(
                c,
                r + 13 > q.len ? 'bk_crimson_bigbead' : 'bk_crimson_bead',
                0,
                e.x + cos(b) * r,
                e.y + sin(b) * r,
                { sx: 1.35 },
              );
            }
          }
        }
      },
    };
    const kGallop = function* (e) {
      const D = e.data;
      const n = 2 + D.ph;
      for (let i = 0; i < n; i++) {
        const t = someone(e);
        let a = G.ang(e.x, e.y, t.x, t.y);
        G.setAnim(e, 3);
        e.face = cos(a) > 0 ? 1 : -1;
        lane(e, a, 420, 36, i ? 0.5 : 0.75);
        G.castSfx('stomp', e.x, e.y);
        yield (i ? 0.5 : 0.75) / 2;
        G.castSfx('stomp', e.x, e.y);
        yield (i ? 0.5 : 0.75) / 2;
        G.setAnim(e, 6);
        let c = 0;
        const hit = yield* rush(e, a, 460, 275 + D.ph * 15, d => {
          a = G.turn(a, G.ai.aim(e), 0.25 * d);
          if ((c += d) > 0.13) {
            c = 0;
            G.castFx('dust', e.x, e.y + 26);
            G.castSfx('stomp', e.x, e.y);
          }
        });
        if (hit) {
          stomp(e, 9);
          G.pat('fan', {
            n: 7 + D.ph * 2,
            arc: 2.2,
            k: 'crimson_bead',
            x: e.x,
            y: e.y - 6,
            a: a + PI,
            s: 84,
            src: 'a broken rosary',
          });
        }
        G.setAnim(e, 5);
        yield i === n - 1 ? 1.25 : 0.4;
      }
      G.setAnim(e, 0);
    };
    const kInhale = function* (e) {
      const D = e.data;
      const A = area(e);
      let t = nearest(e);
      if (G.dist(e.x, e.y, t.x, t.y) > 190) yield* lurch(e, t.x, t.y, 4);
      e.aux2 = G.r2(G.ai.aim(e));
      G.setAnim(e, 8);
      G.castSfx('door', e.x, e.y);
      const dur = 2.6 + D.ph * 0.3;
      const id = put('gulp', {
        eid: e.id,
        r: 215,
        arc: 1.05 + D.ph * 0.12,
        s: 84 + D.ph * 5,
        wait: 0.75,
        life: 0.75 + dur,
      });
      G.castSfx('wind', e.x, e.y);
      let u = 0;
      let cd = 0;
      let d = DT;
      let got = 0;
      for (; u < 0.75 + dur && !got; u += d) {
        e.aux2 = G.r2(G.turn(e.aux2, G.ai.aim(e), (u < 0.75 ? 1.4 : 0.5 + 0.12 * D.ph) * d));
        if (u > 0.75 && (cd -= d) < 0) {
          for (const p of live()) {
            if (G.dist(p.x, p.y, e.x, e.y) < 25) {
              cd = 0.3;
              got = yield* grab(e, {
                p,
                x: e.x,
                y: e.y - 3,
                r: 32,
                secs: 1.6,
                ox: -10,
                oy: 4,
                src: 'the inside of the box',
                hint: 'SHUT IN! Hit it to break free',
                vx: cos(e.aux2) * 330,
                vy: sin(e.aux2) * 330,
                caught: () => {
                  unput(id);
                  G.setAnim(e, 7);
                  G.castSfx('door', e.x, e.y);
                },
              });
              if (got) break;
            }
          }
        }
        d = (yield 0) || DT;
      }
      unput(id);
      G.setAnim(e, 5);
      G.castSfx('steam', e.x, e.y);
      yield 1.3;
      G.setAnim(e, 0);
    };
    const kGate = function* (e) {
      const D = e.data;
      const A = area(e);
      const n = 2 + D.ph;
      const box = [A.x0, A.y0, A.x1, A.y1];
      G.setAnim(e, 3);
      G.castSfx('bell', e.x, e.y);
      yield 0.4;
      let d0 = G.R.pick([1, -1]);
      for (let i = 0; i < n; i++) {
        const v = D.ph > 0 && i % 2 === 1;
        const L = v ? A.w : A.h;
        const gap = 58 - D.ph * 4;
        put('bars', {
          v: v ? 1 : 0,
          d: d0,
          A: box,
          s: v ? 58 : 82,
          mid: (v ? A.cx : A.cy) + G.R.range(-0.12, 0.12) * L,
          amp: L * (0.16 + 0.04 * D.ph),
          f: 0.9,
          p: G.R.range(0, 6),
          gap,
          wait: 0.9,
          life: 0.9 + (v ? A.h / 58 : A.w / 82),
          src: 'a falling gate',
        });
        G.castSfx('gear', e.x, e.y);
        yield* trot(e, 1.75 - 0.15 * D.ph, 74);
        d0 = -d0;
      }
      yield* trot(e, 1.4, 70);
    };
    const kKneel = function* (e) {
      const D = e.data;
      const A = area(e);
      const n = 2 + (D.ph > 0);
      for (let i = 0; i < n; i++) {
        const t = someone(e);
        G.setAnim(e, 3);
        yield 0.28;
        G.setAnim(e, 4);
        G.castSfx('dash', e.x, e.y);
        e.flags |= HID;
        yield* during(e, 0.6, (e, d) => {
          const [x, y] = inA(A, t.x, t.y - 14, 30);
          const k = min(1, d * 6.5);
          e.x += (x - e.x) * k;
          e.y += (y - e.y) * k;
        });
        G.strike({
          team: 'e',
          shape: 'circle',
          x: e.x,
          y: e.y + 16,
          r: 42,
          delay: 0.5,
          style: 'blast',
          color: C.g2,
          src: 'the Burning Saint',
          sfx: 'stomp',
        });
        const { x, y } = e;
        for (let k = 0; k < 1 + D.ph; k++) {
          G.strike({
            team: 'e',
            shape: 'ring',
            x,
            y: y + 16,
            r: 78 + k * 38,
            r2: 50 + k * 38,
            delay: 0.95 + k * 0.36,
            active: 0.14,
            style: 'shock',
            color: C.g2,
            quiet: 1,
            src: 'the Confessor',
          });
        }
        yield 0.5;
        e.flags &= ~HID;
        G.setAnim(e, 5);
        stomp(e, 10);
        yield 0.42 + D.ph * 0.36;
      }
      yield 0.8;
      G.setAnim(e, 0);
    };
    const kFlail = function* (e) {
      const D = e.data;
      for (let i = 0; i < 1 + (D.ph > 0); i++) {
        const w = (G.R.chance(0.5) ? 1 : -1) * (2.5 + 0.25 * D.ph);
        const a = G.ai.aim(e) - Math.sign(w) * 1.1;
        const dur = (i ? 4.4 : 7.4) / abs(w);
        G.setAnim(e, 3);
        put('flail', {
          eid: e.id,
          a,
          w,
          len: 142,
          miss: [88, 75, 101][D.ph],
          wait: 0.85,
          dur,
          life: 0.9 + dur,
          src: 'a rosary',
        });
        G.castSfx('gear', e.x, e.y);
        yield 0.85;
        G.setAnim(e, 2);
        G.castSfx('wind', e.x, e.y);
        yield* during(e, dur, (e, d) => {
          if (G.ai.dist(e) > 60) G.ai.chase(e, d, 46 + D.ph * 6);
        });
        const b = a + w * dur;
        for (const o of [-0.3, 0, 0.3]) {
          G.pat('line', {
            n: 5,
            k: 'crimson_bead',
            x: e.x + cos(b) * 60,
            y: e.y + sin(b) * 60,
            a: b + Math.sign(w) * 1.2 + o,
            s: 90,
            s2: 150,
            src: 'a broken rosary',
          });
        }
        yield 0.35;
      }
      G.setAnim(e, 5);
      yield 0.9;
      G.setAnim(e, 0);
    };
    const ask = function* (e) {
      const A = area(e);
      const D = e.data;
      yield* lurch(e, A.cx, max(A.y0 + 62, A.cy - 62), 9);
      if (!D.qs || !D.qs.length) D.qs = G.R.shuffle(QUEST.map((_, i) => i));
      const { q, a } = QUEST[D.qs.pop()]();
      const dx = min(92, A.w * 0.26);
      const y = A.cy + 34;
      const side = G.R.chance(0.5) ? 1 : -1;
      G.setAnim(e, 1);
      G.castSfx('bell', e.x, e.y);
      G.castFx('f4_say', A.cx, y, { id: 0, txt: q, life: ASK });
      e.aux = (a ? -1 : 1) * side;
      const Y = G.addObj('crimson_panel', A.cx - dx * side, y, { v: 1 }, e.room);
      const Z = G.addObj('crimson_panel', A.cx + dx * side, y, { v: 0 }, e.room);
      const right = a ? Y : Z;
      const wrong = a ? Z : Y;
      for (let i = 0; i < ASK - 1; i++) {
        yield* during(e, 1, (e, d, u) => {
          e.x = A.cx + sin((i + u) * 1.3) * 26;
        });
        G.castSfx('clink', e.x, e.y);
      }
      yield 1;
      e.aux = 0;
      const L = live();
      const t = L.filter(p => onPanel(p, right)).length;
      const l = L.filter(p => onPanel(p, wrong)).length;
      G.setObj(right, { r: 1 });
      G.setObj(wrong, { r: -1 });
      G.start(
        (function* () {
          yield 1.1;
          G.delObj(right);
          G.delObj(wrong);
        })(),
      );
      if (t > l) {
        G.castSfx('solve', e.x, e.y);
        stagger.crimson_confessor(e, 3.4);
        yield 0;
        return;
      }
      if (!l) {
        yield 0.8;
        return;
      }
      G.castSfx('wrong', e.x, e.y);
      for (const p of live()) pool(p.x, p.y, 30, 0.9, 2.4);
      yield 0.5;
      yield* kGallop(e);
      yield* kFlail(e);
    };
    boss('crimson_confessor', {
      name: 'The Confessor',
      title: 'Who Already Knows',
      hp: 1200,
      speed: 40,
      r: 20,
      color: C.g2,
      sh: 30,
      zoff: 20,
      sayY: 62,
      drawHidden: true,
      reset(e) {
        e.aux = 0;
        clearPanels();
      },
      *prowl(e, t) {
        yield* trot(e, t + 0.2, 88);
      },
      end: clearPanels,
      draw(c, e, o) {
        const A = e.anim;
        const st = A === 9;
        const run = A === 6;
        const mv = A === 2 || run;
        const sp = run ? 17 : 10;
        const up = A === 4 ? sin(min(1, e.at / 1.1) * PI) * 74 : 0;
        const y = e.y - up;
        const open = st || A === 8;
        const rock = st
          ? 0.07 + sin(e.at * 2.4) * 0.02
          : A === 7
            ? sin(e.at * 38) * 0.07
            : A === 3
              ? -e.face * min(0.2, e.at * 0.5)
              : run
                ? e.face * 0.12 + sin(e.t * sp) * 0.06
                : mv
                  ? sin(e.t * sp) * 0.05
                  : A === 5
                    ? sin(e.at * 3) * 0.03
                    : 0;
        const l = e.aux || 0;
        if (up > 2) G.pen(c).ell(e.x, e.y + 30, 24 - up * 0.1, 8, 'rgba(0,0,0,.4)');
        G.glow(c, e.x + 30, y - 22, 40, '#ff9a3a', 0.4);
        G.draw(
          c,
          'crimson_booth',
          (open ? 8 : A === 1 || A === 3 || run ? 4 : 0) + (mv || A === 3 ? floor(e.t * (run ? 13 : 7)) % 4 : 0),
          e.x,
          y - (mv ? abs(sin(e.t * sp)) * (run ? 6 : 3) : 0) + (A === 5 ? 3 : 0),
          { flash: o.flash, rot: rock, sx: 1 + up * 0.003, sy: A === 5 && e.at < 0.15 ? 0.86 : 1 },
        );
        if (A === 8) {
          G.glow(c, e.x - 10, y - 8, 30, '#ff5a3a', 0.5 + 0.2 * sin(e.t * 20));
        }
        const X = e.x + 26;
        const Y = y - 14 + (st ? 5 : 0);
        G.draw(c, 'crimson_sconce', 0, X, Y, { flash: o.flash });
        G.draw(c, 'crimson_fire', e.t * 9, X + 5 + l * 2, Y - 10, {
          rot: l * 0.8 + sin(e.t * 5) * 0.08,
          sx: A === 1 ? 1.35 : st ? 0.7 : 1,
        });
        if (l && G.frame % 4 === 0) {
          G.part({ x: X + 6 + l * 5, y: Y - 16, vx: l * 30, vy: -10, life: 0.7, col: C.amb });
        }
        if (st && G.frame % 14 === 0) {
          G.part({ x: e.x - 10, y: y - 26, vy: -10, life: 1.2, col: '#e8d8d0', size: 2 });
        }
        dizzy(c, e, 64);
      },
      *intro(e) {
        G.castFx('f4_cam', e.x, e.y, { t: 3.2 });
        yield 0.5;
        for (let i = 0; i < 3; i++) {
          G.castSfx('stomp', e.x, e.y);
          G.castFx('f4_shake', e.x, e.y, { n: 5 });
          yield 0.45;
        }
        G.setAnim(e, 1);
        G.castSfx('bossRoar', e.x, e.y);
        G.castFx('f4_burst', e.x, e.y - 20, { n: 30, cols: [C.amb, C.g2, C.r2], sp: 110, size: 2 });
        yield 1.1;
        G.setAnim(e, 0);
      },
      *shift(e, p) {
        clearPanels();
        G.setAnim(e, 3);
        G.castSfx('bossRoar', e.x, e.y);
        G.castFx('f4_shake', e.x, e.y, { n: 9 });
        yield 0.9;
        G.castFx('f4_ring', e.x, e.y, { b: 180, col: p === 1 ? C.r3 : C.g2, size: 4, life: 0.7 });
        const A = area(e);
        yield* lurch(e, A.cx, A.cy - 30, 8);
        yield* ask(e);
      },
      phases: [
        [kGallop, kFlail, kKneel, kInhale],
        [kGallop, kGate, kInhale, kKneel, kFlail],
        [
          function* (e) {
            yield* kKneel(e);
            yield* kGallop(e);
          },
          kGate,
          kInhale,
          kFlail,
          kGallop,
        ],
      ],
    });
  }
  // ====================================================================== PRISM DREAM
  {
    const Q = {
      a: '#6f66b8',
      b: '#8078c6',
      c: '#938cd6',
      d: '#aaa4e6',
      k: '#2e2468',
      k2: '#443888',
      pk: '#ff9ad8',
      pk2: '#ffd0f0',
      cy: '#7ae4ff',
      cy2: '#d4fbff',
      mi: '#8affd0',
      ye: '#fff0a0',
      vi: '#b48aff',
      hot: '#ff4aa0',
    };
    const RAIN = ['#ff7ab8', '#ffb87a', '#fff07a', '#8affb0', '#7ad8ff', '#b48aff'];
    // ---------- bullets
    kind(
      'crystal_w',
      11,
      11,
      2,
      (px, f) => {
        poly(
          px.x,
          [
            [5.5, 0],
            [11, 9],
            [0, 9],
          ],
          '#ff8ad0',
        );
        poly(
          px.x,
          [
            [5.5, 1.5],
            [9, 8.5],
            [2, 8.5],
          ],
          '#fff',
        );
        px(4, 6, 3, 1, f ? '#7ae4ff' : '#fff07a');
      },
      { r: 3.2, spin: 6 },
    );
    [
      ['r', '#f0184a', '#ff90a8'],
      ['g', '#0f9a3c', '#8affa8'],
      ['b', '#1d4af0', '#9ac8ff'],
    ].forEach(([n, a, b]) =>
      kind(
        'crystal_' + n,
        11,
        7,
        1,
        px => {
          poly(
            px.x,
            [
              [0, 3.5],
              [4, 0],
              [11, 3.5],
              [4, 7],
            ],
            a,
          );
          px(2, 2, 6, 3, b);
          px(4, 3, 5, 1, '#fff');
          px(4, 2, 3, 1, '#fff');
        },
        { r: 2.7, orient: true },
      ),
    );
    kind(
      'crystal_bub',
      13,
      13,
      2,
      (px, f) => {
        px.disc(6.5, 6.5, 6, '#e0308a');
        px.disc(6.5, 6.5, 5, '#ff8ac8');
        px.disc(6.5, 6.5, 3.6 + f * 0.3, '#ffd0ec');
        px(3, 3, 3, 2, '#fff');
        px(9, 8, 1, 2, '#fff');
      },
      { r: 4.4 },
    );
    kind(
      'crystal_petal',
      9,
      7,
      2,
      (px, f) => {
        px.ell(4.5, 3.5, 4, 3, '#e8308a');
        px.ell(5, 3.5, 3, 2 - f * 0.3, '#ffa8d8');
        px(5, 3, 2, 1, '#fff');
      },
      { r: 2.6, orient: true },
    );
    // ---------- tiles
    paint(
      'crystal_floor',
      16,
      16,
      10,
      (px, f) => {
        px(0, 0, 16, 16, Q.b);
        poly(
          px.x,
          [
            [0, 0],
            [16, 0],
            [0, 16],
          ],
          '#8780cc',
        );
        for (let i = 0; i < 16; i++) px(15 - i, i, 1, 1, '#9a93da');
        px(0, 0, 16, 1, '#a099e0');
        px(0, 0, 1, 16, '#a099e0');
        px(15, 1, 1, 15, '#746cbc');
        px(1, 15, 15, 1, '#746cbc');
        if (f === 5) {
          px(0, 0, 5, 1, Q.pk);
          px(0, 0, 1, 4, Q.cy);
        }
        if (f === 6) {
          px(4, 4, 1, 1, '#fff');
          px(3, 4, 3, 1, Q.d);
          px(4, 3, 1, 3, Q.d);
          px(4, 4, 1, 1, '#fff');
        }
        if (f === 7) {
          px(9, 10, 3, 1, '#746cbc');
          px(11, 11, 1, 2, '#746cbc');
        }
        if (f === 8) {
          poly(
            px.x,
            [
              [8, 4],
              [12, 8],
              [8, 12],
              [4, 8],
            ],
            '#8f88d2',
          );
        }
        if (f === 9) {
          px(11, 15, 5, 1, Q.mi);
          px(15, 11, 1, 5, Q.vi);
        }
      },
      TILE,
    );
    paint(
      'crystal_top',
      16,
      16,
      7,
      (px, f) => {
        px(0, 0, 16, 16, '#3a2e7c');
        poly(
          px.x,
          f % 2
            ? [
                [0, 0],
                [10, 0],
                [4, 12],
                [0, 14],
              ]
            : [
                [16, 0],
                [6, 0],
                [12, 10],
                [16, 16],
              ],
          '#443690',
        );
        poly(
          px.x,
          f % 2
            ? [
                [10, 0],
                [16, 4],
                [12, 9],
              ]
            : [
                [0, 6],
                [6, 12],
                [0, 16],
              ],
          '#32276c',
        );
        if (f === 6) {
          px(8, 7, 1, 3, Q.cy);
          px(7, 8, 3, 1, Q.cy);
          px(8, 8, 1, 1, '#fff');
        }
        if (f === 5) px(5, 10, 1, 1, Q.pk);
      },
      TILE,
    );
    paint(
      'crystal_face',
      16,
      16,
      8,
      (px, f) => {
        px(0, 0, 16, 16, '#5a48b4');
        const X = [
          [0, 5, 0],
          [5, 6, 1],
          [11, 5, 2],
        ];
        const pal = [
          [
            ['#c878d8', '#f0a8ea', '#8a50b8'],
            ['#6aa8f0', '#a8e4ff', '#4a68c8'],
            ['#a888f0', '#d0c0ff', '#7058c8'],
          ],
          [
            ['#6aa8f0', '#a8e4ff', '#4a68c8'],
            ['#a888f0', '#d0c0ff', '#7058c8'],
            ['#f088b8', '#ffc8e0', '#b8508c'],
          ],
          [
            ['#58c8c0', '#b0fff0', '#3888a8'],
            ['#f088b8', '#ffc8e0', '#b8508c'],
            ['#6aa8f0', '#a8e4ff', '#4a68c8'],
          ],
        ][f % 3];
        X.forEach(([x, w, i]) => {
          const t = [2, 0, 3][(i + f) % 3];
          const [m, l, d] = pal[i];
          px(x, t, w, 16 - t, m);
          px(x, t, 2, 16 - t, l);
          px(x + w - 1, t, 1, 16 - t, d);
          px(x + 1, t, w - 2, 1, '#fff');
          px(x + 1, t + 2, 1, 4, '#fff');
        });
        px(0, 14, 16, 2, '#4a3a98');
        px(0, 13, 16, 1, 'rgba(40,20,90,.35)');
        if (f === 5) {
          px.ell(8, 8, 4, 5, '#fff');
          px.ell(8, 8, 3, 4, '#bfeaff');
          px.line(6, 9, 9, 6, '#fff');
        }
        if (f === 7) {
          poly(
            px.x,
            [
              [8, 2],
              [13, 8],
              [8, 14],
              [3, 8],
            ],
            '#fff',
          );
          poly(
            px.x,
            [
              [8, 4],
              [11, 8],
              [8, 12],
              [5, 8],
            ],
            Q.pk,
          );
          px(7, 6, 1, 3, '#fff');
        }
      },
      TILE,
    );
    paint(
      'crystal_low',
      16,
      16,
      3,
      (px, f) => {
        px.ell(8, 13, 7, 2, 'rgba(40,20,90,.35)');
        const c = [
          [Q.pk, '#ffe0f4', '#c858a8'],
          [Q.cy, '#e8fdff', '#4a98d0'],
          [Q.vi, '#e4d4ff', '#7a50c8'],
        ][f];
        for (const [x, y, w, h] of [
          [2, 6, 4, 8],
          [10, 5, 4, 9],
          [5, 2, 6, 12],
        ]) {
          poly(
            px.x,
            [
              [x, y + 3],
              [x + w / 2, y],
              [x + w, y + 3],
              [x + w, y + h],
              [x, y + h],
            ],
            c[0],
          );
          px(x, y + 3, max(1, w / 3), h - 3, c[1]);
          px(x + w - 1, y + 3, 1, h - 3, c[2]);
        }
        px(7, 5, 1, 4, '#fff');
      },
      TILE,
    );
    paint('crystal_burst', 16, 16, 3, (px, f, x) => x.drawImage(G.sprites.crystal_low.frames[f], 0, 0), { oy: 16 });
    paint(
      'crystal_crack',
      16,
      16,
      1,
      px => {
        for (const [a, b, c, d] of [
          [8, 1, 6, 6],
          [6, 6, 10, 9],
          [10, 9, 7, 14],
          [6, 6, 2, 8],
          [10, 9, 14, 7],
        ]) {
          px.line(a, b, c, d, '#241858');
          px.line(a + 1, b, c + 1, d, '#fff');
        }
      },
      TILE,
    );
    paint(
      'crystal_door',
      16,
      16,
      1,
      px => {
        px(0, 0, 16, 16, '#4a3a98');
        poly(
          px.x,
          [
            [8, 0],
            [16, 8],
            [8, 16],
            [0, 8],
          ],
          '#ff7ac8',
        );
        poly(
          px.x,
          [
            [8, 0],
            [8, 16],
            [0, 8],
          ],
          '#ffb8e4',
        );
        poly(
          px.x,
          [
            [8, 4],
            [12, 8],
            [8, 12],
            [4, 8],
          ],
          '#fff',
        );
        px(0, 0, 16, 1, Q.cy);
        px(0, 15, 16, 1, Q.cy);
      },
      TILE,
    );
    paint(
      'crystal_haz',
      16,
      16,
      4,
      (px, f) => {
        px(0, 0, 16, 16, '#6a5ab4');
        px(0, 0, 16, 1, '#5a4aa0');
        px(0, 0, 1, 16, '#5a4aa0');
        const h = [1, 3, 11, 6][f];
        for (const [x, y, c] of [
          [4, 7, 0],
          [11, 6, 1],
          [8, 11, 2],
          [3, 14, 1],
          [13, 14, 0],
        ]) {
          const H = min(h, y + (f > 1 ? 2 : 0));
          px(x - 1, y - 1, 3, 2, '#483888');
          if (h < 2) {
            px(x, y - 1, 1, 1, '#ff8ad0');
            continue;
          }
          poly(
            px.x,
            [
              [x - 2, y + 1],
              [x + 0.5, y - H],
              [x + 3, y + 1],
            ],
            ['#ff4aa0', '#e83ac8', '#ff6a8a'][c],
          );
          px(x - 1, y - floor(H * 0.4), 1, ceil(H * 0.4) + 1, '#ffd0ec');
          px(x, y - H + 1, 1, 2, '#fff');
        }
      },
      TILE,
    );
    paint(
      'crystal_spec',
      16,
      16,
      1,
      px => {
        px(0, 0, 16, 16, '#a8d4f4');
        poly(
          px.x,
          [
            [0, 0],
            [16, 0],
            [0, 16],
          ],
          '#bce2fa',
        );
        px.line(3, 9, 9, 3, '#eefcff');
        px.line(4, 10, 11, 3, '#eefcff');
        px.line(10, 13, 13, 10, '#d8f4ff');
      },
      TILE,
    );
    const qDecor = deco4('crystal_dec', [
      px => {
        poly(
          px.x,
          [
            [4, 12],
            [6, 6],
            [8, 12],
          ],
          Q.pk,
        );
        px(5, 9, 1, 3, '#ffe0f4');
        poly(
          px.x,
          [
            [8, 12],
            [10, 8],
            [12, 12],
          ],
          Q.cy,
        );
        px(9, 10, 1, 2, '#fff');
        px(3, 12, 10, 1, '#5a50a4');
      },
      px => {
        for (let i = 0; i < 5; i++) {
          px.disc(8 + cos((i * TAU) / 5) * 3, 8 + sin((i * TAU) / 5) * 3, 1.8, i % 2 ? '#d4a8ff' : '#ffc0e8');
        }
        px(7, 7, 2, 2, Q.ye);
      },
      px => {
        px(4, 5, 1, 1, '#fff');
        px(11, 9, 1, 1, '#fff');
        px(10, 9, 3, 1, Q.cy2);
        px(11, 8, 1, 3, Q.cy2);
        px(6, 12, 1, 1, Q.pk2);
      },
      px => {
        oval(px, 8, 8, 5, 5, '#a8f0ff');
        oval(px, 8, 8, 3, 3, '#ffb8e4');
        px(6, 5, 2, 1, '#fff');
      },
      px => {
        px.ell(8, 9, 6, 3, '#b8b0ee');
        px.ell(6, 7, 3, 2.6, '#cfc8fa');
        px.ell(10, 7, 3, 2, '#cfc8fa');
        px(5, 6, 2, 1, '#eee8ff');
      },
    ]);
    const dream = wrapCanvas(256, (x, n) => {
      const R = G.rng('dream');
      const px = G.pen(x);
      const rows = [
        '#ffb8d8',
        '#ffc4d8',
        '#ffd0dc',
        '#f4c8ec',
        '#dcbcf6',
        '#c4b8fa',
        '#b0c8fc',
        '#a4dcfc',
        '#b0c8fc',
        '#c4b8fa',
        '#dcbcf6',
        '#f4c8ec',
      ];
      for (let y = 0; y < n; y++) {
        for (let k = 0; k < 1; k++) {
          const i = (y / n) * rows.length;
          const fr = i % 1;
          const dith = y % 4 < fr * 4 ? 1 : 0;
          px(0, y, n, 1, rows[(floor(i) + dith) % rows.length]);
        }
      }
    });
    const clouds = wrapCanvas(256, (x, n) => {
      const R = G.rng('clouds');
      const px = G.pen(x);
      for (let i = 0; i < 13; i++) {
        const cx = R.i(0, n);
        const cy = R.i(16, n - 24);
        const w = R.i(14, 30);
        for (const o of [-n, 0, n]) {
          px.ell(cx + o, cy + 4, w, 6, '#c8a8f0');
          for (let k = -2; k < 3; k++) {
            px.disc(cx + o + k * w * 0.32, cy - (2 - abs(k)) * 3, 8 - abs(k) * 1.5, '#f0dcff');
          }
          px.ell(cx + o, cy + 2, w - 2, 5, '#f0dcff');
          for (let k = -1; k < 2; k++) px.disc(cx + o + k * w * 0.3 - 2, cy - 5 + abs(k) * 3, 5, '#fff');
        }
      }
      for (let i = 0; i < 24; i++) {
        const a = R.i(3, n - 4);
        const b = R.i(3, n - 4);
        px(a - 1, b, 3, 1, '#fff');
        px(a, b - 1, 1, 3, '#fff');
      }
    });
    const qLip = G.canvas(16, 24);
    {
      const px = G.pen(qLip.getContext('2d'));
      px(0, 0, 16, 5, '#6a5ab8');
      px(0, 0, 16, 1, '#fff');
      px(0, 1, 16, 1, Q.pk);
      for (let i = 0; i < 4; i++) px(1 + i * 4, 2, 2, 3 + (i % 2), '#8a7ad8');
      px(0, 5, 16, 2, 'rgba(80,40,140,.3)');
      px(0, 8, 16, 16, Q.cy2);
    }
    // ---------- shardbloom (HAZ): sprouts half a second after anyone steps on it; each machine times its own players
    const bloom = new Map();
    G.on('floor', () => bloom.clear());
    const bT = i => {
      const t = bloom.get(i);
      return t == null ? 9 : G.time - t;
    };
    // ---------- props
    paint(
      'crystal_cluster',
      22,
      24,
      1,
      px => {
        px.ell(11, 21, 10, 2, '#4a3a98');
        for (const [x, y, w, h, c, l, d] of [
          [2, 10, 5, 11, '#7ae4ff', '#e4fcff', '#4a90d0'],
          [15, 8, 5, 13, '#b48aff', '#e8dcff', '#7850c8'],
          [7, 1, 8, 20, '#ff9ad8', '#ffe4f6', '#c858a8'],
          [4, 15, 4, 6, '#8affd0', '#e8fff6', '#48b890'],
        ]) {
          poly(
            px.x,
            [
              [x, y + 4],
              [x + w / 2, y],
              [x + w, y + 4],
              [x + w, y + h],
              [x, y + h],
            ],
            c,
          );
          px(x, y + 4, max(1, floor(w / 3)), h - 4, l);
          px(x + w - 1, y + 4, 1, h - 4, d);
        }
        px(9, 6, 1, 6, '#fff');
      },
      { oy: 17 },
    );
    paint(
      'crystal_chime',
      18,
      24,
      4,
      (px, f) => {
        px(2, 21, 14, 2, '#7850c8');
        px(2, 2, 2, 20, '#d0c0ff');
        px(14, 2, 2, 20, '#9a80e0');
        px(1, 1, 16, 2, '#fff');
        px(1, 2, 16, 1, '#b48aff');
        for (let i = 0; i < 4; i++) {
          const o = [0, 1, 0, -1][(f + i) % 4];
          px(5 + i * 2 + (i > 1 ? 1 : 0) + o, 4, 1, 11 - i * 2, RAIN[((i * 3) % 6) + (i > 1 ? 1 : 0)] || '#fff');
          px(5 + i * 2 + (i > 1 ? 1 : 0) + o, 4, 1, 2, '#fff');
        }
      },
      { oy: 17 },
    );
    paint(
      'crystal_lamp',
      14,
      20,
      3,
      (px, f) => {
        px(4, 17, 6, 2, '#7850c8');
        px(6, 11, 2, 7, '#e4d4ff');
        px.ell(7, 7, 6, 5, '#ff7ac0');
        px.ell(6.5, 6, 5, 4, '#ffb0dc');
        px.ell(5.5, 5, 2.5, 2, '#fff');
        px(3, 9, 8, 2, '#fff0a0');
        px(9, 5, 2, 2, '#fff');
        px(5 + f, 13, 1, 1, '#fff0a0');
      },
      { oy: 14 },
    );
    prop('crystal_cluster', {
      sprite: 'crystal_cluster',
      hp: 3,
      light: 44,
      cols: [Q.pk, Q.cy, '#fff', Q.vi],
      sfx: 'shatter',
      over: (c, q) => {
        const t = (q.t + q.id * 0.7) % 2.6;
        if (t < 0.3) {
          c.fillStyle = '#fff';
          c.fillRect(round(q.dx - 2), round(q.dy - 12), 1, 5);
          c.fillRect(round(q.dx - 4), round(q.dy - 10), 5, 1);
        }
      },
    });
    prop('crystal_chime', { sprite: 'crystal_chime', hp: 2, fps: 4, cols: RAIN, sfx: 'chime' });
    prop('crystal_lamp', {
      sprite: 'crystal_lamp',
      hp: 1,
      fps: 3,
      light: 50,
      cols: [Q.pk, Q.ye, '#fff'],
      sfx: 'shatter',
    });
    // ---------- enemies

    const drift = function* (e, t, lo, hi) {
      yield* during(e, t, (e, d, u) => {
        const p = 0.4 + 1.3 * max(0, sin(u * 5));
        G.ai.strafe(e, d, lo, hi, e.speed * p);
      });
    };
    enemy('crystal_jelly', {
      name: 'Veil Drifter',
      hp: 24,
      speed: 46,
      r: 8,
      cost: 2,
      fly: true,
      color: '#f0dcff',
      light: 24,
      sh: 12,
      draw(c, e, o) {
        G.draw(c, 'crystal_jelly', e.t * 5, e.x, e.y - 4 + sin(e.t * 5) * 2, o);
        if (e.anim) G.glow(c, e.x, e.y - 5, 20, '#ffffff', 0.5);
      },
      *brain(e) {
        yield* drift(e, G.R.range(1.4, 2.2), 50, 110);
        G.setAnim(e, 1);
        yield 0.5;
        const a = G.ai.aim(e);
        pat('refract', {
          x: e.x,
          y: e.y - 4,
          a,
          s: 92,
          life: 0.8,
          arc: 1.5,
          m: 1,
          s2: 66,
          src: 'a Veil Drifter',
          sfx: 'eshoot2',
        });
        G.setAnim(e, 0);
        yield 0.3;
      },
      onDeath(e) {
        G.castSfx('chime', e.x, e.y);
        for (let i = 0; i < 3; i++) {
          const k = G.spawnEnemy('crystal_jellet', e.x + cos(i * 2.1) * 9, e.y + sin(i * 2.1) * 9, {
            room: e.room,
            owner: e.id,
          });
          if (k) {
            k.aux = i;
            k.spawnT = 0.35;
            k.kbx = cos(i * 2.1) * 150;
            k.kby = sin(i * 2.1) * 150;
          }
        }
      },
    });
    enemy('crystal_jellet', {
      name: 'Lesser Drifter',
      hp: 6,
      speed: 62,
      r: 5,
      cost: 1,
      fly: true,
      color: '#ffffff',
      sh: 8,
      draw(c, e, o) {
        G.draw(c, 'crystal_jellet' + (e.aux | 0), e.t * 7, e.x, e.y - 3 + sin(e.t * 7) * 2, { ...o, sx: 0.65 });
      },
      *brain(e) {
        yield* drift(e, G.R.range(0.8, 1.6), 30, 90);
        G.shoot({
          k: RGB[e.aux | 0],
          x: e.x,
          y: e.y - 3,
          a: G.ai.aim(e),
          s: 82,
          src: 'a Lesser Drifter',
          sfx: 'eshoot',
        });
      },
    });

    enemy('crystal_prismite', {
      name: 'Prism Crawler',
      hp: 26,
      speed: 52,
      r: 8,
      cost: 2,
      color: '#dff6ff',
      light: 20,
      draw(c, e, o) {
        const j = e.anim === 1 ? abs(sin(min(1, e.at / 0.5) * PI)) * 12 : 0;
        G.draw(
          c,
          'crystal_prismite',
          e.anim === 2 ? 3 : j > 2 ? 2 : (e.t * 3) % 2,
          e.x + (e.anim === 2 ? sin(e.at * 50) : 0),
          e.y - j,
          o,
        );
        if (e.anim === 2) {
          for (let i = 0; i < 3; i++) {
            const a = e.at * 7 + i * 2.1;
            const r = 18 - e.at * 18;
            c.fillStyle = ['#ff3a6a', '#2ae07a', '#3a8aff'][i];
            G.dot(c, round(e.x + cos(a) * r), round(e.y - 4 + sin(a) * r), 3);
          }
        }
      },
      *brain(e) {
        for (let i = 0; i < 3; i++) {
          G.setAnim(e, 1);
          G.castSfx('step', e.x, e.y);
          yield* during(e, 0.5, (e, d) => G.ai.strafe(e, d, 80, 130, e.speed * 1.4));
          G.setAnim(e, 0);
          yield 0.25;
        }
        G.setAnim(e, 2);
        yield 0.6;
        const a = G.ai.aim(e, 0.2);
        const D = G.clamp(G.ai.dist(e) * 0.6, 40, 90);
        pat('refract', {
          x: e.x,
          y: e.y - 4,
          a,
          s: 125,
          life: D / 125,
          arc: 1.25,
          m: 3,
          s2: 72,
          src: 'a Prism Crawler',
          sfx: 'ice',
        });
        G.setAnim(e, 0);
        yield 0.5;
      },
    });
    /** looking-glass: a tarnished hand mirror; the face in it is pale, hollow-eyed and grinning too wide, and it screams when it strikes */

    enemy('crystal_glass', {
      name: 'False Mirror',
      hp: 36,
      speed: 38,
      r: 9,
      cost: 3,
      fly: true,
      color: Q.pk,
      light: 24,
      sh: 10,
      draw(c, e, o) {
        G.draw(c, 'crystal_glass', e.anim === 1 ? 2 : (e.t * 2) % 2, e.x, e.y - 3 + sin(e.t * 2.2) * 2, o);
        if (e.anim === 1) {
          G.glow(c, e.x, e.y - 8, 26, '#ffffff', 0.4);
          const k = (e.at * 2) % 1;
          c.strokeStyle = '#fff';
          c.globalAlpha = 1 - k;
          c.beginPath();
          c.arc(e.x, e.y - 8, 10 + k * 12, 0, TAU);
          c.stroke();
          c.globalAlpha = 1;
        } else if (e.anim === 2 && G.frame % 3 === 0) {
          G.fx('f4_in', e.x, e.y - 8, { n: 1, r: 26, cols: ['#fff'] });
        }
      },
      onHurt(e, dmg, pid, ang) {
        if (e.anim !== 1) return;
        if (!(e.data.rt > G.time)) {
          e.data.rt = G.time + 0.2;
          G.castSfx('reflect', e.x, e.y);
          G.pat('fan', {
            n: 2,
            arc: 0.3,
            k: 'crystal_b',
            x: e.x - cos(ang) * 8,
            y: e.y - 5 - sin(ang) * 8,
            a: ang + PI,
            s: 98,
            src: 'your own reflection',
          });
          G.castSfx('clink', e.x, e.y);
        }
        return dmg * 0.1;
      },
      *brain(e) {
        yield* during(e, G.R.range(1.5, 2.2), (e, d) => G.ai.strafe(e, d, 70, 120));
        G.pat('fan', {
          n: 5,
          arc: 1.1,
          k: 'crystal_petal',
          x: e.x,
          y: e.y - 5,
          a: G.ai.aim(e),
          s: 76,
          src: 'a False Mirror',
          sfx: 'eshoot',
        });
        yield 0.5;
        G.setAnim(e, 2);
        yield 0.55;
        G.setAnim(e, 1);
        yield* during(e, 1.7, (e, d) => G.ai.chase(e, d, e.speed * 0.8));
        G.setAnim(e, 0);
        yield 0.3;
      },
    });
    /** hobbydream: a carousel horse gone wrong, cracked porcelain on a tarnished pole; a hollow eye, bared teeth and stained-glass mane */

    enemy('crystal_hobby', {
      name: 'Nightmare',
      hp: 60,
      speed: 40,
      r: 12,
      cost: 4,
      heavy: true,
      color: '#e0d4ff',
      light: 28,
      draw(c, e, o) {
        const b = e.anim === 2 ? abs(sin(e.at * 14)) * 6 : sin(e.t * 4) * 2 + 2;
        G.draw(
          c,
          'crystal_hobby',
          (e.t * (e.anim === 2 ? 14 : 5)) % 4,
          e.x + (e.anim === 1 ? sin(e.at * 45) : 0),
          e.y - b,
          { ...o, rot: e.anim === 1 ? -0.22 * e.face : e.anim === 3 ? 0.15 : 0 },
        );
        if (e.anim === 2 && G.frame % 2) {
          G.part({ x: e.x + rf(-5, 5), y: e.y + rf(-9, 5), life: 0.5, col: RAIN[(G.frame >> 1) % 6], size: 3 });
        }
      },
      *brain(e) {
        yield* during(e, G.R.range(1.2, 1.8), (e, d) => G.ai.strafe(e, d, 70, 120));
        let a = G.ai.aim(e);
        for (let i = 0; i < 3; i++) {
          e.face = cos(a) > 0 ? 1 : -1;
          let L = 0;
          let x = e.x;
          let y = e.y;
          while (L < 300 && !G.blocked(x, y, 7, true)) {
            x += cos(a) * 6;
            y += sin(a) * 6;
            L += 6;
          }
          G.setAnim(e, 1);
          G.strike({
            team: 'e',
            shape: 'line',
            x: e.x,
            y: e.y,
            ang: a,
            len: L + 8,
            w: 18,
            delay: i ? 0.5 : 0.7,
            active: 0.1,
            dmg: 0,
            style: 'slash',
          });
          if (!i) G.castSfx('chime', e.x, e.y);
          yield i ? 0.5 : 0.7;
          G.setAnim(e, 2);
          let u = 0;
          let d = DT;
          let c = 0;
          let hit = false;
          while (u < 1.4 && !hit) {
            hit = G.ai.go(e, a, 240, d);
            u += d;
            if ((c += d) > 0.12) {
              c = 0;
              G.shoot({
                k: RGB[floor(u * 8) % 3],
                x: e.x,
                y: e.y,
                a: a + ((floor(u * 8) % 2 ? 1 : -1) * PI) / 2,
                s: 1,
                acc: 45,
                max: 70,
                delay: 0.55,
                src: 'a Nightmare',
              });
            }
            d = yield 0;
          }
          G.castSfx('stomp', e.x, e.y);
          G.castFx('f4_shake', e.x, e.y, { n: 3 });
          a = G.ai.aim(e);
        }
        G.setAnim(e, 3);
        yield 1.2;
        G.setAnim(e, 0);
      },
    });
    /** prism wasp: a glass-winged wasp, faceted and narrow-waisted; red compound eyes and a long stinger */

    enemy('crystal_bee', {
      name: 'Glass Hornet',
      hp: 21,
      speed: 50,
      r: 7,
      cost: 2,
      fly: true,
      color: '#ffb0dc',
      light: 20,
      sh: 13,
      draw(c, e, o) {
        G.draw(c, 'crystal_bee', e.t * 16, e.x, e.y - 6 + sin(e.t * 2.6) * 4, { ...o, rot: sin(e.t * 2.6) * 0.15 });
      },
      *brain(e) {
        yield* during(e, G.R.range(1.3, 2), (e, d, u) => {
          const t = G.ai.target(e);
          if (t) {
            G.ai.go(e, G.ang(e.x, e.y, t.x, t.y) + (G.ai.dist(e) < 80 ? 1.9 : 0.9) * sin(u * 2.6 + e.id), e.speed, d);
          }
        });
        const t = G.ai.target(e);
        G.setAnim(e, 1);
        if (t) {
          G.strike({
            team: 'e',
            shape: 'circle',
            x: t.x,
            y: t.y,
            r: 30,
            delay: 0.7,
            active: 3.2,
            dmg: 0,
            slowMul: 0.5,
            style: 'void',
            color: '#c88aff',
            quiet: 1,
            src: 'a droning song',
          });
        }
        G.castSfx('whisper', e.x, e.y);
        yield 0.8;
        for (let i = 0; i < 2; i++) {
          G.shoot({
            k: 'crystal_bub',
            x: e.x,
            y: e.y - 5,
            a: G.ai.aim(e) + (i ? 0.35 : -0.35),
            s: 62,
            acc: -10,
            min: 30,
            life: 1.7,
            end: 'ring5',
            src: 'a Glass Hornet',
            sfx: 'splash',
          });
          yield 0.25;
        }
        G.setAnim(e, 0);
        yield 0.4;
      },
    });
    // ---------- miniboss: The Grand Kaleidoscope

    enemy('crystal_kaleido', {
      name: 'The Shattered Eye',
      hp: 410,
      speed: 46,
      r: 18,
      cost: 8,
      fly: true,
      heavy: true,
      color: Q.pk,
      light: 60,
      barY: 14,
      sh: 20,
      sayY: 38,
      draw(c, e, o) {
        const y = e.y - 4 + sin(e.t * 2) * 2;
        G.draw(c, 'crystal_kalei', e.t * (e.anim ? 10 : 4), e.x, y, {
          flash: o.flash,
          rot: e.t * (e.anim === 2 ? 9 : 0.8),
        });
        const t = G.locals()[0];
        const a = t ? G.ang(e.x, y, t.x, t.y) : 0;
        c.fillStyle = '#120e1c';
        const X = round(e.x + cos(a) * 2);
        const Y = round(y + sin(a) * 2);
        G.dot(c, X - 3, Y - 3, 7);
        c.fillStyle = '#c8562e';
        G.dot(c, X - 1, Y - 2, 3);
        c.fillStyle = '#f0c078';
        c.fillRect(X - 1, Y - 2, 1, 2);
      },
      *brain(e) {
        if (!e.data.hi) {
          e.data.hi = 1;
          yield 1;
        }
        yield* during(e, 1.1, (e, d) => G.ai.strafe(e, d, 80, 130));
        const k = G.R.i(0, 2);
        G.setAnim(e, 1);
        yield 0.5;
        if (k === 0) {
          for (let i = 0; i < 3; i++) {
            pat('rose', {
              x: e.x,
              y: e.y,
              n: 6,
              m: 4,
              a: i * 0.26,
              s: 58,
              ds: 10,
              w: 0.5,
              open: 0.3,
              dt: 0.06,
              kinds: RGB,
              by: 1,
              src: 'the Shattered Eye',
              sfx: 'chime',
            });
            yield 1.1;
          }
        } else if (k === 1) {
          let a = G.ai.aim(e);
          G.setAnim(e, 2);
          G.castSfx('laserCharge', e.x, e.y);
          yield 0.3;
          let vx = cos(a);
          let vy = sin(a);
          let c = 0;
          yield* during(e, 3.6, (e, d) => {
            const x = e.x;
            const y = e.y;
            G.ai.go(e, Math.atan2(vy, vx), 150, d);
            if (abs(e.x - x) < abs(vx) * 60 * d) {
              vx = -vx;
              G.castSfx('clink', x, y);
            }
            if (abs(e.y - y) < abs(vy) * 60 * d) {
              vy = -vy;
              G.castSfx('clink', x, y);
            }
            if ((c -= d) < 0) {
              c = 0.42;
              G.pat('ring', {
                n: 6,
                k: 'crystal_petal',
                x: e.x,
                y: e.y,
                a: G.time,
                s: 58,
                src: 'the Shattered Eye',
                sfx: 'eshoot',
              });
            }
          });
        } else {
          for (let i = 0; i < 3; i++) {
            const a = G.ai.aim(e);
            for (let j = 0; j < 3; j++) {
              pat('refract', {
                x: e.x,
                y: e.y,
                a: a + (j - 1) * 0.7,
                s: 110,
                life: 0.7,
                arc: 1.1,
                m: 2,
                s2: 72,
                src: 'the Shattered Eye',
                sfx: j ? '' : 'ice',
              });
            }
            yield 0.95;
          }
        }
        G.setAnim(e, 0);
        yield 0.5;
      },
    });
    // ---------- BOSS: Oneira, the Dreaming Prism

    // She plays off her own reflections. BEAMS: she fires into a twin; the twin throws it out along the way it is FACING, in one ray, then three, and any
    // other twin it touches throws it on again. Twins turn to look at you, and every hit you land on one shoves its face along your shot.
    // COUNTER: get Oneira between a twin and where it is looking, and her own light comes back. Also: strike the true one in the hall of mirrors.

    paint(
      'crystal_pillar',
      14,
      34,
      1,
      px => {
        for (const [p, c] of [
          [
            [
              [7, 0],
              [1, 7],
              [1, 28],
              [7, 33],
            ],
            '#ffd0f0',
          ],
          [
            [
              [7, 0],
              [13, 7],
              [13, 28],
              [7, 33],
            ],
            '#e060b0',
          ],
          [
            [
              [7, 0],
              [4, 8],
              [4, 28],
              [7, 33],
              [10, 28],
              [10, 8],
            ],
            '#ff9ad8',
          ],
        ]) {
          poly(px.x, p, c);
        }
        px(4, 9, 1, 16, '#fff');
      },
      { oy: 24, outline: '#5a1a58' },
    );

    const twins = () => G.enemyList.filter(q => q.type === 'crystal_twin' && !q.dead).sort((a, b) => a.id - b.id);
    const RAYC = ['#ff3a6a', '#ffffff', '#3a8aff', '#2ae07a', '#ffd84a'];
    enemy('crystal_twin', {
      name: 'A Twin',
      hp: 9999,
      speed: 0,
      r: 12,
      cost: 9,
      fly: true,
      heavy: true,
      anchored: true,
      touch: 0,
      barY: 9000,
      color: '#8ad0ff',
      light: 40,
      sh: 22,
      immune: ['burn', 'poison', 'stun', 'slow'],
      draw(c, e, o) {
        const y = e.y + sin(e.t * 1.9 + e.id) * 2;
        const b = find('crystal_oneira');
        const hot = b && (b.anim === 5 || b.anim === 6 || b.anim === 7);
        G.glow(c, e.x, y - 6, hot ? 34 : 22, '#a8e4ff', hot ? 0.45 : 0.25);
        G.draw(c, 'crystal_twin', 0, e.x, y, o);
        const a = e.aux;
        G.draw(c, 'crystal_lens', 0, e.x + cos(a) * 19, y - 6 + sin(a) * 17, { rot: a, sx: hot ? 1.25 : 1 });
      },
      onHurt(e, dmg, pid, ang) {
        const b = find('crystal_oneira');
        if (!b || b.anim !== 9) e.aux = G.r2(G.turn(e.aux, ang, b && b.anim === 6 ? 0.05 : 0.15));
        if (!(e.data.ck > G.time)) {
          e.data.ck = G.time + 0.15;
          G.castSfx('clink', e.x, e.y);
          G.castFx('spark', e.x, e.y - 6, { color: '#fff' });
        }
        return 0;
      },
    });
    let netF = -1;
    let netL = [];
    /** the light network, traced from replicated positions and facings: [{x0,y0,x1,y1,c,g}] g=0 is the shot into the first twin */
    const network = e => {
      if (netF === G.frame) return netL;
      netF = G.frame;
      const W = twins();
      const out = (netL = []);
      if (!W.length) return out;
      const first = W[abs(round(e.aux2)) % W.length];
      const n = phase(e) ? 3 : 1;
      const seen = new Set([first]);
      const q = [first];
      out.push({ x0: e.x, y0: e.y - 8, x1: first.x, y1: first.y - 6, c: '#ffffff', g: 0 });
      while (q.length && out.length < 14) {
        const w = q.shift();
        for (let k = 0; k < n; k++) {
          const a = w.aux + (k - (n - 1) / 2) * 0.4;
          const ca = cos(a);
          const sa = sin(a);
          const x = w.x;
          const y = w.y - 6;
          let L = 12;
          let hit = null;
          for (; L < 470 && G.shootable(G.tileAt(x + ca * L, y + sa * L)); L += 5) {
            hit = W.find(v => v !== w && hypot(v.x - x - ca * L, v.y - 6 - y - sa * L) < 11);
            if (hit) break;
          }
          out.push({
            x0: x,
            y0: y,
            x1: hit ? hit.x : x + ca * L,
            y1: hit ? hit.y - 6 : y + sa * L,
            c: n > 1 ? RAYC[k * 1] : '#ffffff',
            g: 1,
          });
          if (hit && !seen.has(hit)) {
            seen.add(hit);
            q.push(hit);
          }
        }
      }
      return out;
    };
    const drawNet = c => {
      const e = find('crystal_oneira');
      if (!e || (e.anim !== 5 && e.anim !== 6 && e.anim !== 7)) return;
      c.save();
      for (const s of network(e)) {
        const L = hypot(s.x1 - s.x0, s.y1 - s.y0);
        if (e.anim === 6) {
          beamLine(
            c,
            s.x0,
            s.y0,
            s.x1,
            s.y1,
            6 + sin(e.t * 55),
            s.g ? (s.c === '#ffffff' ? '#ff9ad8' : s.c) : '#ffc0f0',
          );
          G.glow(c, s.x1, s.y1, 16, s.c, 0.6);
        } else {
          const k = e.anim === 7;
          c.globalAlpha = k ? 1 : 0.85;
          if (k) {
            c.strokeStyle = '#ff2a5a';
            c.lineWidth = 1;
            c.beginPath();
            c.moveTo(s.x0, s.y0);
            c.lineTo(s.x1, s.y1);
            c.stroke();
          }
          c.fillStyle = k ? '#ff2a5a' : s.g && s.c !== '#ffffff' ? s.c : '#ff3a8a';
          dots(c, s.x0, s.y0, s.x1, s.y1, k ? 5 : 9, k ? 3 : 2, e.t * 60);
        }
      }
      c.restore();
    };
    const netHurt = () => {
      const e = find('crystal_oneira');
      if (!e || e.anim !== 6 || e.at < 0.05) return;
      const L = network(e);
      for (const p of G.locals()) {
        if (upright(p) && p.iframes <= 0 && !(p.dashT > 0)) {
          for (const s of L) {
            if (segD(p.x, p.y - 3, s.x0, s.y0, s.x1, s.y1) < 5.5) {
              G.damagePlayer(p, G.dmgOf(1), s.g ? 'refracted light' : 'a beam of light');
              break;
            }
          }
        }
      }
    };
    netHurtRef = netHurt;
    drawNetRef = drawNet;
    /** host: twins skate. mode idle = orbit her · aim = flank the player and stare · lock/fire = hold (slow turn) */
    const twinStep = (e, dt) => {
      const D = e.data;
      const W = twins();
      const want = D.on === 2 ? 1 + D.ph : 0;
      if (W.length < want && !(D.tw > G.time)) {
        D.tw = G.time + 0.4;
        const k = G.spawnEnemy('crystal_twin', e.x + G.R.range(-30, 30), e.y, { room: e.room, owner: e.id });
        if (k) {
          k.spawnT = 0;
          k.aux = G.R.range(0, 6);
          G.castFx('f4_burst', k.x, k.y, { n: 18, cols: ['#fff', '#8ad0ff'], sp: 90 });
        }
      }
      const A = area(e);
      const t = nearest(e);
      const a0 = G.ang(e.x, e.y, t.x, t.y);
      const M = e.anim;
      W.forEach((w, i) => {
        let x, y;
        let sp = 95;
        let tn = 1.5;
        if (M === 5) {
          const a = a0 + [1.25, -1.25, 2.7][i % 3] * (D.flip || 1);
          x = t.x + cos(a) * 98;
          y = t.y + sin(a) * 80;
          sp = 105;
        } else if (M === 6 || M === 7) {
          x = w.x;
          y = w.y;
          tn = M === 7 ? 0 : 0.34 + 0.1 * D.ph;
        } else {
          const a = e.t * 0.9 + (i * TAU) / W.length;
          x = e.x + cos(a) * 82;
          y = e.y + sin(a) * 60;
        }
        [x, y] = inA(A, x, y, 24);
        const d = hypot(x - w.x, y - w.y);
        const s = min(d, sp * min(1, d / 30) * dt);
        if (d > 1) {
          w.x += ((x - w.x) / d) * s;
          w.y += ((y - w.y) / d) * s;
        }
        const q = nearest(w);
        if (tn) {
          w.aux = G.r2(G.turn(w.aux, G.ang(w.x, w.y - 6, q.x, q.y - 3), tn * dt * (M === 5 ? 1.7 : 1)));
        }
      });
      if (M === 6) {
        const back = network(e).some(s => s.g && segD(e.x, e.y - 8, s.x0, s.y0, s.x1, s.y1) < 15);
        D.burn = back ? (D.burn || 0) + dt : 0;
        if (back && G.frame % 6 === 0) G.castFx('spark', e.x, e.y - 8, { color: '#ff9ad8' });
        if (D.burn > 0.3) {
          D.burn = 0;
          G.castFx('f4_burst', e.x, e.y, { n: 40, cols: RAIN, sp: 160, size: 2 });
          stagger.crystal_oneira(e, 3.4);
        }
      }
    };
    /** glass shards skating off every wall, then racing home to where she will re-form */
    const shardAt = (q, i) => {
      const R = G.rng(q.seed + i * 7);
      const a = R.range(0, TAU);
      const s = R.range(120, 175);
      const u = min(q.t, q.back);
      const x = refl(q.x + cos(a) * s * u, q.A[0], q.A[2]);
      const y = refl(q.y + sin(a) * s * u, q.A[1], q.A[3]);
      const k = G.clamp((q.t - q.back) / (q.life - q.back), 0, 1);
      const e = k * k;
      return [x + (q.tx - x) * e, y + (q.ty - y) * e, a + q.t * 7];
    };
    SET.shards = {
      init(q) {
        q.P = [];
      },
      step(q) {
        q.P = Array.from({ length: q.n }, (_, i) => shardAt(q, i));
      },
      hit: (q, p) => (q.t > 0.4 && q.P.some(s => hypot(p.x - s[0], p.y - 3 - s[1]) < 8) ? 1 : 0),
      draw(c, q) {
        ringLine(c, q.tx, q.ty, 34 * min(1, q.t / q.back), '#ff5a8a', 0.9, 2);
        G.glow(c, q.tx, q.ty, 40, '#ff9ad8', 0.15 + (0.3 * q.t) / q.life);
      },
      over(c, q) {
        q.P.forEach((s, i) => {
          G.draw(c, 'crystal_sh' + (i % 6), 0, s[0], s[1], { rot: s[2], sx: 1.15 });
          if ((G.frame + i) % 4 === 0) G.part({ x: s[0], y: s[1], life: 0.4, col: RAIN[i % 6], size: 2 });
        });
      },
    };
    /** prism cage: pillars joined by light, closing and turning. One side is always open, and the open side moves */
    SET.cage = {
      at(q) {
        const u = max(0, q.t - q.wait);
        const k = min(1, u / (q.life - q.wait));
        const r = q.t < q.wait ? q.r0 : G.lerp(q.r0, q.r1, k);
        const a = q.a + q.w * q.t;
        const st = u / q.step;
        const g = floor(st) * q.d;
        return {
          r,
          g: ((g % q.n) + q.n) % q.n,
          nx: (((g + q.d) % q.n) + q.n) % q.n,
          f: st % 1,
          P: Array.from({ length: q.n }, (_, i) => [
            q.x + cos(a + (i / q.n) * TAU) * r,
            q.y + sin(a + (i / q.n) * TAU) * r * 0.86,
          ]),
        };
      },
      hit(q, p) {
        if (q.t < q.wait) return 0;
        const s = SET.cage.at(q);
        return s.P.some((v, i) => i !== s.g && segD(p.x, p.y - 3, ...v, ...s.P[(i + 1) % q.n]) < 5) ? 1 : 0;
      },
      over(c, q) {
        const s = SET.cage.at(q);
        const on = q.t > q.wait;
        s.P.forEach((v, i) => {
          const w = s.P[(i + 1) % q.n];
          if (i === s.g) {
            c.fillStyle = '#7dffe0';
            c.globalAlpha = 0.7;
            dots(c, ...v, ...w, 9, 2, q.t * 20);
          } else if (on) {
            const soon = i === s.nx && s.f > 0.55;
            if (soon && G.frame % 6 < 3) {
              c.fillStyle = '#7dffe0';
              dots(c, ...v, ...w, 6, 2);
            } else {
              beamLine(c, ...v, ...w, 4, RAIN[i % 6]);
            }
          } else {
            c.fillStyle = '#ff4a8a';
            c.globalAlpha = 0.8;
            dots(c, ...v, ...w, 7, 2, q.t * 40);
          }
        });
        c.globalAlpha = 1;
        const z = max(0, 1 - q.t * 3) * 60;
        s.P.forEach(v => G.draw(c, 'crystal_pillar', 0, v[0], v[1] - z));
      },
    };
    const oGlide = function* (e, t, sp = 82) {
      yield* during(e, t, (e, d, u) => {
        const q = nearest(e);
        const a = G.ang(e.x, e.y, q.x, q.y);
        const D = G.dist(e.x, e.y, q.x, q.y);
        G.ai.go(e, a + (D < 95 ? 2.4 : D > 160 ? 0.4 : 1.45) * (e.data.side || 1), sp * (0.8 + 0.35 * sin(u * 4)), d);
      });
      e.data.side = G.R.pick([1, -1]);
    };
    const oBeam = function* (e) {
      const D = e.data;
      const n = D.ph ? 2 : 1;
      for (let i = 0; i < n; i++) {
        if (!twins().length) yield 0.5;
        D.flip = G.R.pick([1, -1]);
        e.aux2 = G.R.i(0, max(0, twins().length - 1));
        G.setAnim(e, 5);
        G.castSfx('laserCharge', e.x, e.y);
        yield* oGlide(e, 1.25 - 0.1 * D.ph, 60);
        G.setAnim(e, 7);
        yield 0.5;
        G.setAnim(e, 6);
        G.castSfx('laser', e.x, e.y);
        G.castFx('f4_shake', e.x, e.y, { n: 5 });
        yield* oGlide(e, 2.1 + 0.3 * D.ph, 26);
        G.setAnim(e, 0);
        yield* oGlide(e, 0.35);
      }
      yield 0.4;
    };
    const oShatter = function* (e) {
      const D = e.data;
      const A = area(e);
      const box = [A.x0 + 8, A.y0 + 8, A.x1 - 8, A.y1 - 8].map(round);
      for (let i = 0; i < 1 + (D.ph > 0); i++) {
        G.setAnim(e, 3);
        yield 0.55;
        const W = twins();
        const t = someone(e);
        const at = i || !W.length ? inA(A, t.x + G.R.pick([-60, 60]), t.y + G.R.range(-40, 40), 34) : [W[0].x, W[0].y];
        const life = 2.9 - 0.2 * D.ph;
        e.flags |= HID;
        G.castSfx('shatter', e.x, e.y);
        G.castFx('f4_burst', e.x, e.y, { n: 40, cols: RAIN, sp: 180, size: 2 });
        put('shards', {
          x: e.x,
          y: e.y,
          tx: round(at[0]),
          ty: round(at[1]),
          n: 9 + D.ph * 2,
          seed: G.R.i(1, 9999),
          A: box,
          back: life - 0.75,
          life,
          src: 'a glass shard',
        });
        G.strike({
          team: 'e',
          shape: 'circle',
          x: at[0],
          y: at[1],
          r: 34,
          delay: life,
          style: 'blast',
          color: '#ff9ad8',
          src: 'a dream re-forming',
          sfx: 'ice',
        });
        if (W[0] && !i) {
          W[0].x = e.x;
          W[0].y = e.y;
        }
        yield life;
        [e.x, e.y] = at;
        e.flags &= ~HID;
        G.setAnim(e, 8);
        G.castFx('f4_burst', e.x, e.y, { n: 30, cols: RAIN, sp: 130, size: 2 });
        yield i || !D.ph ? 1.1 : 0.4;
      }
      G.setAnim(e, 0);
    };
    const oCage = function* (e) {
      const D = e.data;
      const n = 5 + (D.ph > 1 ? 1 : 0);
      const L = D.ph === 2 ? live() : [someone(e)];
      const life = 4.6;
      G.setAnim(e, 2);
      yield 0.4;
      for (const p of L) {
        put('cage', {
          x: p.x,
          y: p.y,
          n,
          a: G.R.range(0, 6),
          w: (G.R.chance(0.5) ? 1 : -1) * (0.32 + 0.1 * D.ph),
          r0: 82,
          r1: 34,
          d: G.R.pick([1, -1]),
          step: 1.25,
          wait: 0.95,
          life,
          src: 'a prism cage',
        });
      }
      G.castSfx('ice', L[0].x, L[0].y);
      G.setAnim(e, 0);
      yield* oGlide(e, life - 0.75);
      for (const p of L) {
      }
      const cs = sets.filter(q => q.k === 'cage');
      for (const q of cs) {
        G.strike({
          team: 'e',
          shape: 'circle',
          x: q.x,
          y: q.y,
          r: 40,
          delay: 0.7,
          style: 'blast',
          color: '#ff9ad8',
          src: 'a prism cage',
          sfx: 'shatter',
        });
      }
      yield* oGlide(e, 1);
    };
    /** tips onto her point and skates a zig-zag, throwing up splinters */
    const oSkate = function* (e) {
      const D = e.data;
      const n = 3 + D.ph;
      for (let i = 0; i < n; i++) {
        const t = someone(e);
        const a = G.ang(e.x, e.y, t.x, t.y) + G.R.range(-0.12, 0.12);
        const L = min(290, G.dist(e.x, e.y, t.x, t.y) + 110);
        const w = i ? 0.42 : 0.7;
        G.setAnim(e, 3);
        e.face = cos(a) > 0 ? 1 : -1;
        lane(e, a, L, 26, w);
        yield w;
        G.setAnim(e, 10);
        G.castSfx('ice', e.x, e.y);
        let c = 0;
        let s = 1;
        yield* rush(e, a, L, 310, d => {
          if ((c += d) > 0.11) {
            c = 0;
            s = -s;
            G.shoot({
              k: RGB[i % 3],
              x: e.x,
              y: e.y + 8,
              a: a + s * 1.35,
              s: 2,
              acc: 48,
              max: 84,
              delay: 0.35,
              src: 'a splinter',
            });
            G.castFx('f4_burst', e.x, e.y + 20, { n: 4, cols: ['#fff', '#d8f4ff'], sp: 60, life: 0.4 });
          }
        });
      }
      G.setAnim(e, 8);
      yield 1.15;
      G.setAnim(e, 0);
    };
    const echoes = () => G.enemyList.filter(q => q.type === 'crystal_echo' && !q.dead);
    const gather = () => {
      const b = find('crystal_oneira');
      if (b) b.data.tell = 0;
      for (const q of echoes()) {
        G.castFx('f4_burst', q.x, q.y, { n: 16, cols: ['#fff', '#8ab8ff'], sp: 80 });
        G.killEnemy(q, 0, true);
      }
    };
    enemy('crystal_echo', {
      name: 'A Reflection',
      hp: 26,
      speed: 0,
      r: 15,
      cost: 1,
      fly: true,
      heavy: true,
      anchored: true,
      noShadow: true,
      color: '#8ab8ff',
      draw(c, e, o) {
        const b = find('crystal_oneira');
        const y = e.y + sin(e.t * 1.6 + 2) * 3;
        G.draw(c, 'crystal_echo', b ? phase(b) : 0, e.x, y, {
          flash: o.flash,
          alpha: 0.8 + 0.12 * sin(e.t * 5 + e.id),
        });
        const k = floor(e.t * 40) % 90;
        c.globalAlpha = 0.5;
        c.fillStyle = '#d8f0ff';
        if (k < 66) c.fillRect(round(e.x - 14), round(y - 40 + k), 28, 1);
        c.globalAlpha = 1;
      },
      *brain(e) {
        yield 60;
      },
      onDeath(e) {
        const b = find('crystal_oneira');
        if (b) b.data.tell = 0;
        G.castSfx('shatter', e.x, e.y);
        G.castFx('f4_burst', e.x, e.y, { n: 26, cols: ['#fff', '#8ab8ff', '#d8f0ff'], sp: 120, size: 2 });
        G.pat('ring', {
          n: 9,
          k: 'crystal_b',
          x: e.x,
          y: e.y,
          a: G.R.range(0, 1),
          s: 60,
          delay: 0.3,
          src: 'a broken reflection',
        });
      },
    });
    /** hall of mirrors: she and her images surround someone and lunge through, one after another. Only she has shards, a glow and a shadow */
    const oMirrors = function* (e) {
      const D = e.data;
      const A = area(e);
      const n = 3 + D.ph;
      const t = someone(e);
      G.castSfx('teleport', e.x, e.y);
      G.setAnim(e, 2);
      yield 0.4;
      e.flags |= HID;
      G.castFx('f4_burst', e.x, e.y, { n: 40, cols: RAIN, sp: 160, size: 2 });
      yield 0.3;
      const a0 = G.R.range(0, TAU);
      const at = i => inA(A, t.x + cos(a0 + (i / (n + 1)) * TAU) * 112, t.y + sin(a0 + (i / (n + 1)) * TAU) * 92, 26);
      const me = G.R.i(0, n);
      const all = [];
      for (let i = 0; i <= n; i++) {
        const [x, y] = at(i);
        G.castFx('f4_in', x, y, { n: 12, r: 36, cols: RAIN });
        if (i === me) {
          e.x = x;
          e.y = y;
          all.push(e);
        } else {
          const k = G.spawnEnemy('crystal_echo', x, y, { room: e.room, owner: e.id });
          if (k) {
            k.spawnT = 0.3;
            all.push(k);
          }
        }
      }
      yield 0.3;
      e.flags &= ~HID;
      G.setAnim(e, 0);
      D.tell = e.maxHp * 0.012;
      G.castSfx('chime', e.x, e.y);
      yield 1.1 - 0.15 * D.ph;
      const order = G.R.shuffle(all.filter(q => q !== e));
      order.push(e);
      for (const q of order) {
        if (q.dead) continue;
        const v = nearest(q);
        const a = G.ang(q.x, q.y, v.x, v.y);
        lane(q, a, 230, 24, 0.5);
        if (q === e) G.setAnim(e, 3);
        G.castSfx('dash', q.x, q.y);
        yield 0.5;
        if (q.dead) continue;
        if (q === e) G.setAnim(e, 10);
        yield* rush(q, a, 225, 430);
        yield 0.08;
      }
      gather();
      G.setAnim(e, 8);
      yield 1.2;
      G.setAnim(e, 0);
    };
    boss('crystal_oneira', {
      name: 'Oneira',
      title: 'The Sleeper in the Glass',
      hp: 1150,
      speed: 40,
      r: 17,
      color: Q.pk,
      sh: 26,
      sayY: 56,
      kids: ['crystal_echo', 'crystal_twin'],
      tick(e, dt) {
        twinStep(e, dt);
      },
      *prowl(e, t) {
        yield* oGlide(e, t);
      },
      reset(e) {
        gather();
      },
      hurt(e, dmg) {
        const D = e.data;
        if (D.tell > 0 && echoes().length && (D.tell -= dmg) <= 0) {
          D.tell = 0;
          stagger.crystal_oneira(e, 3.2);
        }
        return dmg;
      },
      draw(c, e, o) {
        const ph = phase(e);
        const y = e.y + sin(e.t * 1.6) * 3;
        const hid = e.flags & HID;
        if (hid) return;
        G.glow(c, e.x, y - 10, 60, ph === 2 ? '#ff4aa0' : '#ffb8ff', 0.32);
        const sh = i => {
          const a = e.t * (e.anim ? 2.6 : 1.1) + (i * TAU) / 6;
          const R = 31 + (e.anim ? sin(e.at * 6) * 5 : 0);
          return [e.x + cos(a) * R, y - 8 + sin(a) * R * 0.42, sin(a)];
        };
        for (let i = 0; i < 6; i++) {
          const s = sh(i);
          if (s[2] < 0) G.draw(c, 'crystal_sh' + i, 0, s[0], s[1]);
        }
        const sp = e.anim === 2 ? max(0.15, 1 - e.at * 1.9) : e.anim === 3 ? 1 + sin(e.at * 40) * 0.04 : 1;
        G.draw(c, 'crystal_oneira', ph, e.x, y, {
          flash: o.flash,
          sx: sp,
          sy: 1 + (1 - sp) * 0.3,
          rot:
            e.anim === 9
              ? 0.2 + sin(e.at * 2) * 0.05
              : e.anim === 8
                ? 0.16 * sin(e.at * 7) * max(0, 1 - e.at)
                : e.anim === 10
                  ? e.face * 0.55
                  : e.anim === 0
                    ? sin(e.t * 1.3) * 0.07
                    : 0,
        });
        dizzy(c, e, 52);
        for (let i = 0; i < 6; i++) {
          const s = sh(i);
          if (s[2] >= 0) G.draw(c, 'crystal_sh' + i, 0, s[0], s[1]);
        }
        if (ph < 2 && G.frame % 70 === 0) {
          G.part({
            x: e.x + 12,
            y: y - 34,
            vx: 7,
            vy: -11,
            life: 1.6,
            shape: 'fn',
            fn: (q, p) => {
              q.globalAlpha = 1 - p.t / p.life;
              G.text(q, 'z', round(p.x + sin(p.t * 3) * 3), round(p.y), '#fff', 'c', 2);
            },
          });
        }
        if (G.frame % 7 === 0) {
          G.part({ x: e.x + rf(-24, 24), y: y + rf(-40, 24), vy: -8, life: 0.8, col: G.R.pick(RAIN), size: 2 });
        }
      },
      *intro(e) {
        G.castFx('f4_cam', e.x, e.y, { t: 3.6 });
        yield 1.7;
        G.castSfx('chime', e.x, e.y);
        RAIN.forEach((col, i) =>
          G.castFx('f4_ring', e.x, e.y - 8, { a: 6 + i * 6, b: 60 + i * 26, col, size: 3, life: 0.6 + i * 0.12 }),
        );
        G.setAnim(e, 3);
        G.castSfx('bossRoar', e.x, e.y);
        G.castFx('f4_shake', e.x, e.y, { n: 6 });
        yield 1.6;
        G.setAnim(e, 0);
      },
      *shift(e, p) {
        G.setAnim(e, 3);
        0;
        G.castSfx('bossRoar', e.x, e.y);
        G.castSfx('shatter', e.x, e.y);
        G.castFx('f4_burst', e.x, e.y, { n: 50, cols: RAIN, sp: 180, size: 2 });
        G.castFx('f4_shake', e.x, e.y, { n: 9 });
        yield 1.1;
        const A = area(e);
        yield* glide(e, A.cx, A.cy, 0.8);
        RAIN.forEach((col, i) =>
          G.castFx('f4_ring', e.x, e.y - 8, { a: 6, b: 90 + i * 30, col, size: 3, life: 0.7 + i * 0.1 }),
        );
        yield 0.5;
        G.setAnim(e, 0);
      },
      phases: [
        [oBeam, oShatter, oSkate, oBeam, oCage],
        [oBeam, oMirrors, oSkate, oCage, oShatter],
        [
          oBeam,
          function* (e) {
            yield* oSkate(e);
            yield* oBeam(e);
          },
          oMirrors,
          oShatter,
          oCage,
        ],
      ],
    });
    // ---------- theme
    const caust = G.canvas(300, 300);
    {
      const x = caust.getContext('2d');
      const px = G.pen(x);
      RAIN.forEach((c, i) => {
        for (let y = 0; y < 300; y++) px(20 + i * 13 + y * 0.45, y, 13, 1, c);
      });
    }
    G.themes.crystal = {
      id: 'crystal',
      name: 'Prism Dream',
      subtitle: 'It is still asleep.',
      floor: 4,
      void: '#2a2060',
      edge: '#a8f0ff',
      dark: 0.16,
      darkCol: '#2a1060',
      sight: 140,
      pitEdge: '#6a5ab8',
      tiles: {
        floor: 'crystal_floor',
        wallTop: 'crystal_top',
        wallFace: 'crystal_face',
        pit: 'crystal_pit',
        haz: 'crystal_haz',
        spec: 'crystal_spec',
        low: 'crystal_low',
        crack: 'crystal_crack',
        door: 'crystal_door',
      },
      decor: qDecor,
      decorDensity: 9,
      props: [
        { type: 'crystal_cluster', weight: 5 },
        { type: 'crystal_chime', weight: 2 },
        { type: 'crystal_lamp', weight: 3 },
      ],
      enemies: ['crystal_jelly', 'crystal_prismite', 'crystal_glass', 'crystal_hobby', 'crystal_bee'],
      miniboss: 'crystal_kaleido',
      boss: 'crystal_oneira',
      bosses: ['crystal_oneira', 'crystal_adagio'],
      hazardStyle: { haz: 0.55, spec: 0.8, pit: 0.7, low: 0.7 },
      music: { root: 57, scale: 'wholetone', bpm: 112, mood: 'dream' },
      onTile(p, t) {
        if (t === T.HAZ) {
          const b = bT(floor(p.y / 16) * G.floor.w + floor(p.x / 16));
          if (b > 0.55 && b < 1.1) G.damagePlayer(p, 1, 'a shardbloom');
          return;
        }
        return { x: p.vx * 0.42, y: p.vy * 0.42 };
      }, // mirror tiles: you glide 40% faster
      drawTile(c, x, y, t) {
        const X = x * 16;
        const Y = y * 16;
        if (t === T.HAZ) {
          const b = bT(y * G.floor.w + x);
          c.drawImage(
            G.sprites.crystal_haz.frames[b < 0.55 ? ((b * 12) % 2 < 1 ? 1 : 0) : b < 1.1 ? 2 : b < 1.35 ? 3 : 0],
            X,
            Y,
          );
          return true;
        }
        c.drawImage(G.sprites.crystal_spec.frames[0], X, Y);
        c.fillStyle = '#fff';
        if (G.tile(x, y - 1) !== T.SPEC) c.fillRect(X, Y, 16, 1);
        if (G.tile(x - 1, y) !== T.SPEC) c.fillRect(X, Y, 1, 16);
        c.fillStyle = '#7a8ae0';
        if (G.tile(x, y + 1) !== T.SPEC) c.fillRect(X, Y + 15, 16, 1);
        if (G.tile(x + 1, y) !== T.SPEC) c.fillRect(X + 15, Y, 1, 16);
        return true;
      },
      drawUnder(c) {
        emblem(c, 'crystal_emblem', 0.6);
        blitPit(
          c,
          [
            [dream, 0.8, 0, 0],
            [clouds, 0.55, 5, 0],
          ],
          qLip,
        ); // true reflections in the mirror tiles
        for (const p of G.players) {
          if (p.dead) continue;
          const tx = floor(p.x / 16);
          const ty = floor(p.y / 16);
          let any = false;
          c.save();
          c.beginPath();
          for (let j = 0; j < 3; j++) {
            for (let i = -1; i < 2; i++) {
              if (G.tile(tx + i, ty + j) === T.SPEC) {
                c.rect((tx + i) * 16, (ty + j) * 16, 16, 16);
                any = true;
              }
            }
          }
          if (any) {
            c.clip();
            c.translate(round(p.x), round(p.y) + 5);
            c.scale(1, -1);
            c.globalAlpha = 0.42;
            G.drawPlayerSprite(c, p, 0, -5);
          }
          c.restore();
        }
      },
      update(dt) {
        camStep(dt);
        const f = G.floor;
        for (const p of G.players) {
          if (!p.dead && !p.downed && !(p.dashT > 0)) {
            const i = floor(p.y / 16) * f.w + floor(p.x / 16);
            if (f.tiles[i] === T.HAZ && bT(i) > 1.9) {
              bloom.set(i, G.time);
              G.sfx('ice', p.x, p.y);
            }
          }
        }
        ambient(6, dt, (x, y) =>
          G.part({
            x,
            y,
            vx: rf(-5, 5),
            vy: rf(-10, -4),
            life: rf(1, 2.2),
            col: G.R.pick(RAIN),
            size: Math.random() < 0.3 ? 2 : 1,
          }),
        );
        ambient(1.6, dt, (x, y) => {
          const r = floor(rf(2, 5));
          G.part({
            x,
            y,
            vx: 5,
            vy: -11,
            life: 3,
            shape: 'fn',
            fn: (c, q) => {
              c.globalAlpha = 0.75 * min(1, (q.life - q.t) * 3);
              c.strokeStyle = floor(q.t * 2) % 2 ? '#ffd0f0' : '#c8f8ff';
              c.beginPath();
              c.arc(round(q.x + sin(q.t * 2) * 5) + 0.5, round(q.y) + 0.5, r, 0, TAU);
              c.stroke();
              c.fillStyle = '#fff';
              c.fillRect(round(q.x + sin(q.t * 2) * 5) - 1, round(q.y) - 1, 1, 1);
              c.globalAlpha = 1;
            },
          });
        });
      },
      drawOver(c, ox, oy) {
        c.save();
        c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 2; i++) {
          c.globalAlpha = 0.055 + 0.02 * sin(G.time * 0.7 + i * 2);
          c.drawImage(caust, ox + ((((i * 330 + G.time * 6 - ox * 0.4) % 780) + 780) % 780) - 300, oy);
        }
        c.restore();
        drawTalk(c);
      },
    };
    paint(
      'crystal_emblem',
      200,
      200,
      1,
      px => {
        const O = 100;
        const x = px.x;
        const S1 = ['#c88ad0', '#9a8ae8', '#7aaae0', '#8ac8d0', '#a8a0f0', '#d89ac8'];
        px.disc(O, O, 99, '#b0a8ec');
        px.disc(O, O, 96, '#7a72c0');
        [
          [92, 12, 0, 0.26],
          [74, 12, 0.5, 0.25],
          [54, 6, 0, 0.5],
          [40, 6, 0.5, 0.5],
          [24, 6, 0, 0.5],
        ].forEach(([r, n, o, w], k) => {
          for (let i = 0; i < n; i++) {
            const a = ((i + o) / n) * TAU;
            const q = (R, t) => [O + cos(a + t) * R, O + sin(a + t) * R];
            poly(x, [q(r, 0), q(r * 0.7, w * 0.8), q(r * 0.45, 0)], S1[(i + k) % 6]);
            poly(x, [q(r, 0), q(r * 0.7, -w * 0.8), q(r * 0.45, 0)], S1[(i + k + 1) % 6]);
            px.line(...q(r * 0.45, 0), ...q(r, 0), '#d8d0ff');
          }
        });
        px.disc(O, O, 7, '#e8e0ff');
      },
      { outline: false },
    );
    paint('crystal_pit', 16, 16, 1, px => px(0, 0, 16, 16, '#dcbcf6'), TILE);
    // ---------- SECOND BOSS: Little Adagio, Wound Too Often
    // e.aux = how tightly she is wound (0..1), e.aux2 = key angle. COUNTER: every hit winds her; stop hitting for a few seconds and she runs down and folds.
    kind(
      'crystal_snow',
      9,
      9,
      2,
      (px, f) => {
        px(4, 0, 1, 9, '#2a6ad8');
        px(0, 4, 9, 1, '#2a6ad8');
        px(1, 1, 7, 7, '#4a90f0');
        px(4, 1, 1, 7, '#fff');
        px(1, 4, 7, 1, '#fff');
        px(3, 3, 3, 3, '#fff');
        for (const [a, b] of f
          ? [
              [2, 2],
              [6, 6],
            ]
          : [
              [6, 2],
              [2, 6],
            ])
          px(a, b, 1, 1, '#fff');
      },
      { r: 2.8, spin: 2 },
    );
    kind(
      'crystal_note',
      10,
      11,
      2,
      (px, f) => {
        px(3, 0, 6, 2, '#d01880');
        px(3, 0, 2, 9, '#d01880');
        px(7, 1, 2, 2 + f, '#d01880');
        px.ell(3, 8, 3, 2.6, '#ff5ab0');
        px(1, 7, 2, 1, '#fff');
        px(3, 1, 1, 6, '#ffc0e4');
      },
      { r: 3 },
    );

    paint(
      'crystal_shine',
      60,
      58,
      3,
      (px, f) => {
        oval(px, 30, 29, 23, 23, '#ffffff', 0, 2, PI * 1.05, PI * 1.42);
        px(16, 13, 3, 3, '#fff');
        oval(px, 30, 29, 24, 24, '#a8f0ff', 0, 1, 0.2, 0.9);
        px(10, 34, 1, 5, '#ffd0f0');
        const L = f
          ? [
              [41, 5, 36, 16],
              [36, 16, 44, 23],
              [36, 16, 29, 14],
              [44, 23, 41, 30],
            ]
          : [];
        if (f > 1) {
          L.push([10, 22, 19, 27], [19, 27, 15, 38], [19, 27, 26, 25], [48, 40, 40, 44], [29, 14, 24, 19]);
        }
        for (const l of L) px.line(...l, '#fff');
      },
      { outline: false },
    );

    const tempo = e => 1.2 - 0.55 * e.aux;
    const dens = (e, lo, hi) => round(lo + (hi - lo) * e.aux);
    const busy = e => e.dead || e.data.stag || e.flags & INV;
    /** she never walks: the whole box waltzes along a curve */
    const waltz = function* (e, x, y, t) {
      const x0 = e.x;
      const y0 = e.y;
      const b = (G.R.chance(0.5) ? 1 : -1) * min(50, hypot(x - x0, y - y0) * 0.4);
      const a = G.ang(x0, y0, x, y) + PI / 2;
      yield* during(e, t, (e, d, u) => {
        const k = min(1, u / t);
        const q = k * k * (3 - 2 * k);
        e.x = x0 + (x - x0) * q + cos(a) * sin(k * PI) * b;
        e.y = y0 + (y - y0) * q + sin(a) * sin(k * PI) * b;
        if (e.room && e.room.w) G.clampRoom(e);
      });
    };

    // moves: pirouettes in on a spiral, leaps on the beat, rolls the pinned cylinder over the floor, is shaken so that everyone slides, throws her own key and waits for it, asks someone to dance.
    // COUNTER: leave her unwound. While the key is in the air nothing winds her at all.
    paint(
      'crystal_bigkey',
      31,
      21,
      1,
      px => {
        px(12, 8, 18, 5, '#b07a2a');
        px(12, 8, 18, 2, '#fff0a0');
        px(24, 13, 3, 5, '#c8902e');
        px(28, 13, 2, 4, '#c8902e');
        px.disc(6.5, 5.5, 5, '#e8b84a');
        px.disc(6.5, 15, 5, '#c8902e');
        px.disc(6.5, 5.5, 2.4, '#4a2a88');
        px.disc(6.5, 15, 2.4, '#4a2a88');
        px(10, 7, 4, 7, '#fff0a0');
        px(3, 2, 3, 1, '#fff');
      },
      { outline: '#3a1a50' },
    );
    /** the pinned cylinder: eight tracks; the smooth ones pass over you, the pinned ones do not */
    SET.roller = {
      x: q =>
        q.d > 0 ? G.lerp(q.x0, q.x1, max(0, q.t - q.wait) / q.dur) : G.lerp(q.x1, q.x0, max(0, q.t - q.wait) / q.dur),
      track: (q, y) => floor(((y - q.y0) / (q.y1 - q.y0)) * q.pins.length),
      hit(q, p) {
        return q.t > q.wait && abs(p.x - SET.roller.x(q)) < 12 && q.pins[SET.roller.track(q, p.y - 1)] ? 1 : 0;
      },
      draw(c, q) {
        const x = SET.roller.x(q);
        const n = q.pins.length;
        const h = (q.y1 - q.y0) / n;
        for (let i = 0; i < n; i++) {
          const y = q.y0 + i * h;
          if (!q.pins[i]) {
            c.fillStyle = '#7dffe0';
            c.globalAlpha = 0.13;
            c.fillRect(q.x0, y, q.x1 - q.x0, h);
            c.globalAlpha = 0.55;
            for (let k = 0; k < 7; k++) {
              const u = (k / 7 + q.t * 0.25) % 1;
              c.fillRect(round(G.lerp(q.x0, q.x1, u)), round(y + h / 2), 5, 1);
            }
          }
        }
        if (q.t < q.wait) {
          c.globalAlpha = 0.4 + 0.3 * sin(q.t * 16);
          c.fillStyle = '#ff4a8a';
          c.fillRect(round(x) - 1, q.y0, 3, q.y1 - q.y0);
        }
      },
      over(c, q) {
        const x = round(SET.roller.x(q));
        const n = q.pins.length;
        const h = (q.y1 - q.y0) / n;
        const roll = (q.t > q.wait ? (q.t - q.wait) * 9 : 0) * q.d;
        c.globalAlpha = min(1, q.t * 3, (q.life - q.t) * 4);
        c.fillStyle = 'rgba(30,10,60,.35)';
        c.fillRect(x - 11, q.y0 + 5, 26, q.y1 - q.y0);
        for (const [a, w, col] of [
          [-12, 24, '#3a1a50'],
          [-11, 22, '#c8902e'],
          [-11, 14, '#e8b84a'],
          [-9, 4, '#fff0a0'],
        ]) {
          c.fillStyle = col;
          c.fillRect(x + a, round(q.y0), w, round(q.y1 - q.y0));
        }
        for (let i = 0; i < n; i++) {
          const y = round(q.y0 + i * h);
          c.fillStyle = '#8a5a1e';
          c.fillRect(x - 11, y, 22, 1);
          if (q.pins[i]) {
            for (let r = 0; r < 3; r++) {
              for (let k = 0; k < 6; k++) {
                const a = roll + (k * TAU) / 6 + r;
                const u = cos(a);
                if (sin(a) < -0.15) continue;
                const Y = y + 4 + round((r * (h - 6)) / 3);
                const X = round(x + u * 12);
                c.fillStyle = '#3a0a30';
                G.dot(c, X - 2, Y - 2, 5);
                c.fillStyle = '#ff3a8a';
                G.dot(c, X - 1, Y - 1, 3);
                c.fillStyle = '#fff';
                c.fillRect(X - 1, Y - 1, 1, 1);
              }
            }
          } else {
            c.fillStyle = '#7dffe0';
            c.fillRect(x - 11, y + round(h / 2), 22, 2);
            c.globalAlpha *= 0.5;
            c.fillStyle = '#fff';
            c.fillRect(x - 11, y + 2, 22, round(h) - 3);
            c.globalAlpha = min(1, q.t * 3, (q.life - q.t) * 4);
          }
        }
      },
    };
    /** the globe is tipped: the floor slides under everybody, in a new direction on every beat. The next one is shown first */
    SET.tilt = {
      at(q) {
        const u = max(0, q.t - q.wait);
        const k = min(q.dirs.length - 1, floor(u / q.beat));
        return {
          a: q.dirs[k],
          nx: q.dirs[min(q.dirs.length - 1, k + 1)],
          f: u / q.beat - k,
          last: k === q.dirs.length - 1,
        };
      },
      step(q, dt) {
        if (q.t < q.wait) return;
        const s = SET.tilt.at(q);
        const k = q.s * min(1, s.f * 5);
        for (const p of G.players) {
          if (upright(p) && !(p.dashT > 0) && !p._held) {
            G.move(p, cos(s.a) * k * dt, sin(s.a) * k * dt, 4, false);
          }
        }
        if (Math.random() < 0.8) {
          const V = G.view;
          G.part({
            x: G.cam.x + rf(-0.5, 0.5) * V.w,
            y: G.cam.y + rf(-0.5, 0.5) * V.h,
            vx: cos(s.a) * 190,
            vy: sin(s.a) * 190,
            life: 0.5,
            col: '#fff',
            size: 2,
          });
        }
      },
      over(c, q) {
        const s = SET.tilt.at(q);
        const hot = q.t > q.wait;
        const show = (a, r, col, al) => {
          c.globalAlpha = al;
          c.fillStyle = col;
          for (let i = 0; i < 3; i++) {
            for (let j = -4; j <= 4; j++) {
              const d = r + i * 11 - abs(j) * 2.2;
              const X = G.cam.x + cos(a) * d - sin(a) * j * 3.4;
              const Y = G.cam.y + sin(a) * d + cos(a) * j * 3.4;
              G.dot(c, round(X) - 1, round(Y) - 1, 3);
            }
          }
        };
        show(hot ? s.a : q.dirs[0], 66 + ((q.t * 40) % 11), hot ? '#eaf6ff' : '#ff7ab8', hot ? 0.5 : 0.8);
        if (hot && s.f > 0.55 && !s.last) show(s.nx, 66, '#ff5aa8', G.frame % 8 < 5 ? 0.95 : 0.3);
      },
    };
    /** her key, flung out and curving home */
    SET.key = {
      at(q) {
        const u = G.clamp((q.t - q.wait) / q.dur, 0, 1);
        const r = sin(u * PI) * q.d;
        const l = sin(u * TAU) * q.side;
        return [q.x + cos(q.a) * r - sin(q.a) * l, q.y + sin(q.a) * r + cos(q.a) * l];
      },
      hit(q, p) {
        if (q.t < q.wait) return 0;
        const [x, y] = SET.key.at(q);
        return hypot(p.x - x, p.y - 3 - y) < 15 ? 1 : 0;
      },
      light: q => [...SET.key.at(q), 40],
      draw(c, q) {
        c.fillStyle = '#ff4a8a';
        for (let i = 1; i < 36; i++) {
          const u = i / 36;
          const r = sin(u * PI) * q.d;
          const l = sin(u * TAU) * q.side;
          c.globalAlpha = q.t < q.wait ? 0.85 : u > (q.t - q.wait) / q.dur ? 0.4 : 0;
          G.dot(c, round(q.x + cos(q.a) * r - sin(q.a) * l) - 1, round(q.y + sin(q.a) * r + cos(q.a) * l) - 1, 2);
        }
      },
      over(c, q) {
        const [x, y] = SET.key.at(q);
        if (q.t < q.wait) return;
        G.glow(c, x, y, 26, '#ffd84a', 0.4);
        G.draw(c, 'crystal_bigkey', 0, x, y, { rot: q.t * 17 });
      },
    };
    /** may I have this dance: the held player steps the way the arrow points, on the beat. Judged on their own machine */
    SET.dance = {
      step(q, dt) {
        const p = G.player(q.pid);
        if (!p || !p.local || !p._held) return;
        const k = floor(q.t / q.beat);
        if (k >= q.seq.length) {
          if (!q.sent) {
            q.sent = 1;
            G.toHost('f4dance', q.eid, q.good || 0);
          }
          return;
        }
        const I = p.input;
        const a = (q.seq[k] * PI) / 2;
        if (q.k0 !== k) {
          q.k0 = k;
          q.ok = false;
        }
        if (
          !q.ok &&
          hypot(I.mx, I.my) > 0.4 &&
          abs(G.angDiff(Math.atan2(I.my, I.mx), a)) < 0.8 &&
          q.t % q.beat > q.beat * 0.15
        ) {
          q.ok = true;
          q.good = (q.good || 0) + 1;
          G.sfx('note' + (3 + k * 2), p.x, p.y);
          G.fx('f4_ring', p.x, p.y, { b: 34, col: '#7dffe0', life: 0.3 });
        }
      },
      over(c, q) {
        const p = G.player(q.pid);
        if (!p) return;
        const k = floor(q.t / q.beat);
        const x = round(p.x);
        const y = round(p.y - 54);
        if (k >= q.seq.length) return;
        const ar = (a, X, Y, s, col) => {
          c.save();
          c.translate(X, Y);
          c.rotate(a);
          c.fillStyle = '#1a0a2e';
          c.fillRect(-7 * s, -4 * s, 10 * s, 8 * s);
          c.fillRect(0, -8 * s, 4 * s, 16 * s);
          c.fillRect(4 * s, -5 * s, 4 * s, 10 * s);
          c.fillRect(7 * s, -2 * s, 3 * s, 4 * s);
          c.fillStyle = col;
          c.fillRect(-6 * s, -2 * s, 8 * s, 4 * s);
          c.fillRect(1 * s, -6 * s, 2 * s, 12 * s);
          c.fillRect(3 * s, -4 * s, 2 * s, 8 * s);
          c.fillRect(5 * s, -2 * s, 3 * s, 4 * s);
          c.restore();
        };
        ar((q.seq[k] * PI) / 2, x, y, 2, q.ok ? '#7dffe0' : '#ffe97a');
        if (k + 1 < q.seq.length) {
          c.globalAlpha = 0.7;
          ar((q.seq[k + 1] * PI) / 2, x + 34, y, 1, '#fff');
          c.globalAlpha = 1;
        }
        c.strokeStyle = q.ok ? '#7dffe0' : '#fff';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(x, y, 21, -PI / 2, -PI / 2 + TAU * (1 - (q.t % q.beat) / q.beat));
        c.stroke();
        for (let i = 0; i < q.seq.length; i++) {
          c.fillStyle = i < (q.good || 0) ? '#7dffe0' : '#5a4a88';
          c.fillRect(x - 12 + i * 9, y + 25, 6, 4);
        }
      },
    };
    G.rpc.f4dance = (eid, n) => {
      const e = G.enemy(eid);
      if (e) e.data.score = n;
    };
    const sway = function* (e, t, sp = 78) {
      const D = e.data;
      yield* during(e, t, (e, d) => {
        D.hd = (D.hd || 0) + 2.7 * d * (D.sg || 1);
        const q = nearest(e);
        const a = G.ang(e.x, e.y, q.x, q.y);
        const far = G.dist(e.x, e.y, q.x, q.y);
        const vx = cos(D.hd) * sp + cos(a) * (far > 130 ? 45 : far < 70 ? -55 : 0);
        const vy = sin(D.hd) * sp * 0.8 + sin(a) * (far > 130 ? 45 : far < 70 ? -55 : 0);
        G.ai.go(e, Math.atan2(vy, vx), hypot(vx, vy), d);
      });
      if (G.R.chance(0.4)) D.sg = -(D.sg || 1);
    };
    const aSpin = function* (e) {
      const D = e.data;
      const A = area(e);
      const t = someone(e);
      const w = G.R.pick([1, -1]) * (2.5 + 0.5 * e.aux);
      const a0 = G.ang(t.x, t.y, e.x, e.y);
      const T3 = 3.4;
      const r0 = 132;
      yield* glide(e, ...inA(A, t.x + cos(a0) * r0, t.y + sin(a0) * r0 * 0.75, 40), 0.45);
      G.setAnim(e, 1);
      let c = 0;
      let cx = t.x;
      let cy = t.y;
      yield* during(e, T3, (e, d, u) => {
        cx += (t.x - cx) * min(1, d * 0.9);
        cy += (t.y - cy) * min(1, d * 0.9);
        const r = G.lerp(r0, 40, min(1, u / T3));
        const a = a0 + w * u;
        const [x, y] = inA(A, cx + cos(a) * r, cy + sin(a) * r * 0.75, 26);
        const k = min(1, d * 9);
        e.x += (x - e.x) * k;
        e.y += (y - e.y) * k;
        if ((c -= d) < 0) {
          c = 0.27 * tempo(e);
          const b = a + (Math.sign(w) * PI) / 2;
          for (const o of D.ph ? [0, PI] : [0]) {
            G.pat('fan', {
              n: e.aux > 0.6 ? 3 : 2,
              arc: 0.5,
              k: 'crystal_petal',
              x: e.x,
              y: e.y - 6,
              a: b + o,
              s: 78,
              src: 'a flung petal',
              sfx: 'eshoot',
            });
          }
        }
      });
      G.setAnim(e, 3);
      G.castSfx('chime', e.x, e.y);
      yield 0.25;
      G.setAnim(e, 0);
      yield 0.75;
    };
    const aLeap = function* (e) {
      const D = e.data;
      const A = area(e);
      const n = 3 + D.ph;
      for (let i = 0; i < n; i++) {
        const t = someone(e);
        const [x, y] = inA(A, t.x + (t.vx || 0) * 0.25, t.y + (t.vy || 0) * 0.25, 36);
        const x0 = e.x;
        const y0 = e.y;
        const T1 = 0.72 * (0.75 + 0.25 * tempo(e));
        G.strike({
          team: 'e',
          shape: 'circle',
          x,
          y: y + 10,
          r: 40,
          delay: T1 + 0.2,
          style: 'blast',
          color: '#ff9ad8',
          src: 'a killing leap',
          sfx: 'stomp',
        });
        G.castSfx('note' + (1 + i * 2), e.x, e.y);
        yield 0.2;
        G.setAnim(e, 2);
        e.flags |= HID;
        yield* during(e, T1, (e, d, u) => {
          const k = min(1, u / T1);
          e.x = x0 + (x - x0) * k;
          e.y = y0 + (y - y0) * k;
        });
        e.flags &= ~HID;
        G.setAnim(e, 0);
        stomp(e, 5);
        G.pat('ring', {
          n: dens(e, 8, 13),
          k: 'crystal_note',
          x,
          y,
          a: G.ai.aim(e) + PI / 10,
          s: 80,
          src: 'a killing leap',
        });
        yield 0.3 * tempo(e);
      }
      yield 0.8;
    };
    const aRoll = function* (e) {
      const D = e.data;
      const A = area(e);
      const n = 2 + D.ph;
      const N2 = 8;
      let d0 = G.R.pick([1, -1]);
      let hole = G.R.i(0, 6);
      for (let i = 0; i < n; i++) {
        const pins = Array(N2).fill(1);
        const t = someone(e);
        if (!i) hole = G.clamp(floor(((t.y - A.y0) / A.h) * N2) + G.R.pick([-2, 2]), 0, 6);
        pins[hole] = pins[hole + 1] = 0;
        if (D.ph === 0) pins[(hole + 4) % N2] = pins[(hole + 5) % N2] = 0;
        const dur = A.w / (98 + 20 * e.aux);
        put('roller', {
          x0: A.x0 + 8,
          x1: A.x1 - 8,
          y0: A.y0,
          y1: A.y1,
          d: d0,
          pins,
          wait: 0.95,
          dur,
          life: 0.95 + dur,
          src: 'a music-box cylinder',
        });
        G.castSfx('gear', e.x, e.y);
        yield* sway(e, 1.9 * tempo(e) + 0.35, 70);
        hole = G.clamp(hole + G.R.pick([-2, 2, 3, -3]), 0, 6);
        if (D.ph > 1) d0 = -d0;
      }
      yield* sway(e, 1.6, 60);
    };
    const aTilt = function* (e) {
      const D = e.data;
      const A = area(e);
      const n = 4 + (D.ph > 1 ? 1 : 0);
      const beat = 1.45;
      const dirs = [];
      for (let i = 0; i < n; i++) {
        let a;
        do {
          a = (G.R.i(0, 3) * PI) / 2;
        } while (i && abs(a - dirs[i - 1]) < 0.1);
        dirs.push(round(a * 1000) / 1000);
      }
      G.setAnim(e, 3);
      G.castSfx('gear', e.x, e.y);
      G.castFx('f4_shake', e.x, e.y, { n: 8 });
      put('tilt', { dirs, beat, s: 54 + 6 * D.ph, wait: 0.9, life: 0.9 + n * beat, src: 'the snow' });
      yield 0.9;
      G.setAnim(e, 1);
      for (let i = 0; i < n; i++) {
        const a = dirs[i];
        const v = abs(sin(a)) > 0.5;
        const L = v ? A.w : A.h;
        const m = floor(L / 22);
        const g = G.R.i(1, m - 5);
        G.castSfx('wind', e.x, e.y);
        G.pat('wall', {
          n: m,
          sp: 22,
          k: 'crystal_snow',
          x: v ? A.cx : cos(a) > 0 ? A.x0 + 5 : A.x1 - 5,
          y: v ? (sin(a) > 0 ? A.y0 + 5 : A.y1 - 5) : A.cy,
          a,
          s: 98,
          gapI: [g, g + 3],
          life: 6,
          src: 'the snow',
        });
        yield* during(e, beat, (e, d) => {
          G.ai.go(e, a + sin(e.t * 3) * 0.5, 84, d);
        });
      }
      G.setAnim(e, 0);
      yield 0.7;
    };
    /** she cannot be wound without her key, so she stands with her hand out, running down, until it comes back */
    const aKey = function* (e) {
      const D = e.data;
      for (let i = 0; i < 1 + (D.ph > 0); i++) {
        const t = someone(e);
        const a = G.ai.aim(e);
        const dist = min(250, G.dist(e.x, e.y, t.x, t.y) * 1.25 + 40);
        const dur = 2.3 - 0.15 * D.ph;
        const w = 0.75;
        G.setAnim(e, 3);
        G.castSfx('gear', e.x, e.y);
        const id = put('key', {
          x: e.x,
          y: e.y - 6,
          a,
          d: dist,
          side: G.R.pick([1, -1]) * (46 + 10 * D.ph),
          wait: w,
          dur,
          life: w + dur,
          src: 'an iron key',
        });
        yield w;
        G.setAnim(e, 4);
        G.castSfx('dash', e.x, e.y);
        D.nokey = G.time + dur;
        let c = 0.5;
        yield* during(e, dur, (e, d, u) => {
          e.x += cos(e.t * 4) * 9 * d;
          if ((c -= d) < 0) {
            c = 0.55;
            const [x, y] = SET.key.at({ x: e.x, y: e.y - 6, a, d: dist, side: 0, t: u, wait: 0, dur });
            G.pat('ring', {
              n: 5,
              k: 'crystal_note',
              x,
              y,
              a: u * 2,
              s: 60,
              src: 'a loose note',
              sfx: 'note' + G.R.i(1, 8),
            });
          }
        });
        D.nokey = 0;
        G.castSfx('gear', e.x, e.y);
        G.castFx('f4_ring', e.x, e.y - 10, { b: 40, col: '#ffd84a', life: 0.3 });
      }
      G.setAnim(e, 0);
      yield 0.5;
    };
    const aPartner = function* (e) {
      const D = e.data;
      for (let i = 0; i < 2; i++) {
        const p = nearest(e);
        if (!p.id) return;
        G.setAnim(e, 4);
        yield* during(e, 0.7, (e, d) => {
          G.ai.chase(e, d, 62);
        });
        const a = G.ang(e.x, e.y, p.x, p.y);
        const L = min(130, G.dist(e.x, e.y, p.x, p.y) + 18);
        lane(e, a, L, 34, 0.5);
        yield 0.5;
        yield* rush(e, a, L, 330);
        const beat = 0.85 - 0.06 * D.ph;
        const seq = Array.from({ length: 3 }, () => G.R.i(0, 3));
        D.score = 0;
        let id = 0;
        const r = yield* grab(e, {
          p,
          x: e.x,
          y: e.y + 4,
          r: 30,
          secs: beat * 3 + 0.25,
          need: 0.03,
          ox: 0,
          oy: 18,
          src: 'a last dance',
          hint: 'DANCE! Step where the arrow points',
          vy: 170,
          pass: () => D.score >= 2,
          caught: () => {
            G.setAnim(e, 5);
            id = put('dance', { pid: p.id, eid: e.id, seq, beat, life: beat * 3 + 0.3 });
          },
        });
        if (id) unput(id);
        if (r) {
          G.setAnim(e, r < 0 ? 4 : 3);
          if (r < 0) {
            e.aux = max(0.05, e.aux - 0.3);
            G.castSfx('chime', e.x, e.y);
            G.castFx('f4_burst', e.x, e.y - 20, { n: 30, cols: RAIN, sp: 100, size: 2 });
          }
          yield 1.2;
          break;
        }
        yield 0.35;
      }
      G.setAnim(e, 0);
      yield 0.4;
    };
    boss('crystal_adagio', {
      name: 'Adagio',
      title: 'The Broken Dancer',
      hp: 1150,
      speed: 40,
      r: 21,
      color: '#ff9ad8',
      sh: 26,
      sayY: 78,
      drawHidden: true,
      *prowl(e, t) {
        yield* sway(e, t, 74);
      },
      start(e) {
        e.aux = 0.5;
        e.data.quiet = 0;
      },
      hurt(e, dmg) {
        const D = e.data;
        D.quiet = 0;
        if (!D.stag && !(D.nokey > G.time)) {
          const b = e.aux;
          e.aux = min(1, e.aux + (dmg / e.maxHp) * 5.5 + 0.012);
          if (b < 0.85 && e.aux >= 0.85) G.castSfx('gear', e.x, e.y);
        }
        return dmg;
      },
      tick(e, dt) {
        const D = e.data;
        if (D.on !== 2 || busy(e)) return;
        D.quiet += dt;
        const away = D.nokey > G.time;
        const idle = away || D.quiet > 0.8;
        if (idle) e.aux = max(0, e.aux - (away ? 0.11 : 0.14) * dt);
        e.aux2 += (0.6 + e.aux * 7) * dt * (idle ? -1 : 1);
        if (e.aux <= 0) {
          G.castSfx('chime', e.x, e.y);
          stagger.crystal_adagio(e, 3.6);
        }
      },
      wake(e) {
        e.aux = 0.55;
        e.data.quiet = 0;
        G.castSfx('gear', e.x, e.y);
        G.castFx('f4_burst', e.x, e.y - 20, { n: 24, cols: ['#fff', '#ffc0e4', '#a8f0ff'], sp: 90 });
      },
      draw(c, e, o) {
        const st = e.anim === 9;
        const k = e.aux;
        const up = e.anim === 2 ? sin(min(1, e.at / 0.68) * PI) * 58 : 0;
        const y = e.y + 12 - up;
        const X = e.x + (!st && k > 0.8 ? sin(e.t * 55) : 0) + (e.anim === 3 ? sin(e.at * 45) * 3 : 0);
        const sp = floor(e.t * (st ? 0 : 3 + k * 17));
        G.glow(c, X, y - 44, 58, k > 0.8 && !st ? '#ff3a8a' : '#ffc0f0', st ? 0.15 : 0.25 + k * 0.15);
        if (!anySet('key') || anySet('key').t < anySet('key').wait) {
          G.draw(c, 'crystal_key', 0, X + 30, y - 12, { rot: PI / 2, sx: abs(cos(e.aux2)) * 0.85 + 0.15, sy: 1 });
        }
        G.draw(c, 'crystal_musicbox', st ? 0 : e.t * (3 + k * 14), X, y, {
          flash: o.flash,
          rot: st ? 0.03 : e.anim === 1 ? sin(e.t * 9) * 0.1 : sin(e.t * (1.5 + k * 3)) * 0.05,
        });
        G.draw(c, 'crystal_globe', st ? 0 : e.t * (2 + k * 8), X, y - 56); // only the box flashes: the dancer must stay readable
        G.draw(
          c,
          'crystal_dancer',
          st ? 5 : e.anim === 2 || e.anim === 4 ? 4 : e.anim === 1 || e.anim === 5 ? floor(e.t * 16) % 4 : sp % 4,
          X,
          y - 36 - (st ? 0 : abs(sin(e.t * (2 + k * 5))) * 2),
          { flip: !st && sp % 8 > 3, sx: 1.15 },
        );
        G.draw(c, 'crystal_shine', phase(e), X, y - 56);
        for (let i = 0; i < 12; i++) {
          c.fillStyle = i < round(k * 12) ? (k > 0.8 ? '#ff2a6a' : k > 0.4 ? '#ffd84a' : '#8affd0') : '#3a2a78';
          G.dot(c, round(X - 24 + i * 4), round(y + 5), 3);
        }
        if (st && G.frame % 22 === 0) {
          G.part({ x: X + rf(-14, 14), y: y - 74, vy: 10, life: 2, col: '#fff' });
        }
        dizzy(c, e, 78);
      }, // the row of notches is her mainspring
      *intro(e) {
        G.castFx('f4_cam', e.x, e.y - 20, { t: 3.4 });
        for (let i = 0; i < 5; i++) {
          e.aux = 0.1 + i * 0.1;
          e.aux2 += 1.2;
          G.castSfx('gear', e.x, e.y);
          yield 0.3;
        }
        for (let i = 0; i < 5; i++) {
          G.castSfx('note' + [1, 3, 5, 8, 6][i], e.x, e.y);
          G.castFx('f4_ring', e.x, e.y - 30, { a: 10, b: 60 + i * 22, col: RAIN[i], life: 0.5 });
          yield 0.28;
        }
        yield 0.4;
      },
      *shift(e, p) {
        G.castSfx('shatter', e.x, e.y);
        G.castFx('f4_shake', e.x, e.y, { n: 9 });
        G.castFx('f4_burst', e.x, e.y - 40, { n: 60, cols: ['#fff', '#d8f4ff', '#ffc0e4'], sp: 170, size: 2 });
        const A = area(e);
        G.setAnim(e, 0);
        yield* waltz(e, A.cx, A.cy, 1.2);
        for (let i = 0; i < 4; i++) {
          G.castSfx('gear', e.x, e.y);
          yield 0.15;
        }
        e.aux = max(e.aux, 0.55);
        e.data.quiet = 0;
      },
      phases: [
        [aSpin, aLeap, aRoll, aKey],
        [aSpin, aTilt, aPartner, aRoll, aLeap, aKey],
        [
          function* (e) {
            yield* aLeap(e);
            yield* aSpin(e);
          },
          aTilt,
          aRoll,
          aPartner,
          aKey,
        ],
      ],
    });
  }
  // ---------- set pieces hook into every theme: under actors, over the dark, and the lights they carry
  const hook = id => {
    const th = G.themes[id];
    const { update, drawUnder, drawOver, lights } = th;
    th.update = dt => {
      update.call(th, dt);
      setStep(dt);
      if (id === 'crystal') netHurtRef();
    };
    th.drawUnder = c => {
      drawUnder.call(th, c);
      setDraw(c, false);
    };
    th.drawOver = (c, ox, oy) => {
      setDraw(c, true);
      if (id === 'crystal') drawNetRef(c);
      drawOver.call(th, c, ox, oy);
    };
    th.lights = () => {
      const L = lights ? lights.call(th) : [];
      for (const q of sets) {
        const f = SET[q.k].light;
        if (f) {
          const [x, y, r] = f(q);
          L.push({ x, y, r });
        }
      }
      return L;
    };
  };
  ['void', 'crimson', 'crystal'].forEach(hook);
  // ---------- the toolbox, shared with the floors below (floor5.js, floor6.js). hook(themeId) must be called once per theme.
  G.kit4 = {
    paint,
    TILE,
    hsh,
    isW,
    oval,
    ball,
    poly,
    kind,
    deco4,
    area,
    live,
    someone,
    find,
    during,
    glide,
    say,
    drawTalk,
    camStep,
    P,
    pat,
    phase,
    SET,
    put,
    unput,
    getSet,
    anySet,
    segD,
    refl,
    dots,
    beamLine,
    ringLine,
    upright,
    grab,
    nearest,
    inA,
    lane,
    rush,
    stomp,
    stagger,
    dizzy,
    partyHp,
    boss,
    blitPit,
    emblem,
    wrapCanvas,
    prop,
    enemy,
    rf,
    ambient,
    hook,
    camOff: () => {
      camT = 0;
      G.camLock = null;
    },
    all: () => sets,
  };
}
