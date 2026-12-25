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
  Object.assign(shared, { N });
}
