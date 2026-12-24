// Rootbound Ruins — the first boss: the Oakenhart.
'use strict';
{
  const { sin, cos, abs, min, max, floor, PI } = Math;
  const HID = 32;
  const kit = G.kits.floor1;
  const {
    hsh,
    SEASON,
    M,
    rm,
    keep,
    hold,
    tgt,
    lookAt,
    st,
    pt,
    arena,
    bossDef,
    stagger,
    dizzy,
    goTo,
    AK,
    act,
    quake,
    lane,
    runTo,
    wave,
  } = kit;

  // ============================================================ BOSS: THE OAKENHART
  // anim: 0 stand, 1 head down pawing, 2 tossing the antlers, 3 gallop, 4 landed, 5 asleep, 6 season turning, 9 antlers stuck, 10 trot, 11 rearing, 12 leap, 13 antler sweep (aux = side), 20 staggered. aux2 = season 0 summer 1 autumn 2 winter
  const drawStag = (c, e, o) => {
    const s = e.aux2 | 0;
    const a = e.anim;
    const F = e.face || 1;
    let x = e.x;
    let y = e.y;
    let rot = 0;
    let f = floor(e.t * 1.6) % 2;
    if (e.flags & HID) return;
    if (a === 1) {
      f = 5;
      x -= F * min(1, e.at * 3) * 5 - sin(e.t * 44) * 0.8;
    } else if (a === 2 || a === 6) {
      f = floor(e.at * 9) % 2 ? 2 : 6;
    } else if (a === 3) {
      f = 3 + (floor(e.at * 9) % 2);
      y -= abs(sin(e.at * 14)) * 5;
    } else if (a === 4) {
      f = 6;
    } else if (a === 9) {
      f = 5;
      x += sin(e.t * 34) * 1.6;
      y += 2;
    } else if (a === 10) {
      f = floor(e.t * 5.5) % 2 ? 4 : 0;
      y -= abs(sin(e.t * 9)) * 3;
    } else if (a === 11) {
      f = 2;
    } else if (a === 12) {
      f = 3;
      y -= sin(min(1, e.at / 0.33) * PI) * 30;
    } else if (a === 13) {
      f = e.at < 0.12 ? 3 : 5;
      rot = F * 0.1;
    } else if (a === 5) {
      f = 7;
    } else if (a === 20) {
      f = 7;
      dizzy(c, e, y - 52, 20);
    }
    G.draw(c, 'rootruin_stag' + s, f, x, y, { rot, flash: o.flash, flip: F < 0 });
    if (G.frame % (a === 2 || a === 6 ? 2 : 16) === 0) {
      G.part({
        x: x + F * (14 + Math.random() * 26),
        y: y - 62 + Math.random() * 20,
        vx: Math.random() * 30 - 15,
        vy: 18,
        life: 1.1,
        col: SEASON[s][1 + ((Math.random() * 3) | 0)],
        size: 2,
      });
    }
  };
  // the herd: things that ran with him once. They cross a marked lane and are gone
  AK.herd = {
    hit(a, p) {
      const d = (a.t - a.tw) * a.v;
      if (d < -10 || d > a.len + 20) return;
      const X = a.x + cos(a.a) * d;
      const Y = a.y + sin(a.a) * d;
      if (abs(p.x - X) < 26 && abs(p.y - Y) < 14) return { ang: a.a, kb: 170 };
    },
    over(c, a) {
      const d = (a.t - a.tw) * a.v;
      if (a.t < a.tw - 0.25 || d > a.len + 30) return;
      const k = min(1, (a.t - a.tw + 0.25) * 4, (a.len + 30 - d) / 40);
      const X = a.x + cos(a.a) * d;
      const Y = a.y + sin(a.a) * d;
      for (let i = 3; i >= 0; i--) {
        G.draw(
          c,
          'rootruin_stag' + a.s,
          3 + (floor(a.t * 9 + a.i) % 2),
          X - cos(a.a) * i * 13,
          Y - sin(a.a) * i * 13 - abs(sin(a.t * 14 + a.i)) * 5,
          { flip: a.f < 0, alpha: max(0.02, k * [0.62, 0.26, 0.14, 0.07][i]) },
        );
      }
      if (G.frame % 3 === 0) {
        G.part({ x: X, y: Y + 12, vy: -14, life: 0.5, col: SEASON[a.s][2], size: 2 });
      }
    },
  };
  const SK = ['rootruin_petal', 'rootruin_leaf', 'rootruin_icicle'];
  G.paint(
    'rootruin_rootwall',
    22,
    26,
    3,
    (px, f) => {
      for (let i = 0; i < 4; i++) {
        const x = 3 + i * 5;
        const h = 16 + ((i * 7 + f * 5) % 9);
        for (let j = 0; j < h; j++) {
          const o = sin(j * 0.42 + i * 1.8 + f) * 2.4;
          const w = 5 - (j / h) * 3.4;
          px(x + o - w / 2, 25 - j, w, 1, '#4c3420');
          px(x + o - w / 2, 25 - j, max(1, w * 0.45), 1, '#96693c');
        }
        px(x + sin(h * 0.42 + i * 1.8 + f) * 2.4 - 0.5, 25 - h, 1, 1, '#ffe89a');
        if (i % 2) {
          px(x + 1, 12 + f, 3, 2, '#7ba63a');
          px(x + 1, 12 + f, 2, 1, '#b8d860');
        }
      }
    },
    { ox: 11, oy: 22 },
  );
  // root walls are real WALL tiles; this remembers which so every machine can draw roots over them
  let ROOTS = new Set();
  G.on('floor', () => {
    ROOTS = new Set();
  });
  {
    const base = G.rpc.f1_tiles;
    G.rpc.f1_tiles = (l, t, m) => {
      for (const [x, y] of l) {
        const k = x + ',' + y;
        if (t === T.WALL) {
          ROOTS.add(k);
          G.fx('dust', x * 16 + 8, y * 16 + 12);
        } else if (ROOTS.delete(k)) {
          G.fx('f1_bits', x * 16 + 8, y * 16 + 6, { c: ['#96693c', '#4c3420', '#7ba63a'] });
        }
      }
      base(l, t, m);
    };
    const o = M.rootruin.drawOver;
    const u = M.rootruin.update;
    M.rootruin.drawOver = (c, x, y) => {
      for (const k of ROOTS) {
        const [a, b] = k.split(',').map(Number);
        G.draw(c, 'rootruin_rootwall', hsh(a, b) % 3, a * 16 + 8, b * 16 + 12);
      }
      o(c, x, y);
    };
    M.rootruin.update = dt => {
      u(dt);
      if (G.enemyList.some(e => e.type === 'rootruin_oakenhart' && e.aux2 === 2)) {
        for (const p of G.locals()) p.slip = max(p.slip || 0, 0.9);
      }
    };
  }
  const box2 = e => {
    const q = rm(e);
    return [q.x0 + 26, q.y0 + 30, q.x1 - 26, q.y1 - 30];
  };
  const ST = {
    // canters round you, hooves drumming
    *canter(e, s, sp = 92, r = 112) {
      const d = (e.data.dir2 = -(e.data.dir2 || G.R.pick([-1, 1])));
      G.setAnim(e, 10);
      let c = 0;
      yield* hold(s, dt => {
        const p = tgt(e);
        const a = G.ang(p.x, p.y, e.x, e.y) + d * 0.55;
        const q = keep(e, p.x + cos(a) * r, p.y + sin(a) * r * 0.85, 34);
        const D = G.dist(e.x, e.y, q.x, q.y);
        if (D > 2) {
          const v = min(sp * dt, D);
          e.x += ((q.x - e.x) / D) * v;
          e.y += ((q.y - e.y) / D) * v;
          if (abs(q.x - e.x) > 8) e.face = q.x > e.x ? 1 : -1;
        }
        c += dt;
        if (c > 0.34) {
          c = 0;
          G.castFx('f1_step', e.x, e.y + 16);
          G.castSfx('push', e.x, e.y);
        }
      });
    },
    // 1. The charge. Stand near a wall, step aside, and he will be a while.
    *charge(e, ph, n = 2 + (ph > 0), quick) {
      const k = e.data;
      for (let i = 0; i < n; i++) {
        const a = G.r2(G.ai.aim(e, 0.2));
        const D = i || quick ? 0.6 : 0.85;
        const L = 250;
        const B = box2(e);
        e.face = cos(a) > 0 ? 1 : -1;
        k.tx = null;
        G.setAnim(e, 1);
        let R = L;
        const cx = cos(a);
        const sy = sin(a);
        if (cx) R = min(R, ((cx > 0 ? B[2] : B[0]) - e.x) / cx);
        if (sy) R = min(R, ((sy > 0 ? B[3] : B[1]) - e.y) / sy);
        R = max(10, R);
        const wall = (R < L - 4 && i === n - 1) || R < 60;
        lane(e, a, R + 26, 40, D, { y: e.y + 6 });
        G.castFx('f1_step', e.x - 14 * e.face, e.y + 16);
        G.castSfx('push', e.x, e.y);
        yield D;
        G.setAnim(e, 3);
        G.castSfx('dash', e.x, e.y);
        const T1 = R / 360;
        act(e, 'body', { r: 27, dur: T1 + 0.05, oy: 8 });
        let f = 0;
        yield* runTo(e, e.x + cx * R, e.y + sy * R, T1, dt => {
          f += dt;
          if (f > 0.06) {
            f = 0;
            G.castFx('f1_step', e.x, e.y + 16, { c: SEASON[ph][2] });
          }
          ST.crash(e);
        });
        if (wall) {
          G.setAnim(e, 9);
          quake(e, { n: 12, c: SEASON[ph].slice(1, 3) });
          const x = e.x + cx * 24;
          const y = e.y + sy * 24;
          pt(e, 'fan', { k: SK[ph], x, y, n: 9, arc: 2.6, a: a + PI, s: 58, sfx: 'eshootBig' });
          G.castFx('rubble', x, y);
          yield 2.1;
          return;
        }
        G.setAnim(e, 4);
        G.castFx('f1_quake', e.x, e.y + 14, { n: 3 });
        yield 0.3;
      }
    },
    crash(e) {
      const l = [];
      const X = floor(e.x / 16);
      const Y = floor((e.y + 6) / 16);
      for (let i = -2; i < 3; i++) {
        for (let j = -2; j < 3; j++) {
          if (G.tile(X + i, Y + j) === T.WALL && G.dist((X + i + 0.5) * 16, (Y + j + 0.5) * 16, e.x, e.y + 6) < 34) {
            l.push([X + i, Y + j]);
          }
        }
      }
      if (l.length && arena.drop(e, l)) G.castSfx('crumble', e.x, e.y);
    },
    // 2. Roots heave up into walls. They are only in your way.
    *maze(e, ph) {
      const q = rm(e);
      const r = q.r;
      const L = [];
      const rows = [4, 9, 14].filter(j => j < r.h - 3);
      G.setAnim(e, 1);
      yield 0.5;
      G.setAnim(e, 4);
      quake(e, { n: 8 });
      for (const j of rows) {
        const g1 = G.R.i(3, floor(r.w / 2) - 4);
        const g2 = G.R.i(floor(r.w / 2) + 1, r.w - 7);
        let s0 = null;
        for (let x = 2; x < r.w - 1; x++) {
          const open = x >= r.w - 2 || (x >= g1 && x < g1 + 3) || (x >= g2 && x < g2 + 3);
          if (!open) {
            L.push([r.x + x, r.y + j]);
            if (s0 == null) s0 = x;
          } else if (s0 != null) {
            st(e, {
              shape: 'rect',
              x: (r.x + (s0 + x) / 2) * 16,
              y: (r.y + j + 0.5) * 16,
              len: (x - s0) * 16,
              w: 18,
              ang: 0,
              delay: 1.1,
              style: 'blast',
              color: '#b0703a',
              quiet: 1,
              sfx: 'crumble',
            });
            s0 = null;
          }
        }
      }
      yield 1.1;
      const clear = L.filter(
        ([x, y]) =>
          G.dist(x * 16 + 8, y * 16 + 8, e.x, e.y + 6) > 30 &&
          !G.alive().some(p => abs(p.x - x * 16 - 8) < 13 && abs(p.y - y * 16 - 8) < 13),
      );
      e.data.maze = clear;
      arena.set(e, clear, T.WALL);
      G.castFx('f1_quake', e.x, e.y, { n: 8 });
      yield 0.3;
      yield* ST.canter(e, 1);
      yield* ST.charge(e, ph, 3 + ph, 1);
      arena.drop(e, clear);
      yield 0.3;
    },
    // 3. In close: two sweeps of the antlers, a step behind each, then he puts his whole neck into the third
    *rake(e, ph) {
      const near = () => {
        const t = tgt(e);
        return G.dist(e.x, e.y, t.x, t.y) < 58;
      };
      G.setAnim(e, 3);
      G.castSfx('dash', e.x, e.y);
      yield* hold(1, dt => {
        if (near()) return true;
        const a = G.ai.aim(e);
        lookAt(e);
        e.x += cos(a) * 190 * dt;
        e.y += sin(a) * 190 * dt;
        const p = keep(e, e.x, e.y, 26);
        e.x = p.x;
        e.y = p.y;
      });
      for (let i = 0; i < 3; i++) {
        const big = i === 2;
        const a = G.r2(G.ai.aim(e));
        const D = i ? 0.5 : 0.6;
        lookAt(e);
        G.setAnim(e, 1);
        st(e, {
          shape: 'cone',
          x: e.x,
          y: e.y + 4,
          ang: a,
          len: big ? 96 : 72,
          arc: big ? 1.5 : 2.4,
          delay: D + (big ? 0.15 : 0),
          active: 0.12,
          style: 'slash',
          color: SEASON[ph][3],
          sfx: 'heavySlash',
          kb: big ? 220 : 120,
        });
        yield D + (big ? 0.15 : 0);
        G.setAnim(e, 13);
        if (big) {
          pt(e, 'fan', {
            k: SK[ph],
            n: 7 + ph * 2,
            arc: 1.7,
            a,
            s: 84,
            x: e.x + cos(a) * 30,
            y: e.y + sin(a) * 30,
            sfx: 'eshootBig',
          });
          G.castFx('f1_quake', e.x + cos(a) * 34, e.y + sin(a) * 34, { n: 4 });
        }
        const p = keep(e, e.x + cos(a) * 26, e.y + sin(a) * 26, 30);
        yield* runTo(e, p.x, p.y, 0.16);
        yield big ? 1 : 0.1;
      }
    },
    // 4. He drives his antlers into the floor and the roots come up in rows, reaching for you
    *roots(e, ph) {
      for (let k = 0; k < 2 + ph; k++) {
        lookAt(e);
        G.setAnim(e, k ? 1 : 11);
        yield k ? 0.35 : 0.55;
        G.setAnim(e, 4);
        quake(e, { n: 6 });
        const a = G.ai.aim(e, 0.25);
        const n = k % 2 ? 4 : 3;
        for (let j = 0; j < n; j++) {
          const q = a + (j - (n - 1) / 2) * 0.42;
          for (let i = 0; i < 9; i++) {
            const x = e.x + cos(q) * (34 + i * 25);
            const y = e.y + 8 + sin(q) * (34 + i * 25);
            const p = keep(e, x, y, 8);
            if (abs(p.x - x) + abs(p.y - y) > 2) break;
            st(e, {
              shape: 'circle',
              x,
              y,
              r: 12,
              delay: 0.6 + i * 0.06,
              active: 0.3,
              style: 'blast',
              color: '#8a6440',
              kb: 60,
              quiet: 1,
              sfx: i % 3 ? undefined : 'crumble',
            });
          }
        }
        yield 0.62;
      }
      yield 0.5;
    },
    // 5. He goes among the trees. The herd comes through in lanes, and he is the last of it
    *herd(e, ph) {
      const q = rm(e);
      G.setAnim(e, 11);
      G.castSfx('bossRoar', e.x, e.y);
      yield 0.7;
      G.setAnim(e, 12);
      G.castFx('f1_puff', e.x, e.y - 20, { c: SEASON[ph], n: 26, s: 120 });
      yield 0.3;
      e.flags |= HID;
      const n = 3 + ph;
      for (let k = 0; k < n; k++) {
        const d = k % 2 ? -1 : 1;
        const t = tgt(e);
        const L = ph > 1 ? 3 : 2;
        const y0 = G.clamp(t.y, q.y0 + 26, q.y1 - 26);
        const ys = [y0];
        while (ys.length < L) {
          const y = q.y0 + 24 + G.R.f() * (q.h - 48);
          if (ys.every(v => abs(v - y) > 38) || G.R.chance(0.02)) ys.push(y);
        }
        for (const [i, y] of ys.entries()) {
          const x = d > 0 ? q.x0 + 8 : q.x1 - 8;
          const tw = 0.8 + i * 0.16;
          st(e, {
            shape: 'line',
            x,
            y: y + 4,
            ang: d > 0 ? 0 : PI,
            len: q.w - 16,
            w: 26,
            delay: tw,
            active: 0.01,
            dmg: 0,
            style: 'slash',
            color: SEASON[ph][3],
            quiet: 1,
          });
          act(e, 'herd', {
            x,
            y,
            a: d > 0 ? 0 : PI,
            f: d,
            i,
            s: ph,
            v: 400,
            len: q.w - 16,
            tw,
            dur: tw + (q.w + 40) / 400,
          });
        }
        G.castSfx('push', q.cx, y0);
        yield 0.82;
        G.castSfx('dash', q.cx, y0);
        yield 0.34;
      }
      const t = tgt(e);
      const d = n % 2 ? -1 : 1;
      const y = G.clamp(t.y, q.y0 + 34, q.y1 - 34);
      e.x = d > 0 ? q.x0 + 30 : q.x1 - 30;
      e.y = y;
      e.face = d;
      e.flags &= ~HID;
      G.castFx('f1_puff', e.x, e.y - 20, { c: SEASON[ph], n: 20, s: 100 });
      yield* ST.charge(e, ph, 1 + (ph > 0), 1);
    },
    // 6. Rears, bounds, stamps. The season answers.
    *stomp(e, ph, n = 2 + (ph > 0)) {
      for (let i = 0; i < n; i++) {
        const t = tgt(e);
        const a = G.ang(e.x, e.y, t.x, t.y);
        const D = min(130, G.dist(e.x, e.y, t.x, t.y));
        const p = keep(e, e.x + cos(a) * D, e.y + sin(a) * D, 32);
        e.face = cos(a) > 0 ? 1 : -1;
        G.setAnim(e, 11);
        st(e, {
          shape: 'circle',
          x: p.x,
          y: p.y + 10,
          r: 40,
          delay: 0.85,
          style: 'blast',
          color: SEASON[ph][2],
          kb: 150,
          quiet: 1,
        });
        yield 0.5;
        G.setAnim(e, 12);
        yield* runTo(e, p.x, p.y, 0.33);
        G.setAnim(e, 4);
        quake(e, { n: 9, c: SEASON[ph].slice(1, 3) });
        wave(e, { r0: 38, v: 130, dur: 1.1, skin: ph === 2 ? 3 : 2 });
        if (ph === 0) {
          for (let j = 0; j < 5; j++) {
            const s = G.freeSpot(rm(e).r, 0, 8);
            st(e, { shape: 'circle', x: s.x, y: s.y, r: 15, delay: 0.9, style: 'blast', color: '#ffc0dc', quiet: 1 });
          }
        }
        if (ph === 1) pt(e, 'ring', { k: SK[1], n: 12, a: G.R.range(0, 1), s: 50, w: 0.3, sfx: 'eshoot2' });
        if (ph === 2) {
          for (let j = 0; j < 6; j++) {
            st(e, {
              shape: 'line',
              x: e.x,
              y: e.y + 6,
              ang: a + PI / 6 + (j * PI) / 3,
              len: 240,
              w: 13,
              delay: 0.8,
              active: 0.2,
              style: 'beam',
              color: '#8ae6ff',
              sfx: j ? undefined : 'ice',
            });
          }
        }
        yield 0.75;
      }
      yield 0.9;
    },
    // 7. He tosses his head and the season comes down, while he keeps moving
    *petals(e) {
      const q = rm(e);
      const n = floor(q.w / 46);
      G.setAnim(e, 2);
      yield 0.6;
      for (let i = 0; i < 8; i++) {
        pt(e, 'wall', {
          k: SK[0],
          x: q.cx + (i % 2 ? 23 : 0),
          y: q.y0 + 6,
          a: PI / 2,
          n: n - (i % 2),
          sp: 46,
          s: 54,
          sine: [13, 2],
          life: 9,
          sfx: i % 2 ? undefined : 'eshoot',
        });
        if (i === 3) {
          yield* ST.canter(e, 0.62);
        } else {
          yield* ST.canter(e, 0.62);
        }
      }
      yield* ST.charge(e, 0, 1, 1);
    },
    *whiteout(e) {
      const q = rm(e);
      const n = floor(q.w / 21);
      let c = G.R.i(4, n - 9);
      let v = G.R.chance(0.5) ? 1 : -1;
      G.setAnim(e, 2);
      G.castSfx('wind', e.x, e.y);
      yield 0.8;
      G.setAnim(e, 10);
      for (let i = 0; i < 15; i++) {
        pt(e, 'wall', {
          k: 'rootruin_flake',
          x: q.cx,
          y: q.y0 + 6,
          a: PI / 2,
          n,
          sp: 21,
          gapI: [n - 1 - c - 4, n - 1 - c],
          s: 62,
          life: 9,
        });
        if (i % 2) {
          if (G.R.chance(0.2)) v = -v;
          if (c + v < 1 || c + v > n - 6) v = -v;
          c += v;
        }
        goTo(e, q.x0 + (c + 2.5) * 21 + 11 > q.cx ? q.x0 + 70 : q.x1 - 70, q.y0 + 60, 90);
        yield 0.4;
      }
      e.data.tx = null;
      yield* ST.charge(e, 2, 2, 1);
    },
  };
  bossDef('rootruin_oakenhart', {
    name: 'The Oakenhart',
    title: 'Who Wears the Forest',
    hp: 1300,
    speed: 40,
    r: 21,
    sh: 17,
    color: '#f0b654',
    phases: [0.66, 0.33],
    rest: [1.1, 0.85, 0.65],
    draw: drawStag,
    reset(e) {
      e.flags &= ~HID;
      if (e.data.maze) arena.drop(e, e.data.maze);
      e.data.maze = null;
    },
    prowl: (e, s) => ST.canter(e, s),
    tick(e) {
      if (e.anim !== 3 || e.at < 0.05) return;
      for (const ox of [-8, 8]) {
        if (G.tileAt(e.x + ox, e.y + 14) === T.HAZ) {
          const x = floor((e.x + ox) / 16);
          const y = floor((e.y + 14) / 16);
          for (let i = -1; i < 2; i++) {
            for (let j = -1; j < 2; j++) {
              if (G.tile(x + i, y + j) === T.HAZ) G.cast('f1_snare', x + i, y + j);
            }
          }
          stagger(e, 3.4, SEASON[e.aux2][2]);
          return;
        }
      }
    },
    attacks: [
      [ST.charge, ST.rake, ST.roots, ST.petals, ST.stomp],
      [ST.herd, ST.charge, ST.rake, ST.maze, ST.roots, ST.stomp],
      [ST.herd, ST.rake, ST.whiteout, ST.charge, ST.roots, ST.stomp],
    ],
    setup(e) {
      e.anim = 5;
    },
    *intro(e) {
      yield 1.3;
      G.castFx('rubble', e.x, e.y + 14);
      G.castSfx('crumble', e.x, e.y);
      G.setAnim(e, 2);
      yield 0.7;
      G.setAnim(e, 11);
      G.castSfx('bossRoar', e.x, e.y);
      yield 1;
      G.setAnim(e, 4);
      quake(e);
      G.castFx('f1_ring', e.x, e.y, { r: 140, l: 0.7, c: '#ffc0dc', w: 3 });
      yield 0.4;
      arena.set(
        e,
        patch(
          rm(e),
          [
            [0.16, 0.24],
            [0.84, 0.24],
            [0.16, 0.78],
            [0.84, 0.78],
          ],
          3,
          2,
        ),
        T.SPEC,
      );
    },
    *trans(e, ph) {
      const q = rm(e);
      goTo(e, q.cx, q.cy - 14, 110);
      G.setAnim(e, 10);
      yield 1;
      e.data.tx = null;
      G.setAnim(e, 6);
      G.castSfx('wind', e.x, e.y);
      yield 0.9;
      e.aux2 = ph;
      arena.undo(e);
      G.setAnim(e, 4);
      G.castFx('f1_ring', e.x, e.y, { r: 220, l: 0.8, c: SEASON[ph][2], w: 3 });
      G.castFx('f1_puff', e.x, e.y - 30, { c: SEASON[ph], n: 40, s: 150 });
      G.castSfx('bossRoar', e.x, e.y);
      arena.set(
        e,
        ph === 1
          ? patch(
              q,
              [
                [0.25, 0.35],
                [0.75, 0.35],
                [0.25, 0.66],
                [0.75, 0.66],
              ],
              3,
              2,
            )
          : patch(
              q,
              [
                [0.5, 0.82],
                [0.12, 0.5],
                [0.88, 0.5],
              ],
              3,
              2,
            ),
        T.HAZ,
      );
      yield 0.7;
    },
  });
  function patch(q, at, w, h) {
    const l = [];
    for (const [i, j] of at) {
      for (let a = 0; a < w; a++) {
        for (let b = 0; b < h; b++) {
          l.push([q.r.x + floor(q.r.w * i) - (w >> 1) + a, q.r.y + floor(q.r.h * j) - (h >> 1) + b]);
        }
      }
    }
    return l;
  }

  // used by the other files of this group
  Object.assign(kit, { patch });
}
