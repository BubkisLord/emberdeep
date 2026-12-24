// Puzzle — sliding idol (push, slides until something stops it)
'use strict';
{
  const kit = G.kits.puzzles;
  const { D4, set, key, ambush, solve, flood, scatter, V, BD, puzzle, shove } = kit;

  // ====================================================================== 8 sliding idol (push, slides until something stops it)
  BD.ice = (c, o, x, y, s) => {
    for (let j = 0; j < s.h; j++) {
      for (let i = 0; i < s.w; i++) G.draw(c, 'z_slab', 4, x + i * 16 + 8, y + j * 16 + 8);
    }
    c.fillStyle = 'rgba(255,255,255,.35)';
    const t = (G.time * 30) % (s.w * 16 + 60);
    if (t < s.w * 16 - 6) c.fillRect((x + t) | 0, y + 3, 5, 1);
  };
  V.idol = (c, o, x, y) => G.draw(c, 'z_idol', o.s.f || 0, x, y);
  puzzle(
    'slide',
    'The Restless Idol',
    'Shove the idol. It slides until something stops it. Rest it on the seal',
    9,
    7,
    1,
    (P, R, lv) => {
      const W = [7, 7, 8, 9][lv - 1];
      const H = [5, 6, 7, 7][lv - 1];
      const want = [3, 4, 5, 6][lv - 1];
      P.area(W, H, 'ice');
      let best = null;
      for (let tr = 0; !best || (tr < 120 && best.d < want); tr++) {
        const c = scatter(P, R, 1 + R.i(4, 6 + lv), 1);
        const s = c[0];
        const walls = new Set(c.slice(1).map(q => key(...q)));
        const node = (i, j, pi, pj, up, mv) => {
          const reg = flood(W, H, new Set([...walls, key(i, j)]), pi, pj);
          return { i, j, reg, up, mv, d: up ? up.d + 1 : 0, k: key(i, j) + '|' + [...reg].sort()[0] };
        };
        const q = [node(s[0], s[1], -1, -1)];
        const seen = new Set([q[0].k]);
        const first = new Map([[key(...s), q[0]]]);
        for (let h = 0; h < q.length; h++) {
          const n = q[h];
          for (const [a, b] of D4) {
            if (!n.reg.has(key(n.i - a, n.j - b))) continue;
            let i = n.i;
            let j = n.j;
            while (P.inA(i + a, j + b) && !walls.has(key(i + a, j + b))) {
              i += a;
              j += b;
            }
            if (i === n.i && j === n.j) continue;
            const m = node(i, j, i - a, j - b, n, [a, b]);
            if (!first.has(key(i, j))) first.set(key(i, j), m);
            if (!seen.has(m.k)) {
              seen.add(m.k);
              q.push(m);
            }
          }
        }
        for (const n of first.values()) {
          if (n.d > 1 && n.d <= want + 1 && (!best || n.d > best.d)) best = { d: n.d, n, s, walls };
        }
      }
      P.sol = [];
      for (let n = best.n; n.up; n = n.up) P.sol.unshift(n.mv);
      const G0 = [best.n.i, best.n.j];
      const seal = P.at('flat', ...G0, { v: 'seal', li: 30 });
      for (const w of best.walls) {
        P.at('solid', ...w.split(',').map(Number), { v: 'block', f: R.i(0, 1) });
      }
      const o = (P.idol = P.at('push', ...best.s, { v: 'idol' }));
      P.crates = [o];
      o.c = best.s;
      let mv = 0;
      P.push = (o, a, b) => {
        let [i, j] = o.c;
        while (P.inA(i + a, j + b) && !best.walls.has(key(i + a, j + b))) {
          i += a;
          j += b;
        }
        if (key(i, j) === key(...o.c)) return G.castSfx('clink', o.x, o.y);
        o.c = [i, j];
        shove(P, o, i, j);
        G.castSfx('ice', o.x, o.y);
        if (i === G0[0] && j === G0[1]) {
          set(seal, { on: 1 });
          P.after(0.25, () => solve(P));
        } else if (++mv % (best.d * 4) === 0) ambush(P, 1);
      };
      P.reset = () => {
        o.c = best.s;
        shove(P, o, ...best.s);
      };
    },
  );
}
