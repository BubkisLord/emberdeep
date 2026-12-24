// Puzzle — shooting gallery (shoot, rhythm)
'use strict';
{
  const TAU = Math.PI * 2;
  const kit = G.kits.puzzles;
  const { ST, BR, set, ambush, good, solve, V, puzzle } = kit;

  // ====================================================================== 9 shooting gallery (shoot, rhythm)
  V.targ = (c, o, x, y) => {
    const s = o.s;
    if (s.st === 2) G.glow(c, x, y - 7, 22, '#ff9a5a', 0.5);
    G.draw(c, 'z_target', s.st || 0, x, y, o.pt < 0.1 ? { flash: true } : null);
    if (s.st === 1) {
      c.strokeStyle = BR[3];
      c.beginPath();
      c.arc(x, y - 7, 10 + (1 - Math.min(1, o.pt)) * 8, 0, TAU);
      c.stroke();
    }
  };
  V.tally = (c, o, x, y) => {
    G.draw(c, 'z_rune', 0, x, y);
    for (let i = 0; i < o.s.n; i++) {
      const a = (i / o.s.n) * TAU - 1.57;
      c.fillStyle = '#14121c';
      c.fillRect((x + Math.cos(a) * 14 - 2) | 0, (y + Math.sin(a) * 14 - 2) | 0, 5, 5);
      c.fillStyle = i < o.s.k ? BR[3] : ST[1];
      c.fillRect((x + Math.cos(a) * 14 - 1) | 0, (y + Math.sin(a) * 14 - 1) | 0, 3, 3);
    }
    G.draw(c, 'z_target', o.s.on ? 2 : 0, x, y + 4, { sx: 0.7 });
  };
  puzzle(
    'gallery',
    "The Jester's Gallery",
    'Stand on the centre slab, then hit each target only while it burns red',
    9,
    7,
    1,
    (P, R, lv) => {
      P.area(9, 7, 'none');
      const all = [
        [0, 3],
        [2, 0],
        [6, 0],
        [8, 3],
        [6, 6],
        [2, 6],
      ];
      const n = [4, 5, 6, 6][lv - 1];
      const O = (P.O = R.shuffle(all)
        .slice(0, n)
        .map(([i, j]) => P.at('shot', i, j, { v: 'targ', st: 0, li: 26 })));
      const N = 4 + lv;
      const win = 2.1 - lv * 0.15;
      const hub = P.at('flat', 4, 3, { v: 'tally', n: N, k: 0, on: 0, li: 44 });
      let cur = -1;
      let nxt = -1;
      let t = 0;
      let k = 0;
      let run = false;
      P.hold = 0.12;
      const pick = () => {
        let a;
        do {
          a = G.R.i(0, n - 1);
        } while (a === cur);
        return a;
      };
      const st = (a, v) => a >= 0 && set(O[a], { st: v, p: (O[a].s.p || 0) + 1 });
      const adv = () => {
        st(cur, 0);
        cur = nxt;
        nxt = pick();
        st(cur, 2);
        st(nxt, 1);
        t = win;
      };
      P.cur = () => cur;
      const stop = () => {
        run = false;
        cur = nxt = -1;
        O.forEach(o => set(o, { st: 0 }));
        set(hub, { on: 0, k: (k = 0) });
      };
      P.upd = (dt, ps) => {
        if (!run) {
          if (ps.some(p => G.dist(p.x, p.y, hub.x, hub.y) < 11)) {
            run = true;
            set(hub, { on: 1 });
            G.castSfx('bell', hub.x, hub.y);
            nxt = pick();
            st(nxt, 1);
            t = 1;
          }
          return;
        }
        t -= dt;
        if (t > 0) return;
        if (cur >= 0) {
          P.miss = (P.miss || 0) + 1;
          G.castSfx('wrong', hub.x, hub.y);
          set(hub, { k: (k = Math.max(0, k - 1)) });
          if (P.miss % 6 === 0) ambush(P, 1);
          if (P.miss % 4 === 0 && !ps.some(p => P.inA(Math.floor(p.x / 16 - P.ax), Math.floor(p.y / 16 - P.ay)))) {
            return stop();
          }
        }
        adv();
      };
      P.onHit = (o, p) => {
        const a = O.indexOf(o);
        if (!run || a < 0) return;
        if (a === cur) {
          good(o, '#ffb04a');
          G.castSfx('note' + Math.min(8, 1 + k), o.x, o.y);
          set(hub, { k: ++k });
          if (k >= N) return solve(P);
          adv();
        } else if (o.s.st === 0 && !(P.jest > G.time)) {
          P.jest = G.time + 1;
          G.castSfx('eshoot2', o.x, o.y);
          G.shoot({ k: 'gold', x: o.x, y: o.y - 6, a: G.ang(o.x, o.y, p.x, p.y), s: 70, src: "a jester's target" });
        }
      };
    },
  );
}
