// Shared by the floor 3 biomes (frost, forge, sands): painting, set pieces and brain helpers.
'use strict';
{
  const T = G.T;
  const PI = Math.PI;
  const cos = Math.cos;
  const sin = Math.sin;
  const kit = (G.kits.floor3 = {});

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
    kit.HZ = [];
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
  kit.HZ = [];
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
  const hzGet = id => kit.HZ.find(h => h.id === id);
  G.rpc.f3_hz = (id, k, o) => {
    const h = { id, k, t: 0, life: 6, arm: 0, dmg: 1, ...o };
    if (HK[k].init) HK[k].init(h);
    kit.HZ.push(h);
  };
  G.rpc.f3_hzs = (id, q) => {
    const h = hzGet(id);
    if (h) {
      Object.assign(h, q);
      h.pf = null;
    }
  };
  G.rpc.f3_hzx = id => {
    kit.HZ = kit.HZ.filter(h => h.id !== id);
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
    for (const h of kit.HZ.slice()) {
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
    kit.HZ = kit.HZ.filter(h => !h.dead);
  }
  /** tests/AI: would a body at p be hit by a prop `ahead` seconds from now? age: ignore props younger than this */
  (G.threats = G.threats || []).push((p, ahead, age) => {
    for (const h of kit.HZ) {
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
    for (const h of kit.HZ) {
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
    kit.HZ = [];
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
  G.f3haz = () => kit.HZ;

  // used by the other files of this group
  Object.assign(kit, {
    rnd,
    hs,
    pg,
    ball,
    art,
    tile,
    speck,
    bk,
    dot,
    held,
    sc,
    box,
    inB,
    smooth,
    P,
    SK,
    near,
    hang,
    glide,
    during,
    arena,
    restore,
    wind,
    stepWind,
    boom,
    stepLooks,
    drawLooks,
    patch,
    viewTiles,
    fights,
    field,
    drawWind,
    breakable,
    phase,
    bossEnd,
    pickAtk,
    boostHurt,
    staggered,
    dazed,
    wipe,
    bossOf,
    seat,
    HK,
    GOT,
    TAP,
    haz,
    hzSet,
    hzDel,
    hzGet,
    segD,
    drawHaz,
    glowLine,
    HOLD,
    hold,
    steer,
    ray,
    tell,
    leanOf,
    speedOf,
  });
}
