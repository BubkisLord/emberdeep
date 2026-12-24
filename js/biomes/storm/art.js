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
  // ---------- tiles
  const slate = (px, a) => {
    px(0, 0, 16, 16, a);
    px(0, 0, 16, 1, N.c);
    px(0, 0, 1, 16, N.c);
    px(0, 15, 16, 1, N.a);
    px(15, 0, 1, 16, N.a);
  };
  paint(
    'storm_floor',
    16,
    16,
    10,
    (px, f) => {
      slate(px, f % 2 ? '#2e2a45' : N.b);
      if (f === 1) {
        px(3, 5, 8, 1, N.a);
        px(5, 10, 7, 1, N.c);
      }
      if (f === 2) {
        px(0, 7, 16, 1, N.a);
        px(0, 8, 16, 1, N.c);
      }
      if (f === 3) {
        px(2, 2, 12, 12, '#1c1a2c');
        for (let i = 0; i < 4; i++) {
          px(3, 3 + i * 3, 10, 1, N.cu);
          px(3, 4 + i * 3, 10, 1, '#5a3024');
        }
      }
      if (f === 4) {
        px.ell(8, 9, 5, 3, '#2a3a5a');
        px.ell(8, 8.6, 4, 2, '#3a5480');
        px(6, 8, 2, 1, '#9ac0f0');
      }
      if (f === 5) {
        px.line(4, 2, 7, 7, N.a);
        px.line(7, 7, 6, 13, N.a);
        px.line(7, 7, 12, 9, N.a);
      }
      if (f === 6) {
        px(0, 0, 3, 3, N.cu);
        px(13, 13, 3, 3, N.cu);
        px(1, 1, 1, 1, N.cl);
        px(14, 14, 1, 1, N.cl);
      }
      if (f === 8) {
        px(4, 11, 2, 1, N.d);
        px(11, 4, 2, 1, N.d);
      }
    },
    TILE,
  );
  paint(
    'storm_top',
    16,
    16,
    6,
    (px, f) => {
      px(0, 0, 16, 16, N.k);
      if (f % 2) {
        px.ell(8, 9, 5, 2.4, '#1c182c');
        px.ell(6, 7, 3, 2, '#1c182c');
      }
      if (f === 4) {
        px(7, 4, 1, 4, N.yl);
        px(6, 7, 2, 1, N.yl);
        px(6, 8, 1, 3, N.yl);
      }
    },
    TILE,
  );
  paint(
    'storm_face',
    16,
    16,
    8,
    (px, f) => {
      px(0, 0, 16, 16, '#3a3456');
      px(0, 0, 16, 2, N.d);
      px(0, 0, 16, 1, N.e);
      px(0, 2, 16, 1, N.k);
      for (const [y, o] of [
        [3, 0],
        [7, 5],
        [11, 2],
      ]) {
        px(0, y + 3, 16, 1, N.a);
        px((o + 3) % 16, y, 1, 3, N.a);
        px((o + 11) % 16, y, 1, 3, N.a);
      }
      px(0, 14, 16, 2, N.a);
      if (f === 1 || f === 6) {
        px(7, 2, 3, 13, '#6a3420');
        px(7, 2, 2, 13, N.cu);
        px(7, 2, 1, 13, N.cl);
        px(6, 6, 5, 2, N.cu);
      }
      if (f === 3) {
        px(4, 4, 8, 7, '#14121f');
        px(5, 5, 6, 5, '#26304a');
        px(8, 4, 1, 7, N.cu);
        px(6, 6, 1, 3, N.bl);
      }
      if (f === 5) {
        px(3, 9, 4, 4, N.cv);
        px(4, 11, 7, 3, '#3a7a6a');
      }
    },
    TILE,
  );
  paint(
    'storm_low',
    16,
    16,
    2,
    (px, f) => {
      px(0, 0, 16, 16, N.b);
      if (f) {
        px(2, 5, 12, 10, N.k);
        px(3, 3, 10, 10, '#6a3420');
        px(3, 3, 4, 10, N.cu);
        px(4, 3, 1, 10, N.cl);
        px(3, 5, 10, 1, '#3a1a14');
        px(3, 10, 10, 1, '#3a1a14');
      } else {
        px(1, 5, 14, 10, N.k);
        px(1, 3, 14, 9, N.c);
        px(1, 3, 14, 1, N.e);
        px(8, 3, 1, 9, N.a);
        px(1, 7, 14, 1, N.a);
      }
    },
    TILE,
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
  const lip = G.canvas(16, 24);
  {
    const px = G.pen(lip.getContext('2d'));
    px(0, 0, 16, 5, N.a);
    px(0, 0, 16, 1, N.cl);
    px(0, 1, 16, 1, '#6a3420');
    px(6, 2, 1, 3, N.k);
    px(0, 5, 16, 2, 'rgba(4,2,14,.6)');
    px(0, 8, 16, 16, '#6a3420');
  }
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
  Object.assign(shared, { N, lip });
}
