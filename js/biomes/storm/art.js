// The Thunderhead — tiles, props, bullets and scenery.
'use strict';
{
  const { sin } = Math;
  const kit = G.kits.floor5;
  const { paint, TILE, poly, kind, prop } = kit;
  const shared = (G.kits.storm = {});

  // ====================================================================== THE THUNDERHEAD — a storm somebody shut in a cellar

  const N = {
    k: '#120f1e',
    a: '#231f36',
    b: '#322d4a',
    c: '#443e62',
    d: '#5e5782',
    e: '#8a82b0',
    cu: '#b8643a',
    cl: '#ffa86a',
    cv: '#5ab09a',
    yl: '#ffe45a',
    wh: '#fff8d0',
    bl: '#8ab8ff',
  };
  kind(
    'storm_bolt',
    13,
    7,
    2,
    (px, f) => {
      px(0, 3, 4, 1, '#ffb02a');
      px(3, 1 + f, 3, 3, '#ffe45a');
      px(5, 3 - f, 4, 3, '#ffe45a');
      px(8, 2, 5, 3, '#ffe45a');
      px(9, 3, 3, 1, '#fff');
    },
    { r: 2.7, orient: true, fps: 14 },
  );
  kind(
    'storm_hail',
    7,
    7,
    1,
    px => {
      px.disc(3.5, 3.5, 3, '#5a8ad8');
      px.disc(3.2, 3.2, 2.2, '#c8e4ff');
      px(2, 2, 1, 1, '#fff');
    },
    { r: 2.6 },
  );
  kind(
    'storm_orb',
    11,
    11,
    3,
    (px, f) => {
      px.disc(5.5, 5.5, 5, '#6a2ac8');
      px.disc(5.5, 5.5, 3.6, '#c890ff');
      px.disc(5.5, 5.5, 1.8, '#fff');
      px(1 + f * 3, 1, 1, 2, '#fff');
      px(9 - f * 3, 8, 1, 2, '#fff');
    },
    { r: 3.8, fps: 10 },
  );
  paint(
    'storm_crack',
    16,
    16,
    1,
    px => {
      for (const [a, b, c, d] of [
        [8, 1, 6, 5],
        [6, 5, 9, 8],
        [9, 8, 7, 14],
        [9, 8, 13, 10],
        [6, 5, 3, 7],
      ]) {
        px.line(a, b, c, d, '#07050f');
        px.line(a + 1, b, c + 1, d, '#c8b04a');
      }
    },
    TILE,
  );
  paint(
    'storm_door',
    16,
    16,
    1,
    px => {
      px(0, 0, 16, 16, N.k);
      px(1, 1, 14, 14, '#6a3420');
      px(1, 1, 14, 2, N.cu);
      px(1, 7, 14, 2, N.cu);
      px(1, 13, 14, 2, N.cu);
      poly(
        px.x,
        [
          [9, 2],
          [5, 9],
          [8, 9],
          [6, 14],
          [12, 6],
          [9, 6],
          [11, 2],
        ],
        N.yl,
      );
    },
    TILE,
  );
  paint(
    'storm_haz',
    16,
    16,
    3,
    (px, f) => {
      px(0, 0, 16, 16, '#14121f');
      for (let i = 0; i < 5; i++) {
        px(1 + i * 3, 0, 2, 16, f === 2 ? '#ffe45a' : f ? '#c87a3a' : '#7a4430');
        px(1 + i * 3, 0, 1, 16, f === 2 ? '#fff' : f ? '#ffc05a' : N.cu);
      }
      px(0, 0, 16, 1, N.a);
      px(0, 15, 16, 1, N.a);
      if (f === 2) {
        px.line(0, 5, 8, 9, '#fff');
        px.line(8, 9, 15, 4, '#fff');
      }
    },
    TILE,
  );
  paint(
    'storm_spec',
    16,
    16,
    3,
    (px, f) => {
      px(0, 0, 16, 16, '#26324f');
      px(2 + f, 3, 5, 1, '#3f5a8a');
      px(9 - f, 8, 5, 1, '#3f5a8a');
      px(4, 12 - f, 4, 1, '#5a80b8');
      px(11, 4 + f, 1, 1, '#c8e4ff');
    },
    TILE,
  );
  paint('storm_pit', 16, 16, 1, px => px(0, 0, 16, 16, '#0a0818'), TILE);
  // ---------- props
  paint(
    'storm_jar',
    14,
    20,
    3,
    (px, f) => {
      px(2, 17, 10, 2, '#3a1a14');
      px(3, 6, 8, 11, '#26304a');
      px(4, 7, 6, 9, '#4a6aa8');
      px(4, 7, 1, 9, '#c8e4ff');
      px(3, 13, 8, 3, N.cu);
      px(4, 3, 6, 3, N.cu);
      px(4, 3, 6, 1, N.cl);
      px(6, 0, 2, 3, N.cl);
      px.line(6 + (f % 2), 7, 8 - (f % 2), 12, N.yl);
      px(7, 9 + (f % 2), 1, 1, '#fff');
    },
    { oy: 15 },
  );
  paint(
    'storm_crate',
    18,
    18,
    1,
    px => {
      px(1, 4, 16, 13, '#4a3024');
      px(1, 4, 16, 1, '#a8703a');
      px(2, 5, 14, 3, '#7a4a30');
      px(2, 9, 14, 3, '#7a4a30');
      px(2, 13, 14, 3, '#7a4a30');
      px(4, 4, 2, 13, '#a8703a');
      px(12, 4, 2, 13, '#a8703a');
      px.line(6, 1, 9, 4, '#c8b8a0');
    },
    { oy: 13 },
  );
  paint(
    'storm_vase',
    12,
    18,
    1,
    px => {
      px.ell(6, 11, 5, 6, '#2a5a50');
      px.ell(5.6, 10.4, 4, 5, N.cv);
      px(4, 2, 4, 5, N.cv);
      px(3, 2, 6, 1, '#a8e8d0');
      px(4, 8, 1, 4, '#a8e8d0');
    },
    { oy: 13 },
  );
  prop('storm_jar', {
    sprite: 'storm_jar',
    hp: 2,
    fps: 8,
    light: 48,
    cols: [N.yl, '#fff', '#4a6aa8'],
    sfx: 'shatter',
    over: (c, q) => G.glow(c, q.dx, q.dy - 6, 20, '#ffe45a', 0.16 + 0.1 * (sin(q.t * 19) > 0.6)),
  });
  prop('storm_crate', { sprite: 'storm_crate', hp: 2, cols: ['#a8703a', '#4a3024'] });
  prop('storm_vase', { sprite: 'storm_vase', hp: 1, cols: [N.cv, '#a8e8d0'], sfx: 'shatter' });

  // used by the other files of this group
  Object.assign(shared, { N });
}
