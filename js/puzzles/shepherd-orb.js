// Puzzle — the shepherd's orb (shoot to roll it)
'use strict';
{
  const T = G.T;
  const ORB_R = 7;
  const kit = G.kits.puzzles;
  const { D4, BR, set, key, ambush, good, solve, flood, scatter, V, def, puzzle } = kit;

  def('orb', {
    r: 9,
    blockShot: true,
    sink: true,
    light: 40,
    onShot: (o, pid, P) => P.hits.push({ o, pid }),
    draw: (c, o, y) => {
      const x = Math.round(o.dx);
      G.draw(c, 'z_orb', (o.roll || 0) / 5, x, Math.round(o.dy) + y);
    },
    tick(o, dt) {
      // integrated identically everywhere, re-synced by every hit
      const s = o.s;
      if (s.done || o.vx == null) return;
      const v = Math.hypot(o.vx, o.vy);
      if (v < 3) {
        o.vx = o.vy = 0;
      } else {
        const k = Math.exp(-2.1 * dt);
        const wall = (x, y) =>
          x < s.x0 + ORB_R || x > s.x1 - ORB_R || y < s.y0 + ORB_R || y > s.y1 - ORB_R || G.tileAt(x, y) === T.LOW;
        o.vx *= k;
        o.vy *= k;
        let nx = o.x + o.vx * dt;
        let ny = o.y + o.vy * dt;
        if (wall(nx, o.y)) {
          o.vx *= -0.7;
          nx = o.x;
        }
        if (wall(nx, ny)) {
          o.vy *= -0.7;
          ny = o.y;
        }
        o.x = nx;
        o.y = ny;
        o.roll = (o.roll || 0) + v * dt;
      }
      o.dx = o.x;
      o.dy = o.y;
    },
  });
  G.objTypes.z_orb.onState = (o, q) => {
    if (q.v) {
      o.vx = q.v[0];
      o.vy = q.v[1];
    }
  };
  V.sock = (c, o, x, y) => {
    G.glow(c, x, y, 24, BR[3], 0.3);
    G.draw(c, 'z_socket', o.s.on ? 1 : 0, x, y);
  };
  puzzle(
    'orb',
    "The Shepherd's Orb",
    'Strike the orb to roll it away from you. Sink it in the brass socket',
    12,
    7,
    1,
    (P, R, lv) => {
      const W = 12;
      const H = 7;
      const m = lv > 2 ? 2 : 1;
      P.area(W, H, 'grid');
      let pits, low, s, g;
      for (;;) {
        const L = R.chance(0.5);
        const sx = L ? 1 : W - 2;
        s = [
          [sx, 2],
          [sx, 4],
        ].slice(0, m);
        if (m < 2) s = [[sx, 3]];
        g = R.shuffle([
          [W - 1 - sx, 1],
          [W - 1 - sx, 5],
          [W - 1 - sx, 3],
        ]).slice(0, m);
        const no = new Set();
        for (const q of [...s, ...g]) {
          for (let y = -1; y < 2; y++) {
            for (let x = -1; x < 2; x++) no.add(key(q[0] + x, q[1] + y));
          }
        }
        const c = scatter(P, R, 3 + lv, 1, no);
        const np = Math.min(4, lv + 1);
        pits = c.slice(0, np);
        low = c.slice(np);
        const rg = flood(W, H, new Set(c.map(q => key(...q))));
        const go = new Set([key(...s[0])]);
        const q = [s[0]];
        for (let h = 0; h < q.length; h++) {
          for (const [a, b] of D4) {
            const i = q[h][0] + a;
            const j = q[h][1] + b;
            const k = key(i, j);
            if (P.inA(i, j) && rg.has(k) && !go.has(k)) {
              go.add(k);
              q.push([i, j]);
            }
          }
        }
        if ([...s, ...g].every(q => go.has(key(...q)))) break;
      }
      P.bad = new Set([...pits, ...low].map(q => key(...q)));
      P.goals = g;
      P.pit(pits);
      P.pit(low, T.LOW);
      const S = g.map(q => P.at('flat', ...q, { v: 'sock', on: 0, li: 40 }));
      const O = (P.O = s.map(q => {
        const o = P.at('orb', ...q, { x0: P.ax * 16, y0: P.ay * 16, x1: (P.ax + W) * 16, y1: (P.ay + H) * 16 });
        o.home = q;
        o.vx = o.vy = 0;
        return o;
      }));
      P.hold = 0.1;
      P.S = S;
      const home = o => set(o, { x: P.X(o.home[0]), y: P.Y(o.home[1]), v: [0, 0] });
      P.onHit = (o, p) => {
        if (o.sunk) return;
        const a = G.ang(p.x, p.y - 3, o.x, o.y);
        const sp = 68;
        let vx = o.vx + Math.cos(a) * sp;
        let vy = o.vy + Math.sin(a) * sp;
        const v = Math.hypot(vx, vy);
        if (v > 150) {
          vx *= 150 / v;
          vy *= 150 / v;
        }
        G.setObj(o, { x: G.r2(o.x), y: G.r2(o.y), v: [G.r2(vx), G.r2(vy)] });
        G.castSfx('clink', o.x, o.y);
      };
      P.upd = () => {
        for (const o of O) {
          if (o.sunk) continue;
          if (G.tileAt(o.x, o.y) === T.PIT) {
            G.castFx('smoke', o.x, o.y, { n: 6 });
            G.castSfx('fall', o.x, o.y);
            home(o);
            if (++P.fails % 3 === 0) ambush(P, 1);
            continue;
          }
          const k = S.findIndex((q, i) => !q.s.on && G.dist(q.x, q.y, o.x, o.y) < 10);
          if (k >= 0) {
            o.sunk = true;
            set(o, { x: S[k].x, y: S[k].y, v: [0, 0] });
            set(S[k], { on: 1 });
            good(S[k], BR[3]);
            G.castSfx('plate', o.x, o.y);
            if (O.every(q => q.sunk)) return solve(P);
          }
        }
      };
      P.reset = () => {
        for (const o of O) {
          if (!o.sunk) home(o);
        }
      };
    },
  );
}
