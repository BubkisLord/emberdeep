// The Unmade — tiles, props, bullets and scenery.
'use strict';
{
  const { sin, cos } = Math;
  const kit = G.kits.floor6;
  const { paint, TILE, oval, poly, kind, prop } = kit;
  const shared = (G.kits.unmade = {});

  // ====================================================================== THE UNMADE — the part nobody finished drawing

  const N = {
    pp: '#cfc2a2',
    pl: '#ddd2b6',
    pd: '#b8a987',
    gr: '#b4b49c',
    ink: '#1c1a2a',
    i2: '#3a3850',
    i3: '#6a6880',
    red: '#d8303a',
    blu: '#2a5ad8',
    wh: '#fffcf0',
    yl: '#f0b83a',
    pk: '#f08aa0',
  };
  kind(
    'unmade_ink',
    9,
    9,
    2,
    (px, f) => {
      px.disc(4.5, 4.5, 4, '#12102a');
      px.disc(4.3, 4.3, 3, '#2a3ae0');
      px(2 + f, 2, 2, 2, '#fff');
    },
    { r: 3, fps: 6 },
  );
  kind(
    'unmade_red',
    9,
    9,
    2,
    (px, f) => {
      px.disc(4.5, 4.5, 4, '#7a0a1a');
      px.disc(4.3, 4.3, 3, '#ff3a4a');
      px.line(1 + f, 6, 6, 1 + f, '#ffb0b0');
    },
    { r: 3, fps: 6 },
  );
  kind(
    'unmade_dart',
    15,
    5,
    1,
    px => {
      px(0, 1, 3, 3, N.pk);
      px(3, 1, 2, 3, '#a8a8b8');
      px(5, 1, 6, 3, N.yl);
      px(11, 1, 2, 3, '#f8e0b8');
      px(13, 2, 2, 1, N.ink);
    },
    { r: 2.4, orient: true },
  );
  // ---------- tiles: squared paper on a dark desk
  const sheet = (px, o) => {
    px(0, 0, 16, 16, o % 4 === 3 ? '#cabd9c' : N.pp);
    px(0, 0, 16, 1, N.gr);
    px(0, 0, 1, 16, N.gr);
    px(0, 8, 16, 1, '#c4baa0');
    px(8, 0, 1, 16, '#c4baa0');
  };
  paint(
    'unmade_floor',
    16,
    16,
    10,
    (px, f) => {
      sheet(px, f);
      if (f === 1) {
        px.line(3, 12, 11, 5, N.i3);
        px(11, 4, 1, 1, N.i3);
      }
      if (f === 2) {
        px(4, 5, 1, 1, N.i3);
        px(6, 5, 1, 1, N.i3);
        px.line(3, 8, 5, 9, N.i3);
        px.line(5, 9, 8, 8, N.i3);
      }
      if (f === 5) {
        px.ell(9, 9, 4, 2.4, N.pd);
      }
      if (f === 6) {
        oval(px, 8, 8, 5, 5, '#a89c86');
        oval(px, 8, 8, 4.4, 5.2, '#a89c86');
      }
      if (f === 8) {
        px(3, 4, 8, 1, '#a8a08c');
        px(3, 7, 6, 1, '#a8a08c');
        px(3, 10, 9, 1, '#a8a08c');
      }
    },
    TILE,
  );
  paint(
    'unmade_top',
    16,
    16,
    6,
    (px, f) => {
      px(0, 0, 16, 16, '#232130');
      if (f === 1) px.line(3, 10, 9, 6, '#4a485e');
      if (f === 2) {
        oval(px, 8, 8, 4, 4, '#4a485e');
      }
      if (f === 3) {
        px(4, 5, 7, 1, '#3a384c');
        px(4, 8, 5, 1, '#3a384c');
      }
      if (f === 5) {
        px.line(5, 4, 10, 11, '#4a485e');
        px.line(10, 4, 5, 11, '#4a485e');
      }
    },
    TILE,
  );
  paint(
    'unmade_face',
    16,
    16,
    8,
    (px, f) => {
      px(0, 0, 16, 16, '#e8dfc6');
      px(0, 0, 16, 1, N.ink);
      px(0, 1, 16, 1, N.wh);
      for (let i = 0; i < 5; i++) px.line(i * 4 - 2 + (f % 2), 13, i * 4 + 2 + (f % 2), 9, '#a8a294');
      px(0, 13, 16, 1, N.ink);
      px(0, 14, 16, 2, '#8a8270');
      if (f === 1) {
        px(4, 4, 8, 6, N.wh);
        oval(px, 8, 7, 3, 2.4, N.i2);
      }
      if (f === 3) {
        px.line(2, 3, 13, 11, N.red);
        px.line(13, 3, 2, 11, N.red);
      }
      if (f === 4) {
        px(3, 3, 1, 9, N.i2);
        px(3, 3, 9, 1, N.i2);
        px(11, 3, 1, 9, N.i2);
        px(9, 7, 1, 1, N.i2);
      }
      if (f === 6) {
        px(5, 4, 1, 4, N.blu);
        px(7, 4, 1, 4, N.blu);
        px(9, 6, 2, 1, N.blu);
      }
    },
    TILE,
  );
  paint(
    'unmade_low',
    16,
    16,
    2,
    (px, f) => {
      sheet(px, 0);
      if (f) {
        px(1, 4, 14, 11, N.ink);
        px(1, 11, 14, 3, '#a03a3a');
        px(1, 7, 13, 3, '#3a5a9a');
        px(2, 4, 12, 3, '#4a8a5a');
        px(2, 4, 12, 1, '#8ac89a');
        px(12, 8, 2, 1, N.wh);
        px(12, 12, 2, 1, N.wh);
      } else {
        px(2, 3, 12, 11, N.ink);
        px(3, 3, 10, 10, '#e8dfc6');
        px(3, 3, 10, 2, N.wh);
        for (let i = 0; i < 3; i++) px(5, 6 + i * 2, 6, 1, '#a8a294');
        px(11, 11, 2, 2, N.pd);
      }
    },
    TILE,
  );
  paint(
    'unmade_crack',
    16,
    16,
    1,
    px => {
      for (const [a, b, c, d] of [
        [7, 0, 9, 5],
        [9, 5, 6, 9],
        [6, 9, 9, 15],
      ]) {
        px.line(a, b, c, d, N.ink);
        px.line(a + 1, b, c + 1, d, N.wh);
      }
    },
    TILE,
  );
  paint(
    'unmade_door',
    16,
    16,
    1,
    px => {
      px(0, 0, 16, 16, N.ink);
      px(2, 1, 12, 15, '#e8dfc6');
      px(2, 1, 12, 1, N.wh);
      oval(px, 11, 9, 1.4, 1.4, N.ink);
      px(4, 3, 3, 4, N.pd);
      px(9, 3, 3, 4, N.pd);
      px(4, 10, 3, 4, N.pd);
    },
    TILE,
  );
  paint(
    'unmade_haz',
    16,
    16,
    2,
    (px, f) => {
      sheet(px, 0);
      for (let i = 0; i < 14; i++) {
        const a = i * 2.1 + f * 0.4;
        const r = 6.5 - i * 0.1;
        px.line(8 + cos(a) * r, 8 + sin(a) * r, 8 + cos(a + 2.3) * r, 8 + sin(a + 2.3) * r, i % 3 ? N.red : '#8a1420');
      }
    },
    TILE,
  );
  paint(
    'unmade_spec',
    16,
    16,
    2,
    (px, f) => {
      px(0, 0, 16, 16, '#26284a');
      px(1, 1, 14, 14, '#1c1e3c');
      px(3 + f * 4, 4, 4, 1, '#4a50a0');
      px(8 - f * 3, 10, 4, 1, '#4a50a0');
      px(5, 7, 1, 1, '#8a94e0');
    },
    TILE,
  );
  paint('unmade_pit', 16, 16, 1, px => px(0, 0, 16, 16, N.wh), TILE);
  const lip = G.canvas(16, 24);
  {
    const px = G.pen(lip.getContext('2d'));
    px(0, 0, 16, 4, '#a89a7a');
    px(0, 0, 16, 1, N.ink);
    for (let i = 0; i < 16; i += 3) px(i, 4 + (i % 2), 2, 1, '#a89a7a');
    px(0, 5, 16, 1, 'rgba(60,50,30,.25)');
    px(0, 8, 16, 16, N.ink);
  }
  // ---------- props
  paint(
    'unmade_well',
    14,
    16,
    1,
    px => {
      px(2, 6, 10, 9, N.ink);
      px(3, 6, 8, 8, '#4a5a8a');
      px(3, 6, 2, 8, '#a8c0f0');
      px(4, 3, 6, 3, N.ink);
      px(5, 3, 4, 2, '#1a2ac0');
      px(4, 9, 6, 3, N.wh);
    },
    { oy: 11 },
  );
  paint(
    'unmade_ball',
    14,
    13,
    2,
    (px, f) => {
      px.disc(7, 7, 6, N.ink);
      px.disc(6.8, 6.6, 5, '#e8dfc6');
      px.line(3, 6, 7, 4, '#a8a294');
      px.line(7, 4, 10, 8, '#a8a294');
      px.line(5, 10, 9, 8 + f, '#a8a294');
      px(5, 3, 2, 1, N.wh);
    },
    { oy: 9 },
  );
  paint(
    'unmade_lamp',
    18,
    26,
    1,
    px => {
      px(4, 23, 10, 2, N.ink);
      px.line(9, 23, 5, 13, N.ink, 2);
      px.line(5, 13, 11, 6, N.ink, 2);
      poly(
        px.x,
        [
          [9, 2],
          [15, 7],
          [14, 12],
          [6, 5],
        ],
        N.red,
      );
      px(11, 9, 3, 2, '#fff6b0');
    },
    { oy: 21 },
  );
  prop('unmade_well', { sprite: 'unmade_well', hp: 2, cols: ['#1a2ac0', '#2a3ae0', N.ink], sfx: 'shatter' });
  prop('unmade_ball', { sprite: 'unmade_ball', hp: 1, cols: ['#e8dfc6', N.wh], sfx: 'page' });
  prop('unmade_lamp', {
    sprite: 'unmade_lamp',
    hp: 2,
    light: 60,
    cols: [N.red, '#fff6b0', N.ink],
    over: (c, q) => G.glow(c, q.dx + 4, q.dy - 10, 18, '#fff0a0', 0.3),
  });

  // used by the other files of this group
  Object.assign(shared, { N, lip });
}
