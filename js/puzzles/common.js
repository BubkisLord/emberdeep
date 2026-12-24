// Puzzle — helpers and the objects puzzles are made of
// Every puzzle is a central "area" (inlaid board) with a free walkable ring round it, so doors are never cut off.
// Host controller: room.data.pz = P. The hint tablet object ticks it. P.sol holds the generator's own proof of solvability.
'use strict';
{
  const T = G.T;
  const kit = G.kits.puzzles;
  const { D4, BR, GL } = kit;

  // ====================================================================== helpers
  const pz = o => o.room && o.room.data && o.room.data.pz;
  /** send only what changed */
  const set = (o, patch) => {
    if (!o) return;
    let d = null;
    for (const k in patch) {
      const cur = k === 'x' ? o.x : k === 'y' ? o.y : o.s[k];
      if (cur !== patch[k]) (d = d || {})[k] = patch[k];
    }
    if (d) G.setObj(o, d);
  };
  const tw = s => (G.textW ? G.textW(s, 1) : s.length * 5);
  const key = (i, j) => i + ',' + j;
  const wrap = (str, w) => {
    const out = [];
    let l = '';
    for (const q of str.split(' ')) {
      if (l && (l + ' ' + q).length > w) {
        out.push(l);
        l = q;
      } else {
        l = l ? l + ' ' + q : q;
      }
    }
    out.push(l);
    return out;
  };
  G.rpc.z_tiles = L => {
    for (const [x, y, t] of L) G.rpc.tile(x, y, t, 0);
  };
  G.rpc.z_pos = (pid, x, y) => {
    const p = G.player(pid);
    if (!p || !p.local) return;
    p.x = x;
    p.y = y;
    p.vx = p.vy = 0;
    p.dashT = 0;
    G.sfx('fall', x, y);
    G.damagePlayer(p, 1, 'a false slab');
  };
  G.rpc.z_done = rid => {
    const r = G.floor.rooms[rid];
    for (const o of G.objs) {
      if (o.room === r && G.objTypes[o.type].z) {
        o.s.done = 1;
        o.doneT = 0;
        if (G.objTypes[o.type].sink) G.burst(o.x, o.y, 5, [BR[3], BR[4]], 50, 0.7);
      }
    }
    const c = G.roomCenter(r);
    G.shake(3);
    G.sfx('solve', c.x, c.y);
    for (let i = 0; i < 3; i++) {
      G.part({
        x: c.x,
        y: c.y,
        shape: 'ring',
        r0: 4 + i * 8,
        r1: 60 + i * 34,
        life: 0.5 + i * 0.18,
        col: i === 1 ? '#fff' : BR[3],
        size: 2,
      });
    }
    for (let i = 0; i < 40; i++) {
      G.part({
        x: G.R.range(r.x * 16, (r.x + r.w) * 16),
        y: G.R.range(r.y * 16, (r.y + r.h) * 16),
        vy: G.R.range(-50, -18),
        life: G.R.range(0.6, 1.6),
        col: G.R.pick([BR[3], BR[4], '#fff']),
        size: G.R.i(1, 2),
      });
    }
  };
  G.fxTypes.z_bad = (x, y) => {
    G.part({ x, y, shape: 'ring', r0: 3, r1: 26, life: 0.3, col: '#ff5a5a', size: 2 });
    G.burst(x, y, 10, ['#ff5a5a', '#7a3a4a'], 60, 0.5);
  };
  G.fxTypes.z_ok = (x, y, o) => {
    G.part({ x, y, shape: 'ring', r0: 3, r1: 16, life: 0.3, col: o.c || GL[2], size: 1 });
    G.burst(x, y, 7, [o.c || GL[2], '#fff'], 45, 0.45);
  };

  const ambush = (P, n) => {
    const L = (G.floor.theme.enemies || []).filter(id => {
      const d = G.enemies[id];
      return d && !d.boss && !d.anchored && (d.cost || 1) <= 2;
    });
    if (!L.length) return [];
    const out = [];
    for (let i = 0; i < n; i++) {
      const s = G.freeSpot(P.room, 56);
      const e = G.spawnEnemy(G.R.pick(L), s.x, s.y, { room: P.room });
      if (e) {
        out.push(e);
        P.mobs.push(e);
      }
    }
    G.castSfx('summon', ...P.mid());
    return out;
  };
  /** wrong move: a little ambush; if one is still going, a slap on the wrist */
  const fail = (P, p, n = 1, o = null) => {
    P.fails++;
    const [x, y] = o ? [o.x, o.y] : p ? [p.x, p.y] : P.mid();
    G.castSfx('wrong', x, y);
    G.castFx('z_bad', x, y);
    if (P.live() < 3) {
      ambush(P, Math.min(4, n + (P.lv >> 1)));
    } else if (p) G.damagePlayer(p, 1, 'a spiteful puzzle');
  };
  const good = (o, c) => {
    G.castFx('z_ok', o.x, o.y - 4, c ? { c } : {});
  };
  const solve = P => {
    if (P.solved) return;
    P.solved = true;
    const L = P.pits.map(([x, y]) => [x, y, T.FLOOR]);
    if (L.length) G.cast('z_tiles', L);
    G.cast('z_done', P.room.id);
    G.start(
      (function* () {
        yield 0.7;
        if (G.puzzleSolved) {
          G.puzzleSolved(P.room);
        } else {
          P.room.state = 'clear';
          if (G.dropLoot) {
            G.dropLoot(...P.mid(), { gold: 20 });
          } else {
            G.addGold(20);
          }
        }
      })(),
    );
  };
  /** host controller */
  const make = (room, R, lv, id) => {
    const P = {
      id,
      room,
      R,
      lv,
      t: 0,
      solved: false,
      fails: 0,
      mobs: [],
      hits: [],
      hitT: {},
      pc: {},
      pits: [],
      ps: [],
      n: G.players.length,
      X: i => (P.ax + i + 0.5) * 16,
      Y: j => (P.ay + j + 0.5) * 16,
      mid: () => {
        const c = G.roomCenter(room);
        return [c.x, c.y];
      },
      live: () => P.mobs.filter(e => !e.dead).length,
      add: (type, x, y, s) => G.addObj('z_' + type, x, y, s, room),
      at: (type, i, j, s) => P.add(type, P.X(i), P.Y(j), s),
      area(w, h, k, s = {}) {
        P.w = w;
        P.h = h;
        P.ax = room.x + Math.floor((room.w - w) / 2);
        P.ay = room.y + Math.floor((room.h - h) / 2);
        P.board = P.add('board', (P.ax + w / 2) * 16, (P.ay + h / 2) * 16, { k, w, h, ...s });
        const r = Math.min(120, Math.max(56, h * 8 + 30));
        for (const q of w > 9 ? [0.25, 0.75] : [0.5]) {
          P.add('light', (P.ax + w * q) * 16, (P.ay + h / 2) * 16, { r });
        }
      },
      inA: (i, j) => i >= 0 && j >= 0 && i < P.w && j < P.h,
      pit(L, t = T.PIT) {
        const q = L.map(([i, j]) => [P.ax + i, P.ay + j]);
        P.pits.push(...q);
        G.cast(
          'z_tiles',
          q.map(([x, y]) => [x, y, t]),
        );
      },
      after(s, fn) {
        G.start(
          (function* () {
            yield s;
            if (!P.solved) fn();
          })(),
        );
      },
      text(o, str, w = 30, dy = 0) {
        return P.add('text', o.x, o.y + dy, { tx: wrap(str, w) });
      },
    };
    return (room.data.pz = P);
  };
  /** cells of the area (plus a 1-tile ring) a walker can reach from the ring. occ: Set of 'i,j' */
  const flood = (w, h, occ, si = -1, sj = -1) => {
    const seen = new Set([key(si, sj)]);
    const q = [[si, sj]];
    for (let n = 0; n < q.length; n++) {
      for (const [a, b] of D4) {
        const i = q[n][0] + a;
        const j = q[n][1] + b;
        const k = key(i, j);
        if (i < -1 || j < -1 || i > w || j > h || occ.has(k) || seen.has(k)) continue;
        seen.add(k);
        q.push([i, j]);
      }
    }
    return seen;
  };
  const reachable = (w, h, occ, need) => {
    const s = flood(w, h, occ);
    return need.every(([i, j]) => D4.some(([a, b]) => s.has(key(i + a, j + b))));
  };
  /** pick n cells out of the area, min chebyshev spacing sp, avoiding a Set */
  const scatter = (P, R, n, sp, no = new Set(), m = 0) => {
    for (let s = sp; s >= 0; s--) {
      for (let t = 0; t < 40; t++) {
        const out = [];
        for (let g = 0; g < 200 && out.length < n; g++) {
          const i = R.i(m, P.w - 1 - m);
          const j = R.i(m, P.h - 1 - m);
          if (
            no.has(key(i, j)) ||
            out.some(([a, b]) => Math.max(Math.abs(a - i), Math.abs(b - j)) < s || (a === i && b === j))
          ) {
            continue;
          }
          out.push([i, j]);
        }
        if (out.length === n) return out;
      }
    }
    return [];
  };
  const perms = a =>
    a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));

  // ====================================================================== object types
  const V = {};
  const BD = {}; // V: prop visuals by s.v ; BD: board visuals by s.k
  const def = (id, d) => {
    const fn = f => (typeof f === 'function' ? f : () => f);
    const { solid, blockShot, label, use, onShot, draw } = d;
    d.z = 1;
    if (solid) d.solid = o => !o.s.done && !!fn(solid)(o);
    if (blockShot) d.blockShot = o => !o.s.done && !!fn(blockShot)(o);
    if (label != null) d.label = (o, p) => (o.s.done ? false : fn(label)(o, p) || false);
    if (use) {
      d.use = (o, p) => {
        const P = pz(o);
        if (P && !P.solved && !o.s.done) use(o, p, P);
      };
    }
    if (onShot) {
      d.onShot = (o, dmg, a, pid) => {
        const P = pz(o);
        if (P && !P.solved && !o.s.done) onShot(o, pid, P);
      };
    }
    if (d.sink) {
      d.draw = (c, o) => {
        let y = 0;
        if (o.s.done) {
          const k = (o.doneT || 0) / 0.8;
          if (k >= 1) return;
          y = Math.round(k * k * 30);
          c.beginPath();
          c.rect(o.dx - 40, o.dy - 60, 80, 68);
          c.clip();
        }
        draw(c, o, y);
      };
    }
    const tk = d.tick;
    d.tick = (o, dt) => {
      if (o.s.done) o.doneT = (o.doneT || 0) + dt;
      if (o.s.p !== o._p) {
        o._p = o.s.p;
        o.pt = 0;
      } else {
        o.pt = (o.pt == null ? 9 : o.pt) + dt;
      }
      if (tk) tk(o, dt);
    };
    G.objTypes['z_' + id] = d;
  };
  const inCam = o => {
    const v = G.view;
    o.dx = G.clamp(o.x, G.cam.x - v.w / 2, G.cam.x + v.w / 2);
    o.dy = G.clamp(o.y, G.cam.y - v.h / 2, G.cam.y + v.h / 2);
  }; // big drawings: keep culling point on screen
  const vis = (c, o, y = 0) => {
    const f = V[o.s.v];
    if (f) f(c, o, Math.round(o.dx), Math.round(o.dy) + y);
  };
  const lab = o => o.s.lab;
  def('light', { draw() {}, light: o => o.s.r });
  def('board', {
    flat: true,
    tick: inCam,
    draw(c, o) {
      const s = o.s;
      const x = Math.round(o.x - s.w * 8);
      const y = Math.round(o.y - s.h * 8);
      const f = BD[s.k];
      if (!s.bare) {
        const a = s.done ? BR[3] : BR[2];
        const b = s.done ? BR[2] : BR[1];
        const W = s.w * 16;
        const H = s.h * 16;
        c.fillStyle = 'rgba(12,9,20,.55)';
        c.fillRect(x, y, W, H);
        c.fillStyle = b;
        c.fillRect(x - 3, y - 3, W + 6, 3);
        c.fillRect(x - 3, y + H, W + 6, 3);
        c.fillRect(x - 3, y, 3, H);
        c.fillRect(x + W, y, 3, H);
        c.fillStyle = a;
        c.fillRect(x - 2, y - 3, W + 4, 1);
        c.fillRect(x - 3, y - 2, 1, H + 4);
        c.fillStyle = BR[4];
        for (const [i, j] of [
          [-4, -4],
          [W, -4],
          [-4, H],
          [W, H],
        ]) {
          c.fillStyle = BR[0];
          c.fillRect(x + i, y + j, 5, 5);
          c.fillStyle = BR[3];
          c.fillRect(x + i + 1, y + j + 1, 3, 3);
        }
      }
      if (f) f(c, o, x, y, s);
    },
  });
  def('solid', {
    r: 8,
    solid: true,
    sink: true,
    label: lab,
    light: o => o.s.li || 0,
    use: (o, p, P) => P.onUse && P.onUse(o, p),
    draw: vis,
  });
  def('flat', {
    r: 8,
    flat: true,
    label: lab,
    light: o => o.s.li || 0,
    use: (o, p, P) => P.onUse && P.onUse(o, p),
    draw: vis,
  });
  def('soft', {
    r: 8,
    sink: true,
    label: lab,
    light: o => o.s.li || 0,
    use: (o, p, P) => P.onUse && P.onUse(o, p),
    draw: vis,
  });
  def('shot', {
    r: 8,
    solid: true,
    blockShot: true,
    sink: true,
    light: o => o.s.li || 0,
    onShot: (o, pid, P) => P.hits.push({ o, pid }),
    draw: vis,
  });
  def('push', { r: 7.5, solid: true, sink: true, light: 26, draw: vis });
  /** hold against a side for .2s to shove. Works for remote players too: "moving but going nowhere" */
  const pushing = (P, o, p) => {
    const q = o.pu || (o.pu = {});
    const dx = o.x - p.x;
    const dy = o.y - p.y;
    const h = Math.abs(dx) > Math.abs(dy);
    const a = h ? Math.sign(dx) : 0;
    const b = h ? 0 : Math.sign(dy);
    const D = h ? Math.abs(dx) : Math.abs(dy);
    if (
      D > 14.5 ||
      (h ? Math.abs(dy) : Math.abs(dx)) > 9 ||
      !p.moving ||
      p.dashT > 0 ||
      (p.local && p.input.mx * a + p.input.my * b < 0.5)
    ) {
      delete q[p.id];
      return;
    }
    const e = q[p.id];
    const k = key(a, b);
    if (!e || e.k !== k || G.dist(p.x, p.y, e.x, e.y) > 2.5) {
      q[p.id] = { t0: G.time, x: p.x, y: p.y, k };
    } else if (G.time - e.t0 > 0.2) {
      delete q[p.id];
      P.push(o, a, b, p);
    }
  };
  def('text', {
    top: true,
    draw(c, o) {
      // speech panel, shown to a local player standing close (nearest one only)
      if (o.s.done || !o.s.tx) return;
      const p = G.locals().find(
        p =>
          !p.dead &&
          G.dist(p.x, p.y, o.x, o.y) < 34 &&
          !G.objs.some(q => q !== o && q.type === 'z_text' && G.dist(p.x, p.y, q.x, q.y) < G.dist(p.x, p.y, o.x, o.y)),
      );
      if (!p) return;
      const L = o.s.tx;
      const w = Math.max(...L.map(tw)) + 12;
      const h = L.length * 10 + 8;
      const x = Math.round(G.clamp(o.x - w / 2, G.cam.ox + 4, G.cam.ox + G.view.w - w - 4));
      const y = Math.round(Math.max(G.cam.oy + 4, o.y - 30 - h));
      c.fillStyle = '#0b0910';
      c.fillRect(x - 1, y - 1, w + 2, h + 2);
      c.fillStyle = BR[2];
      c.fillRect(x, y, w, h);
      c.fillStyle = '#1c1926';
      c.fillRect(x + 1, y + 1, w - 2, h - 2);
      L.forEach((t, i) => G.text(c, t, x + 6, y + 5 + i * 10, '#f0e6d0'));
    },
  });
  def('beam', {
    top: true,
    tick: inCam,
    draw(c, o) {
      if (o.s.done && o.doneT > 1.2) return;
      for (const { c: col, p } of o.s.b || []) {
        const seg = (w, f, a) => {
          c.globalAlpha = a;
          c.fillStyle = f;
          for (let i = 2; i < p.length; i += 2) {
            const x = Math.min(p[i - 2], p[i]);
            const y = Math.min(p[i - 1], p[i + 1]);
            c.fillRect(
              Math.round(x - w / 2),
              Math.round(y - w / 2),
              Math.abs(p[i] - p[i - 2]) + w,
              Math.abs(p[i + 1] - p[i - 1]) + w,
            );
          }
        };
        seg(6, col, 0.22);
        seg(3 + ((G.time * 12) & 1), col, 0.75);
        seg(1, '#fff', 1);
        c.globalAlpha = 1;
        const n = p.length;
        if (G.frame % 5 === 0) {
          G.part({ x: p[n - 2], y: p[n - 1], vx: G.R.range(-30, 30), vy: G.R.range(-40, 10), life: 0.3, col });
        }
      }
    },
  });
  def('tablet', {
    r: 8,
    light: 30,
    label: o => o.s.hint,
    draw(c, o) {
      G.draw(c, 'z_tablet', o.s.done ? 0 : G.time * 2, o.dx, o.dy);
      if (!o.s.done) {
        G.text(c, '?', o.dx, Math.round(o.dy - 27 + Math.sin(G.time * 3) * 1.5), BR[4], 'c');
      }
    },
    use(o) {
      G.castSfx('page', o.x, o.y);
    },
    update(o, dt) {
      const P = pz(o);
      if (!P || P.solved) return;
      P.t += dt;
      const ps = (P.ps = G.alive().filter(p => G.roomAt(p.x, p.y) === P.room));
      for (const id in P.pc) {
        if (!ps.some(p => String(p.id) === id)) delete P.pc[id];
      }
      if (!ps.length) {
        P.hits.length = 0;
        return;
      }
      if (P.hits.length) {
        // one blast may touch several things: keep the one each player is really aiming at; held fire counts once
        const by = {};
        for (const h of P.hits) {
          const p = G.player(h.pid) || ps[0];
          const old = P.hitT[h.o.id] || -9;
          P.hitT[h.o.id] = G.time;
          if (G.time - old < (P.hold == null ? 0.5 : P.hold)) continue;
          const a = Math.abs(G.angDiff(p.aim, G.ang(p.x, p.y, h.o.x, h.o.y)));
          const sc = a * 60 + G.dist(p.x, p.y, h.o.x, h.o.y) * 0.3;
          if (!by[p.id] || sc < by[p.id].sc) by[p.id] = { sc, o: h.o, p };
        }
        P.hits.length = 0;
        for (const k in by) {
          if (!P.solved && P.onHit) P.onHit(by[k].o, by[k].p);
        }
      }
      if (P.onStep) {
        for (const p of ps) {
          const fx = p.x / 16 - P.ax;
          const fy = p.y / 16 - P.ay;
          const i = Math.floor(fx);
          const j = Math.floor(fy);
          if (!P.inA(i, j)) {
            if (P.pc[p.id]) {
              P.pc[p.id] = null;
              if (P.onLeave) P.onLeave(p);
            }
            continue;
          }
          if (p.dashT > 0 || Math.abs(fx - i - 0.5) > (P.tol || 0.4) || Math.abs(fy - j - 0.5) > (P.tol || 0.4)) {
            continue;
          }
          const pr = P.pc[p.id];
          if (pr && pr[0] === i && pr[1] === j) continue;
          P.pc[p.id] = [i, j];
          P.onStep(i, j, p, pr);
          if (P.solved) return;
        }
      }
      if (P.push) {
        for (const p of ps) {
          for (const o of P.crates) {
            if (!P.solved) pushing(P, o, p);
          }
        }
      }
      if (P.upd) P.upd(dt, ps);
    },
  });
  def('lever', {
    r: 8,
    label: 'Reset the puzzle',
    light: 20,
    draw(c, o) {
      G.draw(c, 'z_lever', o.pt < 0.5 ? 1 : 0, o.dx, o.dy);
    },
    use(o, p, P) {
      if (P.busy) return;
      set(o, { p: (o.s.p || 0) + 1 });
      G.castSfx('reset', o.x, o.y);
      P.reset();
    },
  });
  /** things in somebody's hands. s.by = player id (0 = on the floor) ; label works from replicated state on every machine */
  const dropSpot = (o, x, y) =>
    G.objs.find(q => q.room === o.room && !q.s.done && q.s.take && !q.s.ok && G.dist(q.x, q.y, x, y) < 34);
  def('carry', {
    r: 7,
    light: o => (o.s.v === 'stone' ? 16 : 44),
    draw(c, o) {
      vis(c, o);
    },
    label: (o, p) =>
      o.s.v === 'wisp'
        ? false
        : o.s.by === p.id
          ? (dropSpot(o, p.x, p.y) || {}).s?.take || (o.s.v === 'stone' ? 'Put down' : false)
          : o.s.by
            ? false
            : 'Lift',
    sink: true,
    use: (o, p, P) => P.onCarry(o, p),
    tick(o) {
      const p = o.s.by && G.player(o.s.by);
      if (!p) return;
      if (o.s.v === 'wisp') {
        const d = G.dist(o.x, o.y, p.x, p.y);
        if (d > 15) {
          const k = Math.min(1, ((d - 15) / d) * 0.35);
          o.x += (p.x - o.x) * k;
          o.y += (p.y - o.y) * k;
        }
      } else {
        o.x = p.x;
        o.y = p.y + 0.1;
      }
      o.dx = o.x;
      o.dy = o.y;
    },
  });

  /** register. aw/ah = largest area used by the puzzle; the room needs at least a ring around it */
  const puzzle = (id, name, hint, aw, ah, weight, fn) => {
    G.puzzles[id] = {
      id,
      name,
      hint,
      w: aw + 3,
      h: ah + 3,
      weight,
      needsClear: false,
      build(room, rng, level = 1) {
        const lv = G.clamp(Math.round(level) || 1, 1, 4);
        room.data = room.data || {};
        const L = [];
        const pr = new Set((G.floor.theme.props || []).map(p => p.type));
        for (let y = room.y; y < room.y + room.h; y++) {
          for (let x = room.x; x < room.x + room.w; x++) {
            if (G.tile(x, y) !== T.FLOOR) L.push([x, y, T.FLOOR]);
          }
        }
        if (L.length) G.cast('z_tiles', L);
        for (const o of G.objs.slice()) {
          if (pr.has(o.type) && G.inRoom(room, o.x, o.y)) G.delObj(o);
        }
        const P = make(room, rng, lv, id);
        P.hint = hint;
        fn(P, rng, lv);
        const d = (room.doors || [])[0] || { x: room.x, y: room.y + 2 };
        const x0 = room.x * 16 + 10;
        const x1 = (room.x + room.w) * 16 - 10;
        const y0 = room.y * 16 + 13;
        const y1 = (room.y + room.h) * 16 - 8;
        const C = [
          [x0, y0],
          [x1, y0],
          [x0, y1],
          [x1, y1],
        ].sort((a, b) => G.dist(a[0], a[1], d.x * 16, d.y * 16) - G.dist(b[0], b[1], d.x * 16, d.y * 16));
        P.tablet = P.add('tablet', ...C[0], { hint: P.hint, arm: 0 });
        if (P.more) P.text(P.tablet, P.more, 40);
        if (P.reset) P.lever = P.add('lever', ...C[1], {});
        return P;
      },
      reset(room) {
        const P = room.data && room.data.pz;
        if (P && !P.solved && P.reset) P.reset();
      },
    };
  };

  // used by the other files of this group
  Object.assign(kit, {
    set,
    key,
    ambush,
    fail,
    good,
    solve,
    flood,
    reachable,
    scatter,
    perms,
    V,
    BD,
    def,
    dropSpot,
    puzzle,
  });
}
