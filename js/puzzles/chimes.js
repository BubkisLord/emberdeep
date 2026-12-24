// Puzzle — chimes (shoot/strike)
'use strict';
{
  const kit = G.kits.puzzles;
  const { ST, BR, HUES, set, fail, good, solve, V, puzzle } = kit;

  // ====================================================================== 5 chimes (shoot/strike)
  V.bell = (c, o, x, y) => {
    const k = o.pt < 0.5;
    if (k) G.glow(c, x, y - 4, 24, HUES[o.s.c], 0.7 * (1 - o.pt));
    G.draw(c, 'z_bell', o.s.c * 3 + (k ? 1 + ((o.pt * 12) & 1) : 0), x, y);
    if (k) G.draw(c, 'z_bell', o.s.c * 3, x, y, { flash: true, alpha: Math.max(0.01, 0.6 - o.pt * 2) });
  };
  V.gong = (c, o, x, y) => {
    G.draw(c, 'z_gong', o.pt < 0.4 ? 1 : 0, x, y);
    for (let i = 0; i < o.s.n; i++) {
      c.fillStyle = i < o.s.k ? BR[4] : ST[2];
      c.fillRect(x - o.s.n * 2 + i * 4, y - 21, 3, 3);
    }
  };
  puzzle(
    'chimes',
    'The Remembering Bells',
    'Ring the gong, listen, then strike the bells in the same order',
    11,
    7,
    1,
    (P, R, lv) => {
      P.area(11, 7, 'none');
      const n = lv < 3 ? 4 : 5;
      const L = lv + 2;
      const spots =
        n === 4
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
              [5, 0],
            ];
      const notes = R.shuffle([1, 3, 5, 6, 8]);
      const B = spots.map(([i, j], a) => P.at('shot', i, j, { v: 'bell', c: a, li: 30 }));
      const seq = (P.sol = []);
      while (seq.length < L) {
        const a = R.i(0, n - 1);
        if (a !== seq[seq.length - 1]) seq.push(a);
      }
      const gong = (P.gong = P.at('solid', 5, 3, { v: 'gong', lab: 'Ring the gong', li: 40, n: L, k: 0 }));
      let round = 2;
      let at = 0;
      let armed = false;
      P.B = B;
      const ring = a => {
        set(B[a], { p: (B[a].s.p || 0) + 1 });
        G.castSfx('note' + notes[a], B[a].x, B[a].y);
      };
      const play = () => {
        P.busy = true;
        armed = false;
        at = 0;
        set(gong, { lab: '' });
        G.start(
          (function* () {
            yield 0.7;
            for (let k = 0; k < round && !P.solved; k++) {
              ring(seq[k]);
              yield 0.62 - lv * 0.05;
            }
            P.busy = false;
            armed = true;
            set(gong, { lab: 'Hear it again' });
          })(),
        );
      };
      P.onUse = o => {
        if (P.busy) return;
        set(o, { p: (o.s.p || 0) + 1 });
        G.castSfx('bell', o.x, o.y);
        play();
      };
      P.armed = () => armed;
      P.onHit = (o, p) => {
        if (P.busy || P.live()) return;
        const a = B.indexOf(o);
        if (a < 0) return;
        ring(a);
        if (!armed) return;
        if (a !== seq[at]) {
          armed = false;
          at = 0;
          set(gong, { lab: 'Try again' });
          return fail(P, p, 1, o);
        }
        at++;
        good(o, HUES[a]);
        if (at < round) return;
        set(gong, { k: round });
        if (round >= L) return solve(P);
        round++;
        armed = false;
        P.busy = true;
        P.after(0.9, play);
      };
    },
  );
}
