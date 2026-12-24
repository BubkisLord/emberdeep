// Sunken Trench — tiles, props, bullets and scenery.
'use strict';
{
  const { sin, cos } = Math;
  const kit = G.kits.floor5;
  const { paint, TILE, kind, prop } = kit;
  const shared = (G.kits.abyss = {});

  // ====================================================================== SUNKEN TRENCH

  const N = {
    k: '#071821',
    a: '#0d2832',
    b: '#14384a',
    c: '#1c4a5c',
    d: '#2a6472',
    e: '#4a8c90',
    sand: '#4a5a4a',
    co: '#ff7a6a',
    cy: '#6af0e0',
    pk: '#ff9ad0',
    gl: '#d8fff4',
  };
  // ---------- bullets
  kind(
    'abyss_bub',
    9,
    9,
    2,
    (px, f) => {
      px.disc(4.5, 4.5, 4, '#1a8a9a');
      px.disc(4.5, 4.5, 3, '#6af0e0');
      px(2, 2, 2, 2, '#fff');
      px(5 + f, 6, 1, 1, '#d8fff4');
    },
    { r: 3, fps: 5 },
  );
  kind(
    'abyss_spine',
    11,
    5,
    1,
    px => {
      px(0, 2, 11, 1, '#ffd0b8');
      px(1, 1, 7, 3, '#ff7a6a');
      px(3, 2, 8, 1, '#fff');
    },
    { r: 2.4, orient: true },
  );
  kind(
    'abyss_pearl',
    9,
    9,
    1,
    px => {
      px.disc(4.5, 4.5, 4, '#c85a9a');
      px.disc(4.2, 4.2, 3.2, '#ffc0e0');
      px(3, 2, 2, 2, '#fff');
    },
    { r: 3 },
  );
  // ---------- tiles
  const flag = (px, a = N.b) => {
    px(0, 0, 16, 16, a);
    px(0, 0, 16, 1, N.c);
    px(0, 0, 1, 16, N.c);
    px(0, 15, 16, 1, N.a);
    px(15, 0, 1, 16, N.a);
  };
  paint(
    'abyss_floor',
    16,
    16,
    10,
    (px, f) => {
      flag(px, f % 3 === 1 ? '#123444' : N.b);
      if (f === 1) {
        px(3, 4, 5, 1, N.a);
        px(8, 4, 1, 5, N.a);
      }
      if (f === 2) {
        px(4, 10, 7, 3, '#23504f');
        px(5, 9, 5, 1, '#23504f');
        px(6, 10, 2, 1, '#34665e');
      }
      if (f === 3) {
        px(7, 0, 1, 16, N.a);
        px(8, 0, 1, 16, N.c);
        px(0, 7, 16, 1, N.a);
        px(0, 8, 16, 1, N.c);
      }
      if (f === 4) {
        px(4, 5, 2, 1, N.d);
        px(10, 11, 2, 1, N.d);
        px(11, 4, 1, 1, N.e);
      }
      if (f === 5) {
        px.disc(8, 8, 4, N.a);
        px.disc(8, 8, 3, '#184254');
        px(8, 5, 1, 6, N.a);
        px(5, 8, 6, 1, N.a);
      }
      if (f === 6) {
        px(2, 12, 9, 2, '#2a5450');
        px(3, 11, 5, 1, '#2a5450');
      }
      if (f === 7) {
        px.line(3, 2, 6, 8, N.a);
        px.line(6, 8, 5, 13, N.a);
      }
      if (f === 8) {
        px(11, 2, 3, 3, '#1f5264');
        px(3, 9, 2, 2, '#1f5264');
      }
    },
    TILE,
  );
  paint(
    'abyss_top',
    16,
    16,
    6,
    (px, f) => {
      px(0, 0, 16, 16, N.k);
      if (f % 2) px(3 + f, 5, 3, 1, '#0d2430');
      if (f === 2) {
        px(6, 9, 1, 3, '#1c5a5a');
        px(8, 7, 1, 5, '#1c5a5a');
      }
      if (f === 4) {
        px(10, 4, 1, 1, N.cy);
        px(4, 11, 1, 1, '#2a8a8a');
      }
    },
    TILE,
  );
  paint(
    'abyss_face',
    16,
    16,
    8,
    (px, f) => {
      px(0, 0, 16, 16, '#1a4456');
      px(0, 0, 16, 2, N.e);
      px(0, 0, 16, 1, '#7ab8b0');
      px(0, 2, 16, 1, N.k);
      px(0, 7, 16, 1, N.a);
      px(f % 2 ? 5 : 10, 3, 1, 4, N.a);
      px(f % 2 ? 11 : 4, 8, 1, 5, N.a);
      px(0, 13, 16, 3, N.a);
      px(0, 13, 16, 1, '#23566a');
      if (f === 1 || f === 5) {
        px(3, 2, 2, 7, '#2a7a5a');
        px(4, 6, 2, 6, '#3a9a6a');
        px(9, 2, 1, 5, '#2a7a5a');
      }
      if (f === 2) {
        px.disc(8, 8, 5, '#7a4a2a');
        px.disc(8, 7.6, 4, '#c08a4a');
        px.disc(8, 8, 3, '#04202c');
        px(6, 6, 1, 1, '#fff');
        px(9, 8, 1, 1, N.cy);
      }
      if (f === 3) {
        for (const [x, y, c] of [
          [3, 9, N.co],
          [5, 7, '#ffb09a'],
          [6, 10, N.co],
          [11, 5, N.pk],
          [12, 7, '#c85a9a'],
        ]) {
          px(x, y, 2, 2, c);
        }
      }
      if (f === 7) {
        px(5, 4, 6, 6, '#0a2430');
        px(6, 5, 4, 4, '#123c4a');
        px(8, 4, 1, 6, '#7a4a2a');
      }
    },
    TILE,
  );
  paint(
    'abyss_low',
    16,
    16,
    2,
    (px, f) => {
      px(0, 0, 16, 16, N.b);
      if (f) {
        px(1, 9, 13, 5, N.k);
        for (const [x, h, c] of [
          [2, 8, '#e0584a'],
          [5, 11, N.co],
          [8, 7, '#ffb09a'],
          [11, 10, N.co],
        ]) {
          px(x, 13 - h, 2, h, c);
          px(x, 13 - h, 1, h, '#ffc8b8');
          px(x + 2, 10 - (h >> 1), 1, 2, c);
        }
      } else {
        px(1, 5, 14, 9, N.k);
        px.ell(8, 8, 7, 4, '#5a7a70');
        px.ell(7.5, 7, 6, 3, '#8ab09a');
        px(4, 6, 3, 1, '#c8e0c8');
      }
    },
    TILE,
  );
  paint(
    'abyss_crack',
    16,
    16,
    1,
    px => {
      for (const [a, b, c, d] of [
        [8, 1, 6, 5],
        [6, 5, 9, 9],
        [9, 9, 7, 14],
        [9, 9, 13, 11],
        [6, 5, 3, 8],
      ]) {
        px.line(a, b, c, d, '#031016');
        px.line(a + 1, b, c + 1, d, N.e);
      }
    },
    TILE,
  );
  paint(
    'abyss_door',
    16,
    16,
    1,
    px => {
      px(0, 0, 16, 16, N.k);
      px.disc(8, 8, 7, '#7a4a2a');
      px.disc(8, 8, 6, '#c08a4a');
      px.disc(8, 8, 4, '#1c4a5c');
      px(8, 1, 1, 14, '#7a4a2a');
      px(1, 8, 14, 1, '#7a4a2a');
      px.disc(8, 8, 1.6, '#ffd890');
    },
    TILE,
  );
  paint(
    'abyss_haz',
    16,
    16,
    2,
    (px, f) => {
      px(0, 0, 16, 16, N.b);
      for (const [x, y, r] of [
        [5, 5, 3],
        [11, 10, 4],
        [4, 12, 2],
      ]) {
        px.disc(x, y, r, '#2a0a24');
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + f * 0.2;
          px.line(x, y, x + cos(a) * (r + 2), y + sin(a) * (r + 2), i % 2 ? '#8a2a5a' : '#ff6a9a');
        }
        px(x - 1, y - 1, 1, 1, '#ffd0e0');
      }
    },
    TILE,
  );
  paint(
    'abyss_spec',
    16,
    16,
    3,
    (px, f) => {
      px(0, 0, 16, 16, '#0f3040');
      px(1, 1, 14, 14, '#123c4e');
      for (let i = 0; i < 4; i++) px(2, 2 + i * 4, 12, 1, N.k);
      px(3 + f * 4, 3 + f * 3, 2, 2, N.cy);
      px(11 - f * 3, 11 - f * 2, 1, 1, N.gl);
    },
    TILE,
  );
  paint('abyss_pit', 16, 16, 1, px => px(0, 0, 16, 16, '#020a14'), TILE);
  const lip = G.canvas(16, 24);
  {
    const px = G.pen(lip.getContext('2d'));
    px(0, 0, 16, 5, N.a);
    px(0, 0, 16, 1, N.e);
    px(0, 1, 16, 1, N.k);
    px(4, 2, 1, 3, N.k);
    px(12, 2, 1, 3, N.k);
    px(0, 5, 16, 2, 'rgba(1,6,14,.6)');
    px(0, 8, 16, 16, N.k);
  }
  // ---------- props
  paint(
    'abyss_chest',
    20,
    18,
    1,
    px => {
      px(2, 7, 16, 9, '#5a3a2a');
      px(2, 7, 16, 2, '#a86a3a');
      px(2, 11, 16, 1, '#c08a4a');
      px(9, 9, 3, 4, '#ffd86a');
      px(3, 3, 14, 4, '#7a4a2a');
      px(4, 5, 12, 2, '#ffd86a');
      px(6, 4, 2, 1, '#fff2b0');
      px(12, 4, 2, 1, '#fff2b0');
      px(1, 14, 3, 2, '#3a9a6a');
    },
    { oy: 13 },
  );
  paint(
    'abyss_amph',
    14,
    20,
    1,
    px => {
      px(5, 1, 4, 4, '#a85a3a');
      px(4, 1, 6, 1, '#e8a07a');
      px.ell(7, 11, 5, 7, '#7a3a2a');
      px.ell(6.6, 10.6, 4, 6, '#c8704a');
      px(4, 9, 6, 1, '#ffd8a0');
      px(4, 12, 6, 1, '#ffd8a0');
      px(1, 4, 1, 5, '#a85a3a');
      px(12, 4, 1, 5, '#a85a3a');
    },
    { oy: 15 },
  );
  paint(
    'abyss_glow',
    14,
    24,
    3,
    (px, f) => {
      px(6, 10, 2, 13, '#2a7a6a');
      px(3, 16, 3, 1, '#2a7a6a');
      px(8, 13, 3, 1, '#2a7a6a');
      px.disc(7, 6, 5, '#1a6a7a');
      px.disc(7, 6, 4, '#4ad0d0');
      px.disc(6.6, 5.6, 2.4 + (f % 2) * 0.4, '#e0fff8');
      px.disc(3, 15, 1.6, N.pk);
      px.disc(11, 12, 1.6, N.pk);
    },
    { oy: 19 },
  );
  prop('abyss_chest', { sprite: 'abyss_chest', hp: 3, cols: ['#ffd86a', '#7a4a2a', '#fff2b0'], chance: 0.7 });
  prop('abyss_amph', { sprite: 'abyss_amph', hp: 1, cols: ['#c8704a', '#7a3a2a', '#e8a07a'], sfx: 'shatter' });
  prop('abyss_glow', {
    sprite: 'abyss_glow',
    hp: 2,
    fps: 3,
    light: 56,
    cols: [N.cy, '#fff', '#4ad0d0'],
    sfx: 'shatter',
    over: (c, q) => G.glow(c, q.dx, q.dy - 13, 26, '#4af0e0', 0.2 + 0.05 * sin(q.t * 2)),
  });

  // used by the other files of this group
  Object.assign(shared, { N, lip });
}
