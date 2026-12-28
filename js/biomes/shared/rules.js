// Biome rules — the part all biomes share: objects you can use, the room controller, events, painting. Each biome's own rule is in js/biomes/<biome>/rules.js.
// G.biomes[themeId] = {rule, tip, items, layout, prep?, data?, start?, host?(o,dt), all?(o,dt) every machine, event?, under/over/veil draw, end?}. Only combat and elite rooms are touched.
// Generation (deterministic): dungeon.js calls G.biomePrep / G.biomeFurnish / G.biomeCheck / G.biomePopulate. Runtime: one replicated 'bm_ctl' object per live fight holds the shared state.
'use strict';
{
  const T = G.T;
  const TAU = Math.PI * 2;
  const PI = Math.PI;
  const { min, max, floor, round, abs, sin, cos, hypot } = Math;
  const kit = (G.kits.rules = {});

  const R = G.R;
  const DX = [1, 0, -1, 0];
  const DY = [0, 1, 0, -1];
  const B = (G.biomes = {});
  const NAMES = (G.biomeNames = {});
  const fightRoom = r => !!r && (r.type === 'combat' || r.type === 'elite');
  const live = r => fightRoom(r) && r.state === 'active';
  const cx = r => (r.x + r.w / 2) * 16;
  const cy = r => (r.y + r.h / 2) * 16;
  const near = (o, q, d) => abs(o.x - q.x) < d && abs(o.y - q.y) < d && G.dist(o.x, o.y, q.x, q.y) < d;
  const stand = (x, y) => {
    const t = G.tileAt(x, y);
    return t === T.FLOOR || t === T.SPEC;
  };
  const say = (t, c = '#ffe9a8') => G.cast('d_say', t, c);
  const sfx = (n, o) => G.castSfx(n, o.x, o.y);
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ============================================================ GENERATION
  const SPECS = {}; // object id -> {solid}: filled by def(); decides what must stay walkable around it
  const passT = t => t === T.FLOOR || t === T.SPEC;
  /** flood check: with every blocker (props, solids, everything that can ever become solid) in place, all safe floor is still one area */
  function whole(f, r, block) {
    const w = f.w;
    const ok = (x, y) =>
      x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h && passT(f.tiles[y * w + x]) && !block.has(y * w + x);
    let tot = 0;
    let s = -1;
    for (let y = r.y; y < r.y + r.h; y++) {
      for (let x = r.x; x < r.x + r.w; x++) {
        if (ok(x, y)) {
          tot++;
          s = y * w + x;
        }
      }
    }
    if (s < 0) return false;
    const seen = new Set([s]);
    const Q = [s];
    for (const k of Q) {
      for (let d = 0; d < 4; d++) {
        const x = (k % w) + DX[d];
        const y = floor(k / w) + DY[d];
        const q = y * w + x;
        if (!seen.has(q) && ok(x, y)) {
          seen.add(q);
          Q.push(q);
        }
      }
    }
    return Q.length === tot;
  }
  const cells = (it, w) => {
    const c = it.y * w + it.x;
    return it.t === 'thin'
      ? [-1, 0, 1].flatMap(j => [-1, 0, 1].map(i => c + i + j * w))
      : SPECS[it.t] && SPECS[it.t].solid
        ? [c]
        : [];
  };
  const doorNear = (r, x, y, m) => r.doors.some(d => abs(d.x + 0.5 - x) < m && abs(d.y + 0.5 - y) < m);
  /** tiles before the room is carved open: c is dungeon.js's little canvas */
  G.biomePrep = (c, r, id, R) => {
    const b = B[id];
    if (b && fightRoom(r) && b.prep) b.prep(c, r, R);
  };
  /** choose spots for the biome's objects: r.data.bm = [{t,x,y,s}] */
  G.biomeFurnish = (f, r, R) => {
    const b = B[f.theme.id];
    const L = (r.data.bm = []);
    const marks = r.data.marks || [];
    delete r.data.marks;
    if (!b || !fightRoom(r)) return;
    const w = f.w;
    const at = (x, y) => y * w + x;
    const t = (x, y) => f.tiles[at(x, y)];
    const block = new Set((r.data.props || []).map(p => at(p.x, p.y)));
    const mx = r.x + (r.w >> 1);
    const my = r.y + (r.h >> 1);
    const fits = (it, gap, open) => {
      const { x, y } = it;
      const thin = it.t === 'thin';
      const m = thin ? 2 : 1;
      if (x < r.x + m || y < r.y + m || x >= r.x + r.w - m || y >= r.y + r.h - m || doorNear(r, x, y, thin ? 6 : 5)) {
        return false;
      }
      const S = SPECS[it.t] || {};
      if (S.solid && abs(x - mx) < 2 && abs(y - my) < 2) return false;
      for (let j = -open; j <= open; j++) {
        for (let i = -open; i <= open; i++) {
          const q = t(x + i, y + j);
          if (i || j ? !passT(q) : q !== T.FLOOR) return false;
          if (block.has(at(x + i, y + j))) return false;
          if (thin && q !== T.FLOOR) return false;
        }
      }
      return !L.some(o => max(abs(o.x - x), abs(o.y - y)) < gap + (o.t === 'thin' || thin ? 1 : 0));
    };
    const put = its => {
      const add = its.flatMap(i => cells(i, w)).filter(k => !block.has(k));
      for (const k of add) block.add(k);
      if (add.length && !whole(f, r, block)) {
        for (const k of add) block.delete(k);
        return false;
      }
      L.push(...its);
      return true;
    };
    for (const m of marks) {
      const g = m
        .map(q => ({ t: q.t, x: r.x + q.x, y: r.y + q.y, s: q.s || {} }))
        .filter(q => t(q.x, q.y) === T.FLOOR && fits(q, 1, 0));
      if (g.length && (g.length === m.length || !m[0].all)) put(g);
    }
    for (const [id, lo, hi, o = {}] of b.items) {
      const want = R.i(lo, hi);
      const have = () => L.filter(q => q.t === id && !q.s.i).length;
      for (let k = 0; k < 90 && have() < want; k++) {
        const loose = k > 55;
        const gap = loose ? 2 : o.gap || 3;
        const open = loose || o.tight ? (id === 'thin' ? 1 : 0) : 1;
        const x = R.i(r.x + 1, r.x + r.w - 2);
        const y = R.i(r.y + 1, r.y + r.h - 2);
        const s = o.s ? o.s(R, r, x, y) : {};
        if (o.wall && t(x, y - 1) !== T.WALL) continue;
        if (o.line) {
          const v = R.chance(0.5);
          const n = o.line;
          const g = [];
          for (let i = 0; i < n; i++) {
            g.push({ t: id, x: x + (v ? 0 : i), y: y + (v ? i : 0), s: { ...s, i, v: v ? 1 : 0 } });
          }
          if (g.every(q => fits(q, gap, open))) {
            if (o.with) {
              const q = {
                t: o.with,
                x: x + (v ? (R.chance(0.5) ? 2 : -2) : 1),
                y: y + (v ? 1 : R.chance(0.5) ? 2 : -2),
                s: {},
              };
              if (!fits(q, 1, 0)) continue;
              g.push(q);
            }
            put(g);
          }
          continue;
        }
        if (o.pair) {
          const x2 = r.x + r.w - 1 - (x - r.x);
          const y2 = r.y + r.h - 1 - (y - r.y);
          const a = { t: id, x, y, s: { p: 0 } };
          const q = { t: id, x: x2, y: y2, s: { p: 1 } };
          if (hypot(x2 - x, y2 - y) > 8 && fits(a, gap, open) && fits(q, gap, open)) {
            put([a]);
            put([q]);
          }
          continue;
        }
        const it = { t: id, x, y, s };
        if (fits(it, gap, open)) put([it]);
      }
    }
    if (b.data) b.data(r, R, f);
  };
  /** for validateFloor */
  G.biomeCheck = f => {
    const E = [];
    for (const r of f.rooms) {
      const L = r.data.bm;
      if (!L || !L.length) continue;
      const S = new Set((r.data.props || []).map(p => p.y * f.w + p.x));
      for (const q of L) {
        if (doorNear(r, q.x, q.y, 3)) E.push('biome object at door');
        if (f.tiles[q.y * f.w + q.x] !== T.FLOOR) E.push('biome object off floor ' + q.t);
        for (const k of cells(q, f.w)) S.add(k);
      }
      if (!whole(f, r, S)) E.push('biome objects split ' + r.type);
    }
    return E;
  };
  G.biomePopulate = r => {
    for (const q of r.data.bm || []) G.addObj('bm_' + q.t, q.x * 16 + 8, q.y * 16 + 8, { ...q.s }, r);
  };
  /** a blob mask of floor tiles, for water and the like */
  function blobs(f, r, R, share, n) {
    const S = new Set();
    const want = r.w * r.h * share;
    for (let i = 0; i < 12 && (i < n || S.size < want * 0.6) && S.size < want; i++) {
      const x = R.i(r.x + 3, r.x + r.w - 4);
      const y = R.i(r.y + 3, r.y + r.h - 4);
      const a = R.i(3, 6);
      const b = R.i(2, 4);
      for (let v = -b; v <= b; v++) {
        for (let u = -a; u <= a; u++) {
          if ((u * u) / (a * a) + (v * v) / (b * b) <= 1.05) {
            const X = x + u;
            const Y = y + v;
            if (X > r.x && Y > r.y && X < r.x + r.w - 1 && Y < r.y + r.h - 1 && f.tiles[Y * f.w + X] === T.FLOOR) {
              S.add(Y * f.w + X);
            }
          }
        }
      }
    }
    return [...S];
  }

  // ============================================================ RUNTIME CORE (host unless said otherwise)
  let ctls = [];
  const ctlOf = r => r && ctls.find(o => o.room === r);
  const sx = r => r.h * 16;
  const W = r => r.w * 16;
  const foes = (r, fn) =>
    G.enemyList.filter(
      e => !e.dead && !(e.flags & 48) && !(e.spawnT > 0) && (e.room === r || G.inRoom(r, e.x, e.y)) && (!fn || fn(e)),
    );
  const folk = r => G.players.filter(p => !p.dead && !p.downed && G.inRoom(r, p.x, p.y));
  const ground = e => {
    const d = G.enemies[e.type];
    return !d.fly && !d.anchored;
  };
  const light = e => ground(e) && !G.enemies[e.type].heavy;
  G.rpc.bm_n = (x, y, v) => G.float(x, y, String(v), '#ffb45a');
  /** the room hurts a foe. d is authored for floor 1 solo */
  const hit = (e, d, o = {}) => {
    if (e.dead) return;
    const v = max(1, round(d * G.scale().hp));
    G.cast('bm_n', round(e.x), round(e.y - e.r - 4), v);
    G.rpc.dmg(e.id, v, o.kb || 0, o.a || 0, o.st ? { ...o.st } : 0, o.pid || 0);
  };
  /** one strike that is fair to both sides: players see the usual red telegraph, foes caught in it are hurt too. o: strike fields + foe (damage), st, kb, pid, el (element it carries), pal (friendly: never hurts players), fx */
  function blast(r, o) {
    const { foe = 0, st, kb = 0, pid = 0, el, pal, skip, every = 0.5, onFoe, ...s } = o;
    s.x = round(s.x);
    s.y = round(s.y);
    s.team = pal ? 'a' : 'e';
    if (pal) {
      delete s.dmg;
    } else if (s.dmg == null) s.dmg = 1;
    s.src = s.src || 'the scenery';
    if (kb && !pal) s.kb = min(200, kb);
    if (el) s.bmel = el;
    if (s.active > 0.3 && !s.tick) s.tick = 1;
    if (s.shape === 'line' && s.active > 0.3 && s.style === 'fire') {
      s.shape = 'rect';
      s.x = round(s.x + (cos(s.ang) * s.len) / 2);
      s.y = round(s.y + (sin(s.ang) * s.len) / 2);
    } // lingering fire lies on the floor, it is not a beam
    if (s.team === 'e') s.env = 1;
    const sid = G.strike(s);
    const D = r.data;
    const t0 = { ...s, ang: s.ang || 0 };
    (D.bmS = D.bmS || []).push(sid);
    if (D.bmS.length > 40) D.bmS.shift();
    if (foe || st || el || onFoe) {
      G.start(
        (function* () {
          yield s.delay || 0.02;
          let left = s.active || 0;
          do {
            if (!live(r) || (D.bmX && D.bmX.has(sid))) return;
            for (const e of foes(r, e => e !== skip && G.inStrike(t0, e.x, e.y, e.r))) {
              const a = s.shape === 'circle' || s.shape === 'ring' ? G.ang(s.x, s.y, e.x, e.y) : t0.ang;
              hit(e, foe || 0.1, { kb, a, st, pid });
              if (onFoe) onFoe(e);
            }
            left -= every;
            if (left > 0) yield every;
          } while (left > 0);
        })(),
      );
    }
    return sid;
  }
  const stopS = (r, sid) => {
    (r.data.bmX = r.data.bmX || new Set()).add(sid);
    G.stopStrike(sid);
  };
  /** many tiles in one message */
  G.rpc.bm_tiles = (L, t, m) => {
    const f = G.floor;
    if (!f) return;
    for (let i = 0; i < L.length; i++) {
      const k = L[i];
      if (k >= 0 && k < f.tiles.length) {
        G.rpc.tile(k % f.w, floor(k / f.w), t, Array.isArray(m) ? m[i] : m == null ? null : m);
      }
    }
  };
  function tiles(r, L, t, m) {
    if (!L.length) return;
    const f = G.floor;
    const S = (r.data.bmT = r.data.bmT || new Map());
    for (const k of L) {
      if (!S.has(k)) S.set(k, [f.tiles[k], f.meta[k]]);
    }
    G.cast('bm_tiles', L, t, m == null ? null : m);
  }
  function restore(r, L) {
    const S = r.data.bmT;
    if (!S) return;
    const by = {};
    for (const k of L || [...S.keys()]) {
      const v = S.get(k);
      if (!v) continue;
      S.delete(k);
      const q = v.join();
      (by[q] = by[q] || []).push(k);
    }
    for (const q in by) {
      const [t, m] = q.split(',').map(Number);
      G.cast('bm_tiles', by[q], t, m);
    }
  }
  const roomTiles = (r, t) => {
    const L = [];
    const f = G.floor;
    for (let y = r.y; y < r.y + r.h; y++) {
      for (let x = r.x; x < r.x + r.w; x++) {
        if (f.tiles[y * f.w + x] === t) L.push(y * f.w + x);
      }
    }
    return L;
  };
  const kx = k => (k % G.floor.w) * 16 + 8;
  const ky = k => floor(k / G.floor.w) * 16 + 8;
  const key = (x, y) => floor(y / 16) * G.floor.w + floor(x / 16);
  /** something fell through the floor: hurt it and put it back on land */
  const dunk = (r, e, d) => {
    hit(e, d, { st: { slow: 2 } });
    if (e.dead) return;
    const s = G.freeSpot(r, 0, min(8, e.r));
    G.castFx('bm_splash', e.x, e.y, { c: '#bfeaff' });
    let b = s;
    let bd = 1e9;
    for (let a = 0; a < 40; a++) {
      const D = 20 + a * 2;
      const X = e.x + cos(a * 1.3) * D;
      const Y = e.y + sin(a * 1.3) * D;
      if (G.inRoom(r, X, Y, 10) && !G.blocked(X, Y, 7, false) && D < bd) {
        bd = D;
        b = { x: X, y: Y };
      }
    }
    e.x = b.x;
    e.y = b.y;
  };
  // things done to a player run on that player's own machine
  G.rpc.bm_fling = (id, a, pow, inv, dx, dy) => {
    const p = G.player(id);
    if (!p || !p.local || p.downed || p.dead) return;
    p.kbx = cos(a) * pow + (dx || 0);
    p.kby = sin(a) * pow + (dy || 0);
    if (inv) p.iframes = max(p.iframes, inv);
  };
  G.rpc.bm_leap = (id, x, y, t) => {
    const p = G.player(id);
    if (!p || !p.local || p.downed || p.dead) return;
    p.slide = { x, y, t: t || 0.36 };
    p.iframes = max(p.iframes, (t || 0.36) + 0.15);
    p.dashT = 0;
  };
  G.rpc.bm_port = (id, x, y) => {
    const p = G.player(id);
    if (!p || !p.local || p.downed || p.dead) return;
    p.x = p.safeX = x;
    p.y = p.safeY = y;
    p.kbx = p.kby = 0;
    p.iframes = max(p.iframes, 0.3);
  };
  const fling = (p, a, pow, inv = 0) => G.toOwner(p, 'bm_fling', p.id, G.r2(a), pow, inv);
  /** nearest open floor along a ray, never past a wall */
  function ray(r, x, y, a, d, rad = 6) {
    let b = null;
    for (let q = 16; q <= d; q += 4) {
      const X = x + cos(a) * q;
      const Y = y + sin(a) * q;
      if (!G.inRoom(r, X, Y, 12) || G.tileAt(X, Y) === T.WALL) break;
      if (stand(X, Y) && !G.blocked(X, Y, rad, false)) b = { x: X, y: Y };
    }
    return b;
  }

  // ---------- elements: heroes' fire / ice / shock (and burning foes) touch the scenery
  kit.SRC = [];
  let srcT = 0;
  const elOf = (st, k, p) =>
    (st && st.burn) || /hot|fire|ember|flame/.test(k || '')
      ? 'fire'
      : (st && st.slow) || /ice|frost|cold/.test(k || '')
        ? 'ice'
        : /shock|volt|spark|tesla|zap/.test(k || '') || (st && st.stun && p && p.cls === 'tinker')
          ? 'shock'
          : null;
  function scan() {
    kit.SRC = [];
    for (const s of G.strikes) {
      if (s.t < s.delay) continue;
      const el =
        s.bmel ||
        (s.team === 'p' ? { fire: 'fire', ice: 'ice', shock: 'shock' }[s.style] || elOf(s.status, '', s.p) : null);
      if (el) kit.SRC.push({ el, s, pid: s.pid });
    }
    for (const b of G.bullets) {
      if (b.team === 'p' && kit.SRC.length < 90) {
        kit.SRC.push({ el: elOf(b.status, b.k, b.p) || 'shot', x: b.x, y: b.y, r: b.r + 2, pid: b.pid, a: b.a });
      }
    }
    for (const e of G.enemyList) {
      if (e.flags & 2) kit.SRC.push({ el: 'fire', x: e.x, y: e.y, r: e.r });
    }
  }
  /** element source touching a circle; 'shot' (any hero bullet) only when asked for */
  const touch = (x, y, rad, shot) =>
    kit.SRC.find(
      q => (q.el !== 'shot' || shot) && (q.s ? G.inStrike(q.s, x, y, rad) : hypot(q.x - x, q.y - y) < q.r + rad),
    );

  // ---------- shared behaviour for objects
  /** def(id, {nm, tip, r, solid, block, flat, light, verb, use:false?, go(o,{pid,ang,use,el}), cd, hp, brk(o), el(o,el,src), upd(o,dt) live rooms, all(o,dt) every machine, touch(o,p), draw(c,o,x,y,k)}) */
  function def(id, D) {
    const type = 'bm_' + id;
    const go = (o, a) => {
      if (!live(o.room) || o.s.cd || o.s.end) return;
      if (D.go(o, a) === false) return;
      if (D.cd) {
        o.cdT = D.cd;
        G.setObj(o, { cd: 1 });
      }
    };
    SPECS[id] = { solid: !!D.solid || !!D.may };
    NAMES[type] = { name: D.nm, tip: D.tip };
    const brk = o => {
      o.gone = 1;
      if (D.brk) D.brk(o);
      G.delObj(o);
    };
    G.objTypes[type] = {
      r: D.r || 8,
      solid: D.solid,
      blockShot: D.block,
      flat: !!D.flat,
      light: D.light,
      nm: D.nm,
      tip: D.tip,
      bmType: id,
      goNow: D.go && go,
      init(o) {
        o.gn = o.s.gn;
        o.kt = -9;
        if (D.init) D.init(o);
      },
      onState(o, q) {
        if (q.cd != null || q.k != null) o.kt = o.t;
        if (q.gn != null && q.gn !== o.gn) {
          o.gn = q.gn;
          o.gt = 0;
        }
        if (D.on) D.on(o, q);
      },
      tick(o, dt) {
        const g = o.s.g;
        if (g && o.gt != null && o.gt < g[4]) {
          o.gt += dt;
          const k = min(1, o.gt / g[4]);
          const e = o.s.ge ? k : 1 - (1 - k) * (1 - k);
          o.x = o.dx = G.lerp(g[0], g[2], e);
          o.y = o.dy = G.lerp(g[1], g[3], e);
        }
        if (D.all) D.all(o, dt);
      },
      update(o, dt) {
        if (o.gone) return;
        if (!live(o.room)) {
          if (D.temp && o.room && o.room.state === 'clear') G.delObj(o);
          return;
        }
        if (o.cdT > 0 && (o.cdT -= dt) <= 0) {
          G.setObj(o, { cd: 0 });
          if (D.ready) D.ready(o);
        }
        if (D.el && (G.frame + o.id) % 5 === 0) {
          const q = touch(o.x, o.y, D.er || D.r || 8, D.shotEl);
          if (q) D.el(o, q.el, q);
        }
        if (!o.gone && D.upd) D.upd(o, dt);
      },
      draw(c, o) {
        D.draw(c, o, round(o.dx), round(o.dy), o.t - o.kt);
      },
    };
    const t = G.objTypes[type];
    t.temp = D.temp;
    if (D.verb) {
      t.use = (o, p) => go(o, { pid: p.id, ang: G.ang(p.x, p.y, o.x, o.y), use: 1 });
      t.label = o =>
        live(o.room) && !o.s.cd && !o.s.end && (!D.when || D.when(o)) ? `${D.verb}|${D.nm}|${D.tip}` : false;
    }
    if (D.hp) {
      t.onShot = (o, dmg, ang, pid) => {
        if (o.gone) return;
        o.hp = (o.hp == null ? D.hp : o.hp) - 1;
        if (o.hp <= 0) return brk(o);
        if (D.go) {
          go(o, { pid, ang, dmg });
        } else {
          G.setObj(o, { k: (o.s.k || 0) + 1 });
          sfx('hit', o);
        }
      };
    } else if (D.go && D.shot !== false) {
      t.onShot = (o, dmg, ang, pid) => {
        const q = touch(o.x, o.y, (D.r || 8) + 6);
        const P = G.player(pid);
        go(o, { pid, ang, dmg, el: (q && q.el) || (P && P.cls === 'cinderwitch' && 'fire') });
      };
    }
    if (D.touch) {
      t.onTouch = (o, p) => {
        if (live(o.room) && !o.gone) D.touch(o, p);
      };
    }
    return t;
  }
  const glide = (o, x, y, t, s = {}) => {
    o.gT = t;
    G.setObj(o, { g: [round(o.x), round(o.y), round(x), round(y), G.r2(t)], gn: (o.s.gn || 0) + 1, ...s });
  };
  /** shoved things slide until something stops them, bowling over whoever is in the way */
  function slider(id, D) {
    const shove = (o, d, pid, far) => {
      if (o.gT > 0 || o.gone) return;
      let n = 0;
      const S = G.objs.filter(
        q =>
          q !== o &&
          q.room === o.room &&
          G.objTypes[q.type] &&
          (typeof G.objTypes[q.type].solid === 'function' ? G.objTypes[q.type].solid(q) : G.objTypes[q.type].solid),
      );
      const free = (x, y) => {
        for (const i of [-7, 7]) {
          for (const j of [-7, 7]) {
            if (!stand(x + i, y + j)) return false;
          }
        }
        return (
          G.inRoom(o.room, x, y, 9) &&
          !doorNear(o.room, x / 16, y / 16, 2.6) &&
          !S.some(q => abs(q.x - x) < 15 && abs(q.y - y) < 15)
        );
      };
      while (n < (far || 260) && free(o.x + DX[d] * (n + 4), o.y + DY[d] * (n + 4))) n += 4;
      if (n < 8) {
        if (!(o.nudge > G.time)) {
          o.nudge = G.time + 0.5;
          G.setObj(o, { k: (o.s.k || 0) + 1 });
          sfx('clink', o);
        }
        return;
      }
      o.seen = new Set();
      o.by = pid;
      o.dir = d;
      glide(o, o.x + DX[d] * n, o.y + DY[d] * n, max(0.25, n / (D.sp || 190)));
      sfx('push', o);
    };
    return def(id, {
      r: 8,
      solid: true,
      block: true,
      ...D,
      el: D.el,
      touch(o, p) {
        if (o.gT > 0) return;
        const dx = o.x - p.x;
        const dy = o.y - p.y;
        const d = abs(dx) > abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3;
        if (min(abs(dx), abs(dy)) > 9) return;
        if (o.pd !== d || o.pt < G.time - 0.12) o.p0 = G.time;
        o.pd = d;
        o.pt = G.time;
        if (p.dashT > 0 || (p.moving && G.time - o.p0 > 0.22)) shove(o, d, p.id);
      },
      go(o, a) {
        const d = ((round(a.ang / (PI / 2)) % 4) + 4) % 4;
        if ((o.jab = (o.jab || 0) + 1) % (D.jabs || 2) === 0) {
          shove(o, d, a.pid, D.jabFar || 80);
        } else {
          G.setObj(o, { k: (o.s.k || 0) + 1 });
        }
        return false;
      },
      hp: D.hp || 12,
      upd(o, dt) {
        if (o.gT > 0) {
          o.gT -= dt;
          for (const e of foes(o.room)) {
            if (!o.seen.has(e.id) && G.dist(e.x, e.y, o.x, o.y) < 11 + e.r) {
              o.seen.add(e.id);
              hit(e, D.dmg || 26, { kb: 220, a: (o.dir * PI) / 2, st: D.st || { stun: 0.5 }, pid: o.by });
              sfx('stomp', o);
              if (D.bump) D.bump(o, e);
            }
          }
          for (const p of folk(o.room)) {
            if (p.id !== o.by && near(p, o, 14)) {
              G.damagePlayer(p, 1, D.src || 'moving furniture', (o.dir * PI) / 2);
              fling(p, (o.dir * PI) / 2, 160);
            }
          }
          if (o.gT <= 0) {
            sfx('stomp', o);
            G.castFx('dust', o.x, o.y);
            if (D.stop) D.stop(o);
          }
        } else if (D.idle) D.idle(o, dt);
      },
    });
  }
  /** tall things that fall the way they are pushed. s.f = 1..4 once falling (dir+1) */
  function toppler(id, D) {
    return def(id, {
      solid: o => !o.s.f,
      may: 1,
      block: o => !o.s.f,
      verb: 'Shove',
      ...D,
      go(o, a) {
        if (o.s.f) return false;
        const d = ((round(a.ang / (PI / 2)) % 4) + 4) % 4;
        const len = D.len || 46;
        G.setObj(o, { f: d + 1 });
        sfx('crumble', o);
        const fire = a.el === 'fire';
        blast(o.room, {
          shape: 'line',
          x: o.x,
          y: o.y,
          ang: (d * PI) / 2,
          len,
          w: D.w || 22,
          delay: 0.7,
          dmg: 1,
          foe: D.dmg || 38,
          kb: 120,
          st: { stun: 1 },
          pid: a.pid,
          style: 'blast',
          color: D.col,
          sfx: 'stomp',
          src: D.src,
        });
        if (fire && D.burns) {
          blast(o.room, {
            shape: 'line',
            x: o.x,
            y: o.y,
            ang: (d * PI) / 2,
            len,
            w: D.w || 22,
            delay: 0.8,
            active: 3,
            dmg: 1,
            foe: 9,
            st: { burn: 2 },
            pid: a.pid,
            style: 'fire',
            el: 'fire',
            src: D.src,
          });
        }
      },
      on(o, q) {
        if (q.f) o.ft = o.t;
      },
      el: D.burns
        ? (o, el, q) => {
            if (el === 'fire' && !o.s.f) {
              G.objTypes['bm_' + id].goNow(o, {
                pid: q.pid,
                ang: q.a != null ? q.a : q.s ? G.ang(q.s.x, q.s.y, o.x, o.y) : 0,
                el,
              });
            }
          }
        : null,
      draw(c, o, x, y) {
        const f = o.s.f;
        const u = f ? min(1, (o.t - (o.ft == null ? -9 : o.ft)) / 0.72) : 0;
        const k = u * u;
        if (!f) {
          shade(c, x, y + 5, 9);
          return G.draw(c, D.spr, 0, x + (o.t - o.kt < 0.2 ? sin(o.t * 70) : 0), y);
        }
        const d = f - 1;
        if (d === 0 || d === 2) {
          G.draw(c, D.spr, k >= 1 ? 1 : 0, x, y + k * 4, { rot: ((d ? -1 : 1) * k * PI) / 2 });
        } else if (d === 1) {
          if (k < 0.5) {
            G.draw(c, D.spr, 0, x, y, { sy: 1 - k * 1.6 || 0.1 });
          } else {
            G.draw(c, D.spr, 1, x, y, { rot: PI, sy: min(1, k * 1.2) });
          }
        } else {
          G.draw(c, D.spr, k >= 1 ? 1 : 0, x, y - k * 6, { sy: 1 - k * 0.25 });
        }
        if (k >= 1 && G.frame % 40 === 0 && o.t - o.ft < 3) G.fx('dust', x, y);
      },
    });
  }
  /** things that hang overhead and drop when shot: s.d 0 up, 1 falling, 2 down */
  function dropper(id, D) {
    return def(id, {
      r: 8,
      block: true,
      ...D,
      go(o, a) {
        G.setObj(o, { d: 1 });
        sfx('click', o);
        o.dn = 0.7;
        o.pid = a.pid;
        o.hot = a.el;
        if (D.drop) {
          D.drop(o, a);
        } else {
          blast(o.room, {
            shape: 'circle',
            x: o.x,
            y: o.y,
            r: D.rad || 30,
            delay: 0.7,
            dmg: 1,
            foe: D.dmg || 44,
            kb: 100,
            st: D.st || { stun: 0.8 },
            pid: a.pid,
            style: D.style || 'blast',
            color: D.col,
            sfx: D.snd || 'shatter',
            el: D.elm,
            src: D.src,
          });
        }
      },
      ready(o) {
        G.setObj(o, { d: 0 });
      },
      on(o, q) {
        if (q.d != null) o.st = o.t;
        if (q.d === 0 && D.up) D.up(o);
      },
      upd(o, dt) {
        if (o.s.d === 1 && (o.dn -= dt) <= 0) {
          G.setObj(o, { d: 2 });
          if (D.land) D.land(o);
        }
      },
      draw(c, o, x, y) {
        const u = o.t - (o.st == null ? -9 : o.st);
        const H = D.h || 30;
        const z =
          o.s.d === 1 ? H * max(0, 1 - (u / 0.7) ** 3) : o.s.d === 2 ? 0 : H * min(1, u / 0.8 + (o.st == null ? 1 : 0));
        c.globalAlpha = 0.35;
        G.pen(c).ell(x, y + 3, 6 + 5 * (1 - z / H), 3, '#000');
        c.globalAlpha = 1;
        if (o.s.d !== 2 || D.stay) {
          if (D.chain && z > 2) {
            c.fillStyle = D.chain;
            for (let q = y - z - 60; q < y - z - (D.top || 8); q += 3) c.fillRect(x, q, 1, 2);
          }
          G.draw(c, D.spr, D.fps ? o.t * D.fps : 0, x + (o.s.d ? 0 : round(sin(o.t * 1.4 + o.id) * 1.2)), y - z);
        } else if (D.rub) G.draw(c, D.rub, 0, x, y, { alpha: min(1, 6 - u) || 0.01 });
      },
    });
  }
  const shade = (c, x, y, w) => {
    c.globalAlpha = 0.32;
    G.pen(c).ell(x, y, w, max(2, w * 0.35), '#000');
    c.globalAlpha = 1;
  };
  const ringD = (c, x, y, r, col, a = 0.7, dash = 1) => {
    c.save();
    c.globalAlpha = a;
    c.strokeStyle = col;
    if (dash) {
      c.setLineDash([4, 4]);
      c.lineDashOffset = -G.time * 8;
    }
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.stroke();
    c.restore();
  };
  const disc = (c, x, y, r, col, a) => {
    c.globalAlpha = a;
    G.pen(c).ell(x, y, r, r, col);
    c.globalAlpha = 1;
  };
  const dial = (c, o, x, y, cd, col = '#fff') => {
    if (!o.s.cd) return;
    const k = min(1, (o.t - o.kt) / cd);
    c.fillStyle = '#0b0910';
    c.fillRect(x - 8, y, 16, 3);
    c.fillStyle = col;
    c.fillRect(x - 7, y + 1, round(14 * k), 1);
  };
  const twinkle = (c, o, x, y) => {
    if (!o.s.cd && (G.frame + o.id * 13) % 80 < 7) {
      c.fillStyle = '#fff';
      c.fillRect(x - 1, y - 2, 1, 3);
      c.fillRect(x - 2, y - 1, 3, 1);
    }
  };
  Object.assign(G.fxTypes, {
    bm_splash: (x, y, o) => {
      G.burst(x, y, 14, [o.c || '#9fe6f0', '#fff'], 70, 0.5, { grav: 140 });
      G.part({ x, y, shape: 'ring', r0: 3, r1: o.r || 20, life: 0.35, col: o.c || '#9fe6f0', size: 2 });
    },
    bm_ring: (x, y, o) =>
      G.part({ x, y, shape: 'ring', r0: o.a || 4, r1: o.r || 60, life: o.l || 0.5, col: o.c || '#fff', size: 2 }),
    bm_puff: (x, y, o) =>
      G.burst(x, y, o.n || 14, o.c || ['#fff', '#aaa'], o.s || 45, o.l || 0.7, { size: 2, drag: 2 }),
  });

  // ============================================================ THE ROOM CONTROLLER
  G.objTypes.bm_ctl = {
    r: 1,
    top: true,
    init(o) {
      ctls = ctls.filter(q => q.room !== o.room);
      ctls.push(o);
      o.st = {};
    },
    onState(o, q) {
      for (const k in q) o.st[k] = o.t;
    },
    tick(o, dt) {
      o.dx = G.cam.x;
      o.dy = G.cam.y;
      const b = B[G.floor.theme.id];
      if (b && b.all && live(o.room)) b.all(o, dt);
    },
    update(o, dt) {
      const b = B[G.floor.theme.id];
      if (!b) return;
      if (!live(o.room)) {
        G.delObj(o);
        return;
      }
      if (b.host) b.host(o, dt);
      if (!b.event || o.busy) return;
      if (!foes(o.room).length) return;
      if ((o.ev = (o.ev == null ? R.range(9, 14) : o.ev) - dt) > 0) return;
      const v = o.room.data.variant;
      o.ev = R.range(20, 28) * (v === 'dark' || v === 'survive' || v === 'bombard' ? 1.6 : 1);
      o.busy = 1;
      if (b.warn) say(b.warn, b.col);
      sfx(b.snd || 'bell', { x: cx(o.room), y: cy(o.room) });
      G.start(
        (function* () {
          try {
            yield* b.event(o, o.room);
          } finally {
            o.busy = 0;
          }
        })(),
      );
    },
    draw(c, o) {
      const b = B[G.floor.theme.id];
      if (b && b.veil) b.veil(c, o, o.room);
    },
  };
  const since = (o, k) => o.t - (o.st[k] == null ? -9 : o.st[k]);
  const wait = function* (r, t) {
    for (; t > 0 && live(r); t -= 0.1) yield 0.1;
    return live(r);
  };
  G.on('floor', () => {
    ctls = [];
    flingT.clear();
  });
  const flingT = new Map();
  const again = (k, s) => {
    if (flingT.get(k) > G.time) return false;
    flingT.set(k, G.time + s);
    return true;
  };
  G.on('roomLock', r => {
    if (!fightRoom(r)) return;
    const b = B[G.floor.theme.id];
    if (!b) return;
    if (G.isHost()) {
      const o = G.addObj('bm_ctl', cx(r), cy(r), { ...(b.start ? b.start(r) : {}) }, r);
      if (o && b.begin) b.begin(o, r);
    }
    const S = G.save && G.save.seen;
    if (S && !((S['bmr_' + G.floor.theme.id] || 0) >= 2)) {
      S['bmr_' + G.floor.theme.id] = (S['bmr_' + G.floor.theme.id] || 0) + 1;
      if (G.persist) G.persist();
      if (G.ui && G.ui.toast) G.ui.toast(b.rule, { desc: b.tip, life: 5, col: b.col });
    }
  });
  G.on('roomClear', r => {
    if (!fightRoom(r) || !G.isHost()) return;
    const b = B[G.floor.theme.id];
    if (!b) return;
    const o = ctlOf(r);
    if (b.end) b.end(o, r);
    restore(r);
    for (const s of r.data.bmS || []) G.stopStrike(s);
    r.data.bmS = [];
    for (const q of G.objs.slice()) {
      if (q.room === r) {
        const t = G.objTypes[q.type];
        if (q.type === 'bm_ctl' || t.temp) G.delObj(q);
      }
    }
  });
  // ---------- first-meeting tags: name and one line over the nearest unfamiliar object
  let tag = null;
  let tagT = 0;
  function hints(dt) {
    const L = G.locals()[0];
    tagT -= dt;
    if (tagT > 0) return;
    tagT = 0.2;
    tag = null;
    if (!L || L.downed || !G.save || !G.save.seen) return;
    const r = G.roomAt(L.x, L.y);
    if (!live(r)) return;
    let bd = 52;
    for (const o of G.objs) {
      const t = G.objTypes[o.type];
      if (!t || !t.bmType || !t.tip || o.room !== r || (G.save.seen[o.type] || 0) >= 15) continue;
      const d = G.dist(o.x, o.y, L.x, L.y);
      if (d < bd) {
        bd = d;
        tag = o;
      }
    }
    if (tag && L.near !== tag) {
      const n = (G.save.seen[tag.type] = (G.save.seen[tag.type] || 0) + 1);
      if (n === 15 && G.persist) G.persist();
    } else if (tag && L.near === tag) tag = null;
  }
  function drawTag(c) {
    const o = tag;
    if (!o || !G.obj(o.id)) return;
    const t = G.objTypes[o.type];
    const ls = G.textWrap ? G.textWrap(t.tip, 130) : [t.tip];
    const x = round(o.dx);
    const h = 11 + ls.length * 9;
    const y = round(o.dy) - 30 - h;
    const w = max(G.textW ? G.textW(t.nm) : 50, ...ls.map(s => (G.textW ? G.textW(s) : 100))) + 8;
    c.globalAlpha = 0.82;
    c.fillStyle = '#120d18';
    c.fillRect(x - (w >> 1), y, w, h + 2);
    c.globalAlpha = 1;
    c.fillStyle = '#ffd86a';
    c.fillRect(x - (w >> 1), y, w, 1);
    c.fillRect(x, y + h + 2, 1, 4);
    G.text(c, t.nm, x, y + 3, '#ffd86a', 'c');
    ls.forEach((s, i) => G.text(c, s, x, y + 12 + i * 9, '#efe6d8', 'c'));
  }
  // ---------- hook the themes: rule logic after theme.update, art under actors and over the dark
  for (const id of [
    'bonecrypt',
    'sewers',
    'rootruin',
    'foundry',
    'fungal',
    'library',
    'frost',
    'forge',
    'sands',
    'void',
    'crimson',
    'crystal',
    'abyss',
    'storm',
    'carnival',
    'unmade',
    'museum',
    'court',
  ]) {
    G.on('boot', () => {
      const th = G.themes[id];
      if (!th || th.bmHook) return;
      th.bmHook = 1;
      const { update, drawUnder, drawOver } = th;
      const b = () => B[id];
      th.update = dt => {
        if (update) update.call(th, dt);
        if (G.isHost() && ctls.length && --srcT < 0) {
          srcT = 4;
          scan();
        }
        hints(dt);
      };
      th.drawUnder = c => {
        if (drawUnder) drawUnder.call(th, c);
        for (const o of ctls) {
          if (live(o.room) && b() && b().under) {
            c.save();
            b().under(c, o, o.room);
            c.restore();
          }
        }
      };
      th.drawOver = (c, ox, oy) => {
        for (const o of ctls) {
          if (live(o.room) && b()) {
            c.save();
            if (b().over) b().over(c, o, o.room, ox, oy);
            c.restore();
          }
        }
        if (drawOver) drawOver.call(th, c, ox, oy);
        drawTag(c);
      };
    });
  }

  // ============================================================ ART TOOLKIT
  const P = (n, w, h, fr, fn, o) => G.paint('bm_' + n, w, h, fr, fn, o);
  const bx = (px, x, y, w, h, C) => {
    px(x, y, w, h, C[1]);
    px(x, y, w, 1, C[2]);
    px(x, y, 1, h, C[2]);
    px(x + w - 1, y, 1, h, C[0]);
    px(x, y + h - 1, w, 1, C[0]);
  };
  const orb = (px, x, y, r, C) => {
    px.disc(x, y, r, C[0]);
    px.disc(x - 0.4, y - 0.4, r * 0.82, C[1]);
    px.disc(x - r * 0.28, y - r * 0.3, r * 0.45, C[2]);
    if (C[3]) px(x - r * 0.45, y - r * 0.5, 1, 1, C[3]);
  };
  const flameP = (px, x, y, f, C, s = 1) => {
    const h = [6, 8, 7, 9][f % 4] * s;
    px.ell(x, y - h * 0.4, 3 * s, h * 0.5, C[0]);
    px(x - 1 + (f % 2), y - h, 2, h * 0.8, C[0]);
    px.ell(x, y - h * 0.3, 2 * s, h * 0.32, C[1]);
    px(x, y - 3, 1, 3, C[2]);
  };
  const FIRE = ['#f0702a', '#ffb84a', '#fff6c0'];
  const IRON = ['#2c2a38', '#565468', '#9a98ae'];
  const WOOD = ['#4a2c20', '#7e5032', '#b57a45'];
  // layouts register under bm_<theme>; dungeon.js only offers them to their own theme and guarantees one per floor
  G.on('boot', () => {
    for (const id in B) {
      if (B[id].layout) G.roomLayouts['bm_' + id] = { ...B[id].layout, theme: id };
    }
  });

  // used by the other files of this group
  Object.assign(kit, {
    R,
    DX,
    DY,
    B,
    live,
    cx,
    cy,
    near,
    stand,
    say,
    sfx,
    rnd,
    whole,
    cells,
    doorNear,
    blobs,
    ctlOf,
    sx,
    W,
    foes,
    folk,
    ground,
    light,
    hit,
    blast,
    stopS,
    tiles,
    restore,
    roomTiles,
    kx,
    ky,
    key,
    dunk,
    fling,
    ray,
    def,
    glide,
    slider,
    toppler,
    dropper,
    shade,
    ringD,
    disc,
    dial,
    twinkle,
    since,
    wait,
    again,
    P,
    bx,
    orb,
    flameP,
    FIRE,
    IRON,
    WOOD,
  });
}
