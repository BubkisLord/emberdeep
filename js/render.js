// render.js — tile baking, fog, lighting, actors, particles, camera.
'use strict';
{
  const T = G.T;
  let bake = null;
  let bx = null;
  let fog = null;
  let fx2 = null;
  let light = null;
  let lx = null;
  let seen = null;
  const isW = t => t === T.WALL || t === T.CRACK || t === T.ILLUS || t === T.VOID;
  const hsh = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
  const frame = (name, i) => {
    const s = G.sprites[name];
    return s ? s.frames[i % s.frames.length] : null;
  };
  function paintTile(x, y) {
    const f = G.floor;
    const th = f.theme;
    const ts = th.tiles || {};
    const t = G.tile(x, y);
    const X = x * 16;
    const Y = y * 16;
    const h = hsh(x, y);
    const put = (n, i) => {
      const im = n && frame(n, i);
      if (im) bx.drawImage(im, X, Y);
      return !!im;
    };
    bx.clearRect(X, Y, 16, 16);
    if (t === T.VOID) return;
    if (t === T.WALL || t === T.CRACK || t === T.ILLUS) {
      const below = G.tile(x, y + 1);
      const face = !isW(below);
      if (face) {
        if (!put(ts.wallFace, h % 7 < 4 ? 0 : h)) {
          bx.fillStyle = '#445';
          bx.fillRect(X, Y, 16, 16);
        }
      } else {
        if (!put(ts.wallTop, h % 5 < 3 ? 0 : h)) {
          bx.fillStyle = '#223';
          bx.fillRect(X, Y, 16, 16);
        }
      }
      if (!face) {
        bx.fillStyle = th.edge || 'rgba(255,255,255,.14)';
        if (!isW(G.tile(x - 1, y))) bx.fillRect(X, Y, 1, 16);
        if (!isW(G.tile(x + 1, y))) bx.fillRect(X + 15, Y, 1, 16);
        if (!isW(G.tile(x, y - 1))) bx.fillRect(X, Y, 16, 2);
      }
      if (t === T.CRACK) {
        if (!put(ts.crack, 0)) {
          bx.fillStyle = 'rgba(0,0,0,.55)';
          for (const [a, b, w, q] of [
            [7, 1, 1, 4],
            [8, 4, 1, 3],
            [6, 7, 2, 1],
            [5, 8, 1, 4],
            [9, 7, 3, 1],
            [12, 8, 1, 3],
            [8, 11, 1, 4],
          ]) {
            bx.fillRect(X + a, Y + b, w, q);
          }
        }
      }
      if (t === T.ILLUS && h) {
        bx.fillStyle = 'rgba(255,255,255,.05)';
        bx.fillRect(X + 3, Y + 5, 10, 1);
      } // faint tell
      return;
    }
    if (t === T.PIT) {
      if (!put(ts.pit, h)) {
        bx.fillStyle = '#050308';
        bx.fillRect(X, Y, 16, 16);
      }
      if (G.tile(x, y - 1) !== T.PIT) {
        bx.fillStyle = th.pitEdge || 'rgba(0,0,0,.6)';
        bx.fillRect(X, Y, 16, 5);
        const im = frame(ts.floor, 0);
        if (im) {
          bx.globalAlpha = 0.45;
          bx.drawImage(im, 0, 10, 16, 5, X, Y, 16, 5);
          bx.globalAlpha = 1;
        }
      }
      return;
    }
    if (!put(ts.floor, h % 9 < 5 ? 0 : h)) {
      bx.fillStyle = '#334';
      bx.fillRect(X, Y, 16, 16);
    }
    if (t === T.LOW) {
      if (!put(ts.low, h)) {
        bx.fillStyle = '#667';
        bx.fillRect(X + 2, Y + 3, 12, 11);
      }
    } else if (t === T.FLOOR && th.decor && h % 100 < (th.decorDensity || 9)) {
      put(th.decor[(h >>> 7) % th.decor.length], h >>> 5);
    }
    if (t !== T.HAZ && isW(G.tile(x, y - 1))) {
      bx.fillStyle = 'rgba(0,0,0,.28)';
      bx.fillRect(X, Y, 16, 4);
      bx.fillStyle = 'rgba(0,0,0,.14)';
      bx.fillRect(X, Y + 4, 16, 3);
    }
  }
  G.on('floor', f => {
    fading.length = 0;
    bake = G.canvas(f.w * 16, f.h * 16);
    bx = bake.getContext('2d');
    fog = G.canvas(f.w, f.h);
    fx2 = fog.getContext('2d');
    seen = f.seen = new Uint8Array(f.w * f.h);
    fx2.fillStyle = f.theme.void || '#07060b';
    fx2.fillRect(0, 0, f.w, f.h);
    for (let y = 0; y < f.h; y++) {
      for (let x = 0; x < f.w; x++) paintTile(x, y);
    }
  });
  G.on('tile', (x, y) => {
    if (bx) {
      for (let j = -1; j < 2; j++) {
        for (let i = -1; i < 2; i++) {
          if (x + i >= 0 && y + j >= 0 && x + i < G.floor.w && y + j < G.floor.h) paintTile(x + i, y + j);
        }
      }
    }
  });
  const fading = [];
  const reveal = (x, y) => {
    const f = G.floor;
    if (x < 0 || y < 0 || x >= f.w || y >= f.h) return;
    const i = y * f.w + x;
    if (!seen[i]) {
      seen[i] = 1;
      const L = G.locals()[0];
      fading.push([x, y, 1, L ? Math.min(0.45, G.dist(L.x / 16, L.y / 16, x, y) * 0.022) : 0]);
    }
  };
  G.revealTile = reveal; // net.js: a spectator's map starts with what the party has seen
  /** fog lifts as a wave spreading from the player instead of popping */
  let fadeAt = 0;
  function stepFade(dt) {
    const n = performance.now();
    dt = Math.max(dt, Math.min(0.25, (n - fadeAt) / 1000));
    fadeAt = n;
    // real time: a stutter must not keep the room black
    let w = 0;
    for (const q of fading) {
      if (q[3] > 0) {
        q[3] -= dt;
        fading[w++] = q;
        continue;
      }
      q[2] -= dt * 5;
      fx2.clearRect(q[0], q[1], 1, 1);
      if (q[2] > 0) {
        fx2.globalAlpha = Math.ceil(q[2] * 4) / 4;
        fx2.fillStyle = G.floor.theme.void || '#07060b';
        fx2.fillRect(q[0], q[1], 1, 1);
        fx2.globalAlpha = 1;
        fading[w++] = q;
      }
    }
    fading.length = w;
  }
  /** reveal a whole room on the map/fog (also used by map relics) */
  G.revealRoom = r => {
    if (r.seen) return;
    r.seen = true;
    for (let y = r.y - 2; y < r.y + r.h + 1; y++) {
      for (let x = r.x - 1; x <= r.x + r.w; x++) {
        const o = G.floor.roomAt[y * G.floor.w + x];
        if (o == null || o < 0 || o === r.id) reveal(x, y);
      }
    }
    G.emit('roomSeen', r);
  };
  const LOOK = 7; // how many steps around a corner the fog lifts
  const SIDES = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  /** the fog lifts from the room a player is in, and as far as they could walk in a few steps */
  function stepFog() {
    const f = G.floor;
    const known = i => !(f.roomAt[i] >= 0) || f.rooms[f.roomAt[i]].seen;
    for (const p of G.players) {
      const r = G.roomAt(p.x, p.y);
      if (r) G.revealRoom(r);
      const sx = Math.floor(p.x / 16);
      const sy = Math.floor(p.y / 16);
      const fromIllusion = G.tile(sx, sy) === T.ILLUS;
      const queue = [[sx, sy, 0]];
      const visited = new Set([sy * f.w + sx]);
      for (const [x, y, steps] of queue) {
        if (!known(y * f.w + x)) continue;
        for (let j = -1; j < 2; j++) {
          for (let i = -1; i < 2; i++) {
            if (known((y + j) * f.w + x + i)) reveal(x + i, y + j);
          }
        }
        if (steps >= LOOK) continue;
        for (const [dx, dy] of SIDES) {
          const t = G.tile(x + dx, y + dy);
          const i = (y + dy) * f.w + x + dx;
          if (visited.has(i) || !G.walkable(t) || (t === T.ILLUS && !fromIllusion)) continue;
          visited.add(i);
          queue.push([x + dx, y + dy, steps + 1]);
        }
      }
    }
  }
  // ---------- light sprites (banded for a pixel look) ----------
  const LC = {};
  function lightSpr(r) {
    r = Math.max(8, Math.round(r / 8) * 8);
    if (LC[r]) return LC[r];
    const c = G.canvas(r * 2, r * 2);
    const x = c.getContext('2d');
    for (const [k, a] of [
      [1, 0.25],
      [0.82, 0.3],
      [0.62, 0.4],
      [0.42, 1],
    ]) {
      x.fillStyle = `rgba(0,0,0,${a})`;
      G.pen(x).disc(r, r, r * k, x.fillStyle);
    }
    return (LC[r] = c);
  }
  const GL = {};
  G.glow = (ctx, x, y, r, col, a = 0.35) => {
    const k = col + Math.round(r);
    let c = GL[k];
    if (!c) {
      r = Math.round(r);
      c = GL[k] = G.canvas(r * 2, r * 2);
      const q = c.getContext('2d');
      const g = q.createRadialGradient(r, r, 0, r, r, r);
      g.addColorStop(0, col);
      g.addColorStop(1, 'transparent');
      q.fillStyle = g;
      q.fillRect(0, 0, r * 2, r * 2);
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = a;
    ctx.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2));
    ctx.restore();
  };
  // ---------- particles ----------
  /** G.part({x,y,vx,vy,life,col,size,grav,drag,shape:'px'|'ring'|'spr'|'line', spr,f, r0,r1, glow, above}) */
  G.part = o => {
    if (G.parts.length < 900) {
      o.t = 0;
      o.vx = o.vx || 0;
      o.vy = o.vy || 0;
      o.life = o.life || 0.5;
      G.parts.push(o);
    }
  };
  G.burst = (x, y, n, cols, sp = 60, life = 0.5, o = {}) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      const s = sp * (0.3 + Math.random() * 0.7);
      G.part({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: life * (0.5 + Math.random() * 0.5),
        col: Array.isArray(cols) ? cols[(Math.random() * cols.length) | 0] : cols,
        size: Math.random() < 0.3 ? 2 : 1,
        drag: 3,
        ...o,
      });
    }
  };
  G.fx = (n, x, y, o = {}) => {
    const f = G.fxTypes[n];
    if (f) f(x, y, o);
  };
  G.castFx = (n, x, y, o = {}) => G.cast('fx', n, Math.round(x), Math.round(y), o);
  G.rpc.fx = (n, x, y, o) => G.fx(n, x, y, o);
  /** key (optional): numbers with the same key that land within a moment of each other add up in one float instead of stacking */
  G.float = (x, y, s, col = '#fff', big = false, key = null) => {
    if (key) {
      const q = G.floats.find(f => f.key === key && f.a < 0.9 && f.t < 0.5);
      if (q && /^\d+$/.test(q.s) && /^\d+$/.test(s)) {
        q.s = String(+q.s + +s);
        if (big && !q.big) {
          q.big = true;
          q.col = col;
        }
        q.t = Math.min(q.t, 0.42);
        q.pop = 0.07;
        return;
      }
    }
    if (G.floats.length < 60) G.floats.push({ x, y, s, col, big, t: 0, a: 0, key });
  };
  G.shake = n => {
    G.cam.shake = Math.min(16, G.cam.shake + n * (G.settings && G.settings.shake != null ? G.settings.shake : 1));
  };
  G.stepFx = dt => {
    let w = 0;
    for (const p of G.parts) {
      p.t += dt;
      if (p.t >= p.life) continue;
      if (p.drag) {
        const k = Math.exp(-p.drag * dt);
        p.vx *= k;
        p.vy *= k;
      }
      if (p.grav) p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      G.parts[w++] = p;
    }
    G.parts.length = w;
    for (const f of G.floats) {
      f.t += dt;
      f.a = (f.a || 0) + dt;
      if (f.pop > 0) f.pop -= dt;
    }
    G.floats = G.floats.filter(f => f.t < 0.8);
    G.cam.shake *= Math.exp(-9 * dt);
    if (G.cam.shake < 0.2) G.cam.shake = 0;
  };
  Object.assign(G.fxTypes, {
    spark: (x, y, o) => G.burst(x, y, 4, [o.color || '#fff', '#fff'], 70, 0.25),
    /** a shot meets a wall: a small star, sparks thrown back the way it came, and a pinch of grit that drops */
    /** a dodge kicks up dust behind and leaves a streak; it ends in a short skid */
    dashkick: (x, y, o) => {
      const a = (o.a || 0) + Math.PI;
      for (let i = 0; i < 7; i++) {
        const q = a + (Math.random() - 0.5) * 1.4;
        const s = 30 + Math.random() * 50;
        G.part({
          x: x + Math.cos(a) * 3,
          y: y + 1,
          vx: Math.cos(q) * s,
          vy: Math.sin(q) * s * 0.5 - 8,
          drag: 4,
          life: 0.3 + Math.random() * 0.2,
          col: i % 3 ? '#8a8296' : '#c8c0d0',
          size: (i % 2) + 1,
        });
      }
      for (let i = 0; i < 3; i++) {
        G.part({
          x: x - Math.cos(a + Math.PI) * 2,
          y: y - 6 + (i - 1) * 4,
          vx: Math.cos(a) * 140,
          vy: Math.sin(a) * 140,
          drag: 9,
          life: 0.16,
          col: '#e8e4f0',
          size: 1,
        });
      }
    },
    skid: (x, y, o) => {
      const a = o.a || 0;
      for (let i = 0; i < 4; i++) {
        G.part({
          x: x + Math.cos(a) * 3 + (Math.random() - 0.5) * 4,
          y: y + 2,
          vx: Math.cos(a) * (20 + Math.random() * 30),
          vy: -10 - Math.random() * 10,
          drag: 5,
          life: 0.28,
          col: '#8a8296',
        });
      }
    },
    /** an ability goes off: a ring in the hero's colour and sparks that rise; an ultimate adds a pillar of light, a wider double ring and its name */
    abil: (x, y, o) => {
      const p = G.player(o.pid);
      const col = (p && G.classes[p.cls] && G.classes[p.cls].color) || '#ffc861';
      if (p) {
        const v = PV[p.id] || (PV[p.id] = { px: p.x, py: p.y, d: false, cdf: 0, rec: 0, da: 0 });
        v.cast = { t: G.time, u: o.u };
      }
      G.part({ x, y: y + 6, shape: 'ring', r0: 3, r1: o.u ? 46 : 20, life: o.u ? 0.4 : 0.24, col, size: 2 });
      for (let i = 0; i < (o.u ? 22 : 9); i++) {
        G.part({
          x: x + (Math.random() - 0.5) * 16,
          y: y + 6 - Math.random() * 6,
          vx: (Math.random() - 0.5) * 30,
          vy: -40 - Math.random() * (o.u ? 90 : 50),
          drag: 2.5,
          life: 0.35 + Math.random() * 0.3,
          col: i % 3 ? col : '#fff',
          size: i % 4 ? 1 : 2,
        });
      }
      if (!o.u) return;
      G.part({ x, y: y + 6, shape: 'ring', r0: 10, r1: 80, life: 0.55, col: '#fff', size: 1 });
      if (G.shake) G.shake(4);
      G.part({
        x,
        y,
        life: 0.55,
        shape: 'fn',
        fn: (c, P) => {
          const k = P.t / 0.55;
          const w = Math.round(7 * (1 - k)) + 1;
          const X = Math.round(p ? p.x : x);
          const Y = Math.round(p ? p.y : y);
          c.globalAlpha = 1 - k;
          c.fillStyle = col;
          c.fillRect(X - w, Y - 214, w * 2, 196);
          c.fillStyle = '#fff';
          c.fillRect(X - Math.ceil(w / 3), Y - 214, Math.ceil(w / 3) * 2, 196);
          // stops above the head so the hero stays in view
          c.globalAlpha = 1;
        },
      });
      const nm = p && G.kit ? (G.kit(p, 'ult') || {}).name : '';
      if (nm) G.float(x, y - 22, String(nm).toUpperCase(), col, false);
    },
    wallhit: (x, y, o) => {
      const col = o.color || '#fff';
      const a = (o.a || 0) + Math.PI;
      G.part({
        x,
        y,
        life: 0.1,
        shape: 'fn',
        fn: (c, P) => {
          const k = P.t < 0.05 ? 2 : 1;
          c.fillStyle = P.t < 0.05 ? '#fff' : col;
          c.fillRect(Math.round(x) - k, Math.round(y), k * 2 + 1, 1);
          c.fillRect(Math.round(x), Math.round(y) - k, 1, k * 2 + 1);
        },
      });
      for (let i = 0; i < 6; i++) {
        const q = a + (Math.random() - 0.5) * 2.2;
        const s = 40 + Math.random() * 60;
        G.part({
          x,
          y,
          vx: Math.cos(q) * s,
          vy: Math.sin(q) * s,
          drag: 5,
          life: 0.18 + Math.random() * 0.14,
          col: i < 2 ? '#fff' : col,
        });
      }
      for (let i = 0; i < 2; i++) {
        G.part({
          x: x + (Math.random() - 0.5) * 4,
          y,
          vx: Math.cos(a) * 18 + (Math.random() - 0.5) * 20,
          vy: -30 - Math.random() * 20,
          grav: 260,
          life: 0.35,
          col: '#8a8296',
        });
      }
    },
    pop: (x, y) => G.burst(x, y, 3, ['#fff', '#ffc'], 30, 0.3),
    hurt: (x, y) => G.burst(x, y, 12, ['#ff4a5a', '#ffd0d0'], 90, 0.5),
    heal: (x, y) => {
      for (let i = 0; i < 8; i++) {
        G.part({ x: x + G.R.range(-8, 8), y: y + G.R.range(-6, 6), vy: -24, life: 0.7, col: '#7dff9a', size: 1 });
      }
    },
    die: (x, y, o) => {
      G.burst(x, y, 16, [o.color || '#ccc', '#fff', '#554'], 95, 0.6);
      G.part({ x, y, shape: 'ring', r0: 3, r1: 14 + (o.r || 6), life: 0.22, col: '#fff' });
    },
    bossDie: (x, y, o) => {
      for (let i = 0; i < 6; i++) {
        setTimeout(() => {
          G.fx('blast', x + G.R.range(-26, 26), y + G.R.range(-22, 22), { r: 22, color: o.color });
          G.shake(5);
        }, i * 160);
      }
      G.burst(x, y, 70, [o.color || '#fff', '#fff', '#ffd84a'], 170, 1.3);
    },
    blast: (x, y, o) => {
      const r = o.r || 16;
      G.part({ x, y, shape: 'ring', r0: r * 0.3, r1: r, life: 0.28, col: o.color || '#ffd38a', size: 3 });
      G.burst(x, y, 14, [o.color || '#ffb34a', '#fff'], r * 4, 0.4);
    },
    crumb: (x, y) => G.burst(x, y, 6, ['#998', '#665'], 50, 0.5, { grav: 160 }),
    rubble: (x, y) => {
      G.burst(x, y, 24, ['#aa9', '#776', '#443'], 90, 0.8, { grav: 140 });
      G.shake(5);
    },
    phoenix: (x, y) => {
      G.burst(x, y, 60, ['#ffd84a', '#ff8a2a', '#fff'], 180, 1);
      G.part({ x, y, shape: 'ring', r0: 6, r1: 150, life: 0.5, col: '#ffd84a', size: 3 });
    },
    down: (x, y) => G.burst(x, y, 30, ['#a33', '#fff'], 70, 0.9),
    revive: (x, y) => {
      G.burst(x, y, 30, ['#7dff9a', '#fff'], 90, 0.8);
      G.part({ x, y, shape: 'ring', r0: 4, r1: 30, life: 0.4, col: '#7dff9a', size: 2 });
    },
    dust: (x, y) => G.burst(x, y, 4, ['#aaa8', '#8888'], 22, 0.4),
    spawn: (x, y, o) => {
      G.part({ x, y, shape: 'ring', r0: 16, r1: 2, life: 0.6, col: o.color || '#c07aff', size: 1 });
    },
    ghost: (x, y, o) => {
      const p = o.p;
      G.part({
        x,
        y,
        life: 0.22,
        shape: 'fn',
        fn: (c, q) => {
          c.globalAlpha = 0.4 * (1 - q.t / q.life);
          drawPlayerSprite(c, p, q.x, q.y, { ghost: true });
          c.globalAlpha = 1;
        },
      });
    },
    perfect: (x, y) => {
      G.part({ x, y: y - 3, shape: 'ring', r0: 5, r1: 34, life: 0.28, col: '#9ff4ff', size: 2 });
      G.burst(x, y - 3, 14, ['#9ff4ff', '#fff'], 130, 0.35);
      G.float(x, y - 18, 'PERFECT', '#9ff4ff');
    },
    graze: (x, y) => G.burst(x, y, 2, ['#fff', '#9ff4ff'], 40, 0.18),
    coin: (x, y) => G.burst(x, y, 6, ['#ffd84a', '#fff'], 45, 0.35),
    smoke: (x, y, o) => G.burst(x, y, o.n || 10, [o.color || '#889', '#667', '#aab'], 30, 0.9, { size: 3, drag: 1.5 }),
  });
  // ---------- actors ----------
  function drawPlayerSprite(c, p, x, y, o = {}) {
    const d = G.classes[p.cls];
    if (d && d.draw) {
      d.draw(c, p, x, y, o);
    } else {
      G.draw(c, 'stubhero', p.moving ? p.at * 8 : 0, x, y, { flip: p.face < 0, ...o });
    }
  }
  G.drawPlayerSprite = drawPlayerSprite;
  G.SLOT_COLS = ['#5ad1ff', '#ff7a7a', '#8dff7a', '#ffd35a'];
  const shadow = (c, x, y, r) => {
    c.fillStyle = 'rgba(0,0,0,.35)';
    G.pen(c).ell(x, y, r, Math.max(2, r * 0.4), c.fillStyle);
  };
  /** a fallen hero drags along on the elbows: reach, plant, pull, rest */
  function drawCrawl(c, p, x, y) {
    const mv = p.moving;
    const t = (p.crawl = (p.crawl || 0) + (mv ? 1 / 60 : 0));
    const k = (t * 1.5) % 1;
    const reach = mv ? (k < 0.4 ? k / 0.4 : 1 - (k - 0.4) / 0.6) : 0;
    const f = p.face || 1;
    const side = Math.floor(t * 1.5) % 2;
    const bob = mv ? Math.round(Math.sin(k * Math.PI) * 1.4) : Math.round(Math.sin(G.time * 2) * 0.5);
    const pen = G.pen(c);
    const col = (G.classes[p.cls] && G.classes[p.cls].color) || '#c9a27a';
    if (mv && G.frame % 14 === 0) {
      G.part({ x: x - f * 8, y: y + 3, life: 1.6, col: '#5a2530', size: 2 });
    }
    if (mv && k > 0.4 && k < 0.46) G.fx('dust', x + f * 11, y + 3);
    pen.ell(x, y + 3, 11, 3, 'rgba(0,0,0,.35)');
    const arm = (r, dy, dark) => {
      const hx = x + f * (7 + r * 6);
      const hy = y + 1 + dy;
      pen.line(x + f * 4, y - 2 + dy, hx, hy, '#0b0910', 4);
      pen.line(x + f * 4, y - 2 + dy, hx, hy, dark ? '#4a3a40' : col, 2);
      pen(hx - 1, hy - 1, 3, 2, '#e8c39e');
    };
    arm(side ? 1 - reach : reach, -3, true);
    c.save();
    c.translate(x - f * Math.round(reach * 2), y + 2 - bob);
    c.scale(1 + reach * 0.1, 1 - reach * 0.07);
    drawPlayerSprite(c, { ...p, face: 1, moving: false, aim: 0, downed: true }, 0, 0, { rot: f * 1.35, alpha: 0.92 });
    c.restore();
    arm(side ? reach : 1 - reach, 2);
  }
  /** aiming overlay for the ability being placed: reach, area, and what it will hit */
  function drawTarget(c, p) {
    const T = p.tgt;
    const S = T.S;
    if (!S) return;
    const col = !T.ok ? '#ff5a6a' : (G.classes[p.cls] || {}).color || '#ffb85a';
    const a = Math.atan2(T.y - p.y, T.x - p.x);
    const ang = S.range ? a : p.aim;
    c.save();
    c.lineWidth = 1;
    if (S.range) {
      c.globalAlpha = 0.4;
      c.strokeStyle = '#fff';
      c.setLineDash([2, 5]);
      c.lineDashOffset = -G.time * 8;
      c.beginPath();
      c.arc(p.x, p.y, S.range, 0, TAU);
      c.stroke();
      c.setLineDash([]);
      c.globalAlpha = 0.35;
      c.strokeStyle = col;
      c.beginPath();
      c.moveTo(p.x, p.y - 3);
      c.lineTo(T.x, T.y);
      c.stroke();
    }
    const from = S.shape === 'line' || S.shape === 'cone';
    const sh = {
      shape: S.shape || 'circle',
      x: from ? p.x : T.x,
      y: from ? p.y : T.y,
      r: S.r || 12,
      len: S.len || 60,
      w: S.w || 14,
      arc: S.arc || 1,
      ang: from ? (I0(p) ? a0(p) : ang) : 0,
    };
    c.globalAlpha = 0.2 + 0.05 * Math.sin(G.time * 8);
    c.fillStyle = col;
    shapePath(c, sh);
    c.fill();
    c.globalAlpha = 0.95;
    c.strokeStyle = '#120d18';
    c.lineWidth = 3;
    shapePath(c, sh);
    c.stroke();
    c.lineWidth = 1;
    c.strokeStyle = col;
    shapePath(c, sh);
    c.stroke();
    const mark = (x, y, r) => {
      const q = Math.round(r + 2 + Math.sin(G.time * 8));
      for (const [i, j] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        const X = Math.round(x + i * q);
        const Y = Math.round(y + j * q);
        c.fillStyle = '#120d18';
        c.fillRect(X - 2, Y - 2, 5, 5);
        c.fillStyle = '#fff';
        c.fillRect(X - 1, Y - 1, 3, 1 + (j < 0 ? 0 : 0));
        c.fillRect(X + (i < 0 ? -1 : 1), Y - 1, 1, 3);
      }
    };
    c.globalAlpha = 1;
    if (T.e) mark(T.e.x, T.e.y, T.e.r + 3);
    if (!S.need) {
      for (const e of G.enemyList) {
        if (!(e.flags & 32) && !e.dead && e !== T.e && G.inStrike(sh, e.x, e.y, e.r)) {
          c.globalAlpha = 0.8;
          c.strokeStyle = '#fff';
          c.beginPath();
          c.ellipse(e.x, e.y + e.r * 0.6, e.r + 3, (e.r + 3) * 0.45, 0, 0, TAU);
          c.stroke();
        }
      }
    }
    c.restore();
  }
  const I0 = p => p.input && p.input.tx != null;
  const a0 = p => Math.atan2(p.input.ty - p.y, p.input.tx - p.x);
  /** body language every hero shares, layered over its own art: a squash before a cast and a stretch out of it, a lift and glow on an ultimate,
   *  a stretch along a dodge with dust at both ends, and a one-pixel kick back on each shot. Reads only replicated fields, so it plays the same everywhere. */
  const PV = {};
  function pose(p, x, y) {
    const v = PV[p.id] || (PV[p.id] = { px: x, py: y, d: false, cdf: 0, rec: 0, da: 0 });
    const now = G.time;
    const m = { ox: 0, oy: 0, sx: 1, sy: 1, rot: 0, glow: false };
    const dash = p.dashT > 0;
    const mx = x - v.px;
    const my = y - v.py;
    if (Math.abs(mx) + Math.abs(my) > 0.3) v.da = Math.atan2(my, mx);
    v.px = x;
    v.py = y;
    if (dash && !v.d) {
      v.dT = now;
      G.fx('dashkick', x, y, { a: v.da });
    } else if (!dash && v.d) G.fx('skid', x, y, { a: v.da });
    v.d = dash;
    if (dash) {
      const h = Math.abs(Math.cos(v.da)) > 0.6;
      const k = Math.min(1, (now - (v.dT || now)) / 0.05);
      m.sx = h ? 1 + 0.2 * k : 1 - 0.12 * k;
      m.sy = h ? 1 - 0.14 * k : 1 + 0.16 * k;
      m.rot = h ? Math.sign(Math.cos(v.da)) * 0.12 * k : 0;
      m.oy = -1;
    }
    if (p.local && p.cd && p.cd.fire > v.cdf + 0.01) v.rec = 0.07;
    if (p.cd) v.cdf = p.cd.fire;
    if (v.rec > 0 && !dash) {
      v.rec -= G.DT;
      m.ox -= Math.round(Math.cos(p.aim || 0));
      m.oy -= Math.round(Math.sin(p.aim || 0) * 0.6);
    }
    const C = v.cast;
    if (C && !dash) {
      const t = now - C.t;
      const L = C.u ? 0.55 : 0.26;
      if (t < L) {
        if (t < 0.07) {
          m.sx = 1.14;
          m.sy = 0.86;
        } else if (t < 0.16) {
          m.sx = 0.9;
          m.sy = 1.12;
          m.oy = -1;
        } else if (C.u) {
          const k = 1 - (t - 0.16) / (L - 0.16);
          m.oy = -Math.round(4 * k);
          m.glow = t < 0.3 && G.frame % 4 < 2;
        }
      } else {
        v.cast = null;
      }
    }
    return m;
  }
  function drawPlayer(c, p) {
    if (p.dead) return;
    const x = Math.round(p.x);
    const y = Math.round(p.y);
    if (p.downed) {
      drawCrawl(c, p, x, y);
      G.text(c, 'HELP!', x, y - 20 + Math.sin(G.time * 6), '#ff8a8a', 'c');
      if (p.reviveLocal > 0) {
        c.fillStyle = '#000';
        c.fillRect(x - 11, y - 11, 22, 4);
        c.fillStyle = '#7dff9a';
        c.fillRect(x - 10, y - 10, 20 * Math.min(1, p.reviveLocal / 2), 2);
      }
      return;
    }
    shadow(c, x, y + 1, 6);
    c.globalAlpha = p.stealth ? 0.35 : 1;
    if (G.players.length > 1) {
      c.strokeStyle = G.SLOT_COLS[p.slot];
      c.globalAlpha *= 0.8;
      c.beginPath();
      c.ellipse(x + 0.5, y + 1.5, 8, 3.5, 0, 0, TAU);
      c.stroke();
      c.globalAlpha = p.stealth ? 0.35 : 1;
    }
    if (!(p.iframes > 0 && p.dashT <= 0 && p.flash <= 0 && G.frame % 8 < 3)) {
      const m = pose(p, x, y);
      c.save();
      c.translate(x + m.ox, y + m.oy);
      if (m.rot) c.rotate(m.rot);
      c.scale(m.sx, m.sy);
      c.translate(-x, -y);
      drawPlayerSprite(c, p, x, y, { flash: p.flash > 0 || m.glow, dash: p.dashT > 0 });
      c.restore();
    }
    c.globalAlpha = 1;
    if (p.local && !p.stealth && G.settings && G.settings.hitbox !== false) {
      c.fillStyle = '#fff';
      c.fillRect(x - 1, y - 4, 2, 2);
    }
  }
  const body = (c, e, d, x, y, o) => {
    if (d.draw) {
      d.draw(c, e, o);
    } else {
      const a = d.anims && d.anims[e.anim];
      G.draw(
        c,
        a ? a.spr : d.sprite,
        a
          ? a.once
            ? Math.min(e.at * (a.fps || 8), G.sprites[a.spr].frames.length - 1)
            : e.at * (a.fps || 6)
          : e.t * (d.fps || 6),
        x,
        y,
        o,
      );
    }
  };
  /** a foe that dies flashes white for a blink, then comes apart in 3px pieces of its own art that hop, fall and bounce once */
  G.corpse = e => {
    const d = G.enemies[e.type];
    if (!d || d.boss || e.flags & 32 || G.parts.length > 420) return;
    const R = Math.ceil(e.r || 7);
    const W = R * 2 + 24;
    const H = R * 2 + 30;
    const cx = W / 2;
    const cy = H - R - 10;
    const snap = G.canvas(W, H);
    const q = snap.getContext('2d');
    const fl = e.flash;
    const fa = e.face;
    try {
      e.flash = 0;
      body(q, e, d, cx, cy, { flip: e.face < 0 });
    } catch (x) {
      return;
    } finally {
      e.flash = fl;
      e.face = fa;
    }
    const wh = G.tint(snap, '#ffffff', 1);
    const N = 3;
    const ch = [];
    const gy = e.y + (d.sh == null ? R * 0.7 : d.sh);
    const x0 = e.x - cx;
    const y0 = e.y - cy;
    const k = G.R;
    for (let ty = 0; ty < H; ty += N) {
      for (let tx = 0; tx < W; tx += N) {
        const dx = tx + 1.5 - cx;
        const dy = ty + 1.5 - cy;
        if (Math.abs(dx) > R + 9 || dy > R + 7 || dy < -R - 16) continue;
        const a = Math.atan2(dy - 6, dx);
        const sp = 40 + k.f() * 70;
        ch.push([
          tx,
          ty,
          Math.cos(a) * sp + k.range(-12, 12),
          Math.min(-10, Math.sin(a) * sp * 0.5) - 30 - k.f() * 70,
          k.range(0.6, 0.95),
        ]);
      }
    }
    for (const q of ch) {
      q[5] = x0 + q[0];
      q[6] = y0 + q[1];
      q[7] = gy + (q[1] - cy) * 0.25;
    }
    let lt = 0;
    // each piece lands on its own line near the feet, so the heap keeps a little depth

    G.part({
      x: e.x,
      y: e.y,
      life: 1.05,
      shape: 'fn',
      fn: (c, P) => {
        const t = P.t;
        const dt = Math.min(0.05, Math.max(0, t - lt));
        lt = t;
        if (t < 0.07) {
          c.drawImage(wh, Math.round(x0), Math.round(y0));
          return;
        }
        const g = 700;
        const T = t - 0.07;
        for (const q of ch) {
          if (T > q[4]) continue;
          if (!G.paused) {
            q[3] += g * dt;
            q[5] += q[2] * dt;
            q[6] += q[3] * dt;
            if (q[6] > q[7] && q[3] > 0) {
              q[6] = q[7];
              q[3] *= -0.3;
              q[2] *= 0.45;
            }
          }
          c.globalAlpha = T > q[4] - 0.15 ? (q[4] - T) / 0.15 : 1;
          c.drawImage(T < 0.05 ? wh : snap, q[0], q[1], N, N, Math.round(q[5]), Math.round(q[6]), N, N);
        }
        c.globalAlpha = 1;
      },
    });
  };
  function drawEnemy(c, e) {
    const d = G.enemies[e.type];
    const x = Math.round(e.x);
    const y = Math.round(e.y);
    const f = e.flags;
    if (e.spawnT > 0) {
      const k = 1 - e.spawnT / 0.7;
      c.globalAlpha = 0.7;
      G.pen(c).ell(x, y + 3, e.r * k + 3, (e.r * k + 3) * 0.4, d.color || '#c07aff');
      c.globalAlpha = 1;
      if (G.frame % 5 === 0) {
        G.part({ x: x + G.R.range(-e.r, e.r), y: y + 3, vy: -30, life: 0.4, col: d.color || '#c07aff' });
      }
      if (k < 0.5) return;
      c.globalAlpha = k;
    }
    if (f & 32 && !d.drawHidden) return;
    if (!d.noShadow) shadow(c, x, y + (d.sh == null ? e.r * 0.7 : d.sh), e.r);
    if (f & 1) {
      const col = ((e.elite && G.affixes[e.elite[0]]) || G.affixes[d.eliteCol] || {}).color || '#ffd84a';
      c.strokeStyle = col;
      c.globalAlpha *= 0.6 + 0.3 * Math.sin(G.time * 6);
      c.beginPath();
      c.ellipse(x + 0.5, y + e.r * 0.6, e.r + 5, (e.r + 5) * 0.5, 0, 0, TAU);
      c.stroke();
      c.globalAlpha = 1;
    }
    if (e.flash > 0 && !(G.time - e.fw < (d.boss ? 0.45 : 0.2))) e.fw = G.time; // rate-limited: steady fire must not white out the art
    const ht = G.time - e.fw;
    const o = { flash: ht < (d.boss ? 0.035 : 0.06), flip: e.face < 0 };
    let sq = 0;
    if (!d.boss && !d.heavy && !d.fly && ht < 0.12) sq = ht < 0.05 ? 0.14 : -0.06 * (1 - (ht - 0.05) / 0.07);
    const big = f & 1 && !d.boss ? 1.3 : 1; /* elites stand a size larger: they are small bosses */
    // struck: a quick squash, then a little stretch back, about the feet
    if (sq || big !== 1) {
      const fy = y + (d.sh == null ? e.r * 0.7 : d.sh);
      c.save();
      c.translate(x, fy);
      c.scale((1 + sq) * big, (1 - sq) * big);
      c.translate(-x, -fy);
    }
    try {
      body(c, e, d, x, y, o);
    } catch (x) {
      G.err('draw.' + e.type, x);
    }
    if (sq || big !== 1) c.restore();
    c.globalAlpha = 1;
    if (f & 2 && G.frame % 4 === 0) {
      G.part({
        x: x + G.R.range(-e.r, e.r),
        y: y + G.R.range(-e.r, e.r),
        vy: -30,
        life: 0.4,
        col: G.R.pick(['#ff9a3c', '#ffd84a']),
        size: 2,
      });
    }
    if (f & 128 && G.frame % 8 === 0) {
      G.part({ x: x + G.R.range(-e.r, e.r), y, vy: -18, life: 0.5, col: '#9be04a', size: 2 });
    }
    if (f & 4) {
      c.globalAlpha = 0.35;
      G.pen(c).ell(x, y, e.r, e.r, '#9fe6ff');
      c.globalAlpha = 1;
    }
    if (f & 8) {
      for (let i = 0; i < 3; i++) {
        const a = G.time * 5 + i * 2.1;
        G.dot(c, x + Math.cos(a) * e.r, y - e.r - 4 + Math.sin(a) * 2, 3, '#ffe97a');
      }
    }
    if (f & 64) G.text(c, 'v', x, y - e.r - 12, '#ff4a7a', 'c');
    if (!d.boss && !(f & 1) && e.hp < e.maxHp && e.hp > 0) {
      const w = Math.max(12, e.r * 2);
      c.fillStyle = '#0b0910';
      c.fillRect(x - w / 2 - 1, y - e.r - (d.barY || 8), w + 2, 3);
      c.fillStyle = f & 1 ? '#ffd84a' : '#ff5a5a';
      c.fillRect(x - w / 2, y - e.r - (d.barY || 8) + 1, Math.ceil((w * e.hp) / e.maxHp), 1);
    }
  }
  // ---------- strikes ----------
  const STY = {
    blast: '#ff7a4a',
    beam: '#ff5ad1',
    fire: '#ff8a2a',
    ice: '#8ae6ff',
    poison: '#9be04a',
    shock: '#ffe95a',
    holy: '#ffe9a8',
    void: '#a05aff',
    slash: '#ffffff',
    none: '#ffffff',
  };
  function shapePath(c, s, k = 1) {
    c.beginPath();
    if (s.shape === 'line') {
      const a = s.ang;
      c.save();
      c.translate(s.x, s.y);
      c.rotate(a);
      c.rect(0, (-s.w / 2) * k, s.len, s.w * k);
      c.restore();
    } else if (s.shape === 'rect') {
      c.save();
      c.translate(s.x, s.y);
      c.rotate(s.ang);
      c.rect(-s.len / 2, (-s.w / 2) * k, s.len, s.w * k);
      c.restore();
    } else if (s.shape === 'cone') {
      c.moveTo(s.x, s.y);
      c.arc(s.x, s.y, s.len * k, s.ang - s.arc / 2, s.ang + s.arc / 2);
      c.closePath();
    } else if (s.shape === 'ring') {
      c.arc(s.x, s.y, s.r, 0, TAU);
      c.arc(s.x, s.y, s.r2, 0, TAU, true);
    } else {
      c.arc(s.x, s.y, s.r * k, 0, TAU);
    }
  }
  // ---------- strike art: hits are painted once per size into a few pixel frames, then just played back ----------
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const SA = {};
  const SAN = 8;
  let saN = 0;
  const mixC = (a, b, k) => {
    const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
    const q = i =>
      Math.round(p(a, i) + (p(b, i) - p(a, i)) * k)
        .toString(16)
        .padStart(2, '0');
    return '#' + q(0) + q(1) + q(2);
  };
  const full = h => (h.length === 4 ? '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h);
  const hexC = h => typeof h === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(h);
  const rgbC = {};
  const rgbOf = h => rgbC[h] || (rgbC[h] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  /** a pixel buffer: put(i, j, '#rrggbb'), then done() hands back the canvas */
  function pixBuf(n) {
    const cv = G.canvas(n, n);
    const x = cv.getContext('2d');
    const im = x.createImageData(n, n);
    const D = im.data;
    return {
      cv,
      x,
      put(i, j, h) {
        if (i < 0 || j < 0 || i >= n || j >= n) return;
        const c = rgbOf(h);
        const k = (j * n + i) * 4;
        D[k] = c[0];
        D[k + 1] = c[1];
        D[k + 2] = c[2];
        D[k + 3] = 255;
      },
      done() {
        x.putImageData(im, 0, 0);
        return cv;
      },
    };
  }
  function artCache(k, mk) {
    if (SA[k]) return SA[k];
    if (++saN > 160) {
      for (const q in SA) delete SA[q];
      saN = 1;
    }
    return (SA[k] = mk());
  }
  /** a swing: a bright crescent sweeps across the arc and leaves a fading tail. Points along +x; rotate to s.ang. */
  function swingArt(len, arc, body) {
    len = Math.max(8, Math.round(len / 2) * 2);
    arc = Math.min(6.2832, Math.round(arc * 10) / 10);
    return artCache('sw' + len + '|' + arc + body, () => {
      const n = len * 2 + 4;
      const o = n / 2;
      const lt = mixC(body, '#ffffff', 0.55);
      const dk = mixC(body, '#0b0814', 0.35);
      const fr = [];
      return f => fr[f] || (fr[f] = paintSwing(f));
      function paintSwing(f) {
        const q = (f + 0.5) / SAN;
        const sw = 1 - Math.pow(1 - Math.min(1, q / 0.55), 2);
        const lead = -arc / 2 + arc * sw;
        const tail = Math.min(arc, Math.max(0.9, arc * 0.75));
        const fade = q > 0.55 ? 1 - (q - 0.55) / 0.45 : 1;
        const B = pixBuf(n);
        for (let j = 0; j < n; j++) {
          for (let i = 0; i < n; i++) {
            const dx = i + 0.5 - o;
            const dy = j + 0.5 - o;
            const d = Math.hypot(dx, dy);
            if (d > len || d < len * 0.3) continue;
            let a = Math.atan2(dy, dx);
            let u = lead - a;
            if (arc > 6.2) {
              u = ((u % 6.2832) + 6.2832) % 6.2832;
            } else if (a < -arc / 2 - 0.01 || a > arc / 2 + 0.01) continue;
            if (u < 0 || u > tail) continue;
            u /= tail;
            const inner = len - Math.max(2, len * (0.08 + 0.3 * (1 - u) * (1 - u))) * (0.4 + 0.6 * fade);
            if (d < inner) continue;
            const I = (1 - u) * fade;
            const edge = d > len - 1.2;
            let col = I > 0.85 ? '#ffffff' : I > 0.55 ? lt : I > 0.3 ? body : dk;
            if (I <= 0.3 && I * 50 < BAY[(j & 3) * 4 + (i & 3)]) continue;
            if (edge && I > 0.5) col = '#ffffff';
            B.put(i, j, col);
          }
        }
        return B.done();
      }
    });
  }
  /** a burst: white-hot core, a ring that runs out to the edge, a dithered wash and a few flecks flying off */
  function burstArt(r, col, style) {
    r = Math.max(6, Math.round(r / 2) * 2);
    return artCache('bu' + r + col + style, () => {
      const n = r * 2 + 10;
      const o = n / 2;
      const lt = mixC(col, '#ffffff', 0.6);
      const dk = mixC(col, '#0b0814', 0.4);
      const fr = [];
      const R = G.rng('burst' + r + style);
      const fl = Array.from({ length: Math.max(6, Math.round(r / 3)) }, () => [
        R.range(0, 6.2832),
        R.range(0.7, 1.1),
        R.f() < 0.5,
      ]);
      return f => fr[f] || (fr[f] = paintBurst(f));
      function paintBurst(f) {
        const q = (f + 0.5) / SAN;
        const e = 1 - Math.pow(1 - q, 2);
        const rr = r * (0.4 + 0.6 * e);
        const th = Math.max(1, Math.round(3.5 * (1 - q)));
        const core = r * 0.62 * (1 - q * 2.2);
        const B = pixBuf(n);
        for (let j = 0; j < n; j++) {
          for (let i = 0; i < n; i++) {
            const dx = i + 0.5 - o;
            const dy = j + 0.5 - o;
            const d = Math.hypot(dx, dy);
            const b = BAY[(j & 3) * 4 + (i & 3)];
            let c2 = null;
            if (d < core) {
              c2 = d < core * 0.6 ? '#ffffff' : lt;
            } else if (d <= rr && d > rr - th) {
              c2 = q < 0.3 ? '#ffffff' : q < 0.6 ? lt : col;
            } else if (d <= rr + 1 && d > rr && q < 0.7) {
              c2 = dk;
            } else if (d < rr - th && q < 0.5 && (1 - q * 2) * Math.pow(d / rr, 3) * 10 > b) c2 = q < 0.25 ? col : dk;
            if (c2) B.put(i, j, c2);
          }
        }
        for (const [a, k, big] of fl) {
          const D = r * k * (0.5 + e * 0.75) + 2;
          const X = Math.round(o + Math.cos(a) * D);
          const Y = Math.round(o + Math.sin(a) * D * (style === 'fire' ? 0.8 : 1) - (style === 'fire' ? q * 5 : 0));
          if (q > 0.85 && !big) continue;
          const fc = q < 0.35 ? '#ffffff' : style === 'ice' ? lt : col;
          if (style === 'ice' || style === 'shock') {
            const L = big ? 3 : 2;
            for (let t = 0; t < L; t++) {
              B.put(Math.round(X + Math.cos(a) * t), Math.round(Y + Math.sin(a) * t), fc);
            }
          } else {
            B.put(X, Y, fc);
            if (big) {
              B.put(X + 1, Y, fc);
              B.put(X, Y + 1, fc);
              B.put(X + 1, Y + 1, fc);
            }
          }
        }
        return B.done();
      }
    });
  }
  /** a warning: dithered wash, a denser wash that fills in from the middle as the blow nears, and a crisp rim on the exact edge */
  function warnArt(cone, R, arc, col) {
    R = Math.max(6, Math.round(R));
    arc = cone ? Math.round(arc * 20) / 20 : 6.2832;
    return artCache('wn' + (cone ? 'c' : 'o') + R + '|' + arc + col, () => {
      const n = R * 2 + 5;
      const o = n / 2;
      const rim = mixC(col, '#ffffff', 0.35);
      const fr = [];
      return f => fr[f] || (fr[f] = paint(f));
      function paint(f) {
        const k = f / 8;
        const B = pixBuf(n);
        for (let j = 0; j < n; j++) {
          for (let i = 0; i < n; i++) {
            const dx = i + 0.5 - o;
            const dy = j + 0.5 - o;
            const d = Math.hypot(dx, dy);
            if (d > R + 1.2) continue;
            if (cone) {
              const a = Math.atan2(dy, dx);
              const m = arc / 2 - Math.abs(a);
              if (m < -0.02) continue;
              if (d > R - 1.2 || (m * d < 1.1 && d > 3)) {
                if (d <= R + 0.2 || m * d < 1.1) B.put(i, j, rim);
                continue;
              }
            } else if (d > R - 1.2) {
              if (d <= R + 0.2) B.put(i, j, rim);
              continue;
            }
            const b = BAY[(j & 3) * 4 + (i & 3)];
            if (d < R * k ? b < 7 : b < 3) B.put(i, j, d < R * k && d > R * k - 1.5 ? rim : col);
          }
        }
        return B.done();
      }
    });
  }
  /** the same warning for a bar (line or rect): the dense wash widens from its middle line as the blow nears */
  function warnBar(len, w, col) {
    len = Math.max(4, Math.round(len));
    w = Math.max(3, Math.round(w));
    return artCache('wb' + len + '|' + w + col, () => {
      const H = w + 2;
      const rim = mixC(col, '#ffffff', 0.35);
      const fr = [];
      return f => fr[f] || (fr[f] = paint(f));
      function paint(f) {
        const k = f / 8;
        const cv = G.canvas(len + 2, H);
        const x = cv.getContext('2d');
        const im = x.createImageData(len + 2, H);
        const D = im.data;
        const put = (i, j, h) => {
          const c = rgbOf(h);
          const q = (j * (len + 2) + i) * 4;
          D[q] = c[0];
          D[q + 1] = c[1];
          D[q + 2] = c[2];
          D[q + 3] = 255;
        };
        const mid = H / 2;
        for (let j = 0; j < H; j++) {
          for (let i = 0; i < len + 2; i++) {
            if (j === 0 || j === H - 1 || i === 0 || i === len + 1) {
              put(i, j, rim);
              continue;
            }
            const b = BAY[(j & 3) * 4 + (i & 3)];
            const dd = Math.abs(j + 0.5 - mid);
            const inn = dd < (w / 2) * k;
            if (inn ? b < 7 : b < 3) put(i, j, inn && dd > (w / 2) * k - 1.2 ? rim : col);
          }
        }
        x.putImageData(im, 0, 0);
        return cv;
      }
    });
  }
  function drawStrikes(c, over) {
    for (const s of G.strikes) {
      if (s.style === 'none') continue;
      const col = s.color || STY[s.style] || '#fff';
      const enemy = s.team === 'e';
      if (s.t < s.delay) {
        if (over) continue;
        const k = s.t / s.delay;
        const R = s.shape === 'cone' ? s.len : s.r;
        if ((s.shape === 'circle' || s.shape === 'cone') && R <= 150) {
          const wc = enemy ? '#ff2a4a' : full(hexC(col) ? col : '#ffffff');
          const im = warnArt(s.shape === 'cone', R, s.arc || 0, wc)(Math.min(8, Math.floor(k * 8.99)));
          c.save();
          c.globalAlpha = enemy ? 0.8 + 0.18 * Math.sin(G.time * 24) : 0.5;
          c.translate(Math.round(s.x), Math.round(s.y));
          if (s.shape === 'cone') c.rotate(s.ang);
          c.drawImage(im, -im.width / 2, -im.height / 2);
          c.restore();
          continue;
        }
        if ((s.shape === 'line' || s.shape === 'rect') && s.len <= 400 && s.w <= 80) {
          const wc = enemy ? '#ff2a4a' : full(hexC(col) ? col : '#ffffff');
          const im = warnBar(s.len, s.w, wc)(Math.min(8, Math.floor(k * 8.99)));
          c.save();
          c.globalAlpha = enemy ? 0.8 + 0.18 * Math.sin(G.time * 24) : 0.5;
          c.translate(Math.round(s.x), Math.round(s.y));
          c.rotate(s.ang || 0);
          c.drawImage(im, s.shape === 'line' ? -1 : -im.width / 2, -im.height / 2);
          c.restore();
          continue;
        }
        c.save();
        c.globalAlpha = enemy ? 0.16 + 0.1 * Math.sin(G.time * 24) : 0.12;
        c.fillStyle = enemy ? '#ff2a4a' : col;
        shapePath(c, s);
        c.fill();
        c.globalAlpha = enemy ? 0.38 : 0.2;
        shapePath(c, s, k);
        if (s.shape !== 'ring') c.fill();
        c.globalAlpha = 0.9;
        c.strokeStyle = enemy ? '#ff5a6a' : col;
        shapePath(c, s);
        c.stroke();
        c.restore();
        continue;
      }
      const q = (s.t - s.delay) / s.active;
      const linger = s.active > 0.3;
      if (over === (linger && (s.shape === 'circle' || s.shape === 'ring' || s.shape === 'rect'))) {
        continue;
      }
      c.save();
      if (linger && over === false) {
        c.globalAlpha = 0.22 + 0.06 * Math.sin(G.time * 7);
        c.fillStyle = col;
        shapePath(c, s);
        c.fill();
        c.globalAlpha = 0.7 * Math.min(1, (1 - q) * 5);
        c.strokeStyle = col;
        c.setLineDash([4, 3]);
        c.lineDashOffset = -G.time * 12;
        shapePath(c, s);
        c.stroke();
        if (G.frame % 4 === 0) {
          const a = Math.random() * TAU;
          const R = (s.r || 14) * Math.sqrt(Math.random());
          G.part({ x: s.x + Math.cos(a) * R, y: s.y + Math.sin(a) * R, vy: -14, life: 0.5, col, size: 2 });
        }
      } else if (s.shape === 'line') {
        const fl = 0.85 + 0.15 * Math.sin(G.time * 60);
        const k = linger ? Math.min(1, (1 - q) * 6) * fl : 1 - q;
        c.fillStyle = col;
        c.globalAlpha = 0.55;
        shapePath(c, s, k);
        c.fill();
        c.fillStyle = '#fff';
        c.globalAlpha = 0.95;
        shapePath(c, s, k * 0.45);
        c.fill();
      } else if (s.style === 'slash' && (s.shape === 'cone' || s.shape === 'circle')) {
        const body = full(hexC(s.color) ? s.color : enemy ? '#ffb08a' : '#bfe4ff');
        const cone = s.shape === 'cone';
        const L = cone ? s.len : s.r;
        const z = 1;
        const im = swingArt(L / z, cone ? s.arc : 6.2832, body)(Math.min(SAN - 1, Math.floor(q * SAN)));
        c.translate(Math.round(s.x), Math.round(s.y));
        c.rotate(cone ? s.ang : (s.ang || 0) + (s.spin ? 0 : 1.57));
        c.drawImage(im, (-im.width * z) / 2, (-im.height * z) / 2, im.width * z, im.height * z);
      } else if (s.shape === 'circle' && hexC(col)) {
        const z = 1;
        const im = burstArt(s.r / z, full(col), s.style)(Math.min(SAN - 1, Math.floor(q * SAN)));
        c.drawImage(
          im,
          Math.round(s.x - (im.width * z) / 2),
          Math.round(s.y - (im.height * z) / 2),
          im.width * z,
          im.height * z,
        );
      } else {
        c.globalAlpha = (1 - q) * 0.8;
        c.fillStyle = s.style === 'slash' ? '#fff' : col;
        shapePath(c, s);
        c.fill();
      }
      c.restore();
    }
  }
  // ---------- bullets ----------
  function drawBullets(c, team) {
    const V = G.view;
    const x0 = G.cam.x - V.w / 2 - 16;
    const x1 = x0 + V.w + 32;
    const y0 = G.cam.y - V.h / 2 - 16;
    const y1 = y0 + V.h + 32;
    for (const b of G.bullets) {
      if (b.team !== team || (b.delay > 0 && b.hide) || b.x < x0 || b.x > x1 || b.y < y0 || b.y > y1) {
        continue;
      }
      const K = G.bulletKinds[b.k];
      if (!K) {
        c.fillStyle = team === 'e' ? '#ff4a7a' : '#8ff';
        c.fillRect((b.x - 2) | 0, (b.y - 2) | 0, 4, 4);
        continue;
      }
      if (K.trail && G.frame % 3 === 0 && G.parts.length < 500) {
        G.part({ x: b.x, y: b.y, life: 0.22, col: K.trail, size: 1 });
      }
      const rot = K.orient ? b.a : K.spin ? b.t * K.spin : 0;
      const o =
        rot || b.sx || (b.team === 'p' && b.life < 0.1)
          ? { rot, sx: b.sx || 1, alpha: b.team === 'p' && b.life < 0.1 ? b.life * 10 : null }
          : null;
      G.draw(c, K.sprite, b.t * (K.fps || 8), b.x, b.y, o);
    }
  }
  // ---------- frame ----------
  function camera(dt) {
    const L = G.locals();
    if (!L.length) {
      const r = G.camLock;
      if (r) {
        const k = 1 - Math.exp(-7 * dt);
        G.cam.x += (r.x - G.cam.x) * k;
        G.cam.y += (r.y - G.cam.y) * k;
      }
      return;
    }
    // spectator: net.js aims camLock
    let x = 0;
    let y = 0;
    let n = 0;
    for (const p of L) {
      if (!p.dead) {
        x += p.x;
        y += p.y;
        n++;
      }
    }
    if (!n) return;
    x /= n;
    y /= n;
    if (L.length === 1) {
      x += Math.cos(L[0].aim) * 18;
      y += Math.sin(L[0].aim) * 14;
    }
    const r = G.camLock;
    if (r) {
      x = r.x;
      y = r.y;
    }
    const k = 1 - Math.exp(-7 * dt);
    G.cam.x += (x - G.cam.x) * k;
    G.cam.y += (y - G.cam.y) * k;
    if (L.length > 1) {
      for (const p of L) {
        p.x = G.clamp(p.x, G.cam.x - G.view.w / 2 + 10, G.cam.x + G.view.w / 2 - 10);
        p.y = G.clamp(p.y, G.cam.y - G.view.h / 2 + 14, G.cam.y + G.view.h / 2 - 8);
      }
    }
  }
  G.render = (c, dt) => {
    const V = G.view;
    c.imageSmoothingEnabled = false;
    c.setTransform(1, 0, 0, 1, 0, 0);
    const f = G.floor;
    if (!f || G.state === 'menu' || G.state === 'lobby') {
      c.fillStyle = '#07060b';
      c.fillRect(0, 0, V.w, V.h);
      if (G.ui && G.ui.drawMenu) G.ui.drawMenu(c, dt);
      return;
    }
    const th = f.theme;
    if (!G.paused) {
      camera(dt);
      if (!f.fogged || Math.abs(G.frame - f.fogAt) > 3) {
        f.fogged = true;
        f.fogAt = G.frame;
        stepFog();
      }
      // by steps passed, never G.frame % 4: a screen drawing 30 a second sees only every other step and could miss each one, leaving the room black
      stepFade(dt);
    }
    const sh = G.cam.shake;
    const ox = Math.round(G.cam.x - V.w / 2 + (Math.random() - 0.5) * sh);
    const oy = Math.round(G.cam.y - V.h / 2 + (Math.random() - 0.5) * sh);
    G.cam.ox = ox;
    G.cam.oy = oy;
    c.fillStyle = th.void || '#07060b';
    c.fillRect(0, 0, V.w, V.h);
    c.save();
    c.translate(-ox, -oy);
    c.drawImage(bake, ox, oy, V.w, V.h, ox, oy, V.w, V.h);
    // animated tiles
    const X0 = Math.floor(ox / 16);
    const Y0 = Math.floor(oy / 16);
    const X1 = X0 + Math.ceil(V.w / 16) + 1;
    const Y1 = Y0 + Math.ceil(V.h / 16) + 1;
    const ts = th.tiles || {};
    const me = G.locals();
    const waysIn = me.length > 0 && me.every(p => !G.heldIn(p)); // from outside, a locked room's doors stand open with a shimmer across them: walk in to join
    for (let y = Y0; y < Y1; y++) {
      for (let x = X0; x < X1; x++) {
        const t = G.tile(x, y);
        if (t === T.HAZ || t === T.SPEC) {
          const m = f.meta[y * f.w + x];
          const n = t === T.HAZ ? ts.haz : ts.spec;
          if (th.drawTile && th.drawTile(c, x, y, t, m)) continue;
          const s = G.sprites[n];
          if (s) {
            const im =
              s.frames[Math.floor(G.time * (s.fps || 5) + (t === T.HAZ ? hsh(x, y) % 3 : 0)) % s.frames.length];
            if (t === T.SPEC && th.specDir && m) {
              c.save();
              c.translate(x * 16 + 8, y * 16 + 8);
              c.rotate((m * Math.PI) / 2);
              c.drawImage(im, -8, -8);
              c.restore();
            } else {
              c.drawImage(im, x * 16, y * 16);
            }
          }
        } else if (t === T.SHUT && waysIn) {
          c.fillStyle = '#ffb45a';
          for (let j = 0; j < 16; j += 4) {
            for (let i = 0; i < 16; i += 4) {
              const q = (i + j + Math.floor(G.time * 10)) % 16;
              if (q < 8) {
                c.globalAlpha = q < 4 ? 0.75 : 0.35;
                c.fillRect(x * 16 + i + ((j >> 2) & 1) * 2, y * 16 + j + 1, 1, 1);
              }
            }
          }
          c.globalAlpha = 1;
        } else if (t === T.SHUT) {
          const im = frame(ts.door || 'door_shut', 0);
          if (im) {
            c.drawImage(im, x * 16, y * 16);
          } else {
            c.fillStyle = '#6b4a2f';
            c.fillRect(x * 16, y * 16, 16, 16);
            c.fillStyle = '#c9a24a';
            c.fillRect(x * 16 + 2, y * 16 + 7, 12, 2);
          }
        }
      }
    }
    const inV = (x, y, m = 40) => x > ox - m && y > oy - m && x < ox + V.w + m && y < oy + V.h + m;
    if (th.drawUnder) {
      try {
        th.drawUnder(c);
      } catch (e) {
        G.err('drawUnder', e);
      }
    }
    for (const o of G.objs) {
      const d = G.objTypes[o.type];
      if (d && d.flat && inV(o.dx, o.dy)) {
        try {
          d.draw(c, o);
        } catch (e) {
          G.err('odraw.' + o.type, e);
        }
      }
    }
    drawStrikes(c, false);
    for (const p of G.locals()) {
      if (p.tgt) {
        try {
          drawTarget(c, p);
        } catch (e) {
          G.err('target', e);
        }
      }
    }
    const A = [];
    for (const o of G.objs) {
      const d = G.objTypes[o.type];
      if (d && !d.flat && !d.top && inV(o.dx, o.dy)) A.push([o.dy, 0, o]);
    }
    for (const e of G.enemyList) {
      if (inV(e.x, e.y, 80)) A.push([e.y + (G.enemies[e.type].zoff || 0), 1, e]);
    }
    for (const p of G.players) A.push([p.y, 2, p]);
    for (const m of G.minions) A.push([m.y, 3, m]);
    A.sort((a, b) => a[0] - b[0]);
    for (const [, k, o] of A) {
      c.save();
      try {
        if (k === 0) {
          G.objTypes[o.type].draw(c, o);
        } else if (k === 1) {
          drawEnemy(c, o);
        } else if (k === 2) {
          drawPlayer(c, o);
        } else {
          const d = G.minionTypes[o.type];
          if (d && d.draw) d.draw(c, o);
        }
      } catch (e) {
        G.err('draw', e);
      }
      c.restore();
    }
    drawBullets(c, 'p');
    for (const p of G.parts) {
      const k = p.t / p.life;
      if (p.shape === 'ring') {
        c.strokeStyle = p.col;
        c.globalAlpha = 1 - k;
        c.lineWidth = p.size || 1;
        c.beginPath();
        c.arc(p.x, p.y, G.lerp(p.r0, p.r1, 1 - (1 - k) * (1 - k)), 0, TAU);
        c.stroke();
        c.lineWidth = 1;
        c.globalAlpha = 1;
      } else if (p.shape === 'spr') {
        G.draw(c, p.spr, p.f || 0, p.x, p.y, { alpha: 1 - k, rot: p.rot || 0 });
      } else if (p.shape === 'fn') {
        c.save();
        p.fn(c, p);
        c.restore();
      } else {
        const s = p.size || 1;
        if (k > 0.7) c.globalAlpha = (1 - k) / 0.3;
        G.dot(c, p.x, p.y, s, p.col);
        c.globalAlpha = 1;
      }
    }
    // fog (1px per tile, scaled)
    c.drawImage(fog, X0, Y0, X1 - X0, Y1 - Y0, X0 * 16, Y0 * 16, (X1 - X0) * 16, (Y1 - Y0) * 16);
    c.restore();
    // lighting
    const dark = th.dark == null ? 0.45 : th.dark;
    if (dark > 0) {
      if (!light || light.width !== V.w || light.height !== V.h) {
        light = G.canvas(V.w, V.h);
        lx = light.getContext('2d');
      }
      lx.globalCompositeOperation = 'source-over';
      lx.clearRect(0, 0, V.w, V.h);
      lx.fillStyle = th.darkCol || '#05030c';
      lx.globalAlpha = dark;
      lx.fillRect(0, 0, V.w, V.h);
      lx.globalAlpha = 1;
      lx.globalCompositeOperation = 'destination-out';
      const L = (x, y, r) => {
        if (!inV(x, y, r)) return;
        const s = lightSpr(r);
        lx.drawImage(s, Math.round(x - ox - s.width / 2), Math.round(y - oy - s.height / 2));
      };
      for (const p of G.players) {
        if (!p.dead) L(p.x, p.y, th.sight || 120);
      }
      for (const o of G.objs) {
        const d = G.objTypes[o.type];
        const r = d && (typeof d.light === 'function' ? d.light(o) : d.light);
        if (r) L(o.dx, o.dy, r + (G.frame % 20 < 10 ? 0 : 2));
      }
      for (const e of G.enemyList) {
        const d = G.enemies[e.type];
        if (d.boss) {
          L(e.x, e.y, 90);
        } else if (d.light) L(e.x, e.y, d.light);
      }
      for (const s of G.strikes) {
        if (s.t > s.delay && s.style !== 'slash' && s.style !== 'none') L(s.x, s.y, (s.r || 20) + 16);
      }
      let n = 0;
      for (const b of G.bullets) {
        if (b.team === 'p' && n++ < 24) L(b.x, b.y, 16);
      }
      if (th.lights) {
        for (const q of th.lights()) L(q.x, q.y, q.r);
      }
      c.drawImage(light, 0, 0);
    }
    c.save();
    c.translate(-ox, -oy);
    for (const o of G.objs) {
      const d = G.objTypes[o.type];
      if (d && d.top && inV(o.dx, o.dy)) d.draw(c, o);
    }
    drawStrikes(c, true);
    drawBullets(c, 'e');
    if (th.drawOver) {
      try {
        th.drawOver(c, ox, oy);
      } catch (e) {
        G.err('drawOver', e);
      }
    }
    for (const f of G.floats) {
      c.globalAlpha = f.t > 0.5 ? (0.8 - f.t) / 0.3 : 1;
      G.text(
        c,
        f.s,
        Math.round(f.x),
        Math.round(f.y - 16 * Math.min(1, f.t * 2.5)) - (f.big ? 3 : 0) - (f.pop > 0 ? 1 : 0),
        f.pop > 0 ? '#fff' : f.col,
        'c',
        f.big ? 2 : 1,
      );
    }
    c.globalAlpha = 1;
    c.restore();
    if (G.ui && G.ui.drawHud) {
      try {
        G.ui.drawHud(c, dt);
      } catch (e) {
        G.err('hud', e);
      }
    }
  };
}
