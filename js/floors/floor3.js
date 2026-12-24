// floor3.js — The Extremes: Frostbound Vault, Emberforge, Sandglass Tomb. Owned by the floor-3 workstream.
'use strict';
{
  const T = G.T;
  const PI = Math.PI;
  const cos = Math.cos;
  const sin = Math.sin;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const hs = (x, y) => (Math.imul(x | 0, 73856093) ^ Math.imul(y | 0, 19349663)) >>> 0;
  // ============================================================ painting helpers (load time only)
  /** crisp polygon; col = '#hex' or a dark→light ramp shaded along the top-left light */
  function pg(x, pts, col) {
    let y0 = 1e9;
    let y1 = -1e9;
    let lo = 1e9;
    let hi = -1e9;
    for (const [a, b] of pts) {
      y0 = Math.min(y0, b);
      y1 = Math.max(y1, b);
      lo = Math.min(lo, a + b);
      hi = Math.max(hi, a + b);
    }
    for (let y = Math.floor(y0); y < Math.ceil(y1); y++) {
      const xs = [];
      const m = y + 0.5;
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i];
        const [bx, by] = pts[(i + 1) % pts.length];
        if (ay <= m !== by <= m) xs.push(ax + ((m - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const a = Math.round(xs[i]);
        const b = Math.max(a + 1, Math.round(xs[i + 1]));
        if (typeof col === 'string') {
          x.fillStyle = col;
          x.fillRect(a, y, b - a, 1);
        } else {
          for (let q = a; q < b; q++) {
            x.fillStyle = col[G.clamp(Math.floor((1 - (q + y - lo) / (hi - lo + 1)) * col.length), 0, col.length - 1)];
            x.fillRect(q, y, 1, 1);
          }
        }
      }
    }
  }
  /** shaded ball/ellipse from a dark→light ramp */
  function ball(x, cx, cy, rx, ry, r) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
      for (let q = Math.floor(cx - rx); q <= cx + rx; q++) {
        const u = (q + 0.5 - cx) / rx;
        const v = (y + 0.5 - cy) / ry;
        const d = u * u + v * v;
        if (d > 1) continue;
        const l = (-u * 0.55 - v * 0.65 + Math.sqrt(1 - d) * 0.55 + 0.45) / 1.45;
        x.fillStyle = r[G.clamp(Math.floor(l * r.length), 0, r.length - 1)];
        x.fillRect(q, y, 1, 1);
      }
    }
  }
  /** rim light on the silhouette: top/left edge lighter, bottom/right darker */
  function rim(x, w, h, up = 0.28, dn = 0.3) {
    const d = x.getImageData(0, 0, w, h);
    const s = d.data;
    const a = new Uint8Array(w * h);
    for (let i = 0; i < a.length; i++) a[i] = s[i * 4 + 3] > 40 ? 1 : 0;
    const A = (i, j) => i >= 0 && j >= 0 && i < w && j < h && a[j * w + i];
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        if (!A(i, j)) continue;
        const k = (j * w + i) * 4;
        if (!A(i, j - 1) || (!A(i - 1, j) && A(i + 1, j))) {
          s[k] += (255 - s[k]) * up;
          s[k + 1] += (250 - s[k + 1]) * up;
          s[k + 2] += (235 - s[k + 2]) * up;
        } else if (!A(i, j + 1) || !A(i + 1, j)) {
          s[k] *= 1 - dn;
          s[k + 1] *= 1 - dn * 1.1;
          s[k + 2] *= 1 - dn * 0.7;
        }
      }
    }
    x.putImageData(d, 0, 0);
  }
  const art = (n, w, h, f, fn, o = {}) =>
    G.paint(
      n,
      w,
      h,
      f,
      (px, i, x) => {
        fn(px, i, x);
        if (o.rim !== false) rim(x, w, h, o.up, o.dn);
      },
      o,
    );
  const tile = (n, f, fn, o = {}) => G.paint(n, 16, 16, f, fn, { outline: false, ox: 0, oy: 0, ...o });
  const speck = (px, R, n, cols, m = 1) => {
    for (let i = 0; i < n; i++) px(R.i(m, 15 - m), R.i(m, 15 - m), 1, 1, R.pick(cols));
  };
  /** bullet art: silhouette drawn by fn(px,f,x), auto dark outline */
  const bk = (id, w, h, r, fn, o = {}) => {
    const { n = 1, oc = '#17061c', ...K } = o;
    G.paint('bk_' + id, w, h, n, fn, { outline: oc });
    G.bulletKinds[id] = { sprite: 'bk_' + id, r, fps: 8, ...K };
  };
  const dot = (R, c0, c1) => (px, f) => {
    px.disc(R, R, R, c0);
    px.disc(R, R, R * 0.68, c1);
    px.disc(R, R, Math.max(1, R * 0.4 + (f ? 0.4 : 0)), '#fff');
  };
  /** a kind whose first frame shows only while it hangs (delay), then the live frames */
  const held = id => {
    const s = G.sprites['bk_' + id];
    const [a, ...b] = s.frames;
    s.frames = Array.from({ length: 700 }, (_, i) => (i ? b[(i >> 3) % b.length] : a));
    s.white = [];
    G.bulletKinds[id].fps = 60;
  };
  // ============================================================ shared runtime
  const sc = () => G.scale().shotSpeed;
  const box = e => {
    const r = e.room;
    if (r && r.w) {
      return {
        x0: r.x * 16,
        y0: r.y * 16,
        x1: (r.x + r.w) * 16,
        y1: (r.y + r.h) * 16,
        w: r.w * 16,
        h: r.h * 16,
        cx: (r.x + r.w / 2) * 16,
        cy: (r.y + r.h / 2) * 16,
      };
    }
    return { x0: e.x - 180, y0: e.y - 110, x1: e.x + 180, y1: e.y + 110, w: 360, h: 220, cx: e.x, cy: e.y };
  };
  const inB = (b, x, y, m = 4) => x > b.x0 + m && x < b.x1 - m && y > b.y0 + m && y < b.y1 - m;
  const smooth = t => t * t * (3 - 2 * t);
  const P = (e, n, o) => G.pat(n, { x: e.x, y: e.y, src: (G.enemies[e.type] || {}).name, ...o });
  const SK = (e, o) => G.strike({ team: 'e', x: e.x, y: e.y, dmg: 1, src: (G.enemies[e.type] || {}).name, ...o });
  const near = e => G.ai.target(e) || { x: e.x, y: e.y + 60, vx: 0, vy: 0 };
  /** many individually placed bullets in ONE message. L = flat [x,y,angle,delay,...]; base.s in authored px/s */
  const hang = (L, base) => {
    if (!L.length) return;
    G.cast(
      'f3_hang',
      { ...base, s: G.r2(base.s * sc()), w: base.w ? Math.round(base.w * 1000) / 1000 : 0 },
      L.map(G.r2),
    );
  };
  G.rpc.f3_hang = (b, L) => {
    if (b.sfx) {
      G.sfx(b.sfx, L[0], L[1]);
      b = { ...b, sfx: null };
    }
    for (let i = 0; i + 3 < L.length; i += 4) {
      G.rpc.shot('e', { ...b, x: L[i], y: L[i + 1], a: L[i + 2], delay: L[i + 3] });
    }
  };
  /** ring that glides out and comes to rest D px away after t seconds (then vanishes: follow with restPts + hang) */

  function* glide(e, x, y, d, m = 22) {
    const b = box(e);
    const sx = e.x;
    const sy = e.y;
    x = G.clamp(x, b.x0 + m, b.x1 - m);
    y = G.clamp(y, b.y0 + m, b.y1 - m);
    if (Math.abs(x - sx) > 6) e.face = x > sx ? 1 : -1;
    let t = 0;
    while (t < d) {
      t += (yield 0) || G.DT;
      const k = smooth(Math.min(1, t / d));
      e.x = G.lerp(sx, x, k);
      e.y = G.lerp(sy, y, k);
    }
  }
  /** run fn(dt) every frame for s seconds */
  function* during(s, fn) {
    let t = 0;
    while (t < s) {
      const d = (yield 0) || G.DT;
      t += d;
      if (fn(d, t) === 'stop') return;
    }
  }
  // --- tiles in one message, remembered so the arena can be restored
  G.rpc.f3_tiles = (t, L) => {
    for (let i = 0; i < L.length; i += 2) G.rpc.tile(L[i], L[i + 1], t, 0);
  };
  const arena = (e, t, L) => {
    const mem = (e.data.mem = e.data.mem || new Map());
    const out = [];
    for (const [x, y] of L) {
      const k = x + ',' + y;
      if (!mem.has(k)) {
        const o = G.tile(x, y);
        if (o !== T.FLOOR) continue;
        mem.set(k, [x, y]);
      }
      out.push(x, y);
    }
    if (out.length) G.cast('f3_tiles', t, out);
  };
  const restore = e => {
    if (e.data.mem) {
      G.cast('f3_tiles', T.FLOOR, [...e.data.mem.values()].flat());
      e.data.mem = null;
    }
  };
  // --- wind (gusts, bellows, sandstorms). mode 0: direction a; mode 1: pull (+) / push (-) towards a,b
  let winds = [];
  G.rpc.f3_wind = (mode, a, b, pow, warn, dur, sf) => {
    winds.push({ mode, a, b, pow, warn, dur, t: 0 });
    G.sfx(sf || 'wind', G.cam.x, G.cam.y);
  };
  const wind = (m, a, b, pow, warn, dur) => G.cast('f3_wind', m, G.r2(a), G.r2(b), pow, warn, dur);
  G.on('floor', () => {
    winds = [];
  });
  function stepWind(dt) {
    for (const w of winds) {
      w.t += dt;
      if (w.t < w.warn) continue;
      const k = Math.min(1, (w.t - w.warn) * 3, Math.max(0, (w.warn + w.dur - w.t) * 3)) * w.pow;
      for (const p of G.locals()) {
        if (p.downed || p.dead || p.dashT > 0) continue;
        const a = w.mode ? G.ang(p.x, p.y, w.a, w.b) : w.a;
        if (w.mode && w.pow > 0 && G.dist(p.x, p.y, w.a, w.b) < 26) continue;
        G.move(p, cos(a) * k * dt, sin(a) * k * dt, 4, false);
      }
    }
    winds = winds.filter(w => w.t < w.warn + w.dur);
    stepHaz(dt);
    stepHold(dt);
  }
  // --- strike "looks": strikes carry extra plain fields {look, lx, ly}; every machine draws them
  const boom = {
    icicle(s) {
      G.burst(s.x, s.y, 14, ['#fff', '#bfeaff', '#6fb4ea'], 90, 0.5, { grav: 120 });
      G.sfx('shatter', s.x, s.y);
      G.shake(1.2);
    },
    lob(s) {
      G.burst(s.x, s.y, 14, ['#ffd84a', '#ff7a1a', '#c02a10'], 90, 0.5, { grav: 90 });
      G.sfx('fire', s.x, s.y);
    },
    erupt(s) {
      for (let i = 0; i < 26; i++) {
        G.part({
          x: s.x + rnd(-6, 6),
          y: s.y,
          vx: rnd(-34, 34),
          vy: rnd(-190, -60),
          grav: 260,
          life: rnd(0.4, 0.9),
          size: Math.random() < 0.4 ? 3 : 2,
          col: ['#fff2a8', '#ffb52a', '#ff6a1a', '#d02a10'][(Math.random() * 4) | 0],
        });
      }
      G.sfx('fireball', s.x, s.y);
      G.shake(2);
    },
    sword(s) {
      G.burst(s.x, s.y, 12, ['#fff', '#ffb52a', '#ff6a1a'], 100, 0.35);
      G.sfx('clink', s.x, s.y);
      G.shake(1);
    },
    block(s) {
      G.burst(s.x, s.y, 18, ['#f0cf85', '#c79a55', '#7a4f2c'], 90, 0.6, { grav: 120 });
      G.sfx('stomp', s.x, s.y);
      G.shake(3);
    },
    spike(s) {
      G.burst(s.x, s.y, 8, ['#fff', '#bfeaff'], 60, 0.35, { grav: 100 });
      G.sfx('ice', s.x, s.y);
    },
  };
  function stepLooks() {
    for (const s of G.strikes) {
      if (s.look && s.fired && !s.f3b) {
        s.f3b = 1;
        if (boom[s.look]) boom[s.look](s);
      }
    }
  }
  function drawLooks(c) {
    drawHaz(c, 1);
    drawHold(c);
    for (const s of G.strikes) {
      if (!s.look) continue;
      const left = s.delay - s.t;
      const k = s.t / s.delay;
      const a = s.t - s.delay;
      if (s.look === 'icicle' || s.look === 'sword' || s.look === 'block') {
        const spr = { icicle: 'frost_icicle', sword: 'forge_fallsword', block: 'sands_block' }[s.look];
        if (left > 0) {
          if (left < 0.3) {
            G.draw(c, spr, 0, s.x, s.y - (left / 0.3) * 170);
          } else if (s.look === 'icicle' && G.frame % 6 === 0) {
            G.part({ x: s.x + rnd(-6, 6), y: s.y - rnd(20, 40), vy: 40, life: 0.5, col: '#dff4ff' });
          }
        } else if (s.look !== 'icicle' && a < s.active) G.draw(c, spr, 0, s.x, s.y);
      } else if (s.look === 'lob') {
        if (left > 0) {
          const h = sin(k * PI) * 56;
          G.draw(c, 'forge_glob', G.time * 10, G.lerp(s.lx, s.x, k), G.lerp(s.ly, s.y, k) - h);
          if (G.frame % 3 === 0) {
            G.part({
              x: G.lerp(s.lx, s.x, k),
              y: G.lerp(s.ly, s.y, k) - h,
              vy: 10,
              life: 0.35,
              col: '#ff7a1a',
              size: 2,
            });
          }
        }
      } else if (s.look === 'spike') {
        if (left <= 0) G.draw(c, 'frost_spike', Math.min(2, a * 24), s.x, s.y + 4);
      } else if (s.look === 'erupt') {
        if (left > 0) G.draw(c, 'forge_bubble', k * 3.99, s.x, s.y);
      } else if (s.look === 'riddle') {
        const V = G.view;
        c.save();
        c.globalAlpha = left > 0 ? 0.1 + k * k * 0.34 + (left < 0.6 && G.frame % 8 < 4 ? 0.12 : 0) : 0.75;
        c.fillStyle = left > 0 ? '#4a0a2a' : '#ffe9a0';
        c.beginPath();
        c.rect(G.cam.x - V.w, G.cam.y - V.h, V.w * 2, V.h * 2);
        for (const o of G.objs) {
          if (o.type === 'sands_sigil' && (left > 0 || G.dist(o.x, o.y, s.x, s.y) < 4)) {
            c.moveTo(o.x + s.r2, o.y);
            c.arc(o.x, o.y, s.r2, 0, TAU, true);
          }
        }
        c.fill();
        c.restore();
      }
    }
  }
  // --- tile helpers for custom HAZ/SPEC drawing: body + 4 edges (E,S,W,N) + 4 rounded corners (SE,SW,NW,NE)
  function patch(c, x, y, t, body, edge, f) {
    const b = G.sprites[body];
    const e = G.sprites[edge];
    const X = x * 16;
    const Y = y * 16;
    c.drawImage(b.frames[f % b.frames.length], X, Y);
    const n = [G.tile(x + 1, y) !== t, G.tile(x, y + 1) !== t, G.tile(x - 1, y) !== t, G.tile(x, y - 1) !== t];
    for (let i = 0; i < 4; i++) {
      if (n[i]) c.drawImage(e.frames[i], X, Y);
    }
    for (let i = 0; i < 4; i++) {
      if (n[i] && n[(i + 1) % 4]) c.drawImage(e.frames[4 + i], X, Y);
    }
  }
  /** list of tiles of a type inside the view, refreshed a few times per second */
  let vtc = {};
  const viewTiles = t => {
    const k = vtc[t];
    if (k && G.frame - k.f < 12 && G.frame >= k.f && k.fl === G.floor) return k.L;
    const V = G.view;
    const L = [];
    const x0 = Math.floor((G.cam.x - V.w / 2) / 16) - 1;
    const y0 = Math.floor((G.cam.y - V.h / 2) / 16) - 1;
    for (let y = y0; y < y0 + V.h / 16 + 3; y++) {
      for (let x = x0; x < x0 + V.w / 16 + 3; x++) {
        if (G.tile(x, y) === t) L.push([x, y]);
      }
    }
    vtc[t] = { f: G.frame, fl: G.floor, L };
    return L;
  };
  /** rooms with a live fight that contain a player (host hazards) */
  const fights = () => {
    const S = new Set();
    for (const p of G.alive()) {
      const r = G.roomAt(p.x, p.y);
      if (r && r.state === 'active' && r.type !== 'boss' && r.type !== 'miniboss' && r.type !== 'puzzle') {
        S.add(r);
      }
    }
    return [...S];
  };
  /** wrap-around ambient particle field: fn(x,y,i,seed) in world coords */
  function field(c, ox, oy, n, vx, vy, par, fn) {
    const W = G.view.w + 20;
    const H = G.view.h + 20;
    const t = G.time;
    for (let i = 0; i < n; i++) {
      const h = hs(i + 1, i * 7 + 3);
      const u = (h % 1000) / 1000;
      const v = ((h >>> 10) % 1000) / 1000;
      const k = 0.6 + u * 0.8;
      let x = (u * W * 7 + vx * k * t - ox * par * k) % W;
      let y = (v * H * 5 + vy * k * t - oy * par * k) % H;
      if (x < 0) x += W;
      if (y < 0) y += H;
      fn((ox + x - 10) | 0, (oy + y - 10) | 0, i, u);
    }
  }
  function drawWind(c, ox, oy, col) {
    for (const w of winds) {
      const on = w.t > w.warn;
      const a = on ? 0.5 : 0.16 + (0.12 * w.t) / w.warn;
      const V = G.view;
      c.fillStyle = col;
      for (let i = 0; i < (on ? 34 : 14); i++) {
        const h = hs(i + 5, i * 3);
        const sp = (on ? 460 : 170) * (0.7 + (h % 100) / 160);
        c.globalAlpha = a * (0.4 + ((h >>> 8) % 100) / 160);
        if (w.mode) {
          const A = (h % 628) / 100;
          const R =
            210 - (w.pow > 0 ? 1 : -1) * ((G.time * sp * 0.5 + ((h >>> 5) % 190)) % 190) - (w.pow > 0 ? 0 : 190);
          for (let q = 0; q < 5; q++) {
            c.fillRect((w.a + cos(A) * (R + q * 4)) | 0, (w.b + sin(A) * (R + q * 4) * 0.8) | 0, 2, 1);
          }
        } else {
          const L = 260;
          const d = ((G.time * sp + (h % (L * 2))) % (L * 2)) - L;
          const o = (((h >>> 4) % 320) - 160) * 1.05;
          const x = ox + V.w / 2 + cos(w.a) * d - sin(w.a) * o;
          const y = oy + V.h / 2 + sin(w.a) * d + cos(w.a) * o;
          for (let q = 0; q < 9; q++) c.fillRect((x - cos(w.a) * q * 3) | 0, (y - sin(w.a) * q * 3) | 0, 3, 1);
        }
      }
    }
    c.globalAlpha = 1;
  }
  const loot = (o, p) => {
    if (G.dropLoot) {
      try {
        const q = Math.random();
        if (q < p) G.dropLoot(o.x, o.y, q < p * 0.2 ? { heart: 1 } : { gold: 1 + (((q * 97) | 0) % 3) });
      } catch (e) {
        G.err('loot', e);
      }
    }
  };
  /** breakable prop */
  const breakable = (id, spr, cols, o = {}) => {
    G.objTypes[id] = {
      r: 6,
      solid: true,
      blockShot: true,
      init(q) {
        q.hp = o.hp || 1;
      },
      onShot(q) {
        if (q.gone) return;
        if (--q.hp > 0) return;
        q.gone = true;
        G.castFx('f3_break', q.x, q.y, { c: cols });
        G.castSfx(o.sfx || 'shatter', q.x, q.y);
        G.delObj(q);
        if (o.onBreak) o.onBreak(q);
        loot(q, 0.4);
      },
      draw(c, q) {
        G.draw(c, spr, hs(q.id * 7, 3) % G.sprites[spr].frames.length, q.dx, q.dy);
      },
      ...o.type,
    };
  };
  G.fxTypes.f3_break = (x, y, o) => G.burst(x, y - 4, 16, o.c || ['#fff'], 80, 0.6, { grav: 150 });
  G.fxTypes.f3_puff = (x, y, o) => G.burst(x, y, o.n || 12, o.c || ['#fff'], o.s || 45, o.l || 0.6, { size: 2 });
  G.fxTypes.f3_ring = (x, y, o) =>
    G.part({ x, y, shape: 'ring', r0: o.a || 4, r1: o.b || 40, life: o.l || 0.4, col: o.c || '#fff', size: 2 });
  /** phase gate for bosses: thresholds of hp fraction; fn(e, phase) is the transition brain */
  const phase = (e, th, fn) => {
    const ph = e.data.ph || 0;
    if (e.data.go && !e.data.busy && ph < th.length && e.hp > 0 && e.hp < e.maxHp * th[ph]) {
      e.data.ph = ph + 1;
      e.data.busy = true;
      G.setBrain(e, fn(e, ph + 1));
    }
  };
  G.rpc.f3_end = () => {
    G.strikes = G.strikes.filter(s => s.team !== 'e');
    winds = [];
    HZ = [];
    for (const k in HOLD) letGo(k);
  };
  const bossEnd = e => {
    restore(e);
    G.clearBullets(e.x, e.y, 700);
    G.cast('f3_end');
    for (const o of G.objs.filter(o => o.type === 'sands_sigil')) G.delObj(o);
  };
  /** pick next attack without repeating the last two */
  const pickAtk = (e, L) => {
    const h = (e.data.hist = e.data.hist || []);
    const C = L.filter(f => !h.includes(f));
    const f = G.R.pick(C.length ? C : L);
    h.push(f);
    while (h.length > Math.min(2, L.length - 1)) h.shift();
    return f;
  };
  /** a boss's counter has landed: patterns stop, +50% damage (boostHurt), a flourish; then `after` runs and the brain loop resumes */
  const boostHurt = (e, dmg) => (e.data.stag ? dmg * 1.5 : dmg);
  function* staggered(e, anim, dur = 3, after) {
    e.data.stag = true;
    e.data.busy = true;
    e.flags &= ~48;
    G.stagger(e);
    G.clearBullets(e.x, e.y, 700);
    G.cast('f3_end');
    G.setAnim(e, anim);
    e.aux = 0;
    G.castSfx('shatter', e.x, e.y);
    G.castSfx('solve', e.x, e.y);
    G.castFx('f3_stag', e.x, e.y, { c: (G.enemies[e.type] || {}).color });
    yield dur;
    e.data.stag = false;
    G.setAnim(e, 0);
    if (after) yield* after(e);
    e.data.busy = false;
  }
  G.fxTypes.f3_stag = (x, y, o) => {
    for (let i = 0; i < 3; i++) {
      G.part({
        x,
        y: y - 12,
        shape: 'ring',
        r0: 6,
        r1: 50 + i * 34,
        life: 0.45 + i * 0.16,
        col: i % 2 ? '#fff' : o.c || '#ffef9a',
        size: 3,
      });
    }
    G.burst(x, y - 14, 46, [o.c || '#ffef9a', '#fff', '#ffef9a'], 150, 1);
    G.shake(7);
  };
  /** dazed little lights over a staggered boss */
  const dazed = (c, e, y) => {
    for (let i = 0; i < 5; i++) {
      const a = e.at * 4 + (i * TAU) / 5;
      c.fillStyle = i % 2 ? '#fff' : '#ffe97a';
      G.dot(c, Math.round(e.x + cos(a) * 16) - 1, Math.round(y + sin(a) * 5) - 1, 3);
    }
  };
  const wipe = (...types) => {
    for (const o of G.objs.filter(o => types.includes(o.type))) G.delObj(o);
  };
  const bossOf = t => {
    for (const e of G.enemyList) {
      if (e.type === t && !e.dead) return e;
    }
    return null;
  };
  /** nearest standable floor spot to x,y inside the boss room (for arena furniture) */
  const seat = (b, x, y, rad = 8) => {
    for (let r = 0; r < 90; r += 8) {
      for (let i = 0; i < 12; i++) {
        const X = x + cos((i * PI) / 6) * r;
        const Y = y + sin((i * PI) / 6) * r;
        if (inB(b, X, Y, 14) && !G.blocked(X, Y, rad, false) && G.tileAt(X, Y) === T.FLOOR) {
          return { x: X, y: Y };
        }
      }
    }
    return { x, y };
  };
  // ============================================================ boss props: moving hazards simulated on every machine from one message, judged by each player's own machine
  /** HK[kind] = {step?(h,dt), hit?(h,p)->bool, on?(h,p) (instead of damage), draw(h,c,layer 0 under actors | 1 over), init?}. h: {id,k,t,life,arm,dmg,src,…plain fields} */
  let HZ = [];
  const HK = {};
  const GOT = {};
  const TAP = {};
  const haz = (k, o) => {
    const id = G.newId();
    const q = {};
    for (const n in o) {
      if (o[n] !== undefined) q[n] = typeof o[n] === 'number' ? Math.round(o[n] * 1000) / 1000 : o[n];
    }
    G.cast('f3_hz', id, k, q);
    return id;
  };
  const hzSet = (id, q) => G.cast('f3_hzs', id, q);
  const hzDel = id => G.cast('f3_hzx', id);
  const hzGet = id => HZ.find(h => h.id === id);
  G.rpc.f3_hz = (id, k, o) => {
    const h = { id, k, t: 0, life: 6, arm: 0, dmg: 1, ...o };
    if (HK[k].init) HK[k].init(h);
    HZ.push(h);
  };
  G.rpc.f3_hzs = (id, q) => {
    const h = hzGet(id);
    if (h) {
      Object.assign(h, q);
      h.pf = null;
    }
  };
  G.rpc.f3_hzx = id => {
    HZ = HZ.filter(h => h.id !== id);
  };
  G.rpc.f3_got = (id, pid) => {
    GOT[id] = pid;
  }; // toHost: a player was caught by hazard id
  G.rpc.f3_tap = (id, w) => {
    TAP[id] = (TAP[id] || 0) + w;
  }; // toHost: a player struck hazard id
  const segD = (px, py, ax, ay, bx, by) => {
    const dx = bx - ax;
    const dy = by - ay;
    const L = dx * dx + dy * dy;
    const k = L ? G.clamp(((px - ax) * dx + (py - ay) * dy) / L, 0, 1) : 0;
    return Math.hypot(px - ax - dx * k, py - ay - dy * k);
  };
  function stepHaz(dt) {
    for (const h of HZ.slice()) {
      h.t += dt;
      const K = HK[h.k];
      if (h.eid && !G.enemy(h.eid)) {
        h.dead = 1;
        continue;
      }
      if (K.step) {
        try {
          K.step(h, dt);
        } catch (x) {
          G.err('haz.' + h.k, x);
          h.dead = 1;
          continue;
        }
      }
      if (h.t > h.life) {
        h.dead = 1;
        continue;
      }
      if (!K.hit || h.t < h.arm) continue;
      for (const p of G.players) {
        if (p.local && !p.downed && !p.dead && !HOLD[p.id] && K.hit(h, p)) {
          if (p.dashT > 0) {
            if (h.dmg && !(h.pf && h.pf[p.id])) {
              (h.pf = h.pf || {})[p.id] = 1;
              p.dashCdT = Math.max(p.dashCdT * 0.45, p.iframes + 0.3);
              p.ult = Math.min(100, p.ult + 4);
              G.castFx('perfect', p.x, p.y);
              G.sfx('perfect', p.x, p.y);
              G.emit('perfect', p);
            }
          } else if (p.iframes <= 0) {
            if (K.on) {
              K.on(h, p);
            } else {
              G.damagePlayer(p, G.dmgOf(h.dmg), h.src, h.x != null ? G.ang(h.x, h.y, p.x, p.y) : 0);
            }
          }
        }
      }
    }
    HZ = HZ.filter(h => !h.dead);
  }
  /** tests/AI: would a body at p be hit by a prop `ahead` seconds from now? age: ignore props younger than this */
  (G.threats = G.threats || []).push((p, ahead, age) => {
    for (const h of HZ) {
      const K = HK[h.k];
      if (!K.hit || h.t < age || !h.dmg) continue;
      const t = h.t;
      h.t += ahead;
      let r = 0;
      try {
        r = h.t >= h.arm && h.t < h.life && K.hit(h, p);
      } catch (x) {}
      h.t = t;
      if (r) return true;
    }
    return false;
  });
  function drawHaz(c, layer) {
    for (const h of HZ) {
      c.save();
      try {
        HK[h.k].draw(h, c, layer);
      } catch (e) {
        G.err('haz.' + h.k, e);
      }
      c.restore();
    }
  }
  const glowLine = (c, col, w, core = '#fff', cw = 1) => {
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = '#17061c';
    c.lineWidth = w + 2;
    c.stroke();
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke();
    c.strokeStyle = core;
    c.lineWidth = cw;
    c.stroke();
  };
  // ---- grabs: host decides, the victim's own machine holds still. Free yourself by mashing dash, or be freed when the boss takes 2% damage
  const HOLD = {};
  const hold = (p, e, mode, dur, dmg = 2) => {
    e.data.hhp = e.hp;
    G.cast('f3_hold', p.id, e.id, mode, dur, dmg, Math.round(p.x), Math.round(p.y));
  };
  G.rpc.f3_hold = (pid, eid, mode, dur, dmg, x, y) => {
    HOLD[pid] = { pid, eid, mode, dur, dmg, x, y, t: 0, n: 0 };
    const p = G.player(pid);
    if (p) {
      p.dashT = 0;
      G.fx('f3_ring', p.x, p.y, { b: 24, c: '#ff5a8a' });
    }
  };
  G.rpc.f3_free = (pid, ok) => {
    const p = G.player(pid);
    if (HOLD[pid]) letGo(pid);
    if (p && ok) {
      if (p.local) p.iframes = Math.max(p.iframes, 0.8);
      G.fx('f3_ring', p.x, p.y, { b: 34, c: '#9ff4ff' });
      G.sfx('dash', p.x, p.y);
    }
  };
  function letGo(pid) {
    const p = G.player(+pid) || G.player(pid);
    delete HOLD[pid];
    if (p) {
      p.rooted = false;
      p.prev.dash = true;
    }
  }
  G.on('floor', () => {
    HZ = [];
    for (const k in HOLD) letGo(k);
  });
  function stepHold(dt) {
    for (const k in HOLD) {
      const H = HOLD[k];
      const p = G.players.find(q => String(q.id) === k);
      const e = G.enemy(H.eid);
      if (!p || !e || p.downed || p.dead) {
        letGo(k);
        continue;
      }
      H.t += dt;
      const d = smooth(Math.min(1, H.t / (H.dur * 0.75)));
      if (p.local) {
        p.rooted = true;
        p.vx = p.vy = 0;
        if (H.mode === 'reel') {
          p.x = G.lerp(H.x, e.x + e.face * 22, d);
          p.y = G.lerp(H.y, e.y + 6, d);
        }
        const I = p.input.dash;
        if (I && !H.pd) {
          H.n++;
          G.sfx('click', p.x, p.y);
          if (H.n >= 5) {
            G.cast('f3_free', p.id, 1);
            continue;
          }
        }
        H.pd = I;
        if (H.t >= H.dur) {
          letGo(k);
          p.iframes = 0;
          G.damagePlayer(p, G.dmgOf(H.dmg), (G.enemies[e.type] || {}).name);
          G.cast('f3_free', p.id, 0);
          continue;
        }
      } else if (H.t > H.dur + 1) {
        letGo(k);
        continue;
      }
      if (G.isHost() && e.data && e.data.hhp - e.hp > e.maxHp * 0.02 && G.players.length > 1) {
        G.cast('f3_free', p.id, 1);
      }
    }
  }
  function drawHold(c) {
    for (const k in HOLD) {
      const H = HOLD[k];
      const p = G.players.find(q => String(q.id) === k);
      const e = G.enemy(H.eid);
      if (!p || !e) continue;
      const x = Math.round(p.x);
      const y = Math.round(p.y);
      if (H.mode === 'wrap') {
        for (let i = 0; i < 5; i++) {
          c.fillStyle = i % 2 ? '#e4d6b0' : '#fffae0';
          c.fillRect(x - 6, y - 13 + i * 3 + ((G.frame >> 2) & 1), 13, 2);
          c.fillStyle = '#7a6a5a';
          c.fillRect(x - 6, y - 11 + i * 3 + ((G.frame >> 2) & 1), 13, 1);
        }
        c.beginPath();
        c.moveTo(e.x, e.y - 8);
        c.lineTo(x, y - 6);
        glowLine(c, '#e4d6b0', 2, '#fffae0');
      } else if (H.mode === 'reel') {
        c.beginPath();
        c.moveTo(e.x + e.face * 8, e.y - 34);
        c.lineTo(x, y - 12);
        glowLine(c, '#8a6a48', 2, '#d8a848');
      }
      c.fillStyle = '#17061c';
      c.fillRect(x - 13, y - 27, 27, 4);
      c.fillStyle = '#ff5a8a';
      c.fillRect(x - 12, y - 26, Math.round(25 * Math.max(0, 1 - H.t / H.dur)), 2);
      if (p.local) {
        G.text(c, 'DASH!', x, y - 38 - ((G.frame >> 2) & 1), G.frame % 16 < 8 ? '#fff' : '#9ff4ff', 'c');
      }
    }
  }
  // ---- shared hazard kinds
  /** a line drawn on the floor behind enemy eid: pale while fresh, then sharp, then gone */
  HK.trail = {
    init(h) {
      h.pts = [];
      h.keep = h.keep || 2.3;
    },
    step(h) {
      const e = G.enemy(h.eid);
      if (h.t < h.dur && !h.stop) {
        const l = h.pts[h.pts.length - 1];
        const X = e.x + (h.ox || 0);
        const Y = e.y + (h.oy == null ? 7 : h.oy);
        if (!l || G.dist(l.x, l.y, X, Y) > 5) h.pts.push({ x: X, y: Y, t: h.t });
      }
      while (h.pts.length && h.t - h.pts[0].t > h.keep) h.pts.shift();
      if ((h.t > h.dur || h.stop) && !h.pts.length) h.life = 0;
    },
    hit(h, p) {
      const P0 = h.pts;
      for (let i = 1; i < P0.length; i++) {
        if (h.t - P0[i].t < 0.4) break;
        if (
          G.dist(P0[i - 1].x, P0[i - 1].y, P0[i].x, P0[i].y) < 40 &&
          segD(p.x, p.y, P0[i - 1].x, P0[i - 1].y, P0[i].x, P0[i].y) < 3.6
        ) {
          return true;
        }
      }
      return false;
    },
    draw(h, c, L) {
      if (h.pts.length < 2) return;
      const go = f => {
        c.beginPath();
        let on = 0;
        for (let i = 1; i < h.pts.length; i++) {
          const a = h.pts[i - 1];
          const b = h.pts[i];
          if (!f(h.t - b.t) || G.dist(a.x, a.y, b.x, b.y) > 40) {
            on = 0;
            continue;
          }
          if (!on) c.moveTo(a.x, a.y);
          c.lineTo(b.x, b.y);
          on = 1;
        }
      };
      if (L) {
        go(q => q >= 0.4 && q < h.keep - 0.3);
        c.globalAlpha = 0.75;
        c.strokeStyle = h.c || '#ff4f9a';
        c.lineWidth = 2;
        c.stroke();
        c.strokeStyle = '#fff';
        c.lineWidth = 1;
        c.stroke();
        return;
      }
      go(q => q < 0.4);
      c.strokeStyle = h.c2 || '#dff6ff';
      c.globalAlpha = 0.55;
      c.setLineDash([2, 3]);
      c.stroke();
      c.setLineDash([]);
      c.globalAlpha = 1;
      go(q => q >= 0.4 && q < h.keep - 0.3);
      glowLine(c, h.c || '#ff4f9a', h.w || 2, '#fff');
      c.globalAlpha = 0.4;
      go(q => q >= h.keep - 0.3);
      c.strokeStyle = h.c || '#ff4f9a';
      c.stroke();
    },
  };
  /** the body of a flying/rolling boss */
  HK.body = {
    step(h) {
      const e = G.enemy(h.eid);
      h.x = e.x;
      h.y = e.y;
    },
    hit(h, p) {
      return G.dist(h.x, h.y, p.x, p.y) < h.r + p.hitR;
    },
    draw() {},
  };
  /** a shock ring that crosses the whole room: dash through it, or find the cold notch */
  HK.wave = {
    step(h) {
      h.q = h.t * h.v;
      if (h.q > h.max) h.life = 0;
    },
    hit(h, p) {
      const d = G.dist(h.x, h.y, p.x, p.y);
      return Math.abs(d - h.q) < 4.5 && !(h.gw && Math.abs(G.angDiff(h.g, G.ang(h.x, h.y, p.x, p.y))) < h.gw);
    },
    draw(h, c, L) {
      const a = h.gw ? h.g + h.gw : 0;
      const b = h.gw ? h.g - h.gw + TAU : TAU;
      const k = Math.min(1, (h.max - h.q) / 50);
      c.globalAlpha = k;
      if (!L) {
        c.lineCap = 'butt';
        for (const [q, w, col] of [
          [-6, 7, h.c2 || '#8a1810'],
          [-2, 6, h.c || '#ff8a1e'],
        ]) {
          if (h.q + q < 1) continue;
          c.beginPath();
          c.arc(h.x, h.y, h.q + q, a, b);
          c.strokeStyle = col;
          c.lineWidth = w;
          c.stroke();
        }
      } else {
        c.beginPath();
        c.arc(h.x, h.y, h.q + 2, a, b);
        c.strokeStyle = '#fff6c0';
        c.lineWidth = 2;
        c.stroke();
        if (G.frame % 2) {
          const A = a + Math.random() * (b - a);
          G.part({ x: h.x + cos(A) * h.q, y: h.y + sin(A) * h.q, vy: -30, life: 0.4, col: h.c || '#ffb52a', size: 2 });
        }
      }
    },
  };
  /** momentum steering: turns wide, slides on. returns speed */
  const steer = (e, dt, x, y, max, acc, m = 20) => {
    const a = G.ang(e.x, e.y, x, y);
    const b = box(e);
    e.vx += cos(a) * acc * dt;
    e.vy += sin(a) * acc * dt;
    const v = Math.hypot(e.vx, e.vy);
    if (v > max) {
      e.vx *= max / v;
      e.vy *= max / v;
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    let hit = 0;
    if (e.x < b.x0 + m) {
      e.x = b.x0 + m;
      if (e.vx < -60) hit = 1;
      e.vx = Math.abs(e.vx) * 0.3;
    }
    if (e.x > b.x1 - m) {
      e.x = b.x1 - m;
      if (e.vx > 60) hit = 1;
      e.vx = -Math.abs(e.vx) * 0.3;
    }
    if (e.y < b.y0 + m) {
      e.y = b.y0 + m;
      if (e.vy < -60) hit = 1;
      e.vy = Math.abs(e.vy) * 0.3;
    }
    if (e.y > b.y1 - m * 0.8) {
      e.y = b.y1 - m * 0.8;
      if (e.vy > 60) hit = 1;
      e.vy = -Math.abs(e.vy) * 0.3;
    }
    if (Math.abs(e.vx) > 12) e.face = e.vx > 0 ? 1 : -1;
    e.hitWall = hit;
    return v;
  };
  /** distance from x,y along a to the edge of box b (margin m), and which way it reflects */
  const ray = (b, x, y, a, m = 14) => {
    const c = cos(a);
    const s = sin(a);
    const tx = c > 0.001 ? (b.x1 - m - x) / c : c < -0.001 ? (b.x0 + m - x) / c : 1e9;
    const ty = s > 0.001 ? (b.y1 - m - y) / s : s < -0.001 ? (b.y0 + m - y) / s : 1e9;
    const d = Math.max(0, Math.min(tx, ty));
    return { d, x: x + c * d, y: y + s * d, a: tx < ty ? PI - a : -a };
  };
  const tell = (e, x, y, a, len, w, delay, col) =>
    G.strike({
      team: 'e',
      shape: 'line',
      x,
      y,
      ang: a,
      len,
      w,
      delay,
      active: 0.004,
      dmg: 0,
      style: 'ice',
      color: col,
    });
  /** local lean from actual motion, for draw code on any machine */
  const leanOf = (e, k = 0.05, max = 0.4) => {
    const d = e.x - (e._lx == null ? e.x : e._lx);
    e._lx = e.x;
    e._ln = (e._ln || 0) * 0.85 + G.clamp(d, -8, 8) * 0.15;
    return G.clamp(e._ln * k * 4, -max, max);
  };
  const speedOf = e => {
    const d = G.dist(e.x, e.y, e._sx == null ? e.x : e._sx, e._sy == null ? e.y : e._sy);
    e._sx = e.x;
    e._sy = e.y;
    return (e._sv = (e._sv || 0) * 0.8 + d * 0.2 * 60);
  };
  G.f3haz = () => HZ;
  // ############################################################ FROSTBOUND VAULT ############################################################
  {
    const I = ['#1a1c52', '#2f3a86', '#4b62b4', '#7596d8', '#a9cbf0', '#e2f5ff']; // ice ramp (indigo → white)
    const N = ['#171338', '#262257', '#3a3a7c', '#5a63a8']; // indigo cloth/fur
    const SN = ['#7f9cd2', '#a9c6ea', '#d3e8f8', '#ffffff']; // snow
    // ---------- tiles
    tile('frost_floor', 7, (px, f, x) => {
      const R = G.rng('ff' + f);
      px(0, 0, 16, 16, '#5a72ac');
      px(0, 0, 16, 1, '#7690c6');
      px(0, 0, 1, 16, '#6c86be');
      px(0, 15, 16, 1, '#435792');
      px(15, 0, 1, 16, '#4a5f9b');
      speck(px, R, 5, ['#637cb6', '#526aa3'], 2);
      if (f === 1) {
        px(0, 7, 16, 1, '#435792');
        px(0, 8, 16, 1, '#6c86be');
        px(7, 8, 1, 8, '#435792');
      }
      if (f === 2) {
        px.line(3, 2, 7, 7, '#40548e');
        px.line(7, 7, 6, 12, '#40548e');
        px.line(7, 7, 12, 9, '#4a5f9b');
        px(4, 2, 1, 1, '#8ba6d8');
      }
      if (f === 3) {
        px.ell(10, 11, 5, 3, '#a9c6ea');
        px.ell(9, 10, 4, 2, '#d3e8f8');
      }
      if (f === 4) {
        px.ell(4, 4, 4, 3, '#a9c6ea');
        px.ell(4, 3, 3, 2, '#e2f2fb');
        px(12, 12, 2, 1, '#a9c6ea');
      }
      if (f === 5) {
        px(3, 3, 10, 10, '#4d64a0');
        px(4, 4, 8, 8, '#5f78b3');
        for (const [a, b, w, h] of [
          [7, 4, 2, 8],
          [4, 7, 8, 2],
        ])
          px(a, b, w, h, '#93b2e4');
        for (const [a, b] of [
          [5, 5],
          [10, 5],
          [5, 10],
          [10, 10],
        ])
          px(a, b, 1, 1, '#93b2e4');
      }
    });
    tile('frost_top', 3, (px, f) => {
      const R = G.rng('ft' + f);
      px(0, 0, 16, 16, '#a4bfe4');
      speck(px, R, 9, ['#b9d2ef', '#92aedb', '#c9def4'], 0);
      if (f === 1) {
        px.ell(8, 9, 6, 4, '#c3daf2');
        px.ell(7, 8, 4, 2, '#dcecf9');
      }
      if (f === 2) px.line(3, 11, 12, 4, '#8ba7d6');
    });
    tile('frost_face', 4, (px, f) => {
      px(0, 0, 16, 16, '#3a4690');
      for (let j = 0; j < 3; j++) {
        for (let i = -1; i < 2; i++) {
          const X = i * 10 + (j % 2 ? 5 : 0);
          const Y = 2 + j * 5;
          px(X, Y, 9, 4, '#6d8fd2');
          px(X, Y, 9, 1, '#a5c8f0');
          px(X, Y + 3, 9, 1, '#5472b8');
          px(X + 2, Y + 1, 2, 1, '#c8e4fa');
        }
      }
      px(0, 0, 16, 3, '#e8f5ff');
      px(0, 3, 16, 1, '#b9d6f2');
      px(0, 14, 16, 2, '#262a66');
      const L = [
        [3, 5, 1, 6, 4, 3],
        [6, 2, 4, 1, 3, 2],
        [2, 4, 7, 3, 2, 5],
        [1, 2, 1, 2, 1, 1],
      ][f];
      L.forEach((h, i) => {
        const X = i * 3 - 1 + (f & 1);
        px(X, 3, 2, h, '#d5edfc');
        px(X, 3 + h, 1, 2, '#f4fcff');
        px(X + 1, 3, 1, h, '#8fb8e6');
      });
      if (f === 3) {
        px(5, 5, 6, 9, '#1c1d55');
        px(6, 5, 4, 8, '#2a3a80');
        px(6, 7, 3, 4, '#8fd8f0');
        px(7, 7, 1, 2, '#e8ffff');
        px(7, 11, 2, 2, '#b8406a');
      } // something small, asleep in the ice
    });
    tile('frost_pit', 2, (px, f) => {
      px(0, 0, 16, 16, '#0d0c2c');
      px(2 + f * 5, 9, 4, 1, '#191a4a');
      px(9 - f * 4, 13, 5, 1, '#151540');
      px(12, 4 + f, 1, 1, '#4b62b4');
    });
    tile(
      'frost_low',
      2,
      (px, f, x) => {
        ball(x, 8, 10, 7.5, 5.5, SN);
        pg(
          x,
          [
            [3, 11],
            [5, 2 + f],
            [8, 11],
          ],
          I.slice(2),
        );
        pg(
          x,
          [
            [7, 12],
            [10, 0],
            [13, 12],
          ],
          I.slice(2),
        );
        px(10, 2, 1, 6, '#fff');
        px(1, 14, 14, 1, '#435792');
      },
      {},
    );
    tile('frost_ice', 4, (px, f, x) => {
      px(0, 0, 16, 16, '#8fd0ee');
      const R = G.rng('fi' + f);
      for (let k = 0; k < 3; k++) {
        const a = R.i(-4, 10);
        const b = R.i(0, 12);
        px.line(a, b + 4, a + 6, b - 2, '#a9e0f6');
      }
      px.line(f * 3, 13, f * 3 + 4, 9, '#d9f6ff');
      if (f === 2) {
        px.line(4, 3, 8, 7, '#6fb2da');
        px.line(8, 7, 14, 6, '#6fb2da');
        px.line(8, 7, 7, 13, '#6fb2da');
      }
      if (f === 3) px.ell(9, 8, 4, 2, '#7bbfe4');
    });
    const edges = (n, a, b, back) =>
      tile(n, 8, (px, f) => {
        if (f < 4) {
          const E = (d, c) =>
            f === 0
              ? px(15 - d, 0, 1, 16, c)
              : f === 1
                ? px(0, 15 - d, 16, 1, c)
                : f === 2
                  ? px(d, 0, 1, 16, c)
                  : px(0, d, 16, 1, c);
          a.forEach((c, i) => c && E(i, c));
          for (let i = 0; i < 5; i++) {
            const q = (i * 5 + f * 3) % 15;
            if (f % 2) {
              px(q, f === 1 ? 15 - a.length : a.length, 2, 1, b);
            } else {
              px(f === 0 ? 15 - a.length : a.length, q, 1, 2, b);
            }
          }
        } else {
          const X = f === 4 || f === 7 ? 13 : 0;
          const Y = f < 6 ? 13 : 0;
          px(X, Y, 3, 3, a[1] || a[0]);
          px(X ? 14 : 0, Y ? 14 : 0, 2, 2, back);
          px(X ? 15 : 0, Y ? 13 : 2, 1, 1, back);
          px(X ? 13 : 2, Y ? 15 : 0, 1, 1, back);
        }
      });
    G.f3edges = edges;
    edges('frost_ice_e', ['#e8f8ff', '#c4ebfa'], '#c4ebfa', '#5a72ac');
    tile('frost_haz', 3, (px, f, x) => {
      px(0, 12, 16, 3, '#435792');
      for (const [X, h, w] of [
        [2, 7, 4],
        [6, 12, 4],
        [11, 9, 4],
      ]) {
        pg(
          x,
          [
            [X, 14],
            [X + w / 2, 14 - h],
            [X + w, 14],
          ],
          ['#7f2a6a', '#c04a8a', '#ffb0d8', '#fff'],
        );
      }
      px([3, 7, 12][f], [8, 3, 6][f], 2, 1, '#fff');
    }); // rime thorns: pink so they read as "no"
    tile('frost_crack', 1, px => {
      for (const [a, b, c, d] of [
        [7, 1, 8, 6],
        [8, 6, 4, 10],
        [8, 6, 12, 9],
        [4, 10, 5, 15],
        [12, 9, 11, 14],
      ]) {
        px.line(a, b, c, d, '#1a1c52');
      }
      px(9, 5, 1, 1, '#fff');
    });
    tile('frost_door', 1, (px, f, x) => {
      px(0, 0, 16, 16, '#262a66');
      for (let i = 0; i < 4; i++) {
        px(i * 4, 1, 3, 14, '#8fc4ec');
        px(i * 4, 1, 1, 14, '#e2f5ff');
        px(i * 4 + 2, 1, 1, 14, '#5a8acb');
      }
      px(0, 6, 16, 3, '#3a4690');
      px(6, 5, 4, 5, '#e2f5ff');
      px(7, 6, 2, 3, '#ff6aa8');
    });
    tile('frost_dec', 6, (px, f, x) => {
      if (f === 0) {
        px.ell(8, 9, 6, 3, '#a9c6ea');
        px.ell(7, 8, 4, 2, '#eef8ff');
      }
      if (f === 1) {
        pg(
          x,
          [
            [5, 13],
            [7, 5],
            [9, 13],
          ],
          I.slice(2),
        );
        pg(
          x,
          [
            [9, 13],
            [11, 8],
            [13, 13],
          ],
          I.slice(2),
        );
      }
      if (f === 2) {
        for (const [a, b] of [
          [4, 11],
          [7, 8],
          [11, 7],
          [13, 4],
        ]) {
          px(a, b, 2, 1, '#40548e');
          px(a, b + 1, 1, 1, '#40548e');
        }
      } // tiny footprints
      if (f === 3) {
        px(4, 7, 7, 2, '#d8d0e8');
        px(3, 6, 2, 1, '#d8d0e8');
        px(3, 9, 2, 1, '#d8d0e8');
        px(11, 5, 3, 4, '#d8d0e8');
        px(12, 6, 1, 1, '#262257');
      }
      if (f === 4) {
        px.line(8, 3, 8, 13, '#93b2e4');
        px.line(3, 8, 13, 8, '#93b2e4');
        px.line(5, 5, 11, 11, '#7e9ed6');
        px.line(11, 5, 5, 11, '#7e9ed6');
      }
      if (f === 5) {
        px(5, 10, 6, 3, '#c04a6a');
        px(5, 10, 6, 1, '#f08aa0');
        px(8, 9, 1, 1, '#fff');
      } // lost mitten
    });
    // ---------- props
    art('frost_icicle', 11, 26, 1, (px, f, x) => {
      pg(
        x,
        [
          [0, 0],
          [11, 0],
          [6, 26],
          [5, 26],
        ],
        I.slice(1),
      );
      px(3, 2, 1, 14, '#fff');
    });
    art(
      'frost_spike',
      18,
      26,
      3,
      (px, f, x) => {
        const h = [10, 24, 22][f];
        pg(
          x,
          [
            [2, 26],
            [9, 26 - h],
            [16, 26],
          ],
          I.slice(1),
        );
        pg(
          x,
          [
            [0, 26],
            [3, 26 - h * 0.5],
            [7, 26],
          ],
          I.slice(1),
        );
        pg(
          x,
          [
            [11, 26],
            [15, 26 - h * 0.6],
            [18, 26],
          ],
          I.slice(1),
        );
        px(8, 26 - h * 0.8, 1, h * 0.5, '#fff');
      },
      { oy: 24 },
    );
    art(
      'frost_man',
      16,
      20,
      2,
      (px, f, x) => {
        ball(x, 8, 14, 6.5, 5.5, SN);
        ball(x, 8, 6, 4.5, 4.5, SN);
        px(6, 5, 1, 2, '#171338');
        px(9, 5, 1, 2, '#171338');
        px(7, 7, 4, 1, '#ff8a3a');
        px(4, 9, 8, 2, f ? '#4a7bd0' : '#d0406a');
        px(10, 10, 2, 4, f ? '#355a9e' : '#a02a50');
        px(7, 13, 1, 1, '#171338');
        px(7, 16, 1, 1, '#171338');
        px.line(1, 10, 4, 13, '#5a3a3a');
        px.line(12, 13, 15, 9, '#5a3a3a');
        if (f) {
          px(4, 1, 8, 2, '#262257');
          px(5, -1, 6, 3, '#262257');
        }
      },
      { oy: 16 },
    );
    art(
      'frost_bra',
      14,
      22,
      3,
      (px, f, x) => {
        px(6, 11, 2, 8, N[2]);
        px(3, 19, 8, 2, N[1]);
        pg(
          x,
          [
            [1, 8],
            [13, 8],
            [10, 12],
            [4, 12],
          ],
          N,
        );
        px.ell(7, 5, 3.5, 4 + (f === 1 ? 1 : 0), '#3a9ae8');
        px.ell(7, 6, 2, 3, '#a8f0ff');
        px([5, 8, 7][f], [1, 0, 2][f], 1, 2, '#7ad8ff');
        px(6, 6, 2, 2, '#fff');
      },
      { oy: 19 },
    );
    art(
      'frost_coffin',
      18,
      26,
      1,
      (px, f, x) => {
        pg(
          x,
          [
            [4, 0],
            [14, 0],
            [18, 7],
            [15, 26],
            [3, 26],
            [0, 7],
          ],
          I.slice(1),
        );
        px(6, 7, 6, 13, '#2f3a86');
        px(7, 6, 4, 4, '#8b7ac0');
        px(7, 7, 1, 1, '#171338');
        px(10, 7, 1, 1, '#171338');
        px(6, 11, 6, 6, '#4b62b4');
        px(3, 3, 1, 15, '#fff');
        px(5, 2, 1, 5, '#fff');
      },
      { oy: 21 },
    );
    breakable('frost_snowman', 'frost_man', ['#fff', '#d3e8f8', '#a9c6ea'], { sfx: 'splash' });
    breakable('frost_coffin', 'frost_coffin', ['#e2f5ff', '#a9cbf0', '#4b62b4'], { hp: 3, type: { r: 8 } });
    G.objTypes.frost_brazier = {
      r: 5,
      solid: true,
      blockShot: false,
      light: 74,
      draw(c, o) {
        G.draw(c, 'frost_bra', G.time * 7 + o.id, o.dx, o.dy);
        G.glow(c, o.dx, o.dy - 12, 26, '#4ab8ff', 0.22);
        if (G.frame % 14 === 0) {
          G.part({ x: o.dx + rnd(-3, 3), y: o.dy - 16, vy: -18, life: 0.6, col: '#a8f0ff' });
        }
      },
    };
    // ---------- bullets: hot pink cores on the blue floor (Rime), lime/violet (Aurora)
    bk(
      'frost_shard',
      13,
      7,
      2.6,
      (px, f, x) => {
        pg(
          x,
          [
            [0, 3.5],
            [5, 0],
            [13, 3.5],
            [5, 7],
          ],
          '#ff3d8f',
        );
        pg(
          x,
          [
            [2, 3.5],
            [5, 1.5],
            [11, 3.5],
            [5, 5.5],
          ],
          '#ffc0e0',
        );
        px(4, 3, 5, 1, '#fff');
      },
      { orient: true },
    );
    bk(
      'frost_flake',
      11,
      11,
      3,
      (px, f, x) => {
        for (let i = 0; i < 3; i++) {
          const a = (i * PI) / 3 + 0.26;
          px.line(5 - cos(a) * 5, 5 - sin(a) * 5, 5 + cos(a) * 5, 5 + sin(a) * 5, '#ff5aa0', 2);
        }
        px.disc(5.5, 5.5, 3, '#ffd0e8');
        px(4, 4, 3, 3, '#fff');
      },
      { spin: 3 },
    );
    bk(
      'frost_ball',
      15,
      15,
      5.4,
      (px, f, x) => {
        px.disc(7.5, 7.5, 7.5, '#ff4f9a');
        ball(x, 7.5, 7.5, 6, 6, ['#d39ad0', '#ffd6ea', '#fff', '#fff']);
      },
      { spin: 5 },
    );
    bk('frost_lime', 9, 9, 3.1, dot(4.5, '#1fd86a', '#c8ffb0'), { n: 2 });
    bk('frost_viol', 9, 9, 3.1, dot(4.5, '#b03cff', '#f0c4ff'), { n: 2 });
    bk(
      'frost_held',
      13,
      9,
      3,
      (px, f, x) => {
        const c = f ? ['#ff3d8f', '#ffc0e0'] : ['#3a8ae0', '#c0ecff'];
        pg(
          x,
          [
            [0, 4.5],
            [4, 0],
            [13, 4.5],
            [4, 9],
          ],
          c[0],
        );
        pg(
          x,
          [
            [2, 4.5],
            [5, 2],
            [11, 4.5],
            [5, 7],
          ],
          c[1],
        );
        px(4, 4, 5, 1, '#fff');
      },
      { orient: true, n: 2 },
    );
    held('frost_held');
    // ---------- enemy art
    // Rimeling — an indigo snow-imp that belly-slides like it is the best day of its life

    // Hoarfrost Archer — hooded, patient, furious about the draught

    // Shiver Wisp — a cold little soul with orbiting splinters

    art('frost_splint', 5, 8, 1, (px, f, x) => {
      pg(
        x,
        [
          [2.5, 0],
          [5, 4],
          [2.5, 8],
          [0, 4],
        ],
        I.slice(3),
      );
    });
    // Glacier Brute — a wall that got bored

    // Abbot of the Six Arms — a very long beard, a very slow sermon

    // ---------- enemies
    const E = G.enemies;
    const S = G.draw;
    const bob = (e, k = 4, a = 1) => sin(e.t * k) * a;
    E.frost_mite = {
      name: 'Rime Biter',
      floor: 3,
      hp: 20,
      speed: 46,
      r: 6,
      cost: 1,
      color: '#7596d8',
      draw(c, e, o) {
        if (e.anim === 1) {
          S(c, 'frost_mite', 0, e.x + (G.frame % 4 < 2 ? 1 : -1), e.y, { ...o, sx: 1.12, sy: 0.82 });
        } else if (e.anim === 2) {
          S(c, 'frost_mite', 4 + (((e.at * 12) | 0) % 2), e.x, e.y, { ...o, flip: cos(e.aux) < 0 });
        } else {
          S(c, 'frost_mite', ((e.t * 8) | 0) % 4, e.x, e.y, o);
        }
        if (e.anim === 2 && G.frame % 2) {
          G.part({
            x: e.x - cos(e.aux) * 7,
            y: e.y + 4,
            vx: rnd(-20, 20),
            vy: rnd(-26, -6),
            life: 0.35,
            col: '#fff',
            grav: 60,
          });
        }
        if (e.anim === 1) G.text(c, '!', e.x, e.y - 20, '#ff6aa8', 'c');
      },
      *brain(e) {
        G.setAnim(e, 0);
        const w = G.R.range(0.7, 1.5);
        yield* during(w, d => G.ai.chase(e, d));
        if (G.ai.dist(e) > 150) return;
        G.setAnim(e, 1);
        e.aux = G.r2(G.ai.aim(e, 0.5));
        yield 0.5;
        G.setAnim(e, 2);
        G.castSfx('dash', e.x, e.y);
        let a = e.aux;
        let n = 0;
        let hit = 0;
        yield* during(0.85, (d, t) => {
          const X = e.x;
          const Y = e.y;
          if (hit < 2 && G.ai.go(e, a, 175 * (1 - t * 0.7), d)) {
            hit++;
            const hx = Math.abs(e.x - X) < 0.4;
            a = hx ? PI - a : -a;
            e.aux = G.r2(a);
            G.castSfx('clink', e.x, e.y);
          }
          if (t > n * 0.2 + 0.1) {
            n++;
            G.shoot({
              k: 'frost_shard',
              x: e.x,
              y: e.y,
              a: a + PI + (n % 2 ? 0.9 : -0.9),
              s: 52,
              life: 2.6,
              src: 'a Rime Biter',
            });
          }
        });
        G.setAnim(e, 0);
        yield 0.5;
      },
    };
    E.frost_archer = {
      name: 'Hoarfrost Archer',
      floor: 3,
      hp: 28,
      speed: 42,
      r: 7,
      cost: 2,
      color: '#5a63a8',
      draw(c, e, o) {
        const dr = e.anim === 1;
        const a = dr || e.anim === 2 ? e.aux : e.face < 0 ? PI - 0.25 : 0.25;
        S(c, 'frost_arch', dr || e.anim === 2 ? 0 : ((e.t * 6) | 0) % 4, e.x, e.y, o);
        const k = dr ? Math.min(2, e.at * 3.4) : 0;
        const bx = e.x + cos(a) * 9;
        const by = e.y - 4 + sin(a) * 7;
        S(c, 'frost_bow', k, bx, by, { rot: a, flash: o.flash });
        if (dr) {
          S(c, 'bk_frost_shard', 0, bx - cos(a) * (k * 2 - 3), by - sin(a) * (k * 2 - 3), { rot: a });
        }
        if (dr) {
          c.globalAlpha = 0.25 + e.at * 0.5;
          c.fillStyle = '#ff4f9a';
          for (let i = 3; i < 26; i++) {
            c.fillRect((e.x + cos(a) * i * 9) | 0, (e.y - 4 + sin(a) * i * 9) | 0, 2, 1);
          }
          c.globalAlpha = 1;
        }
      },
      *brain(e) {
        G.setAnim(e, 0);
        yield* during(G.R.range(1, 1.8), d => G.ai.strafe(e, d, 90, 150));
        G.setAnim(e, 1);
        e.aux = G.r2(G.ai.aim(e));
        yield* during(0.45, d => {
          e.aux = G.r2(G.turn(e.aux, G.ai.aim(e, 0.5), 2 * d));
        });
        yield 0.3;
        G.setAnim(e, 2);
        const b = { k: 'frost_shard', y: e.y - 4 };
        P(e, 'line', { ...b, n: 3, a: e.aux, s: 130, s2: 185, sfx: 'arrow' });
        P(e, 'fan', { ...b, n: 4, a: e.aux, arc: 1.3, s: 88 });
        yield 0.6;
      },
    };
    E.frost_wisp = {
      name: 'Cold Wisp',
      floor: 3,
      hp: 22,
      speed: 40,
      r: 7,
      cost: 2,
      color: '#8fd8f8',
      fly: true,
      light: 34,
      draw(c, e, o) {
        const y = e.y - 5 + bob(e, 3, 2);
        const ex = e.anim === 1 ? 7 + e.at * 13 : 13;
        S(c, 'frost_wisp', e.t * 7, e.x, y, { ...o, sx: e.anim === 1 ? 1 + sin(e.at * 40) * 0.08 : 1 });
        if (e.anim !== 2 || e.at > 0.8) {
          for (let i = 0; i < 6; i++) {
            const a = e.t * (e.anim === 1 ? 7 : 2.2) + (i * TAU) / 6;
            S(c, 'frost_splint', 0, e.x + cos(a) * ex, y + 2 + sin(a) * ex * 0.7, { rot: a + PI / 2 });
          }
        }
      },
      *brain(e) {
        G.setAnim(e, 0);
        yield* during(G.R.range(1.2, 2), d => G.ai.strafe(e, d, 60, 110));
        G.setAnim(e, 1);
        G.castSfx('chime', e.x, e.y);
        yield 0.6;
        G.setAnim(e, 2);
        const a = G.R.range(0, 1);
        P(e, 'ring', { k: 'frost_flake', n: 6, a, s: 74, w: 0.9, sfx: 'ice', life: 3.5 });
        P(e, 'ring', { k: 'frost_flake', n: 6, a, s: 74, w: -0.9, life: 3.5 });
        yield 0.8;
      },
      onDeath(e) {
        P(e, 'ring', { k: 'frost_flake', n: 6, a: G.ai.aim(e) + PI / 6, s: 60, life: 2.4 });
      },
    };
    E.frost_golem = {
      name: 'Glacier Brute',
      floor: 3,
      hp: 78,
      speed: 24,
      r: 12,
      cost: 4,
      color: '#a9cbf0',
      heavy: true,
      barY: 14,
      draw(c, e, o) {
        const u = e.anim === 1 ? Math.min(1, e.at * 3) : e.anim === 2 ? Math.max(-0.3, 0.9 - e.at * 14) : 0;
        const f = e.anim ? 0 : ((e.t * 4) | 0) % 4;
        const m = e.face;
        const sw = e.anim ? 0 : sin(e.t * 6) * 3;
        S(c, 'frost_fist', 0, e.x - 16 * m, e.y - 1 - u * 20 + sw, o);
        S(c, 'frost_golem', f, e.x, e.y + (e.anim === 1 ? -u * 2 : 0), o);
        S(c, 'frost_fist', 0, e.x + 16 * m, e.y + 1 - u * 20 - sw, o);
      },
      *brain(e) {
        G.setAnim(e, 0);
        yield* during(G.R.range(1.4, 2.2), d => {
          if (G.ai.dist(e) > 40) G.ai.chase(e, d);
        });
        G.setAnim(e, 1);
        const a = G.ai.aim(e);
        e.face = cos(a) > 0 ? 1 : -1;
        if (G.ai.dist(e) < 58) {
          SK(e, { shape: 'circle', r: 40, delay: 0.8, style: 'ice', kb: 120, sfx: 'stomp' });
          yield 0.8;
          G.setAnim(e, 2);
          G.castFx('f3_ring', e.x, e.y, { b: 46, c: '#dff6ff' });
          P(e, 'ring', { k: 'frost_shard', n: 14, a, s: 80 });
          yield 0.8;
        } else {
          for (let i = 1; i <= 7; i++) {
            const x = e.x + cos(a) * i * 21;
            const y = e.y + sin(a) * i * 21;
            if (!G.walkable(G.tileAt(x, y))) break;
            G.strike({
              team: 'e',
              shape: 'circle',
              x,
              y,
              r: 11,
              delay: 0.6 + i * 0.11,
              active: 0.3,
              dmg: 1,
              style: 'ice',
              look: 'spike',
              src: 'a Glacier Brute',
            });
          }
          yield 0.62;
          G.setAnim(e, 2);
          G.castSfx('stomp', e.x, e.y);
          P(e, 'fan', { k: 'frost_ball', n: 2, a, arc: 1.1, s: 70 });
          yield 1;
        }
      },
    };
    E.frost_abbot = {
      name: 'The Six-Armed Abbot',
      floor: 3,
      hp: 38,
      speed: 26,
      r: 8,
      cost: 3,
      color: '#7a62b8',
      barY: 16,
      draw(c, e, o) {
        const y = e.y - 3 + bob(e, 2, 1.5);
        const k = e.anim === 1 ? 1 + Math.min(0.5, e.at * 0.5) : 1;
        S(c, 'frost_halo', 0, e.x, y - 15, { rot: e.t * (e.anim === 1 ? 4 : 0.6), sx: k, alpha: 0.9 });
        S(c, 'frost_abb', e.t * 3, e.x, y, o);
      },
      *brain(e) {
        G.setAnim(e, 0);
        yield* during(G.R.range(1.2, 1.8), d => G.ai.strafe(e, d, 80, 140));
        G.setAnim(e, 1);
        G.castSfx('bell', e.x, e.y);
        yield 0.5;
        const t = near(e);
        const L = [];
        const a0 = G.R.range(0, 1);
        const D = G.clamp(G.dist(e.x, e.y, t.x, t.y), 60, 120);
        const q = G.ai.aim(e);
        const X = e.x + cos(q) * D * 0.45;
        const Y = e.y - 6 + sin(q) * D * 0.45;
        for (let i = 0; i < 6; i++) {
          const a = a0 + (i * PI) / 3;
          for (const [r, s] of [
            [14, 0],
            [26, 0],
            [26, 0.35],
            [26, -0.35],
          ]) {
            const x = X + cos(a + s) * r;
            const y = Y + sin(a + s) * r;
            if (G.shootable(G.tileAt(x, y))) L.push([x, y, a + s * 0.6, 0.8]);
          }
        }
        hang(L.flat(), { k: 'frost_held', s: 76, life: 4, sfx: 'ice', src: 'the Six-Armed Abbot' });
        for (const o of G.enemiesIn(e.x, e.y, 90)) {
          if (o !== e && !G.enemies[o.type].boss && o.hp < o.maxHp) {
            o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.15);
            G.castFx('heal', o.x, o.y);
          }
        }
        yield 1.3;
      },
    };
    // ---------- miniboss: Grandfather Drift, a mammoth who has been napping since the last ice age and resents the interruption

    E.frost_mammoth = {
      name: 'The Avalanche',
      title: 'Woken Early',
      floor: 3,
      hp: 430,
      speed: 30,
      r: 19,
      cost: 9,
      color: '#7468b8',
      heavy: true,
      barY: 28,
      immune: ['stun'],
      sh: 8,
      think(e) {
        const b = box(e);
        e.x = G.clamp(e.x, b.x0 + 24, b.x1 - 24);
        e.y = G.clamp(e.y, b.y0 + 14, b.y1 - 12);
      },
      draw(c, e, o) {
        const m = e.face;
        const run = e.anim === 2;
        const k = e.anim === 1 ? Math.min(1, e.at * 2) : 0;
        const up = e.anim === 3 ? Math.max(0, sin(Math.min(1, e.at / 0.9) * PI)) : 0;
        const sh = e.anim === 1 ? (G.frame % 4 < 2 ? 1 : 0) : 0;
        const f = e.anim === 0 ? e.t * 4 : run ? e.at * 14 : 0;
        c.save();
        c.translate(Math.round(e.x) + sh, Math.round(e.y));
        c.scale(m, 1);
        if (up) {
          c.translate(-14, 0);
          c.rotate(-up * 0.35);
          c.translate(14, 0);
        }
        if (run) c.rotate(0.05);
        const q = { flash: o.flash };
        S(c, 'frost_tusk', 0, 23, -4, { ...q, rot: -k * 0.3 });
        S(c, 'frost_mam', f, 0, 0, q);
        S(c, 'frost_trunk', 0, 26, -10, {
          ...q,
          rot: -0.15 - k * 0.9 - up * 1.4 + sin(e.t * 2) * 0.12 - (e.anim === 4 ? 1.1 : 0),
        });
        S(c, 'frost_tusk', 0, 19, -2, { ...q, rot: -k * 0.3 });
        c.restore();
        if (run && G.frame % 2) {
          G.part({
            x: e.x - cos(e.aux) * 20,
            y: e.y + 8 + rnd(-4, 4),
            vy: rnd(-30, -5),
            life: 0.5,
            col: '#fff',
            size: 2,
          });
        }
        if (e.anim === 1 && G.frame % 6 === 0) {
          G.part({ x: e.x + m * 30, y: e.y + 4, vx: m * 40, vy: 4, life: 0.5, col: '#dff', size: 3, drag: 3 });
        }
      },
      *brain(e) {
        const k = G.R.pick(e.data.last === 1 ? [0, 2, 3] : e.data.last === 2 ? [0, 1, 3] : [0, 1, 2, 3]);
        const mad = e.hp < e.maxHp * 0.5;
        e.data.last = k;
        G.setAnim(e, 0);
        yield* during(0.7, d => G.ai.chase(e, d, 34));
        if (k <= 1) {
          for (let j = 0; j < (mad ? 3 : 2); j++) {
            G.setAnim(e, 1);
            e.aux = G.r2(G.ai.aim(e, 0.3));
            e.face = cos(e.aux) > 0 ? 1 : -1;
            SK(e, {
              shape: 'line',
              ang: e.aux,
              len: 190,
              w: 34,
              delay: 0.75,
              active: 0.004,
              dmg: 0,
              style: 'ice',
              quiet: 1,
            });
            yield 0.75;
            G.setAnim(e, 2);
            G.castSfx('stomp', e.x, e.y);
            let stop = 0;
            let n = 0;
            yield* during(0.95, (d, t) => {
              if (stop) return;
              if (
                G.ai.go(e, e.aux, 215, d) ||
                !inB(box(e), e.x, e.y, 15) ||
                e.x < box(e).x0 + 26 ||
                e.x > box(e).x1 - 26
              ) {
                stop = 1;
                G.castSfx('explode', e.x, e.y);
                G.castFx('f3_ring', e.x, e.y, { b: 60, c: '#fff' });
                P(e, 'ring', { k: 'frost_shard', n: 16, a: rnd(0, 1), s: 86 });
                for (let i = 0; i < (mad ? 7 : 5); i++) {
                  const s = G.freeSpot(e.room, 0);
                  G.strike({
                    team: 'e',
                    shape: 'circle',
                    x: s.x,
                    y: s.y,
                    r: 13,
                    delay: 0.8 + i * 0.14,
                    dmg: 1,
                    style: 'ice',
                    look: 'icicle',
                    src: 'a falling icicle',
                  });
                }
              }
              if (t > n * 0.12) {
                n++;
                for (const s of [-1, 1]) {
                  G.shoot({
                    k: 'frost_flake',
                    x: e.x,
                    y: e.y,
                    a: e.aux + (s * PI) / 2,
                    s: 16,
                    acc: 34,
                    max: 70,
                    life: 3,
                    src: 'The Avalanche',
                  });
                }
              }
            });
            G.setAnim(e, 0);
            yield 0.55;
          }
        } else if (k === 2) {
          G.setAnim(e, 4);
          G.castSfx('wind', e.x, e.y);
          yield 0.6;
          const a = G.ai.aim(e);
          for (let i = 0; i < (mad ? 5 : 4); i++) {
            P(e, 'fan', {
              x: e.x + e.face * 28,
              y: e.y - 6,
              k: 'frost_ball',
              n: 3 + (i % 2),
              arc: 0.9,
              a: G.turn(a, G.ai.aim(e), 0.5),
              s: 92,
              bounce: 1,
              life: 4,
              end: 'ring5',
              sfx: 'eshootBig',
            });
            yield 0.42;
          }
          yield 0.4;
        } else {
          for (let i = 0; i < (mad ? 3 : 2); i++) {
            G.setAnim(e, 0);
            yield 0.06;
            G.setAnim(e, 3);
            SK(e, { shape: 'circle', r: 44, delay: 0.85, dmg: 2, style: 'ice', kb: 150, sfx: 'stomp' });
            yield 0.85;
            G.castFx('f3_ring', e.x, e.y, { b: 90, c: '#dff6ff' });
            const g = G.ai.aim(e) + G.R.range(-0.7, 0.7);
            P(e, 'ring', { k: 'frost_flake', n: 30, a: g, gap: [g, 0.34], s: 82 });
            P(e, 'ring', { k: 'frost_shard', n: 10, a: g + 0.3, s: 118 });
            yield 0.35;
          }
          yield 0.5;
        }
      },
    };
    G.f3 = { box, atk: {} }; // atk: boss attack generators, exposed for G.setBrain in tests
    // ---------- BOSS: Rime & Aurora, the Sisters Unthawed. frost_sisters (Rime) owns the fight; frost_aurora is a linked puppet that forwards damage.

    const HA = ['#c8ffb0', '#5affa8', '#3affa0', '#2fd8b0', '#2fa8d0', '#5a78f0', '#8a5af0', '#b04af0', '#d04ad8'];
    const HR = ['#fff', '#e2f8ff', '#c4e8ff', '#9fd0f6', '#7fb0ec'];
    function hair(c, e, x, y, pal, n) {
      const m = -e.face;
      for (const pass of [0, 1]) {
        for (let s = 0; s < 2; s++) {
          for (let i = 0; i < n; i++) {
            const k = i / n;
            const w = Math.max(1, Math.round((1 - k) * 5)) + (pass ? 0 : 2);
            const X = x + m * (4 + i * 1.7) + s * 2;
            const Y = y + i * (0.55 + s * 0.5) + sin(e.t * 3.4 - i * 0.42 + s * 1.7) * (1 + i * 0.28);
            c.fillStyle = pass ? pal[Math.min(pal.length - 1, (k * pal.length) | 0)] : '#0b0910';
            c.fillRect(Math.round(X - w / 2), Math.round(Y - w / 2), w, w);
          }
        }
      }
    }
    function drawSis(c, e, o, spr, pal, n) {
      const v = !!(e.flags & 32);
      const y = e.y - 4 + sin(e.t * 2.3 + e.id) * 2;
      const f = e.anim === 1 ? 2 : e.anim === 2 ? 4 : 0;
      const sp = e.anim === 2 ? (Math.floor(e.at * 9) % 2 ? -1 : 1) : 1;
      c.globalAlpha = v ? 0.5 : 1;
      if (e.anim === 5) {
        const k = Math.min(1, e.at / 1.6);
        c.globalAlpha = k * 0.9;
        G.draw(c, 'frost_coffin', 0, e.x, e.y + 4, { sx: 1.7, sy: 1.7 * k });
        c.globalAlpha = Math.max(0, k - 0.4);
      }
      if (e.anim !== 5) hair(c, e, e.x, y - 26, pal, n);
      const ln = leanOf(e);
      const sv = speedOf(e);
      const dz = e.anim === 6;
      G.draw(c, spr, dz ? 0 : f + (((e.t * 5) | 0) % 2), e.x, y + (dz ? 5 : 0), {
        ...o,
        flip: e.face * sp < 0,
        rot: dz ? sin(e.at * 3) * 0.16 : ln,
        sy: dz ? 0.9 : 1,
      });
      if (dz) dazed(c, e, y - 42);
      if (sv > 110 && G.frame % 2) {
        G.part({
          x: e.x - Math.sign(ln || 1) * 6,
          y: e.y + 8,
          vx: -ln * 160 + rnd(-10, 10),
          vy: rnd(-34, -8),
          grav: 90,
          life: 0.4,
          col: '#fff',
        });
      }
      c.globalAlpha = 1;
      if (v) {
        c.strokeStyle = '#dff6ff';
        c.globalAlpha = 0.45;
        c.beginPath();
        c.ellipse(e.x, y - 10, 21, 29, 0, 0, TAU);
        c.stroke();
        c.globalAlpha = 0.8;
        for (let i = 0; i < 3; i++) {
          const a = e.t * 1.6 + i * 2.1;
          c.fillStyle = '#fff';
          G.dot(c, (e.x + cos(a) * 21) | 0, (y - 10 + sin(a) * 29) | 0, 2);
        }
        c.globalAlpha = 1;
      }
      if (G.frame % 5 === 0) {
        G.part({
          x: e.x + rnd(-12, 12),
          y: e.y + 4,
          vy: rnd(-4, 10),
          life: 0.7,
          col: pal[(Math.random() * pal.length) | 0],
        });
      }
    }
    E.frost_aurora = {
      name: 'The Second Widow',
      floor: 3,
      hp: 9999,
      r: 13,
      touch: 1,
      color: '#5affa8',
      fly: true,
      anchored: true,
      heavy: true,
      drawHidden: true,
      light: 80,
      sh: 6,
      immune: ['burn', 'poison', 'slow', 'stun'],
      draw(c, e, o) {
        drawSis(c, e, o, 'frost_auro', HA, 17);
      },
      onHurt(e, dmg, pid) {
        const m = e.data.main;
        if (m && !m.dead && !(m.flags & 16)) {
          m.hp -= boostHurt(m, dmg);
          m.lastPid = pid;
          if (m.hp <= 0) G.killEnemy(m, pid);
        }
        return 0;
      },
    };
    const both = e => [e, e.data.sis || e];
    const front = e => (e.data.fr ? e.data.sis : e);
    const back = e => (e.data.fr ? e : e.data.sis);
    const veil = (e, f) => {
      e.data.fr = f;
      const [a, b] = both(e);
      const duo = e.data.ph === 2;
      a.flags = f && !duo ? a.flags | 32 : a.flags & ~32;
      b.flags = !f && !duo ? b.flags | 32 : b.flags & ~32;
    };
    function* glide2(e, ax, ay, bx, by, d) {
      const [a, s] = both(e);
      const g = glide(a, ax, ay, d);
      const h = glide(s, bx, by, d);
      let r = 0;
      g.next();
      h.next();
      while (true) {
        const dt = (yield 0) || G.DT;
        const p = g.next(dt).done;
        const q = h.next(dt).done;
        if (p && q) break;
        if (r++ > 600) break;
      }
    }
    /** always skating: the pair trace a figure eight across the room, half a lap apart */
    const eight = (b, t) => {
      const c = cos(t);
      const q = sin(t);
      const d = 1 + q * q;
      return [b.cx + (c / d) * (b.w / 2 - 34), b.cy + 10 + ((q * c) / d) * (b.h / 2 - 32) * 2.7];
    };
    function* lap(e, dur, v, fn) {
      const [a, s] = both(e);
      const b = box(e);
      let t = 0;
      let bd = 1e9;
      for (let i = 0; i < 48; i++) {
        const q = (i / 48) * TAU;
        const [x, y] = eight(b, q);
        const d = G.dist(x, y, a.x, a.y) + G.dist(...eight(b, q + PI), s.x, s.y);
        if (d < bd) {
          bd = d;
          t = q;
        }
      }
      if (bd > 50) yield* glide2(e, ...eight(b, t), ...eight(b, t + PI), Math.min(0.9, 0.25 + bd / 700));
      yield* during(dur, (dt, T0) => {
        const [x0, y0] = eight(b, t);
        const [x1, y1] = eight(b, t + 0.02);
        const w = (0.02 / Math.max(0.2, G.dist(x0, y0, x1, y1))) * v * dt;
        t += w;
        for (const [q, o] of [
          [a, 0],
          [s, PI],
        ]) {
          const [x, y] = eight(b, t + o);
          if (Math.abs(x - q.x) > 0.3) q.face = x > q.x ? 1 : -1;
          q.x = x;
          q.y = y;
        }
        if (fn) fn(dt, T0);
      });
    }
    /** razor eights: every edge they cut stays sharp for a while. Phase 3: the ribbon is stretched between them */
    function* razors(e) {
      const ph = e.data.ph || 0;
      const [a, s] = both(e);
      const D = ph === 2 ? 5.4 : 4.6;
      yield* lap(e, 0.35, 150);
      G.castSfx('dash', a.x, a.y);
      haz('trail', { eid: a.id, dur: D, life: D + 3, c: '#ff4f9a', src: 'a razor edge' });
      haz('trail', { eid: s.id, dur: D, life: D + 3, c: '#3affa0', src: 'a razor edge' });
      let r = 0;
      if (ph === 2) {
        r = haz('ribbon', { a: a.id, b: s.id, eid: a.id, arm: 1, life: D, src: 'the aurora, pulled tight' });
      }
      let n = 0;
      yield* lap(e, D, 185 + ph * 25, (dt, t) => {
        if (t > 0.8 + n * 1.3) {
          n++;
          const f = front(e);
          P(f, 'fan', { y: f.y + 4, k: 'frost_shard', n: 3, arc: 0.5, a: G.ai.aim(f), s: 104, sfx: 'ice' });
        }
      });
      if (r) hzDel(r);
    }
    HK.ribbon = {
      hit(h, p) {
        const a = G.enemy(h.a);
        const b = G.enemy(h.b);
        return a && b && segD(p.x, p.y - 4, a.x, a.y - 12, b.x, b.y - 12) < 5;
      },
      draw(h, c, L) {
        if (!L) return;
        const a = G.enemy(h.a);
        const b = G.enemy(h.b);
        if (!a || !b) return;
        const on = h.t >= h.arm;
        const k = on ? 1.5 : 9 * (1 - h.t / h.arm) + 2;
        const n = 22;
        for (const [col, w, o] of on
          ? [
              ['#17061c', 9, 0],
              ['#8a5af0', 7, 0],
              ['#2fd8b0', 4, -1],
              ['#c8ffb0', 2, 0],
              ['#fff', 1, 0],
            ]
          : [
              ['#8a5af0', 3, 3],
              ['#3affa0', 2, 0],
            ]) {
          c.beginPath();
          for (let i = 0; i <= n; i++) {
            const q = i / n;
            const x = G.lerp(a.x, b.x, q);
            const y = G.lerp(a.y, b.y, q) - 12 + sin(q * 14 - h.t * 12) * k * sin(q * PI) + o;
            if (i) {
              c.lineTo(x, y);
            } else {
              c.moveTo(x, y);
            }
          }
          c.globalAlpha = on ? 1 : 0.5;
          c.strokeStyle = col;
          c.lineWidth = w;
          c.stroke();
        }
        if (on && G.frame % 2) {
          const q = Math.random();
          G.part({
            x: G.lerp(a.x, b.x, q),
            y: G.lerp(a.y, b.y, q) - 10,
            vy: 20,
            life: 0.5,
            col: q < 0.5 ? '#5affa8' : '#b06aff',
          });
        }
      },
    };
    /** the clothesline: a ribbon from wall to wall, swept up and down the room; then one end is planted and the other swings it round */
    function* clothesline(e) {
      const [a, s] = both(e);
      const b = box(e);
      const ph = e.data.ph || 0;
      const T1 = b.h / (165 + ph * 20);
      const up = near(e).y < b.cy;
      const ya = up ? b.y1 - 24 : b.y0 + 34;
      const yb = up ? b.y0 + 34 : b.y1 - 24;
      yield* glide2(e, b.x0 + 18, ya, b.x1 - 18, ya, 0.8);
      a.face = 1;
      s.face = -1;
      G.setAnim(a, 1);
      G.setAnim(s, 1);
      G.castSfx('ribbon', b.cx, ya);
      const r = haz('ribbon', { a: a.id, b: s.id, eid: a.id, arm: 0.85, life: 20, src: 'the aurora, pulled tight' });
      yield 0.85;
      for (let i = 0; i < 2 + (ph > 1); i++) {
        const y = i % 2 ? ya : yb;
        const k = G.R.pick([-1, 0, 1]) * 26;
        G.castSfx('dash', b.cx, y);
        yield* glide2(e, b.x0 + 18, y + k * 0.5, b.x1 - 18, y - k * 0.5, T1);
        G.shake(2);
        yield 0.5;
      }
      const f = front(e);
      const o = back(e);
      const R = Math.min(b.h / 2 - 26, 128);
      const q0 = G.ang(b.cx, b.cy, o.x, o.y);
      yield* f === a
        ? glide2(e, b.cx, b.cy + 6, b.cx + cos(q0) * R, b.cy + 6 + sin(q0) * R, 0.7)
        : glide2(e, b.cx + cos(q0) * R, b.cy + 6 + sin(q0) * R, b.cx, b.cy + 6, 0.7);
      G.setAnim(f, 2);
      const dir = G.R.pick([-1, 1]);
      const W = 1.55 + ph * 0.2;
      yield* during((TAU * 1.25) / W, (dt, t) => {
        const q = q0 + dir * W * t * Math.min(1, t * 1.5);
        {
          const p = near(e);
          const g = G.ang(f.x, f.y, p.x, p.y);
          f.x = G.clamp(f.x + cos(g) * 26 * dt, b.cx - 50, b.cx + 50);
          f.y = G.clamp(f.y + sin(g) * 20 * dt, b.cy - 16, b.cy + 22);
        }
        o.x = f.x + cos(q) * R;
        o.y = f.y + sin(q) * R;
        o.face = -sin(q) * dir > 0 ? 1 : -1;
      });
      hzDel(r);
      G.castFx('f3_ring', f.x, f.y, { b: 40, c: '#5affa8' });
      G.setAnim(a, 0);
      G.setAnim(s, 0);
    }
    /** the rally. Orb passes sister to sister, through wherever you are standing, faster each time. Hit it (3 shots, a swing, or a dash at the last moment) and it goes back; from the third stroke on, she cannot return it */
    HK.orb = {
      step(h) {
        const k = Math.min(1, (h.lt = (h.lt || 0) + G.DT));
        const q = Math.min(1, h.lt / h.T);
        h.x = G.lerp(h.x0, h.x1, q);
        h.y = G.lerp(h.y0, h.y1, q);
        if (h.cool > 0) {
          h.cool -= G.DT;
          return;
        }
        if (h.mine) return;
        for (const b of G.bullets) {
          if (b.mine && b.life > 0 && G.dist(b.x, b.y, h.x, h.y) < h.r + b.r + 4) {
            b.life = 0;
            h.hits = (h.hits || 0) + 1;
            G.fx('spark', b.x, b.y, { color: '#ff8ab8' });
            G.toHost('f3_tap', h.id, 1);
          }
        }
        for (const s of G.strikes) {
          if (
            s.team === 'p' &&
            s.mine &&
            s.t >= s.delay &&
            !(s.f3o === h.id + ':' + h.n) &&
            G.inStrike(s, h.x, h.y, h.r)
          ) {
            s.f3o = h.id + ':' + h.n;
            G.toHost('f3_tap', h.id, 3);
          }
        }
        for (const p of G.locals()) {
          if (p.dashT > 0 && h.dn !== h.n && G.dist(p.x, p.y, h.x, h.y) < h.r + 15) {
            h.dn = h.n;
            G.toHost('f3_tap', h.id, 3);
            G.castFx('perfect', p.x, p.y);
            p.dashCdT *= 0.5;
          }
        }
      },
      hit(h, p) {
        return !h.mine && p.dashT <= 0 && G.dist(p.x, p.y - 3, h.x, h.y) < h.r + p.hitR - 1;
      },
      on(h, p) {
        G.damagePlayer(p, G.dmgOf(h.dmg), 'a returned snow-orb', G.ang(h.x0, h.y0, h.x1, h.y1));
        G.toHost('f3_got', h.id, p.id);
      },
      draw(h, c, L) {
        if (!L) {
          G.pen(c).ell(h.x, h.y + 10, h.r, h.r * 0.4, 'rgba(10,10,40,.45)');
          if (!h.mine) {
            c.globalAlpha = 0.35;
            c.setLineDash([3, 4]);
            c.strokeStyle = '#ff8ab8';
            c.beginPath();
            c.moveTo(h.x, h.y);
            c.lineTo(h.x1, h.y1);
            c.stroke();
          }
          return;
        }
        G.draw(c, 'bk_frost_ball', 0, h.x, h.y, { rot: h.t * 9, sx: h.r / 7.5 });
        if (h.mine) G.glow(c, h.x, h.y, 24, '#9ff4ff', 0.6);
        G.part({ x: h.x + rnd(-4, 4), y: h.y + rnd(-4, 4), life: 0.3, col: h.mine ? '#9ff4ff' : '#ffc0e0', size: 2 });
      },
    };
    function* rally(e) {
      const S2 = both(e);
      const b = box(e);
      const cl = (x, y) => [G.clamp(x, b.x0 + 24, b.x1 - 24), G.clamp(y, b.y0 + 34, b.y1 - 24)];
      let from = 0;
      let t = near(e);
      const q0 = G.ang(t.x, t.y, S2[0].x, S2[0].y);
      {
        const A = cl(t.x + cos(q0) * 130, t.y + sin(q0) * 110);
        const Z = cl(t.x - cos(q0) * 130, t.y - sin(q0) * 110);
        yield* glide2(e, ...A, ...Z, 0.75);
      }
      G.setAnim(S2[0], 1);
      G.castSfx('summon', S2[0].x, S2[0].y);
      S2[0].face = S2[1].x > S2[0].x ? 1 : -1;
      const id = haz('orb', {
        eid: e.id,
        x: S2[0].x,
        y: S2[0].y - 26,
        x0: S2[0].x,
        y0: S2[0].y - 26,
        x1: S2[0].x,
        y1: S2[0].y - 26,
        T: 1,
        r: 9,
        n: 0,
        life: 40,
        dmg: 1,
        arm: 0.7,
      });
      GOT[id] = 0;
      yield 0.7;
      let str = 0;
      for (let n = 0; n < 9; n++) {
        const A = S2[from];
        const Z = S2[1 - from];
        const h = hzGet(id);
        if (!h) break;
        t = near(e);
        const a = G.ang(h.x, h.y, t.x, t.y - 3);
        const r = ray(b, h.x, h.y, a, 26);
        const D = Math.max(70, Math.min(r.d, G.dist(h.x, h.y, t.x, t.y) + 120));
        const [x1, y1] = [h.x + cos(a) * D, h.y + sin(a) * D];
        const v = 128 * Math.pow(1.17, n);
        const T1 = G.dist(h.x, h.y, x1, y1) / v;
        TAP[id] = 0;
        G.setAnim(A, 2);
        hzSet(id, { x0: h.x, y0: h.y, x1, y1, T: T1, lt: 0, n: n + 1, mine: 0, hits: 0, cool: 0.1 });
        G.castSfx('heavySlash', h.x, h.y);
        const g = glide(Z, x1 + cos(a) * 10, y1 + 6 + sin(a) * 8, Math.max(0.25, T1 * 0.92));
        let k = 0;
        let bat = 0;
        g.next();
        while (k < T1) {
          const d = (yield 0) || G.DT;
          k += d;
          g.next(d);
          if (GOT[id]) break;
          if ((TAP[id] || 0) >= 3) {
            bat = 1;
            break;
          }
        }
        G.setAnim(A, 0);
        if (GOT[id]) break;
        if (bat) {
          str++;
          const o = hzGet(id);
          const Y = G.dist(o.x, o.y, Z.x, Z.y) < G.dist(o.x, o.y, A.x, A.y) ? Z : A;
          const d = G.dist(o.x, o.y, Y.x, Y.y - 10);
          const T2 = Math.max(0.12, d / 300);
          G.castSfx('clink', o.x, o.y);
          G.castFx('f3_ring', o.x, o.y, { b: 30, c: '#9ff4ff' });
          hzSet(id, { x0: o.x, y0: o.y, x1: Y.x, y1: Y.y - 10, T: T2, lt: 0, n: n + 1.5, mine: 1 });
          yield T2;
          if (n + str >= 3) {
            hzDel(id);
            G.castFx('f3_break', Y.x, Y.y - 10, { c: ['#fff', '#ffc0e0', '#bfeaff'] });
            G.setBrain(e, sisStag(e));
            yield 1;
            return;
          }
          from = Y === S2[0] ? 0 : 1;
          G.setAnim(Y, 2);
        } else {
          from = 1 - from;
        }
      }
      const h = hzGet(id);
      if (h) {
        hzDel(id);
        G.pat('ring', {
          k: 'frost_shard',
          x: h.x,
          y: h.y,
          n: 10,
          a: 0,
          s: 84,
          sfx: 'shatter',
          src: 'a burst snow-orb',
        });
      }
      G.setAnim(S2[0], 0);
      G.setAnim(S2[1], 0);
    }
    function* sisStag(e) {
      const s = e.data.sis;
      const fr = e.data.fr;
      s.flags &= ~48;
      G.setAnim(s, 6);
      yield* staggered(e, 6, 3.1, function* () {
        G.setAnim(s, 0);
        veil(e, fr);
      });
    }
    /** one plants a mirror of ice and keeps tilting it; the other's beam always finds you by way of it. Break the mirror (6 hits) and the trick is over */
    art('frost_mirr', 11, 44, 2, (px, f, x) => {
      pg(
        x,
        [
          [5, 0],
          [10, 7],
          [9, 37],
          [5, 44],
          [1, 37],
          [0, 7],
        ],
        ['#4b62b4', '#8fd8f0', '#e2f8ff', '#fff'],
      );
      px(4, 6, 1, 28, '#fff');
      px(7, 12, 1, 18, '#a8e8ff');
      if (f) {
        px.line(5, 8, 2, 18, '#2f3a86');
        px.line(2, 18, 8, 26, '#2f3a86');
        px.line(8, 26, 4, 36, '#2f3a86');
      }
    });
    G.objTypes.frost_mirror = {
      r: 13,
      blockShot: true,
      light: 60,
      onShot(o) {
        o.h = (o.h || 0) + 1;
        G.castFx('spark', o.x, o.y, { color: '#bfeaff' });
        if (o.h === 3) G.setObj(o, { ck: 1 });
        if (o.h >= 6 && !o.gone) {
          o.gone = 1;
          G.castFx('f3_break', o.x, o.y, { c: ['#fff', '#bfeaff', '#7596d8'] });
          G.castSfx('shatter', o.x, o.y);
          G.delObj(o);
        }
      },
      tick(o, dt) {
        o.a = G.turn(o.a == null ? o.s.a : o.a, o.s.a, 7 * dt);
      },
      draw(c, o) {
        G.pen(c).ell(o.dx, o.dy + 16, 15, 5, 'rgba(10,10,40,.4)');
        G.draw(c, 'frost_mirr', o.s.ck ? 1 : 0, o.dx, o.dy, { rot: o.a || 0 });
        G.glow(c, o.dx, o.dy, 24, '#8fd8f0', 0.25);
      },
    };
    function* mirror(e) {
      const f = front(e);
      const k = back(e);
      const b = box(e);
      const ph = e.data.ph || 0;
      const S1 = f.x < b.cx ? 1 : -1;
      const m = seat(b, b.cx + S1 * b.w * 0.3, b.cy + G.R.range(-40, 40), 8);
      yield* f === e
        ? glide2(e, b.cx - S1 * b.w * 0.34, b.cy, m.x + S1 * 24, m.y, 0.8)
        : glide2(e, m.x + S1 * 24, m.y, b.cx - S1 * b.w * 0.34, b.cy, 0.8);
      G.setAnim(k, 1);
      const o = G.addObj('frost_mirror', m.x, m.y, { a: 0 }, e.room && e.room.w ? e.room : null);
      G.castSfx('ice', m.x, m.y);
      yield 0.3;
      let ang = PI / 2;
      for (let i = 0; i < 4 + ph; i++) {
        if (!G.obj(o.id)) break;
        ang += G.R.pick([-1, 1]) * G.R.range(0.5, 1.1);
        const t = near(e);
        const X = m.x - S1 * b.w * 0.56;
        const Y = b.cy + sin(ang) * b.h * 0.36;
        f.face = S1;
        yield* during(0.5, d => {
          const q = 1 - Math.pow(0.0008, d);
          f.x += (G.clamp(X, b.x0 + 22, b.x1 - 22) - f.x) * q;
          f.y += (Y - f.y) * q;
          const w = ang + i;
          const kx = G.clamp(m.x + cos(w) * 30, b.x0 + 20, b.x1 - 20);
          k.face = kx > k.x ? 1 : -1;
          k.x += (kx - k.x) * q;
          k.y += (m.y + sin(w) * 26 - k.y) * q;
        });
        const fx = f.x + S1 * 8;
        const fy = f.y - 12;
        const ia = G.ang(fx, fy, m.x, m.y);
        const oa = G.ang(m.x, m.y, t.x, t.y);
        const nx = cos(oa) - cos(ia);
        const ny = sin(oa) - sin(ia);
        G.setObj(o, { a: G.r2(Math.atan2(ny, nx)) });
        G.setAnim(f, 1);
        const d1 = G.dist(fx, fy, m.x, m.y);
        const B = (x, y, a, len, w) =>
          G.strike({
            team: 'e',
            shape: 'line',
            x,
            y,
            ang: a,
            len,
            w,
            delay: 0.9,
            active: 0.42,
            dmg: 1,
            style: 'beam',
            color: '#ff7ac0',
            src: 'a borrowed beam',
          });
        B(fx, fy, ia, d1, 9);
        const outs = ph ? [-0.42, 0, 0.42] : [0];
        for (const q of outs) {
          const r = ray(b, m.x, m.y, oa + q, 2);
          B(m.x, m.y, oa + q, r.d, ph ? 7 : 10);
          if (ph === 2 && !q) {
            const r2 = ray(b, r.x, r.y, r.a, 2);
            B(r.x, r.y, r.a, r2.d, 7);
          }
        }
        G.castSfx('laserCharge', fx, fy);
        yield 0.88;
        if (!G.obj(o.id)) {
          G.cast('f3_end');
          break;
        }
        G.castSfx('laser', m.x, m.y);
        yield 0.4;
        G.setAnim(f, 0);
      }
      if (G.obj(o.id)) {
        G.castFx('f3_break', m.x, m.y, { c: ['#fff', '#bfeaff'] });
        G.delObj(o);
      } else {
        G.setAnim(k, 6);
        yield 1.3;
      }
      G.setAnim(k, 0);
      G.setAnim(f, 0);
    }
    /** pair spin: they whirl after you holding hands, and one lets go. The thrown sister ends up in front, and dizzy */
    function* pairThrow(e) {
      const [a, s] = both(e);
      const b = box(e);
      const ph = e.data.ph || 0;
      for (let r = 0; r < (ph === 2 ? 2 : 1); r++) {
        const X = (a.x + s.x) / 2;
        const Y = (a.y + s.y) / 2;
        yield* glide2(e, X - 17, Y, X + 17, Y, 0.6);
        G.setAnim(a, 2);
        G.setAnim(s, 2);
        G.castSfx('sweep', X, Y);
        let cx = X;
        let cy = Y;
        let q = 0;
        const bd = [
          haz('body', { eid: a.id, r: 11, arm: 0.3, life: 1.6, src: 'a blade of ice' }),
          haz('body', { eid: s.id, r: 11, arm: 0.3, life: 1.6, src: 'a blade of ice' }),
        ];
        yield* during(1.35, (dt, t) => {
          const p = near(e);
          const g = G.ang(cx, cy, p.x, p.y);
          const v = 62 + ph * 14;
          cx = G.clamp(cx + cos(g) * v * dt, b.x0 + 44, b.x1 - 44);
          cy = G.clamp(cy + sin(g) * v * dt, b.y0 + 50, b.y1 - 40);
          q += (4 + t * 6) * dt;
          const R = 17 + t * 5;
          a.x = cx - cos(q) * R;
          a.y = cy - sin(q) * R * 0.8;
          s.x = cx + cos(q) * R;
          s.y = cy + sin(q) * R * 0.8;
        });
        bd.forEach(hzDel);
        const th = back(e);
        const ot = front(e);
        const p = near(e);
        const an = G.ang(th.x, th.y, p.x + (p.vx || 0) * 0.25, p.y + (p.vy || 0) * 0.25);
        const L1 = ray(b, th.x, th.y, an, 20);
        const L2 = ray(b, L1.x, L1.y, L1.a, 20);
        const D2 = Math.min(L2.d, 170);
        tell(e, th.x, th.y, an, L1.d, 24, 0.62, '#ff8ab8');
        tell(e, L1.x, L1.y, L1.a, D2, 24, 0.62, '#ff8ab8');
        yield* during(0.62, dt => {
          q += 12 * dt;
        });
        G.setAnim(ot, 1);
        G.setAnim(th, 2);
        veil(e, th === e ? 0 : 1);
        G.castSfx('heavySlash', th.x, th.y);
        const bod = haz('body', { eid: th.id, r: 12, life: 3, src: 'the Ice Widows', dmg: 1 });
        haz('trail', { eid: th.id, dur: 1.4, life: 4, c: '#ff4f9a', src: 'a razor edge' });
        const go = function* (x, y, D) {
          const x0 = th.x;
          const y0 = th.y;
          const T1 = Math.max(0.1, D / 340);
          th.face = x > x0 ? 1 : -1;
          yield* during(T1, (d, t) => {
            const k = Math.min(1, t / T1);
            th.x = G.lerp(x0, x, k);
            th.y = G.lerp(y0, y, k);
          });
        };
        yield* go(L1.x, L1.y, L1.d);
        G.castSfx('stomp', th.x, th.y);
        G.castFx('f3_break', th.x, th.y, { c: ['#fff', '#d3e8f8'] });
        G.shake(4);
        yield* go(L1.x + cos(L1.a) * D2, L1.y + sin(L1.a) * D2, D2 * 1.2);
        hzDel(bod);
        P(th, 'ring', { k: 'frost_shard', n: 9, a: rnd(0, 1), s: 76, sfx: 'shatter' });
        G.setAnim(th, 6);
        G.setAnim(ot, 0);
        yield* glide(ot, b.cx + (th.x < b.cx ? 90 : -90), b.cy + G.R.pick([-50, 50]), 1.2);
        G.setAnim(th, 0);
      }
    }
    /** the ice organ: columns of icicles sweep the hall; stand in the played-out lanes. The other sister keeps time */
    function* organ(e) {
      const f = front(e);
      const k = back(e);
      const b = box(e);
      yield* glide2(e, ...(f === e ? [b.cx, b.y0 + 34, b.cx, b.y1 - 40] : [b.cx, b.y1 - 40, b.cx, b.y0 + 34]), 0.8);
      G.setAnim(f, 1);
      const W = 30;
      const n = Math.floor(b.w / W);
      const ord = G.R.pick([
        i => (i % 2) * 4 + (i >> 1) * 0.3,
        i => Math.abs(i - (n - 1) / 2) * 0.42,
        i => i * 0.32,
        i => (n - 1 - i) * 0.32,
      ]);
      const rows = Math.floor(b.h / 30);
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < rows; j++) {
          if (G.walkable(G.tileAt(b.x0 + ((i + 0.5) * b.w) / n, b.y0 + ((j + 0.5) * b.h) / rows))) {
            G.strike({
              team: 'e',
              shape: 'circle',
              x: b.x0 + ((i + 0.5) * b.w) / n,
              y: b.y0 + ((j + 0.5) * b.h) / rows,
              r: 13,
              delay: 0.9 + ord(i) + j * 0.05,
              dmg: 1,
              style: 'ice',
              look: 'icicle',
              src: 'the ice organ',
            });
          }
        }
      }
      for (let i = 0; i < 4; i++) {
        G.castSfx('note' + (1 + i * 2), f.x, f.y);
        {
          const d = i % 2 ? -1 : 1;
          const X = b.cx + d * b.w * 0.3;
          const Z = b.cx - d * b.w * 0.3;
          yield* f === e ? glide2(e, X, f.y, Z, k.y, 0.9) : glide2(e, Z, k.y, X, f.y, 0.9);
        }
        P(k, 'ring', { k: i % 2 ? 'frost_viol' : 'frost_lime', n: 9, a: G.ai.aim(k) + PI / 9, s: 58 });
      }
      G.setAnim(f, 0);
      yield 0.5;
    }
    /** she rings the party with a skated circle of shards that wait, then close in — with a door left open */
    function* pirouette(e) {
      const f = front(e);
      const k = back(e);
      const b = box(e);
      const t = near(f);
      const R = 84;
      const X = G.clamp(t.x, b.x0 + 60, b.x1 - 60);
      const Y = G.clamp(t.y, b.y0 + 56, b.y1 - 56);
      const a0 = G.ang(X, Y, f.x, f.y);
      const dr = G.R.range(1.2, 5);
      yield* glide(f, X + cos(a0) * R, Y + sin(a0) * R, 0.5, 6);
      G.setAnim(f, 2);
      G.castSfx('dash', f.x, f.y);
      const n = 30;
      const L = [];
      let i = 0;
      yield* during(1.15, (d, q) => {
        const A = a0 + (q / 1.15) * TAU;
        f.x = G.clamp(X + cos(A) * R, b.x0 + 8, b.x1 - 8);
        f.y = G.clamp(Y + sin(A) * R, b.y0 + 8, b.y1 - 8);
        while (i < n && i / n <= q / 1.15) {
          const B = a0 + (i / n) * TAU;
          if (Math.abs(G.angDiff(dr, (i / n) * TAU)) > 0.42 && inB(b, X + cos(B) * R, Y + sin(B) * R, 2)) {
            hang([X + cos(B) * R, Y + sin(B) * R, B + PI, 1.7 - q + (i % 3) * 0.28], {
              k: 'frost_held',
              s: 74,
              life: 2.6,
              src: 'a spinning blade',
            });
          }
          i++;
        }
      });
      G.setAnim(f, 0);
      yield 0.6;
      G.setAnim(k, 1);
      for (let j = 0; j < 3; j++) {
        P(k, 'ring', { k: j % 2 ? 'frost_lime' : 'frost_viol', n: 14, a: j * 0.22, s: 62 });
        yield 0.5;
      }
      G.setAnim(k, 0);
      yield 0.4;
    }
    function* sisPhase(e, ph) {
      G.clearBullets(e.x, e.y, 600);
      G.cast('f3_end');
      wipe('frost_mirror');
      const b = box(e);
      const [a, s] = both(e);
      a.flags |= 16;
      s.flags |= 16;
      yield* glide2(e, b.cx - 26, b.cy - 10, b.cx + 26, b.cy - 10, 0.7);
      G.setAnim(a, 1);
      G.setAnim(s, 1);
      G.castSfx('bossRoar', b.cx, b.cy);
      G.castFx('f3_ring', b.cx, b.cy, { b: 170, c: '#dff6ff', l: 0.8 });
      const r = e.room;
      const L = [];
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2;
      if (r.w) {
        for (let y = r.y; y < r.y + r.h; y++) {
          for (let x = r.x; x < r.x + r.w; x++) {
            const d = Math.hypot((x + 0.5 - cx) / (r.w / 2), (y + 0.5 - cy) / (r.h / 2));
            if (ph === 1 ? d > 0.48 && d < 0.86 : d <= 0.48 && d > 0.2) L.push([x, y]);
          }
        }
      }
      yield 0.5;
      arena(e, T.SPEC, L);
      G.castSfx('ice', b.cx, b.cy);
      yield 0.7;
      a.flags &= ~16;
      s.flags &= ~16;
      veil(e, ph === 1 ? 1 : 0);
      G.setAnim(a, 0);
      G.setAnim(s, 0);
      e.data.busy = false;
    }
    E.frost_sisters = {
      name: 'The Ice Widows',
      title: 'the Sisters Unthawed',
      floor: 3,
      boss: true,
      hp: 960,
      speed: 60,
      r: 13,
      color: '#bff0ff',
      fly: true,
      anchored: true,
      drawHidden: true,
      sh: 6,
      onHurt: boostHurt,
      init(e) {
        e.anim = 5;
        e.flags |= 16;
      },
      draw(c, e, o) {
        drawSis(c, e, o, 'frost_rime', HR, 8);
      },
      think(e) {
        phase(e, [0.66, 0.33], sisPhase);
      },
      *brain(e) {
        if (!e.data.go) {
          const b = box(e);
          e.data.home = [b.cx, b.y0 + b.h * 0.36];
          e.x = b.cx - 26;
          e.y = b.y0 + b.h * 0.36;
          G.castSfx('bell', e.x, e.y);
          const s = (e.data.sis = G.spawnEnemy('frost_aurora', b.cx + 26, e.y, { room: e.room, data: { main: e } }));
          s.spawnT = 0;
          s.anim = 5;
          s.face = -1;
          s.flags |= 16;
          yield 1.7;
          for (const q of [e, s]) {
            G.castFx('f3_break', q.x, q.y, { c: ['#fff', '#bfeaff', '#7596d8'] });
            G.setAnim(q, 1);
          }
          G.castSfx('shatter', e.x, e.y);
          G.castFx('f3_ring', b.cx, e.y, { b: 120, c: '#fff', l: 0.6 });
          yield 0.8;
          for (const q of [e, s]) {
            q.flags &= ~16;
            G.setAnim(q, 0);
          }
          veil(e, 0);
          e.data.go = true;
          e.data.n = 0;
        }
        const ph = e.data.ph || 0;
        while (true) {
          e.data.n++;
          const L =
            ph === 0
              ? [razors, clothesline, rally, pairThrow, organ]
              : ph === 1
                ? [razors, clothesline, rally, pairThrow, mirror, pirouette]
                : [razors, clothesline, rally, pairThrow, mirror];
          yield* pickAtk(e, L)(e);
          yield* lap(e, ph ? 0.8 : 1.2, 130 + ph * 20);
        }
      },
      onDeath(e) {
        const s = e.data.sis;
        bossEnd(e);
        wipe('frost_mirror');
        if (s && !s.dead) {
          G.castFx('bossDie', s.x, s.y, { color: '#5affa8' });
          G.killEnemy(s, 0, true);
        }
      },
    };
    G.f3.atk.sisters = { razors, clothesline, rally, pairThrow, mirror, organ, pirouette, sisStag };
    // ---------- theme
    let gustT = 9;
    let iceT = 5;
    G.themes.frost = {
      id: 'frost',
      name: 'Frostbound Vault',
      subtitle: 'Nothing that froze here is dead.',
      floor: 3,
      void: '#12123a',
      edge: '#eef8ff',
      pitEdge: '#262a66',
      dark: 0.4,
      darkCol: '#0a0c34',
      sight: 128,
      tiles: {
        floor: 'frost_floor',
        wallTop: 'frost_top',
        wallFace: 'frost_face',
        pit: 'frost_pit',
        haz: 'frost_haz',
        spec: 'frost_ice',
        low: 'frost_low',
        crack: 'frost_crack',
        door: 'frost_door',
      },
      specDir: false,
      decor: ['frost_dec'],
      decorDensity: 9,
      props: [
        { type: 'frost_snowman', weight: 3 },
        { type: 'frost_coffin', weight: 2 },
        { type: 'frost_brazier', weight: 3 },
      ],
      enemies: ['frost_mite', 'frost_archer', 'frost_wisp', 'frost_golem', 'frost_abbot'],
      boss: 'frost_sisters',
      miniboss: 'frost_mammoth',
      hazardStyle: { haz: 0.1, spec: 1, pit: 0.4, low: 0.5 },
      music: { root: 57, scale: 'lydian', bpm: 96, mood: 'cosmic' },
      onTile(p, t) {
        if (t === T.HAZ) {
          G.damagePlayer(p, 1, 'rime thorns');
        } else {
          p.slip = 0.955;
        }
      },
      update(dt) {
        stepWind(dt);
        stepLooks();
        if (!G.isHost()) return;
        const F = fights();
        if (!F.length) {
          gustT = Math.max(gustT, 4);
          return;
        }
        gustT -= dt;
        iceT -= dt;
        if (gustT <= 0) {
          gustT = G.R.range(9, 14);
          wind(0, G.R.pick([0, PI, 0.4, PI - 0.4]), 0, 34, 1.3, 2.4);
        }
        if (iceT <= 0) {
          iceT = G.R.range(3.2, 5.5);
          for (const r of F) {
            for (let i = 0; i < 3; i++) {
              const p = G.R.pick(G.alive());
              const s = i ? G.freeSpot(r, 20) : { x: p.x + (p.vx || 0) * 0.4, y: p.y + (p.vy || 0) * 0.4 };
              if (G.inRoom(r, s.x, s.y)) {
                G.strike({
                  team: 'e',
                  shape: 'circle',
                  x: s.x,
                  y: s.y,
                  r: 13,
                  delay: 1 + i * 0.25,
                  dmg: 1,
                  style: 'ice',
                  look: 'icicle',
                  src: 'a falling icicle',
                });
              }
            }
          }
        }
      },
      drawTile(c, x, y, t) {
        if (t !== T.SPEC) return false;
        patch(c, x, y, t, 'frost_ice', 'frost_ice_e', hs(x, y) >>> 3);
        const g = (G.time * 9 + x * 3 + y * 5) % 90;
        if (g < 8) {
          c.fillStyle = '#fff';
          G.dot(c, (x * 16 + g + 3) | 0, (y * 16 + 12 - g) | 0, 2);
        }
        return true;
      },
      drawOver(c, ox, oy) {
        drawLooks(c);
        field(c, ox, oy, 70, -26, 34, 1, (x, y, i, u) => {
          c.globalAlpha = 0.5 + u * 0.5;
          c.fillStyle = u > 0.75 ? '#fff' : '#cfe6fb';
          const s = u > 0.8 ? 2 : 1;
          c.fillRect((x + sin(G.time * 1.3 + i) * 5) | 0, y, s, s);
        });
        c.globalAlpha = 1;
        drawWind(c, ox, oy, '#fff');
      },
    };
  }
  // ############ FROST, second boss: Halloran, Last of the Lamplighters ############
  {
    const S = G.draw;
    const CT = ['#14122e', '#25234c', '#3b3a6c', '#5a5c94'];
    const SN = ['#a9c6ea', '#d3e8f8', '#ffffff'];
    const BR = ['#5a3a1c', '#9a6a2a', '#d8a848', '#ffe6a0'];

    art(
      'frost_lamp',
      17,
      48,
      4,
      (px, f, x) => {
        px(7, 14, 3, 30, CT[2]);
        px(7, 14, 1, 30, CT[3]);
        px(4, 42, 9, 4, CT[1]);
        px(4, 42, 9, 1, CT[3]);
        px(5, 26, 7, 2, CT[2]);
        pg(
          x,
          [
            [3, 3],
            [14, 3],
            [12, 14],
            [5, 14],
          ],
          f ? ['#d8902a', '#ffd35a', '#fff0b0'] : ['#1c1a40', '#2c2c5e', '#46488a'],
        );
        if (f) {
          px(7, 5 + (f % 2), 3, 7, '#fff');
          px(8, 4, 1, 2, '#ffd35a');
        } else {
          px(8, 10, 1, 2, '#6a5a7a');
          px(5, 4, 1, 6, '#7a80c0');
        }
        px(2, 1, 13, 2, CT[1]);
        px(5, -1, 7, 2, CT[2]);
        px(3, 0, 10, 1, SN[2]);
        px(5, 14, 7, 1, CT[2]);
      },
      { ox: 9, oy: 43 },
    );
    art(
      'frost_print',
      13,
      8,
      1,
      (px, f, x) => {
        px.ell(4, 4, 4, 2.4, '#14124a');
        px.ell(10, 4, 2, 1.8, '#14124a');
        px(2, 3, 3, 1, '#2f3a86');
      },
      { rim: false, outline: '#dff4ff' },
    );
    const L4 = () => G.objs.filter(o => o.type === 'frost_lamp');
    const litN = () => L4().filter(o => o.s.lit).length;
    G.objTypes.frost_lamp = {
      r: 6,
      solid: true,
      blockShot: true,
      light(o) {
        return o.s.lit ? 104 : 0;
      },
      onShot(o) {
        if (o.s.lit || !G.isHost()) return;
        const e = bossOf('frost_halloran');
        if (e && (!e.data.go || e.data.stag)) return;
        o.hits = (o.hits || 0) + 1;
        G.castFx('spark', o.x, o.y - 34, { color: '#ffd35a' });
        G.castSfx('clink', o.x, o.y);
        if (o.hits < 3) return;
        o.hits = 0;
        G.setObj(o, { lit: 1 });
        G.castSfx('fire', o.x, o.y);
        G.castSfx('note' + Math.min(8, 1 + litN() * 2), o.x, o.y);
        G.castFx('f3_ring', o.x, o.y - 34, { b: 60, c: '#ffd35a', l: 0.5 });
      },
      draw(c, o) {
        const n = o.s.lit ? 1 + (((G.time * 7 + o.id) | 0) % 3) : 0;
        S(c, 'frost_lamp', n, o.dx, o.dy);
        if (o.s.lit) {
          G.glow(c, o.dx, o.dy - 34, 40, '#ffb52a', 0.4);
          if (G.frame % 12 === 0) {
            G.part({ x: o.dx + rnd(-4, 4), y: o.dy - 36, vy: -14, life: 0.8, col: '#ffe6a0' });
          }
        } else if (G.time % 2.6 < 0.5) {
          c.fillStyle = '#ff9a4a';
          G.dot(c, o.dx - 1, o.dy - 34, 2);
        }
      },
    };
    /** how far out of anyone's light he is: 0 lit … 1 lost in the dark */
    const shade = e => {
      let k = 1;
      for (const p of G.players) {
        if (!p.dead) k = Math.min(k, (G.dist(p.x, p.y, e.x, e.y) - 62) / 50);
      }
      for (const o of G.objs) {
        if (o.type === 'frost_lamp' && o.s.lit) k = Math.min(k, (G.dist(o.x, o.y, e.x, e.y) - 72) / 44);
      }
      return e.anim === 6 || e.anim === 7 ? 0 : G.clamp(k, 0, 1);
    };
    // core always lights a boss: this top layer gives him his darkness back, leaving two eyes and a wick
    const gloomA = D =>
      [0.25, 0.475, 0.685, 1].map((q, i, A) => {
        const t = v => (D * v) / (1 - D * (1 - v));
        return i ? 1 - (1 - t(q)) / (1 - t(A[i - 1])) : t(q);
      });
    G.objTypes.frost_gloom = {
      r: 1,
      top: true,
      draw(c) {
        const e = bossOf('frost_halloran');
        const D = G.themes.frost.dark;
        if (!e || D < 0.45) return;
        const k = shade(e);
        if (k <= 0.02) return;
        const A = gloomA(D);
        const x = Math.round(e.x);
        const y = Math.round(e.y);
        c.save();
        [88, 72, 55, 37].forEach((r, i) => {
          c.globalAlpha = A[i] * k;
          G.pen(c).disc(x, y, r, G.themes.frost.darkCol);
        });
        c.globalAlpha = k;
        const bx = x + e.face * 3;
        const by = y - 62;
        c.fillStyle = '#bff0ff';
        if (G.time % 3.4 > 0.14) {
          G.dot(c, bx, by, 2);
          G.dot(c, bx + e.face * 4, by, 2);
        }
        c.globalAlpha = k * 0.5;
        c.fillStyle = '#ff9a4a';
        G.dot(c, x + e.face * 14, y - 76, 2);
        c.restore();
      },
    };
    boom.step = s => {
      G.burst(s.x, s.y, 10, ['#fff', '#bfeaff', '#ff8ab8'], 70, 0.4);
      G.sfx('ice', s.x, s.y);
    };
    const Q = { src: 'The Lamplighter' };
    const H = 'frost_halloran';
    G.enemies[H] = {
      name: 'The Lamplighter',
      title: 'Lost in the Whiteout',
      floor: 3,
      boss: true,
      hp: 920,
      speed: 62,
      r: 13,
      color: '#ffd35a',
      heavy: true,
      anchored: true,
      fly: true,
      sh: 8,
      immune: ['slow'],
      onHurt: boostHurt,
      init(e) {
        e.anim = 7;
        e.flags |= 16;
      },
      think(e, dt) {
        phase(e, [0.67, 0.34], nightfall);
        e.data.gt = (e.data.gt || 0) - dt;
        if (e.data.gt <= 0) {
          e.data.gt = 0.25;
          const g = G.objs.find(o => o.type === 'frost_gloom');
          if (g) G.setObj(g, { x: Math.round(e.x), y: Math.round(e.y) });
        }
        const L = L4();
        if (e.data.go && !e.data.busy && !e.data.round && L.length && L.every(o => o.s.lit)) {
          G.setBrain(e, staggered(e, 6, 3.2, rounds));
        }
      },
      draw(c, e, o) {
        const A = e.anim;
        const t = e.at;
        const F = { flash: o.flash };
        const walk = A === 1;
        const s = walk ? sin(e.t * 5) : 0;
        const m = e.face;
        const br = sin(e.t * 1.6);
        let lean = 0.06 + br * 0.012;
        let dy = walk ? -Math.abs(cos(e.t * 5)) * 3 : 0;
        let head = br * 0.04;
        let pole = 0.12;
        let arm = -0.5;
        let hf = 0;
        let hx = 9;
        let hy = -34;
        let lit = 0;
        if (walk) {
          lean = 0.16;
          pole = 0.3 + s * 0.05;
        } else if (A === 2) {
          const k = smooth(Math.min(1, t / 0.5));
          const a = (m > 0 ? e.aux : PI - e.aux) + PI / 2;
          pole = G.lerp(0.12, a - 1.5 * (e.aux2 || 1) * m, k);
          lean = 0.02;
          arm = -1.2;
        } else if (A === 3) {
          const k = Math.min(1, t / 0.16);
          const a = (m > 0 ? e.aux : PI - e.aux) + PI / 2;
          pole = a + G.lerp(-1.5, 1.4, k) * (e.aux2 || 1) * m;
          lean = 0.22;
          arm = -1.4;
        } else if (A === 4) {
          const k = smooth(Math.min(1, t / 0.35));
          hy = -34 - k * 16;
          pole = 0.3 * k;
          arm = -2.5 * k;
          head = -0.3 * k;
        } else if (A === 5) {
          pole = 0;
          hy = -30 + (t < 0.1 ? -8 : 0);
          arm = -0.9;
          head = 0.2;
          lean = 0.1;
        } else if (A === 6) {
          const k = smooth(Math.min(1, t / 0.4));
          dy = 15 * k;
          lean = 0.3 * k;
          head = -0.5 * k + sin(t * 1.4) * 0.05;
          pole = 1.45 * k;
          hy = -34 + 26 * k;
          arm = -2.3 * k;
          hf = t > 0.5 ? 2 : 1;
        } // kneels, and shades his eyes from it
        else if (A === 8) {
          const k = Math.min(1, t / 0.74);
          const z = sin(k * PI);
          dy = -z * 58;
          lean = G.lerp(-0.55, 0.5, k);
          pole = G.lerp(-0.5, 1.1, k);
          hy = -24;
          hx = 12;
          arm = -1.5;
        } else if (A === 9) {
          const a = (m > 0 ? e.aux : PI - e.aux) + PI / 2;
          const k = smooth(Math.min(1, t / 0.5));
          pole = t < 0.72 ? G.lerp(0.12, a - 0.15, k) : a;
          hx = 9 - k * 12 + (t > 0.72 ? 18 : 0);
          lean = t < 0.72 ? -0.16 * k : 0.3;
          arm = -1.4;
        } else if (A === 10) {
          const a = (m > 0 ? e.aux : PI - e.aux) + PI / 2;
          pole = a + sin(t * 20) * 0.03;
          hx = 12 + sin(t * 14) * 3;
          hy = -28;
          lean = -0.2 + sin(t * 14) * 0.06;
          arm = -1.2;
        } else if (A === 11) {
          const k = Math.min(1, t / 0.75);
          lean = t < 0.8 ? -0.26 * k : 0.3;
          head = t < 0.8 ? -0.3 * k : 0.15;
          hf = t < 0.8 ? 0 : 1;
          arm = -0.9;
        } else if (A === 12) {
          lean = 0.08 + sin(t * 3) * 0.06;
          arm = -2.7 + sin(t * 6) * 0.15;
          pole = -0.35;
          hx = -7;
          hy = -26;
        } else if (A === 7) {
          pole = 0.1;
          arm = -1.9;
          hy = -44;
          head = -0.35;
          hf = 2;
          lit = 1;
        }
        c.save();
        c.translate(Math.round(e.x), Math.round(e.y));
        c.scale(m, 1);
        if (A !== 6) {
          const v = A === 8 ? 1.1 * sin(Math.min(1, t / 0.74) * PI) : 0;
          S(c, 'frost_hleg', 0, -3, -13 + dy, { ...F, rot: -s * 0.5 + v });
          S(c, 'frost_hleg', 0, 4, -13 + dy, { ...F, rot: s * 0.5 + v * 0.5 });
        }
        c.translate(0, -8 + dy);
        c.rotate(lean);
        if (A !== 6) S(c, 'frost_pole', lit, hx, hy, { ...F, rot: pole - lean });
        S(c, 'frost_hscarf', e.t * 5, -4, -50, { ...F, rot: 0.25 + sin(e.t * 3) * 0.12 });
        S(c, 'frost_hcoat', 0, 0, 2, { ...F, sx: 1, sy: 1 });
        S(c, 'frost_hhead', hf || (e.t % 4 < 0.15 ? 1 : 0), 2, -48, { ...F, rot: head });
        S(c, 'frost_harm', 0, 5, -46, { ...F, rot: arm });
        c.restore();
        if (A === 6) {
          S(c, 'frost_pole', 0, e.x + 24 * m, e.y + 9, { ...F, rot: 1.5 * m });
          dazed(c, e, e.y - 66);
        }
        if (G.frame % 26 === 0) {
          G.part({ x: e.x + m * 14, y: e.y - 58, vx: m * 8, vy: -5, life: 1, col: '#dff4ff', size: 2 });
        }
        if (G.frame % 9 === 0) {
          G.part({ x: e.x + rnd(-9, 9), y: e.y - rnd(10, 50), vy: 26, life: 0.6, col: '#fff' });
        }
      },
      *brain(e) {
        if (!e.data.go) {
          const b = box(e);
          G.addObj('frost_gloom', e.x, e.y);
          const L = [];
          for (const [u, v] of [
            [-0.33, -0.27],
            [0.33, -0.27],
            [0.33, 0.3],
            [-0.33, 0.3],
          ]) {
            const p = seat(b, b.cx + u * b.w, b.cy + v * b.h, 7);
            L.push(G.addObj('frost_lamp', p.x, p.y, { lit: 1 }, e.room && e.room.w ? e.room : null));
          }
          yield 1.1;
          G.setAnim(e, 4);
          for (const o of L) {
            G.setObj(o, { lit: 0 });
            G.castSfx('click', o.x, o.y);
            G.castFx('smoke', o.x, o.y - 34, { n: 6 });
            yield 0.42;
          }
          G.setAnim(e, 5);
          G.castSfx('bell', e.x, e.y);
          yield 0.8;
          e.flags &= ~16;
          G.setAnim(e, 0);
          e.data.go = true;
        }
        while (true) {
          const ph = e.data.ph || 0;
          const L =
            ph === 0
              ? [sweeps, hookem, vault, prints, swing]
              : ph === 1
                ? [hookem, vault, prints, swing, blow, dusk]
                : [hurry, hookem, vault, swing, blow, dusk];
          yield* pickAtk(e, L)(e);
          yield* stalk(e, ph ? 0.7 : 1.1);
          const lit = L4().filter(o => o.s.lit);
          if (lit.length && lit.length < 4) {
            yield* snuff(e, lit.sort((a, c) => G.dist(a.x, a.y, e.x, e.y) - G.dist(c.x, c.y, e.x, e.y))[0]);
          }
        }
      },
      onDeath(e) {
        wipe('frost_gloom');
        bossEnd(e);
        for (const o of L4()) {
          if (!o.s.lit) G.setObj(o, { lit: 1 });
        }
      },
    }; // the lamps stay lit after him
    /** never still: he comes round the edge of the light toward you */
    function* stalk(e, d) {
      G.setAnim(e, 1);
      const w = G.R.pick([-1, 1]);
      yield* during(d, dt => {
        const p = near(e);
        const a = G.ang(e.x, e.y, p.x, p.y);
        const D = G.dist(e.x, e.y, p.x, p.y);
        const q = a + w * (D < 70 ? 1.9 : D < 120 ? 1.2 : 0.3);
        const b = box(e);
        e.face = p.x > e.x ? 1 : -1;
        e.x = G.clamp(e.x + cos(q) * 66 * dt, b.x0 + 18, b.x1 - 18);
        e.y = G.clamp(e.y + sin(q) * 66 * dt, b.y0 + 34, b.y1 - 16);
      });
      G.setAnim(e, 0);
    }
    function* stride(e, x, y, v = 92) {
      const d = G.dist(e.x, e.y, x, y);
      if (d < 8) return;
      G.setAnim(e, 1);
      yield* glide(e, x, y, Math.max(0.3, d / v), 18);
      G.setAnim(e, 0);
    }
    /** he cannot leave one burning */
    function* snuff(e, o) {
      yield* stride(e, o.x - Math.sign(o.x - e.x || 1) * 16, o.y + 6, 120);
      if (!o.s.lit) return;
      e.face = o.x > e.x ? 1 : -1;
      G.setAnim(e, 4);
      yield 0.6;
      if (o.s.lit) {
        G.setObj(o, { lit: 0 });
        G.castSfx('click', o.x, o.y);
        G.castFx('smoke', o.x, o.y - 34, { n: 8 });
        P(e, 'ring', { x: o.x, y: o.y - 4, k: 'frost_shard', n: 9, a: rnd(0, 1), s: 62, ...Q });
      }
      yield 0.25;
      G.setAnim(e, 0);
    }
    function* rounds(e) {
      e.data.round = true;
      for (let i = 0; i < 4; i++) {
        const lit = L4()
          .filter(o => o.s.lit)
          .sort((a, c) => G.dist(a.x, a.y, e.x, e.y) - G.dist(c.x, c.y, e.x, e.y));
        if (!lit.length) break;
        yield* snuff(e, lit[0]);
      }
      e.data.round = false;
    }
    /** pole sweep: a wide cone, and a curtain of shards left hanging where the hook passed */
    function* sweep1(e, dl) {
      const a = G.ai.aim(e, 0.3);
      const d = (e.data.sd = -(e.data.sd || 1));
      e.face = cos(a) > 0 ? 1 : -1;
      e.aux = G.r2(a);
      e.aux2 = d;
      G.setAnim(e, 2);
      SK(e, { shape: 'cone', ang: a, arc: 2.3, len: 86, delay: dl, style: 'slash', kb: 120, sfx: 'heavySlash' });
      yield dl;
      G.setAnim(e, 3);
      const L = [];
      const n = 9;
      for (let i = 0; i < n; i++) {
        const q = a + (i / (n - 1) - 0.5) * 2.3 * d;
        for (const r of [78, 92]) {
          const x = e.x + cos(q) * r;
          const y = e.y + sin(q) * r;
          if (G.shootable(G.tileAt(x, y))) L.push(x, y, q + (r > 80 ? 0.12 : -0.12) * d, 0.35 + i * 0.06);
        }
      }
      hang(L, { k: 'frost_held', s: 98, life: 4, ...Q });
      yield 0.3;
    }
    function* sweeps(e) {
      for (let i = 0; i < 3 + (e.data.ph ? 1 : 0); i++) {
        const t = near(e);
        const a = G.ang(t.x, t.y, e.x, e.y);
        yield* stride(e, t.x + cos(a) * 58, t.y + sin(a) * 50, 130);
        yield* sweep1(e, 0.68);
        yield 0.3;
      }
    }
    /** the hook: a line on the snow, then twelve feet of pole. Caught, you are reeled in out of the light. Missed, it sticks in the ground and he has to tug */
    HK.hook = {
      step(h) {
        const e = G.enemy(h.eid);
        const q = h.t - h.arm;
        h.x0 = e.x + cos(h.a) * 12;
        h.y0 = e.y - 8 + sin(h.a) * 8;
        h.d = q < 0 ? 0 : q < h.T ? h.len * (q / h.T) : h.len;
        h.x = h.x0 + cos(h.a) * h.d;
        h.y = h.y0 + sin(h.a) * h.d;
      },
      hit(h, p) {
        return (
          h.t - h.arm < h.T + 0.06 &&
          (G.dist(p.x, p.y - 4, h.x, h.y) < 10 || segD(p.x, p.y - 4, h.x0, h.y0, h.x, h.y) < 4)
        );
      },
      on(h, p) {
        if (h.got) return;
        h.got = 1;
        G.toHost('f3_got', h.id, p.id);
      },
      draw(h, c, L) {
        if (!L || h.t < h.arm) return;
        c.beginPath();
        c.moveTo(h.x0, h.y0);
        c.lineTo(h.x, h.y);
        glowLine(c, '#8a6a48', 3, '#d8a848');
        const a = h.a;
        c.beginPath();
        c.moveTo(h.x, h.y);
        c.lineTo(h.x + cos(a) * 7, h.y + sin(a) * 7);
        c.lineTo(h.x + cos(a + 1.1) * 12, h.y + sin(a + 1.1) * 12);
        c.lineTo(h.x + cos(a + 2) * 9, h.y + sin(a + 2) * 9);
        glowLine(c, '#ffd35a', 3, '#fff');
      },
    };
    function* hookem(e) {
      const ph = e.data.ph || 0;
      for (let j = 0; j < 1 + (ph > 0); j++) {
        const t0 = near(e);
        const g = G.ang(t0.x, t0.y, e.x, e.y);
        yield* stride(e, t0.x + cos(g) * 100, t0.y + sin(g) * 80, 130);
        const a = G.ai.aim(e, 0.35);
        e.face = cos(a) > 0 ? 1 : -1;
        e.aux = G.r2(a);
        G.setAnim(e, 9);
        const len = Math.min(170, ray(box(e), e.x, e.y, a, 6).d);
        tell(e, e.x + cos(a) * 12, e.y - 8 + sin(a) * 8, a, len, 14, 0.72, '#ffd35a');
        G.castSfx('whisper', e.x, e.y);
        const id = haz('hook', { eid: e.id, a, len, arm: 0.72, T: len / 430, life: 1.7, src: 'a lamp-pole' });
        GOT[id] = 0;
        yield 0.72;
        G.castSfx('heavySlash', e.x, e.y);
        let v = 0;
        yield* during(len / 430 + 0.12, () => {
          if (GOT[id]) {
            v = GOT[id];
            return 'stop';
          }
        });
        const p = v && G.player(v);
        if (p && !p.downed) {
          hzDel(id);
          hold(p, e, 'reel', 1.15, 2);
          G.setAnim(e, 10);
          G.castSfx('dash', e.x, e.y);
          let tm = 0;
          while (tm < 1.2 && HOLD[p.id]) {
            tm += (yield 0) || G.DT;
          }
          G.setAnim(e, 3);
          e.aux2 = 1;
          G.castSfx('heavySlash', e.x, e.y);
          yield 0.5;
        } else {
          G.setAnim(e, 10);
          G.castSfx('clink', e.x + cos(a) * len, e.y + sin(a) * len);
          yield 0.95;
        }
        G.setAnim(e, 0);
      }
    }
    /** pole vaults: he plants it where the shadow is not */
    function* vault(e) {
      const ph = e.data.ph || 0;
      for (let i = 0; i < 3 + (ph > 1); i++) {
        const t = near(e);
        const b = box(e);
        const x = G.clamp(t.x + (t.vx || 0) * 0.4, b.x0 + 24, b.x1 - 24);
        const y = G.clamp(t.y + (t.vy || 0) * 0.4, b.y0 + 30, b.y1 - 18);
        e.face = x > e.x ? 1 : -1;
        G.setAnim(e, 4);
        yield i ? 0.16 : 0.35;
        G.setAnim(e, 8);
        G.castSfx('dash', e.x, e.y);
        G.strike({
          team: 'e',
          shape: 'circle',
          x,
          y,
          r: 27,
          delay: 0.76,
          dmg: 1,
          kb: 130,
          style: 'ice',
          sfx: 'stomp',
          ...Q,
        });
        yield* glide(e, x, y, 0.74, 18);
        G.castFx('f3_puff', x, y + 6, { n: 26, c: ['#fff', '#d3e8f8'], s: 80 });
        G.shake(3);
        P(e, 'fan', { k: 'frost_shard', n: 5, arc: 1.7, a: G.ai.aim(e), s: 92 });
        if (ph) {
          const g = G.ai.aim(e) + G.R.pick([-0.8, 0.8]);
          haz('wave', { x, y: y + 6, v: 120, max: 120, g, gw: 0.4, c: '#8ad8ff', c2: '#3a4aa0', src: 'an avalanche' });
        }
        G.setAnim(e, 5);
        yield 0.28;
      }
      yield 0.55;
      G.setAnim(e, 0);
    }
    /** something with his stride, and nobody in it, comes after you. It turns badly */
    function walker(e, x, y, D, v) {
      let a = G.ang(x, y, near(e).x, near(e).y);
      let s = 1;
      G.start(
        (function* () {
          for (let t = 0; t < D; t += 0.16) {
            if (e.dead || e.data.stag) return;
            const p = G.ai.target({ x, y }) || near(e);
            a = G.turn(a, G.ang(x, y, p.x, p.y), 2.5 * 0.16);
            const b = box(e);
            x = G.clamp(x + cos(a) * v * 0.16, b.x0 + 8, b.x1 - 8);
            y = G.clamp(y + sin(a) * v * 0.16, b.y0 + 8, b.y1 - 8);
            s = -s;
            G.strike({
              team: 'e',
              shape: 'circle',
              x: x - sin(a) * 5 * s,
              y: y + cos(a) * 5 * s,
              r: 11,
              delay: 0.5,
              dmg: 1,
              style: 'ice',
              look: 'step',
              src: 'unseen footsteps',
            });
            yield 0.16;
          }
        })(),
      );
    }
    function* prints(e) {
      const b = box(e);
      const ph = e.data.ph || 0;
      G.setAnim(e, 5);
      G.castSfx('stomp', e.x, e.y);
      yield 0.5;
      walker(e, e.x, e.y + 6, 4.6, 112);
      if (ph) walker(e, b.cx * 2 - e.x, b.cy * 2 - e.y, 4.6, 104);
      for (let i = 0; i < 3; i++) {
        const t = near(e);
        const q = G.ang(t.x, t.y, e.x, e.y) + G.R.pick([-1, 1]) * 1.1;
        yield* stride(e, t.x + cos(q) * 90, t.y + sin(q) * 74, 105);
        yield* sweep1(e, 0.72);
        yield 0.15;
      }
    }
    /** a lamp on a long chain: round and wider and round and wider, and then back in. The inside of the circle is safe until it isn't */
    HK.flail = {
      step(h) {
        const e = G.enemy(h.eid);
        const k = Math.max(0, h.t - h.arm) / (h.life - h.arm);
        h.R = h.t < h.arm ? 20 : 20 + (h.r1 - 20) * sin(Math.min(1, k * 1.04) * PI);
        h.q = h.q == null ? h.a : h.q + h.w * (h.t < h.arm ? 0.6 : 1) * (h.R < 40 ? 1.35 : 1) * G.DT;
        h.x0 = e.x;
        h.y0 = e.y - 10;
        h.x = h.x0 + cos(h.q) * h.R;
        h.y = h.y0 + sin(h.q) * h.R * 0.92;
      },
      hit(h, p) {
        return G.dist(p.x, p.y - 4, h.x, h.y) < 11;
      },
      draw(h, c, L) {
        if (h.x == null) return;
        if (!L) {
          c.strokeStyle = '#ffd35a';
          c.globalAlpha = 0.32;
          c.setLineDash([4, 5]);
          c.beginPath();
          c.ellipse(h.x0, h.y0, Math.max(1, h.R), Math.max(1, h.R * 0.92), 0, 0, TAU);
          c.stroke();
          return;
        }
        const s = Math.sign(h.w);
        for (let i = 1; i < 5; i++) {
          c.globalAlpha = 0.3 - i * 0.06;
          c.fillStyle = '#ffb52a';
          const q = h.q - s * i * 0.13;
          G.dot(c, h.x0 + cos(q) * h.R - 3, h.y0 + sin(q) * h.R * 0.92 - 3, 6);
        }
        c.globalAlpha = 1;
        const n = Math.ceil(h.R / 6);
        for (let i = 1; i < n; i++) {
          const q = i / n;
          const X = G.lerp(h.x0, h.x, q) | 0;
          const Y = G.lerp(h.y0 - 14 * (1 - q), h.y, q) | 0;
          c.fillStyle = '#17061c';
          G.dot(c, X - 2, Y - 2, 4);
          c.fillStyle = i % 2 ? '#aca4bc' : '#716888';
          G.dot(c, X - 1, Y - 1, 2);
        }
        G.glow(c, h.x, h.y, 34, '#ffb52a', 0.45);
        S(c, 'frost_hlamp', G.time * 8, h.x, h.y);
      },
    };
    art('frost_hlamp', 14, 16, 2, (px, f) => {
      px(5, 0, 4, 2, BR[2]);
      px(1, 2, 12, 2, BR[1]);
      px(2, 4, 10, 9, f ? '#ffd35a' : '#ffb52a');
      px(4, 5, 6, 7, '#fff0b0');
      px(6, 6, 2, 5, '#fff');
      px(1, 13, 12, 2, BR[1]);
      px(4, 4, 1, 9, BR[0]);
      px(9, 4, 1, 9, BR[0]);
    });
    function* swing(e) {
      const ph = e.data.ph || 0;
      const d = G.R.pick([-1, 1]);
      const D = 5.2;
      G.setAnim(e, 12);
      G.castSfx('heavySlash', e.x, e.y);
      const a = rnd(0, TAU);
      for (let i = 0; i < 1 + (ph > 0); i++) {
        haz('flail', {
          eid: e.id,
          a: a + i * PI,
          w: d * (3 + ph * 0.15),
          r1: 118 + ph * 8,
          arm: 0.8,
          life: D,
          dmg: 1,
          src: 'a lamp on a chain',
        });
      }
      let n = 0;
      yield* during(D, (dt, t) => {
        const p = near(e);
        const D1 = G.dist(e.x, e.y, p.x, p.y);
        const g = G.ang(e.x, e.y, p.x, p.y);
        if (D1 > 40) {
          const b = box(e);
          e.x = G.clamp(e.x + cos(g) * 44 * dt, b.x0 + 20, b.x1 - 20);
          e.y = G.clamp(e.y + sin(g) * 44 * dt, b.y0 + 36, b.y1 - 16);
        }
        if (t > n * 0.5) {
          n++;
          G.castSfx('dash', e.x, e.y);
        }
      });
      G.setAnim(e, 5);
      G.castFx('f3_puff', e.x, e.y, { n: 16 });
      yield 0.7;
      G.setAnim(e, 0);
    }
    /** he breathes in, and blows: lamps go out, people go backwards, and there are icicles behind them */
    HK.blow = {
      step(h, dt) {
        if (h.t < h.arm) return;
        const e = G.enemy(h.eid);
        for (const p of G.locals()) {
          if (
            !p.downed &&
            !p.dead &&
            !(p.dashT > 0) &&
            G.dist(p.x, p.y, h.x, h.y) < h.len &&
            Math.abs(G.angDiff(h.a, G.ang(h.x, h.y, p.x, p.y))) < h.arc / 2
          ) {
            G.move(p, cos(h.a) * h.pow * dt, sin(h.a) * h.pow * dt, 4, false);
          }
        }
      },
      draw(h, c, L) {
        if (!L) return;
        const on = h.t >= h.arm;
        c.fillStyle = '#fff';
        for (let i = 0; i < (on ? 40 : 16); i++) {
          const q = hs(i + 3, 11);
          const u = ((q % 100) / 100 - 0.5) * h.arc;
          const v = ((on ? 1 : -1) * G.time * (on ? 300 : 90) + ((q >>> 8) % 400)) % h.len;
          const r = v < 0 ? v + h.len : v;
          c.globalAlpha = (on ? 0.75 : 0.35) * (1 - (r / h.len) * 0.6);
          const X = h.x + cos(h.a + u) * r;
          const Y = h.y + sin(h.a + u) * r;
          for (let k = 0; k < (on ? 6 : 2); k++) {
            c.fillRect((X + cos(h.a + u) * k * 2) | 0, (Y + sin(h.a + u) * k * 2) | 0, 2, 1);
          }
        }
        c.globalAlpha = on ? 0.5 : 0.3;
        c.strokeStyle = '#bff0ff';
        c.beginPath();
        c.moveTo(h.x, h.y);
        c.arc(h.x, h.y, h.len, h.a - h.arc / 2, h.a + h.arc / 2);
        c.closePath();
        c.stroke();
      },
    };
    function* blow(e) {
      const b = box(e);
      const L = L4().filter(o => o.s.lit);
      const t = near(e);
      const g0 = G.ang(t.x, t.y, e.x, e.y);
      yield* stride(e, t.x + cos(g0) * 74, t.y + sin(g0) * 60, 150);
      const a = G.ai.aim(e);
      e.face = cos(a) > 0 ? 1 : -1;
      e.aux = G.r2(a);
      G.setAnim(e, 11);
      G.castSfx('wind', e.x, e.y);
      const y = e.y - 30;
      const len = 230;
      haz('blow', { eid: e.id, x: e.x, y: e.y - 12, a, arc: 1.25, len, arm: 0.8, life: 2.5, pow: 78 });
      for (let i = 0; i < 9; i++) {
        const q = a + (i / 8 - 0.5) * 1.5;
        const R = ray(b, e.x, e.y, q, 18);
        const r = Math.min(R.d, 176);
        G.strike({
          team: 'e',
          shape: 'circle',
          x: e.x + cos(q) * r,
          y: e.y + sin(q) * r,
          r: 14,
          delay: 1.35 + (i % 3) * 0.3,
          dmg: 1,
          style: 'ice',
          look: 'icicle',
          src: 'an icicle, with a push',
        });
      }
      yield 0.8;
      for (const o of L) {
        if (G.dist(o.x, o.y, e.x, e.y) < len && Math.abs(G.angDiff(a, G.ang(e.x, e.y, o.x, o.y))) < 0.7) {
          G.setObj(o, { lit: 0 });
          G.castFx('smoke', o.x, o.y - 34, { n: 8 });
          G.castSfx('click', o.x, o.y);
        }
      }
      yield 1.7;
      G.setAnim(e, 0);
      yield 0.4;
    }
    /** cold light runs lamp to lamp: the square, then the cross */
    function* dusk(e) {
      const b = box(e);
      yield* stride(e, b.cx, b.cy - 10);
      G.setAnim(e, 5);
      const L = L4();
      if (L.length === 4) {
        for (const S1 of e.data.ph
          ? [
              [
                [0, 1],
                [2, 3],
              ],
              [
                [1, 2],
                [3, 0],
              ],
              [
                [0, 2],
                [1, 3],
              ],
            ]
          : [
              [
                [0, 1],
                [2, 3],
                [1, 2],
                [3, 0],
              ],
              [
                [0, 2],
                [1, 3],
              ],
            ]) {
          for (const [i, j] of S1) {
            const p = L[i];
            const q = L[j];
            const a = G.ang(p.x, p.y, q.x, q.y);
            G.strike({
              team: 'e',
              shape: 'line',
              x: p.x,
              y: p.y,
              ang: a,
              len: G.dist(p.x, p.y, q.x, q.y),
              w: 14,
              delay: 0.95,
              active: 1,
              tick: 0.9,
              dmg: 1,
              style: 'beam',
              color: '#8ad8ff',
              sfx: 'laser',
              ...Q,
            });
          }
          yield 0.25;
          yield* sweep1(e, 0.72);
          yield* stalk(e, 0.75);
        }
      }
      yield 0.4;
    }
    /** best get on, best get on */
    function* hurry(e) {
      for (let i = 0; i < 4; i++) {
        const t = near(e);
        const a = G.R.range(0, TAU);
        const b = box(e);
        G.castSfx('teleport', e.x, e.y);
        G.castFx('f3_puff', e.x, e.y - 20, { n: 20, c: ['#fff', '#d3e8f8'] });
        e.x = G.clamp(t.x + cos(a) * 62, b.x0 + 20, b.x1 - 20);
        e.y = G.clamp(t.y + sin(a) * 52, b.y0 + 30, b.y1 - 16);
        G.castFx('f3_puff', e.x, e.y - 20, { n: 20, c: ['#fff', '#d3e8f8'] });
        yield* sweep1(e, 0.72);
        const g = G.ai.aim(e) + G.R.pick([-0.7, 0.7]);
        P(e, 'ring', { k: 'frost_shard', n: 24, a: g, gap: [g, 0.4], s: 80 });
        yield 0.35;
      }
      yield 0.5;
    }
    function* nightfall(e, ph) {
      G.clearBullets(e.x, e.y, 700);
      G.cast('f3_end');
      e.flags |= 16;
      const b = box(e);
      yield* stride(e, b.cx, b.cy - 10, 170);
      G.setAnim(e, 5);
      G.castSfx('bell', e.x, e.y);
      yield 0.5;
      wind(0, G.R.pick([0, PI]), 0, 30, 0.3, 1.4);
      for (const o of L4()) {
        if (o.s.lit) {
          G.setObj(o, { lit: 0 });
          G.castFx('smoke', o.x, o.y - 34, { n: 8 });
        }
      }
      G.castSfx('wind', e.x, e.y);
      G.castFx('f3_ring', e.x, e.y, { b: 180, c: '#bff0ff', l: 0.8 });
      yield 0.9;
      e.flags &= ~16;
      e.data.busy = false;
      G.setAnim(e, 0);
    }
    G.f3.atk.halloran = {
      sweeps,
      hookem,
      vault,
      prints,
      swing,
      blow,
      dusk,
      hurry,
      stag: e => staggered(e, 6, 3.2, rounds),
    };
    G.themes.frost.lights = () => HZ.filter(h => h.k === 'flail' && h.x != null).map(h => ({ x: h.x, y: h.y, r: 46 }));
    const th = G.themes.frost;
    const up = th.update;
    const un = th.drawUnder;
    th.bosses = ['frost_sisters', H];
    const D0 = th.dark;
    const S0 = th.sight;
    G.on('floor', () => {
      th.dark = D0;
      th.sight = S0;
    });
    th.update = dt => {
      up(dt);
      const e = bossOf(H);
      const on = e && e.anim !== 7;
      const n = on ? litN() : 0;
      const D = on ? [0.9, 0.8, 0.68, 0.54, 0.2][n] : D0;
      th.dark += (D - th.dark) * Math.min(1, dt * 3);
      if (Math.abs(D - th.dark) < 0.004) th.dark = D;
      th.sight = on ? 104 : S0;
    };
    th.drawUnder = c => {
      if (un) un(c);
      drawHaz(c, 0);
      for (const s of G.strikes) {
        if (s.look === 'step' && s.t < s.delay) S(c, 'frost_print', 0, s.x, s.y);
      }
    };
  }
  // ############################################################ EMBERFORGE ############################################################
  {
    const B = ['#130e18', '#231b2a', '#3a2d40', '#5b485e'];
    const L = ['#8a1810', '#d83a10', '#ff8a1e', '#ffd84a', '#fff6c0'];
    const IR = ['#241f2e', '#453d55', '#716888', '#aca4bc', '#ebe7f2'];
    const LE = ['#2c1618', '#4a2822', '#6e3f2c'];
    const wav = (x, y, t) => {
      const k = PI / 32;
      return (
        sin(x * k * 2 + sin(y * k * 2 + t) * 1.4) +
        sin(y * k * 3 - t + sin(x * k * 2) * 1.7) +
        sin((x + y) * k * 2 + t) * 0.8 +
        sin((x * 3 - y * 2) * k + 2) * 0.6
      );
    };
    // ---------- tiles
    tile('forge_floor', 7, (px, f, x) => {
      const R = G.rng('ef' + f);
      px(0, 0, 16, 16, '#2c2432');
      px(0, 0, 16, 1, '#40354a');
      px(0, 0, 1, 16, '#382e41');
      px(0, 15, 16, 1, '#1a141f');
      px(15, 0, 1, 16, '#1f1825');
      speck(px, R, 7, ['#352b3c', '#251d2a'], 1);
      if (f === 1) {
        px(0, 7, 16, 1, '#1a141f');
        px(0, 8, 16, 1, '#382e41');
        px(9, 0, 1, 7, '#1a141f');
        px(4, 8, 1, 8, '#1a141f');
      }
      if (f === 2) {
        px.line(0, 11, 5, 9, '#5e1612');
        px.line(5, 9, 9, 11, '#8a1810');
        px.line(9, 11, 15, 8, '#5e1612');
        px(6, 10, 2, 1, '#d83a10');
        px.line(9, 11, 11, 15, '#5e1612');
      }
      if (f === 3) {
        px(2, 2, 12, 12, '#241d2a');
        px(3, 3, 10, 10, '#32293a');
        for (const [a, b] of [
          [3, 3],
          [12, 3],
          [3, 12],
          [12, 12],
        ])
          px(a, b, 1, 1, '#716888');
      }
      if (f === 4) {
        px.line(3, 3, 6, 6, '#1a141f');
        px.line(6, 6, 5, 11, '#1a141f');
        px.line(6, 6, 11, 5, '#1f1825');
        px(12, 11, 2, 1, '#1a141f');
      }
      if (f === 5) px.ell(9, 9, 4, 2, '#201924');
    });
    tile('forge_top', 3, (px, f) => {
      const R = G.rng('et' + f);
      px(0, 0, 16, 16, '#1b151f');
      speck(px, R, 8, ['#251d2a', '#130e18'], 0);
      if (f === 1) {
        px.line(2, 5, 8, 8, '#5e1612');
        px.line(8, 8, 13, 13, '#5e1612');
        px(7, 7, 2, 1, '#b02c10');
      }
      if (f === 2) {
        px(3, 3, 9, 1, '#2c2432');
        px(3, 3, 1, 9, '#2c2432');
      }
    });
    tile('forge_face', 4, (px, f) => {
      px(0, 0, 16, 16, '#0f0b13');
      for (let j = 0; j < 3; j++) {
        for (let i = -1; i < 2; i++) {
          const X = i * 8 + (j % 2 ? 4 : 0);
          const Y = 1 + j * 5;
          px(X, Y, 7, 4, '#4a3b4e');
          px(X, Y, 7, 1, '#715c74');
          px(X, Y + 3, 7, 1, '#33283a');
        }
      }
      px(0, 0, 16, 1, '#8b7290');
      if (f === 0) {
        for (let i = 0; i < 16; i += 8) px(i + 3, 5, 1, 1, '#ff8a1e');
      }
      if (f === 1) {
        px(4, 3, 8, 10, '#0f0b13');
        px(5, 4, 6, 8, '#d83a10');
        px(6, 7, 4, 5, '#ffd84a');
        for (let i = 5; i < 11; i += 2) px(i, 4, 1, 8, '#241f2e');
      } // furnace grate
      if (f === 2) {
        px(2, 0, 3, 16, '#716888');
        px(2, 0, 1, 16, '#aca4bc');
        px(1, 5, 5, 2, '#453d55');
        px(11, 2, 1, 9, '#aca4bc');
        px(10, 11, 3, 2, '#716888');
      }
      if (f === 3) {
        px.line(9, 0, 7, 6, '#ff8a1e');
        px.line(7, 6, 10, 15, '#ffd84a');
        px.line(10, 0, 8, 6, '#d83a10');
        px.line(8, 6, 11, 15, '#d83a10');
      }
      px(0, 14, 16, 2, '#241018');
      px(0, 15, 16, 1, '#5e1612');
    });
    tile('forge_pit', 2, (px, f) => {
      px(0, 0, 16, 16, '#080509');
      px(2 + f * 6, 10, 5, 1, '#3a0e10');
      px(9 - f * 5, 13, 4, 1, '#5e1612');
      px(12, 14, 2, 1, '#8a1810');
    });
    tile('forge_low', 2, (px, f, x) => {
      px(1, 14, 14, 2, '#130e18');
      if (!f) {
        px(3, 2, 10, 3, IR[3]);
        px(1, 2, 3, 2, IR[3]);
        px(12, 2, 3, 2, IR[2]);
        px(3, 2, 10, 1, IR[4]);
        px(3, 5, 10, 2, IR[1]);
        px(6, 7, 4, 4, IR[2]);
        px(4, 11, 8, 3, IR[1]);
        px(4, 11, 8, 1, IR[2]);
      } else {
        ball(x, 8, 9, 7, 6, B.concat('#7c6680'));
        px.line(4, 9, 8, 7, '#d83a10');
        px.line(8, 7, 11, 11, '#d83a10');
        px(8, 7, 1, 1, '#ffd84a');
      }
    });
    tile('forge_lava', 128, (px, f) => {
      const t = ((f >> 4) / 8) * TAU;
      const ox = (f & 3) * 16;
      const oy = ((f >> 2) & 3) * 16;
      for (let j = 0; j < 16; j++) {
        for (let i = 0; i < 16; i++) {
          const v = wav(i + ox, j + oy, t);
          const a = Math.abs(v);
          px(
            i,
            j,
            1,
            1,
            a < 0.14
              ? '#fff0a0'
              : a < 0.36
                ? '#ffc83a'
                : a < 0.8
                  ? '#ff9422'
                  : a < 1.6
                    ? '#f26a18'
                    : v > 0
                      ? '#e04e14'
                      : '#c43a14',
          );
        }
      }
    });
    G.f3edges('forge_lava_e', ['#130e18', '#3a2d40', '#ffe07a'], '#3a2d40', '#2c2432');
    tile('forge_vent', 3, (px, f) => {
      px(0, 0, 16, 16, '#130e18');
      px(1, 1, 14, 14, '#453d55');
      px(1, 1, 14, 1, '#8a8298');
      px(1, 1, 1, 14, '#716888');
      px(3, 3, 10, 10, ['#1a1016', '#8a1810', '#ffc83a'][f]);
      for (let i = 3; i < 13; i += 3) {
        px(i, 3, 2, 10, '#5a5168');
        px(i, 3, 1, 10, '#8a8298');
      }
      if (f) {
        for (let i = 5; i < 13; i += 3) px(i, 3, 1, 10, ['', '#ff6a1a', '#fff6c0'][f]);
      }
    });
    tile('forge_crack', 1, px => {
      for (const [a, b, c, d] of [
        [7, 1, 8, 6],
        [8, 6, 4, 10],
        [8, 6, 12, 9],
        [4, 10, 5, 15],
        [12, 9, 11, 14],
      ]) {
        px.line(a, b, c, d, '#0a070c');
      }
      px(8, 6, 1, 2, '#ff8a1e');
      px(5, 11, 1, 1, '#d83a10');
    });
    tile('forge_door', 1, px => {
      px(0, 0, 16, 16, '#130e18');
      px(1, 0, 14, 16, '#453d55');
      for (let i = 1; i < 15; i += 4) {
        px(i, 0, 3, 16, '#716888');
        px(i, 0, 1, 16, '#aca4bc');
      }
      px(0, 3, 16, 2, '#241f2e');
      px(0, 11, 16, 2, '#241f2e');
      px(6, 6, 4, 4, '#ff8a1e');
      px(7, 7, 2, 2, '#fff6c0');
    });
    tile('forge_dec', 6, (px, f, x) => {
      if (f === 0) {
        px.ell(8, 9, 4, 2, '#4a3b4e');
        px(6, 8, 2, 1, '#716888');
        px(10, 11, 2, 1, '#4a3b4e');
      }
      if (f === 1) {
        px.line(4, 11, 11, 5, '#716888');
        px(10, 3, 3, 3, '#aca4bc');
      }
      if (f === 2) {
        for (let i = 0; i < 4; i++) {
          px(3 + i * 3, 8 + (i % 2), 2, 2, '#5b485e');
          px(3 + i * 3, 8 + (i % 2), 1, 1, '#aca4bc');
        }
      }
      if (f === 3) {
        px.ell(8, 9, 5, 3, '#1a141f');
        px.ell(7, 9, 2, 1, '#5e1612');
      }
      if (f === 4) {
        px(5, 8, 5, 3, '#453d55');
        px(5, 8, 5, 1, '#aca4bc');
        px(6, 9, 1, 1, '#130e18');
      }
      if (f === 5) {
        px(4, 6, 2, 6, '#aca4bc');
        px(4, 11, 6, 2, '#716888');
        px(9, 6, 2, 6, '#716888');
      }
    }); // horseshoe for a horse of alarming size
    // ---------- props
    art(
      'forge_fallsword',
      13,
      40,
      1,
      (px, f, x) => {
        pg(
          x,
          [
            [4, 8],
            [9, 8],
            [8, 34],
            [6.5, 40],
            [5, 34],
          ],
          ['#ff8a1e', '#ffd84a', '#fff6c0', '#fff'],
        );
        px(1, 7, 11, 2, IR[2]);
        px(5, 1, 3, 6, LE[2]);
        px(5, 0, 3, 2, IR[4]);
      },
      { oy: 36 },
    );
    art('forge_glob', 11, 11, 2, (px, f, x) => {
      ball(x, 5.5, 5.5, 5, 5, L);
      px(3 + f, 3, 2, 2, '#fff');
    });
    art(
      'forge_bubble',
      24,
      14,
      4,
      (px, f, x) => {
        const r = [3, 5, 8, 11][f];
        ball(x, 12, 12, r, r * 0.7, L);
        px(12 - r * 0.4, 12 - r * 0.5, 2, 1, '#fff');
      },
      { oy: 10, outline: false, rim: false },
    );
    art(
      'forge_bra',
      16,
      24,
      4,
      (px, f, x) => {
        px(3, 20, 3, 4, IR[1]);
        px(10, 20, 3, 4, IR[1]);
        pg(
          x,
          [
            [0, 11],
            [16, 11],
            [13, 20],
            [3, 20],
          ],
          IR,
        );
        px(3, 13, 2, 3, '#ff8a1e');
        px(7, 13, 2, 3, '#ff8a1e');
        px(11, 13, 2, 3, '#ff8a1e');
        const h = [9, 7, 10, 8][f];
        pg(
          x,
          [
            [2, 11],
            [4, 11 - h * 0.7],
            [7, 11 - h * 0.5],
            [8 + (f % 2), 11 - h],
            [11, 11 - h * 0.5],
            [13, 11 - h * 0.8],
            [14, 11],
          ],
          L,
        );
        pg(
          x,
          [
            [5, 11],
            [8, 11 - h * 0.5],
            [11, 11],
          ],
          '#fff6c0',
        );
      },
      { oy: 21, rim: false },
    );
    art(
      'forge_crate',
      16,
      16,
      2,
      (px, f, x) => {
        if (f) {
          px(1, 4, 14, 11, LE[1]);
          for (let i = 0; i < 3; i++) px(1, 5 + i * 4, 14, 1, LE[2]);
          px(3, 1, 3, 9, IR[3]);
          px(8, 0, 2, 9, IR[4]);
          px(11, 2, 3, 8, IR[2]);
          px(1, 7, 14, 1, IR[1]);
        } else {
          px(1, 2, 14, 13, LE[1]);
          px(1, 2, 14, 2, LE[2]);
          px(1, 13, 14, 2, LE[0]);
          px.line(3, 5, 12, 12, LE[2], 2);
          px(1, 2, 2, 13, IR[1]);
          px(13, 2, 2, 13, IR[1]);
        }
      },
      { oy: 12 },
    );
    art(
      'forge_keg',
      14,
      18,
      2,
      (px, f, x) => {
        ball(x, 7, 9, 6.5, 8.5, ['#5e1612', '#a02a18', '#d8482a', '#ff8a5a']);
        px(1, 4, 12, 2, IR[1]);
        px(1, 12, 12, 2, IR[1]);
        px(1, 4, 5, 1, IR[3]);
        px(5, 7, 4, 4, '#ffd84a');
        px(6, 8, 2, 2, '#130e18');
        px(6, 0, 2, 2, f ? '#fff6c0' : LE[2]);
        if (f) px(5, 0, 4, 1, '#ffd84a');
      },
      { oy: 14 },
    );
    breakable('forge_crate', 'forge_crate', ['#6e3f2c', '#4a2822', '#aca4bc'], { sfx: 'crumble', hp: 2 });
    G.objTypes.forge_keg = {
      r: 6,
      solid: true,
      blockShot: true,
      light(o) {
        return o.s.lit ? 40 : 0;
      },
      onShot(o) {
        if (o.lit) return;
        o.lit = 1;
        G.setObj(o, { lit: 1 });
        G.castSfx('fire', o.x, o.y);
        G.strike({
          team: 'e',
          shape: 'circle',
          x: o.x,
          y: o.y,
          r: 38,
          delay: 0.8,
          dmg: 1,
          style: 'blast',
          kb: 140,
          sfx: 'explode',
          src: 'a powder keg',
        });
        G.start(
          (function* () {
            yield 0.82;
            for (const e of G.enemiesIn(o.x, o.y, 38)) {
              G.rpc.dmg(e.id, 34 * G.scale().hp, 120, G.ang(o.x, o.y, e.x, e.y), 0, 0);
            }
            for (const q of G.objs) {
              if (q !== o && q.type === 'forge_keg' && G.dist(q.x, q.y, o.x, o.y) < 44) {
                G.objTypes.forge_keg.onShot(q);
              }
            }
            G.delObj(o);
          })(),
        );
      },
      draw(c, o) {
        const l = o.s.lit;
        G.draw(c, 'forge_keg', l && G.frame % 8 < 4 ? 1 : 0, o.dx + (l ? (G.frame % 4 < 2 ? 1 : -1) : 0), o.dy, {
          flash: l && G.frame % 12 < 3,
        });
        if (l) {
          G.part({ x: o.dx, y: o.dy - 14, vx: rnd(-30, 30), vy: rnd(-40, -10), life: 0.3, col: '#ffd84a' });
        }
      },
    };
    G.objTypes.forge_brazier = {
      r: 6,
      solid: true,
      blockShot: false,
      light: 82,
      draw(c, o) {
        G.draw(c, 'forge_bra', G.time * 8 + o.id, o.dx, o.dy);
        G.glow(c, o.dx, o.dy - 12, 34, '#ff7a1a', 0.3);
        if (G.frame % 9 === 0) {
          G.part({ x: o.dx + rnd(-5, 5), y: o.dy - 16, vx: rnd(-6, 6), vy: -30, life: 0.8, col: '#ffb52a' });
        }
      },
    };
    // ---------- bullets
    bk('forge_ember', 7, 7, 2.4, dot(3.5, '#ff4a1a', '#ffd84a'), { n: 2, oc: '#1c0508' });
    bk(
      'forge_slag',
      12,
      12,
      4.2,
      (px, f, x) => {
        px.disc(6, 6, 6, '#ff3a1a');
        px.disc(6, 6, 4.2, '#ffb52a');
        px.disc(5 + f, 5, 2.2, '#fff6c0');
      },
      { n: 2, oc: '#1c0508', trail: '#ff7a1a' },
    );
    bk(
      'forge_wave',
      8,
      15,
      3.4,
      (px, f, x) => {
        pg(
          x,
          [
            [0, 0],
            [5, 2],
            [8, 7.5],
            [5, 13],
            [0, 15],
            [3, 7.5],
          ],
          '#ff5a1a',
        );
        pg(
          x,
          [
            [2, 2],
            [5, 4],
            [7, 7.5],
            [5, 11],
            [2, 13],
            [4, 7.5],
          ],
          '#ffd84a',
        );
        px(5, 5, 1, 5, '#fff');
      },
      { orient: true, oc: '#1c0508' },
    );
    const swd = (px, f, x) => {
      const h = f ? ['#ff7a1a', '#ffe08a', '#fff'] : ['#c02a10', '#ff8a1e', '#ffd84a'];
      pg(
        x,
        [
          [7, 1],
          [18, 1.5],
          [24, 4],
          [18, 6.5],
          [7, 7],
        ],
        h[0],
      );
      pg(
        x,
        [
          [8, 2],
          [18, 2.5],
          [22, 4],
          [18, 4],
          [8, 4],
        ],
        h[1],
      );
      px(9, 3, 9, 1, h[2]);
      px(5, 0, 2, 8, IR[3]);
      px(1, 3, 4, 2, LE[2]);
      px(0, 3, 1, 2, IR[4]);
    };
    bk('forge_sword', 24, 8, 3.2, swd, { orient: true, n: 2, oc: '#1c0508' });
    held('forge_sword');
    bk(
      'forge_bighammer',
      30,
      30,
      10,
      (px, f, x) => {
        px.line(3, 27, 18, 12, LE[2], 3);
        pg(
          x,
          [
            [13, 4],
            [19, 0],
            [30, 11],
            [26, 17],
          ],
          IR,
        );
        pg(
          x,
          [
            [15, 5],
            [19, 2],
            [22, 5],
            [18, 8],
          ],
          '#ffd84a',
        );
        px.line(20, 10, 26, 13, '#ff8a1e');
      },
      { spin: 14, oc: '#1c0508', trail: '#ff8a1e' },
    );
    // ---------- enemy art
    // Cinderling — a lump of coal with ambitions

    // Slag Slinger — a cook, technically

    // Bellowsback — inhales with its whole personality

    // Anvil Guard — brings the anvil to work

    // Apprentice Smith — still on probation

    art(
      'forge_anvil',
      20,
      13,
      1,
      (px, f, x) => {
        px(4, 0, 13, 4, IR[2]);
        px(0, 0, 5, 2, IR[2]);
        px(1, 0, 16, 1, IR[4]);
        px(7, 4, 7, 4, IR[1]);
        px(4, 8, 13, 5, IR[1]);
        px(4, 8, 13, 1, IR[2]);
      },
      { oy: 8 },
    );
    // Clinkerjaw — segmented slag wyrm

    // ---------- enemies
    const E = G.enemies;
    const S = G.draw;
    const lob = (e, x, y, d = 1, o = {}) =>
      G.strike({
        team: 'e',
        shape: 'circle',
        x,
        y,
        r: 14,
        delay: d,
        active: 1.7,
        tick: 0.9,
        dmg: 1,
        style: 'fire',
        look: 'lob',
        lx: Math.round(e.x),
        ly: Math.round(e.y - 14),
        src: E[e.type].name,
        ...o,
      });
    E.forge_cinder = {
      name: 'Cinder Fiend',
      floor: 3,
      hp: 18,
      speed: 50,
      r: 6,
      cost: 1,
      color: '#ff8a1e',
      light: 34,
      draw(c, e, o) {
        const h = e.anim === 2 ? sin(Math.min(1, e.at / 0.5) * PI) * 20 : 0;
        const q =
          e.anim === 1
            ? { sx: 1.25, sy: 0.7 }
            : h > 2
              ? { sx: 0.9, sy: 1.15 }
              : e.anim === 3 && e.at < 0.15
                ? { sx: 1.3, sy: 0.65 }
                : {};
        S(c, 'forge_cind', e.t * 8, e.x, e.y - h, { ...o, ...q });
        if (G.frame % 7 === 0) {
          G.part({ x: e.x + rnd(-4, 4), y: e.y - 12 - h, vy: -24, life: 0.5, col: '#ffb52a' });
        }
      },
      *brain(e) {
        for (let i = 0, n = G.R.i(2, 4); i < n; i++) {
          G.setAnim(e, 1);
          yield G.R.range(0.22, 0.4);
          const a = G.ai.aim(e) + G.R.range(-0.35, 0.35);
          const D = Math.min(1, G.ai.dist(e) / 60);
          G.setAnim(e, 2);
          yield* during(0.5, d => {
            const t = near(e);
            if (G.dist(e.x, e.y, t.x, t.y) > 14) G.ai.go(e, a, 105 * D + 20, d);
          });
          G.setAnim(e, 3);
          G.castFx('dust', e.x, e.y + 5);
          yield 0.12;
        }
        P(e, 'fan', { k: 'forge_ember', n: 3, arc: 0.5, a: G.ai.aim(e), s: 92, sfx: 'eshoot' });
        G.setAnim(e, 0);
        yield 0.5;
      },
      onDeath(e) {
        G.strike({
          team: 'e',
          shape: 'circle',
          x: e.x,
          y: e.y,
          r: 24,
          delay: 0.7,
          dmg: 1,
          style: 'blast',
          sfx: 'explode',
          src: 'a dying Cinder Fiend',
        });
      },
    };
    E.forge_slinger = {
      name: 'Slag Slinger',
      floor: 3,
      hp: 32,
      speed: 34,
      r: 7,
      cost: 2,
      color: '#eb9850',
      draw(c, e, o) {
        const m = e.face;
        const k = e.anim === 1 ? -Math.min(1.3, e.at * 3) : e.anim === 2 ? Math.min(1.5, -1.3 + e.at * 22) : -0.35;
        S(c, 'forge_ladle', e.anim === 2 ? 1 : 0, e.x + 8 * m, e.y - 1, { rot: k * m, flash: o.flash });
        S(c, 'forge_sling', e.anim ? 0 : e.t * 6, e.x, e.y, o);
      },
      *brain(e) {
        G.setAnim(e, 0);
        yield* during(G.R.range(1, 1.7), d => G.ai.strafe(e, d, 90, 160));
        G.setAnim(e, 1);
        yield 0.45;
        G.setAnim(e, 2);
        G.castSfx('eshootBig', e.x, e.y);
        const t = near(e);
        const n = G.R.i(2, 3);
        lob(e, t.x, t.y, 1);
        for (let i = 1; i < n; i++) {
          const a = G.R.range(0, TAU);
          lob(e, t.x + cos(a) * 34, t.y + sin(a) * 34, 1 + i * 0.18);
        }
        yield 0.7;
      },
    };
    E.forge_bellows = {
      name: 'Bellows Brute',
      floor: 3,
      hp: 44,
      speed: 26,
      r: 10,
      cost: 3,
      color: '#8fa044',
      draw(c, e, o) {
        const f = e.anim === 1 ? 1 : e.anim === 2 ? 2 : 0;
        const k =
          e.anim === 1
            ? 1 + Math.min(0.28, e.at * 0.4)
            : e.anim === 2
              ? 1 + sin(e.at * 30) * 0.04
              : 1 + sin(e.t * 5) * 0.03;
        S(c, 'forge_bell', f, e.x + (e.anim === 1 && e.at > 0.4 ? (G.frame % 4 < 2 ? 1 : 0) : 0), e.y, {
          ...o,
          sx: k,
          sy: k * (e.anim === 0 ? 2 - k : 1),
        });
        if (e.anim === 1 && G.frame % 3 === 0) {
          const a = rnd(0, TAU);
          G.part({
            x: e.x + e.face * 14 + cos(a) * 26,
            y: e.y + sin(a) * 26,
            vx: -cos(a) * 60,
            vy: -sin(a) * 60,
            life: 0.4,
            col: '#ffb52a',
          });
        }
      },
      *brain(e) {
        G.setAnim(e, 0);
        yield* during(G.R.range(0.9, 1.6), d => {
          if (G.ai.dist(e) > 60) G.ai.chase(e, d);
        });
        const a = G.ai.aim(e, 0.3);
        e.face = cos(a) > 0 ? 1 : -1;
        G.setAnim(e, 1);
        G.castSfx('wind', e.x, e.y);
        SK(e, {
          shape: 'cone',
          len: 74,
          arc: 1,
          ang: a,
          delay: 0.85,
          active: 0.5,
          tick: 0.9,
          style: 'fire',
          sfx: 'fireball',
        });
        yield 0.85;
        G.setAnim(e, 2);
        for (let i = 0; i < 4; i++) {
          P(e, 'fan', { k: 'forge_ember', n: 5 - (i % 2), arc: 1.05, a, s: 66 + i * 16 });
          yield 0.16;
        }
        G.setAnim(e, 0);
        yield 0.9;
      },
    };
    E.forge_guard = {
      name: 'Anvil Guard',
      floor: 3,
      hp: 72,
      speed: 27,
      r: 10,
      cost: 4,
      color: '#aca4bc',
      heavy: true,
      barY: 18,
      onHurt(e, dmg, pid, ang) {
        if (e.anim === 0 && Math.abs(G.angDiff(ang + PI, e.aux)) < 0.95) {
          if (G.frame % 6 === 0) G.castSfx('clink', e.x, e.y);
          G.castFx('spark', e.x + cos(e.aux) * 12, e.y + sin(e.aux) * 9, { color: '#ffd84a' });
          return dmg * 0.3;
        }
      },
      draw(c, e, o) {
        const m = e.face;
        const a = e.aux;
        const up =
          e.anim === 1 ? -2.3 * Math.min(1, e.at * 3) : e.anim === 2 ? -2.3 + Math.min(1, e.at * 12) * 3.9 : -0.3;
        const sh = () =>
          S(c, 'forge_shield', 0, e.x + cos(a) * 12, e.y - 2 + sin(a) * 7, {
            flash: o.flash,
            sx: Math.max(0.45, Math.abs(sin(a)) * 0.6 + 0.55),
            sy: 1,
          });
        if (sin(a) < 0 && !e.anim) sh();
        S(c, 'forge_kni', e.anim ? 0 : e.t * 5, e.x, e.y, o);
        S(c, 'forge_mallet', 0, e.x - (e.anim ? -9 : 9) * m, e.y - 4, { rot: up * m, flash: o.flash });
        if (e.anim) {
          S(c, 'forge_shield', 0, e.x - 11 * m, e.y + 2, { flash: o.flash });
        } else if (sin(a) >= 0) sh();
      },
      *brain(e) {
        G.setAnim(e, 0);
        yield* during(G.R.range(1.5, 2.4), d => {
          e.aux = G.r2(G.turn(e.aux, G.ai.aim(e), 1.9 * d));
          if (G.ai.dist(e) > 34) G.ai.chase(e, d);
        });
        G.setAnim(e, 1);
        const a = G.ai.aim(e);
        e.face = cos(a) > 0 ? 1 : -1;
        const x = e.x + cos(a) * 20;
        const y = e.y + sin(a) * 20;
        G.strike({
          team: 'e',
          shape: 'circle',
          x,
          y,
          r: 26,
          delay: 0.75,
          dmg: 1,
          style: 'blast',
          kb: 130,
          sfx: 'stomp',
          src: 'an Anvil Guard',
        });
        yield 0.72;
        G.setAnim(e, 2);
        yield 0.06;
        const g = a + G.R.range(-0.8, 0.8);
        G.pat('ring', { k: 'forge_wave', x, y, n: 20, a: g, gap: [g, 0.4], s: 84, src: 'an Anvil Guard' });
        yield 1.1;
      },
    };
    E.forge_apprentice = {
      name: 'Apprentice Smith',
      floor: 3,
      hp: 34,
      speed: 38,
      r: 7,
      cost: 3,
      color: '#e8703a',
      draw(c, e, o) {
        const m = e.face;
        const w = e.anim === 1;
        const k = w ? Math.abs(sin((e.at * PI) / 0.34)) : 0;
        S(c, 'forge_appr', w ? 0 : e.t * 7, e.x, e.y, o);
        if (w) {
          S(c, 'forge_anvil', 0, e.x + 14 * m, e.y + 3);
          c.fillStyle = '#ffd84a';
          c.fillRect((e.x + 8 * m - 3) | 0, (e.y - 6) | 0, 13, 2);
          if (k < 0.12 && G.frame % 2) {
            G.burst(e.x + 14 * m, e.y - 6, 5, ['#ffd84a', '#fff', '#ff8a1e'], 80, 0.3);
          }
        }
        S(c, 'forge_mallet', 0, e.x + 6 * m, e.y - 1, {
          sx: 0.7,
          sy: 0.7,
          rot: (w ? 1.5 - k * 2 : -0.4) * m,
          flash: o.flash,
        });
      },
      *brain(e) {
        G.setAnim(e, 0);
        yield* during(G.R.range(1, 1.6), d => G.ai.strafe(e, d, 80, 140));
        const t = near(e);
        e.face = t.x > e.x ? 1 : -1;
        G.setAnim(e, 1);
        for (let i = 0; i < 3; i++) {
          yield 0.34;
          G.castSfx('clink', e.x, e.y);
          const x = e.x + (i - 1) * 20;
          const y = e.y - 26 - (i === 1 ? 6 : 0);
          const q = near(e);
          hang([x, y, G.ang(x, y, q.x, q.y), 0.75 + (2 - i) * 0.1], {
            k: 'forge_sword',
            s: 60,
            acc: 330,
            max: 240,
            life: 4,
            src: 'a hammer',
          });
        }
        yield 0.5;
        G.setAnim(e, 0);
        yield 0.9;
      },
    };
    // ---------- miniboss: Clinkerjaw, the slag wyrm (body drawn from a locally kept trail)
    const trails = new Map();
    G.on('floor', () => trails.clear());
    function stepTrails() {
      for (const e of G.enemyList) {
        if (e.type === 'forge_wyrm') {
          let L = trails.get(e.id);
          if (!L || e.anim === 3) trails.set(e.id, (L = []));
          const h = L[0];
          if (!h || G.dist(h.x, h.y, e.x, e.y) > 3) L.unshift({ x: e.x, y: e.y });
          if (L.length > 34) L.length = 34;
        }
      }
    }
    E.forge_wyrm = {
      name: 'The Slag Serpent',
      title: 'Plumbing Problem',
      floor: 3,
      hp: 440,
      speed: 80,
      r: 14,
      cost: 9,
      color: '#ff8a1e',
      heavy: true,
      fly: true,
      drawHidden: true,
      light: 60,
      barY: 26,
      immune: ['stun', 'burn'],
      draw(c, e, o) {
        const T0 = trails.get(e.id) || [{ x: e.x, y: e.y }];
        if (e.anim === 3) {
          if (G.frame % 2) {
            G.part({
              x: e.x + rnd(-9, 9),
              y: e.y + rnd(-3, 5),
              vy: rnd(-40, -10),
              grav: 120,
              life: 0.45,
              col: ['#5b485e', '#ff8a1e', '#3a2d40'][(Math.random() * 3) | 0],
              size: 2,
            });
          }
          G.pen(c).ell(e.x, e.y + 4, 13 + sin(e.t * 14) * 2, 5, '#5e1612');
          G.pen(c).ell(e.x, e.y + 4, 9, 3, '#ff8a1e');
          return;
        }
        const rise = e.anim === 1 ? Math.min(1, e.at * 4) * 24 : e.anim === 2 ? 24 + sin(e.t * 4) * 3 : 6;
        const base = T0[T0.length - 1];
        for (let i = 9; i > 0; i--) {
          const p = T0[Math.min(T0.length - 1, i * 3 + 1)] || base;
          const k = Math.max(0, 1 - i / 6);
          const short = T0.length < 10;
          const x = short ? e.x - e.face * i * 1.2 + sin(e.t * 5 + i) * 2 : p.x;
          const y = (short ? e.y + 3 : p.y + 3) - rise * k * k;
          S(c, 'forge_wseg' + (i > 7 ? 2 : i > 3 ? 1 : 0), ((e.t * 4 + i) | 0) % 2, x, y, { flash: o.flash });
        }
        const run = e.anim === 4;
        S(
          c,
          'forge_whead',
          (e.anim === 2 && e.at % 0.55 < 0.3) || e.anim === 1 ? 1 : 0,
          e.x + (run ? 0 : e.face * 5),
          e.y - rise,
          { ...o, rot: run ? 0 : sin(e.t * 3) * 0.08 },
        );
      },
      *brain(e) {
        const mad = e.hp < e.maxHp * 0.5;
        G.setAnim(e, 3);
        e.flags |= 32;
        G.castSfx('crumble', e.x, e.y);
        yield* during(mad ? 0.9 : 1.3, d => {
          const a = G.ai.aim(e);
          if (G.ai.dist(e) > 8) G.ai.go(e, a, 105, d);
        });
        G.clampRoom(e);
        SK(e, {
          shape: 'circle',
          r: 30,
          delay: 0.8,
          dmg: 2,
          style: 'fire',
          look: 'erupt',
          kb: 160,
          src: 'Clinkerjaw, from below',
        });
        yield 0.8;
        e.flags &= ~32;
        const t = near(e);
        e.face = t.x > e.x ? 1 : -1;
        G.setAnim(e, 1);
        G.castSfx('bossRoar', e.x, e.y);
        const g = G.R.range(0, TAU);
        P(e, 'ring', { k: 'forge_slag', n: 14, a: g, s: 74 });
        P(e, 'ring', { k: 'forge_ember', n: 22, a: g, s: 112 });
        yield 0.8;
        if (G.R.chance(0.5)) {
          G.setAnim(e, 2);
          for (let i = 0; i < (mad ? 5 : 4); i++) {
            e.face = near(e).x > e.x ? 1 : -1;
            const a = G.ai.aim(e, 0.3);
            P(e, 'fan', {
              x: e.x + e.face * 18,
              y: e.y - 18,
              k: 'forge_slag',
              n: 3,
              arc: 0.7,
              a,
              s: 100,
              end: 'ring6',
              life: 1.3,
              sfx: 'fireball',
            });
            if (mad) {
              const q = near(e);
              lob(e, q.x + G.R.range(-30, 30), q.y + G.R.range(-30, 30), 1.1);
            }
            yield 0.55;
          }
        } else {
          G.setAnim(e, 4);
          let a = G.ai.aim(e) + 0.8;
          let n = 0;
          const b = box(e);
          yield* during(mad ? 3.2 : 2.6, (d, t) => {
            a = G.turn(a, G.ai.aim(e) + sin(t * 4) * 0.9, 2.6 * d);
            const X = e.x;
            const Y = e.y;
            G.ai.go(e, a, 100, d);
            e.x = G.clamp(e.x, b.x0 + 16, b.x1 - 16);
            e.y = G.clamp(e.y, b.y0 + 14, b.y1 - 14);
            if (t > n * 0.24) {
              n++;
              for (const s of [-1, 1]) {
                G.shoot({
                  k: 'forge_ember',
                  x: X,
                  y: Y,
                  a: a + (s * PI) / 2,
                  s: 14,
                  acc: 40,
                  max: 74,
                  life: 3.5,
                  src: 'The Slag Serpent',
                });
              }
            }
          });
        }
        G.setAnim(e, 0);
        yield mad ? 0.5 : 0.9;
      },
      onDeath() {
        G.castSfx('explode', 0, 0);
      },
    };
    G.f3.lob = lob;
    G.f3.stepTrails = stepTrails;
    // ---------- BOSS: Old Hephzibrand, the Unpaid Smith

    E.forge_smith = {
      name: 'Hephzibrand',
      title: 'the Unpaid Smith',
      floor: 3,
      boss: true,
      hp: 1020,
      speed: 40,
      r: 19,
      color: '#ff8a1e',
      heavy: true,
      anchored: true,
      fly: true,
      sh: 20,
      light: 90,
      immune: ['burn'],
      init(e) {
        e.anim = 9;
        e.flags |= 16;
      },
      think(e) {
        phase(e, [0.68, 0.34], smithPhase);
      },
      draw(c, e, o) {
        const A = e.anim;
        const t = e.at;
        const m = e.face;
        const F = { flash: o.flash };
        const br = sin(e.t * 2.2);
        let y = e.y;
        let lean = 0;
        let arm = 0.25 + br * 0.06;
        let ham = -0.55;
        let arm2 = 0.2 - br * 0.06;
        let hx = 0;
        let hy = br * 0.8;
        let sw = 1;
        let none = 0;
        let sq = 1;
        let big = 0;
        let dz = 0;
        const mv = speedOf(e);
        if (A === 0 && mv > 14) {
          hy -= Math.abs(sin(e.t * 7)) * 3;
          lean = sin(e.t * 7) * 0.05;
        }
        if (A === 1) {
          const k = smooth(Math.min(1, t / 0.45));
          arm = G.lerp(0.25, -2.7, k);
          ham = G.lerp(-0.55, -0.9, k);
          lean = -0.12 * k;
          arm2 = -0.5 * k;
          if (t > 0.5) hx = G.frame % 4 < 2 ? 1 : 0;
        } else if (A === 2) {
          const k = Math.min(1, t / 0.07);
          arm = G.lerp(-2.7, -1.05, k);
          ham = G.lerp(-0.9, 2.25, k);
          lean = G.lerp(-0.12, 0.2, k);
          hy = 3 * k;
          sq = t < 0.15 ? 0.94 : 1;
          arm2 = 0.7;
        } else if (A === 3) {
          const k = Math.abs(sin((t * PI) / 0.3));
          arm = -1.1 - k * 1.2;
          ham = 1.9 - k * 2.2;
          hy = 2 - k * 2;
          lean = 0.08;
          arm2 = -0.9;
        } else if (A === 4) {
          const k = Math.min(1, t / 1.2);
          sw = 1 + k * 0.16;
          lean = -0.14 * k;
          hy = -4 * k;
          arm = 0.8 * k;
          arm2 = 0.8 * k;
          ham = -0.2;
          hx = k > 0.8 ? (G.frame % 4 < 2 ? 1 : 0) : 0;
        } else if (A === 8) {
          lean = 0.22;
          sw = 0.96;
          hx = 4;
          hy = 2;
          arm = 1;
          arm2 = 1;
          ham = -0.9;
        } else if (A === 5) {
          none = 1;
          arm = sin(t * 6) * 0.7;
          arm2 = -sin(t * 6) * 0.7;
          hy = -Math.abs(cos(t * 6)) * 3;
          lean = 0.1;
        } else if (A === 13) {
          none = 1;
          const k = t < 0.5 ? smooth(t / 0.5) : 0;
          arm = t < 0.5 ? 1.2 * k : -1.7;
          lean = t < 0.5 ? -0.15 : 0.25;
          hx = t < 0.5 ? -2 : 5;
        } else if (A === 10) {
          none = 1;
          arm = -2.8;
          arm2 = 2.8;
          hy = 2;
        } else if (A === 14) {
          dz = 1;
          hy = 9;
          lean = 0.2;
          arm = 0.3;
          arm2 = 0.4;
          ham = 2.6;
          sq = 0.93;
          hx = 3;
        } else if (A === 11) {
          none = 1;
          arm = -1.1;
          lean = t > 0.85 ? 0.24 : -0.1;
          big = 1;
        } else if (A === 6) {
          arm = 2.1;
          arm2 = 2.1;
          ham = -2;
          hy = -3 + (G.frame % 4 < 2 ? 1 : 0);
          sw = 1.06;
        } else if (A === 7) {
          const k = Math.min(1, t / 0.8);
          y -= sin(k * PI) * 64;
          arm = -2.6;
          ham = -0.7;
          arm2 = -0.6;
          sq = 1 + sin(k * PI) * 0.08;
        } else if (A === 9) {
          const k = Math.min(1, Math.max(0, t - 1.1) / 0.5);
          hy = 9 * (1 - k);
          hx = 4 * (1 - k);
          lean = 0.16 * (1 - k);
          sq = 0.9 + 0.1 * k;
          arm = G.lerp(0.1, -1.9, k);
          ham = G.lerp(3, -0.6, k);
          if (t < 1.1 && G.frame % 40 === 0) G.float(e.x + 16, e.y - 44, 'z', '#ffd84a');
        }
        c.save();
        c.translate(Math.round(e.x), Math.round(y));
        c.scale(m, 1);
        c.translate(0, 20);
        c.rotate(lean);
        c.scale(1, sq);
        c.translate(0, -20);
        S(c, 'forge_arm', 0, 21, -16, { ...F, rot: -arm2 });
        if (A === 10) S(c, 'forge_anvil', 0, 0, -78 + sin(t * 20), { sx: 1.75, sy: 1.75 });
        if (A === 3) {
          c.fillStyle = '#fff6c0';
          c.fillRect(22, 0, 22, 3);
          c.fillStyle = '#ff8a1e';
          c.fillRect(22, 3, 22, 1);
        }
        S(c, 'forge_body', 0, 0, 0, { ...F, sx: sw, sy: 1 });
        S(c, 'forge_head', e.t * (A === 6 ? 14 : 7), 2 + hx, -28 + hy, {
          ...F,
          sx: A === 8 ? 1.12 : 1,
          sy: A === 4 ? 0.9 : 1,
        });
        const ax = -20;
        const ay = -16;
        const hxx = ax - sin(arm) * 20;
        const hyy = ay + cos(arm) * 20;
        if (!none) S(c, 'forge_ham', A === 1 || A === 7 ? 1 : 0, hxx, hyy, { ...F, rot: ham });
        if (big) {
          const a = m > 0 ? e.aux : PI - e.aux;
          const q = t > 0.85 ? a + PI - 0.1 : a + PI + 0.5;
          S(c, 'forge_gsword', 0, hxx, hyy + 6, { ...F, rot: q });
        }
        S(c, 'forge_arm', 0, ax, ay, { ...F, rot: arm });
        c.restore();
        if (dz) dazed(c, e, y - 62);
        if (G.frame % 5 === 0) {
          G.part({
            x: e.x + rnd(-10, 10),
            y: y - 30,
            vx: rnd(-8, 8),
            vy: rnd(-44, -20),
            life: 0.9,
            col: ['#ffd84a', '#ff8a1e'][G.frame % 2],
            size: 1,
          });
        }
        if (A === 3 && t % 0.3 < 0.02) {
          G.burst(e.x + 32 * m, e.y, 10, ['#fff', '#ffd84a', '#ff8a1e'], 130, 0.4);
        }
      },
      *brain(e) {
        if (!e.data.go) {
          const r = e.room;
          const L = [];
          if (r && r.w) {
            for (let y = 0; y < r.h; y++) {
              for (let x = 0; x < r.w; x++) {
                if (Math.min(x, r.w - 1 - x) + Math.min(y, r.h - 1 - y) < 3) L.push([x + r.x, y + r.y]);
              }
            }
          }
          arena(e, T.HAZ, L);
          {
            const b = box(e);
            const p = seat(b, b.cx + 70, b.cy + 6, 14);
            G.addObj('forge_bigan', p.x, p.y, {}, r && r.w ? r : null);
          }
          yield 1.5;
          G.castSfx('clink', e.x, e.y);
          yield 0.4;
          G.setAnim(e, 6);
          G.castSfx('bossRoar', e.x, e.y);
          G.castFx('f3_ring', e.x, e.y - 20, { b: 150, c: '#ffb52a', l: 0.7 });
          yield 1;
          G.setAnim(e, 0);
          e.flags &= ~16;
          e.data.go = true;
        }
        while (true) {
          const ph = e.data.ph || 0;
          const L =
            ph === 0
              ? [rhythm, toss, swords, hammerfall]
              : ph === 1
                ? [rhythm, toss, swords, anviltoss, greatsword, bellows]
                : [rhythm, toss, swords, anviltoss, greatsword, hammerfall, bellows];
          yield* pickAtk(e, L)(e);
          G.setAnim(e, 0);
          yield* during(ph ? 0.5 : 0.9, d => {
            const b = box(e);
            const a = G.ai.aim(e);
            e.face = cos(a) > 0 ? 1 : -1;
            e.x = G.clamp(e.x + cos(a) * 58 * d, b.x0 + 34, b.x1 - 34);
            e.y = G.clamp(e.y + sin(a) * 58 * d, b.y0 + 34, b.y1 - 28);
          });
        }
      },
      onHurt(e, dmg) {
        return boostHurt(e, dmg) * (e.data.bare ? 1.25 : 1);
      },
      onDeath(e) {
        wipe('forge_stuck', 'forge_bigan');
        bossEnd(e);
      },
    };
    const SRC = { src: 'Hephzibrand' };
    function* leap(e, x, y) {
      const b = box(e);
      x = G.clamp(x, b.x0 + 36, b.x1 - 36);
      y = G.clamp(y, b.y0 + 40, b.y1 - 30);
      G.setAnim(e, 7);
      G.castSfx('dash', e.x, e.y);
      yield* glide(e, x, y, 0.8, 30);
    }
    /** leaps; the floor rings where he lands. One ring, then two: dash through, or stand where it stayed cold */
    function* hammerfall(e) {
      const ph = e.data.ph || 0;
      for (let j = 0; j < (ph ? 3 : 2); j++) {
        const t = near(e);
        const b = box(e);
        const x = G.clamp(t.x + (t.vx || 0) * 0.3, b.x0 + 36, b.x1 - 36);
        const y = G.clamp(t.y - 8 + (t.vy || 0) * 0.3, b.y0 + 40, b.y1 - 30);
        G.strike({
          team: 'e',
          shape: 'circle',
          x,
          y: y + 8,
          r: 36,
          delay: 0.84,
          dmg: 2,
          kb: 170,
          style: 'blast',
          sfx: 'explode',
          ...SRC,
        });
        yield* leap(e, x, y);
        G.setAnim(e, 2);
        G.shake(6);
        const g = G.ai.aim(e) + G.R.range(-0.9, 0.9);
        haz('wave', { x, y: y + 8, v: 128, max: 300, g, gw: 0.34, src: 'the floor, ringing' });
        yield 0.55;
        if (ph) {
          haz('wave', { x, y: y + 8, v: 128, max: 300, g: g + G.R.pick([-1, 1]), gw: 0.34, src: 'the floor, ringing' });
        }
        yield 0.45;
      }
    }
    const bigAnvil = e => G.objs.find(o => o.type === 'forge_bigan');
    G.objTypes.forge_bigan = {
      r: 13,
      solid(o) {
        return !o.s.up;
      },
      blockShot(o) {
        return !o.s.up;
      },
      light(o) {
        return 30 + (o.s.n || 0) * 22;
      },
      draw(c, o) {
        if (o.s.up) return;
        G.pen(c).ell(o.dx, o.dy + 8, 20, 6, 'rgba(0,0,0,.45)');
        S(c, 'forge_anvil', 0, o.dx, o.dy, { sx: 1.75, sy: 1.75 });
        const n = o.s.n || 0;
        if (n) {
          G.glow(c, o.dx, o.dy - 4, 30, '#ff8a1e', 0.2 + n * 0.12);
          for (let i = 0; i < n; i++) {
            S(c, 'bk_forge_sword', 0, o.dx - 9 + i * 10, o.dy - 17, { rot: PI / 2 - 0.25 + i * 0.25 });
          }
          c.fillStyle = '#ff6a1a';
          for (const [x, y, w, h] of [
            [-6, -10, 2, 9],
            [-4, -2, 6, 2],
            [6, -12, 2, 7],
          ].slice(0, n + 1)) {
            c.fillRect((o.dx + x) | 0, (o.dy + y) | 0, w, h);
          }
        }
      },
    };
    function* walkTo(e, x, y, v, an = 0) {
      const b = box(e);
      x = G.clamp(x, b.x0 + 32, b.x1 - 32);
      y = G.clamp(y, b.y0 + 34, b.y1 - 24);
      let g = 0;
      if (e.anim !== an) G.setAnim(e, an);
      while (G.dist(e.x, e.y, x, y) > 4 && g < 6) {
        const d = (yield 0) || G.DT;
        g += d;
        const a = G.ang(e.x, e.y, x, y);
        const q = Math.min(v * d, G.dist(e.x, e.y, x, y));
        if (Math.abs(cos(a)) > 0.2) e.face = cos(a) > 0 ? 1 : -1;
        e.x += cos(a) * q;
        e.y += sin(a) * q;
      }
    }
    /** work: he goes to his anvil and beats time on it. Every blow is a ring across the shop. Learn the tune */
    function* rhythm(e) {
      const o = bigAnvil(e);
      if (!o || o.s.up) return;
      const ph = e.data.ph || 0;
      const s = e.x < o.x ? -1 : 1;
      yield* walkTo(e, o.x + s * 34, o.y - 12, 120);
      e.face = -s;
      const tune = [
        [1.3, 1.3, 1.3, 0.42, 1.7],
        [1.2, 0.42, 1.5, 1.2, 0.42, 1.7],
        [1.15, 0.42, 1.4, 0.42, 1.4, 1.15, 0.42, 1.7],
      ][ph];
      let g = G.R.range(0, TAU);
      for (const w of tune) {
        G.setAnim(e, 0);
        yield 0.02;
        G.setAnim(e, 1);
        yield Math.min(0.45, w * 0.6);
        G.setAnim(e, 2);
        G.castSfx('clink', o.x, o.y);
        G.castSfx('stomp', o.x, o.y);
        G.shake(3);
        G.castFx('f3_ring', o.x, o.y - 8, { b: 26, c: '#fff6c0', l: 0.2 });
        g += G.R.range(-0.9, 0.9);
        haz('wave', { x: o.x, y: o.y, v: 124, max: 420, g, gw: 0.24, src: 'the anvil' });
        const rest = Math.max(0.05, w - Math.min(0.45, w * 0.6) - 0.02);
        if (w > 1) {
          yield 0.16;
          const q = G.ang(o.x, o.y - 6, e.x, e.y) + (tune.length % 2 ? 1 : -1) * 1.05;
          const X = o.x + cos(q) * 40;
          const Y = o.y - 8 + sin(q) * 26;
          G.setAnim(e, 0);
          yield* glide(e, X, Y, rest - 0.16, 34);
          e.face = o.x > e.x ? 1 : -1;
        } else {
          yield rest;
        }
      }
      G.setAnim(e, 0);
      yield 0.3;
    }
    /** throws the hammer. Then, being a man with no hammer, has to go and get it (+25% damage while he walks) */
    HK.thrown = {
      step(h) {
        const k = Math.min(1, Math.max(0, h.t - h.arm) / h.T);
        h.x = G.lerp(h.x0, h.x1, k);
        h.y = G.lerp(h.y0, h.y1, k);
        h.z = sin(k * PI) * (h.zz || 14);
      },
      hit(h, p) {
        return h.t < h.arm + h.T && G.dist(h.x, h.y, p.x, p.y) < h.r + p.hitR;
      },
      draw(h, c, L) {
        if (!L || h.t < h.arm) return;
        if (h.t < h.arm + h.T) {
          G.draw(c, h.spr, 0, h.x, h.y - h.z, { rot: h.t * 16, sx: h.sx || 1 });
          G.part({ x: h.x + rnd(-6, 6), y: h.y - h.z, life: 0.3, col: '#ff8a1e', size: 3 });
        }
      },
    };
    G.objTypes.forge_stuck = {
      r: 12,
      light: 50,
      draw(c, o) {
        G.pen(c).ell(o.dx, o.dy + 4, 18, 5, 'rgba(0,0,0,.45)');
        S(c, 'forge_ham', 0, o.dx, o.dy - 34 + (o.t < 0.3 ? (G.frame % 4 < 2 ? 1 : -1) : 0), { rot: PI + 0.35 });
        G.glow(c, o.dx, o.dy, 30, '#ff8a1e', 0.25);
      },
    };
    function* toss(e) {
      const ph = e.data.ph || 0;
      const b = box(e);
      G.setAnim(e, 1);
      const a = G.ai.aim(e, 0.45);
      e.face = cos(a) > 0 ? 1 : -1;
      const R = ray(b, e.x, e.y, a, 24);
      const D = Math.min(R.d, G.ai.dist(e) + 90);
      const x = e.x + cos(a) * D;
      const y = e.y + sin(a) * D;
      const T1 = D / 330;
      tell(e, e.x, e.y, a, D, 28, 0.72);
      yield 0.72;
      G.setAnim(e, 5);
      G.castSfx('heavySlash', e.x, e.y);
      haz('thrown', {
        x0: e.x,
        y0: e.y,
        x1: x,
        y1: y,
        T: T1,
        r: 13,
        spr: 'bk_forge_bighammer',
        sx: 1.5,
        dmg: 2,
        life: T1 + 0.05,
        src: 'the great hammer',
      });
      yield T1;
      const o = G.addObj('forge_stuck', x, y, {}, e.room && e.room.w ? e.room : null);
      G.castSfx('explode', x, y);
      G.shake(6);
      haz('wave', {
        x,
        y,
        v: 128,
        max: ph ? 300 : 150,
        g: G.ang(x, y, near(e).x, near(e).y) + G.R.pick([-0.8, 0.8]),
        gw: 0.36,
        src: 'the floor, ringing',
      });
      yield 0.35;
      e.data.bare = true;
      let g = 0;
      while (G.dist(e.x, e.y, x, y - 6) > 16 && g < 7) {
        const d = (yield 0) || G.DT;
        g += d;
        const q = G.ang(e.x, e.y, x, y - 6);
        e.face = cos(q) > 0 ? 1 : -1;
        e.x += cos(q) * 52 * d;
        e.y += sin(q) * 52 * d;
        if (G.ai.dist(e) < 44 && !(e.data.sw > e.t)) {
          e.data.sw = e.t + 1.7;
          const c1 = G.ai.aim(e);
          SK(e, {
            shape: 'cone',
            ang: c1,
            arc: 1.5,
            len: 54,
            delay: 0.55,
            dmg: 1,
            style: 'slash',
            kb: 190,
            sfx: 'slash',
          });
          G.setAnim(e, 13);
          yield 0.75;
          G.setAnim(e, 5);
          g += 0.75;
        }
      }
      e.data.bare = false;
      G.delObj(o);
      G.setAnim(e, 1);
      G.castSfx('clink', x, y);
      yield 0.4;
      G.setAnim(e, 2);
      P(e, 'fan', { y: e.y + 8, k: 'forge_slag', n: 5, arc: 1.3, a: G.ai.aim(e), s: 104, sfx: 'stomp' });
      yield 0.4;
    }
    /** three swords that know your name. They turn badly. Walk them into the anvil: the third one breaks more than the anvil */
    HK.fly = {
      init(h) {
        h.a = h.a || 0;
        h.s = 40;
      },
      step(h, dt) {
        const p = G.player(h.tp);
        if (h.t < h.arm) {
          if (p) h.a = G.turn(h.a, G.ang(h.x, h.y, p.x, p.y), 5 * dt);
          return;
        }
        h.s = Math.min(h.v, h.s + 190 * dt);
        if (p && !p.downed && !p.dead) h.a = G.turn(h.a, G.ang(h.x, h.y, p.x, p.y - 3), h.turn * dt);
        h.x += cos(h.a) * h.s * dt;
        h.y += sin(h.a) * h.s * dt;
        if (h.t > h.arm + 0.5 && !G.shootable(G.tileAt(h.x, h.y))) {
          h.dead = 1;
          G.burst(h.x, h.y, 10, ['#fff', '#ffb52a'], 80, 0.4);
        }
      },
      hit(h, p) {
        return segD(p.x, p.y - 4, h.x - cos(h.a) * 8, h.y - sin(h.a) * 8, h.x + cos(h.a) * 11, h.y + sin(h.a) * 11) < 4;
      },
      on(h, p) {
        G.damagePlayer(p, G.dmgOf(h.dmg), h.src, h.a);
        h.dead = 1;
      },
      draw(h, c, L) {
        if (!L) {
          G.pen(c).ell(h.x, h.y + 8, 10, 3, 'rgba(0,0,0,.4)');
          return;
        }
        S(c, 'bk_forge_sword', h.t < h.arm ? 0 : 9, h.x, h.y - (h.t < h.arm ? 4 + sin(h.t * 9) * 2 : 0), {
          rot: h.a,
          sx: 1.2,
        });
        if (h.t > h.arm) {
          G.part({ x: h.x - cos(h.a) * 12, y: h.y - sin(h.a) * 12, life: 0.35, col: '#ff8a1e', size: 2 });
        }
      },
    };
    function* swords(e) {
      const ph = e.data.ph || 0;
      const o = bigAnvil(e);
      if (o) yield* walkTo(e, o.x + (e.x < o.x ? -40 : 40), o.y - 10, 120);
      G.setAnim(e, 3);
      const T1 = G.alive();
      const ids = [];
      for (let i = 0; i < 3 + (ph > 1) * 1 + Math.min(2, T1.length - 1); i++) {
        yield 0.3;
        G.castSfx('clink', e.x, e.y);
        const p = T1.length ? T1[i % T1.length] : null;
        ids.push(
          haz('fly', {
            x: e.x + (i - 1) * 26,
            y: e.y - 46,
            tp: p ? p.id : 0,
            arm: 1.1 - i * 0.12,
            v: 132 + ph * 8,
            turn: 1.75 + ph * 0.15,
            life: 6.4,
            src: 'a thrown sword',
          }),
        );
      }
      G.setAnim(e, 0);
      let hot = o && !o.s.up;
      yield* during(5.6, dt => {
        const t = near(e);
        const a = G.ang(e.x, e.y, t.x, t.y);
        const D = G.dist(e.x, e.y, t.x, t.y);
        const b = box(e);
        e.face = cos(a) > 0 ? 1 : -1;
        const q = D < 90 ? a + PI : a + 1.3;
        e.x = G.clamp(e.x + cos(q) * 46 * dt, b.x0 + 34, b.x1 - 34);
        e.y = G.clamp(e.y + sin(q) * 46 * dt, b.y0 + 36, b.y1 - 26);
        const A = bigAnvil(e);
        if (!A || A.s.up) return;
        for (const id of ids) {
          const h = hzGet(id);
          if (h && h.t > h.arm && Math.abs(h.x - A.x) < 24 && Math.abs(h.y - A.y) < 17) {
            hzDel(id);
            const n = (A.s.n || 0) + 1;
            G.setObj(A, { n });
            G.castSfx('clink', A.x, A.y);
            G.castFx('blast', A.x, A.y - 8, { r: 20, color: '#ffb52a' });
            if (n >= 3) {
              G.setObj(A, { n: 0 });
              G.castFx('f3_break', A.x, A.y, { c: ['#ffd84a', '#fff', '#716888'] });
              G.setBrain(e, staggered(e, 14, 3.2));
              return;
            }
          }
        }
      });
    }
    /** the anvil goes up. A shadow follows you about, and then it stops following you */
    HK.shadow = {
      step(h, dt) {
        const p = G.player(h.tp);
        if (h.t < h.T && p) {
          const a = G.ang(h.x, h.y, p.x, p.y);
          const d = Math.min(116 * dt, G.dist(h.x, h.y, p.x, p.y));
          h.x += cos(a) * d;
          h.y += sin(a) * d;
        }
      },
      draw(h, c, L) {
        const k = Math.min(1, h.t / (h.T + h.lk));
        if (!L) {
          G.pen(c).ell(h.x, h.y, 12 + k * 22, 6 + k * 11, 'rgba(0,0,0,.6)');
          return;
        }
        const lk = h.t - h.T;
        c.strokeStyle = lk > 0 ? '#ff5a3a' : '#ffb52a';
        c.globalAlpha = 0.8;
        c.beginPath();
        c.ellipse(h.x, h.y, 34 * (1.6 - 0.6 * k), 17 * (1.6 - 0.6 * k), 0, 0, TAU);
        c.stroke();
        c.globalAlpha = 1;
        const f = h.T + h.lk - h.t;
        if (f < 0.28) S(c, 'forge_anvil', 0, h.x, h.y - (f / 0.28) * 190, { sx: 1.75, sy: 1.75 });
      },
    };
    function* anviltoss(e) {
      const o = bigAnvil(e);
      if (!o || o.s.up) return;
      const ph = e.data.ph || 0;
      yield* walkTo(e, o.x + (e.x < o.x ? -20 : 20), o.y - 6, 130);
      G.setAnim(e, 4);
      yield 0.4;
      G.setObj(o, { up: 1 });
      G.setAnim(e, 10);
      G.castSfx('gear', e.x, e.y);
      yield 0.5;
      let sx = e.x;
      let sy = e.y;
      for (let j = 0; j < 1 + (ph > 1); j++) {
        G.setAnim(e, 2);
        G.castSfx('dash', e.x, e.y);
        const p = G.R.pick(G.alive()) || near(e);
        const T1 = 1.35;
        const lk = 0.62;
        const id = haz('shadow', { x: sx, y: sy, tp: p.id || 0, T: T1, lk, life: T1 + lk });
        yield* during(T1, dt => {
          const a = G.ai.aim(e);
          e.face = cos(a) > 0 ? 1 : -1;
          if (G.ai.dist(e) < 80) {
            const b = box(e);
            e.x = G.clamp(e.x - cos(a) * 40 * dt, b.x0 + 34, b.x1 - 34);
            e.y = G.clamp(e.y - sin(a) * 40 * dt, b.y0 + 36, b.y1 - 26);
          }
        });
        const h = hzGet(id);
        const b = box(e);
        sx = G.clamp(h ? h.x : p.x, b.x0 + 26, b.x1 - 26);
        sy = G.clamp(h ? h.y : p.y, b.y0 + 24, b.y1 - 20);
        hzSet(id, { x: Math.round(sx), y: Math.round(sy), T: 0, t: T1 });
        hzSet(id, { T: T1, tp: 0 });
        G.strike({
          team: 'e',
          shape: 'circle',
          x: sx,
          y: sy,
          r: 33,
          delay: lk,
          dmg: 2,
          kb: 180,
          style: 'blast',
          sfx: 'explode',
          src: 'an anvil',
        });
        yield lk;
        G.shake(9);
        haz('wave', {
          x: sx,
          y: sy,
          v: 130,
          max: 340,
          g: G.ang(sx, sy, near(e).x, near(e).y) + G.R.pick([-0.7, 0.7]),
          gw: 0.34,
          src: 'the floor, ringing',
        });
        crater(e, sx, sy);
        if (j < (ph > 1)) {
          G.setAnim(e, 0);
          yield 0.5;
          G.setAnim(e, 1);
          yield 0.3;
        }
      }
      const s = seat(box(e), sx, sy + 26, 13);
      G.setObj(o, { up: 0, x: s.x, y: s.y });
      G.castSfx('stomp', s.x, s.y);
      G.setAnim(e, 0);
      yield 0.4;
    }
    /** craters stay (three at a time) */
    const crater = (e, x, y) => {
      const X = Math.floor(x / 16);
      const Y = Math.floor(y / 16);
      const L = [
        [X, Y],
        [X + 1, Y],
        [X - 1, Y],
        [X, Y + 1],
        [X, Y - 1],
      ].filter(([a, b]) => G.tile(a, b) === T.FLOOR && !(e.data.mem && e.data.mem.has(a + ',' + b)));
      arena(e, T.HAZ, L);
      const C = (e.data.cr = e.data.cr || []);
      C.push(L);
      if (C.length > 3) {
        const old = C.shift();
        if (old.length) G.cast('f3_tiles', T.FLOOR, old.flat());
        for (const [a, b] of old) e.data.mem.delete(a + ',' + b);
      }
    };
    /** the commission nobody collected: he drags it through the floor, and the floor does not close up again for a while */
    HK.trench = {
      step(h) {
        h.pg = G.clamp((h.t - h.arm) / h.T, 0, 1);
      },
      hit(h, p) {
        return h.pg > 0 && segD(p.x, p.y, h.x0, h.y0, G.lerp(h.x0, h.x1, h.pg), G.lerp(h.y0, h.y1, h.pg)) < 7;
      },
      draw(h, c, L) {
        if (!h.pg) return;
        const X = G.lerp(h.x0, h.x1, h.pg);
        const Y = G.lerp(h.y0, h.y1, h.pg);
        const f = Math.min(1, h.life - h.t);
        c.beginPath();
        c.moveTo(h.x0, h.y0);
        c.lineTo(X, Y);
        c.lineCap = 'round';
        if (!L) {
          c.globalAlpha = f;
          for (const [w, col] of [
            [16, '#130e18'],
            [12, '#8a1810'],
            [9, '#ee5a14'],
            [5, '#ff9422'],
          ]) {
            c.strokeStyle = col;
            c.lineWidth = w;
            c.stroke();
          }
        } else {
          c.globalAlpha = f * 0.8;
          c.strokeStyle = '#ffe07a';
          c.lineWidth = 2;
          c.setLineDash([9, 5, 3, 6]);
          c.lineDashOffset = h.t * 14;
          c.stroke();
          const q = Math.random();
          if (G.frame % 2) {
            G.part({
              x: G.lerp(h.x0, X, q),
              y: G.lerp(h.y0, Y, q),
              vy: -34,
              vx: rnd(-8, 8),
              life: 0.6,
              col: '#ffb52a',
              size: 2,
            });
          }
        }
      },
    };

    function* greatsword(e) {
      const ph = e.data.ph || 0;
      G.setAnim(e, 6);
      G.castSfx('steam', e.x, e.y);
      G.castFx('f3_puff', e.x, e.y, { n: 40, c: ['#fff', '#cfe6f4'], s: 80, l: 1 });
      yield 0.6;
      for (let j = 0; j < 2 + (ph > 1); j++) {
        const a = G.ai.aim(e, 0.3);
        const R = ray(box(e), e.x, e.y, a, 34);
        const D = Math.max(60, R.d);
        e.face = cos(a) > 0 ? 1 : -1;
        G.setAnim(e, 11);
        e.aux = G.r2(a);
        tell(e, e.x, e.y + 14, a, D, 30, 0.85);
        yield 0.85;
        const T1 = D / 250;
        const x0 = e.x;
        const y0 = e.y;
        haz('trench', {
          x0,
          y0: y0 + 16,
          x1: x0 + cos(a) * D,
          y1: y0 + 16 + sin(a) * D,
          T: T1,
          life: 9,
          dmg: 1,
          src: 'an unfinished sword',
        });
        const bd = haz('body', { eid: e.id, r: 22, life: T1, dmg: 2, src: 'an unfinished sword' });
        G.castSfx('fireball', x0, y0);
        yield* during(T1, (d, t) => {
          const k = Math.min(1, t / T1);
          e.x = x0 + cos(a) * D * k;
          e.y = y0 + sin(a) * D * k;
        });
        hzDel(bd);
        G.shake(6);
        G.castSfx('stomp', e.x, e.y);
        P(e, 'fan', { k: 'forge_ember', n: 7, arc: 2, a: a + PI, s: 86 });
        yield 0.7;
      }
      G.setAnim(e, 8);
      yield 0.9;
      G.setAnim(e, 0);
    }
    /** breathes the whole room in, then returns it */
    function* bellows(e) {
      const b = box(e);
      yield* leap(e, b.cx, b.cy - 12);
      G.setAnim(e, 4);
      wind(1, e.x, e.y, 50, 0.5, 1.5);
      SK(e, { shape: 'circle', r: 50, delay: 2, dmg: 2, style: 'fire', kb: 120, sfx: 'fireball', ...SRC });
      for (let i = 0; i < 3; i++) {
        yield 0.6;
        const n = 9;
        const L = [];
        const a0 = G.R.range(0, 1);
        for (let q = 0; q < n; q++) {
          const a = a0 + (q / n) * TAU;
          const x = e.x + cos(a) * 150;
          const y = e.y + sin(a) * 110;
          if (inB(b, x, y, 6)) L.push(x, y, G.ang(x, y, e.x, e.y), 0.5);
        }
        hang(L, { k: 'forge_ember', s: 70, life: 1.9, ...SRC });
      }
      yield 0.2;
      G.setAnim(e, 8);
      wind(1, e.x, e.y, -46, 0, 1.6);
      const a = G.ai.aim(e);
      for (let i = 0; i < 4; i++) {
        const q = G.ai.aim(e);
        P(e, 'rand', {
          y: e.y - 14,
          k: i % 2 ? 'forge_slag' : 'forge_ember',
          n: 13,
          arc: 1.7,
          a: q,
          s: 60,
          s2: 130,
          sfx: 'fire',
        });
        yield* during(0.3, d => {
          e.x = G.clamp(e.x + cos(q) * 62 * d, b.x0 + 34, b.x1 - 34);
          e.y = G.clamp(e.y + sin(q) * 62 * d, b.y0 + 36, b.y1 - 26);
        });
      }
      G.setAnim(e, 4);
      yield 0.7;
    } // out of breath
    /** the tide: lava eats the corners (phase 2), then the four sides (phase 3) */
    function* smithPhase(e, ph) {
      G.clearBullets(e.x, e.y, 700);
      G.cast('f3_end');
      wipe('forge_stuck');
      e.data.bare = false;
      {
        const o = bigAnvil(e);
        if (o) G.setObj(o, { up: 0 });
      }
      e.flags |= 16;
      const b = box(e);
      yield* leap(e, b.cx, b.cy - 8);
      G.setAnim(e, 6);
      G.castSfx('bossRoar', e.x, e.y);
      G.castFx('f3_ring', e.x, e.y, { b: 180, c: '#ff8a1e', l: 0.8 });
      const r = e.room;
      const L = [];
      if (r.w) {
        for (let y = 0; y < r.h; y++) {
          for (let x = 0; x < r.w; x++) {
            const cx = Math.min(x, r.w - 1 - x);
            const cy = Math.min(y, r.h - 1 - y);
            const door = (r.doors || []).some(d => Math.abs(d.x - r.x - x) + Math.abs(d.y - r.y - y) < 5);
            if (ph === 1 ? cx + cy < 5 : !door && (cx + cy < 6 || cx < 1 || cy < 1)) {
              L.push([x + r.x, y + r.y]);
            }
          }
        }
        for (const [x, y] of L) {
          if (G.tile(x, y) === T.FLOOR && (x + y) % 2 === 0) {
            G.strike({
              team: 'e',
              shape: 'rect',
              x: x * 16 + 8,
              y: y * 16 + 8,
              len: 32,
              w: 16,
              ang: 0,
              delay: 1.5,
              active: 0.1,
              dmg: 0,
              style: 'fire',
              ...SRC,
            });
          }
        }
        yield 1.5;
        arena(e, T.HAZ, L);
        G.castSfx('fireball', e.x, e.y);
      }
      yield 0.4;
      e.flags &= ~16;
      e.data.busy = false;
      G.setAnim(e, 0);
    }
    G.f3.atk.smith = { rhythm, toss, swords, hammerfall, anviltoss, greatsword, bellows };
    // ---------- theme
    const ventT = (x, y) => (G.time + (hs(x >> 2, y >> 2) % 5) * 0.8) % 4; // 0–2.4 idle, 2.4–3.3 glow, 3.3–4 fire
    let erT = 5;
    G.themes.forge = {
      id: 'forge',
      name: 'Emberforge',
      subtitle: 'The fire has no keeper.',
      floor: 3,
      void: '#0a0609',
      edge: '#7a2a18',
      pitEdge: '#130e18',
      dark: 0.44,
      darkCol: '#0d0308',
      sight: 116,
      tiles: {
        floor: 'forge_floor',
        wallTop: 'forge_top',
        wallFace: 'forge_face',
        pit: 'forge_pit',
        haz: 'forge_lava',
        spec: 'forge_vent',
        low: 'forge_low',
        crack: 'forge_crack',
        door: 'forge_door',
      },
      specDir: false,
      decor: ['forge_dec'],
      decorDensity: 8,
      props: [
        { type: 'forge_crate', weight: 3 },
        { type: 'forge_keg', weight: 2 },
        { type: 'forge_brazier', weight: 3 },
      ],
      enemies: ['forge_cinder', 'forge_slinger', 'forge_bellows', 'forge_guard', 'forge_apprentice'],
      boss: 'forge_smith',
      miniboss: 'forge_wyrm',
      hazardStyle: { haz: 1, spec: 0.4, pit: 0.15, low: 0.5 },
      music: { root: 40, scale: 'phrygian', bpm: 132, mood: 'mech' },
      onTile(p, t, m) {
        if (t === T.HAZ) {
          G.damagePlayer(p, 1, 'lava');
        } else if (ventT((p.x / 16) | 0, (p.y / 16) | 0) > 3.3) G.damagePlayer(p, 1, 'a forge vent');
      },
      update(dt) {
        stepWind(dt);
        stepLooks();
        G.f3.stepTrails();
        if (G.frame % 7 === 0) {
          const V = viewTiles(T.HAZ);
          if (V.length) {
            const [x, y] = V[(Math.random() * V.length) | 0];
            G.part({
              x: x * 16 + rnd(2, 14),
              y: y * 16 + rnd(2, 14),
              vx: rnd(-8, 8),
              vy: rnd(-40, -16),
              life: rnd(0.5, 1.2),
              col: ['#ffd84a', '#ff8a1e', '#fff6c0'][(Math.random() * 3) | 0],
              size: Math.random() < 0.3 ? 2 : 1,
            });
          }
        }
        if (!G.isHost()) return;
        const F = fights();
        if (!F.length) return;
        erT -= dt;
        if (erT > 0) return;
        erT = G.R.range(4, 6.5);
        for (const r of F) {
          const p = G.R.pick(G.alive());
          const L = [];
          for (let y = r.y; y < r.y + r.h; y++) {
            for (let x = r.x; x < r.x + r.w; x++) {
              if (G.tile(x, y) === T.HAZ) {
                const d = G.dist(x * 16 + 8, y * 16 + 8, p.x, p.y);
                if (d < 190 && d > 30) L.push([x * 16 + 8, y * 16 + 8]);
              }
            }
          }
          if (!L.length) continue;
          const [x, y] = G.R.pick(L);
          G.strike({
            team: 'e',
            shape: 'circle',
            x,
            y,
            r: 16,
            delay: 1.1,
            dmg: 1,
            style: 'fire',
            look: 'erupt',
            src: 'an eruption',
          });
          G.start(
            (function* () {
              yield 1.1;
              const f = { x, y, type: 'forge_slinger' };
              for (let i = 0; i < 3; i++) {
                const a = G.ang(x, y, p.x, p.y) + G.R.range(-0.7, 0.7);
                const d = G.R.range(40, 110);
                const X = x + cos(a) * d;
                const Y = y + sin(a) * d;
                if (G.inRoom(r, X, Y)) G.f3.lob(f, X, Y, 0.9 + i * 0.15, { src: 'an eruption' });
              }
            })(),
          );
        }
      },
      drawTile(c, x, y, t) {
        if (t === T.HAZ) {
          patch(c, x, y, t, 'forge_lava', 'forge_lava_e', (((G.time * 4) | 0) % 8) * 16 + (x & 3) + (y & 3) * 4);
          return true;
        }
        if (t === T.SPEC) {
          const v = ventT(x, y);
          c.drawImage(
            G.sprites.forge_vent.frames[v > 3.3 ? 2 : v > 2.4 ? (G.frame % 10 < 5 ? 1 : 0) : 0],
            x * 16,
            y * 16,
          );
          return true;
        }
        return false;
      },
      lights() {
        const o = [];
        for (const [x, y] of viewTiles(T.HAZ)) {
          if ((x + y * 2) % 3 === 0) o.push({ x: x * 16 + 8, y: y * 16 + 8, r: 40 });
        }
        for (const [x, y] of viewTiles(T.SPEC)) {
          if (ventT(x, y) > 2.4) o.push({ x: x * 16 + 8, y: y * 16 + 8, r: 24 });
        }
        return o;
      },
      drawUnder(c) {
        drawHaz(c, 0);
      },
      drawOver(c, ox, oy) {
        for (const [x, y] of viewTiles(T.HAZ)) {
          const h = hs(x, y);
          if (h % 4 === 0) {
            G.glow(c, x * 16 + 8, y * 16 + 8, 34, '#ff5a1a', 0.16 + 0.05 * sin(G.time * 2 + (h % 7)));
          }
          if (h % 3 === 0) {
            c.fillStyle = '#ffc890';
            for (let i = 0; i < 3; i++) {
              const q = (G.time * 16 + i * 11 + (h % 30)) % 32;
              c.globalAlpha = 0.2 * (1 - q / 32);
              c.fillRect((x * 16 + 8 + sin(q * 0.5 + (h % 9)) * 3) | 0, (y * 16 + 4 - q) | 0, 5, 1);
            }
            c.globalAlpha = 1;
          }
        } // shimmer
        for (const [x, y] of viewTiles(T.SPEC)) {
          if (ventT(x, y) > 3.3) {
            G.draw(c, 'forge_flame', G.time * 14 + x, x * 16 + 8, y * 16 + 12);
          }
        }
        drawLooks(c);
        field(c, ox, oy, 44, 9, -30, 1.1, (x, y, i, u) => {
          c.globalAlpha = 0.25 + 0.55 * Math.abs(sin(G.time * 2 + i));
          c.fillStyle = u > 0.6 ? '#ffb52a' : u > 0.3 ? '#ff6a1a' : '#6e5a66';
          c.fillRect((x + sin(G.time * 1.7 + i) * 6) | 0, y, u > 0.85 ? 2 : 1, u > 0.85 ? 2 : 1);
        });
        c.globalAlpha = 1;
        drawWind(c, ox, oy, '#ffb52a');
      },
    };
    art(
      'forge_flame',
      16,
      24,
      3,
      (px, f, x) => {
        const h = [20, 23, 18][f];
        const w = [0, 2, -2][f];
        pg(
          x,
          [
            [1, 24],
            [3, 24 - h * 0.6],
            [6, 24 - h * 0.4],
            [8 + w, 24 - h],
            [11, 24 - h * 0.5],
            [13, 24 - h * 0.7],
            [15, 24],
          ],
          ['#d83a10', '#ff8a1e', '#ffb52a'],
        );
        pg(
          x,
          [
            [4, 24],
            [8 - w * 0.5, 24 - h * 0.6],
            [12, 24],
          ],
          '#fff6c0',
        );
      },
      { oy: 22, rim: false, outline: '#5e1612' },
    );
  }
  // ############ FORGE, second boss: The Hound ############
  {
    const S = G.draw;
    const IR = ['#241f2e', '#453d55', '#716888', '#aca4bc', '#ebe7f2'];

    // the collar, and two links of a chain

    art(
      'forge_trough',
      54,
      28,
      2,
      (px, f, x) => {
        px(0, 5, 54, 21, '#4a2822');
        px(0, 5, 54, 3, '#8a5a3a');
        px(0, 23, 54, 3, '#2c1618');
        px(3, 8, 48, 14, '#0f2a40');
        if (!f) {
          px(3, 9, 48, 13, '#2a6a8a');
          px(3, 9, 48, 2, '#17405c');
          for (const [a, b, w] of [
            [7, 13, 9],
            [22, 16, 12],
            [38, 12, 8],
            [12, 19, 7],
            [35, 19, 11],
          ]) {
            px(a, b, w, 1, '#8fdcf0');
          }
        } else {
          px(8, 19, 12, 2, '#2a6a8a');
          px(30, 20, 9, 1, '#2a6a8a');
        }
        for (const X of [9, 42]) {
          px(X, 4, 4, 23, IR[2]);
          px(X, 4, 1, 23, IR[3]);
        }
      },
      { ox: 28, oy: 16 },
    );
    const H = 'forge_hound';
    const Q = { src: 'The Hound' };
    const ham = () => G.objs.find(o => o.type === 'forge_fetch');
    G.objTypes.forge_trough = {
      r: 22,
      flat: true,
      draw(c, o) {
        S(c, 'forge_trough', o.s.dry ? 1 : 0, o.dx, o.dy);
        if (!o.s.dry && G.frame % 16 === 0) {
          G.part({ x: o.dx + rnd(-20, 20), y: o.dy - 4, vy: -12, life: 0.9, col: '#8fdcf0', size: 1 });
        }
      },
      update(o, dt) {
        if (o.s.dry) {
          o.dt = (o.dt || 0) + dt;
          if (o.dt > 14) {
            o.dt = 0;
            G.setObj(o, { dry: 0 });
            G.castSfx('splash', o.x, o.y);
          }
        }
      },
    };
    G.objTypes.forge_fetch = {
      r: 9,
      light(o) {
        return o.s.cd ? 20 : 48;
      },
      label(o, p) {
        return o.s.fl || o.s.dog || o.s.cd
          ? false
          : o.s.by
            ? o.s.by === p.id
              ? 'Throw'
              : false
            : 'Pick up the hammer';
      },
      use(o, p) {
        if (o.s.fl || o.s.dog || o.s.cd) return;
        if (!o.s.by) {
          G.setObj(o, { by: p.id });
          G.castSfx('clink', o.x, o.y);
          return;
        }
        if (o.s.by !== p.id) return;
        let tx = p.x;
        let ty = p.y;
        for (let d = 6; d <= 176; d += 6) {
          const x = p.x + cos(p.aim) * d;
          const y = p.y + sin(p.aim) * d;
          if (!G.shootable(G.tileAt(x, y)) || (o.room && !G.inRoom(o.room, x, y, 10))) break;
          tx = x;
          ty = y;
        }
        o.from = p.id;
        G.setObj(o, { by: 0, fl: 1, sx: Math.round(p.x), sy: Math.round(p.y), tx: Math.round(tx), ty: Math.round(ty) });
        G.castSfx('heavySlash', p.x, p.y);
      },
      onState(o, q) {
        if (q.fl) o.ft = 0;
      },
      tick(o, dt) {
        if (o.s.by) {
          const p = G.player(o.s.by);
          if (p) {
            o.x = o.dx = p.x;
            o.y = o.dy = p.y;
          }
        } else if (o.s.dog) {
          const e = bossOf(H);
          if (e) {
            o.x = o.dx = e.x + e.face * 38;
            o.y = o.dy = e.y;
          }
        } else if (o.s.fl) {
          o.ft = Math.min(0.6, (o.ft || 0) + dt);
          const k = o.ft / 0.6;
          o.x = o.dx = G.lerp(o.s.sx, o.s.tx, k);
          o.y = o.dy = G.lerp(o.s.sy, o.s.ty, k);
        }
      },
      update(o, dt) {
        if (o.s.by) {
          const p = G.player(o.s.by);
          if (!p || p.downed || p.dead) G.setObj(o, { by: 0, x: o.x, y: o.y });
        }
        if (o.s.fl && o.ft >= 0.6) {
          G.setObj(o, { fl: 0, x: o.s.tx, y: o.s.ty });
          G.castSfx('clink', o.x, o.y);
          G.castFx('dust', o.x, o.y);
          const e = bossOf(H);
          if (e) e.data.want = o.from || 1;
        }
        if (o.s.cd) {
          o.c = (o.c || 0) + dt;
          if (o.c > 7) {
            o.c = 0;
            G.setObj(o, { cd: 0 });
            G.castSfx('chime', o.x, o.y);
            G.castFx('f3_ring', o.x, o.y, { b: 26, c: '#ffd84a' });
          }
        }
      },
      draw(c, o) {
        if (o.s.dog) return;
        const k = o.s.fl ? o.ft / 0.6 : 0;
        const h = o.s.by ? 26 + sin(G.time * 5) : o.s.fl ? sin(k * PI) * 34 + 10 * (1 - k) : 0;
        const hot = !o.s.cd;
        if (h) G.pen(c).ell(o.dx, o.dy + 2, 8, 3, 'rgba(0,0,0,.35)');
        if (hot) G.glow(c, o.dx, o.dy - h, 26, '#ff8a1e', 0.3 + 0.1 * sin(G.time * 5));
        S(c, 'forge_dham', hot ? 1 : 0, o.dx, o.dy - h, { rot: o.s.fl ? k * 13 : o.s.by ? -0.3 : 0.2 });
        if (hot && !o.s.by && !o.s.fl && G.time % 1.6 < 0.8) {
          c.fillStyle = '#fff6c0';
          G.dot(c, (o.dx - 1) | 0, (o.dy - 18 - ((G.time * 6) % 3)) | 0, 3);
        }
      },
    };
    /** draws the whole dog around 0,0 facing right */
    function dog(c, A, t, T0, F) {
      const run = A === 1 || A === 11 || A === 17;
      const g = T0 * 15;
      let y = 0;
      let rot = 0;
      let hx = 25;
      let hy = -16;
      let hr = 0;
      let hf = 0;
      let tail = sin(T0 * 3) * 0.15 + 0.2;
      let L = [0, 0, 0, 0];
      let bx = 1;
      let by = 1;
      let drop = 0;
      if (run) {
        L = [sin(g) * 0.95, sin(g + 0.7) * 0.95, sin(g + PI) * 0.95, sin(g + PI + 0.7) * 0.95];
        y = -Math.abs(sin(g)) * 6;
        rot = sin(g + 0.6) * 0.09;
        bx = 1 + sin(g) * 0.06;
        tail = 0.5 + sin(g) * 0.2;
        hf = A === 1 ? 0 : 3;
        if (A !== 1) tail = sin(T0 * 26) * 0.6;
      } else if (A === 16) {
        const q = T0 * 9;
        L = [sin(q) * 0.5, sin(q + PI) * 0.5, sin(q + PI) * 0.5, sin(q) * 0.5];
        y = -Math.abs(sin(q)) * 2;
        hf = 3;
        tail = 0.3 + sin(T0 * 9) * 0.3;
        hr = sin(q) * 0.05;
      } else if (A === 15) {
        rot = -0.42;
        y = 6;
        hx = 20;
        hy = -21;
        hr = 0.3 + sin(t * 9) * 0.3;
        hf = 4;
        tail = -0.6;
        L = [-0.9, -0.75, 0.42, 0.5];
      } else if (A === 2) {
        rot = 0.13;
        y = 5;
        hy = -9;
        hr = 0.12;
        tail = 0.7 + sin(T0 * 14) * 0.15;
        L = [0.5, 0.4, -0.5, -0.6];
      } else if (A === 3) {
        L = [-1.1, -1, 1.1, 1.2];
        rot = -0.14;
        tail = 0.6;
        bx = 1.08;
      } else if (A === 4) {
        const k = Math.max(0, 1 - (t % 0.62) / 0.16);
        hf = t % 0.62 < 0.26 ? 1 : 0;
        hr = -0.3 - k * 0.25;
        hx = 25 + k * 5;
        y = -k * 3;
        tail = 0.5;
      } else if (A === 5) {
        const w = sin(t * 44);
        rot = w * 0.1;
        bx = 1 + w * 0.05;
        hr = -w * 0.5;
        hf = 4;
        tail = w * 0.9;
      } else if (A === 6) {
        L = [0.2, -0.2, sin(t * 26) * 0.9 - 0.4, sin(t * 26 + PI) * 0.9 - 0.4];
        rot = 0.22;
        hy = -5;
        hx = 27;
        hr = 0.5;
        tail = sin(t * 20) * 0.4 + 0.5;
      } else if (A === 7) {
        rot = -0.42;
        y = 4;
        hx = 21;
        hy = -23;
        hr = -0.95 + sin(t * 3) * 0.06;
        hf = 1;
        tail = -0.5;
        L = [-0.9, -0.75, 0.42, 0.5];
      } else if (A === 8) {
        rot = -0.42;
        y = 6;
        hx = 20;
        hy = -21;
        hr = 0.55 + sin(t * 2) * 0.05;
        hf = 2;
        tail = -0.6;
        L = [-0.9, -0.75, 0.42, 0.5];
      } else if (A === 9 || A === 14) {
        drop = 1;
        hx = 30;
        hy = 2;
        hr = 0.12;
        hf = A === 9 && t > 1.2 ? 2 : 4;
        tail = -0.35;
        by = 1 + sin(T0 * 1.6) * 0.025;
      } else if (A === 10) {
        hf = 3;
        hr = -0.12;
        tail = sin(T0 * 26) * 0.8;
        y = -Math.abs(sin(T0 * 13)) * 2;
      } else if (A === 12) {
        rot = -0.12;
        L = [-0.9, -0.8, -0.8, -0.7];
        y = 3;
        hf = 0;
        tail = 0.8;
      } else if (A === 13) {
        hr = -0.3;
        hy = -21;
        hf = 3;
        tail = sin(T0 * 30) * 0.5;
      } else {
        hf = T0 % 1.2 < 0.6 ? 3 : 0;
        hr = sin(T0 * 5) * 0.03;
        by = 1 + sin(T0 * 5) * 0.02;
      }
      c.save();
      c.translate(0, y + (drop ? 15 : 7));
      const leg = (i, X, Y) =>
        S(c, 'forge_dleg', 0, X, Y - (drop ? 2 : 7), { ...F, rot: drop ? (X > 0 ? -1.45 : 1.3) : L[i] });
      c.rotate(rot);
      S(c, 'forge_dtail', T0 * 8, -28, -10, { ...F, rot: tail });
      leg(0, -18, 2);
      leg(2, 21, 2);
      S(c, 'forge_dbody', T0 * 7, 0, -9, { ...F, sx: bx, sy: by });
      leg(1, -24, 4);
      leg(3, 14, 4);
      c.rotate(-rot);
      S(c, 'forge_dcoll', 0, hx - 4, hy + 5, { ...F, rot: 0.15 });
      S(c, 'forge_dhead', hf, hx, hy, { ...F, rot: hr });
      if (A === 17) S(c, 'forge_keg', (G.frame >> 3) & 1, hx + 30, hy + 8, { rot: 0.2 });
      if (A === 11 || (A === 10 && T0 >= 0 && ham() && ham().s.dog)) {
        S(c, 'forge_dham', 1, hx + 22, hy + 7, { rot: hr - 0.1 });
      }
      c.restore();
    }
    G.objTypes.forge_houndrest = {
      r: 1,
      light(o) {
        return Math.max(0, 70 - o.t * 7);
      },
      draw(c, o) {
        c.save();
        c.translate(o.dx, o.dy);
        G.pen(c).ell(0, 10, 34, 8, 'rgba(0,0,0,.35)');
        c.scale(o.s.f || 1, 1);
        S(c, 'forge_dham', 0, 54, 25, { rot: 0.06 });
        dog(c, 14, o.t, o.t < 9 ? o.t : 9, {});
        c.restore();
        if (o.t < 9 && G.frame % 7 === 0) {
          G.part({ x: o.dx + rnd(-26, 26), y: o.dy - 8, vy: -20, life: 1.2, col: '#ffb52a' });
        }
      },
    };
    G.enemies[H] = {
      name: 'The Hound',
      title: 'The Furnace’s Teeth',
      floor: 3,
      boss: true,
      hp: 980,
      speed: 110,
      r: 18,
      color: '#f0902e',
      heavy: true,
      anchored: true,
      fly: true,
      drawHidden: true,
      sh: 14,
      light: 90,
      immune: ['burn'],
      onHurt: boostHurt,
      init(e) {
        e.anim = 9;
        e.flags |= 16;
      },
      think(e) {
        if (e.data.want && e.data.go && !e.data.busy && e.anim !== 3 && e.anim !== 18) {
          const w = e.data.want;
          e.data.want = 0;
          e.data.busy = true;
          G.clearBullets(e.x, e.y, 90);
          G.setBrain(e, fetch(e, w));
          return;
        }
        phase(e, [0.67, 0.34], kindle);
      },
      draw(c, e, o) {
        const A = e.anim;
        if (A === 18) {
          G.pen(c).ell(e.x, e.y + 8, 24 + sin(e.t * 20) * 2, 9, '#3a2d40');
          G.pen(c).ell(e.x - 3, e.y + 5, 17, 6, '#5b485e');
          S(c, 'forge_dtail', e.t * 14, e.x - 6, e.y + 2, { rot: 1.1 + sin(e.t * 22) * 0.35 });
          if (G.frame % 2) {
            G.part({
              x: e.x + rnd(-20, 20),
              y: e.y + 6,
              vy: rnd(-60, -20),
              vx: rnd(-20, 20),
              grav: 160,
              life: 0.5,
              col: ['#5b485e', '#3a2d40', '#ff8a1e'][(Math.random() * 3) | 0],
              size: 2,
            });
          }
          return;
        }
        const h = A === 3 ? sin(Math.min(1, e.at / 0.8) * PI) * 50 : 0;
        c.save();
        c.translate(Math.round(e.x) + (A === 5 ? (G.frame % 4 < 2 ? 1 : -1) : 0), Math.round(e.y - h));
        c.scale(e.face, 1);
        dog(c, A, e.at, e.t, { flash: o.flash });
        c.restore();
        if (G.frame % 3 === 0) {
          G.part({
            x: e.x + rnd(-28, 28),
            y: e.y - 14 - h + rnd(-8, 4),
            vx: A === 1 ? -e.face * 30 : rnd(-6, 6),
            vy: rnd(-36, -14),
            life: 0.7,
            col: ['#ffd070', '#f0902e', '#c4521e'][(Math.random() * 3) | 0],
            size: Math.random() < 0.3 ? 2 : 1,
          });
        }
        if (A === 12 && G.frame % 2) {
          G.part({
            x: e.x + e.face * 20,
            y: e.y + 14,
            vx: e.face * 40 + rnd(-20, 20),
            vy: rnd(-40, -8),
            life: 0.4,
            col: '#8b7290',
            size: 2,
            grav: 80,
          });
        }
        if (A === 15) dazed(c, e, e.y - 52);
        if (A === 8) {
          dazed(c, e, e.y - 52);
          if (G.frame % 2) {
            G.part({
              x: e.x + rnd(-24, 24),
              y: e.y,
              vy: rnd(-50, -20),
              life: 0.9,
              col: Math.random() < 0.5 ? '#fff' : '#cfe6f4',
              size: 3,
            });
          }
        }
        if (A === 13) G.text(c, '!', e.x + e.face * 26, e.y - 62, '#ffd84a', 'c', 2);
        if (A === 9 && e.at < 1.2 && G.frame % 40 === 0) {
          G.float(e.x + 30 * e.face, e.y - 18, 'z', '#ffd070');
        }
      },
      *brain(e) {
        if (!e.data.go) {
          const b = box(e);
          const R = e.room && e.room.w ? e.room : null;
          for (const [u, v] of [
            [-0.32, 0.02],
            [0.32, 0.02],
            [0, 0.33],
          ]) {
            const p = seat(b, b.cx + u * b.w, b.cy + v * b.h, 12);
            G.addObj('forge_trough', p.x, p.y, {}, R);
          }
          const p = seat(b, b.cx + 46, b.cy + 34, 8);
          G.addObj('forge_fetch', p.x, p.y, {}, R);
          yield 1.3;
          G.castSfx('whisper', e.x, e.y);
          yield 0.5;
          G.setAnim(e, 13);
          yield 0.6;
          G.setAnim(e, 4);
          G.castSfx('bossRoar', e.x, e.y);
          G.castFx('f3_ring', e.x, e.y - 10, { b: 140, c: '#ffd070', l: 0.6 });
          yield 0.6;
          e.flags &= ~16;
          G.setAnim(e, 0);
          e.data.go = true;
        }
        while (true) {
          const ph = e.data.ph || 0;
          const L =
            ph === 0
              ? [pounce, drift, gift, bark, laps]
              : ph === 1
                ? [pounce, drift, gift, burrow, shake, laps]
                : [pounce, drift, gift, burrow, howl, laps, bark];
          yield* pickAtk(e, L)(e);
          yield* prowl(e, ph ? 0.9 : 1.4);
        }
      },
      onDeath(e) {
        wipe('forge_fetch');
        bossEnd(e);
        G.addObj('forge_houndrest', e.x, e.y, { f: e.face }, e.room && e.room.w ? e.room : null);
      },
    };
    function* skid(e, a, v, f = 2.6, fn) {
      G.setAnim(e, 12);
      const b = box(e);
      while (v > 24) {
        const d = (yield 0) || G.DT;
        v *= Math.exp(-f * d);
        e.x = G.clamp(e.x + cos(a) * v * d, b.x0 + 26, b.x1 - 26);
        e.y = G.clamp(e.y + sin(a) * v * d, b.y0 + 24, b.y1 - 18);
        if (fn && fn()) return true;
      }
      return false;
    }
    function* runTo(e, x, y, v, an = 1, fn) {
      const b = box(e);
      x = G.clamp(x, b.x0 + 26, b.x1 - 26);
      y = G.clamp(y, b.y0 + 24, b.y1 - 18);
      G.setAnim(e, an);
      let g = 0;
      while (G.dist(e.x, e.y, x, y) > 7 && g < 4) {
        const d = (yield 0) || G.DT;
        g += d;
        const a = G.ang(e.x, e.y, x, y);
        const s = Math.min(v * d, G.dist(e.x, e.y, x, y));
        if (Math.abs(cos(a)) > 0.15) e.face = cos(a) > 0 ? 1 : -1;
        e.x += cos(a) * s;
        e.y += sin(a) * s;
        if (fn && fn()) return true;
      }
      return false;
    }
    /** he cannot help it */
    function* fetch(e, pid) {
      const o = ham();
      if (!o) {
        e.data.busy = false;
        return;
      }
      e.face = o.x > e.x ? 1 : -1;
      G.setAnim(e, 13);
      G.castSfx('chime', e.x, e.y);
      yield 0.4;
      const wet = () =>
        G.objs.find(q => q.type === 'forge_trough' && !q.s.dry && Math.abs(q.x - e.x) < 34 && Math.abs(q.y - e.y) < 24);
      let a = G.ang(e.x, e.y, o.x, o.y);
      let hit = yield* runTo(e, o.x, o.y, 265, 1, () => {
        a = G.dist(e.x, e.y, o.x, o.y) > 16 ? G.ang(e.x, e.y, o.x, o.y) : a;
        return false;
      });
      G.setObj(o, { dog: 1 });
      G.castSfx('clink', e.x, e.y);
      hit = !!wet() || (yield* skid(e, a, 250, 2.7, () => !!wet()));
      if (hit) {
        const w = wet();
        if (w) {
          G.setObj(w, { dry: 1 });
          e.x = w.x;
          e.y = w.y - 6;
        }
        G.castSfx('splash', e.x, e.y);
        G.castSfx('steam', e.x, e.y);
        G.castFx('f3_puff', e.x, e.y - 8, { n: 60, c: ['#fff', '#cfe6f4', '#8fdcf0'], s: 90, l: 1.2 });
        yield* staggered(e, 8, 3.1);
        e.data.busy = true;
      }
      const p = G.player(pid);
      const b = box(e);
      const t = p && !p.downed && !p.dead ? p : near(e);
      const q = G.ang(t.x, t.y, e.x, e.y);
      yield* runTo(e, t.x + cos(q) * 54, t.y + sin(q) * 40, 150, 11);
      e.face = t.x > e.x ? 1 : -1;
      G.setAnim(e, 10);
      yield 1;
      const h = ham();
      if (h) {
        const s = seat(b, e.x + e.face * 40, e.y + 8, 5);
        G.setObj(h, { dog: 0, cd: 1, x: s.x, y: s.y });
        G.castSfx('clink', s.x, s.y);
      }
      G.setAnim(e, 0);
      yield 0.5;
      e.data.busy = false;
    }
    /** between things he trots round you, wide, tongue out */
    function* prowl(e, D) {
      const w = G.R.pick([-1, 1]);
      G.setAnim(e, 16);
      yield* during(D, dt => {
        const p = near(e);
        const b = box(e);
        const a = G.ang(p.x, p.y, e.x, e.y) + w * 0.9;
        steer(
          e,
          dt,
          G.clamp(p.x + cos(a) * 105, b.x0 + 40, b.x1 - 40),
          G.clamp(p.y + sin(a) * 84, b.y0 + 36, b.y1 - 30),
          112,
          420,
          28,
        );
      });
      e.vx = e.vy = 0;
      G.setAnim(e, 0);
    }
    /** play-bow, bound, land, slide */
    function* pounce(e) {
      const ph = e.data.ph || 0;
      for (let i = 0; i < 3 + (ph > 1); i++) {
        const t = near(e);
        const b = box(e);
        e.face = t.x > e.x ? 1 : -1;
        G.setAnim(e, 2);
        yield i ? 0.3 : 0.55;
        const x = G.clamp(t.x + (t.vx || 0) * 0.35, b.x0 + 28, b.x1 - 28);
        const y = G.clamp(t.y + (t.vy || 0) * 0.35, b.y0 + 26, b.y1 - 20);
        const a = G.ang(e.x, e.y, x, y);
        G.strike({
          team: 'e',
          shape: 'circle',
          x,
          y,
          r: 34,
          delay: 0.84,
          dmg: 2,
          kb: 160,
          style: 'blast',
          sfx: 'stomp',
          ...Q,
        });
        G.setAnim(e, 3);
        G.castSfx('dash', e.x, e.y);
        yield* glide(e, x, y, 0.8, 24);
        const g = G.ai.aim(e) + G.R.range(-0.6, 0.6);
        P(e, 'ring', { k: 'forge_wave', n: 26, a: g, gap: [g, 0.4], s: 92 });
        if (ph) P(e, 'ring', { k: 'forge_ember', n: 13, a: g, s: 58 });
        let k = 0;
        yield* skid(e, a, 170, 3.4, () => {
          if (++k % 7 === 0) {
            for (const s of [-1, 1]) {
              G.shoot({ k: 'forge_ember', x: e.x, y: e.y + 8, a: a + s * 1.4, s: 48, life: 3, ...Q });
            }
          }
          return false;
        });
      }
      G.setAnim(e, 0);
      yield 0.4;
    }
    /** three arcs per bark, three doors, turning with every bark */
    function* bark(e) {
      const ph = e.data.ph || 0;
      const b = box(e);
      yield* runTo(e, G.lerp(e.x, b.cx, 0.6), G.lerp(e.y, b.cy, 0.6), 170);
      G.setAnim(e, 2);
      yield 0.4;
      G.setAnim(e, 4);
      let a = G.ai.aim(e) + PI / 3;
      const d = G.R.pick([-1, 1]) * 0.34;
      const N = 5 + ph;
      for (let i = 0; i < N; i++) {
        const t = near(e);
        e.face = t.x > e.x ? 1 : -1;
        for (let q = 0; q < 3; q++) {
          P(e, 'fan', {
            x: e.x + e.face * 14,
            y: e.y - 8,
            k: 'forge_wave',
            n: 11,
            arc: 1.42,
            a: a + (q * TAU) / 3,
            s: 96,
            sfx: q ? undefined : 'eshootBig',
          });
        }
        G.castFx('f3_ring', e.x + e.face * 26, e.y - 16, { b: 34, c: '#ffd070' });
        if (ph && i % 2) P(e, 'fan', { k: 'forge_slag', n: 3, arc: 0.6, a: G.ai.aim(e), s: 70 });
        a += d;
        {
          const g = G.ai.aim(e) + (i % 2 ? 0.9 : -0.9);
          const n = G.ai.dist(e) > 70 ? 1 : -0.7;
          yield 0.2;
          yield* glide(e, e.x + cos(g) * 46 * n, e.y + sin(g) * 38 * n, 0.42, 30);
        }
      }
      yield 0.4;
    }
    /** a good shake: embers fly, slow, and settle in the air before they go out */
    function* shake(e) {
      const ph = e.data.ph || 0;
      const t = near(e);
      const q = G.ang(t.x, t.y, e.x, e.y);
      yield* runTo(e, t.x + cos(q) * 90, t.y + sin(q) * 70, 190);
      G.setAnim(e, 2);
      yield 0.45;
      G.setAnim(e, 5);
      G.castSfx('fire', e.x, e.y);
      for (let i = 0; i < 7 + ph * 2; i++) {
        P(e, 'rand', {
          y: e.y - 8,
          k: 'forge_ember',
          n: 9,
          arc: TAU,
          a: 0,
          s: 90,
          s2: 190,
          acc: -88,
          min: 14,
          life: 3.6,
        });
        if (i % 3 === 2) {
          P(e, 'ring', { y: e.y - 8, k: 'forge_slag', n: 9, a: i * 0.3, s: 84, sfx: 'eshoot' });
        }
        yield 0.22;
      }
      G.setAnim(e, 0);
      yield 1;
    }
    /** a run-up with a turning circle: he drifts, and the floor burns where his feet went sideways. Walls are a surprise to him every time */
    function* drift(e) {
      const ph = e.data.ph || 0;
      G.setAnim(e, 2);
      {
        const a = G.ai.aim(e);
        e.face = cos(a) > 0 ? 1 : -1;
      }
      G.castSfx('dash', e.x, e.y);
      yield 0.55;
      G.setAnim(e, 1);
      const D = 4.6 + ph * 0.5;
      haz('trail', {
        eid: e.id,
        dur: D,
        life: D + 3,
        keep: 1.9 + ph * 0.3,
        oy: 14,
        w: 4,
        c: '#ff8a1e',
        c2: '#c4521e',
        src: 'a skid mark, still hot',
      });
      const g = G.ai.aim(e);
      e.vx = cos(g) * 160;
      e.vy = sin(g) * 160;
      let bonk = 0;
      yield* during(D, dt => {
        if (bonk) return;
        const p = near(e);
        const v = steer(e, dt, p.x + (p.vx || 0) * 0.3, p.y + (p.vy || 0) * 0.3, 215 + ph * 14, 330 + ph * 30, 30);
        const q = Math.abs(G.angDiff(Math.atan2(e.vy, e.vx), G.ang(e.x, e.y, p.x, p.y)));
        if (e.anim !== 3) G.setAnim(e, q > 1 && v > 90 ? 12 : 1);
        if (e.hitWall && v > 120) {
          bonk = 1;
          return 'stop';
        }
      });
      if (bonk) {
        G.castSfx('stomp', e.x, e.y);
        G.shake(5);
        G.castFx('f3_puff', e.x, e.y, { n: 24, c: ['#8b7290', '#ffb52a'], s: 80 });
        for (const z of HZ) {
          if (z.k === 'trail' && z.eid === e.id) hzSet(z.id, { stop: 1 });
        }
        G.setAnim(e, 15);
        yield 1.5;
      } else {
        yield* skid(e, Math.atan2(e.vy, e.vx), 200);
      }
      e.vx = e.vy = 0;
      G.setAnim(e, 0);
    }
    /** he has brought you something! It is a powder keg. He is terribly pleased with it. (He can be caught by it too, and is only startled) */
    function* gift(e) {
      const b = box(e);
      const ph = e.data.ph || 0;
      for (let j = 0; j < 1 + (ph > 0); j++) {
        const p0 = near(e);
        const X = p0.x < b.cx ? b.x1 - 44 : b.x0 + 44;
        const Y = b.cy + G.R.range(-60, 60);
        yield* runTo(e, X, Y, 235);
        G.setAnim(e, 6);
        for (let i = 0; i < 3; i++) {
          G.castSfx('crumble', e.x, e.y);
          P(e, 'fan', { x: e.x - e.face * 20, k: 'forge_ember', n: 3, arc: 0.9, a: e.face > 0 ? PI : 0, s: 90 });
          yield 0.22;
        }
        let t = near(e);
        const a0 = G.ang(t.x, t.y, e.x, e.y);
        yield* runTo(e, t.x + cos(a0) * 40, t.y + sin(a0) * 30, 215, 17);
        t = near(e);
        e.face = t.x > e.x ? 1 : -1;
        const s = seat(b, e.x + e.face * 34, e.y + 8, 6);
        const o = G.addObj('forge_keg', s.x, s.y, { lit: 1 }, e.room && e.room.w ? e.room : null);
        o.lit = 1;
        G.castSfx('fire', s.x, s.y);
        const R = 52 + ph * 4;
        G.strike({
          team: 'e',
          shape: 'circle',
          x: s.x,
          y: s.y,
          r: R,
          delay: 1.25,
          dmg: 2,
          kb: 170,
          style: 'blast',
          sfx: 'explode',
          src: 'a buried charge',
        });
        G.setAnim(e, 10);
        yield 0.55;
        const a = G.ang(s.x, s.y, e.x, e.y);
        G.start(
          (function* () {
            yield 0.7;
            G.delObj(o);
            G.shake(7);
            P({ x: s.x, y: s.y, type: H }, 'ring', { k: 'forge_slag', n: 12, a: 0, s: 86 });
          })(),
        );
        yield* runTo(e, e.x + cos(a) * 90, e.y + sin(a) * 60, 210);
        G.setAnim(e, 13);
        yield 0.35;
      }
    }
    /** goes under, and comes up where you were going to be */
    function* burrow(e) {
      const ph = e.data.ph || 0;
      for (let j = 0; j < 2 + (ph > 1); j++) {
        G.setAnim(e, 6);
        G.castSfx('crumble', e.x, e.y);
        yield j ? 0.3 : 0.55;
        G.castFx('f3_puff', e.x, e.y + 8, { n: 24, c: ['#5b485e', '#3a2d40', '#ff8a1e'], s: 70 });
        G.setAnim(e, 18);
        e.flags |= 32;
        const b = box(e);
        let a = G.ai.aim(e);
        yield* during(1.5, dt => {
          const p = near(e);
          const q = G.ang(e.x, e.y, p.x + (p.vx || 0) * 0.4, p.y + (p.vy || 0) * 0.4);
          a = G.turn(a, q, 4 * dt);
          if (G.dist(e.x, e.y, p.x, p.y) > 8) {
            e.x = G.clamp(e.x + cos(a) * 138 * dt, b.x0 + 30, b.x1 - 30);
            e.y = G.clamp(e.y + sin(a) * 138 * dt, b.y0 + 28, b.y1 - 22);
          }
        });
        SK(e, { y: e.y + 6, shape: 'circle', r: 34, delay: 0.62, dmg: 2, kb: 170, style: 'blast', sfx: 'explode' });
        yield 0.62;
        e.flags &= ~32;
        e.face = near(e).x > e.x ? 1 : -1;
        G.setAnim(e, 3);
        G.castFx('f3_break', e.x, e.y, { c: ['#5b485e', '#3a2d40', '#ffb52a'] });
        G.shake(5);
        for (let i = 0; i < 5; i++) {
          const q = (i / 5) * TAU + rnd(0, 0.6);
          const d = G.R.range(50, 95);
          const X = e.x + cos(q) * d;
          const Y = e.y + sin(q) * d * 0.8;
          if (inB(b, X, Y, 8)) G.f3.lob(e, X, Y, 0.85 + i * 0.06, { ...Q, active: 1.1 });
        }
        yield 0.8;
        G.setAnim(e, 5);
        yield 0.55;
      }
      G.setAnim(e, 0);
    }
    /** laps of the yard, exactly as he used to; the sparks drift in off his track */
    function* laps(e) {
      const b = box(e);
      const ph = e.data.ph || 0;
      const rx = b.w * 0.5 - 40;
      const ry = b.h * 0.5 - 38;
      const d = G.R.pick([-1, 1]);
      let a = Math.atan2((e.y - b.cy) / ry, (e.x - b.cx) / rx);
      yield* runTo(e, b.cx + cos(a) * rx, b.cy + sin(a) * ry, 190);
      G.setAnim(e, 2);
      yield 0.6;
      G.setAnim(e, 1);
      G.castSfx('dash', e.x, e.y);
      let n = 0;
      const T1 = ph ? 5 : 4;
      const w = 240 / ((rx + ry) / 2);
      yield* during(T1, (dt, t) => {
        a += d * w * dt;
        const X = b.cx + cos(a) * rx;
        const Y = b.cy + sin(a) * ry;
        if (Math.abs(X - e.x) > 0.4) e.face = X > e.x ? 1 : -1;
        e.x = X;
        e.y = Y;
        if (t > n * 0.13) {
          n++;
          if (n % 9 < 6) {
            hang([X, Y, G.ang(X, Y, b.cx, b.cy) + (n % 2 ? 0.3 : -0.3), 0.8], {
              k: 'forge_ember',
              s: 62,
              life: 4,
              ...Q,
            });
          }
        }
      });
      yield* skid(e, a + (d * PI) / 2, 190);
      for (let i = 0; i < 2; i++) {
        P(e, 'fan', { k: 'forge_slag', n: 5, arc: 1.2, a: G.ai.aim(e), s: 88, sfx: 'eshootBig' });
        yield 0.4;
      }
    }
    /** last phase: sits down in the middle and calls back */
    function* howl(e) {
      const b = box(e);
      yield* runTo(e, b.cx, b.cy, 190);
      G.setAnim(e, 7);
      G.castSfx('wind', e.x, e.y);
      G.castSfx('whisper', e.x, e.y);
      yield 0.7;
      for (let i = 0; i < 11; i++) {
        for (const p of G.alive()) {
          G.f3.lob(
            { x: e.x, y: e.y - 20, type: H },
            p.x + (p.vx || 0) * (i % 2) * 0.8,
            p.y + (p.vy || 0) * (i % 2) * 0.8,
            1,
            { ...Q, active: 1.4 },
          );
        }
        if (i % 3 === 1) {
          haz('wave', {
            x: e.x,
            y: e.y,
            v: 112,
            max: 320,
            g: G.ai.aim(e) + G.R.pick([-0.9, 0.9]),
            gw: 0.36,
            src: 'a long, long note',
          });
        }
        yield 0.3;
      }
      yield 0.9;
    }
    function* kindle(e, ph) {
      e.flags &= ~32;
      G.clearBullets(e.x, e.y, 700);
      G.cast('f3_end');
      e.flags |= 16;
      const b = box(e);
      yield* runTo(e, b.cx, b.cy, 220);
      G.setAnim(e, 5);
      G.castSfx('fireball', e.x, e.y);
      G.castFx('f3_ring', e.x, e.y, { b: 170, c: '#ff8a1e', l: 0.8 });
      yield 0.9;
      G.setAnim(e, 7);
      yield 0.7;
      e.flags &= ~16;
      G.setAnim(e, 0);
      e.data.busy = false;
    }
    G.f3.atk.hound = { pounce, drift, gift, burrow, bark, shake, laps, howl };
    G.themes.forge.bosses = ['forge_smith', H];
  }
  // ############################################################ SANDGLASS TOMB ############################################################
  {
    const SA = ['#6e4426', '#a06a38', '#cf9c54', '#ecc985', '#fff0c4'];
    const GO = ['#8a5210', '#d08a1a', '#ffc53a', '#ffef9a'];
    const TQ = ['#0e4a5c', '#148a8e', '#2fd0bc', '#a8ffe4'];
    const DK = ['#1c1026', '#38203e', '#5a3450', '#84506a'];
    // ---------- tiles
    const glyph = (px, x, y, k, c) => {
      [
        () => {
          px(x + 1, y, 3, 1, c);
          px(x, y + 1, 1, 2, c);
          px(x + 4, y + 1, 1, 2, c);
          px(x + 1, y + 3, 3, 1, c);
          px(x + 2, y + 1, 1, 2, c);
        },
        () => {
          px(x + 2, y, 1, 5, c);
          px(x, y + 1, 5, 1, c);
        },
        () => {
          for (let i = 0; i < 5; i++) px(x + i, y + 1 + (i % 2), 1, 1, c);
          for (let i = 0; i < 5; i++) px(x + i, y + 3 + (i % 2), 1, 1, c);
        },
        () => {
          px(x, y, 5, 1, c);
          px(x + 1, y + 1, 3, 1, c);
          px(x + 2, y + 2, 1, 1, c);
          px(x + 1, y + 3, 3, 1, c);
          px(x, y + 4, 5, 1, c);
        },
      ][k % 4]();
    };
    tile('sands_floor', 7, (px, f) => {
      const R = G.rng('sf' + f);
      px(0, 0, 16, 16, '#b98a4c');
      px(0, 0, 16, 1, '#d2a664');
      px(0, 0, 1, 16, '#c99b59');
      px(0, 15, 16, 1, '#93683a');
      px(15, 0, 1, 16, '#9d7140');
      speck(px, R, 6, ['#c39556', '#aa7c43'], 2);
      if (f === 1) {
        px(0, 7, 16, 1, '#93683a');
        px(0, 8, 16, 1, '#cc9f5e');
        px(8, 0, 1, 7, '#93683a');
      }
      if (f === 2) {
        px(3, 3, 10, 10, '#a87a42');
        px(3, 3, 10, 1, '#86602f');
        px(3, 3, 1, 10, '#86602f');
        glyph(px, 6, 6, 0, '#2a8c88');
      }
      if (f === 3) {
        for (let i = 0; i < 3; i++) {
          for (let q = 1; q < 15; q++) px(q, 4 + i * 4 + Math.round(sin(q * 0.5 + i) * 1), 1, 1, '#d8ae6c');
        }
      } // windblown ripples
      if (f === 4) {
        px.line(2, 3, 7, 6, '#86602f');
        px.line(7, 6, 9, 12, '#86602f');
        px.line(7, 6, 13, 5, '#93683a');
      }
      if (f === 5) {
        px.ell(11, 12, 4, 2, '#dcb473');
        px.ell(10, 11, 2, 1, '#ecc985');
      }
      if (f === 6) {
        px(3, 3, 10, 10, '#a87a42');
        px(3, 3, 10, 1, '#86602f');
        glyph(px, 6, 6, 3, '#86602f');
      }
    });
    tile('sands_top', 3, (px, f) => {
      const R = G.rng('st' + f);
      px(0, 0, 16, 16, '#7d5230');
      speck(px, R, 8, ['#8a5d38', '#6c4527'], 0);
      if (f === 1) {
        px(3, 3, 10, 10, '#6c4527');
        px(4, 4, 8, 8, '#7d5230');
      }
      if (f === 2) {
        for (let q = 1; q < 15; q++) px(q, 8 + Math.round(sin(q * 0.5)), 1, 1, '#946740');
      }
    });
    tile('sands_face', 4, (px, f) => {
      px(0, 0, 16, 16, '#d6a85e');
      px(0, 0, 16, 1, '#f6dc9c');
      px(0, 1, 16, 2, '#148a8e');
      for (let i = 0; i < 16; i += 4) px(i + 1, 1, 2, 2, '#2fd0bc');
      px(0, 3, 16, 1, '#8a5210');
      px(0, 13, 16, 1, '#8a5210');
      px(0, 14, 16, 2, '#5c3a24');
      for (let i = 0; i < 16; i += 4) px(i, 14, 2, 1, '#148a8e');
      if (f === 0) {
        px(7, 4, 1, 9, '#b98747');
        px(8, 4, 1, 9, '#e8c07a');
        glyph(px, 1, 6, 1, '#9a6a34');
        glyph(px, 10, 6, 2, '#9a6a34');
      }
      if (f === 1) {
        px(4, 4, 8, 9, '#b98747');
        px(5, 5, 6, 8, '#1c1026');
        px(7, 6, 2, 2, '#ffc53a');
        px(6, 8, 4, 5, '#148a8e');
        px(7, 9, 2, 3, '#ffc53a');
      } // niche with a small god
      if (f === 2) {
        glyph(px, 2, 6, 3, '#148a8e');
        glyph(px, 9, 6, 0, '#a8402a');
        px(1, 12, 14, 1, '#b98747');
      }
      if (f === 3) {
        for (let i = 0; i < 4; i++) {
          px(1 + i * 4, 4, 2, 9, '#e8c07a');
          px(3 + i * 4, 4, 1, 9, '#a8783e');
        }
      }
    });
    tile('sands_pit', 2, (px, f) => {
      px(0, 0, 16, 16, '#150a16');
      for (let i = 0; i < 3; i++) {
        px(2 + i * 5 + f * 2, 0, 1, 5 + ((i * 3 + f * 4) % 7), i % 2 ? '#a06a38' : '#6e4426');
      }
      px(5, 13, 6, 1, '#24121f');
    });
    tile('sands_low', 2, (px, f, x) => {
      px(1, 14, 14, 2, '#6e4426');
      if (!f) {
        px(2, 2, 12, 12, SA[2]);
        px(2, 2, 12, 3, SA[4]);
        px(2, 12, 12, 2, SA[1]);
        px(12, 5, 2, 9, SA[1]);
        glyph(px, 5, 7, 1, '#148a8e');
      } else {
        pg(
          x,
          [
            [3, 14],
            [4, 5],
            [12, 5],
            [13, 14],
          ],
          SA,
        );
        px(2, 2, 12, 4, SA[3]);
        px(2, 2, 12, 1, SA[4]);
        px(4, 3, 8, 1, '#148a8e');
        px.line(9, 6, 7, 11, SA[0]);
      }
    });
    tile('sands_qs', 128, (px, f) => {
      const t = ((f >> 4) / 8) * TAU;
      const ox = (f & 3) * 16;
      const oy = ((f >> 2) & 3) * 16;
      const k = PI / 32;
      for (let j = 0; j < 16; j++) {
        for (let i = 0; i < 16; i++) {
          const x = i + ox;
          const y = j + oy;
          const v = sin(y * k * 8 + sin(x * k * 2 + t) * 1.5 + sin(x * k * 3 + y * k + 1) * 0.9 - t);
          px(
            i,
            j,
            1,
            1,
            v > 0.82 ? '#f2d58e' : v > 0.3 ? '#dcb066' : v > -0.5 ? '#cd9c50' : v > -0.88 ? '#b9873f' : '#9c6c30',
          );
        }
      }
    });
    G.f3edges('sands_qs_e', ['#7d5230', '#a87a42'], '#e8c07a', '#b98a4c');
    tile('sands_haz', 3, (px, f, x) => {
      px(0, 13, 16, 2, '#7d5230');
      for (const [X, h, w, l] of [
        [1, 9, 5, -1],
        [6, 13, 5, 1],
        [11, 8, 4, 1],
      ]) {
        pg(
          x,
          [
            [X, 14],
            [X + w / 2 + l * 2, 14 - h],
            [X + w, 14],
          ],
          ['#8a1c48', '#d8486e', '#ffc0b0', '#fff6e0'],
        );
      }
      px([3, 8, 13][f], [9, 4, 9][f], 1, 2, '#fff');
    }); // broken hourglass glass
    tile('sands_crack', 1, px => {
      for (const [a, b, c, d] of [
        [7, 1, 8, 6],
        [8, 6, 4, 10],
        [8, 6, 12, 9],
        [4, 10, 5, 15],
        [12, 9, 11, 14],
      ]) {
        px.line(a, b, c, d, '#4a2c18');
      }
      px(9, 5, 1, 1, '#fff0c4');
    });
    tile('sands_door', 1, px => {
      px(0, 0, 16, 16, '#5c3a24');
      px(1, 0, 14, 16, '#cf9c54');
      px(1, 0, 14, 2, '#fff0c4');
      px(7, 2, 2, 14, '#6e4426');
      px(1, 6, 14, 3, '#148a8e');
      px(1, 6, 14, 1, '#2fd0bc');
      px(5, 4, 6, 7, '#ffc53a');
      px(6, 5, 4, 5, '#8a5210');
      px(7, 6, 2, 3, '#a8ffe4');
    });
    tile('sands_dec', 6, (px, f, x) => {
      if (f === 0) {
        px.ell(8, 9, 5, 3, '#dcb473');
        px.ell(7, 8, 3, 1.5, '#ecc985');
      }
      if (f === 1) {
        px(4, 8, 6, 4, '#a06a38');
        px(4, 8, 6, 1, '#ecc985');
        px(9, 11, 4, 2, '#148a8e');
      }
      if (f === 2) {
        px(6, 5, 5, 4, '#fff0c4');
        px(7, 6, 1, 1, '#38203e');
        px(9, 6, 1, 1, '#38203e');
        px(7, 9, 3, 1, '#ecc985');
        px(3, 11, 6, 1, '#ecc985');
      }
      if (f === 3) {
        for (const [a, b] of [
          [4, 5],
          [9, 8],
          [6, 11],
          [12, 12],
        ])
          px(a, b, 2, 1, '#ffc53a');
      }
      if (f === 4) glyph(px, 5, 5, 2, '#148a8e');
      if (f === 5) {
        px(7, 4, 1, 9, '#86602f');
        px(4, 6, 7, 1, '#86602f');
        px(5, 10, 5, 1, '#86602f');
      }
    });
    // ---------- props and set pieces
    art(
      'sands_block',
      24,
      26,
      1,
      (px, f, x) => {
        pg(
          x,
          [
            [2, 5],
            [22, 5],
            [22, 26],
            [2, 26],
          ],
          SA,
        );
        px(0, 0, 24, 6, SA[3]);
        px(0, 0, 24, 2, SA[4]);
        px(2, 6, 20, 2, TQ[1]);
        glyph(px, 9, 13, 0, TQ[2]);
        px(2, 22, 20, 2, GO[1]);
      },
      { oy: 21 },
    );
    art(
      'sands_jar',
      13,
      18,
      3,
      (px, f, x) => {
        ball(x, 6.5, 11.5, 6, 6.5, [GO, TQ, SA][f].concat('#fff'));
        px(3, 3, 7, 4, SA[2]);
        px(4, 5, 5, 1, SA[0]);
        if (f === 0) {
          px(4, 0, 5, 4, SA[3]);
          px(4, 1, 1, 1, '#1c1026');
          px(8, 1, 1, 1, '#1c1026');
        } else if (f === 1) {
          pg(
            x,
            [
              [3, 4],
              [4, 0],
              [10, 2],
              [8, 4],
            ],
            SA,
          );
        } else {
          px(3, 1, 7, 3, SA[1]);
        }
        px(2, 10, 9, 1, DK[1]);
        px(2, 13, 9, 1, DK[1]);
      },
      { oy: 14 },
    );
    art(
      'sands_hg',
      18,
      26,
      6,
      (px, f, x) => {
        px(1, 0, 16, 3, GO[2]);
        px(1, 0, 16, 1, GO[3]);
        px(1, 23, 16, 3, GO[1]);
        px(1, 23, 16, 1, GO[2]);
        px(2, 3, 2, 20, GO[1]);
        px(14, 3, 2, 20, GO[0]);
        pg(
          x,
          [
            [5, 3],
            [13, 3],
            [13, 8],
            [10, 13],
            [13, 18],
            [13, 23],
            [5, 23],
            [5, 18],
            [8, 13],
            [5, 8],
          ],
          '#2f8ea0',
        );
        const k = f / 5;
        const up = Math.round(6 * (1 - k));
        const dn = Math.round(7 * k);
        pg(
          x,
          [
            [6 + (6 - up) * 0.3, 10 - up],
            [12 - (6 - up) * 0.3, 10 - up],
            [9.5, 13],
            [8.5, 13],
          ],
          '#ffd96a',
        );
        if (k > 0 && k < 1) px(9, 13, 1, 9, '#fff0c4');
        if (dn > 0)
          pg(
            x,
            [
              [5, 23],
              [9, 23 - dn],
              [13, 23],
            ],
            '#ffd96a',
          );
        px(6, 4, 1, 4, '#d8fff4');
        px(6, 18, 1, 3, '#a8ffe4');
      },
      { oy: 21 },
    );
    art(
      'sands_bra',
      14,
      24,
      3,
      (px, f, x) => {
        pg(
          x,
          [
            [5, 12],
            [9, 12],
            [11, 24],
            [3, 24],
          ],
          SA,
        );
        px(3, 22, 8, 2, TQ[1]);
        pg(
          x,
          [
            [0, 8],
            [14, 8],
            [11, 13],
            [3, 13],
          ],
          GO,
        );
        const h = [8, 6, 9][f];
        pg(
          x,
          [
            [2, 8],
            [5, 8 - h * 0.7],
            [7 + (f % 2), 8 - h],
            [9, 8 - h * 0.6],
            [12, 8],
          ],
          TQ.slice(1),
        );
        px(6, 5, 2, 3, '#fff');
      },
      { oy: 21, rim: false },
    );
    breakable('sands_jar', 'sands_jar', ['#ecc985', '#ffc53a', '#2fd0bc'], { sfx: 'shatter' });
    G.objTypes.sands_brazier = {
      r: 5,
      solid: true,
      blockShot: false,
      light: 74,
      draw(c, o) {
        G.draw(c, 'sands_bra', G.time * 8 + o.id, o.dx, o.dy);
        G.glow(c, o.dx, o.dy - 14, 26, '#2fd0bc', 0.25);
        if (G.frame % 11 === 0) {
          G.part({ x: o.dx + rnd(-3, 3), y: o.dy - 18, vy: -22, life: 0.7, col: '#a8ffe4' });
        }
      },
    };
    // Shoot an hourglass: everything hostile in the air near it crawls for a while. Runs on every machine from replicated o.s.on.
    const slowZone = (X, Y, R, k, dt) => {
      for (const b of G.bullets) {
        if (b.team === 'e' && b.delay <= 0 && G.dist(b.x, b.y, X, Y) < R) {
          b.x -= cos(b.a) * b.s * dt * k;
          b.y -= sin(b.a) * b.s * dt * k;
          b.life += dt * k;
          b.t -= dt * k;
          if (b.acc) b.s -= b.acc * dt * k;
          if (b.w) b.a -= b.w * dt * k;
        }
      }
    };
    G.objTypes.sands_hourglass = {
      r: 7,
      solid: true,
      blockShot: true,
      light: 46,
      onShot(o) {
        if (o.s.on || o.cd > 0) return;
        o.on = 5;
        o.cd = 13;
        G.setObj(o, { on: 1, emp: 0 });
        G.castSfx('chime', o.x, o.y);
        G.castFx('f3_ring', o.x, o.y, { a: 8, b: 76, c: '#2fd0bc', l: 0.4 });
      },
      update(o, dt) {
        if (o.on > 0) {
          o.on -= dt;
          if (o.on <= 0) G.setObj(o, { on: 0, emp: 1 });
        }
        if (o.cd > 0) {
          o.cd -= dt;
          if (o.cd <= 0) {
            G.setObj(o, { emp: 0 });
            G.castSfx('click', o.x, o.y);
          }
        }
      },
      onState(o, p) {
        if (p.on) o.t0 = G.time;
      },
      tick(o, dt) {
        if (o.s.on) slowZone(o.x, o.y, 76, 0.72, dt);
      },
      draw(c, o) {
        const on = o.s.on;
        const k = on ? Math.min(1, (G.time - (o.t0 || 0)) / 5) : o.s.emp ? 1 : 0;
        if (on) bubble(c, o.dx, o.dy, 76);
        G.draw(c, 'sands_hg', on ? 0.5 + k * 4.4 : k * 5, o.dx, o.dy, { rot: on && k < 0.06 ? k * 52 : 0 });
        if (!on && !o.s.emp && G.time % 2.4 < 0.12) {
          c.fillStyle = '#fff';
          G.dot(c, (o.dx - 3) | 0, (o.dy - 17) | 0, 2);
        }
      },
    };
    function bubble(c, x, y, R, col = '#2fd0bc') {
      c.save();
      c.globalAlpha = 0.13;
      c.fillStyle = col;
      c.beginPath();
      c.arc(x, y, R, 0, TAU);
      c.fill();
      c.globalAlpha = 0.7;
      c.strokeStyle = '#a8ffe4';
      c.beginPath();
      c.arc(x, y, R, 0, TAU);
      c.stroke();
      c.fillStyle = '#a8ffe4';
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 6;
        const r = i % 3 ? R - 5 : R - 9;
        for (let q = r; q < R - 1; q += 2) c.fillRect((x + cos(a) * q) | 0, (y + sin(a) * q) | 0, 1, 1);
      }
      const a = G.time * 0.8;
      for (let q = 14; q < R - 14; q += 3) G.dot(c, (x + cos(a) * q) | 0, (y + sin(a) * q) | 0, 2);
      c.restore();
    }
    const SYM = 4;
    art(
      'sands_sym',
      17,
      17,
      SYM,
      (px, f, x) => {
        const c = ['#ffc53a', '#a8ffe4', '#ff7ab0', '#c79aff'][f];
        const w = '#fff';
        if (f === 0) {
          px.disc(8.5, 8.5, 4, c);
          for (let i = 0; i < 8; i++) {
            px.line(
              8 + cos((i * PI) / 4) * 6,
              8 + sin((i * PI) / 4) * 6,
              8 + cos((i * PI) / 4) * 8,
              8 + sin((i * PI) / 4) * 8,
              c,
            );
          }
          px(7, 6, 2, 2, w);
        }
        if (f === 1) {
          px.disc(8, 8.5, 7, c);
          x.clearRect(9, 0, 8, 17);
          for (let y = 0; y < 17; y++) {
            const q = Math.round(6 - Math.abs(y - 8) * 0.55);
            x.clearRect(8 - 2 + Math.max(0, 2 - q), y, 0, 1);
          }
          px(9, 1, 3, 1, c);
          px(9, 15, 3, 1, c);
          px(6, 5, 1, 6, w);
          x.clearRect(7, 5, 2, 7);
        }
        if (f === 2) {
          pg(
            x,
            [
              [0, 8],
              [8, 3],
              [17, 8],
              [8, 13],
            ],
            c,
          );
          px.disc(8.5, 8, 3, '#1c1026');
          px(7, 6, 2, 2, w);
          px.line(6, 13, 4, 16, c);
          px.line(11, 12, 14, 15, c);
        }
        if (f === 3) {
          ball(x, 8.5, 9.5, 5, 6, ['#7a4ac0', '#c79aff', '#fff']);
          px(8, 5, 1, 10, '#1c1026');
          px.line(1, 4, 4, 7, c);
          px.line(15, 4, 12, 7, c);
          px.line(1, 14, 4, 12, c);
          px.line(15, 14, 12, 12, c);
          px(6, 2, 5, 3, c);
        }
      },
      { rim: false },
    );
    G.objTypes.sands_sigil = {
      r: 30,
      flat: true,
      draw(c, o) {
        const k = Math.min(1, o.t * 3);
        const R = 30 * k;
        c.save();
        c.globalAlpha = 0.5;
        c.fillStyle = '#1c1026';
        c.beginPath();
        c.arc(o.dx, o.dy, R, 0, TAU);
        c.fill();
        c.globalAlpha = 1;
        c.strokeStyle = '#ffef9a';
        c.beginPath();
        c.arc(o.dx, o.dy, R, 0, TAU);
        c.stroke();
        c.globalAlpha = 0.6;
        c.beginPath();
        c.arc(o.dx, o.dy, Math.max(1, R - 4), 0, TAU);
        c.stroke();
        c.restore();
        for (let i = 0; i < 8; i++) {
          const a = (i * PI) / 4 + G.time * 0.5;
          c.fillStyle = '#2fd0bc';
          G.dot(c, (o.dx + cos(a) * (R - 2) - 1) | 0, (o.dy + sin(a) * (R - 2) - 1) | 0, 2);
        }
        G.draw(c, 'sands_sym', o.s.sym, o.dx, o.dy);
      },
    };
    // ---------- bullets: turquoise while time holds them, crimson once it lets go
    bk('sands_orb', 9, 9, 3.1, dot(4.5, '#e01a4a', '#ffa0b0'), { n: 2, oc: '#1c0818' });
    bk('sands_big', 14, 14, 5, dot(7, '#c01a5a', '#ff8ab0'), { n: 2, oc: '#1c0818' });
    bk('sands_viol', 9, 9, 3.1, dot(4.5, '#6a1ae0', '#d0a8ff'), { n: 2, oc: '#12061c' });
    bk('sands_held', 9, 9, 3.1, (px, f) => dot(4.5, ...(f ? ['#e01a4a', '#ffa0b0'] : ['#0e7a80', '#4fe8d0']))(px, 0), {
      n: 2,
      oc: '#1c0818',
    });
    held('sands_held');
    bk(
      'sands_dart',
      14,
      8,
      2.6,
      (px, f, x) => {
        const c = f ? ['#e01a4a', '#ffb0c0'] : ['#0e7a80', '#6ff0d8'];
        pg(
          x,
          [
            [0, 0],
            [6, 2],
            [14, 4],
            [6, 6],
            [0, 8],
            [3, 4],
          ],
          c[0],
        );
        pg(
          x,
          [
            [3, 2],
            [7, 3],
            [12, 4],
            [7, 5],
            [3, 6],
            [5, 4],
          ],
          c[1],
        );
        px(5, 3, 4, 1, '#fff');
      },
      { orient: true, n: 2, oc: '#1c0818' },
    );
    held('sands_dart');
    // ---------- enemy art
    // Gilded Scarab — worth a fortune, knows it

    // Overdue Mummy — thirty centuries late and keeps winding back the clock

    // Dust Djinn — mostly weather

    // Hour Acolyte — ibis mask, borrowed watch

    // Ushabti — a servant statue whose employer died; still very much on shift

    // ---------- enemies
    const E = G.enemies;
    const S = G.draw;
    E.sands_scarab = {
      name: 'Gilded Scarab',
      floor: 3,
      hp: 15,
      speed: 62,
      r: 6,
      cost: 1,
      color: '#2fd0bc',
      draw(c, e, o) {
        const a = e.anim ? e.aux : 0;
        const fly = e.anim === 2;
        if (e.anim === 1) {
          S(c, 'sands_scar', G.frame % 4 < 2 ? 0 : 1, e.x + rnd(-0.8, 0.8), e.y, { rot: a, flash: o.flash, sx: 1.1 });
          c.fillStyle = '#ffef9a';
          c.globalAlpha = 0.6;
          for (let i = 2; i < 9; i++) c.fillRect((e.x + cos(a) * i * 8) | 0, (e.y + sin(a) * i * 8) | 0, 1, 1);
          c.globalAlpha = 1;
        } else if (fly) {
          S(c, 'sands_scar', 2 + ((G.frame >> 1) % 2), e.x, e.y - 4, { rot: a, flash: o.flash });
        } else {
          S(c, 'sands_scar', e.t * 12, e.x, e.y, o);
        }
      },
      *brain(e) {
        G.setAnim(e, 0);
        let k = G.R.chance(0.5) ? 1 : -1;
        yield* during(G.R.range(0.8, 1.6), (d, t) =>
          G.ai.go(e, G.ai.aim(e) + k * (0.9 + sin(t * 6) * 0.5), e.speed, d),
        );
        G.setAnim(e, 1);
        const a = G.ai.aim(e, 0.4);
        e.aux = G.r2(a);
        yield 0.45;
        G.setAnim(e, 2);
        G.castSfx('dash', e.x, e.y);
        let stop = 0;
        yield* during(0.42, d => {
          if (!stop && G.ai.go(e, a, 230, d)) stop = 1;
        });
        G.setAnim(e, 0);
        P(e, 'fan', { k: 'sands_orb', n: 2, arc: 1.6, a: G.ai.aim(e), s: 78 });
        yield 0.35;
      },
    };
    E.sands_mummy = {
      name: 'Tomb Walker',
      floor: 3,
      hp: 40,
      speed: 33,
      r: 7,
      cost: 2,
      color: '#e4d6b0',
      init(e) {
        e.data.h = [];
      },
      think(e, d) {
        const h = e.data.h;
        e.data.ht = (e.data.ht || 0) + d;
        if (e.data.ht > 0.1) {
          e.data.ht = 0;
          h.push([e.x, e.y, e.hp]);
          if (h.length > 28) h.shift();
        }
      },
      draw(c, e, o) {
        if (e.anim === 2) {
          for (let i = 1; i < 4; i++) {
            S(c, 'sands_mum', 3 - i, e.x + sin(e.at * 9 + i) * 6 * i, e.y, { alpha: 0.25, flip: o.flip });
          }
          S(c, 'sands_mum', 40 - e.at * 14, e.x, e.y, { ...o, alpha: 0.8 });
          c.strokeStyle = '#2fd0bc';
          c.beginPath();
          c.arc(e.x, e.y - 6, 14, -e.at * 9, -e.at * 9 + 4.6);
          c.stroke();
        } else {
          S(c, 'sands_mum', e.anim ? 1 : e.t * 5, e.x, e.y, {
            ...o,
            rot: e.anim === 1 ? -0.12 * e.face : sin(e.t * 5) * 0.05,
          });
        }
      },
      *brain(e) {
        G.setAnim(e, 0);
        yield* during(G.R.range(1.6, 2.4), d => G.ai.chase(e, d));
        if (G.ai.dist(e) < 110) {
          G.setAnim(e, 1);
          const a = G.ai.aim(e);
          e.face = cos(a) > 0 ? 1 : -1;
          SK(e, {
            shape: 'line',
            y: e.y - 3,
            ang: a,
            len: 100,
            w: 9,
            delay: 0.6,
            style: 'slash',
            kb: -150,
            sfx: 'slash',
          });
          yield 0.75;
          P(e, 'fan', { k: 'sands_orb', n: 3, arc: 0.9, a, s: 70 });
          G.setAnim(e, 0);
          yield 0.5;
        }
        if (e.data.h.length > 20 && (e.hp < e.data.h[0][2] || G.R.chance(0.35))) {
          G.setAnim(e, 2);
          G.castSfx('reset', e.x, e.y);
          const h = e.data.h.slice().reverse();
          const hp = e.hp;
          const N = h.length;
          let i = 0;
          P(e, 'ring', { k: 'sands_orb', n: 9, a: rnd(0, 1), s: 118, acc: -78, min: -118, life: 3 });
          yield* during(0.8, (d, t) => {
            i = Math.min(N - 1, Math.floor((t / 0.8) * N));
            e.x += (h[i][0] - e.x) * 0.5;
            e.y += (h[i][1] - e.y) * 0.5;
          });
          e.hp = Math.min(h[N - 1][2], hp + e.maxHp * 0.3);
          e.data.h = [];
          G.castFx('heal', e.x, e.y);
          G.setAnim(e, 0);
          yield 0.4;
        }
      },
    };
    E.sands_djinn = {
      name: 'Dust Wraith',
      floor: 3,
      hp: 36,
      speed: 42,
      r: 9,
      cost: 3,
      color: '#cf9c54',
      fly: true,
      barY: 18,
      draw(c, e, o) {
        const y = e.y - 4 + sin(e.t * 3) * 2;
        const m = e.face;
        const up = e.anim ? -1.1 - sin(e.at * 10) * 0.15 : 0.5 + sin(e.t * 3) * 0.2;
        const w = e.anim === 1 ? 1 + sin(e.at * 26) * 0.06 : 1;
        S(c, 'sands_djarm', 0, e.x - 7, y - 11, { flip: true, rot: -up, flash: o.flash });
        S(c, 'sands_dji', e.t * (e.anim ? 18 : 9), e.x, y, { ...o, sx: w, sy: 1 });
        S(c, 'sands_djarm', 0, e.x + 7, y - 11, { rot: up, flash: o.flash });
        if (G.frame % 4 === 0) {
          G.part({ x: e.x + rnd(-10, 10), y: e.y + 8, vx: rnd(-20, 20), vy: -8, life: 0.6, col: '#ecc985' });
        }
      },
      *brain(e) {
        G.setAnim(e, 0);
        yield* during(G.R.range(1.2, 2), d => G.ai.strafe(e, d, 70, 120));
        G.setAnim(e, 1);
        G.castSfx('wind', e.x, e.y);
        yield 0.55;
        P(e, 'spiral', {
          y: e.y - 8,
          k: 'sands_orb',
          n: 9,
          arms: 2,
          step: 0.36 * G.R.pick([-1, 1]),
          dt: 0.09,
          a: G.ai.aim(e) - 1,
          s: 130,
          acc: -72,
          min: -130,
          life: 4.2,
          sfx: 'eshoot2',
        });
        yield 1.4;
        G.setAnim(e, 0);
        yield 0.5;
      },
    };
    E.sands_acolyte = {
      name: 'Hourglass Cultist',
      floor: 3,
      hp: 32,
      speed: 36,
      r: 7,
      cost: 2,
      color: '#ffc53a',
      barY: 14,
      draw(c, e, o) {
        const m = e.face;
        const k = e.anim ? Math.min(1, e.at * 4) : 0;
        S(c, 'sands_aco', e.anim ? 0 : e.t * 5, e.x, e.y, o);
        S(c, 'sands_hg', e.anim ? e.at * 4 : 0, e.x + 11 * m, e.y - 2 - k * 14, {
          sx: 0.6,
          sy: 0.6,
          rot: e.anim ? sin(e.at * 8) * 0.3 : 0,
        });
        if (e.anim) {
          c.strokeStyle = '#2fd0bc';
          c.globalAlpha = 0.5;
          c.beginPath();
          c.arc(e.x + 11 * m, e.y - 18, 9 + sin(e.at * 12) * 2, 0, TAU);
          c.stroke();
          c.globalAlpha = 1;
        }
      },
      *brain(e) {
        G.setAnim(e, 0);
        yield* during(G.R.range(1, 1.7), d => G.ai.strafe(e, d, 80, 150));
        G.setAnim(e, 1);
        G.castSfx('click', e.x, e.y);
        const n = 7;
        const a = G.ai.aim(e);
        const D = 46;
        const t0 = 0.5;
        const y = e.y - 6;
        const v = (2 * D) / t0;
        P(e, 'fan', { y, k: 'sands_orb', n, arc: 2, a, s: v / sc(), acc: -v / t0, min: 0, life: t0, sfx: 'eshoot' });
        yield t0;
        const L = [];
        const q = near(e);
        for (let i = 0; i < n; i++) {
          const b = a + (i / (n - 1) - 0.5) * 2;
          const X = e.x + cos(b) * D;
          const Y = y + sin(b) * D;
          if (G.shootable(G.tileAt(X, Y))) L.push(X, Y, G.ang(X, Y, q.x, q.y - 3), 0.6 + i * 0.12);
        }
        hang(L, { k: 'sands_dart', s: 145, life: 3, src: 'an Hourglass Cultist' });
        yield 1.5;
      },
    };
    E.sands_ushabti = {
      name: 'Tomb Guardian',
      floor: 3,
      hp: 80,
      speed: 22,
      r: 11,
      cost: 4,
      color: '#ecc985',
      heavy: true,
      barY: 24,
      immune: ['poison'],
      draw(c, e, o) {
        const f = e.anim === 3 ? 0 : 1;
        const h =
          e.anim === 0
            ? Math.abs(sin(e.t * 5)) * 3
            : e.anim === 1
              ? Math.min(1, e.at * 2) * 14
              : e.anim === 2
                ? Math.max(0, 14 - e.at * 200)
                : 0;
        S(c, 'sands_ush', f, e.x, e.y - h, { ...o, rot: e.anim === 0 ? sin(e.t * 5) * 0.07 : 0 });
        if (e.anim === 4) {
          c.fillStyle = '#ff2f6a';
          c.fillRect(e.x - 5, e.y - 24, 10, 3);
        }
      },
      *brain(e) {
        if (!e.data.woke) {
          e.data.woke = 1;
          G.setAnim(e, 3);
          for (let t = 0; t < 2.2 && G.ai.dist(e) > 70 && e.hp === e.maxHp; t += 0.1) yield 0.1;
          G.castSfx('stomp', e.x, e.y);
        }
        G.setAnim(e, 0);
        yield* during(G.R.range(1.4, 2.2), d => {
          if (G.ai.dist(e) > 36) G.ai.chase(e, d);
        });
        if (G.R.chance(0.55)) {
          G.setAnim(e, 1);
          SK(e, { shape: 'circle', r: 32, delay: 0.75, style: 'blast', color: '#ecc985', kb: 120, sfx: 'stomp' });
          yield 0.75;
          G.setAnim(e, 2);
          const o = G.R.chance(0.5) ? 0 : PI / 4;
          for (let i = 0; i < 4; i++) {
            P(e, 'wall', { k: 'sands_orb', n: 5, sp: 11, a: o + (i * PI) / 2, s: 84 });
          }
          yield 0.9;
        } else {
          G.setAnim(e, 4);
          const a = G.ai.aim(e);
          const k = G.R.pick([-1, 1]);
          SK(e, {
            y: e.y - 18,
            shape: 'line',
            ang: a - k * 0.75,
            len: 180,
            w: 8,
            delay: 0.8,
            active: 1.5,
            tick: 0.9,
            spin: k * 0.62,
            style: 'beam',
            color: '#ff2f6a',
            sfx: 'laser',
          });
          yield 2.5;
        }
      },
    };
    // ---------- miniboss: the Second Hand, a clockwork scorpion that strikes on the hour

    E.sands_scorpion = {
      name: 'The Glass Scorpion',
      title: 'Never Early, Never Late',
      floor: 3,
      hp: 430,
      speed: 52,
      r: 16,
      cost: 9,
      color: '#ffc53a',
      heavy: true,
      barY: 34,
      immune: ['stun'],
      sh: 6,
      think(e) {
        const b = box(e);
        e.x = G.clamp(e.x, b.x0 + 24, b.x1 - 24);
        e.y = G.clamp(e.y, b.y0 + 16, b.y1 - 14);
      },
      draw(c, e, o) {
        const m = e.face;
        const F = { flash: o.flash };
        const sn = e.anim === 2 ? Math.floor(e.at * 5) % 2 : e.anim === 1 ? 1 : Math.sin(e.t * 2) > 0.6 ? 1 : 0;
        const w = sin(e.t * 3) * 0.15;
        c.save();
        c.translate(Math.round(e.x), Math.round(e.y));
        c.scale(m, 1);
        S(c, 'sands_claw', sn, 14, -8, { ...F, rot: -0.35 + w });
        S(c, 'sands_sco', e.anim === 0 ? e.t * 10 : 0, 0, 0, F);
        S(c, 'sands_claw', sn, 14, 8, { ...F, rot: 0.35 - w });
        let sx = -20;
        let sy = -2;
        let st = e.anim === 3 ? Math.min(1, e.at * 9) : 0;
        let up = e.anim === 1 ? Math.min(1, e.at * 3) : 0;
        for (let i = 0; i < 6; i++) {
          S(c, 'sands_tail', 0, sx, sy, F);
          const a = -PI / 2 - 0.9 + i * (0.42 + st * 0.12 - up * 0.06) + sin(e.t * 2 + i * 0.5) * 0.06;
          sx += cos(a) * 7.5;
          sy += sin(a) * 7.5;
        }
        const wa = m > 0 ? e.aux : PI - e.aux;
        S(c, 'sands_sting', 0, sx, sy, { ...F, rot: e.anim === 2 || e.anim === 1 ? wa : st ? 0.9 : -0.2 + w });
        c.restore();
      },
      *brain(e) {
        const mad = e.hp < e.maxHp * 0.5;
        const k = (e.data.k = ((e.data.k || 0) + G.R.i(1, 2)) % 3);
        G.setAnim(e, 0);
        yield* during(0.9, d => {
          if (G.ai.dist(e) > 60) {
            G.ai.chase(e, d);
          } else {
            G.ai.strafe(e, d, 60, 90);
          }
        });
        e.face = near(e).x > e.x ? 1 : -1;
        if (k === 0) {
          G.setAnim(e, 1);
          e.aux = -PI / 2;
          yield 0.4;
          G.setAnim(e, 2);
          for (let h = 0; h < (mad ? 24 : 16); h++) {
            const a = -PI / 2 + (h * PI) / 6;
            e.aux = G.r2(a);
            G.castSfx('click', e.x, e.y);
            P(e, 'line', { y: e.y - 20, k: 'sands_dart', n: 3, a, s: 70, s2: 120 });
            P(e, 'fan', { y: e.y - 20, k: 'sands_orb', n: 2, arc: PI * 1.05, a: a + PI, s: 62 });
            yield mad ? 0.15 : 0.2;
          }
          yield 0.3;
        } else if (k === 1) {
          for (let i = 0; i < (mad ? 5 : 3); i++) {
            const t = near(e);
            e.face = t.x > e.x ? 1 : -1;
            G.setAnim(e, 1);
            e.aux = G.r2(G.ai.aim(e));
            const x = t.x + (t.vx || 0) * 0.25;
            const y = t.y + (t.vy || 0) * 0.25;
            G.strike({
              team: 'e',
              shape: 'circle',
              x,
              y,
              r: 17,
              delay: 0.62,
              dmg: 1,
              style: 'blast',
              color: '#ff7ab0',
              sfx: 'heavySlash',
              src: e.data.nm || 'The Glass Scorpion',
            });
            yield* during(0.6, d => {
              if (G.dist(e.x, e.y, x, y) > 40) G.ai.go(e, G.ang(e.x, e.y, x, y), 120, d);
            });
            G.setAnim(e, 3);
            G.pat('ring', { k: 'sands_orb', x, y, n: 12, a: rnd(0, 1), s: 82, src: 'The Glass Scorpion' });
            yield 0.28;
          }
          yield 0.5;
        } else {
          G.setAnim(e, 1);
          G.castSfx('reset', e.x, e.y);
          yield 0.4;
          G.setAnim(e, 2);
          for (let i = 0; i < (mad ? 3 : 2); i++) {
            P(e, 'ring', {
              k: 'sands_orb',
              n: 20,
              a: G.ai.aim(e) + PI / 20,
              s: 150,
              acc: -80,
              min: -120,
              w: i % 2 ? 0.25 : -0.25,
              life: 5,
              sfx: 'eshoot',
            });
            yield 0.55;
            P(e, 'fan', { k: 'sands_viol', n: 5, arc: 1, a: G.ai.aim(e), s: 96, sfx: 'eshoot2' });
            yield 0.55;
          }
          yield 0.6;
        }
      },
    };
    G.f3.bubble = bubble;
    G.f3.slowZone = slowZone;
  }
  // ---------- BOSS: Anaxet, the Sphinx of Spent Hours
  {
    const SA = ['#6e4426', '#a06a38', '#cf9c54', '#ecc985', '#fff0c4'];
    const GO = ['#8a5210', '#d08a1a', '#ffc53a', '#ffef9a'];
    const TQ = ['#0e4a5c', '#148a8e', '#2fd0bc', '#a8ffe4'];
    const S = G.draw;

    art(
      'sands_frozen',
      11,
      11,
      1,
      px => {
        px.disc(5.5, 5.5, 5, '#0e7a80');
        px.disc(5.5, 5.5, 3.6, '#6ff0d8');
        px.disc(5, 5, 1.6, '#fff');
      },
      { rim: false },
    );
    /** everything hostile in the air stops for d seconds; turn is added to its heading when it resumes (PI = rewind) */
    G.rpc.f3_halt = (d, turn) => {
      for (const b of G.bullets) {
        if (b.team === 'e' && b.life > 0 && !(b.delay > 0)) {
          b.delay = d;
          b.halt = 1;
          b.hide = 0;
          b.a += turn;
          b.w = turn ? -b.w : b.w;
          b.life = Math.max(b.life, 3);
          if (b.s < 50) b.s = 50;
        }
      }
      G.sfx('reset', G.cam.x, G.cam.y);
      G.f3.haltT = d;
    };
    G.on('floor', () => {
      G.f3.haltT = 0;
    });
    const Q = { src: 'Anaxet' };

    art(
      'sands_plinth',
      92,
      34,
      1,
      (px, f, x) => {
        px(4, 0, 84, 9, SA[3]);
        px(4, 0, 84, 2, SA[4]);
        px(4, 8, 84, 2, SA[1]);
        px(8, 10, 76, 18, SA[2]);
        px(8, 10, 76, 2, TQ[1]);
        for (let i = 0; i < 7; i++) {
          px(14 + i * 10, 14, 5, 9, i % 2 ? SA[1] : TQ[1]);
          px(15 + i * 10, 15, 3, 1, SA[4]);
        }
        px(0, 27, 92, 7, SA[1]);
        px(0, 27, 92, 2, SA[3]);
      },
      { oy: 10 },
    );
    G.objTypes.sands_plinth = {
      r: 1,
      flat: true,
      draw(c, o) {
        S(c, 'sands_plinth', 0, o.dx, o.dy);
      },
    };
    function cat(c, e, A, t, F) {
      const v = speedOf(e);
      const walk = (A === 0 || (A === 1 && t < 0.05)) && v > 14;
      const q = e.t * (v > 120 ? 13 : 7.5);
      const g = walk ? Math.min(1, v / 70) : 0;
      let y = 0;
      let rot = 0;
      let hy = -31;
      let hx = 27;
      let hr = sin(e.t * 1.4) * 0.03;
      let hd = 0;
      let L = [sin(q) * 0.5 * g, sin(q + PI) * 0.5 * g, sin(q + PI) * 0.5 * g, sin(q) * 0.5 * g];
      let wr = 0.1 + sin(e.t * 1.7) * 0.06;
      let tail = sin(e.t * 1.6) * 0.15;
      let sy = 1;
      let paw = 0;
      if (walk) {
        y = -Math.abs(sin(q)) * 2;
        hy -= sin(q * 2) * 1;
      }
      if (A === 1) {
        rot = 0.1;
        y = 6;
        hy = -22;
        hx = 30;
        L = [0.3, 0.2, -0.4, -0.5];
        tail = sin(t * 16) * 0.4;
        rot += sin(t * 22) * 0.03;
        hd = 1;
      } else if (A === 2) {
        rot = -0.16;
        L = [1, 0.9, -1.2, -1.1];
        wr = -0.7;
        tail = 0.5;
        hd = 1;
      } else if (A === 3) {
        const k = t < 0.5 ? smooth(t / 0.5) : 0;
        L[3] = t < 0.5 ? -1.9 * k : -0.55;
        rot = t < 0.5 ? -0.12 * k : 0.1;
        hd = 1;
        hx = 27 + (t < 0.5 ? -3 * k : 4);
      } else if (A === 4) {
        hd = 1;
        wr = -0.5 + sin(t * 10) * 0.05;
        hy -= 3;
      } else if (A === 5) {
        hd = 3;
        hr = G.frame % 4 < 2 ? 0.05 : -0.05;
        wr = -0.55 + sin(t * 30) * 0.08;
        L[2] = L[3] = -0.2;
        hy -= 2;
      } else if (A === 6) {
        L = [1.3, 1.2, -1.35, -1.4];
        y = 13;
        hy = -28;
        hd = t < 1.2 ? 2 : 0;
        tail = -0.3;
      } else if (A === 9) {
        rot = -0.4;
        y = 7;
        L = [-0.95, -0.8, 0.4, 0.5];
        hd = 2;
        hx = 23;
        hy = -36;
        hr = 0.22 + sin(t * 2.4) * 0.08;
        tail = -0.5;
        wr = 0.5;
      } else if (A === 12) {
        y = 7;
        sy = 0.9;
        L = [0.5, 0.4, -0.5, -0.6];
        hy = -23;
      }
      const lg = (i, X, Y) => S(c, 'sands_cleg', 0, X, Y - 5, { ...F, rot: L[i] });
      c.save();
      c.translate(0, y + 5);
      c.rotate(rot);
      c.scale(1, sy);
      S(c, 'sands_ctail', e.t * 4, -34, -10, { ...F, rot: tail });
      S(c, 'sands_swing', e.t * 3, 6, -12, { ...F, flip: true, sx: 0.8, sy: 0.8, rot: -wr + 0.25 });
      lg(0, -20, 4);
      lg(2, 28, 4);
      S(c, 'sands_cbody', 0, 0, -8, F);
      lg(1, -28, 7);
      lg(3, 20, 7);
      S(c, 'sands_swing', e.t * 3 + 1, 12, -14, { ...F, flip: true, rot: -wr });
      c.rotate(-rot);
      S(c, 'sands_shead', hd, hx, hy, { ...F, rot: hr });
      c.restore();
    }
    G.enemies.sands_sphinx = {
      name: 'Anaxet',
      title: 'Sphinx of the Buried Kings',
      floor: 3,
      boss: true,
      hp: 980,
      speed: 60,
      r: 20,
      color: '#ffc53a',
      heavy: true,
      anchored: true,
      fly: true,
      drawHidden: true,
      sh: 18,
      light: 90,
      immune: ['poison'],
      onHurt: boostHurt,
      init(e) {
        e.anim = 6;
        e.flags |= 16;
      },
      think(e) {
        phase(e, [0.67, 0.34], sphPhase);
      },
      draw(c, e, o) {
        const A = e.anim;
        const t = e.at;
        const F = { flash: o.flash };
        const x = Math.round(e.x);
        const z = A === 2 ? sin(Math.min(1, t / 0.8) * PI) * 62 : 0;
        if (A === 10) {
          const w = sin(e.t * 9) * 2;
          G.pen(c).ell(x, e.y + 10, 30 + w, 11, SA[1]);
          G.pen(c).ell(x - 2, e.y + 6, 24, 9, SA[2]);
          G.pen(c).ell(x - 5, e.y + 3, 13, 4, SA[3]);
          c.save();
          c.beginPath();
          c.rect(x - 40, e.y - 60, 80, 63);
          c.clip();
          S(c, 'sands_shead', 1, x, e.y + 2 + w * 0.5, { ...F, rot: leanOf(e, 0.03, 0.25) });
          c.restore();
          if (G.frame % 2) {
            G.part({
              x: x + rnd(-26, 26),
              y: e.y + 8,
              vx: rnd(-20, 20),
              vy: rnd(-50, -14),
              grav: 140,
              life: 0.5,
              col: SA[(1 + Math.random() * 4) | 0],
              size: 2,
            });
          }
          return;
        }
        if (A === 11) return;
        c.save();
        c.translate(x, Math.round(e.y - z));
        c.scale(e.face, 1);
        cat(c, e, A, t, F);
        c.restore();
        if (A === 9) dazed(c, e, e.y - 62);
        if (A === 6 && t < 1.2 && G.frame % 5 === 0) {
          G.part({ x: x + rnd(-34, 34), y: e.y - rnd(0, 40), vy: 30, life: 0.7, col: SA[3], size: 2 });
        }
        if (e.aux > 0) {
          G.pen(c).disc(e.x, e.y + 8, 17, '#0b0910');
          G.pen(c).disc(e.x, e.y + 8, 16, '#38203e');
        }
      },
      *brain(e) {
        if (!e.data.go) {
          const b = box(e);
          G.addObj('sands_plinth', b.cx, b.y0 + 48, {}, e.room && e.room.w ? e.room : null);
          e.x = b.cx;
          e.y = b.y0 + 34;
          G.castSfx('wind', e.x, e.y);
          yield 1.5;
          G.castFx('f3_break', e.x, e.y, { c: ['#ecc985', '#cf9c54'] });
          G.setAnim(e, 5);
          G.castSfx('bossRoar', e.x, e.y);
          G.castFx('f3_ring', e.x, e.y - 20, { b: 150, c: '#ffef9a', l: 0.7 });
          yield 1;
          G.setAnim(e, 0);
          e.flags &= ~16;
          e.data.go = true;
        }
        while (true) {
          const ph = e.data.ph || 0;
          const L =
            ph === 0
              ? [swipes, pounces, dune, riddle]
              : ph === 1
                ? [swipes, pounces, dune, riddle, flip, pyramid]
                : [swipes, pounces, dune, flip, pyramid, riddle];
          yield* pickAtk(e, L)(e);
          e.aux = 0;
          yield* prowlS(e, ph ? 0.9 : 1.4);
        }
      },
      onDeath(e) {
        wipe('sands_plinth');
        bossEnd(e);
      },
    };
    /** she walks you round like a mouse */
    function* prowlS(e, D) {
      const w = G.R.pick([-1, 1]);
      G.setAnim(e, 0);
      yield* during(D, dt => {
        const p = near(e);
        const b = box(e);
        const a = G.ang(e.x, e.y, p.x, p.y);
        const d = G.dist(e.x, e.y, p.x, p.y);
        const q = a + w * (d < 80 ? 2.1 : d < 130 ? 1.4 : 0.5);
        e.x = G.clamp(e.x + cos(q) * 70 * dt, b.x0 + 40, b.x1 - 40);
        e.y = G.clamp(e.y + sin(q) * 60 * dt, b.y0 + 46, b.y1 - 26);
        e.face = p.x > e.x ? 1 : -1;
      });
    }
    function* padTo(e, x, y, v = 130) {
      const b = box(e);
      x = G.clamp(x, b.x0 + 40, b.x1 - 40);
      y = G.clamp(y, b.y0 + 46, b.y1 - 26);
      const d = G.dist(e.x, e.y, x, y);
      if (d < 8) return;
      G.setAnim(e, 0);
      yield* glide(e, x, y, Math.max(0.3, d / v), 26);
    }
    /** a paw the size of a cart rakes the room, lane by lane. The lanes it skipped are next */
    HK.paw = {
      step(h) {
        const k = G.clamp((h.t - h.arm) / h.T, 0, 1);
        h.pg = k;
        const q = h.p0 + (h.p1 - h.p0) * k;
        h.x = h.v ? h.l : q;
        h.y = h.v ? q : h.l;
      },
      hit(h, p) {
        return (
          h.pg < 1 && Math.abs(h.v ? p.y - h.y : p.x - h.x) < 30 && Math.abs(h.v ? p.x - h.l : p.y - h.l) < h.w / 2 - 2
        );
      },
      draw(h, c, L) {
        const D = h.p1 > h.p0 ? 1 : -1;
        const a = Math.min(h.p0, h.p1);
        const n = Math.abs(h.p1 - h.p0);
        const on = h.t >= h.arm - 0.85;
        if (!L) {
          c.globalAlpha = on ? 0.2 + 0.28 * G.clamp(1 - (h.arm - h.t) / 0.85, 0, 1) : 0.1;
          c.fillStyle = on ? '#e01a4a' : '#5a1030';
          const w = h.w - 4;
          if (h.v) {
            c.fillRect(h.l - w / 2, a, w, n);
          } else {
            c.fillRect(a, h.l - w / 2, n, w);
          }
          c.globalAlpha = on ? 0.8 : 0.25;
          c.strokeStyle = '#ff7ab0';
          c.setLineDash(on ? [] : [3, 5]);
          if (h.v) {
            c.strokeRect(h.l - w / 2, a, w, n);
          } else {
            c.strokeRect(a, h.l - w / 2, n, w);
          }
          return;
        }
        if (h.t < h.arm - 0.3 || h.pg >= 1) return;
        const X = h.t < h.arm ? (h.v ? h.l : h.p0) : h.x;
        const Y = h.t < h.arm ? (h.v ? h.p0 : h.l) : h.y;
        for (let i = 0; i < 4; i++) {
          const o = (i - 1.5) * h.w * 0.22;
          c.fillStyle = '#fff6d0';
          c.globalAlpha = 0.75;
          const len = Math.min(110, n * h.pg);
          if (h.v) {
            c.fillRect(X + o - 1, Y - (D > 0 ? len : 0), 3, len);
          } else {
            c.fillRect(X - (D > 0 ? len : 0), Y + o - 1, len, 3);
          }
        }
        c.globalAlpha = 1;
        S(c, 'sands_spaw', 0, X, Y, { sx: h.w / 21, sy: h.w / 21, rot: h.v ? (D > 0 ? 0 : PI) : (-D * PI) / 2 });
        for (let i = 0; i < 3; i++) {
          G.part({
            x: X + rnd(-14, 14),
            y: Y + rnd(-h.w / 2, h.w / 2),
            vx: -D * 60,
            vy: rnd(-40, 0),
            grav: 80,
            life: 0.6,
            col: SA[(2 + Math.random() * 3) | 0],
            size: 3,
          });
        }
      },
    };
    function* swipes(e) {
      const b = box(e);
      const ph = e.data.ph || 0;
      const side = e.x < b.cx ? 1 : -1;
      const n = 5;
      const w = b.h / n;
      yield* padTo(e, side > 0 ? b.x0 + 40 : b.x1 - 40, b.cy, 170);
      e.face = side;
      let odd = G.R.i(0, 1);
      const N = 4 + ph;
      const gap = 1.12 - ph * 0.08;
      const set = (i, arm) => {
        const v = ph === 2 && i % 2 === 1;
        const m = v ? 7 : n;
        const W = v ? b.w / m : w;
        for (let k = (odd + (v ? i >> 1 : i)) % 2; k < m; k += 2) {
          haz('paw', {
            v: v ? 1 : 0,
            l: v ? b.x0 + (k + 0.5) * W : b.y0 + (k + 0.5) * W,
            w: W,
            p0: v ? b.y0 : side > 0 ? b.x0 : b.x1,
            p1: v ? b.y1 : side > 0 ? b.x1 : b.x0,
            arm,
            T: 0.36,
            life: arm + 0.4,
            dmg: 1,
            src: 'a stone paw',
          });
        }
      };
      set(0, 0.95);
      yield 0.1;
      for (let i = 0; i < N; i++) {
        if (i < N - 1) set(i + 1, gap + 0.85);
        G.setAnim(e, 0);
        const y = b.y0 + (((i * 2 + odd) % n) + 0.5) * w;
        yield* glide(e, e.x, y, 0.34, 40);
        G.setAnim(e, 3);
        yield 0.51;
        G.castSfx('heavySlash', e.x, e.y);
        G.shake(5);
        yield Math.max(0.1, gap - 0.85);
      }
      yield 0.7;
    }
    /** crouch, wriggle, leap: off the plinth, off the walls, onto you, and the claws come through after her */
    function* pounces(e) {
      const ph = e.data.ph || 0;
      const b = box(e);
      for (let i = 0; i < 3; i++) {
        if (i === 0 && G.dist(e.x, e.y, b.cx, b.y0 + 34) < 170) yield* padTo(e, b.cx, b.y0 + 34, 200);
        const t = near(e);
        e.face = t.x > e.x ? 1 : -1;
        G.setAnim(e, 1);
        yield i ? 0.4 : 0.62;
        const x = G.clamp(t.x + (t.vx || 0) * 0.4, b.x0 + 36, b.x1 - 36);
        const y = G.clamp(t.y + (t.vy || 0) * 0.4, b.y0 + 34, b.y1 - 24);
        const a = G.ang(e.x, e.y, x, y);
        G.setAnim(e, 2);
        G.castSfx('dash', e.x, e.y);
        G.strike({
          team: 'e',
          shape: 'circle',
          x,
          y,
          r: 34,
          delay: 0.8,
          dmg: 2,
          kb: 150,
          style: 'blast',
          color: '#ecc985',
          sfx: 'stomp',
          ...Q,
        });
        for (const o of [-1, 0, 1]) {
          const X = x - sin(a) * o * 24 + cos(a) * 30;
          const Y = y + cos(a) * o * 24 + sin(a) * 30;
          G.strike({
            team: 'e',
            shape: 'line',
            x: X,
            y: Y,
            ang: a + o * 0.1,
            len: 92 + ph * 14,
            w: 10,
            delay: 1.02,
            dmg: 1,
            style: 'slash',
            sfx: o ? undefined : 'slash',
            ...Q,
          });
        }
        yield* glide(e, x, y, 0.8, 30);
        G.shake(6);
        G.castFx('f3_puff', x, y + 12, { n: 34, c: ['#ecc985', '#cf9c54'], s: 90 });
        G.setAnim(e, 12);
        yield 0.22;
        G.setAnim(e, 3);
        yield 0.35;
      }
      G.setAnim(e, 12);
      yield 0.75;
      G.setAnim(e, 0);
    }
    /** she goes under. Only the headdress shows. It circles; then it is not circling */
    HK.maw = {
      hit(h, p) {
        return G.dist(h.x, h.y, p.x, p.y) < h.r;
      },
      on(h, p) {
        if (h.got) return;
        h.got = 1;
        G.toHost('f3_got', h.id, p.id);
      },
      draw(h, c, L) {
        if (L) return;
        const k = Math.min(1, h.t / h.arm);
        for (let i = 0; i < 3; i++) {
          const r = h.r * (1 - ((h.t * 1.6 + i / 3) % 1));
          c.globalAlpha = 0.6;
          c.strokeStyle = i ? '#6e4426' : '#ff7ab0';
          c.lineWidth = 2;
          c.beginPath();
          c.arc(h.x, h.y, Math.max(1, r), 0, TAU);
          c.stroke();
        }
        c.globalAlpha = 0.5 * k;
        c.fillStyle = '#38203e';
        c.beginPath();
        c.arc(h.x, h.y, h.r * k, 0, TAU);
        c.fill();
      },
    };
    function* dune(e) {
      const ph = e.data.ph || 0;
      G.setAnim(e, 5);
      G.castSfx('whisper', e.x, e.y);
      yield 0.4;
      G.castFx('f3_puff', e.x, e.y + 8, { n: 40, c: ['#ecc985', '#cf9c54'], s: 80 });
      G.castSfx('crumble', e.x, e.y);
      G.setAnim(e, 10);
      for (let j = 0; j < 2 + (ph > 1); j++) {
        haz('trail', {
          eid: e.id,
          dur: 2.7,
          life: 5,
          keep: 1.5,
          c: '#cf9c54',
          c2: '#ecc985',
          w: 5,
          oy: 10,
          src: 'the wake of something swimming',
        });
        const w = G.R.pick([-1, 1]);
        let q = G.ang(near(e).x, near(e).y, e.x, e.y);
        e.vx = e.vy = 0;
        yield* during(2.7, (dt, t) => {
          const p = near(e);
          const R = 100 - t * 14;
          q += w * 2.1 * dt;
          steer(e, dt, p.x + cos(q) * R, p.y + sin(q) * R * 0.85, 205 + ph * 12, 760, 24);
        });
        const t = near(e);
        e.flags |= 32;
        yield* glide(e, t.x + (t.vx || 0) * 0.2, t.y + (t.vy || 0) * 0.2, 0.3, 26);
        G.setAnim(e, 11);
        const id = haz('maw', { x: e.x, y: e.y, r: 30, arm: 0.72, life: 0.84, src: 'Anaxet' });
        GOT[id] = 0;
        G.strike({ team: 'e', shape: 'circle', x: e.x, y: e.y, r: 30, delay: 0.72, dmg: 0, style: 'none' });
        G.castSfx('crumble', e.x, e.y);
        yield 0.8;
        e.flags &= ~32;
        const v = GOT[id] && G.player(GOT[id]);
        G.setAnim(e, v ? 5 : 2);
        G.castSfx('explode', e.x, e.y);
        G.castFx('f3_break', e.x, e.y, { c: SA.slice(1) });
        G.shake(6);
        if (v && !v.downed) {
          hold(v, e, 'reel', 1.1, 2);
          let tm = 0;
          while (tm < 1.15 && HOLD[v.id]) tm += (yield 0) || G.DT;
        } else {
          const g = G.ai.aim(e) + G.R.pick([-0.8, 0.8]);
          haz('wave', {
            x: e.x,
            y: e.y,
            v: 122,
            max: 150 + ph * 50,
            g,
            gw: 0.36,
            c: '#ecc985',
            c2: '#6e4426',
            src: 'a wave of sand',
          });
          yield 0.4;
        }
        G.setAnim(e, 12);
        yield 0.8;
        if (j < 1 + (ph > 1)) G.setAnim(e, 10);
      }
      G.setAnim(e, 0);
    }
    /** she turns the great glass. The room pours that way, furniture and all; then she turns it again */
    HK.glass = {
      draw(h, c, L) {
        if (L) return;
        const k = h.fl == null ? 0 : smooth(G.clamp((h.t - h.fl) / 0.7, 0, 1));
        c.globalAlpha = 0.3 * Math.min(1, h.t * 2, (h.life - h.t) * 2);
        S(c, 'sands_ihg', (h.t * 1.6) % 8, h.x, h.y, { sx: 4, sy: 4, rot: h.a + k * PI });
      },
    };
    HK.slab = {
      step(h, dt) {
        h.pg = G.clamp((h.t - h.arm) * 2.5, 0, 1);
        h.x += h.vx * h.pg * dt;
        h.y += h.vy * h.pg * dt;
        if (h.t > h.arm + 1 && (h.x < h.bx0 - 20 || h.x > h.bx1 + 20)) h.dead = 1;
      },
      hit(h, p) {
        return h.pg > 0.2 && Math.abs(p.x - h.x) < 14 && Math.abs(p.y - 2 - h.y) < 12;
      },
      draw(h, c, L) {
        if (L) {
          if (h.t < h.arm) {
            c.globalAlpha = 0.9;
            G.text(
              c,
              h.vx > 0 ? '>' : '<',
              h.x + (h.vx > 0 ? 18 : -18),
              h.y - 4,
              G.frame % 16 < 8 ? '#ff7ab0' : '#fff',
              'c',
            );
          }
          return;
        }
        G.pen(c).ell(h.x, h.y + 12, 15, 5, 'rgba(30,10,20,.45)');
        S(c, 'sands_block', 0, h.x + (h.t < h.arm ? (G.frame % 4 < 2 ? 1 : 0) : 0), h.y + 9);
        c.fillStyle = '#ff7ab0';
        c.globalAlpha = 0.9;
        c.fillRect(h.x + (h.vx > 0 ? 12 : -14), h.y - 10, 2, 20);
        if (h.pg > 0) {
          G.part({
            x: h.x - Math.sign(h.vx) * 12,
            y: h.y + 10,
            vx: -Math.sign(h.vx) * 30,
            vy: rnd(-20, 0),
            life: 0.4,
            col: '#ecc985',
            size: 2,
          });
        }
      },
    };
    function* flip(e) {
      const b = box(e);
      const ph = e.data.ph || 0;
      yield* padTo(e, b.cx, b.y0 + 50, 180);
      let d = G.R.pick([-1, 1]);
      const gl = haz('glass', { x: b.cx, y: b.cy, a: d > 0 ? PI / 2 : -PI / 2, life: 11 });
      for (let r = 0; r < 2; r++) {
        G.setAnim(e, 5);
        G.castSfx('reset', e.x, e.y);
        if (r) {
          const h = hzGet(gl);
          hzSet(gl, { fl: h ? h.t : 0 });
          d = -d;
        }
        yield 0.55;
        G.setAnim(e, 4);
        wind(0, d > 0 ? 0 : PI, 0, 40, 0.5, 3.9);
        const rows = 6;
        const H1 = (b.h - 20) / rows;
        let hole = G.R.i(1, rows - 2);
        for (let i = 0; i < 4; i++) {
          for (let k = 0; k < rows; k++) {
            if (k === hole || k === hole + (i % 2 ? 1 : -1)) continue;
            haz('slab', {
              x: d > 0 ? b.x0 + 16 : b.x1 - 16,
              y: b.y0 + 18 + (k + 0.5) * H1,
              vx: d * (112 + ph * 8),
              vy: 0,
              arm: 0.75,
              life: 9,
              bx0: b.x0,
              bx1: b.x1,
              src: 'the furnace',
            });
          }
          hole = G.clamp(hole + G.R.pick([-1, 1]), 1, rows - 2);
          G.castSfx('crumble', b.cx, b.cy);
          yield* prowlLine(e, b, 1.02);
        }
        yield 0.7;
      }
      yield 0.8;
    }
    function* prowlLine(e, b, D) {
      G.setAnim(e, 0);
      const t = near(e);
      e.face = t.x > e.x ? 1 : -1;
      const x0 = e.x;
      const x = G.clamp(t.x, b.x0 + 60, b.x1 - 60);
      yield* during(D, dt => {
        e.x += G.clamp(x - e.x, -90 * dt, 90 * dt);
      });
    }
    /** walls go up round you and come in. There is one door, and it walks. Or go through the wall like you mean it (dash) */
    HK.pyr = {
      step(h) {
        const k = G.clamp((h.t - h.arm) / h.T, 0, 1);
        h.R = G.lerp(h.r0, h.r1, k);
        h.f = h.f0 + h.w * Math.max(0, h.t - h.arm);
        const u = ((h.f % 4) + 4) % 4;
        const s = u | 0;
        const q = (u - s) * 2 - 1;
        [h.dx, h.dy] = [
          [q, -1],
          [1, q],
          [-q, 1],
          [-1, -q],
        ][s];
      },
      door(h, x, y) {
        return Math.hypot(x - h.x - h.dx * h.R, y - h.y - h.dy * h.R) < h.dw;
      },
      hit(h, p) {
        const x = Math.abs(p.x - h.x);
        const y = Math.abs(p.y - h.y);
        const m = Math.max(x, y);
        return Math.abs(m - h.R) < 7 && !HK.pyr.door(h, p.x, p.y);
      },
      draw(h, c, L) {
        const up = Math.min(1, h.t / h.arm);
        const R = h.R;
        if (!L) {
          c.globalAlpha = 0.2;
          c.fillStyle = '#5a1030';
          c.fillRect(h.x - R, h.y - R, R * 2, R * 2);
          c.globalAlpha = 0.5;
          c.strokeStyle = '#ff7ab0';
          c.setLineDash([3, 4]);
          c.strokeRect(h.x - h.r1, h.y - h.r1, h.r1 * 2, h.r1 * 2);
          return;
        }
        const n = Math.max(3, Math.round((R * 2) / 13));
        for (let s = 0; s < 4; s++) {
          for (let i = 0; i < n; i++) {
            const q = -1 + ((i + 0.5) * 2) / n;
            const [ux, uy] = [
              [q, -1],
              [1, q],
              [-q, 1],
              [-1, -q],
            ][s];
            const X = h.x + ux * R;
            const Y = h.y + uy * R;
            if (HK.pyr.door(h, X, Y)) continue;
            const z = 15 * up;
            c.globalAlpha = h.t < h.arm ? 0.55 : 1;
            c.fillStyle = '#17061c';
            c.fillRect((X - 8) | 0, (Y - z - 1) | 0, 15, (z + 8) | 0);
            c.fillStyle = (i + s) % 2 ? '#cf9c54' : '#c08a48';
            c.fillRect((X - 7) | 0, (Y - z) | 0, 13, (z + 6) | 0);
            c.fillStyle = '#fff0c4';
            c.fillRect((X - 7) | 0, (Y - z) | 0, 13, 2);
            c.fillStyle = '#148a8e';
            c.fillRect((X - 7) | 0, (Y - z + 4) | 0, 13, 2);
            c.fillStyle = '#ff7ab0';
            c.fillRect((X - 7) | 0, (Y + 5) | 0, 13, 1);
          }
        }
        c.globalAlpha = 1;
        const X = h.x + h.dx * R;
        const Y = h.y + h.dy * R;
        c.strokeStyle = '#a8ffe4';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(X, Y, h.dw - 6, 0, TAU);
        c.stroke();
        c.fillStyle = '#a8ffe4';
        const sg = Math.sign(h.w);
        const sd = Math.floor(((h.f % 4) + 4) % 4);
        const [vx, vy] = [
          [1, 0],
          [0, 1],
          [-1, 0],
          [0, -1],
        ][sd];
        for (let i = 1; i < 4; i++) {
          G.dot(c, (X + vx * sg * (h.dw + i * 6) - 1) | 0, (Y + vy * sg * (h.dw + i * 6) - 1) | 0, 3);
        }
      },
    };
    function* pyramid(e) {
      const b = box(e);
      const ph = e.data.ph || 0;
      for (let j = 0; j < 2; j++) {
        const t = near(e);
        const r0 = 104;
        const x = G.clamp(t.x, b.x0 + r0 * 0.8, b.x1 - r0 * 0.8);
        const y = G.clamp(t.y, b.y0 + r0 * 0.8, b.y1 - r0 * 0.8);
        G.setAnim(e, 5);
        G.castSfx('gear', x, y);
        G.castSfx('bossRoar', e.x, e.y);
        const T1 = 3.6 - ph * 0.2;
        haz('pyr', {
          x,
          y,
          r0,
          r1: 27,
          arm: 0.8,
          T: T1,
          life: 0.8 + T1 + 0.1,
          dw: 25,
          f0: G.R.range(0, 4),
          w: G.R.pick([-1, 1]) * (0.5 + ph * 0.12),
          src: 'a moving wall',
        });
        G.strike({
          team: 'e',
          shape: 'rect',
          x,
          y,
          ang: 0,
          len: 60,
          w: 60,
          delay: 0.8 + T1,
          dmg: 2,
          style: 'blast',
          color: '#ecc985',
          sfx: 'explode',
          src: 'the point of the pyramid',
        });
        yield 0.5;
        G.setAnim(e, 0);
        const side = e.x < x ? -1 : 1;
        yield* during(0.3 + T1, (dt, q) => {
          const a = G.ang(x, y, e.x, e.y) + side * 0.9 * dt;
          const R = Math.max(66, 150 - q * 16);
          const X = x + cos(a) * R;
          const Y = y + sin(a) * R * 0.9;
          e.face = X > e.x ? 1 : -1;
          e.x = G.clamp(e.x + (X - e.x) * 4 * dt, b.x0 + 40, b.x1 - 40);
          e.y = G.clamp(e.y + (Y - e.y) * 4 * dt, b.y0 + 40, b.y1 - 26);
        });
        G.shake(6);
        yield 0.5;
      }
      G.setAnim(e, 12);
      yield 0.7;
      G.setAnim(e, 0);
    }
    /** answer with your feet: only the sigil matching the one she holds to her chest survives */
    function* riddle(e) {
      const b = box(e);
      const ph = e.data.ph || 0;
      yield* padTo(e, b.cx, Math.max(b.y0 + 56, b.cy - 46), 190);
      G.setAnim(e, 5);
      G.castSfx('whisper', e.x, e.y);
      const syms = G.R.shuffle([0, 1, 2, 3]).slice(0, 3);
      const dx = Math.min(120, b.w * 0.3);
      const O = [];
      syms.forEach((s, i) => {
        let x = b.cx + (i - 1) * dx;
        let y = b.cy + 34 + (i === 1 ? 26 : -8) + G.R.range(-10, 10);
        y = Math.min(y, b.y1 - 34);
        O.push(G.addObj('sands_sigil', x, y, { sym: s }, e.room && e.room.w ? e.room : null));
      });
      yield 0.5;
      let w = G.R.i(0, 2);
      e.aux = syms[w] + 1;
      G.setAnim(e, 1);
      G.castSfx('note3', e.x, e.y);
      const slow = ph === 2;
      if (slow) {
        yield 1.1;
        w = (w + G.R.i(1, 2)) % 3;
        e.aux = syms[w] + 1;
        G.castSfx('note6', e.x, e.y);
      }
      const D = 3.2;
      G.strike({
        team: 'e',
        shape: 'ring',
        x: O[w].x,
        y: O[w].y,
        r: 700,
        r2: 30,
        delay: D,
        active: 0.22,
        dmg: 2,
        style: 'none',
        look: 'riddle',
        sfx: 'explode',
        src: 'a wrong answer',
      });
      const sg = G.R.pick([-1, 1]);
      G.setAnim(e, 0);
      let k = 0;
      yield* during(D, (dt, t) => {
        e.x = b.cx + sin(t * 1.5) * 62 * sg;
        e.face = cos(t * 1.5) * sg > 0 ? 1 : -1;
        if (t > 0.7 + k * 0.85) {
          k++;
          G.castSfx('stomp', e.x, e.y);
          P(e, 'fan', { y: e.y + 16, k: 'sands_orb', n: 3 + ph, arc: 0.9, a: G.ai.aim(e), s: 78 });
        }
      });
      const right = G.alive().every(p => G.dist(p.x, p.y, O[w].x, O[w].y) < 31);
      G.setAnim(e, 5);
      yield 0.4;
      e.aux = 0;
      for (const o of O) G.delObj(o);
      G.castFx('f3_ring', e.x, e.y, { b: 120, c: '#ffef9a' });
      if (right && G.alive().length) {
        yield* staggered(e, 9);
        return;
      }
      yield 0.5;
    } // everyone answered correctly: she is, briefly, speechless
    /** the floor remembers it is a desert: quicksand pools, then one great funnel */
    function* sphPhase(e, ph) {
      e.flags &= ~32;
      G.clearBullets(e.x, e.y, 700);
      G.cast('f3_end');
      for (const o of G.objs.filter(o => o.type === 'sands_sigil')) G.delObj(o);
      e.aux = 0;
      e.flags |= 16;
      const b = box(e);
      yield* padTo(e, b.cx, b.y0 + b.h * 0.3, 240);
      G.setAnim(e, 5);
      G.castSfx('bossRoar', e.x, e.y);
      G.castFx('f3_ring', e.x, e.y, { b: 200, c: '#ffef9a', l: 0.8 });
      yield 0.5;
      const r = e.room;
      const L = [];
      if (r.w) {
        for (let y = r.y; y < r.y + r.h; y++) {
          for (let x = r.x; x < r.x + r.w; x++) {
            const u = (x + 0.5 - r.x) / r.w;
            const v = (y + 0.5 - r.y) / r.h;
            const C =
              ph === 1
                ? [
                    [0.2, 0.3],
                    [0.8, 0.3],
                    [0.2, 0.78],
                    [0.8, 0.78],
                  ]
                : [[0.5, 0.62]];
            const R = ph === 1 ? 2.3 : 3.6;
            if (C.some(([a, q]) => Math.hypot((u - a) * r.w, (v - q) * r.h) < R)) L.push([x, y]);
          }
        }
      }
      if (ph === 2) restore(e);
      arena(e, T.SPEC, L);
      G.castSfx('crumble', e.x, e.y);
      yield 0.7;
      e.flags &= ~16;
      e.data.busy = false;
      G.setAnim(e, 0);
    }
    G.f3.atk.sphinx = { swipes, pounces, dune, flip, pyramid, riddle };
    // ---------- theme
    let centers = null;
    const dirty = () => {
      centers = null;
    };
    G.on('floor', dirty);
    G.on('tile', dirty);
    /** centre of the quicksand patch a tile belongs to (flood fill, cached until tiles change) */
    function sink(tx, ty) {
      const f = G.floor;
      if (!centers || centers.f !== f) centers = { f, m: new Map() };
      const k = ty * f.w + tx;
      const c = centers.m.get(k);
      if (c) return c;
      const q = [[tx, ty]];
      const seen = new Set([k]);
      let sx = 0;
      let sy = 0;
      for (let i = 0; i < q.length && i < 400; i++) {
        const [x, y] = q[i];
        sx += x;
        sy += y;
        for (const [a, b] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const n = (y + b) * f.w + x + a;
          if (!seen.has(n) && G.tile(x + a, y + b) === T.SPEC) {
            seen.add(n);
            q.push([x + a, y + b]);
          }
        }
      }
      const o = { x: (sx / q.length + 0.5) * 16, y: (sy / q.length + 0.5) * 16, n: q.length };
      for (const n of seen) centers.m.set(n, o);
      return o;
    }
    let stormT = 11;
    G.themes.sands = {
      id: 'sands',
      name: 'Sandglass Tomb',
      subtitle: 'The kings are still inside.',
      floor: 3,
      void: '#1c0e14',
      edge: '#e8c07a',
      pitEdge: '#5c3a24',
      dark: 0.32,
      darkCol: '#1e0a1c',
      sight: 140,
      tiles: {
        floor: 'sands_floor',
        wallTop: 'sands_top',
        wallFace: 'sands_face',
        pit: 'sands_pit',
        haz: 'sands_haz',
        spec: 'sands_qs',
        low: 'sands_low',
        crack: 'sands_crack',
        door: 'sands_door',
      },
      specDir: false,
      decor: ['sands_dec'],
      decorDensity: 9,
      props: [
        { type: 'sands_jar', weight: 4 },
        { type: 'sands_hourglass', weight: 2 },
        { type: 'sands_brazier', weight: 3 },
      ],
      enemies: ['sands_scarab', 'sands_mummy', 'sands_djinn', 'sands_acolyte', 'sands_ushabti'],
      boss: 'sands_sphinx',
      miniboss: 'sands_scorpion',
      hazardStyle: { haz: 0.1, spec: 1, pit: 0.35, low: 0.6 },
      music: { root: 45, scale: 'harmonic', bpm: 108, mood: 'crypt' },
      onTile(p, t) {
        if (t === T.HAZ) {
          G.damagePlayer(p, 1, 'broken glass');
          return;
        }
        p.slowMul = 0.56;
        const s = sink(Math.floor(p.x / 16), Math.floor(p.y / 16));
        const d = G.dist(p.x, p.y, s.x, s.y);
        if (G.frame % 9 === 0) {
          G.part({ x: p.x + rnd(-6, 6), y: p.y + rnd(-1, 3), vy: -10, life: 0.4, col: '#f2d58e', size: 2 });
        }
        if (d < 5) return;
        const a = G.ang(p.x, p.y, s.x, s.y);
        const k = 21;
        return { x: cos(a) * k, y: sin(a) * k };
      },
      update(dt) {
        stepWind(dt);
        stepLooks();
        if (G.f3.haltT > 0) G.f3.haltT -= dt;
        if (!G.isHost()) return;
        if (!fights().length) return;
        stormT -= dt;
        if (stormT <= 0) {
          stormT = G.R.range(12, 18);
          wind(0, G.R.pick([0, PI, PI / 2]), 0, 26, 1.4, 2);
        }
      },
      drawTile(c, x, y, t) {
        if (t !== T.SPEC) return false;
        patch(c, x, y, t, 'sands_qs', 'sands_qs_e', (((G.time * 5) | 0) % 8) * 16 + (x & 3) + (y & 3) * 4);
        return true;
      },
      drawOver(c, ox, oy) {
        const V = G.view;
        c.save();
        c.fillStyle = '#ffe9a0';
        for (let i = 0; i < 4; i++) {
          const w = 26 + ((i * 9) % 23);
          const x = ((((i * 173 - ox * 1.0) % (V.w + 220)) + V.w + 220) % (V.w + 220)) - 60 + ox;
          c.globalAlpha = 0.06 + 0.025 * sin(G.time * 0.6 + i * 2);
          c.beginPath();
          c.moveTo(x, oy);
          c.lineTo(x + w, oy);
          c.lineTo(x + w - V.h * 0.45, oy + V.h);
          c.lineTo(x - V.h * 0.45, oy + V.h);
          c.fill();
        }
        c.restore();
        drawLooks(c);
        field(c, ox, oy, 46, 22, 5, 1.05, (x, y, i, u) => {
          c.globalAlpha = 0.3 + 0.5 * Math.abs(sin(G.time * 1.1 + i * 2));
          c.fillStyle = u > 0.7 ? '#fff6d0' : '#ffe09a';
          const s = u > 0.85 ? 2 : 1;
          c.fillRect(x, (y + sin(G.time * 0.9 + i) * 5) | 0, s, s);
        });
        c.globalAlpha = 1;
        drawWind(c, ox, oy, '#ffe9b0');
        for (const e of G.enemyList) {
          if (e.type === 'sands_sphinx' && e.aux > 0) {
            const X = Math.round(e.x);
            const Y = Math.round(e.y + 8 + sin(e.t * 1.7) * 2.5);
            const R = 16 + ((G.time * 2) % 1 < 0.5 ? 1 : 0);
            c.strokeStyle = '#ffef9a';
            c.lineWidth = 2;
            c.beginPath();
            c.arc(X, Y, R, 0, TAU);
            c.stroke();
            c.lineWidth = 1;
            G.draw(c, 'sands_sym', e.aux - 1, X, Y, { sx: 1.35 });
          }
        } // the question, always above the gloom
        if (G.f3.haltT > 0) {
          c.globalAlpha = 0.13;
          c.fillStyle = '#2fd0bc';
          c.fillRect(ox, oy, V.w, V.h);
          c.globalAlpha = 1;
          for (const b of G.bullets) {
            if (b.halt && b.delay > 0) {
              G.draw(c, 'sands_frozen', 0, b.x, b.y);
              c.fillStyle = '#ff7ab0';
              for (let q = 7; q < 12; q += 2) c.fillRect((b.x + cos(b.a) * q) | 0, (b.y + sin(b.a) * q) | 0, 1, 1);
            }
          }
        }
      },
    };
  }
  // ############ SANDS, second boss: Ibbet, Embalmer of Minutes ############
  {
    const S = G.draw;
    const GO = ['#8a5210', '#d08a1a', '#ffc53a', '#ffef9a'];
    const DK = ['#1c1026', '#38203e', '#5a3450', '#84506a'];
    const I = 'sands_ibbet';
    const Q = { src: 'Ibbet' };

    art(
      'sands_photo',
      9,
      10,
      1,
      px => {
        px(0, 0, 9, 10, '#fffae0');
        px(1, 1, 7, 6, '#6e4426');
        px(2, 3, 2, 4, '#cf9c54');
        px(5, 2, 2, 5, '#cf9c54');
      },
      { rim: false },
    );
    // ---- echoes: every machine records everyone's path from Ibbet's arrival and plays it back `lag` seconds late. Host alone fires for them and judges the counter
    let rec = new Map();
    let eT = 0;
    let lags = [];
    G.on('floor', () => {
      rec = new Map();
      lags = [];
    });
    G.rpc.f3_echo = L => {
      lags = L;
      if (!L.length) rec = new Map();
    };
    const echoAt = (pid, t) => {
      const R = rec.get(pid);
      if (!R || !R.length || t < R[0].t) return null;
      let i = Math.round((t - R[0].t) * 15);
      i = G.clamp(i, 0, R.length - 1);
      while (i > 0 && R[i].t > t) i--;
      while (i < R.length - 1 && R[i + 1].t <= t) i++;
      const a = R[i];
      const b = R[Math.min(i + 1, R.length - 1)];
      const k = b.t > a.t ? G.clamp((t - a.t) / (b.t - a.t), 0, 1) : 0;
      if (G.dist(a.x, a.y, b.x, b.y) > 60) return a;
      return { x: G.lerp(a.x, b.x, k), y: G.lerp(a.y, b.y, k), aim: a.aim, mv: a.mv, fire: a.fire, cut: a.cut };
    };
    const mine = p => (G.players.length > 2 ? lags.slice(0, 1) : lags);
    function stepEcho(dt) {
      const e = bossOf(I);
      if (!e) {
        if (lags.length) lags = [];
        if (rec.size) rec = new Map();
        return;
      }
      if (e.anim === 9 || (G.isHost() && !e.data.go)) return;
      eT += dt;
      for (const p of G.players) {
        let R = rec.get(p.id);
        if (!R) rec.set(p.id, (R = []));
        const l = R[R.length - 1];
        if (l && eT - l.t < 0.066) continue;
        let f = p.local ? p.input.fire : false;
        if (!f) {
          for (const b of G.bullets) {
            if (b.team === 'p' && b.pid === p.id && b.t < 0.12) {
              f = true;
              break;
            }
          }
        }
        R.push({ t: eT, x: p.x, y: p.y, aim: p.aim, mv: p.moving, fire: f, cut: p.downed || p.dead });
        while (R.length && eT - R[0].t > 8) R.shift();
      }
      if (e.anim === 7) return;
      const st = e.anim === 6;
      for (const p of G.players) {
        for (const L of mine(p)) {
          const q = echoAt(p.id, eT - L);
          if (!q || q.cut || st) continue;
          for (const w of G.players) {
            if (w.local && !w.downed && !w.dead && w.iframes <= 0 && G.dist(w.x, w.y, q.x, q.y) < 8) {
              G.damagePlayer(w, 1, w === p ? 'your own past' : 'another’s past', G.ang(q.x, q.y, w.x, w.y));
            }
          }
          if (G.isHost()) {
            const k = p.id + ':' + L;
            const c = (e.data.ec = e.data.ec || {});
            if (q.fire && !(c[k] > eT)) {
              c[k] = eT + 0.62;
              G.shoot({ k: 'sands_orb', x: q.x, y: q.y - 4, a: q.aim, s: 104, life: 3, src: 'your own aim' });
            }
            if (e.data.open && !e.data.busy && !(e.data.sc > e.t) && G.dist(q.x, q.y, e.x, e.y) < 21) {
              e.data.sc = e.t + 14;
              G.setBrain(e, spoiled(e));
            }
          }
        }
      }
    }
    const tmp = G.canvas(64, 64);
    const tc = tmp.getContext('2d');
    const sil = G.canvas(64, 64);
    const sx = sil.getContext('2d');
    /** a player's likeness in sand (or sepia) */
    function ghost(c, p, X, Y, aim, mv, col) {
      tc.clearRect(0, 0, 64, 64);
      G.drawPlayerSprite(
        tc,
        {
          ...p,
          x: 32,
          y: 44,
          aim: aim,
          face: cos(aim) >= 0 ? 1 : -1,
          moving: mv,
          at: G.time,
          flash: 0,
          buffs: {},
          stealth: false,
        },
        32,
        44,
        {},
      );
      tc.globalCompositeOperation = 'source-atop';
      tc.fillStyle = col || (G.frame % 24 < 12 ? 'rgba(255,232,170,.74)' : 'rgba(255,244,205,.8)');
      tc.fillRect(0, 0, 64, 64);
      tc.globalCompositeOperation = 'source-over';
      sx.globalCompositeOperation = 'source-over';
      sx.clearRect(0, 0, 64, 64);
      sx.drawImage(tmp, 0, 0);
      sx.globalCompositeOperation = 'source-in';
      sx.fillStyle = '#c01a4a';
      sx.fillRect(0, 0, 64, 64);
      G.pen(c).ell(X, Y + 1, 10, 4, '#e01a4a');
      G.pen(c).ell(X, Y + 1, 8, 3, '#5a1030');
      for (const [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        c.drawImage(sil, Math.round(X) - 32 + a, Math.round(Y) - 44 + b);
      }
      c.drawImage(tmp, Math.round(X) - 32, Math.round(Y) - 44);
      c.globalAlpha = 1;
    }
    function drawEcho(c) {
      const e = bossOf(I);
      if (!e || !lags.length || e.anim === 9) return;
      for (const p of G.players) {
        for (const L of mine(p)) {
          const t = eT - L;
          const q = echoAt(p.id, t);
          if (!q || q.cut) continue;
          for (let i = 1; i < 9; i++) {
            const n = echoAt(p.id, t + i * 0.13);
            if (n) {
              c.globalAlpha = 0.75 - i * 0.07;
              c.fillStyle = '#1c0818';
              c.fillRect((n.x - 2) | 0, (n.y - 1) | 0, 4, 3);
              c.fillStyle = '#ff7ab0';
              c.fillRect((n.x - 1) | 0, n.y | 0, 2, 1);
            }
          }
          c.globalAlpha = 1;
          ghost(c, p, q.x, q.y, q.aim, q.mv);
          if (G.frame % 4 === 0) {
            G.part({ x: q.x + rnd(-5, 5), y: q.y - rnd(0, 14), vy: 22, life: 0.5, col: '#ecc985' });
          }
        }
      }
    }
    G.enemies[I] = {
      name: 'Ibbet',
      title: 'The Embalmer',
      floor: 3,
      boss: true,
      hp: 900,
      speed: 90,
      r: 12,
      color: '#ecc985',
      heavy: true,
      anchored: true,
      fly: true,
      sh: 8,
      light: 80,
      onHurt: boostHurt,
      init(e) {
        e.anim = 9;
        e.flags |= 16;
      },
      think(e, dt) {
        phase(e, [0.66, 0.33], turnover);
        e.data.ht = (e.data.ht || 0) + dt;
        if (e.data.ht > 0.1) {
          e.data.ht = 0;
          const h = (e.data.h = e.data.h || []);
          h.push([e.x, e.y]);
          if (h.length > 32) h.shift();
        }
      },
      draw(c, e, o) {
        const A = e.anim;
        const t = e.at;
        const F = { flash: o.flash };
        const m = e.face;
        const run = A === 1;
        const set = A === 2 || A === 3 || A === 5;
        const bob = run ? Math.abs(sin(e.t * 13)) * 3 : sin(e.t * 2.4) * 0.8;
        let lean = run ? 0.3 : 0.1;
        let hg = 0;
        let sand = (e.t * 0.55) % 8;
        let y = 0;
        if (A === 5 || A === 7) hg = smooth(Math.min(1, t / 0.55)) * PI;
        if (A === 7) y = -10 * sin(Math.min(1, t / 1.2) * PI);
        if (A === 6) {
          lean = -0.25;
          y = 5;
          sand = 7;
        }
        if (A >= 10 && A <= 12) {
          const k = A === 12 ? smooth(Math.min(1, t / 0.4)) : 1;
          const r = A === 10 ? t * 11 * (e.aux || 1) : A === 11 ? 0 : 0;
          const sq = A === 11 ? (t < 0.12 ? 0.82 : 1 + sin(t * 40) * 0.02) : 1;
          S(c, 'sands_ihg', (e.t * 6) % 8, e.x, e.y - 9 - (A === 12 ? sin(k * PI) * 16 : 0), {
            ...F,
            rot: r + (A === 12 ? k * TAU : 0),
            sx: 2 - sq,
            sy: sq,
          });
          if (k >= 1) S(c, 'sands_ibody', 0, e.x, e.y - 4, { ...F, rot: r, sx: 0.8, sy: 0.8 });
          if (A === 10) {
            G.part({ x: e.x + rnd(-10, 10), y: e.y + 12, vy: rnd(-30, 0), life: 0.5, col: '#ecc985', size: 2 });
          }
          return;
        }
        if (A === 13) {
          lean = 0.5;
          y = Math.abs(sin(t * 7)) * -1;
        }
        if (A === 14) {
          for (let i = 1; i < 4; i++) {
            S(c, 'sands_ibody', i, e.x + m * i * 9, e.y, { alpha: 0.28, flip: m < 0 });
          }
        }
        c.save();
        c.translate(Math.round(e.x), Math.round(e.y + y));
        c.scale(m, 1);
        if (set) S(c, 'sands_itri', 0, 17, -3, F);
        c.save();
        c.rotate(-lean * 0.4 + (run ? sin(e.t * 13) * 0.08 : 0));
        S(c, 'sands_ihg', sand, -11, -20 - bob, { ...F, rot: hg + (A === 6 ? -0.5 : 0) });
        c.restore();
        S(c, 'sands_ibody', run ? e.t * 13 : 0, 0, -bob * 0.3, { ...F, rot: lean });
        px2(c, -4, -9, 8, 2, '#a06a38');
        const fl = A === 3 && t < 0.14;
        if (A === 6) {
          S(c, 'sands_icam', 0, 20, 6, { ...F, rot: 1.2 });
        } else {
          S(c, 'sands_icam', fl ? 1 : 0, set ? 10 : 6, set ? -9 : -4 - bob * 0.4, { ...F, rot: set ? 0 : 0.25 });
        }
        c.restore();
        if (e.aux2 && A !== 6) {
          const k = 0.5 + 0.5 * sin(G.time * 9);
          c.strokeStyle = '#a8ffe4';
          c.globalAlpha = 0.35 + k * 0.45;
          c.beginPath();
          c.arc(Math.round(e.x), Math.round(e.y - 6), 21, 0, TAU);
          c.stroke();
          c.globalAlpha = 1;
          for (let i = 0; i < 4; i++) {
            const a = G.time * 1.2 + (i * PI) / 2;
            c.fillStyle = '#ffef9a';
            G.dot(c, (e.x + cos(a) * 21 - 1) | 0, (e.y - 6 + sin(a) * 21 - 1) | 0, 3);
          }
        } // the shutter is open: anything that crosses this is on the plate
        if (fl) G.glow(c, e.x + m * 24, e.y - 9, 60, '#fff6d0', 0.8 * (1 - t / 0.14));
        if (A === 6) {
          dazed(c, e, e.y - 52);
          if (G.frame % 9 === 0) {
            G.part({
              x: e.x + rnd(-16, 16),
              y: e.y - 40,
              vx: rnd(-34, 34),
              vy: rnd(-20, 12),
              life: 1.5,
              shape: 'spr',
              spr: 'sands_photo',
              rot: rnd(-1, 1),
            });
          }
        }
        if (A !== 6 && G.frame % 8 === 0) {
          G.part({ x: e.x - m * 12 + rnd(-4, 4), y: e.y - 8, vy: 24, life: 0.5, col: '#ffe0a0' });
        }
      },
      *brain(e) {
        if (!e.data.go) {
          yield 1.2;
          G.setAnim(e, 2);
          G.castSfx('click', e.x, e.y);
          yield 0.8;
          G.setAnim(e, 3);
          G.castSfx('shatter', e.x, e.y);
          G.castFx('f3_ring', e.x, e.y - 8, { b: 170, c: '#fff6d0', l: 0.5 });
          yield 0.7;
          e.flags &= ~16;
          G.setAnim(e, 0);
          e.data.go = true;
          G.cast('f3_echo', [4.2]);
        }
        while (true) {
          const ph = e.data.ph || 0;
          const L =
            ph === 0
              ? [photo, wrap, roll, portrait]
              : ph === 1
                ? [photo, wrap, roll, rewind, portrait]
                : [photo, wrap, roll, rewind];
          const f = pickAtk(e, L);
          yield* f(e);
          shut(e);
          G.setAnim(e, 0);
          yield* scurry(e, ...perch(e));
          yield ph ? 0.15 : 0.35;
        }
      },
      onDeath(e) {
        G.cast('f3_echo', []);
        bossEnd(e);
      },
    };
    const px2 = (c, x, y, w, h, col) => {
      c.fillStyle = col;
      c.fillRect(x, y, w, h);
    };
    const open = e => {
      e.data.open = true;
      e.aux2 = 1;
      G.castSfx('click', e.x, e.y);
    };
    const shut = e => {
      e.data.open = false;
      e.aux2 = 0;
    };
    /** your own past walked across the exposure */
    function* spoiled(e) {
      shut(e);
      yield* staggered(e, 6, 3.2);
    }
    function* scurry(e, x, y) {
      shut(e);
      const d = G.dist(e.x, e.y, x, y);
      if (d < 10) return;
      G.setAnim(e, 1);
      yield* glide(e, x, y, Math.max(0.3, d / 170), 26);
      e.face = near(e).x > e.x ? 1 : -1;
      G.setAnim(e, 0);
    }
    const perch = e => {
      const b = box(e);
      const p = near(e);
      for (let i = 0; i < 30; i++) {
        const x = G.R.range(b.x0 + 50, b.x1 - 50);
        const y = G.R.range(b.y0 + 56, b.y1 - 40);
        const d = G.dist(x, y, p.x, p.y);
        if (d > 80 && d < 170) return [x, y];
      }
      return [b.cx, b.cy];
    };
    /** the frame finds you, holds, and flashes. It does not hurt. What hurts is the copy: it comes out of the picture a second later, in the pose you were caught in */
    HK.frame = {
      init(h) {
        h.p0 = h.T + h.lk;
      },
      step(h, dt) {
        const p = G.player(h.tp);
        if (h.t < h.T && p) {
          const k = 1 - Math.pow(0.02, dt);
          h.x += (p.x - h.x) * k;
          h.y += (p.y - 4 - h.y) * k;
        }
        if (h.t >= h.p0 && !h.fl) {
          h.fl = 1;
          G.fx('f3_puff', h.x, h.y, { n: 16, c: ['#fff', '#fff6d0'], s: 90 });
          G.sfx('zap', h.x, h.y);
          for (const w of G.locals()) {
            if (
              !w.downed &&
              !w.dead &&
              !(w.dashT > 0) &&
              Math.abs(w.x - h.x) < h.w / 2 &&
              Math.abs(w.y - 4 - h.y) < h.h / 2
            ) {
              G.toHost('f3_snap', h.id, w.id, Math.round(w.x), Math.round(w.y), G.r2(w.aim));
            }
          }
        }
      },
      draw(h, c, L) {
        const W = h.w;
        const H = h.h;
        const X = Math.round(h.x - W / 2);
        const Y = Math.round(h.y - H / 2);
        const lk = h.t >= h.T;
        const f = h.t - h.p0;
        if (!L) {
          c.globalAlpha = lk ? 0.3 : 0.12;
          c.fillStyle = lk ? '#ff2f6a' : '#fff6d0';
          c.fillRect(X, Y, W, H);
          return;
        }
        if (f > 0) {
          c.globalAlpha = Math.max(0, 1 - f * 4);
          c.fillStyle = '#fff';
          c.fillRect(X, Y, W, H);
        }
        c.globalAlpha = 1;
        for (const [o, col] of [
          [1, '#17061c'],
          [0, lk ? '#ff7ab0' : '#fffae0'],
        ]) {
          c.fillStyle = col;
          for (const [a, b] of [
            [0, 0],
            [1, 0],
            [0, 1],
            [1, 1],
          ]) {
            const x = a ? X + W - 3 : X;
            const y = b ? Y + H - 3 : Y;
            c.fillRect(x - o, y - o, 3 + o * 2, 3 + o * 2);
            c.fillRect((a ? X + W - 14 : X) - o, y - o, 14 + o * 2, 3 + o * 2);
            c.fillRect(x - o, (b ? Y + H - 12 : Y) - o, 3 + o * 2, 12 + o * 2);
          }
        }
      },
    };
    const SNAP = {};
    G.rpc.f3_snap = (id, pid, x, y, a) => {
      (SNAP[id] = SNAP[id] || []).push([pid, x, y, a]);
    };
    HK.copy = {
      step(h, dt) {
        if (h.lt != null) {
          h.lt = Math.min(1, h.lt + dt / h.T);
          h.x = G.lerp(h.x0, h.x1, h.lt);
          h.y = G.lerp(h.y0, h.y1, h.lt);
        }
      },
      hit(h, p) {
        return h.lt != null && h.lt < 1 && G.dist(h.x, h.y, p.x, p.y) < 10;
      },
      draw(h, c, L) {
        if (L !== 1) return;
        const p = G.player(h.pid);
        if (!p) return;
        if (h.t < h.arm || h.lt == null) {
          const X = Math.round(h.x);
          const Y = Math.round(h.y);
          c.fillStyle = '#17061c';
          c.fillRect(X - 14, Y - 23, 28, 32);
          c.fillStyle = '#fffae0';
          c.fillRect(X - 13, Y - 22, 26, 30);
          c.fillStyle = '#6e4426';
          c.fillRect(X - 11, Y - 20, 22, 22);
          if (h.t > h.arm - 0.35) c.translate(G.frame % 4 < 2 ? 1 : -1, 0);
        }
        ghost(c, p, h.x, h.y, h.a, h.lt != null && h.lt < 1, 'rgba(150,84,40,.72)');
      },
    };
    const copyOf = (e, [pid, x, y, a], n = 3) => {
      const id = haz('copy', { pid, x, y, a, arm: 0.9, life: 7, src: 'a captured moment' });
      const b = box(e);
      G.castSfx('shatter', x, y);
      G.start(
        (function* () {
          yield 0.9;
          for (let i = 0; i < n; i++) {
            const h = hzGet(id);
            if (!h || e.dead) break;
            const p = G.ai.target(h) || near(e);
            const g = G.ang(h.x, h.y, p.x, p.y);
            const D = Math.min(150, ray(b, h.x, h.y, g, 10).d);
            const T1 = Math.max(0.12, D / 330);
            hzSet(id, { a: G.r2(g), lt: null });
            tell(e, h.x, h.y, g, D, 14, 0.55);
            yield 0.55;
            const o = hzGet(id);
            if (!o || e.dead) break;
            const x1 = o.x + cos(g) * D;
            const y1 = o.y + sin(g) * D;
            hzSet(id, { x0: o.x, y0: o.y, x1, y1, T: T1, lt: 0 });
            G.castSfx('dash', o.x, o.y);
            for (let t = 0; t < T1; t += G.DT) {
              yield 0;
              const q = hzGet(id);
              if (q && e.data.open && !e.data.busy && !(e.data.sc > e.t) && G.dist(q.x, q.y, e.x, e.y) < 22) {
                e.data.sc = e.t + 14;
                hzDel(id);
                G.setBrain(e, spoiled(e));
                return;
              }
            }
            yield 0.3;
          }
          const h = hzGet(id);
          if (h) {
            G.castFx('f3_break', h.x, h.y, { c: ['#fffae0', '#6e4426', '#cf9c54'] });
            hzDel(id);
          }
        })(),
      );
    };
    function* photo(e) {
      const ph = e.data.ph || 0;
      for (let i = 0; i < 2 + (ph > 0); i++) {
        yield* scurry(e, ...perch(e));
        open(e);
        G.setAnim(e, 2);
        const A = G.alive();
        const ids = [];
        for (const p of A.slice(0, ph === 2 ? 4 : 2)) {
          ids.push(
            haz('frame', { x: e.x, y: e.y - 8, tp: p.id, T: 1.25 - ph * 0.1, lk: 0.4, w: 66, h: 54, life: 2, dmg: 0 }),
          );
        }
        G.castSfx('click', e.x, e.y);
        yield 1.7 - ph * 0.1;
        G.setAnim(e, 3);
        yield 0.12;
        for (const id of ids) {
          for (const s of SNAP[id] || []) copyOf(e, s);
          delete SNAP[id];
        }
        yield 0.25;
      }
      yield 0.3;
    }
    /** bandages: three quick casts. Caught, you are wrapped; missed, the strip stays stretched across the room for a while, and drags at your feet */
    HK.strip = {
      step(h) {
        const e = G.enemy(h.eid);
        if (h.t < h.arm) {
          h.x0 = e.x;
          h.y0 = e.y - 8;
        }
        h.d = h.len * G.clamp((h.t - h.arm) / h.T, 0, 1);
        h.x = h.x0 + cos(h.a) * h.d;
        h.y = h.y0 + sin(h.a) * h.d;
        if (h.t > h.arm + h.T) {
          for (const p of G.locals()) {
            if (!(p.dashT > 0) && segD(p.x, p.y, h.x0, h.y0, h.x, h.y) < 7) p.slowMul = 0.5;
          }
        }
      },
      hit(h, p) {
        return h.t < h.arm + h.T + 0.05 && segD(p.x, p.y - 4, h.x0, h.y0, h.x, h.y) < 6;
      },
      on(h, p) {
        if (h.got) return;
        h.got = 1;
        G.toHost('f3_got', h.id, p.id);
      },
      draw(h, c, L) {
        const slack = h.t > h.arm + h.T;
        if (h.t < h.arm || (L === 1) === slack) return;
        const n = Math.max(2, (h.d / 9) | 0);
        const f = Math.min(1, (h.life - h.t) * 2);
        c.globalAlpha = f;
        for (const [w, col] of [
          [7, '#17061c'],
          [5, '#e4d6b0'],
          [1, '#b8a684'],
        ]) {
          c.beginPath();
          for (let i = 0; i <= n; i++) {
            const q = i / n;
            const o = sin(q * 20 + h.t * (slack ? 1.5 : 30)) * (slack ? 3 : 1.5);
            const X = G.lerp(h.x0, h.x, q) - sin(h.a) * o;
            const Y = G.lerp(h.y0, h.y, q) + cos(h.a) * o;
            if (i) {
              c.lineTo(X, Y);
            } else {
              c.moveTo(X, Y);
            }
          }
          c.strokeStyle = col;
          c.lineWidth = w;
          c.stroke();
        }
        if (!slack) {
          c.fillStyle = '#ff7ab0';
          G.dot(c, h.x - 3, h.y - 3, 6);
        }
      },
    };
    function* wrap(e) {
      const ph = e.data.ph || 0;
      yield* scurry(e, ...perch(e));
      open(e);
      for (let i = 0; i < 3 + ph; i++) {
        G.setAnim(e, 4);
        const a = G.ai.aim(e, i % 2 ? 0.5 : 0.15);
        const len = Math.min(210, ray(box(e), e.x, e.y, a, 6).d);
        e.face = cos(a) > 0 ? 1 : -1;
        tell(e, e.x, e.y - 8, a, len, 13, 0.62);
        const id = haz('strip', { eid: e.id, a, len, arm: 0.62, T: len / 520, life: 4.2, src: 'a bandage' });
        GOT[id] = 0;
        yield 0.62;
        G.castSfx('slash', e.x, e.y);
        let v = 0;
        yield* during(len / 520 + 0.1, () => {
          v = GOT[id] || v;
          if (v) return 'stop';
        });
        const p = v && G.player(v);
        if (p && !p.downed) {
          hzDel(id);
          hold(p, e, 'wrap', 1.25, 2);
          let tm = 0;
          while (tm < 1.3 && HOLD[p.id]) tm += (yield 0) || G.DT;
          yield 0.3;
          break;
        }
        if (i < 2 + ph) {
          const q = G.ai.aim(e) + G.R.pick([-1.4, 1.4]);
          G.setAnim(e, 1);
          yield* glide(e, e.x + cos(q) * 58, e.y + sin(q) * 46, 0.34, 30);
          open(e);
        }
      }
      shut(e);
      G.setAnim(e, 13);
      yield 0.5;
    }
    /** climbs into the glass and rolls. Off every wall it takes aim again; the line on the floor is where it goes next. Afterwards it cannot stand up */
    function* roll(e) {
      const ph = e.data.ph || 0;
      const b = box(e);
      shut(e);
      G.setAnim(e, 12);
      G.castSfx('gear', e.x, e.y);
      yield 0.45;
      const bd = haz('body', { eid: e.id, r: 15, arm: 0.5, life: 14, dmg: 1, src: 'a runaway hourglass' });
      for (let i = 0; i < 5 + ph; i++) {
        const a = G.ai.aim(e, 0.4) + (i % 3 === 2 ? G.R.pick([-0.35, 0.35]) : 0);
        const R = ray(b, e.x, e.y, a, 20);
        const D = Math.max(50, R.d);
        const v = 235 + i * 14 + ph * 15;
        e.aux = cos(a) > 0 ? 1 : -1;
        tell(e, e.x, e.y, a, D, 26, i ? 0.42 : 0.6);
        yield i ? 0.42 : 0.6;
        G.setAnim(e, 10);
        G.castSfx('dash', e.x, e.y);
        const x0 = e.x;
        const y0 = e.y;
        const T1 = D / v;
        yield* during(T1, (d, t) => {
          const k = Math.min(1, t / T1);
          e.x = G.clamp(x0 + cos(a) * D * k, b.x0 + 18, b.x1 - 18);
          e.y = G.clamp(y0 + sin(a) * D * k, b.y0 + 24, b.y1 - 16);
        });
        G.setAnim(e, 11);
        G.shake(4);
        G.castSfx('stomp', e.x, e.y);
        G.castFx('f3_puff', e.x, e.y, { n: 18, c: ['#ecc985', '#cf9c54'], s: 80 });
        P(e, 'fan', { k: 'sands_orb', n: 5, arc: 1.8, a: G.ai.aim(e), s: 82 });
      }
      hzDel(bd);
      G.setAnim(e, 6);
      e.aux = 0;
      yield 1.5;
    }
    /** three seconds back, please. A dotted line shows the way it came; it goes home along it, and so does everything it fired */
    HK.path = {
      init(h) {
        h.n = h.L.length / 2;
      },
      draw(h, c, L) {
        if (L) return;
        const k = Math.min(1, h.t / 0.7);
        for (let i = 0; i < h.n * k; i++) {
          c.fillStyle = '#17061c';
          G.dot(c, (h.L[i * 2] - 2) | 0, (h.L[i * 2 + 1] + 5) | 0, 5);
          c.fillStyle = ((i - G.frame / 4) | 0) % 5 === 0 ? '#fff' : '#ff7ab0';
          G.dot(c, (h.L[i * 2] - 1) | 0, (h.L[i * 2 + 1] + 6) | 0, 3);
        }
        const X = h.L[h.n * 2 - 2];
        const Y = h.L[h.n * 2 - 1];
        c.globalAlpha = 0.4 + 0.2 * sin(G.time * 12);
        S(c, 'sands_ihg', 7 - ((h.t * 5) % 8), X - 11, Y - 20);
        S(c, 'sands_ibody', 0, X, Y);
      },
    };
    function* rewind(e) {
      const H = (e.data.h || []).slice(-30).reverse();
      if (H.length < 20) return yield* photo(e);
      shut(e);
      G.setAnim(e, 5);
      G.castSfx('reset', e.x, e.y);
      const L = [];
      H.forEach(q => L.push(Math.round(q[0]), Math.round(q[1])));
      let len = 0;
      for (let i = 1; i < H.length; i++) len += G.dist(H[i][0], H[i][1], H[i - 1][0], H[i - 1][1]);
      if (len < 60) return yield* roll(e);
      haz('path', { L, life: 1.75 });
      if (G.bullets.some(b => b.team === 'e')) G.cast('f3_halt', 0.8, PI);
      yield 0.8;
      const bd = haz('body', { eid: e.id, r: 13, life: 1.1, dmg: 1, src: 'its own shadow' });
      G.setAnim(e, 14);
      G.castSfx('dash', e.x, e.y);
      yield* during(0.85, (d, t) => {
        const k = Math.min(H.length - 1, (t / 0.85) * (H.length - 1));
        const i = Math.floor(k);
        const q = H[i];
        const r = H[Math.min(H.length - 1, i + 1)];
        const x = G.lerp(q[0], r[0], k - i);
        const y = G.lerp(q[1], r[1], k - i);
        if (Math.abs(x - e.x) > 0.3) e.face = x > e.x ? -1 : 1;
        e.x = x;
        e.y = y;
      });
      hzDel(bd);
      const g = G.ai.aim(e) + G.R.pick([-0.8, 0.8]);
      haz('wave', { x: e.x, y: e.y, v: 125, max: 190, g, gw: 0.4, c: '#ecc985', c2: '#6e4426', src: 'its own shadow' });
      G.setAnim(e, 13);
      e.data.h = [];
      yield 0.6;
    }
    /** a school group, three rows, arranged with care. There is always a space where two of them ought to be */
    function* portrait(e) {
      const ph = e.data.ph || 0;
      for (let r = 0; r < 2 + (ph > 1); r++) {
        yield* scurry(e, ...perch(e));
        open(e);
        G.setAnim(e, 2);
        const a = G.ai.aim(e);
        const n = 13;
        const L = [];
        let g = G.R.i(3, n - 5);
        for (let q = 0; q < 3 + (ph > 0); q++) {
          for (let i = 0; i < n; i++) {
            if (i >= g && i <= g + 2) continue;
            const o = (i - (n - 1) / 2) * 15;
            const D = 20 + q * 15;
            const x = e.x + cos(a) * D - sin(a) * o;
            const y = e.y - 6 + sin(a) * D + cos(a) * o;
            if (G.shootable(G.tileAt(x, y)) && inB(box(e), x, y, 2)) L.push(x, y, a, 1 + (3 - q) * 0.42);
          }
          g = G.clamp(g + G.R.pick([-2, -1, 1, 2]), 1, n - 4);
        }
        hang(L, { k: 'sands_held', s: 92, life: 5, sfx: 'chime', ...Q });
        yield 1.3;
        G.setAnim(e, 3);
        G.castSfx('click', e.x, e.y);
        yield 1.2;
        P(e, 'ring', { y: e.y - 8, k: 'sands_viol', n: 14, a: G.R.range(0, 1), s: 62 });
        yield 0.6;
      }
    }
    function* turnover(e, ph) {
      shut(e);
      G.clearBullets(e.x, e.y, 700);
      G.cast('f3_end');
      e.flags |= 16;
      const b = box(e);
      yield* scurry(e, b.cx, b.cy);
      G.setAnim(e, 7);
      G.castSfx('reset', e.x, e.y);
      G.castFx('f3_ring', e.x, e.y, { b: 190, c: '#ecc985', l: 0.8 });
      G.cast('f3_echo', ph === 1 ? [3.2] : [2.8, 5.4]);
      yield 1.3;
      e.flags &= ~16;
      G.setAnim(e, 0);
      e.data.busy = false;
    }
    G.f3.atk.ibbet = { photo, wrap, roll, rewind, portrait, spoiled };
    G.f3.echo = { at: (p, l) => echoAt(p, eT - l), lags: () => lags };
    const th = G.themes.sands;
    const up = th.update;
    const ov = th.drawOver;
    const un = th.drawUnder;
    th.bosses = ['sands_sphinx', I];
    th.update = dt => {
      up(dt);
      stepEcho(dt);
    };
    th.drawOver = (c, ox, oy) => {
      drawEcho(c);
      ov(c, ox, oy);
    };
    th.drawUnder = c => {
      if (un) un(c);
      drawHaz(c, 0);
    };
  }
}
