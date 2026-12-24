// Puzzle — liars (pure logic; the riddle is checked against every possible world)
'use strict';
{
  const kit = G.kits.puzzles;
  const { BR, EM, set, fail, good, solve, V, puzzle } = kit;

  // ====================================================================== 19 liars (pure logic; the riddle is checked against every possible world)
  V.sage = (c, o, x, y) => {
    G.draw(c, 'z_sage', o.pt < 1 ? 1 : 0, x, y);
    G.draw(c, 'z_em' + o.s.e, 0, x, y - 32 + Math.sin(G.time * 2 + x));
  };
  puzzle('liars', 'The Parliament of Statues', '', 11, 6, 1, (P, R, lv) => {
    const n = [3, 3, 4, 4][lv - 1];
    const k = [1, 2, 1, 2][lv - 1];
    const E = R.shuffle([...EM.keys()]).slice(0, n);
    const nm = a => 'The ' + EM[E[a]][0];
    P.area(11, 6, 'none');
    const sets = [];
    for (let m = 0; m < 1 << n; m++) {
      if ([...Array(n).keys()].filter(i => (m >> i) & 1).length === k) sets.push(m);
    }
    let S;
    let sol = -1;
    for (let tr = 0; sol < 0; tr++) {
      S = Array.from({ length: n }, (_, i) => {
        const o = R.pick([...Array(n).keys()].filter(a => a !== i));
        return R.weighted([
          { weight: 2, t: 'The ember is under me.', f: L => L === i, k: 0 },
          { weight: 2, t: 'The ember is not under me.', f: L => L !== i, k: 0 },
          { weight: 2, t: nm(o) + ' has the ember.', f: L => L === o, k: 1 },
          { weight: 2, t: nm(o) + ' does not have it.', f: L => L !== o, k: 1 },
          { weight: 3, t: nm(o) + ' is lying.', f: (L, m) => !!((m >> o) & 1), k: 2 },
          { weight: 2, t: nm(o) + ' speaks true.', f: (L, m) => !((m >> o) & 1), k: 2 },
        ]);
      });
      if (new Set(S.map(s => s.k)).size < 2 || new Set(S.map(s => s.t)).size < n) continue;
      const Ls = new Set();
      for (let L = 0; L < n; L++) {
        for (const m of sets) {
          if (S.every((s, i) => s.f(L, m) === !((m >> i) & 1))) Ls.add(L);
        }
      }
      if (Ls.size === 1) sol = [...Ls][0];
    }
    P.sol = sol;
    P.hint = `Hear each statue. Exactly ${['', 'ONE lies', 'TWO lie'][k]}. Claim the one that hides the ember`;
    const spots =
      n === 3
        ? [
            [1, 3],
            [5, 1],
            [9, 3],
          ]
        : [
            [1, 3],
            [4, 1],
            [7, 1],
            [10, 3],
          ];
    P.at('soft', 5, 5, { v: 'verse', li: 40 });
    P.add('text', P.X(5), P.Y(5), {
      tx: [`Exactly ${['', 'ONE of us lies.', 'TWO of us lie.'][k]}`, 'One of us hides the ember.'],
    });
    const O = (P.O = spots.map((q, i) => {
      const o = P.at('solid', ...q, { v: 'sage', e: E[i], lab: 'Claim ' + nm(i).replace('The', 'the'), li: 34 });
      P.add('text', o.x, o.y - 8, { tx: [nm(i) + ' says:', '"' + S[i].t + '"'] });
      return o;
    }));
    P.onUse = (o, p) => {
      const i = O.indexOf(o);
      if (i < 0) return;
      set(o, { p: (o.s.p || 0) + 1 });
      if (i === sol) {
        good(o, BR[3]);
        solve(P);
      } else {
        set(o, { lab: '' });
        fail(P, p, 2, o);
      }
    };
  });
}
