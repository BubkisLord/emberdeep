// The Last Carnival — tiles, props, bullets and scenery.
'use strict';
{
  const kit = G.kits.floor6;
  const { paint, TILE, poly, kind, prop } = kit;
  const shared = (G.kits.carnival = {});

  // ====================================================================== THE LAST CARNIVAL

  const N = {
    k: '#1a0d22',
    a: '#3a1a34',
    b: '#5a2a42',
    c: '#7a3c50',
    wd: '#8a5a3a',
    wl: '#c08a56',
    rd: '#d8303a',
    cr: '#ffecc8',
    go: '#ffc83a',
    bl: '#3a8ae0',
    pk: '#ff6ab0',
  };
  const CONF = ['#ff4a5a', '#ffc83a', '#4ac8ff', '#ff8ad0', '#8ae05a'];
  ['#e8303a', '#2a7ae0', '#e0a01a'].forEach((c, i) =>
    kind(
      'carnival_ball' + i,
      9,
      9,
      2,
      (px, f) => {
        px.disc(4.5, 4.5, 4, c);
        if (f) {
          px(1, 4, 7, 2, '#fff');
        } else {
          px(4, 1, 2, 7, '#fff');
        }
        px(2, 2, 2, 2, '#fff');
      },
      { r: 3.1, fps: 8 },
    ),
  );
  kind(
    'carnival_knife',
    15,
    7,
    1,
    px => {
      px(0, 2, 5, 3, '#a02a3a');
      px(5, 1, 2, 5, N.go);
      px(7, 2, 6, 3, '#dfe8f4');
      px(7, 2, 7, 1, '#fff');
      px(13, 3, 2, 1, '#fff');
    },
    { r: 2.5, orient: true },
  );
  kind(
    'carnival_corn',
    8,
    8,
    2,
    (px, f) => {
      px.disc(4, 4, 3, '#e8b83a');
      px.disc(3 + f, 3, 2, '#fffbe8');
      px.disc(5 - f, 5, 1.6, '#fffbe8');
    },
    { r: 2.6, spin: 4 },
  );

  // what the juggler has in the air is the same ball, worn; the bright ones are the ones that can hurt
  paint('carnival_jball', 7, 7, 3, (px, f) => {
    const C = [
      ['#3a1418', '#7a2a2a', '#a8483a'],
      ['#161e30', '#2e4464', '#52708e'],
      ['#3e2a12', '#86602a', '#b88e48'],
    ][f];
    px(2, 0, 3, 7, C[0]);
    px(0, 2, 7, 3, C[0]);
    px(1, 1, 5, 5, C[1]);
    px(1, 2, 2, 2, C[2]);
    px(2, 1, 2, 1, C[2]);
    px(3, 5, 3, 1, C[0]);
    px(5, 3, 1, 2, C[0]);
  });
  const BALLS = ['carnival_ball0', 'carnival_ball1', 'carnival_ball2'];
  paint(
    'carnival_crack',
    16,
    16,
    1,
    px => {
      for (const [a, b, c, d] of [
        [8, 1, 6, 6],
        [6, 6, 10, 9],
        [10, 9, 7, 15],
      ]) {
        px.line(a, b, c, d, '#1a0d22', 2);
        px.line(a + 2, b, c + 2, d, '#fff');
      }
    },
    TILE,
  );
  paint(
    'carnival_door',
    16,
    16,
    1,
    px => {
      px(0, 0, 16, 16, N.k);
      for (let i = 0; i < 4; i++) px(i * 4, 1, 4, 14, i % 2 ? N.cr : N.rd);
      poly(
        px.x,
        [
          [8, 3],
          [13, 15],
          [3, 15],
        ],
        N.k,
      );
      px(0, 0, 16, 1, N.go);
      px(7, 1, 2, 2, N.go);
    },
    TILE,
  );
  paint(
    'carnival_haz',
    16,
    16,
    3,
    (px, f) => {
      px(0, 0, 16, 16, '#2a1020');
      for (let i = 0; i < 4; i++) {
        const h = f === 2 ? 9 : f ? 4 : 1;
        px(1 + i * 4, 13 - h, 2, h, '#dfe8f4');
        px(1 + i * 4, 13 - h, 1, h, '#fff');
        px(1 + i * 4, 13, 2, 2, '#8a4a1a');
      }
      px(0, 15, 16, 1, N.go);
      px(0, 0, 16, 1, N.go);
    },
    TILE,
  );
  paint(
    'carnival_spec',
    16,
    16,
    2,
    (px, f) => {
      px(0, 0, 16, 16, '#2a4a8a');
      px(1, 1, 14, 14, '#3a6ac0');
      px(2, 2, 12, 12, '#4a86e0');
      poly(
        px.x,
        [
          [4 + f, 4],
          [9 + f, 8],
          [4 + f, 12],
        ],
        '#fff',
      );
      poly(
        px.x,
        [
          [8 + f, 4],
          [13 + f, 8],
          [8 + f, 12],
        ],
        '#ffe0f0',
      );
    },
    TILE,
  );
  paint('carnival_pit', 16, 16, 1, px => px(0, 0, 16, 16, '#0c0616'), TILE);
  // ---------- props
  paint(
    'carnival_lamp',
    14,
    28,
    3,
    (px, f) => {
      px(6, 8, 2, 18, '#3a1a34');
      px(6, 8, 1, 18, N.go);
      px(3, 25, 8, 2, '#3a1a34');
      px(2, 8, 10, 1, '#3a1a34');
      for (const [x, y, i] of [
        [2, 6, 0],
        [11, 6, 1],
        [7, 3, 2],
      ]) {
        px.disc(x, y, 2.6, i === f ? '#fff6c8' : '#ffb03a');
        px(x - 1, y - 1, 1, 1, '#fff');
      }
    },
    { oy: 23 },
  );
  paint(
    'carnival_cart',
    22,
    22,
    1,
    px => {
      px(2, 9, 18, 8, '#a02a3a');
      px(2, 9, 18, 1, '#ff6a6a');
      px(4, 11, 14, 4, N.cr);
      px(6, 12, 10, 1, N.rd);
      px(3, 1, 16, 4, N.rd);
      for (let i = 0; i < 4; i++) px(3 + i * 4, 1, 2, 5, N.cr);
      px(4, 5, 1, 4, N.go);
      px(17, 5, 1, 4, N.go);
      px.ell(11, 8, 5, 2, '#fffbe8');
      for (const x of [6, 16]) {
        px.disc(x, 18, 3, '#3a1a34');
        px.disc(x, 18, 1.4, N.go);
      }
    },
    { oy: 17 },
  );
  paint(
    'carnival_prize',
    14,
    16,
    3,
    (px, f) => {
      const c = [
        ['#8a5a3a', '#c89060'],
        ['#c84a8a', '#ff9ad0'],
        ['#3a7a5a', '#8ae0a0'],
      ][f];
      px.disc(4, 4, 2, c[0]);
      px.disc(10, 4, 2, c[0]);
      px.disc(7, 6, 4, c[1]);
      px.ell(7, 12, 4.4, 4, c[1]);
      px.ell(7, 13, 2.4, 2.4, '#ffecc8');
      px(5, 5, 1, 1, '#1a0a20');
      px(9, 5, 1, 1, '#1a0a20');
      px(6, 7, 2, 1, '#1a0a20');
      px(5, 9, 4, 1, N.rd);
    },
    { oy: 12 },
  );
  prop('carnival_lamp', {
    sprite: 'carnival_lamp',
    hp: 2,
    fps: 4,
    light: 58,
    cols: ['#fff6c8', '#ffb03a', '#3a1a34'],
    sfx: 'shatter',
    over: (c, q) => G.glow(c, q.dx, q.dy - 17, 28, '#ffb84a', 0.22),
  });
  prop('carnival_cart', {
    sprite: 'carnival_cart',
    hp: 3,
    cols: ['#fffbe8', '#e8b83a', N.rd],
    pop: q => G.castFx('f4_burst', q.x, q.y, { n: 26, cols: ['#fffbe8', '#e8b83a'], sp: 120, size: 2 }),
  });
  prop('carnival_prize', { sprite: 'carnival_prize', hp: 1, cols: ['#c89060', '#ff9ad0', '#fff'], chance: 0.5 });

  // used by the other files of this group
  Object.assign(shared, { N, CONF, BALLS });
}
