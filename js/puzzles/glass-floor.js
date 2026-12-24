// Puzzle — the glass floor (memory, walk; false slabs drop)
'use strict';
{
  const kit = G.kits.puzzles;
  const { D4, GL, set, key, ambush, good, solve, V, BD, puzzle } = kit;

  // ====================================================================== 7 the glass floor (memory, walk; false slabs drop)
  BD.glass = (c, o, x, y, s) => {
    for (let k = 0; k < s.g.length; k++) {
      const X = x + (k % s.w) * 16 + 8;
      const Y = y + ((k / s.w) | 0) * 16 + 8;
      const v = s.g[k];
      if (v === '2') continue;
      G.draw(c, 'z_slab', s.done ? 2 : v === '1' ? 1 : v === '3' ? 2 : 3, X, Y);
      if (v === '1') G.glow(c, X, Y, 12, GL[2], 0.25);
    }
  };
  V.lens = (c, o, x, y) => G.draw(c, 'z_lens', o.pt < 2 || !o.s.lab ? 1 : 0, x, y);
  V.gem = (c, o, x, y) => {
    if (!o.s.got) {
      const b = Math.sin(G.time * 3 + x) * 2;
      G.glow(c, x, y - 8, 16, GL[2], 0.5);
      G.draw(c, 'z_gem', G.time * 6, x, y - 3 + b);
    }
  };
  puzzle(
    'glass',
    'The Glass Floor',
    'Look through the lens, remember the true path, gather the shards',
    9,
    7,
    1,
    (P, R, lv) => {
      const W = [7, 7, 9, 9][lv - 1];
      const H = [5, 6, 6, 7][lv - 1];
      const n = lv < 3 ? 2 : 3;
      let safe, gems;
      for (;;) {
        safe = new Set();
        const e = R.i(0, W - 1);
        let q = [e, H - 1];
        safe.add(key(...q));
        gems = [];
        for (let t = 0; t < 400 && gems.length < n; t++) {
          const nx = R.shuffle(D4)
            .map(([a, b]) => [q[0] + a, q[1] + b])
            .filter(
              ([i, j]) =>
                i > 0 &&
                j > 0 &&
                i < W - 1 &&
                j < H - 1 &&
                !safe.has(key(i, j)) &&
                D4.filter(([a, b]) => safe.has(key(i + a, j + b))).length === 1,
            );
          if (nx.length && !(t % 9 === 8)) {
            q = nx[0];
            safe.add(key(...q));
            if (safe.size > (gems.length + 1) * (2 + lv * 0.7) + 1 && !gems.some(g => G.dist(...g, ...q) < 3)) {
              gems.push(q);
            }
          } else {
            q = R.pick([...safe])
              .split(',')
              .map(Number);
          }
        }
        if (gems.length === n) break;
      }
      P.sol = gems;
      P.safe = safe;
      P.tol = 0.32;
      const g0 = Array(W * H).fill('0');
      const g = g0.slice();
      P.area(W, H, 'glass', { g: g.join('') });
      const push = () => set(P.board, { g: g.join('') });
      let looks = 0;
      let left = n;
      const O = gems.map(q => P.at('soft', ...q, { v: 'gem', li: 24, got: 0 }));
      const lens = (P.lens = P.add('soft', P.X((W - 1) / 2), P.Y(H) + 1, {
        v: 'lens',
        lab: 'Look through the lens',
        li: 30,
      }));
      P.onUse = o => {
        if (o !== lens || P.busy) return;
        P.busy = true;
        looks++;
        if (looks > 2) ambush(P, 1);
        G.castSfx('whisper', o.x, o.y);
        set(o, { p: looks, lab: '' });
        const m = g.map((v, k) => (v === '0' && safe.has(key(k % W, (k / W) | 0)) ? '1' : v));
        set(P.board, { g: m.join('') });
        P.after(2.9 - lv * 0.25, () => {
          P.busy = false;
          push();
          set(o, { lab: looks < 2 ? 'Look again' : 'Look again (something will notice)' });
        });
      };
      P.onStep = (i, j, p) => {
        const k = i + j * W;
        if (safe.has(key(i, j))) {
          if (g[k] !== '3') {
            g[k] = '3';
            if (!P.busy) push();
            G.castSfx('note' + (1 + ((i + j) % 8)), P.X(i), P.Y(j));
          }
          const a = gems.findIndex(q => q[0] === i && q[1] === j);
          if (a >= 0 && !O[a].s.got) {
            set(O[a], { got: 1, li: 0 });
            G.castSfx('chime', O[a].x, O[a].y);
            good(O[a]);
            if (!--left) solve(P);
          }
        } else if (g[k] !== '2') {
          g[k] = '2';
          push();
          P.fails++;
          P.pit([[i, j]]);
          G.castFx('crumb', P.X(i), P.Y(j));
          G.castSfx('shatter', P.X(i), P.Y(j));
          P.pc[p.id] = null;
          G.toOwner(p, 'z_pos', p.id, P.lens.x, P.lens.y + 6);
        }
      };
    },
  );
}
