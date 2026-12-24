// Puzzle — wisp escort (dodge, lead)
'use strict';
{
  const kit = G.kits.puzzles;
  const { BR, set, ambush, solve, V, BD, puzzle } = kit;

  // ====================================================================== 10 wisp escort (dodge, lead)
  V.garg = (c, o, x, y) => {
    const p = (o.s.t0 + o.t * 1) % o.s.per;
    G.draw(c, 'z_garg', p > o.s.per - 0.55 || p < o.s.on ? 1 : 0, x, y);
  };
  V.wisp = (c, o, x, y) => {
    G.glow(c, x, y - 4, 20, '#ff9a3c', 0.5);
    G.draw(c, 'z_wisp', G.time * 8, x, y - 2 + Math.sin(G.time * 5) * 1.5);
  };
  V.nest = (c, o, x, y) => {
    G.draw(c, 'z_bowl', 0, x, y);
    if (o.s.on || o.s.done) {
      G.draw(c, 'z_fl3', G.time * 9, x, y - 5);
    } else {
      c.fillStyle = BR[4];
      const b = (Math.sin(G.time * 4) * 2) | 0;
      for (let i = 0; i < 4; i++) c.fillRect(x - 3 + i, y - 20 + b + i, 7 - i * 2, 1);
    }
  };
  BD.lanes = (c, o, x, y, s) => {
    for (const l of s.l) {
      c.fillStyle = 'rgba(255,90,42,.10)';
      c.fillRect(x + l * 16, y, 16, s.h * 16);
      c.fillStyle = 'rgba(255,150,80,.35)';
      for (let j = 0; j < s.h; j++) {
        c.fillRect(x + l * 16 + 6, y + j * 16 + 6 + (((G.time * 16) % 16) | 0), 4, 1);
      }
    }
  };
  puzzle(
    'wisp',
    'A Light for the Far Lamp',
    'Touch the wisp to wake it. Lead it across. One bullet will snuff it',
    15,
    9,
    1,
    (P, R, lv) => {
      const W = Math.min(P.room.w, 21);
      const H = P.room.h;
      const n = [2, 3, 3, 4][lv - 1];
      const side = R.chance(0.5);
      const L = Array.from({ length: n }, (_, i) => Math.round(W / 2 + (i - (n - 1) / 2) * 3 - 0.5));
      P.area(W, H, 'lanes', { l: L, bare: 1 });
      P.lanes = L;
      const per = 2.7 - lv * 0.1;
      const on = 1.05;
      const sx = side ? W - 2 : 1;
      const my = H >> 1;
      const home = [P.X(sx), P.Y(my)];
      const w = (P.wisp = P.add('carry', ...home, { v: 'wisp', by: 0 }));
      const nest = (P.nest = P.at('solid', side ? 1 : W - 2, my, { v: 'nest', li: 50 }));
      P.at('flat', sx, my, { v: 'seal' });
      const E = (P.E = L.map((l, i) => {
        const t0 = (i * (R.chance(0.5) ? 0.9 : 1.35)) % per;
        return { l, t: t0, o: P.at('soft', l, 0, { v: 'garg', t0, per, on, li: 24 }) };
      }));
      let out = 0;
      P.per = per;
      P.onTime = on;
      P.upd = (dt, ps) => {
        for (const e of E) {
          const b = e.t;
          e.t += dt;
          if (e.t >= per) {
            e.t -= per;
            G.pat('spiral', {
              n: 6,
              arms: 1,
              step: 0,
              dt: on / 6,
              k: 'orb',
              x: e.o.x,
              y: P.Y(0) + 6,
              a: Math.PI / 2,
              s: 105,
              src: 'a gargoyle',
              sfx: 'eshoot',
            });
          }
        }
        if (out > 0) {
          out -= dt;
          return;
        }
        if (!w.s.by) {
          const p = ps.find(p => G.dist(p.x, p.y, w.x, w.y) < 14);
          if (p) {
            set(w, { by: p.id });
            G.castSfx('fire', w.x, w.y);
          }
          return;
        }
        const p = G.player(w.s.by);
        if (
          !p ||
          p.downed ||
          G.dist(p.x, p.y, w.x, w.y) > 130 ||
          !G.inRoom(P.room, p.x, p.y, -8) ||
          G.bullets.some(b => b.team === 'e' && !(b.delay > 0) && b.life > 0 && G.dist(b.x, b.y, w.x, w.y - 3) < 7)
        ) {
          G.castFx('z_bad', w.x, w.y);
          G.castSfx('steam', w.x, w.y);
          set(w, { by: 0, x: home[0], y: home[1] });
          out = 0.5;
          if (++P.fails % 3 === 0) ambush(P, 1);
          return;
        }
        if (G.dist(w.x, w.y, nest.x, nest.y) < 24 || G.dist(p.x, p.y, nest.x, nest.y) < 24) {
          set(nest, { on: 1 });
          solve(P);
        }
      };
    },
  );
}
