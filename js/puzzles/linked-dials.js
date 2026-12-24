// Puzzle — linked dials (use, modular arithmetic)
'use strict';
{
  const TAU = Math.PI * 2;
  const kit = G.kits.puzzles;
  const { ST, BR, set, good, solve, V, BD, puzzle } = kit;

  // ====================================================================== 14 linked dials (use, modular arithmetic)
  BD.gears = (c, o, x, y, s) => {
    const px = G.pen(c);
    for (const [a, b] of s.l) {
      const A = s.p[a];
      const B = s.p[b];
      px.line(x + A[0] * 16 + 8, y + A[1] * 16 + 8, x + B[0] * 16 + 8, y + B[1] * 16 + 8, BR[0], 5);
      px.line(x + A[0] * 16 + 8, y + A[1] * 16 + 8, x + B[0] * 16 + 8, y + B[1] * 16 + 8, BR[2], 3);
      px.line(x + A[0] * 16 + 8, y + A[1] * 16 + 7, x + B[0] * 16 + 8, y + B[1] * 16 + 7, BR[3], 1);
    }
  };
  V.dial = (c, o, x, y) => {
    const s = o.s;
    const k = Math.max(0, 1 - o.pt * 5);
    const a = ((s.a - k) / s.m) * TAU - Math.PI / 2;
    G.draw(c, 'z_dial', s.a === 0 ? 1 : 0, x, y);
    for (let i = 1; i < s.m; i++) {
      const b = (i / s.m) * TAU - Math.PI / 2;
      c.fillStyle = ST[2];
      c.fillRect(Math.round(x + Math.cos(b) * 7) - 1, Math.round(y + Math.sin(b) * 7) - 1, 2, 2);
    }
    G.pen(c).line(x, y, x + Math.cos(a) * 7, y + Math.sin(a) * 7, s.a === 0 ? '#b0371f' : ST[0], 2);
    c.fillStyle = BR[2];
    c.fillRect(x - 1, y - 1, 3, 3);
  };
  puzzle(
    'dials',
    "The Clockmaker's Knot",
    'Turn every dial to its red mark. Pipes turn joined dials together',
    11,
    7,
    1,
    (P, R, lv) => {
      const n = [3, 3, 4, 5][lv - 1];
      const m = [4, 6, 6, 8][lv - 1];
      const ps =
        n === 3
          ? [
              [1, 5],
              [5, 1],
              [9, 5],
            ]
          : n === 4
            ? [
                [1, 1],
                [9, 1],
                [1, 5],
                [9, 5],
              ]
            : [
                [1, 1],
                [9, 1],
                [1, 5],
                [9, 5],
                [5, 3],
              ];
      let l = [];
      let st;
      const all = [];
      for (let a = 0; a < n; a++) {
        for (let b = a + 1; b < n; b++) all.push([a, b]);
      }
      for (;;) {
        l = R.shuffle(all).slice(0, n - 1);
        const s = new Set([0]);
        for (let k = 0; k < n; k++) {
          for (const [a, b] of l) {
            if (s.has(a) || s.has(b)) {
              s.add(a);
              s.add(b);
            }
          }
        }
        if (
          s.size < n ||
          (n === 4 && l.some(([a, b]) => a === 0 && b === 3) && l.some(([a, b]) => a === 1 && b === 2)) ||
          (n === 5 && l.some(([a, b]) => b !== 4 && a + b === 3))
        ) {
          continue;
        }
        const x = Array(n).fill(0);
        for (let k = 0; k < lv + 2; k++) x[R.i(0, n - 1)]++;
        const adj = a => [a, ...l.filter(q => q.includes(a)).map(q => (q[0] === a ? q[1] : q[0]))];
        st = Array(n).fill(0);
        x.forEach((c, a) => {
          for (const b of adj(a)) st[b] = (((st[b] - c) % m) + m) % m;
        });
        if (st.filter(v => v).length < 2) continue;
        P.sol = x;
        P.adj = adj;
        break;
      }
      P.area(11, 7, 'gears', { l, p: ps });
      const O = (P.O = ps.map((q, a) => P.at('solid', ...q, { v: 'dial', a: st[a], m, lab: 'Turn dial', li: 34 })));
      P.onUse = o => {
        for (const b of P.adj(O.indexOf(o))) {
          const v = (O[b].s.a + 1) % m;
          set(O[b], { a: v, p: (O[b].s.p || 0) + 1 });
          if (!v) good(O[b], BR[3]);
        }
        G.castSfx('gear', o.x, o.y);
        if (O.every(q => q.s.a === 0)) solve(P);
      };
      P.reset = () => O.forEach((o, a) => set(o, { a: st[a] }));
    },
  );
}
