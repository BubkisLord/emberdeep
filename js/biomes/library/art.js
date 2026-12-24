// Sunless Library — tiles, props, bullets and scenery.
'use strict';
{
  const DARK = '#150c14';
  const kit = G.kits.floor2;
  const { NOOUT, ball, box, kind, pool, breakable } = kit;
  const shared = (G.kits.library = {});

  // =====================================================================================================
  //  SUNLESS LIBRARY — navy boards, parchment, candle gold; shelves for walls, ink underfoot, books with opinions
  // =====================================================================================================

  const PG = ['#8a7450', '#cdb784', '#f2e6c0', '#fffdf0'];
  const WD = ['#2a180e', '#5a3820', '#8a5c34', '#c89858'];
  const RD = ['#4a0f1c', '#96283a', '#d0505a', '#ffb0a0'];
  const GD = ['#7a4a12', '#c88a2a', '#ffc860', '#fff4c0'];
  const SPINES = ['#96283a', '#2c6a6a', '#c88a2a', '#5a4a92', '#cdb784', '#3a5a34', '#7a3a1c'];
  G.paint(
    'library_floor',
    16,
    16,
    6,
    (px, f) => {
      px(0, 0, 16, 16, '#212c50');
      for (let j = 0; j < 4; j++) {
        px(0, j * 4 + 3, 16, 1, '#171f3c');
        px(0, j * 4, 16, 1, '#2a3762');
        const x = (j * 7 + f * 5) % 16;
        px(x, j * 4, 1, 4, '#171f3c');
      }
      if (f === 1) {
        px(4, 5, 4, 1, '#1b2546');
        px(9, 9, 3, 1, '#1b2546');
      }
      if (f === 2) {
        px(0, 4, 16, 3, '#263258');
        px(3, 5, 5, 1, '#1b2546');
      }
      if (f === 3) {
        px(10, 13, 2, 1, '#121830');
        px(5, 2, 1, 1, '#121830');
        px(12, 6, 1, 1, '#34447a');
      }
      if (f === 4) {
        px(0, 8, 16, 3, '#1d2748');
        px(6, 9, 6, 1, '#2a3762');
      }
    },
    NOOUT,
  );
  G.paint(
    'library_top',
    16,
    16,
    3,
    (px, f) => {
      px(0, 0, 16, 16, '#150f16');
      px(0, 0, 16, 1, '#1e161c');
      px(0, 8, 16, 1, '#1e161c');
      if (f === 1) {
        px(3, 3, 5, 3, '#241a1e');
        px(3, 3, 5, 1, '#3a2a28');
      }
      if (f === 2) {
        px(9, 10, 4, 4, '#1c1a30');
        px(9, 10, 4, 1, '#2a2848');
      }
    },
    NOOUT,
  );
  G.paint(
    'library_face',
    16,
    16,
    8,
    (px, f) => {
      px(0, 0, 16, 16, '#1a0f0c');
      px(0, 0, 16, 2, WD[2]);
      px(0, 0, 16, 1, WD[3]);
      px(0, 7, 16, 1, WD[1]);
      px(0, 8, 16, 1, WD[0]);
      px(0, 14, 16, 2, WD[0]);
      px(0, 14, 16, 1, WD[1]);
      px(0, 2, 1, 12, WD[1]);
      px(15, 2, 1, 12, WD[0]);
      const R = G.rng(f * 13 + 3);
      const row = (y, h) => {
        let x = 1;
        while (x < 15) {
          const w = R.i(1, 3);
          const hh = h - R.i(0, 2);
          const c = R.pick(SPINES);
          if (R.chance(0.1)) {
            x += 2;
            continue;
          }
          const W = Math.min(w, 15 - x);
          px(x, y + h - hh, W, hh, c);
          px(x, y + h - hh, 1, hh, 'rgba(255,255,255,.22)');
          if (W > 1) {
            px(x + W - 1, y + h - hh, 1, hh, 'rgba(0,0,0,.35)');
            px(x, y + h - hh + 1, W, 1, '#ffc860');
          }
          x += W;
        }
      };
      row(2, 5);
      if (f === 3) {
        px(1, 9, 14, 5, '#1a0f0c');
        px(6, 11, 4, 3, PG[1]);
        px(5, 13, 6, 1, GD[1]);
        px(7, 9, 2, 2, '#ffb02a');
        px(7, 9, 1, 1, '#fff4c0');
      } else if (f === 6) {
        px(1, 9, 14, 5, '#1a0f0c');
        ball(px, 5, 11, 2, 2, ['#2c6a6a', '#3a8a8a', '#7ac8c0', '#fff']);
        px(4, 13, 3, 1, GD[1]);
        px(9, 10, 4, 1, SPINES[0]);
        px(9, 11, 5, 1, SPINES[4]);
        px(9, 12, 4, 2, SPINES[3]);
      } else {
        row(9, 5);
      }
    },
    NOOUT,
  );
  G.paint(
    'library_pit',
    16,
    16,
    3,
    (px, f) => {
      px(0, 0, 16, 16, '#05060e');
      if (f === 1) {
        px(4, 9, 3, 2, '#1a1a2e');
        px(4, 9, 3, 1, '#2a2a46');
      }
      if (f === 2) px(10, 12, 2, 1, '#201c30');
    },
    NOOUT,
  );
  pool('library_ink', 2, ['#0a0a1e', '', '#4a42b8', '#8a7cff', '#14143a'], (px, f, ins) => {
    for (const [x, y, w] of [
      [3, 5, 4],
      [9, 10, 3],
      [6, 13, 2],
    ]) {
      if (ins(x, y) && ins(x + w, y)) px(x + f, y, w, 1, '#3a34a0');
    }
    if (ins(11, 4)) px(11 - f, 4, 1, 1, '#c8c0ff');
  });
  G.paint(
    'library_wax',
    16,
    16,
    3,
    (px, f) => {
      px.ell(8, 11, 7, 4, '#7a5a30');
      px.ell(8, 10.5, 6.5, 3.4, '#e8d49a');
      px.ell(7, 10, 4, 2, '#fff4c8');
      for (const [x, h, k] of [
        [4, 5, 0],
        [8, 8, 1],
        [12, 5, 2],
      ]) {
        const q = h + [0, 1, 2][(f + k) % 3] - 1;
        const w = (f + k) % 2;
        px(x - 1, 10 - q + 2, 3, q - 1, '#ff6a1a');
        px(x - 1 + w, 10 - q + 1, 2, q - 1, '#ffb02a');
        px(x, 10 - q * 0.5, 1, q * 0.5, '#fff8d0');
        px(x + w - 1, 10 - q, 1, 1, '#ff8a2a');
      }
    },
    { ...NOOUT, fps: 8 },
  );
  G.paint(
    'library_low',
    16,
    16,
    2,
    (px, f) => {
      px(1, 4, 14, 11, '#0a0c1a');
      if (f) {
        box(px, 2, 3, 12, 6, WD);
        px(2, 9, 12, 5, WD[0]);
        px(3, 10, 10, 3, '#1a0f0c');
        for (let i = 0; i < 5; i++) px(3 + i * 2, 10, 2, 3, SPINES[i]);
        px(5, 4, 5, 3, PG[2]);
        px(7, 4, 1, 3, PG[0]);
      } else {
        for (const [x, y, w, c] of [
          [2, 11, 12, 0],
          [3, 8, 11, 1],
          [2, 5, 11, 3],
          [4, 3, 9, 2],
        ]) {
          px(x, y, w, 3, SPINES[c]);
          px(x, y, w, 1, 'rgba(255,255,255,.3)');
          px(x + w - 3, y + 1, 3, 1, PG[2]);
        }
      }
    },
    NOOUT,
  );
  G.paint(
    'library_crack',
    16,
    16,
    1,
    px => {
      px(6, 2, 4, 5, '#080408');
      px(4, 9, 7, 5, '#080408');
      px(5, 6, 1, 4, '#080408');
      px(10, 7, 1, 3, '#080408');
      px(7, 3, 1, 3, '#2a3a5a');
      px(4, 12, 5, 2, SPINES[0]);
      px(4, 12, 5, 1, SPINES[2]);
    },
    NOOUT,
  );
  G.paint(
    'library_door',
    16,
    16,
    1,
    px => {
      px(0, 0, 16, 16, WD[0]);
      for (const x of [1, 9]) {
        box(px, x, 0, 6, 16, WD);
        px(x + 1, 2, 4, 5, WD[0]);
        px(x + 1, 9, 4, 5, WD[0]);
      }
      px(6, 6, 4, 4, GD[1]);
      px(6, 6, 4, 1, GD[2]);
      px(7, 7, 2, 2, '#1a0f0c');
    },
    NOOUT,
  );
  const DEC = [
    px => {
      px(4, 5, 6, 7, PG[1]);
      px(4, 5, 5, 6, PG[2]);
      for (let i = 0; i < 3; i++) px(5, 6 + i * 2, 3, 1, '#6a5a4a');
    },
    px => {
      px(3, 8, 8, 4, '#0e1428');
      px(3, 7, 4, 4, PG[2]);
      px(7, 7, 4, 4, PG[1]);
      px(6, 7, 1, 4, PG[0]);
      px(4, 8, 2, 1, '#6a5a4a');
      px(8, 9, 2, 1, '#6a5a4a');
    },
    px => {
      px.ell(8, 9, 3, 2, '#0a0a1e');
      px(12, 7, 1, 1, '#0a0a1e');
      px(4, 12, 2, 1, '#0a0a1e');
      px(7, 8, 1, 1, '#4a42b8');
    },
    px => {
      px(4, 9, 7, 3, SPINES[0]);
      px(4, 9, 7, 1, '#d0505a');
      px(5, 6, 6, 3, SPINES[1]);
      px(5, 6, 6, 1, '#5aa8a0');
      px(9, 7, 2, 1, PG[2]);
    },
    px => {
      px.line(4, 12, 11, 5, PG[2]);
      px.line(6, 11, 11, 6, PG[1]);
      px(3, 12, 2, 1, '#0a0a1e');
    },
  ];
  DEC.forEach((fn, i) => G.paint('library_decor' + i, 16, 16, 1, fn, NOOUT));
  // ---- props ----
  G.paint(
    'library_candle',
    18,
    30,
    3,
    (px, f) => {
      px(8, 10, 2, 16, GD[1]);
      px(8, 10, 1, 16, GD[2]);
      px(5, 25, 8, 2, GD[1]);
      px(5, 25, 8, 1, GD[2]);
      px(3, 11, 12, 2, GD[1]);
      px(3, 11, 12, 1, GD[3]);
      for (const [x, h, k] of [
        [3, 5, 0],
        [8, 7, 1],
        [13, 5, 2],
      ]) {
        px(x, 11 - h, 2, h, PG[2]);
        px(x + 1, 12 - h, 1, h - 1, PG[1]);
        const w = (f + k) % 3;
        px(x, 8 - h - (w === 1), 2, 3, '#ffb02a');
        px(x + (w === 2), 9 - h, 1, 2, '#fffbe0');
      }
    },
    { oy: 25 },
  );
  G.paint(
    'library_books',
    16,
    18,
    1,
    px => {
      for (const [x, y, w, c] of [
        [1, 14, 14, 3],
        [2, 11, 12, 0],
        [1, 8, 12, 1],
        [3, 5, 11, 2],
        [4, 2, 8, 4],
      ]) {
        px(x, y, w, 3, SPINES[c]);
        px(x, y, w, 1, 'rgba(255,255,255,.35)');
        px(x + 2, y + 1, 1, 2, '#ffc860');
        px(x + w - 4, y + 1, 4, 1, PG[2]);
      }
    },
    { oy: 12 },
  );
  G.paint(
    'library_desk',
    20,
    20,
    1,
    px => {
      px(2, 9, 2, 10, WD[0]);
      px(16, 9, 2, 10, WD[0]);
      px(3, 12, 14, 5, WD[0]);
      px(4, 12, 12, 4, WD[1]);
      box(px, 0, 6, 20, 6, WD);
      px(4, 5, 5, 4, PG[2]);
      px(9, 5, 5, 4, PG[1]);
      px(5, 6, 3, 1, '#6a5a4a');
      px(10, 7, 3, 1, '#6a5a4a');
      px(15, 4, 3, 4, '#14143a');
      px.line(16, 4, 19, 0, PG[3]);
    },
    { oy: 13 },
  );
  breakable('library_books', {
    cols: [...SPINES, '#fffdf0'],
    sfx: 'page',
    loot: 0.25,
    draw: (c, q, x, y) => G.draw(c, 'library_books', 0, x, y),
    burst: q => G.castFx('library_pages', q.x, q.y, { n: 6 }),
  });
  breakable('library_desk', {
    hp: 3,
    cols: [WD[1], WD[2], '#f2e6c0', '#14143a'],
    sfx: 'page',
    draw: (c, q, x, y) => G.draw(c, 'library_desk', 0, x, y),
    burst: q => G.castFx('library_pages', q.x, q.y, { n: 8 }),
  });
  G.objTypes.library_candle = {
    r: 5,
    solid: true,
    light: 78,
    draw: (c, o) => G.draw(c, 'library_candle', G.time * 7 + o.id, o.dx, o.dy),
  };
  G.paint(
    'library_leaf',
    9,
    9,
    4,
    (px, f) => {
      if (f === 0) {
        px(1, 1, 7, 7, PG[2]);
        for (let i = 0; i < 3; i++) px(2, 2 + i * 2, 5, 1, '#a8946a');
      }
      if (f === 1) {
        px(1, 2, 7, 5, PG[2]);
        px(2, 3, 5, 1, '#a8946a');
        px(1, 6, 7, 1, PG[1]);
      }
      if (f === 2) {
        px(0, 4, 9, 1, PG[3]);
        px(1, 5, 7, 1, PG[0]);
      }
      if (f === 3) {
        px(1, 2, 7, 5, PG[1]);
        px(1, 2, 7, 1, PG[3]);
      }
    },
    { outline: false },
  );
  G.fxTypes.library_pages = (x, y, o) => {
    for (let i = 0; i < (o.n || 5); i++) {
      const a = Math.random() * TAU;
      const s = 20 + Math.random() * 60;
      G.part({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 20,
        life: 0.7 + Math.random() * 0.6,
        drag: 1.6,
        grav: 26,
        shape: 'fn',
        fn: (c, p) => G.draw(c, 'library_leaf', p.t * 9, p.x, p.y, { alpha: Math.min(1, (p.life - p.t) * 3) }),
      });
    }
  };
  G.fxTypes.library_say = (x, y, o) => G.float(x, y, o.s, o.col || '#fff4c0', !!o.big);
  G.fxTypes.library_stamp = (x, y, o) => {
    G.shake(2);
    G.part({
      x,
      y,
      life: 2.6,
      shape: 'fn',
      fn: (c, p) => {
        c.globalAlpha = Math.min(0.85, p.life - p.t);
        c.translate(Math.round(p.x), Math.round(p.y));
        c.rotate(o.a || 0);
        const q = G.pen(c);
        for (const k of [0, 2]) {
          q(-33 + k, -14 + k, 66 - k * 2, 1, '#d0384a');
          q(-33 + k, 13 - k, 66 - k * 2, 1, '#d0384a');
          q(-33 + k, -14 + k, 1, 28 - k * 2, '#d0384a');
          q(32 - k, -14 + k, 1, 28 - k * 2, '#d0384a');
        }
        G.text(c, 'OVERDUE', 0, -4, '#ff6a74', 'c');
      },
    });
  };
  // ---- bullets ----
  const GLY = {
    A: ['.##.', '#..#', '####', '#..#', '#..#'],
    E: ['####', '#...', '###.', '#...', '####'],
    H: ['#..#', '#..#', '####', '#..#', '#..#'],
    K: ['#..#', '#.#.', '##..', '#.#.', '#..#'],
    N: ['#..#', '##.#', '#.##', '#..#', '#..#'],
    R: ['###.', '#..#', '###.', '#.#.', '#..#'],
    S: ['.###', '#...', '.##.', '...#', '###.'],
    T: ['###.', '.#..', '.#..', '.#..', '.#..'],
    O: ['.##.', '#..#', '#..#', '#..#', '.##.'],
  };
  ['SHE', 'TOR', 'ANK', 'EAS'].forEach((w, k) =>
    kind(
      'library_let' + k,
      12,
      12,
      3,
      (px, f) => {
        px.disc(6, 6, 6, DARK);
        px.disc(6, 6, 5, '#ff8a3a');
        px.disc(6, 6, 4.2, '#fff0c0');
        GLY[w[f]].forEach((r, j) => {
          for (let i = 0; i < 4; i++) {
            if (r[i] === '#') px(4 + i, 4 + j - 0.5, 1, 1, '#7a1f12');
          }
        });
      },
      { r: 3.4, fps: 2.2 },
    ),
  );
  kind(
    'library_page',
    14,
    14,
    4,
    (px, f) => {
      const h = [10, 6, 2, 6][f];
      px(1, 6 - h / 2, 12, h + 2, DARK);
      px(0, 7 - h / 2, 14, h, DARK);
      px(1, 7 - h / 2, 12, h, '#ff9a4a');
      px(2, 7 - h / 2, 10, h, '#fff4d0');
      if (h > 4) {
        for (let i = 1; i < h / 2; i++) px(3, 7 - h / 2 + i * 2 - 1, 8, 1, '#c86a3a');
      }
    },
    { r: 3.6, fps: 9 },
  );
  kind(
    'library_blot',
    12,
    12,
    2,
    (px, f) => {
      px.disc(6, 6, 5.6, '#e8e0ff');
      px.disc(6, 6, 4.7, '#6a3aff');
      px.disc(6, 6, 3, '#2a1080');
      px(4, 3 + f, 2, 2, '#fff');
    },
    { r: 3.4, fps: 5 },
  );
  kind(
    'library_tomeb',
    22,
    18,
    4,
    (px, f) => {
      const w = [0, 3, 5, 3][f];
      px(1, 3 + w, 20, 12 - w, DARK);
      px(9, 2, 4, 15, DARK);
      for (const s of [0, 1]) {
        const x = s ? 11 : 2;
        px(x, 4 + w, 9, 9 - w, '#e0384a');
        px(x + (s ? 0 : 1), 3 + w, 8, 9 - w, '#fff0c0');
        px(x + 2, 5 + w, 5, 1, '#c86a3a');
        if (w < 4) px(x + 2, 7 + w, 5, 1, '#c86a3a');
      }
      px(10, 3, 2, 12, '#ff9a4a');
    },
    { r: 6, fps: 11 },
  );

  // used by the other files of this group
  Object.assign(shared, { PG, WD, RD, GD, DEC });
}
