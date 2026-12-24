// biomes.js — what makes the 16 biomes PLAY differently: one room rule, a set of usable objects, one mid-fight event and one signature layout each.
// G.biomes[themeId] = {rule, tip, items, layout, prep?, data?, start?, host?(o,dt), all?(o,dt) every machine, event?, under/over/veil draw, end?}. Only combat and elite rooms are touched.
// Generation (deterministic): dungeon.js calls G.biomePrep / G.biomeFurnish / G.biomeCheck / G.biomePopulate. Runtime: one replicated 'bm_ctl' object per live fight holds the shared state.
'use strict';
{
  const T = G.T;
  const R = G.R;
  const TAU = Math.PI * 2;
  const PI = Math.PI;
  const { min, max, floor, round, abs, sin, cos, hypot } = Math;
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
  let SRC = [];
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
    SRC = [];
    for (const s of G.strikes) {
      if (s.t < s.delay) continue;
      const el =
        s.bmel ||
        (s.team === 'p' ? { fire: 'fire', ice: 'ice', shock: 'shock' }[s.style] || elOf(s.status, '', s.p) : null);
      if (el) SRC.push({ el, s, pid: s.pid });
    }
    for (const b of G.bullets) {
      if (b.team === 'p' && SRC.length < 90) {
        SRC.push({ el: elOf(b.status, b.k, b.p) || 'shot', x: b.x, y: b.y, r: b.r + 2, pid: b.pid, a: b.a });
      }
    }
    for (const e of G.enemyList) {
      if (e.flags & 2) SRC.push({ el: 'fire', x: e.x, y: e.y, r: e.r });
    }
  }
  /** element source touching a circle; 'shot' (any hero bullet) only when asked for */
  const touch = (x, y, rad, shot) =>
    SRC.find(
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
  const breakable = o => {
    o.gone = 1;
    G.delObj(o);
  };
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
    const was = tag;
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
  const BONE = ['#94806e', '#d0be9c', '#f4ead0'];
  const IRON = ['#2c2a38', '#565468', '#9a98ae'];
  const WOOD = ['#4a2c20', '#7e5032', '#b57a45'];
  const BRASS = ['#6e4a1e', '#c08a34', '#ffd878'];
  const STONE = ['#4c4058', '#75667a', '#a594a4'];

  // ============================================================ BONECRYPT — nothing here stays dead
  P(
    'bell',
    20,
    28,
    1,
    px => {
      bx(px, 1, 2, 3, 24, WOOD);
      bx(px, 16, 2, 3, 24, WOOD);
      bx(px, 0, 0, 20, 4, WOOD);
      px(0, 25, 5, 3, WOOD[0]);
      px(15, 25, 5, 3, WOOD[0]);
    },
    { oy: 24 },
  );
  P(
    'bellb',
    12,
    14,
    1,
    px => {
      px(5, 0, 2, 2, BRASS[2]);
      px.ell(6, 6, 4, 5, BRASS[1]);
      px(1, 9, 10, 2, BRASS[1]);
      px(1, 9, 10, 1, BRASS[2]);
      px(3, 3, 1, 6, BRASS[2]);
      px(9, 4, 1, 6, BRASS[0]);
      px(5, 11, 2, 2, BRASS[0]);
    },
    { oy: 1 },
  );
  P(
    'coffin',
    16,
    30,
    2,
    (px, f, x) => {
      px(3, 0, 10, 29, WOOD[0]);
      px(1, 4, 14, 16, WOOD[0]);
      px(3, 1, 9, 27, WOOD[1]);
      px(2, 5, 11, 14, WOOD[1]);
      px(3, 1, 2, 27, WOOD[2]);
      if (f) {
        px(4, 4, 8, 21, '#1c1226');
        px.disc(8, 8, 3, BONE[1]);
        px(6, 7, 1, 2, '#1c1226');
        px(9, 7, 1, 2, '#1c1226');
        for (let i = 0; i < 3; i++) px(5, 13 + i * 3, 6, 1, BONE[1]);
      } else {
        px(7, 6, 2, 12, BRASS[1]);
        px(5, 9, 6, 2, BRASS[1]);
        px(7, 6, 1, 12, BRASS[2]);
      }
    },
    { oy: 27 },
  );
  P(
    'gcandle',
    14,
    20,
    5,
    (px, f) => {
      px.ell(7, 16, 6, 3, BONE[0]);
      px.ell(7, 15, 5, 2.4, BONE[1]);
      bx(px, 5, 8, 4, 8, ['#b8a080', '#efe0bc', '#fffbe6']);
      px(4, 11, 1, 4, '#efe0bc');
      if (f < 4) {
        flameP(px, 7, 8, f, FIRE, 0.9);
      } else {
        px(6, 6, 1, 2, '#3a2a3a');
      }
    },
    { oy: 16 },
  );
  P(
    'bones',
    18,
    11,
    1,
    px => {
      px.line(2, 8, 14, 4, BONE[1], 2);
      px.line(3, 3, 15, 9, BONE[0], 2);
      px(1, 7, 2, 3, BONE[2]);
      px(14, 3, 3, 2, BONE[2]);
      px.disc(9, 5, 3.4, BONE[1]);
      px.disc(8.4, 4.4, 2.4, BONE[2]);
      px(7, 4, 1, 2, '#2a1a36');
      px(10, 4, 1, 2, '#2a1a36');
    },
    { oy: 6 },
  );
  P(
    'ghost',
    14,
    18,
    2,
    (px, f) => {
      px.ell(7, 7, 5, 6, '#8fb8e8');
      px(2, 7, 10, 7, '#8fb8e8');
      px.ell(6.4, 6, 3.6, 4.6, '#d8ecff');
      for (let i = 0; i < 4; i++) px(2 + i * 3, 13, 2, 2 + ((i + f) % 2) * 2, '#8fb8e8');
      px(4, 6, 2, 3, '#1c1a40');
      px(8, 6, 2, 3, '#1c1a40');
      px(6, 10, 2, 2, '#1c1a40');
    },
    { outline: false, fps: 5 },
  );
  def('bell', {
    nm: 'Passing Bell',
    tip: 'Ring it: stuns foes, bursts every bone pile',
    r: 8,
    solid: true,
    block: true,
    light: 40,
    verb: 'Ring',
    cd: 12,
    go(o, a) {
      const r = o.room;
      G.castSfx('bell', o.x, o.y);
      G.castFx('bm_ring', o.x, o.y - 8, { r: 110, c: '#ffd878', l: 0.6 });
      for (const e of foes(r, e => G.dist(e.x, e.y, o.x, o.y) < 110)) {
        hit(e, 6, { st: { stun: 1.3 }, pid: a.pid });
      }
      for (const q of G.objs.slice()) {
        if (q.type === 'bm_bones' && q.room === r) crush(q, a.pid, 30, 24);
      }
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 3, 11);
      G.draw(c, 'bm_bell', 0, x, y);
      G.draw(c, 'bm_bellb', 0, x, y - 20, { rot: k < 2 ? sin(k * 11) * 0.7 * (1 - k / 2) : 0.001 });
      dial(c, o, x, y + 6, 12, '#ffd878');
      if (!o.s.cd) G.glow(c, x, y - 12, 16, '#ffd878', 0.16);
    },
  });
  toppler('coffin', {
    nm: 'Standing Coffin',
    tip: 'Shoot or shove it: it falls away from you',
    r: 7,
    spr: 'bm_coffin',
    len: 42,
    w: 22,
    dmg: 40,
    burns: 1,
    src: 'a falling coffin',
  });
  def('gcandle', {
    nm: 'Wake Candle',
    tip: 'Foes in its light take +25%. Shoot it to spill burning wax',
    r: 6,
    solid: true,
    block: true,
    light: o => (o.s.cd ? 0 : 70),
    cd: 9,
    go(o, a) {
      sfx('fire', o);
      blast(o.room, {
        shape: 'line',
        x: o.x,
        y: o.y,
        ang: a.ang,
        len: 72,
        w: 20,
        delay: 0.6,
        active: 2.6,
        dmg: 1,
        foe: 10,
        st: { burn: 2 },
        pid: a.pid,
        style: 'fire',
        el: 'fire',
        src: 'spilled wax',
      });
    },
    el(o, el) {
      if (el === 'fire' && o.s.cd && o.cdT < 8) {
        o.cdT = 0;
        G.setObj(o, { cd: 0 });
        sfx('fire', o);
      }
    },
    upd(o) {
      if (!o.s.cd && (G.frame + o.id) % 20 === 0) {
        for (const e of foes(o.room, e => G.dist(e.x, e.y, o.x, o.y) < 46 + e.r)) {
          G.addStatus(e, 'mark', 0.5);
        }
      }
    },
    draw(c, o, x, y) {
      if (!o.s.cd) {
        disc(c, x, y, 46, '#ffb84a', 0.07);
        ringD(c, x, y, 46, '#ffd878', 0.4);
      }
      G.draw(c, 'bm_gcandle', o.s.cd ? 4 : floor(o.t * 8) % 4, x, y);
      if (!o.s.cd) G.glow(c, x, y - 10, 22, '#ff9a3c', 0.3);
    },
  });
  function crush(q, pid, rad = 26, dmg = 14) {
    if (q.gone) return;
    q.gone = 1;
    G.castFx('bm_puff', q.x, q.y, { c: BONE, s: 80 });
    G.castFx('bm_ring', q.x, q.y, { r: rad, c: '#d8ecff', l: 0.3 });
    sfx('crumble', q);
    for (const e of foes(q.room, e => G.dist(e.x, e.y, q.x, q.y) < rad + e.r)) {
      hit(e, dmg, { kb: 90, a: G.ang(q.x, q.y, e.x, e.y), pid });
    }
    G.delObj(q);
  }
  def('bones', {
    nm: 'Restless Bones',
    tip: 'Stamp on them before they stand up again',
    r: 7,
    flat: true,
    temp: true,
    go(o, a) {
      crush(o, a.pid);
      return false;
    },
    touch(o, p) {
      if (o.t > 0.35) crush(o, p.id);
    },
    upd(o) {
      if (o.t > 7.4 && !o.s.w) {
        G.setObj(o, { w: 1 });
        sfx('click', o);
      }
      if (o.t > 9) {
        o.gone = 1;
        const e =
          foes(o.room).length < 14 && G.spawnEnemy('bonecrypt_rattler', o.x, o.y, { room: o.room, hpMul: 0.55 });
        if (e) {
          risen.add(e.id);
          G.castFx('bm_puff', o.x, o.y, { c: ['#8fb8e8', '#fff'] });
        }
        G.delObj(o);
      }
    },
    draw(c, o, x, y) {
      const w = o.s.w;
      if (w) ringD(c, x, y, 11, '#8fb8e8', 0.8);
      G.draw(c, 'bm_bones', 0, x + (w ? sin(o.t * 50) : 0), y - (w ? abs(sin(o.t * 14)) * 3 : 0));
      c.fillStyle = '#8fb8e8';
      const k = (o.t * 0.7) % 1;
      c.globalAlpha = 1 - k;
      G.dot(c, x + round(sin(o.t * 5) * 3), y - round(k * 14), 2);
      c.globalAlpha = 1;
    },
  });
  const risen = new Set();
  G.on('floor', () => risen.clear());
  /** kills in a live room: some biomes answer them */
  G.on('kill', k => {
    if (!G.isHost() || k.boss) return;
    const r = G.roomAt(k.x, k.y);
    if (!live(r)) return;
    const b = B[G.floor.theme.id];
    if (b && b.kill) b.kill(r, k);
  });
  /** lanes that light up one after another; each entry {x,y,len,w,ang} */
  function* lanes(r, list, gap, o) {
    for (const L of list) {
      if (!live(r)) return;
      for (const q of L) blast(r, { shape: 'rect', dmg: 1, ...o, ...q });
      yield gap;
    }
  }
  const colLane = (r, i, n) => ({
    x: r.x * 16 + (W(r) * (i + 0.5)) / n,
    y: cy(r),
    len: sx(r),
    w: W(r) / n - 3,
    ang: PI / 2,
  });
  const rowLane = (r, i, n) => ({
    x: cx(r),
    y: r.y * 16 + (sx(r) * (i + 0.5)) / n,
    len: W(r),
    w: sx(r) / n - 3,
    ang: 0,
  });
  B.bonecrypt = {
    rule: 'Nothing stays dead',
    tip: 'Fallen foes leave bones that rise again. Stamp on them, or ring the bell',
    col: '#cfe0ff',
    warn: 'A procession is passing through',
    snd: 'bell',
    items: [
      ['bell', 1, 1],
      ['coffin', 2, 3],
      ['gcandle', 2, 2, { gap: 4 }],
    ],
    kill(r, k) {
      if (risen.has(k.id)) {
        risen.delete(k.id);
        return;
      }
      if (
        (G.enemies[k.type].cost || 1) > 3 ||
        G.enemies[k.type].minor ||
        G.tileAt(k.x, k.y) !== T.FLOOR ||
        doorNear(r, k.x / 16, k.y / 16, 2)
      ) {
        return;
      }
      if (G.objs.filter(o => o.type === 'bm_bones' && o.room === r).length < 5) {
        G.addObj('bm_bones', k.x, k.y, {}, r);
      }
    },
    *event(o, r) {
      const v = R.chance(0.5);
      const n = v ? 6 : 4;
      const a = R.shuffle([0, 1, 2, 3, 4, 5].slice(0, n));
      yield* lanes(
        r,
        [[a[0]], [a[1], a[2]], [a[3]], [a[0], a[2]]].map(g => g.map(i => (v ? colLane(r, i, n) : rowLane(r, i, n)))),
        1.15,
        {
          delay: 1.2,
          active: 0.5,
          foe: 14,
          style: 'holy',
          color: '#8fb8e8',
          bm: 'ghost',
          src: 'somebody else’s funeral',
          sfx: 'whisper',
        },
      );
    },
    over(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'ghost') {
          const k = min(1, s.t / (s.delay + 0.5));
          const n = 4;
          for (let i = 0; i < n; i++) {
            const q = (k * 1.5 - i * 0.14) * s.len - s.len / 2;
            if (abs(q) > s.len / 2) continue;
            G.draw(
              c,
              'bm_ghost',
              G.time * 5 + i,
              s.x + cos(s.ang) * q,
              s.y + sin(s.ang) * q - 4 + sin(G.time * 6 + i) * 2,
              { alpha: s.t < s.delay ? 0.45 : 0.95 },
            );
          }
        }
      }
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const m = c.w >> 1;
        for (let y = 3; y < c.h - 4; y += 3) {
          for (const s of [-1, 1]) {
            const x0 = m + s * 3 + (s < 0 ? -4 : 0);
            for (let i = 0; i < 5; i++) {
              if (x0 + i > 2 && x0 + i < c.w - 3) c.set(x0 + i, y, LOWT);
            }
          }
        }
        c.mark('bell', m, 3);
        for (const s of [-1, 1]) {
          c.mark('coffin', m + s * 9, c.h >> 1);
          c.mark('gcandle', m + s * 2, 5);
          c.mark('gcandle', m + s * 2, c.h - 4);
        }
      },
    },
  };
  const LOWT = T.LOW;

  // ============================================================ DROWNED SEWERS — the tide comes and goes
  P(
    'valve',
    18,
    22,
    1,
    px => {
      bx(px, 6, 8, 6, 12, ['#4e3f24', '#8a7446', '#c8ac6c']);
      bx(px, 3, 18, 12, 4, ['#3a3020', '#5a4a34', '#a08852']);
    },
    { oy: 18 },
  );
  P('wheel', 15, 15, 1, px => {
    px.disc(7.5, 7.5, 7, '#7a201c');
    px.disc(7.2, 7.2, 6, '#d8503a');
    px.disc(7.5, 7.5, 4, '#0b1a1a');
    px(7, 1, 2, 13, '#ff8a60');
    px(1, 7, 13, 2, '#ff8a60');
    px(6, 6, 4, 4, '#ffd070');
  });
  P(
    'crate',
    16,
    18,
    1,
    px => {
      bx(px, 0, 5, 16, 12, WOOD);
      px(0, 0, 16, 5, '#c89458');
      px(0, 0, 16, 1, '#ecc088');
      for (const x of [5, 10]) px(x, 5, 1, 12, WOOD[0]);
      px(2, 1, 2, 3, WOOD[1]);
      px(12, 1, 2, 3, WOOD[1]);
      px(0, 8, 16, 2, '#7c9a98');
      px(0, 13, 16, 2, '#4a6663');
    },
    { oy: 12 },
  );
  P(
    'spark',
    15,
    24,
    2,
    (px, f) => {
      bx(px, 2, 6, 11, 14, ['#2a3e44', '#4c6a70', '#8ab0b0']);
      px(4, 9, 7, 6, '#14201e');
      px.line(9, 9, 6, 12, f ? '#fff' : '#ffe95a');
      px.line(6, 12, 9, 14, f ? '#fff' : '#ffe95a');
      px(5, 0, 1, 6, '#1c2a2c');
      px(9, 1, 1, 5, '#1c2a2c');
      px(4, 17, 7, 1, '#ffe95a');
      px(4, 20, 2, 3, '#2a3e44');
      px(9, 20, 2, 3, '#2a3e44');
    },
    { oy: 20, fps: 5 },
  );
  const wetOf = r => r.data.wetS || (r.data.wetS = new Set(r.data.wet || []));
  const wetAt = (r, x, y) => wetOf(r).has(key(x, y));
  function zap(r, pid, fair = 1) {
    const o = ctlOf(r);
    if (!o || o.s.hi !== 1 || o.s.zap) return false;
    G.setObj(o, { zap: 1 });
    sfx('laserCharge', { x: cx(r), y: cy(r) });
    G.start(
      (function* () {
        if (!(yield* wait(r, fair ? 0.9 : 0.3))) return;
        G.setObj(o, { zap: 2 });
        G.cast('bm_shake', 3);
        sfx('zap', { x: cx(r), y: cy(r) });
        for (const e of foes(r, e => ground(e) && wetAt(r, e.x, e.y))) {
          hit(e, 30, { st: { stun: 1.2 }, pid });
        }
        if (fair) {
          for (const p of folk(r)) {
            if (wetAt(r, p.x, p.y) && !(p.dashT > 0)) G.damagePlayer(p, 1, 'electrified water');
          }
        }
        yield 0.45;
        if (live(r)) G.setObj(o, { zap: 0 });
      })(),
    );
    return true;
  }
  G.rpc.bm_shake = n => G.shake(n);
  def('valve', {
    nm: 'Tide Valve',
    tip: 'Turn it: the water rises or drains at once',
    r: 7,
    solid: true,
    block: true,
    light: 34,
    verb: 'Turn',
    cd: 6,
    go(o) {
      const q = ctlOf(o.room);
      if (!q) return false;
      q.tide = min(q.tide, 0.9);
      if (q.s.hi !== 0.5) G.setObj(q, { hi: q.s.hi ? 0.4 : 0.5 });
      sfx('splash', o);
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 3, 9);
      G.draw(c, 'bm_valve', 0, x, y);
      G.draw(c, 'bm_wheel', 0, x, y - 12, { rot: k < 0.8 ? k * 6 : 0.001 });
      dial(c, o, x, y + 6, 6, '#7ad8cc');
    },
  });
  slider('crate', {
    nm: 'Floating Crate',
    tip: 'Push or shoot it: it skims off and flattens foes',
    hp: 14,
    dmg: 26,
    src: 'a runaway crate',
    brk(o) {
      G.castFx('bm_puff', o.x, o.y, { c: WOOD, s: 80 });
      sfx('crumble', o);
    },
    draw(c, o, x, y, k) {
      const r = o.room;
      const w = ctlOf(r);
      const f = w && w.s.hi === 1 && wetAt(r, o.x, o.y);
      shade(c, x, y + 4, 9);
      G.draw(c, 'bm_crate', 0, x + (k < 0.15 ? sin(o.t * 70) : 0), y - (f ? 2 + sin(o.t * 3) * 1.5 : 0));
    },
  });
  def('spark', {
    nm: 'Frayed Junction',
    tip: 'Shoot it: a shock that runs through all high water',
    r: 7,
    solid: true,
    block: true,
    light: 36,
    cd: 8,
    go(o, a) {
      blast(o.room, {
        shape: 'circle',
        x: o.x,
        y: o.y,
        r: 38,
        delay: 0.7,
        dmg: 1,
        foe: 24,
        st: { stun: 1 },
        pid: a.pid,
        style: 'shock',
        sfx: 'zap',
        src: 'exposed wiring',
        el: 'shock',
      });
      zap(o.room, a.pid);
    },
    draw(c, o, x, y) {
      shade(c, x, y + 2, 8);
      G.draw(c, 'bm_spark', o.s.cd ? 0 : o.t * 6, x, y);
      if (!o.s.cd && G.frame % 23 === 0) {
        G.part({ x: x + rnd(-5, 5), y: y - 16, vx: rnd(-30, 30), vy: -20, life: 0.3, col: '#ffe95a' });
      }
      dial(c, o, x, y + 5, 8, '#ffe95a');
    },
  });
  B.sewers = {
    rule: 'The tide comes and goes',
    tip: 'High water drags at everyone in it, and carries electricity',
    col: '#a8f0e0',
    warn: 'FLUSH! Get behind something solid',
    snd: 'steam',
    items: [
      ['valve', 1, 1],
      ['crate', 2, 3],
      ['spark', 1, 2, { gap: 5 }],
    ],
    data(r, R, f) {
      const L = [];
      if (r.data.layout === 'bm_sewers') {
        const mx = r.x + (r.w >> 1);
        const my = r.y + (r.h >> 1);
        for (let y = r.y + 1; y < r.y + r.h - 1; y++) {
          for (let x = r.x + 1; x < r.x + r.w - 1; x++) {
            if ((abs(x - mx) < 3 || abs(y - my) < 3) && f.tiles[y * f.w + x] === T.FLOOR) L.push(y * f.w + x);
          }
        }
      }
      r.data.wet = L.length ? L : blobs(f, r, R, 0.38, 3);
    },
    start: () => ({ hi: 0, d: 0, zap: 0, fl: 0, fz: 0 }),
    begin(o) {
      o.tide = 5;
    },
    host(o, dt) {
      const r = o.room;
      if ((o.tide -= dt) <= 0) {
        const h = o.s.hi;
        if (h === 0) {
          G.setObj(o, { hi: 0.5, d: R.i(0, 3) });
          o.tide = 1.2;
          sfx('splash', { x: cx(r), y: cy(r) });
        } else if (h === 0.5) {
          G.setObj(o, { hi: 1 });
          o.tide = 9;
        } else if (h === 1) {
          G.setObj(o, { hi: 0.4 });
          o.tide = 1;
        } else {
          G.setObj(o, { hi: 0, fz: 0 });
          o.tide = 8;
        }
      }
      if (o.fzT > 0 && (o.fzT -= dt) <= 0) G.setObj(o, { fz: 0 });
      if (o.s.hi === 1) {
        for (const e of foes(r, light)) {
          if (wetAt(r, e.x, e.y)) {
            if (!o.s.fz) G.move(e, DX[o.s.d] * 22 * dt, DY[o.s.d] * 22 * dt, min(7, e.r), false);
            if (G.frame % 20 === 0) G.addStatus(e, 'slow', 0.5);
          }
        }
        if (G.frame % 8 === 0) {
          for (const q of SRC) {
            if (q.el === 'shot' || q.el === 'fire') continue;
            const x = q.s ? q.s.x + cos(q.s.ang || 0) * (q.s.len || 0) * 0.5 : q.x;
            const y = q.s ? q.s.y + sin(q.s.ang || 0) * (q.s.len || 0) * 0.5 : q.y;
            if (!wetAt(r, x, y)) continue;
            if (q.el === 'shock' && !(q.s && q.s.team === 'e')) {
              zap(r, q.pid, 0);
              break;
            }
            if (q.el === 'ice' && !o.s.fz) {
              o.fzT = 5;
              G.setObj(o, { fz: 1 });
              sfx('ice', { x, y });
              for (const e of foes(r, e => ground(e) && wetAt(r, e.x, e.y))) {
                hit(e, 10, { st: { stun: 1.5, slow: 4 }, pid: q.pid });
              }
              break;
            }
          }
        }
      }
      if (o.s.fl) {
        const d = o.s.fl - 1;
        for (const e of foes(r, light)) {
          if (!lee(e.x, e.y, d)) {
            G.move(e, DX[d] * 105 * dt, DY[d] * 105 * dt, min(7, e.r), false);
            if (!o.hitF.has(e.id)) {
              o.hitF.add(e.id);
              hit(e, 12, { st: { slow: 2 } });
            }
          }
        }
      }
    },
    all(o, dt) {
      const r = o.room;
      if (o.s.hi === 1) {
        for (const p of G.locals()) {
          if (!p.downed && !p.dead && !(p.dashT > 0) && wetAt(r, p.x, p.y)) {
            if (o.s.fz) {
              p.slip = 0.94;
              continue;
            }
            p.slowMul = 0.74;
            G.move(p, DX[o.s.d] * 20 * dt, DY[o.s.d] * 20 * dt, 4, false);
            if (p.moving && G.frame % 9 === 0) G.fx('bm_splash', p.x, p.y + 2, { r: 8 });
          }
        }
      }
      if (o.s.fl) {
        const d = o.s.fl - 1;
        for (const p of G.locals()) {
          if (!p.downed && !p.dead && !(p.dashT > 0) && G.inRoom(r, p.x, p.y) && !lee(p.x, p.y, d)) {
            G.move(p, DX[d] * 98 * dt, DY[d] * 98 * dt, 4, false);
          }
        }
      }
    },
    *event(o, r) {
      const d = r.w > r.h ? R.pick([0, 2]) : R.pick([1, 3]);
      o.hitF = new Set();
      G.setObj(o, { fw: d + 1 });
      if (!(yield* wait(r, 1.7))) return;
      G.setObj(o, { fw: 0, fl: d + 1 });
      sfx('splash', { x: cx(r), y: cy(r) });
      G.cast('bm_shake', 5);
      yield* wait(r, 1.9);
      if (live(r)) G.setObj(o, { fl: 0 });
    },
    under(c, o, r) {
      const h = o.s.hi;
      const u = since(o, 'hi');
      const k = h === 1 ? 1 : h === 0.5 ? min(1, u / 1.2) * 0.6 : h === 0.4 ? max(0, 1 - u) : 0;
      const S = wetOf(r);
      const z = o.s.zap;
      const w = G.floor.w;
      for (const q of S) {
        const X = (q % w) * 16;
        const Y = floor(q / w) * 16;
        if (abs(X - G.cam.x) > G.view.w / 2 + 16 || abs(Y - G.cam.y) > G.view.h / 2 + 16) continue;
        const e = !S.has(q - w);
        const l = !S.has(q - 1);
        const ri = !S.has(q + 1);
        const bt = !S.has(q + w);
        if (k <= 0) {
          c.globalAlpha = 0.22;
          c.fillStyle = '#0a2a2e';
          c.fillRect(X, Y, 16, 16);
          c.globalAlpha = 0.5;
          c.fillStyle = '#3a7a78';
          if (e) c.fillRect(X, Y, 16, 1);
          if (l) c.fillRect(X, Y, 1, 16);
          if (ri) c.fillRect(X + 15, Y, 1, 16);
          if (bt) c.fillRect(X, Y + 15, 16, 1);
          continue;
        }
        c.globalAlpha = 0.72 * k;
        c.fillStyle = o.s.fz ? '#a8dcf4' : z === 2 ? '#fff6a0' : z && G.frame % 10 < 5 ? '#c8b83a' : '#1f8a90';
        c.fillRect(X, Y, 16, 16);
        c.globalAlpha = k;
        const t = G.time * 2 + (q % w) * 0.8 + floor(q / w) * 1.7;
        const a = floor((sin(t) * 0.5 + 0.5) * 9);
        c.fillStyle = o.s.fz ? '#fff' : '#7ae0d4';
        c.fillRect(X + a, Y + 4, 5, 1);
        c.fillRect(X + ((a + 7) % 11), Y + 11, 4, 1);
        c.fillStyle = '#c8fff4';
        const f = h === 1 ? floor(G.time * 5 + q) % 2 : 0;
        if (e) c.fillRect(X, Y + f, 16, 1);
        if (l) c.fillRect(X + f, Y, 1, 16);
        if (ri) c.fillRect(X + 15 - f, Y, 1, 16);
        if (bt) c.fillRect(X, Y + 15 - f, 16, 1);
      }
      c.globalAlpha = 1;
    },
    over(c, o, r) {
      const d = (o.s.fw || o.s.fl) - 1;
      if (d < 0) return;
      const on = !!o.s.fl;
      const x0 = r.x * 16;
      const y0 = r.y * 16;
      const w = W(r);
      const h = sx(r);
      if (!on) {
        c.fillStyle = '#c8fff4';
        for (let i = 0; i < 12; i++) {
          const X = x0 + ((i * 97 + 30) % w);
          const Y = y0 + ((i * 61 + 20) % h);
          const q = (G.time * 2 + i * 0.3) % 1;
          c.globalAlpha = 0.75 * (1 - q);
          const a = X + DX[d] * q * 20;
          const b = Y + DY[d] * q * 20;
          for (let j = 0; j < 4; j++) {
            if (d % 2) {
              c.fillRect(a - j, b - DY[d] * j, 2, 2);
              c.fillRect(a + j, b - DY[d] * j, 2, 2);
            } else {
              c.fillRect(a - DX[d] * j, b - j, 2, 2);
              c.fillRect(a - DX[d] * j, b + j, 2, 2);
            }
          }
        }
      } else {
        for (let i = 0; i < 46; i++) {
          const q = (G.time * (0.9 + (i % 5) * 0.12) + i * 0.137) % 1;
          const v = ((i * 53) % 100) / 100;
          const L = 14 + (i % 4) * 6;
          const X = d % 2 ? x0 + v * w : x0 + (d ? 1 - q : q) * w;
          const Y = d % 2 ? y0 + (d === 3 ? 1 - q : q) * h : y0 + v * h;
          c.globalAlpha = 0.55;
          c.fillStyle = i % 3 ? '#7ae0d4' : '#fff';
          if (d % 2) {
            c.fillRect(X, Y, 2, min(L, y0 + h - Y));
          } else {
            c.fillRect(X, Y, min(L, x0 + w - X), 2);
          }
        }
      }
      c.globalAlpha = 1;
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        const my = c.h >> 1;
        c.s4(4, 2, 3, 2, WALLT);
        c.s4(mx - 4, my - 3, 1, 1, LOWT);
        c.mark('valve', mx, 2);
        c.mark('crate', mx - 6, my);
        c.mark('crate', mx + 6, my);
        c.mark('crate', mx, c.h - 4);
        c.mark('spark', 3, my - 3);
        c.mark('spark', c.w - 4, my + 3);
      },
    },
  };
  const WALLT = T.WALL;
  /** sheltered from something coming along direction d by a wall, block or solid object just upstream */
  function lee(x, y, d) {
    for (let q = 10; q < 40; q += 6) {
      const X = x - DX[d] * q;
      const Y = y - DY[d] * q;
      const t = G.tileAt(X, Y);
      if (t === T.WALL || t === T.LOW || t === T.SHUT) return true;
      for (const o of G.objs) {
        const D = G.objTypes[o.type];
        if (D && D.solid && abs(o.x - X) < 12 && abs(o.y - Y) < 12) return true;
      }
    }
    return false;
  }

  // ============================================================ ROOTBOUND RUINS — by day it blooms, by night it closes in
  P(
    'vine',
    18,
    24,
    3,
    (px, f) => {
      const h = [0, 12, 20][f];
      if (!f) {
        px(6, 19, 6, 3, '#3a5a1c');
        px(8, 17, 2, 3, '#7ba63a');
        return;
      }
      for (let i = 0; i < 4; i++) {
        const x = 2 + i * 4;
        for (let j = 0; j < h; j++) {
          px(x + sin(j * 0.5 + i * 2) * 1.6, 22 - j, 3, 1, ['#2c4a18', '#4a7a28', '#6a9a34', '#3a6420'][i]);
        }
      }
      for (let i = 0; i < 6; i++) px(3 + ((i * 7) % 13), 21 - ((i * 5) % h), 2, 1, '#d8e48a');
      if (f > 1) {
        px(4, 3, 3, 3, '#c04a6a');
        px(11, 6, 3, 3, '#e87a8a');
      }
    },
    { oy: 19 },
  );
  P(
    'pod',
    22,
    14,
    2,
    (px, f) => {
      px.ell(11, 8 + f, 10, 5 - f, '#3a5a1c');
      px.ell(11, 7 + f, 9, 4.4 - f, '#8ab83a');
      px.ell(10, 6 + f, 6, 2.6 - f * 0.5, '#d0ec7a');
      px.ell(11, 6 + f, 2.4, 1.4, '#ff8a4a');
      for (let i = 0; i < 5; i++) px(2 + i * 4, 9 + f, 2, 1, '#5f8a2e');
    },
    { oy: 8 },
  );
  P(
    'bramble',
    44,
    34,
    2,
    (px, f) => {
      const Q = G.rng(9);
      for (let i = 0; i < 16; i++) {
        const a = Q.range(0, TAU);
        const d = Q.range(0, 14);
        const x = 22 + cos(a) * d * 1.2;
        const y = 18 + sin(a) * d * 0.8;
        const a2 = Q.range(0, TAU);
        const l = Q.range(6, 11);
        if (f && i % 2) continue;
        px.line(x, y, x + cos(a2) * l, y + sin(a2) * l * 0.7, f ? '#3a2a20' : i % 3 ? '#4a3a24' : '#6a7a2c', 2);
        if (!f) {
          px(x + 1, y - 2, 1, 2, '#e8d8a0');
          px(x + cos(a2) * l * 0.6, y + sin(a2) * l * 0.4 - 2, 1, 2, '#e8d8a0');
          if (i % 4 === 0) px.disc(x, y, 2, '#d8405a');
        }
      }
    },
    { oy: 18 },
  );
  P(
    'sunbulb',
    20,
    26,
    2,
    (px, f) => {
      px.line(10, 24, 10, 12, '#4a7a28', 2);
      px.line(9, 23, 3, 20, '#5f8a2e', 2);
      px.line(11, 22, 17, 19, '#355a1c', 2);
      if (f) {
        px.ell(10, 9, 4, 6, '#7a5a1e');
        px.ell(9.5, 9, 3, 5, '#a8862e');
      } else {
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU;
          px.disc(10 + cos(a) * 5.4, 8 + sin(a) * 5, 2.4, i % 2 ? '#ffb02a' : '#ffd84a');
        }
        px.disc(10, 8, 4.4, '#fff0a0');
        px.disc(9.4, 7.4, 2.4, '#fff');
      }
    },
    { oy: 22 },
  );
  P(
    'acorn',
    14,
    17,
    1,
    px => {
      px.ell(7, 10, 5, 6, '#6a3a1a');
      px.ell(6, 9.4, 4, 5, '#b8702e');
      px(4, 7, 1, 5, '#e8a85a');
      px.ell(7, 5, 6, 3, '#4a3018');
      px.ell(6.6, 4.4, 5, 2.2, '#8a6432');
      px(6, 0, 2, 3, '#4a3018');
    },
    { oy: 14 },
  );
  def('vine', {
    nm: 'Night Vine',
    tip: 'A wall after dark. Cut it, burn it, or wait for dawn',
    r: 8,
    solid: o => o.s.g === 1,
    may: 1,
    block: o => o.s.g === 1,
    init(o) {
      if (o.s.g == null) o.s.g = 0;
      o.hp = 3;
    },
    el(o, el, q) {
      if (el === 'fire' && o.s.g === 1) burnVine(o, q.pid);
    },
    go(o, a) {
      if (o.s.g !== 1) return false;
      if (a.el === 'fire') {
        burnVine(o, a.pid);
        return;
      }
      o.hp--;
      G.setObj(o, { k: (o.s.k || 0) + 1 });
      sfx('hit', o);
      if (o.hp <= 0) {
        G.setObj(o, { g: 0 });
        G.castFx('bm_puff', o.x, o.y, { c: ['#4a7a28', '#8ab83a'] });
      }
      return false;
    },
    upd(o) {
      const q = ctlOf(o.room);
      const n = q && q.s.n;
      if (n === 1 && !o.nt) {
        o.nt = o.want = 1;
        o.hp = 3;
      } else if (n === 0) {
        o.nt = o.want = 0;
        if (o.s.g) G.setObj(o, { g: 0 });
      }
      if (o.want === 1 && o.s.g === 0 && ![...folk(o.room), ...foes(o.room)].some(p => near(p, o, 17))) {
        o.want = 2;
        G.setObj(o, { g: 1 });
      }
    },
    on(o, q) {
      if (q.g != null) o.gT0 = o.t;
    },
    draw(c, o, x, y, k) {
      const u = o.t - (o.gT0 == null ? -9 : o.gT0);
      const f = o.s.g ? (u < 0.12 ? 1 : 2) : u < 0.12 ? 1 : 0;
      if (f) shade(c, x, y + 4, 8);
      G.draw(c, 'bm_vine', f, x + (k < 0.15 ? sin(o.t * 70) : 0), y);
    },
  });
  function burnVine(o, pid) {
    if (o.s.g !== 1) return;
    G.setObj(o, { g: 0 });
    sfx('fire', o);
    blast(o.room, {
      shape: 'circle',
      x: o.x,
      y: o.y,
      r: 20,
      delay: 0.02,
      active: 1.2,
      foe: 12,
      st: { burn: 2 },
      pid,
      style: 'fire',
      el: 'fire',
      pal: 1,
      color: '#ff8a2a',
      every: 0.6,
    });
  }
  def('pod', {
    nm: 'Bounce-Pod',
    tip: 'Step on it: flings you clean across. Foes too',
    r: 8,
    flat: true,
    touch(o, p) {
      if (p.dashT > 0 || !again('p' + p.id, 0.7)) return;
      G.setObj(o, { k: (o.s.k || 0) + 1 });
      fling(p, G.ang(p.x, p.y, o.x, o.y), 640, 0.4);
      sfx('push', o);
    },
    upd(o) {
      if (o.t < (o.fT || 0)) return;
      for (const e of foes(o.room, light)) {
        if (near(e, o, 11)) {
          o.fT = o.t + 0.6;
          G.setObj(o, { k: (o.s.k || 0) + 1 });
          const a = e.kbx || e.kby ? Math.atan2(e.kby, e.kbx) : G.ang(e.x, e.y, o.x, o.y + 0.1);
          hit(e, 12, { kb: 420, a, st: { stun: 0.5 } });
          sfx('push', o);
          break;
        }
      }
    },
    draw(c, o, x, y, k) {
      G.draw(c, 'bm_pod', k < 0.12 ? 1 : 0, x, y);
      if (k > 0.12 && k < 0.3) G.draw(c, 'bm_pod', 0, x, y - 3);
    },
  });
  def('bramble', {
    nm: 'Dry Brambles',
    tip: 'Slows everyone, pricks foes. Goes up in flames beautifully',
    r: 18,
    er: 16,
    flat: true,
    cd: 12,
    shot: false,
    go(o, a) {
      sfx('fire', o);
      blast(o.room, {
        shape: 'circle',
        x: o.x,
        y: o.y,
        r: 28,
        delay: 0.6,
        active: 2.2,
        dmg: 1,
        foe: 16,
        st: { burn: 3 },
        pid: a.pid,
        style: 'fire',
        el: 'fire',
        src: 'a shrubbery fire',
      });
    },
    el(o, el, q) {
      if (el === 'fire') G.objTypes.bm_bramble.goNow(o, { pid: q.pid });
    },
    upd(o) {
      if (!o.s.cd && (G.frame + o.id) % 30 === 0) {
        for (const e of foes(o.room, ground)) {
          if (near(e, o, 20)) {
            G.addStatus(e, 'slow', 0.8);
            if (G.frame % 60 < 30) hit(e, 3);
          }
        }
      }
    },
    all(o) {
      if (!o.s.cd) {
        for (const p of G.locals()) {
          if (near(p, o, 18) && !(p.dashT > 0)) p.slowMul = 0.62;
        }
      }
    },
    draw(c, o, x, y) {
      G.draw(c, 'bm_bramble', o.s.cd ? 1 : 0, x, y);
    },
  });
  def('sunbulb', {
    nm: 'Sunbulb',
    tip: 'Shoot it: a burst of noon. Stuns foes, withers vines',
    r: 6,
    solid: true,
    block: true,
    verb: 'Tap',
    light: o => (o.s.cd ? 20 : 74),
    cd: 14,
    go(o, a) {
      const q = ctlOf(o.room);
      if (q && q.s.n) {
        G.setObj(q, { n: 0 });
        q.day = 11;
      }
      G.castFx('bm_ring', o.x, o.y - 12, { r: 90, c: '#ffe89a' });
      sfx('chime', o);
      for (const e of foes(o.room, e => G.dist(e.x, e.y, o.x, o.y) < 90)) {
        hit(e, 10, { st: { stun: 1.2 }, pid: a.pid });
      }
    },
    draw(c, o, x, y) {
      shade(c, x, y + 2, 7);
      G.draw(c, 'bm_sunbulb', o.s.cd ? 1 : 0, x, y);
      if (!o.s.cd) G.glow(c, x, y - 14, 26, '#ffd84a', 0.3);
    },
  });
  B.rootruin = {
    rule: 'Dawn blooms, dusk closes in',
    tip: 'At night the vines grow into walls. They burn',
    col: '#ffe89a',
    warn: 'The old oak is shedding. Look up!',
    snd: 'crumble',
    items: [
      ['vine', 2, 2, { line: 3, gap: 3 }],
      ['pod', 2, 3],
      ['bramble', 1, 2, { gap: 4 }],
      ['sunbulb', 1, 1],
    ],
    start: () => ({ n: 0 }),
    begin(o) {
      o.day = 7;
    },
    host(o, dt) {
      if ((o.day -= dt) > 0) return;
      const n = o.s.n;
      if (n === 0) {
        G.setObj(o, { n: 0.5 });
        o.day = 1.4;
        sfx('wind', { x: cx(o.room), y: cy(o.room) });
      } else if (n === 0.5) {
        G.setObj(o, { n: 1 });
        o.day = 10;
      } else {
        G.setObj(o, { n: 0 });
        o.day = 10;
        sfx('chime', { x: cx(o.room), y: cy(o.room) });
      }
    },
    *event(o, r) {
      for (let w = 0; w < 4 && live(r); w++) {
        const L = folk(r);
        for (let i = 0; i < 3 + L.length; i++) {
          const p = L[i];
          const s = p ? { x: p.x, y: p.y } : G.freeSpot(r, 0);
          blast(r, {
            shape: 'circle',
            x: s.x,
            y: s.y,
            r: 19,
            delay: 1.05 + i * 0.07,
            dmg: 1,
            foe: 24,
            kb: 90,
            st: { stun: 0.6 },
            style: 'blast',
            color: '#d89a4a',
            bm: 'acorn',
            src: 'an acorn with ambitions',
            sfx: 'stomp',
          });
        }
        yield 1;
      }
    },
    over(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'acorn' && s.t < s.delay) {
          const k = s.t / s.delay;
          if (k > 0.4) {
            G.draw(c, 'bm_acorn', 0, s.x, s.y - 170 * (1 - (k - 0.4) / 0.6) ** 1.4, { rot: s.t * 5 });
          }
        }
      }
    },
    veil(c, o, r) {
      const n = o.s.n;
      const u = since(o, 'n');
      const k = n === 0.5 ? min(1, u / 1.4) * 0.6 : n === 1 ? min(1, 0.6 + u) : max(0, 1 - u);
      if (k <= 0) return;
      c.globalAlpha = 0.3 * k;
      c.fillStyle = '#141a5a';
      c.fillRect(r.x * 16, r.y * 16 - 32, W(r), sx(r) + 32);
      c.globalAlpha = 1;
      for (let i = 0; i < 22; i++) {
        const x = r.x * 16 + ((i * 89) % W(r)) + sin(G.time * 0.8 + i) * 12;
        const y = r.y * 16 + ((i * 57) % sx(r)) + cos(G.time * 0.6 + i * 2) * 9;
        const b = sin(G.time * 2.4 + i * 1.9);
        if (b > 0) {
          c.globalAlpha = b * k;
          c.fillStyle = '#e8ff8a';
          c.fillRect(round(x), round(y), i % 3 ? 1 : 2, i % 3 ? 1 : 2);
        }
      }
      c.globalAlpha = 1;
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        for (let x = 5, k = 0; x < c.w - 4; x += 6, k++) {
          const y = k % 2 ? c.h - 6 : 4;
          c.rect(x, k % 2 ? c.h - 2 : 0, 2, 2, WALLT);
          c.group(['vine', 'vine', 'vine'].map((t, i) => ({ t, x, y: y - 1 + i, s: { i, v: 1 } })));
          c.mark('pod', x, k % 2 ? 3 : c.h - 4);
        }
        c.mark('sunbulb', c.w >> 1, (c.h >> 1) + 2);
        c.mark('bramble', 4, c.h >> 1);
      },
    },
  };

  // ============================================================ CLOCKWORK FOUNDRY — the line never stops
  P(
    'press',
    34,
    20,
    1,
    px => {
      bx(px, 1, 0, 32, 9, IRON);
      px(3, 3, 28, 2, '#c8862a');
      for (let i = 0; i < 5; i++) px(4 + i * 6, 3, 3, 2, '#2a1a10');
      bx(px, 4, 9, 26, 7, ['#3a3040', '#7a7488', '#c4c0d4']);
      for (let i = 0; i < 6; i++) px(5 + i * 4, 16, 3, 3, '#9a98ae');
    },
    { oy: 19 },
  );
  P('presspad', 34, 26, 2, (px, f) => {
    bx(px, 0, 0, 34, 26, ['#1c1418', '#3a2e30', '#5e4c48']);
    for (let i = 0; i < 6; i++) {
      for (const y of [1, 22]) px(2 + i * 6, y, 3, 3, f ? '#ff5a3a' : '#e8a82a');
    }
    px(6, 7, 22, 12, '#2a2024');
    px(8, 9, 18, 8, '#443638');
    px.line(12, 10, 21, 16, '#5e4c48');
    px.line(21, 10, 12, 16, '#5e4c48');
  });
  P(
    'post',
    5,
    44,
    1,
    px => {
      bx(px, 0, 0, 5, 44, IRON);
      for (let i = 0; i < 6; i++) px(1, 4 + i * 7, 3, 2, '#c8862a');
    },
    { oy: 40 },
  );
  P(
    'switch',
    16,
    20,
    2,
    (px, f) => {
      bx(px, 1, 12, 14, 7, IRON);
      px(3, 14, 10, 2, '#1c1418');
      px.line(8, 13, f ? 13 : 3, 4, '#9a98ae', 2);
      orb(px, f ? 13 : 3, 3.4, 3, f ? ['#1c6a4a', '#3ac88a', '#a8ffd0'] : ['#8a2a1a', '#e85a3a', '#ffb090']);
      px(2, 17, 3, 1, '#c8862a');
      px(11, 17, 3, 1, '#c8862a');
    },
    { oy: 16 },
  );
  P(
    'pipe',
    18,
    24,
    1,
    px => {
      bx(px, 4, 6, 10, 16, ['#5a2a1a', '#a85a32', '#e89a62']);
      bx(px, 2, 4, 14, 4, ['#4a2014', '#8a4426', '#d88a54']);
      bx(px, 2, 19, 14, 4, ['#4a2014', '#8a4426', '#d88a54']);
      px.disc(9, 13, 4, '#7a201c');
      px.disc(8.6, 12.6, 3, '#d8503a');
      px(8, 9, 2, 8, '#ffb070');
      px(5, 12, 8, 2, '#ffb070');
    },
    { oy: 19 },
  );
  P(
    'nozzle',
    10,
    8,
    1,
    px => {
      bx(px, 0, 1, 6, 6, ['#4a2014', '#8a4426', '#d88a54']);
      px(6, 0, 3, 8, '#e89a62');
      px(8, 1, 2, 6, '#2a1210');
    },
    { ox: 0, oy: 4 },
  );
  P(
    'ladle',
    26,
    24,
    2,
    (px, f) => {
      px(5, 0, 1, 8, IRON[2]);
      px(20, 0, 1, 8, IRON[1]);
      bx(px, 3, 7, 20, 13, IRON);
      px(5, 19, 16, 3, IRON[0]);
      px(3, 6, 20, 3, '#ff8a2a');
      px(5 + f * 3, 6, 8, 1, '#fff0a0');
      px(3, 12, 20, 1, '#c8862a');
      px(22, 8, 4, 4, IRON[1]);
      px(24, 9, 2, 3, '#ffb84a');
    },
    { oy: 20, fps: 3 },
  );
  const beltsOf = r => roomTiles(r, T.SPEC);
  def('press', {
    nm: 'Stamping Press',
    tip: 'Lure foes under it, or shoot it to stamp now',
    r: 13,
    cd: 2.4,
    light: 34,
    shotEl: 1,
    er: 11,
    el(o, el, q) {
      G.objTypes.bm_press.goNow(o, { pid: q.pid });
    },
    go(o, a) {
      blast(o.room, {
        shape: 'rect',
        x: o.x,
        y: o.y,
        len: 34,
        w: 28,
        ang: 0,
        delay: 0.7,
        dmg: 1,
        foe: 48,
        st: { stun: 0.8 },
        pid: a.pid,
        style: 'none',
        src: 'a stamping press',
        sfx: 'stomp',
      });
      sfx('gear', o);
    },
    upd(o, dt) {
      if (o.s.cd) return;
      const on = [...folk(o.room), ...foes(o.room, ground)].some(q => abs(q.x - o.x) < 14 && abs(q.y - o.y) < 11);
      o.onT = on ? (o.onT || 0) + dt : 0;
      if (o.onT > 0.3) {
        o.onT = 0;
        G.objTypes.bm_press.goNow(o, {});
      }
    },
    draw(c, o, x, y, k) {
      const go = o.s.cd && k < 0.7;
      const z = !o.s.cd
        ? 30
        : k < 0.55
          ? 30 + sin(k * 60)
          : k < 0.7
            ? 30 * (1 - (k - 0.55) / 0.15)
            : k < 1.1
              ? 0
              : min(30, (k - 1.1) * 24);
      G.draw(c, 'bm_presspad', go && G.frame % 8 < 4 ? 1 : 0, x, y);
      if (go) {
        c.globalAlpha = 0.35;
        c.fillStyle = '#ff2a4a';
        c.fillRect(x - 17, y - 13, 34, 26);
        c.globalAlpha = 1;
      }
    },
    on(o, q) {
      if (q.cd) o.b = 0;
    },
  });
  def('switch', {
    nm: 'Line Switch',
    tip: 'Throw it: every belt runs the other way',
    r: 7,
    solid: true,
    block: true,
    light: 30,
    verb: 'Throw',
    cd: 3,
    go(o) {
      const q = ctlOf(o.room);
      flip(o.room);
      if (q) {
        q.line = 13;
        if (q.s.w) G.setObj(q, { w: 0 });
      }
      sfx('gear', o);
    },
    draw(c, o, x, y) {
      const q = ctlOf(o.room);
      shade(c, x, y + 3, 8);
      G.draw(c, 'bm_switch', q && q.s.rev ? 1 : 0, x, y);
      twinkle(c, o, x + 4, y - 8);
    },
  });
  const flip = r => {
    const f = G.floor;
    const L = beltsOf(r);
    tiles(
      r,
      L,
      T.SPEC,
      L.map(k => (f.meta[k] + 2) % 4),
    );
    const q = ctlOf(r);
    if (q) G.setObj(q, { rev: q.s.rev ? 0 : 1 });
  };
  def('pipe', {
    nm: 'Steam Valve',
    tip: 'Open it: a scalding jet along the arrow',
    r: 7,
    solid: true,
    block: true,
    verb: 'Open',
    cd: 7,
    go(o, a) {
      const A = (o.s.d * PI) / 2;
      sfx('steam', o);
      blast(o.room, {
        shape: 'line',
        x: o.x + cos(A) * 9,
        y: o.y + sin(A) * 9,
        ang: A,
        len: 100,
        w: 20,
        delay: 0.7,
        active: 1.9,
        dmg: 1,
        foe: 10,
        kb: 170,
        pid: a.pid,
        every: 0.35,
        style: 'none',
        bm: 'steam',
        src: 'a steam jet',
        sfx: 'steam',
      });
    },
    draw(c, o, x, y, k) {
      const d = o.s.d;
      const on = o.s.cd && k > 0.6 && k < 2.6;
      shade(c, x, y + 3, 9);
      if (d === 3) G.draw(c, 'bm_nozzle', 0, x, y - 6, { rot: -PI / 2 });
      G.draw(c, 'bm_pipe', 0, x + (o.s.cd && k < 0.7 ? sin(o.t * 60) : 0), y);
      if (d !== 3) {
        G.draw(c, 'bm_nozzle', 0, x + DX[d] * 5, y - 4 + DY[d] * 6, { rot: (d * PI) / 2 || 0.001 });
      }
      if (!o.s.cd) {
        const q = (o.t * 1.5) % 1;
        c.globalAlpha = (1 - q) * 0.6;
        c.fillStyle = '#ffe0b0';
        const X = x + DX[d] * (16 + q * 14);
        const Y = y + DY[d] * (16 + q * 14);
        for (let j = 0; j < 3; j++) {
          c.fillRect(X - DX[d] * j - (d % 2 ? j : 0), Y - DY[d] * j - (d % 2 ? 0 : j), 1, 1);
          c.fillRect(X - DX[d] * j + (d % 2 ? j : 0), Y - DY[d] * j + (d % 2 ? 0 : j), 1, 1);
        }
        c.globalAlpha = 1;
      }
    },
  });
  dropper('ladle', {
    nm: 'Molten Ladle',
    tip: 'Shoot it: pours a pool of slag underneath',
    spr: 'bm_ladle',
    fps: 3,
    chain: '#9a98ae',
    h: 34,
    light: 52,
    cd: 13,
    stay: 1,
    drop(o, a) {
      o.sid = blast(o.room, {
        shape: 'circle',
        x: o.x,
        y: o.y,
        r: 27,
        delay: 0.75,
        active: 4.6,
        dmg: 1,
        foe: 13,
        st: { burn: 2 },
        pid: a.pid,
        style: 'fire',
        color: '#ff8a2a',
        el: 'fire',
        src: 'molten slag',
        sfx: 'fire',
      });
    },
    el(o, el) {
      if (el === 'ice' && o.sid) {
        stopS(o.room, o.sid);
        o.sid = 0;
        sfx('steam', o);
        G.castFx('smoke', o.x, o.y, { n: 16, color: '#dde' });
        for (const e of foes(o.room, e => near(e, o, 40))) hit(e, 10, { st: { stun: 1 } });
      }
    },
  });
  {
    const t = G.objTypes.bm_ladle;
    const d = t.draw;
    t.draw = (c, o) => {
      const s = o.s.d;
      if (s) {
        const u = o.t - (o.st || 0);
        const x = round(o.dx);
        const y = round(o.dy);
        if (u > 0.3 && u < 1.6) {
          c.fillStyle = '#ffb84a';
          c.fillRect(x + 11, y - 24, 3, 24);
          c.fillStyle = '#fff0a0';
          c.fillRect(x + 12, y - 24, 1, 24);
        }
        o.s.d = 0;
        d(c, o);
        o.s.d = s;
      } else {
        d(c, o);
      }
    };
  }
  B.foundry = {
    rule: 'The line never stops',
    tip: 'Belts carry everyone and reverse on the whistle',
    col: '#ffc86a',
    warn: 'OVERPRESSURE! The floor is about to vent',
    snd: 'steam',
    items: [
      ['press', 2, 2, { gap: 4 }],
      ['switch', 1, 1],
      [
        'pipe',
        1,
        2,
        {
          s: (R, r, x, y) => ({
            d:
              abs(x - r.x - r.w / 2) > abs(y - r.y - r.h / 2) ? (x < r.x + r.w / 2 ? 0 : 2) : y < r.y + r.h / 2 ? 1 : 3,
          }),
        },
      ],
      ['ladle', 1, 1],
    ],
    prep(c, r, R) {
      if (c.t.some(t => t === T.SPEC)) return;
      const v = c.w > 20 ? 0 : R.i(0, 1);
      const p = v ? R.i(4, c.w - 6) : R.i(3, c.h - 5);
      const d = R.i(0, 1) * 2 + v;
      for (let i = 1; i < (v ? c.h : c.w) - 1; i++) {
        for (let j = 0; j < 2; j++) {
          const x = v ? p + j : i;
          const y = v ? i : p + j;
          if (c.get(x, y) === T.FLOOR) c.set(x, y, T.SPEC, d);
        }
      }
    },
    start: () => ({ w: 0, rev: 0 }),
    begin(o) {
      o.line = 9;
    },
    host(o, dt) {
      const r = o.room;
      const f = G.floor;
      if ((o.line -= dt) <= 0) {
        if (o.s.w) {
          G.setObj(o, { w: 0 });
          flip(r);
          o.line = 13;
        } else {
          G.setObj(o, { w: 1 });
          o.line = 1.2;
          sfx('steam', { x: cx(r), y: cy(r) });
        }
      }
      for (const e of foes(r, light)) {
        if (G.tileAt(e.x, e.y) === T.SPEC) {
          const m = f.meta[key(e.x, e.y)] & 3;
          G.move(e, DX[m] * 36 * dt, DY[m] * 36 * dt, min(7, e.r), false);
        }
      }
    },
    *event(o, r) {
      const n = max(6, round(r.w / 3));
      const v = R.i(0, 1);
      for (let b = 0; b < 4 && live(r); b++) {
        for (let i = 0; i < n; i++) {
          if ((i + b + v) % 2 === 0) {
            blast(r, {
              shape: 'rect',
              ...colLane(r, i, n),
              delay: 1.05,
              active: 0.5,
              dmg: 1,
              foe: 11,
              kb: 60,
              style: 'none',
              bm: 'vent',
              src: 'overpressure',
              ...(b % 2 ? {} : {}),
            });
          }
        }
        sfx('steam', { x: cx(r), y: cy(r) });
        yield 1.5;
      }
    },
    under(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'vent' || s.bm === 'steam') {
          const h = s.shape === 'line' ? s.len / 2 : 0;
          c.save();
          c.translate(s.x + cos(s.ang) * h, s.y + sin(s.ang) * h);
          c.rotate(s.ang);
          const k = s.t / s.delay;
          if (k < 1) {
            c.globalAlpha = 0.2 + 0.1 * sin(G.time * 24);
            c.fillStyle = '#ff2a4a';
            c.fillRect(-s.len / 2, -s.w / 2, s.len, s.w);
            c.globalAlpha = 0.4;
            c.fillRect(-s.len / 2, (-s.w / 2) * k, s.len, s.w * k);
            c.globalAlpha = 0.9;
            c.strokeStyle = '#ff5a6a';
            c.strokeRect(-s.len / 2, -s.w / 2, s.len, s.w);
          }
          c.restore();
        }
      }
      if (o.s.w && G.frame % 14 < 7) {
        c.globalAlpha = 0.4;
        c.fillStyle = '#ffb84a';
        for (const k of beltsOf(r)) c.fillRect(kx(k) - 8, ky(k) - 8, 16, 16);
        c.globalAlpha = 1;
      }
    },
    over(c, o, r) {
      for (const q of G.objs) {
        if (q.type === 'bm_press' && q.room === r) {
          const k = q.t - q.kt;
          const x = round(q.dx);
          const y = round(q.dy);
          const z = !q.s.cd
            ? 30
            : k < 0.55
              ? 30 + sin(k * 60)
              : k < 0.7
                ? 30 * (1 - (k - 0.55) / 0.15)
                : k < 1.1
                  ? 0
                  : min(30, (k - 1.1) * 24);
          c.globalAlpha = z > 20 ? 0.82 : 1;
          G.draw(c, 'bm_post', 0, x - 18, y + 8);
          G.draw(c, 'bm_post', 0, x + 18, y + 8);
          G.draw(c, 'bm_press', 0, x, y + 9 - z);
          c.globalAlpha = 1;
          if (q.s.cd && k > 0.68 && k < 0.8) G.burst(x, y + 6, 2, ['#ffd878', '#fff'], 80, 0.3);
        }
      }
      for (const s of G.strikes) {
        if ((s.bm === 'vent' || s.bm === 'steam') && s.t > s.delay) {
          for (let i = 0; i < (s.bm === 'vent' ? 9 : 12); i++) {
            const q = (G.time * 2.4 + i * 0.11) % 1;
            const l = s.shape === 'line' ? (i / 12 + q * 0.1) * s.len : (i / 9 - 0.45) * s.len;
            const v = sin(i * 7) * s.w * 0.3;
            G.draw(
              c,
              'foundry_puff',
              q * 3,
              s.x + cos(s.ang) * l - sin(s.ang) * v,
              s.y + sin(s.ang) * l + cos(s.ang) * v - q * 10,
              { alpha: 0.75 * (1 - q) + 0.1, sx: 1.4 },
            );
          }
        }
      }
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const m = c.h >> 1;
        const d = c.R.i(0, 1) * 2;
        for (const [y, k] of [
          [2, 0],
          [c.h - 4, 0],
          [m - 1, 1],
        ]) {
          c.rect(2, y, c.w - 4, 2, SPECT, (d + k * 2) % 4);
        }
        for (let x = 6; x < c.w - 5; x += 6) {
          c.set(x, m - 2 > 4 ? 5 : 4, LOWT);
        }
        c.mark('press', 7, m + 2);
        c.mark('press', c.w - 8, m + 2);
        c.mark('press', c.w >> 1, m - 2);
        c.mark('switch', c.w >> 1, m + 2);
        c.mark('ladle', 4, m + 2);
      },
    },
  };
  const SPECT = T.SPEC;

  // ============================================================ FUNGAL HOLLOW — every death seeds the air
  P(
    'cloud',
    60,
    48,
    4,
    (px, f) => {
      const Q = G.rng(3);
      for (let i = 0; i < 26; i++) {
        const a = Q.range(0, TAU);
        const d = Q.range(0, 20);
        const x = 30 + cos(a) * d + sin((f * PI) / 2 + i) * 1.5;
        const y = 24 + sin(a) * d * 0.75;
        px.disc(x, y, Q.range(3, 7), ['#7a3a8a', '#a84aa0', '#c86ab8'][i % 3]);
      }
      for (let i = 0; i < 18; i++) {
        const a = Q.range(0, TAU);
        const d = Q.range(0, 24);
        px(
          30 + cos(a + f * 0.2) * d,
          24 + sin(a + f * 0.2) * d * 0.75,
          1 + (i % 2),
          1 + (i % 2),
          i % 3 ? '#ffb0e8' : '#fff0c0',
        );
      }
    },
    { outline: false, fps: 4 },
  );
  P(
    'cap',
    26,
    22,
    3,
    (px, f) => {
      const h = [0, 4, -3][f];
      bx(px, 9, 10, 8, 10, ['#8a7a9a', '#d8c8e0', '#fff4ff']);
      px.ell(13, 8 + h, 12 + (f === 1 ? 1 : 0), 7 - (f === 1 ? 2 : 0), '#1e5a78');
      px.ell(12.4, 7 + h, 11, 5.6 - (f === 1 ? 2 : 0), '#2aa8b8');
      px.ell(11, 5 + h, 7, 3, '#7af0e8');
      for (const [x, y] of [
        [6, 8],
        [13, 9],
        [19, 7],
        [10, 4],
      ])
        px(x, y + h, 3, 2, '#eafffa');
    },
    { oy: 14 },
  );
  P(
    'colony',
    22,
    26,
    2,
    (px, f) => {
      const C = f ? ['#c89a2a', '#ffe06a', '#fffbe0'] : ['#3a2a6a', '#6a52b0', '#a08ae0'];
      px.ell(11, 22, 9, 3, '#2a1a40');
      for (const [x, h, r] of [
        [6, 11, 4],
        [15, 8, 4.4],
        [11, 17, 5.4],
      ]) {
        px(x - 1, 22 - h, 3, h, '#d8c8e0');
        px(x - 1, 22 - h, 1, h, '#fff4ff');
        px.ell(x + 0.5, 22 - h, r, r * 0.7, C[0]);
        px.ell(x, 21.5 - h, r * 0.8, r * 0.5, C[1]);
        px(x - 1, 20 - h, 2, 1, C[2]);
      }
    },
    { oy: 21 },
  );
  P(
    'puffsac',
    22,
    20,
    2,
    (px, f) => {
      if (f) {
        px.ell(11, 15, 9, 3, '#5a2a5a');
        px.ell(11, 14, 6, 2, '#2a1030');
        return;
      }
      px.ell(11, 11, 10, 8, '#7a2a6a');
      px.ell(10.4, 10, 8.6, 6.6, '#d04aa8');
      px.ell(8.4, 7.6, 4, 3, '#ff9ad8');
      px(9, 2, 4, 3, '#5a1a4a');
      px(5, 13, 2, 2, '#ffd0f0');
      px(14, 9, 2, 2, '#ffd0f0');
      px(12, 14, 2, 2, '#ffd0f0');
    },
    { oy: 14 },
  );
  const addCloud = (r, x, y, rad, ripe) => {
    if (G.objs.filter(q => q.type === 'bm_cloud' && q.room === r).length > 8) return null;
    return G.addObj('bm_cloud', x, y, { r: rad, ...(ripe ? { ripe } : {}) }, r);
  };
  function pop(o, pid, hot) {
    if (o.gone || o.lit) return;
    o.lit = 1;
    const rad = o.s.r + (hot ? 12 : 6);
    const r = o.room;
    G.setObj(o, { lit: 1 });
    blast(r, {
      shape: 'circle',
      x: o.x,
      y: o.y,
      r: rad,
      delay: 0.6,
      dmg: 1,
      foe: 32,
      kb: 120,
      st: hot ? { burn: 2 } : null,
      pid,
      style: 'blast',
      color: '#ff7ad0',
      src: 'flammable air',
      sfx: 'explode',
      el: 'fire',
    });
    G.start(
      (function* () {
        yield 0.62;
        if (o.gone) return;
        o.gone = 1;
        G.delObj(o);
        for (const q of G.objs.slice()) {
          if (q.type === 'bm_cloud' && q.room === r && G.dist(q.x, q.y, o.x, o.y) < rad + q.s.r) {
            pop(q, pid, hot);
          }
        }
      })(),
    );
  }
  def('cloud', {
    nm: 'Spore Cloud',
    tip: 'Chokes if you linger. Shoot it and it explodes',
    r: 10,
    er: 14,
    shotEl: 1,
    temp: true,
    top: 1,
    flat: true,
    light: 24,
    go(o, a) {
      if (o.t > 0.8) pop(o, a.pid, a.el === 'fire');
      return false;
    },
    el(o, el, q) {
      if (el === 'ice') {
        o.gone = 1;
        G.castFx('bm_puff', o.x, o.y, { c: ['#dff', '#c86ab8'] });
        G.delObj(o);
      } else if (o.t > 0.8) pop(o, q.pid, el === 'fire');
    },
    upd(o, dt) {
      if (o.s.g && o.gT > 0) o.gT -= dt;
      if (o.t > (o.s.life || 11) && !o.lit) {
        o.gone = 1;
        G.delObj(o);
        return;
      }
      if ((G.frame + o.id) % 30 === 0) {
        for (const e of foes(o.room, e => near(e, o, o.s.r))) G.addStatus(e, 'slow', 0.7);
      }
    },
    all(o, dt) {
      for (const p of G.locals()) {
        if (!p.downed && !p.dead && near(p, o, o.s.r)) {
          p.slowMul = 0.8;
          p.bmChoke = (p.bmChokeT > G.time - 0.1 ? p.bmChoke : 0) + dt;
          p.bmChokeT = G.time;
          if (p.bmChoke > 1.6) {
            p.bmChoke = 0.2;
            G.damagePlayer(p, 1, 'heavy breathing');
          }
        }
      }
    },
    draw(c, o, x, y) {
      const k = (min(1, o.t * 2) * o.s.r) / 26;
      const l = o.s.lit;
      G.draw(c, 'bm_cloud', o.t * 4 + o.id, x, y - 3, {
        alpha: l && G.frame % 6 < 3 ? 1 : 0.62,
        sx: k * (l ? 1 + sin(o.t * 40) * 0.05 : 1),
        sy: k,
      });
    },
  });
  def('cap', {
    nm: 'Launch Cap',
    tip: 'Hop on: lands you across the room with a slam',
    r: 9,
    light: 36,
    touch(o, p) {
      if (!again('c' + p.id, 1)) return;
      const a = G.ang(p.x, p.y, o.x, o.y);
      const r = o.room;
      const q = ray(r, o.x, o.y, a, 104) || ray(r, o.x, o.y, a + PI, 104);
      G.setObj(o, { k: (o.s.k || 0) + 1 });
      sfx('push', o);
      if (!q) {
        fling(p, a, 420, 0.3);
        return;
      }
      G.toOwner(p, 'bm_leap', p.id, round(q.x), round(q.y), 0.42);
      G.start(
        (function* () {
          yield 0.42;
          if (!live(r)) return;
          G.castFx('bm_ring', q.x, q.y, { r: 34, c: '#7af0e8', l: 0.35 });
          G.castSfx('stomp', q.x, q.y);
          for (const e of foes(r, e => G.dist(e.x, e.y, q.x, q.y) < 34 + e.r)) {
            hit(e, 22, { kb: 200, a: G.ang(q.x, q.y, e.x, e.y), st: { stun: 0.7 }, pid: p.id });
          }
        })(),
      );
    },
    upd(o) {
      if (o.t < (o.fT || 0)) return;
      for (const e of foes(o.room, light)) {
        if (near(e, o, 12)) {
          o.fT = o.t + 0.8;
          G.setObj(o, { k: (o.s.k || 0) + 1 });
          hit(e, 14, { kb: 480, a: G.ang(e.x, e.y, o.x, o.y + 0.1), st: { stun: 0.6 } });
          sfx('push', o);
          break;
        }
      }
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 5, 10);
      G.draw(c, 'bm_cap', k < 0.1 ? 1 : k < 0.24 ? 2 : 0, x, y);
    },
  });
  def('colony', {
    nm: 'Glow Colony',
    tip: 'Wake all three: threads of light cut through foes',
    r: 7,
    solid: true,
    block: true,
    light: o => (o.s.l ? 70 : 26),
    init(o) {
      o.s.l = o.s.l || 0;
    },
    go(o, a) {
      if (o.s.l) return false;
      o.lT = 8;
      G.setObj(o, { l: 1 });
      sfx('note' + (3 + G.objs.filter(q => q.type === 'bm_colony' && q.room === o.room && q.s.l).length), o);
      const L = G.objs.filter(q => q.type === 'bm_colony' && q.room === o.room);
      if (L.length > 1 && L.every(q => q.s.l)) {
        sfx('solve', o);
        for (let i = 0; i < (L.length > 2 ? L.length : 1); i++) {
          const p = L[i];
          const q = L[(i + 1) % L.length];
          blast(o.room, {
            shape: 'line',
            x: p.x,
            y: p.y - 6,
            ang: G.ang(p.x, p.y, q.x, q.y),
            len: G.dist(p.x, p.y, q.x, q.y),
            w: 9,
            delay: 0.3,
            active: 4,
            foe: 8,
            st: { stun: 0.25 },
            pid: a.pid,
            pal: 1,
            every: 0.4,
            style: 'beam',
            color: '#ffe06a',
          });
        }
        for (const q of L) {
          q.lT = 0;
          q.cdT = 12;
          G.setObj(q, { l: 2, cd: 1 });
        }
      }
      return false;
    },
    ready(o) {
      G.setObj(o, { l: 0 });
    },
    upd(o, dt) {
      if (o.s.l === 1 && (o.lT -= dt) <= 0) {
        G.setObj(o, { l: 0 });
        sfx('uiBack', o);
      }
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 2, 9);
      G.draw(c, 'bm_colony', o.s.l && !(o.s.l === 2 && k > 4.4) ? 1 : 0, x, y);
      if (o.s.l === 1 || (o.s.l === 2 && k < 4.4)) G.glow(c, x, y - 12, 26, '#ffe06a', 0.35);
    },
  });
  def('puffsac', {
    nm: 'Spore Sac',
    tip: 'Shoot it: a fresh cloud, ready to blow',
    r: 8,
    solid: true,
    block: true,
    light: 24,
    cd: 10,
    go(o, a) {
      sfx('steam', o);
      const q = addCloud(o.room, o.x, o.y, 32);
      if (q && a.el === 'fire') {
        G.start(
          (function* () {
            yield 0.3;
            if (live(o.room)) pop(q, a.pid, 1);
          })(),
        );
      }
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 3, 10);
      const b = sin(o.t * 2.4 + o.id) * 0.04;
      G.draw(c, 'bm_puffsac', o.s.cd ? 1 : 0, x, y, o.s.cd ? null : { sx: 1 + b, sy: 1 - b });
    },
  });
  B.fungal = {
    rule: 'Every death seeds the air',
    tip: 'Kills leave spore clouds. Shoot them and they explode, one into the next',
    col: '#ff9ad8',
    warn: 'The Hollow breathes out',
    snd: 'whisper',
    items: [
      ['cap', 2, 2, { gap: 4 }],
      ['colony', 3, 3, { gap: 5 }],
      ['puffsac', 1, 2],
    ],
    kill(r, k) {
      if (!G.enemies[k.type].minor) addCloud(r, k.x, k.y, (G.enemies[k.type].cost || 1) > 2 ? 32 : 25);
    },
    *event(o, r) {
      const l = R.i(0, 1);
      const L = [];
      for (let i = 0; i < 5; i++) {
        const x = l ? (r.x + r.w) * 16 - 14 : r.x * 16 + 14;
        const y = r.y * 16 + (sx(r) * (i + 0.5)) / 5;
        const q = addCloud(r, x, y, 20);
        if (q) L.push(q);
      }
      if (!(yield* wait(r, 1.4))) return;
      for (const q of L) {
        if (G.obj(q.id) && !q.gone) {
          glide(q, q.x + (l ? -1 : 1) * W(r) * 0.8, q.y + R.range(-20, 20), 8, { ge: 1 });
        }
      }
      yield* wait(r, 6);
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        const my = c.h >> 1;
        c.rect(mx - 3, my - 3, 7, 7, PITT);
        c.rect(mx - 1, my - 1, 3, 3, T.FLOOR);
        c.rect(mx, my - 3, 1, 7, T.FLOOR);
        c.mark('cap', mx - 5, my);
        c.mark('cap', mx + 5, my);
        c.mark('colony', mx, 2);
        c.mark('colony', 4, c.h - 4);
        c.mark('colony', c.w - 5, c.h - 4);
        c.s4(3, 3, 1, 1, LOWT);
      },
    },
  };
  const PITT = T.PIT;

  // ============================================================ SUNLESS LIBRARY — mind the silence, use your words
  const NAVY = ['#1c1a3a', '#3a3a6e', '#6a6cae'];
  const OAK = ['#3a2018', '#6e4428', '#a87848'];
  P(
    'shelf',
    28,
    36,
    2,
    (px, f) => {
      bx(px, 0, 0, 28, 35, OAK);
      const Q = G.rng(4 + f);
      const C = ['#a83a4a', '#3a6aa8', '#c89a3a', '#3a8a6a', '#7a4a9a', '#e0d0a8'];
      for (let j = 0; j < 3; j++) {
        px(2, 3 + j * 11, 24, 9, '#1a1018');
        for (let x = 3; x < 24; ) {
          const w = Q.i(2, 3);
          const h = Q.i(5, 8);
          if (!f || Q.chance(0.5)) {
            px(x, 12 + j * 11 - h, w, h, Q.pick(C));
            px(x, 12 + j * 11 - h, 1, h, 'rgba(255,255,255,.3)');
          }
          x += w + (Q.chance(0.2) ? 1 : 0);
        }
        px(1, 12 + j * 11, 26, 2, OAK[2]);
      }
      px(0, 0, 28, 2, OAK[2]);
    },
    { oy: 30 },
  );
  P(
    'lectern',
    20,
    26,
    1,
    px => {
      bx(px, 8, 12, 4, 10, OAK);
      bx(px, 4, 21, 12, 4, OAK);
      px(2, 8, 16, 5, OAK[1]);
      px(2, 8, 16, 1, OAK[2]);
      px(1, 4, 9, 6, '#f4e8c8');
      px(10, 4, 9, 6, '#d8c8a0');
      px(9, 4, 1, 7, '#8a7a5a');
      for (let i = 0; i < 2; i++) {
        px(3, 6 + i * 2, 5, 1, '#6a5a8a');
        px(12, 6 + i * 2, 5, 1, '#6a5a8a');
      }
      px(15, 1, 1, 4, '#fff');
      px(16, 0, 2, 2, '#c0d0ff');
    },
    { oy: 21 },
  );
  P(
    'inkpot',
    18,
    18,
    2,
    (px, f) => {
      px.ell(9, 12, 7, 5, NAVY[0]);
      px.ell(8.6, 11.4, 6, 4.2, NAVY[1]);
      px(5, 9, 2, 4, NAVY[2]);
      bx(px, 6, 3, 6, 5, ['#8a6a2a', '#c8a04a', '#ffe49a']);
      if (!f) {
        px(7, 2, 4, 2, '#0a0a1e');
        px.line(10, 3, 15, -2, '#e8e0ff', 1);
      }
    },
    { oy: 13 },
  );
  toppler('shelf', {
    nm: 'Tall Bookcase',
    tip: 'Tip it onto someone. Burns well',
    r: 10,
    spr: 'bm_shelf',
    len: 50,
    w: 30,
    dmg: 46,
    burns: 1,
    src: 'a heavy reading list',
  });
  const WORDS = ['HUSH', 'FALL', 'BIND', 'WALK'];
  const WDESC = {
    HUSH: 'every enemy shot vanishes',
    FALL: 'books drop on the foes',
    BIND: 'foes are held fast',
    WALK: 'words bridge the gap',
  };
  const WCOL = { HUSH: '#9fd8ff', FALL: '#ff9a7a', BIND: '#c8a0ff', WALK: '#ffe49a' };
  const wordOf = o => {
    const n = o.room.data.bridge ? 4 : 3;
    return WORDS[floor((o.t + (o.id % 3)) / 2.2) % n];
  };
  {
    const t = def('lectern', {
      nm: 'Speaking Lectern',
      tip: 'Read out the word it is showing',
      r: 7,
      solid: true,
      block: true,
      light: 56,
      verb: 'Read',
      shot: false,
      cd: 11,
      go(o, a) {
        const w = wordOf(o);
        const r = o.room;
        sfx('page', o);
        G.cast('bm_word', round(o.x), round(o.y - 34), w);
        if (w === 'HUSH') {
          G.clearBullets(cx(r), cy(r), 420);
          sfx('whisper', o);
        } else if (w === 'BIND') {
          for (const e of foes(r)) hit(e, 4, { st: { stun: 1.8 }, pid: a.pid });
        } else if (w === 'FALL') {
          for (const e of R.shuffle(foes(r)).slice(0, 5)) {
            blast(r, {
              shape: 'circle',
              x: e.x,
              y: e.y,
              r: 20,
              delay: 0.6,
              foe: 18,
              st: { slow: 1 },
              pid: a.pid,
              pal: 1,
              style: 'blast',
              color: '#ff9a7a',
              bm: 'book',
              sfx: 'stomp',
            });
          }
        } else {
          bridge(r);
        }
      },
      draw(c, o, x, y) {
        shade(c, x, y + 4, 8);
        G.draw(c, 'bm_lectern', 0, x, y);
        if (!o.s.cd && live(o.room)) {
          const w = wordOf(o);
          G.glow(c, x, y - 12, 20, WCOL[w], 0.3);
          G.text(c, w, x, y - 36 + round(sin(o.t * 3)), WCOL[w], 'c');
        }
        dial(c, o, x, y + 6, 11, '#ffe49a');
      },
    });
    t.label = o => {
      if (!live(o.room) || o.s.cd) return false;
      const w = wordOf(o);
      return `Read|"${w}"|${WDESC[w][0].toUpperCase() + WDESC[w].slice(1)}`;
    };
  }
  G.rpc.bm_word = (x, y, w) => {
    G.part({
      x,
      y,
      vy: -16,
      life: 1.3,
      shape: 'fn',
      fn: (c, p) => {
        c.globalAlpha = min(1, (p.life - p.t) * 2);
        G.text(c, w, round(p.x), round(p.y), WCOL[w] || '#fff', 'c', 2);
        c.globalAlpha = 1;
      },
    });
  };
  function bridge(r) {
    const L = (r.data.bridge || []).filter(k => G.floor.tiles[k] === T.PIT);
    if (!L.length) return;
    tiles(r, L, T.FLOOR);
    const o = G.addObj('bm_wordway', cx(r), cy(r), { l: L }, r);
    if (o) o.life = 15;
  }
  def('wordway', {
    nm: 'Written Way',
    r: 1,
    flat: true,
    temp: true,
    upd(o) {
      if (o.t > 13 && !o.s.w) G.setObj(o, { w: 1 });
      if (o.t > 15) {
        o.gone = 1;
        restore(o.room, o.s.l);
        G.delObj(o);
      }
    },
    all(o) {
      o.dx = G.cam.x;
      o.dy = G.cam.y;
    },
    draw(c, o) {
      const S = 'ONCE UPON A TIME THERE WAS A WAY ACROSS ';
      if (o.s.w && G.frame % 14 < 6) return;
      for (let i = 0; i < o.s.l.length; i++) {
        const k = o.s.l[i];
        const x = kx(k);
        const y = ky(k);
        const u = min(1, max(0, o.t * 3 - i * 0.06));
        if (u <= 0) continue;
        c.globalAlpha = u;
        c.fillStyle = '#2a2450';
        c.fillRect(x - 8, y - 8, 16, 16);
        c.fillStyle = '#f4e8c8';
        c.fillRect(x - 7, y - 7, 14, 14);
        c.fillStyle = '#c8b888';
        c.fillRect(x - 7, y + 5, 14, 2);
        G.text(c, S[i % S.length], x, y - 4, '#3a2a5a', 'c');
      }
      c.globalAlpha = 1;
    },
  });
  def('inkpot', {
    nm: 'Great Inkwell',
    tip: 'Shoot it: ink slows all and marks foes. Ink burns',
    r: 7,
    solid: true,
    block: true,
    cd: 12,
    go(o, a) {
      sfx('splash', o);
      G.addObj('bm_ink', o.x, o.y, { r: 34 }, o.room);
      if (a.el === 'fire') o.lightIt = a.pid;
    },
    draw(c, o, x, y) {
      shade(c, x, y + 4, 8);
      G.draw(c, 'bm_inkpot', o.s.cd ? 1 : 0, x, y);
      dial(c, o, x, y + 6, 12, '#6a6cae');
    },
  });
  P(
    'inkpool',
    72,
    50,
    1,
    px => {
      const Q = G.rng(8);
      px.ell(36, 25, 30, 20, '#0a0a26');
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        px.disc(36 + cos(a) * 28, 25 + sin(a) * 18, Q.range(3, 7), '#0a0a26');
      }
      px.ell(36, 25, 27, 17, '#1a1a4a');
      px.ell(30, 19, 12, 5, '#3a3a8a');
      px(24, 16, 8, 1, '#8a8ae0');
    },
    { outline: false },
  );
  def('ink', {
    nm: 'Spilt Ink',
    r: 20,
    er: 26,
    flat: true,
    temp: true,
    shot: false,
    go(o, a) {
      if (o.lit) return false;
      o.lit = 1;
      G.setObj(o, { lit: 1 });
      sfx('fire', o);
      blast(o.room, {
        shape: 'circle',
        x: o.x,
        y: o.y,
        r: o.s.r,
        delay: 0.6,
        active: 3,
        dmg: 1,
        foe: 14,
        st: { burn: 2 },
        pid: a.pid,
        style: 'fire',
        el: 'fire',
        src: 'burning ink',
      });
      o.end = o.t + 3.6;
    },
    el(o, el, q) {
      if (el === 'fire') G.objTypes.bm_ink.goNow(o, { pid: q.pid });
    },
    upd(o) {
      if (o.t > (o.end || 9)) {
        o.gone = 1;
        G.delObj(o);
        return;
      }
      if ((G.frame + o.id) % 20 === 0) {
        for (const e of foes(o.room, e => near(e, o, o.s.r))) {
          G.addStatus(e, 'mark', 0.6);
          if (ground(e)) G.addStatus(e, 'slow', 0.6);
        }
      }
    },
    all(o) {
      for (const p of G.locals()) {
        if (near(p, o, o.s.r) && !(p.dashT > 0)) p.slowMul = 0.7;
      }
    },
    draw(c, o, x, y) {
      const k = (min(1, o.t * 4) * o.s.r) / 32;
      G.draw(c, 'bm_inkpool', 0, x, y, { sx: k, sy: k, alpha: o.t > 7.5 ? max(0.05, 9 - o.t) / 1.5 : 0.95 });
    },
  });
  def('quiet', {
    nm: 'Pocket of Silence',
    tip: 'No shot survives in here. Not theirs, not yours',
    r: 6,
    flat: true,
    temp: true,
    upd(o, dt) {
      if (o.gT > 0) {
        o.gT -= dt;
        return;
      }
      const s = G.freeSpot(o.room, 0);
      glide(o, s.x, s.y, max(3, G.dist(o.x, o.y, s.x, s.y) / 17), { ge: 1 });
    },
    all(o) {
      for (const b of G.bullets) {
        if (b.life > 0 && !(b.delay > 0) && (b.x - o.x) ** 2 + (b.y - o.y) ** 2 < 1600) {
          b.life = 0;
          b.end = null;
          if (G.R.chance(0.3)) G.fx('pop', b.x, b.y);
        }
      }
    },
    draw(c, o, x, y) {
      const a = min(1, o.t);
      disc(c, x, y, 40, '#0c1450', 0.34 * a);
      ringD(c, x, y, 40, '#9fd8ff', 0.85 * a);
      ringD(c, x, y, 26 + sin(o.t * 2) * 4, '#9fd8ff', 0.25 * a, 0);
      c.globalAlpha = 0.8 * a;
      G.text(c, 'shh', x, y - 4, '#c8e8ff', 'c');
      c.globalAlpha = 1;
    },
  });
  const LINES = [
    ['THE', 'FLOOR', 'IS', 'TEMPORARY'],
    ['PLEASE', 'DO', 'NOT', 'STAND', 'HERE'],
    ['OVERDUE', 'FINES', 'ARE', 'PHYSICAL'],
    ['AND', 'THEN', 'EVERYBODY', 'DUCKED'],
  ];
  B.library = {
    rule: 'Silence, please',
    tip: 'Shots die inside the drifting pockets of silence. Theirs and yours',
    col: '#9fd8ff',
    warn: 'Somebody is writing on the floor',
    snd: 'page',
    items: [
      ['shelf', 2, 3],
      ['lectern', 1, 1, { gap: 4 }],
      ['inkpot', 1, 2],
    ],
    begin(o, r) {
      for (let i = 0; i < (r.w * r.h > 330 ? 2 : 1); i++) {
        const s = G.freeSpot(r, 70);
        G.addObj('bm_quiet', s.x, s.y, {}, r);
      }
    },
    data(r, R, f) {
      if (r.data.layout !== 'bm_library') return;
      const L = [];
      const my = r.y + (r.h >> 1);
      for (let y = my - 3; y <= my + 3; y++) {
        for (let x = r.x + 1; x < r.x + r.w - 1; x++) {
          if (f.tiles[y * f.w + x] === T.PIT && abs(abs(x + 0.5 - r.x - r.w / 2) - r.w / 4) < 2) {
            L.push(y * f.w + x);
          }
        }
      }
      r.data.bridge = L.length ? L : null;
    },
    *event(o, r) {
      const S = R.pick(LINES);
      for (const w of S) {
        if (!live(r)) return;
        const p = R.pick(folk(r));
        if (!p) return;
        const v = false;
        const y = G.clamp(p.y, r.y * 16 + 22, (r.y + r.h) * 16 - 22);
        blast(r, {
          shape: 'rect',
          x: cx(r),
          y,
          len: W(r) - 8,
          w: 34,
          ang: 0,
          delay: 1.15,
          dmg: 1,
          foe: 20,
          st: { stun: 0.5 },
          style: 'slash',
          color: '#c8a0ff',
          bm: 'word',
          word: w,
          src: 'strong language',
          sfx: 'heavySlash',
        });
        sfx('page', p);
        yield 0.95;
      }
    },
    under(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'word') {
          const k = min(1, s.t / (s.delay * 0.7));
          const n = s.word.length;
          const sp = s.len / (n + 1);
          for (let i = 0; i < Math.ceil(n * k); i++) {
            G.text(
              c,
              s.word[i],
              round(s.x - s.len / 2 + sp * (i + 1)),
              round(s.y - 11),
              s.t > s.delay ? '#fff' : '#f0d8ff',
              'c',
              3,
            );
          }
        }
      }
    },
    over(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'book' && s.t < s.delay) {
          const k = s.t / s.delay;
          G.draw(c, 'library_books', 0, s.x, s.y - 130 * (1 - k), { rot: s.t * 7 });
        }
      }
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        const my = c.h >> 1;
        c.rect(1, my - 1, c.w - 2, 3, PITT);
        c.rect(mx - 1, my - 1, 3, 3, T.FLOOR);
        c.mark('lectern', mx - 3, my - 3);
        c.mark('lectern', mx + 3, my + 3);
        for (const x of [4, c.w - 5]) {
          c.mark('shelf', x, 3);
          c.mark('shelf', x, c.h - 4);
        }
        c.mark('inkpot', mx + 4, my - 4);
      },
    },
  };

  // ============================================================ FROSTBOUND VAULT — stay warm, mind the ice
  const ICE = ['#5a86c8', '#a9d4f4', '#eefaff'];
  P(
    'hearth',
    20,
    26,
    5,
    (px, f) => {
      bx(px, 3, 13, 14, 7, IRON);
      px(5, 15, 2, 3, '#ff8a2a');
      px(9, 15, 2, 3, '#ff8a2a');
      px(13, 15, 2, 3, '#ff8a2a');
      px(4, 20, 2, 5, IRON[0]);
      px(14, 20, 2, 5, IRON[0]);
      px(2, 12, 16, 2, IRON[2]);
      if (f < 4) {
        flameP(px, 10, 13, f, FIRE, 1.2);
        flameP(px, 6, 13, f + 1, FIRE, 0.7);
        flameP(px, 14, 13, f + 2, FIRE, 0.7);
      } else {
        px(4, 10, 12, 2, '#dff0ff');
        px(6, 9, 6, 1, '#fff');
        if (f) px(5, 15, 10, 3, '#3a3a50');
      }
    },
    { oy: 21 },
  );
  P(
    'iceblock',
    20,
    22,
    1,
    px => {
      bx(px, 1, 7, 18, 14, ICE);
      px(1, 1, 18, 7, '#d4f0ff');
      px(1, 1, 18, 1, '#fff');
      px(1, 1, 1, 20, '#fff');
      px.line(5, 10, 9, 17, '#fff');
      px.line(13, 9, 16, 13, '#d4f0ff');
      px(6, 3, 5, 1, '#fff');
      px(4, 15, 3, 1, ICE[0]);
    },
    { oy: 15 },
  );
  P(
    'icicles',
    26,
    30,
    1,
    (px, f, x) => {
      for (const [a, w, h] of [
        [3, 6, 18],
        [9, 8, 28],
        [17, 6, 20],
      ]) {
        for (let j = 0; j < h; j++) {
          const q = Math.ceil((w * (1 - j / h)) / 2);
          px(a + w / 2 - q, j, q * 2, 1, ICE[1]);
          px(a + w / 2 - q, j, max(1, q * 0.7), 1, ICE[2]);
          px(a + w / 2 + q - 1, j, 1, 1, ICE[0]);
        }
      }
      px(2, 0, 22, 3, '#fff');
    },
    { oy: 28 },
  );
  P('iceshards', 30, 14, 1, px => {
    const Q = G.rng(5);
    for (let i = 0; i < 9; i++) {
      const x = Q.range(3, 27);
      const y = Q.range(3, 11);
      px(x, y, 3, 2, ICE[1]);
      px(x, y, 2, 1, '#fff');
    }
  });
  def('hearth', {
    nm: 'Ember Brazier',
    tip: 'Warms you. Light it with F or fire; shoot it to scatter coals',
    r: 8,
    solid: true,
    block: true,
    verb: 'Light',
    when: o => !o.s.l,
    light: o => (o.s.l ? 92 : 14),
    init(o) {
      if (o.s.l == null) o.s.l = 1;
    },
    go(o, a) {
      if (a.use || (a.el === 'fire' && !o.s.l)) {
        if (o.s.l) return false;
        G.setObj(o, { l: 1 });
        sfx('fire', o);
        return false;
      }
      if (!o.s.l) return false;
      o.jab = (o.jab || 0) + 1;
      G.setObj(o, { k: (o.s.k || 0) + 1 });
      if (o.jab < 3) return false;
      o.jab = 0;
      G.setObj(o, { l: 0 });
      sfx('fire', o);
      blast(o.room, {
        shape: 'cone',
        x: o.x,
        y: o.y,
        ang: a.ang,
        len: 74,
        arc: 1.1,
        delay: 0.6,
        active: 1.6,
        dmg: 1,
        foe: 16,
        st: { burn: 3 },
        pid: a.pid,
        style: 'fire',
        el: 'fire',
        src: 'scattered coals',
      });
      return false;
    },
    el(o, el) {
      if (el === 'fire' && !o.s.l && o.t - o.kt > 1.8) {
        G.setObj(o, { l: 1 });
        sfx('fire', o);
      }
    },
    on(o, q) {
      if (q.l != null) o.kt = o.t;
    },
    draw(c, o, x, y) {
      shade(c, x, y + 4, 9);
      if (o.s.l) {
        ringD(c, x, y, 56, '#ffb84a', 0.35);
        G.glow(c, x, y - 10, 40, '#ff8a2a', 0.3);
      }
      G.draw(c, 'bm_hearth', o.s.l ? floor(o.t * 8) % 4 : 4, x, y);
    },
  });
  const warmAt = (r, x, y) =>
    G.objs.some(o => o.type === 'bm_hearth' && o.room === r && o.s.l && G.dist(o.x, o.y, x, y) < 58);
  slider('iceblock', {
    nm: 'Block of Ice',
    tip: 'Give it a shove: it will not stop until something does',
    hp: 10,
    dmg: 34,
    jabs: 1,
    jabFar: 260,
    sp: 210,
    src: 'a block of ice',
    el(o, el) {
      if (el === 'fire' && (o.melt = (o.melt || 0) + 1) > 5) {
        o.gone = 1;
        G.castFx('bm_splash', o.x, o.y, { c: '#bfeaff' });
        sfx('splash', o);
        G.delObj(o);
      }
    },
    brk(o) {
      G.castFx('bm_puff', o.x, o.y, { c: ICE, s: 90 });
      sfx('shatter', o);
    },
    idle() {},
    stop(o) {
      for (const q of G.objs) {
        if (q.type === 'bm_thin' && q.room === o.room && !q.s.b && near(q, o, 24)) crack(q, 0.3);
      }
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 4, 11);
      G.draw(c, 'bm_iceblock', 0, x + (k < 0.15 ? sin(o.t * 70) : 0), y);
    },
  });
  function crack(o, t = 0.7) {
    if (o.s.b || !live(o.room)) return;
    G.setObj(o, { b: 1 });
    o.bt = t;
    sfx('ice', o);
  }
  const nine = o => [-1, 0, 1].flatMap(j => [-1, 0, 1].map(i => key(o.x + i * 16, o.y + j * 16)));
  def('thin', {
    nm: 'Thin Ice',
    tip: 'Cracks under weight or blows. Foes that fall in stay cold',
    r: 22,
    er: 20,
    flat: true,
    temp: false,
    go(o) {
      crack(o, 0.6);
      return false;
    },
    el(o, el) {
      if (el === 'fire') crack(o, 0.5);
      if (el === 'ice' && o.s.b === 2) o.bt = 0;
    },
    upd(o, dt) {
      const r = o.room;
      if (!o.s.b) {
        let w = 0;
        for (const p of folk(r)) {
          if (!(p.dashT > 0) && near(p, o, 26) && abs(p.x - o.x) < 23 && abs(p.y - o.y) < 23) w += 0.75;
        }
        for (const e of foes(r, ground)) {
          if (abs(e.x - o.x) < 22 && abs(e.y - o.y) < 22) w += G.enemies[e.type].heavy ? 2 : 0.4;
        }
        o.w = w ? (o.w || 0) + w * dt : max(0, (o.w || 0) - dt * 0.4);
        const lv = o.w > 0.7 ? 1 : 0;
        if (lv !== (o.s.c || 0)) {
          G.setObj(o, { c: lv });
          if (lv) sfx('ice', o);
        }
        if (o.w > 1.3) crack(o);
        return;
      }
      if ((o.bt -= dt) > 0) return;
      if (o.s.b === 1) {
        G.setObj(o, { b: 2 });
        o.bt = 8;
        o.w = 0;
        tiles(
          r,
          nine(o).filter(k => G.floor.tiles[k] === T.FLOOR),
          T.PIT,
        );
        G.castFx('bm_splash', o.x, o.y, { c: '#bfeaff', r: 34 });
        sfx('splash', o);
        for (const e of foes(r, ground)) {
          if (abs(e.x - o.x) < 24 && abs(e.y - o.y) < 24) dunk(r, e, 46);
        }
      } else {
        restore(r, nine(o));
        G.setObj(o, { b: 0, c: 0 });
        sfx('ice', o);
      }
    },
    on(o, q) {
      if (q.b != null) o.kt = o.t;
    },
    draw(c, o, x, y, k) {
      const b = o.s.b;
      x -= 24;
      y -= 24;
      if (b === 2) {
        const u = min(1, k * 4);
        const z = k > 6.6 ? min(1, (k - 6.6) / 1.4) : 0;
        c.fillStyle = '#16306e';
        c.fillRect(x, y, 48, 48);
        c.fillStyle = '#2a5aa0';
        for (let i = 0; i < 7; i++) {
          c.fillRect(x + 2 + ((i * 17 + floor(G.time * 6)) % 38), y + 4 + i * 6, 7, 1);
        }
        c.fillStyle = '#d4f0ff';
        for (const [a, d, w, h] of [
          [0, 0, 48, 3],
          [0, 0, 3, 48],
          [45, 0, 3, 48],
          [0, 45, 48, 3],
        ]) {
          c.fillRect(x + a, y + d, w, h);
        }
        for (let i = 0; i < 6; i++) {
          const s = 9 - (i % 3) * 2;
          c.fillStyle = '#e8f8ff';
          c.fillRect(x + 6 + ((i * 13) % 34) + sin(G.time + i) * 2, y + 6 + ((i * 19) % 34), s * u, s * 0.6);
        }
        if (z) {
          c.globalAlpha = z * 0.8;
          c.fillStyle = '#a9d4f4';
          c.fillRect(x, y, 48, 48);
          c.globalAlpha = 1;
        }
        return;
      }
      c.globalAlpha = 0.5;
      c.fillStyle = '#7ab4e8';
      c.fillRect(x + 1, y + 1, 46, 46);
      c.globalAlpha = 0.9;
      c.fillStyle = '#d4f0ff';
      for (let i = 0; i < 12; i++) {
        c.fillRect(x + i * 4, y, 2, 1);
        c.fillRect(x + i * 4, y + 47, 2, 1);
        c.fillRect(x, y + i * 4, 1, 2);
        c.fillRect(x + 47, y + i * 4, 1, 2);
      }
      c.fillStyle = '#fff';
      c.fillRect(x + 8, y + 9, 9, 1);
      c.fillRect(x + 30, y + 34, 7, 1);
      c.globalAlpha = 1;
      const n = b ? 8 : o.s.c ? 5 : 2;
      const j = b && G.frame % 4 < 2 ? 1 : 0;
      const pen = G.pen(c);
      for (let i = 0; i < n; i++) {
        const a = i * 2.4 + 1;
        const l = 10 + ((i * 7) % 13);
        pen.line(x + 24 + j, y + 24, x + 24 + cos(a) * l, y + 24 + sin(a) * l, b ? '#fff' : '#3a6ab8');
        pen.line(
          x + 24 + cos(a) * l * 0.6,
          y + 24 + sin(a) * l * 0.6,
          x + 24 + cos(a + 0.6) * l,
          y + 24 + sin(a + 0.6) * l,
          b ? '#fff' : '#3a6ab8',
        );
      }
    },
  });
  dropper('icicles', {
    nm: 'Icicle Cluster',
    tip: 'Shoot it down on whoever is below',
    spr: 'bm_icicles',
    rub: 'bm_iceshards',
    h: 34,
    cd: 13,
    rad: 28,
    dmg: 42,
    st: { slow: 3, stun: 0.6 },
    style: 'ice',
    src: 'an icicle',
    land(o) {
      for (const q of G.objs) {
        if (q.type === 'bm_thin' && q.room === o.room && near(q, o, 44)) crack(q, 0.2);
      }
    },
  });
  B.frost = {
    rule: 'Keep warm',
    tip: 'Away from a lit brazier the cold creeps in and slows you',
    col: '#bfeaff',
    warn: 'AVALANCHE! Find a clear lane',
    snd: 'crumble',
    items: [
      ['thin', 1, 2, { gap: 4 }],
      ['hearth', 2, 2, { gap: 5 }],
      ['iceblock', 2, 3],
      ['icicles', 1, 1],
    ],
    start: () => ({ bz: 0 }),
    all(o, dt) {
      const r = o.room;
      for (const p of G.locals()) {
        if (p.downed || p.dead) continue;
        const w = warmAt(r, p.x, p.y) || p.buffs.bm_warm;
        p.bmCold = G.clamp((p.bmRoom === r ? p.bmCold || 0 : 0) + (w ? -0.5 : o.s.bz ? 0.14 : 0.065) * dt, 0, 1);
        p.bmRoom = r;
        if (p.bmCold >= 1) p.slowMul = min(p.slowMul == null ? 1 : p.slowMul, 0.68);
      }
    },
    *event(o, r) {
      const n = max(5, round(r.w / 4));
      const L = R.shuffle([...Array(n).keys()]);
      const a = L.slice(0, ceilHalf(n));
      const b = L.slice(ceilHalf(n));
      G.setObj(o, { bz: 1 });
      for (const g of [a, b]) {
        if (!live(r)) return;
        for (const i of g) {
          blast(r, {
            shape: 'rect',
            ...colLane(r, i, n),
            delay: 1.7,
            active: 0.6,
            dmg: 1,
            foe: 24,
            st: { slow: 3 },
            style: 'none',
            bm: 'snow',
            src: 'an avalanche',
            every: 0.7,
          });
        }
        G.start(
          (function* () {
            yield 1.8;
            if (live(r)) {
              for (const q of G.objs) {
                if (
                  q.type === 'bm_hearth' &&
                  q.room === r &&
                  q.s.l &&
                  g.some(i => abs(q.x - colLane(r, i, n).x) < W(r) / n / 2)
                ) {
                  G.setObj(q, { l: 0 });
                  G.castFx('smoke', q.x, q.y - 8);
                }
              }
            }
            G.cast('bm_shake', 6);
            G.castSfx('crumble', cx(r), cy(r));
          })(),
        );
        yield 2.3;
      }
      if (live(r)) G.setObj(o, { bz: 0 });
    },
    under(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'snow') laneWarn(c, s, '#bfeaff');
      }
    },
    over(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'snow' && s.t > s.delay - 0.15) {
          const k = (s.t - s.delay + 0.15) / 0.75;
          const y0 = s.y - s.len / 2 - 20;
          const f = y0 + (s.len + 40) * k;
          for (let i = 0; i < 16; i++) {
            const x = s.x - s.w / 2 + (((i * 31) % 100) / 100) * s.w;
            const y = f - ((i * 47) % 70);
            if (y < y0 || y > y0 + s.len + 20) continue;
            G.pen(c).disc(x, y, 4 + (i % 4) * 2, i % 3 ? '#eefaff' : '#a9d4f4');
          }
        }
      }
      for (const p of G.players) {
        if (p.local && p.bmCold > 0.35 && !p.dead) {
          const k = p.bmCold;
          const x = round(p.x);
          const y = round(p.y);
          c.fillStyle = '#0b1030';
          c.fillRect(x - 9, y - 25, 18, 4);
          c.fillStyle = k >= 1 ? (G.frame % 20 < 10 ? '#fff' : '#7ad8ff') : '#7ad8ff';
          c.fillRect(x - 8, y - 24, round(16 * k), 2);
          if (k >= 1) {
            c.globalAlpha = 0.4;
            G.pen(c).ell(x, y - 5, 7, 9, '#a9e4ff');
            c.globalAlpha = 1;
          }
        }
      }
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        const my = c.h >> 1;
        c.blob(mx, my, 5, SPECT);
        c.blob(mx - 5, my, 3, SPECT);
        c.blob(mx + 5, my, 3, SPECT);
        for (const s of [-1, 1]) {
          c.rect(mx + s * 5 - 1, my - 1, 3, 3, T.FLOOR);
          c.mark('thin', mx + s * 5, my);
          c.mark('hearth', mx + s * 8, 3);
        }
        c.mark('iceblock', mx - 1, 3);
        c.mark('iceblock', mx + 1, c.h - 4);
        c.mark('icicles', mx, my);
        c.s4(3, 3, 1, 1, LOWT);
      },
    },
  };
  const ceilHalf = n => Math.ceil(n / 2);
  /** red telegraph for lanes whose strike is drawn by us (style none) */
  function laneWarn(c, s, col) {
    if (s.t > s.delay) return;
    const k = s.t / s.delay;
    c.save();
    c.translate(s.x, s.y);
    c.rotate(s.ang);
    c.globalAlpha = 0.17 + 0.08 * sin(G.time * 24);
    c.fillStyle = '#ff2a4a';
    c.fillRect(-s.len / 2, -s.w / 2, s.len, s.w);
    c.globalAlpha = 0.34;
    c.fillRect(-s.len / 2, (-s.w / 2) * k, s.len, s.w * k);
    c.globalAlpha = 0.9;
    c.strokeStyle = col || '#ff5a6a';
    c.strokeRect(-s.len / 2 + 0.5, -s.w / 2 + 0.5, s.len - 1, s.w - 1);
    c.restore();
  }

  // ============================================================ EMBERFORGE — the lava breathes
  P(
    'trough',
    24,
    20,
    2,
    (px, f) => {
      bx(px, 1, 7, 22, 11, WOOD);
      px(0, 6, 24, 3, IRON[1]);
      px(0, 6, 24, 1, IRON[2]);
      px(3, 7, 18, 3, f ? '#2a2030' : '#3a9ad0');
      if (!f) {
        px(5, 7, 6, 1, '#c8f0ff');
        px(14, 8, 4, 1, '#c8f0ff');
      }
      px(4, 11, 2, 6, IRON[1]);
      px(18, 11, 2, 6, IRON[1]);
      px(0, 14, 24, 2, IRON[1]);
    },
    { oy: 14 },
  );
  P(
    'chain',
    14,
    30,
    2,
    (px, f) => {
      bx(px, 2, 0, 10, 6, IRON);
      for (let j = 0; j < 7; j++) {
        px(6, 6 + j * 3, 2, 2, j % 2 ? IRON[1] : IRON[2]);
      }
      px.disc(7, 26 + (f ? 1 : 0), 3.4, '#c8862a');
      px.disc(7, 26 + (f ? 1 : 0), 1.6, '#1c1418');
    },
    { oy: 27 },
  );
  P(
    'gate',
    18,
    34,
    1,
    px => {
      for (const x of [1, 7, 13]) {
        px(x, 0, 4, 30, IRON[1]);
        px(x, 0, 1, 30, IRON[2]);
        px(x + 3, 0, 1, 30, IRON[0]);
        px(x, 30, 4, 1, IRON[2]);
        px(x + 1, 31, 2, 2, IRON[2]);
      }
      for (const y of [4, 14, 24]) {
        px(0, y, 18, 3, IRON[1]);
        px(0, y, 18, 1, '#e8783a');
      }
    },
    { oy: 30 },
  );
  P(
    'bellow',
    26,
    22,
    2,
    (px, f) => {
      const h = f ? 5 : 11;
      px(2, 18, 22, 3, WOOD[0]);
      bx(px, 3, 17 - h, 18, h, ['#5a1c1a', '#a03a2a', '#e06a4a']);
      for (let i = 1; i < 4; i++) px(3, 17 - h + (i * h) / 4, 18, 1, '#5a1c1a');
      bx(px, 1, 14 - h, 22, 4, WOOD);
      px(22, 12, 4, 5, IRON[1]);
      px(24, 11, 2, 7, '#e8783a');
    },
    { oy: 17 },
  );
  def('trough', {
    nm: 'Quenching Trough',
    tip: 'Tip it: lava nearby sets into walkable crust',
    r: 9,
    solid: true,
    block: true,
    verb: 'Tip',
    cd: 12,
    go(o, a) {
      const r = o.room;
      const L = roomTiles(r, T.HAZ).filter(k => hypot(kx(k) - o.x, ky(k) - o.y) < 78);
      sfx('steam', o);
      G.castFx('bm_splash', o.x, o.y, { c: '#bfeaff', r: 60 });
      G.castFx('smoke', o.x, o.y, { n: 20, color: '#dde' });
      for (const e of foes(r, e => near(e, o, 60 + e.r))) {
        hit(e, 16, { st: { stun: 1.2 }, kb: 120, a: G.ang(o.x, o.y, e.x, e.y), pid: a.pid });
      }
      if (L.length) crust(r, L);
    },
    draw(c, o, x, y) {
      shade(c, x, y + 3, 11);
      G.draw(c, 'bm_trough', o.s.cd ? 1 : 0, x, y);
      dial(c, o, x, y + 6, 12, '#7ad8ff');
    },
  });
  function crust(r, L) {
    tiles(r, L, T.FLOOR);
    G.addObj('bm_crust', cx(r), cy(r), { l: L }, r);
  }
  def('crust', {
    nm: 'Cooling Crust',
    r: 1,
    flat: true,
    temp: true,
    upd(o) {
      if (o.t > 8.6 && !o.s.w) G.setObj(o, { w: 1 });
      if (o.t > 10) {
        o.gone = 1;
        restore(o.room, o.s.l);
        G.delObj(o);
      }
    },
    all(o) {
      o.dx = G.cam.x;
      o.dy = G.cam.y;
    },
    draw(c, o) {
      const w = o.s.w;
      const heat = w ? 0.5 + 0.5 * sin(o.t * 16) : max(0, 1 - o.t * 0.5);
      for (const k of o.s.l) {
        const x = kx(k) - 8;
        const y = ky(k) - 8;
        const h = (k * 7919) % 5;
        c.fillStyle = '#2a1c22';
        c.fillRect(x, y, 16, 16);
        c.fillStyle = '#4a363a';
        c.fillRect(x + 1, y + 1, 7 + h, 6);
        c.fillRect(x + 6 - h / 2, y + 9, 8, 5);
        c.fillStyle = '#6a5254';
        c.fillRect(x + 1, y + 1, 6 + h, 1);
        if (heat > 0) {
          c.globalAlpha = heat;
          c.fillStyle = '#ff8a2a';
          c.fillRect(x + 9 + (h % 3), y, 1, 9);
          c.fillRect(x + 2, y + 8, 12, 1);
          c.globalAlpha = 1;
        }
      }
    },
  });
  def('chain', {
    nm: 'Gate Chain',
    tip: 'Pull it: the gate slams down on whoever is under it',
    r: 6,
    solid: true,
    block: true,
    verb: 'Pull',
    cd: 3,
    go(o, a) {
      const L = gatesOf(o);
      if (!L.length) return false;
      sfx('gear', o);
      const dn = !L[0].s.d;
      for (const g of L) {
        if (dn) {
          G.setObj(g, { d: 1 });
          g.dn = 0.7;
          g.up = 9;
          blast(o.room, {
            shape: 'rect',
            x: g.x,
            y: g.y,
            len: 18,
            w: 18,
            ang: 0,
            delay: 0.7,
            dmg: 1,
            foe: 40,
            st: { stun: 1 },
            kb: 90,
            pid: a.pid,
            style: 'blast',
            quiet: 1,
            src: 'a portcullis',
            sfx: 'stomp',
          });
        } else {
          G.setObj(g, { d: 0 });
          g.up = 0;
        }
      }
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 2, 6);
      G.draw(c, 'bm_chain', k < 0.3 ? 1 : 0, x, y);
      twinkle(c, o, x, y - 4);
    },
  });
  const gatesOf = o =>
    G.objs
      .filter(g => g.type === 'bm_gate' && g.room === o.room)
      .sort((a, b) => G.dist(a.x, a.y, o.x, o.y) - G.dist(b.x, b.y, o.x, o.y))
      .slice(0, 3);
  def('gate', {
    nm: 'Portcullis',
    r: 8,
    solid: o => o.s.d === 2,
    may: 1,
    block: o => o.s.d === 2,
    init(o) {
      o.s.d = o.s.d || 0;
    },
    upd(o, dt) {
      if (o.s.d === 1 && (o.dn -= dt) <= 0) {
        for (const p of folk(o.room)) {
          if (near(p, o, 16) && abs(p.x - o.x) < 13 && abs(p.y - o.y) < 13) {
            fling(p, G.ang(o.x, o.y, p.x, p.y + 0.1), 220);
          }
        }
        G.setObj(o, { d: 2 });
      }
      if (o.s.d === 2 && (o.up -= dt) <= 0) G.setObj(o, { d: 0 });
    },
    on(o, q) {
      if (q.d != null) o.st = o.t;
    },
    draw(c, o, x, y) {
      const u = o.t - (o.st == null ? -9 : o.st);
      const z = o.s.d === 2 ? 0 : o.s.d === 1 ? 24 * (1 - min(1, u / 0.7) ** 4) : min(24, u * 50);
      if (z > 20) {
        c.globalAlpha = 0.5;
        c.fillStyle = '#1c1418';
        for (const i of [-7, -1, 5]) c.fillRect(x + i, y + 1, 3, 3);
        c.globalAlpha = 0.85;
        const s = G.sprites.bm_gate;
        c.drawImage(s.frames[0], 0, 24, s.w, 11, x - s.ox, y - 34, s.w, 11);
        c.globalAlpha = 1;
      } else {
        shade(c, x, y + 2, 9);
        G.draw(c, 'bm_gate', 0, x, y - z);
      }
    },
  });
  def('bellow', {
    nm: 'War Bellows',
    tip: 'Hit it: a gout of fire that blows foes and shots away',
    r: 9,
    solid: true,
    block: true,
    verb: 'Pump',
    cd: 8,
    go(o, a) {
      const r = o.room;
      G.setObj(o, { a: G.r2(a.ang) });
      sfx('steam', o);
      blast(r, {
        shape: 'cone',
        x: o.x,
        y: o.y,
        ang: a.ang,
        len: 92,
        arc: 1,
        delay: 0.6,
        active: 0.4,
        dmg: 1,
        foe: 20,
        kb: 300,
        st: { burn: a.el === 'fire' ? 5 : 2.5 },
        pid: a.pid,
        style: 'fire',
        el: 'fire',
        src: 'the bellows',
        sfx: 'fireball',
      });
      G.start(
        (function* () {
          yield 0.62;
          if (live(r)) G.clearBullets(o.x + cos(a.ang) * 50, o.y + sin(a.ang) * 50, 52);
        })(),
      );
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 3, 11);
      G.draw(
        c,
        'bm_bellow',
        k < 0.6 || (o.s.cd && k > 1) ? (k < 0.6 ? 0 : 1) : 0,
        x + (k < 0.6 ? sin(o.t * 60) : 0),
        y,
        { flip: o.s.a != null && cos(o.s.a) < 0 },
      );
    },
  });
  B.forge = {
    rule: 'The lava breathes',
    tip: 'Pools swell and shrink. The edges glow before they rise',
    col: '#ffb45a',
    warn: 'They are pouring the crucible',
    snd: 'fire',
    items: [
      ['trough', 1, 2, { gap: 5 }],
      ['gate', 1, 1, { line: 3, with: 'chain', gap: 3 }],
      ['bellow', 1, 1],
    ],
    prep(c, r, R) {
      if (c.t.filter(t => t === T.HAZ).length > 5) return;
      for (let i = 0; i < 2; i++) c.blob(R.i(5, c.w - 6), R.i(4, c.h - 5), 1, T.HAZ);
    },
    data(r, R, f) {
      const w = f.w;
      const S = new Set();
      const no = new Set();
      for (const q of [...r.data.bm, ...(r.data.props || [])]) {
        for (let j = -1; j < 2; j++) {
          for (let i = -1; i < 2; i++) no.add((q.y + j) * w + q.x + i);
        }
      }
      for (let y = r.y + 1; y < r.y + r.h - 1; y++) {
        for (let x = r.x + 1; x < r.x + r.w - 1; x++) {
          const k = y * w + x;
          if (
            f.tiles[k] === T.FLOOR &&
            !no.has(k) &&
            !doorNear(r, x, y, 5) &&
            [1, -1, w, -w].some(d => f.tiles[k + d] === T.HAZ)
          ) {
            S.add(k);
          }
        }
      }
      const base = new Set((r.data.props || []).map(p => p.y * w + p.x));
      for (const q of r.data.bm) {
        for (const k of cells(q, w)) base.add(k);
      }
      const L = R.shuffle([...S]);
      const out = [];
      if (whole(f, r, new Set([...base, ...L]))) {
        out.push(...L);
      } else {
        for (let i = 0; i < L.length; i += 4) {
          const g = L.slice(i, i + 4);
          if (whole(f, r, new Set([...base, ...out, ...g]))) out.push(...g);
        }
      }
      r.data.shore = out;
    },
    start: () => ({ t: 0 }),
    begin(o) {
      o.tide = 7;
    },
    host(o, dt) {
      const r = o.room;
      const L = r.data.shore || [];
      const f = G.floor;
      if ((o.tide -= dt) <= 0 && L.length) {
        if (o.s.t === 0) {
          G.setObj(o, { t: 1 });
          o.tide = 1.5;
          sfx('laserCharge', { x: cx(r), y: cy(r) });
        } else if (o.s.t === 1) {
          tiles(
            r,
            L.filter(k => f.tiles[k] === T.FLOOR && !G.objs.some(q => q.type === 'bm_crust' && q.s.l.includes(k))),
            T.HAZ,
          );
          G.setObj(o, { t: 2 });
          o.tide = 5.5;
          sfx('fire', { x: cx(r), y: cy(r) });
        } else {
          restore(
            r,
            L.filter(k => f.tiles[k] === T.HAZ),
          );
          G.setObj(o, { t: 0 });
          o.tide = 8;
        }
      }
      if (G.frame % 30 === 0) {
        for (const e of foes(r, ground)) {
          if (G.tileAt(e.x, e.y) === T.HAZ) hit(e, 6, { st: { burn: 1 } });
        }
      }
      if (G.frame % 10 === 0) {
        const q = SRC.find(q => q.el === 'ice');
        if (q && !(o.iceT > G.time)) {
          const X = q.s ? q.s.x + cos(q.s.ang || 0) * (q.s.len || 0) * 0.6 : q.x;
          const Y = q.s ? q.s.y + sin(q.s.ang || 0) * (q.s.len || 0) * 0.6 : q.y;
          const C = roomTiles(r, T.HAZ).filter(k => hypot(kx(k) - X, ky(k) - Y) < 34);
          if (C.length) {
            o.iceT = G.time + 0.8;
            crust(r, C);
            G.castSfx('steam', X, Y);
          }
        }
      }
    },
    *event(o, r) {
      for (let i = 0; i < 2 && live(r); i++) {
        const p = R.pick(folk(r));
        if (!p) return;
        const a = R.range(0, PI);
        const n = 260;
        blast(r, {
          shape: 'rect',
          x: p.x,
          y: p.y,
          len: n * 2,
          w: 26,
          ang: a,
          delay: 1.4,
          active: 2.6,
          dmg: 1,
          foe: 14,
          st: { burn: 2 },
          style: 'fire',
          bm: 'pour',
          el: 'fire',
          src: 'a crucible’s worth of bronze',
          sfx: 'fireball',
        });
        yield 1.9;
      }
    },
    under(c, o, r) {
      if (o.s.t !== 1) return;
      const k = 0.35 + 0.3 * sin(G.time * 14);
      for (const q of r.data.shore || []) {
        if (G.floor.tiles[q] !== T.FLOOR) continue;
        const x = kx(q) - 8;
        const y = ky(q) - 8;
        c.globalAlpha = k;
        c.fillStyle = '#ff5a1a';
        c.fillRect(x, y, 16, 16);
        c.globalAlpha = 1;
        c.fillStyle = '#ffd84a';
        c.fillRect(x + 3, y + 7, 5, 1);
        c.fillRect(x + 7, y + 8, 6, 1);
        c.fillRect(x + 7, y + 3, 1, 5);
      }
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        const my = c.h >> 1;
        c.rect(5, 3, 3, c.h - 6, T.HAZ);
        c.rect(c.w - 8, 3, 3, c.h - 6, T.HAZ);
        c.rect(5, my - 1, 3, 3, T.FLOOR);
        c.rect(c.w - 8, my - 1, 3, 3, T.FLOOR);
        c.group([-1, 0, 1].map((j, i) => ({ t: 'gate', x: 9, y: my + j, s: { i, v: 1 } })));
        c.mark('chain', 9, my - 3);
        c.mark('trough', mx, my - 2 > 3 ? 3 : 2);
        c.mark('trough', mx, c.h - 4);
        c.mark('bellow', mx + 3, my + 1);
      },
    },
  };

  // ============================================================ SANDGLASS TOMB — half the room is running late
  const SAND = ['#8a5a34', '#d8ac68', '#f8dc9a'];
  const TEAL = ['#14566a', '#2fd0bc', '#a8ffe4'];
  P(
    'column',
    20,
    34,
    2,
    (px, f) => {
      if (f) {
        px(1, 26, 18, 7, SAND[0]);
        px(2, 26, 16, 5, SAND[1]);
        px(2, 26, 16, 1, SAND[2]);
        px(5, 28, 10, 2, SAND[0]);
        return;
      }
      bx(px, 3, 5, 14, 25, SAND);
      px(1, 0, 18, 6, SAND[1]);
      px(1, 0, 18, 2, SAND[2]);
      px(1, 28, 18, 5, SAND[0]);
      px(1, 28, 18, 1, SAND[2]);
      px(3, 9, 14, 2, TEAL[1]);
      px(3, 22, 14, 2, TEAL[1]);
      px(8, 13, 4, 7, SAND[0]);
      px(9, 14, 2, 2, TEAL[2]);
    },
    { oy: 27 },
  );
  P(
    'obelisk',
    18,
    44,
    2,
    (px, f) => {
      for (let j = 0; j < 38; j++) {
        const w = 4 + j * 0.18;
        px(9 - w, j + 3, w * 2, 1, SAND[1]);
        px(9 - w, j + 3, 2, 1, SAND[2]);
        px(9 + w - 2, j + 3, 2, 1, SAND[0]);
      }
      px(7, 0, 4, 4, '#ffd84a');
      px(8, 0, 1, 3, '#fff');
      for (let i = 0; i < 4; i++) {
        px(7, 12 + i * 6, 4, 1, TEAL[0]);
        px(8, 14 + i * 6, 2, 2, TEAL[1]);
      }
      px(0, 40, 18, 4, SAND[0]);
      px(0, 40, 18, 1, SAND[2]);
      if (f) px.line(4, 22, 14, 26, SAND[0], 2);
    },
    { oy: 40 },
  );
  P(
    'plate',
    24,
    20,
    2,
    (px, f) => {
      bx(px, 0, 0, 24, 20, f ? [SAND[0], '#b08a50', '#c8a060'] : SAND);
      bx(px, 4, 3, 16, 13, f ? ['#6a4428', '#8a6038', '#a87a48'] : ['#a87a48', '#c89a5a', '#fff0c0']);
      px(9, 6, 6, 6, f ? '#ff5a3a' : TEAL[1]);
      px(11, 7, 2, 4, '#1c1026');
      px(10, 8, 4, 2, '#1c1026');
    },
    {},
  );
  P(
    'turnglass',
    22,
    30,
    1,
    px => {
      px(1, 0, 20, 4, '#c8902a');
      px(1, 0, 20, 1, '#ffe08a');
      px(1, 26, 20, 4, '#a8701c');
      px(1, 26, 20, 1, '#ffd05a');
      px(2, 4, 2, 22, '#a8701c');
      px(18, 4, 2, 22, '#7a4c14');
      for (let j = 0; j < 11; j++) {
        const w = 7 - j * 0.55;
        px(11 - w, 4 + j, w * 2, 1, '#8ae0e0');
        px(11 - w, 25 - j, w * 2, 1, '#8ae0e0');
      }
      px(6, 8, 10, 3, '#ffd96a');
      px(8, 11, 6, 2, '#ffd96a');
      px(10, 13, 2, 9, '#fff0c4');
      px(6, 22, 10, 4, '#ffd96a');
      px(6, 5, 1, 4, '#fff');
    },
    { oy: 15 },
  );
  def('column', {
    nm: 'Sinking Column',
    tip: 'Cover that comes and goes as the hours turn',
    r: 8,
    solid: o => o.s.u === 1,
    may: 1,
    block: o => o.s.u === 1,
    init(o) {
      if (o.s.u == null) o.s.u = 1;
    },
    upd(o, dt) {
      const q = ctlOf(o.room);
      if (!q) return;
      const w = q.s.side ^ (o.s.q || 0) ? 1 : 0;
      if (w === o.s.u) return;
      if (w) {
        if (folk(o.room).some(p => near(p, o, 17))) return;
        for (const e of foes(o.room, e => near(e, o, 16))) {
          hit(e, 20, { kb: 260, a: G.ang(o.x, o.y, e.x, e.y + 0.1), st: { stun: 0.8 } });
        }
      }
      G.setObj(o, { u: w });
      if (o.id % 3 === 0) sfx('crumble', o);
      G.castFx('dust', o.x, o.y + 4);
    },
    on(o, q) {
      if (q.u != null) o.st = o.t;
    },
    draw(c, o, x, y) {
      const k = min(1, (o.t - (o.st == null ? -9 : o.st)) / 0.4);
      const z = o.s.u ? 1 - k : k;
      const H = 26;
      if (z >= 1) return G.draw(c, 'bm_column', 1, x, y);
      shade(c, x, y + 4, 10);
      const s = G.sprites.bm_column;
      const im = s.frames[0];
      const h = round(s.h - H * z);
      c.drawImage(im, 0, 0, s.w, h, x - s.ox, y - s.oy + s.h - h, s.w, h);
    },
  });
  toppler('obelisk', {
    nm: 'Leaning Obelisk',
    tip: 'One push and it falls. Mind which way',
    r: 8,
    spr: 'bm_obelisk',
    len: 58,
    w: 22,
    dmg: 48,
    src: 'an obelisk',
  });
  def('plate', {
    nm: 'Buried Trap',
    tip: 'Goes off under anything that steps on it. Lure them',
    r: 11,
    flat: true,
    cd: 4,
    shot: true,
    go(o, a) {
      sfx('click', o);
      blast(o.room, {
        shape: 'circle',
        x: o.x,
        y: o.y,
        r: 28,
        delay: 0.65,
        dmg: 1,
        foe: 36,
        kb: 120,
        st: { stun: 0.5 },
        pid: a.pid,
        style: 'blast',
        color: '#f2d58e',
        src: 'a four-thousand-year-old grudge',
        sfx: 'explode',
      });
    },
    upd(o) {
      if (!o.s.cd && [...folk(o.room).filter(p => !(p.dashT > 0)), ...foes(o.room, ground)].some(q => near(q, o, 12))) {
        G.objTypes.bm_plate.goNow(o, {});
      }
    },
    draw(c, o, x, y) {
      G.draw(c, 'bm_plate', o.s.cd ? 1 : 0, x, y);
    },
  });
  def('turnglass', {
    nm: 'Great Hourglass',
    tip: 'Turn it: slow time swaps sides, and shots in it stop',
    r: 8,
    solid: true,
    block: true,
    light: 50,
    verb: 'Turn',
    cd: 9,
    go(o) {
      const q = ctlOf(o.room);
      if (!q) return false;
      q.turn = 12;
      G.setObj(q, { side: q.s.side ? 0 : 1, w: 0 });
      sfx('chime', o);
      G.clearBullets(
        cx(o.room) + (q.s.ax ? 0 : ((q.s.side ? 1 : -1) * W(o.room)) / 4),
        cy(o.room) + (q.s.ax ? ((q.s.side ? 1 : -1) * sx(o.room)) / 4 : 0),
        110,
      );
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 14, 10);
      G.draw(c, 'bm_turnglass', 0, x, y, { rot: k < 0.6 ? (k / 0.6) * PI : 0.001 });
      dial(c, o, x, y + 17, 9, '#2fd0bc');
    },
  });
  def('sinkhole', {
    nm: 'Sand Plug',
    tip: 'Break it: the floor drains, dragging foes in',
    r: 9,
    flat: true,
    shotEl: 1,
    er: 9,
    cd: 13,
    light: 20,
    go(o, a) {
      o.pull = 4.5;
      o.pid = a.pid;
      sfx('wind', o);
    },
    el(o, el, q) {
      G.objTypes.bm_sinkhole.goNow(o, { pid: q.pid });
    },
    upd(o, dt) {
      if (!(o.pull > 0)) return;
      o.pull -= dt;
      for (const e of foes(o.room, e => near(e, o, 66) && light(e))) {
        const a = G.ang(e.x, e.y, o.x, o.y);
        if (G.dist(e.x, e.y, o.x, o.y) > 6) {
          G.move(e, cos(a) * 62 * dt, sin(a) * 62 * dt, min(7, e.r), false);
        }
      }
      if (G.frame % 30 === 0) {
        for (const e of foes(o.room, e => near(e, o, 30))) hit(e, 9, { st: { slow: 1 }, pid: o.pid });
      }
    },
    all(o, dt) {
      if (o.s.cd && o.t - o.kt < 4.5) {
        for (const p of G.locals()) {
          if (near(p, o, 60) && !(p.dashT > 0)) {
            const a = G.ang(p.x, p.y, o.x, o.y);
            G.move(p, cos(a) * 34 * dt, sin(a) * 34 * dt, 4, false);
          }
        }
      }
    },
    draw(c, o, x, y, k) {
      const on = o.s.cd && k < 4.5;
      if (on) {
        const u = min(1, k * 3) * min(1, (4.5 - k) * 3);
        for (let i = 5; i > 0; i--) disc(c, x, y, i * 12 * u, i % 2 ? '#a87a48' : '#c89a5a', 0.55);
        disc(c, x, y, 7 * u, '#2a1420', 0.9);
        c.fillStyle = '#fff0c0';
        for (let i = 0; i < 16; i++) {
          const q = (G.time * 0.8 + i / 16) % 1;
          const a = i * 2.4 + q * 5;
          const d = 60 * (1 - q) * u;
          c.fillRect(x + cos(a) * d, y + sin(a) * d, 2, 1);
        }
      } else {
        G.pen(c).ell(x, y, 11, 8, SAND[0]);
        G.pen(c).ell(x, y - 1, 10, 7, o.s.cd ? '#9a7040' : SAND[1]);
        if (!o.s.cd) {
          ringD(c, x, y - 1, 6, TEAL[1], 0.9, 0);
          c.fillStyle = '#1c1026';
          c.fillRect(x - 1, y - 3, 2, 5);
        }
      }
    },
  });
  const slowHalf = (o, x, y) => {
    const r = o.room;
    const h = o.s.ax ? (y > cy(r) ? 1 : 0) : x > cx(r) ? 1 : 0;
    return h === o.s.side;
  };
  B.sands = {
    rule: 'Half the room is running late',
    tip: 'In the teal half, foes and their shots crawl. It swaps when the glass turns',
    col: '#a8ffe4',
    warn: 'Sandstorm! Stay close to what you can see',
    snd: 'wind',
    items: [
      ['turnglass', 1, 1],
      ['column', 3, 4, { s: R => ({ q: R.i(0, 1) }) }],
      ['obelisk', 1, 2],
      ['plate', 2, 2],
      ['sinkhole', 1, 1, { gap: 4 }],
    ],
    start: r => ({ side: R.i(0, 1), ax: r.w > 20 ? 0 : 1, w: 0, st: 0 }),
    begin(o) {
      o.turn = 11;
    },
    host(o, dt) {
      if ((o.turn -= dt) <= 0) {
        if (o.s.w) {
          G.setObj(o, { side: o.s.side ? 0 : 1, w: 0 });
          o.turn = 11;
          sfx('chime', { x: cx(o.room), y: cy(o.room) });
        } else {
          G.setObj(o, { w: 1 });
          o.turn = 1.2;
        }
      }
      if (G.frame % 12 === 0) {
        for (const e of foes(o.room, e => slowHalf(o, e.x, e.y))) G.addStatus(e, 'slow', 0.3);
      }
    },
    all(o, dt) {
      for (const b of G.bullets) {
        if (b.team === 'e' && b.life > 0 && !(b.delay > 0) && slowHalf(o, b.x, b.y) && G.inRoom(o.room, b.x, b.y)) {
          const k = 0.52;
          b.x -= cos(b.a) * b.s * dt * k;
          b.y -= sin(b.a) * b.s * dt * k;
          b.life += dt * k;
          b.t -= dt * k;
          if (b.acc) b.s -= b.acc * dt * k;
          if (b.w) b.a -= b.w * dt * k;
        }
      }
      for (const p of G.locals()) {
        if (G.inRoom(o.room, p.x, p.y)) {
          if (slowHalf(o, p.x, p.y) && p.slowMul == null) p.slowMul = 0.86;
          if (o.s.st === 2 && !(p.dashT > 0) && !p.downed && !lee(p.x, p.y, o.s.wd || 0)) {
            G.move(p, DX[o.s.wd || 0] * 24 * dt, 0, 4, false);
          }
        }
      }
    },
    *event(o, r) {
      G.setObj(o, { st: 1, wd: R.pick([0, 2]) });
      if (!(yield* wait(r, 1.5))) return;
      G.setObj(o, { st: 2 });
      yield* wait(r, 6.5);
      if (live(r)) G.setObj(o, { st: 0 });
    },
    under(c, o, r) {
      const u = min(1, since(o, 'side') * 2.5);
      const s = o.s.side;
      const ax = o.s.ax;
      const x = r.x * 16;
      const y = r.y * 16;
      const w = W(r);
      const h = sx(r);
      const X = ax ? x : x + (s ? w / 2 : 0);
      const Y = ax ? y + (s ? h / 2 : 0) : y;
      const w2 = ax ? w : w / 2;
      const h2 = ax ? h / 2 : h;
      c.globalAlpha = 0.2 * u;
      c.fillStyle = '#2fd0bc';
      c.fillRect(X, Y, w2, h2);
      if (o.s.w && G.frame % 16 < 8) {
        c.globalAlpha = 0.13;
        c.fillRect(ax ? x : x + (s ? 0 : w / 2), ax ? y + (s ? 0 : h / 2) : y, w2, h2);
      }
      c.globalAlpha = 0.8;
      c.fillStyle = '#a8ffe4';
      if (ax) {
        for (let i = 0; i < w; i += 8) c.fillRect(x + i, y + h / 2, 4, 1);
      } else {
        for (let i = 0; i < h; i += 8) c.fillRect(x + w / 2, y + i, 1, 4);
      }
      for (let i = 0; i < 12; i++) {
        const q = (G.time * 0.12 + i * 0.37) % 1;
        c.globalAlpha = 0.7 * sin(q * PI) * u;
        c.fillRect(X + (((i * 71) % 100) / 100) * w2, Y + (1 - q) * h2, 2, 2);
      }
      c.globalAlpha = 1;
    },
    veil(c, o, r) {
      const s = o.s.st;
      if (!s && since(o, 'st') > 1) return;
      const u =
        s === 1
          ? min(1, since(o, 'st') / 1.5) * 0.45
          : s === 2
            ? min(1, 0.45 + since(o, 'st'))
            : max(0, 1 - since(o, 'st'));
      const x = r.x * 16;
      const y = r.y * 16 - 24;
      const w = W(r);
      const h = sx(r) + 24;
      const d = o.s.wd ? -1 : 1;
      c.fillStyle = '#a8743a';
      c.globalAlpha = 0.16 * u;
      c.fillRect(x, y, w, h);
      for (const R0 of [96, 72]) {
        c.globalAlpha = 0.4 * u;
        c.beginPath();
        c.rect(x, y, w, h);
        const L = G.locals().filter(p => !p.dead);
        if (L.length === 1) c.arc(L[0].x, L[0].y - 4, R0 + sin(G.time * 2) * 3, 0, TAU);
        c.fill('evenodd');
      }
      c.globalAlpha = 1;
      c.save();
      c.beginPath();
      c.rect(x, y, w, h);
      c.clip();
      for (let i = 0; i < 60; i++) {
        const v = ((i * 41) % 100) / 100;
        const q = (G.time * (0.8 + (i % 5) * 0.2) + i * 0.173) % 1;
        c.globalAlpha = (0.3 + (i % 3) * 0.15) * u;
        c.fillStyle = i % 3 ? '#f2d58e' : '#8a5a34';
        c.fillRect(
          d > 0 ? x + q * w : x + w - q * w,
          y + v * h + sin(G.time * 3 + i) * 4,
          12 + (i % 4) * 6,
          1 + (i % 2),
        );
      }
      c.restore();
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        let k = 0;
        for (let x = 4; x < c.w - 3; x += 5) {
          for (const y of [4, c.h - 5]) c.mark('column', x, y, { q: k++ % 2 });
        }
        c.mark('turnglass', mx, (c.h >> 1) - 2);
        c.mark('plate', mx - 4, c.h >> 1);
        c.mark('plate', mx + 4, c.h >> 1);
        c.mark('obelisk', 6, c.h >> 1);
        c.mark('obelisk', c.w - 7, c.h >> 1);
      },
    },
  };

  // ============================================================ VOID OBSERVATORY — down is a matter of opinion
  const VIO = ['#2a1a5a', '#6a48d0', '#b8a0ff'];
  const GOLD = ['#7a5a1c', '#d8a83a', '#fff0b0'];
  P(
    'well',
    28,
    24,
    2,
    (px, f) => {
      px.ell(14, 17, 13, 6, VIO[0]);
      px.ell(14, 16, 12, 5, GOLD[0]);
      px.ell(14, 15.4, 11, 4.4, GOLD[1]);
      px.ell(14, 15.6, 8, 3, f ? '#e8d8ff' : '#120a2c');
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        px(13 + cos(a) * 11, 15 + sin(a) * 4.6, 2, 2, '#fff6c8');
      }
      px(13, 6, 2, 7, GOLD[1]);
      orb(px, 14, 5, 4, f ? ['#a83a7a', '#ff7ad0', '#ffe0f4', '#fff'] : ['#2a4aa8', '#5a9af0', '#d0ecff', '#fff']);
    },
    { oy: 16 },
  );
  P('rock', 18, 16, 3, (px, f) => {
    const Q = G.rng(20 + f);
    px.ell(9, 8, 8, 6.6, '#3a3058');
    px.ell(8.4, 7.2, 6.8, 5.4, '#6a5c90');
    px.ell(6.6, 5.4, 3.6, 2.6, '#a89ac8');
    for (let i = 0; i < 4; i++) px(Q.i(5, 12), Q.i(5, 11), 2, 1, '#3a3058');
    px(12, 9, 2, 2, '#8fe6ff');
  });
  P(
    'star',
    14,
    26,
    1,
    px => {
      bx(px, 3, 20, 8, 5, GOLD);
      px(6, 10, 2, 11, GOLD[1]);
      px(6, 10, 1, 11, GOLD[2]);
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2;
        px.line(7, 6, 7 + cos(a) * 6, 6 + sin(a) * 6, '#ffe89a', 2);
      }
      px.disc(7, 6, 3, '#fff');
    },
    { oy: 21 },
  );
  P(
    'stardoor',
    26,
    32,
    3,
    (px, f) => {
      px.ell(13, 15, 12, 14, GOLD[0]);
      px.ell(12.6, 14.6, 11, 13, GOLD[1]);
      px.ell(13, 15, 9, 11, '#0a0624');
      for (let i = 0; i < 22; i++) {
        const k = i / 22;
        const a = k * 9 + f * 2.09;
        const r = 9 * (1 - k);
        px(13 + cos(a) * r * 0.9, 15 + sin(a) * r * 1.1, 2, 2, ['#3a2a9a', '#6a5cf0', '#9fd8ff', '#fff'][floor(k * 4)]);
      }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        px(12 + cos(a) * 11, 14 + sin(a) * 13, 2, 2, GOLD[2]);
      }
      px(5, 28, 16, 3, GOLD[0]);
      px(5, 28, 16, 1, GOLD[2]);
    },
    { oy: 25, fps: 8 },
  );
  def('well', {
    nm: 'Gravity Engine',
    tip: 'Wake it: drags foes and shots in, then hurls them out',
    r: 8,
    solid: true,
    block: true,
    light: 50,
    verb: 'Wake',
    cd: 11,
    go(o, a) {
      o.pull = 3.6;
      o.pid = a.pid;
      sfx('portal', o);
    },
    upd(o, dt) {
      if (!(o.pull > 0)) return;
      o.pull -= dt;
      for (const e of foes(o.room, e => light(e) || (G.enemies[e.type].fly && !G.enemies[e.type].anchored))) {
        const D = G.dist(e.x, e.y, o.x, o.y);
        if (D < 96 && D > 16) {
          const a = G.ang(e.x, e.y, o.x, o.y);
          G.move(e, cos(a) * 78 * dt, sin(a) * 78 * dt, min(7, e.r), G.enemies[e.type].fly);
        }
      }
      if (o.pull <= 0) {
        sfx('explode', o);
        G.castFx('bm_ring', o.x, o.y, { r: 70, c: '#ff7ad0', l: 0.35 });
        for (const e of foes(o.room, e => near(e, o, 70 + e.r))) {
          hit(e, 30, { kb: 380, a: G.ang(o.x, o.y, e.x, e.y), st: { stun: 0.8 }, pid: o.pid });
        }
      }
    },
    all(o, dt) {
      if (!(o.s.cd && o.t - o.kt < 3.6)) return;
      for (const b of G.bullets) {
        if (b.team === 'e' && b.life > 0 && !(b.delay > 0)) {
          const d = hypot(b.x - o.x, b.y - o.y);
          if (d < 11) {
            b.life = 0;
            b.end = null;
          } else if (d < 96) b.a = G.turn(b.a, G.ang(b.x, b.y, o.x, o.y), 3.4 * dt);
        }
      }
      for (const p of G.locals()) {
        if (near(p, o, 90) && !(p.dashT > 0)) {
          const a = G.ang(p.x, p.y, o.x, o.y);
          G.move(p, cos(a) * 26 * dt, sin(a) * 26 * dt, 4, false);
        }
      }
    },
    draw(c, o, x, y, k) {
      const on = o.s.cd && k < 3.6;
      if (on) {
        ringD(c, x, y, 96, '#b8a0ff', 0.5);
        for (let i = 0; i < 4; i++) {
          const q = 1 - ((G.time * 0.9 + i / 4) % 1);
          c.globalAlpha = 0.5 * (1 - q);
          c.strokeStyle = '#ff7ad0';
          c.beginPath();
          c.arc(x, y, q * 92 + 4, 0, TAU);
          c.stroke();
        }
        c.globalAlpha = 1;
      }
      G.draw(c, 'bm_well', on ? 1 : 0, x + (on && k > 3 ? sin(o.t * 70) : 0), y);
      if (!on) dial(c, o, x, y + 9, 11, '#b8a0ff');
    },
  });
  def('orrery', {
    nm: 'Little Orrery',
    tip: 'Its moons are cover. Shoot one and it flies',
    r: 5,
    solid: true,
    light: 44,
    use: false,
    draw(c, o, x, y) {
      ringD(c, x, y - 2, 34, '#d8a83a', 0.4);
      shade(c, x, y + 3, 6);
      G.draw(c, 'bm_star', 0, x, y);
      G.glow(c, x, y - 15, 18, '#ffe89a', 0.3);
    },
    upd(o, dt) {
      const n = G.objs.filter(q => q.type === 'bm_moon' && q.s.o === o.id).length;
      if (n < 3) {
        o.re = (o.re == null ? 0 : o.re) - dt;
        if (o.re <= 0) {
          o.re = 6;
          if (o.room) {
            for (let i = 0; i < 3; i++) {
              if (!G.objs.some(q => q.type === 'bm_moon' && q.s.o === o.id && q.s.i === i && !q.s.g)) {
                G.addObj(
                  'bm_moon',
                  o.x,
                  o.y,
                  { o: o.id, i, ox: o.x, oy: o.y, a: G.r2((o.t * 0.9 + (i * TAU) / 3) % TAU) },
                  o.room,
                );
                break;
              }
            }
          }
          if (n < 2 && o.t < 6) o.re = 0.01;
        }
      }
    },
  });
  def('moon', {
    nm: 'Loose Moon',
    r: 8,
    block: true,
    temp: true,
    go(o, a) {
      if (o.s.g) return false;
      let n = 0;
      while (
        n < 300 &&
        G.shootable(G.tileAt(o.x + cos(a.ang) * (n + 8), o.y + sin(a.ang) * (n + 8))) &&
        G.inRoom(o.room, o.x + cos(a.ang) * n, o.y + sin(a.ang) * n, 4)
      ) {
        n += 6;
      }
      o.seen = new Set();
      o.pid = a.pid;
      o.ang = a.ang;
      glide(o, o.x + cos(a.ang) * n, o.y + sin(a.ang) * n, max(0.2, n / 240), { ge: 1 });
      sfx('push', o);
      return false;
    },
    all(o) {
      if (o.s.g) return;
      const a = o.s.a + o.t * 0.9;
      o.x = o.dx = o.s.ox + cos(a) * 34;
      o.y = o.dy = o.s.oy + sin(a) * 34;
    },
    upd(o, dt) {
      if (!o.s.g) return;
      for (const e of foes(o.room, e => near(e, o, 10 + e.r))) {
        if (!o.seen.has(e.id)) {
          o.seen.add(e.id);
          hit(e, 34, { kb: 220, a: o.ang, st: { stun: 0.6 }, pid: o.pid });
        }
      }
      if ((o.gT -= dt) <= 0) {
        o.gone = 1;
        G.castFx('rubble', o.x, o.y);
        sfx('crumble', o);
        G.delObj(o);
      }
    },
    draw(c, o, x, y) {
      shade(c, x, y + 9, 6);
      G.draw(
        c,
        'bm_rock',
        o.s.i,
        x,
        y + (o.s.g ? 0 : sin(o.t * 2 + o.s.i) * 1.5),
        o.s.g ? { rot: (floor(o.t * 14) * PI) / 4 } : null,
      );
    },
  });
  def('stardoor', {
    nm: 'Star-Door',
    tip: 'In here, out there. Your shots go through too',
    r: 8,
    flat: false,
    light: 44,
    touch(o, p) {
      const q = twin(o);
      if (!q || !again('d' + p.id, 1.3)) return;
      const e = exitOf(q, G.ang(p.x, p.y, o.x, o.y));
      if (!e) return;
      G.castFx('bm_puff', p.x, p.y, { c: ['#9fd8ff', '#6a5cf0'] });
      G.toOwner(p, 'bm_port', p.id, round(e.x), round(e.y));
      G.castFx('bm_puff', e.x, e.y, { c: ['#9fd8ff', '#fff'] });
      sfx('teleport', q);
    },
    upd(o) {
      if (G.frame % 4) return;
      for (const e of foes(o.room, light)) {
        if (near(e, o, 11) && again('e' + e.id, 2)) {
          const q = twin(o);
          const x = q && exitOf(q, G.ang(e.x, e.y, o.x, o.y));
          if (x) {
            e.x = x.x;
            e.y = x.y;
            hit(e, 6, { st: { stun: 0.5 } });
            sfx('teleport', q);
          }
        }
      }
    },
    all(o) {
      const q = twin(o);
      if (q) {
        for (const b of G.bullets) {
          if (b.team === 'p' && !b.bmP && b.life > 0 && abs(b.x - o.x) < 11 && abs(b.y - 2 - o.y) < 13) {
            b.bmP = 1;
            b.x = q.x + (b.x - o.x);
            b.y = q.y + (b.y - o.y);
          }
        }
      }
    },
    draw(c, o, x, y) {
      shade(c, x, y + 5, 11);
      G.draw(c, 'bm_stardoor', o.t * 8 + o.s.p, x, y);
      G.glow(c, x, y - 10, 22, '#6a5cf0', 0.3);
    },
  });
  const twin = o => G.objs.find(q => q.type === 'bm_stardoor' && q !== o && q.room === o.room && q.s.p !== o.s.p);
  const exitOf = (q, a) => {
    for (const da of [0, 0.8, -0.8, 1.6, -1.6, PI]) {
      const x = q.x + cos(a + da) * 22;
      const y = q.y + sin(a + da) * 22;
      if (stand(x, y) && !G.blocked(x, y, 6, false)) return { x, y };
    }
    return null;
  };
  B.void = {
    rule: 'Down is a matter of opinion',
    tip: 'Gravity leans one way, then another. It bends every shot',
    col: '#c8b8ff',
    warn: 'A star is collapsing. Get clear!',
    snd: 'portal',
    items: [
      ['well', 1, 1, { gap: 4 }],
      ['orrery', 1, 1, { gap: 5 }],
      ['stardoor', 2, 2, { pair: 1, gap: 3 }],
    ],
    start: () => ({ g: -1, n: -1 }),
    begin(o) {
      o.gr = 5;
    },
    host(o, dt) {
      if ((o.gr -= dt) <= 0) {
        if (o.s.n >= 0) {
          G.setObj(o, { g: o.s.n, n: -1 });
          o.gr = 9;
          sfx('wind', { x: cx(o.room), y: cy(o.room) });
        } else {
          G.setObj(o, { n: R.pick([0, 1, 2, 3].filter(i => i !== o.s.g)), g: -1 });
          o.gr = 1.3;
        }
      }
      const g = o.s.g;
      if (g >= 0) {
        for (const e of foes(o.room, light)) {
          G.move(e, DX[g] * 24 * dt, DY[g] * 24 * dt, min(7, e.r), false);
        }
      }
      if (o.s.sg) {
        for (const e of foes(o.room, e => !G.enemies[e.type].anchored)) {
          const [x, y] = o.s.sg;
          const D = G.dist(e.x, e.y, x, y);
          if (D > 12 && D < 170) {
            const a = G.ang(e.x, e.y, x, y);
            G.move(e, cos(a) * 58 * dt, sin(a) * 58 * dt, min(7, e.r), G.enemies[e.type].fly);
          }
        }
      }
    },
    all(o, dt) {
      const g = o.s.g;
      const r = o.room;
      if (g >= 0) {
        for (const b of G.bullets) {
          if (b.life > 0 && !(b.delay > 0) && !b.ghost) {
            b.x += DX[g] * 20 * dt;
            b.y += DY[g] * 20 * dt;
          }
        }
      }
      for (const p of G.locals()) {
        if (p.downed || p.dead || p.dashT > 0 || !G.inRoom(r, p.x, p.y)) continue;
        if (g >= 0) G.move(p, DX[g] * 23 * dt, DY[g] * 23 * dt, 4, false);
        if (o.s.sg) {
          const [x, y] = o.s.sg;
          const a = G.ang(p.x, p.y, x, y);
          if (G.dist(p.x, p.y, x, y) > 8) G.move(p, cos(a) * 46 * dt, sin(a) * 46 * dt, 4, false);
        }
      }
    },
    *event(o, r) {
      const s = G.freeSpot(r, 50);
      G.setObj(o, { sg: [round(s.x), round(s.y)] });
      blast(r, {
        shape: 'circle',
        x: s.x,
        y: s.y,
        r: 60,
        delay: 3.4,
        dmg: 1,
        foe: 46,
        kb: 200,
        st: { stun: 1 },
        style: 'void',
        color: '#b8a0ff',
        src: 'a very small star',
        sfx: 'explode',
      });
      yield* wait(r, 3.4);
      if (live(r)) {
        G.setObj(o, { sg: 0 });
        G.cast('bm_shake', 6);
      }
    },
    under(c, o, r) {
      const n = o.s.n >= 0 ? o.s.n : o.s.g;
      if (n >= 0) {
        const w = o.s.n >= 0;
        const x0 = r.x * 16;
        const y0 = r.y * 16;
        c.fillStyle = w ? '#ffe89a' : '#8a7ae8';
        for (let i = 0; i < 20; i++) {
          const q = (G.time * (w ? 1.6 : 0.7) + i * 0.173) % 1;
          const X = x0 + (((i * 67) % 100) / 100) * W(r) + DX[n] * q * 26;
          const Y = y0 + (((i * 43) % 100) / 100) * sx(r) + DY[n] * q * 26;
          c.globalAlpha = (w ? 0.9 : 0.5) * sin(q * PI);
          for (let j = 0; j < 4; j++) {
            c.fillRect(X - (n % 2 ? j : DX[n] * j), Y - (n % 2 ? DY[n] * j : j), 1, 1);
            c.fillRect(X - (n % 2 ? -j : DX[n] * j), Y - (n % 2 ? DY[n] * j : -j), 1, 1);
          }
        }
        c.globalAlpha = 1;
      }
      if (o.s.sg) {
        const [x, y] = o.s.sg;
        const k = min(1, since(o, 'sg') / 3.4);
        for (let i = 0; i < 26; i++) {
          const q = (G.time * 0.9 + i / 26) % 1;
          const a = i * 2.4 + q * 3;
          const d = 130 * (1 - q);
          c.globalAlpha = q * 0.8;
          c.fillStyle = i % 3 ? '#b8a0ff' : '#fff';
          G.dot(c, x + cos(a) * d, y + sin(a) * d, 2);
        }
        c.globalAlpha = 1;
        G.pen(c).disc(x, y, 4 + k * 8 + sin(G.time * 20), '#fff');
        G.pen(c).disc(x, y, 2 + k * 8, '#120a2c');
      }
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        const my = c.h >> 1;
        for (const s of [-1, 1]) {
          c.rect(mx + (s < 0 ? -6 : 5), 2, 2, c.h - 4, PITT);
          c.rect(mx + (s < 0 ? -6 : 5), s < 0 ? my - 4 : my + 2, 2, 3, T.FLOOR);
        }
        c.mark('well', mx, my);
        c.mark('orrery', mx, my - 4 > 2 ? 3 : 2);
        c.group([
          { t: 'stardoor', x: 3, y: my + 1, s: { p: 0 }, all: 1 },
          { t: 'stardoor', x: c.w - 4, y: my - 1, s: { p: 1 } },
        ]);
      },
    },
  };

  // ============================================================ CRIMSON CATHEDRAL — stand in the right light
  P(
    'chand',
    38,
    22,
    4,
    (px, f) => {
      px(18, 0, 2, 8, GOLD[1]);
      px.ell(19, 13, 17, 5, GOLD[0]);
      px.ell(19, 12, 16, 4, GOLD[1]);
      px.ell(19, 11.6, 11, 2.4, '#3a1020');
      for (let i = 0; i < 6; i++) {
        const x = 4 + i * 6;
        px(x, 7, 3, 6, '#fff0d8');
        px(x, 7, 1, 6, '#fff');
        flameP(px, x + 1, 7, f + i, FIRE, 0.55);
      }
      px.ell(19, 19, 2, 2, '#c8303a');
    },
    { oy: 19 },
  );
  P('chandb', 40, 16, 1, px => {
    px.ell(20, 9, 18, 5, GOLD[0]);
    px.ell(20, 8, 16, 4, '#5a2030');
    for (let i = 0; i < 6; i++) px(5 + i * 6, 5 + (i % 3) * 2, 4, 2, i % 2 ? GOLD[1] : '#fff0d8');
  });
  P(
    'pipes',
    30,
    40,
    1,
    px => {
      bx(px, 2, 28, 26, 10, ['#3a1018', '#6e2430', '#a8404a']);
      for (const [x, h] of [
        [3, 20],
        [8, 25],
        [13, 29],
        [18, 25],
        [23, 20],
      ]) {
        bx(px, x, 30 - h, 5, h, GOLD);
        px(x + 1, 24, 3, 3, '#2a0c14');
        px(x, 30 - h, 5, 1, '#fff');
      }
      px(2, 28, 26, 2, GOLD[1]);
    },
    { oy: 34 },
  );
  P(
    'cpost',
    16,
    38,
    1,
    px => {
      bx(px, 5, 34, 7, 4, GOLD);
      px(7, 2, 2, 33, GOLD[1]);
      px(7, 2, 1, 33, GOLD[2]);
      px(7, 0, 8, 2, GOLD[1]);
      px(14, 1, 1, 4, GOLD[0]);
    },
    { oy: 34 },
  );
  P(
    'thur',
    14,
    16,
    2,
    (px, f) => {
      px(6, 0, 2, 3, GOLD[0]);
      px.ell(7, 8, 6, 5, GOLD[0]);
      px.ell(6.6, 7.4, 5, 4.2, GOLD[1]);
      px(3, 6, 8, 2, f ? '#ff8a3a' : '#c8303a');
      px(4, 9, 6, 2, f ? '#ffd84a' : '#ff8a3a');
      px(4, 4, 2, 2, GOLD[2]);
      px(5, 13, 4, 2, GOLD[0]);
    },
    { fps: 6 },
  );
  G.buffs.bm_wrath = { name: 'Red Light', mul: { dmg: 1.25 }, color: '#ff5a5a' };
  const LCOL = ['#ff3a4a', '#ffc83a', '#4a8aff'];
  const LNAM = ['wrath', 'mercy', 'sorrow'];
  def('pool', {
    nm: 'Coloured Light',
    tip: 'Red: hit harder. Gold: shots fade, foes mend. Blue: slow foes, quick skills',
    r: 10,
    flat: true,
    temp: true,
    light: 46,
    upd(o, dt) {
      if (o.gT > 0) {
        o.gT -= dt;
      } else if ((o.stay = (o.stay == null ? 5 : o.stay) - dt) <= 0) {
        o.stay = R.range(6, 9);
        const s = G.freeSpot(o.room, 0);
        glide(o, s.x, s.y, 3.2, { ge: 1 });
      }
      if ((G.frame + o.id) % 20) return;
      const c = o.s.c;
      if (c === 0) {
        for (const p of folk(o.room)) {
          if (near(p, o, 46)) G.buffPlayer(p, 'bm_wrath', 0.6);
        }
      }
      for (const e of foes(o.room, e => near(e, o, 46))) {
        if (c === 0) {
          G.addStatus(e, 'mark', 0.5);
        } else if (c === 1) {
          if (e.hp < e.maxHp) e.hp = min(e.maxHp, e.hp + e.maxHp * 0.012);
        } else {
          G.addStatus(e, 'slow', 0.6);
        }
      }
    },
    all(o, dt) {
      if (o.s.c === 1) {
        for (const b of G.bullets) {
          if (b.team === 'e' && b.life > 0 && !(b.delay > 0) && (b.x - o.x) ** 2 + (b.y - o.y) ** 2 < 1764) {
            b.life = 0;
            b.end = null;
            G.fx('pop', b.x, b.y);
          }
        }
      } else if (o.s.c === 2) {
        for (const p of G.locals()) {
          if (near(p, o, 46)) {
            for (const k of ['a1', 'a2']) {
              if (p.cd[k] > 0) p.cd[k] -= dt;
            }
          }
        }
      }
    },
    draw(c, o, x, y) {
      const C = LCOL[o.s.c];
      const a = min(1, o.t);
      disc(c, x, y, 46, C, 0.2 * a);
      disc(c, x, y, 34, C, 0.1 * a);
      c.save();
      c.translate(x, y);
      c.rotate(o.t * 0.12);
      c.globalAlpha = 0.6 * a;
      c.strokeStyle = C;
      c.beginPath();
      c.arc(0, 0, 46, 0, TAU);
      c.stroke();
      c.beginPath();
      c.arc(0, 0, 15, 0, TAU);
      c.stroke();
      for (let i = 0; i < 8; i++) {
        c.rotate(PI / 4);
        c.beginPath();
        c.moveTo(15, 0);
        c.lineTo(46, 0);
        c.stroke();
      }
      c.restore();
      c.globalAlpha = 0.9 * a;
      const w = '#fff';
      c.fillStyle = w;
      if (o.s.c === 0) {
        c.fillRect(x - 1, y - 6, 2, 9);
        c.fillRect(x - 3, y + 2, 6, 1);
        c.fillRect(x - 1, y + 3, 2, 3);
      } else if (o.s.c === 1) {
        c.fillRect(x - 4, y - 4, 8, 4);
        c.fillRect(x - 3, y, 6, 2);
        c.fillRect(x - 1, y + 2, 2, 2);
      } else {
        c.fillRect(x - 1, y - 5, 2, 2);
        c.fillRect(x - 2, y - 3, 4, 2);
        c.fillRect(x - 3, y - 1, 6, 4);
        c.fillRect(x - 2, y + 3, 4, 1);
      }
      c.globalAlpha = 1;
    },
  });
  dropper('chand', {
    nm: 'Great Chandelier',
    tip: 'Shoot it down. It lands on fire',
    spr: 'bm_chand',
    rub: 'bm_chandb',
    fps: 7,
    chain: '#d8a83a',
    top: 18,
    h: 40,
    r: 10,
    light: o => (o.s.d === 2 ? 20 : 70),
    cd: 14,
    rad: 34,
    dmg: 52,
    st: { stun: 0.8, burn: 3 },
    col: '#ff9a3a',
    elm: 'fire',
    src: 'a chandelier',
  });
  def('pipes', {
    nm: 'Organ Pipes',
    tip: 'Strike a chord: rings of sound shake the floor',
    r: 10,
    solid: true,
    block: true,
    light: 40,
    verb: 'Play',
    cd: 11,
    go(o, a) {
      [0, 1, 2].forEach(i => {
        blast(o.room, {
          shape: 'ring',
          x: o.x,
          y: o.y,
          r: 42 + i * 36,
          r2: 20 + i * 36,
          delay: 0.7 + i * 0.45,
          dmg: 1,
          foe: 15,
          st: { stun: 0.9 },
          kb: 80,
          pid: a.pid,
          style: 'holy',
          color: '#ffb0a0',
          src: 'a wrong chord',
          sfx: 'note' + (2 + i * 2),
        });
      });
      sfx('note1', o);
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 4, 14);
      G.draw(c, 'bm_pipes', 0, x + (k < 0.7 ? sin(o.t * 60) : 0), y);
      if (k < 1.8 && G.frame % 9 === 0) {
        G.part({ x: x + rnd(-10, 10), y: y - 30, vy: -26, vx: rnd(-10, 10), life: 0.8, col: '#ffe49a', size: 2 });
      }
      dial(c, o, x, y + 7, 11, '#ffb0a0');
    },
  });
  def('thur', {
    nm: 'Swinging Censer',
    tip: 'Hit it: it whirls round and flattens all comers',
    r: 6,
    solid: true,
    block: true,
    light: 40,
    cd: 11,
    go(o, a) {
      o.spin = 5;
      o.pid = a.pid;
      o.hitT = new Map();
      sfx('heavySlash', o);
    },
    upd(o, dt) {
      if (!(o.spin > 0)) return;
      o.spin -= dt;
      const k = o.t - o.kt;
      if (k < 0.6) return;
      const b = ballAt(o, k);
      for (const e of foes(o.room, e => G.dist(e.x, e.y, b.x, b.y) < 11 + e.r)) {
        if (!(o.hitT.get(e.id) > o.t)) {
          o.hitT.set(e.id, o.t + 0.55);
          hit(e, 20, { kb: 200, a: G.ang(o.x, o.y, e.x, e.y), st: { burn: 1 }, pid: o.pid });
        }
      }
      for (const p of folk(o.room)) {
        if (!(p.dashT > 0) && G.dist(p.x, p.y, b.x, b.y) < 11) {
          G.damagePlayer(p, 1, 'incense, at speed', G.ang(o.x, o.y, p.x, p.y));
        }
      }
    },
    draw(c, o, x, y, k) {
      const on = o.s.cd && k < 5;
      const b = on ? ballAt(o, k) : { x: x + 5, y: y + 2 };
      if (on) {
        ringD(c, x, y, 40, k < 0.6 && G.frame % 8 < 4 ? '#fff' : '#ff5a6a', 0.8);
        if (k < 0.6) disc(c, x, y, 40, '#ff2a4a', 0.14);
      }
      shade(c, x, y + 3, 6);
      if (!on || b.y < y) {
        chainTo(c, x, y - 34, b);
        G.draw(c, 'bm_thur', o.t * 6, b.x, b.y - 6);
      }
      G.draw(c, 'bm_cpost', 0, x, y);
      if (on && b.y >= y) {
        chainTo(c, x, y - 34, b);
        G.draw(c, 'bm_thur', o.t * 6, b.x, b.y - 6);
      }
      if (on && G.frame % 3 === 0) {
        G.part({ x: b.x, y: b.y - 6, vy: -8, life: 0.6, col: '#e8b0a0', size: 2 });
      }
    },
  });
  const ballAt = (o, k) => {
    const a = k * k * 0.5 + k * 3;
    const r = 40 * min(1, k * 1.6) * min(1, (5.2 - k) * 2);
    return { x: o.x + cos(a) * r, y: o.y + sin(a) * r };
  };
  const chainTo = (c, x, y, b) => {
    c.fillStyle = GOLD[1];
    for (let i = 0; i < 12; i++) {
      c.fillRect(round(G.lerp(x + 7, b.x, i / 12)), round(G.lerp(y, b.y - 12, i / 12)), 1, 1);
    }
  };
  B.crimson = {
    rule: 'Stand in the right light',
    tip: 'Red hits harder. Gold swallows shots but mends foes. Blue slows them and speeds your skills',
    col: '#ffb0a0',
    warn: 'The organ is playing the floor',
    snd: 'note1',
    items: [
      ['chand', 2, 2, { gap: 4 }],
      ['pipes', 1, 1, { gap: 4 }],
      ['thur', 1, 1, { gap: 4 }],
    ],
    begin(o, r) {
      for (let c = 0; c < 3; c++) {
        const s = G.freeSpot(r, 0);
        G.addObj('bm_pool', s.x, s.y, { c }, r);
      }
    },
    *event(o, r) {
      const n = 8;
      for (let b = 0; b < 5 && live(r); b++) {
        const L = R.shuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, b < 2 ? 3 : 4);
        for (const i of L) {
          blast(r, {
            shape: 'rect',
            ...colLane(r, i, n),
            delay: 1.05,
            active: 0.22,
            dmg: 1,
            foe: 18,
            st: { stun: 0.3 },
            style: 'none',
            bm: 'key',
            src: 'the organ',
            kn: i,
          });
        }
        const q = L[0];
        G.start(
          (function* () {
            yield 1.05;
            if (live(r)) {
              for (const i of L.slice(0, 2)) G.castSfx('note' + (i + 1), cx(r), cy(r));
            }
          })(),
        );
        yield 1.0;
      }
    },
    under(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'key') {
          laneWarn(c, s, '#ffb0a0');
          const x = s.x - s.w / 2;
          const y = s.y - s.len / 2;
          if (s.t > s.delay) {
            c.globalAlpha = 0.85;
            c.fillStyle = '#fff4e0';
            c.fillRect(x + 1, y, s.w - 2, s.len);
            c.fillStyle = '#ff7a6a';
            c.fillRect(x + 1, y, s.w - 2, 4);
            c.globalAlpha = 1;
          } else {
            c.globalAlpha = 0.55;
            c.fillStyle = '#fff';
            const Y = s.y - 6;
            c.fillRect(s.x + 2, Y, 1, 11);
            c.fillRect(s.x + 2, Y, 4, 2);
            c.fillRect(s.x - 2, Y + 9, 5, 3);
            c.globalAlpha = 1;
          }
        }
      }
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        for (let y = 4; y < c.h - 3; y += 3) {
          for (const s of [-1, 1]) {
            for (let i = 3; i < 8; i++) {
              const x = mx + s * i;
              if (x > 3 && x < c.w - 4 && abs(y - (c.h >> 1)) > 1) c.set(x, y, LOWT);
            }
          }
        }
        c.mark('pipes', mx, 2);
        c.mark('chand', mx, (c.h >> 1) - 2);
        c.mark('chand', mx, (c.h >> 1) + 3);
        c.mark('thur', 4, c.h >> 1);
      },
    },
  };

  // ============================================================ PRISM DREAM — everything reflects
  const HUES = ['#ff7ac0', '#ffd84a', '#5ae0ff'];
  const HNAM = ['ROSE', 'GOLD', 'AZURE'];
  P(
    'prism',
    20,
    30,
    1,
    (px, f, x) => {
      px(5, 24, 10, 5, '#5a4aa0');
      px(5, 24, 10, 1, '#a89af0');
      for (let j = 0; j < 22; j++) {
        const w = j < 6 ? 1 + j * 1.2 : 8 - (j - 6) * 0.22;
        px(10 - w, 2 + j, w, 1, '#ffb0e0');
        px(10, 2 + j, w, 1, '#8ad8ff');
        px(10 - w, 2 + j, 2, 1, '#fff');
      }
      px(9, 3, 2, 20, '#fff6c8');
      px(5, 12, 2, 6, '#fff');
    },
    { oy: 25 },
  );
  P(
    'echo',
    22,
    34,
    1,
    px => {
      px.ell(11, 14, 10, 14, '#6a52b8');
      px.ell(10.6, 13.6, 9, 13, '#c8b0ff');
      px.ell(11, 14, 7.4, 11, '#5ab8e0');
      px.ell(10.4, 13, 6.6, 10, '#c8f4ff');
      px.line(7, 18, 14, 6, '#fff', 2);
      px.line(11, 20, 15, 13, '#fff');
      px(6, 27, 10, 5, '#6a52b8');
      px(4, 30, 14, 3, '#8a72d8');
      px(4, 30, 14, 1, '#d8c8ff');
    },
    { oy: 29 },
  );
  P(
    'geode',
    24,
    22,
    2,
    (px, f) => {
      px.ell(12, 14, 11, 7, '#4a3a8a');
      px.ell(11.6, 13, 10, 6, '#7a6ac0');
      if (f) {
        px.ell(12, 13, 7, 4, '#2a1a5a');
        return;
      }
      for (const [x, h, c0, c1] of [
        [4, 8, '#ff7ac0', '#ffd0ec'],
        [9, 13, '#5ae0ff', '#e0fbff'],
        [14, 10, '#ffd84a', '#fff6c8'],
        [18, 6, '#a88aff', '#e4d8ff'],
      ]) {
        px(x, 14 - h, 4, h, c0);
        px(x, 14 - h, 1, h, c1);
        px(x + 1, 13 - h, 2, 1, c1);
      }
    },
    { oy: 15 },
  );
  G.paint(
    'bk_bm_echo',
    11,
    7,
    1,
    px => {
      px(0, 2, 10, 3, '#3a4a9a');
      px(2, 2, 8, 3, '#8ae0ff');
      px(4, 3, 6, 1, '#fff');
    },
    { outline: false },
  );
  G.bulletKinds.bm_echo = { sprite: 'bk_bm_echo', r: 2.5, orient: true };
  const beam = (r, pid, x, y, a, dmg, col, el, len = 150) => {
    let n = 0;
    while (n < len && G.shootable(G.tileAt(x + cos(a) * n, y + sin(a) * n))) n += 6;
    if (n > 12) {
      G.strike({
        team: 'p',
        pid,
        shape: 'line',
        x: round(x + cos(a) * 12),
        y: round(y + sin(a) * 12),
        ang: a,
        len: n - 12,
        w: 7,
        active: 0.16,
        dmg: G.r2(dmg),
        style: el === 'fire' ? 'fire' : 'beam',
        color: col,
        kb: 20,
        ...(el === 'fire' ? { status: { burn: 1.5 } } : {}),
      });
    }
  };
  {
    const t = def('prism', {
      nm: 'Turning Prism',
      tip: 'Shoot it: the shot splits three ways. Use it to turn it',
      r: 8,
      solid: true,
      block: true,
      light: 40,
      verb: 'Turn',
      init(o) {
        if (o.s.d == null) o.s.d = 0;
      },
      go(o, a) {
        if (a.use) {
          G.setObj(o, { d: (o.s.d + 1) % 8 });
          sfx('clink', o);
          return false;
        }
        if (o.t < (o.nx || 0) || !a.pid) return false;
        o.nx = o.t + 0.28;
        const A = (o.s.d * PI) / 4;
        const D = G.clamp((a.dmg || 6) * 0.95, 4, 16);
        G.setObj(o, { k: ((o.s.k || 0) + 1) % 99 });
        sfx('laser', o);
        [-0.4, 0, 0.4].forEach((q, i) => beam(o.room, a.pid, o.x, o.y - 4, A + q, D, HUES[i], a.el));
        return false;
      },
      draw(c, o, x, y, k) {
        const A = (o.s.d * PI) / 4;
        for (let i = 0; i < 3; i++) {
          const a = A + (i - 1) * 0.4;
          c.fillStyle = HUES[i];
          for (let q = 14; q < 34; q += 3) {
            c.globalAlpha = 0.8 * (1 - (q - 14) / 24);
            G.dot(c, round(x + cos(a) * q), round(y - 4 + sin(a) * q), 2);
          }
        }
        c.globalAlpha = 1;
        shade(c, x, y + 3, 9);
        G.draw(c, 'bm_prism', 0, x, y, k < 0.08 ? { flash: true, sx: 1.001 } : null);
        G.glow(c, x, y - 10, 18, '#ffd0f0', 0.25);
      },
    });
  }
  def('echo', {
    nm: 'Echo Glass',
    tip: 'Look into it: your reflection fights beside you',
    r: 8,
    solid: true,
    block: true,
    light: 44,
    verb: 'Wake',
    shot: false,
    cd: 16,
    go(o, a) {
      sfx('chime', o);
      G.cast('bm_echo', a.pid, round(o.x), round(o.y));
    },
    draw(c, o, x, y) {
      shade(c, x, y + 3, 10);
      G.draw(c, 'bm_echo', 0, x, y, o.s.cd ? { alpha: 0.55 } : null);
      if (!o.s.cd) {
        const k = (o.t * 0.6) % 1;
        c.fillStyle = '#fff';
        c.globalAlpha = sin(k * PI);
        c.fillRect(x - 4 + round(k * 8), y - 22 + round(k * 6), 2, 2);
        c.globalAlpha = 1;
      }
      dial(c, o, x, y + 6, 16, '#8ad8ff');
    },
  });
  G.rpc.bm_echo = (pid, x, y) => {
    const p = G.player(pid);
    if (p && p.local && !p.downed && !p.dead) {
      const m = G.addMinion(p, 'bm_echo', 2 * x - p.x, p.y, 9, { x });
      if (m) G.castFx('bm_puff', m.x, m.y, { c: ['#8ad8ff', '#fff'] });
    }
  };
  G.minionTypes.bm_echo = {
    taunt: true,
    r: 6,
    update(m, p, dt) {
      const r = G.roomAt(p.x, p.y);
      const X = 2 * m.data.x - p.x;
      const Y = p.y;
      if (!r || p.downed) {
        m.life = 0;
        return;
      }
      const x = G.clamp(X, r.x * 16 + 10, (r.x + r.w) * 16 - 10);
      if (!G.blocked(x, Y, 5, true)) {
        m.x += (x - m.x) * 0.3;
        m.y += (Y - m.y) * 0.3;
      }
      const e = G.nearEnemy(m.x, m.y, 170);
      m.aim = e ? G.ang(m.x, m.y, e.x, e.y) : PI - p.aim;
      m.cdS = (m.cdS || 0.3) - dt;
      if (e && m.cdS <= 0) {
        m.cdS = 0.42;
        G.fire({ p, k: 'bm_echo', x: m.x, y: m.y - 4, a: m.aim, s: 230, dmg: 7, life: 0.9 });
        G.sfx('shoot', m.x, m.y);
      }
    },
    end(m) {
      G.castFx('bm_puff', m.x, m.y, { c: ['#8ad8ff', '#fff'] });
    },
    draw(c, m) {
      const p = G.player(m.pid);
      if (!p) return;
      c.globalAlpha = m.life < 1.5 && G.frame % 10 < 5 ? 0.3 : 0.62;
      G.drawPlayerSprite(
        c,
        { ...p, x: m.x, y: m.y, aim: m.aim, face: cos(m.aim) >= 0 ? 1 : -1, flash: 0 },
        round(m.x),
        round(m.y),
        {},
      );
      c.globalAlpha = 1;
      G.glow(c, m.x, m.y - 4, 16, '#8ad8ff', 0.3);
    },
  };
  def('geode', {
    nm: 'Singing Geode',
    tip: 'Shoot it: it hums, then bursts into beams',
    r: 9,
    solid: true,
    block: true,
    light: 36,
    cd: 11,
    go(o, a) {
      const r = o.room;
      sfx('note5', o);
      blast(r, {
        shape: 'circle',
        x: o.x,
        y: o.y,
        r: 34,
        delay: 0.75,
        dmg: 1,
        foe: 30,
        kb: 140,
        pid: a.pid,
        style: 'ice',
        color: '#ffb0e8',
        src: 'a geode',
        sfx: 'shatter',
      });
      G.start(
        (function* () {
          yield 0.76;
          if (!live(r)) return;
          if (a.pid) {
            for (let i = 0; i < 6; i++) {
              beam(r, a.pid, o.x, o.y, (i * TAU) / 6 + 0.26, 13, HUES[i % 3], a.el, 110);
            }
          }
        })(),
      );
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 4, 11);
      const h = o.s.cd && k < 0.75;
      G.draw(c, 'bm_geode', o.s.cd && !h ? 1 : 0, x + (h ? sin(o.t * 70) : 0), y);
      if (h) G.glow(c, x, y - 4, 26, '#ffb0e8', 0.4);
    },
  });
  B.crystal = {
    rule: 'Everything reflects',
    tip: 'Every shot bounces once off the walls. Theirs too',
    col: '#ffd0f0',
    warn: 'The dream picks a colour',
    snd: 'chime',
    items: [
      [
        'prism',
        2,
        3,
        {
          gap: 4,
          s: (R, r, x, y) => ({
            d: ((round(Math.atan2(r.y + r.h / 2 - y, r.x + r.w / 2 - x) / (PI / 4)) % 8) + 8) % 8,
          }),
        },
      ],
      ['echo', 1, 1],
      ['geode', 1, 2],
    ],
    all(o) {
      for (const b of G.bullets) {
        if (!b.bmB && b.life > 0 && G.inRoom(o.room, b.x, b.y)) {
          b.bmB = 1;
          if (!b.ghost) {
            b.bounce += 1;
            if (b.team === 'e') b.life = min(b.life, 4.5);
          }
        }
      }
    },
    *event(o, r) {
      const n = 6;
      let last = -1;
      for (let b = 0; b < 3 && live(r); b++) {
        const h = R.pick([0, 1, 2].filter(q => q !== last));
        last = h;
        G.setObj(o, { hue: h + 1 });
        sfx('note' + (2 + h * 2), { x: cx(r), y: cy(r) });
        for (let i = 0; i < n; i++) {
          if (i % 3 !== h) {
            blast(r, {
              shape: 'rect',
              ...colLane(r, i, n),
              delay: 2.2,
              active: 0.2,
              dmg: 1,
              foe: 20,
              st: { stun: 0.4 },
              style: 'none',
              bm: 'hue',
              h: i % 3,
              src: 'the wrong colour',
            });
          }
        }
        if (!(yield* wait(r, 2.6))) return;
      }
      if (live(r)) G.setObj(o, { hue: 0 });
    },
    under(c, o, r) {
      const h = o.s.hue;
      if (!h) return;
      const n = 6;
      const x0 = r.x * 16;
      const w = W(r) / n;
      const y = r.y * 16;
      const H = sx(r);
      const k = min(1, since(o, 'hue') / 2.2);
      const hot = G.strikes.some(s => s.bm === 'hue' && s.t > s.delay);
      for (let i = 0; i < n; i++) {
        const q = i % 3;
        const ok = q === h - 1;
        const X = x0 + i * w;
        c.globalAlpha = ok ? 0.5 : hot ? 0.85 : 0.26;
        c.fillStyle = hot && !ok ? '#fff' : HUES[q];
        c.fillRect(X + 1, y, w - 2, H);
        if (ok) {
          c.globalAlpha = 0.95;
          c.strokeStyle = '#fff';
          c.lineWidth = 2;
          c.strokeRect(X + 3, y + 2, w - 6, H - 4);
          c.lineWidth = 1;
        } else if (!hot) {
          c.globalAlpha = 0.3 + 0.06 * sin(G.time * 20);
          c.fillStyle = '#e01038';
          c.fillRect(X + 1, y, w - 2, H);
          c.globalAlpha = 0.4;
          c.fillRect(X + 1, y + H * (1 - k), w - 2, H * k);
        }
      }
      c.globalAlpha = 1;
    },
    over(c, o, r) {
      const h = o.s.hue;
      if (!h) return;
      const L = G.locals()[0];
      if (L && since(o, 'hue') < 2.2) {
        const x = round(G.cam.x);
        const y = round(G.cam.y - G.view.h * 0.3);
        G.text(c, HNAM[h - 1], x, y, HUES[h - 1], 'c', 3);
      }
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        const my = c.h >> 1;
        c.s4(mx - 5, my - 4 > 1 ? my - 4 : 2, 1, 1, WALLT);
        c.blob(mx, my, 3, SPECT);
        c.mark('prism', mx - 6, my, { d: 0 });
        c.mark('prism', mx + 6, my, { d: 4 });
        c.mark('prism', mx, 2, { d: 2 });
        c.mark('prism', mx, c.h - 3, { d: 6 });
        c.mark('echo', 3, my - 3);
        c.mark('geode', c.w - 5, my + 3);
      },
    },
  };
  // ============================================================ SUNKEN TRENCH — the water is thick down here
  const SHEL = ['#7a4a6a', '#c88aa8', '#ffd8e4'];
  const DEEP = ['#1c2436', '#3c4a66', '#7a8cae'];
  const KELP = ['#125a4a', '#2a9a6a', '#8af0b0'];
  P(
    'clam',
    26,
    20,
    2,
    (px, f) => {
      if (f) {
        px.ell(13, 15, 12, 4, SHEL[0]);
        px.ell(13, 12, 11, 5, SHEL[1]);
        for (let i = 0; i < 6; i++) px(3 + i * 4, 8 + abs(i - 2.5), 1, 7, SHEL[0]);
        px.ell(12, 10, 8, 2, SHEL[2]);
      } else {
        px.ell(13, 6, 11, 6, SHEL[0]);
        px.ell(13, 6, 10, 5, SHEL[1]);
        for (let i = 0; i < 5; i++) px(5 + i * 4, 2, 1, 7, SHEL[2]);
        px.ell(13, 12, 10, 3.4, '#4a1a3a');
        px.ell(13, 15, 12, 4, SHEL[0]);
        px.ell(13, 15, 11, 3, SHEL[1]);
        px.ell(13, 13, 8, 2, '#ff9ab8');
        px.disc(13, 11, 3, '#bfe8f0');
        px.disc(12.6, 10.6, 2, '#fff');
      }
    },
    { oy: 14 },
  );
  P(
    'mine',
    18,
    18,
    1,
    px => {
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4;
        px.line(9, 9, 9 + cos(a) * 8, 9 + sin(a) * 8, DEEP[2], 2);
      }
      px.disc(9, 9, 6, DEEP[0]);
      px.disc(8.6, 8.6, 5, DEEP[1]);
      px.disc(7, 7, 1.8, DEEP[2]);
      px(9, 9, 3, 3, '#ff4a5a');
      px(9, 9, 1, 1, '#ffd0d0');
    },
    { oy: 11 },
  );
  P(
    'vent',
    20,
    14,
    1,
    px => {
      px.ell(10, 8, 9, 5, '#1c3a48');
      px.ell(10, 7, 8, 4, '#3a6a78');
      px.ell(10, 7, 5, 2.4, '#061620');
      px(4, 5, 3, 1, '#7ab0b8');
      px(14, 9, 2, 1, KELP[2]);
      px(2, 8, 2, 2, KELP[1]);
    },
    { oy: 8 },
  );
  def('clam', {
    nm: 'Giant Clam',
    tip: 'Shoot it: snaps shut on whatever is beside it',
    r: 9,
    solid: true,
    block: true,
    light: 34,
    cd: 8,
    go(o, a) {
      sfx('click', o);
      blast(o.room, {
        shape: 'circle',
        x: o.x,
        y: o.y,
        r: 40,
        delay: 0.65,
        dmg: 1,
        foe: 42,
        st: { stun: 1.4 },
        pid: a.pid,
        style: 'slash',
        color: '#ff9ab8',
        src: 'a giant clam',
        sfx: 'stomp',
      });
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 4, 12);
      G.draw(c, 'bm_clam', o.s.cd && k > 0.6 ? 1 : 0, x + (o.s.cd && k < 0.6 ? sin(o.t * 60) : 0), y);
      dial(c, o, x, y + 9, 8, '#ff9ab8');
    },
  });
  slider('mine', {
    nm: 'Old Sea Mine',
    tip: 'Shove it: it goes off where it stops',
    hp: 9,
    dmg: 20,
    sp: 170,
    src: 'a sea mine',
    brk(o) {
      boom(o);
    },
    stop(o) {
      if (o.gone) return;
      o.gone = 1;
      boom(o);
      G.delObj(o);
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 6, 8);
      if (o.s.g || (G.frame + o.id * 9) % 50 < 8) G.glow(c, x, y, 14, '#ff4a5a', 0.4);
      G.draw(c, 'bm_mine', 0, x + (k < 0.15 ? sin(o.t * 70) : 0), y - 2 + sin(o.t * 2 + o.id) * 1.5);
    },
  });
  const boom = o =>
    blast(o.room, {
      shape: 'circle',
      x: o.x,
      y: o.y,
      r: 48,
      delay: 0.5,
      dmg: 1,
      foe: 58,
      kb: 220,
      st: { stun: 0.6 },
      pid: o.by || 0,
      style: 'blast',
      color: '#ff8a5a',
      src: 'a sea mine',
      sfx: 'explode',
    });
  def('vent', {
    nm: 'Air Vent',
    tip: 'Every few seconds it blows: bursts shots and readies your dash',
    r: 9,
    flat: true,
    light: 24,
    upd(o, dt) {
      if ((o.b = (o.b == null ? R.range(2, 5) : o.b) - dt) > 0) return;
      o.b = 6;
      G.setObj(o, { k: (o.s.k || 0) + 1 });
      sfx('splash', o);
      G.start(
        (function* () {
          yield 0.7;
          if (!live(o.room)) return;
          G.clearBullets(o.x, o.y, 62);
          for (const p of folk(o.room)) {
            if (near(p, o, 62)) G.toOwner(p, 'bm_air', p.id);
          }
          for (const e of foes(o.room, light)) {
            if (near(e, o, 40)) hit(e, 8, { kb: 200, a: G.ang(o.x, o.y, e.x, e.y) });
          }
        })(),
      );
    },
    draw(c, o, x, y, k) {
      G.draw(c, 'bm_vent', 0, x, y);
      ringD(c, x, y, 62, '#8af8ff', k < 0.7 ? 0.9 : 0.22);
      if (k > 0.7 && k < 1.5) {
        const u = (k - 0.7) / 0.8;
        for (let i = 0; i < 18; i++) {
          const a = i * 2.4;
          const d = 60 * u * (0.4 + (i % 5) * 0.15);
          c.globalAlpha = 1 - u;
          G.pen(c).disc(x + cos(a) * d, y + sin(a) * d * 0.8 - u * 14, 1 + (i % 3), i % 2 ? '#bff8ff' : '#5ad8e8');
        }
        c.globalAlpha = 1;
      } else if (G.frame % 9 === 0) {
        G.part({ x: x + rnd(-3, 3), y: y - 2, vy: -22, life: 0.7, col: '#8af8ff', size: k < 0.7 ? 2 : 1 });
      }
    },
  });
  G.rpc.bm_air = id => {
    const p = G.player(id);
    if (!p || !p.local || p.downed || p.dead) return;
    p.dashCdT = 0;
    G.float(p.x, p.y - 14, 'breath', '#8af8ff');
  };
  B.abyss = {
    rule: 'The water is thick',
    tip: 'Shots slow down and hang. Dash through them and they burst',
    col: '#8af8ff',
    warn: 'Something enormous is swimming past',
    snd: 'bossRoar',
    items: [
      ['clam', 2, 2, { gap: 4 }],
      ['mine', 2, 3],
      ['vent', 1, 2, { gap: 5 }],
    ],
    all(o, dt) {
      const D = G.players.filter(p => p.dashT > 0 && !p.dead && G.inRoom(o.room, p.x, p.y));
      for (const b of G.bullets) {
        if (b.team === 'e' && b.life > 0 && !(b.delay > 0) && G.inRoom(o.room, b.x, b.y)) {
          if (b.t > 0.75) {
            const k = 0.62 * min(1, (b.t - 0.75) * 1.3);
            b.x -= cos(b.a) * b.s * dt * k;
            b.y -= sin(b.a) * b.s * dt * k;
            if (!b.bmH || b.bmH < 1.6) {
              b.bmH = (b.bmH || 0) + dt * k;
              b.life += dt * k;
            }
          }
          for (const p of D) {
            if (abs(p.x - b.x) < 17 && abs(p.y - 4 - b.y) < 17) {
              b.life = 0;
              G.part({ x: b.x, y: b.y, shape: 'ring', r0: 2, r1: 8, life: 0.25, col: '#8af8ff', size: 1 });
            }
          }
        }
      }
    },
    *event(o, r) {
      const up = R.i(0, 1);
      for (let i = 0; i < 3 && live(r); i++) {
        blast(r, {
          shape: 'rect',
          ...rowLane(r, [up ? 0 : 2, up ? 2 : 0, 1][i], 3),
          delay: 1.7,
          active: 0.55,
          dmg: 1,
          foe: 34,
          kb: 200,
          st: { stun: 0.6 },
          style: 'none',
          bm: 'fish',
          every: 0.7,
          src: 'something enormous',
        });
        yield 1.9;
      }
    },
    under(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'fish') laneWarn(c, s, '#8af8ff');
      }
    },
    over(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'fish' && s.t > s.delay - 0.5) {
          const k = (s.t - s.delay + 0.5) / 1.05;
          const L = s.len + 260;
          const x = s.x - L / 2 + L * k;
          const y = s.y;
          const px = G.pen(c);
          const h = s.w * 0.46;
          c.globalAlpha = 0.9;
          px.ell(x, y, 92, h, '#03121c');
          px.ell(x + 10, y - h * 0.2, 74, h * 0.66, '#0c3444');
          poly3(c, x - 80, y, x - 124, y - h, x - 116, y + h, '#03121c');
          poly3(c, x - 6, y - h + 3, x + 26, y - h + 3, x - 14, y - h - 13, '#03121c');
          px.disc(x + 62, y - h * 0.25, 4, '#8af8ff');
          px.disc(x + 63, y - h * 0.25, 2, '#fff');
          for (let i = 0; i < 6; i++) px(round(x + 46 + i * 7), round(y + h * 0.3 - i), 3, 5, '#d8f8f0');
          for (let i = 0; i < 5; i++) px.disc(x - 40 + i * 16, y + h * 0.4, 2, '#2ab8c8');
          c.globalAlpha = 1;
        }
      }
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        const my = c.h >> 1;
        for (const s of [-1, 1]) {
          c.blob(mx + s * 8, my, 2, PITT);
          c.set(mx + s * 4, 3, LOWT);
          c.set(mx + s * 4, c.h - 4, LOWT);
          c.mark('mine', mx + s * 5, my);
        }
        c.mark('vent', mx, my);
        c.mark('clam', mx, 3);
        c.mark('clam', mx, c.h - 4);
      },
    },
  };
  function poly3(c, a, b, d, e, f, g, col) {
    c.fillStyle = col;
    const y0 = round(min(b, e, g));
    const y1 = round(max(b, e, g));
    for (let y = y0; y <= y1; y++) {
      const X = [];
      for (const [p, q, u, v] of [
        [a, b, d, e],
        [d, e, f, g],
        [f, g, a, b],
      ]) {
        if (q !== v && y >= min(q, v) && y <= max(q, v)) X.push(p + ((u - p) * (y - q)) / (v - q));
      }
      if (X.length > 1) c.fillRect(round(min(...X)), y, round(max(...X) - min(...X)) + 1, 1);
    }
  }

  // ============================================================ THUNDERHEAD — lightning looks for people who stand still
  const COPR = ['#6a2e1c', '#c0683a', '#ffa86a'];
  P(
    'ltrod',
    14,
    34,
    1,
    px => {
      px(6, 4, 2, 24, COPR[1]);
      px(6, 4, 1, 24, COPR[2]);
      px.disc(7, 3, 3, COPR[2]);
      px(6, 1, 1, 2, '#fff');
      for (const y of [10, 15, 20]) {
        px(3, y, 8, 2, '#4aa88a');
        px(3, y, 8, 1, '#a0f0d0');
      }
      bx(px, 2, 28, 10, 5, COPR);
    },
    { oy: 29 },
  );
  P(
    'fan',
    24,
    26,
    1,
    px => {
      bx(px, 9, 17, 6, 7, DEEP);
      bx(px, 5, 23, 14, 3, DEEP);
      px.disc(12, 9, 9, DEEP[0]);
      px.disc(12, 9, 8, '#0e1220');
    },
    { oy: 21 },
  );
  P(
    'blade',
    17,
    17,
    1,
    px => {
      for (let i = 0; i < 3; i++) {
        const a = (i * TAU) / 3;
        px.disc(8.5 + cos(a) * 4, 8.5 + sin(a) * 4, 3, COPR[1]);
        px.disc(8.5 + cos(a) * 5, 8.5 + sin(a) * 5, 1.6, COPR[2]);
      }
      px.disc(8.5, 8.5, 2, '#fff0c8');
    },
    { outline: false },
  );
  P(
    'leyden',
    14,
    20,
    2,
    (px, f) => {
      bx(px, 2, 5, 10, 13, ['#2a4a7a', '#4a7ac0', '#a8d8ff']);
      px(2, 12, 10, 6, COPR[1]);
      px(2, 12, 10, 1, COPR[2]);
      px(5, 2, 4, 3, COPR[0]);
      px.disc(7, 2, 2, COPR[2]);
      px.line(5, 7, 8, 9, f ? '#fff' : '#ffe95a');
      px.line(8, 9, 6, 11, f ? '#ffe95a' : '#fff');
    },
    { oy: 15 },
  );
  const bolt = (r, x, y, d, foe, rad, pid, o = {}) =>
    blast(r, {
      shape: 'circle',
      x,
      y,
      r: rad,
      delay: d,
      active: 0.16,
      dmg: 1,
      foe,
      st: { stun: 0.8 },
      pid,
      style: 'none',
      bm: 'bolt',
      el: 'shock',
      src: 'lightning',
      sfx: 'zap',
      ...o,
    });
  def('ltrod', {
    nm: 'Lightning Rod',
    tip: 'Shoot it: calls the sky down on everything round it',
    r: 7,
    solid: true,
    block: true,
    light: 40,
    cd: 7,
    go(o, a) {
      sfx('laserCharge', o);
      bolt(o.room, o.x, o.y, 0.75, 46, 54, a.pid);
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 4, 8);
      G.draw(c, 'bm_ltrod', 0, x, y);
      if (!o.s.cd) G.glow(c, x, y - 26, 10 + sin(o.t * 6) * 2, '#ffe95a', 0.4);
      dial(c, o, x, y + 6, 7, '#ffe95a');
    },
  });
  def('fan', {
    nm: 'Cloud Fan',
    tip: 'Turn it on: blows foes and shots the way you face',
    r: 9,
    solid: true,
    block: true,
    verb: 'Turn on',
    cd: 9,
    go(o, a) {
      G.setObj(o, { a: G.r2(a.ang) });
      sfx('wind', o);
      G.start(
        (function* () {
          for (let i = 0; i < 8 && live(o.room); i++) {
            for (const e of foes(o.room, e => !G.enemies[e.type].anchored)) {
              if (G.dist(e.x, e.y, o.x, o.y) < 130 && abs(G.angDiff(a.ang, G.ang(o.x, o.y, e.x, e.y))) < 0.6) {
                hit(e, 5, { kb: 260, a: a.ang, st: { slow: 0.6 }, pid: a.pid });
              }
            }
            for (const d of [30, 66, 102]) G.clearBullets(o.x + cos(a.ang) * d, o.y + sin(a.ang) * d, 26);
            yield 0.3;
          }
        })(),
      );
    },
    draw(c, o, x, y, k) {
      const on = o.s.cd && k < 2.4;
      shade(c, x, y + 4, 11);
      G.draw(c, 'bm_fan', 0, x, y);
      G.draw(c, 'bm_blade', 0, x, y - 12, { rot: o.t * (on ? 26 : 1.4) });
      if (on) {
        const a = o.s.a || 0;
        c.fillStyle = '#cfe4ff';
        for (let i = 0; i < 16; i++) {
          const q = (G.time * 2 + i * 0.19) % 1;
          const v = ((i % 5) - 2) * (6 + q * 16);
          const d = 14 + q * 112;
          c.globalAlpha = 0.8 * (1 - q);
          const X = x + cos(a) * d - sin(a) * v;
          const Y = y + sin(a) * d + cos(a) * v;
          for (let j = 0; j < 5; j++) G.dot(c, X + cos(a) * j * 2, Y + sin(a) * j * 2, 2);
        }
        c.globalAlpha = 1;
      }
      dial(c, o, x, y + 7, 9, '#cfe4ff');
    },
  });
  def('leyden', {
    nm: 'Leyden Jar',
    tip: 'Burst it: the charge jumps from foe to foe',
    r: 7,
    solid: true,
    block: true,
    light: 34,
    hp: 4,
    brk(o) {
      sfx('zap', o);
      let x = o.x;
      let y = o.y;
      const seen = new Set();
      const L = [[round(x), round(y - 6)]];
      for (let i = 0; i < 6; i++) {
        const e = foes(o.room, e => !seen.has(e.id) && G.dist(e.x, e.y, x, y) < 110).sort(
          (a, b) => G.dist(a.x, a.y, x, y) - G.dist(b.x, b.y, x, y),
        )[0];
        if (!e) break;
        seen.add(e.id);
        hit(e, 34 - i * 3, { st: { stun: 1 } });
        x = e.x;
        y = e.y;
        L.push([round(x), round(y)]);
      }
      if (L.length > 1) G.cast('bm_arc', L);
      G.castFx('bm_puff', o.x, o.y, { c: ['#a8d8ff', '#ffe95a'], s: 90 });
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 3, 8);
      G.draw(c, 'bm_leyden', floor(o.t * 6 + o.id), x + (k < 0.15 ? sin(o.t * 70) : 0), y);
    },
  });
  const jag = (c, x0, y0, x1, y1, w = 7) => {
    const n = max(2, round(hypot(x1 - x0, y1 - y0) / 11));
    const px = G.pen(c);
    let X = x0;
    let Y = y0;
    for (let i = 1; i <= n; i++) {
      const k = i / n;
      const x = i === n ? x1 : x0 + (x1 - x0) * k + rnd(-w, w);
      const y = i === n ? y1 : y0 + (y1 - y0) * k + rnd(-w, w);
      px.line(X, Y, x, y, '#ffd84a', 3);
      px.line(X, Y, x, y, '#fff', 1);
      X = x;
      Y = y;
    }
  };
  G.rpc.bm_arc = L => {
    for (let i = 1; i < L.length; i++) {
      const [a, b] = L[i - 1];
      const [d, e] = L[i];
      G.part({
        x: a,
        y: b,
        life: 0.35,
        shape: 'fn',
        fn: (c, q) => {
          c.globalAlpha = 1 - q.t / q.life;
          jag(c, a, b, d, e);
          c.globalAlpha = 1;
        },
      });
    }
  };
  B.storm = {
    rule: 'Keep moving',
    tip: 'Stand still and lightning finds you. It finds foes beside you, too',
    col: '#ffe95a',
    warn: 'The front is moving in. Follow the gaps',
    snd: 'explode',
    items: [
      ['ltrod', 2, 2, { gap: 4 }],
      ['fan', 1, 1, { gap: 4 }],
      ['leyden', 2, 3],
    ],
    all(o, dt) {
      const r = o.room;
      for (const p of G.players) {
        if (p.dead || p.downed || !G.inRoom(r, p.x, p.y)) {
          p.bmV = 0;
          continue;
        }
        const m = hypot(p.x - (p.bmX || 0), p.y - (p.bmY || 0)) / max(dt, 0.001) > 22;
        p.bmX = p.x;
        p.bmY = p.y;
        p.bmStill = m ? 0 : (p.bmStill || 0) + dt;
        p.bmV = G.clamp((p.bmV || 0) + (p.bmStill > 0.16 ? 0.5 : -1.1) * dt, 0, 1);
        if (p.bmV >= 1) {
          p.bmV = 0;
          if (G.isHost()) bolt(r, p.x, p.y, 0.7, 40, 34, p.id);
        }
      }
    },
    *event(o, r) {
      const n = max(6, round(r.w / 3.5));
      const d = R.pick([0, 1]);
      for (let b = 0; b < 2 && live(r); b++) {
        for (let i = 0; i < n + 1; i++) {
          const L = [];
          const a = (d + b) % 2 ? n - 1 - i : i;
          for (const j of [a, (a + (n >> 1)) % n]) {
            if (j >= 0 && j < n) L.push(j);
          }
          for (const j of new Set(L)) {
            blast(r, {
              shape: 'rect',
              ...colLane(r, j, n),
              delay: 0.95,
              active: 0.18,
              dmg: 1,
              foe: 26,
              st: { stun: 0.5 },
              style: 'none',
              bm: 'sheet',
              src: 'the front',
              sfx: 'zap',
            });
          }
          yield 0.42;
        }
        yield 0.6;
      }
    },
    under(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'sheet') laneWarn(c, s, '#ffe95a');
        if (s.bm === 'bolt' && s.t < s.delay) {
          const k = s.t / s.delay;
          disc(c, s.x, s.y, s.r, '#ff2a4a', 0.16);
          disc(c, s.x, s.y, s.r * k, '#ff2a4a', 0.22);
          ringD(c, s.x, s.y, s.r, '#ffe95a', 0.9, 0);
        }
      }
    },
    over(c, o, r) {
      for (const s of G.strikes) {
        if (s.t > s.delay) {
          if (s.bm === 'bolt') {
            jag(c, s.x + 20, s.y - 190, s.x, s.y, 9);
            disc(c, s.x, s.y, s.r, '#fff6b0', 0.5);
          }
          if (s.bm === 'sheet') {
            for (const v of [-0.25, 0.25]) {
              jag(c, s.x + v * s.w, s.y - s.len / 2 - 20, s.x + v * s.w, s.y + s.len / 2, 6);
            }
          }
        }
      }
      for (const p of G.players) {
        if (p.bmV > 0.25 && !p.dead && live(o.room)) {
          const x = round(p.x);
          const y = round(p.y);
          if (p.local) {
            c.fillStyle = '#0b0910';
            c.fillRect(x - 9, y - 25, 18, 4);
            c.fillStyle = p.bmV > 0.75 && G.frame % 8 < 4 ? '#fff' : '#ffe95a';
            c.fillRect(x - 8, y - 24, round(16 * p.bmV), 2);
          }
          if (G.frame % 5 === 0) {
            G.part({ x: x + rnd(-6, 6), y: y - rnd(0, 14), life: 0.15, col: '#ffe95a', size: 2 });
          }
        }
      }
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        const my = c.h >> 1;
        for (const s of [-1, 1]) {
          c.rect(mx + s * 8 - 1, my - 2, 3, 1, LOWT);
          c.rect(mx + s * 8 - 1, my + 2, 3, 1, LOWT);
          c.mark('ltrod', mx + s * 8, my);
          c.mark('leyden', mx + s * 3, 3);
          c.mark('leyden', mx + s * 3, c.h - 4);
        }
        c.mark('fan', mx, my - 3);
      },
    },
  };

  // ============================================================ THE LAST CARNIVAL — step right up
  const TENT = ['#8a1a2a', '#d8303a', '#ff8a7a'];
  const GOLDY = ['#8a5a1a', '#e8a82a', '#ffe89a'];
  P(
    'cannon',
    26,
    18,
    1,
    px => {
      bx(px, 5, 5, 20, 9, TENT);
      px(22, 4, 4, 11, GOLDY[1]);
      px(22, 4, 1, 11, GOLDY[2]);
      px(10, 5, 2, 9, GOLDY[1]);
      px(16, 5, 2, 9, GOLDY[1]);
      px.disc(5, 9.5, 5, TENT[0]);
      px.disc(5, 9, 4, TENT[1]);
      px.disc(1, 9.5, 1.6, GOLDY[1]);
    },
    { ox: 9, oy: 9, outline: true },
  );
  P(
    'wheels',
    20,
    11,
    1,
    px => {
      px.disc(5, 5.5, 5, GOLDY[0]);
      px.disc(5, 5.5, 3.4, GOLDY[1]);
      px.disc(15, 5.5, 5, GOLDY[0]);
      px.disc(15, 5.5, 3.4, GOLDY[1]);
      px(4, 2, 2, 7, GOLDY[0]);
      px(14, 2, 2, 7, GOLDY[0]);
    },
    { oy: 5 },
  );
  P(
    'striker',
    18,
    48,
    1,
    px => {
      bx(px, 5, 7, 8, 36, ['#2a4a9a', '#4a7ae0', '#a8d0ff']);
      px(7, 9, 4, 32, '#1a1a3a');
      for (let i = 0; i < 6; i++) {
        px(8, 11 + i * 5, 2, 2, ['#ff4a5a', '#ff8a3a', '#ffc83a', '#c8e05a', '#6ad86a', '#4ac8ff'][i]);
      }
      px.disc(9, 5, 5, GOLDY[0]);
      px.disc(8.7, 4.7, 4, GOLDY[1]);
      px(7, 2, 2, 2, GOLDY[2]);
      bx(px, 1, 42, 16, 5, TENT);
    },
    { oy: 42 },
  );
  P(
    'pinata',
    22,
    20,
    2,
    (px, f) => {
      const C = ['#ff6ab0', '#ffc83a', '#4ac8ff', '#8ae05a'];
      for (let i = 0; i < 6; i++) px(4, (6 + i * 1.5) | 0, 12, 2, C[(i + f) % 4]);
      for (const x of [4, 7, 12, 15]) px(x, 14, 2, 5, C[x % 4]);
      px(15, 2, 5, 7, C[0]);
      px(18, 5, 4, 4, C[1]);
      px(15, 0, 2, 3, C[2]);
      px(18, 4, 1, 2, '#1a0a20');
      px(1, 7, 3, 2, C[3]);
    },
    { oy: 15 },
  );
  def('cannon', {
    nm: 'Circus Cannon',
    tip: 'Fire it: a very hard ball flies the way you hit it',
    r: 9,
    solid: true,
    block: true,
    light: 26,
    verb: 'Fire',
    cd: 7,
    go(o, a) {
      const A = G.r2(a.ang);
      const q = ray(o.room, o.x, o.y, A, 240, 4) || { x: o.x + cos(A) * 60, y: o.y + sin(A) * 60 };
      const L = max(40, G.dist(o.x, o.y, q.x, q.y));
      G.setObj(o, { a: A });
      sfx('laserCharge', o);
      blast(o.room, {
        shape: 'line',
        x: o.x,
        y: o.y,
        ang: A,
        len: round(L),
        w: 18,
        delay: 0.6,
        active: 0.14,
        dmg: 1,
        foe: 40,
        kb: 200,
        pid: a.pid,
        style: 'blast',
        color: '#ffc83a',
        src: 'a circus cannon',
        sfx: 'explode',
      });
      blast(o.room, {
        shape: 'circle',
        x: q.x,
        y: q.y,
        r: 34,
        delay: 0.72,
        dmg: 1,
        foe: 24,
        st: { stun: 0.8 },
        pid: a.pid,
        style: 'blast',
        color: '#ff6ab0',
        src: 'a circus cannon',
        quiet: 1,
      });
    },
    draw(c, o, x, y, k) {
      const a = o.s.a || 0;
      const b = o.s.cd && k > 0.6 && k < 0.9 ? 5 : 0;
      shade(c, x, y + 5, 12);
      G.draw(c, 'bm_cannon', 0, x - cos(a) * b, y - 5 - sin(a) * b + (o.s.cd && k < 0.6 ? sin(o.t * 60) : 0), {
        rot: a || 0.001,
      });
      G.draw(c, 'bm_wheels', 0, x, y + 3);
      dial(c, o, x, y + 11, 7, '#ffc83a');
    },
  });
  def('striker', {
    nm: 'High Striker',
    tip: 'Six good hits ring the bell and flatten the crowd',
    r: 7,
    solid: true,
    block: true,
    light: 40,
    go(o, a) {
      const n = (o.s.n || 0) + 1;
      o.hold = 5;
      if (n < 6) {
        G.setObj(o, { n });
        sfx('note' + n, o);
        return false;
      }
      G.setObj(o, { n: 0 });
      G.castSfx('bell', o.x, o.y);
      G.castFx('bm_ring', o.x, o.y - 30, { r: 120, c: '#ffc83a', l: 0.6 });
      G.castFx('bm_puff', o.x, o.y - 30, { c: ['#ff4a5a', '#ffc83a', '#4ac8ff', '#ff8ad0'], n: 40, s: 130, l: 1.2 });
      for (const e of foes(o.room, e => G.dist(e.x, e.y, o.x, o.y) < 125)) {
        hit(e, 26, { st: { stun: 1.6 }, pid: a.pid });
      }
    },
    upd(o, dt) {
      if (o.s.n && (o.hold -= dt) <= 0) {
        o.hold = 0.8;
        G.setObj(o, { n: o.s.n - 1 });
      }
    },
    cd: 6,
    draw(c, o, x, y, k) {
      shade(c, x, y + 4, 9);
      G.draw(c, 'bm_striker', 0, x, y);
      const n = o.s.cd && k < 0.5 ? 6 : o.s.n || 0;
      G.pen(c)(x - 3, y - 7 - n * 5, 6, 3, '#fff');
      if (!o.s.cd) G.glow(c, x, y - 37, 12, '#ffc83a', 0.3);
      dial(c, o, x, y + 7, 6, '#ffc83a');
    },
  });
  def('pinata', {
    nm: 'Piñata',
    tip: 'Break it: sweets for you, a sharp surprise for them',
    r: 8,
    solid: true,
    block: true,
    hp: 7,
    brk(o) {
      sfx('shatter', o);
      G.castFx('bm_puff', o.x, o.y, { c: ['#ff6ab0', '#ffc83a', '#4ac8ff', '#8ae05a'], n: 34, s: 120, l: 1 });
      for (const e of foes(o.room, e => G.dist(e.x, e.y, o.x, o.y) < 60)) {
        hit(e, 24, { kb: 180, a: G.ang(o.x, o.y, e.x, e.y) });
      }
      for (const p of folk(o.room)) G.addGold(4, p);
    },
    draw(c, o, x, y, k) {
      const z = 5 + sin(o.t * 2 + o.id) * 2;
      shade(c, x, y + 4, 8);
      G.draw(c, 'bm_pinata', floor(o.t * 3), x + (k < 0.3 ? sin(o.t * 50) * 3 : 0), y - z, {
        rot: k < 0.5 ? sin(k * 24) * 0.4 : 0.001,
      });
    },
  });
  B.carnival = {
    rule: 'Step right up',
    tip: 'Drop the foe in the spotlight before time runs out: everyone wins a prize. Too slow, and it gets angry',
    col: '#ffc83a',
    warn: 'Ladies and gentlemen: the knife act!',
    snd: 'bell',
    items: [
      ['cannon', 1, 2, { gap: 4 }],
      ['striker', 1, 1, { gap: 4 }],
      ['pinata', 1, 2],
    ],
    start: () => ({ m: 0, w: 0 }),
    begin(o) {
      o.nx = 3;
    },
    host(o, dt) {
      const r = o.room;
      const e = o.s.m && G.enemy(o.s.m);
      if (o.s.m && !e) {
        G.setObj(o, { m: 0 });
        o.nx = 6;
      } else if (e && (o.lt -= dt) <= 0) {
        G.setObj(o, { m: 0 });
        o.nx = 7;
        e.bmMad = 1;
        e.speed *= 1.4;
        e.hp = min(e.maxHp, e.hp + round(e.maxHp * 0.3));
        say('Too slow!', '#ff6a7a');
        sfx('bossRoar', e);
        G.castFx('bm_ring', e.x, e.y, { r: 60, c: '#ff4a5a', l: 0.5 });
        G.pat('ring', { n: 12, k: 'carnival_ball0', x: e.x, y: e.y, a: 0, s: 80, src: 'a sore loser' });
      } else if (!o.s.m && (o.won || 0) < 3 && (o.nx -= dt) <= 0) {
        const L = foes(r, e => !e.bmMad && !G.enemies[e.type].minor && !G.enemies[e.type].boss);
        o.nx = 2;
        if (L.length) {
          const e = R.pick(L);
          o.lt = 11 + (e.hp / max(1, G.scale().hp)) * 0.09;
          G.setObj(o, { m: e.id, l: G.r2(o.lt) });
          sfx('chime', e);
          say('Step right up!', '#ffc83a');
        }
      }
    },
    kill(r, k) {
      const o = ctlOf(r);
      if (!o || !o.s.m || k.id !== o.s.m) return;
      o.won = (o.won || 0) + 1;
      G.setObj(o, { m: 0 });
      o.nx = 7;
      say('We have a winner!', '#ffe89a');
      G.castSfx('relic', k.x, k.y);
      G.castFx('bm_puff', k.x, k.y, { c: ['#ff6ab0', '#ffc83a', '#4ac8ff', '#8ae05a'], n: 40, s: 140, l: 1.2 });
      for (const p of folk(r)) {
        G.addGold(6, p);
        G.shieldPlayer(p, 1, 3);
        G.buffPlayer(p, 'might', 6);
      }
    },
    *event(o, r) {
      const v = R.i(0, 1);
      const L = hypot(W(r), sx(r));
      const n = 9;
      for (let b = 0; b < 4 && live(r); b++) {
        const a = (b + v) % 2 ? 0.62 : -0.62;
        for (let i = 0; i < n; i++) {
          if ((i + b) % 2) {
            const q = (i - (n - 1) / 2) * 34;
            blast(r, {
              shape: 'rect',
              x: cx(r) - sin(a) * q,
              y: cy(r) + cos(a) * q,
              len: L,
              w: 15,
              ang: a,
              delay: 1.05,
              active: 0.2,
              dmg: 1,
              foe: 18,
              style: 'none',
              bm: 'knife',
              src: 'the knife act',
              sfx: i > 2 ? undefined : 'heavySlash',
            });
          }
        }
        yield 1.3;
      }
    },
    under(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'knife') {
          c.save();
          c.beginPath();
          c.rect(r.x * 16, r.y * 16 - 8, W(r), sx(r) + 8);
          c.clip();
          laneWarn(c, s, '#ffc83a');
          c.restore();
        }
      }
      const e = o.s.m && G.enemy(o.s.m);
      if (e && !e.dead) {
        disc(c, e.x, e.y + 3, 22, '#fff0a0', 0.28);
        ringD(c, e.x, e.y + 3, 22, '#ffc83a', 1);
      }
    },
    over(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'knife' && s.t > s.delay - 0.12) {
          const k = (s.t - s.delay + 0.12) / 0.32;
          const d = (k - 0.5) * s.len;
          for (let i = -2; i < 3; i++) {
            const X = s.x + cos(s.ang) * (d + i * 44);
            const Y = s.y + sin(s.ang) * (d + i * 44) - 6;
            if (G.inRoom(r, X, Y)) G.draw(c, 'bk_carnival_knife', 0, X, Y, { rot: s.ang });
          }
        }
      }
      const e = o.s.m && G.enemy(o.s.m);
      if (e && !e.dead) {
        const k = max(0, 1 - since(o, 'm') / (o.s.l || 12));
        const x = round(e.x);
        const y = round(e.y - e.r - 20);
        c.globalAlpha = 0.1;
        c.fillStyle = '#fff0a0';
        for (let i = 0; i < 60; i++) {
          const w = 8 + i * 0.45;
          c.fillRect(round(x - w / 2), y - 46 + i * 1, round(w), 1);
        }
        c.globalAlpha = 1;
        c.fillStyle = '#0b0910';
        c.fillRect(x - 13, y, 26, 5);
        c.fillStyle = k < 0.3 && G.frame % 14 < 7 ? '#fff' : k < 0.3 ? '#ff4a5a' : '#ffc83a';
        c.fillRect(x - 12, y + 1, round(24 * k), 3);
      }
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        const my = c.h >> 1;
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU + 0.26;
          const x = round(mx + cos(a) * 9);
          const y = round(my + sin(a) * (c.h / 2 - 3));
          if (i % 3 !== 1) c.set(x, y, LOWT);
        }
        c.mark('striker', mx, my - 2);
        c.mark('cannon', 4, my);
        c.mark('cannon', c.w - 5, my);
        c.mark('pinata', mx - 5, my + 1);
        c.mark('pinata', mx + 5, my + 1);
      },
    },
  };

  // ============================================================ THE UNMADE — parts of the floor are still being decided
  const GRAPH = ['#8a5a14', '#f0b02a', '#ffe08a'];
  const RUB = ['#a04a5a', '#f08aa0', '#ffc8d4'];
  P(
    'pencil',
    14,
    46,
    2,
    (px, f) => {
      px(5, 0, 4, 3, '#1c1a2a');
      px(4, 3, 6, 6, '#f8e0b8');
      px(3, 6, 8, 3, '#f8e0b8');
      px(3, 9, 8, 28, GRAPH[1]);
      px(3, 9, 3, 28, GRAPH[2]);
      px(9, 9, 2, 28, GRAPH[0]);
      px(3, 37, 8, 3, '#a8a8b8');
      px(3, 40, 8, 5, RUB[1]);
      px(3, 40, 3, 5, RUB[2]);
      if (f) px(2, 20, 10, 2, '#fff');
    },
    { oy: 42 },
  );
  P(
    'inkwell',
    20,
    18,
    1,
    px => {
      bx(px, 2, 6, 16, 11, ['#1a2a5a', '#3a5aa8', '#a8c8ff']);
      px(6, 2, 8, 4, '#1a2a5a');
      px(7, 3, 6, 2, '#12102a');
      px(5, 10, 10, 4, '#fffcf0');
      px(7, 11, 6, 1, '#1c1a2a');
    },
    { oy: 13 },
  );
  P(
    'block',
    24,
    18,
    1,
    px => {
      bx(px, 0, 2, 24, 15, RUB);
      px(0, 2, 9, 15, '#4a7ad8');
      px(0, 2, 9, 4, '#9ac0f8');
      px(9, 2, 15, 4, RUB[2]);
      px(12, 9, 8, 1, RUB[0]);
      px(14, 12, 5, 1, RUB[0]);
    },
    { oy: 11 },
  );
  toppler('pencil', {
    nm: 'Giant Pencil',
    tip: 'Push it over. It falls away from you',
    r: 7,
    spr: 'bm_pencil',
    len: 58,
    w: 22,
    dmg: 46,
    src: 'a giant pencil',
  });
  def('inkwell', {
    nm: 'Inkwell',
    tip: 'Knock it over: the ink holds foes fast',
    r: 8,
    solid: true,
    block: true,
    verb: 'Tip',
    cd: 10,
    go(o, a) {
      sfx('splash', o);
      blast(o.room, {
        shape: 'cone',
        x: o.x,
        y: o.y,
        ang: G.r2(a.ang),
        len: 84,
        arc: 1.2,
        delay: 0.5,
        active: 2.4,
        foe: 9,
        st: { slow: 2.5 },
        every: 0.6,
        pal: 1,
        pid: a.pid,
        style: 'none',
        bm: 'inkp',
        src: 'ink',
      });
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 4, 10);
      G.draw(c, 'bm_inkwell', 0, x, y, { rot: o.s.cd && k < 3 ? (cos(o.t) > 2 ? 1 : 0.35) : 0.001 });
      dial(c, o, x, y + 7, 10, '#6a8ae8');
    },
  });
  slider('block', {
    nm: 'Big Rubber',
    tip: 'Shove it: rubs out foes and every shot it passes',
    hp: 14,
    dmg: 34,
    jabs: 1,
    jabFar: 200,
    src: 'a big rubber',
    all(o) {
      const g = o.s.g;
      if (g && o.gt != null && o.gt < g[4]) {
        for (const b of G.bullets) {
          if (b.team === 'e' && abs(b.x - o.x) < 26 && abs(b.y - o.y) < 26) b.life = 0;
        }
        if (G.frame % 2) {
          G.part({ x: o.x + rnd(-10, 10), y: o.y + rnd(-6, 6), life: 0.7, col: RUB[1], size: 2 });
        }
      }
    },
    brk(o) {
      G.castFx('bm_puff', o.x, o.y, { c: RUB, s: 80 });
      sfx('crumble', o);
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 4, 12);
      G.draw(c, 'bm_block', 0, x + (k < 0.15 ? sin(o.t * 70) : 0), y);
    },
  });
  /** a round patch of floor that can be missing without cutting the room in two */
  function patch(r, had) {
    const f = G.floor;
    const taken = new Set(G.objs.filter(o => o.room === r && !o.gone).map(o => key(o.x, o.y)));
    for (const o of G.props || []) {
      if (!o.dead) taken.add(key(o.x, o.y));
    }
    for (let t = 0; t < 30; t++) {
      const x = R.i(r.x + 4, r.x + r.w - 5);
      const y = R.i(r.y + 4, r.y + r.h - 5);
      const L = [];
      for (let j = -2; j <= 2; j++) {
        for (let i = -2; i <= 2; i++) {
          if (i * i + j * j < 7) L.push((y + j) * f.w + x + i);
        }
      }
      if (L.some(k => f.tiles[k] !== T.FLOOR || taken.has(k) || had.has(k)) || doorNear(r, x, y, 5)) {
        continue;
      }
      if (!whole(f, r, new Set([...had, ...L, ...taken]))) continue;
      return { c: [x * 16 + 8, y * 16 + 8], L };
    }
    return null;
  }
  B.unmade = {
    rule: 'Not all of this is finished',
    tip: 'Patches of floor get rubbed out and drawn back in. Watch the red rings, and push foes into them',
    col: '#ffd0da',
    warn: 'Someone is turning the page',
    snd: 'page',
    items: [
      ['pencil', 2, 3],
      ['inkwell', 1, 2, { gap: 4 }],
      ['block', 1, 2],
    ],
    start: () => ({ w: 0 }),
    begin(o) {
      o.nx = 4;
      o.ph = 0;
      o.now = [];
    },
    host(o, dt) {
      const r = o.room;
      if ((o.nx -= dt) > 0) return;
      if (o.ph === 0) {
        const n = r.w * r.h > 380 ? 3 : 2;
        const had = new Set();
        o.now = [];
        for (let i = 0; i < n; i++) {
          const p = patch(r, had);
          if (p) {
            p.L.forEach(k => had.add(k));
            o.now.push(p);
          }
        }
        if (!o.now.length) {
          o.nx = 4;
          return;
        }
        G.setObj(o, { w: o.now.map(p => p.c) });
        sfx('page', { x: cx(r), y: cy(r) });
        o.ph = 1;
        o.nx = 1.7;
      } else if (o.ph === 1) {
        const L = o.now.flatMap(p => p.L).filter(k => G.floor.tiles[k] === T.FLOOR);
        tiles(r, L, T.PIT);
        G.setObj(o, { w: 0 });
        const S = new Set(L);
        for (const e of foes(r, ground)) {
          if (S.has(key(e.x, e.y))) dunk(r, e, 46);
        }
        for (const p of o.now) {
          G.castFx('bm_puff', p.c[0], p.c[1], { c: ['#fffcf0', RUB[1]], n: 22, s: 70 });
        }
        sfx('wind', { x: cx(r), y: cy(r) });
        o.pit = S;
        o.ph = 2;
        o.nx = 7;
      } else {
        restore(
          r,
          o.now.flatMap(p => p.L),
        );
        o.pit = null;
        o.ph = 0;
        o.nx = 5;
        sfx('chime', { x: cx(r), y: cy(r) });
      }
    },
    *event(o, r) {
      const n = 8;
      const d = R.i(0, 1);
      for (let b = 0; b < 2 && live(r); b++) {
        for (let i = 0; i < n && live(r); i++) {
          blast(r, {
            shape: 'rect',
            ...colLane(r, (d + b) % 2 ? n - 1 - i : i, n),
            delay: 1.05,
            active: 0.16,
            dmg: 1,
            foe: 22,
            kb: 80,
            style: 'none',
            bm: 'page',
            src: 'a turning page',
            sfx: i % 3 ? undefined : 'page',
          });
          yield 0.17;
        }
        yield 1.7;
      }
    },
    under(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'page') laneWarn(c, s, '#ff6a8a');
        if (s.bm === 'inkp') {
          const k = min(1, max(0, s.t - s.delay) * 5);
          const L = s.len;
          const px = G.pen(c);
          if (s.t < s.delay) continue;
          c.globalAlpha = min(1, (s.delay + s.active - s.t) * 2) * 0.9;
          for (let i = 0; i < 22; i++) {
            const d = (0.15 + ((i * 37) % 100) / 118) * L * k;
            const a = s.ang + (((i * 53) % 100) / 100 - 0.5) * s.arc;
            px.disc(s.x + cos(a) * d, s.y + sin(a) * d, 4 + d * 0.07 + (i % 3), i % 5 ? '#1a1a3a' : '#2a3a9a');
          }
          c.globalAlpha = 1;
        }
      }
      if (o.s.w) {
        const k = min(1, since(o, 'w') / 1.7);
        for (const [x, y] of o.s.w) {
          disc(c, x, y, 42, '#ff2a4a', 0.14);
          disc(c, x, y, 42 * k, '#fffcf0', 0.55);
          ringD(c, x, y, 42, '#e0304a', 1);
        }
      }
    },
    over(c, o, r) {
      if (o.s.w) {
        for (const [x, y] of o.s.w) {
          const a = G.time * 13;
          G.draw(c, 'unmade_eraser', 0, x + cos(a) * 20, y + sin(a * 0.5) * 20 - 10);
        }
      }
      for (const s of G.strikes) {
        if (s.bm === 'page' && s.t > s.delay - 0.1) {
          c.globalAlpha = 0.85;
          c.fillStyle = '#fffcf0';
          c.fillRect(round(s.x - s.w / 2), round(s.y - s.len / 2) - 8, round(s.w), s.len + 8);
          c.fillStyle = '#c8bc9c';
          for (let y = 8; y < s.len; y += 10) {
            c.fillRect(round(s.x - s.w / 2) + 4, round(s.y - s.len / 2 + y), round(s.w) - 8, 1);
          }
          c.fillStyle = '#8a8270';
          c.fillRect(round(s.x + s.w / 2) - 2, round(s.y - s.len / 2) - 8, 2, s.len + 8);
          c.globalAlpha = 1;
        }
      }
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        const my = c.h >> 1;
        for (const s of [-1, 1]) {
          c.rect(mx + s * 9 - 1, 3, 3, 1, LOWT);
          c.rect(mx + s * 9 - 1, c.h - 4, 3, 1, LOWT);
          c.mark('pencil', mx + s * 6, my);
          c.mark('block', mx + s * 3, 3);
        }
        c.mark('inkwell', mx, my);
      },
    },
  };
  // layouts register under bm_<theme>; dungeon.js only offers them to their own theme and guarantees one per floor
  for (const id in B) {
    if (B[id].layout) G.roomLayouts['bm_' + id] = { ...B[id].layout, theme: id };
  }
}
