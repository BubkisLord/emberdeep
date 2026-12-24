// Puzzle — sandglass sprint (dash, routing)
'use strict';
{
  const kit = G.kits.puzzles;
  const { BR, set, key, ambush, good, solve, scatter, perms, V, puzzle } = kit;

  // ====================================================================== 20 sandglass sprint (dash, routing)
  V.sand = (c, o, x, y) => {
    const s = o.s;
    const k = s.run ? Math.max(0, 1 - o.pt / s.T) : 1;
    const px = G.pen(c);
    px(x - 8, y - 22, 16, 3, BR[2]);
    px(x - 8, y - 22, 16, 1, BR[4]);
    px(x - 8, y + 1, 16, 4, BR[1]);
    px(x - 8, y + 1, 16, 1, BR[3]);
    for (let j = 0; j < 20; j++) {
      const w = Math.max(1, Math.round(Math.abs(j - 9.5) * 0.65));
      px(x - w - 1, y - 19 + j, w * 2 + 2, 1, '#6f8fa8');
      const full = j < 10 ? j >= 10 - k * 9 : j >= 10 + k * 9;
      px(x - w, y - 19 + j, w * 2, 1, full ? '#ffd27a' : '#22303e');
    }
    if (s.run) px(x, y - 10, 1, 9, '#ffd27a');
  };
  puzzle(
    'sprint',
    'Before the Sand Runs Out',
    'Press every plate before the glass empties. Dash across the gaps',
    13,
    8,
    1,
    (P, R, lv) => {
      const W = 13;
      const H = 8;
      const n = 3 + lv;
      P.area(W, H, 'grid');
      const cen = new Set();
      for (let j = 2; j < 6; j++) {
        for (let i = 5; i < 8; i++) cen.add(key(i, j));
      }
      let pl, pits, D;
      const dist = s => {
        const d = new Map([[key(...s), 0]]);
        const q = [[...s, 0]];
        while (q.length) {
          q.sort((a, b) => a[2] - b[2]);
          const [i, j, c] = q.shift();
          if (c > d.get(key(i, j))) continue;
          for (let y = -1; y < 2; y++) {
            for (let x = -1; x < 2; x++) {
              if (!x && !y) continue;
              const u = i + x;
              const v = j + y;
              if (
                u < -1 ||
                v < -1 ||
                u > W ||
                v > H ||
                pits.has(key(u, v)) ||
                key(u, v) === '6,3' ||
                (x && y && (pits.has(key(u, j)) || pits.has(key(i, v)) || key(u, j) === '6,3' || key(i, v) === '6,3'))
              ) {
                continue;
              }
              const e = c + Math.hypot(x, y) * 16;
              if (e < (d.get(key(u, v)) ?? 1e9)) {
                d.set(key(u, v), e);
                q.push([u, v, e]);
              }
            }
          }
        }
        return d;
      };
      for (;;) {
        pits = new Set();
        for (let k = 0; k < 2 + lv; k++) {
          const v = R.chance(0.5);
          const i = R.i(0, W - 3);
          const j = R.i(0, H - 3);
          for (let q = 0; q < 3; q++) {
            const c = v ? key(i, j + q) : key(i + q, j);
            if (!cen.has(c)) pits.add(c);
          }
        }
        pl = scatter(P, R, n, 3, new Set([...pits, ...cen]));
        if (pl.length < n) continue;
        D = pl.map(a => {
          const d = dist(a);
          return pl.map(b => d.get(key(...b)) ?? 1e9);
        });
        if (D.flat().every(v => v < 1e8)) break;
      }
      let tour = 1e9;
      for (const q of perms([...Array(n).keys()])) {
        let s = 0;
        for (let i = 1; i < n; i++) s += D[q[i - 1]][q[i]];
        if (s < tour) {
          tour = s;
          P.sol = q;
        }
      }
      P.tour = tour;
      P.pit([...pits].map(c => c.split(',').map(Number)));
      const O = (P.O = pl.map(q => P.at('flat', ...q, { v: 'pad', on: 0, li: 26 })));
      const gl = P.at('solid', 6, 3, { v: 'sand', T: 9, run: 0, li: 50 });
      let t = 0;
      let run = false;
      let tries = 0;
      P.upd = (dt, ps) => {
        for (const o of O) {
          if (!o.s.on && ps.some(p => G.dist(p.x, p.y, o.x, o.y) < 11)) {
            if (!run) {
              run = true;
              const sp = Math.min(...ps.map(p => p.stats.speed || 78));
              t = P.T = G.r2(
                (tour / sp) * [1.5, 1.4, 1.32, 1.25][lv - 1] * (ps.length > 1 ? 0.75 : 1) + 0.7 + tries * 0.25,
              );
              set(gl, { T: t, run: 1, p: (gl.s.p || 0) + 1 });
            }
            set(o, { on: 1, li: 44 });
            G.castSfx('plate', o.x, o.y);
            good(o, BR[3]);
          }
        }
        if (!run) return;
        if (O.every(o => o.s.on)) return solve(P);
        if ((t -= dt) <= 0) {
          run = false;
          tries = Math.min(8, tries + 1);
          set(gl, { run: 0 });
          for (const o of O) set(o, { on: 0, li: 26 });
          G.castSfx('wrong', gl.x, gl.y);
          if (tries % 3 === 0) ambush(P, 1);
        }
      };
    },
  );
}
