// Puzzle — split sigils (use, memory match; the halves of a pair always lie on opposite sides)
'use strict';
{
  const kit = G.kits.puzzles;
  const { BR, GL, set, fail, good, solve, V, puzzle } = kit;

  // ====================================================================== 17 split sigils (use, memory match; the halves of a pair always lie on opposite sides)
  const glyph = {};
  const bits = sd =>
    glyph[sd] ||
    (glyph[sd] = (() => {
      const R = G.rng(sd * 7919 + 13);
      const b = [];
      for (let j = 0; j < 7; j++) {
        for (let i = 0; i < 4; i++) {
          if (R.chance(i === 0 ? 0.62 : 0.46)) b.push([i, j]);
        }
      }
      return b;
    })());
  V.card = (c, o, x, y) => {
    const s = o.s;
    G.draw(c, 'z_card', s.f, x, y);
    if (!s.f) return;
    c.fillStyle = s.f === 2 ? BR[4] : GL[2];
    for (const [i, j] of bits(s.sd)) {
      c.fillRect(s.hf ? x - 5 + i * 3 : x + 2 - i * 3, y - 10 + j * 3, 3, 3);
    }
    c.fillStyle = s.f === 2 ? BR[3] : GL[1];
    c.fillRect(s.hf ? x - 7 : x + 6, y - 8, 1, 16);
  };
  puzzle(
    'sigils',
    'Halves of a Whole',
    'Turn two slabs. Join each left half to its mirrored right half',
    13,
    7,
    1,
    (P, R, lv) => {
      P.area(13, 7, 'none');
      const n = 3 + lv;
      const cs = [
        [0, 1],
        [2, 1],
        [4, 1],
        [0, 3],
        [2, 3],
        [4, 3],
        [0, 5],
        [2, 5],
        [4, 5],
      ];
      const sd = Array.from({ length: n }, (_, i) => R.i(1, 9999) * 10 + i);
      const side = h => {
        const q = R.shuffle(cs).slice(0, n);
        const s = R.shuffle([...Array(n).keys()]);
        return q.map(([i, j], a) =>
          P.at('flat', h ? i + 8 : i, j, { v: 'card', f: 0, hf: h, sd: sd[s[a]], lab: 'Turn slab', li: 20 }),
        );
      };
      const O = (P.O = [...side(0), ...side(1)]);
      let up = [];
      let bad = 0;
      P.onUse = o => {
        if (P.busy || o.s.f) return;
        set(o, { f: 1, lab: '' });
        up.push(o);
        G.castSfx('page', o.x, o.y);
        if (up.length < 2) return;
        const [a, b] = up;
        if (a.s.sd === b.s.sd) {
          up = [];
          for (const q of [a, b]) {
            set(q, { f: 2 });
            good(q, BR[3]);
          }
          G.castSfx('chime', o.x, o.y);
          if (O.every(q => q.s.f === 2)) solve(P);
        } else {
          P.busy = true;
          P.after(1.1, () => {
            P.busy = false;
            for (const q of up) set(q, { f: 0, lab: 'Turn slab' });
            up = [];
            if (++bad % (n + 2) === 0) fail(P, null, 1);
          });
        }
      };
    },
  );
}
