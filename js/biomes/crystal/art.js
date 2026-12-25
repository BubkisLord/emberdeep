// Prism Dream — tiles, props, bullets and scenery.
'use strict';
{
  const { floor, ceil, round, min, max } = Math;
  const kit = G.kits.floor4;
  const { paint, TILE, poly, kind, prop } = kit;
  const shared = (G.kits.crystal = {});

  // ====================================================================== PRISM DREAM

  const Q = {
    a: '#6f66b8',
    b: '#8078c6',
    c: '#938cd6',
    d: '#aaa4e6',
    k: '#2e2468',
    k2: '#443888',
    pk: '#ff9ad8',
    pk2: '#ffd0f0',
    cy: '#7ae4ff',
    cy2: '#d4fbff',
    mi: '#8affd0',
    ye: '#fff0a0',
    vi: '#b48aff',
    hot: '#ff4aa0',
  };
  const RAIN = ['#ff7ab8', '#ffb87a', '#fff07a', '#8affb0', '#7ad8ff', '#b48aff'];
  // ---------- bullets
  kind(
    'crystal_w',
    11,
    11,
    2,
    (px, f) => {
      poly(
        px.x,
        [
          [5.5, 0],
          [11, 9],
          [0, 9],
        ],
        '#ff8ad0',
      );
      poly(
        px.x,
        [
          [5.5, 1.5],
          [9, 8.5],
          [2, 8.5],
        ],
        '#fff',
      );
      px(4, 6, 3, 1, f ? '#7ae4ff' : '#fff07a');
    },
    { r: 3.2, spin: 6 },
  );
  [
    ['r', '#f0184a', '#ff90a8'],
    ['g', '#0f9a3c', '#8affa8'],
    ['b', '#1d4af0', '#9ac8ff'],
  ].forEach(([n, a, b]) =>
    kind(
      'crystal_' + n,
      11,
      7,
      1,
      px => {
        poly(
          px.x,
          [
            [0, 3.5],
            [4, 0],
            [11, 3.5],
            [4, 7],
          ],
          a,
        );
        px(2, 2, 6, 3, b);
        px(4, 3, 5, 1, '#fff');
        px(4, 2, 3, 1, '#fff');
      },
      { r: 2.7, orient: true },
    ),
  );
  kind(
    'crystal_bub',
    13,
    13,
    2,
    (px, f) => {
      px.disc(6.5, 6.5, 6, '#e0308a');
      px.disc(6.5, 6.5, 5, '#ff8ac8');
      px.disc(6.5, 6.5, 3.6 + f * 0.3, '#ffd0ec');
      px(3, 3, 3, 2, '#fff');
      px(9, 8, 1, 2, '#fff');
    },
    { r: 4.4 },
  );
  kind(
    'crystal_petal',
    9,
    7,
    2,
    (px, f) => {
      px.ell(4.5, 3.5, 4, 3, '#e8308a');
      px.ell(5, 3.5, 3, 2 - f * 0.3, '#ffa8d8');
      px(5, 3, 2, 1, '#fff');
    },
    { r: 2.6, orient: true },
  );
  paint(
    'crystal_burst',
    16,
    16,
    3,
    (px, f) => {
      for (const [x, height] of [
        [3, 8 + f],
        [8, 14 - f],
        [12, 7 + f],
      ]) {
        px(x - 1, 16 - height, 1, 1, '#f4ecff');
        px(x - 2, 17 - height, 2, height, '#b8a4f0');
        px(x, 17 - height, 2, height, '#7a66c4');
      }
    },
    { oy: 16 },
  );
  paint(
    'crystal_crack',
    16,
    16,
    1,
    px => {
      for (const [a, b, c, d] of [
        [8, 1, 6, 6],
        [6, 6, 10, 9],
        [10, 9, 7, 14],
        [6, 6, 2, 8],
        [10, 9, 14, 7],
      ]) {
        px.line(a, b, c, d, '#241858');
        px.line(a + 1, b, c + 1, d, '#fff');
      }
    },
    TILE,
  );
  paint(
    'crystal_door',
    16,
    16,
    1,
    px => {
      px(0, 0, 16, 16, '#4a3a98');
      poly(
        px.x,
        [
          [8, 0],
          [16, 8],
          [8, 16],
          [0, 8],
        ],
        '#ff7ac8',
      );
      poly(
        px.x,
        [
          [8, 0],
          [8, 16],
          [0, 8],
        ],
        '#ffb8e4',
      );
      poly(
        px.x,
        [
          [8, 4],
          [12, 8],
          [8, 12],
          [4, 8],
        ],
        '#fff',
      );
      px(0, 0, 16, 1, Q.cy);
      px(0, 15, 16, 1, Q.cy);
    },
    TILE,
  );
  paint(
    'crystal_haz',
    16,
    16,
    4,
    (px, f) => {
      px(0, 0, 16, 16, '#6a5ab4');
      px(0, 0, 16, 1, '#5a4aa0');
      px(0, 0, 1, 16, '#5a4aa0');
      const h = [1, 3, 11, 6][f];
      for (const [x, y, c] of [
        [4, 7, 0],
        [11, 6, 1],
        [8, 11, 2],
        [3, 14, 1],
        [13, 14, 0],
      ]) {
        const H = min(h, y + (f > 1 ? 2 : 0));
        px(x - 1, y - 1, 3, 2, '#483888');
        if (h < 2) {
          px(x, y - 1, 1, 1, '#ff8ad0');
          continue;
        }
        poly(
          px.x,
          [
            [x - 2, y + 1],
            [x + 0.5, y - H],
            [x + 3, y + 1],
          ],
          ['#ff4aa0', '#e83ac8', '#ff6a8a'][c],
        );
        px(x - 1, y - floor(H * 0.4), 1, ceil(H * 0.4) + 1, '#ffd0ec');
        px(x, y - H + 1, 1, 2, '#fff');
      }
    },
    TILE,
  );
  paint(
    'crystal_spec',
    16,
    16,
    1,
    px => {
      px(0, 0, 16, 16, '#a8d4f4');
      poly(
        px.x,
        [
          [0, 0],
          [16, 0],
          [0, 16],
        ],
        '#bce2fa',
      );
      px.line(3, 9, 9, 3, '#eefcff');
      px.line(4, 10, 11, 3, '#eefcff');
      px.line(10, 13, 13, 10, '#d8f4ff');
    },
    TILE,
  );
  // ---------- shardbloom (HAZ): sprouts half a second after anyone steps on it; each machine times its own players
  const bloom = new Map();
  G.on('floor', () => bloom.clear());
  // ---------- props
  paint(
    'crystal_cluster',
    22,
    24,
    1,
    px => {
      px.ell(11, 21, 10, 2, '#4a3a98');
      for (const [x, y, w, h, c, l, d] of [
        [2, 10, 5, 11, '#7ae4ff', '#e4fcff', '#4a90d0'],
        [15, 8, 5, 13, '#b48aff', '#e8dcff', '#7850c8'],
        [7, 1, 8, 20, '#ff9ad8', '#ffe4f6', '#c858a8'],
        [4, 15, 4, 6, '#8affd0', '#e8fff6', '#48b890'],
      ]) {
        poly(
          px.x,
          [
            [x, y + 4],
            [x + w / 2, y],
            [x + w, y + 4],
            [x + w, y + h],
            [x, y + h],
          ],
          c,
        );
        px(x, y + 4, max(1, floor(w / 3)), h - 4, l);
        px(x + w - 1, y + 4, 1, h - 4, d);
      }
      px(9, 6, 1, 6, '#fff');
    },
    { oy: 17 },
  );
  paint(
    'crystal_chime',
    18,
    24,
    4,
    (px, f) => {
      px(2, 21, 14, 2, '#7850c8');
      px(2, 2, 2, 20, '#d0c0ff');
      px(14, 2, 2, 20, '#9a80e0');
      px(1, 1, 16, 2, '#fff');
      px(1, 2, 16, 1, '#b48aff');
      for (let i = 0; i < 4; i++) {
        const o = [0, 1, 0, -1][(f + i) % 4];
        px(5 + i * 2 + (i > 1 ? 1 : 0) + o, 4, 1, 11 - i * 2, RAIN[((i * 3) % 6) + (i > 1 ? 1 : 0)] || '#fff');
        px(5 + i * 2 + (i > 1 ? 1 : 0) + o, 4, 1, 2, '#fff');
      }
    },
    { oy: 17 },
  );
  paint(
    'crystal_lamp',
    14,
    20,
    3,
    (px, f) => {
      px(4, 17, 6, 2, '#7850c8');
      px(6, 11, 2, 7, '#e4d4ff');
      px.ell(7, 7, 6, 5, '#ff7ac0');
      px.ell(6.5, 6, 5, 4, '#ffb0dc');
      px.ell(5.5, 5, 2.5, 2, '#fff');
      px(3, 9, 8, 2, '#fff0a0');
      px(9, 5, 2, 2, '#fff');
      px(5 + f, 13, 1, 1, '#fff0a0');
    },
    { oy: 14 },
  );
  prop('crystal_cluster', {
    sprite: 'crystal_cluster',
    hp: 3,
    light: 44,
    cols: [Q.pk, Q.cy, '#fff', Q.vi],
    sfx: 'shatter',
    over: (c, q) => {
      const t = (q.t + q.id * 0.7) % 2.6;
      if (t < 0.3) {
        c.fillStyle = '#fff';
        c.fillRect(round(q.dx - 2), round(q.dy - 12), 1, 5);
        c.fillRect(round(q.dx - 4), round(q.dy - 10), 5, 1);
      }
    },
  });
  prop('crystal_chime', { sprite: 'crystal_chime', hp: 2, fps: 4, cols: RAIN, sfx: 'chime' });
  prop('crystal_lamp', {
    sprite: 'crystal_lamp',
    hp: 1,
    fps: 3,
    light: 50,
    cols: [Q.pk, Q.ye, '#fff'],
    sfx: 'shatter',
  });

  // used by the other files of this group
  Object.assign(shared, { Q, RAIN, bloom });
}
