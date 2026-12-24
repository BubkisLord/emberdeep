// Puzzle — aqueduct (walk: stepping on a pipe turns it; dash to skip pipes)
'use strict';
{
  const kit = G.kits.puzzles;
  const { D4, ST, BR, GL, set, key, solve, BD, puzzle } = kit;

  // ====================================================================== 4 aqueduct (walk: stepping on a pipe turns it; dash to skip pipes)
  const rot = m => ((m << 1) & 15) | (m >> 3);
  BD.pipes = (c, o, x, y, s) => {
    for (let k = 0; k < s.g.length; k++) {
      const i = k % s.w;
      const j = (k / s.w) | 0;
      G.draw(c, 'z_pipe' + s.f[k], parseInt(s.g[k], 16), x + i * 16 + 8, y + j * 16 + 8);
    }
    const yi = y + s.a * 16 + 8;
    const yo = y + s.b * 16 + 8;
    c.fillStyle = BR[1];
    c.fillRect(x - 13, yi - 5, 13, 10);
    c.fillRect(x + s.w * 16, yo - 5, 13, 10);
    c.fillStyle = '#2f9fd0';
    c.fillRect(x - 14, yi - 3, 14, 6);
    c.fillStyle = '#a6f0ff';
    c.fillRect(x - 13 + (((G.time * 12) % 12) | 0), yi - 1, 3, 1);
    c.fillStyle = s.done ? '#2f9fd0' : ST[0];
    c.fillRect(x + s.w * 16, yo - 3, 14, 6);
    c.fillStyle = s.done ? '#a6f0ff' : GL[2];
    for (let i = 0; i < 3; i++) c.fillRect(x + s.w * 16 + 3 + i, yo - 3 + i, 1, 6 - i * 2);
  };
  puzzle(
    'pipes',
    'The Dry Aqueduct',
    'Every pipe you STEP on turns once. Lead the water across',
    6,
    5,
    1,
    (P, R, lv) => {
      const W = [4, 5, 5, 6][lv - 1];
      const H = [3, 3, 4, 5][lv - 1];
      const N = W * H;
      let a, b, path;
      for (path = null; !path; ) {
        a = R.i(0, H - 1);
        b = R.i(0, H - 1);
        const seen = new Set();
        const go = (i, j, acc) => {
          if (i < 0 || j < 0 || i >= W || j >= H || seen.has(key(i, j))) return null;
          seen.add(key(i, j));
          const A = [...acc, [i, j]];
          if (i === W - 1 && j === b) return A;
          for (const [x, y] of R.shuffle(D4)) {
            const r = go(i + x, j + y, A);
            if (r) return r;
          }
          return null;
        };
        const p = go(0, a, []);
        if (p && p.length >= W + lv - 1) path = p;
      }
      const want = Array.from({ length: N }, () => R.pick([5, 3, 3, 3, 7]));
      const dir = (p, q) => 1 << D4.findIndex(([x, y]) => p[0] + x === q[0] && p[1] + y === q[1]);
      const on = new Set();
      path.forEach((c, k) => {
        const m = (k ? dir(c, path[k - 1]) : 4) | (k < path.length - 1 ? dir(c, path[k + 1]) : 1);
        want[c[0] + c[1] * W] = m;
        on.add(c[0] + c[1] * W);
      });
      const fill = g => {
        const f = Array(N).fill(0);
        const q = [];
        if (g[a * W] & 4) {
          q.push(a * W);
          f[a * W] = 1;
        }
        for (let n = 0; n < q.length; n++) {
          const i = q[n] % W;
          const j = (q[n] / W) | 0;
          D4.forEach(([x, y], d) => {
            const u = i + x;
            const v = j + y;
            const k = u + v * W;
            if (!((g[q[n]] >> d) & 1) || u < 0 || v < 0 || u >= W || v >= H || f[k] || !((g[k] >> ((d + 2) % 4)) & 1)) {
              return;
            }
            f[k] = 1;
            q.push(k);
          });
        }
        return f;
      };
      const won = (g, f) => f[b * W + W - 1] && g[b * W + W - 1] & 1;
      let g;
      do {
        g = want.map(m => {
          for (let r = R.i(0, 3); r--; ) m = rot(m);
          return m;
        });
      } while (won(g, fill(g)) || fill(g).filter(v => v).length > 2);
      const hex = v => v.map(m => m.toString(16)).join('');
      const g0 = g.slice();
      P.area(W, H, 'pipes', { g: hex(g), f: fill(g).join(''), a, b });
      P.want = want;
      P.need = [...on];
      P.g = () => g;
      const upd = () => {
        const f = fill(g);
        set(P.board, { g: hex(g), f: f.join('') });
        return f;
      };
      P.onStep = (i, j) => {
        const k = i + j * W;
        const was = P.board.s.f.split('1').length;
        g[k] = rot(g[k]);
        const f = upd();
        G.castSfx(f.filter(v => v).length >= was ? 'splash' : 'gear', P.X(i), P.Y(j));
        if (won(g, f)) solve(P);
      };
      P.reset = () => {
        g = g0.slice();
        upd();
      };
    },
  );
}
