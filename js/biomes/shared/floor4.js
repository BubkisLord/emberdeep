// Shared by the floor 4 biomes (void, crimson, crystal): painting, set pieces and brain helpers.
'use strict';
{
  const T = G.T;
  const DT = G.DT;
  const PI = Math.PI;
  const INV = 16;
  const HID = 32;
  const { sin, cos, abs, floor, ceil, round, min, max, hypot } = Math;
  const kit = (G.kits.floor4 = {});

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
  kit.sets = [];
  kit.netHurtRef = () => {};
  kit.drawNetRef = () => {};
  G.rpc.f4set = (id, k, o) => {
    kit.sets.push({ id, k, t: 0, ...o });
    if (SET[k].init) SET[k].init(kit.sets[kit.sets.length - 1]);
  };
  G.rpc.f4unset = id => {
    kit.sets = kit.sets.filter(q => q.id !== id);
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
  const getSet = id => kit.sets.find(q => q.id === id);
  const anySet = k => kit.sets.find(q => q.k === k);
  G.on('floor', () => {
    kit.sets = [];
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
    for (const q of kit.sets) {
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
    kit.sets = kit.sets.filter(q => q.t < q.life);
    for (const p of G.players) {
      if (!upright(p)) continue;
      const go = p.dashT > 0;
      const fresh = go && !p._dsh;
      p._dsh = go;
      if (fresh) {
        for (const q of kit.sets) {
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
        for (const q of kit.sets) {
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
    for (const q of kit.sets) {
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
    for (const q of kit.sets) {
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
    kit.sets = [];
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
  // ---------- set pieces hook into every theme: under actors, over the dark, and the lights they carry
  const hook = id => {
    const th = G.themes[id];
    const { update, drawUnder, drawOver, lights } = th;
    th.update = dt => {
      update.call(th, dt);
      setStep(dt);
      if (id === 'crystal') kit.netHurtRef();
    };
    th.drawUnder = c => {
      drawUnder.call(th, c);
      setDraw(c, false);
    };
    th.drawOver = (c, ox, oy) => {
      setDraw(c, true);
      if (id === 'crystal') kit.drawNetRef(c);
      drawOver.call(th, c, ox, oy);
    };
    th.lights = () => {
      const L = lights ? lights.call(th) : [];
      for (const q of kit.sets) {
        const f = SET[q.k].light;
        if (f) {
          const [x, y, r] = f(q);
          L.push({ x, y, r });
        }
      }
      return L;
    };
  };

  // the toolbox. Every biome of floors 4 to 6 ends with hook(its id)
  Object.assign(kit, {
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
    RGB,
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
    mess,
    blitPit,
    emblem,
    wrapCanvas,
    prop,
    enemy,
    rf,
    ambient,
    P,
    hook,
    camOff: () => {
      camT = 0;
      G.camLock = null;
    },
    all: () => kit.sets,
  });
}
