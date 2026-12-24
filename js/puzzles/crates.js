// Puzzle — crates (push; reverse-play BFS gives the exact minimum number of shoves)
'use strict';
{
  const kit = G.kits.puzzles;
  const { D4, BR, set, key, good, solve, scatter, V, puzzle } = kit;

  // ====================================================================== 3 crates (push; reverse-play BFS gives the exact minimum number of shoves)
  V.crate = (c, o, x, y) => G.draw(c, 'z_crate', o.s.on ? 1 : 0, x, y);
  V.seal = (c, o, x, y) => {
    G.draw(c, 'z_seal', o.s.done || o.s.on ? 1 : 0, x, y);
  };
  const shove = (P, o, i, j) => {
    set(o, { x: P.X(i), y: P.Y(j) });
  };
  puzzle(
    'crates',
    "The Quarrymaster's Test",
    'Shove every block onto a glowing seal. Blocks only push, never pull',
    8,
    6,
    1.1,
    (P, R, lv) => {
      const n = [1, 2, 2, 3][lv - 1];
      const W = [6, 7, 7, 8][lv - 1];
      const H = [5, 5, 6, 6][lv - 1];
      const want = [5, 6, 9, 11][lv - 1];
      P.area(W, H, 'grid');
      let best = null;
      const SW = W + 2;
      const SN = SW * (H + 2);
      const sid = (i, j) => i + 1 + (j + 1) * SW;
      const DS = [1, SW, -1, -SW];
      const inA = Array.from({ length: SN }, (_, k) => P.inA((k % SW) - 1, ((k / SW) | 0) - 1));
      const Q = new Int16Array(SN);
      for (let tr = 0, t0 = performance.now(); !best || (tr < 9 && performance.now() - t0 < 60); tr++) {
        // breadth-first over PULLS from the solved position; cells are ints in a grid that includes the ring
        const cells = scatter(P, R, R.i(3, 5) + n, 1);
        const goals = cells.slice(0, n);
        const walls = new Set(cells.slice(n).map(c => key(...c)));
        const wall = new Uint8Array(SN);
        for (const c of cells.slice(n)) wall[sid(...c)] = 1;
        const mkS = (cr, p) => {
          const reg = new Uint8Array(SN);
          const occ = c => wall[c] || cr.includes(c);
          let h = 0;
          let t = 0;
          let min = p;
          Q[t++] = p;
          reg[p] = 1;
          while (h < t) {
            const c = Q[h++];
            const x = c % SW;
            if (c < min) min = c;
            for (let d = 0; d < 4; d++) {
              const k = c + DS[d];
              if (k < 0 || k >= SN || (d === 0 && x === SW - 1) || (d === 2 && x === 0) || reg[k] || occ(k)) {
                continue;
              }
              reg[k] = 1;
              Q[t++] = k;
            }
          }
          return {
            cr,
            reg,
            min,
            k:
              cr
                .slice()
                .sort((a, b) => a - b)
                .join() +
              '|' +
              min,
          };
        };
        const g0 = goals.map(c => sid(...c));
        const q = [{ ...mkS(g0, 0), d: 0, up: null }];
        const seen = new Set([q[0].k]);
        for (let h = 0; h < q.length && q.length < 900 && q[h].d < want + 1; h++) {
          const s = q[h];
          s.cr.forEach((c, ci) => {
            for (let d = 0; d < 4; d++) {
              const c1 = c + DS[d];
              const c2 = c1 + DS[d];
              if (!inA[c1] || c2 < 0 || c2 >= SN || !s.reg[c1] || !s.reg[c2]) continue;
              const cr = s.cr.slice();
              cr[ci] = c1;
              const t = mkS(cr, c2);
              if (seen.has(t.k)) continue;
              seen.add(t.k);
              q.push({ ...t, d: s.d + 1, up: s, mv: [ci, (c1 % SW) - 1, ((c1 / SW) | 0) - 1, -D4[d][0], -D4[d][1]] });
            }
          });
        }
        for (const s of q) {
          if (s.cr.some(c => g0.includes(c)) || s.min !== 0) continue;
          const sc = Math.abs(s.d - want) + R.f() * 0.5;
          if (!best || sc < best.sc) best = { sc, s, goals, walls };
        }
        if (best && best.sc < 1) break;
      }
      P.sol = [];
      for (let s = best.s; s.up; s = s.up) P.sol.push(s.mv); // [crate, fromI, fromJ, dirX, dirY]
      const Z = best.goals.map(g => ({ g, o: P.at('flat', ...g, { v: 'seal', li: 26 }) }));
      for (const w of best.walls) {
        P.at('solid', ...w.split(',').map(Number), { v: 'block', f: R.i(0, 1) });
      }
      const start = best.s.cr.map(c => [(c % SW) - 1, ((c / SW) | 0) - 1]);
      const C = (P.crates = start.map(c => {
        const o = P.at('push', ...c, { v: 'crate', on: 0 });
        o.c = c;
        return o;
      }));
      const isB = (i, j) => !P.inA(i, j) || best.walls.has(key(i, j)) || C.some(q => q.c[0] === i && q.c[1] === j);
      P.push = (o, a, b) => {
        const i = o.c[0] + a;
        const j = o.c[1] + b;
        if (isB(i, j) || P.ps.some(p => Math.abs(p.x - P.X(i)) < 11 && Math.abs(p.y - P.Y(j)) < 11)) {
          return G.castSfx('clink', o.x, o.y);
        }
        o.c = [i, j];
        const on = Z.some(z => z.g[0] === i && z.g[1] === j) ? 1 : 0;
        if (on && !o.s.on) good(o, BR[3]);
        set(o, { x: P.X(i), y: P.Y(j), on });
        G.castSfx(on ? 'plate' : 'push', o.x, o.y);
        for (const z of Z) set(z.o, { on: C.some(q => key(...q.c) === key(...z.g)) ? 1 : 0 });
        if (C.every(q => q.s.on)) solve(P);
      };
      P.reset = () => {
        C.forEach((o, i) => {
          o.c = start[i];
          set(o, { x: P.X(o.c[0]), y: P.Y(o.c[1]), on: 0 });
        });
        Z.forEach(z => set(z.o, { on: 0 }));
      };
    },
  );

  // used by the other files of this group
  Object.assign(kit, { shove });
}
