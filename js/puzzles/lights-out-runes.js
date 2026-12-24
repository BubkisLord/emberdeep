// Puzzle — lights-out runes (use)
'use strict';
{
  const kit = G.kits.puzzles;
  const { D4, GL, set, solve, V, puzzle } = kit;

  // ====================================================================== 2 lights-out runes (use)
  V.rune = (c, o, x, y) => {
    G.draw(c, 'z_rune', o.s.done ? 2 : o.s.on ? 1 : 0, x, y, o.pt < 0.05 ? { flash: true } : null);
    if (o.s.on) G.glow(c, x, y, 16, GL[2], 0.3);
  };
  puzzle('lights', 'Runes of Accord', 'Wake every rune. Each touch flips its neighbours too', 9, 9, 1, (P, R, lv) => {
    const n = lv < 3 ? 3 : 4;
    const diag = R.chance(0.35);
    const N = n * n;
    const k = [2, 3, 4, 5][lv - 1];
    P.hint = diag ? 'Wake every rune. Each touch also flips the DIAGONAL neighbours' : P.hint;
    P.area(n * 2 + 1, n * 2 + 1, 'grid');
    const nb = a => {
      const i = a % n;
      const j = (a / n) | 0;
      const r = [a];
      for (const [x, y] of diag
        ? [
            [1, 1],
            [1, -1],
            [-1, 1],
            [-1, -1],
          ]
        : D4) {
        if (i + x >= 0 && i + x < n && j + y >= 0 && j + y < n) r.push(a + x + y * n);
      }
      return r;
    };
    let st;
    do {
      P.sol = R.shuffle([...Array(N).keys()]).slice(0, k);
      st = Array(N).fill(1);
      for (const a of P.sol) {
        for (const b of nb(a)) st[b] ^= 1;
      }
    } while (st.filter(v => !v).length < 3);
    const O = st.map((on, a) =>
      P.at('flat', 1 + (a % n) * 2, 1 + ((a / n) | 0) * 2, { v: 'rune', on, a, lab: 'Touch rune', li: 22 }),
    );
    P.sol = P.sol.map(a => O[a]);
    P.onUse = o => {
      for (const b of nb(o.s.a)) set(O[b], { on: O[b].s.on ^ 1, p: (O[b].s.p || 0) + 1 });
      G.castSfx('note' + (1 + (O.filter(q => q.s.on).length % 8)), o.x, o.y);
      if (O.every(q => q.s.on)) solve(P);
    };
    P.reset = () => O.forEach((o, a) => set(o, { on: st[a] }));
  });
}
