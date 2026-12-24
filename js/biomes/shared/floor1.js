// Shared by the floor 1 biomes (Bonecrypt, Drowned Sewers, Rootbound Ruins): painting, moving hazards ("acts"), holds, brain helpers.
'use strict';
{
  const TAU = Math.PI * 2;
  const { sin, cos, abs, min, max, floor, PI } = Math;
  const PAD = 48;
  const INV = 16;
  const HID = 32;
  const COVER = 'bonecrypt_chair';
  const kit = (G.kits.floor1 = {});

  const ball = (px, x, y, rx, ry, [d, m, l, h]) => {
    px.ell(x, y, rx, ry, d);
    px.ell(x - rx * 0.1, y - ry * 0.12, rx * 0.84, ry * 0.84, m);
    if (l) px.ell(x - rx * 0.26, y - ry * 0.3, rx * 0.5, ry * 0.48, l);
    if (h) px(x - rx * 0.5, y - ry * 0.58, max(1, rx * 0.22), max(1, ry * 0.16), h);
  };
  const flat = { outline: false, ox: 0, oy: 0 };
  const tile = (name, n, fn, o) =>
    G.paint(name, 16, 16, n, (px, f, x) => fn(px, f, G.rng(name + f), x), { ...flat, ...o });
  const vary = (name, list) => {
    const s = G.sprites[name];
    s.frames = list.map(i => s.frames[i]);
    s.white = s.frames.map(() => null);
  };
  const speck = (px, R, n, cols) => {
    for (let i = 0; i < n; i++) px(R.i(0, 15), R.i(0, 15), 1, 1, R.pick(cols));
  };
  const hsh = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
  const enemyBullet = (id, w, h, n, fn, o) => {
    G.paint('bk_' + id, w, h, n, fn, { outline: '#1a0a14' });
    G.bulletKinds[id] = { sprite: 'bk_' + id, ...o };
  };
  const crackArt = (dark, lite) => px => {
    for (const [a, b, w, q] of [
      [7, 0, 1, 4],
      [8, 3, 1, 4],
      [6, 6, 2, 2],
      [5, 8, 1, 4],
      [4, 11, 1, 3],
      [9, 6, 3, 1],
      [12, 7, 1, 3],
      [13, 9, 1, 3],
      [8, 10, 1, 4],
    ]) {
      px(a, b, w, q, dark);
      px(a + w, b, 1, 1, lite);
    }
    px(6, 7, 3, 2, '#050308');
  };
  const decor = (name, art) =>
    art.map((fn, i) => {
      tile(name + '_dec' + i, 1, fn);
      return name + '_dec' + i;
    });
  // ground cover: noise-placed blobs drawn over plain floor so rooms read as places, not grids (3 sizes × 2)
  const cover = (name, cols, sp) => {
    const blob = (px, f, R, r, k, c) => {
      for (let i = 0; i < 8; i++) {
        const a = R.range(0, TAU);
        const d = R.range(0, r * 0.6);
        px.ell(15 + cos(a) * d, 15 + sin(a) * d, r * k, r * k * 0.8, c);
      }
    };
    G.paint(name + '0', 30, 30, 6, (px, f) => blob(px, f, G.rng(name + f), [7, 9, 12][f >> 1], 0.5, cols[0]), {
      outline: false,
      ox: 15,
      oy: 15,
    });
    G.paint(
      name + '1',
      30,
      30,
      6,
      (px, f) => {
        const R = G.rng(name + 'b' + f);
        const r = [4, 7, 10][f >> 1];
        if (cols[1]) blob(px, f, R, r, 0.42, cols[1]);
        if (cols[2]) {
          for (let i = 0; i < 3; i++) {
            px.ell(15 + R.range(-r, r) * 0.7, 15 + R.range(-r, r) * 0.6, 2.4, 1.6, cols[2]);
          }
        }
        for (let i = 0; i < 2 + (f >> 1); i++) {
          px(15 + R.range(-r, r) * 0.9, 15 + R.range(-r, r) * 0.8, 1, R.i(1, 2), R.pick(sp));
        }
      },
      { outline: false, ox: 15, oy: 15 },
    );
  };
  // King Bulgor

  // The Oakenhart: bark stag whose antlers carry the season
  const SEASON = [
    ['#28301c', '#434e2a', '#66703a', '#8e9252'],
    ['#3a2016', '#6a3a20', '#96562c', '#be8448'],
    ['#38465a', '#5e7488', '#92a8b4', '#c8d8dc'],
  ];
  const BARK = [
    ['#1e1814', '#362c24', '#54463a', '#7a6852'],
    ['#201612', '#3c2a20', '#5e4432', '#866248'],
    ['#1e2028', '#363c48', '#565e6a', '#848e98'],
  ];

  // ============================================================ props (dungeon scatters these)
  const breakable = (type, spr, cols, o = {}) => {
    G.objTypes[type] = {
      r: o.r || 6,
      solid: true,
      blockShot: true,
      light: o.light,
      draw: (c, ob) => G.draw(c, spr, o.fps ? ob.t * o.fps : ob.id, ob.dx, ob.dy),
      onShot(ob) {
        if (ob.dead) return;
        ob.dead = true;
        G.castFx('f1_bits', ob.x, ob.y - 3, { c: cols });
        G.castSfx(o.sfx || 'crumble', ob.x, ob.y);
        G.delObj(ob);
        if (G.dropLoot && G.R.chance(o.loot || 0.22)) {
          G.dropLoot(ob.x, ob.y, G.R.chance(0.12) ? { heart: 1 } : { gold: G.R.i(1, 3) });
        }
        if (o.brk) o.brk(ob);
      },
    };
  };
  const fixture = (type, spr, light, r = 6, fps = 6) => {
    G.objTypes[type] = { r, solid: true, light, draw: (c, ob) => G.draw(c, spr, ob.t * fps, ob.dx, ob.dy) };
  };
  G.fxTypes.f1_bits = (x, y, o) => G.burst(x, y, 14, o.c || ['#ccc', '#888'], 75, 0.6, { grav: 150 });

  // ============================================================ theme mechanics & ambience (visuals run on every machine)
  const inView = (x, y, m = 20) => abs(x - G.cam.x) < G.view.w / 2 + m && abs(y - G.cam.y) < G.view.h / 2 + m;
  const spotInView = () => {
    const x = G.cam.x + (Math.random() - 0.5) * G.view.w;
    const y = G.cam.y + (Math.random() - 0.5) * G.view.h;
    const tx = floor(x / 16);
    const ty = floor(y / 16);
    const f = G.floor;
    return G.walkable(G.tile(tx, ty)) && f.seen && f.seen[ty * f.w + tx] ? { x, y } : null;
  };
  kit.COV = null;
  let flats = new Set();
  let flatT = 0;
  kit.FIX = [];
  kit.LIT = [];
  kit.drips = [];
  let snares = new Map();
  const seenT = (x, y) => {
    const f = G.floor;
    return f.seen && f.seen[y * f.w + x];
  };
  const fixLights = r => () => {
    kit.LIT.length = 0;
    for (const q of kit.FIX) {
      if (seenT(q.x, q.y) && inView(q.x * 16, q.y * 16, r)) {
        kit.LIT.push(q.L || (q.L = { x: q.x * 16 + 8, y: q.y * 16 + 12, r }));
      }
    }
    return kit.LIT;
  };
  let covC = null;
  let covX = 0;
  let covY = 0;
  kit.covDirty = true;
  kit.flatKey = '';
  G.on('tile', () => {
    kit.covDirty = true;
  });
  const drawCover = (c, name) => {
    const f = G.floor;
    const vw = G.view.w + PAD * 2;
    const vh = G.view.h + PAD * 2;
    const L = Math.round(G.cam.x - vw / 2);
    const U = Math.round(G.cam.y - vh / 2);
    if (G.time - flatT > 0.5 || G.time < flatT) {
      flatT = G.time;
      const S = new Set();
      for (const o of G.objs) {
        const d = G.objTypes[o.type];
        if (d && d.flat) {
          for (let j = -1; j < 2; j++) {
            for (let i = -1; i < 2; i++) S.add((floor(o.y / 16) + j) * f.w + floor(o.x / 16) + i);
          }
        }
      }
      const k = [...S].join();
      if (k !== kit.flatKey) {
        kit.flatKey = k;
        flats = S;
        kit.covDirty = true;
      }
    }
    if (!covC || covC.width !== vw || covC.height !== vh) {
      covC = G.canvas(vw, vh);
      kit.covDirty = true;
    }
    if (kit.covDirty || abs(L - covX) > PAD - 12 || abs(U - covY) > PAD - 12) {
      kit.covDirty = false;
      covX = L;
      covY = U;
      const q = covC.getContext('2d');
      q.setTransform(1, 0, 0, 1, 0, 0);
      q.clearRect(0, 0, vw, vh);
      q.translate(-L, -U);
      const x0 = max(1, floor(L / 16) - 1);
      const y0 = max(1, floor(U / 16) - 1);
      const x1 = min(f.w - 1, x0 + vw / 16 + 3);
      const y1 = min(f.h - 1, y0 + vh / 16 + 3);
      for (let p = 0; p < 2; p++) {
        for (let y = y0; y < y1; y++) {
          for (let x = x0; x < x1; x++) {
            const i = y * f.w + x;
            const v = kit.COV[i];
            if (v && f.tiles[i] === T.FLOOR && !flats.has(i)) {
              const ok =
                f.tiles[i - 1] === T.FLOOR &&
                f.tiles[i + 1] === T.FLOOR &&
                f.tiles[i - f.w] === T.FLOOR &&
                f.tiles[i + f.w] === T.FLOOR;
              const h = hsh(x * 3, y * 5);
              G.draw(
                q,
                name + p,
                ok ? v - 1 : (v - 1) & 1,
                x * 16 + 8 + (ok ? (h % 9) - 4 : 0),
                y * 16 + 8 + (ok ? ((h >> 5) % 7) - 3 : 0),
              );
            }
          }
        }
      }
    }
    c.drawImage(covC, covX, covY);
  };
  const stillWall = q => q.g || G.tile(q.x, q.y) === T.WALL;
  // -- snare roots: touched → stirs .55s → snaps
  G.rpc.f1_snare = (x, y) => {
    snares.set(x + ',' + y, G.time);
    if (inView(x * 16, y * 16)) G.sfx('click', x * 16, y * 16);
  };
  const M = {};

  // ============================================================ AI toolkit
  const rm = e => {
    const r = e.room && e.room.w ? e.room : { x: floor(e.x / 16) - 10, y: floor(e.y / 16) - 7, w: 20, h: 14 };
    return {
      r,
      x0: r.x * 16,
      y0: r.y * 16,
      x1: (r.x + r.w) * 16,
      y1: (r.y + r.h) * 16,
      w: r.w * 16,
      h: r.h * 16,
      cx: (r.x + r.w / 2) * 16,
      cy: (r.y + r.h / 2) * 16,
    };
  };
  const keep = (e, x, y, m = 20) => {
    const q = rm(e);
    return { x: G.clamp(x, q.x0 + m, q.x1 - m), y: G.clamp(y, q.y0 + m, q.y1 - m) };
  };
  /** run fn(dt, t) every frame for s seconds (respects slow) */
  function* hold(s, fn) {
    let dt = G.DT;
    for (let t = 0; t < s; t += dt) {
      if (fn && fn(dt, t) === true) return;
      dt = (yield 0) || G.DT;
    }
  }
  const tgt = e => G.ai.target(e) || { x: e.x + 40, y: e.y + 20, vx: 0, vy: 0 };
  const others = (e, n = 4) =>
    G.alive()
      .slice()
      .sort((a, b) => G.dist(e.x, e.y, a.x, a.y) - G.dist(e.x, e.y, b.x, b.y))
      .slice(0, n);
  const lookAt = e => {
    e.face = tgt(e).x >= e.x ? 1 : -1;
  };
  const st = (e, o) => G.strike({ team: 'e', dmg: 1, src: G.enemies[e.type].name, ...o });
  const sh = (e, o) => G.shoot({ x: e.x, y: e.y, src: G.enemies[e.type].name, ...o });
  const pt = (e, n, o) => G.pat(n, { x: e.x, y: e.y, src: G.enemies[e.type].name, ...o });
  G.fxTypes.f1_ring = (x, y, o) => {
    G.part({
      x,
      y,
      shape: 'ring',
      r0: o.a || 4,
      r1: o.r || 30,
      life: o.l || 0.4,
      col: o.c || '#ffd45a',
      size: o.w || 1,
    });
  };
  G.fxTypes.f1_puff = (x, y, o) => {
    G.burst(x, y, o.n || 12, o.c || ['#7ad8cc', '#e0fff6'], o.s || 60, 0.5, { size: 2 });
  };
  /** boss barks */

  /** change many tiles with one message: list of [x,y] */
  G.rpc.f1_tiles = (l, t, m) => {
    for (const [x, y, q] of l) G.rpc.tile(x, y, t, q == null ? m : q);
  };
  const arena = {
    // boss-room tile changes that are always undone
    set(e, l, t) {
      const s = (e.data.tiles = e.data.tiles || {});
      l = l.filter(([x, y]) => G.tile(x, y) === T.FLOOR && G.roomAt(x * 16 + 8, y * 16 + 8) === e.room);
      for (const [x, y] of l) s[x + ',' + y] = 1;
      if (l.length) G.cast('f1_tiles', l, t, 0);
    },
    drop(e, l) {
      const s = e.data.tiles || {};
      l = l.filter(([x, y]) => s[x + ',' + y]);
      for (const [x, y] of l) delete s[x + ',' + y];
      if (l.length) G.cast('f1_tiles', l, T.FLOOR, 0);
      return l.length;
    },
    undo(e) {
      const l = Object.keys(e.data.tiles || {}).map(k => k.split(',').map(Number));
      if (l.length) G.cast('f1_tiles', l, T.FLOOR, 0);
      e.data.tiles = {};
    },
  };
  /** bullets that hover on a circle around (x,y), then fly inward. gap:[angle, half] */
  G.rpc.f1_cage = b => {
    const { n, R, gap, ...B } = b;
    for (let i = 0; i < n; i++) {
      const a = b.a + (i / n) * TAU;
      if (gap && abs(G.angDiff(gap[0], a)) < gap[1]) continue;
      const x = b.x + cos(a) * R;
      const y = b.y + sin(a) * R;
      if (!G.shootable(G.tileAt(x, y))) continue;
      G.rpc.shot('e', { ...B, x, y, a: a + PI });
    }
  };
  /** petal-curve ring: speed varies around the circle, so the ring opens as a flower */
  G.rpc.f1_flower = b => {
    const { n, pet, amp, ...B } = b;
    for (let i = 0; i < n; i++) {
      const q = (i / n) * TAU;
      G.rpc.shot('e', { ...B, a: b.a + q, s: b.s * (1 + amp * cos(pet * q)) });
    }
  };
  const special = (n, e, b) => {
    b = { src: G.enemies[e.type].name, dmg: 1, ...b };
    b.s *= G.scale().shotSpeed;
    for (const k in b) {
      if (typeof b[k] === 'number') b[k] = Math.round(b[k] * 1000) / 1000;
    }
    G.cast(n, b);
  };
  const kidsOf = e => G.enemyList.filter(k => k.parent === e.id && !k.dead);
  const wipeKids = e => {
    for (const k of kidsOf(e)) {
      G.castFx('f1_puff', k.x, k.y);
      G.killEnemy(k, 0, true);
    }
  };
  /** boss scaffolding: phases at hp fractions, smooth glide to e.data.tx/ty, attack bag without repeats */
  const bossDef = (id, d) => {
    const th = d.phases;
    G.enemies[id] = {
      floor: 1,
      boss: true,
      heavy: true,
      cost: 20,
      r: 20,
      fly: true,
      immune: ['slow'],
      ...d,
      init(e) {
        e.data.phase = 0;
        e.data.gs = d.speed || 40;
        e.flags |= INV;
        if (d.setup) d.setup(e);
      },
      think(e, dt) {
        const k = e.data;
        if (k.ready && k.phase < th.length && e.hp / e.maxHp < th[k.phase]) {
          k.phase++;
          k.bag = null;
          k.tx = null;
          k.stag = false;
          clearActs(e);
          if (d.reset) d.reset(e);
          e.flags = (e.flags & ~HID) | INV;
          G.clearBullets(e.x, e.y, 400);
          G.strikes.filter(s => s.team === 'e').forEach(s => G.stopStrike(s.sid));
          G.setBrain(e, trans(e));
          return;
        }
        if (d.tick) d.tick(e, dt);
        if (k.tx != null) {
          const D = G.dist(e.x, e.y, k.tx, k.ty);
          const sp = min(k.gs, D * 3) * dt;
          if (D > 1) {
            e.x += ((k.tx - e.x) / D) * sp;
            e.y += ((k.ty - e.y) / D) * sp;
          }
        }
      },
      *brain(e) {
        const k = e.data;
        if (!k.ready) {
          yield* d.intro(e);
          k.ready = true;
          e.flags &= ~INV;
        } else if (e.flags & INV) e.flags &= ~INV;
        for (;;) {
          if (!k.bag || !k.bag.length) {
            const all = d.attacks[k.phase];
            k.bag = G.R.shuffle(all);
            if (k.bag[0] === k.last && all.length > 1) k.bag.push(k.bag.shift());
          }
          const f = (k.last = k.bag.shift());
          yield* f(e, k.phase);
          G.setAnim(e, 0);
          if (d.prowl) {
            yield* d.prowl(e, d.rest[k.phase]);
          } else {
            yield d.rest[k.phase];
          }
        }
      },
      onHurt(e, dmg, pid, ang) {
        let v = d.onHurt ? d.onHurt(e, dmg, pid, ang) : undefined;
        if (v === undefined) v = dmg;
        e.data.gd = (e.data.gd || 0) + v;
        return e.data.stag ? v * 1.5 : v;
      },
      onDeath(e) {
        clearActs(e);
        arena.undo(e);
        wipeKids(e);
        if (d.fin) d.fin(e);
        G.clearBullets(e.x, e.y, 500);
      },
    };
    function* trans(e) {
      yield* d.trans(e, e.data.phase);
      e.flags &= ~INV;
    }
  };
  /** the counter pay-off: drop everything, reel for s seconds taking +50% damage. anim 20. returns false if not possible now.
   *  Never call from inside the boss's own brain — use tick/think/object handlers. */
  G.fxTypes.f1_stag = (x, y, o) => {
    G.burst(x, y, 34, [o.c || '#ffe97a', '#fff'], 150, 0.8, { size: 2 });
    G.part({ x, y, shape: 'ring', r0: 6, r1: 70, life: 0.5, col: '#fff', size: 3 });
    G.part({ x, y, shape: 'ring', r0: 2, r1: 46, life: 0.7, col: o.c || '#ffe97a', size: 2 });
    G.float(x, y - 44, 'STAGGERED', '#ffe97a', true);
    G.shake(7);
  };
  const stagger = (e, s = 3.2, c) => {
    const k = e.data;
    const d = G.enemies[e.type];
    if (!k.ready || k.stag || e.dead || (e.flags & INV && !(e.flags & HID))) return false;
    clearActs(e);
    if (d.reset) d.reset(e);
    k.stag = true;
    k.tx = null;
    e.flags &= ~(HID | INV);
    G.clearBullets(e.x, e.y, 400);
    G.strikes.filter(q => q.team === 'e').forEach(q => G.stopStrike(q.sid));
    G.setAnim(e, 20);
    G.castFx('f1_stag', e.x, e.y, { c });
    G.castSfx('bell', e.x, e.y);
    G.castSfx('shatter', e.x, e.y);
    if (G.stagger) G.stagger(e);
    G.setBrain(
      e,
      (function* () {
        yield s;
        k.stag = false;
        G.setAnim(e, 0);
        yield 0.4;
      })(),
    );
    return true;
  };
  const dizzy = (c, e, y, w = 14) => {
    for (let i = 0; i < 4; i++) {
      const a = e.t * 4 + (i * TAU) / 4;
      c.fillStyle = i & 1 ? '#fff' : '#ffe97a';
      G.dot(c, (e.x + cos(a) * w) | 0, (y + sin(a) * 4) | 0, 2);
    }
  };
  // who made a noise lately (shots or swings), host side
  const noise = {};
  let noiseT = -1;
  const listen = () => {
    if (noiseT === G.time) return;
    noiseT = G.time;
    for (const b of G.bullets) {
      if (b.team === 'p' && b.t < 0.1 && b.pid) noise[b.pid] = G.time;
    }
    for (const s of G.strikes) {
      if (s.team === 'p' && s.t < 0.1 && s.pid) noise[s.pid] = G.time;
    }
  };
  G.on('floor', () => {
    for (const k in noise) delete noise[k];
  });
  const goTo = (e, x, y, sp) => {
    const p = keep(e, x, y, 34);
    e.data.tx = p.x;
    e.data.ty = p.y;
    if (sp) e.data.gs = sp;
  };

  // ============================================================ BONECRYPT enemies
  const E = (id, d) => {
    G.enemies[id] = { floor: 1, ...d };
  };

  // ============================================================ SET PIECES — big moving hazards that run identically on every machine
  // Host casts one f1_act; each machine moves & draws it from its own clock and checks only its LOCAL players, so it hits exactly where it is drawn.
  // AK[kind] = {init(a), tick(a,dt), hit(a,p)->{dmg,ang,kb,grab}|falsy, push(a,p,dt), draw(c,a) under actors, over(c,a) above lighting}
  let ACTS = [];
  const AK = {};
  const HOLDS = {};
  const FREED = {};
  const SNAG = {};
  G.on('floor', () => {
    ACTS = [];
    for (const o of [HOLDS, FREED, SNAG]) {
      for (const k in o) delete o[k];
    }
  });
  G.rpc.f1_act = (k, id, b) => {
    const a = { ...b, k, id, t: 0 };
    if (AK[k].init) AK[k].init(a);
    ACTS.push(a);
    if (b.sfx) G.sfx(b.sfx, b.x, b.y);
  };
  G.rpc.f1_unact = id => {
    ACTS = ACTS.filter(a => a.id !== id && a.e !== id);
  };
  const act = (e, k, b) => {
    const id = 'a' + G.newId();
    const o = { e: e.id, src: G.enemies[e.type].name, dur: 1, dmg: 1 };
    for (const q in b) {
      const v = b[q];
      if (v !== undefined) o[q] = typeof v === 'number' ? Math.round(v * 100) / 100 : v;
    }
    G.cast('f1_act', k, id, o);
    return id;
  };
  const unact = id => G.cast('f1_unact', id);
  const clearActs = e => {
    G.cast('f1_unact', e.id);
    for (const pid in HOLDS) {
      if (HOLDS[pid].e === e.id || HOLDS[pid].b === e.id) G.cast('f1_free', HOLDS[pid].pid, 'cut');
    }
  };
  const segD = (px, py, x0, y0, x1, y1) => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const L = dx * dx + dy * dy || 1;
    const k = G.clamp(((px - x0) * dx + (py - y0) * dy) / L, 0, 1);
    return Math.hypot(px - x0 - dx * k, py - y0 - dy * k);
  };
  // ---- holds: a grabbed player. The owner's machine moves them; a dash always frees them; hurting the boss (host) frees them too.
  G.rpc.f1_hold = (pid, h) => {
    const p = G.player(pid);
    if (!p || p.downed || p.dead) return;
    HOLDS[pid] = { ...h, pid, t: 0, x0: p.x, y0: p.y };
    delete FREED[pid];
    G.sfx('hurt', p.x, p.y);
    if (p.local) {
      p.dashCdT = min(p.dashCdT, 0.35);
      G.shake(3);
    }
  };
  G.rpc.f1_free = (pid, why) => {
    const h = HOLDS[pid];
    if (!h) return;
    delete HOLDS[pid];
    FREED[pid] = why;
    const p = G.player(pid);
    if (!p) return;
    if (p.local && why !== 'end') p.iframes = max(p.iframes, 0.35);
    G.fx('f1_ring', p.x, p.y - 4, { r: 20, c: why === 'end' ? '#ff6a5a' : '#fff' });
  };
  G.rpc.f1_endhold = pid => {
    const h = HOLDS[pid];
    if (h) h.t = h.dur;
  };
  G.rpc.f1_snag = (id, pid) => {
    if (SNAG[id] == null) SNAG[id] = pid;
  };
  G.rpc.f1_free.guest = (a, pid) => a[0] === pid;
  G.rpc.f1_snag.guest = (a, pid) => a[1] === pid;
  G.rpc.f1_snare.guest = a => Number.isInteger(a[0]) && Number.isInteger(a[1]);
  const HP = {
    // where a held player is, by hold kind
    tongue: (h, b) => {
      const k = min(1, h.t / h.dur);
      const q = k * k * (3 - 2 * k);
      return [G.lerp(h.x0, b.x, q * 0.9), G.lerp(h.y0, b.y + 8, q * 0.9) + sin(h.t * 30) * 1.5];
    },
    mouth: (h, b) => [b.x + sin(h.t * 40) * 2, b.y + 6],
    bubble: (h, b) => [b.x, b.y + 4 + sin(h.t * 4) * 2],
    tape: h => {
      const k = min(1, h.t / h.dur);
      return [G.lerp(h.x0, h.x, k), G.lerp(h.y0, h.y, k) + sin(h.t * 34)];
    },
    coffin: h => [h.x + sin(h.t * 50) * 1.5, h.y],
    hand: (h, b) => [b.x, b.y + 6 + sin(h.t * 9) * 2],
  };
  function stepHolds(dt) {
    for (const k in HOLDS) {
      const h = HOLDS[k];
      const p = G.player(h.pid);
      const b = G.enemy(h.e);
      h.t += dt;
      if (!p || p.downed || p.dead || !b) {
        delete HOLDS[k];
        FREED[h.pid] = 'cut';
        continue;
      }
      if (G.isHost() && h.t > h.dur + 1.2) {
        G.cast('f1_free', h.pid, 'end');
        continue;
      }
      if (!p.local) continue;
      if (p.dashT > 0) {
        G.cast('f1_free', h.pid, 'dash');
        continue;
      }
      const [x, y] = HP[h.k](h, b);
      if (!G.blocked(x, y, 4, false)) {
        p.x = x;
        p.y = y;
      } else if (!G.blocked(x, p.y, 4, false)) {
        p.x = x;
      } else if (!G.blocked(p.x, y, 4, false)) p.y = y;
      p.vx = p.vy = 0;
      p.offT = 0;
      p.iframes = max(p.iframes, 0.05);
      if (h.t >= h.dur) {
        G.cast('f1_free', h.pid, 'end');
        if (h.dmg) {
          p.iframes = 0;
          G.damagePlayer(p, G.dmgOf(h.dmg), h.src || '', 0);
          const a = G.ang(b.x, b.y, p.x, p.y + 1);
          p.kbx = cos(a) * 200;
          p.kby = sin(a) * 200;
        }
      }
    }
  }
  /** host: hold a player and wait. Returns 'end' (it landed), 'dash' or 'cut'. thr = damage that frees them */
  function* grab(e, pid, h, thr = 30) {
    const k = e.data;
    k.gd = 0;
    G.cast('f1_hold', pid, { e: e.id, src: G.enemies[e.type].name, ...h });
    while (HOLDS[pid]) {
      if (k.gd > thr * G.scale().hp) {
        G.cast('f1_free', pid, 'cut');
        G.castSfx('crit', e.x, e.y);
      }
      yield 0;
    }
    return FREED[pid] || 'cut';
  }
  /** host: wait up to s seconds for an act to catch somebody */
  function* catchBy(id, s) {
    yield* hold(s, () => SNAG[id] != null);
    const p = SNAG[id];
    return p == null || HOLDS[p] ? null : p;
  }
  /** host: player shots crossing a segment count as hits on the boss's tongue/tape */
  const shotAt = (e, x0, y0, x1, y1) => {
    for (const b of G.bullets) {
      if (b.team === 'p' && !b.f1c && segD(b.x, b.y, x0, y0, x1, y1) < 9) {
        b.f1c = 1;
        e.data.gd = (e.data.gd || 0) + b.dmg;
      }
    }
  };
  function stepActs(dt) {
    let w = 0;
    const L = G.locals();
    for (const a of ACTS.slice()) {
      a.t += dt;
      const K = AK[a.k];
      if (K.tick) {
        try {
          K.tick(a, dt);
        } catch (x) {
          G.err('act.' + a.k, x);
          a.t = a.dur;
          continue;
        }
      } // its boss may be gone
      for (const p of L) {
        if (p.downed || p.dead || HOLDS[p.id]) continue;
        if (K.push && !(p.dashT > 0)) K.push(a, p, dt);
        if (!K.hit) continue;
        const early = p.dashT > 0.1;
        if (p.iframes > 0 && !(early && p.f1pf !== p.dashAng)) continue;
        const h = K.hit(a, p);
        if (!h) continue;
        if (p.dashT > 0) {
          p.f1pf = p.dashAng;
          p.dashCdT = Math.max(p.dashCdT * 0.45, p.iframes + 0.3);
          p.ult = min(100, p.ult + 5);
          G.castFx('perfect', p.x, p.y);
          G.sfx('perfect', p.x, p.y);
          G.hook(p, 'onPerfect');
          G.emit('perfect', p);
          continue;
        }
        if (h.grab) {
          if (!a.sn) {
            a.sn = 1;
            G.toHost('f1_snag', a.id, p.id);
          }
        } else if (a.dmg) {
          G.damagePlayer(p, G.dmgOf(a.dmg), a.src, h.ang || 0);
          if (h.kb) {
            p.kbx = cos(h.ang) * h.kb;
            p.kby = sin(h.ang) * h.kb;
          }
        }
      }
    }
    ACTS = ACTS.filter(a => a.t < a.dur);
    for (const p of L) {
      if (!(p.dashT > 0)) p.f1pf = null;
    }
  }
  /** tests/AI: would a body at p be hit by a prop `ahead` seconds from now? age: ignore props younger than this */
  (G.threats = G.threats || []).push((p, ahead, age) => {
    for (const a of ACTS) {
      const K = AK[a.k];
      if (!K.hit || a.t < age) continue;
      const t = a.t;
      a.t += ahead;
      let r = 0;
      try {
        r = a.t < a.dur && K.hit(a, p);
      } catch (x) {}
      a.t = t;
      if (r) return true;
    }
    return false;
  });
  const drawActs = c => {
    for (const a of ACTS) {
      if (AK[a.k].draw) {
        c.save();
        AK[a.k].draw(c, a);
        c.restore();
      }
    }
  };
  const overActs = c => {
    for (const a of ACTS) {
      if (AK[a.k].over) {
        c.save();
        AK[a.k].over(c, a);
        c.restore();
      }
    }
    for (const k in HOLDS) {
      const h = HOLDS[k];
      const p = G.player(h.pid);
      const b = G.enemy(h.e);
      if (p && b && HD[h.k]) {
        c.save();
        HD[h.k](c, h, p, b);
        c.restore();
      }
      if (p && p.local) {
        G.text(c, 'DASH!', Math.round(p.x), Math.round(p.y) - 34 + (G.frame % 16 < 8 ? 1 : 0), '#fff6a0', 'c');
      }
    }
  };
  /** lets a biome's ground rules (M) carry holds and moving hazards; once per biome, after M.<biome> is set */
  const carryActs = id => {
    const m = M[id];
    const u = m.update;
    const d = m.drawUnder;
    const o = m.drawOver;
    m.update = dt => {
      u(dt);
      stepHolds(dt);
      stepActs(dt);
    };
    m.drawUnder = c => {
      d(c);
      drawActs(c);
    };
    m.drawOver = (c, x, y) => {
      if (o) o(c, x, y);
      overActs(c);
    };
  };
  G.fxTypes.f1_quake = (x, y, o) => {
    G.shake(o.n || 7);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * TAU;
      G.part({
        x: x + cos(a) * 16,
        y: y + sin(a) * 8,
        vx: cos(a) * 110,
        vy: sin(a) * 60,
        life: 0.55,
        col: (o.c || ['#c8b89c', '#8a7a68'])[i & 1],
        size: 3,
        drag: 4,
      });
    }
  };
  G.fxTypes.f1_step = (x, y, o) => {
    for (let i = 0; i < 6; i++) {
      G.part({
        x: x + Math.random() * 20 - 10,
        y,
        vx: Math.random() * 50 - 25,
        vy: -8,
        life: 0.4,
        col: o.c || '#a89a88',
        size: 2,
        drag: 3,
      });
    }
  };
  const quake = (e, o = {}) => {
    G.castFx('f1_quake', e.x, e.y + 14, o);
    G.castSfx('stomp', e.x, e.y);
  };
  /** aiming lane: telegraph only */
  const lane = (e, a, len, w, delay, o = {}) =>
    st(e, { shape: 'line', x: e.x, y: e.y, ang: a, len, w, delay, active: 0.01, dmg: 0, style: 'slash', ...o });
  const runTo = function* (e, x, y, s, fn) {
    const x0 = e.x;
    const y0 = e.y;
    yield* hold(s, (dt, t) => {
      const k = min(1, (t + dt) / s);
      e.x = G.lerp(x0, x, k);
      e.y = G.lerp(y0, y, k);
      return fn && fn(dt, t);
    });
  };
  const sheltered = (x, y, p) =>
    G.objs.some(
      o =>
        o.type === COVER && segD(o.x, o.y, x, y, p.x, p.y) < 13 && G.dist(x, y, o.x, o.y) < G.dist(x, y, p.x, p.y) - 4,
    );
  const inGap = (a, q) => (a.gaps || []).some(g => abs(G.angDiff(g, q)) < a.gw);
  AK.wave = {
    hit(a, p) {
      const r = a.r0 + a.v * a.t;
      const dx = p.x - a.x;
      const dy = p.y - a.y;
      const d = Math.hypot(dx, dy);
      if (abs(d - r) > 6.5) return;
      const q = Math.atan2(dy, dx);
      if (inGap(a, q) || (a.cover && sheltered(a.x, a.y, p))) return;
      return { ang: q, kb: 90 };
    },
    draw(c, a) {
      const r = a.r0 + a.v * a.t;
      const n = Math.ceil((r * TAU) / 5);
      const f = min(1, (a.dur - a.t) * 5);
      const C = WAVE[a.skin || 0];
      c.globalAlpha = f;
      for (let i = 0; i < n; i++) {
        const q = (i / n) * TAU;
        if (inGap(a, q)) continue;
        const X = a.x + cos(q) * r;
        const Y = a.y + sin(q) * r;
        if (!inView(X, Y)) continue;
        const h = 2 + ((i * 7 + floor(a.t * 20)) % 3);
        c.fillStyle = '#0b0910';
        c.fillRect((X - 5) | 0, (Y - 5 - h) | 0, 9, 11 + h);
        c.fillStyle = C[0];
        c.fillRect((X - 4) | 0, (Y - 4 - h) | 0, 7, 9 + h);
      }
      for (let i = 0; i < n; i++) {
        const q = (i / n) * TAU;
        if (inGap(a, q)) continue;
        const X = a.x + cos(q) * r;
        const Y = a.y + sin(q) * r;
        if (!inView(X, Y)) continue;
        const h = 2 + ((i * 7 + floor(a.t * 20)) % 3);
        c.fillStyle = C[1];
        G.dot(c, (X - 3) | 0, (Y - 3 - h) | 0, 5);
        c.fillStyle = C[2];
        c.fillRect((X - 2) | 0, (Y - 3 - h) | 0, 3, 2);
      }
    },
  };
  const WAVE = [
    ['#2a8a94', '#7ae0dc', '#ffffff'],
    ['#8a3a9a', '#ff7ad0', '#fff0fa'],
    ['#8a5a2c', '#e8a84a', '#fff2b0'],
    ['#4a88b8', '#a8dcf4', '#ffffff'],
  ];
  const wave = (e, o) =>
    act(e, 'wave', {
      x: e.x,
      y: e.y + 8,
      r0: 30,
      v: 135,
      dur: 1.5,
      gw: 0.36,
      gaps: [0, 1, 2].map(i => G.r2((i * TAU) / 3 + G.R.range(0, TAU))),
      ...o,
    });
  /** body: the boss itself is the hazard while it charges */
  AK.body = {
    hit(a, p) {
      const e = G.enemy(a.e);
      if (!e || e.flags & HID) return;
      const d = G.dist(p.x, p.y, e.x, e.y + (a.oy || 6));
      if (d < a.r) return { ang: G.ang(e.x, e.y, p.x, p.y), kb: 170 };
    },
  };
  /** thrown/rolling round thing: optional flight (tf) from x,y to x1,y1, then rolls along a, bouncing inside box */
  AK.roller = {
    init(a) {
      a.gx = a.x;
      a.gy = a.y;
      a.vx = cos(a.a) * a.v;
      a.vy = sin(a.a) * a.v;
      a.rot = 0;
      a.tf = a.tf || 0;
    },
    tick(a, dt) {
      if (a.t < a.tf) {
        const k = a.t / a.tf;
        a.gx = G.lerp(a.x, a.x1, k);
        a.gy = G.lerp(a.y, a.y1, k);
        a.z = sin(k * PI) * 58 + (1 - k) * 34;
        a.rot += dt * 5;
        return;
      }
      if (!a.ld && a.tf) {
        a.ld = 1;
        G.fx('f1_quake', a.gx, a.gy, { n: 5 });
        G.sfx('stomp', a.gx, a.gy);
      }
      a.z = abs(sin(a.t * 9)) * 3;
      a.gx += a.vx * dt;
      a.gy += a.vy * dt;
      a.rot += (a.vx * dt) / 14 || (a.vy * dt) / 14;
      const [x0, y0, x1, y1] = a.box;
      const m = 15;
      for (const [k, v, lo, hi] of [
        ['gx', 'vx', x0 + m, x1 - m],
        ['gy', 'vy', y0 + m, y1 - m],
      ]) {
        if ((a[k] < lo && a[v] < 0) || (a[k] > hi && a[v] > 0)) {
          a[v] *= -1;
          a[k] = G.clamp(a[k], lo, hi);
          G.fx('dust', a.gx, a.gy);
          G.sfx('stomp', a.gx, a.gy);
        }
      }
      if (a.dur - a.t < dt * 1.5) {
        G.fx('rubble', a.gx, a.gy);
        G.sfx('crumble', a.gx, a.gy);
      }
    },
    hit(a, p) {
      if (a.t < a.tf) return;
      const d = G.dist(p.x, p.y, a.gx, a.gy);
      if (d < (a.t < a.tf + 0.12 && a.tf ? 27 : 15)) return { ang: G.ang(a.gx, a.gy, p.x, p.y), kb: 150 };
    },
    draw(c, a) {
      const p = G.pen(c);
      if (a.t < a.tf) {
        const k = a.t / a.tf;
        c.globalAlpha = 0.3 + 0.3 * k;
        p.ell(a.x1, a.y1, 27, 18, '#ff2a4a');
        c.globalAlpha = 1;
        c.strokeStyle = '#ff8a7a';
        c.beginPath();
        c.ellipse(a.x1, a.y1, 27, 18, 0, 0, TAU);
        c.stroke();
        p.ell(a.x1, a.y1, 27 * k, 18 * k, 'rgba(0,0,0,.45)');
      } else {
        p.ell(a.gx, a.gy + 9, 14, 5, 'rgba(0,0,0,.4)');
        c.globalAlpha = 0.55;
        for (let i = 1; i < 6; i++) {
          const X = a.gx + a.vx * i * 0.07;
          const Y = a.gy + a.vy * i * 0.07;
          p(X, Y + 6, 2, 2, '#ffd08a');
        }
        c.globalAlpha = 1;
      }
    },
    over(c, a) {
      G.draw(c, a.spr, 0, a.gx, a.gy - (a.z || 0), { rot: a.rot || 0.001 });
    },
  };
  const boxOf = e => {
    const q = rm(e);
    return [q.x0, q.y0, q.x1, q.y1];
  };
  /** tide: a wall crossing the whole room with holes. d 0..3 E S W N; gaps: positions across it */
  AK.tide = {
    front: a => {
      const [x0, y0, x1, y1] = a.box;
      const s = a.v * max(0, a.t - a.tw);
      return a.d === 0 ? x0 + s : a.d === 2 ? x1 - s : a.d === 1 ? y0 + s : y1 - s;
    },
    hit(a, p) {
      if (a.t < a.tw) return;
      const h = a.d % 2 === 0;
      const f = AK.tide.front(a);
      if (abs((h ? p.x : p.y) - f) > 9 || a.gaps.some(g => abs((h ? p.y : p.x) - g) < a.gw)) return;
      return { ang: (a.d * PI) / 2, kb: 190 };
    },
    draw(c, a) {
      const h = a.d % 2 === 0;
      const f = AK.tide.front(a);
      const [x0, y0, x1, y1] = a.box;
      const lo = h ? y0 : x0;
      const hi = h ? y1 : x1;
      const warm = a.t < a.tw;
      const dir = a.d < 2 ? 1 : -1;
      if (warm) {
        c.globalAlpha = 0.25 + 0.2 * sin(a.t * 20);
        c.fillStyle = '#ff2a4a';
        if (h) {
          c.fillRect(f - (dir < 0 ? 24 : 0), y0, 24, hi - lo);
        } else {
          c.fillRect(x0, f - (dir < 0 ? 24 : 0), hi - lo, 24);
        }
        c.globalAlpha = 1;
      }
      for (const g of a.gaps) {
        c.fillStyle = 'rgba(255,255,255,.13)';
        for (let i = 0; i < 5; i++) {
          const s = f + dir * (22 + i * 16 + ((a.t * 40) % 16));
          if (h) {
            c.fillRect(s, g - 4, 6, 1);
            c.fillRect(s, g + 4, 6, 1);
          } else {
            c.fillRect(g - 4, s, 1, 6);
            c.fillRect(g + 4, s, 1, 6);
          }
        }
      }
      for (let q = lo + 6; q < hi; q += 11) {
        if (a.gaps.some(g => abs(q - g) < a.gw + 3)) continue;
        const X = h ? f : q;
        const Y = h ? q : f;
        if (!inView(X, Y)) continue;
        if (a.skin === 1) {
          const k = floor(q);
          for (let i = 0; i < 5; i++) {
            const u = a.t * 7 + k + i * 1.9;
            G.draw(c, 'rootruin_bee', 2 + (((G.frame + i) >> 1) & 1), X + cos(u) * 7, Y + sin(u * 1.3) * 7, {
              sx: 1.4,
            });
          }
        } else {
          G.draw(c, 'sewers_crest', a.t * 9 + q * 0.3, X, Y, { rot: (a.d * PI) / 2 || 0.0001, alpha: warm ? 0.55 : 1 });
        }
      }
    },
  };
  /** log: a long trunk rolling across the floor */
  AK.log = {
    pos: a => a.y + a.v * max(0, a.t - a.tw),
    hit(a, p) {
      if (a.t < a.tw * 0.6) return;
      if (abs(p.x - a.x) < a.len / 2 && abs(p.y - AK.log.pos(a)) < 9) {
        return { ang: a.v > 0 ? PI / 2 : -PI / 2, kb: 190 };
      }
    },
    draw(c, a) {
      const y = AK.log.pos(a);
      const L = a.len;
      const x = a.x - L / 2;
      const p = G.pen(c);
      const s = floor((max(0, a.t - a.tw) * abs(a.v)) / 4);
      const j = a.t < a.tw ? sin(a.t * 50) : 0;
      p(x + 3, y + 7, L - 4, 6, 'rgba(0,0,0,.35)');
      p(x - 1, y - 10 + j, L + 2, 19, '#1a120a');
      p(x, y - 9 + j, L, 17, '#7a5230');
      p(x, y - 9 + j, L, 4, '#c08a50');
      p(x, y - 5 + j, L, 3, '#9a6a3c');
      p(x, y + 4 + j, L, 4, '#4c301c');
      for (let i = 0; i < L / 13; i++) {
        const yy = (((i * 5 + (a.v > 0 ? s : -s)) % 16) + 16) % 16;
        p(x + 6 + i * 13, y - 9 + yy + j, 7, 1, '#3c2414');
      }
      for (const X of [x - 3, x + L - 4]) {
        p.ell(X + 3.5, y - 0.5 + j, 5, 9.5, '#1a120a');
        p.ell(X + 3.5, y - 0.5 + j, 4, 8.5, '#e0b878');
        p.ell(X + 3.5, y - 0.5 + j, 2.6, 5, '#b0804a');
        p.ell(X + 3.5, y - 0.5 + j, 1.4, 2.4, '#e0b878');
      }
      if (abs(a.x - G.cam.x) < 400 && G.frame % 3 === 0) {
        G.part({ x: x + Math.random() * L, y: y + 6, vx: 0, vy: -10, life: 0.3, col: '#b09a78', size: 2 });
      }
    },
  };
  /** lash: tongue / tape / anchor chain shooting out along a. grab or hurt */
  AK.lash = {
    len(a) {
      const u = a.t - (a.tw || 0);
      if (u < 0) return 0;
      if (u < a.out) return (a.len * u) / a.out;
      if (u < a.out + a.stay) return a.len;
      return a.len * max(0, 1 - (u - a.out - a.stay) / a.back);
    },
    ang: a => a.a + (a.sw ? a.sw * G.clamp((a.t - (a.tw || 0) - a.out - 0.15) / (a.st || 1), 0, 1) : 0),
    hit(a, p) {
      const L = AK.lash.len(a);
      if (L < 6 || (a.once && a.t > (a.tw || 0) + a.out + 0.12)) return;
      const q = AK.lash.ang(a);
      const X = a.x + cos(q) * L;
      const Y = a.y + sin(q) * L;
      if (segD(p.x, p.y - 3, a.x, a.y, X, Y) < a.w || G.dist(p.x, p.y - 3, X, Y) < (a.head || a.w)) {
        return { grab: a.grab, ang: q, kb: 120 };
      }
    },
    draw(c, a) {
      if (a.t < (a.tw || 0) || a.sw) {
        const q = a.a + (a.sw || 0);
        const s = a.a;
        c.globalAlpha = 0.14 + 0.06 * sin(a.t * 14);
        c.fillStyle = '#ff2a4a';
        if (a.sw) {
          c.beginPath();
          c.moveTo(a.x, a.y);
          c.arc(a.x, a.y, a.len + 6, min(s, q), max(s, q));
          c.fill();
        }
      }
    },
    over(c, a) {
      const L = AK.lash.len(a);
      if (L > 3) {
        const q = AK.lash.ang(a);
        LASH[a.skin](c, a.x, a.y, a.x + cos(q) * L, a.y + sin(q) * L, q, a.t);
      }
    },
  };
  const tongueArt = (c, x, y, X, Y, q) => {
    const P = G.pen(c);
    P.line(x, y, X, Y, '#1a0a14', 11);
    P.line(x, y, X, Y, '#5a2e2c', 9);
    P.line(x, y - 1, X, Y - 1, '#7c443c', 7);
    P.line(x, y - 2, X, Y - 2, '#a06a52', 4);
    P.line(x, y - 3, X, Y - 3, '#c09880', 1);
    G.draw(c, 'sewers_tongue', 0, X, Y, { rot: q, sx: 1.25 });
  };
  const LASH = {
    tongue: tongueArt,
    tape: (c, x, y, X, Y) => kit.tapeLine(c, x, y, X, Y),
    anchor: (c, x, y, X, Y, q) => {
      kit.chain(c, x, y, X, Y);
      G.draw(c, 'sewers_anchor', 0, X, Y, { rot: q - PI / 2, sx: 1.3 });
    },
  };
  const HD = {
    tongue: (c, h, p, b) => {
      const y = b.y - 6;
      const q = G.ang(b.x, y, p.x, p.y - 4);
      tongueArt(c, b.x, y, p.x - cos(q) * 4, p.y - 4 - sin(q) * 4, q);
    },
    tape: (c, h, p, b) => {
      kit.tapeLine(c, b.x - 6, b.y - 14, p.x, p.y - 5);
      const P = G.pen(c);
      for (let i = 0; i < 3; i++) P(p.x - 7, p.y - 11 + i * 4, 14, 2, i & 1 ? '#a8894e' : '#8a6c3a');
    },
    bubble: (c, h, p) => {
      G.draw(c, 'sewers_bubble', (h.t * 5) & 1, p.x, p.y - 6, { sx: 1.5, alpha: 0.55 });
    },
    coffin: (c, h) => {
      const k = min(1, h.t / h.dur);
      G.draw(c, 'bonecrypt_ottocoffin', 0, h.x + (1 - k) * 22 * (sin(h.t * 6) > -2 ? 1 : 1), h.y - 6, {
        rot: (1 - k) * 0.5,
        alpha: 0.55 + k * 0.45,
      });
    },
    hand: (c, h, p, b) => kit.handBees(c, b.x, b.y, h.t, 1, 1),
  };
  /** ink-dark smoke that hides what is in it */
  AK.smoke = {
    over(c, a) {
      const f = min(1, a.t * 4, (a.dur - a.t) * 2);
      for (let i = 0; i < 12; i++) {
        const u = i * 2.4 + a.t * 0.5;
        const r = a.r * (0.2 + 0.7 * (((i * 37) % 10) / 10));
        c.globalAlpha = 0.82 * f;
        const x = a.x + cos(u) * r;
        const y = a.y - 10 + sin(u) * r * 0.8;
        const s = 9 + (i % 4) * 3;
        G.pen(c).disc(x, y, s, ['#6e6258', '#8a7c6e', '#a89a88'][i % 3]);
        G.pen(c).disc(x - 2, y - 3, s * 0.6, ['#8a7c6e', '#a89a88', '#cfc2ae'][i % 3]);
      }
      if (a.lit) {
        c.globalAlpha = f;
        G.glow(c, a.x + 12, a.y, 26, '#ff9a3c', 0.5 + 0.3 * sin(a.t * 12));
        G.pen(c)(a.x + 9, a.y - 2, 5, 6, '#ffe08a');
      }
    },
  };

  // ============================================================ SECOND BOSSES — shared bits
  /** jointed arm drawn live. w: thickness, hand colour */
  const FL = ['#fff', '#fff'];
  const ease = k => 1 - (1 - k) * (1 - k);
  const objsOf = e => (e.data.obs || []).map(G.obj).filter(Boolean);
  const dropObs = (e, c) => {
    for (const o of objsOf(e)) {
      G.castFx('f1_bits', o.x, o.y - 8, { c });
      G.delObj(o);
    }
    e.data.obs = [];
  };
  /** explicit bullet shape: pts [[dx,dy,angle],…] around x,y — one message */
  G.rpc.f1_shape = b => {
    const { pts, ...B } = b;
    for (const [dx, dy, a] of pts) {
      const x = b.x + dx;
      const y = b.y + dy;
      if (G.shootable(G.tileAt(x, y))) G.rpc.shot('e', { ...B, x, y, a });
    }
  };
  const shape = (e, pts, b) =>
    special('f1_shape', e, { ...b, pts: pts.map(p => p.map(v => Math.round(v * 100) / 100)) });

  // ============================================================ themes
  const tiles = (id, haz, spec) => ({
    floor: id + '_floor',
    wallTop: id + '_top',
    wallFace: id + '_face',
    pit: id + '_pit',
    low: id + '_low',
    crack: id + '_crack',
    door: id + '_door',
    haz,
    spec,
  });

  // used by the other files of this group
  Object.assign(kit, {
    carryActs,
    ball,
    tile,
    vary,
    speck,
    hsh,
    enemyBullet,
    crackArt,
    decor,
    cover,
    SEASON,
    breakable,
    fixture,
    inView,
    spotInView,
    snares,
    seenT,
    fixLights,
    drawCover,
    stillWall,
    M,
    rm,
    keep,
    hold,
    tgt,
    others,
    lookAt,
    st,
    sh,
    pt,
    arena,
    kidsOf,
    wipeKids,
    bossDef,
    stagger,
    dizzy,
    noise,
    listen,
    goTo,
    E,
    AK,
    HOLDS,
    act,
    unact,
    clearActs,
    segD,
    grab,
    catchBy,
    shotAt,
    quake,
    lane,
    runTo,
    wave,
    boxOf,
    ease,
    objsOf,
    dropObs,
    shape,
    tiles,
  });
}
