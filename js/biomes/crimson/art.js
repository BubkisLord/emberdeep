// Crimson Cathedral — tiles, props, bullets and scenery.
'use strict';
{
  const { sin } = Math;
  const kit = G.kits.floor4;
  const { paint, TILE, poly, kind, prop } = kit;
  const shared = (G.kits.crimson = {});

  // ====================================================================== CRIMSON CATHEDRAL

  const C = {
    s0: '#120a12',
    s1: '#1e121c',
    s2: '#2c1a26',
    s3: '#3f2735',
    s4: '#5a3a48',
    r0: '#4a0c1c',
    r1: '#7d1428',
    r2: '#b02438',
    r3: '#e04a52',
    g0: '#6a3f16',
    g1: '#a8702a',
    g2: '#e0ac48',
    g3: '#fff0a8',
    w0: '#94604a',
    w1: '#d0a078',
    w2: '#f2d8a8',
    w3: '#fff6dc',
    amb: '#ffb04a',
  };
  const GL = ['#e0304a', '#ffb52a', '#3ac07a', '#4a8af0', '#b04ae0'];
  const GLh = ['#ff8a90', '#ffe69a', '#9af0b8', '#a8d0ff', '#e8a8ff'];

  // ---------- bullets
  for (let k = 0; k < 4; k++) {
    kind(
      'crimson_p' + k,
      13,
      9,
      1,
      px => {
        const i = [0, 1, 4, 3][k];
        poly(
          px.x,
          [
            [0, 4.5],
            [6, 0],
            [13, 4.5],
            [6, 9],
          ],
          '#fff4dc',
        );
        poly(
          px.x,
          [
            [2, 4.5],
            [6, 1.5],
            [11, 4.5],
            [6, 7.5],
          ],
          ['#ff3a50', '#ffa61e', '#c04af0', '#4a8aff'][k],
        );
        px(5, 3, 3, 1, GLh[i]);
        px(6, 4, 3, 1, '#fff');
      },
      { r: 2.9, orient: true },
    );
  }
  kind(
    'crimson_flame',
    11,
    9,
    2,
    (px, f) => {
      px(0, 4 - f, 3, 1, '#e0502a');
      px(1, 3 + f, 4, 3, '#ff7a2a');
      px(3, 1, 6, 7, '#ff7a2a');
      px(2, 2, 8, 5, '#ff9a3a');
      px(4, 2, 5, 5, '#ffd86a');
      px(6, 3, 3, 3, '#fff8dc');
    },
    { r: 2.8, orient: true },
  );
  kind(
    'crimson_note',
    9,
    10,
    2,
    (px, f) => {
      px(3, 0, 5, 2, '#ff5a8a');
      px(3, 0, 2, 8, '#ff5a8a');
      px(7, 1, 1, 2 + f, '#ff5a8a');
      px.ell(3, 7, 3, 2.4, '#ff8ab0');
      px(1, 6, 2, 1, '#fff');
      px(3, 1, 1, 5, '#ffd0e0');
    },
    { r: 2.9 },
  );
  kind(
    'crimson_wax',
    13,
    13,
    2,
    (px, f) => {
      px.disc(6.5, 6.5, 6, '#e8923a');
      px.disc(6, 6 + f * 0.4, 5, '#ffd88a');
      px.disc(5.5, 5.4, 3, '#fff6dc');
    },
    { r: 4.6 },
  );
  paint(
    'crimson_crack',
    16,
    16,
    1,
    px => {
      for (const [a, b, c, d] of [
        [7, 1, 9, 5],
        [9, 5, 6, 8],
        [6, 8, 8, 14],
        [6, 8, 3, 11],
        [9, 5, 13, 7],
      ]) {
        px.line(a, b, c, d, '#070308');
        px.line(a + 1, b, c + 1, d, '#c8602a');
      }
    },
    TILE,
  );
  paint(
    'crimson_door',
    16,
    16,
    1,
    px => {
      px(0, 0, 16, 16, C.g0);
      px(1, 1, 14, 15, '#4a1a14');
      for (const a of [2, 6, 9, 13]) px(a, 1, 1, 15, '#6a2a1c');
      px(7, 1, 2, 15, '#1a0808');
      px(1, 4, 14, 2, C.g1);
      px(1, 11, 14, 2, C.g1);
      px(5, 7, 2, 2, C.g3);
      px(9, 7, 2, 2, C.g3);
    },
    TILE,
  );
  paint(
    'crimson_haz',
    16,
    16,
    4,
    (px, f) => {
      px(0, 0, 16, 16, '#e08a3a');
      const o = [0, 3, 6, 3][f];
      px.ell(5 + o / 2, 5, 5, 2.4, '#ffc46a');
      px.ell(11 - o / 2, 11, 4, 2, '#ffc46a');
      px(3 + o, 4, 4, 1, '#fff0c0');
      px(11 - o, 11, 3, 1, '#fff0c0');
      px(2, 13, 3, 1, '#c0642a');
      px(12, 2, 3, 1, '#c0642a');
      if (f === 1) {
        px(7, 7, 3, 3, '#fff0c0');
        px(8, 8, 1, 1, '#c0642a');
      }
      if (f === 2) px(6, 6, 5, 5, '#ffd890');
    },
    { ...TILE, fps: 4 },
  );
  paint(
    'crimson_spec',
    16,
    16,
    2,
    (px, f) => {
      px(0, 0, 16, 16, C.r1);
      for (let i = 0; i < 4; i++) {
        px(i * 4 + 1, 0, 1, 16, '#8a182e');
      }
      const h = f ? '#ffe08a' : C.g1;
      for (let i = 0; i < 4; i++) {
        px(6 + i, 4 + i, 2, 1, h);
        px(6 + i, 11 - i, 2, 1, h);
      }
      px(2, 8, 1, 1, C.r3);
    },
    TILE,
  );
  // light falling from the windows: built once per floor
  shared.panes = [];
  for (let i = 0; i < 3; i++) {
    paint(
      'crimson_cast' + i,
      40,
      46,
      1,
      px => {
        for (let j = 0; j < 4; j++) {
          for (let k = 0; k < 3; k++) {
            const col = GL[(i + j + k) % 5];
            const X = 4 + k * 8 + j * 3;
            const Y = 2 + j * 10;
            px.x.globalAlpha = 0.9 - j * 0.2;
            poly(
              px.x,
              [
                [X, Y],
                [X + 7, Y],
                [X + 10, Y + 9],
                [X + 3, Y + 9],
              ],
              col,
            );
          }
        }
      },
      { outline: false, ox: 14, oy: 0 },
    );
  }
  const findPanes = () => {
    const f = G.floor;
    shared.panes = [];
    if (f.theme.id !== 'crimson') return;
    for (let y = 1; y < f.h - 1; y++) {
      for (let x = 0; x < f.w; x++) {
        const hung = G.ground.hung(x, y);
        // 1 to 3 are the coloured windows
        if (hung >= 1 && hung <= 3) shared.panes.push([x * 16 + 8, y * 16 + 16, hung - 1]);
      }
    }
  };
  G.on('floor', findPanes);
  // ---------- props
  paint(
    'crimson_candles',
    20,
    24,
    3,
    (px, f) => {
      px(6, 21, 8, 2, C.g0);
      px(9, 11, 2, 11, C.g1);
      px(9, 11, 1, 11, C.g2);
      px(3, 11, 14, 2, C.g1);
      px(3, 11, 14, 1, C.g2);
      for (const [x, h, k] of [
        [3, 6, 0],
        [9, 8, 1],
        [15, 5, 2],
      ]) {
        px(x, 11 - h, 2, h, C.w2);
        px(x, 11 - h, 1, h, C.w3);
        px(x + 1, 11 - h + 3, 1, 3, C.w1);
        const q = (f + k) % 3;
        px(x, 7 - h, 2, 3, C.amb);
        px(x + (q === 1 ? 1 : 0), 6 - h + (q === 2 ? 1 : 0), 1, 3, '#fff0a0');
      }
    },
    { oy: 17 },
  );
  paint(
    'crimson_urn',
    16,
    20,
    1,
    px => {
      px(4, 17, 8, 2, C.g0);
      px.ell(8, 11, 6, 6, '#5a1020');
      px.ell(7, 10, 5, 5, C.r1);
      px.ell(6, 9, 2.5, 3, C.r2);
      px(4, 4, 8, 2, C.g1);
      px(4, 4, 8, 1, C.g3);
      px(3, 11, 10, 1, C.g2);
      for (const [a, b] of [
        [4, 1],
        [8, 0],
        [11, 2],
      ]) {
        px(a - 1, b, 3, 3, C.r3);
        px(a, b + 1, 1, 1, '#ffd0c8');
      }
      px(6, 3, 1, 1, '#3a6a3a');
      px(10, 3, 1, 1, '#3a6a3a');
    },
    { oy: 13 },
  );
  paint(
    'crimson_lectern',
    18,
    22,
    1,
    px => {
      px(5, 19, 8, 2, '#3a1a12');
      px(8, 9, 3, 11, '#5a2e1a');
      px(8, 9, 1, 11, '#8a4e2a');
      poly(
        px.x,
        [
          [1, 7],
          [16, 3],
          [17, 7],
          [3, 11],
        ],
        '#8a4e2a',
      );
      poly(
        px.x,
        [
          [2, 5],
          [9, 3],
          [9, 7],
          [3, 9],
        ],
        C.w3,
      );
      poly(
        px.x,
        [
          [9, 3],
          [15, 1],
          [16, 5],
          [9, 7],
        ],
        C.w2,
      );
      px(4, 6, 3, 1, '#8a6a5a');
      px(11, 4, 3, 1, '#8a6a5a');
      px(9, 7, 1, 5, C.r2);
    },
    { oy: 15 },
  );
  prop('crimson_candles', {
    sprite: 'crimson_candles',
    hp: 2,
    fps: 7,
    light: 60,
    cols: [C.w2, C.amb, C.g2],
    sfx: 'clink',
    over: (c, q) => G.glow(c, q.dx, q.dy - 11, 30, '#ff8a2a', 0.28 + 0.05 * sin(q.t * 9)),
  });
  prop('crimson_urn', { sprite: 'crimson_urn', hp: 1, cols: [C.r2, C.r3, C.g2], sfx: 'shatter' });
  prop('crimson_lectern', { sprite: 'crimson_lectern', hp: 2, cols: [C.w3, '#8a4e2a', C.r2], sfx: 'page' });

  // used by the other files of this group
  Object.assign(shared, { C, GL });
}
